// FSM противника: патруль, слух, обнаружение, огонь, перезарядка, укрытие и смерть.
import {createHumanoid,animateHumanoid} from "./characters.js";
export class EnemySystem{
 constructor(THREE,{scene,player,getPlayerYaw=()=>0,onPlayerHit=()=>{},playShot=()=>{}}={}){this.T=THREE;this.scene=scene;this.player=player;this.getPlayerYaw=getPlayerYaw;this.onPlayerHit=onPlayerHit;this.playShot=playShot;this.units=[];this.ray=new THREE.Raycaster();}
 add(def){
  const actor=createHumanoid(this.T,{role:def.archetype==="heavy"?"heavy":"guard",coat:def.archetype==="officer"?0x353a36:def.archetype==="heavy"?0x252a2c:0x30332f,trousers:0x292c29});
  actor.position.set(...def.at);actor.userData.isEnemy=true;this.scene.add(actor);
  const points=(def.route||[]).map(p=>new this.T.Vector3(...p));
  this.units.push({id:def.id,actor,points,index:0,state:"patrol",health:def.health||100,heard:0,seen:0,fireTimer:0,mag:def.archetype==="heavy"?18:5,reload:0,shotCooldown:0,archetype:def.archetype||"patrol",cover:null});return actor;
 }
 hear(position,radius=8){for(const e of this.units){if(e.state==="patrol"&&e.actor.position.distanceTo(position)<radius){e.state="heard";e.heard=2.2;}}}
 hit(actor,damage=30){const e=this.units.find(x=>x.actor===actor);if(!e||e.state==="dead")return;e.health-=damage;if(e.health<=0){e.health=0;e.state="dead";e.actor.userData.state="death";e.actor.rotation.z=.9;e.actor.position.y=.25;}else{e.state="hit";e.stagger=.32;}}
 update(dt){
  for(const e of this.units){if(e.state==="dead")continue;const a=e.actor;if(e.state==="hit"){e.stagger-=dt;animateHumanoid(a,dt,{state:"hit",hit:true});if(e.stagger<=0)e.state="seen";continue;}const dist=a.position.distanceTo(this.player.position),to=this.player.position.clone().sub(a.position).normalize();this.ray.set(a.position.clone().add(new this.T.Vector3(0,1.5,0)),to);const blocked=this.ray.intersectObjects(this.scene.children,true).some(h=>{let p=h.object;while(p){if(p===a||p===this.player||p.userData?.noHit)return false;p=p.parent;}return h.distance<dist-0.4;});
   const forward=new this.T.Vector3(Math.sin(a.rotation.y),0,Math.cos(a.rotation.y));const dot=forward.dot(to);
   const los=dist<24&&!blocked&&dot>-.2;
   if(e.state==="patrol"){
    if(los&&dist<17){e.state="seen";e.seen=.75;}else if(e.points.length){const target=e.points[e.index];const delta=target.clone().sub(a.position);if(delta.length()<.45)e.index=(e.index+1)%e.points.length;else{a.position.addScaledVector(delta.normalize(),dt*.8);a.rotation.y=Math.atan2(delta.x,delta.z);}}
   }else if(e.state==="heard"){e.heard-=dt;a.rotation.y=Math.atan2(to.x,to.z);if(los)e.state="seen";else if(e.heard<=0)e.state="patrol";}
   else if(e.state==="seen"){e.seen-=dt;a.rotation.y=Math.atan2(to.x,to.z);if(!los&&dist>20)e.state="heard";else if(e.seen<=0)e.state="fire";}
   else if(e.state==="fire"){a.rotation.y=Math.atan2(to.x,to.z);e.shotCooldown-=dt;if(!los){e.state="cover";e.fireTimer=1.8;}else if(dist<23&&e.shotCooldown<=0){if(e.mag<=0){e.state="reload";e.reload=2.1;}else{e.mag--;e.shotCooldown=e.archetype==="heavy"?.42:.85;this.playShot(e);if(Math.random()<(e.archetype==="heavy"?.28:.14))this.onPlayerHit(e.archetype==="heavy"?12:8);}}}
   else if(e.state==="reload"){e.reload-=dt;if(e.reload<=0){e.mag=e.archetype==="heavy"?18:5;e.state="fire";}}
   else if(e.state==="cover"){e.fireTimer-=dt;a.position.addScaledVector(to,-dt*.55);if(e.fireTimer<=0)e.state="seen";}
   animateHumanoid(a,dt,{speed:e.state==="patrol"?.8:0,state:e.state==="fire"?"aim":e.state});
  }
 }
}
