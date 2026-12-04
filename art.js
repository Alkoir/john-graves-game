// Декоративные элементы двора. Меши сгруппированы, фонари без PointLight.
export function createWorldArt(T,scene,materials,{box,cylinder}={}){
 const made=[];
 const add=o=>{o.userData.noHit=true;scene.add(o);made.push(o);return o;};
 const makeMat=(color,roughness=.85,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const dark=makeMat(0x252923),rust=materials.rust,wireMat=makeMat(0x272d2a,.7,.55);
 const addLamp=(x,z,height=5.5)=>{
  const pole=new T.Mesh(new T.CylinderGeometry(.045,.075,height,7),materials.metal);pole.position.set(x,height/2,z);add(pole);
  const arm=new T.Mesh(new T.BoxGeometry(.72,.07,.08),dark);arm.position.set(x+.32,height-.22,z);add(arm);
  const head=new T.Mesh(new T.BoxGeometry(.28,.16,.25),materials.lamp);head.position.set(x+.62,height-.32,z);add(head);
  const haloMat=new T.SpriteMaterial({color:0xffbd77,transparent:true,opacity:.25,blending:T.AdditiveBlending,depthWrite:false});
  const halo=new T.Sprite(haloMat);halo.position.set(x+.62,height-.32,z);halo.scale.set(2.1,2.1,1);add(halo);
  const groundMat=new T.MeshBasicMaterial({color:0xd18b4d,transparent:true,opacity:.12,depthWrite:false,side:T.DoubleSide});
  const pool=new T.Mesh(new T.CircleGeometry(1,24),groundMat);pool.rotation.x=-Math.PI/2;pool.scale.set(2.1,1.35,1);pool.position.set(x+.62,.035,z);add(pool);
  const coneMat=new T.MeshBasicMaterial({color:0xc68b55,transparent:true,opacity:.045,depthWrite:false,side:T.DoubleSide});
  const cone=new T.Mesh(new T.ConeGeometry(1.05,3.2,12,1,true),coneMat);cone.position.set(x+.62,height-1.9,z);cone.rotation.x=Math.PI;add(cone);
  return {head,halo,pool,cone,phase:Math.random()*6.28,haloMat};
 };
 const lamps=[[-9,-2],[10,-7],[-17,17],[18,7],[1.8,3],[1.8,-1],[1.8,-5],[1.8,-9],[1.8,-13]].map(([x,z],i)=>addLamp(x,z,i<5?3.2:5.5));
 // Вагонные стойки, бочки, мусор и дополнительная грузовая укладка.
 const clutter=new T.Group();scene.add(clutter);made.push(clutter);
 const barrelGeo=new T.CylinderGeometry(.34,.34,.9,9,1);
 const crateGeo=new T.BoxGeometry(1,1,1);
 const barrelMat=materials.metal;
 const barrelData=[[-5,.46,8],[-4.2,.46,8.1],[12,.46,-10],[12.8,.46,-10.2],[-12,.46,-4]];
 const barrels=new T.InstancedMesh(barrelGeo,barrelMat,barrelData.length);
 const dummy=new T.Object3D();barrelData.forEach((p,i)=>{dummy.position.set(...p);dummy.rotation.z=(i%2)*.04;dummy.updateMatrix();barrels.setMatrixAt(i,dummy.matrix);});barrels.userData.noHit=true;clutter.add(barrels);
 const crates=[[11,.55,4],[11.9,.55,4],[11.45,1.55,4],[-12,.55,8],[-11.1,.55,8],[-11.55,1.55,8]];
 const crateMesh=new T.InstancedMesh(crateGeo,materials.wood,crates.length);crates.forEach((p,i)=>{dummy.position.set(...p);dummy.scale.set(.95,1.05,.95);dummy.rotation.y=(i%3)*.17;dummy.updateMatrix();crateMesh.setMatrixAt(i,dummy.matrix);});crateMesh.userData.noHit=true;clutter.add(crateMesh);
 // Провода между опорами — сегменты с лёгкой стрелой провиса.
 const poleZ=[-24,-12,0,12,24];
 for(let i=0;i<poleZ.length-1;i++){
  const a=new T.Vector3(10,5.8,poleZ[i]),b=new T.Vector3(10,5.8,poleZ[i+1]),mid=a.clone().add(b).multiplyScalar(.5);mid.y-=.42;
  const curve=new T.QuadraticBezierCurve3(a,mid,b);
  const wire=new T.Mesh(new T.TubeGeometry(curve,12,.012,4,false),wireMat);add(wire);
 }
 // Пятна извести/гравия и трещин — небольшие плоскости над грунтом.
 const gritGeo=new T.BufferGeometry(),pts=[],cols=[];
 for(let i=0;i<220;i++){const x=(Math.random()-.5)*34,z=(Math.random()-.5)*44;pts.push(x,.026,z);const c=new T.Color(i%3?0x514f45:0x777364);cols.push(c.r,c.g,c.b);}
 gritGeo.setAttribute("position",new T.Float32BufferAttribute(pts,3));gritGeo.setAttribute("color",new T.Float32BufferAttribute(cols,3));
 const grit=new T.Points(gritGeo,new T.PointsMaterial({size:.055,vertexColors:true,transparent:true,opacity:.58}));add(grit);
 return {lamps,update(dt,time,reduced=false){if(reduced)return;for(const l of lamps){const flicker=1+Math.sin(time*.004+l.phase)*.055+Math.sin(time*.019+l.phase*2)*.025;l.head.material.emissiveIntensity=1.35*flicker;l.haloMat.opacity=.22*flicker;}} ,dispose(){for(const o of made){scene.remove(o);o.traverse?.(n=>{if(n.geometry)n.geometry.dispose();});}}};
}
