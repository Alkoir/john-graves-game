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
 // Модель собрана лицом к -Z, тогда как навигация и yaw ИИ используют +Z.
 // Разворачиваем только визуальный риг, не трогая направление и математику поведения актёра.
 visual.rotation.y=Math.PI;visual.scale.setScalar(.9);root.add(visual);
 const cloth=new T.MeshLambertMaterial({vertexColors:true});
  const coatColor=new T.Color(coat).lerp(new T.Color(0x59635b),.3).getHex();
  const trouserColor=new T.Color(trousers).lerp(new T.Color(0x505850),.22).getHex();
 const detail=new T.MeshLambertMaterial({color:0x272824});
 const skinMat=new T.MeshLambertMaterial({color:skin});
 const torso=new T.Group();torso.position.set(0,1.18,0);visual.add(torso);
 const torsoParts=[
  {geometry:new T.CapsuleGeometry(.265,.47,6,14),position:[0,0,0],color:coatColor},
  {geometry:new T.BoxGeometry(.49,.12,.31),position:[0,-.25,0],color:0x343b36},
  {geometry:new T.CylinderGeometry(.075,.085,.16,8),position:[0,.32,0],color:skin},
  {geometry:new T.ConeGeometry(.34,.88,7,1,true),position:[0,-.08,.16],color:coatColor},
  {geometry:new T.BoxGeometry(.43,.11,.34),position:[0,.2,-.025],color:0x3c443e}
 ];
 const torsoMesh=merged(T,torso,torsoParts,cloth);
 // Воротник, ремень, кобура и подсумки добавляют читаемый силуэт без тяжёлой геометрии.
 addBox(T,torso,detail,[.34,.075,.045],[0,.27,-.17]);
 addBox(T,torso,detail,[.055,.42,.045],[.19,-.015,-.19]);
 // Segmented plate carrier: chest plate, shoulder straps and utility pouches.
 addBox(T,torso,detail,[.34,.39,.075],[0,.015,-.205],0x59635b);
 addBox(T,torso,detail,[.27,.27,.035],[0,.015,-.252],0x70796f);
 addBox(T,torso,detail,[.11,.075,.025],[0,.12,-.276],0x8a795b);
 for(const side of [-1,1]){
  addBox(T,torso,detail,[.105,.16,.075],[side*.205,-.17,-.225],0x626b61);
  addBox(T,torso,detail,[.09,.11,.055],[side*.13,-.27,-.22],0x6b624c);
 }
 // Ремень, пряжка, нагрудные ремни и подсумки читаются даже на небольшом экране.
 addBox(T,torso,detail,[.075,.09,.035],[0,-.19,-.205],0x9a8053);
 for(const side of [-1,1]){
  addBox(T,torso,detail,[.105,.13,.075],[side*.205,-.13,-.04]);
  const strap=new T.Mesh(new T.BoxGeometry(.045,.48,.035),detail);
  strap.position.set(side*.105,.005,-.178);strap.rotation.z=side*.19;torso.add(strap);
  const shoulder=new T.Mesh(new T.SphereGeometry(.105,10,8),new T.MeshLambertMaterial({color:coat}));
  shoulder.position.set(side*.245,.19,0);shoulder.scale.set(1,.78,1.12);torso.add(shoulder);
 }
 for(let i=0;i<3;i++){
  const button=new T.Mesh(new T.SphereGeometry(.018,7,6),new T.MeshLambertMaterial({color:0x9b8a69}));
  button.position.set(0,.11-i*.12,-.205);torso.add(button);
 }
 const head=new T.Group();head.position.set(0,1.55,0);visual.add(head);
 const headParts=[
  {geometry:new T.SphereGeometry(.18,16,12),position:[0,.11,0],color:skin},
  {geometry:new T.BoxGeometry(.12,.055,.12),position:[0,.045,-.15],color:0x493b31}
 ];
 if(hat)headParts.push(
  {geometry:new T.CylinderGeometry(.205,.205,.075,10),position:[0,.265,0],color:0x171a17},
  {geometry:new T.BoxGeometry(.32,.035,.22),position:[0,.235,-.12],color:0x171a17},
  {geometry:new T.SphereGeometry(.205,12,8),position:[0,.31,0],scale:[1,.62,1.05],color:0x303833},
  {geometry:new T.CylinderGeometry(.17,.19,.12,10),position:[0,.35,0],color:0x202722},
  {geometry:new T.BoxGeometry(.34,.045,.24),position:[0,.27,-.09],color:0x3e4841}
 );
 merged(T,head,headParts,cloth);
 // Балаклава закрывает нижнюю часть лица; гарнитура и крепления завершают шлем.
 addBox(T,head,detail,[.235,.13,.16],[0,.035,-.015],0x343b36);
 for(const side of [-1,1]){
  addBox(T,head,detail,[.075,.09,.055],[side*.195,.105,0],0x454d47);
  addBox(T,head,detail,[.035,.06,.045],[side*.205,.11,-.025],0x77745f);
 }
 // Лицо: нос и тёмные глазные плоскости. Это стилизованный low-poly персонаж, не фотореалистичная модель.
 const nose=new T.Mesh(new T.SphereGeometry(.022,8,6),skinMat);nose.scale.set(.8,1,.8);nose.position.set(0,.105,-.174);head.add(nose);
 const eyeMat=new T.MeshLambertMaterial({color:0xb0a18a});
  for(const side of [-1,1]){const eye=new T.Mesh(new T.SphereGeometry(.014,8,6),eyeMat);eye.position.set(side*.067,.145,-.164);head.add(eye);}
  const mouth=new T.Mesh(new T.BoxGeometry(.065,.009,.008),detail);mouth.position.set(0,.055,-.17);head.add(mouth);
 const limbs=[];
 for(const side of [-1,1]){
  const leg=new T.Group();leg.position.set(side*.145,.556,0);visual.add(leg);
  merged(T,leg,[
   {geometry:new T.CapsuleGeometry(.105,.46,5,12),position:[0,-.245,0],color:trouserColor},
   {geometry:new T.BoxGeometry(.19,.115,.31),position:[0,-.535,-.055],color:0x34372f},
   {geometry:new T.BoxGeometry(.205,.045,.32),position:[0,-.605,-.055],color:0x242a27}
  ],cloth);
  addBox(T,leg,detail,[.18,.12,.055],[0,-.34,-.12],0x5c655d);
  addBox(T,leg,detail,[.22,.095,.34],[0,-.55,-.075],0x414941);
  
  const arm=new T.Group();if(side<0){arm.position.set(-.245,1.45,-.08);arm.rotation.set(-.9,0,.48);}else arm.position.set(side*.305,1.31,-.015);visual.add(arm);
  merged(T,arm,[
   {geometry:new T.CapsuleGeometry(.082,.34,5,12),position:[0,-.18,0],color:coatColor},
   {geometry:new T.SphereGeometry(.078,12,9),position:[0,-.385,-.018],color:skin},
   {geometry:new T.CapsuleGeometry(.078,.025,4,10),position:[0,-.31,-.005],color:0x252824}
  ],cloth);
  // Небольшие детали формы: ворот, манжеты и отдельные плечевые накладки.
  const cuff=new T.Mesh(new T.CylinderGeometry(.079,.079,.055,12),detail);cuff.position.set(0,-.34,-.018);arm.add(cuff);
  limbs.push({leg,arm,side});
 }
 const gunGroup=new T.Group();visual.add(gunGroup);const variants={};
 const makeWeapon=(id,parts)=>{const group=new T.Group();gunGroup.add(group);merged(T,group,parts,detail);variants[id]=group;};
 makeWeapon("pistol",[
  {geometry:new T.BoxGeometry(.09,.1,.24),position:[.12,1.24,-.32],color:0x303735},
  {geometry:new T.BoxGeometry(.075,.17,.1),position:[.12,1.13,-.24],color:0x493a2a}
 ]);
 makeWeapon("rifle",[
  {geometry:new T.BoxGeometry(.1,.1,.65),position:[.12,1.24,-.48],color:0x303735},
  {geometry:new T.BoxGeometry(.12,.13,.24),position:[.12,1.24,-.13],color:0x493a2a},
  {geometry:new T.BoxGeometry(.085,.2,.14),position:[.12,1.105,-.43],color:0x252b29},
  {geometry:new T.BoxGeometry(.13,.09,.19),position:[.12,1.24,-.82],color:0x343c38},
  {geometry:new T.CylinderGeometry(.024,.024,.42,8),position:[.12,1.24,-.98],rotation:[Math.PI/2,0,0],color:0x68716a},
  {geometry:new T.BoxGeometry(.12,.055,.11),position:[.12,1.34,-.49],color:0x242a27},
  {geometry:new T.BoxGeometry(.075,.06,.12),position:[.12,1.31,-.51],color:0x6e765f},
  {geometry:new T.BoxGeometry(.08,.07,.22),position:[.12,1.17,-.22],color:0x252b29},
   {geometry:new T.BoxGeometry(.075,.055,.19),position:[.12,1.205,-.61],color:0x566057}
 ]);
 makeWeapon("shotgun",[
  {geometry:new T.BoxGeometry(.12,.12,.68),position:[.12,1.22,-.49],color:0x303735},
  {geometry:new T.BoxGeometry(.15,.13,.25),position:[.12,1.14,-.31],color:0x493a2a}
 ]);
 const muzzle=new T.Mesh(new T.OctahedronGeometry(.055,0),new T.MeshBasicMaterial({color:0xffb45c}));muzzle.position.set(.12,1.24,-.84);muzzle.visible=false;visual.add(muzzle);
 const muzzlePoint=muzzleLight?new T.PointLight(0xff9b42,0,2.2):null;if(muzzlePoint){muzzlePoint.position.copy(muzzle.position);visual.add(muzzlePoint);}
 root.userData={role,visualRoot:visual,externalModel:null,mixer:null,actions:{},currentAction:null,torso,torsoMesh,head,limbs,gun:gunGroup,weaponVariants:variants,activeWeapon:"rifle",muzzle,muzzlePoint,state:"idle",flash:0,phase:0,health:100,deathProgress:0,hitTime:0};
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
  const swing=Math.sin(u.phase)*moving*(running?.72:.48)*l.side,blend=Math.min(1,dt*12);
  const legTarget=swing,armTarget=(l.side<0?-.9:0)+(state==="death"?.72:state==="hit"?.32:-swing*.7+((state==="aim"||state==="fire")?-.48:state==="reload"||state==="crouch"?-.18:0));
  l.leg.rotation.x+=(legTarget-l.leg.rotation.x)*blend;l.arm.rotation.x+=(armTarget-l.arm.rotation.x)*blend;l.arm.rotation.z+=((l.side<0?.48:-l.side*.08)-l.arm.rotation.z)*blend;
 }
 u.torso.rotation.y+=(lookYaw-u.torso.rotation.y)*Math.min(1,dt*5);
 const deathBlend=state==="death"?Math.min(1,u.deathProgress||0):0;
 const torsoPitch=state==="hit"?.2:state==="death"?.28*deathBlend:(state==="aim"||state==="fire")?-.035:0;
 u.torso.rotation.x+=(torsoPitch-u.torso.rotation.x)*Math.min(1,dt*(state==="hit"?14:5));
 if(state==="death")for(const l of u.limbs){l.leg.rotation.x+=(.42*deathBlend-l.leg.rotation.x)*Math.min(1,dt*5);l.arm.rotation.z+=(-l.side*.28*deathBlend-l.arm.rotation.z)*Math.min(1,dt*5);}
 u.head.rotation.y+=(lookYaw-u.head.rotation.y)*Math.min(1,dt*7);u.head.rotation.x+=(lookPitch-u.head.rotation.x)*Math.min(1,dt*7);
 u.torso.position.y=(running?Math.abs(Math.sin(u.phase*2))*.025:0);
 u.torsoMesh.material.emissive.setHex(hit?0x5a1c15:0x000000);
}
