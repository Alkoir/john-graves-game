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
 const visual=new T.Group();visual.name="procedural-character-fallback";visual.rotation.y=Math.PI;visual.scale.setScalar(.94);root.add(visual);
 const coatColor=new T.Color(coat).lerp(new T.Color(0x69766a),.34);
 const trouserColor=new T.Color(trousers).lerp(new T.Color(0x626b60),.25);
 const cloth=new T.MeshStandardMaterial({color:coatColor,roughness:.88,metalness:.01});
 const pants=new T.MeshStandardMaterial({color:trouserColor,roughness:.9,metalness:0});
 const armor=new T.MeshStandardMaterial({color:0x343d38,roughness:.72,metalness:.08});
 const armorLight=new T.MeshStandardMaterial({color:0x59645a,roughness:.82,metalness:.04});
 const webbing=new T.MeshStandardMaterial({color:0x252d29,roughness:.92});
 const dark=new T.MeshStandardMaterial({color:0x202622,roughness:.8});
 const rubber=new T.MeshStandardMaterial({color:0x151918,roughness:.96});
 const skinMat=new T.MeshStandardMaterial({color:skin,roughness:.9});
 const metal=new T.MeshStandardMaterial({color:0x292f2d,roughness:.42,metalness:.68});
 const polymer=new T.MeshStandardMaterial({color:0x1b201e,roughness:.72,metalness:.08});
 const make=(parent,geometry,material,pos=[0,0,0],scale,rot)=>{
  const mesh=new T.Mesh(geometry,material);mesh.position.set(...pos);
  if(scale)mesh.scale.set(...scale);if(rot)mesh.rotation.set(...rot);
  mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
 };
 const box=(parent,size,pos,material=armor,rot)=>make(parent,new T.BoxGeometry(...size),material,pos,undefined,rot);
 // Adult silhouette: approximately 1.8 m after the visual root's 0.9 scale.
 // Head height ~0.24 m; torso ~0.54 m; legs ~0.95 m.
 const torso=new T.Group();torso.name="torso-hit-zone";torso.userData.hitZone="torso";visual.add(torso);
 const torsoMesh=make(torso,new T.CapsuleGeometry(.225,.40,8,16),cloth,[0,1.19,0],[1,1,.82]);
 make(torso,new T.CylinderGeometry(.205,.19,.18,16),cloth,[0,.91,0],[1,1,.82]);
 // Jacket hem, seams and shoulder reinforcement.
 box(torso,[.39,.055,.30],[0,.91,0],webbing);
 for(const side of [-1,1]){
  const shoulder=make(torso,new T.SphereGeometry(.105,12,10),cloth,[side*.235,1.39,0],[1.22,.78,1.08]);
  shoulder.userData.noHit=false;
  box(torso,[.075,.36,.065],[side*.13,1.19,-.205],webbing,[0,0,side*.10]);
 }
 // Neck and realistically sized head.
 make(torso,new T.CylinderGeometry(.075,.09,.16,12),skinMat,[0,1.49,0]);
 const head=new T.Group();head.name="head-hit-zone";head.userData.hitZone="head";head.position.set(0,1.57,0);visual.add(head);
 make(head,new T.SphereGeometry(.12,18,14),skinMat,[0,.12,0],[.91,1.04,.9]);
 make(head,new T.SphereGeometry(.055,12,10),skinMat,[0,.045,-.055],[.9,.65,.9]); // jaw
 // Helmet shell, rim and front mount.
 if(hat){
  make(head,new T.SphereGeometry(.139,16,12),armor,[0,.265,0],[1.02,.62,1.02]);
  make(head,new T.CylinderGeometry(.139,.139,.025,16),webbing,[0,.238,0]);
  box(head,[.075,.055,.045],[0,.255,-.125],dark);
  box(head,[.035,.10,.025],[0,.19,-.14],armorLight);
  for(const side of [-1,1]){
   box(head,[.018,.075,.025],[side*.125,.17,0],webbing);
   make(head,new T.SphereGeometry(.018,8,6),dark,[side*.13,.13,0]);
  }
 }
 // Plate carrier with curved shoulder straps, front plate and modular pouches.
 const carrier=new T.Group();carrier.name="plate-carrier";torso.add(carrier);
 const plate=make(carrier,new T.CapsuleGeometry(.19,.22,5,12),armor,[0,1.22,-.195],[1,.82,.30]);
 box(carrier,[.31,.045,.035],[0,1.39,-.225],webbing);
 for(const side of [-1,1]){
  box(carrier,[.055,.30,.055],[side*.145,1.40,-.12],webbing,[0,0,side*.08]);
  const pouch=new T.Group();pouch.name="equipment-pouch";pouch.userData.isPouch=true;pouch.userData.swayFactor=side*.65;
  pouch.position.set(side*.125,1.12,-.245);carrier.add(pouch);
  box(pouch,[.095,.145,.065],[0,0,0],armorLight);
  box(pouch,[.099,.025,.072],[0,.055,-.004],webbing);
  box(pouch,[.022,.018,.012],[0,.05,-.043],dark);
  pouch.userData.baseY=pouch.position.y;
  if(side===1){
   box(carrier,[.105,.16,.07],[.205,1.30,.02],armorLight);
   make(carrier,new T.CylinderGeometry(.004,.004,.16,6),dark,[.205,1.46,.02]);
  }
 }
 // Chest MOLLE rows, restrained so the silhouette remains readable at game distance.
 for(let row=0;row<3;row++)for(let col=0;col<5;col++){
  box(carrier,[.038,.012,.012],[ -.152+col*.076,1.30-row*.045,-.238],webbing);
 }
 // Waist belt and two utility pouches.
 box(torso,[.43,.075,.31],[0,.91,0],webbing);
 for(const side of [-1,1]){
  box(torso,[.09,.12,.09],[side*.245,.91,-.015],armor);
  box(torso,[.07,.08,.075],[side*.25,.90,-.065],webbing);
 }
 // Articulated legs: hip group, knee pivot, calf and boots. Hit zones remain whole-leg groups.
 const limbs=[];
 for(const side of [-1,1]){
  const leg=new T.Group();leg.name=side<0?"left-leg-hit-zone":"right-leg-hit-zone";leg.userData.hitZone="leg";leg.userData.side=side;leg.position.set(side*.145,.91,0);visual.add(leg);
  make(leg,new T.CapsuleGeometry(.105,.34,7,12),pants,[0,-.205,0],[1,1,.9]);
  box(leg,[.205,.16,.22],[0,-.30,-.015],pants);
  const knee=new T.Group();knee.name=side<0?"left-knee":"right-knee";knee.position.set(0,-.405,-.012);leg.add(knee);
  make(knee,new T.SphereGeometry(.105,12,10),pants,[0,0,0],[1,.72,.78]);
  make(knee,new T.CapsuleGeometry(.088,.31,7,12),pants,[0,-.205,-.012],[1,1,.92]);
  // Reinforced knee pad and boot.
  make(knee,new T.SphereGeometry(.092,10,8),armor,[0,-.025,-.085],[1,.88,.35]);
  make(knee,new T.BoxGeometry(.19,.19,.31),rubber,[0,-.405,-.055]);
  make(knee,new T.BoxGeometry(.195,.045,.30),dark,[0,-.32,-.055]);
  box(knee,[.18,.07,.035],[0,-.28,-.20],armor);
  leg.userData.knee=knee;
  // Shoulder and elbow pivots let the forearms react independently.
  const arm=new T.Group();arm.name=side<0?"left-arm-hit-zone":"right-arm-hit-zone";arm.userData.hitZone="arm";arm.userData.side=side;arm.position.set(side*.255,1.38,-.005);visual.add(arm);
  arm.rotation.set(.52,0,side*.10);
  make(arm,new T.CapsuleGeometry(.073,.27,7,12),cloth,[0,-.145,-.012],[1,1,.95]);
  make(arm,new T.SphereGeometry(.078,10,8),armor,[0,-.29,-.045],[1,.8,.9]);
  const elbow=new T.Group();elbow.name=side<0?"left-elbow":"right-elbow";elbow.position.set(0,-.30,-.045);arm.add(elbow);
  make(elbow,new T.CapsuleGeometry(.064,.235,7,12),cloth,[0,-.125,-.045],[1,1,.92]);
  make(elbow,new T.CylinderGeometry(.071,.071,.055,10),webbing,[0,-.02,-.025],[1,1,1],[Math.PI/2,0,0]);
  make(elbow,new T.SphereGeometry(.061,10,8),skinMat,[0,-.27,-.09],[1,.85,1]);
  arm.userData.elbow=elbow;
  limbs.push({leg,arm,elbow,knee,side});
 }
 // Detailed compact rifle and sidearm. The weapon axis points along local -Z.
 const gunGroup=new T.Group();gunGroup.name="weapon-rig";gunGroup.position.y=.20;visual.add(gunGroup);const variants={};
 const makeWeapon=(id,build)=>{const group=new T.Group();group.name=id;gunGroup.add(group);build(group);variants[id]=group;};
 makeWeapon("rifle",g=>{
  box(g,[.078,.085,.43],[0,1.19,-.43],metal);
  box(g,[.075,.025,.39],[0,1.237,-.43],metal);
  box(g,[.065,.07,.22],[0,1.19,-.16],polymer);
  box(g,[.058,.105,.23],[0,1.115,-.39],polymer,[.18,0,0]);
  box(g,[.105,.085,.17],[0,1.19,-.76],polymer);
  make(g,new T.CylinderGeometry(.014,.014,.35,10),metal,[0,1.19,-1.015],[1,1,1],[Math.PI/2,0,0]);
  make(g,new T.CylinderGeometry(.021,.018,.055,10),metal,[0,1.19,-1.22],[1,1,1],[Math.PI/2,0,0]);
  box(g,[.045,.16,.07],[0,1.065,-.42],polymer,[.16,0,0]);
  box(g,[.035,.12,.06],[0,1.03,-.42],dark);
  box(g,[.105,.055,.18],[0,1.29,-.52],metal);
  box(g,[.035,.045,.075],[0,1.34,-.53],dark);
  make(g,new T.CylinderGeometry(.018,.018,.05,10),metal,[0,1.37,-.53],[1,1,1],[Math.PI/2,0,0]);
  make(g,new T.CircleGeometry(.014,12),new T.MeshBasicMaterial({color:0x56717a,transparent:true,opacity:.48}),[0,1.37,-.505]);
  // Magazine, trigger guard and sling.
  box(g,[.045,.16,.065],[0,1.075,-.56],polymer,[.12,0,0]);
  box(g,[.085,.018,.09],[0,1.12,-.52],metal);
  make(g,new T.TorusGeometry(.035,.006,6,12),metal,[0,1.13,-.37],[1,1,.65]);
  make(g,new T.CylinderGeometry(.006,.006,.48,6),webbing,[.075,1.12,-.47],[1,1,1],[.15,0,.1]);
 });
 makeWeapon("pistol",g=>{
  box(g,[.06,.075,.22],[0,1.19,-.39],metal);
  box(g,[.052,.14,.07],[0,1.09,-.35],polymer,[.18,0,0]);
  box(g,[.065,.025,.12],[0,1.24,-.39],metal);
  make(g,new T.CylinderGeometry(.012,.012,.12,8),metal,[0,1.19,-.53],[1,1,1],[Math.PI/2,0,0]);
 });
 makeWeapon("shotgun",g=>{
  box(g,[.09,.09,.42],[0,1.18,-.45],metal);
  box(g,[.10,.08,.20],[0,1.18,-.17],polymer);
  box(g,[.065,.13,.08],[0,1.08,-.42],polymer);
  make(g,new T.CylinderGeometry(.019,.019,.42,10),metal,[0,1.18,-.86],[1,1,1],[Math.PI/2,0,0]);
  make(g,new T.CylinderGeometry(.012,.012,.35,8),webbing,[.045,1.13,-.72],[1,1,1],[Math.PI/2,0,0]);
 });
 const muzzle=new T.Mesh(new T.OctahedronGeometry(.045,0),new T.MeshBasicMaterial({color:0xffb45c}));
 muzzle.position.set(0,1.39,-1.26);muzzle.visible=false;visual.add(muzzle);
 const muzzlePoint=muzzleLight?new T.PointLight(0xff9b42,0,2.2):null;
 if(muzzlePoint){muzzlePoint.position.copy(muzzle.position);visual.add(muzzlePoint);}
 root.userData={THREE:T,role,visualRoot:visual,mixer:null,actions:{},currentAction:null,torso,torsoMesh,head,limbs,gun:gunGroup,weaponVariants:variants,activeWeapon:"rifle",muzzle,muzzlePoint,carrier,state:"idle",flash:0,phase:0,health:100,deathProgress:0,hitTime:0};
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
 actor.userData.muzzle.position.z=id==="pistol"?-.53:id==="shotgun"?-1.07:-1.26;
}

function solveArmIK(T,limb,target,pole){
 const upperLength=.30,foreLength=.28,shoulder=limb.arm.position.clone();
 const delta=target.clone().sub(shoulder),rawDistance=delta.length();
 if(rawDistance<.001)return;
 const distance=Math.max(Math.abs(upperLength-foreLength)+.002,Math.min(upperLength+foreLength-.002,rawDistance));
 const direction=delta.normalize();
 const bend=pole.clone().addScaledVector(direction,-pole.dot(direction)).normalize();
 if(bend.lengthSq()<.001)bend.set(limb.side,0,1);
 const along=(upperLength*upperLength+distance*distance-foreLength*foreLength)/(2*distance);
 const height=Math.sqrt(Math.max(0,upperLength*upperLength-along*along));
 const elbow=shoulder.clone().addScaledVector(direction,along).addScaledVector(bend,height);
 const upperDirection=elbow.clone().sub(shoulder).normalize();
 const foreDirection=target.clone().sub(elbow).normalize();
 const down=new T.Vector3(0,-1,0);
 const upperQ=new T.Quaternion().setFromUnitVectors(down,upperDirection);
 const foreQ=new T.Quaternion().setFromUnitVectors(down,foreDirection);
 const inverseUpper=upperQ.clone().invert();
 const elbowLocal=elbow.sub(shoulder).applyQuaternion(inverseUpper);
 const blend=Math.min(1,Math.max(.0,limb.ikBlend??1));
 limb.arm.quaternion.slerp(upperQ,blend);
 limb.elbow.position.lerp(elbowLocal,blend);
 const localForeQ=inverseUpper.multiply(foreQ);
 limb.elbow.quaternion.slerp(localForeQ,blend);
}
function weaponGripInVisual(T,visual,gun,point){
 visual.updateMatrixWorld(true);
 const p=gun.localToWorld(new T.Vector3(...point));
 return visual.worldToLocal(p);
}
export function animateHumanoid(actor,dt,{speed=0,state="idle",lookYaw=0,lookPitch=0,hit=false}={}){
 if(!actor)return;const u=actor.userData,T=u.THREE;u.phase+=Math.max(0,dt)*(speed>0?9:2);u.state=state;
 // GLB rigs keep their authored animation untouched; procedural motion is fallback-only.
 if(u.mixer){
  const actionName=state==="death"?"death":state==="hit"?"hit":state==="run"||speed>1.55?"run":speed>.05?"walk":state==="aim"||state==="fire"?"aim":state==="reload"?"reload":"idle";
  playHumanoidAction(actor,actionName);
  u.mixer.update(dt);
  return;
 }
 const moving=Math.min(1,Math.max(0,speed)/1.2),running=state==="run"||speed>1.55;
 const blend=Math.min(1,dt*7),legAmplitude=(running?.82:.62)*moving;
 for(const l of u.limbs){
  // Opposite gait phases: one leg advances while the other moves back.
  const legPhase=u.phase+(l.side>0?Math.PI:0);
  const stride=Math.sin(legPhase)*legAmplitude;
  const legTarget=stride;
  const armTarget=1.02+(state==="death"?.72:state==="hit"?.18:-stride*.12+((state==="aim"||state==="fire")?.06:state==="reload"||state==="crouch"?-.1:0));
  if(!l.leg.userData.detached){
   l.leg.rotation.x+=(legTarget-l.leg.rotation.x)*blend;
   // Knee flexion is one-directional; no backward hyperextension on the return stride.
   const kneeTarget=state==="death"?.38*Math.min(1,u.deathProgress||0):Math.max(0,Math.sin(legPhase))*(running?.78:.48)*moving;
   l.knee.rotation.x+=(kneeTarget-l.knee.rotation.x)*Math.min(1,dt*9);
  }
  if(!l.arm.userData.detached){
   l.arm.rotation.x+=(armTarget-l.arm.rotation.x)*blend;
   l.arm.rotation.z+=(l.side*.10-l.arm.rotation.z)*blend;
   const elbowTarget=state==="death"?.72:state==="reload"?.88:(state==="aim"||state==="fire")?.58:.34+moving*.12;
   l.elbow.rotation.x+=(elbowTarget-l.elbow.rotation.x)*Math.min(1,dt*8);
  }
 }
 // Secondary motion: equipment lags behind the torso instead of moving as one rigid block.
 if(u.carrier){
  const sway=Math.sin(u.phase*.5)*moving*.035,bob=Math.abs(Math.sin(u.phase))*.012*moving;
  u.carrier.rotation.z+=(sway-u.carrier.rotation.z)*Math.min(1,dt*6);
  u.carrier.children.forEach(child=>{
   if(!child.userData.isPouch)return;
   child.rotation.z=Math.sin(u.phase*.5)*moving*.045*child.userData.swayFactor;
   child.position.y=child.userData.baseY+bob*.35;
  });
 }
 const deathBlend=state==="death"?Math.min(1,u.deathProgress||0):0;
 // The pelvis/shoulder counter-rotation is subtle by design, so it doesn't distort the weapon silhouette.
 const bodyCounter=Math.sin(u.phase)*moving*(running?.095:.065);
 const torsoYaw=lookYaw-bodyCounter*.32;
 const torsoRoll=bodyCounter*.55;
 u.torso.rotation.y+=(torsoYaw-u.torso.rotation.y)*Math.min(1,dt*3.4);
 u.torso.rotation.z+=(torsoRoll-u.torso.rotation.z)*Math.min(1,dt*5);
 const torsoPitch=state==="hit"?.2:state==="death"?.28*deathBlend:(state==="aim"||state==="fire")?-.035+Math.max(-.12,Math.min(.12,lookPitch*.18)):moving>0?-.055*moving:0;
 u.torso.rotation.x+=(torsoPitch-u.torso.rotation.x)*Math.min(1,dt*(state==="hit"?14:5));
 if(state==="death")for(const l of u.limbs){if(!l.leg.userData.detached)l.leg.rotation.x+=(.42*deathBlend-l.leg.rotation.x)*Math.min(1,dt*5);if(!l.arm.userData.detached)l.arm.rotation.z+=(-l.side*.28*deathBlend-l.arm.rotation.z)*Math.min(1,dt*5);}
 u.head.rotation.y+=(lookYaw-u.head.rotation.y)*Math.min(1,dt*4.2);
 u.head.rotation.x+=(lookPitch-u.head.rotation.x)*Math.min(1,dt*4.2);
 const bodyBob=running?Math.abs(Math.sin(u.phase*2))*.045*moving:Math.abs(Math.sin(u.phase))*.026*moving;
 u.torso.position.y+=(bodyBob-u.torso.position.y)*Math.min(1,dt*10);
 u.head.position.y+=(1.57+bodyBob*.72-u.head.position.y)*Math.min(1,dt*10);
 // Weapon motion is subtle and applied to the weapon rig, not to the whole torso.
 const firing=state==="fire";
 if(firing&&!u.wasFiring)u.recoil=.075;
 u.wasFiring=firing;
 u.recoil=(u.recoil||0)*Math.exp(-dt*15);
 const weaponSway=Math.sin(u.phase*.5)*moving*.012+Math.sin(u.phase*.23)*.002;
 u.gun.position.set(weaponSway*.35,u.recoil*.012,u.recoil*.045);
 u.gun.rotation.set(Math.max(-.38,Math.min(.48,lookPitch))-u.recoil*.10,weaponSway*.35,Math.sin(u.phase*.5)*moving*.008);
 // Solve both arms against actual grip points on the weapon. The support hand releases
 // during reload; death/hit poses remain free to play without IK fighting them.
 if(state!=="death"&&state!=="hit"&&u.gun.visible!==false){
  const gripBySide={
   1:state==="reload"?null:[.075,1.105,-.36],
   "-1":state==="reload"?null:[-.075,1.12,-.475]
  };
  for(const limb of u.limbs){
   const grip=gripBySide[limb.side];
   if(!grip||limb.arm.userData.detached)continue;
   const target=weaponGripInVisual(T,u.visualRoot,u.gun,grip);
   const pole=new T.Vector3(limb.side*.9,0,.45);
   limb.ikBlend=Math.min(1,dt*12);
   solveArmIK(T,limb,target,pole);
  }
 }
 // Hits remain directional particle effects; death, damage and reload states retain their existing pose overrides.
}