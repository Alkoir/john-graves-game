// Общий low-poly humanoid. Анимация строится на pivot-суставах без тяжёлого скелета.
export function createHumanoid(THREE,{role="guard",coat=0x252a27,trousers=0x343a38,skin=0x9a8068,hat=true}={}){
 const root=new THREE.Group();
 const material=(color,roughness=.88,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
 const coatMat=material(coat),legMat=material(trousers),skinMat=material(skin),dark=material(0x171a17),bootMat=material(0x40362a),metalMat=material(0x303735,.55,.5);
 const add=(parent,geo,mat,x,y,z)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;};
 const torso=add(root,new THREE.CapsuleGeometry(.27,.48,3,7),coatMat,0,1.18,0);
 add(root,new THREE.BoxGeometry(.52,.12,.34),dark,0,.91,0);
 const neck=add(root,new THREE.CylinderGeometry(.075,.085,.16,8),skinMat,0,1.53,0);
 const headPivot=new THREE.Group();headPivot.position.set(0,1.62,0);root.add(headPivot);
 add(headPivot,new THREE.SphereGeometry(.19,10,8),skinMat,0,.16,0);
 if(hat){add(headPivot,new THREE.CylinderGeometry(.21,.21,.1,10),dark,0,.32,0);add(headPivot,new THREE.BoxGeometry(.32,.04,.22),dark,0,.29,-.15);}
 const limbs=[];
 for(const side of [-1,1]){
  const legPivot=new THREE.Group();legPivot.position.set(side*.15,.72,0);root.add(legPivot);
  add(legPivot,new THREE.CapsuleGeometry(.105,.36,3,6),legMat,0,-.22,0);
  add(legPivot,new THREE.BoxGeometry(.2,.13,.32),bootMat,0,-.53,-.06);
  const armPivot=new THREE.Group();armPivot.position.set(side*.34,1.34,-.01);root.add(armPivot);
  add(armPivot,new THREE.CapsuleGeometry(.085,.36,3,6),coatMat,0,-.2,0);
  add(armPivot,new THREE.BoxGeometry(.105,.09,.12),skinMat,0,-.39,-.02);
  limbs.push({leg:legPivot,arm:armPivot,side});
 }
 const gun=add(root,new THREE.BoxGeometry(.1,.1,.65),metalMat,.12,1.34,-.42);gun.visible=role!=="civilian";
 const muzzle=add(root,new THREE.OctahedronGeometry(.065,0),new THREE.MeshBasicMaterial({color:0xffb45c}),.12,1.34,-.79);muzzle.visible=false;
 root.userData={role,torso,head:headPivot,limbs,gun,muzzle,state:"idle",flash:0,phase:0,health:100};
 return root;
}
export function animateHumanoid(actor,dt,{speed=0,state="idle",lookYaw=0,lookPitch=0,hit=false}={}){
 if(!actor)return;
 const u=actor.userData;u.phase+=dt*(speed>0?9:2);u.state=state;
 const moving=Math.min(1,Math.max(0,speed)/3),running=state==="run";
 for(const l of u.limbs){
  const swing=Math.sin(u.phase)*moving*(running?.72:.48)*l.side;
  l.leg.rotation.x=swing;
  l.arm.rotation.x=-swing*.7+((state==="aim"||state==="fire")?-.48:state==="reload"?-.18:0);
  l.arm.rotation.z=-l.side*.08;
 }
 u.torso.rotation.y+=(lookYaw-u.torso.rotation.y)*Math.min(1,dt*5);
 const torsoPitch=(state==="aim"||state==="fire")?-.035:0;u.torso.rotation.x+=(torsoPitch-u.torso.rotation.x)*Math.min(1,dt*5);
 u.head.rotation.y+=(lookYaw-u.head.rotation.y)*Math.min(1,dt*7);
 u.head.rotation.x+=(lookPitch-u.head.rotation.x)*Math.min(1,dt*7);
 u.torso.position.y=1.18+(running?Math.abs(Math.sin(u.phase*2))*.035:0);
 if(hit){u.flash=.13;u.torso.material.emissive.setHex(0x5a1c15);}
 else{u.flash=Math.max(0,u.flash-dt);u.torso.material.emissive.setHex(u.flash>0?0x5a1c15:0x000000);}
}