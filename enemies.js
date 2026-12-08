// FSM врагов: патруль → слух → обнаружение → огонь / перезарядка / укрытие → смерть.
import {createHumanoid,animateHumanoid} from "./characters.js?v=tactical-aim-pitch-v3";


export class EnemySystem{
 constructor(T,{scene,player,onPlayerHit=()=>{},onBotHit=()=>{},playShot=()=>{},isBlocked=()=>false,YUKA=null}={}){
  this.T=T;this.scene=scene;this.player=player;this.YUKA=YUKA;this.yukaEnabled=!!(YUKA?.Vehicle&&YUKA?.SeekBehavior&&YUKA?.Vector3);this.onPlayerHit=onPlayerHit;this.onBotHit=onBotHit;this.playShot=playShot;this.isBlocked=isBlocked;this.units=[];this.teamMode=false;this.ray=new T.Raycaster();this.ray.firstHitOnly=true;this.enabled=true;this.difficulty="normal";this.skill={detect:1,reaction:.28,fireRate:1,accuracy:0,damage:1};this.teamKnowledge=new Map();this.huntDirectorTimer=2.2;this.huntWave=0;
  this.occluders=[];this.detachedParts=[];this.refreshOccluders();
 }
 refreshOccluders(){
  this.occluders=[];
  this.scene.traverse(object=>{
   if(!object.isMesh&&!object.isInstancedMesh)return;
   let parent=object,skip=false;
   while(parent){
    // Hidden scene branches (e.g. campaign world while playing the arena) must
    // not occlude AI vision. Checking only object.visible is insufficient:
    // descendants stay individually visible when their parent Group is hidden.
    if(!parent.visible||parent.userData?.noHit||parent.userData?.isEnemy||parent.userData?.isPlayer||parent.isCamera){skip=true;break;}
    parent=parent.parent;
   }
   if(skip)return;
   const materials=Array.isArray(object.material)?object.material:[object.material];
   if(materials.length&&materials.every(material=>material?.transparent&&material.opacity<.25))return;
   this.occluders.push(object);
  });
 }
 setTeamMode(enabled){this.teamMode=!!enabled;}
 setDifficulty(level="normal"){
  const profiles={easy:{detect:.78,reaction:1.15,fireRate:1.35,accuracy:-.12,damage:.72},normal:{detect:1,reaction:.28,fireRate:1,accuracy:0,damage:1},hard:{detect:1.12,reaction:.34,fireRate:.9,accuracy:.09,damage:1.18},expert:{detect:1.22,reaction:.26,fireRate:.82,accuracy:.17,damage:1.35}};
  this.difficulty=profiles[level]?level:"normal";this.skill=profiles[this.difficulty];
 }
 add(def){
  const T=this.T,kind=def.archetype||"patrol";
  const colors={officer:0x494237,heavy:0x252d2b,sentinel:0x3d493f,patrol:0x303a35};
  const actor=createHumanoid(T,{role:"guard",coat:colors[kind]||colors.patrol,trousers:kind==="officer"?0x34312b:kind==="sentinel"?0x303b34:0x292c29,hat:kind!=="sentinel"});
  // Используем встроенного процедурного бойца: внешний GLB-хост Vinish.Dev
  // отдаёт CORS только для vinish.dev, поэтому GitHub Pages не может загрузить файлы.
  // Локальная модель не зависит от стороннего сервера и всегда доступна офлайн после загрузки игры.
  actor.position.set(...def.at);actor.rotation.y=def.yaw||0;actor.userData.isEnemy=true;this.scene.add(actor);
  const points=(def.route||[]).map(p=>new T.Vector3(...p));
  const callsigns={officer:"OFFICER",heavy:"HEAVY",sentinel:"SENTINEL",patrol:"PATROL"};const unit={id:def.id,actor,origin:actor.position.clone(),yaw:def.yaw||0,points,index:0,state:"patrol",enabled:def.enabled!==false,respawn:!!def.respawn,maxHealth:def.health||(kind==="heavy"?160:100),health:def.health||(kind==="heavy"?160:100),heard:0,seen:0,lastSeen:new T.Vector3(...def.at),searchTime:0,searchPhase:0,fireTimer:0,mag:kind==="heavy"?30:15,reload:0,shotCooldown:.08,currentSpeed:0,targetSpeed:0,acceleration:4.5,losCache:null,lofCache:null,suppressTimer:0,coverFlankTimer:0,coverFlankTarget:null,flankAnnounced:false,archetype:kind,callSign:(callsigns[kind]||"HOSTILE")+" "+String(this.units.filter(x=>x.id.startsWith("arena-bot-")).length+1).padStart(2,"0"),kills:0,deaths:0,strafeDir:Math.random()<.5?-1:1,strafeTimer:1+Math.random()*2,stagger:0,coverTime:0,deadTime:0,deathProgress:0,deathDirection:Math.random()<.5?-1:1,hitDirection:0,fireAnim:0,muzzleTime:0,fireBlocked:0,flankPoint:null,flankTime:0,burstRemaining:0,burstPause:0,retreatCooldown:0,aimError:0,aimYaw:def.yaw||0,aimPitch:0,strafeSpeed:.8+Math.random()*.6,burstMoveTime:0,burstMove:null,lastCallout:0,patrolDir:Math.random()<.5?1:-1,pauseTime:0,pausePhase:Math.random()*6,scanTime:0,searchPoints:null,searchIndex:0,coverPhase:"move",phaseTimer:0,peekFrom:null,lastDamageFrom:null,coverReturn:false,personality:{aggression:.7+Math.random()*.6,caution:.6+Math.random()*.8,curiosity:.5+Math.random()*.5},burstStyle:(()=>{const styles=["doubleTap","controlled","spray","single"];const weights=kind==="heavy"?[.08,.22,.58,.12]:kind==="officer"?[.25,.5,.12,.13]:[.2,.48,.2,.12];let roll=Math.random();for(let i=0;i<styles.length;i++){roll-=weights[i];if(roll<=0)return styles[i];}return "controlled";})()};
  unit.navSide=Math.random()<.5?-1:1;unit.navStuck=0;unit.navVelocityX=0;unit.navVelocityZ=0;unit.animLodTimer=0;
  if(this.yukaEnabled){
   const vehicle=new this.YUKA.Vehicle(),seekTarget=new this.YUKA.Vector3(...def.at);
   vehicle.position.set(...def.at);vehicle.maxSpeed=1.4;vehicle.maxForce=10;
   vehicle.steering.add(new this.YUKA.SeekBehavior(seekTarget));
   unit.yukaVehicle=vehicle;unit.yukaTarget=seekTarget;
  }
  this.units.push(unit);return actor;
 }
 // Local steering: bots test a short corridor ahead and bend around cover/walls
 // instead of freezing whenever their direct waypoint is blocked.
 moveWithAvoidance(enemy,target,speed,dt){
  const T=this.T,a=enemy.actor,dx=target.x-a.position.x,dz=target.z-a.position.z;
  const distance=Math.hypot(dx,dz);if(distance<.08)return false;
  speed=Math.min(Math.max(0,speed),Math.max(0,enemy.currentSpeed??speed));if(speed<.035)return false;
  const desired=new T.Vector3(dx/distance,0,dz/distance);
  // Yuka Seek supplies smooth steering; the existing local probes remain the final collision/avoidance authority.
  if(enemy.yukaVehicle&&enemy.yukaTarget){
   const vehicle=enemy.yukaVehicle;enemy.yukaTarget.set(target.x,a.position.y,target.z);
   vehicle.position.set(a.position.x,a.position.y,a.position.z);
   vehicle.velocity.set(enemy.navVelocityX||0,0,enemy.navVelocityZ||0);
   vehicle.maxSpeed=speed;vehicle.maxForce=Math.max(6,speed*8);
   vehicle.update(Math.min(dt,.05));
   const vx=vehicle.velocity.x,vz=vehicle.velocity.z,vm=Math.hypot(vx,vz);
   if(vm>.001)desired.set(vx/vm,0,vz/vm);
   vehicle.position.set(a.position.x,a.position.y,a.position.z);
  }
  const probe=Math.max(.82,Math.min(1.25,speed*.42));
  const angles=[0,enemy.navSide*.48,-enemy.navSide*.48,enemy.navSide*.92,-enemy.navSide*.92,enemy.navSide*1.42,-enemy.navSide*1.42,enemy.navSide*2.05,-enemy.navSide*2.05,Math.PI];
  let best=null,bestScore=-Infinity;
  for(let i=0;i<angles.length;i++){
   const angle=angles[i],c=Math.cos(angle),s=Math.sin(angle);
   const dir=new T.Vector3(desired.x*c-desired.z*s,0,desired.x*s+desired.z*c);
   const px=a.position.x+dir.x*probe,pz=a.position.z+dir.z*probe;
   if(this.isBlocked(px,pz))continue;
   let crowded=false;
   for(const other of this.units){
    if(other===enemy||!other.enabled||other.state==="dead"||!other.actor.visible)continue;
    const ox=px-other.actor.position.x,oz=pz-other.actor.position.z;
    if(ox*ox+oz*oz<.78*.78){crowded=true;break;}
   }
   if(crowded)continue;
   const sideBias=Math.sign(angle)===enemy.navSide?.035:0;
   const score=dir.dot(desired)+sideBias-Math.abs(angle)*.012;
   if(score>bestScore){bestScore=score;best=dir;}
  }
  if(!best){
   enemy.navVelocityX=0;enemy.navVelocityZ=0;
   enemy.navStuck+=dt;
   if(enemy.navStuck>.55){enemy.navSide*=-1;enemy.navStuck=0;}
   return false;
  }
  if(best.dot(desired)<.72)enemy.navSide=Math.sign(desired.x*best.z-desired.z*best.x)||enemy.navSide;
  const step=Math.min(distance,speed*dt);
  a.position.x+=best.x*step;a.position.z+=best.z*step;
  enemy.navVelocityX=best.x*speed;enemy.navVelocityZ=best.z*speed;
  if(enemy.yukaVehicle)enemy.yukaVehicle.position.set(a.position.x,a.position.y,a.position.z);
  const desiredYaw=Math.atan2(best.x,best.z),yawDelta=Math.atan2(Math.sin(desiredYaw-a.rotation.y),Math.cos(desiredYaw-a.rotation.y));a.rotation.y+=Math.max(-2.8*dt,Math.min(2.8*dt,yawDelta));
  enemy.navStuck=0;
  return true;
 }
 buildNavigation(bounds,cellSize=1.15){
  const minX=bounds.minX,minZ=bounds.minZ,cols=Math.ceil((bounds.maxX-minX)/cellSize),rows=Math.ceil((bounds.maxZ-minZ)/cellSize),walkable=new Uint8Array(cols*rows);
  this.nav={minX,minZ,cellSize,cols,rows,walkable};
  for(let z=0;z<rows;z++)for(let x=0;x<cols;x++){
   const wx=minX+(x+.5)*cellSize,wz=minZ+(z+.5)*cellSize;
   if(!this.isBlocked(wx,wz))walkable[z*cols+x]=1;
  }
  console.info("[JOHN GRAVES NAV]",{cols,rows,walkable:walkable.reduce((n,v)=>n+v,0),cellSize});
 }
 navCell(x,z){
  const n=this.nav;if(!n)return -1;
  const cx=Math.floor((x-n.minX)/n.cellSize),cz=Math.floor((z-n.minZ)/n.cellSize);
  if(cx<0||cz<0||cx>=n.cols||cz>=n.rows)return -1;
  return cz*n.cols+cx;
 }
 nearestNavCell(x,z){
  const n=this.nav;if(!n)return -1;
  const raw=this.navCell(x,z);if(raw>=0&&n.walkable[raw])return raw;
  const cx=Math.floor((x-n.minX)/n.cellSize),cz=Math.floor((z-n.minZ)/n.cellSize);
  for(let r=1;r<=6;r++)for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){
   if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;
   const xx=cx+dx,zz=cz+dz;if(xx<0||zz<0||xx>=n.cols||zz>=n.rows)continue;
   const id=zz*n.cols+xx;if(n.walkable[id])return id;
  }
  return -1;
 }
 findNavPath(start,goal){
  const n=this.nav;if(!n||start<0||goal<0)return [];
  if(start===goal)return [goal];
  const count=n.cols*n.rows,parent=new Int32Array(count),cost=new Float32Array(count),closed=new Uint8Array(count);
  parent.fill(-1);cost.fill(Infinity);
  const heap=[],push=(id,f)=>{let i=heap.length;heap.push([id,f]);while(i>0){const p=(i-1)>>1;if(heap[p][1]<=f)break;heap[i]=heap[p];i=p;}heap[i]=[id,f];};
  const pop=()=>{const first=heap[0],last=heap.pop();if(heap.length){let i=0;while(true){let c=i*2+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][1]<heap[c][1])c++;if(heap[c][1]>=last[1])break;heap[i]=heap[c];i=c;}heap[i]=last;}return first;};
  const heuristic=id=>{const x=id%n.cols,z=(id/n.cols)|0,gx=goal%n.cols,gz=(goal/n.cols)|0,dx=Math.abs(x-gx),dz=Math.abs(z-gz);return Math.max(dx,dz)+.4142*Math.min(dx,dz);};
  cost[start]=0;push(start,heuristic(start));let found=false,visits=0;
  const dirs=[[-1,0,1],[1,0,1],[0,-1,1],[0,1,1],[-1,-1,1.4142],[1,-1,1.4142],[-1,1,1.4142],[1,1,1.4142]];
  while(heap.length&&visits++<count){
   const [id]=pop();if(closed[id])continue;if(id===goal){found=true;break;}closed[id]=1;
   const x=id%n.cols,z=(id/n.cols)|0;
   for(const [dx,dz,step] of dirs){
    const xx=x+dx,zz=z+dz;if(xx<0||zz<0||xx>=n.cols||zz>=n.rows)continue;
    const next=zz*n.cols+xx;if(!n.walkable[next]||closed[next])continue;
    if(dx&&dz&&(!n.walkable[z*n.cols+xx]||!n.walkable[zz*n.cols+x]))continue;
    const nextCost=cost[id]+step;if(nextCost>=cost[next])continue;
    cost[next]=nextCost;parent[next]=id;push(next,nextCost+heuristic(next));
   }
  }
  if(!found)return [];
  const path=[];for(let id=goal;id!==start&&id>=0;id=parent[id])path.push(id);
  path.reverse();return path;
 }
 navigate(enemy,target,speed,dt){
  if(!this.nav)return this.moveWithAvoidance(enemy,target,speed,dt);
  const start=this.nearestNavCell(enemy.actor.position.x,enemy.actor.position.z),goal=this.nearestNavCell(target.x,target.z);
  if(start<0||goal<0)return this.moveWithAvoidance(enemy,target,speed,dt);
  enemy.navPathTimer=(enemy.navPathTimer||0)-dt;
  if(!enemy.navPath||enemy.navGoal!==goal||enemy.navPathTimer<=0||enemy.navPathIndex>=enemy.navPath.length){
   enemy.navPath=this.findNavPath(start,goal);enemy.navPathIndex=0;enemy.navGoal=goal;enemy.navPathTimer=.85;
  }
  while(enemy.navPathIndex<enemy.navPath.length){
   const id=enemy.navPath[enemy.navPathIndex],x=id%this.nav.cols,z=(id/this.nav.cols)|0;
   const px=this.nav.minX+(x+.5)*this.nav.cellSize,pz=this.nav.minZ+(z+.5)*this.nav.cellSize;
   if(Math.hypot(px-enemy.actor.position.x,pz-enemy.actor.position.z)<.42){enemy.navPathIndex++;continue;}
   return this.moveWithAvoidance(enemy,new this.T.Vector3(px,enemy.actor.position.y,pz),speed,dt);
  }
  return this.moveWithAvoidance(enemy,target,speed,dt);
 }
 turnToward(enemy,target,maxSpeed,dt){
  const a=enemy.actor,desired=Math.atan2(target.position.x-a.position.x,target.position.z-a.position.z),delta=Math.atan2(Math.sin(desired-a.rotation.y),Math.cos(desired-a.rotation.y));
  a.rotation.y+=Math.max(-maxSpeed*dt,Math.min(maxSpeed*dt,delta));
 }
 aimAtTarget(enemy,target,dt,maxSpeed=8){
  const a=enemy.actor,T=this.T;
  const targetVelocity=target.userData?.movementSpeed||0;
  const direction=target.userData?.movementDirection;
  const lead=Math.min(.42,Math.max(0,targetVelocity)*.055);
  const aimPoint=target.position.clone();
  if(direction&&targetVelocity>.5&&typeof direction.x==="number")aimPoint.addScaledVector(direction,lead);
  aimPoint.y+=target===this.player?1.28:1.05;
  const from=a.position.clone().add(new T.Vector3(0,1.42,0));
  const dx=aimPoint.x-from.x,dz=aimPoint.z-from.z,dy=aimPoint.y-from.y;
  const horizontal=Math.hypot(dx,dz),desiredYaw=Math.atan2(dx,dz),desiredPitch=Math.atan2(dy,Math.max(.001,horizontal));
  const time=performance.now()*.001;
  const spread=.025*(1-this.skill.accuracy);
  enemy.aimError=Math.sin(time*3.7+(Number(enemy.id?.length)||1))*spread;
  const yaw=desiredYaw+enemy.aimError;
  const delta=Math.atan2(Math.sin(yaw-a.rotation.y),Math.cos(yaw-a.rotation.y));
  a.rotation.y+=Math.max(-maxSpeed*dt,Math.min(maxSpeed*dt,delta));
  enemy.aimYaw=yaw;enemy.aimPitch=desiredPitch;
  return Math.abs(delta)<.16;
 }
 contactProfile(enemy,dist){
  if(dist<8)return {range:"close",cooldown:.82,accuracy:-.035,maxBurst:5};
  if(dist<23)return {range:"medium",cooldown:1,accuracy:0,maxBurst:4};
  return {range:"long",cooldown:1.24,accuracy:.09,maxBurst:2};
 }
 burstSize(enemy,profile){
  const sizes={doubleTap:2,controlled:3,spray:5,single:1};
  const base=sizes[enemy.burstStyle]||3;
  const variation=enemy.burstStyle==="spray"&&profile.range==="close"?1:0;
  return Math.min(profile.maxBurst,base+variation);
 }
 preAim(enemy,target,dt,rate=2.1){
  const T=this.T,a=enemy.actor;
  let point=enemy.lastSeen.clone();
  if(target?.position&&this.lineOfSight(enemy,target)){
   point.copy(target.position);
   const direction=target.userData?.movementDirection,speed=target.userData?.movementSpeed||0;
   if(direction&&speed>.45&&typeof direction.x==="number")point.addScaledVector(direction,Math.min(.3,speed*.045));
  }
  const dx=point.x-a.position.x,dz=point.z-a.position.z;
  const desired=Math.atan2(dx,dz),delta=Math.atan2(Math.sin(desired-a.rotation.y),Math.cos(desired-a.rotation.y));
  a.rotation.y+=Math.max(-rate*dt,Math.min(rate*dt,delta));
  enemy.aimYaw=desired;
  return Math.abs(delta)<.22;
 }
 shout(enemy,message,radius=28){
  if(!this.teamMode&&message.type!=="enemy_spotted")return;
  const now=performance.now()*.001;
  if(now-(enemy.lastCallout||0)<1.5)return;
  enemy.lastCallout=now;
  this.teamKnowledge.set("lastEnemyPosition",{position:message.position.clone(),time:now});
  for(const other of this.units){
   if(other===enemy||!other.enabled||other.state==="dead")continue;
   if(enemy.actor.position.distanceTo(other.actor.position)>radius)continue;
   if(message.type==="enemy_spotted"){
    other.lastSeen.copy(message.position);other.searchTime=Math.max(other.searchTime,3.2);
    if(other.state==="patrol"||other.state==="heard"||other.state==="search"){other.state="heard";other.heard=Math.max(other.heard,2.2);}
   }else if(message.type==="flanking"){
    if(other.state==="fire"||other.state==="seen"){other.coverFlankTimer=2.5;other.coverFlankTarget=message.position.clone();}
   }
  }
 }
 getTarget(enemy){
  if(!this.teamMode)return this.player;
  const candidates=[];
  if(!this.player.userData.isDead&&(enemy.team||"red")!==(this.player.userData.team||"blue"))candidates.push(this.player);
  for(const other of this.units){
   if(other===enemy||!other.enabled||other.state==="dead"||!other.actor.visible||other.team==="spectator")continue;
   if((other.team||"red")!==(enemy.team||"red"))candidates.push(other.actor);
  }
  let best=null,bestDistance=Infinity;
  // Select a visible opponent first, rather than getting stuck on the nearest one behind a wall.
  for(const actor of candidates){
   const d=enemy.actor.position.distanceTo(actor.position);
   if(d<=42&&d<bestDistance&&this.lineOfSight(enemy,actor)){best=actor;bestDistance=d;}
  }
  if(best)return best;
  const previous=enemy.target;
  if(previous&&candidates.includes(previous)&&enemy.actor.position.distanceTo(previous.position)<42)return previous;
  return null;
 }
 hear(position,radius=10){
  for(const e of this.units){if(e.state==="dead"||!e.enabled)continue;if(e.actor.position.distanceTo(position)<radius&&["patrol","heard","search"].includes(e.state)){e.state="heard";e.heard=3.2;const angle=Math.random()*Math.PI*2,spread=.9+Math.random()*1.6;e.lastSeen.set(position.x+Math.cos(angle)*spread,position.y,position.z+Math.sin(angle)*spread);e.searchPoints=null;e.searchIndex=0;}}
 }
 hit(actor,damage=30,hitPoint=null,zone="torso"){
  const e=this.units.find(x=>x.actor===actor);if(!e||e.state==="dead")return false;
  const T=this.T,u=actor.userData;
  if(hitPoint?.point){const dx=hitPoint.point.x-actor.position.x,dz=hitPoint.point.z-actor.position.z;e.hitDirection=(dx*Math.cos(actor.rotation.y)-dz*Math.sin(actor.rotation.y))>=0?1:-1;}if(hitPoint?.attackerPosition?.isVector3)e.lastDamageFrom=hitPoint.attackerPosition.clone();
  // A clean head hit is lethal; limb hits sever that limb and still inflict substantial damage.
  const lethal=zone==="head";
  if(zone==="arm"||zone==="leg"){
   const part=u.hitParts?.find(p=>p.zone===zone&&p.group.parent&&(!hitPoint?.object||p.group===hitPoint.object||p.group.getObjectById(hitPoint.object.id)));
   if(part){
    const limb=part.group,world=new T.Matrix4(),pos=new T.Vector3(),quat=new T.Quaternion(),scale=new T.Vector3();
    limb.updateWorldMatrix(true,false);world.copy(limb.matrixWorld);world.decompose(pos,quat,scale);
    limb.parent.remove(limb);this.scene.add(limb);limb.position.copy(pos);limb.quaternion.copy(quat);limb.scale.copy(scale);
    const kick=hitPoint?.point?pos.clone().sub(hitPoint.point):new T.Vector3(e.hitDirection,0,.2);
    if(kick.lengthSq()<.01)kick.set(e.hitDirection,.25,.1);kick.normalize();
    this.detachedParts.push({object:limb,velocity:kick.multiplyScalar(2.1).add(new T.Vector3(0,1.7,0)),spin:new T.Vector3((Math.random()-.5)*8,(Math.random()-.5)*8,(Math.random()-.5)*8),life:7});
    part.detached=true;limb.userData.detached=true;
   }
  }
  e.health-=lethal?e.maxHealth:damage*(zone==="arm"||zone==="leg"?1.25:1);
  if(e.health<=e.maxHealth*.5&&e.target)this.shout(e,{type:"enemy_spotted",position:e.target.position},28);
  if(lethal||e.health<=0){
   e.health=0;e.state="dead";e.deadTime=0;e.deathProgress=0;e.actor.userData.state="death";
   e.deathDirection=e.hitDirection||e.deathDirection;e.actor.userData.deathProgress=0;if(e.actor.userData.actions)Object.values(e.actor.userData.actions).forEach(action=>action.stop());e.actor.userData.currentAction=null;return true;
  }
  e.state="hit";e.stagger=.42;e.recentlyHit=2.0;e.actor.userData.hitTime=.42;return false;
 }
 lineOfSight(e,target){
  const now=performance.now(),cache=e.losCache;
  if(cache&&cache.target===target&&now-cache.time<140)return cache.result;
  const result=this._lineOfSight(e,target);e.losCache={time:now,result,target};return result;
 }
 _lineOfSight(e,target){
  const T=this.T,a=e.actor,from=a.position.clone().add(new T.Vector3(0,1.38,0)),to=target.position.clone().add(new T.Vector3(0,1.2,0)),delta=to.clone().sub(from),dist=delta.length();
  if(dist<.001)return true;
  this.ray.set(from,delta.normalize());this.ray.far=Math.max(0,dist-.22);
  return this.ray.intersectObjects(this.occluders,false).length===0;
 }
 // Eye ray detects the target; a second ray checks the actual firing lane from the muzzle.
 lineOfFire(e,target,origin=e.actor.position){
  if(origin===e.actor.position){const now=performance.now(),cache=e.lofCache;if(cache&&cache.target===target&&now-cache.time<120)return cache.result;const result=this._lineOfFire(e,target,origin);e.lofCache={time:now,result,target};return result;}
  return this._lineOfFire(e,target,origin);
 }
 _lineOfFire(e,target,origin=e.actor.position){
  const T=this.T,from=origin.clone().add(new T.Vector3(0,1.08,0)),to=target.position.clone().add(new T.Vector3(0,.96,0)),delta=to.clone().sub(from),dist=delta.length();
  if(dist<.001)return true;
  this.ray.set(from,delta.normalize());this.ray.far=Math.max(0,dist-.28);
  return this.ray.intersectObjects(this.occluders,false).length===0;
 }
 findFlankPoint(e,target=e?.target||this.player){
  // A flank point only makes sense while both the enemy and target still exist.
  // Target can disappear during a round/mode transition; fail closed instead of
  // crashing the entire animation loop.
  if(!e?.actor?.position||!target?.position)return null;
  const T=this.T,origin=e.actor.position,base=Math.atan2(target.position.z-origin.z,target.position.x-origin.x);
  for(const radius of [1.8,2.6,3.4])for(const offset of [Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2,Math.PI*.72,-Math.PI*.72]){
   const angle=base+offset,point=new T.Vector3(target.position.x+Math.cos(angle)*radius,origin.y,target.position.z+Math.sin(angle)*radius);
   if(this.isBlocked(point.x,point.z))continue;
   if(this.lineOfFire(e,target,point))return point;
  }
  return null;
 }
 squadPointFor(enemy,target,role,group){
  const T=this.T,origin=enemy.actor.position,base=Math.atan2(origin.x-target.position.x,origin.z-target.position.z);
  const forward=target.rotation?.y||0,side=enemy.squadSide||1;
  let best=null,bestScore=-Infinity;
  const radii=role==="entry"?[7.5,9,11]:role==="flanker"?[9,11,13]:role==="anchor"?[9,11,13]:[10,12,14];
  const angles=[];
  if(role==="flanker"){
   const center=forward+Math.PI+side*.72;
   for(let i=-4;i<=4;i++)angles.push(center+i*.22);
  }else if(role==="anchor"){
   for(let i=-5;i<=5;i++)angles.push(base+i*.19);
  }else{
   for(let i=0;i<16;i++)angles.push(i*Math.PI/8);
  }
  for(const radius of radii)for(const angle of angles){
   const point=new T.Vector3(target.position.x+Math.sin(angle)*radius,origin.y,target.position.z+Math.cos(angle)*radius);
   if(this.isBlocked(point.x,point.z,.48))continue;
   if(this.nav&&this.nearestNavCell(point.x,point.z)<0)continue;
   const clear=this.lineOfFire(enemy,target,point);
   const cover=this.hasCoverAt(point,enemy,target);
   let score=0;
   score+=clear?5.5:-3.5;
   score+=cover?(role==="anchor"?4.2:1.7):0;
   const distance=point.distanceTo(origin);
   score-=distance*.11;
   const separation=group.reduce((sum,other)=>{if(other===enemy)return sum;const d=point.distanceTo(other.actor.position);return sum+(d<4?(4-d)*1.25:0);},0);
   score-=separation;
   if(role==="flanker"){
    const behind=Math.cos(angle-(forward+Math.PI));
    score+=behind*4.5;
    score+=Math.min(2,Math.abs(Math.sin(angle-(forward+Math.PI)))*2);
   }else if(role==="entry"){
    score+=Math.max(0,point.distanceTo(target.position)-7)*-.16;
   }else if(role==="support"){
    score+=Math.abs(Math.sin(angle-forward))*.9;
   }
   if(score>bestScore){bestScore=score;best=point;}
  }
  return best;
 }
 updateSquadDirector(dt){
  if(this.teamMode)return;
  this.squadDirectorTimer=Math.max(0,(this.squadDirectorTimer||0)-dt);
  if(this.squadDirectorTimer>0)return;
  this.squadDirectorTimer=.65;
  const target=this.player;if(!target?.position||target.userData?.isDead)return;
  const group=this.units.filter(e=>e.enabled&&e.actor.visible&&e.state!=="dead"&&e.actor.position.distanceTo(target.position)<43);
  if(group.length<2){for(const e of group){e.squadRole=null;e.squadPoint=null;e.squadPointTimer=0;}this.squadSignature="";return;}
  const engaged=group.filter(e=>e.state!=="patrol"||this.lineOfSight(e,target));
  if(engaged.length<2){for(const e of group){e.squadRole=null;e.squadPoint=null;e.squadPointTimer=0;}this.squadSignature="";return;}
  const signature=engaged.map(e=>e.id).sort().join("|");
  if(signature!==this.squadSignature){
   this.squadSignature=signature;
   const ordered=[...engaged].sort((a,b)=>a.actor.position.distanceTo(target.position)-b.actor.position.distanceTo(target.position));
   const roles=ordered.length===2?["anchor","flanker"]:ordered.length===3?["anchor","entry","flanker"]:["anchor","entry","flanker",...Array(ordered.length-3).fill("support")];
   ordered.forEach((e,i)=>{e.squadRole=roles[i];e.squadSide=(i%2===0?1:-1);e.squadPoint=null;e.squadPointTimer=0;e.squadOrderUntil=0;});
  }
  for(const e of engaged){
   if(e.state==="dead"||e.state==="reload"||e.state==="cover")continue;
   e.squadPointTimer=Math.max(0,(e.squadPointTimer||0)-.65);
   if(!e.squadPoint||e.squadPointTimer<=0){
    e.squadPoint=this.squadPointFor(e,target,e.squadRole||"support",engaged);
    e.squadPointTimer=1.8+(e.squadRole==="flanker"?.45:0);
   }
  }
 }
 runSquadOrder(enemy,target,canSee,clearShot,dt){
  const role=enemy.squadRole,point=enemy.squadPoint;
  if(this.teamMode||!role||!point||enemy.state==="reload"||enemy.state==="cover")return false;
  // Never let formation movement interrupt an active engagement: when the
  // target is visible and the muzzle lane is clear, the FSM must keep aiming,
  // strafing and firing while the squad repositions around it.
  if(canSee&&clearShot&&(enemy.state==="seen"||enemy.state==="fire"))return false;
  if(enemy.state==="patrol"||enemy.state==="heard"||enemy.state==="search"||enemy.state==="seen"||enemy.state==="fire"||enemy.state==="advance"||enemy.state==="flank"){
   const distance=enemy.actor.position.distanceTo(point);
   const speed=role==="entry"?1.65:role==="flanker"?1.58:role==="anchor"?1.15:1.38;
   if(distance>1.05){
    enemy.targetSpeed=speed;enemy.currentSpeed+=(speed-enemy.currentSpeed)*Math.min(1,dt*(enemy.acceleration||4.5));
    this.navigate(enemy,point,speed,dt);
    if(canSee)this.aimAtTarget(enemy,target,dt,role==="anchor"?5.5:4.5);
    else this.preAim(enemy,target,dt,2.4);
    enemy.squadOrderUntil=1.2;
    return true;
   }
   if(canSee&&clearShot){
    // Do not restart the aim/reaction timer every frame: once the bot is
    // in "seen", let the FSM finish aiming and transition into sustained fire.
    if(enemy.state!=="fire"&&enemy.state!=="seen"){
     enemy.state="seen";
     enemy.seen=Math.max(enemy.seen||0,this.skill.reaction);
    }
    return false;
   }
   this.preAim(enemy,target,dt,role==="anchor"?2.8:2.1);
   enemy.squadOrderUntil=1;
   return true;
  }
  return false;
 }
 findFreeSpotNear(center,radius=2.4){
  for(let i=0;i<16;i++){const angle=Math.random()*Math.PI*2,distance=Math.sqrt(Math.random())*radius,x=center.x+Math.cos(angle)*distance,z=center.z+Math.sin(angle)*distance;if(!this.isBlocked(x,z,.42))return new this.T.Vector3(x,center.y,z);}
  return null;
 }
 advanceWaypoint(e){if(!e.points.length)return;e.index=(e.index+e.patrolDir+e.points.length)%e.points.length;if(Math.random()<.18)e.patrolDir*=-1;if(Math.random()<.4)e.pauseTime=.7+Math.random()*1.6;}
 generateSearchPoints(e,center){
  const points=[];for(let i=0;i<10;i++){const angle=Math.random()*Math.PI*2,radius=1.1+Math.random()*3.4,p=new this.T.Vector3(center.x+Math.cos(angle)*radius,e.actor.position.y,center.z+Math.sin(angle)*radius);if(this.isBlocked(p.x,p.z,.42))continue;const coverBonus=this.hasCoverAt(p,e,{position:center})?1.2:0;points.push({p,score:coverBonus+Math.random()});}
  points.sort((a,b)=>b.score-a.score);return points.slice(0,3).map(item=>item.p);
 }
 beginSearch(e,center,time=4){e.state="search";e.searchTime=time;e.searchPhase=0;e.scanTime=0;e.searchIndex=0;e.searchPoints=this.generateSearchPoints(e,center);e.coverReturn=false;}
 reset(){
  this.squadSignature="";this.squadDirectorTimer=0;this.huntDirectorTimer=2.2;this.huntWave=0;
  for(const part of this.detachedParts)this.scene.remove(part.object);
  this.detachedParts.length=0;
  for(const e of this.units){
   this.restoreActorParts(e);
   const spawn=this.findFreeSpotNear(e.origin,2.4);e.actor.position.copy(spawn||e.origin);e.actor.rotation.set(0,e.yaw+(Math.random()-.5)*1.4,0);e.actor.visible=true;e.state="patrol";e.index=e.points.length?Math.floor(Math.random()*e.points.length):0;e.patrolDir=Math.random()<.5?1:-1;e.navSide=Math.random()<.5?-1:1;e.pauseTime=0;e.pausePhase=Math.random()*6;e.searchPoints=null;e.searchIndex=0;e.coverPhase="move";e.phaseTimer=0;e.peekFrom=null;e.lastDamageFrom=null;e.coverReturn=false;e.health=e.maxHealth;e.navVelocityX=0;e.navVelocityZ=0;if(e.yukaVehicle){e.yukaVehicle.position.set(e.origin.x,e.origin.y,e.origin.z);e.yukaVehicle.velocity.set(0,0,0);}
   e.heard=0;e.seen=0;e.currentSpeed=0;e.targetSpeed=0;e.losCache=null;e.lofCache=null;e.suppressTimer=0;e.coverFlankTimer=0;e.coverFlankTarget=null;e.flankAnnounced=false;e.lastSeen.copy(e.origin);e.searchTime=0;e.searchPhase=0;e.searchPoints=null;e.searchIndex=0;e.scanTime=0;e.target=null;e.mag=e.archetype==="heavy"?30:15;e.reload=0;e.shotCooldown=.08;e.stagger=0;e.coverTime=0;e.coverPoint=null;e.coverPhase="move";e.phaseTimer=0;e.peekFrom=null;e.coverReturn=false;e.fireBlocked=0;e.flankPoint=null;e.flankTime=0;e.burstRemaining=0;e.burstPause=0;e.retreatCooldown=0;e.aimError=0;e.aimYaw=e.yaw;e.aimPitch=0;e.tactic=null;e.tacticTimer=0;e.tacticCommit=0;e.squadRole=null;e.squadPoint=null;e.squadPointTimer=0;e.squadOrderUntil=0;e.recentlyHit=0;e.advanceTime=0;e.burstMoveTime=0;e.burstMove=null;e.deadTime=0;e.deathProgress=0;e.actor.userData.deathProgress=0;e.actor.userData.hitTime=0;const idle=e.actor.userData.actions?.idle;if(idle){idle.reset().play();e.actor.userData.currentAction=idle;}e.actor.userData.externalModel&&(e.actor.userData.externalModel.rotation.set(0,0,0),e.actor.userData.externalModel.position.set(0,0,0));e.fireAnim=0;e.muzzleTime=0;
   e.actor.userData.muzzle.visible=false;e.actor.userData.torsoMesh.material.emissive.setHex(0x000000);
  }
 }
 hasCoverAt(point,enemy,target=enemy.target||this.player){
  const T=this.T,from=point.clone().add(new T.Vector3(0,1.35,0)),to=target.position.clone().add(new T.Vector3(0,1.2,0)),delta=to.sub(from),distance=delta.length();
  if(distance<.1)return false;this.ray.set(from,delta.normalize());this.ray.far=distance-.25;
  return this.ray.intersectObjects(this.occluders,false).length>0;
 }
 findCoverPoint(enemy){
  const T=this.T,origin=enemy.actor.position,target=enemy.target||this.player;
  for(const radius of [1.5,2.3,3.1])for(let i=0;i<12;i++){
   const angle=i*Math.PI/6,point=new T.Vector3(origin.x+Math.cos(angle)*radius,0,origin.z+Math.sin(angle)*radius);
   if(!this.isBlocked(point.x,point.z)&&this.hasCoverAt(point,enemy,target))return point;
  }
  return null;
 }
 restoreActorParts(e){
  const visual=e.actor.userData.visualRoot;
  for(const part of e.actor.userData.hitParts||[]){if(!part.detached)continue;
   const limb=part.group;this.scene.remove(limb);visual.add(limb);
   limb.position.set(part.zone==="head"?0:part.zone==="torso"?0:part.side*(part.zone==="arm"?.255:.145),part.zone==="head"?1.61:part.zone==="torso"?0:part.zone==="arm"?1.39:.57,part.zone==="arm"?-.015:0);
   limb.rotation.set(part.zone==="arm"?.58:0,0,part.zone==="arm"?part.side*.12:0);limb.userData.detached=false;part.detached=false;
  }
  this.detachedParts=this.detachedParts.filter(p=>{if((e.actor.userData.hitParts||[]).some(part=>part.group===p.object)){this.scene.remove(p.object);return false;}return true;});
 }
 // Utility AI: scores tactical choices while the FSM retains hard states
 // (death, hit-stagger and reload) and owns the actual action execution.
 evaluateTactic(e,{target,dist,canSee,lineOfFire}){
  if(!e?.actor?.position)return null;
  if(!target?.position){e.tactic="search";e.tacticTimer=.25;return "search";}
  if(e.state==="fire"&&e.burstRemaining>0&&canSee&&lineOfFire&&e.mag>0){e.tactic="attack";e.tacticTimer=Math.max(e.tacticTimer||0,.12);return "attack";}
  const now=performance.now()*.001;
  e.tacticTimer=Math.max(0,(e.tacticTimer||0)-Math.max(0,e._lastTacticDt||0));
  if(e.tacticTimer>0&&e.tactic)return e.tactic;
  const health=Math.max(0,e.health/e.maxHealth),mag=e.mag;
  const recentlyHit=(e.recentlyHit||0)>0;
  const scores={
   attack:canSee&&lineOfFire&&mag>0?(48+(dist<8?19:dist<23?12:4)+(health>.55?8:0)):0,
   cover:(health<.62?48+(1-health)*42:0)+(mag<=2?24:0)+(recentlyHit?22:0),
   flank:canSee&&!lineOfFire?76+Math.min(18,(e.fireBlocked||0)*12):0,
   advance:canSee&&lineOfFire&&dist>25?58+Math.min(12,(dist-25)*.45):(!canSee&&e.lastSeen.distanceTo(e.actor.position)>7?34:0),
   search:!canSee?52:0
  };
  // Small archetype biases create different combat personalities without hard-coded scripts.
  const P=e.personality||{aggression:1,caution:1,curiosity:1};scores.attack*=P.aggression;scores.cover*=P.caution;scores.flank*=P.aggression*.7+.3;scores.advance*=P.aggression;scores.search*=P.curiosity;
   if(e.archetype==="officer"){scores.flank+=9;scores.advance+=4;}
  if(e.archetype==="heavy"){scores.attack+=10;scores.cover-=8;}
  if(e.archetype==="sentinel"){scores.cover+=9;scores.search+=4;}
  let best="search",bestScore=-Infinity;
  for(const [name,score] of Object.entries(scores))if(score>bestScore){best=name;bestScore=score;}
  e.tactic=best;e.tacticScore=bestScore;e.tacticTimer=.28+(Math.random()*.12);
  e.tacticCommit=.85;
  if(best==="cover"&&e.retreatCooldown<=0){
   e.state="cover";e.coverTime=1.8+Math.random()*.8;e.coverPoint=this.findCoverPoint(e);e.retreatCooldown=4.5;
  }else if(best==="flank"){
   e.state="flank";e.flankTime=2.7+Math.random()*.7;e.flankPoint=this.findFlankPoint(e,target);
  }else if(best==="advance"){
   e.state="advance";e.advanceTime=2.4;
  }else if(best==="attack"){
   if(e.state==="patrol"||e.state==="heard"||e.state==="search"){e.state="seen";e.seen=this.skill.reaction;}
  }else if(best==="search"&&e.state!=="cover"&&e.state!=="flank"){
   if(e.state!=="search"){this.beginSearch(e,e.lastSeen,2.8);}
  }
  return best;
 }
 update(dt){
  for(let i=this.detachedParts.length-1;i>=0;i--){const p=this.detachedParts[i];p.life-=dt;p.velocity.y-=9.8*dt;p.object.position.addScaledVector(p.velocity,dt);p.object.rotation.x+=p.spin.x*dt;p.object.rotation.y+=p.spin.y*dt;p.object.rotation.z+=p.spin.z*dt;if(p.object.position.y<.06){p.object.position.y=.06;p.velocity.y=Math.abs(p.velocity.y)*.18;p.velocity.x*=.68;p.velocity.z*=.68;p.spin.multiplyScalar(.55);}if(p.life<=0){this.scene.remove(p.object);this.detachedParts.splice(i,1);}}
  if(!this.enabled)return;
  const T=this.T,player=this.player,playerSpeed=player?.userData?.movementSpeed||0;
  this.updateSquadDirector(dt);
  if(!this.teamMode&&player?.position&&!player.userData?.isDead){
   this.huntDirectorTimer=Math.max(0,(this.huntDirectorTimer||0)-dt);
   if(this.huntDirectorTimer<=0){
    const now=performance.now()*.001;
    const candidates=this.units.filter(unit=>unit.enabled&&unit.actor.visible&&unit.state!=="dead"&&["patrol","heard","search"].includes(unit.state)&&(unit.huntAssignedUntil||0)<=now)
     .sort((a,b)=>a.actor.position.distanceToSquared(player.position)-b.actor.position.distanceToSquared(player.position));
    const count=Math.min(3,candidates.length);
    for(let i=0;i<count;i++){
     const unit=candidates[i],angle=(this.huntWave*2.399+i*2.094)+(Math.random()-.5)*.55,radius=2.5+Math.random()*2.2;
     unit.lastSeen.set(player.position.x+Math.cos(angle)*radius,player.position.y,player.position.z+Math.sin(angle)*radius);
     unit.state="search";unit.searchTime=8+Math.random()*2;unit.searchPoints=this.generateSearchPoints(unit,unit.lastSeen);unit.searchIndex=0;unit.scanTime=0;unit.heard=0;
     unit.huntAssignedUntil=now+10;unit.tactic="search";unit.tacticTimer=.5;unit.currentSpeed=Math.max(unit.currentSpeed||0,.9);unit.targetSpeed=1.4;
    }
    this.huntWave++;this.huntDirectorTimer=count?4.8:2.2;
   }
  }
  for(const e of this.units){
   if(!e.enabled)continue;
   const a=e.actor;
   const playerDistanceSq=player?.position?a.position.distanceToSquared(player.position):0;
   const animInterval=playerDistanceSq>32*32?.085:playerDistanceSq>20*20?.05:0;
   e.animLodTimer=(e.animLodTimer||0)-dt;
   const updateAnim=animInterval===0||e.animLodTimer<=0;
   if(updateAnim&&animInterval>0)e.animLodTimer=animInterval;
   if(e.state==="dead"){
    e.deadTime+=dt;e.deathProgress=Math.min(1,e.deathProgress+dt/.82);
    if(e.respawn&&e.deadTime>5){this.restoreActorParts(e);const spawn=this.findFreeSpotNear(e.origin,2.4);e.actor.position.copy(spawn||e.origin);e.actor.rotation.set(0,e.yaw+(Math.random()-.5)*1.4,0);e.actor.visible=true;e.health=e.maxHealth;e.state="patrol";e.index=e.points.length?Math.floor(Math.random()*e.points.length):0;e.patrolDir=Math.random()<.5?1:-1;e.navSide=Math.random()<.5?-1:1;e.pauseTime=0;e.searchPoints=null;e.searchIndex=0;e.coverPhase="move";e.phaseTimer=0;e.peekFrom=null;e.coverReturn=false;e.deadTime=0;e.deathProgress=0;e.actor.userData.deathProgress=0;e.actor.rotation.z=0;const idle=e.actor.userData.actions?.idle;if(idle){idle.reset().play();e.actor.userData.currentAction=idle;}continue;}
    const t=e.deathProgress,ease=t*t*(3-2*t);
    if(!a.userData.actions?.death){a.rotation.z=e.deathDirection*1.42*ease;a.position.y=Math.sin(Math.min(1,t*1.35)*Math.PI)*.045*(1-t);}
    if(updateAnim)animateHumanoid(a,dt,{state:"death"});continue;
   }
   if(e.state==="hit"){
    e.stagger-=dt;a.rotation.z+=(e.hitDirection*.12-a.rotation.z)*Math.min(1,dt*8);
    if(updateAnim)animateHumanoid(a,dt,{state:"hit",hit:true});
    if(e.stagger<=0){e.state="seen";a.rotation.z*=.35;}continue;
   }
   e.retreatCooldown=Math.max(0,(e.retreatCooldown||0)-dt);
   const target=this.getTarget(e);e.target=target;
   if(!target){e.targetSpeed=.82;e.currentSpeed+=(e.targetSpeed-e.currentSpeed)*Math.min(1,dt*(e.acceleration||4.5));if(e.state!=="patrol"&&e.state!=="heard"){e.state="patrol";e.seen=0;e.coverPoint=null;}if(e.points.length){const waypoint=e.points[e.index],wd=waypoint.clone().sub(a.position);if(e.pauseTime>0){e.pauseTime-=dt;e.pausePhase+=dt;a.rotation.y+=Math.sin(e.pausePhase*1.9)*dt*1.5;}else if(wd.length()<.55)this.advanceWaypoint(e);else this.navigate(e,waypoint,.82,dt);}if(updateAnim)animateHumanoid(a,dt,{speed:e.currentSpeed||0,state:"patrol"});continue;}
   const delta=target.position.clone().sub(a.position),dist=delta.length(),to=delta.clone().normalize();
   const quiet=target===player&&!!player.userData.crouching,playerSpeed=target===player?(player.userData.movementSpeed||0):0;
   const detectRange=(target===player?(quiet?(playerSpeed<.2?12:17):(playerSpeed>3.2?38:34)):42)*this.skill.detect;
   const los=dist<detectRange&&this.lineOfSight(e,target);
   const forward=new T.Vector3(Math.sin(a.rotation.y),0,Math.cos(a.rotation.y)),dot=forward.dot(to);
   const canSee=los&&dot>(quiet?-.15:-.92);
   if(canSee){e.lastSeen.copy(target.position);e.searchTime=4.2;if(target===player)this.shout(e,{type:"enemy_spotted",position:target.position},30);}
   e.recentlyHit=Math.max(0,(e.recentlyHit||0)-dt);
   e._lastTacticDt=dt;
   if(e.state!=="reload"&&e.state!=="cover"&&e.state!=="flank"){
    const clearShot=canSee&&this.lineOfFire(e,target);
    this.evaluateTactic(e,{target,dist,canSee,lineOfFire:clearShot});
   }else{
    e.tacticTimer=Math.max(0,(e.tacticTimer||0)-dt);
   }
   if((e.health<=e.maxHealth*.3||e.mag<=1)&&e.retreatCooldown<=0&&e.state!=="cover"&&e.state!=="reload"&&!(e.state==="fire"&&e.burstRemaining>0&&canSee)){
    e.state="cover";e.coverTime=2.2;e.coverPoint=this.findCoverPoint(e);e.retreatCooldown=7.5;
   }
   const desiredSpeed=e.burstMoveTime>0?2.5:e.state==="patrol"?1.0:e.state==="heard"?1.4:e.state==="search"?1.35:e.state==="cover"?.92:e.state==="advance"?1.55:e.state==="flank"?1.55:e.state==="fire"?.72:0;
   e.targetSpeed=desiredSpeed;e.currentSpeed+=(desiredSpeed-e.currentSpeed)*Math.min(1,dt*(e.acceleration||4.5));
   e.coverFlankTimer=Math.max(0,(e.coverFlankTimer||0)-dt);
   const squadHandled=this.runSquadOrder(e,target,canSee,canSee&&this.lineOfFire(e,target),dt);
   if(!squadHandled&&e.state==="patrol"){
    if(canSee&&dist<detectRange){e.state="seen";e.seen=this.skill.reaction;this.aimAtTarget(e,target,dt,10);}
    else if(los){this.preAim(e,target,dt,1.65);}
    else if(e.points.length){
     const target=e.points[e.index],d=target.clone().sub(a.position);if(e.pauseTime>0){e.pauseTime-=dt;e.pausePhase+=dt;a.rotation.y+=Math.sin(e.pausePhase*1.9)*dt*1.5;}else if(d.length()<.55)this.advanceWaypoint(e);else this.navigate(e,target,.82,dt);
    }
   }else if(!squadHandled&&e.state==="heard"){
    e.heard-=dt;
    const soundDelta=e.lastSeen.clone().sub(a.position);soundDelta.y=0;this.preAim(e,null,dt,2.0);
    if(soundDelta.length()>.9)this.navigate(e,e.lastSeen,1.4,dt);
    else{const look=Math.atan2(to.x,to.z);a.rotation.y+=Math.atan2(Math.sin(look-a.rotation.y),Math.cos(look-a.rotation.y))*Math.min(1,dt*4);}
    if(canSee){e.state="seen";e.seen=this.skill.reaction;}else if(e.heard<=0){this.beginSearch(e,e.lastSeen,3.2);}
   }else if(!squadHandled&&e.state==="seen"){
    const aimed=this.aimAtTarget(e,target,dt,12);e.seen-=dt;
    if(!los){this.beginSearch(e,e.lastSeen,4.2);}else if(e.seen<=0&&aimed){e.state="fire";e.shotCooldown=.07;}
   }else if(!squadHandled&&e.state==="fire"){
    this.aimAtTarget(e,target,dt,6.5);
    e.strafeTimer-=dt;let changedStrafe=false;if(e.strafeTimer<=0){e.strafeDir=Math.random()<.5?-1:1;e.strafeTimer=.4+Math.random()*.8;e.strafeSpeed=.8+Math.random()*.8;changedStrafe=true;}
    const lateral=new T.Vector3(-to.z,0,to.x).multiplyScalar(e.strafeDir*e.strafeSpeed*.48);
    if(changedStrafe&&Math.random()<.15){e.burstMove=lateral.clone().normalize().multiplyScalar(2.0);e.burstMoveTime=.25;}
    const rangeAdjust=dist>20?to.clone().multiplyScalar(.24):dist<8?to.clone().multiplyScalar(-.2):new T.Vector3();
    const combatStep=lateral.add(rangeAdjust);
    if(e.burstMoveTime>0){e.burstMoveTime-=dt;if(e.burstMove)this.moveWithAvoidance(e,a.position.clone().add(e.burstMove),2.1,dt);}
    else if(dist<36&&combatStep.lengthSq()>.0001)this.moveWithAvoidance(e,a.position.clone().add(combatStep),1.05,dt);
    if(!los){this.beginSearch(e,e.lastSeen,4.2);e.burstRemaining=0;}
    else if(!this.lineOfFire(e,target)){
     e.fireBlocked+=dt;e.burstRemaining=0;
     if(e.fireBlocked>.5){e.state="flank";e.flankTime=3.2;e.flankPoint=this.findFlankPoint(e,target);}
    }else{
     e.fireBlocked=0;e.shotCooldown-=dt;e.burstPause=Math.max(0,e.burstPause-dt);
     if(dist<42&&e.shotCooldown<=0&&e.burstPause<=0){
      if(e.mag<=0){e.state="reload";e.reload=e.archetype==="heavy"?2.7:1.8;}
      else{
       if(e.burstRemaining<=0){const profile=this.contactProfile(e,dist);e.burstRemaining=this.burstSize(e,profile);e.activeBurstRange=profile.range;}
       e.mag--;e.burstRemaining--;e.shotCooldown=(e.archetype==="heavy"?.065:.085)*this.skill.fireRate*this.contactProfile(e,dist).cooldown*(e.burstStyle==="spray"?.88:e.burstStyle==="single"?1.18:1)*(e.coverFlankTimer>0?.7:1);e.fireAnim=.13;e.muzzleTime=.065;a.userData.muzzle.visible=true;this.playShot(e);
       const baseChance=e.archetype==="heavy"?.72:e.archetype==="officer"?.68:.62;
       const distPenalty=Math.max(0,(dist-15)/80);
       const contact=this.contactProfile(e,dist);const patternBonus=e.burstStyle==="single"?.045:e.burstStyle==="controlled"?.02:e.burstStyle==="spray"?-.045:0;const chance=Math.max(.08,Math.min(.92,baseChance+this.skill.accuracy-distPenalty+contact.accuracy+patternBonus));
       if(Math.random()<chance){const damage=(e.archetype==="heavy"?14:e.archetype==="officer"?11:9)*this.skill.damage;if(target===player)this.onPlayerHit(damage,e);else this.onBotHit(this.units.find(unit=>unit.actor===target)||null,damage,e);}
       if(e.burstRemaining===0){e.burstPause=(e.burstStyle==="doubleTap"?.22:e.burstStyle==="spray"?.08:.14)+Math.random()*.12;if(e.coverReturn){e.state="cover";e.coverPhase="hide";e.phaseTimer=.55+Math.random()*.55;e.coverReturn=false;}}
      }
     }
    }
   }else if(!squadHandled&&e.state==="advance"){
    e.advanceTime=(e.advanceTime||0)-dt;
    const approachPoint=target.position.clone().addScaledVector(to,-Math.min(14,Math.max(8,dist-12)));
    if(dist>15&&e.advanceTime>0&&this.lineOfSight(e,target))this.navigate(e,approachPoint,1.12,dt);
    else{if(canSee){e.state="seen";e.seen=this.skill.reaction;}else this.beginSearch(e,e.lastSeen,2.8);}
   }else if(!squadHandled&&e.state==="flank"){
    e.flankTime-=dt;
    if(e.flankPoint){
     if(!e.flankAnnounced){this.shout(e,{type:"flanking",position:e.flankPoint.clone(),target:target.position.clone()},20);e.flankAnnounced=true;}
     if(a.position.distanceTo(e.flankPoint)>.35)this.navigate(e,e.flankPoint,1.55,dt);
     else{e.state="seen";e.seen=.12;e.flankPoint=null;e.flankAnnounced=false;e.fireBlocked=0;}
    }else{
     const side=new T.Vector3(-to.z,0,to.x).multiplyScalar(e.navSide*1.8);
     this.moveWithAvoidance(e,a.position.clone().add(side).add(to.clone().multiplyScalar(.7)),1.0,dt);
     if(e.flankTime<1.5){e.navSide*=-1;e.flankTime=1.5;}
    }
    if(this.lineOfFire(e,target)){e.state="seen";e.seen=.12;e.flankAnnounced=false;e.fireBlocked=0;}
    else if(e.flankTime<=0){this.beginSearch(e,e.lastSeen,3.2);e.flankAnnounced=false;}
   }else if(!squadHandled&&e.state==="reload"){
    e.reload-=dt;if(e.reload<=0){e.mag=e.archetype==="heavy"?30:15;e.state="fire";e.shotCooldown=.08;}
   }else if(!squadHandled&&e.state==="cover"){
    e.coverTime-=dt;const threat=e.lastDamageFrom||target.position,toThreat=threat.clone().sub(a.position);toThreat.y=0;
    if(e.coverPhase==="move"){if(e.coverPoint&&a.position.distanceTo(e.coverPoint)>.28)this.navigate(e,e.coverPoint,1.05,dt);else{e.coverPhase="hide";e.phaseTimer=.45+Math.random()*.65;e.peekFrom=a.position.clone();}}
    else if(e.coverPhase==="hide"){e.phaseTimer-=dt;if(e.phaseTimer<=0){e.coverPhase="peek";e.phaseTimer=.5+Math.random()*.35;}}
    else if(e.coverPhase==="peek"){
     const peekTarget=(e.peekFrom||a.position).clone().addScaledVector(toThreat.normalize(),.5);
     if(a.position.distanceTo(peekTarget)>.12)this.moveWithAvoidance(e,peekTarget,1.0,dt);
     this.aimAtTarget(e,target,dt,9);
     if(canSee&&this.lineOfFire(e,target)){e.state="fire";e.coverReturn=true;e.burstRemaining=1+Math.floor(Math.random()*2);e.shotCooldown=Math.min(e.shotCooldown||0,.02);}
     else if(e.phaseTimer<=0){e.coverPhase="hide";e.phaseTimer=.6+Math.random()*.6;}
    }
    if(e.coverTime<=0){if(e.mag<=1){e.state="reload";e.reload=e.archetype==="heavy"?2.7:1.8;}else this.beginSearch(e,e.lastSeen,3.6);e.coverPoint=null;e.coverPhase="move";e.coverReturn=false;}
   }else if(!squadHandled&&e.state==="search"){
    e.searchTime-=dt;e.searchPhase+=dt;
    if(canSee){e.state="seen";e.seen=this.skill.reaction;e.searchPoints=null;}
    else{
     const lastKnownDistance=e.lastSeen.distanceTo(a.position);
     const suppressionAimed=this.preAim(e,null,dt,2.4);
     if(lastKnownDistance<12&&e.mag>0&&suppressionAimed&&this.lineOfFire(e,target)){e.suppressTimer=(e.suppressTimer||0)-dt;if(e.suppressTimer<=0){e.mag--;this.playShot(e);a.userData.muzzle.visible=true;e.muzzleTime=.065;e.fireAnim=.1;e.suppressTimer=.42+Math.random()*.28;}}
     if(!e.searchPoints)e.searchPoints=this.generateSearchPoints(e,e.lastSeen);
     const point=e.searchPoints?.[e.searchIndex];
     if(point){const delta=point.clone().sub(a.position);delta.y=0;if(delta.length()>.55)this.navigate(e,point,1.4,dt);else{e.scanTime=(e.scanTime||0)+dt;const desired=Math.atan2(e.lastSeen.x-a.position.x,e.lastSeen.z-a.position.z),yaw=desired+Math.sin(e.scanTime*2.4)*.65,turn=Math.atan2(Math.sin(yaw-a.rotation.y),Math.cos(yaw-a.rotation.y));a.rotation.y+=Math.max(-2.6*dt,Math.min(2.6*dt,turn));if(e.scanTime>1.15){e.scanTime=0;e.searchIndex++;}}}
     else{const delta=e.lastSeen.clone().sub(a.position);delta.y=0;if(delta.length()>.9)this.navigate(e,e.lastSeen,1.0,dt);else a.rotation.y+=Math.sin(e.searchPhase*2.7)*dt*1.8;}
     if(e.searchTime<=0){e.state="patrol";e.searchPoints=null;this.advanceWaypoint(e);}
    }
   }
   e.fireAnim=Math.max(0,e.fireAnim-dt);e.muzzleTime=Math.max(0,e.muzzleTime-dt);a.userData.muzzle.visible=e.muzzleTime>0;
   const speed=e.currentSpeed||0;
   const combatAim=e.state==="seen"||e.state==="fire";
   const animationState=e.fireAnim>0?"fire":combatAim?"aim":e.state==="reload"?"reload":e.state;
   if(updateAnim)animateHumanoid(a,dt,{speed,state:animationState,lookPitch:combatAim?Math.max(-.38,Math.min(.48,e.aimPitch||0)):0});
  }
 }
 dispose(){for(const p of this.detachedParts)this.scene.remove(p.object);this.detachedParts.length=0;for(const e of this.units){e.actor.userData.disposed=true;this.scene.remove(e.actor);e.actor.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});}this.units.length=0;}
}