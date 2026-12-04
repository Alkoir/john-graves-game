// Оружейная система: отдельный viewmodel, отдача, ADS, перезарядка и hitscan.
export const WEAPON_DATA = Object.freeze({
  pistol:{id:"pistol",label:"ПИСТОЛЕТ",mag:8,reserve:32,rate:260,reload:1250,spread:.012,adsSpread:.004,recoil:.055,fov:48,damage:28,pellets:1,color:0x343a38,wood:0x443629,bolt:false},
  rifle:{id:"rifle",label:"ВИНТОВКА",mag:5,reserve:25,rate:720,reload:1850,spread:.009,adsSpread:.0025,recoil:.095,fov:43,damage:48,pellets:1,color:0x303735,wood:0x493a2a,bolt:true},
  shotgun:{id:"shotgun",label:"ДРОБОВИК",mag:6,reserve:24,rate:820,reload:1550,spread:.055,adsSpread:.035,recoil:.16,fov:52,damage:13,pellets:7,color:0x292f2d,wood:0x503b29,bolt:false}
});
export class WeaponSystem {
  constructor(THREE,{camera,scene,onHit=()=>{},onAmmo=()=>{},onShot=()=>{},onReload=()=>{},isTouch=false}={}){
    this.T=THREE;this.camera=camera;this.scene=scene;this.onHit=onHit;this.onAmmo=onAmmo;this.onShot=onShot;this.onReload=onReload;this.isTouch=isTouch;
    this.slots=["pistol","rifle","shotgun"];this.states=Object.fromEntries(this.slots.map(id=>[id,{ammo:WEAPON_DATA[id].mag,reserve:WEAPON_DATA[id].reserve}]));this.active="rifle";
    this.aim=false;this.reloading=false;this.reloadLeft=0;this.lastShot=0;this.kick=0;this.kickVelocity=0;this.flashLeft=0;this.bob=0;this.swayX=0;this.swayY=0;this.shells=[];this.tracers=[];this.root=new THREE.Group();camera.add(this.root);this.parts={};this.buildViewmodel();this.select("rifle");
  }
  mat(color,metalness=0.1){return new this.T.MeshStandardMaterial({color,roughness:.68,metalness});}
  box(parent,x,y,z,w,h,d,m){const o=new this.T.Mesh(new this.T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);parent.add(o);return o;}
  buildViewmodel(){
    const T=this.T;const sleeve=this.mat(0x252a27),skin=this.mat(0x927b63),metal=this.mat(0x303735,.7),wood=this.mat(0x493a2a),flashMat=new T.MeshBasicMaterial({color:0xffc36b,transparent:true,opacity:.95});
    this.root.position.set(.29,-.25,-.5);
    for(const side of [-1,1]){const arm=this.box(this.root,side*.19,-.12,.17,.17,.17,.34,sleeve);arm.rotation.z=-side*.14;this.box(this.root,side*.13,-.065,-.06,.115,.085,.14,skin);}
    for(const id of this.slots){
      const g=new T.Group();this.root.add(g);
      if(id==="pistol"){
        this.box(g,0,-.015,0,.105,.13,.32,metal);this.box(g,0,-.095,.075,.09,.18,.13,wood);this.box(g,0,.075,-.02,.085,.04,.26,metal);this.box(g,0,.015,-.23,.045,.05,.16,metal);
      }else if(id==="rifle"){
        this.box(g,0,0,0,.12,.12,.48,wood);this.box(g,0,.015,-.27,.075,.075,.55,metal);this.box(g,0,.018,-.62,.04,.04,.5,metal);this.box(g,0,.095,-.12,.13,.025,.16,metal);this.box(g,0,-.11,.11,.09,.22,.12,wood);
      }else{
        this.box(g,0,0,0,.13,.13,.45,wood);this.box(g,0,.025,-.32,.095,.09,.7,metal);this.box(g,0,-.09,-.05,.14,.12,.28,wood);this.box(g,0,.1,-.12,.12,.025,.18,metal);
      }
      g.visible=false;this.parts[id]=g;
    }
    this.flash=new T.Group();this.flash.position.set(0,.02,-.82);this.root.add(this.flash);const glow=new T.Mesh(new T.OctahedronGeometry(.1,0),flashMat);glow.scale.set(.75,.75,2);this.flash.add(glow);this.flash.visible=false;if(!this.isTouch){this.flashLight=new T.PointLight(0xff9b42,0,3);this.flashLight.position.set(0,0,-.7);this.flash.add(this.flashLight);}
    this.root.visible=false;
  }
  get data(){return WEAPON_DATA[this.active]}
  get state(){return this.states[this.active]}
  select(id){if(!WEAPON_DATA[id])return false;if(this.reloading)return false;this.active=id;for(const [key,g] of Object.entries(this.parts))g.visible=key===id;this.root.visible=true;this.onAmmo(this.data,this.state);return true;}
  setAim(value){this.aim=!!value;this.root.visible=true;}
  reload(){
    if(this.reloading||this.state.ammo>=this.data.mag||this.state.reserve<=0)return false;
    this.reloading=true;this.reloadLeft=this.data.reload;this.onReload(this.active,true);return true;
  }
  fire(now=performance.now()){
    if(this.reloading||now-this.lastShot<this.data.rate)return false;
    if(this.state.ammo<=0){this.reload();return false;}
    this.lastShot=now;this.state.ammo--;this.kickVelocity+=this.data.recoil;this.flashLeft=.065;this.flash.visible=true;
    const T=this.T,spread=this.aim?this.data.adsSpread:this.data.spread;
    const runSpread=this.movingFast?.018:0;const pellets=this.data.pellets;
    for(let i=0;i<pellets;i++){
      const x=(Math.random()-.5)*(spread+runSpread),y=(Math.random()-.5)*(spread+runSpread);
      const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(x,y),this.camera);ray.far=90;
      const hits=ray.intersectObjects(this.scene.children,true).filter(h=>{let p=h.object;while(p){if(p===this.root||p.userData.noHit||p.userData.isPlayer)return false;p=p.parent}return true;});
      const end=hits.length?hits[0].point:ray.ray.origin.clone().addScaledVector(ray.ray.direction,24);if(hits.length)this.onHit(hits[0],this.data);const lineGeo=new T.BufferGeometry().setFromPoints([ray.ray.origin.clone(),end.clone()]);const line=new T.Line(lineGeo,new T.LineBasicMaterial({color:0xe6a94c,transparent:true,opacity:.72}));line.userData.noHit=true;this.scene.add(line);this.tracers.push({mesh:line,life:.055});
    }
    this.ejectShell();this.onShot(this.active,this.data);this.onAmmo(this.data,this.state);return true;
  }
  ejectShell(){
    const T=this.T;const m=new T.Mesh(new T.CylinderGeometry(.018,.018,.055,6),this.mat(0xb28b50,.65));m.rotation.z=Math.PI/2;m.position.copy(this.root.getWorldPosition(new T.Vector3())).add(new T.Vector3(.16,-.04,-.12).applyQuaternion(this.camera.quaternion));this.scene.add(m);
    const v=new T.Vector3(.8+Math.random()*.5,.8+Math.random()*.5,-.1).applyQuaternion(this.camera.quaternion);this.shells.push({mesh:m,v,life:1.6});
  }
  update(dt,{moving=0,aim=this.aim}={}){
    this.movingFast=moving>.72;this.bob+=(moving>0?dt*9:dt*2);
    this.kickVelocity-=this.kick*dt*22;this.kickVelocity*=Math.exp(-dt*9);this.kick+=this.kickVelocity*dt;this.kick=Math.max(0,Math.min(.3,this.kick));
    this.flashLeft=Math.max(0,this.flashLeft-dt);this.flash.visible=this.flashLeft>0;if(this.flashLight)this.flashLight.intensity=this.flashLeft>0?7*(this.flashLeft/.065):0;
    if(this.reloading){this.reloadLeft-=dt*1000;if(this.reloadLeft<=0){const need=this.data.mag-this.state.ammo,take=Math.min(need,this.state.reserve);this.state.ammo+=take;this.state.reserve-=take;this.reloading=false;this.onReload(this.active,false);this.onAmmo(this.data,this.state);}}
    const targetX=aim?0:.29,targetY=aim?-.16:-.25,targetZ=aim?-.64:-.5;
    const ads=aim?1:0;this.root.position.x+=(targetX-this.root.position.x)*Math.min(1,dt*12);this.root.position.y+=(targetY-this.root.position.y)*Math.min(1,dt*12);this.root.position.z+=(targetZ-this.root.position.z)*Math.min(1,dt*12);
    this.root.position.x+=Math.sin(this.bob)*Math.min(.012,moving*.012);this.root.position.y+=Math.abs(Math.cos(this.bob))*Math.min(.009,moving*.009)-this.kick*.045;
    this.root.rotation.x+=(this.kick*.18+(this.reloading?.65:0)-this.root.rotation.x)*Math.min(1,dt*12);this.root.rotation.y+=(this.kick*.025-this.root.rotation.y)*Math.min(1,dt*12);
    const targetFov=aim?this.data.fov:65;this.camera.fov+=(targetFov-this.camera.fov)*Math.min(1,dt*9);this.camera.updateProjectionMatrix();
    for(let i=this.tracers.length-1;i>=0;i--){const t=this.tracers[i];t.life-=dt;if(t.life<=0){this.scene.remove(t.mesh);t.mesh.geometry.dispose();t.mesh.material.dispose();this.tracers.splice(i,1);}}
    for(let i=this.shells.length-1;i>=0;i--){const s=this.shells[i];s.life-=dt;s.v.y-=9.8*dt;s.mesh.position.addScaledVector(s.v,dt);s.mesh.rotation.x+=dt*8;if(s.life<=0){this.scene.remove(s.mesh);s.mesh.geometry.dispose();s.mesh.material.dispose();this.shells.splice(i,1);}}
  }
  dispose(){for(const s of this.shells)this.scene.remove(s.mesh);for(const t of this.tracers)this.scene.remove(t.mesh);this.camera.remove(this.root);}
}
