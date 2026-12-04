// Пул следов попаданий и единая система коротких пылевых частиц.
export class DecalPool{
 constructor(T,scene,{capacity=36,puffCapacity=96}={}){
  this.T=T;this.scene=scene;this.capacity=capacity;this.items=[];this.puffs=[];this.puffCapacity=puffCapacity;this.particlesEnabled=true;
  const canvas=document.createElement("canvas");canvas.width=canvas.height=128;const c=canvas.getContext("2d");
  const g=c.createRadialGradient(64,64,4,64,64,42);g.addColorStop(0,"rgba(15,13,11,.92)");g.addColorStop(.42,"rgba(35,28,23,.78)");g.addColorStop(1,"rgba(30,25,20,0)");
  c.fillStyle=g;c.beginPath();c.arc(64,64,42,0,Math.PI*2);c.fill();
  c.strokeStyle="rgba(105,91,73,.7)";c.lineWidth=1.5;
  for(let i=0;i<9;i++){const a=i*Math.PI*2/9,inner=29+(i%3)*4,outer=47+(i%2)*7;c.beginPath();c.moveTo(64+Math.cos(a)*inner,64+Math.sin(a)*inner);c.lineTo(64+Math.cos(a+.08)*outer,64+Math.sin(a+.08)*outer);c.stroke();}
  this.texture=new T.CanvasTexture(canvas);this.texture.colorSpace=T.SRGBColorSpace;
  this.geometry=new T.PlaneGeometry(.19,.19);
  this.baseMaterial=new T.MeshBasicMaterial({map:this.texture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,side:T.DoubleSide});
  const positions=new Float32Array(puffCapacity*3),colors=new Float32Array(puffCapacity*3);this.puffGeometry=new T.BufferGeometry();this.puffGeometry.setAttribute("position",new T.BufferAttribute(positions,3));this.puffGeometry.setAttribute("color",new T.BufferAttribute(colors,3));this.puffGeometry.setDrawRange(0,0);
  this.puffMaterial=new T.PointsMaterial({color:0xffffff,vertexColors:true,size:.055,transparent:true,opacity:.42,depthWrite:false,sizeAttenuation:true});
  this.puffPoints=new T.Points(this.puffGeometry,this.puffMaterial);this.puffPoints.userData.noHit=true;scene.add(this.puffPoints);
 }
 add(hit,{blood=false}={}){
  const T=this.T,normal=hit.face?.normal?.clone()||new T.Vector3(0,1,0);
  if(hit.object?.matrixWorld){let world=hit.object.matrixWorld.clone();if(hit.object.isInstancedMesh&&Number.isInteger(hit.instanceId)){const instance=new T.Matrix4();hit.object.getMatrixAt(hit.instanceId,instance);world.multiply(instance);}normal.applyMatrix3(new T.Matrix3().getNormalMatrix(world)).normalize();}
  if(!blood){const mesh=new T.Mesh(this.geometry,this.baseMaterial.clone());mesh.position.copy(hit.point).addScaledVector(normal,.014);mesh.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),normal);mesh.rotateZ(Math.random()*Math.PI);mesh.userData.life=22;mesh.userData.maxLife=22;mesh.userData.noHit=true;this.scene.add(mesh);this.items.push(mesh);if(this.items.length>this.capacity)this.removeDecal(this.items.shift());}
  if(this.particlesEnabled)for(let i=0;i<4;i++){
   if(this.puffs.length>=this.puffCapacity)this.puffs.shift();
   const tangent=new T.Vector3(Math.random()-.5,Math.random()*.8+.15,Math.random()-.5).normalize();
   const color=new T.Color(blood?0x9b3025:(hit.object?.material?.color?.getHex?.()||0xb9a88b));if(!blood)color.lerp(new T.Color(0xc5b89c),.35);this.puffs.push({p:hit.point.clone().addScaledVector(normal,.025),v:tangent.multiplyScalar(.35+Math.random()*.8).addScaledVector(normal,.35),life:.22+Math.random()*.18,color});
  }
  this.syncPuffs();
 }
 removeDecal(m){this.scene.remove(m);m.material.dispose();}
 clear(){for(const m of this.items)this.removeDecal(m);this.items.length=0;this.puffs.length=0;this.puffMaterial.opacity=0;this.syncPuffs();}
 syncPuffs(){
  const attr=this.puffGeometry.attributes.position;
  const colors=this.puffGeometry.attributes.color;for(let i=0;i<this.puffCapacity;i++){const p=this.puffs[i];if(p){attr.setXYZ(i,p.p.x,p.p.y,p.p.z);colors.setXYZ(i,p.color.r,p.color.g,p.color.b);}else{attr.setXYZ(i,-1000,-1000,-1000);colors.setXYZ(i,0,0,0);}}
  attr.needsUpdate=true;colors.needsUpdate=true;this.puffGeometry.setDrawRange(0,this.puffs.length);
 }
 setParticlesEnabled(value){this.particlesEnabled=!!value;if(!this.particlesEnabled){this.puffs.length=0;this.puffMaterial.opacity=0;this.syncPuffs();}}
 update(dt){
  for(let i=this.items.length-1;i>=0;i--){const m=this.items[i];m.userData.life-=dt;if(m.userData.life<3)m.material.opacity=Math.max(0,m.userData.life/3);if(m.userData.life<=0){this.removeDecal(m);this.items.splice(i,1);}}
  if(this.particlesEnabled){for(let i=this.puffs.length-1;i>=0;i--){const p=this.puffs[i];p.life-=dt;p.v.y-=2.4*dt;p.p.addScaledVector(p.v,dt);if(p.life<=0)this.puffs.splice(i,1);}this.syncPuffs();this.puffMaterial.opacity=this.puffs.length ? 0.42 : 0;}
 }
 dispose(){for(const m of this.items)this.removeDecal(m);this.items.length=0;this.scene.remove(this.puffPoints);this.puffGeometry.dispose();this.puffMaterial.dispose();this.geometry.dispose();this.baseMaterial.dispose();this.texture.dispose();}
}