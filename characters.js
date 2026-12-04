// Общий low-poly humanoid. Части объединены в меши, суставы остаются независимыми.
function mergeParts(T,parent,parts,material){
 const positions=[],normals=[],uvs=[],colors=[];
 for(const part of parts){
  const source=part.geometry,geometry=source.index?source.toNonIndexed():source.clone();
  const matrix=new T.Matrix4().compose(new T.Vector3(...part.position),new T.Quaternion().setFromEuler(new T.Euler(...(part.rotation||[0,0,0]))),new T.Vector3(...(part.scale||[1,1,1])));
  geometry.applyMatrix4(matrix);
  const p=geometry.attributes.position,n=geometry.attributes.normal,uv=geometry.attributes.uv,color=new T.Color(part.color);
  for(let i=0;i<p.count;i++){
   positions.push(p.getX(i),p.getY(i),p.getZ(i));normals.push(n.getX(i),n.getY(i),n.getZ(i));
   uvs.push(uv?uv.getX(i):0,uv?uv.getY(i):0);colors.push(color.r,color.g,color.b);
  }
  geometry.dispose();source.dispose();
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute("normal",new T.Float32BufferAttribute(normals,3));
 geometry.setAttribute("uv",new T.Float32BufferAttribute(uvs,2));
 geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));
 const mesh=new T.Mesh(geometry,material);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
export function createHumanoid(T,{role="guard",coat=0x252a27,trousers=0x343a38,skin=0x9a8068,hat=true,muzzleLight=false}={}){
 const root=new T.Group(),bodyMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.88});
 const torso=new T.Group();torso.position.y=1.18;root.add(torso);
 const torsoMesh=mergeParts(T,torso,[
  {geometry:new T.CapsuleGeometry(.27,.48,3,7),position:[0,0,0],color:coat},
  {geometry:new T.BoxGeometry(.52,.12,.34),position:[0,-.27,0],color:0x171a17},
  {geometry:new T.CylinderGeometry(.075,.085,.16,8),position:[0,.35,0],color:skin}
 ],bodyMaterial);
 const head=new T.Group();head.position.set(0,1.62,0);root.add(head);
 const headParts=[{geometry:new T.SphereGeometry(.19,10,8),position:[0,.16,0],color:skin}];
 if(hat){headParts.push({geometry:new T.CylinderGeometry(.21,.21,.1,10),position:[0,.32,0],color:0x171a17},{geometry:new T.BoxGeometry(.32,.04,.22),position:[0,.29,-.15],color:0x171a17});}
 mergeParts(T,head,headParts,bodyMaterial);
 const limbs=[];
 for(const side of [-1,1]){
  const leg=new T.Group();leg.position.set(side*.15,.72,0);root.add(leg);
  mergeParts(T,leg,[
   {geometry:new T.CapsuleGeometry(.105,.36,3,6),position:[0,-.22,0],color:trousers},
   {geometry:new T.BoxGeometry(.2,.13,.32),position:[0,-.53,-.06],color:0x40362a}
  ],bodyMaterial);
  const arm=new T.Group();arm.position.set(side*.34,1.34,-.01);root.add(arm);
  mergeParts(T,arm,[
   {geometry:new T.CapsuleGeometry(.085,.36,3,6),position:[0,-.2,0],color:coat},
   {geometry:new T.BoxGeometry(.105,.09,.12),position:[0,-.39,-.02],color:skin}
  ],bodyMaterial);
  limbs.push({leg,arm,side});
 }
 const gunGroup=new T.Group();root.add(gunGroup);const variants={};
 const makeWeapon=(id,parts)=>{const group=new T.Group();gunGroup.add(group);mergeParts(T,group,parts,bodyMaterial);variants[id]=group;};
 makeWeapon("pistol",[
  {geometry:new T.BoxGeometry(.09,.1,.25),position:[.12,1.34,-.32],color:0x303735},
  {geometry:new T.BoxGeometry(.08,.18,.11),position:[.12,1.23,-.24],color:0x493a2a}
 ]);
 makeWeapon("rifle",[
  {geometry:new T.BoxGeometry(.1,.1,.66),position:[.12,1.34,-.48],color:0x303735},
  {geometry:new T.BoxGeometry(.12,.14,.25),position:[.12,1.34,-.13],color:0x493a2a}
 ]);
 makeWeapon("shotgun",[
  {geometry:new T.BoxGeometry(.12,.12,.68),position:[.12,1.34,-.49],color:0x303735},
  {geometry:new T.BoxGeometry(.15,.13,.26),position:[.12,1.26,-.31],color:0x493a2a}
 ]);
 const muzzle=new T.Mesh(new T.OctahedronGeometry(.065,0),new T.MeshBasicMaterial({color:0xffb45c}));muzzle.position.set(.12,1.34,-.84);muzzle.visible=false;root.add(muzzle);const muzzlePoint=muzzleLight?new T.PointLight(0xff9b42,0,2.2):null;if(muzzlePoint){muzzlePoint.position.copy(muzzle.position);root.add(muzzlePoint);}
 root.userData={role,torso,torsoMesh,head,limbs,gun:gunGroup,weaponVariants:variants,activeWeapon:"rifle",muzzle,muzzlePoint,state:"idle",flash:0,phase:0,health:100};
 setHumanoidWeapon(root,"rifle");if(role==="civilian")gunGroup.visible=false;
 return root;
}
export function setHumanoidWeapon(actor,id="rifle"){
 if(!actor?.userData?.weaponVariants||!actor.userData.weaponVariants[id])return;
 actor.userData.activeWeapon=id;
 for(const [key,group] of Object.entries(actor.userData.weaponVariants))group.visible=key===id;
 actor.userData.muzzle.position.z=id==="pistol"?-.53:-.84;
}
export function animateHumanoid(actor,dt,{speed=0,state="idle",lookYaw=0,lookPitch=0,hit=false}={}){
 if(!actor)return;const u=actor.userData;u.phase+=dt*(speed>0?9:2);u.state=state;
 const moving=Math.min(1,Math.max(0,speed)/3),running=state==="run";
 for(const l of u.limbs){
  const swing=Math.sin(u.phase)*moving*(running ? .72 : .48)*l.side;
  const legTarget=swing,armTarget=-swing*.7+((state==="aim"||state==="fire")?-.48:state==="reload"||state==="crouch"?-.18:0),blend=Math.min(1,dt*12);l.leg.rotation.x+=(legTarget-l.leg.rotation.x)*blend;l.arm.rotation.x+=(armTarget-l.arm.rotation.x)*blend;l.arm.rotation.z+=(-l.side*.08-l.arm.rotation.z)*blend;
 }
 u.torso.rotation.y+=(lookYaw-u.torso.rotation.y)*Math.min(1,dt*5);
 const torsoPitch=(state==="aim"||state==="fire")?-.035:0;u.torso.rotation.x+=(torsoPitch-u.torso.rotation.x)*Math.min(1,dt*5);
 u.head.rotation.y+=(lookYaw-u.head.rotation.y)*Math.min(1,dt*7);u.head.rotation.x+=(lookPitch-u.head.rotation.x)*Math.min(1,dt*7);
 u.torso.position.y=(running?Math.abs(Math.sin(u.phase*2))*.035:0);
 if(hit){u.flash=.13;u.torsoMesh.material.emissive.setHex(0x5a1c15);}
 else{u.flash=Math.max(0,u.flash-dt);u.torsoMesh.material.emissive.setHex(u.flash>0?0x5a1c15:0x000000);}
}