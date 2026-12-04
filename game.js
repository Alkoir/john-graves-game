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
const sceneRoot=document.getElementById("scene");
const loading=document.getElementById("loading");
const startScreen=document.getElementById("startScreen");
const subtitle=document.getElementById("subtitle");
const interaction=document.getElementById("interaction");
const modeLabel=document.getElementById("modeLabel");
const documentPanel=document.getElementById("document");
const aimBtn=document.getElementById("aimBtn");
const useBtn=document.getElementById("useBtn");
const stickZone=document.getElementById("stickZone");
const stickKnob=document.getElementById("stickKnob");
let renderer,scene,camera,player,clock,thomasActor,fpWeapon,muzzleFlash;
let started=false,aiming=false,nearDocument=false,nearThomas=false,docOpen=false,objectiveStage=0;
let yaw=0,pitch=0,moveX=0,moveZ=0,walkTime=0,audioCtx=null,lastStep=0,ammo=5,reserveAmmo=25,reloading=false,lastShot=0,fireKick=0,flashTimer=0;
const keys={};
const colliders=[];
const rain=[];
let playerLimbs=[];
const mat=(color,roughness=0.9,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
const materials={brick:mat(0x443c34),dark:mat(0x252923),metal:mat(0x343a38,.55,.65),rust:mat(0x694538,.8,.35),ground:mat(0x252923),wood:mat(0x514536),glass:mat(0x84908a,.25,.2),coat:mat(0x252a27),skin:mat(0x9a8068),lamp: new THREE.MeshBasicMaterial({color:0xe1a66a})};
function box(parent,x,y,z,w,h,d,material){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function cylinder(parent,x,y,z,r1,r2,h,material,segments=8){const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),material);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m}
function addBuilding(x,z,w,h,d,windows=true){box(scene,x,h/2,z,w,h,d,materials.brick);box(scene,x,h+.15,z,w+.35,.3,d+.35,materials.dark);for(let i=-1;i<=1;i++){if(windows){const win=box(scene,x+i*w*.27,h*.58,z-d/2-.015,w*.12,h*.19,.04,materials.dark);box(scene,win.position.x,h*.58,z-d/2-.04,.035,h*.2,.035,materials.rust)}}}
function makePlayer(){
 player=new THREE.Group();scene.add(player);
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.29,.5,4,9),materials.coat);torso.position.y=1.2;torso.castShadow=true;player.add(torso);
 const belt=box(player,0,.91,0,.5,.09,.34,materials.dark);
 const neck=cylinder(player,0,1.58,0,.09,.09,.18,materials.skin,9);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.205,14,12),materials.skin);head.position.y=1.79;head.castShadow=true;player.add(head);
 const cap=new THREE.Mesh(new THREE.CylinderGeometry(.225,.225,.11,12),materials.dark);cap.position.y=1.96;player.add(cap);
 const brim=box(player,0,1.91,-.19,.34,.045,.25,materials.dark);
 for(const side of [-1,1]){
  const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.115,.34,4,8),materials.dark);leg.position.set(side*.16,.48,0);leg.castShadow=true;player.add(leg);
  const boot=box(player,side*.16,.13,-.07,.22,.16,.38,materials.wood);
  const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.09,.34,4,8),materials.coat);arm.position.set(side*.37,1.22,-.01);arm.rotation.z=-side*.12;arm.castShadow=true;player.add(arm);
  playerLimbs.push({leg,arm,side});
 }
 const rifle=box(player,.12,1.38,-.48,.13,.13,1.05,materials.metal);rifle.rotation.x=-.06;
 box(player,.12,1.36,.02,.2,.2,.38,materials.wood);
 player.position.set(0,0,5);return player;
}
function createFirstPersonWeapon(){
 fpWeapon=new THREE.Group();camera.add(fpWeapon);fpWeapon.position.set(.34,-.31,-.62);fpWeapon.rotation.set(-.025,-.035,0);
 const steel=mat(0x303735,.42,.78),wood=mat(0x493a2a,.88),leather=mat(0x27251f);
 box(fpWeapon,0,0,0,.105,.12,.48,wood);
 box(fpWeapon,0,.015,-.27,.075,.075,.55,steel);
 cylinder(fpWeapon,0,.018,-.56,.025,.025,.55,steel,10).rotation.x=Math.PI/2;
 box(fpWeapon,0,.095,-.12,.13,.025,.16,steel);
 box(fpWeapon,0,-.11,.11,.09,.22,.12,wood);
 box(fpWeapon,-.12,-.02,.03,.18,.16,.22,leather);
 const sleeve=mat(0x252a27),skin=mat(0x927b63);
 const arm=box(fpWeapon,-.19,-.12,.18,.19,.18,.32,sleeve);arm.rotation.z=-.18;
 const hand=box(fpWeapon,-.1,-.055,-.08,.12,.09,.15,skin);
 muzzleFlash=new THREE.Group();muzzleFlash.position.set(0,.018,-.86);fpWeapon.add(muzzleFlash);
 const flashMat=new THREE.MeshBasicMaterial({color:0xffc36b,transparent:true,opacity:.95});
 const flash=new THREE.Mesh(new THREE.OctahedronGeometry(.105,0),flashMat);flash.scale.set(.7,.7,2.2);muzzleFlash.add(flash);
 const light=new THREE.PointLight(0xff9b42,0,3);light.position.set(0,0,-.72);muzzleFlash.add(light);muzzleFlash.userData.light=light;muzzleFlash.visible=false;
 fpWeapon.visible=false;
}
function updateAmmo(){document.getElementById("ammoNow").textContent=ammo;document.getElementById("ammoReserve").textContent=reserveAmmo}
function reloadWeapon(){
 if(reloading||ammo===5||reserveAmmo<=0||!started)return;
 reloading=true;subtitle.innerHTML="<small>ДЖОН ГРЕЙВС</small><p>— Перезаряжаю.</p>";
 document.getElementById("reloadBtn").classList.add("active");
 setTimeout(()=>{const need=5-ammo,take=Math.min(need,reserveAmmo);ammo+=take;reserveAmmo-=take;reloading=false;document.getElementById("reloadBtn").classList.remove("active");updateAmmo();},1250);
}
function gunSound(){
 if(!audioCtx)return;
 const now=audioCtx.currentTime;
 const length=Math.floor(audioCtx.sampleRate*.22),buffer=audioCtx.createBuffer(1,length,audioCtx.sampleRate),data=buffer.getChannelData(0);
 for(let i=0;i<length;i++){const t=i/length;data[i]=(Math.random()*2-1)*Math.pow(1-t,3);}
 const noise=audioCtx.createBufferSource(),filter=audioCtx.createBiquadFilter(),gain=audioCtx.createGain();
 noise.buffer=buffer;filter.type="lowpass";filter.frequency.setValueAtTime(1800,now);filter.frequency.exponentialRampToValueAtTime(180,now+.18);
 gain.gain.setValueAtTime(.48,now);gain.gain.exponentialRampToValueAtTime(.001,now+.22);
 noise.connect(filter);filter.connect(gain);gain.connect(audioCtx.destination);noise.start(now);noise.stop(now+.23);
 const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type="sine";o.frequency.setValueAtTime(95,now);o.frequency.exponentialRampToValueAtTime(38,now+.12);g.gain.setValueAtTime(.24,now);g.gain.exponentialRampToValueAtTime(.001,now+.14);o.connect(g);g.connect(audioCtx.destination);o.start(now);o.stop(now+.15);
}
function fireWeapon(){
 if(!started||docOpen||reloading||performance.now()-lastShot<320)return;
 if(!aiming)setAim(true);
 if(ammo<=0){subtitle.innerHTML="<small>ВИНТОВКА</small><p>— Пусто. Нужно перезарядить.</p>";playTone(105,.09,.04);return}
 ammo--;lastShot=performance.now();updateAmmo();gunSound();
 fireKick=1;flashTimer=.11;
 if(muzzleFlash){muzzleFlash.visible=true;muzzleFlash.userData.light.intensity=15;muzzleFlash.scale.setScalar(1.25)}
 const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(0,0),camera);const hits=ray.intersectObjects(scene.children,true).filter(h=>h.object!==player&&h.object!==fpWeapon&&h.object!==thomasActor);
 if(hits.length){const hit=hits[0];const mark=new THREE.Mesh(new THREE.SphereGeometry(.045,6,5),new THREE.MeshBasicMaterial({color:0x9b6547}));mark.position.copy(hit.point);mark.position.add(hit.face.normal.clone().multiplyScalar(.012));scene.add(mark);setTimeout(()=>scene.remove(mark),4500)}
}
function updateCompass(){
 const target=objectiveStage>=2?thomasActor.position:new THREE.Vector3(0,0,-5);
 const dx=target.x-player.position.x,dz=target.z-player.position.z;
 const bearing=Math.atan2(dx,-dz);
 let relative=bearing-yaw;while(relative>Math.PI)relative-=Math.PI*2;while(relative<-Math.PI)relative+=Math.PI*2;
 document.getElementById("compassNeedle").style.transform="translateX(-50%) rotate("+(-relative)+"rad)";
 const degrees=(Math.round((bearing*180/Math.PI+360)%360/45)*45)%360;
 document.getElementById("bearing").textContent=["N","NE","E","SE","S","SW","W","NW"][Math.round(degrees/45)%8];
 document.getElementById("compassTarget").textContent=objectiveStage===3?"ЗАДАЧА ВЫПОЛНЕНА":objectiveStage>=2?"ЦЕЛЬ · ТОМАС":"ЦЕЛЬ · ПОРТФЕЛЬ";
}

function buildWorld(){
 scene=new THREE.Scene();scene.background=new THREE.Color(0x343a38);scene.fog=new THREE.FogExp2(0x343a38,.018);
 camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.1,180);
 renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,powerPreference:"high-performance"});renderer.setPixelRatio(Math.min(devicePixelRatio,.85));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=false;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.45;sceneRoot.appendChild(renderer.domElement);
 scene.add(new THREE.HemisphereLight(0xb8c5c5,0x51483b,1.8));const moon=new THREE.DirectionalLight(0xc4d0d0,2.0);moon.position.set(-12,22,10);moon.castShadow=true;moon.shadow.mapSize.set(1024,1024);moon.shadow.camera.left=-30;moon.shadow.camera.right=30;moon.shadow.camera.top=30;moon.shadow.camera.bottom=-30;scene.add(moon);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(100,100),materials.ground);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
 const paving=mat(0x343630),curb=mat(0x49483f),mud=mat(0x292b26);
 for(let z=-25;z<=17;z+=4)box(scene,0,.018,z,19,.035,3.8,paving);
 box(scene,-9.6,.12,-4,.2,.24,44,curb);box(scene,9.6,.12,-4,.2,.24,44,curb);
 for(let z=-24;z<=16;z+=4)box(scene,0,.04,z,18.8,.025,.035,materials.dark);
 // Loading platforms, guard hut, stacked timber and perimeter fence make the yard legible.
 addBuilding(-15,-13,10,8,10,false);addBuilding(15,-22,10,10,12,false);
 box(scene,-8,.48,-10,3,.9,13,materials.dark);box(scene,-8,.98,-10,3.2,.12,13,materials.rust);
 const hut=box(scene,8,1.5,-17,3.2,3,3.2,materials.wood);box(scene,8,3.1,-17,3.5,.2,3.5,materials.dark);
 box(scene,8,2,-15.35,1.1,.8,.08,materials.glass);
 for(let z=-22;z<17;z+=4){cylinder(scene,-10,1.1,z,.07,.07,2.2,materials.wood);cylinder(scene,10,1.1,z,.07,.07,2.2,materials.wood);box(scene,-10,1.9,z,.08,.08,.08,materials.rust);box(scene,10,1.9,z,.08,.08,.08,materials.rust)}
 for(let i=0;i<5;i++){box(scene,-6.8+i*.8,.55,4, .72,1.1,.72,materials.wood);box(scene,-6.8+i*.8,1.15,4,.72,.08,.72,materials.rust)}
 // Warm route lamps guide the player from the entry to the satchel.
 for(const z of [3,-1,-5,-9,-13]){const beacon=new THREE.PointLight(0xc78a55,3.5,7,2);beacon.position.set(1.8,2.8,z);scene.add(beacon);cylinder(scene,1.8,1.4,z,.045,.045,2.8,materials.metal);box(scene,1.8,2.85,z,.22,.12,.22,materials.lamp);}
 // Factory blocks and loading yard
 addBuilding(-15,-12,18,13,12);addBuilding(14,-19,20,17,13);addBuilding(-22,12,12,9,18,false);
 for(let z=-35;z<28;z+=2.4){box(scene,3,.06,z,.12,.12,2,materials.metal);box(scene,5,.06,z,.12,.12,2,materials.metal)}
 for(let z=-28;z<24;z+=18){const wagon=box(scene,4.1,1.45,z,2.8,2.4,9,materials.rust);box(scene,4.1,2.7,z,2.9,.18,9,materials.dark);for(let zz of [-3,3])for(let s of [-1,1])cylinder(scene,4.1+s*1.35,.52,z+zz,.42,.42,.22,materials.metal,12)}
 // Cargo crates, barriers, pipes
 for(let i=0;i<12;i++){const x=-8+(i%4)*2.2,z=-5+Math.floor(i/4)*3.0;box(scene,x,.7,z,1.5,1.4,1.5,materials.wood);box(scene,x,.7,z-.77,1.35,.06,.04,materials.rust)}
 for(let i=0;i<7;i++){cylinder(scene,-10+i*1.4,.38,9,.38,.38,2.2,materials.metal,10).rotation.z=Math.PI/2}
 // Lamp posts
 for(const [x,z] of [[-9,-2],[10,-7],[-17,17],[18,7]]){cylinder(scene,x,3,z,.09,.09,6,materials.metal);box(scene,x,6,z,.8,.12,.35,materials.dark);const glow=new THREE.PointLight(0xd49a62,26,13,2);glow.position.set(x,5.7,z);scene.add(glow);box(scene,x,5.55,z,.28,.18,.24,materials.lamp)}
 // Telegraph poles
 for(let z=-24;z<25;z+=12){cylinder(scene,10,3,z,.12,.15,6,materials.wood);box(scene,10,5.8,z,2.2,.12,.12,materials.wood)}
 // distant skyline silhouettes
 for(let i=0;i<22;i++){const x=-35+i*3.3,z=-38-Math.random()*8,h=4+Math.random()*11;box(scene,x,h/2,z,2.7,h,2.4,materials.dark)}
 // document satchel objective
 const satchel=new THREE.Group();satchel.position.set(0,0,-5);scene.add(satchel);box(satchel,0,.22,0,.85,.42,.55,materials.rust);box(satchel,0,.46,0,.72,.08,.5,materials.wood);cylinder(satchel,0,.5,0,.04,.04,.7,materials.metal,6).rotation.z=Math.PI/2;
 const marker=new THREE.PointLight(0xc27b55,8,4);marker.position.set(0,1.2,0);satchel.add(marker);satchel.userData.objective=true;
 // Thomas Reed, waiting beside a crate
 thomasActor=new THREE.Group();const thomas=thomasActor;scene.add(thomas);thomas.position.set(-2,0,-2);const tm=materials;box(thomas,0,1.1,0,.55,.95,.32,tm.dark);cylinder(thomas,0,1.8,0,.2,.2,.28,tm.skin);box(thomas,0,1.98,0,.45,.12,.45,tm.dark);for(let s of [-1,1])box(thomas,s*.16,.42,0,.2,.75,.24,tm.metal);
 // Rain
 const rainGeo=new THREE.BufferGeometry(),positions=new Float32Array(320*3);for(let i=0;i<320;i++){positions[i*3]=(Math.random()-.5)*55;positions[i*3+1]=Math.random()*24;positions[i*3+2]=(Math.random()-.5)*55}rainGeo.setAttribute("position",new THREE.BufferAttribute(positions,3));const rainMat=new THREE.PointsMaterial({color:0x9da9a8,size:.045,transparent:true,opacity:.48});const rainPoints=new THREE.Points(rainGeo,rainMat);scene.add(rainPoints);rain.push(rainPoints);
 makePlayer();createFirstPersonWeapon();clock=new THREE.Clock();updateAmmo();loading.style.display="none";resize();
}
function resize(){if(!renderer)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,.85))}
function setAim(on){aiming=on;player.visible=!on;fpWeapon.visible=on;aimBtn.classList.toggle("active",on);modeLabel.textContent=on?"КАМЕРА · ОТ ПЕРВОГО ЛИЦА":"КАМЕРА · ОТ ТРЕТЬЕГО ЛИЦА";document.getElementById("crosshair").style.opacity=on?".95":".5"}
function updateCamera(dt){const target=new THREE.Vector3(player.position.x,player.position.y+(aiming?1.7:1.65),player.position.z);let desired;if(aiming){desired=target.clone().add(new THREE.Vector3(Math.sin(yaw)*.08,0,Math.cos(yaw)*.08));}else{const behind=new THREE.Vector3(Math.sin(yaw)*5,2.6,Math.cos(yaw)*5);desired=target.clone().add(behind)}camera.position.lerp(desired,1-Math.exp(-8*dt));if(aiming){camera.position.copy(target).add(new THREE.Vector3(0,.08,0));}const look=target.clone().add(new THREE.Vector3(-Math.sin(yaw)*8,aiming ? 0 : -0.2,-Math.cos(yaw)*8));look.y+=pitch;camera.lookAt(look);player.rotation.y=yaw}
function update(dt){if(!started||docOpen)return;const forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)+moveZ;const side=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+moveX;const length=Math.hypot(forward,side);if(length>.05){const f=forward/Math.max(1,length),s=side/Math.max(1,length),speed=aiming?1.7:2.8;player.position.x+= (Math.cos(yaw)*s-Math.sin(yaw)*f)*speed*dt;player.position.z+= (-Math.sin(yaw)*s-Math.cos(yaw)*f)*speed*dt;player.position.x=THREE.MathUtils.clamp(player.position.x,-8.7,8.7);player.position.z=THREE.MathUtils.clamp(player.position.z,-24,17);player.position.y=0;walkTime+=dt*10;playerLimbs.forEach(l=>{l.leg.rotation.x=Math.sin(walkTime)*.45*l.side;l.arm.rotation.x=-l.leg.rotation.x*.45});if(audioCtx&&performance.now()-lastStep>390){playStep();lastStep=performance.now()}}else{player.position.y=0;playerLimbs.forEach(l=>{l.leg.rotation.x=THREE.MathUtils.lerp(l.leg.rotation.x,0,dt*8);l.arm.rotation.x=THREE.MathUtils.lerp(l.arm.rotation.x,0,dt*8)})}
 const dx=player.position.x,dz=player.position.z+5;nearDocument=Math.hypot(dx,dz)<2.7;nearThomas=objectiveStage===2&&Math.hypot(player.position.x-thomasActor.position.x,player.position.z-thomasActor.position.z)<2.5;const canUse=!docOpen&&(nearDocument||nearThomas);interaction.style.display=canUse?"block":"none";interaction.textContent=nearThomas?"НАЖМИТЕ «ПОГОВОРИТЬ»":"НАЖМИТЕ «ОСМОТРЕТЬ»";useBtn.textContent=nearThomas?"ГОВОРИТЬ":"ОСМОТРЕТЬ";useBtn.classList.toggle("active",canUse);if(nearThomas)document.getElementById("objectiveText").textContent="Поговорите с Томасом";
 updateCamera(dt);
 updateCompass();
 if(fpWeapon){fireKick=Math.max(0,fireKick-dt*8);fpWeapon.position.set(.28+fireKick*.025,-.29-fireKick*.025,-.58+fireKick*.11);fpWeapon.rotation.x=-.025-fireKick*.11;if(muzzleFlash){flashTimer=Math.max(0,flashTimer-dt);muzzleFlash.visible=flashTimer>0;muzzleFlash.userData.light.intensity=flashTimer>0?15*(flashTimer/.11):0;muzzleFlash.scale.setScalar(.7+flashTimer*5)}}
 const p=rain[0].geometry.attributes.position;for(let i=0;i<p.count;i++){let y=p.getY(i)-dt*17;if(y<0)y=22;p.setY(i,y)}p.needsUpdate=true;
}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock?clock.getDelta():.016,.04);update(dt);if(renderer&&scene)renderer.render(scene,camera)}
function openDoc(){if(docOpen)return;if(nearThomas){objectiveStage=3;document.getElementById("objectiveText").textContent="Задача выполнена";subtitle.innerHTML="<small>ТОМАС РИД</small><p>— Ты узнал этот номер? Грейвс… что произошло в ноябре?</p>";interaction.style.display="none";useBtn.textContent="ОСМОТРЕТЬ";playTone(330,.25,.06);return}if(!nearDocument)return;docOpen=true;objectiveStage=1;documentPanel.classList.remove("hidden");subtitle.innerHTML="<small>ДЖОН ГРЕЙВС</small><p>— ER-17… Я видел этот номер раньше.</p>";document.getElementById("objectiveText").textContent="Изучите документы";playTone(220,.16,.06)}
function closeDoc(){docOpen=false;objectiveStage=2;documentPanel.classList.add("hidden");subtitle.innerHTML="<small>ТОМАС РИД</small><p>— Что там, Грейвс? Ты побледнел.</p>";document.getElementById("objectiveText").textContent="Вернитесь к Томасу";playTone(165,.2,.05)}
document.getElementById("startBtn").addEventListener("click",()=>{started=true;startScreen.style.display="none";subtitle.style.display="block";startAudio();subtitle.innerHTML="<small>ТОМАС РИД</small><p>— Вон тот вагон. Маркировка старого имперского снабжения. Проверь портфель у ящиков.</p>";});
aimBtn.addEventListener("click",()=>setAim(!aiming));useBtn.addEventListener("click",openDoc);document.getElementById("fireBtn").addEventListener("click",fireWeapon);document.getElementById("reloadBtn").addEventListener("click",reloadWeapon);document.getElementById("closeDoc").addEventListener("click",closeDoc);
document.getElementById("lookBtn").addEventListener("click",()=>{yaw+=Math.PI/4});
document.getElementById("fullscreenBtn").addEventListener("click",async()=>{try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();else await document.exitFullscreen()}catch(e){subtitle.innerHTML="<small>СИСТЕМА</small><p>Полноэкранный режим недоступен в этом браузере.</p>"}});
window.addEventListener("keydown",e=>{keys[e.code]=true;if(e.code==="KeyR")reloadWeapon();if(e.code==="Space")fireWeapon();if(e.code==="KeyE")openDoc();if(e.code==="Escape"&&docOpen)closeDoc();if(e.code==="MouseRight")setAim(true)});
window.addEventListener("keyup",e=>{keys[e.code]=false});window.addEventListener("mousedown",e=>{if(e.button===0&&started&&aiming)fireWeapon()});
let dragging=false,lastX=0;window.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"&&e.target.closest("#scene")){dragging=true;lastX=e.clientX}});window.addEventListener("pointerup",()=>dragging=false);window.addEventListener("pointermove",e=>{if(dragging&&e.pointerType==="mouse"){yaw+=(e.clientX-lastX)*.004;lastX=e.clientX}});
let lookPointer=null,lastLookX=0,lastLookY=0;const lookZone=document.getElementById("lookZone");lookZone.addEventListener("pointerdown",e=>{if(e.pointerType!=="mouse"){lookPointer=e.pointerId;lastLookX=e.clientX;lastLookY=e.clientY;lookZone.setPointerCapture(e.pointerId);e.preventDefault()}});lookZone.addEventListener("pointermove",e=>{if(e.pointerId===lookPointer){const dx=e.clientX-lastLookX,dy=e.clientY-lastLookY;yaw-=dx*.009;pitch=THREE.MathUtils.clamp(pitch-dy*.007,-.75,.75);lastLookX=e.clientX;lastLookY=e.clientY;e.preventDefault()}});function stopLook(e){if(e.pointerId===lookPointer)lookPointer=null}lookZone.addEventListener("pointerup",stopLook);lookZone.addEventListener("pointercancel",stopLook);
let stickPointer=null;stickZone.addEventListener("pointerdown",e=>{stickPointer=e.pointerId;stickZone.setPointerCapture(e.pointerId);moveStick(e)});stickZone.addEventListener("pointermove",e=>{if(e.pointerId===stickPointer)moveStick(e)});function moveStick(e){const r=stickZone.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let x=e.clientX-cx,y=e.clientY-cy;const max=34,len=Math.hypot(x,y);if(len>max){x=x/len*max;y=y/len*max}stickKnob.style.transform=`translate(${x}px,${y}px)`;moveX=x/max;moveZ=-y/max}function resetStick(){stickPointer=null;moveX=0;moveZ=0;stickKnob.style.transform="translate(0,0)"}stickZone.addEventListener("pointerup",resetStick);stickZone.addEventListener("pointercancel",resetStick);
window.addEventListener("resize",resize);
function startAudio(){if(audioCtx)return;try{audioCtx=new (window.AudioContext||window.webkitAudioContext)();audioCtx.resume();const o=audioCtx.createOscillator(),g=audioCtx.createGain(),f=audioCtx.createBiquadFilter();o.type="triangle";o.frequency.value=48;f.type="lowpass";f.frequency.value=130;g.gain.value=.018;o.connect(f);f.connect(g);g.connect(audioCtx.destination);o.start()}catch(e){audioCtx=null}}
function playTone(freq,duration,volume){if(!audioCtx)return;const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type="sine";o.frequency.setValueAtTime(freq,audioCtx.currentTime);g.gain.setValueAtTime(volume,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+duration);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+duration)}
function playStep(){if(audioCtx)playTone(78+Math.random()*22,.07,.018)}
try{buildWorld();animate()}catch(err){loading.textContent="ОШИБКА 3D: "+err.message;console.error(err)}
