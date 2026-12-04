// Общий low-poly humanoid-риг с процедурными состояниями.
export function createHumanoid(THREE,{role="player",coat=0x252a27,trousers=0x343a38,skin=0x9a8068,hat=true}={}){
 const root=new THREE.Group(),mat=(c)=>new THREE.MeshStandardMaterial({color:c,roughness:.9});
 const coatMat=mat(coat),legMat=mat(trousers),skinMat=mat(skin),dark=mat(0x171a17),boot=mat(0x40362a);
 const add=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;root.add(o);return o;};
 const torso=add(new THREE.CapsuleGeometry(.27,.48,3,7),coatMat,0,1.18,0);
 const head=add(new THREE.SphereGeometry(.19,10,8),skinMat,0,1.78,0);
 if(hat){add(new THREE.CylinderGeometry(.21,.21,.1,10),dark,0,1.94,0);add(new THREE.BoxGeometry(.32,.04,.22),dark,0,1.9,-.15);}
 const limbs=[];
 for(const s of [-1,1]){
  const leg=add(new THREE.CapsuleGeometry(.105,.34,3,6),legMat,s*.15,.49,0);
  const foot=add(new THREE.BoxGeometry(.2,.13,.32),boot,s*.15,.13,-.06);
  const arm=add(new THREE.CapsuleGeometry(.085,.34,3,6),coatMat,s*.34,1.2,-.01);arm.rotation.z=-s*.12;
  limbs.push({leg,arm,foot,side:s});
 }
 const gun=add(new THREE.BoxGeometry(.1,.1,.65),mat(0x303735),.12,1.38,-.42);gun.visible=role!=="civilian";
 root.userData={role,torso,head,limbs,gun,state:"idle",flash:0,phase:0,health:100};
 root.traverse(o=>{o.userData.noHit=false;});return root;
}
export function animateHumanoid(actor,dt,{speed=0,state="idle",lookYaw=0,hit=false}={}){
 if(!actor)return;const u=actor.userData;u.phase+=dt*(speed>0?9:2);u.state=state;
 const moving=Math.min(1,speed/3);
 for(const l of u.limbs){const swing=Math.sin(u.phase)*moving*.52*l.side;l.leg.rotation.x=swing;l.arm.rotation.x=-swing*.55+(state==="aim"||state==="fire"?-.42:0);}
 u.torso.rotation.y+=(lookYaw-u.torso.rotation.y)*Math.min(1,dt*5);
 u.torso.position.y=1.18+(state==="run"?Math.abs(Math.sin(u.phase*2))*.035:0);
 if(hit){u.flash=.13;u.torso.rotation.x=-.18;u.torso.material.emissive.setHex(0x6b2118);}else{u.flash=Math.max(0,u.flash-dt);u.torso.rotation.x*=Math.exp(-dt*8);if(u.torso.material.emissive)u.torso.material.emissive.setHex(u.flash>0?0x6b2118:0x000000);}
}
