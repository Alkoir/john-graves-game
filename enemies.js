// FSM врагов: патруль → слух → обнаружение → огонь / перезарядка / укрытие → смерть.
import {createHumanoid,animateHumanoid,loadHumanoidModel} from "./characters.js?v=free-soldier-rig-1";

const TACTICAL_CHARACTER_MODELS=[
 "https://vinish-models.pages.dev/soldiers/infantry-soldier.glb",
 "https://vinish-models.pages.dev/soldiers/tank-crewman.glb",
 "https://vinish-models.pages.dev/soldiers/radio-operator.glb",
 "https://vinish-models.pages.dev/soldiers/paratrooper.glb",
 "https://vinish-models.pages.dev/soldiers/jungle-scout.glb",
 "https://vinish-models.pages.dev/soldiers/combat-engineer.glb",
 "https://vinish-models.pages.dev/soldiers/combat-medic.glb",
 "https://vinish-models.pages.dev/soldiers/military-pilot.glb"
];
export class EnemySystem{
 constructor(T,{scene,player,onPlayerHit=()=>{},playShot=()=>{},isBlocked=()=>false}={}){
  this.T=T;this.scene=scene;this.player=player;this.onPlayerHit=onPlayerHit;this.playShot=playShot;this.isBlocked=isBlocked;this.units=[];this.ray=new T.Raycaster();this.ray.firstHitOnly=true;this.enabled=true;this.difficulty="normal";this.skill={detect:1,reaction:.72,fireRate:1,accuracy:0,damage:1};
  this.occluders=[];this.refreshOccluders();
 }
 refreshOccluders(){
  this.occluders=[];
  this.scene.traverse(object=>{
   if(!object.isMesh&&!object.isInstancedMesh)return;
   let parent=object,skip=false;
   while(parent){
    if(parent.userData?.noHit||parent.userData?.isEnemy||parent.userData?.isPlayer||parent.isCamera){skip=true;break;}
    parent=parent.parent;
   }
   if(skip||!object.visible)return;
   const materials=Array.isArray(object.material)?object.material:[object.material];
   if(materials.length&&materials.every(material=>material?.transparent&&material.opacity<.25))return;
   this.occluders.push(object);
  });
 }
 setDifficulty(level="normal"){
  const profiles={easy:{detect:.78,reaction:1.15,fireRate:1.35,accuracy:-.12,damage:.72},normal:{detect:1,reaction:.72,fireRate:1,accuracy:0,damage:1},hard:{detect:1.12,reaction:.48,fireRate:.82,accuracy:.09,damage:1.18},expert:{detect:1.22,reaction:.3,fireRate:.68,accuracy:.17,damage:1.35}};
  this.difficulty=profiles[level]?level:"normal";this.skill=profiles[this.difficulty];
 }
 add(def){
  const T=this.T,kind=def.archetype||"patrol";
  const colors={officer:0x42423b,heavy:0x252a2c,sentinel:0x353a36,patrol:0x30332f};
  const actor=createHumanoid(T,{role:"guard",coat:colors[kind]||colors.patrol,trousers:kind==="officer"?0x34312b:0x292c29,hat:true});
  const modelIndex=this.units.length%TACTICAL_CHARACTER_MODELS.length;
  const modelKey=["infantry","tankCrew","radioOperator","paratrooper","jungleScout","engineer","medic","pilot"][modelIndex];
  const characterUrl=window.DEAD_ANGLE_CHARACTER_ASSETS?.[modelKey]||window.DEAD_ANGLE_CHARACTER_ASSETS?.guard||TACTICAL_CHARACTER_MODELS[modelIndex];
  loadHumanoidModel(T,actor,characterUrl,{height:1.78}).then(ok=>{
   if(ok&&actor.userData.externalModel)actor.userData.characterAsset=modelKey;
  });
  actor.position.set(...def.at);actor.rotation.y=def.yaw||0;actor.userData.isEnemy=true;this.scene.add(actor);
  const points=(def.route||[]).map(p=>new T.Vector3(...p));
  const unit={id:def.id,actor,origin:actor.position.clone(),yaw:def.yaw||0,points,index:0,state:"patrol",enabled:def.enabled!==false,respawn:!!def.respawn,maxHealth:def.health||(kind==="heavy"?160:100),health:def.health||(kind==="heavy"?160:100),heard:0,seen:0,fireTimer:0,mag:kind==="heavy"?18:5,reload:0,shotCooldown:.5,archetype:kind,stagger:0,coverTime:0,deadTime:0,deathProgress:0,deathDirection:Math.random()<.5?-1:1,hitDirection:0,fireAnim:0,muzzleTime:0};
  this.units.push(unit);return actor;
 }
 hear(position,radius=10){
  for(const e of this.units){if(e.state==="dead")continue;if(e.actor.position.distanceTo(position)<radius&&["patrol","heard"].includes(e.state)){e.state="heard";e.heard=2.5;}}
 }
 hit(actor,damage=30,hitPoint=null){
  const e=this.units.find(x=>x.actor===actor);if(!e||e.state==="dead")return false;
  e.health-=damage;
  if(hitPoint?.point){const dx=hitPoint.point.x-actor.position.x,dz=hitPoint.point.z-actor.position.z;e.hitDirection=(dx* Math.cos(actor.rotation.y)-dz*Math.sin(actor.rotation.y))>=0?1:-1;}
  if(e.health<=0){
   e.health=0;e.state="dead";e.deadTime=0;e.deathProgress=0;e.actor.userData.state="death";
   e.deathDirection=e.hitDirection||e.deathDirection;e.actor.userData.deathProgress=0;if(e.actor.userData.actions)Object.values(e.actor.userData.actions).forEach(action=>action.stop());e.actor.userData.currentAction=null;return true;
  }else{e.state="hit";e.stagger=.42;e.actor.userData.hitTime=.42;return false;}
 }
 lineOfSight(e,target){
  const T=this.T,a=e.actor,from=a.position.clone().add(new T.Vector3(0,1.38,0)),to=target.position.clone().add(new T.Vector3(0,1.2,0)),delta=to.clone().sub(from),dist=delta.length();
  if(dist<.001)return true;
  this.ray.set(from,delta.normalize());this.ray.far=Math.max(0,dist-.22);
  const blocked=this.ray.intersectObjects(this.occluders,false).length>0;
  return !blocked;
 }
 reset(){
  for(const e of this.units){
   e.actor.position.copy(e.origin);e.actor.rotation.set(0,e.yaw,0);e.actor.visible=true;e.state="patrol";e.index=0;e.health=e.maxHealth;
   e.heard=0;e.seen=0;e.mag=e.archetype==="heavy"?18:5;e.reload=0;e.shotCooldown=.5;e.stagger=0;e.coverTime=0;e.coverPoint=null;e.deadTime=0;e.deathProgress=0;e.actor.userData.deathProgress=0;e.actor.userData.hitTime=0;const idle=e.actor.userData.actions?.idle;if(idle){idle.reset().play();e.actor.userData.currentAction=idle;}e.actor.userData.externalModel&&(e.actor.userData.externalModel.rotation.set(0,0,0),e.actor.userData.externalModel.position.set(0,0,0));e.fireAnim=0;e.muzzleTime=0;
   e.actor.userData.muzzle.visible=false;e.actor.userData.torsoMesh.material.emissive.setHex(0x000000);
  }
 }
 hasCoverAt(point,enemy){
  const T=this.T,from=point.clone().add(new T.Vector3(0,1.35,0)),to=this.player.position.clone().add(new T.Vector3(0,1.2,0)),delta=to.sub(from),distance=delta.length();
  if(distance<.1)return false;this.ray.set(from,delta.normalize());this.ray.far=distance-.25;
  return this.ray.intersectObjects(this.occluders,false).length>0;
 }
 findCoverPoint(enemy){
  const T=this.T,origin=enemy.actor.position;
  for(const radius of [1.5,2.3,3.1])for(let i=0;i<12;i++){
   const angle=i*Math.PI/6,point=new T.Vector3(origin.x+Math.cos(angle)*radius,0,origin.z+Math.sin(angle)*radius);
   if(!this.isBlocked(point.x,point.z)&&this.hasCoverAt(point,enemy))return point;
  }
  return null;
 }
 update(dt){
  if(!this.enabled)return;
  const T=this.T,player=this.player;
  for(const e of this.units){
   if(!e.enabled)continue;
   const a=e.actor;
   if(e.state==="dead"){
    e.deadTime+=dt;e.deathProgress=Math.min(1,e.deathProgress+dt/.82);
    if(e.respawn&&e.deadTime>5){e.actor.position.copy(e.origin);e.actor.rotation.set(0,e.yaw,0);e.actor.visible=true;e.health=e.maxHealth;e.state="patrol";e.index=0;e.deadTime=0;e.deathProgress=0;e.actor.userData.deathProgress=0;e.actor.rotation.z=0;const idle=e.actor.userData.actions?.idle;if(idle){idle.reset().play();e.actor.userData.currentAction=idle;}continue;}
    const t=e.deathProgress,ease=t*t*(3-2*t);
    if(!a.userData.actions?.death){a.rotation.z=e.deathDirection*1.42*ease;a.position.y=Math.sin(Math.min(1,t*1.35)*Math.PI)*.045*(1-t);}
    animateHumanoid(a,dt,{state:"death"});continue;
   }
   if(e.state==="hit"){
    e.stagger-=dt;a.rotation.z+=(e.hitDirection*.12-a.rotation.z)*Math.min(1,dt*8);
    animateHumanoid(a,dt,{state:"hit",hit:true});
    if(e.stagger<=0){e.state="seen";a.rotation.z*=.35;}continue;
   }
   const delta=player.position.clone().sub(a.position),dist=delta.length(),to=delta.clone().normalize();
   const quiet=!!player.userData.crouching,playerSpeed=player.userData.movementSpeed||0;
   // Пригнувшись и двигаясь медленно, игрок заметен с меньшей дистанции.
   const detectRange=(quiet?(playerSpeed<.2?7.5:10.5):(playerSpeed>3.2?24:17))*this.skill.detect;
   const los=dist<detectRange&&this.lineOfSight(e,player);
   const forward=new T.Vector3(Math.sin(a.rotation.y),0,Math.cos(a.rotation.y)),dot=forward.dot(to);
   const canSee=los&&dot>(quiet?.48:.08);
   if(e.state==="patrol"){
    if(canSee&&dist<19){e.state="seen";e.seen=this.skill.reaction;a.rotation.y=Math.atan2(to.x,to.z);}
    else if(e.points.length){
     const target=e.points[e.index],d=target.clone().sub(a.position);if(d.length()<.55)e.index=(e.index+1)%e.points.length;
     else{const step=d.normalize().multiplyScalar(dt*.82);const nx=a.position.x+step.x,nz=a.position.z+step.z;if(!this.isBlocked(nx,nz))a.position.add(step);a.rotation.y=Math.atan2(d.x,d.z);}
    }
   }else if(e.state==="heard"){
    e.heard-=dt;a.rotation.y+=(Math.atan2(to.x,to.z)-a.rotation.y)*Math.min(1,dt*4);
    if(canSee){e.state="seen";e.seen=this.skill.reaction;}else if(e.heard<=0)e.state="patrol";
   }else if(e.state==="seen"){
    a.rotation.y+=(Math.atan2(to.x,to.z)-a.rotation.y)*Math.min(1,dt*7);e.seen-=dt;
    if(!los&&dist>22)e.state="heard";else if(e.seen<=0){e.state="fire";e.shotCooldown=.28;}
   }else if(e.state==="fire"){
    a.rotation.y+=(Math.atan2(to.x,to.z)-a.rotation.y)*Math.min(1,dt*8);e.shotCooldown-=dt;
    if(!los){e.state="cover";e.coverTime=2.1;e.coverPoint=this.findCoverPoint(e);}
    else if(dist<25&&e.shotCooldown<=0){
     if(e.mag<=0){e.state="reload";e.reload=e.archetype==="heavy"?2.7:2.1;}
     else{
      e.mag--;e.shotCooldown=(e.archetype==="heavy"?.38:.88)*this.skill.fireRate;e.fireAnim=.13;e.muzzleTime=.065;a.userData.muzzle.visible=true;this.playShot(e);
      const chance=Math.max(.04,Math.min(.92,(e.archetype==="heavy"?.48:.34)-(dist/80)+this.skill.accuracy));
      if(Math.random()<chance)this.onPlayerHit((e.archetype==="heavy"?13:e.archetype==="officer"?10:8)*this.skill.damage);
     }
    }
   }else if(e.state==="reload"){
    e.reload-=dt;if(e.reload<=0){e.mag=e.archetype==="heavy"?18:5;e.state="fire";e.shotCooldown=.35;}
   }else if(e.state==="cover"){
    e.coverTime-=dt;
    if(e.coverPoint){const d=e.coverPoint.clone().sub(a.position);if(d.length()>.25){d.normalize().multiplyScalar(dt*1.05);const nx=a.position.x+d.x,nz=a.position.z+d.z;if(!this.isBlocked(nx,nz))a.position.add(d);a.rotation.y=Math.atan2(d.x,d.z);}}
    else{const flank=new T.Vector3(-to.z,0,to.x).multiplyScalar(dt*.45);const nx=a.position.x+flank.x,nz=a.position.z+flank.z;if(!this.isBlocked(nx,nz))a.position.add(flank);}
    if(e.coverTime<=0){e.state="seen";e.seen=.35;e.coverPoint=null;}
   }
   e.fireAnim=Math.max(0,e.fireAnim-dt);e.muzzleTime=Math.max(0,e.muzzleTime-dt);a.userData.muzzle.visible=e.muzzleTime>0;
   const speed=e.state==="patrol"?.82:e.state==="cover"?.72:0;
   animateHumanoid(a,dt,{speed,state:e.fireAnim>0?"fire":e.state==="fire"?"aim":e.state==="reload"?"reload":e.state});
  }
 }
 dispose(){for(const e of this.units){e.actor.userData.disposed=true;this.scene.remove(e.actor);e.actor.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});}this.units.length=0;}
}