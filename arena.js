// PC combat arena: three readable lanes, cross-connectors and hard cover.
export function createArena(T,scene,materials,addCollider){
 const group=new T.Group();group.name="Kronburg Industrial District · combat arena";scene.add(group);
 const boxGeo=new T.BoxGeometry(1,1,1),dummy=new T.Object3D();
 const addBox=(x,y,z,w,h,d,mat,solid=true)=>{
  const m=new T.Mesh(boxGeo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=true;m.receiveShadow=true;group.add(m);
  if(solid)addCollider(x,z,w,d);
  return m;
 };
 const instanced=(items,mat)=>{
  if(!items.length)return;
  const mesh=new T.InstancedMesh(boxGeo,mat,items.length);
  items.forEach((p,i)=>{dummy.position.set(p[0],p[1],p[2]);dummy.rotation.y=p[6]||0;dummy.scale.set(p[3],p[4],p[5]);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
  mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
 };
 const shell=(cx,cz,w,d,h,doorSide="south")=>{
  const t=.65,door=7;
  // Long walls are split around broad loading entrances; all pieces remain traversable only at the gaps.
  for(const side of [-1,1]){
   const z=cz+side*d/2;
   if((side<0&&doorSide==="north")||(side>0&&doorSide==="south")){
    addBox(cx-w/2/2-door/2,h/2,z,w/2-door/2,h,t,materials.brick);
    addBox(cx+door/2+w/4,h/2,z,w/2-door/2,h,t,materials.brick);
    addBox(cx,h-.5,z,door,h-1,t,materials.brick);
   }else addBox(cx,h/2,z,w,h,t,materials.brick);
  }
  for(const side of [-1,1])addBox(cx+side*w/2,h/2,cz,t,h,d,materials.brick);
  addBox(cx,h+.18,cz,w+.9,.36,d+.9,materials.roof,false);
  for(let x=cx-w/2+2;x<cx+w/2;x+=5){
   addBox(x,h+.12,cz,.22,.24,d,materials.metal,false);
  }
  for(let x=cx-w/2+3;x<cx+w/2-2;x+=7){
   addBox(x,h-.5,cz-d/2-.38,2.6,.18,.28,materials.rust,false);
   addBox(x,h-.5,cz+d/2+.38,2.6,.18,.28,materials.rust,false);
  }
 };
 // Warehouse district — west lane.
 shell(-67,0,34,28,10,"south");
 for(const z of [-9,-3,5,10])for(const x of [-77,-69,-61])addBox(x,.85,z,2.2,1.7,1.8,materials.wood);
 addBox(-67,5.3,0,26,.22,.28,materials.metal,false);
 // Factory hall — east lane, with a broad central aisle.
 shell(67,-5,38,30,13,"north");
 for(const x of [55,62,72,79]){
  addBox(x,1.5,-12,2.4,3,2.4,materials.dark);
  addBox(x,3.1,-12,2.65,.18,2.65,materials.rust,false);
 }
 for(const z of [-15,-2,9])addBox(67,1.1,z,5.8,2.2,1.1,materials.metal);
 // Cross-lane connectors and low cover; central railway remains the long-range sightline.
 for(const z of [-38,34]){
  addBox(-47,1.15,z,8,2.3,1.1,materials.dark);
  addBox(47,1.15,z,8,2.3,1.1,materials.dark);
  addBox(0,.72,z-3,5.5,1.44,1.1,materials.rust);
 }
 // Outer perimeter, broken sightlines and low concrete barriers.
 for(let x=-104;x<=104;x+=8){
  addBox(x,1.6,-86,7.8,3.2,.8,materials.dark);
  addBox(x,1.6,86,7.8,3.2,.8,materials.dark);
 }
 for(let z=-78;z<=78;z+=8){
  addBox(-108,1.6,z,.8,3.2,7.8,materials.dark);
  addBox(108,1.6,z,.8,3.2,7.8,materials.dark);
 }
 const cover=[
  [-48,0,-57,8,1.2,1.2],[-29,0,-48,5,1.4,1.2],[-43,0,-20,4,1.5,1.2],
  [-28,0,18,7,1.1,1.2],[-48,0,54,6,1.3,1.2],[-18,0,57,5,1.2,1.2],
  [25,0,-57,6,1.3,1.2],[46,0,-48,5,1.4,1.2],[31,0,-20,7,1.1,1.2],
  [49,0,19,5,1.4,1.2],[28,0,53,6,1.2,1.2],[53,0,57,7,1.2,1.2],
  [-5,0,-52,3,1.7,2], [7,0,48,3,1.7,2]
 ];
 cover.forEach(([x,_,z,w,h,d],i)=>addBox(x,h/2,z,w,h,d,i%3===0?materials.rust:materials.dark));
 // Stacked freight pallets and oil drums make the lanes less sterile without cluttering routes.
 const crates=[];
 for(const [x,z] of [[-88,-35],[-84,37],[-53,42],[-53,-42],[84,-38],[88,35],[53,42],[53,-42]]){
  crates.push([x,.65,z,1.3,1.3,1.3,0],[x+1.1,.65,z+.2,1.1,1.3,1.1,.08]);
 }
 instanced(crates,materials.wood);
 for(const [x,z] of [[-91,-15],[-58,17],[-36,42],[39,-39],[58,18],[92,8]]){
  const drum=new T.Mesh(new T.CylinderGeometry(.42,.42,1.05,10),materials.metal);drum.position.set(x,.53,z);drum.castShadow=true;group.add(drum);addCollider(x,z,.85,.85);
  const rim=new T.Mesh(new T.TorusGeometry(.4,.035,5,12),materials.rust);rim.rotation.x=Math.PI/2;rim.position.set(x,1.02,z);group.add(rim);
 }
 // Industrial stacks and gantries silhouette the district from long range.
 for(const [x,z,h] of [[-96,-65,20],[-42,-72,15],[40,-72,19],[96,-58,22],[96,63,17],[-96,62,16]]){
  const chimney=new T.Mesh(new T.CylinderGeometry(.8,1.15,h,9),materials.dark);chimney.position.set(x,h/2,z);chimney.castShadow=true;group.add(chimney);
  const cap=new T.Mesh(new T.CylinderGeometry(1.25,1.25,.35,9),materials.rust);cap.position.set(x,h-.2,z);group.add(cap);
 }
 for(const x of [-90,-30,30,90]){
  addBox(x,9,-82,.35,18,.35,materials.metal,false);
  addBox(x,18,-82,12,.3,.3,materials.metal,false);
 }
 // Lane lighting: restrained warm pools against cold industrial ambience.
 for(const [x,z] of [[-68,-11],[-68,11],[0,-42],[0,42],[68,-18],[68,8]]){
  const pole=new T.Mesh(new T.CylinderGeometry(.09,.13,5.8,8),materials.metal);pole.position.set(x,2.9,z);group.add(pole);
  const arm=addBox(x+1.1,5.45,z,.1,.1,2.2,materials.rust,false);
  const lamp=new T.PointLight(0xe6a94c,.65,13,2);lamp.position.set(x+1.5,5.1,z);group.add(lamp);
 }
 const spawns={
  player:{position:[-45,0,0],yaw:-Math.PI/2},
  bots:[
   {id:"arena-bot-01",archetype:"patrol",at:[82,0,0],yaw:-Math.PI/2,respawn:true,route:[[82,0,0],[65,0,26],[38,0,28],[35,0,-25],[64,0,-34]]},
   {id:"arena-bot-02",archetype:"sentinel",at:[54,0,-48],yaw:0,respawn:true,route:[[54,0,-48],[31,0,-45],[16,0,-28],[38,0,-8],[58,0,-18]]},
   {id:"arena-bot-03",archetype:"patrol",at:[-8,0,62],yaw:Math.PI,respawn:true,route:[[-8,0,62],[-34,0,56],[-46,0,32],[-18,0,20],[12,0,35]]},
   {id:"arena-bot-04",archetype:"officer",at:[-53,0,-48],yaw:0,respawn:true,route:[[-53,0,-48],[-32,0,-42],[-22,0,-18],[-48,0,-8],[-68,0,-20]]},
   {id:"arena-bot-05",archetype:"patrol",at:[52,0,48],yaw:Math.PI,respawn:true,route:[[52,0,48],[29,0,42],[14,0,20],[38,0,12],[65,0,25]]}
  ]
 };
 group.visible=false;
 return {group,spawns,bounds:{minX:-104,maxX:104,minZ:-82,maxZ:82}};
}
