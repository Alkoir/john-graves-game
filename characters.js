import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";

const CHARACTER_GLTF_CACHE = new Map();
const CHARACTER_MATERIAL_CACHE = new WeakMap();

// Процедурный fallback и общий контейнер персонажа. Внешний GLB может заменить визуальную модель,
// не меняя actor.position, коллизии, ссылки ИИ или контракт userData.
function merged(T,parent,parts,material){
 const positions=[],normals=[],uvs=[],colors=[];
 for(const part of parts){
  const source=part.geometry,g=source.index?source.toNonIndexed():source.clone();
  const m=new T.Matrix4().compose(new T.Vector3(...part.position),new T.Quaternion().setFromEuler(new T.Euler(...(part.rotation||[0,0,0]))),new T.Vector3(...(part.scale||[1,1,1])));
  g.applyMatrix4(m);const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,c=new T.Color(part.color);
  for(let i=0;i<p.count;i++){positions.push(p.getX(i),p.getY(i),p.getZ(i));normals.push(n.getX(i),n.getY(i),n.getZ(i));uvs.push(uv?.getX(i)||0,uv?.getY(i)||0);colors.push(c.r,c.g,c.b);}
  g.dispose();source.dispose();
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute("normal",new T.Float32BufferAttribute(normals,3));
 geometry.setAttribute("uv",new T.Float32BufferAttribute(uvs,2));
 geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));
 const mesh=new T.Mesh(geometry,material);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}

function addBox(T,parent,material,size,position,color){
 const mesh=new T.Mesh(new T.BoxGeometry(...size),material);mesh.position.set(...position);
 if(color!==undefined)mesh.material=material.clone(),mesh.material.color.setHex(color);
 mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}

export function createHumanoid(T,{role="guard",coat=0x252a27,trousers=0x343a38,skin=0x9a8068,hat=true,muzzleLight=false}={}){
 const root=new T.Group();root.name=role+" humanoid";
 const visual=new T.Group();visual.name="procedural-character-fallback";
 visual.rotation.y=Math.PI;visual.scale.setScalar(.9);root.add(visual);
 const coatColor=new T.Color(coat).lerp(new T.Color(0x69766a),.48);
 const trouserColor=new T.Color(trousers).lerp(new T.Color(0x626b60),.38);
 const cloth=new T.MeshLambertMaterial({color:coatColor});
 const pants=new T.MeshLambertMaterial({color:trouserColor});
 const armor=new T.MeshLambertMaterial({color:0x505b53});
 const armorLight=new T.MeshLambertMaterial({color:0x68746a});
 const dark=new T.MeshLambertMaterial({color:0x242b28});
 const rubber=new T.MeshLambertMaterial({color:0x171c1a});
 const skinMat=new T.MeshLambertMaterial({color:skin});
 const metal=new T.MeshLambertMaterial({color:0x303936});
 const make=(parent,geometry,material,pos,scale,rot)=>{
  const mesh=new T.Mesh(geometry,material);mesh.position.set(...pos);
  if(scale)mesh.scale.set(...scale);if(rot)mesh.rotation.set(...rot);
  mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
 };
 const torso=new T.Group();torso.name="torso-hit-zone";torso.userData.hitZone="torso";torso.position.set(0,0,0);visual.add(torso);
 // A single solid chest-to-waist volume. The armor sits on top rather than replacing the torso.
 const torsoMesh=make(torso,new T.CapsuleGeometry(.285,.48,7,16),cloth,[0,1.16,0],[1,.98,.82]);
 make(torso,new T.CylinderGeometry(.245,.215,.24,12),cloth,[0,.91,0],[1,1,.82]);
 make(torso,new T.CapsuleGeometry(.09,.12,4,10),skinMat,[0,1.48,0],[1,1,.9]);
 // Plate carrier and shoulder panels add a readable chest silhouette.
 make(torso,new T.BoxGeometry(.43,.39,.13),armor,[0,1.22,-.205]);
 make(torso,new T.BoxGeometry(.34,.26,.035),armorLight,[0,1.23,-.278]);
 make(torso,new T.BoxGeometry(.48,.105,.16),armor,[0,1.43,-.02]);
 make(torso,new T.BoxGeometry(.49,.075,.13),dark,[0,.96,-.04]);
 make(torso,new T.BoxGeometry(.075,.09,.035),armorLight,[0,.96,-.125]);
 for(const side of [-1,1]){
  make(torso,new T.BoxGeometry(.12,.17,.12),armor,[side*.235,1.12,-.045]);
  make(torso,new T.BoxGeometry(.105,.16,.085),armorLight,[side*.215,1.04,-.16]);
  make(torso,new T.BoxGeometry(.095,.15,.095),dark,[side*.235,.91,-.04]);
  make(torso,new T.BoxGeometry(.055,.42,.045),dark,[side*.13,1.19,-.225],[1,1,1],[0,0,side*.12]);
 }
 // Neck overlaps both chest and head, so no visible gap remains when the model animates.
 make(torso,new T.CylinderGeometry(.085,.105,.18,10),dark,[0,1.52,0]);
 const head=new T.Group();head.name="head-hit-zone";head.userData.hitZone="head";head.position.set(0,1.61,0);visual.add(head);
 make(head,new T.SphereGeometry(.178,16,12),skinMat,[0,.105,0],[.94,1.08,.9]);
 make(head,new T.BoxGeometry(.29,.16,.18),dark,[0,.015,-.095]);
 make(head,new T.BoxGeometry(.27,.045,.035),rubber,[0,.12,-.16]);
 if(hat){
  make(head,new T.SphereGeometry(.195,14,10),armor,[0,.27,0],[1,.62,1.02]);
  make(head,new T.CylinderGeometry(.198,.198,.055,12),dark,[0,.235,0]);
  make(head,new T.BoxGeometry(.31,.035,.19),dark,[0,.225,-.105]);
  make(head,new T.BoxGeometry(.12,.035,.025),armorLight,[0,.29,-.177]);
 }
 for(const side of [-1,1]){
  make(head,new T.BoxGeometry(.07,.105,.07),armor,[side*.19,.07,0]);
  make(head,new T.BoxGeometry(.045,.06,.04),armorLight,[side*.205,.07,-.025]);
 }
 // Separate articulated legs, with boots resting exactly on the ground plane.
 const limbs=[];
 for(const side of [-1,1]){
  const leg=new T.Group();leg.name=side<0?"left-leg-hit-zone":"right-leg-hit-zone";leg.userData.hitZone="leg";leg.userData.side=side;leg.position.set(side*.145,.57,0);visual.add(leg);
  make(leg,new T.CapsuleGeometry(.112,.39,6,12),pants,[0,-.205,0]);
  make(leg,new T.CapsuleGeometry(.087,.31,5,10),pants,[0,-.48,-.005]);
  make(leg,new T.BoxGeometry(.19,.105,.31),rubber,[0,-.535,-.065]);
  make(leg,new T.BoxGeometry(.195,.045,.30),dark,[0,-.49,-.07]);
  make(leg,new T.BoxGeometry(.19,.10,.045),armor,[0,-.31,-.105]);
  // Arms are angled inward and forward toward the shared rifle grip.
  const arm=new T.Group();arm.name=side<0?"left-arm-hit-zone":"right-arm-hit-zone";arm.userData.hitZone="arm";arm.userData.side=side;arm.position.set(side*.255,1.39,-.015);visual.add(arm);
  arm.rotation.set(.58,0,side*.12);
  make(arm,new T.CapsuleGeometry(.085,.31,5,12),cloth,[0,-.17,-.015]);
  make(arm,new T.CapsuleGeometry(.071,.245,5,10),armor,[0,-.405,-.11]);
  make(arm,new T.CylinderGeometry(.076,.076,.06,10),dark,[0,-.36,-.075],[1,1,1],[Math.PI/2,0,0]);
  make(arm,new T.SphereGeometry(.075,12,9),skinMat,[0,-.51,-.19],[1,.86,1.12]);
  limbs.push({leg,arm,side});
 }
 const gunGroup=new T.Group();visual.add(gunGroup);const variants={};
 const makeWeapon=(id,parts)=>{
  const group=new T.Group();gunGroup.add(group);
  for(const p of parts)make(group,p.geometry,p.material||metal,p.position,p.scale,p.rotation);
  variants[id]=group;
 };
 const gunBody=(length,width=.09,height=.105)=>new T.BoxGeometry(width,height,length);
 makeWeapon("pistol",[
  {geometry:gunBody(.27,.075,.09),position:[0,1.19,-.39]},
  {geometry:new T.BoxGeometry(.065,.17,.085),position:[0,1.075,-.34],material:dark},
  {geometry:new T.BoxGeometry(.055,.045,.08),position:[0,1.25,-.39],material:armorLight}
 ]);
 makeWeapon("rifle",[
  {geometry:gunBody(.72,.095,.105),position:[0,1.19,-.53]},
  {geometry:new T.BoxGeometry(.105,.12,.22),position:[0,1.19,-.19],material:dark},
  {geometry:new T.BoxGeometry(.075,.19,.13),position:[0,1.065,-.46],material:rubber},
  {geometry:new T.BoxGeometry(.12,.085,.2),position:[0,1.19,-.88],material:dark},
  {geometry:new T.CylinderGeometry(.022,.022,.34,8),position:[0,1.19,-1.13],rotation:[Math.PI/2,0,0]},
  {geometry:new T.BoxGeometry(.12,.055,.14),position:[0,1.285,-.55],material:armorLight},
  {geometry:new T.BoxGeometry(.07,.055,.17),position:[0,1.16,-.68],material:dark}
 ]);
 makeWeapon("shotgun",[
  {geometry:gunBody(.76,.12,.12),position:[0,1.18,-.55]},
  {geometry:new T.BoxGeometry(.14,.12,.22),position:[0,1.18,-.2],material:dark},
  {geometry:new T.BoxGeometry(.09,.17,.13),position:[0,1.065,-.48],material:rubber},
  {geometry:new T.CylinderGeometry(.025,.025,.38,8),position:[0,1.18,-1.13],rotation:[Math.PI/2,0,0]}
 ]);
 const muzzle=new T.Mesh(new T.OctahedronGeometry(.055,0),new T.MeshBasicMaterial({color:0xffb45c}));
 muzzle.position.set(0,1.19,-1.32);muzzle.visible=false;visual.add(muzzle);
 const muzzlePoint=muzzleLight?new T.PointLight(0xff9b42,0,2.2):null;
 if(muzzlePoint){muzzlePoint.position.copy(muzzle.position);visual.add(muzzlePoint);}
 root.userData={role,visualRoot:visual,externalModel:null,mixer:null,actions:{},currentAction:null,torso,torsoMesh,head,limbs,gun:gunGroup,weaponVariants:variants,activeWeapon:"rifle",muzzle,muzzlePoint,state:"idle",flash:0,phase:0,health:100,deathProgress:0,hitTime:0};
 root.userData.hitParts=[{group:head,zone:"head"},{group:torso,zone:"torso"},...limbs.flatMap(l=>[{group:l.arm,zone:"arm",side:l.side},{group:l.leg,zone:"leg",side:l.side}])];
 setHumanoidWeapon(root,"rifle");if(role==="civilian")gunGroup.visible=false;
 return root;
}
export function loadHumanoidModel(T,actor,url,{height=1.8,materialMode="lambert"}={}){
 if(!url||!actor?.userData?.visualRoot)return Promise.resolve(false);
 let pending=CHARACTER_GLTF_CACHE.get(url);
 if(!pending){pending=new GLTFLoader().loadAsync(url);CHARACTER_GLTF_CACHE.set(url,pending);pending.catch(()=>CHARACTER_GLTF_CACHE.delete(url));}
 return pending.then(gltf=>{
  // SkeletonUtils.clone сохраняет SkinnedMesh/Skeleton при создании нескольких NPC из одного GLB.
  const model=cloneSkinned(gltf.scene);model.name="external-character-glb";
  // Сначала измеряем реальную геометрию, а не полагаемся на заранее заполненные
  // boundingBox: у некоторых SkinnedMesh из GLB он отсутствует до первого обновления.
  const measureBounds=()=>{
   model.updateMatrixWorld(true);
   const preciseBox=new T.Box3().setFromObject(model,true);
   const geometryBox=new T.Box3();
   let meshCount=0;
   model.traverse(node=>{
    if(!node.isMesh||!node.geometry)return;
    const geometry=node.geometry;
    if(!geometry.boundingBox)geometry.computeBoundingBox();
    if(geometry.boundingBox&&!geometry.boundingBox.isEmpty()){
     geometryBox.union(geometry.boundingBox.clone().applyMatrix4(node.matrixWorld));
     meshCount++;
    }
   });
   const preciseSize=preciseBox.getSize(new T.Vector3());
   const geometrySize=geometryBox.getSize(new T.Vector3());
   const validSize=v=>[v.x,v.y,v.z].every(Number.isFinite)&&Math.max(v.x,v.y,v.z)>.0001;
   const useGeometry=validSize(geometrySize)&&(!validSize(preciseSize)||geometrySize.length()>preciseSize.length()*1.15);
   const box=useGeometry?geometryBox:preciseBox;
   return {box,dimensions:box.getSize(new T.Vector3()),meshCount,preciseSize,geometrySize};
  };
  let measured=measureBounds();
  let {box:bounds,dimensions:size}=measured;
  if(![size.x,size.y,size.z].every(Number.isFinite)||Math.max(size.x,size.y,size.z)<.0001){
   throw new Error(`Не удалось определить геометрию GLB: мешей ${measured.meshCount}, размеры X:${size.x}, Y:${size.y}, Z:${size.z}`);
  }
  if(size.y<Math.max(size.x,size.z)*.72){
   const axis=size.x>=size.z?new T.Vector3(1,0,0):new T.Vector3(0,0,1);
   model.quaternion.setFromUnitVectors(axis,new T.Vector3(0,1,0));
   measured=measureBounds();bounds=measured.box;size=measured.dimensions;
  }
  if(!Number.isFinite(size.y)||size.y<.0001)throw new Error(`Некорректная высота GLB после измерения всех мешей: ${size.y}`);
  const scale=height/size.y;
  model.scale.setScalar(scale);
  model.position.set(-bounds.getCenter(new T.Vector3()).x*scale,-bounds.min.y*scale,-bounds.getCenter(new T.Vector3()).z*scale);
  model.traverse(node=>{
   if(!node.isMesh)return;
   node.castShadow=true;node.receiveShadow=true;
   const convert=source=>{
    if(!source)return source;
    if(CHARACTER_MATERIAL_CACHE.has(source))return CHARACTER_MATERIAL_CACHE.get(source);
    const mat=materialMode==="lambert"
      ?new T.MeshLambertMaterial({color:source.color||0xffffff,map:source.map||null,normalMap:source.normalMap||null,aoMap:source.aoMap||null,transparent:source.transparent,opacity:source.opacity,alphaTest:source.alphaTest,side:source.side})
      :source;
    CHARACTER_MATERIAL_CACHE.set(source,mat);
    return mat;
   };
   node.material=Array.isArray(node.material)?node.material.map(convert):convert(node.material);
  });
  if(actor.userData.disposed)return false;
  // The procedural rig is only a fallback. Once the GLB is ready, release its GPU buffers.
  const fallback=actor.userData.visualRoot;
  if(fallback){
   const geometries=new Set(),materials=new Set();
   fallback.traverse(node=>{
    if(node.geometry)geometries.add(node.geometry);
    if(node.material)(Array.isArray(node.material)?node.material:[node.material]).forEach(m=>materials.add(m));
   });
   geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
   fallback.visible=false;
  }
  actor.add(model);actor.userData.externalModel=model;
  // The source pack contains no firearms. Add a compact matte rifle to the right hand bone.
  model.updateMatrixWorld(true);
  const handBones=[];
  model.traverse(node=>{if(node.isBone&&/hand/i.test(node.name)){const p=node.getWorldPosition(new T.Vector3());handBones.push({node,x:p.x});}});
  if(handBones.length){
   handBones.sort((a,b)=>b.x-a.x);
   const hand=handBones[0].node,gun=new T.Group();gun.name="attached-tactical-rifle";
   const metal=new T.MeshLambertMaterial({color:0x242a29});
   const polymer=new T.MeshLambertMaterial({color:0x171b1a});
   const addPart=(geometry,material,position,rotation=[0,0,0])=>{const mesh=new T.Mesh(geometry,material);mesh.position.set(...position);mesh.rotation.set(...rotation);mesh.castShadow=true;mesh.receiveShadow=true;gun.add(mesh);return mesh;};
   addPart(new T.BoxGeometry(.075,.085,.48),metal,[0,0,.19]);
   addPart(new T.BoxGeometry(.052,.07,.25),polymer,[0,-.005,-.12]);
   addPart(new T.BoxGeometry(.045,.15,.075),polymer,[0,-.105,.02],[.18,0,0]);
   addPart(new T.BoxGeometry(.12,.035,.15),polymer,[0,.055,.12]);
   addPart(new T.CylinderGeometry(.012,.012,.34,8),metal,[0,.005,.55],[Math.PI/2,0,0]);
   addPart(new T.BoxGeometry(.025,.035,.13),metal,[0,.06,.38]);
   const handWorld=hand.getWorldPosition(new T.Vector3()),modelQ=model.getWorldQuaternion(new T.Quaternion()),handQ=hand.getWorldQuaternion(new T.Quaternion());
   hand.add(gun);gun.position.set(0,-.035,.035);gun.quaternion.copy(handQ.invert().multiply(modelQ));
   const flash=new T.Mesh(new T.OctahedronGeometry(.052,0),new T.MeshBasicMaterial({color:0xffc078}));
   flash.position.set(0,.005,.74);flash.visible=false;gun.add(flash);
   actor.userData.externalWeapon=gun;actor.userData.muzzle=flash;
  }
  if(gltf.animations?.length){
   const mixer=new T.AnimationMixer(model),actions={};
   for(const clip of gltf.animations){
    const name=clip.name.toLowerCase();
    const key=/idle|stand/.test(name)?"idle":/walk/.test(name)?"walk":/run/.test(name)?"run":/death|die/.test(name)?"death":/hit|hurt/.test(name)?"hit":/aim|shoot|fire|attack/.test(name)?"aim":/reload/.test(name)?"reload":/special/.test(name)?"special":clip.name;
    const action=mixer.clipAction(clip);
    if(["death","hit","reload","special"].includes(key)){action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;}
    actions[key]=action;
   }
   actor.userData.mixer=mixer;actor.userData.actions=actions;
   const initial=actions.idle||actions.walk||Object.values(actions)[0];if(initial){initial.play();actor.userData.currentAction=initial;}
  }
  return true;
 }).catch(error=>{console.warn("[DEAD ANGLE] Character GLB load failed:",url,error);return false;});
}

export function playHumanoidAction(actor,name,fade=.22){
 const u=actor?.userData;if(!u?.mixer)return false;
 const next=u.actions[name];if(!next||next===u.currentAction)return !!next;
 if(u.currentAction)u.currentAction.fadeOut(fade);
 next.reset().fadeIn(fade).play();u.currentAction=next;return true;
}

export function setHumanoidWeapon(actor,id="rifle"){
 if(!actor?.userData?.weaponVariants?.[id])return;
 actor.userData.activeWeapon=id;
 for(const [key,group] of Object.entries(actor.userData.weaponVariants))group.visible=key===id;
 actor.userData.muzzle.position.z=id==="pistol"?-.53:-.84;
}

export function animateHumanoid(actor,dt,{speed=0,state="idle",lookYaw=0,lookPitch=0,hit=false}={}){
 if(!actor)return;const u=actor.userData;u.phase+=dt*(speed>0?9:2);u.state=state;
 if(u.mixer){
  const actionName=state==="death"?"death":state==="hit"?"hit":state==="run"||speed>1.55?"run":speed>.05?"walk":state==="aim"||state==="fire"?"aim":state==="reload"?"reload":"idle";
  playHumanoidAction(actor,actionName);
  u.mixer.update(dt);
  return;
 }
 const moving=Math.min(1,Math.max(0,speed)/3),running=state==="run";
 for(const l of u.limbs){
  const swing=Math.sin(u.phase)*moving*(running?.72:.48)*l.side,blend=Math.min(1,dt*7);
  const legTarget=swing,armTarget=1.02+(state==="death"?.72:state==="hit"?.18:-swing*.12+((state==="aim"||state==="fire")?.06:state==="reload"||state==="crouch"?-.1:0));
  l.leg.rotation.x+=((l.leg.userData.detached?l.leg.rotation.x:legTarget)-l.leg.rotation.x)*blend;if(!l.arm.userData.detached){l.arm.rotation.x+=(armTarget-l.arm.rotation.x)*blend;l.arm.rotation.z+=(l.side*.10-l.arm.rotation.z)*blend;}
 }
 u.torso.rotation.y+=(lookYaw-u.torso.rotation.y)*Math.min(1,dt*3.4);
 const deathBlend=state==="death"?Math.min(1,u.deathProgress||0):0;
 const torsoPitch=state==="hit"?.2:state==="death"?.28*deathBlend:(state==="aim"||state==="fire")?-.035:0;
 u.torso.rotation.x+=(torsoPitch-u.torso.rotation.x)*Math.min(1,dt*(state==="hit"?14:5));
 if(state==="death")for(const l of u.limbs){if(!l.leg.userData.detached)l.leg.rotation.x+=(.42*deathBlend-l.leg.rotation.x)*Math.min(1,dt*5);if(!l.arm.userData.detached)l.arm.rotation.z+=(-l.side*.28*deathBlend-l.arm.rotation.z)*Math.min(1,dt*5);}
 u.head.rotation.y+=(lookYaw-u.head.rotation.y)*Math.min(1,dt*4.2);u.head.rotation.x+=(lookPitch-u.head.rotation.x)*Math.min(1,dt*4.2);
 u.torso.position.y=(running?Math.abs(Math.sin(u.phase*2))*.025:0);
 // Hits are shown with directional blood/debris particles, not a full-body red flash.
}
