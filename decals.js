// Пулы следов и частиц: без создания Mesh/Texture на каждый выстрел.
export class DecalPool{
 constructor(T,scene,{camera=null,capacity=36,puffCapacity=96,bloodCapacity=28}={}){
  this.T=T;this.scene=scene;this.camera=camera;this._cameraQuat=new T.Quaternion();this.capacity=capacity;this.items=[];this.puffs=[];this.puffCapacity=puffCapacity;this.particlesEnabled=true;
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
  const bg=bc.createRadialGradient(64,64,2,64,64,58);bg.addColorStop(0,"rgba(235,24,45,.98)");bg.addColorStop(.35,"rgba(218,20,42,.94)");bg.addColorStop(.72,"rgba(164,12,30,.72)");bg.addColorStop(1,"rgba(100,4,16,0)");
  bc.fillStyle=bg;bc.beginPath();
  for(let i=0;i<18;i++){const a=i*Math.PI*2/18,r=43+(i%4)*4,x=64+Math.cos(a)*r,y=64+Math.sin(a)*r;if(i===0)bc.moveTo(x,y);else bc.lineTo(x,y);}bc.closePath();bc.fill();
  for(let i=0;i<17;i++){const a=i*2.399,r=8+(i%5)*9;bc.beginPath();bc.arc(64+Math.cos(a)*r,64+Math.sin(a)*r,2+i%3,0,Math.PI*2);bc.fill();}
  this.bloodTexture=new T.CanvasTexture(bloodCanvas);this.bloodTexture.colorSpace=T.SRGBColorSpace;
  this.bloodGeometry=new T.PlaneGeometry(.34,.34);
  this.bloodMaterial=new T.MeshBasicMaterial({map:this.bloodTexture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,side:T.DoubleSide,toneMapped:false});
  this.bloodMesh=new T.InstancedMesh(this.bloodGeometry,this.bloodMaterial,bloodCapacity);this.bloodMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);this.bloodMesh.userData.noHit=true;this.bloodMesh.frustumCulled=false;
  for(let i=0;i<bloodCapacity;i++){this.dummy.scale.set(0,0,0);this.dummy.updateMatrix();this.bloodMesh.setMatrixAt(i,this.dummy.matrix);this.bloodMesh.setColorAt(i,new T.Color(0,0,0));}
  this.bloodMesh.instanceMatrix.needsUpdate=true;this.bloodMesh.instanceColor.needsUpdate=true;scene.add(this.bloodMesh);
  // Instanced liquid droplets read as spray instead of tiny flat red pixels.
  this.puffGeometry=new T.SphereGeometry(1,12,9);
  // Soft volumetric-looking dust cards, separate from solid blood droplets.
  const dustCanvas=document.createElement("canvas");dustCanvas.width=dustCanvas.height=64;const dc=dustCanvas.getContext("2d");
  const dg=dc.createRadialGradient(32,32,1,32,32,31);dg.addColorStop(0,"rgba(255,255,255,.78)");dg.addColorStop(.24,"rgba(255,255,255,.62)");dg.addColorStop(.62,"rgba(255,255,255,.25)");dg.addColorStop(1,"rgba(255,255,255,0)");
  dc.fillStyle=dg;dc.fillRect(0,0,64,64);
  this.dustTexture=new T.CanvasTexture(dustCanvas);this.dustTexture.colorSpace=T.SRGBColorSpace;
  this.dustGeometry=new T.PlaneGeometry(1,1);
  this.dustMaterial=new T.MeshBasicMaterial({map:this.dustTexture,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false});
  this.dustMesh=new T.InstancedMesh(this.dustGeometry,this.dustMaterial,puffCapacity);this.dustMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);this.dustMesh.userData.noHit=true;this.dustMesh.frustumCulled=false;
  for(let i=0;i<puffCapacity;i++){this.dummy.scale.set(0,0,0);this.dummy.updateMatrix();this.dustMesh.setMatrixAt(i,this.dummy.matrix);this.dustMesh.setColorAt(i,new T.Color(0,0,0));}
  this.dustMesh.instanceMatrix.needsUpdate=true;this.dustMesh.instanceColor.needsUpdate=true;scene.add(this.dustMesh);
  this.puffMaterial=new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,toneMapped:false});
  this.puffMesh=new T.InstancedMesh(this.puffGeometry,this.puffMaterial,puffCapacity);this.puffMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);this.puffMesh.userData.noHit=true;this.puffMesh.frustumCulled=false;
  for(let i=0;i<puffCapacity;i++){this.dummy.scale.set(0,0,0);this.dummy.updateMatrix();this.puffMesh.setMatrixAt(i,this.dummy.matrix);this.puffMesh.setColorAt(i,new T.Color(0,0,0));}
  this.puffMesh.instanceMatrix.needsUpdate=true;this.puffMesh.instanceColor.needsUpdate=true;this.dustMesh.instanceMatrix.needsUpdate=true;this.dustMesh.instanceColor.needsUpdate=true;scene.add(this.puffMesh);
  // Small angular surface fragments: one shared instanced pool, no per-shot mesh allocation.
  this.shardCapacity=72;this.shards=[];
  this.shardGeometries={stone:new T.TetrahedronGeometry(1,0),wood:new T.BoxGeometry(1,.12,.2),metal:new T.BoxGeometry(1,.055,.24)};
  this.shardMaterial=new T.MeshBasicMaterial({color:0xffffff,vertexColors:true,toneMapped:false});
  this.shardMeshes={};
  for(const kind of ["stone","wood","metal"]){
   const mesh=new T.InstancedMesh(this.shardGeometries[kind],this.shardMaterial,this.shardCapacity);
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.userData.noHit=true;mesh.frustumCulled=false;
   for(let i=0;i<this.shardCapacity;i++){this.dummy.scale.set(0,0,0);this.dummy.updateMatrix();mesh.setMatrixAt(i,this.dummy.matrix);mesh.setColorAt(i,new T.Color(0,0,0));}
   mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;scene.add(mesh);this.shardMeshes[kind]=mesh;
  }
 }
 impactNormal(hit){
  const T=this.T,n=hit.face?.normal?.clone()||new T.Vector3(0,1,0);
  if(hit.object?.matrixWorld){const world=hit.object.matrixWorld.clone();if(hit.object.isInstancedMesh&&Number.isInteger(hit.instanceId)){const instance=new T.Matrix4();hit.object.getMatrixAt(hit.instanceId,instance);world.multiply(instance);}n.applyMatrix3(new T.Matrix3().getNormalMatrix(world)).normalize();}
  return n;
 }
 _surfaceProfile(hit){
  let material=hit.object?.material;
  if(Array.isArray(material))material=material[hit.face?.materialIndex||0]||material[0];
  // Walk up the scene graph: ray hits can land on child meshes while the
  // material classification lives on a parent/batched object.
  let objectKind="";
  for(let node=hit.object;node;node=node.parent){
   const candidate=node.userData?.impactKind;
   if(candidate&&candidate!=="generic"){objectKind=candidate;break;}
  }
  const kind=objectKind||material?.userData?.impactKind||material?.name||"";
  const key=String(kind).toLowerCase();
  if(key.includes("brick"))return {kind:"brick",dust:[0xd94b32,0xf06a45,0xb93628,0xff8a5c],chip:0xa84631,count:9,speed:2.35,gravity:10.4,drag:.98,life:[.65,1.2],size:[.045,.115]};
  if(key.includes("wood")||key.includes("plank")||key.includes("crate"))return {kind:"wood",dust:[0xdca85e,0xf3cc83,0xb9823e,0xffdfa0],chip:0xc18a4b,count:8,speed:3.35,gravity:6.8,drag:.994,life:[.8,1.45],size:[.04,.105]};
  if(key.includes("metal"))return {kind:"metal",dust:[0xdce8e8,0xf4ffff,0xaebfc2],chip:0xc4d0cf,count:5,speed:3.2,gravity:12.5,drag:.972,life:[.2,.46],size:[.018,.04]};
  if(key.includes("stone")||key.includes("concrete")||key.includes("plaster")||key.includes("paving")||key.includes("curb"))return {kind:"stone",dust:[0xfaf8ef,0xe9e6dc,0xd6d3c9,0xffffff],chip:0xd0cdc2,count:10,speed:2.05,gravity:9.8,drag:.98,life:[.62,1.08],size:[.04,.105]};
  const c=material?.color;
  if(c){
   const color=c.clone();const hsl={};color.getHSL(hsl);
   if(hsl.h<.095&&hsl.s>.2)return {kind:"brick",dust:[0x9d5540,0xb66b4d,0x79402f],chip:0x9b5038,count:7,speed:2,gravity:9.2,drag:.985,life:[.65,1.1],size:[.04,.09]};
   const hex=color.getHex();
   const tint=new this.T.Color(hex).multiplyScalar(1.18);
   return {kind:"generic",dust:[tint.getHex(),color.clone().multiplyScalar(.92).getHex(),color.clone().multiplyScalar(1.35).getHex()],chip:color.getHex(),count:5,speed:2.2,gravity:9.8,drag:.986,life:[.5,.9],size:[.03,.075]};
  }
  return {kind:"stone",dust:[0xc9c6ba,0xe0ddd2,0xaaa99f],chip:0xb8b5aa,count:6,speed:2,gravity:9.8,drag:.985,life:[.55,.95],size:[.035,.08]};
 }
 _spawnDebris(hit,normal,profile){
  const T=this.T,base=hit.point.clone().addScaledVector(normal,.035);
  for(let i=0;i<profile.count;i++){
   if(this.shards.length>=this.shardCapacity)this.shards.shift();
   const size=profile.size[0]+Math.random()*(profile.size[1]-profile.size[0]);
   const tangent=new T.Vector3(Math.random()-.5,Math.random()*.7+.12,Math.random()-.5);
   tangent.addScaledVector(normal,.35+Math.random()*.6).normalize();
   const v=tangent.multiplyScalar(profile.speed*(.55+Math.random()*.8));
   if(profile.kind==="wood")v.y+=.35+Math.random()*.65;
   const life=profile.life[0]+Math.random()*(profile.life[1]-profile.life[0]);
   const elongated=profile.kind==="wood",metalChip=profile.kind==="metal";
   const scale=elongated?new T.Vector3(size*3.6,size*.24,size*.38):metalChip?new T.Vector3(size*2.8,size*.18,size*.42):new T.Vector3(size,size*.72,size*.82);
   this.shards.push({kind:profile.kind==="brick"?"stone":profile.kind,p:base.clone().add(new T.Vector3((Math.random()-.5)*.035,(Math.random()-.5)*.035,(Math.random()-.5)*.035)),v,life,maxLife:life,size,scale,spin:new T.Vector3((Math.random()-.5)*(elongated?24:metalChip?18:13),(Math.random()-.5)*(elongated?24:metalChip?18:13),(Math.random()-.5)*(elongated?24:metalChip?18:13)),color:new T.Color(profile.chip).multiplyScalar(.82+Math.random()*.32),gravity:profile.gravity,drag:profile.drag});
  }
 } 
 _spawnPuffs(hit,normal,blood,profile=null){
  
  const T=this.T,count=blood?22:11;
  const tangent=new T.Vector3().crossVectors(normal,new T.Vector3(0,1,0));
  if(tangent.lengthSq()<.01)tangent.set(1,0,0);else tangent.normalize();
  const bitangent=new T.Vector3().crossVectors(normal,tangent).normalize();
  const bloodPalette=[0x8f071d,0xb90d27,0xd71935,0xe51b38,0x9f1025];
  const dustPalette=profile?.dust||[0xc9c6ba,0xe0ddd2,0xaaa99f,0xd1cec4];
  for(let i=0;i<count;i++){
   if(this.puffs.length>=this.puffCapacity){const disposable=this.puffs.findIndex(p=>!p.blood);if(disposable>=0)this.puffs.splice(disposable,1);else this.puffs.shift();}
   const velocity=new T.Vector3().copy(normal).multiplyScalar(blood?1.45+Math.random()*2.25:(profile?.kind==="metal"?1.0+Math.random()*1.1:.35+Math.random()*.78));
   velocity.addScaledVector(tangent,(Math.random()-.5)*(blood?2.7:2.8));
   velocity.addScaledVector(bitangent,(Math.random()-.5)*(blood?2.2:2.5));
   velocity.y+=blood?0.35+Math.random()*1.25:(profile?.kind==="wood"?.3+Math.random()*.75:profile?.kind==="metal"?.05+Math.random()*.2:.18+Math.random()*.62);
   const palette=blood?bloodPalette:dustPalette;
   const color=new T.Color(palette[Math.floor(Math.random()*palette.length)]);
   const life=blood?0.42+Math.random()*.42:(profile?.life?.[0]||.5)+Math.random()*((profile?.life?.[1]||.9)-(profile?.life?.[0]||.5));
   this.puffs.push({p:hit.point.clone().addScaledVector(normal,blood?0.025:0.022),v:velocity,life,maxLife:life,color,blood,kind:blood?"blood":"dust",rotation:Math.random()*Math.PI*2,radius:blood?0.014+Math.random()*.018:0.035+Math.random()*.035,gravity:profile?.gravity||9.8,drag:profile?.drag||.985});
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
  if(!hit?.point||!hit.object?.isMesh||!hit.face||!Number.isFinite(hit.point.x)||!Number.isFinite(hit.point.y)||!Number.isFinite(hit.point.z))return false;
  let node=hit.object;
  while(node){
   if(!node.visible||node.userData?.noHit||node.userData?.noImpact)return false;
   node=node.parent;
  }
  const normal=this.impactNormal(hit);
  if(!Number.isFinite(normal.x)||!Number.isFinite(normal.y)||!Number.isFinite(normal.z)||normal.lengthSq()<.5)return false;
  let movingCharacter=false;
  if(blood){let node=hit.object;while(node){if(node.userData?.isEnemy){movingCharacter=true;break;}node=node.parent;}}
  // Не оставляем декаль в воздухе на месте попадания по движущемуся NPC:
  // частицы разлетаются, а небольшие пятна появляются там, где они оседают.
  // Colored material particles replace the old universal dark scorch mark on surfaces.
  // Keep surface decals for blood only; otherwise every material reads as a black impact.
  if(blood&&!movingCharacter)this._addSurfaceDecal(hit,normal,true);
  const profile=blood?null:this._surfaceProfile(hit);
  this._spawnPuffs(hit,normal,blood,profile);
  if(!blood)this._spawnDebris(hit,normal,profile);
  this.syncPuffs();
  return true;
 }
 _hide(mesh,slot){
  this.dummy.position.set(0,0,0);this.dummy.quaternion.identity();this.dummy.scale.set(0,0,0);this.dummy.updateMatrix();
  mesh.setMatrixAt(slot,this.dummy.matrix);mesh.setColorAt(slot,new this.T.Color(0,0,0));
 }
 syncPuffs(){
  const T=this.T,up=new T.Vector3(0,1,0);
  for(let i=0;i<this.puffCapacity;i++){
   const p=this.puffs[i];
   if(p){
    const fade=Math.max(0,p.life/p.maxLife),direction=p.v.clone().normalize();
    this.dummy.position.copy(p.p);
    if(p.blood){
     this.dummy.quaternion.setFromUnitVectors(up,direction);
     this.dummy.scale.set(p.radius*.62,p.radius*(2.4+Math.min(1.8,p.v.length()*.22)),p.radius*.62);
     this.dummy.updateMatrix();this.puffMesh.setMatrixAt(i,this.dummy.matrix);
     this.puffMesh.setColorAt(i,p.color.clone().multiplyScalar(.84+.16*fade));
     this.dummy.scale.set(0,0,0);this.dummy.updateMatrix();this.dustMesh.setMatrixAt(i,this.dummy.matrix);this.dustMesh.setColorAt(i,new T.Color(0,0,0));
    }else{
     if(this.camera)this.camera.getWorldQuaternion(this._cameraQuat);else this._cameraQuat.identity();
     this.dummy.quaternion.copy(this._cameraQuat);
     this.dummy.rotateZ(p.rotation);
     const spread=0.8+(1-fade)*1.35;
     this.dummy.scale.set(p.radius*5.2*spread,p.radius*3.9*spread,1);
     this.dummy.updateMatrix();this.dustMesh.setMatrixAt(i,this.dummy.matrix);
     this.dustMesh.setColorAt(i,p.color.clone().multiplyScalar(Math.max(.08,fade)));
     this.dummy.scale.set(0,0,0);this.dummy.updateMatrix();this.puffMesh.setMatrixAt(i,this.dummy.matrix);this.puffMesh.setColorAt(i,new T.Color(0,0,0));
    }
   }else{
    this.dummy.position.set(0,0,0);this.dummy.quaternion.identity();this.dummy.scale.set(0,0,0);this.dummy.updateMatrix();
    this.puffMesh.setMatrixAt(i,this.dummy.matrix);this.puffMesh.setColorAt(i,new T.Color(0,0,0));
    this.dustMesh.setMatrixAt(i,this.dummy.matrix);this.dustMesh.setColorAt(i,new T.Color(0,0,0));
   }
  }
  this.puffMesh.instanceMatrix.needsUpdate=true;this.puffMesh.instanceColor.needsUpdate=true;
  this.dustMesh.instanceMatrix.needsUpdate=true;this.dustMesh.instanceColor.needsUpdate=true;
  const shardSlots={stone:[],wood:[],metal:[]};
  for(const shard of this.shards){const kind=shard.kind==="wood"||shard.kind==="metal"?shard.kind:"stone";shardSlots[kind].push(shard);}
  for(const kind of ["stone","wood","metal"]){
   const mesh=this.shardMeshes[kind],items=shardSlots[kind];
   for(let i=0;i<this.shardCapacity;i++){
    const p=items[i];
    if(p){
     this.dummy.position.copy(p.p);this.dummy.rotation.set(p.rotationX||0,p.rotationY||0,p.rotationZ||0);
     this.dummy.scale.copy(p.scale).multiplyScalar(Math.max(.08,p.life/p.maxLife));this.dummy.updateMatrix();
     mesh.setMatrixAt(i,this.dummy.matrix);mesh.setColorAt(i,p.color.clone().multiplyScalar(.82+.18*Math.max(0,p.life/p.maxLife)));
    }else{this.dummy.position.set(0,0,0);this.dummy.quaternion.identity();this.dummy.scale.set(0,0,0);this.dummy.updateMatrix();mesh.setMatrixAt(i,this.dummy.matrix);mesh.setColorAt(i,new T.Color(0,0,0));}
   }
   mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
  }
 }
 setParticlesEnabled(value){this.particlesEnabled=true;}
 clear(){
  for(const item of this.items)this._hide(this.mesh,item.slot);
  for(const item of this.bloodItems)this._hide(this.bloodMesh,item.slot);
  this.items.length=0;this.bloodItems.length=0;this.puffs.length=0;this.shards.length=0;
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
  {
   for(let i=this.puffs.length-1;i>=0;i--){
    const p=this.puffs[i];p.life-=dt;p.v.y-=p.blood?4.2*dt:(p.gravity||9.8)*dt;
    // Keep blood droplets moving under gravity; debris uses a softer fall.
    p.p.addScaledVector(p.v,dt);
    if(!p.blood)p.v.multiplyScalar(Math.pow(p.drag||.985,dt*60));
    if(p.p.y<.035){
     p.p.y=.035;
     if(p.blood&&!p.grounded&&Math.random()<.32){this._addSurfaceDecal({point:p.p},new this.T.Vector3(0,1,0),true);p.grounded=true;}
     p.v.y=Math.max(0,p.v.y)*-.18;p.v.x*=.62;p.v.z*=.62;
    }
    if(p.life<=0)this.puffs.splice(i,1);
   }
   for(let i=this.shards.length-1;i>=0;i--){
    const p=this.shards[i];p.life-=dt;p.v.y-=p.gravity*dt;p.v.multiplyScalar(Math.pow(p.drag,dt*60));p.p.addScaledVector(p.v,dt);
    p.rotationX=(p.rotationX||0)+p.spin.x*dt;p.rotationY=(p.rotationY||0)+p.spin.y*dt;p.rotationZ=(p.rotationZ||0)+p.spin.z*dt;
    if(p.p.y<.035){p.p.y=.035;p.v.y=Math.abs(p.v.y)*.16;p.v.x*=.48;p.v.z*=.48;p.spin.multiplyScalar(.45);}
    if(p.life<=0)this.shards.splice(i,1);
   }
   this.syncPuffs();
  }
 }
 dispose(){
  this.scene.remove(this.mesh);this.scene.remove(this.bloodMesh);this.scene.remove(this.puffMesh);this.scene.remove(this.dustMesh);for(const mesh of Object.values(this.shardMeshes))this.scene.remove(mesh);
  this.geometry.dispose();this.material.dispose();this.texture.dispose();this.bloodGeometry.dispose();this.bloodMaterial.dispose();this.bloodTexture.dispose();this.puffGeometry.dispose();this.puffMaterial.dispose();this.dustGeometry.dispose();this.dustMaterial.dispose();this.dustTexture.dispose();for(const geometry of Object.values(this.shardGeometries))geometry.dispose();this.shardMaterial.dispose();
  this.items.length=0;this.bloodItems.length=0;this.puffs.length=0;
 }
}
