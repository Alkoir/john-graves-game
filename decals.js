// Пулы следов и частиц: без создания Mesh/Texture на каждый выстрел.
export class DecalPool{
 constructor(T,scene,{capacity=36,puffCapacity=96,bloodCapacity=28}={}){
  this.T=T;this.scene=scene;this.capacity=capacity;this.items=[];this.puffs=[];this.puffCapacity=puffCapacity;this.particlesEnabled=true;
  this.bloodCapacity=bloodCapacity;this.bloodItems=[];
  const canvas=document.createElement("canvas");canvas.width=canvas.height=128;const c=canvas.getContext("2d");
  const gradient=c.createRadialGradient(64,64,4,64,64,42);gradient.addColorStop(0,"rgba(15,13,11,.92)");gradient.addColorStop(.42,"rgba(35,28,23,.78)");gradient.addColorStop(1,"rgba(30,25,20,0)");
  c.fillStyle=gradient;c.beginPath();c.arc(64,64,42,0,Math.PI*2);c.fill();c.strokeStyle="rgba(105,91,73,.7)";c.lineWidth=1.5;
  for(let i=0;i<9;i++){const a=i*Math.PI*2/9,inner=29+(i%3)*4,outer=47+(i%2)*7;c.beginPath();c.moveTo(64+Math.cos(a)*inner,64+Math.sin(a)*inner);c.lineTo(64+Math.cos(a+.08)*outer,64+Math.sin(a+.08)*outer);c.stroke();}
  this.texture=new T.CanvasTexture(canvas);this.texture.colorSpace=T.SRGBColorSpace;
  this.geometry=new T.PlaneGeometry(.19,.19);
  this.material=new T.MeshBasicMaterial({map:this.texture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,side:T.DoubleSide});
  this.mesh=new T.InstancedMesh(this.geometry,this.material,capacity);this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);this.mesh.userData.noHit=true;this.mesh.frustumCulled=false;
  this.dummy=new T.Object3D();
  for(let i=0;i<capacity;i++){this.dummy.scale.set(0,0,0);this.dummy.updateMatrix();this.mesh.setMatrixAt(i,this.dummy.matrix);this.mesh.setColorAt(i,new T.Color(0,0,0));}
  this.mesh.instanceMatrix.needsUpdate=true;this.mesh.instanceColor.needsUpdate=true;scene.add(this.mesh);
  // Кровь: отдельная органическая текстура и InstancedMesh. Декали живут в пуле, а не создаются на каждый хит.
  const bloodCanvas=document.createElement("canvas");bloodCanvas.width=bloodCanvas.height=128;const bc=bloodCanvas.getContext("2d");
  const bg=bc.createRadialGradient(64,64,2,64,64,58);bg.addColorStop(0,"rgba(150,8,18,.98)");bg.addColorStop(.35,"rgba(190,20,32,.92)");bg.addColorStop(.72,"rgba(112,8,16,.68)");bg.addColorStop(1,"rgba(65,3,8,0)");
  bc.fillStyle=bg;bc.beginPath();
  for(let i=0;i<18;i++){const a=i*Math.PI*2/18,r=43+(i%4)*4,x=64+Math.cos(a)*r,y=64+Math.sin(a)*r;if(i===0)bc.moveTo(x,y);else bc.lineTo(x,y);}bc.closePath();bc.fill();
  for(let i=0;i<17;i++){const a=i*2.399,r=8+(i%5)*9;bc.beginPath();bc.arc(64+Math.cos(a)*r,64+Math.sin(a)*r,2+i%3,0,Math.PI*2);bc.fill();}
  this.bloodTexture=new T.CanvasTexture(bloodCanvas);this.bloodTexture.colorSpace=T.SRGBColorSpace;
  this.bloodGeometry=new T.PlaneGeometry(.34,.34);
  this.bloodMaterial=new T.MeshBasicMaterial({map:this.bloodTexture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,side:T.DoubleSide});
  this.bloodMesh=new T.InstancedMesh(this.bloodGeometry,this.bloodMaterial,bloodCapacity);this.bloodMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);this.bloodMesh.userData.noHit=true;this.bloodMesh.frustumCulled=false;
  for(let i=0;i<bloodCapacity;i++){this.dummy.scale.set(0,0,0);this.dummy.updateMatrix();this.bloodMesh.setMatrixAt(i,this.dummy.matrix);this.bloodMesh.setColorAt(i,new T.Color(0,0,0));}
  this.bloodMesh.instanceMatrix.needsUpdate=true;this.bloodMesh.instanceColor.needsUpdate=true;scene.add(this.bloodMesh);
  const positions=new Float32Array(puffCapacity*3),colors=new Float32Array(puffCapacity*3);
  this.puffGeometry=new T.BufferGeometry();this.puffGeometry.setAttribute("position",new T.BufferAttribute(positions,3));this.puffGeometry.setAttribute("color",new T.BufferAttribute(colors,3));this.puffGeometry.setDrawRange(0,0);
  this.puffMaterial=new T.PointsMaterial({color:0xffffff,vertexColors:true,size:.078,transparent:true,opacity:0,depthWrite:false,sizeAttenuation:true});
  this.puffPoints=new T.Points(this.puffGeometry,this.puffMaterial);this.puffPoints.userData.noHit=true;scene.add(this.puffPoints);
 }
 impactNormal(hit){
  const T=this.T,n=hit.face?.normal?.clone()||new T.Vector3(0,1,0);
  if(hit.object?.matrixWorld){const world=hit.object.matrixWorld.clone();if(hit.object.isInstancedMesh&&Number.isInteger(hit.instanceId)){const instance=new T.Matrix4();hit.object.getMatrixAt(hit.instanceId,instance);world.multiply(instance);}n.applyMatrix3(new T.Matrix3().getNormalMatrix(world)).normalize();}
  return n;
 }
 _spawnPuffs(hit,normal,blood){
  if(!this.particlesEnabled)return;
  const T=this.T,count=blood?18:4;
  for(let i=0;i<count;i++){
   if(this.puffs.length>=this.puffCapacity)this.puffs.shift();
   const spread=new T.Vector3((Math.random()-.5)*(blood?1.35:.8),Math.random()*(blood?1.05:.8), (Math.random()-.5)*(blood?1.35:.8));
   const velocity=spread.addScaledVector(normal,blood?(.45+Math.random()*1.25):(.2+Math.random()*.55));
   const color=new T.Color(blood?(i%4===0?0x8f101b:0xd32635):(hit.object?.material?.color?.getHex?.()||0xb9a88b));
   if(!blood)color.lerp(new T.Color(0xc5b89c),.35);
   this.puffs.push({p:hit.point.clone().addScaledVector(normal,.025),v:velocity,life:blood ? .45+Math.random()*.42 : .22+Math.random()*.18,maxLife:blood ? .87 : .4,color,blood});
  }
 }
 _addSurfaceDecal(hit,normal,blood){
  const T=this.T,mesh=blood?this.bloodMesh:this.mesh,capacity=blood?this.bloodCapacity:this.capacity,items=blood?this.bloodItems:this.items;
  let slot;
  if(items.length>=capacity){slot=items.shift().slot;}
  else{const used=new Set(items.map(item=>item.slot));slot=0;while(used.has(slot))slot++;}
  this.dummy.position.copy(hit.point).addScaledVector(normal,blood?.018:.014);
  this.dummy.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),normal);this.dummy.rotateZ(Math.random()*Math.PI);
  const scale=blood?.72+Math.random()*.8:.85+Math.random()*.45;this.dummy.scale.set(scale,scale,1);this.dummy.updateMatrix();
  mesh.setMatrixAt(slot,this.dummy.matrix);mesh.setColorAt(slot,new T.Color(1,1,1));
  items.push({slot,life:blood?32:22,maxLife:blood?32:22});
  mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
 }
 add(hit,{blood=false}={}){
  if(!hit?.point||!hit.object)return;
  const normal=this.impactNormal(hit);
  let movingCharacter=false;
  if(blood){let node=hit.object;while(node){if(node.userData?.isEnemy){movingCharacter=true;break;}node=node.parent;}}
  // Не оставляем декаль в воздухе на месте попадания по движущемуся NPC:
  // частицы разлетаются, а небольшие пятна появляются там, где они оседают.
  if(!movingCharacter)this._addSurfaceDecal(hit,normal,blood);
  this._spawnPuffs(hit,normal,blood);
  this.syncPuffs();
 }
 _hide(mesh,slot){
  this.dummy.position.set(0,0,0);this.dummy.quaternion.identity();this.dummy.scale.set(0,0,0);this.dummy.updateMatrix();
  mesh.setMatrixAt(slot,this.dummy.matrix);mesh.setColorAt(slot,new this.T.Color(0,0,0));
 }
 syncPuffs(){
  const attr=this.puffGeometry.attributes.position,colors=this.puffGeometry.attributes.color;
  for(let i=0;i<this.puffCapacity;i++){
   const p=this.puffs[i];
   if(p){attr.setXYZ(i,p.p.x,p.p.y,p.p.z);const fade=Math.max(0,p.life/p.maxLife);colors.setXYZ(i,p.color.r*fade,p.color.g*fade,p.color.b*fade);}
   else{attr.setXYZ(i,-1000,-1000,-1000);colors.setXYZ(i,0,0,0);}
  }
  attr.needsUpdate=true;colors.needsUpdate=true;this.puffGeometry.setDrawRange(0,this.puffs.length);
 }
 setParticlesEnabled(value){this.particlesEnabled=!!value;if(!this.particlesEnabled){this.puffs.length=0;this.puffMaterial.opacity=0;this.syncPuffs();}}
 clear(){
  for(const item of this.items)this._hide(this.mesh,item.slot);
  for(const item of this.bloodItems)this._hide(this.bloodMesh,item.slot);
  this.items.length=0;this.bloodItems.length=0;this.puffs.length=0;this.puffMaterial.opacity=0;
  this.mesh.instanceMatrix.needsUpdate=true;this.mesh.instanceColor.needsUpdate=true;
  this.bloodMesh.instanceMatrix.needsUpdate=true;this.bloodMesh.instanceColor.needsUpdate=true;this.syncPuffs();
 }
 _updateItems(items,mesh,dt){
  for(let i=items.length-1;i>=0;i--){
   const item=items[i];item.life-=dt;
   if(item.life<=0){this._hide(mesh,item.slot);items.splice(i,1);}
   else if(item.life<4){const v=item.life/4;mesh.setColorAt(item.slot,new this.T.Color(v,v,v));}
  }
  mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
 }
 update(dt){
  this._updateItems(this.items,this.mesh,dt);this._updateItems(this.bloodItems,this.bloodMesh,dt);
  if(this.particlesEnabled){
   for(let i=this.puffs.length-1;i>=0;i--){
    const p=this.puffs[i];p.life-=dt;p.v.y-=(p.blood?4.2:2.4)*dt;
    // Keep blood droplets moving under gravity; debris uses a softer fall.
    p.p.addScaledVector(p.v,dt);
    if(p.p.y<.035){
     p.p.y=.035;
     if(p.blood&&!p.grounded&&Math.random()<.32){this._addSurfaceDecal({point:p.p},new this.T.Vector3(0,1,0),true);p.grounded=true;}
     p.v.y=Math.max(0,p.v.y)*-.18;p.v.x*=.62;p.v.z*=.62;
    }
    if(p.life<=0)this.puffs.splice(i,1);
   }
   this.syncPuffs();this.puffMaterial.opacity=this.puffs.length?.78:0;
  }
 }
 dispose(){
  this.scene.remove(this.mesh);this.scene.remove(this.bloodMesh);this.scene.remove(this.puffPoints);
  this.geometry.dispose();this.material.dispose();this.texture.dispose();this.bloodGeometry.dispose();this.bloodMaterial.dispose();this.bloodTexture.dispose();this.puffGeometry.dispose();this.puffMaterial.dispose();
  this.items.length=0;this.bloodItems.length=0;this.puffs.length=0;
 }
}
