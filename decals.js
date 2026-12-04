// Один InstancedMesh для всех следов и один Points-буфер для частиц.
export class DecalPool{
 constructor(T,scene,{capacity=36,puffCapacity=96}={}){
  this.T=T;this.scene=scene;this.capacity=capacity;this.items=[];this.puffs=[];this.puffCapacity=puffCapacity;this.particlesEnabled=true;
  const canvas=document.createElement("canvas");canvas.width=canvas.height=128;const c=canvas.getContext("2d");
  const gradient=c.createRadialGradient(64,64,4,64,64,42);gradient.addColorStop(0,"rgba(15,13,11,.92)");gradient.addColorStop(.42,"rgba(35,28,23,.78)");gradient.addColorStop(1,"rgba(30,25,20,0)");
  c.fillStyle=gradient;c.beginPath();c.arc(64,64,42,0,Math.PI*2);c.fill();c.strokeStyle="rgba(105,91,73,.7)";c.lineWidth=1.5;
  for(let i=0;i<9;i++){const a=i*Math.PI*2/9,inner=29+(i%3)*4,outer=47+(i%2)*7;c.beginPath();c.moveTo(64+Math.cos(a)*inner,64+Math.sin(a)*inner);c.lineTo(64+Math.cos(a+.08)*outer,64+Math.sin(a+.08)*outer);c.stroke();}
  this.texture=new T.CanvasTexture(canvas);this.texture.colorSpace=T.SRGBColorSpace;
  this.geometry=new T.PlaneGeometry(.19,.19);
  this.material=new T.MeshBasicMaterial({map:this.texture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,side:T.DoubleSide});
  this.mesh=new T.InstancedMesh(this.geometry,this.material,capacity);this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);this.mesh.userData.noHit=true;this.mesh.frustumCulled=false;
  this.dummy=new T.Object3D();for(let i=0;i<capacity;i++){this.dummy.scale.set(0,0,0);this.dummy.updateMatrix();this.mesh.setMatrixAt(i,this.dummy.matrix);this.mesh.setColorAt(i,new T.Color(0,0,0));}
  this.mesh.instanceMatrix.needsUpdate=true;this.mesh.instanceColor.needsUpdate=true;scene.add(this.mesh);
  const positions=new Float32Array(puffCapacity*3),colors=new Float32Array(puffCapacity*3);this.puffGeometry=new T.BufferGeometry();this.puffGeometry.setAttribute("position",new T.BufferAttribute(positions,3));this.puffGeometry.setAttribute("color",new T.BufferAttribute(colors,3));this.puffGeometry.setDrawRange(0,0);
  this.puffMaterial=new T.PointsMaterial({color:0xffffff,vertexColors:true,size:.055,transparent:true,opacity:0,depthWrite:false,sizeAttenuation:true});
  this.puffPoints=new T.Points(this.puffGeometry,this.puffMaterial);this.puffPoints.userData.noHit=true;scene.add(this.puffPoints);
 }
 impactNormal(hit){
  const T=this.T,n=hit.face?.normal?.clone()||new T.Vector3(0,1,0);
  if(hit.object?.matrixWorld){const world=hit.object.matrixWorld.clone();if(hit.object.isInstancedMesh&&Number.isInteger(hit.instanceId)){const instance=new T.Matrix4();hit.object.getMatrixAt(hit.instanceId,instance);world.multiply(instance);}n.applyMatrix3(new T.Matrix3().getNormalMatrix(world)).normalize();}
  return n;
 }
 add(hit,{blood=false}={}){
  const T=this.T,normal=this.impactNormal(hit);
  if(!blood){
   let slot;if(this.items.length>=this.capacity)slot=this.items.shift().slot;else{const used=new Set(this.items.map(item=>item.slot));slot=0;while(used.has(slot))slot++;}
   this.dummy.position.copy(hit.point).addScaledVector(normal,.014);this.dummy.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),normal);this.dummy.rotateZ(Math.random()*Math.PI);this.dummy.scale.set(1,1,1);this.dummy.updateMatrix();
   this.mesh.setMatrixAt(slot,this.dummy.matrix);this.mesh.setColorAt(slot,new T.Color(1,1,1));this.items.push({slot,life:22});
   this.mesh.instanceMatrix.needsUpdate=true;this.mesh.instanceColor.needsUpdate=true;
  }
  if(this.particlesEnabled)for(let i=0;i<4;i++){
   if(this.puffs.length>=this.puffCapacity)this.puffs.shift();
   const tangent=new T.Vector3(Math.random()-.5,Math.random()*.8+.15,Math.random()-.5).normalize();
   const color=new T.Color(blood?0x9b3025:(hit.object?.material?.color?.getHex?.()||0xb9a88b));if(!blood)color.lerp(new T.Color(0xc5b89c),.35);
   this.puffs.push({p:hit.point.clone().addScaledVector(normal,.025),v:tangent.multiplyScalar(.35+Math.random()*.8).addScaledVector(normal,.35),life:.22+Math.random()*.18,color});
  }
  this.syncPuffs();
 }
 hideSlot(slot){this.dummy.position.set(0,0,0);this.dummy.quaternion.identity();this.dummy.scale.set(0,0,0);this.dummy.updateMatrix();this.mesh.setMatrixAt(slot,this.dummy.matrix);this.mesh.setColorAt(slot,new this.T.Color(0,0,0));}
 syncPuffs(){
  const attr=this.puffGeometry.attributes.position,colors=this.puffGeometry.attributes.color;
  for(let i=0;i<this.puffCapacity;i++){const p=this.puffs[i];if(p){attr.setXYZ(i,p.p.x,p.p.y,p.p.z);colors.setXYZ(i,p.color.r,p.color.g,p.color.b);}else{attr.setXYZ(i,-1000,-1000,-1000);colors.setXYZ(i,0,0,0);}}
  attr.needsUpdate=true;colors.needsUpdate=true;this.puffGeometry.setDrawRange(0,this.puffs.length);
 }
 setParticlesEnabled(value){this.particlesEnabled=!!value;if(!this.particlesEnabled){this.puffs.length=0;this.puffMaterial.opacity=0;this.syncPuffs();}}
 clear(){
  for(const item of this.items)this.hideSlot(item.slot);this.items.length=0;this.puffs.length=0;this.puffMaterial.opacity=0;
  this.mesh.instanceMatrix.needsUpdate=true;this.mesh.instanceColor.needsUpdate=true;this.syncPuffs();
 }
 update(dt){
  for(let i=this.items.length-1;i>=0;i--){
   const item=this.items[i];item.life-=dt;
   if(item.life<=0){this.hideSlot(item.slot);this.items.splice(i,1);}
   else if(item.life<3){const v=item.life/3;this.mesh.setColorAt(item.slot,new this.T.Color(v,v,v));}
  }
  this.mesh.instanceMatrix.needsUpdate=true;this.mesh.instanceColor.needsUpdate=true;
  if(this.particlesEnabled){for(let i=this.puffs.length-1;i>=0;i--){const p=this.puffs[i];p.life-=dt;p.v.y-=2.4*dt;p.p.addScaledVector(p.v,dt);if(p.life<=0)this.puffs.splice(i,1);}this.syncPuffs();this.puffMaterial.opacity=this.puffs.length ? 0.42 : 0;}
 }
 dispose(){this.scene.remove(this.mesh);this.scene.remove(this.puffPoints);this.geometry.dispose();this.material.dispose();this.texture.dispose();this.puffGeometry.dispose();this.puffMaterial.dispose();this.items.length=0;this.puffs.length=0;}
}