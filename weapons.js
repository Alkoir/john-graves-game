// Оружие: GLB-модели, процедурный fallback, отдача, ADS и hitscan.
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
export const WEAPON_DATA=Object.freeze({
 luger:{id:"luger",category:"pistol",label:"LUGER",mag:8,reserve:Infinity,rate:260,reload:1450,spread:.011,adsSpread:.003,recoil:.052,fov:48,damage:31,pellets:1,flashSize:.72},
 detective:{id:"detective",category:"pistol",label:"DETECTIVE",mag:6,reserve:Infinity,rate:430,reload:1900,spread:.014,adsSpread:.004,recoil:.105,fov:47,damage:46,pellets:1,flashSize:.82},
 colt1911:{id:"colt1911",category:"pistol",label:"1911",mag:7,reserve:Infinity,rate:245,reload:1350,spread:.01,adsSpread:.0028,recoil:.062,fov:48,damage:35,pellets:1,flashSize:.72},
 handcannon:{id:"handcannon",category:"pistol",label:"HANDCANNON",mag:6,reserve:Infinity,rate:520,reload:1900,spread:.016,adsSpread:.005,recoil:.18,fov:45,damage:62,pellets:1,flashSize:.95},
 sawn_off:{id:"sawn_off",category:"shotgun",label:"SAWN-OFF",mag:2,reserve:Infinity,rate:760,reload:2100,spread:.095,adsSpread:.07,recoil:.2,fov:43,damage:8,pellets:9,flashSize:1.1},
 hunting_shotgun:{id:"hunting_shotgun",category:"shotgun",label:"HUNTING SHOTGUN",mag:2,reserve:Infinity,rate:680,reload:2200,spread:.075,adsSpread:.055,recoil:.17,fov:43,damage:9,pellets:8,flashSize:1.08},
 stubby_pump:{id:"stubby_pump",category:"shotgun",label:"STUBBY PUMP",mag:5,reserve:Infinity,rate:820,reload:2450,spread:.082,adsSpread:.06,recoil:.16,fov:43,damage:8,pellets:9,flashSize:1.05},
 stock_pump:{id:"stock_pump",category:"shotgun",label:"STOCK PUMP",mag:8,reserve:Infinity,rate:850,reload:2600,spread:.075,adsSpread:.052,recoil:.145,fov:43,damage:8,pellets:9,flashSize:1.05},
 sterling:{id:"sterling",category:"smg",label:"STERLING",mag:34,reserve:Infinity,rate:92,reload:1750,spread:.018,adsSpread:.007,recoil:.035,fov:49,damage:19,pellets:1,automatic:true,flashSize:.8},
 uzi:{id:"uzi",category:"smg",label:"UZI",mag:32,reserve:Infinity,rate:78,reload:1650,spread:.022,adsSpread:.009,recoil:.04,fov:50,damage:18,pellets:1,automatic:true,flashSize:.78},
 vector:{id:"vector",category:"smg",label:"VECTOR",mag:25,reserve:Infinity,rate:48,reload:1550,spread:.016,adsSpread:.006,recoil:.022,fov:50,damage:17,pellets:1,automatic:true,flashSize:.76},
 ump:{id:"ump",category:"smg",label:"UMP",mag:30,reserve:Infinity,rate:105,reload:1800,spread:.016,adsSpread:.006,recoil:.032,fov:49,damage:22,pellets:1,automatic:true,flashSize:.82},
 semi_auto_rifle:{id:"semi_auto_rifle",category:"rifle",label:"M14",mag:20,reserve:Infinity,rate:175,reload:2100,spread:.009,adsSpread:.0018,recoil:.105,fov:42,damage:44,pellets:1,flashSize:1.02},
 aug:{id:"aug",category:"rifle",label:"AUG",mag:30,reserve:Infinity,rate:96,reload:2050,spread:.01,adsSpread:.0025,recoil:.055,fov:42,damage:32,pellets:1,automatic:true,flashSize:.95},
 ak:{id:"ak",category:"rifle",label:"AK",mag:30,reserve:Infinity,rate:105,reload:2150,spread:.014,adsSpread:.0035,recoil:.09,fov:42,damage:38,pellets:1,automatic:true,flashSize:1},
 m4:{id:"m4",category:"rifle",label:"M4",mag:30,reserve:Infinity,rate:88,reload:1950,spread:.009,adsSpread:.0022,recoil:.058,fov:42,damage:33,pellets:1,automatic:true,flashSize:.95}
});
function mergeBoxes(T,parent,parts,material){
 const pos=[],norm=[],uvs=[],colors=[];
 for(const part of parts){
  const source=new T.BoxGeometry(1,1,1),g=source.toNonIndexed();
  const matrix=new T.Matrix4().compose(new T.Vector3(part.x,part.y,part.z),new T.Quaternion().setFromEuler(new T.Euler(part.rx||0,part.ry||0,part.rz||0)),new T.Vector3(part.w,part.h,part.d));
  g.applyMatrix4(matrix);const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,color=new T.Color(part.color);
  for(let i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));norm.push(n.getX(i),n.getY(i),n.getZ(i));uvs.push(uv.getX(i),uv.getY(i));colors.push(color.r,color.g,color.b);}
  g.dispose();source.dispose();
 }
 const geometry=new T.BufferGeometry();geometry.setAttribute("position",new T.Float32BufferAttribute(pos,3));geometry.setAttribute("normal",new T.Float32BufferAttribute(norm,3));geometry.setAttribute("uv",new T.Float32BufferAttribute(uvs,2));geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));
 const mesh=new T.Mesh(geometry,material);mesh.castShadow=false;mesh.receiveShadow=false;parent.add(mesh);return mesh;
}
export class WeaponSystem{
 constructor(T,{camera,scene,onHit=()=>{},onAmmo=()=>{},onShot=()=>{},onShell=()=>{},onReload=()=>{},getMuzzleOrigin=()=>null,isTouch=false}={}){
  this.T=T;this.camera=camera;this.scene=scene;this.onHit=onHit;this.onAmmo=onAmmo;this.onShot=onShot;this.onShell=onShell;this.onReload=onReload;this.getMuzzleOrigin=getMuzzleOrigin;this.isTouch=isTouch;
  this.slots=Object.keys(WEAPON_DATA);this.states=Object.fromEntries(this.slots.map(id=>[id,{ammo:WEAPON_DATA[id].mag,reserve:WEAPON_DATA[id].reserve}]));
  this.active="luger";this.aim=false;this.reloading=false;this.reloadLeft=0;this.lastShot=-Infinity;this.kick=0;this.kickVelocity=0;this.flashLeft=0;this.bob=0;this.swayX=0;this.swayY=0;this.shells=[];this.tracers=[];this.assetMixers={};this.assetActions={};this.assetFallbacks={};this.assetRoots={};this.boltLeft=0;this.pumpLeft=0;this.slideLeft=0;this.triggerHeld=false;this.triggerLeft=0;this.autoHeat=0;
  this.root=new T.Group();this.root.name="weaponHolder";this.root.userData.noHit=true;this.root.position.set(.29,-.25,-.5);this.root.scale.setScalar(.88);camera.add(this.root);this.modelRoot=new T.Group();this.modelRoot.name="weaponModelRoot";this.root.add(this.modelRoot);this.assetContainers={};this.muzzlePositions=Object.fromEntries(this.slots.map(id=>[id,new T.Vector3(0,.02,-.62)]));this.switchProgress=1;this.switchOffset=0;this.parts={};this.animParts={};
  this.camera.layers.enable(1);
  // Отдельное освещение viewmodel: свет и его target движутся вместе с камерой.
  this.vmKey=new T.DirectionalLight(0xdfe6ff,2.8);this.vmKey.position.set(.5,1.2,.8);this.vmKey.layers.set(1);
  this.vmKeyTarget=new T.Object3D();this.vmKeyTarget.position.set(0,0,-1);this.vmKeyTarget.layers.set(1);
  camera.add(this.vmKey,this.vmKeyTarget);this.vmKey.target=this.vmKeyTarget;
  this.vmFill=new T.DirectionalLight(0x9a8b70,1.2);this.vmFill.position.set(-.8,.1,.6);this.vmFill.layers.set(1);
  this.vmFillTarget=new T.Object3D();this.vmFillTarget.position.set(0,0,-1);this.vmFillTarget.layers.set(1);
  camera.add(this.vmFill,this.vmFillTarget);this.vmFill.target=this.vmFillTarget;
  this.armMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.86});this.weaponMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.35});
  this.shellMaterial=new T.MeshStandardMaterial({color:0xb28b50,roughness:.65,metalness:.4});this.shellCapacity=isTouch?8:16;this.shellGeometry=new T.CylinderGeometry(.018,.018,.055,6);this.shellMesh=new T.InstancedMesh(this.shellGeometry,this.shellMaterial,this.shellCapacity);this.shellMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);this.shellMesh.userData.noHit=true;this.shellMesh.frustumCulled=false;this.shellDummy=new T.Object3D();for(let i=0;i<this.shellCapacity;i++){this.shellDummy.scale.set(0,0,0);this.shellDummy.updateMatrix();this.shellMesh.setMatrixAt(i,this.shellDummy.matrix);}this.shellMesh.instanceMatrix.needsUpdate=true;scene.add(this.shellMesh);this.raycaster=new T.Raycaster();this.raycaster.far=90;this.raycaster.firstHitOnly=true;
  this.build();this.root.traverse(o=>{if(o.isMesh)o.layers.set(1);});this.select("luger");this.root.visible=false;
 }
 buildHands(){
  const T=this.T;
  const sleeveMat=new T.MeshStandardMaterial({color:0x2a2a2a,roughness:.95});
  const gloveMat=new T.MeshStandardMaterial({color:0x29241e,roughness:.82});
  const cuffMat=new T.MeshStandardMaterial({color:0x171b19,roughness:.9});
  const makeCapsule=(group,a,b,r,material,radial=10)=>{
   const d=new T.Vector3().subVectors(b,a),len=d.length();
   const mesh=new T.Mesh(new T.CapsuleGeometry(r,Math.max(.005,len-r*2),4,radial),material);
   mesh.position.copy(a).add(b).multiplyScalar(.5);
   mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
   mesh.castShadow=false;mesh.receiveShadow=false;group.add(mesh);return mesh;
  };
  const createHand=(side)=>{
   const hand=new T.Group();hand.name=side<0?"left-viewmodel-hand":"right-viewmodel-hand";
   // Only the forearm is rendered: its elbow stays low and outboard, never near the camera centre.
   const elbow=new T.Vector3(side*(side>0?.35:.29),-.34,.34);
   const wrist=new T.Vector3(0,0,.035);
   makeCapsule(hand,elbow,wrist,.043,sleeveMat,10);
   const cuff=new T.Mesh(new T.CylinderGeometry(.043,.046,.052,10),cuffMat);
   cuff.position.set(0,0,.055);cuff.rotation.x=Math.PI/2;hand.add(cuff);
   const palm=new T.Mesh(new T.SphereGeometry(.047,12,9),gloveMat);
   palm.position.set(0,-.004,.005);palm.scale.set(1.08,.78,1.22);hand.add(palm);
   // Compact curled fingers sit on the grip side of the palm.
   for(let i=0;i<4;i++){
    const x=(i-1.5)*.019;
    const finger=new T.Mesh(new T.CapsuleGeometry(.009,.043,3,7),gloveMat);
    finger.position.set(x,-.027,-.031);finger.rotation.x=-.48;hand.add(finger);
    const tip=new T.Mesh(new T.SphereGeometry(.009,7,6),gloveMat);
    tip.position.set(x,-.039,-.059);hand.add(tip);
   }
   const thumb=new T.Mesh(new T.CapsuleGeometry(.011,.047,3,8),gloveMat);
   thumb.position.set(-side*.048,.004,-.008);thumb.rotation.z=side*.72;thumb.rotation.x=-.45;hand.add(thumb);
   hand.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;o.layers.set(1);}});
   this.root.add(hand);return hand;
  };
  this.leftHand=createHand(-1);this.rightHand=createHand(1);
  this.handBaseLeft=this.leftHand.position.clone();this.handBaseRight=this.rightHand.position.clone();
  this.fallbackGrips={};
  this.gripPoints={};
 }
 build(){
  const T=this.T;
  // Руки создаются buildHands() после сборки оружия.
  for(const id of this.slots){
   const g=new T.Group();this.modelRoot.add(g);this.parts[id]=g;
   let body=[],moving=null;
   if(WEAPON_DATA[id].category==="pistol"){
    body=[{x:0,y:-.015,z:0,w:.105,h:.13,d:.32,color:0x303735},{x:0,y:-.095,z:.075,w:.09,h:.18,d:.13,color:0x493a2a},{x:0,y:.015,z:-.23,w:.045,h:.05,d:.16,color:0x303735},{x:0,y:.049,z:-.19,w:.13,h:.018,d:.19,color:0x454d49},{x:0,y:.044,z:-.31,w:.052,h:.028,d:.055,color:0x171c1a},{x:0,y:-.205,z:.085,w:.105,h:.035,d:.115,color:0x262b29},{x:-.052,y:-.095,z:.075,w:.012,h:.105,d:.09,color:0x625342},{x:.052,y:-.095,z:.075,w:.012,h:.105,d:.09,color:0x625342},{x:0,y:.085,z:-.075,w:.035,h:.035,d:.045,color:0x737a73}];
    moving={x:0,y:.095,z:-.055,w:.105,h:.045,d:.22,color:0x303735};
   }else if(WEAPON_DATA[id].category==="rifle"){
    body=[{x:0,y:0,z:0,w:.12,h:.12,d:.48,color:0x493a2a},{x:0,y:.015,z:-.27,w:.075,h:.075,d:.55,color:0x303735},{x:0,y:.018,z:-.62,w:.04,h:.04,d:.5,color:0x303735},{x:0,y:.095,z:-.12,w:.13,h:.025,d:.16,color:0x303735},{x:0,y:-.11,z:.11,w:.09,h:.22,d:.12,color:0x493a2a}];
    moving={x:-.085,y:.105,z:-.16,w:.035,h:.045,d:.14,color:0x303735};
   }else if(WEAPON_DATA[id].category==="shotgun"){
    body=[{x:0,y:.015,z:-.27,w:.055,h:.055,d:.58,color:0x303735},{x:0,y:0,z:.04,w:.13,h:.13,d:.3,color:0x303735},{x:0,y:-.085,z:.13,w:.1,h:.17,d:.14,color:0x493a2a},{x:0,y:.085,z:-.12,w:.1,h:.035,d:.22,color:0x303735}];
    moving={x:0,y:.025,z:-.08,w:.105,h:.07,d:.16,color:0x493a2a};
   }else{
    body=[{x:0,y:0,z:.04,w:.13,h:.14,d:.34,color:0x303735},{x:0,y:.018,z:-.31,w:.045,h:.045,d:.48,color:0x303735},{x:0,y:.012,z:-.23,w:.105,h:.09,d:.25,color:0x493a2a},{x:0,y:0,z:.29,w:.11,h:.11,d:.24,color:0x493a2a},{x:0,y:.09,z:-.08,w:.12,h:.025,d:.18,color:0x303735}];
    moving={x:-.065,y:.105,z:-.04,w:.035,h:.035,d:.13,color:0x303735};
   }
   const fallback=new T.Group();g.add(fallback);this.assetFallbacks[id]=fallback;const assetContainer=new T.Group();assetContainer.name=id+"-asset-orientation";assetContainer.rotation.set(0,Math.PI,0);g.add(assetContainer);this.assetContainers[id]=assetContainer;
   mergeBoxes(T,fallback,body,this.weaponMaterial);
   const movingGroup=new T.Group();fallback.add(movingGroup);const movingMesh=mergeBoxes(T,movingGroup,[moving],this.weaponMaterial);
   this.animParts[id]={mesh:movingMesh,kind:id};
   // The complete low-poly pack is loaded once after all fallback viewmodels are built.
   g.visible=false;
  }
  this.loadWeaponPack();
  this.flash=new T.Group();this.flash.position.copy(this.muzzlePositions[this.active]);this.flash.layers.set(1);this.root.add(this.flash);
  // Короткая вспышка с мягким краем: не геометрический «кристалл», а градиентный спрайт.
  const flashCanvas=document.createElement("canvas");flashCanvas.width=flashCanvas.height=128;
  const fc=flashCanvas.getContext("2d"),fg=fc.createRadialGradient(64,64,2,64,64,62);
  fg.addColorStop(0,"rgba(255,255,235,1)");fg.addColorStop(.16,"rgba(255,220,145,.98)");
  fg.addColorStop(.38,"rgba(255,139,48,.78)");fg.addColorStop(.7,"rgba(219,65,20,.25)");fg.addColorStop(1,"rgba(120,25,8,0)");
  fc.fillStyle=fg;fc.fillRect(0,0,128,128);
  this.flashTexture=new T.CanvasTexture(flashCanvas);this.flashTexture.colorSpace=T.SRGBColorSpace;this.flashTexture.generateMipmaps=false;this.flashTexture.minFilter=T.LinearFilter;this.flashTexture.magFilter=T.LinearFilter;
  const flashMaterial=this.flashMaterial=new T.SpriteMaterial({map:this.flashTexture,color:0xffffff,transparent:true,opacity:.92,depthWrite:false,blending:T.AdditiveBlending});
  const glow=new T.Sprite(flashMaterial);glow.scale.set(.34,.34,1);this.flash.add(glow);
  const flareA=new T.Sprite(flashMaterial);flareA.scale.set(.52,.105,1);flareA.position.z=-.018;this.flash.add(flareA);
  const flareB=new T.Sprite(flashMaterial);flareB.scale.set(.38,.09,1);flareB.position.z=-.025;flareB.rotation.z=Math.PI/2;this.flash.add(flareB);
  this.flashPlanes=[glow,flareA,flareB];
  const core=new T.Mesh(new T.SphereGeometry(.026,8,6),new T.MeshBasicMaterial({color:0xfff4d5}));
  core.scale.set(.9,.9,2.8);core.position.z=-.045;this.flash.add(core);this.flashCore=core;this.flash.visible=false;
  if(!this.isTouch){this.flashLight=new T.PointLight(0xffa34f,0,8,2);this.flashLight.position.set(0,0,0);this.flashLight.castShadow=false;this.flashLight.layers.enable(0);this.flashLight.layers.enable(1);this.flash.add(this.flashLight);}
  this.buildShotEffects();
  this.buildHands();
 }
 buildShotEffects(){
  const T=this.T;
  // Fixed pools: no per-shot geometry or material allocation.
  const smokeCanvas=document.createElement("canvas");smokeCanvas.width=smokeCanvas.height=64;
  const ctx=smokeCanvas.getContext("2d"),gradient=ctx.createRadialGradient(32,32,2,32,32,31);
  gradient.addColorStop(0,"rgba(220,224,222,.34)");gradient.addColorStop(.38,"rgba(174,181,180,.2)");gradient.addColorStop(1,"rgba(130,140,140,0)");
  ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
  this.smokeTexture=new T.CanvasTexture(smokeCanvas);this.smokeTexture.colorSpace=T.SRGBColorSpace;this.smokeTexture.generateMipmaps=false;this.smokeTexture.minFilter=T.LinearFilter;this.smokeTexture.magFilter=T.LinearFilter;
  this.smokePool=[];this.smokeCursor=0;this.smokeCapacity=36;
  for(let i=0;i<this.smokeCapacity;i++){
   const material=new T.SpriteMaterial({map:this.smokeTexture,color:0xcbd0ce,transparent:true,opacity:0,depthWrite:false,depthTest:true});
   const sprite=new T.Sprite(material);sprite.visible=false;sprite.userData.noHit=true;this.scene.add(sprite);
   this.smokePool.push({sprite,material,life:0,maxLife:.42,velocity:new T.Vector3()});
  }
  const tracerGeometry=new T.CylinderGeometry(.0012,.0032,1,5,1,true);
  this.tracerPool=[];this.tracerCursor=0;this.tracerCapacity=12;
  for(let i=0;i<this.tracerCapacity;i++){
   const material=new T.MeshBasicMaterial({color:0xffc46a,transparent:true,opacity:.78,depthWrite:false,blending:T.AdditiveBlending});
   const mesh=new T.Mesh(tracerGeometry,material);mesh.visible=false;mesh.userData.noHit=true;this.scene.add(mesh);
   this.tracerPool.push({mesh,material,life:0,maxLife:.095});
  }
 }
 spawnSmoke(origin,direction,count=3){
  const T=this.T;
  for(let i=0;i<count;i++){
   const p=this.smokePool[this.smokeCursor++%this.smokeCapacity],life=.28+Math.random()*.25;
   p.life=p.maxLife=life;p.sprite.visible=true;p.sprite.position.copy(origin).addScaledVector(direction,.08+Math.random()*.13);
   p.sprite.scale.setScalar(.045+Math.random()*.035);
   p.velocity.copy(direction).multiplyScalar(.12+Math.random()*.2);
   p.velocity.x+=(Math.random()-.5)*.34;p.velocity.y+=.12+Math.random()*.2;p.velocity.z+=(Math.random()-.5)*.34;
   p.material.opacity=.2+Math.random()*.08;
  }
 }
 spawnTracer(origin,direction,distance=10){
  const T=this.T,p=this.tracerPool[this.tracerCursor++%this.tracerCapacity];
  const length=Math.max(.28,Math.min(1.05,distance*.22));
  p.life=p.maxLife=.085;p.mesh.visible=true;
  p.mesh.position.copy(origin).addScaledVector(direction,.16+length*.5);
  p.mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction);
  p.mesh.scale.set(1,length,1);
 }
 updateShotEffects(dt){
  for(const p of this.smokePool){
   if(p.life<=0)continue;
   p.life=Math.max(0,p.life-dt);
   const t=p.life/p.maxLife;p.sprite.position.addScaledVector(p.velocity,dt);
   p.velocity.multiplyScalar(Math.exp(-dt*2.1));
   const size=.055+(1-t)*.17;p.sprite.scale.set(size,size,1);p.material.opacity=.24*t;
   p.sprite.material.rotation+=dt*(Math.random()-.5)*.18;
   if(p.life<=0)p.sprite.visible=false;
  }
  for(const p of this.tracerPool){
   if(p.life<=0)continue;
   p.life=Math.max(0,p.life-dt);p.material.opacity=.82*(p.life/p.maxLife);
   if(p.life<=0)p.mesh.visible=false;
  }
 }
 async loadWeaponPack(){
  try{
   const loader=new GLTFLoader();
   const gltf=await loader.loadAsync("./assets/weapons/guns-pack.glb?v=pack-2");
   const pack=gltf.scene;
   const models={luger:"Luger_Body",detective:"Detective_Body",colt1911:"1911_Body",handcannon:"Python_Body",sawn_off:"SawnOff_Body",hunting_shotgun:"LongGun_Body",stubby_pump:"CombatPump_Body",stock_pump:"TacticalPump_Body",sterling:"Sterling_Body",uzi:"UZI_Body",vector:"Vector_Body",ump:"UMP_Body",semi_auto_rifle:"M14_Body",aug:"AUG_Body",ak:"AK_Body",m4:"M4_Body"};
   const T=this.T;
   for(const [id,name] of Object.entries(models)){
    const source=pack.getObjectByName(name);
    if(!source){console.warn("[DEAD ANGLE] Missing weapon",name);continue;}
    const model=source.clone(true);
    model.name=id+"-weapon-pack";
    // Preserve the GLB Body node's +90° X basis. The parent container adds a Y half-turn: barrel points down -Z, magazine remains down -Y.
    model.position.set(0,0,0);model.rotation.set(Math.PI/2,0,0);model.scale.setScalar(1);model.updateMatrixWorld(true);
    let meshCount=0;
    model.traverse(node=>{
     if(!node.isMesh)return;meshCount++;node.castShadow=false;node.receiveShadow=false;node.frustumCulled=false;node.userData.noHit=true;node.layers.set(1);
     const list=Array.isArray(node.material)?node.material:[node.material];
     const mats=list.map(old=>{const mat=old?old.clone():new T.MeshStandardMaterial();const part=((node.name||"")+" "+(old?.name||"")).toLowerCase();if(/grip|stock|wood|handle/.test(part)){mat.color.setHex(0x66533d);mat.metalness=.08;mat.roughness=.84;}else if(/slide|barrel|trigger|cylinder|hammer|magazine|pump|steel|metal/.test(part)){mat.color.setHex(0x555e59);mat.metalness=.58;mat.roughness=.5;}else{mat.color.setHex(0x454e4a);mat.metalness=.3;mat.roughness=.68;}mat.side=T.DoubleSide;mat.needsUpdate=true;return mat;});
     node.material=Array.isArray(node.material)?mats:mats[0];
    });
    if(!meshCount){console.warn("[DEAD ANGLE] Empty weapon",name);continue;}
    const initialBounds=new T.Box3().setFromObject(model),initialSize=initialBounds.getSize(new T.Vector3()),length=Math.max(initialSize.x,initialSize.y,initialSize.z);
    if(!Number.isFinite(length)||length<.001){console.warn("[DEAD ANGLE] Invalid bounds",name);continue;}
    const desired=({luger:.29,detective:.28,colt1911:.30,handcannon:.30,sawn_off:.48,hunting_shotgun:.72,stubby_pump:.48,stock_pump:.72,sterling:.58,uzi:.48,vector:.48,ump:.62,semi_auto_rifle:.78,aug:.76,ak:.78,m4:.78})[id]||.62;
    this.assetContainers[id].add(model);this.root.updateMatrixWorld(true);model.scale.setScalar(desired/length);model.updateMatrixWorld(true);
    // Validate every weapon, not only the AK: imported pack meshes can contain
    // oversized helper geometry that distorts the whole viewmodel fit.
    const rejected=[];
    model.traverse(node=>{
     if(!node.isMesh||!node.parent)return;
     node.updateWorldMatrix(true,false);
     const b=new T.Box3().setFromObject(node),size=b.getSize(new T.Vector3());
     const dims=[size.x,size.y,size.z].sort((a,b)=>a-b),small=dims[0],middle=dims[1],large=dims[2];
     const roundOutlier=small>desired*.22&&middle>desired*.22&&large>desired*.42&&large/Math.max(small,.0001)<1.85;
     if(roundOutlier){
      console.warn("[DEAD ANGLE] Oversized round mesh omitted",id,node.name,{x:+size.x.toFixed(3),y:+size.y.toFixed(3),z:+size.z.toFixed(3)});
      rejected.push(node);
     }
    });
    for(const node of rejected)node.parent?.remove(node);
    model.updateMatrixWorld(true);
    const fitted=new T.Box3().setFromObject(model),center=fitted.getCenter(new T.Vector3());
    center.applyMatrix4(this.assetContainers[id].matrixWorld.clone().invert());
    model.position.set(-center.x,-center.y-.045,-center.z);model.updateMatrixWorld(true);
    this.assetRoots[id]=model;this.assetFallbacks[id].visible=false;
    this.muzzlePositions[id]=new T.Vector3(0,0,-desired*.47);
    if(this.active===id&&this.flash)this.flash.position.copy(this.muzzlePositions[id]);
    // Grip sockets are expressed in the fitted asset-container basis, not the scaled/rotated GLB child basis.
    const isPistol=WEAPON_DATA[id].category==="pistol";
    // assetContainer has a Y half-turn, so invert X/Z when storing its local socket coordinates.
    this.gripPoints[id]=isPistol
     ?{left:new T.Vector3(.045,-.095,-desired*.015),right:new T.Vector3(-.045,-.09,-desired*.105)}
     :{left:new T.Vector3(.045,-.055,desired*(id==="sterling"?.29:.27)),right:new T.Vector3(-.045,-.075,-desired*.11)};
    const animated=[];model.traverse(node=>{const n=(node.name||"").toLowerCase();if(/slide|pump|cylinder|hammer|magazine|trigger/.test(n))animated.push({node,kind:/pump/.test(n)?"pump":/cylinder/.test(n)?"cylinder":/hammer/.test(n)?"hammer":/magazine/.test(n)?"magazine":/trigger/.test(n)?"trigger":"slide",base:node.position.clone(),rotation:node.rotation.clone()});});
    this.animParts[id]={items:animated};console.info("[DEAD ANGLE] Weapon ready",id,name,"meshes",meshCount);
   }
   this.packAnimations=gltf.animations||[];console.info("[DEAD ANGLE] Weapon pack loaded",Object.keys(this.assetRoots).length,"/ 16");
  }catch(error){console.error("[DEAD ANGLE] Weapon pack load failed; procedural fallback remains active",error);}
 }
 playAssetSequence(id,first,second){
  const mixer=this.assetMixers[id],clips=this.assetActions[id];if(!mixer||!clips?.[first])return false;
  mixer.stopAllAction();const action=mixer.clipAction(clips[first]);action.reset();action.setLoop(this.T.LoopOnce,1);action.clampWhenFinished=true;
  const onFinished=event=>{if(event.action!==action)return;mixer.removeEventListener("finished",onFinished);if(clips[second]){const next=mixer.clipAction(clips[second]);next.reset();next.setLoop(this.T.LoopOnce,1);next.clampWhenFinished=true;next.play();}};
  mixer.addEventListener("finished",onFinished);action.play();return true;
 }
 reset(){if(this.reloading)this.onReload(this.active,false);for(const x of this.tracers){this.scene.remove(x.mesh);x.mesh.geometry.dispose();x.mesh.material.dispose();}this.shells.length=0;for(let i=0;i<this.shellCapacity;i++)this.hideShell(i);this.shellMesh.instanceMatrix.needsUpdate=true;this.tracers.length=0;for(const id of this.slots)this.states[id]={ammo:WEAPON_DATA[id].mag,reserve:Infinity};this.reloading=false;this.reloadLeft=0;this.lastShot=-Infinity;this.kick=0;this.kickVelocity=0;this.swayX=0;this.swayY=0;this.boltLeft=0;this.pumpLeft=0;this.slideLeft=0;this.triggerHeld=false;this.triggerLeft=0;this.autoHeat=0;this.flashLeft=0;this.flash.visible=false;for(const p of this.smokePool){p.life=0;p.sprite.visible=false;}for(const p of this.tracerPool){p.life=0;p.mesh.visible=false;}this.root.rotation.set(0,0,0);this.root.position.set(.29,-.25,-.5);this.camera.fov=65;this.camera.updateProjectionMatrix();this.setAim(false);this.select("luger");this.root.visible=true;}
 addLookSway(dx,dy){const scale=this.aim ? .35 : 1;this.swayX=Math.max(-.055,Math.min(.055,this.swayX+dx*.00055*scale));this.swayY=Math.max(-.04,Math.min(.04,this.swayY+dy*.00045*scale));}
 setTrigger(held){this.triggerHeld=!!held;}
 get data(){return WEAPON_DATA[this.active]}
 get state(){return this.states[this.active]}
 select(id){if(!WEAPON_DATA[id])return false;if(this.reloading){this.reloading=false;this.reloadLeft=0;this.onReload(this.active,false);}if(this.active!==id){this.switchProgress=0;this.switchOffset=0;}this.active=id;this.root.visible=true;for(const [key,g] of Object.entries(this.parts))g.visible=key===id;if(this.flash){this.flash.position.copy(this.muzzlePositions[id]||new this.T.Vector3(0,.02,-.6));this.flash.scale.setScalar(this.data.flashSize||.8);}this.onAmmo(this.data,this.state);return true;}
 getMuzzlePosition(){this.camera.updateMatrixWorld(true);return this.flash.getWorldPosition(new this.T.Vector3());}
 setAim(v){this.aim=!!v;}
 reload(){
  if(this.reloading||this.state.ammo>=this.data.mag||this.state.reserve<=0 && this.state.reserve!==Infinity)return false;
  this.reloading=true;this.reloadLeft=this.data.reload;this.reloadPhase=0;if(this.data.category==="pistol")this.slideLeft=.18;if(this.data.category==="rifle")this.boltLeft=.34;if(this.data.category==="shotgun")this.pumpLeft=.42;this.onReload(this.active,true);return true;
 }
 fire(now=performance.now()){
  if(this.reloading||now-this.lastShot<this.data.rate)return false;
  if(this.state.ammo<=0){this.triggerHeld=false;this.reload();return false;}
  this.lastShot=now;this.state.ammo--;this.triggerLeft=.09;this.kick=Math.min(.52,this.kick+this.data.recoil*2.45+(this.data.automatic?this.autoHeat*.045:0));this.swayX+=(Math.random()-.5)*this.data.recoil*.22;this.flashLeft=.065;this.flash.visible=true;const flashScale=(this.data.flashSize||.8)*(.88+Math.random()*.34);this.flash.scale.setScalar(flashScale);this.flash.rotation.z=Math.random()*Math.PI*2;for(let i=0;i<this.flashPlanes.length;i++){const f=this.flashPlanes[i];f.material.opacity=i===0?.96:.72;f.scale.set((i===0?.34:i===1?.52:.38)*flashScale,(i===0?.34:i===1?.105:.09)*flashScale,1);f.rotation.z=(i===0?0:i===1?0:Math.PI/2)+(Math.random()-.5)*.18;}this.spawnSmoke(this.getMuzzlePosition(),new this.T.Vector3(0,0,-1).applyQuaternion(this.camera.quaternion),3);
  if(this.data.category==="rifle")this.boltLeft=.34;if(this.data.category==="pistol")this.slideLeft=.18;if(this.data.category==="shotgun")this.pumpLeft=.42;if(this.data.automatic)this.autoHeat=Math.min(1,this.autoHeat+.085);
  const T=this.T,spread=this.aim?(this.movingFast?Math.max(.002,this.data.adsSpread):0):this.data.spread+(this.movingFast ? .018 : 0)+(this.data.automatic ? this.autoHeat*.018 : 0);
  this.camera.updateMatrixWorld(true);
  const validHit=h=>{
   if(!h.object?.isMesh||!h.face||!Number.isFinite(h.distance)||!Number.isFinite(h.point?.x)||!Number.isFinite(h.point?.y)||!Number.isFinite(h.point?.z))return false;
   let p=h.object;
   while(p){
    if(!p.visible||p===this.root||p.userData.noHit||p.userData.noImpact||p.userData.isPlayer)return false;
    p=p.parent;
   }
   return h.object.material?.visible!==false;
  };
  // First find the point under the screen reticle, then send the shot from the actual muzzle to it.
  // This removes the camera-to-barrel parallax that made aimed shots land above the front sight.
  this.raycaster.setFromCamera(new T.Vector2(0,0),this.camera);
  const cameraRay=this.raycaster.ray.clone(),cameraHits=this.raycaster.intersectObjects(this.scene.children,true).filter(validHit);
  const aimPoint=cameraHits[0]?.point.clone()||cameraRay.origin.clone().addScaledVector(cameraRay.direction,90);
  const muzzle=this.getMuzzlePosition();
  const cameraRight=new T.Vector3(1,0,0).applyQuaternion(this.camera.quaternion);
  const cameraUp=new T.Vector3(0,1,0).applyQuaternion(this.camera.quaternion);
  for(let i=0;i<this.data.pellets;i++){
   const dir=aimPoint.clone().sub(muzzle).normalize()
    .addScaledVector(cameraRight,(Math.random()-.5)*spread)
    .addScaledVector(cameraUp,(Math.random()-.5)*spread).normalize();
   this.raycaster.set(muzzle,dir);
   const hits=this.raycaster.intersectObjects(this.scene.children,true).filter(validHit);
   const hit=hits[0];if(i===0)this.spawnTracer(muzzle,dir,hit?.distance||10);if(hit)this.onHit(hit,this.data);
  }
  this.ejectShell();this.onShot(this.active,this.data);this.onAmmo(this.data,this.state);return true;
 }
 hideShell(slot){this.shellDummy.position.set(0,0,0);this.shellDummy.quaternion.identity();this.shellDummy.scale.set(0,0,0);this.shellDummy.updateMatrix();this.shellMesh.setMatrixAt(slot,this.shellDummy.matrix);}
 ejectShell(){
  const T=this.T;let slot;
  if(this.shells.length>=this.shellCapacity)slot=this.shells.shift().slot;
  else{const used=new Set(this.shells.map(x=>x.slot));slot=0;while(used.has(slot))slot++;}
  const p=this.root.localToWorld(new T.Vector3(.1,.05,-.05));
  p.add(new T.Vector3(.16,-.04,-.12).applyQuaternion(this.camera.quaternion));
  const v=new T.Vector3(.8+Math.random()*.5,.8+Math.random()*.5,-.1).applyQuaternion(this.camera.quaternion);
  this.shells.push({slot,p,v,life:1.4,spin:0});this.onShell(this.active);
 }
 update(dt,{moving=0,aim=this.aim}={}){
  const T=this.T;
  this.movingFast=moving>.72;this.bob+=dt*(moving>0?9:2);
  this.kick*=Math.exp(-dt*(this.data.automatic?14:9.5));this.kickVelocity=0;
  this.flashLeft=Math.max(0,this.flashLeft-dt);this.flash.visible=this.flashLeft>0;this.updateShotEffects(dt);
  if(this.flash.visible){const fade=this.flashLeft/.075;this.flashMaterial.opacity=.92*fade;this.flash.scale.setScalar((this.data.flashSize||.8)*(.78+fade*.42));if(this.flashCore)this.flashCore.scale.set(.9*fade,.9*fade,2.8*fade);}
  if(this.flashLight)this.flashLight.intensity=this.flashLeft>0?5.5*(this.flashLeft/.065):0;
  if(this.reloading){
   this.reloadLeft-=dt*1000;this.reloadPhase+=dt;
   
   if(this.reloadLeft<=0||this.state.ammo>=this.data.mag||this.state.reserve<=0 && this.state.reserve!==Infinity){
    const n=Math.min(this.data.mag-this.state.ammo,this.state.reserve);this.state.ammo+=n;if(this.state.reserve!==Infinity)this.state.reserve-=n;
    this.reloading=false;this.onReload(this.active,false);this.onAmmo(this.data,this.state);
   }
  }
  for(const mixer of Object.values(this.assetMixers))mixer.update(dt);
  this.boltLeft=Math.max(0,this.boltLeft-dt);this.pumpLeft=Math.max(0,this.pumpLeft-dt);this.slideLeft=Math.max(0,this.slideLeft-dt);this.triggerLeft=Math.max(0,this.triggerLeft-dt);this.autoHeat*=Math.exp(-dt*1.7);if(this.triggerHeld&&this.data.automatic&&!this.reloading)this.fire(performance.now());
  const targetX=aim?0:.29,targetY=aim?-.105:-.25,targetZ=aim?-.66:-.5;
  this.switchProgress=Math.min(1,this.switchProgress+dt/.24);this.switchOffset=Math.sin(this.switchProgress*Math.PI)*.22;
  this.root.position.x+=(targetX-this.root.position.x)*Math.min(1,dt*13);this.root.position.y+=(targetY-this.root.position.y-this.switchOffset)*Math.min(1,dt*13);this.root.position.z+=(targetZ-this.root.position.z+this.kick*.24)*Math.min(1,dt*13);
  this.swayX*=Math.exp(-dt*8);this.swayY*=Math.exp(-dt*8);const sway=Math.sin(this.bob*.5)*moving*.012;this.root.position.x+=sway+this.swayX*.28;this.root.position.y+=Math.abs(Math.cos(this.bob))*moving*.008+Math.sin(this.bob*.65)*.003-this.kick*.12+this.swayY*.2;
  const reloadTilt=this.reloading ? 0.12+Math.sin(this.reloadPhase*8)*.045 : 0;
  this.root.rotation.x+=(this.kick*.82+reloadTilt+this.swayY-this.root.rotation.x)*Math.min(1,dt*13);this.root.rotation.y+=(this.kick*.035+this.swayX-this.root.rotation.y)*Math.min(1,dt*13);
  this.root.updateMatrixWorld(true);
  const grips=this.gripPoints[this.active],asset=this.assetRoots[this.active];
  const resolveGrip=side=>{
   const container=this.assetContainers[this.active];
   if(asset&&container&&grips?.[side])return grips[side].clone().applyMatrix4(container.matrixWorld);
   const fallback=this.fallbackGrips[this.active]?.[side]||new T.Vector3(side*.12,-.13,-.62);
   return fallback?this.root.localToWorld(fallback.clone()):null;
  };
  const gripL=resolveGrip("left"),gripR=resolveGrip("right"),blend=Math.min(1,dt*12);
  if(gripL)this.handBaseLeft.lerp(this.root.worldToLocal(gripL),blend);
  if(gripR)this.handBaseRight.lerp(this.root.worldToLocal(gripR),blend);
  const breath=Math.sin(performance.now()*.0015)*.002;
  const bobOffset=moving>.1?Math.sin(this.bob)*.006:0;
  const recoilZ=this.kick*.08,recoilX=this.kick*.15;
  this.leftHand.position.copy(this.handBaseLeft).add(new T.Vector3(0,breath+bobOffset,-recoilZ));
  this.rightHand.position.copy(this.handBaseRight).add(new T.Vector3(0,breath+bobOffset,-recoilZ));
  this.leftHand.rotation.set(-recoilX,0,0);this.rightHand.rotation.set(-recoilX,0,0);
  const a=this.animParts[this.active];if(a?.items){for(const part of a.items){const t=part.kind==="pump"&&this.pumpLeft>0?Math.sin((1-this.pumpLeft/.42)*Math.PI):part.kind==="trigger"&&this.triggerLeft>0?Math.sin((1-this.triggerLeft/.09)*Math.PI):part.kind!=="magazine"&&part.kind!=="trigger"&&this.slideLeft>0?Math.sin((1-this.slideLeft/.18)*Math.PI):0;const progress=this.reloadPhase/(this.data.reload/1000);const mag=this.reloading&&part.kind==="magazine"?(progress<.18?progress/.18:progress<.68?1:Math.max(0,(1-progress)/.32)):0;part.node.position.copy(part.base);part.node.rotation.copy(part.rotation);part.node.position.z-=t*(part.kind==="pump"?.075:.035);part.node.position.y-=mag*.055;if(part.kind==="trigger")part.node.rotation.x-=t*.16;}}
  const targetFov=aim?this.data.fov:65;this.camera.fov+=(targetFov-this.camera.fov)*Math.min(1,dt*10);this.camera.updateProjectionMatrix();
  // Keep the weapon at its normal physical viewmodel scale during ADS; FOV zoom alone provides the magnification.
  for(let i=this.tracers.length-1;i>=0;i--){const t=this.tracers[i];t.life-=dt;if(t.life<=0){this.scene.remove(t.mesh);t.mesh.geometry.dispose();t.mesh.material.dispose();this.tracers.splice(i,1);}}
  for(let i=this.shells.length-1;i>=0;i--){const s=this.shells[i];s.life-=dt;s.v.y-=9.8*dt;s.p.addScaledVector(s.v,dt);s.spin+=dt*8;if(s.p.y<.04){s.p.y=.04;s.v.y=Math.abs(s.v.y)*.18;s.v.x*=.55;s.v.z*=.55;}if(s.life<=0){this.hideShell(s.slot);this.shells.splice(i,1);continue;}this.shellDummy.position.copy(s.p);this.shellDummy.rotation.set(s.spin,0,Math.PI/2);this.shellDummy.scale.set(1,1,1);this.shellDummy.updateMatrix();this.shellMesh.setMatrixAt(s.slot,this.shellDummy.matrix);}this.shellMesh.instanceMatrix.needsUpdate=true;
 }
 dispose(){for(const p of this.smokePool){this.scene.remove(p.sprite);p.material.dispose();}for(const p of this.tracerPool){this.scene.remove(p.mesh);p.material.dispose();}this.smokeTexture.dispose();this.tracerPool[0]?.mesh.geometry.dispose();this.scene.remove(this.shellMesh);this.shellGeometry.dispose();this.camera.remove(this.root);this.camera.remove(this.vmKey);this.camera.remove(this.vmFill);this.camera.remove(this.vmKeyTarget);this.camera.remove(this.vmFillTarget);this.root.traverse(o=>{if(o.geometry)o.geometry.dispose();});this.armMaterial.dispose();this.weaponMaterial.dispose();this.shellMaterial.dispose();this.flashMaterial.dispose();this.flashTexture.dispose();}
}