// Оружие: viewmodel, пружинная отдача, ADS, перезарядка и hitscan.
export const WEAPON_DATA=Object.freeze({
 pistol:{id:"pistol",label:"ПИСТОЛЕТ",mag:8,reserve:32,rate:260,reload:1150,spread:.012,adsSpread:.0035,recoil:.055,fov:48,damage:28,pellets:1,bolt:false},
 rifle:{id:"rifle",label:"ВИНТОВКА",mag:5,reserve:25,rate:720,reload:1750,spread:.009,adsSpread:.002, recoil:.095,fov:43,damage:48,pellets:1,bolt:true},
 shotgun:{id:"shotgun",label:"ДРОБОВИК",mag:6,reserve:24,rate:820,reload:520,spread:.055,adsSpread:.032,recoil:.16,fov:52,damage:13,pellets:7,bolt:false}
});
export class WeaponSystem{
 constructor(T,{camera,scene,onHit=()=>{},onAmmo=()=>{},onShot=()=>{},onReload=()=>{},isTouch=false}={}){
  this.T=T;this.camera=camera;this.scene=scene;this.onHit=onHit;this.onAmmo=onAmmo;this.onShot=onShot;this.onReload=onReload;this.isTouch=isTouch;
  this.slots=["pistol","rifle","shotgun"];this.states=Object.fromEntries(this.slots.map(id=>[id,{ammo:WEAPON_DATA[id].mag,reserve:WEAPON_DATA[id].reserve}]));
  this.active="rifle";this.aim=false;this.reloading=false;this.reloadLeft=0;this.lastShot=-Infinity;this.kick=0;this.kickVelocity=0;this.flashLeft=0;this.bob=0;this.shells=[];this.tracers=[];this.boltLeft=0;this.pumpLeft=0;
  this.root=new T.Group();this.root.userData.noHit=true;camera.add(this.root);this.parts={};this.animParts={};this.shellMaterial=this.mat(0xb28b50,.65);this.raycaster=new T.Raycaster();this.raycaster.far=90;this.raycaster.firstHitOnly=true;this.build();this.select("rifle");this.root.visible=false;
 }
 mat(color,metalness=.1){return new this.T.MeshStandardMaterial({color,roughness:.68,metalness});}
 box(parent,x,y,z,w,h,d,m){const o=new this.T.Mesh(new this.T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=false;o.receiveShadow=false;parent.add(o);return o;}
 build(){
  const T=this.T,sleeve=this.mat(0x252a27),skin=this.mat(0x927b63),metal=this.mat(0x303735,.72),wood=this.mat(0x493a2a),flashMat=new T.MeshBasicMaterial({color:0xffc36b,transparent:true,opacity:.95});
  this.root.position.set(.29,-.25,-.5);
  for(const side of [-1,1]){
   const arm=this.box(this.root,side*.2,-.13,.19,.17,.17,.36,sleeve);arm.rotation.z=-side*.14;
   this.box(this.root,side*.14,-.065,-.055,.12,.085,.15,skin);
  }
  for(const id of this.slots){
   const g=new T.Group();this.root.add(g);this.parts[id]=g;
   if(id==="pistol"){
    this.box(g,0,-.015,0,.105,.13,.32,metal);this.box(g,0,-.095,.075,.09,.18,.13,wood);
    this.box(g,0,.075,-.02,.085,.04,.26,metal);this.box(g,0,.015,-.23,.045,.05,.16,metal);
    const slide=this.box(g,0,.095,-.055,.105,.045,.22,metal);this.animParts.pistol={slide};
   }else if(id==="rifle"){
    this.box(g,0,0,0,.12,.12,.48,wood);this.box(g,0,.015,-.27,.075,.075,.55,metal);
    this.box(g,0,.018,-.62,.04,.04,.5,metal);this.box(g,0,.095,-.12,.13,.025,.16,metal);
    this.box(g,0,-.11,.11,.09,.22,.12,wood);
    const bolt=this.box(g,-.085,.105,-.16,.035,.045,.14,metal);this.animParts.rifle={bolt};
   }else{
    this.box(g,0,0,0,.13,.13,.45,wood);this.box(g,0,.025,-.32,.095,.09,.7,metal);
    const pump=this.box(g,0,-.09,-.24,.15,.12,.27,wood);this.animParts.shotgun={pump};
    this.box(g,0,.1,-.12,.12,.025,.18,metal);
   }
   g.visible=false;
  }
  this.flash=new T.Group();this.flash.position.set(0,.02,-.82);this.root.add(this.flash);
  const glow=new T.Mesh(new T.OctahedronGeometry(.1,0),flashMat);glow.scale.set(.75,.75,2);this.flash.add(glow);
  this.flash.visible=false;
  if(!this.isTouch){this.flashLight=new T.PointLight(0xff9b42,0,3);this.flashLight.position.set(0,0,-.7);this.flash.add(this.flashLight);}
 }
 reset(){for(const id of this.slots)this.states[id]={ammo:WEAPON_DATA[id].mag,reserve:WEAPON_DATA[id].reserve};this.reloading=false;this.reloadLeft=0;this.kick=0;this.kickVelocity=0;this.boltLeft=0;this.pumpLeft=0;this.setAim(false);this.select("rifle");this.root.visible=false;}
 get data(){return WEAPON_DATA[this.active]}
 get state(){return this.states[this.active]}
 select(id){if(!WEAPON_DATA[id]||this.reloading)return false;this.active=id;for(const [key,g] of Object.entries(this.parts))g.visible=key===id;this.onAmmo(this.data,this.state);return true;}
 setAim(v){this.aim=!!v;}
 reload(){
  if(this.reloading||this.state.ammo>=this.data.mag||this.state.reserve<=0)return false;
  this.reloading=true;this.reloadLeft=this.data.reload;this.reloadPhase=0;this.onReload(this.active,true);return true;
 }
 fire(now=performance.now()){
  if(this.reloading||now-this.lastShot<this.data.rate)return false;
  if(this.state.ammo<=0){this.reload();return false;}
  this.lastShot=now;this.state.ammo--;this.kickVelocity+=this.data.recoil;this.flashLeft=.065;this.flash.visible=true;
  if(this.active==="rifle")this.boltLeft=.24;if(this.active==="shotgun")this.pumpLeft=.3;
  const T=this.T,spread=(this.aim?this.data.adsSpread:this.data.spread)+(this.movingFast?.018:0);
  this.camera.updateMatrixWorld(true);this.raycaster.setFromCamera(new T.Vector2(0,0),this.camera);
  const base=this.raycaster.ray.direction.clone(),origin=this.raycaster.ray.origin.clone(),segments=[];
  for(let i=0;i<this.data.pellets;i++){
   const dir=base.clone().add(new T.Vector3((Math.random()-.5)*spread,(Math.random()-.5)*spread,0)).normalize();
   this.raycaster.set(origin,dir);
   const hits=this.raycaster.intersectObjects(this.scene.children,true).filter(h=>{
    let p=h.object;while(p){if(p===this.root||p.userData.noHit||p.userData.isPlayer)return false;p=p.parent;}return true;
   });
   const hit=hits[0],end=hit?hit.point:origin.clone().addScaledVector(dir,32);segments.push(origin.clone(),end.clone());
   if(hit)this.onHit(hit,this.data);
  }
  const geo=new T.BufferGeometry().setFromPoints(segments),line=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xe6a94c,transparent:true,opacity:.68}));
  line.userData.noHit=true;this.scene.add(line);this.tracers.push({mesh:line,life:.075});
  this.ejectShell();this.onShot(this.active,this.data);this.onAmmo(this.data,this.state);return true;
 }
 ejectShell(){
  const T=this.T,m=new T.Mesh(new T.CylinderGeometry(.018,.018,.055,6),this.shellMaterial);
  m.rotation.z=Math.PI/2;m.position.copy(this.root.getWorldPosition(new T.Vector3())).add(new T.Vector3(.16,-.04,-.12).applyQuaternion(this.camera.quaternion));this.scene.add(m);
  const v=new T.Vector3(.8+Math.random()*.5,.8+Math.random()*.5,-.1).applyQuaternion(this.camera.quaternion);
  this.shells.push({mesh:m,v,life:1.4});
 }
 update(dt,{moving=0,aim=this.aim}={}){
  this.movingFast=moving>.72;this.bob+=dt*(moving>0?9:2);
  this.kickVelocity-=this.kick*dt*25;this.kickVelocity*=Math.exp(-dt*10);this.kick=Math.max(0,Math.min(.34,this.kick+this.kickVelocity*dt));
  this.flashLeft=Math.max(0,this.flashLeft-dt);this.flash.visible=this.flashLeft>0;if(this.flashLight)this.flashLight.intensity=this.flashLeft>0?7*(this.flashLeft/.065):0;
  if(this.reloading){
   this.reloadLeft-=dt*1000;this.reloadPhase+=dt;
   if(this.active==="shotgun"&&this.reloadLeft<=0&&this.state.ammo<this.data.mag&&this.state.reserve>0){
    this.state.ammo++;this.state.reserve--;this.reloadLeft=this.data.reload;this.onAmmo(this.data,this.state);
   }
   if(this.reloadLeft<=0||this.state.ammo>=this.data.mag||this.state.reserve<=0){
    if(this.active!=="shotgun"){const n=Math.min(this.data.mag-this.state.ammo,this.state.reserve);this.state.ammo+=n;this.state.reserve-=n;}
    this.reloading=false;this.onReload(this.active,false);this.onAmmo(this.data,this.state);
   }
  }
  this.boltLeft=Math.max(0,this.boltLeft-dt);this.pumpLeft=Math.max(0,this.pumpLeft-dt);
  const targetX=aim?0:.29,targetY=aim?-.17:-.25,targetZ=aim?-.66:-.5;
  this.root.position.x+=(targetX-this.root.position.x)*Math.min(1,dt*13);
  this.root.position.y+=(targetY-this.root.position.y)*Math.min(1,dt*13);
  this.root.position.z+=(targetZ-this.root.position.z)*Math.min(1,dt*13);
  const sway=Math.sin(this.bob*.5)*moving*.012;
  this.root.position.x+=sway;this.root.position.y+=Math.abs(Math.cos(this.bob))*moving*.008-this.kick*.05;
  const reloadTilt=this.reloading?Math.sin(Math.min(1,this.reloadPhase*3)*Math.PI)*.28:0;
  this.root.rotation.x+=(this.kick*.22+reloadTilt-this.root.rotation.x)*Math.min(1,dt*13);
  this.root.rotation.y+=(this.kick*.035-this.root.rotation.y)*Math.min(1,dt*13);
  const a=this.animParts[this.active];if(a){
   if(a.bolt){const t=this.boltLeft>0?Math.sin((1-this.boltLeft/.24)*Math.PI):0;a.bolt.position.z=-.16+t*.13;a.bolt.rotation.x=t*.8;}
   if(a.slide){const t=this.boltLeft>0?Math.sin((1-this.boltLeft/.24)*Math.PI):0;a.slide.position.z=-.055+t*.08;}
   if(a.pump){const t=this.pumpLeft>0?Math.sin((1-this.pumpLeft/.3)*Math.PI):0;a.pump.position.z=-.24+t*.19;}
  }
  const targetFov=aim?this.data.fov:65;this.camera.fov+=(targetFov-this.camera.fov)*Math.min(1,dt*10);this.camera.updateProjectionMatrix();
  for(let i=this.tracers.length-1;i>=0;i--){const t=this.tracers[i];t.life-=dt;if(t.life<=0){this.scene.remove(t.mesh);t.mesh.geometry.dispose();t.mesh.material.dispose();this.tracers.splice(i,1);}}
  for(let i=this.shells.length-1;i>=0;i--){const s=this.shells[i];s.life-=dt;s.v.y-=9.8*dt;s.mesh.position.addScaledVector(s.v,dt);s.mesh.rotation.x+=dt*8;if(s.mesh.position.y<.04){s.mesh.position.y=.04;s.v.y=Math.abs(s.v.y)*.18;s.v.x*=.55;s.v.z*=.55;}if(s.life<=0){this.scene.remove(s.mesh);s.mesh.geometry.dispose();this.shells.splice(i,1);}}
 }
 dispose(){for(const x of [...this.shells,...this.tracers]){this.scene.remove(x.mesh);x.mesh.geometry.dispose();if(x.mesh.material!==this.shellMaterial)x.mesh.material.dispose();}this.camera.remove(this.root);this.shellMaterial.dispose();}
}