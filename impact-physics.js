// Lightweight hit reactions for destructible props. Debris is capped and self-cleaning.
export class ImpactPhysics{
 constructor(T,parent,{addCollider=()=>null,removeCollider=()=>{}}={}){
  this.T=T;this.parent=parent;this.addCollider=addCollider;this.removeCollider=removeCollider;this.props=[];this.debris=[];this.maxDebris=54;
  this.wood=new T.MeshLambertMaterial({color:0x66513a});
  this.woodEdge=new T.MeshLambertMaterial({color:0x40362a});
  this.glass=new T.MeshPhysicalMaterial({color:0x8da9a0,transparent:true,opacity:.42,roughness:.12,metalness:.05,side:T.DoubleSide,depthWrite:false});
  this.crateGeo=new T.BoxGeometry(1,1,1);this.shardGeo=new T.TetrahedronGeometry(1,0);
  for(const [x,z,s] of [[-6,9,1],[7,9,1.05],[-14,-4,.9],[15,-7,1]])this.addCrate(x,z,s);
  for(const [x,z] of [[-4,7],[4,11],[13,-10],[-17,3],[19,4]])this.addBottle(x,z);
 }
 addCrate(x,z,s=1){
  const T=this.T,g=new T.Group();g.position.set(x,0,z);g.userData.breakable="crate";g.userData.collider=this.addCollider(x,z,1.1*s,.95*s);
  const body=new T.Mesh(this.crateGeo,this.wood);body.scale.set(1.05*s,.9*s,.9*s);body.position.y=.45*s;body.castShadow=true;body.receiveShadow=true;g.add(body);
  for(const side of [-1,1]){const rail=new T.Mesh(this.crateGeo,this.woodEdge);rail.scale.set(.075*s,1.02*s,.98*s);rail.position.set(side*.49*s,.48*s,0);g.add(rail);}
  for(const y of [.12,.78]){const rail=new T.Mesh(this.crateGeo,this.woodEdge);rail.scale.set(1.04*s,.065*s,.96*s);rail.position.set(0,y*s,0);g.add(rail);}
  this.parent.add(g);this.props.push(g);
 }
 addBottle(x,z){
  const T=this.T,g=new T.Group();g.position.set(x,.02,z);g.userData.breakable="bottle";
  const body=new T.Mesh(new T.CylinderGeometry(.105,.12,.42,9),this.glass);body.position.y=.23;g.add(body);
  const neck=new T.Mesh(new T.CylinderGeometry(.045,.07,.16,8),this.glass);neck.position.y=.51;g.add(neck);
  const lip=new T.Mesh(new T.TorusGeometry(.047,.012,5,10),this.glass);lip.position.y=.59;g.add(lip);
  this.parent.add(g);this.props.push(g);
 }
 hit(hit){
  let node=hit?.object,root=null;while(node&&node!==this.parent){if(node.userData?.breakable){root=node;break;}node=node.parent;}
  if(!root)return false;
  const kind=root.userData.breakable,point=hit.point?.clone()||root.position.clone();this.parent.remove(root);if(root.userData.collider)this.removeCollider(root.userData.collider);this.props=this.props.filter(p=>p!==root);
  const T=this.T,count=kind==="bottle"?9:8;
  for(let i=0;i<count;i++){
   if(this.debris.length>=this.maxDebris){const old=this.debris.shift();this.parent.remove(old.mesh);}
   const mesh=kind==="bottle"?new T.Mesh(this.shardGeo,this.glass):new T.Mesh(this.crateGeo,i%3?this.wood:this.woodEdge);
   const size=kind==="bottle"?.045+Math.random()*.09:.12+Math.random()*.22;
   mesh.scale.set(size*(.7+Math.random()),size*(.5+Math.random()),size*(.6+Math.random()));
   mesh.position.copy(root.position).add(new T.Vector3((Math.random()-.5)*.45,.25+Math.random()*.55,(Math.random()-.5)*.45));
   mesh.rotation.set(Math.random()*Math.PI,Math.random()*Math.PI,Math.random()*Math.PI);mesh.castShadow=kind!=="bottle";mesh.userData.noHit=true;this.parent.add(mesh);
   const v=mesh.position.clone().sub(point);if(v.lengthSq()<.01)v.set(Math.random()-.5,.4,Math.random()-.5);v.normalize().multiplyScalar(kind==="bottle"?2.5+Math.random()*2:1.5+Math.random()*2);v.y+=kind==="bottle"?2.3:1.4;
   this.debris.push({mesh,v,spin:new T.Vector3((Math.random()-.5)*11,(Math.random()-.5)*11,(Math.random()-.5)*11),life:kind==="bottle"?3.2:5.5,kind});
  }
  return true;
 }
 update(dt){
  for(let i=this.debris.length-1;i>=0;i--){const p=this.debris[i];p.life-=dt;p.v.y-=9.8*dt;p.mesh.position.addScaledVector(p.v,dt);p.mesh.rotation.x+=p.spin.x*dt;p.mesh.rotation.y+=p.spin.y*dt;p.mesh.rotation.z+=p.spin.z*dt;
   if(p.mesh.position.y<.035){p.mesh.position.y=.035;p.v.y=Math.abs(p.v.y)*(p.kind==="bottle"?.28:.2);p.v.x*=.68;p.v.z*=.68;p.spin.multiplyScalar(.55);}
   if(p.life<=0){this.parent.remove(p.mesh);this.debris.splice(i,1);}
  }
 }
 dispose(){for(const p of this.props)this.parent.remove(p);for(const p of this.debris)this.parent.remove(p.mesh);this.props.length=0;this.debris.length=0;this.crateGeo.dispose();this.shardGeo.dispose();this.wood.dispose();this.woodEdge.dispose();this.glass.dispose();}
}
