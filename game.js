import { MISSIONS, getMission, getMissionProp, getMissionDialogue } from "./missions.js";
import { GameAudio } from "./audio.js?v=howler-spatial-1";
import { getMap } from "./maps.js";
import { createArena } from "./arena.js?v=arena-light-balance-1";
import { WeaponSystem, WEAPON_DATA } from "./weapons.js?v=shot-effects-pool-3";
import { createHumanoid, animateHumanoid } from "./characters.js?v=tactical-soldier-v2";
import { EnemySystem } from "./enemies.js?v=utility-ai-flank-fix-1";
import { DecalPool } from "./decals.js?v=impact-particles-v1";
import { GameHUD } from "./hud.js?v=damage-feedback-v1";
import { GameInput } from "./input.js?v=weapon-wheel-fix-18";
import { FirstPersonCamera } from "./camera.js";
import { createMaterials } from "./materials.js?v=normal-roughness-2";
import { createWorldArt } from "./art.js?v=kronburg-art-2";
import { createDepotDetails } from "./depot-details.js?v=kronburg-depot-details-3";
import { ImpactPhysics } from "./impact-physics.js?v=hit-physics-1";
let THREE;
try {
  THREE = await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js");
} catch (primaryError) {
  try {
    THREE = await import("https://unpkg.com/three@0.160.0/build/three.module.js");
  } catch (fallbackError) {
    const panel = document.getElementById("loading");
    if (panel) panel.textContent = "НЕ УДАЛОСЬ ЗАГРУЗИТЬ 3D-БИБЛИОТЕКУ. Проверьте интернет и обновите страницу.";
    throw fallbackError;
  }
}
let BVHModule=null;
try{
 BVHModule=await import("https://cdn.jsdelivr.net/npm/three-mesh-bvh@0.7.8/build/index.module.js");
 THREE.Mesh.prototype.raycast=BVHModule.acceleratedRaycast;
 THREE.BufferGeometry.prototype.computeBoundsTree=BVHModule.computeBoundsTree;
 THREE.BufferGeometry.prototype.disposeBoundsTree=BVHModule.disposeBoundsTree;
 console.info("[DEAD ANGLE] BVH raycasting enabled");
}catch(error){console.warn("[DEAD ANGLE] BVH unavailable; using Three.js raycaster",error);}
let YUKAModule=null;
try{
 YUKAModule=await import("https://cdn.jsdelivr.net/npm/yuka@0.7.8/build/yuka.module.js");
 if(!YUKAModule.Vehicle||!YUKAModule.SeekBehavior)throw new Error("Yuka steering exports unavailable");
 console.info("[DEAD ANGLE] Yuka.js steering enabled");
}catch(error){console.warn("[DEAD ANGLE] Yuka.js unavailable; using built-in bot steering",error);}
let GraphicsEnhancerModule=null;
try{GraphicsEnhancerModule=await import("./graphics-enhancer.js?v=cinematic-fx-bloom-balance-1");console.info("[DEAD ANGLE] Cinematic graphics modules loaded");}
catch(error){console.warn("[DEAD ANGLE] Graphics modules unavailable; using direct renderer",error);}
const sceneRoot=document.getElementById("scene");
const loading=document.getElementById("loading");
const startScreen=document.getElementById("startScreen");
const subtitle=document.getElementById("subtitle");
const interaction=document.getElementById("interaction");
const documentPanel=document.getElementById("document");
const aimBtn=document.getElementById("aimBtn");
const useBtn=document.getElementById("useBtn");
const MAP_ARENA_SCALE=.62;
let renderer,scene,camera,cameraRig,player,clock,thomasActor,showcaseActor,playerShadow,reflectionActor,puddleMesh,masterGain,gameAudio,weaponSystem,enemySystem,decalPool,gameHUD,gameInput,worldArt,depotDetails,arenaWorld,storyWorld,impactPhysics,storyHemisphereLight,mainDirectionalLight,graphicsEnhancer;
let started=false,paused=false,aiming=false,nearDocument=false,nearThomas=false,docOpen=false,objectiveStage=0,playerHealth=100,playerArmor=50,crouching=false,landDip=0,otsActorTimer=0,startupReady=false,startupError=null,arenaMode=false,arenaTeamMode=false,arenaTeamSize=5,arenaKills=0,arenaDeaths=0,arenaMatchTime=0,arenaHudTick=0,playerDeadTimer=0,arenaRoundOver=false,arenaRoundRestartTimer=0,arenaRoundNumber=1;
let yaw=0,pitch=0,moveX=0,moveZ=0,walkTime=0,audioCtx=null,lastStep=0,ammo=5,reserveAmmo=25,reloading=false;
const gameSoundBuffers=Object.create(null);let gameSoundsLoading=false;
const CURRENT_MISSION=getMission("blind-spot");
const CURRENT_MAP=getMap(CURRENT_MISSION.mapId);
const SATCHEL_PROP=getMissionProp(CURRENT_MISSION,"satchel");
const THOMAS_PROP=getMissionProp(CURRENT_MISSION,"thomas-reed");
const SATCHEL_POSITION=new THREE.Vector3(...SATCHEL_PROP.at);
const colliders=[];let storyColliders=[],arenaColliders=[];let enemyHearingTimer=0;
const playerVelocity=new THREE.Vector3();
let frameSamples=0,frameAverage=16.7,qualityScale=Math.min(devicePixelRatio,1.15),perfLogTime=0,lastCompassText="",lastCompassTarget="",walkBob=0,perfOverlay=null;
let lookSensitivity=Number(localStorage.getItem("deadAngleSensitivity"))/1000||.0022,fpsLimit=Number(localStorage.getItem("deadAngleFps"))||60,lastFrameTime=0,showSubtitles=localStorage.getItem("deadAngleSubtitles")!=="off",leftHanded=localStorage.getItem("deadAngleLeftHanded")==="on",menuDrift=0,qualityMode=localStorage.getItem("deadAngleQuality")||"auto";
if(qualityMode==="low")qualityScale=.65;else if(qualityMode==="medium")qualityScale=.9;
const rain=[];
let materials;

function box(parent,x,y,z,w,h,d,material){const geometry=new THREE.BoxGeometry(1,1,1);materials?.applyWear({isMesh:true,geometry});const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function cylinder(parent,x,y,z,r1,r2,h,material,segments=8){const geometry=new THREE.CylinderGeometry(r1,r2,h,segments);materials?.applyWear({isMesh:true,geometry});const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m}
function addInstancedBoxes(parent,items,material){if(!items.length)return;const geometry=new THREE.BoxGeometry(1,1,1);materials?.applyWear({isMesh:true,geometry});const mesh=new THREE.InstancedMesh(geometry,material,items.length),dummy=new THREE.Object3D();items.forEach((v,i)=>{dummy.position.set(v[0],v[1],v[2]);dummy.scale.set(v[3],v[4],v[5]);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)});mesh.instanceMatrix.needsUpdate=true;mesh.frustumCulled=true;parent.add(mesh);return mesh}
function addCollider(x,z,w,d,rotation=0,bottom=0,top=4){
 const c=Math.abs(Math.cos(rotation)),s=Math.abs(Math.sin(rotation)),halfX=(c*w+s*d)/2,halfZ=(s*w+c*d)/2;
 const collider=new THREE.Box3(new THREE.Vector3(x-halfX,bottom,z-halfZ),new THREE.Vector3(x+halfX,top,z+halfZ));colliders.push(collider);return collider;
}
function prepareRaycastAcceleration(){
 if(!BVHModule)return;const seen=new Set();scene.traverse(o=>{if(o.isMesh&&o.geometry&&!seen.has(o.geometry)){seen.add(o.geometry);if(!o.geometry.boundsTree)o.geometry.computeBoundsTree({maxLeafTris:12});}});
}

function batchStaticMeshes(){
 const buckets=new Map(),remove=[];
 scene.updateMatrixWorld(true);
 for(const o of scene.children){
  if(!o.isMesh||o.isInstancedMesh||o.isPoints||o.isLine||!o.geometry||!o.material||Array.isArray(o.material))continue;
  if(o.geometry.type!=="BoxGeometry"&&o.geometry.type!=="CylinderGeometry")continue;
  // Keep raycast policy separate: decorative meshes must stay non-hittable after batching.
  const key=o.geometry.type+"|"+JSON.stringify(o.geometry.parameters)+"|"+o.material.uuid+"|"+(o.userData.noHit?"nohit":"hit");
  if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(o);remove.push(o);
 }
 for(const [key,items] of buckets){
  if(items.length<2)continue;
  const first=items[0],geometry=first.geometry.clone(),mesh=new THREE.InstancedMesh(geometry,first.material,items.length),dummy=new THREE.Object3D();
  items.forEach((o,i)=>{o.updateMatrix();dummy.position.copy(o.position);dummy.quaternion.copy(o.quaternion);dummy.scale.copy(o.scale);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
  mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=true;mesh.receiveShadow=true;
  mesh.userData.noHit=!!first.userData.noHit;
  scene.add(mesh);
  for(const o of items){scene.remove(o);o.geometry.dispose();}
 }
 console.info("[DEAD ANGLE BATCH]",{batches:buckets.size,merged:remove.length});
}

function addBuilding(x,z,w,h,d,windows=true){box(scene,x,h/2,z,w,h,d,materials.brick);addCollider(x,z,w,d);box(scene,x,h+.15,z,w+.55,.3,d+.45,materials.roof);box(scene,x,h-.32,z-d/2-.19,w+.42,.16,.42,materials.roof);for(const sx of [-1,1])for(const sz of [-1,1])box(scene,x+sx*(w/2-.08),h/2,z+sz*(d/2-.08),.16,h,.16,materials.dark);for(let i=-1;i<=1;i++){if(windows){const wx=x+i*w*.27,wy=h*.58,wz=z-d/2-.025;box(scene,wx,wy,wz,w*.13,h*.2,.055,materials.glass);box(scene,wx-w*.07,wy,wz-.04,.055,h*.23,.07,materials.rust);box(scene,wx+w*.07,wy,wz-.04,.055,h*.23,.07,materials.rust);box(scene,wx,wy-h*.115,wz-.04,w*.15,.055,.07,materials.rust);box(scene,wx,wy+h*.115,wz-.04,w*.15,.055,.07,materials.rust);box(scene,wx,wy,wz-.065,.035,h*.2,.05,materials.dark);}}}
function makePlayer(){
 player=new THREE.Object3D();player.name="John Graves · FP anchor";player.userData={isPlayer:true,jumpVelocity:0,onGround:true};
 player.position.set(...CURRENT_MISSION.spawn.position);scene.add(player);
 const shadowCanvas=document.createElement("canvas");shadowCanvas.width=shadowCanvas.height=64;const shadowCtx=shadowCanvas.getContext("2d"),shadowGradient=shadowCtx.createRadialGradient(32,32,3,32,32,31);shadowGradient.addColorStop(0,"rgba(0,0,0,.42)");shadowGradient.addColorStop(.55,"rgba(0,0,0,.2)");shadowGradient.addColorStop(1,"rgba(0,0,0,0)");shadowCtx.fillStyle=shadowGradient;shadowCtx.fillRect(0,0,64,64);const shadowTexture=new THREE.CanvasTexture(shadowCanvas);const shadowMat=new THREE.MeshBasicMaterial({color:0x111512,map:shadowTexture,transparent:true,depthWrite:false});
 playerShadow=new THREE.Mesh(new THREE.CircleGeometry(.42,18),shadowMat);playerShadow.rotation.x=-Math.PI/2;playerShadow.position.y=.025;playerShadow.userData.noHit=true;playerShadow.visible=false;scene.add(playerShadow);
 return player;
}
function updateAmmo(){if(weaponSystem){const st=weaponSystem.state;ammo=st.ammo;reserveAmmo=Infinity;gameHUD?.updateAmmo(weaponSystem.data,st);}else{document.getElementById("ammoNow").textContent=ammo;document.getElementById("ammoReserve").textContent=reserveAmmo}}
function reloadWeapon(){if(!started||!weaponSystem)return;if(weaponSystem.reload()){reloading=true;document.getElementById("reloadBtn").classList.add("active");subtitle.innerHTML="<small>ДЖОН ГРЕЙВС</small><p>— Перезаряжаю.</p>";}}

function playGameSound(name,volume=1,pan=0,rate=1){
 if(gameAudio?.play(name,volume,pan,rate))return true;
 if(!audioCtx||!masterGain)return false;const buffer=gameSoundBuffers[name];if(!buffer)return false;
 const source=audioCtx.createBufferSource(),gain=audioCtx.createGain();source.buffer=buffer;gain.gain.value=volume;source.connect(gain);gain.connect(masterGain);source.start();return true;
}
function getSoundPosition(position){
 if(!position||!player)return {pan:0,attenuation:1};
 const dx=position.x-player.position.x,dz=position.z-player.position.z,distance=Math.hypot(dx,dz);
 const pan=THREE.MathUtils.clamp((dx*Math.cos(yaw)+dz*Math.sin(yaw))/Math.max(1,distance),-1,1);
 return {pan,attenuation:THREE.MathUtils.clamp(1-distance/32,.08,1)};
}
async function loadGameSounds(){
 if(!audioCtx||gameSoundsLoading||Object.keys(gameSoundBuffers).length)return;gameSoundsLoading=true;
 const sources={
  gunshot:"https://sfxmint.com/dl/impact-gunshot-08.mp3",
  cock:"https://sfxmint.com/dl/gun-cocking-01.mp3",
  reload:"https://sfxmint.com/dl/mechanical-reload-08.mp3",
  empty:"https://sfxmint.com/dl/gun-dry-fire-01.mp3",
  casing:"https://sfxmint.com/dl/bullet-casing-01.mp3",
  impact:"https://sfxmint.com/dl/bullet-impact-01.mp3",
  ricochet:"https://sfxmint.com/dl/bullet-ricochet-01.mp3"
 };
 await Promise.all(Object.entries(sources).map(async([name,url])=>{
  try{const response=await fetch(url,{mode:"cors",cache:"force-cache"});if(!response.ok)throw new Error("HTTP "+response.status);const bytes=await response.arrayBuffer();gameSoundBuffers[name]=await audioCtx.decodeAudioData(bytes);}
  catch(error){console.warn("[DEAD ANGLE] SFX unavailable:",name,error);}
 }));
 gameSoundsLoading=false;console.info("[DEAD ANGLE] SFX loaded",Object.keys(gameSoundBuffers));
}
function gunSound(kind="rifle"){
 if(!audioCtx)return;
 if(playGameSound("gunshot",kind==="smg"?.9:kind==="pistol"?.84:.78,0,kind==="smg"?.88:kind==="pistol"?1.12:1))return;
 const now=audioCtx.currentTime;
 const length=Math.floor(audioCtx.sampleRate*.22),buffer=audioCtx.createBuffer(1,length,audioCtx.sampleRate),data=buffer.getChannelData(0);
 for(let i=0;i<length;i++){const t=i/length;data[i]=(Math.random()*2-1)*Math.pow(1-t,3);}
 const noise=audioCtx.createBufferSource(),filter=audioCtx.createBiquadFilter(),gain=audioCtx.createGain();
 noise.buffer=buffer;filter.type="lowpass";filter.frequency.setValueAtTime(kind==="smg"?1450:kind==="pistol"?2300:1800,now);filter.frequency.exponentialRampToValueAtTime(180,now+.18);
 gain.gain.setValueAtTime(.48,now);gain.gain.exponentialRampToValueAtTime(.001,now+.22);
 noise.connect(filter);filter.connect(gain);gain.connect(masterGain||audioCtx.destination);noise.start(now);noise.stop(now+.23);
 const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type="sine";o.frequency.setValueAtTime(kind==="smg"?112:kind==="pistol"?125:95,now);o.frequency.exponentialRampToValueAtTime(38,now+.12);g.gain.setValueAtTime(.24,now);g.gain.exponentialRampToValueAtTime(.001,now+.14);o.connect(g);g.connect(masterGain||audioCtx.destination);o.start(now);o.stop(now+.15);
}
function fireWeapon(){if(!started||docOpen||!weaponSystem)return;const fired=weaponSystem.fire();if(!fired&&weaponSystem.state.ammo===0){if(!playGameSound("empty",.55))playTone(105,.09,.04);}}

function updateCompass(){
 const target=objectiveStage>=2?thomasActor.position:SATCHEL_POSITION;
 const dx=target.x-player.position.x,dz=target.z-player.position.z;
 const bearing=Math.atan2(dx,-dz);let relative=bearing-yaw;while(relative>Math.PI)relative-=Math.PI*2;while(relative<-Math.PI)relative+=Math.PI*2;
 document.getElementById("compassNeedle").style.transform="translateX(-50%) rotate("+relative+"rad)";
 const sector=(Math.round(((relative*180/Math.PI)+360)%360/45))%8;const label=["N","NE","E","SE","S","SW","W","NW"][sector];if(label!==lastCompassText){document.getElementById("bearing").textContent=label;lastCompassText=label;}
 const targetText=objectiveStage===3?"ЗАДАЧА ВЫПОЛНЕНА":objectiveStage>=2?"ЦЕЛЬ · ТОМАС":"ЦЕЛЬ · ПОРТФЕЛЬ";if(targetText!==lastCompassTarget){document.getElementById("compassTarget").textContent=targetText;lastCompassTarget=targetText;}
}

function buildWorld(){
 materials=createMaterials(THREE);
 scene=new THREE.Scene();scene.background=new THREE.Color(CURRENT_MAP.background);scene.fog=new THREE.FogExp2(new THREE.Color(CURRENT_MAP.fogColor),.008);
 camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.1,220);scene.add(camera);
 const desktopQuality=!matchMedia("(pointer:coarse)").matches;renderer=new THREE.WebGLRenderer({antialias:desktopQuality,alpha:false,stencil:false,powerPreference:"high-performance"});renderer.setPixelRatio(qualityScale);graphicsEnhancer?.setPixelRatio(renderer.getPixelRatio());renderer.setSize(innerWidth,innerHeight);
 const maxAnisotropy=renderer.capabilities.getMaxAnisotropy();
 Object.values(materials.textures).forEach(texture=>{texture.anisotropy=Math.min(maxAnisotropy,8);texture.needsUpdate=true;});
 renderer.shadowMap.enabled=desktopQuality;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;sceneRoot.appendChild(renderer.domElement);
 perfOverlay=document.createElement("div");perfOverlay.id="jgPerfOverlay";perfOverlay.style.cssText="position:fixed;left:12px;top:12px;z-index:1200;padding:9px 11px;background:rgba(8,12,14,.86);border:1px solid rgba(151,177,183,.35);color:#d8e2e4;font:11px/1.55 'IBM Plex Mono',monospace;letter-spacing:.03em;white-space:pre;pointer-events:none;display:none;";perfOverlay.textContent="JOHN GRAVES · PERF\nСбор данных…";document.body.appendChild(perfOverlay);
 window.addEventListener("keydown",event=>{if(event.code==="F3"){event.preventDefault();if(perfOverlay)perfOverlay.style.display=perfOverlay.style.display==="none"?"block":"none";}});
 storyHemisphereLight=new THREE.HemisphereLight(0xb7c5c9,0x65635b,1.02);scene.add(storyHemisphereLight);const moon=new THREE.DirectionalLight(0xc7d3d8,1.08);mainDirectionalLight=moon;moon.position.set(-12,22,10);moon.castShadow=desktopQuality;if(desktopQuality){moon.shadow.mapSize.set(1024,1024);moon.shadow.camera.left=-60;moon.shadow.camera.right=60;moon.shadow.camera.top=48;moon.shadow.camera.bottom=-48;moon.shadow.camera.near=.1;moon.shadow.camera.far=140;moon.shadow.bias=-.0005;moon.shadow.normalBias=.02;}scene.add(moon);
 const floorGeometry=new THREE.PlaneGeometry(220,180);materials.applyWear({isMesh:true,geometry:floorGeometry});const floor=new THREE.Mesh(floorGeometry,materials.ground);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
 const paving=materials.paving,curb=materials.curb,mud=materials.mud;
 const pavingTiles=[];for(let z=-25;z<=17;z+=4)pavingTiles.push([0,.018,z,19,.035,3.8]);addInstancedBoxes(scene,pavingTiles,paving);
 box(scene,-9.6,.12,-4,.2,.24,44,curb);box(scene,9.6,.12,-4,.2,.24,44,curb);
 // Removed the thin coplanar-looking lane markings that created visual striping.
 // Loading platforms, guard hut, stacked timber and perimeter fence make the yard legible.
 // Основные корпуса ниже собираются один раз: без перекрывающихся коробок-блок-аутов.
 box(scene,-8,.48,-10,3,.9,13,materials.dark);box(scene,-8,.98,-10,3.2,.12,13,materials.rust);addCollider(-8,-10,3,13);
 const hut=box(scene,8,1.5,-17,3.2,3,3.2,materials.wood);box(scene,8,3.1,-17,3.5,.2,3.5,materials.dark);
 box(scene,8,2,-15.35,1.1,.8,.08,materials.glass);addCollider(8,-17,3.2,3.2);
 for(let z=-22;z<17;z+=4){cylinder(scene,-10,1.1,z,.07,.07,2.2,materials.wood);cylinder(scene,10,1.1,z,.07,.07,2.2,materials.wood);box(scene,-10,1.9,z,.08,.08,.08,materials.rust);box(scene,10,1.9,z,.08,.08,.08,materials.rust)}
 for(let i=0;i<5;i++){box(scene,-6.8+i*.8,.55,4, .72,1.1,.72,materials.wood);box(scene,-6.8+i*.8,1.15,4,.72,.08,.72,materials.rust)}
 // Warm route lamps guide the player from the entry to the satchel.
 // Светильники и их ореолы добавляются общим инстанс-пакетом ниже.
 // Factory blocks and loading yard
 addBuilding(-15,-12,18,13,12);addBuilding(14,-19,20,17,13);addBuilding(-22,12,12,9,18,false);
 // Рельсы, шпалы и мелкий дворный реквизит собираются отдельным инстанс-пакетом ниже.
 for(let z=-28;z<24;z+=18){const wagon=box(scene,4.1,1.45,z,2.8,2.4,9,materials.rust);box(scene,4.1,2.7,z,2.9,.18,9,materials.dark);box(scene,4.1,2.57,z,2.82,.025,8.8,materials.lamp);for(let zz of [-3,3])for(let s of [-1,1])cylinder(scene,4.1+s*1.35,.52,z+zz,.42,.42,.22,materials.metal,12)}
 // Cargo crates, barriers, pipes
 // Cargo placement is handled by the varied depot prop pass; remove the old identical crate grid.
 for(let i=0;i<7;i++){cylinder(scene,-10+i*1.4,.38,9,.38,.38,2.2,materials.metal,10).rotation.z=Math.PI/2}
 // Lamp posts
 // Опоры фонарей создаёт createWorldArt.
 // Telegraph poles
 for(let z=-24;z<25;z+=12){cylinder(scene,10,3,z,.12,.15,6,materials.wood)}
 // distant skyline silhouettes
 const skylineParts=[];for(let i=0;i<22;i++){const x=-35+i*3.3,z=-38-Math.random()*8,h=4+Math.random()*11;skylineParts.push([x,h/2,z,2.7,h,2.4])}addInstancedBoxes(scene,skylineParts,materials.dark);
 // document satchel objective
 const satchel=new THREE.Group();satchel.position.set(...SATCHEL_PROP.at);scene.add(satchel);box(satchel,0,.22,0,.85,.42,.55,materials.rust);box(satchel,0,.46,0,.72,.08,.5,materials.wood);cylinder(satchel,0,.5,0,.04,.04,.7,materials.metal,6).rotation.z=Math.PI/2;
 const marker=box(satchel,0,.78,0,.16,.12,.16,materials.lamp);satchel.userData.objective=true;
 // Thomas Reed, waiting beside a crate
 thomasActor=new THREE.Group();const thomas=thomasActor=createHumanoid(THREE,{role:"civilian",coat:0x45443d,trousers:0x292b28,hat:false});scene.add(thomas);thomas.position.set(...THOMAS_PROP.at);
 // Rain
 const rainGeo=new THREE.BufferGeometry(),positions=new Float32Array(320*3);for(let i=0;i<320;i++){positions[i*3]=(Math.random()-.5)*55;positions[i*3+1]=Math.random()*24;positions[i*3+2]=(Math.random()-.5)*55}rainGeo.setAttribute("position",new THREE.BufferAttribute(positions,3));const rainMat=new THREE.PointsMaterial({color:0x9da9a8,size:.045,transparent:true,opacity:.48});const rainPoints=new THREE.Points(rainGeo,rainMat);rainPoints.userData.noHit=true;scene.add(rainPoints);rain.push(rainPoints);
 worldArt=createWorldArt(THREE,scene,materials,{applyWear:materials.applyWear});
 depotDetails=createDepotDetails(THREE,scene,materials);
 batchStaticMeshes();
 storyWorld=new THREE.Group();storyWorld.name="Campaign world";
 for(const child of [...scene.children]){if(child===camera||child.isHemisphereLight||child.isDirectionalLight)continue;storyWorld.add(child);}
 scene.add(storyWorld);storyWorld.visible=false;
 const storyColliderCount=colliders.length;
 arenaWorld=createArena(THREE,scene,materials,addCollider);
 // Keep the heavy estate hidden while the front-end menu is open.
 arenaWorld.group.visible=false;
  impactPhysics=new ImpactPhysics(THREE,arenaWorld.group,{addCollider:arenaWorld.addCollider,removeCollider:collider=>{const i=colliders.indexOf(collider);if(i>=0)colliders.splice(i,1);}});
  if(GraphicsEnhancerModule?.GraphicsEnhancer){try{graphicsEnhancer=new GraphicsEnhancerModule.GraphicsEnhancer(THREE,renderer,scene,camera,{quality:qualityMode,isMobile:matchMedia("(pointer:coarse)").matches});}catch(error){graphicsEnhancer=null;console.warn("[DEAD ANGLE] Graphics enhancer init failed; using direct renderer",error);}}
 storyColliders=colliders.slice(0,storyColliderCount);arenaColliders=colliders.slice(storyColliderCount);
 makePlayer();
 cameraRig=new FirstPersonCamera(camera,{eyeHeight:1.62});
 showcaseActor=createHumanoid(THREE,{role:"player",coat:0x171c1a,trousers:0x292d2a,skin:0x92765f,hat:true});showcaseActor.userData.noHit=true;showcaseActor.position.set(3.4,0,1.5);showcaseActor.rotation.y=0;scene.add(showcaseActor);
 const rim=new THREE.PointLight(0xd58b4b,1.5,7);rim.position.set(4.8,3.2,2.4);scene.add(rim);
 const puddleMat=new THREE.MeshBasicMaterial({color:0x263432,transparent:true,opacity:.34,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});puddleMesh=new THREE.Mesh(new THREE.CircleGeometry(1.35,24),puddleMat);puddleMesh.rotation.x=-Math.PI/2;puddleMesh.scale.set(1.65,.7,1);puddleMesh.position.set(0,.018,5);puddleMesh.userData.noHit=true;scene.add(puddleMesh);
 reflectionActor=createHumanoid(THREE,{role:"player",coat:0x263b3b,trousers:0x263b3b,skin:0x263b3b,hat:true});reflectionActor.userData.noHit=true;reflectionActor.traverse(o=>{if(o.isMesh){o.material=new THREE.MeshBasicMaterial({color:0x536d68,transparent:true,opacity:.16,depthWrite:false,depthTest:false,side:THREE.DoubleSide});o.material.toneMapped=false;o.renderOrder=3;}});reflectionActor.scale.y=-.38;reflectionActor.visible=false;scene.add(reflectionActor);
 clock=new THREE.Clock();
 gameHUD=new GameHUD();decalPool=new DecalPool(THREE,scene,{capacity:matchMedia("(pointer:coarse)").matches?28:64,puffCapacity:matchMedia("(pointer:coarse)").matches?48:96});
 weaponSystem=new WeaponSystem(THREE,{camera,scene,isTouch:matchMedia("(pointer:coarse)").matches,getMuzzleOrigin:()=>{camera.updateMatrixWorld(true);return camera.localToWorld(new THREE.Vector3(0,.02,-.6));},
  onAmmo:(data,state)=>{ammo=state.ammo;reserveAmmo=Infinity;gameHUD.updateAmmo(data,state);},
  onShot:id=>{gunSound(id);const family=WEAPON_DATA[id]?.category;if(enemySystem&&player)enemySystem.hear(player.position,family==="smg"?24:family==="rifle"?22:family==="shotgun"?26:18);},onShell:id=>{const family=WEAPON_DATA[id]?.category;if(!playGameSound("casing",.45,0,family==="smg"?.88:1))playTone(family==="pistol"?720:family==="smg"?430:560,.055,.009);},onReload:(id,active)=>{reloading=active;document.getElementById("reloadBtn").classList.toggle("active",active);if(!playGameSound(active?"reload":"cock",active?.48:.32))playTone(active?(id==="smg"?125:155):260,.055,.014);},
  onHit:(hit,data)=>{let p=hit.object,isEnemy=false,zone="torso";while(p&&p!==scene){if(p.userData?.hitZone)zone=p.userData.hitZone;if(p.userData?.isEnemy){isEnemy=true;const hitUnit=enemySystem?.units.find(entry=>entry.actor===p);const friendly=arenaTeamMode&&hitUnit?.team==="blue";const killed=!friendly&&enemySystem&&enemySystem.hit(p,data.damage,hit,zone);if(arenaMode&&killed&&(!arenaTeamMode||hitUnit?.team==="red")){arenaKills++;const score=document.getElementById("arenaKills");if(score)score.textContent=String(arenaKills).padStart(2,"0");const unit=enemySystem.units.find(entry=>entry.actor===p);if(unit){unit.deaths++;gameHUD.addKillFeed("JOHN GRAVES",unit.callSign||unit.archetype.toUpperCase());}syncArenaScoreboard();}if(!friendly)decalPool.add(hit,{blood:true});if(!friendly)gameHUD&&gameHUD.hitmarker();if(!playGameSound("impact",.45))playTone(310,.035,.012);break;}p=p.parent;}if(!isEnemy){const broken=arenaMode&&impactPhysics?.hit(hit);decalPool.add(hit);if(!playGameSound(broken?"impact":"ricochet",broken?.42:.22))playTone(broken?165:220,.025,.008);}}
 });
 weaponSystem.root.visible=false;
 enemySystem=new EnemySystem(THREE,{scene,player,YUKA:YUKAModule,isBlocked:(x,z)=>blockedAt(x,z,.72),onPlayerHit:(d,attacker)=>{
  if(player.userData.isDead)return;
  const absorbed=Math.min(playerArmor,d);playerArmor-=absorbed;playerHealth=Math.max(0,playerHealth-(d-absorbed));
  gameHUD.setHealth(playerHealth,playerArmor);gameHUD.damageFeedback();playDamageSound();
  if(playerHealth<=0){
   player.userData.isDead=true;setAim(false);moveX=0;moveZ=0;playerVelocity.set(0,0,0);gameInput?.releaseAll();
   if(weaponSystem)weaponSystem.root.visible=false;
   if(arenaMode){
    if(playerDeadTimer<=0){
     playerDeadTimer=arenaTeamMode?Infinity:2.6;arenaDeaths++;
     if(arenaTeamMode){
      document.getElementById("objectiveText").textContent="ВЫ УСТРАНЕНЫ · КОМАНДА ALPHA ПРОДОЛЖАЕТ БОЙ";
      gameHUD.showDeath("ВЫ УСТРАНЕНЫ","Раунд продолжается без вас.",true);
     }else{
      gameHUD.showDeath("ВЫ УСТРАНЕНЫ","Возрождение через 2.6 секунды",false);
     }
     if(attacker){attacker.kills++;gameHUD.addKillFeed(attacker.callSign||attacker.archetype.toUpperCase(),"JOHN GRAVES",true);}
     syncArenaScoreboard();
    }
    return;
   }
   if(document.pointerLockElement)document.exitPointerLock();
   started=false;if(showcaseActor){showcaseActor.position.set(3.4,0,1.5);showcaseActor.rotation.y=0;showcaseActor.visible=true;}
   if(playerShadow)playerShadow.visible=false;if(reflectionActor)reflectionActor.visible=false;
   subtitle.innerHTML="<small>ДЖОН ГРЕЙВС</small><p>— Я допустил ошибку. Попробую снова.</p>";showMenu();
  }
 },playShot:enemy=>{const spatial=getSoundPosition(enemy?.actor?.position);if(!playGameSound("gunshot",.34*spatial.attenuation,spatial.pan,.82))playTone(90,.06,.025)},onBotHit:(target,damage,attacker)=>{if(!target||target.state==="dead")return;const killed=enemySystem?.hit(target.actor,damage);if(killed){target.deaths++;attacker.kills++;gameHUD?.addKillFeed(attacker.callSign||"БОЕЦ",target.callSign||"ПРОТИВНИК",attacker.team==="red");syncArenaScoreboard();}}});
 CURRENT_MISSION.enemies.forEach(def=>enemySystem.add({...def,enabled:true}));
 arenaWorld.spawns.bots.forEach(def=>enemySystem.add({...def,enabled:false}));
 enemySystem.units.forEach(unit=>{if(unit.id.startsWith("arena-bot-"))unit.actor.visible=false;});
 prepareRaycastAcceleration();
 gameInput=new GameInput({
  onMove:(x,y)=>{moveX=x;moveZ=y;},
  onLook:(dx,dy)=>{dx=THREE.MathUtils.clamp(dx,-120,120);dy=THREE.MathUtils.clamp(dy,-120,120);const base=THREE.MathUtils.clamp(lookSensitivity,.0005,.0035),ads=THREE.MathUtils.clamp(Number(localStorage.getItem("deadAngleAdsSensitivity"))||.7,.25,1.5),sens=aiming?base*ads:base;weaponSystem?.addLookSway(dx*sens*180,dy*sens*180);yaw-=dx*sens;const inv=localStorage.getItem("deadAngleInvertY")==="on"?1:-1;pitch=THREE.MathUtils.clamp(pitch+dy*sens*.78*inv,-1.396,1.396);},
  onFire:down=>{weaponSystem?.setTrigger(down);if(down)fireWeapon();},onAim:force=>setAim(typeof force==="boolean"?force:!aiming),
  onReload:reloadWeapon,onUse:openDoc,onSlot:id=>{if(weaponSystem.select(id)){if(gameInput)gameInput.slotIndex=weaponSystem.slots.indexOf(id);updateAmmo();playTone(170,.045,.025);}},
  onJump:()=>{if(player.userData.onGround)player.userData.jumpVelocity=5.8;},
  onCrouch:value=>{crouching=!!value;gameHUD.setCrouch(crouching);},
  onPause:()=>{if(document.pointerLockElement)document.exitPointerLock();if(started){writeSave();docOpen=false;documentPanel.classList.add("hidden");started=false;otsActorTimer=0;if(weaponSystem)weaponSystem.root.visible=false;if(showcaseActor){showcaseActor.position.set(3.4,0,1.5);showcaseActor.rotation.y=0;showcaseActor.visible=true;}if(playerShadow)playerShadow.visible=false;if(reflectionActor)reflectionActor.visible=false;showMenu();}}
 });
 gameInput.slotIndex=weaponSystem.slots.indexOf(weaponSystem.active);updateAmmo();loading.style.display="none";resize();startupReady=true;
}
function pixelRatioCap(){return matchMedia("(pointer:coarse)").matches?1.75:2;}
function resize(){if(!renderer)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(qualityScale,pixelRatioCap()));graphicsEnhancer?.setPixelRatio(renderer.getPixelRatio());graphicsEnhancer?.resize(innerWidth,innerHeight)}
function setAim(on){aiming=!!on;if(weaponSystem){weaponSystem.setAim(aiming);weaponSystem.root.visible=true;}aimBtn.classList.toggle("active",aiming);gameHUD&&gameHUD.setAim(aiming);}
const PLAYER_STEP_HEIGHT=.34;
function blockedAt(x,z,radius=.38,feet=0,height=1.7){
 for(const b of (arenaMode?arenaColliders:storyColliders)){
  const overlaps=x>b.min.x-radius&&x<b.max.x+radius&&z>b.min.z-radius&&z<b.max.z+radius;
  if(!overlaps)continue;
  if(b.isFloor)continue;
  if(b.max.y<=feet+PLAYER_STEP_HEIGHT)continue;
  if(feet<b.max.y&&feet+height>b.min.y)return true;
 }
 return false;
}
function arenaFloorAt(x,z,feet,previousFeet=feet){
 const base=arenaWorld?.heightAt?arenaWorld.heightAt(x,z):0;
 let floor=base;
 for(const b of arenaColliders){
  if(!b.isFloor)continue;
  const top=b.max.y;
  if(top<=base+.035||top>base+11.5)continue;
  // Keep upper slabs eligible for landing even after a frame skips past their bottom.
  // Keep landing edges close to their visual bounds: the old 0.28-unit inset left a gap at stair-to-floor transitions.
  const insetX=Math.min(.06,(b.max.x-b.min.x)*.08),insetZ=Math.min(.06,(b.max.z-b.min.z)*.08);
  if(x<b.min.x+insetX||x>b.max.x-insetX||z<b.min.z+insetZ||z>b.max.z-insetZ)continue;
  const stepReach=top>=feet-.08&&top<=feet+PLAYER_STEP_HEIGHT;
  const landing=player.userData.jumpVelocity<=0&&top<=previousFeet+.025&&top>=feet-.3;
  if(stepReach||landing)floor=Math.max(floor,top);
 }
 return floor;
}
function updateCamera(dt){pitch=THREE.MathUtils.clamp(pitch,-1.396,1.396);cameraRig.update(dt,player.position,yaw,pitch,{eyeHeight:crouching?1.25:1.62,bob:walkBob,landDip});}
function checkArenaRound(){
 if(!arenaMode||arenaRoundOver)return;
 const bots=(enemySystem?.units||[]).filter(unit=>unit.id.startsWith("arena-bot-")&&unit.enabled);
 const redAlive=bots.some(unit=>unit.team==="red"&&unit.state!=="dead");
 if(!redAlive){
  arenaRoundOver=true;arenaRoundRestartTimer=3.5;moveX=0;moveZ=0;playerVelocity.set(0,0,0);gameInput?.releaseAll();
  const message=arenaTeamMode?"ПОБЕДА ALPHA · КОМАНДА BRAVO УСТРАНЕНА":"ПОБЕДА · ВСЕ ПРОТИВНИКИ УСТРАНЕНЫ";
  document.getElementById("objectiveText").textContent=message;
  gameHUD?.showDeath("РАУНД ЗАВЕРШЁН","Победа. Следующий раунд начнётся через 3,5 секунды.",false);
  return;
 }
 if(arenaTeamMode){
  const blueBotsAlive=bots.some(unit=>unit.team==="blue"&&unit.state!=="dead");
  const blueAlive=blueBotsAlive||playerHealth>0;
  if(!blueAlive){
   arenaRoundOver=true;arenaRoundRestartTimer=3.5;moveX=0;moveZ=0;playerVelocity.set(0,0,0);gameInput?.releaseAll();
   document.getElementById("objectiveText").textContent="ПОРАЖЕНИЕ ALPHA · КОМАНДА BRAVO ПОБЕДИЛА";
   gameHUD?.showDeath("РАУНД ЗАВЕРШЁН","Поражение. Следующий раунд начнётся через 3,5 секунды.",false);
  }
 }
}
function restartArenaRound(){
 arenaRoundNumber++;arenaRoundOver=false;arenaRoundRestartTimer=0;playerDeadTimer=0;
 enemySystem?.reset();
 enemySystem?.units.forEach(unit=>{unit.actor.visible=unit.enabled;});
 const spawn=arenaWorld.spawns.player,position=arenaTeamMode?[-36*MAP_ARENA_SCALE,0,0]:spawn.position;
 player.position.set(position[0],0,position[2]);player.userData.isDead=false;player.userData.team="blue";player.userData.jumpVelocity=0;player.userData.onGround=true;
 yaw=spawn.yaw;pitch=0;playerVelocity.set(0,0,0);moveX=0;moveZ=0;playerHealth=100;playerArmor=50;gameHUD?.setHealth(playerHealth,playerArmor);gameHUD?.hideDeath();
 weaponSystem?.reset();if(gameInput)gameInput.slotIndex=0;if(weaponSystem)weaponSystem.root.visible=true;
 document.getElementById("objectiveText").textContent=arenaTeamMode?"РАУНД "+arenaRoundNumber+" · УСТРАНЯЙТЕ КОМАНДУ BRAVO":"РАУНД "+arenaRoundNumber+" · УСТРАНЯЙТЕ ПРОТИВНИКОВ";
 syncArenaScoreboard();
}
 function syncArenaScoreboard(){if(!gameHUD)return;const rows=(enemySystem?.units||[]).filter(unit=>unit.id.startsWith("arena-bot-")&&unit.enabled).map(unit=>({name:unit.callSign||unit.archetype.toUpperCase(),kills:unit.kills||0,deaths:unit.deaths||0}));gameHUD.setArenaStats({kills:arenaKills,deaths:arenaDeaths,seconds:arenaMatchTime,rows});}
function update(dt,now=performance.now()){
 if(!started||paused||docOpen)return;
 if(arenaRoundOver){
  arenaRoundRestartTimer=Math.max(0,arenaRoundRestartTimer-dt);
  if(arenaRoundRestartTimer<=0)restartArenaRound();
  else{enemySystem?.update(dt);decalPool?.update(dt);impactPhysics?.update(dt);return;}
 }
  if(arenaMode){arenaMatchTime+=dt;arenaHudTick+=dt;if(arenaHudTick>=.25){arenaHudTick=0;gameHUD?.setArenaStats({kills:arenaKills,deaths:arenaDeaths,seconds:arenaMatchTime,rows:(enemySystem?.units||[]).filter(unit=>unit.id.startsWith("arena-bot-")&&unit.enabled).map(unit=>({name:unit.callSign||unit.archetype.toUpperCase(),kills:unit.kills||0,deaths:unit.deaths||0}))});}}
 if(arenaMode&&playerDeadTimer>0){
  playerVelocity.set(0,0,0);moveX=0;moveZ=0;gameInput?.releaseAll();
  playerDeadTimer=Math.max(0,playerDeadTimer-dt);
  if(playerDeadTimer===0){const spawn=arenaWorld.spawns.player.position;player.position.set(spawn[0],0,spawn[2]+(Math.random()<.5?3.1:-3.1));player.userData.isDead=false;player.userData.jumpVelocity=0;player.userData.onGround=true;yaw=arenaWorld.spawns.player.yaw;pitch=0;playerHealth=100;playerArmor=50;gameHUD.setHealth(playerHealth,playerArmor);gameHUD?.hideDeath();weaponSystem?.reset();if(gameInput)gameInput.slotIndex=0;weaponSystem.root.visible=true;}
  enemySystem?.update(dt);checkArenaRound();decalPool?.update(dt);impactPhysics?.update(dt);return;
 }
 const movement=gameInput?gameInput.movement:{x:moveX,y:moveZ};
 const inputLength=Math.hypot(movement.x,movement.y),norm=inputLength>1?1/inputLength:1;
 const side=movement.x*norm,forward=movement.y*norm;
 const desiredSpeed=crouching?1.45:aiming?1.7:(gameInput?.sprinting?4.3:2.8);
 const desiredX=inputLength>.04?(Math.cos(yaw)*side-Math.sin(yaw)*forward)*desiredSpeed:0;
 const desiredZ=inputLength>.04?(-Math.sin(yaw)*side-Math.cos(yaw)*forward)*desiredSpeed:0;
 const response=inputLength>.04?9.5:13.5;
 playerVelocity.x+=(desiredX-playerVelocity.x)*Math.min(1,dt*response);
 playerVelocity.z+=(desiredZ-playerVelocity.z)*Math.min(1,dt*response);
 const bounds=arenaMode&&arenaWorld?arenaWorld.bounds:{minX:-8.7,maxX:8.7,minZ:-24,maxZ:17};
 const nx=THREE.MathUtils.clamp(player.position.x+playerVelocity.x*dt,bounds.minX+.8,bounds.maxX-.8);
 const nz=THREE.MathUtils.clamp(player.position.z+playerVelocity.z*dt,bounds.minZ+.8,bounds.maxZ-.8);
 if(!blockedAt(nx,player.position.z,.38,player.position.y,crouching?1.25:1.7))player.position.x=nx;else playerVelocity.x=0;
 if(!blockedAt(player.position.x,nz,.38,player.position.y,crouching?1.25:1.7))player.position.z=nz;else playerVelocity.z=0;
 const actualSpeed=Math.hypot(playerVelocity.x,playerVelocity.z),moveAmount=Math.min(1,actualSpeed/4.3);
 player.userData.crouching=crouching;player.userData.movementSpeed=actualSpeed;
 // Moving players give away their position; nearby patrols investigate instead of waiting for a perfect frontal sightline.
 if(arenaMode&&enemySystem&&actualSpeed>.65){enemyHearingTimer-=dt;if(enemyHearingTimer<=0){enemySystem.hear(player.position,actualSpeed>3.2?32:20);enemyHearingTimer=.85;}}
 if(actualSpeed>.08){walkTime+=dt*(5+actualSpeed*2.1);walkBob=matchMedia("(prefers-reduced-motion: reduce)").matches?0:Math.sin(walkTime*2)*.047*moveAmount;if(audioCtx&&performance.now()-lastStep>Math.max(260,470-actualSpeed*35)){playStep();lastStep=performance.now();}}
 else{walkBob=THREE.MathUtils.lerp(walkBob,0,dt*8);}
 nearDocument=!arenaMode&&Math.hypot(player.position.x-SATCHEL_POSITION.x,player.position.z-SATCHEL_POSITION.z)<2.7;
 nearThomas=!arenaMode&&objectiveStage===2&&Math.hypot(player.position.x-thomasActor.position.x,player.position.z-thomasActor.position.z)<2.5;
 const canUse=!docOpen&&(nearDocument||nearThomas);interaction.style.display=canUse?"block":"none";
 interaction.textContent=nearThomas?"ПОГОВОРИТЬ":"ОСМОТРЕТЬ";useBtn.textContent=nearThomas?"ПОГОВОРИТЬ":"ОСМОТРЕТЬ";
 useBtn.classList.toggle("active",canUse);useBtn.classList.toggle("context-visible",canUse);
 if(nearThomas)document.getElementById("objectiveText").textContent=CURRENT_MISSION.objective.steps[3].text;
 const previousFeet=player.position.y;
 if(player.userData.jumpVelocity){player.position.y+=player.userData.jumpVelocity*dt;player.userData.jumpVelocity-=9.8*dt;}
 const floorY=arenaMode?arenaFloorAt(player.position.x,player.position.z,player.position.y,previousFeet):0;
 if(player.position.y<=floorY&&player.userData.jumpVelocity<=0){if(player.position.y<floorY-.015)landDip=.12;player.position.y=floorY;player.userData.jumpVelocity=0;player.userData.onGround=true;}
 else{player.userData.onGround=false;if(player.userData.jumpVelocity===0)player.position.y=Math.max(floorY,player.position.y-9.8*dt);}
 landDip=Math.max(0,landDip-dt*.55);
 updateCamera(dt);if(arenaMode&&arenaWorld?.sky){arenaWorld.sky.position.set(player.position.x/MAP_ARENA_SCALE,-8,player.position.z/MAP_ARENA_SCALE);arenaWorld.updateSky?.(now*.001);}if(!arenaMode)updateCompass();
 if(playerShadow){playerShadow.visible=true;playerShadow.position.set(player.position.x,player.position.y+.026,player.position.z);playerShadow.scale.setScalar(1+moveAmount*.12);}
 if(reflectionActor){const onPuddle=Math.abs(player.position.x)<2.2&&Math.abs(player.position.z-5)<1.1;reflectionActor.visible=onPuddle;reflectionActor.position.set(player.position.x,.035,player.position.z);reflectionActor.rotation.y=yaw;}
 if(otsActorTimer>0&&showcaseActor){otsActorTimer=Math.max(0,otsActorTimer-dt);showcaseActor.position.copy(player.position);showcaseActor.rotation.y=yaw;showcaseActor.visible=true;if(otsActorTimer===0)showcaseActor.visible=false;}
 if(weaponSystem){weaponSystem.update(dt,{moving:moveAmount,aim:aiming});weaponSystem.root.visible=true;}
 if(enemySystem)enemySystem.update(dt);checkArenaRound();if(decalPool)decalPool.update(dt);if(impactPhysics)impactPhysics.update(dt);
}
function updateRain(dt){if(matchMedia("(prefers-reduced-motion: reduce)").matches||!rain.length)return;const p=rain[0].geometry.attributes.position;for(let i=0;i<p.count;i++){let y=p.getY(i)-dt*17;if(y<0)y=22;p.setY(i,y)}p.needsUpdate=true}
let animationFrame=0,animationRunning=false;
function animate(){if(animationRunning)return;animationRunning=true;const frame=()=>{animationFrame=requestAnimationFrame(frame);const now=performance.now(),frameInterval=fpsLimit===30?1000/30:1000/60;if(now-lastFrameTime<frameInterval)return;lastFrameTime=now;const dt=Math.min(clock?clock.getDelta():.016,.04);frameAverage=frameAverage*.94+dt*1000*.06;frameSamples++;if(frameSamples%90===0){const targetFrame=1000/fpsLimit;if(qualityMode==="auto"){if(frameAverage>targetFrame*1.15&&qualityScale>.65){qualityScale=Math.max(.65,qualityScale-.1);renderer.setPixelRatio(Math.min(qualityScale,pixelRatioCap()));graphicsEnhancer?.setPixelRatio(renderer.getPixelRatio());}else if(frameAverage<targetFrame*.82&&qualityScale<pixelRatioCap()){qualityScale=Math.min(pixelRatioCap(),qualityScale+.05);renderer.setPixelRatio(qualityScale);graphicsEnhancer?.setPixelRatio(renderer.getPixelRatio());}}if(decalPool){if(frameAverage>targetFrame*1.35)decalPool.setParticlesEnabled(false);else if(frameAverage<targetFrame*1.08)decalPool.setParticlesEnabled(true);}if(performance.now()-perfLogTime>2000){const mobile=matchMedia("(pointer:coarse)").matches,perf={fps:Math.round(1000/frameAverage),drawCalls:renderer.info.render.calls,drawCallBudget:mobile?60:120,triangles:renderer.info.render.triangles,triangleBudget:150000,pixelRatio:renderer.getPixelRatio(),bvh:!!BVHModule,withinBudget:renderer.info.render.calls<(mobile?60:120)&&renderer.info.render.triangles<150000};window.DEAD_ANGLE_PERF=perf;if(perfOverlay){perfOverlay.textContent="JOHN GRAVES · PERF  [F3]\nFPS       "+perf.fps+"\nDRAW CALLS "+perf.drawCalls+" / "+perf.drawCallBudget+"\nTRIANGLES  "+perf.triangles.toLocaleString("en-US")+" / 150,000\nPIXEL RATIO "+perf.pixelRatio.toFixed(2)+"\nSTATUS     "+(perf.withinBudget?"WITHIN BUDGET":"OVER BUDGET");}console.info("[DEAD ANGLE PERF]",perf);perfLogTime=performance.now();}}if(started&&!paused)update(dt,now);else if(!started&&camera){if(showcaseActor&&!matchMedia("(prefers-reduced-motion: reduce)").matches)animateHumanoid(showcaseActor,dt,{speed:0,state:"idle"});if(!matchMedia("(prefers-reduced-motion: reduce)").matches){menuDrift=now*.00012;camera.position.set(Math.sin(menuDrift)*.75,3.2+Math.sin(menuDrift*1.7)*.12,11.5);camera.lookAt(0,2.2,-9);const glow=.88+Math.sin(now*.006)*.055+Math.sin(now*.017)*.025;materials.lamp.color.setRGB(.88*glow,.62*glow,.39*glow);}else{camera.position.set(0,3.2,11.5);camera.lookAt(0,2.2,-9);}}worldArt?.update(dt,now,matchMedia("(prefers-reduced-motion: reduce)").matches);updateRain(dt);if(renderer&&scene){if(graphicsEnhancer)graphicsEnhancer.render();else renderer.render(scene,camera)}};frame();}
function showMissionDialogue(eventName){const line=getMissionDialogue(CURRENT_MISSION,eventName);if(!line)return;subtitle.innerHTML="<small>"+line.speaker+"</small><p>— "+line.text+"</p>";if(eventName==="thomas-questioned"&&cameraRig&&started){cameraRig.setOTS(player.position,yaw,thomasActor.position,2.8);otsActorTimer=2.8;if(showcaseActor){showcaseActor.position.copy(player.position);showcaseActor.rotation.y=yaw;showcaseActor.visible=true;}}}
function openDoc(){if(docOpen)return;if(nearThomas){objectiveStage=3;writeSave();document.getElementById("objectiveText").textContent="Задача выполнена";showMissionDialogue("thomas-questioned");interaction.style.display="none";useBtn.textContent="ОСМОТРЕТЬ";playTone(330,.25,.06);return}if(!nearDocument)return;docOpen=true;objectiveStage=1;documentPanel.classList.remove("hidden");showMissionDialogue("document-inspected");document.getElementById("objectiveText").textContent=CURRENT_MISSION.objective.steps[1].text;playTone(220,.16,.06);}
function closeDoc(){docOpen=false;objectiveStage=2;writeSave();documentPanel.classList.add("hidden");showMissionDialogue("document-closed");document.getElementById("objectiveText").textContent=CURRENT_MISSION.objective.steps[2].text;playTone(165,.2,.05)}
function readSave(){try{const raw=localStorage.getItem("deadAngleSave");if(!raw)return null;const data=JSON.parse(raw);return data&&(data.version===1||data.version===2)?data:null}catch(e){return null}}
function writeSave(){try{if(weaponSystem){ammo=weaponSystem.state.ammo;reserveAmmo=Infinity;}const weapons=weaponSystem?Object.fromEntries(Object.entries(weaponSystem.states).map(([id,v])=>[id,{ammo:v.ammo,reserve:v.reserve}])):null;const activeWeapon=weaponSystem?weaponSystem.active:"rifle";localStorage.setItem("deadAngleSave",JSON.stringify({version:2,stage:objectiveStage,x:player?player.position.x:0,y:player?player.position.y:0,vy:player?.userData.jumpVelocity||0,z:player?player.position.z:5,yaw,pitch,health:playerHealth,armor:playerArmor,weapons,activeWeapon,ammo,reserveAmmo,updated:Date.now()}));refreshContinue()}catch(e){console.warn("[DEAD ANGLE] Не удалось сохранить прогресс",e)}}
function refreshContinue(){const save=readSave(),btn=document.getElementById("continueBtn"),meta=document.getElementById("continueMeta");if(!btn||!meta)return;btn.hidden=!save;btn.disabled=!save;meta.textContent=save?"МИССИЯ 01 · ПРОГРЕСС СОХРАНЁН":"СОХРАНЕНИЕ НЕ НАЙДЕНО";}
function showMenu(){document.getElementById("game")?.classList.remove("in-game");paused=false;document.getElementById("pauseOverlay")?.classList.remove("visible");startScreen.classList.remove("launching","is-subpage");startScreen.style.display="flex";startScreen.style.visibility="visible";startScreen.style.opacity="1";startScreen.style.pointerEvents="auto";window.dispatchEvent(new Event("deadangle-return-menu"));}
function startGame(resume=false){
 if(!startupReady||!player||!player.position){console.error("[JOHN GRAVES] Запуск отклонён: сцена не готова",startupError);if(window.showRetryBar)window.showRetryBar("СЦЕНА НЕ ЗАГРУЖЕНА: "+(startupError?startupError.message||String(startupError):"инициализация ещё не завершена"));window.dispatchEvent(new Event("deadangle-start-rejected"));return;}
 const save=resume&&!arenaMode?readSave():null;
 docOpen=false;paused=false;arenaRoundOver=false;arenaRoundRestartTimer=0;arenaRoundNumber=1;document.getElementById("pauseOverlay")?.classList.remove("visible");documentPanel.classList.add("hidden");crouching=false;playerDeadTimer=0;gameHUD?.setCrouch(false);setAim(false);started=true;document.getElementById("game")?.classList.add("in-game");
 if(arenaMode){if(scene.background?.set)scene.background.set(0x87969a);else scene.background=new THREE.Color(0x87969a);if(scene.fog){scene.fog.color.set(0x87969a);scene.fog.density=.0042;}if(storyHemisphereLight)storyHemisphereLight.intensity=0;if(mainDirectionalLight)mainDirectionalLight.intensity=0;if(arenaWorld?.lights){arenaWorld.lights.fill.intensity=.78;arenaWorld.lights.key.intensity=.82;}if(graphicsEnhancer?.sky)graphicsEnhancer.sky.visible=false;}else{if(scene.background?.set)scene.background.set(CURRENT_MAP.background);else scene.background=new THREE.Color(CURRENT_MAP.background);if(scene.fog){scene.fog.color.set(CURRENT_MAP.fogColor);scene.fog.density=.0105;}if(storyHemisphereLight)storyHemisphereLight.intensity=1.02;if(mainDirectionalLight)mainDirectionalLight.intensity=1.08;if(arenaWorld?.lights){arenaWorld.lights.fill.intensity=0;arenaWorld.lights.key.intensity=0;}if(graphicsEnhancer?.sky)graphicsEnhancer.sky.visible=true;}if(showcaseActor)showcaseActor.visible=false;if(playerShadow)playerShadow.visible=true;
 if(arenaWorld)arenaWorld.group.visible=arenaMode;if(storyWorld)storyWorld.visible=!arenaMode;
 if(enemySystem){const botCount=Math.max(1,Math.min(16,Number(localStorage.getItem("deadAngleBotCount"))||5));arenaTeamSize=Math.max(1,Math.min(8,Number(localStorage.getItem("deadAngleTeamSize"))||5));const difficulty=localStorage.getItem("deadAngleBotDifficulty")||"normal";enemySystem.units.forEach(unit=>{const botIndex=unit.id.startsWith("arena-bot-")?Number(unit.id.slice(-2)):0;if(!arenaMode){unit.enabled=!unit.id.startsWith("arena-bot-");unit.team="hostile";}else if(!unit.id.startsWith("arena-bot-")){unit.enabled=false;}else if(arenaTeamMode){const ally=botIndex<=7&&botIndex<arenaTeamSize;const enemy=botIndex>=8&&botIndex<8+arenaTeamSize;unit.enabled=ally||enemy;unit.team=ally?"blue":enemy?"red":"spectator";unit.respawn=false;unit.callSign=(ally?"ALPHA ":"BRAVO ")+String(ally?botIndex:botIndex-7).padStart(2,"0");}else{unit.enabled=botIndex>0&&botIndex<=botCount;unit.team="red";unit.respawn=false;unit.callSign="HOSTILE "+String(botIndex).padStart(2,"0");}});enemySystem.setTeamMode(arenaTeamMode);enemySystem.setDifficulty(difficulty);enemySystem.refreshOccluders();if(arenaMode)enemySystem.buildNavigation(arenaWorld.bounds,1.15);enemySystem.reset();enemySystem.units.forEach(unit=>{unit.actor.visible=unit.enabled;});}
 if(weaponSystem){weaponSystem.root.visible=true;weaponSystem.reset();if(gameInput)gameInput.slotIndex=0;}
 startScreen.style.display="none";subtitle.style.display=arenaMode?"none":(showSubtitles?"block":"none");startAudio();
 playerVelocity.set(0,0,0);pitch=0;playerHealth=100;playerArmor=50;player.userData.isDead=false;crouching=false;gameHUD?.hideDeath();gameHUD?.setHealth(playerHealth,playerArmor);decalPool?.clear();
 if(arenaMode){
  const spawn=arenaWorld.spawns.player;const playerSpawn=arenaTeamMode?[-36*MAP_ARENA_SCALE,0,0]:spawn.position;player.position.set(...playerSpawn);player.userData.isDead=false;player.userData.team="blue";player.userData.jumpVelocity=0;player.userData.onGround=true;yaw=spawn.yaw;objectiveStage=0;arenaKills=0;
  const score=document.getElementById("arenaKills");if(score)score.textContent="00";
  document.getElementById("objectiveText").textContent=arenaTeamMode?"УСТРАНЯЙТЕ КОМАНДУ BRAVO · БЕЗ ВОЗРОЖДЕНИЯ":"УСТРАНЯЙТЕ ПРОТИВНИКОВ · ВОЗРОЖДЕНИЕ ВКЛЮЧЕНО";
  document.getElementById("arenaHud")?.classList.add("visible");gameHUD?.showArena(true);arenaDeaths=0;arenaMatchTime=0;arenaHudTick=0;enemySystem?.units.forEach(unit=>{if(unit.id.startsWith("arena-bot-")){unit.kills=0;unit.deaths=0;}});syncArenaScoreboard();weaponSystem?.select("ak");if(gameInput)gameInput.slotIndex=weaponSystem.slots.indexOf("ak");updateAmmo();
 }else{
  document.getElementById("arenaHud")?.classList.remove("visible");gameHUD?.showArena(false);
  if(save){
   player.position.set(Number(save.x)||0,Number(save.y)||0,Number.isFinite(save.z)?save.z:5);yaw=Number(save.yaw)||0;pitch=Number(save.pitch)||0;
   playerHealth=Number.isFinite(save.health)?save.health:100;playerArmor=Number.isFinite(save.armor)?save.armor:50;
   if(weaponSystem){if(save.weapons)for(const id of Object.keys(weaponSystem.states)){const w=save.weapons[id];if(w)weaponSystem.states[id].ammo=Math.max(0,Math.min(WEAPON_DATA[id].mag,Number(w.ammo)||0));}else weaponSystem.states.ak.ammo=Number.isFinite(save.ammo)?Math.max(0,Math.min(WEAPON_DATA.ak.mag,save.ammo)):30;weaponSystem.select(WEAPON_DATA[save.activeWeapon]?save.activeWeapon:"ak");if(gameInput)gameInput.slotIndex=weaponSystem.slots.indexOf(weaponSystem.active);}
   objectiveStage=Math.min(3,Math.max(0,Number(save.stage)||0));
   if(objectiveStage>=2){document.getElementById("objectiveText").textContent=objectiveStage===3?"Задача выполнена":"Вернитесь к Томасу";subtitle.innerHTML=objectiveStage===3?"<small>АРХИВ</small><p>— Операция завершена. Запись сохранена.</p>":"<small>ТОМАС РИД</small><p>— Я знаю этот взгляд. Ты уже видел эту печать?</p>";}
   else{document.getElementById("objectiveText").textContent=CURRENT_MISSION.objective.steps[objectiveStage].text;showMissionDialogue(objectiveStage===1?"document-inspected":"mission-start");}
  }else{player.position.set(...CURRENT_MISSION.spawn.position);yaw=CURRENT_MISSION.spawn.yaw;objectiveStage=0;document.getElementById("objectiveText").textContent=CURRENT_MISSION.objective.steps[0].text;showMissionDialogue("mission-start");writeSave();}
  gameHUD?.setHealth(playerHealth,playerArmor);updateAmmo();
 }
 playTone(220,.08,.025);
}
function showMenuPage(page){const panel=document.getElementById("menuPanel"),sub=document.getElementById("menuSubpanel");if(!panel||!sub)return;panel.hidden=page!=="main";sub.hidden=page==="main";if(page==="main"){sub.innerHTML="";return}
if(page==="story"){const rows=MISSIONS.map(m=>{const available=m.id==="blind-spot";return '<div class="story-row '+(available?'active':'locked')+'"><b>'+String(m.num).padStart(2,"0")+'</b><span>'+m.title.toUpperCase()+'<small>'+m.teaser+'</small></span><em>'+(available?'ДОСТУПНО':'ЗАКРЫТО')+'</em></div>'}).join("");sub.innerHTML='<div class="panel-kicker">АРХИВ ОПЕРАЦИЙ <span>1919</span></div><h2>КАМПАНИЯ</h2><p>Пять дел, связанных исчезнувшим подразделением. Сейчас доступна первая операция.</p><div class="story-list">'+rows+'</div><div class="sub-actions"><button data-menu-action="newgame">НАЧАТЬ ОПЕРАЦИЮ ↗</button><button class="secondary" data-menu-action="back">НАЗАД</button></div>'}else if(page==="settings"){sub.innerHTML='<div class="panel-kicker">ПАРАМЕТРЫ СИСТЕМЫ <span>LOCAL</span></div><h2>НАСТРОЙКИ</h2><label>КАЧЕСТВО ГРАФИКИ<select id="qualitySetting"><option value="auto">АВТО</option><option value="low">НИЗКОЕ</option><option value="medium">СРЕДНЕЕ</option></select></label><label>ЛИМИТ КАДРОВ<select id="fpsSetting"><option value="30">30 FPS</option><option value="60">60 FPS</option></select></label><label>ЧУВСТВИТЕЛЬНОСТЬ ОБЗОРА<input id="sensitivitySetting" type="range" min="4" max="18" value="'+Math.round(lookSensitivity*1000)+'"><span class="setting-value" id="sensitivityValue">'+Math.round(lookSensitivity*1000)+'</span></label><label>ГРОМКОСТЬ<input id="volumeSetting" type="range" min="0" max="100" value="'+Math.round((localStorage.getItem("deadAngleVolume")===null?.55:Number(localStorage.getItem("deadAngleVolume")))*100)+'"><span class="setting-value" id="volumeValue">'+Math.round((localStorage.getItem("deadAngleVolume")===null?.55:Number(localStorage.getItem("deadAngleVolume")))*100)+'%</span></label><label>ЧУВСТВИТЕЛЬНОСТЬ ADS<input id="adsSensitivitySetting" type="range" min="3" max="12" value="7"><span class="setting-value" id="adsSensitivityValue">7</span></label><label>ИНВЕРСИЯ ОСИ Y<select id="invertYSetting"><option value="off">ВЫКЛЮЧЕНА</option><option value="on">ВКЛЮЧЕНА</option></select></label><label>СУБТИТРЫ<select id="subtitleSetting"><option value="on">ВКЛЮЧЕНЫ</option><option value="off">ВЫКЛЮЧЕНЫ</option></select></label><label>ЛЕВША: ДЖОЙСТИК СПРАВА<select id="handSetting"><option value="off">ВЫКЛЮЧЕНО</option><option value="on">ВКЛЮЧЕНО</option></select></label><div class="sub-actions"><button class="secondary" data-menu-action="back">НАЗАД</button></div>';bindSettings()}
else if(page==="controls"){sub.innerHTML='<div class="panel-kicker">ПАМЯТКА ОПЕРАТИВНИКА <span>FIELD MANUAL</span></div><h2>УПРАВЛЕНИЕ</h2><p><b>ТЕЛЕФОН</b> — левый джойстик: движение; свайп справа: обзор; кнопки: прицел, огонь, перезарядка. Контекстное действие появляется рядом с предметом или Томасом.</p><p><b>КОМПЬЮТЕР</b> — WASD: движение; мышь: обзор; E: действие; ЛКМ: огонь; ПКМ: прицел; R: перезарядка; C: присесть; Space: прыжок; Shift: бег.</p><div class="sub-actions"><button class="secondary" data-menu-action="back">НАЗАД</button></div>'}
else if(page==="about"){sub.innerHTML='<div class="panel-kicker">ДОСЬЕ ПРОЕКТА <span>BUILD 0.2.0</span></div><h2>JOHN GRAVES — DEAD ANGLE</h2><p>Тактический 3D-шутер на Three.js. Локальный Deathmatch: один игрок сражается с ботами в усадьбе Кронбурга.</p><p>Сейчас доступны настройка количества противников и выбор сложности. Сетевой режим не подключён.</p><div class="sub-actions"><button class="secondary" data-menu-action="back">НАЗАД</button></div>'}
else if(page==="bots"){
 const count=Math.max(1,Math.min(16,Number(localStorage.getItem("deadAngleBotCount"))||5));
 const teamSize=Math.max(1,Math.min(8,Number(localStorage.getItem("deadAngleTeamSize"))||5));
 const mode=localStorage.getItem("deadAngleArenaMode")||"dm";
 const difficulty=localStorage.getItem("deadAngleBotDifficulty")||"normal";
 const options=(max)=>Array.from({length:max},(_,i)=>"<option value='"+(i+1)+"'>"+(i+1)+"</option>").join("");
 sub.innerHTML="<div class='panel-kicker'>ЛОКАЛЬНАЯ ОПЕРАЦИЯ <span>PC · MANSION ESTATE</span></div><h2>НАСТРОЙКА БОЯ</h2><p>Выбери режим, размер состава и сложность противников.</p><div class='story-list'><div class='story-row active'><b>01</b><span>MANSION ESTATE<small>ЛОКАЛЬНЫЙ БОЙ С БОТАМИ</small></span><em>ДОСТУПНО</em></div></div><label>РЕЖИМ ИГРЫ<select id='arenaModeSetting'><option value='dm'>DEATHMATCH · ВСЕ ПРОТИВ ТЕБЯ</option><option value='team'>TEAM DEATHMATCH · КОМАНДА НА КОМАНДУ</option></select></label><label id='dmCountLabel'>КОЛИЧЕСТВО ПРОТИВНИКОВ<select id='botCountSetting'>"+options(16)+"</select></label><label id='teamCountLabel'>РАЗМЕР КАЖДОЙ КОМАНДЫ<select id='teamSizeSetting'>"+options(8)+"</select></label><label>УРОВЕНЬ СЛОЖНОСТИ<select id='botDifficultySetting'><option value='easy'>ЛЁГКИЙ</option><option value='normal'>НОРМАЛЬНЫЙ</option><option value='hard'>ВЫСОКИЙ</option><option value='expert'>ЭКСПЕРТ</option></select></label><p id='teamCompositionHint' class='setting-hint'>Ты против выбранного количества противников.</p><div class='sub-actions'><button data-menu-action='startbots'>НАЧАТЬ БОЙ ↗</button><button class='secondary' data-menu-action='back'>НАЗАД</button></div>";
 const modeSelect=sub.querySelector("#arenaModeSetting"),countSelect=sub.querySelector("#botCountSetting"),teamSelect=sub.querySelector("#teamSizeSetting"),difficultySelect=sub.querySelector("#botDifficultySetting");
 const dmLabel=sub.querySelector("#dmCountLabel"),teamLabel=sub.querySelector("#teamCountLabel"),hint=sub.querySelector("#teamCompositionHint");
 modeSelect.value=mode;countSelect.value=String(count);teamSelect.value=String(teamSize);difficultySelect.value=difficulty;
 const syncMode=()=>{const team=modeSelect.value==="team";dmLabel.hidden=team;teamLabel.hidden=!team;hint.textContent=team?"Ты + "+(Number(teamSelect.value)-1)+" союзников против "+teamSelect.value+" противников.":"Ты против "+countSelect.value+" противников.";};
 modeSelect.onchange=()=>{localStorage.setItem("deadAngleArenaMode",modeSelect.value);syncMode();};
 countSelect.onchange=()=>{localStorage.setItem("deadAngleBotCount",String(countSelect.value));syncMode();};
 teamSelect.onchange=()=>{localStorage.setItem("deadAngleTeamSize",String(teamSelect.value));syncMode();};
 difficultySelect.onchange=()=>localStorage.setItem("deadAngleBotDifficulty",difficultySelect.value);
 syncMode();
}else if(page==="online"){
 sub.innerHTML="<div class='panel-kicker'>СЕТЕВОЙ ПРОТОКОЛ <span>ПЛАН РАЗРАБОТКИ</span></div><h2>ОНЛАЙН</h2><p>Сетевой код, комнаты и синхронизация игроков ещё не подключены.</p><div class='sub-actions'><button class='secondary' data-menu-action='back'>НАЗАД</button></div>";
}}
function bindSettings(){const q=document.getElementById("qualitySetting"),fps=document.getElementById("fpsSetting"),sens=document.getElementById("sensitivitySetting"),vol=document.getElementById("volumeSetting"),subs=document.getElementById("subtitleSetting"),hand=document.getElementById("handSetting"),ads=document.getElementById("adsSensitivitySetting"),invert=document.getElementById("invertYSetting");if(!q)return;q.value=localStorage.getItem("deadAngleQuality")||"auto";fps.value=String(fpsLimit);subs.value=showSubtitles?"on":"off";hand.value=leftHanded?"on":"off";document.querySelector(".controls")?.classList.toggle("left-handed",leftHanded);if(ads){ads.value=String(Math.round((Number(localStorage.getItem("deadAngleAdsSensitivity"))||.7)*10));document.getElementById("adsSensitivityValue").textContent=ads.value;ads.oninput=()=>{const v=Number(ads.value)/10;localStorage.setItem("deadAngleAdsSensitivity",v);document.getElementById("adsSensitivityValue").textContent=ads.value;};}if(invert){invert.value=localStorage.getItem("deadAngleInvertY")||"off";invert.onchange=()=>localStorage.setItem("deadAngleInvertY",invert.value);}q.onchange=()=>{qualityMode=q.value;localStorage.setItem("deadAngleQuality",q.value);qualityScale=q.value==="low"?.65:q.value==="medium"?.9:Math.min(devicePixelRatio,pixelRatioCap());if(renderer){renderer.setPixelRatio(qualityScale);graphicsEnhancer?.setPixelRatio(renderer.getPixelRatio());graphicsEnhancer?.setQuality(qualityMode)}};fps.onchange=()=>{fpsLimit=Number(fps.value);localStorage.setItem("deadAngleFps",String(fpsLimit))};sens.oninput=()=>{lookSensitivity=Number(sens.value)/1000;localStorage.setItem("deadAngleSensitivity",sens.value);document.getElementById("sensitivityValue").textContent=sens.value};vol.oninput=()=>{const v=Number(vol.value)/100;localStorage.setItem("deadAngleVolume",v);if(masterGain)masterGain.gain.setTargetAtTime(window.deadAngleMuted?0:v, audioCtx.currentTime,.04);gameAudio?.setVolume(window.deadAngleMuted?0:v);document.getElementById("volumeValue").textContent=vol.value+"%"};subs.onchange=()=>{showSubtitles=subs.value==="on";localStorage.setItem("deadAngleSubtitles",showSubtitles?"on":"off");subtitle.style.display=showSubtitles?"":"none"};hand.onchange=()=>{leftHanded=hand.value==="on";localStorage.setItem("deadAngleLeftHanded",leftHanded?"on":"off");document.querySelector(".controls").classList.toggle("left-handed",leftHanded)}}
function pauseGame(){
 if(!started||paused||docOpen)return;
 paused=true;aiming=false;setAim(false);moveX=0;moveZ=0;playerVelocity.set(0,0,0);gameInput?.releaseAll();
 document.getElementById("pauseOverlay")?.classList.add("visible");
 if(audioCtx?.state==="running")audioCtx.suspend();
}
function resumeGame(){
 if(!started||!paused)return;
 paused=false;document.getElementById("pauseOverlay")?.classList.remove("visible");
 if(audioCtx?.state==="suspended")audioCtx.resume();
 lastFrameTime=0;clock?.getDelta();
}
document.getElementById("pauseBtn")?.addEventListener("click",pauseGame);
document.getElementById("resumeBtn")?.addEventListener("click",resumeGame);
window.addEventListener("keydown",event=>{
 if(event.code!=="Escape"||!started)return;
 event.preventDefault();
 if(docOpen){closeDoc();return;}
 if(paused)resumeGame();else pauseGame();
});
window.addEventListener("deadangle-death-menu",()=>{playerDeadTimer=0;started=false;gameHUD?.hideDeath();if(document.pointerLockElement)document.exitPointerLock();showMenu();});
window.addEventListener("deadangle-start",e=>{const mode=e.detail?.mode||"bots";arenaMode=mode==="bots"||mode==="team";arenaTeamMode=mode==="team";startGame(mode==="continue")});
window.addEventListener("deadangle-menu-action",e=>{const action=e.detail;document.querySelectorAll(".menu-choice").forEach(x=>x.classList.toggle("selected",x.dataset.menuAction===action));if(action==="continue"){if(readSave())startGame(true);else{showMenuPage("story");startScreen.classList.add("is-subpage")}}else if(action==="back"){showMenuPage("main");startScreen.classList.remove("is-subpage")}else if(action==="newgame")startGame(false);else{showMenuPage(action);startScreen.classList.add("is-subpage")}});

window.DEAD_ANGLE_CAMPAIGN=Object.freeze({missions:MISSIONS.map(m=>m.id),activeMission:CURRENT_MISSION.id,activeMap:CURRENT_MAP.id,mapModules:CURRENT_MAP.modules.length,bvh:!!BVHModule});
console.info("[DEAD ANGLE DATA]",window.DEAD_ANGLE_CAMPAIGN);
refreshContinue();document.querySelector(".controls")?.classList.toggle("left-handed",leftHanded);window.addEventListener("deadangle-audio-unlock",startAudio);
window.addEventListener("deadangle-mute",e=>{const muted=!!(e.detail&&e.detail.muted),volume=localStorage.getItem("deadAngleVolume")===null?.55:Number(localStorage.getItem("deadAngleVolume"));if(masterGain&&audioCtx)masterGain.gain.setTargetAtTime(muted?0:volume,audioCtx.currentTime,.06);gameAudio?.setVolume(muted?0:volume)});
document.getElementById("closeDoc").addEventListener("click",closeDoc);
// Обзор на телефоне выполняется свайпом по lookZone; отдельной кнопки lookBtn нет.
document.getElementById("fullscreenBtn").addEventListener("click",async()=>{try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();else await document.exitFullscreen()}catch(e){subtitle.innerHTML="<small>СИСТЕМА</small><p>Полноэкранный режим недоступен в этом браузере.</p>"}});
function stopAnimation(){if(animationFrame)cancelAnimationFrame(animationFrame);animationFrame=0;animationRunning=false;}
window.addEventListener("resize",resize,{passive:true});document.addEventListener("visibilitychange",()=>{if(document.hidden){stopAnimation();moveX=0;moveZ=0;gameInput?.releaseAll();if(started){writeSave();started=false;if(showcaseActor){showcaseActor.position.set(3.4,0,1.5);showcaseActor.rotation.y=0;showcaseActor.visible=true;}if(playerShadow)playerShadow.visible=false;if(reflectionActor)reflectionActor.visible=false;otsActorTimer=0;showMenu();}if(audioCtx&&audioCtx.state==="running")audioCtx.suspend();}else{if(audioCtx&&audioCtx.state==="suspended")audioCtx.resume();animate();}});
function startAudio(){if(audioCtx){if(audioCtx.state==="suspended")audioCtx.resume();gameAudio?.unlock();return;}try{audioCtx=new (window.AudioContext||window.webkitAudioContext)();audioCtx.resume();masterGain=audioCtx.createGain();const volume=localStorage.getItem("deadAngleVolume")===null?.55:Number(localStorage.getItem("deadAngleVolume"));masterGain.gain.value=window.deadAngleMuted?0:volume;masterGain.connect(audioCtx.destination);gameAudio=new GameAudio();gameAudio.setVolume(window.deadAngleMuted?0:volume);gameAudio.unlock();if(!gameAudio.available)loadGameSounds();const o=audioCtx.createOscillator(),g=audioCtx.createGain(),f=audioCtx.createBiquadFilter();o.type="triangle";o.frequency.value=48;f.type="lowpass";f.frequency.value=130;g.gain.value=.018;o.connect(f);f.connect(g);g.connect(masterGain||audioCtx.destination);o.start()}catch(e){audioCtx=null;gameAudio=null}}
function playDamageSound(){
 if(!audioCtx||audioCtx.state!=="running"||!masterGain)return;
 const now=audioCtx.currentTime;
 const osc=audioCtx.createOscillator(),thud=audioCtx.createGain(),filter=audioCtx.createBiquadFilter();
 osc.type="triangle";osc.frequency.setValueAtTime(142,now);osc.frequency.exponentialRampToValueAtTime(48,now+.15);
 filter.type="lowpass";filter.frequency.setValueAtTime(620,now);filter.frequency.exponentialRampToValueAtTime(130,now+.16);
 thud.gain.setValueAtTime(.2,now);thud.gain.exponentialRampToValueAtTime(.001,now+.17);
 osc.connect(filter);filter.connect(thud);thud.connect(masterGain);osc.start(now);osc.stop(now+.18);
 const length=Math.floor(audioCtx.sampleRate*.075),buffer=audioCtx.createBuffer(1,length,audioCtx.sampleRate),data=buffer.getChannelData(0);
 for(let i=0;i<length;i++){const t=i/length;data[i]=(Math.random()*2-1)*Math.pow(1-t,2);}
 const noise=audioCtx.createBufferSource(),crackFilter=audioCtx.createBiquadFilter(),crackGain=audioCtx.createGain();
 noise.buffer=buffer;crackFilter.type="bandpass";crackFilter.frequency.value=980;crackFilter.Q.value=.7;
 crackGain.gain.setValueAtTime(.11,now);crackGain.gain.exponentialRampToValueAtTime(.001,now+.075);
 noise.connect(crackFilter);crackFilter.connect(crackGain);crackGain.connect(masterGain);noise.start(now);noise.stop(now+.08);
}
function playTone(freq,duration,volume){if(!audioCtx)return;const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type="sine";o.frequency.setValueAtTime(freq,audioCtx.currentTime);g.gain.setValueAtTime(volume,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration);o.connect(g);g.connect(masterGain||audioCtx.destination);o.start();o.stop(audioCtx.currentTime+duration)}
function playStep(){if(audioCtx)playTone(78+Math.random()*22,.07,.018)}
try{buildWorld();animate()}catch(err){startupError=err;startupReady=false;console.error("[JOHN GRAVES] Ошибка запуска сцены:",err);const detail=err&&err.message?err.message:String(err);if(window.showRetryBar)window.showRetryBar("ОШИБКА ЗАПУСКА: "+detail);else if(loading)loading.textContent="ОШИБКА ЗАПУСКА: "+detail;}
