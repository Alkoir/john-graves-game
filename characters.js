// Цельный low-poly риг: все части привязаны к одной опорной группе.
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
export function createHumanoid(T,{role="guard",coat=0x252a27,trousers=0x343a38,skin=0x9a8068,hat=true,muzzleLight=false}={}){
 const root=new T.Group();root.name=role+" humanoid";
 const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.9});
 const metal=new T.MeshStandardMaterial({color:0x303735,roughness:.65,metalness:.28});
 const torso=new T.Group();torso.position.set(0,1.18,0);root.add(torso);
 const torsoParts=[
  {geometry:new T.CapsuleGeometry(.265,.47,3,7),position:[0,0,0],color:coat},
  {geometry:new T.BoxGeometry(.49,.12,.31),position:[0,-.25,0],color:0x171a17},
  {geometry:new T.CylinderGeometry(.075,.085,.16,8),position:[0,.32,0],color:skin},
  {geometry:new T.ConeGeometry(.34,.88,7,1,true),position:[0,-.08,.16],rotation:[Math.PI,0,0],color:coat}
 ];
 const torsoMesh=merged(T,torso,torsoParts,cloth);
 const head=new T.Group();head.position.set(0,1.55,0);root.add(head);
 const headParts=[{geometry:new T.SphereGeometry(.18,10,8),position:[0,.11,0],color:skin}];
 if(hat){
  headParts.push(
   {geometry:new T.CylinderGeometry(.205,.205,.075,10),position:[0,.265,0],color:0x171a17},
   {geometry:new T.BoxGeometry(.32,.035,.22),position:[0,.235,-.12],color:0x171a17},
   {geometry:new T.CylinderGeometry(.17,.19,.16,9),position:[0,.35,0],color:0x20231f}
  );
 }
 merged(T,head,headParts,cloth);
 const limbs=[];
 for(const side of [-1,1]){
  const leg=new T.Group();leg.position.set(side*.145,.72,0);root.add(leg);
  merged(T,leg,[
   {geometry:new T.CapsuleGeometry(.105,.38,3,6),position:[0,-.22,0],color:trousers},
   {geometry:new T.BoxGeometry(.19,.115,.31),position:[0,-.475,-.055],color:0x302b24},
   {geometry:new T.BoxGeometry(.205,.045,.32),position:[0,-.535,-.055],color:0x191b19}
  ],cloth);
  const arm=new T.Group();arm.position.set(side*.305,1.31,-.015);root.add(arm);
  merged(T,arm,[
   {geometry:new T.CapsuleGeometry(.082,.34,3,6),position:[0,-.18,0],color:coat},
   {geometry:new T.SphereGeometry(.078,7,6),position:[0,-.385,-.018],color:skin}
  ],cloth);
  limbs.push({leg,arm,side});
 }
 const gunGroup=new T.Group();root.add(gunGroup);const variants={};
 const makeWeapon=(id,parts)=>{const group=new T.Group();gunGroup.add(group);merged(T,group,parts,metal);variants[id]=group;};
 makeWeapon("pistol",[
  {geometry:new T.BoxGeometry(.09,.1,.24),position:[.12,1.24,-.32],color:0x303735},
  {geometry:new T.BoxGeometry(.075,.17,.1),position:[.12,1.13,-.24],color:0x493a2a}
 ]);
 makeWeapon("rifle",[
  {geometry:new T.BoxGeometry(.1,.1,.65),position:[.12,1.24,-.48],color:0x303735},
  {geometry:new T.BoxGeometry(.12,.13,.24),position:[.12,1.24,-.13],color:0x493a2a}
 ]);
 makeWeapon("shotgun",[
  {geometry:new T.BoxGeometry(.12,.12,.68),position:[.12,1.22,-.49],color:0x303735},
  {geometry:new T.BoxGeometry(.15,.13,.25),position:[.12,1.14,-.31],color:0x493a2a}
 ]);
 const muzzle=new T.Mesh(new T.OctahedronGeometry(.055,0),new T.MeshBasicMaterial({color:0xffb45c}));muzzle.position.set(.12,1.24,-.84);muzzle.visible=false;root.add(muzzle);
 const muzzlePoint=muzzleLight?new T.PointLight(0xff9b42,0,2.2):null;if(muzzlePoint){muzzlePoint.position.copy(muzzle.position);root.add(muzzlePoint);}
 root.userData={role,torso,torsoMesh,head,limbs,gun:gunGroup,weaponVariants:variants,activeWeapon:"rifle",muzzle,muzzlePoint,state:"idle",flash:0,phase:0,health:100};
 setHumanoidWeapon(root,"rifle");if(role==="civilian")gunGroup.visible=false;
 return root;
}
export function setHumanoidWeapon(actor,id="rifle"){
 if(!actor?.userData?.weaponVariants?.[id])return;
 actor.userData.activeWeapon=id;
 for(const [key,group] of Object.entries(actor.userData.weaponVariants))group.visible=key===id;
 actor.userData.muzzle.position.z=id==="pistol"?-.53:-.84;
}
export function animateHumanoid(actor,dt,{speed=0,state="idle",lookYaw=0,lookPitch=0,hit=false}={}){
 if(!actor)return;const u=actor.userData;u.phase+=dt*(speed>0?9:2);u.state=state;
 const moving=Math.min(1,Math.max(0,speed)/3),running=state==="run";
 for(const l of u.limbs){
  const swing=Math.sin(u.phase)*moving*(running?.72:.48)*l.side,blend=Math.min(1,dt*12);
  const legTarget=swing,armTarget=-swing*.7+((state==="aim"||state==="fire")?-.48:state==="reload"||state==="crouch"?-.18:0);
  l.leg.rotation.x+=(legTarget-l.leg.rotation.x)*blend;
  l.arm.rotation.x+=(armTarget-l.arm.rotation.x)*blend;
  l.arm.rotation.z+=(-l.side*.08-l.arm.rotation.z)*blend;
 }
 u.torso.rotation.y+=(lookYaw-u.torso.rotation.y)*Math.min(1,dt*5);
 u.torso.rotation.x+=(((state==="aim"||state==="fire")?-.035:0)-u.torso.rotation.x)*Math.min(1,dt*5);
 u.head.rotation.y+=(lookYaw-u.head.rotation.y)*Math.min(1,dt*7);
 u.head.rotation.x+=(lookPitch-u.head.rotation.x)*Math.min(1,dt*7);
 u.torso.position.y=(running?Math.abs(Math.sin(u.phase*2))*.025:0);
 u.torsoMesh.material.emissive.setHex(hit?0x5a1c15:0x000000);
}
