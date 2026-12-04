// Декор двора: повторно используемые инстансы и один общий световой буфер.
export function createWorldArt(T,scene,materials,{applyWear}={}){
 const made=[];
 const add=o=>{o.userData.noHit=true;scene.add(o);made.push(o);return o;};
 const lamps=[[-9,-2,5.5],[10,-7,5.5],[-17,17,5.5],[18,7,5.5],[1.8,3,3.2],[1.8,-1,3.2],[1.8,-5,3.2],[1.8,-9,3.2],[1.8,-13,3.2]];
 const poleGeo=new T.CylinderGeometry(.045,.075,1,7),armGeo=new T.BoxGeometry(.72,.07,.08),headGeo=new T.BoxGeometry(.28,.16,.25);[poleGeo,armGeo,headGeo].forEach(g=>applyWear?.({isMesh:true,geometry:g}));
 const poles=new T.InstancedMesh(poleGeo,materials.metal,lamps.length),arms=new T.InstancedMesh(armGeo,materials.dark,lamps.length),heads=new T.InstancedMesh(headGeo,materials.lamp,lamps.length),dummy=new T.Object3D();
 lamps.forEach(([x,z,h],i)=>{
  dummy.position.set(x,h/2,z);dummy.scale.set(1,h,1);dummy.updateMatrix();poles.setMatrixAt(i,dummy.matrix);
  dummy.position.set(x+.32,h-.22,z);dummy.scale.set(1,1,1);dummy.updateMatrix();arms.setMatrixAt(i,dummy.matrix);
  dummy.position.set(x+.62,h-.32,z);dummy.updateMatrix();heads.setMatrixAt(i,dummy.matrix);
 });
 for(const m of [poles,arms,heads]){m.userData.noHit=true;add(m);}
 const glowPositions=[],poolMatrices=[],coneMatrices=[];
 for(const [x,z,h] of lamps){
  glowPositions.push(x+.62,h-.32,z);
  dummy.position.set(x+.62,.034,z);dummy.rotation.set(-Math.PI/2,0,0);dummy.scale.set(2.1,1.35,1);dummy.updateMatrix();poolMatrices.push(dummy.matrix.clone());
  dummy.position.set(x+.62,h-1.9,z);dummy.rotation.set(Math.PI,0,0);dummy.scale.set(1,3.2,1);dummy.updateMatrix();coneMatrices.push(dummy.matrix.clone());
 }
 const glowGeo=new T.BufferGeometry();glowGeo.setAttribute("position",new T.Float32BufferAttribute(glowPositions.flat(),3));
 const glowMat=new T.PointsMaterial({color:0xffbd77,size:25,sizeAttenuation:false,transparent:true,opacity:.17,blending:T.AdditiveBlending,depthWrite:false});
 add(new T.Points(glowGeo,glowMat));
 const poolGeo=new T.CircleGeometry(1,20),poolMat=new T.MeshBasicMaterial({color:0xd18b4d,transparent:true,opacity:.11,depthWrite:false});
 const pools=new T.InstancedMesh(poolGeo,poolMat,lamps.length);poolMatrices.forEach((m,i)=>pools.setMatrixAt(i,m));pools.userData.noHit=true;add(pools);
 const coneGeo=new T.ConeGeometry(1.05,1,12,1,true),coneMat=new T.MeshBasicMaterial({color:0xc68b55,transparent:true,opacity:.035,depthWrite:false,side:T.DoubleSide});
 const cones=new T.InstancedMesh(coneGeo,coneMat,lamps.length);coneMatrices.forEach((m,i)=>cones.setMatrixAt(i,m));cones.userData.noHit=true;add(cones);
 // Бочки, штабели и обломки собраны в два инстанс-меша.
 const rivetGeo=new T.SphereGeometry(.035,5,4),rivetPositions=[];for(const center of [-10,8])for(const dz of [-3,-1,1,3])for(const x of [2.69,5.51])for(const y of [1.1,2.0])rivetPositions.push([x,y,center+dz]);applyWear?.({isMesh:true,geometry:rivetGeo});const rivets=new T.InstancedMesh(rivetGeo,materials.metal,rivetPositions.length);rivetPositions.forEach((p,i)=>{dummy.position.set(...p);dummy.scale.set(1,1,.7);dummy.updateMatrix();rivets.setMatrixAt(i,dummy.matrix);});rivets.userData.noHit=true;add(rivets);
 const barrelGeo=new T.CylinderGeometry(.34,.34,.9,9),barrelPositions=[[-5,.46,8],[-4.2,.46,8.1],[12,.46,-10],[12.8,.46,-10.2],[-12,.46,-4]];
 applyWear?.({isMesh:true,geometry:barrelGeo});const barrels=new T.InstancedMesh(barrelGeo,materials.metal,barrelPositions.length);
 barrelPositions.forEach((p,i)=>{dummy.position.set(...p);dummy.rotation.z=(i%2)*.04;dummy.updateMatrix();barrels.setMatrixAt(i,dummy.matrix);});barrels.userData.noHit=true;add(barrels);
 const crateGeo=new T.BoxGeometry(1,1,1),crates=[[11,.55,4],[11.9,.55,4],[11.45,1.55,4],[-12,.55,8],[-11.1,.55,8],[-11.55,1.55,8]];
 applyWear?.({isMesh:true,geometry:crateGeo});const crateMesh=new T.InstancedMesh(crateGeo,materials.wood,crates.length);
 crates.forEach((p,i)=>{dummy.position.set(...p);dummy.scale.set(.95,1.05,.95);dummy.rotation.y=(i%3)*.17;dummy.updateMatrix();crateMesh.setMatrixAt(i,dummy.matrix);});crateMesh.userData.noHit=true;add(crateMesh);
 // Контактные провода с провисом.
 const wireMat=new T.MeshLambertMaterial({color:0x272d2a});
 const wireGroup=new T.Group();scene.add(wireGroup);made.push(wireGroup);
 const poleZ=[-24,-12,0,12,24];
 for(let i=0;i<poleZ.length-1;i++){
  const a=new T.Vector3(10,5.8,poleZ[i]),b=new T.Vector3(10,5.8,poleZ[i+1]),mid=a.clone().add(b).multiplyScalar(.5);mid.y-=.42;
  const curve=new T.QuadraticBezierCurve3(a,mid,b),wire=new T.Mesh(new T.TubeGeometry(curve,10,.012,4,false),wireMat);wire.userData.noHit=true;wireGroup.add(wire);
 }
 // Пыль/гравий — один Points draw call.
 const gritGeo=new T.BufferGeometry(),pts=[],cols=[];
 for(let i=0;i<220;i++){const x=(Math.random()-.5)*34,z=(Math.random()-.5)*44;pts.push(x,.027,z);const c=new T.Color(i%3?0x514f45:0x777364);cols.push(c.r,c.g,c.b);}
 gritGeo.setAttribute("position",new T.Float32BufferAttribute(pts,3));gritGeo.setAttribute("color",new T.Float32BufferAttribute(cols,3));
 add(new T.Points(gritGeo,new T.PointsMaterial({size:.055,vertexColors:true,transparent:true,opacity:.58})));
 const ashGeo=new T.BufferGeometry(),ashPositions=new Float32Array(54*3);for(let i=0;i<54;i++){ashPositions[i*3]=(Math.random()-.5)*34;ashPositions[i*3+1]=.5+Math.random()*5;ashPositions[i*3+2]=(Math.random()-.5)*42;}ashGeo.setAttribute("position",new T.BufferAttribute(ashPositions,3));const ash=new T.Points(ashGeo,new T.PointsMaterial({color:0xc0b8a5,size:.035,transparent:true,opacity:.3,depthWrite:false}));add(ash);
 // Декали: грязь, ржавчина, афиши, мел и пулевые отметины, максимум 64.
 const decalGeo=new T.PlaneGeometry(1,1),decalMat=new T.MeshBasicMaterial({color:0xffffff,vertexColors:true,transparent:true,opacity:.7,depthWrite:false,side:T.DoubleSide});
 const decalMesh=new T.InstancedMesh(decalGeo,decalMat,64),colors=[0x292923,0x70412e,0x9b8a70,0xc2b99e,0x171b19];
 for(let i=0;i<64;i++){
  const poster=i%8===0,stamp=i%8===1,wall=i<24,baseX=wall?(-16+Math.floor(i/8)*4):((Math.random()-.5)*18),px=stamp?baseX+.14:baseX,py=poster?.72:stamp?.83:wall?.35+(i%4)*.55:.035,pz=wall?-15.285+(stamp?-.012:0):((Math.random()-.5)*36);
  dummy.position.set(px,py,pz);dummy.rotation.set(wall?0:-Math.PI/2,0,wall?0:Math.random()*Math.PI);dummy.scale.set(poster?.55:stamp?.17:.12+Math.random()*.28,poster?.8:stamp?.12:.16+Math.random()*.3,1);dummy.updateMatrix();decalMesh.setMatrixAt(i,dummy.matrix);decalMesh.setColorAt(i,new T.Color(poster?0xc2b99e:stamp?0xa03c28:colors[i%colors.length]));
 }
 decalMesh.userData.noHit=true;decalMesh.instanceMatrix.needsUpdate=true;decalMesh.instanceColor.needsUpdate=true;add(decalMesh);
 const holeGeo=new T.CircleGeometry(.052,8),holeMat=new T.MeshBasicMaterial({color:0x101310,transparent:true,opacity:.88,depthWrite:false,side:T.DoubleSide}),holes=new T.InstancedMesh(holeGeo,holeMat,12);for(let i=0;i<12;i++){dummy.position.set(-14+(i%4)*.22,.42+Math.floor(i/4)*.24,-15.255);dummy.rotation.set(0,0,0);dummy.scale.setScalar(.7+(i%3)*.18);dummy.updateMatrix();holes.setMatrixAt(i,dummy.matrix);}holes.userData.noHit=true;add(holes);
 return {update(dt,time,reduced=false){if(reduced)return;const flicker=1+Math.sin(time*.004)*.045+Math.sin(time*.019)*.022;materials.lamp.emissiveIntensity=1.55*flicker;glowMat.opacity=.17*flicker;const p=ash.geometry.attributes.position;for(let i=0;i<p.count;i++){p.setY(i,.5+((p.getY(i)+dt*.08)%5));p.setX(i,p.getX(i)+Math.sin(time*.0004+i)*dt*.012);}p.needsUpdate=true;},dispose(){for(const o of made){scene.remove(o);o.traverse?.(n=>{if(n.geometry)n.geometry.dispose();});}}};
}
