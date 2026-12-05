// Compact three-lane industrial combat map. Scale: one Three.js unit = one metre.
export function createArena(T,scene,materials,addCollider){
 const group=new T.Group();group.name="Kronburg · compact industrial combat district";scene.add(group);
 const unit=new T.BoxGeometry(1,1,1),dummy=new T.Object3D();
 const box=(x,y,z,w,h,d,mat,solid=true)=>{
  const mesh=new T.Mesh(unit,mat);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);
  mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
  if(solid)addCollider(x,z,w,d);
  return mesh;
 };
 const cylinder=(x,y,z,r,h,mat,solid=true)=>{
  const mesh=new T.Mesh(new T.CylinderGeometry(r,r,h,10),mat);mesh.position.set(x,y,z);
  mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
  if(solid)addCollider(x,z,r*2,r*2);
  return mesh;
 };
 const batch=(items,mat)=>{
  if(!items.length)return;
  const mesh=new T.InstancedMesh(unit,mat,items.length);
  items.forEach((p,i)=>{dummy.position.set(p[0],p[1],p[2]);dummy.rotation.y=p[6]||0;dummy.scale.set(p[3],p[4],p[5]);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
  mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
 };
 const ground=new T.Mesh(new T.PlaneGeometry(116,92),materials.ground);
 ground.rotation.x=-Math.PI/2;ground.position.y=-.025;ground.receiveShadow=true;group.add(ground);
 // Three short, connected lanes: north loading alley, central street and south pipe yard.
 box(0,-.012,-30,108,.035,13,materials.paving,false);
 box(0,-.01,0,108,.04,17,materials.paving,false);
 box(0,-.012,30,108,.035,13,materials.mud,false);
 // Painted, worn lane edges and drains.
 for(const z of [-37,-21,-9,9,21,37])box(0,.012,z,104,.025,.12,materials.curb,false);
 for(const x of [-42,-21,0,21,42])for(const z of [-30,0,30])box(x,.014,z,1.4,.018,.08,materials.rust,false);
 // Outer walls.
 box(0,2,-46,116,4,.8,materials.dark);
 box(0,2,46,116,4,.8,materials.dark);
 box(-58,2,0,.8,4,92,materials.dark);
 box(58,2,0,.8,4,92,materials.dark);
 // Warehouse west: broken facade, loading bay and interior aisle.
 const warehouse=(cx,cz,openSide)=>{
  const w=19,d=20,h=9,t=.7,gap=6.5;
  box(cx,h/2,cz-d/2,w,h,t,materials.brick);
  if(openSide==="south"){
   box(cx-w/2+2.9,h/2,cz+d/2,5.8,h,t,materials.brick);
   box(cx+w/2-2.9,h/2,cz+d/2,5.8,h,t,materials.brick);
   box(cx,h-.45,cz+d/2,gap,h-.9,t,materials.brick);
  }else{
   box(cx,h/2,cz+d/2,w,h,t,materials.brick);
   box(cx-w/2,h/2,cz,t,h,d,materials.brick);
   box(cx+w/2,h/2,cz,t,h,d,materials.brick);
  }
  box(cx,h+.12,cz,w+.7,.24,d+.7,materials.roof,false);
  for(const x of [cx-6,cx,cx+6])box(x,6.1,cz-d/2-.39,2.8,.22,.25,materials.rust,false);
  for(const x of [cx-6,cx,cx+6])box(x,6.1,cz+d/2+.39,2.8,.22,.25,materials.rust,false);
  for(const x of [cx-7,cx+7]){
   box(x,4.7,cz-d/2-.38,2.2,1.15,.1,materials.glass,false);
   box(x,4.7,cz-d/2-.47,.09,1.35,.08,materials.rust,false);
  }
 };
 warehouse(-31,-25,"south");
 // Eastern machine hall, opened toward the northern lane.
 const factory=(cx,cz)=>{
  const w=20,d=21,h=10,t=.7,gap=7;
  box(cx,h/2,cz+d/2,w,h,t,materials.brick);
  box(cx-w/2,h/2,cz,t,h,d,materials.brick);
  box(cx+w/2,h/2,cz,t,h,d,materials.brick);
  box(cx-w/2+3.1,h/2,cz-d/2,6.2,h,t,materials.brick);
  box(cx+w/2-3.1,h/2,cz-d/2,6.2,h,t,materials.brick);
  box(cx,h-.5,cz-d/2,gap,h-1,t,materials.brick);
  box(cx,h+.15,cz,w+.8,.3,d+.8,materials.roof,false);
  for(const x of [cx-6,cx,cx+6])box(x,6.8,cz+d/2+.4,2.5,.2,.25,materials.rust,false);
 };
 factory(31,25);
 // Small central service building creates a close mid fight with two readable ways around it.
 box(-1,2.1,-3,9,4.2,7,materials.dark);
 box(-1,4.25,-3,9.5,.25,7.5,materials.roof,false);
 box(-1,2.3,-6.58,3.6,2.5,.08,materials.glass,false);
 box(-1,2.3,-6.68,.12,2.7,.08,materials.rust,false);
 // Side connectors between lanes, with enough width for two players to pass.
 for(const x of [-16,16]){
  box(x,1.05,-15,1.1,2.1,9,materials.dark);
  box(x,1.05,15,1.1,2.1,9,materials.dark);
  box(x,1.05,-15,7,2.1,.7,materials.dark);
  box(x,1.05,15,7,2.1,.7,materials.dark);
 }
 // Mid cover: staggered concrete blocks, not a straight firing corridor.
 const cover=[
  [-13,.7,-1,5,1.4,1.1], [11,.72,2,4.5,1.44,1.1],
  [-4,.62,12,4,1.24,1.1], [5,.65,-13,4.2,1.3,1.1],
  [-26,.72,-7,5,1.44,1.2], [26,.72,8,5,1.44,1.2],
  [-42,.72,-29,4.8,1.44,1.2], [-20,.65,-37,4,1.3,1.2],
  [19,.72,-36,5,1.44,1.2], [43,.72,-24,4.8,1.44,1.2],
  [-43,.72,27,5,1.44,1.2], [-22,.65,37,4.2,1.3,1.2],
  [22,.72,36,5,1.44,1.2], [43,.72,25,4.8,1.44,1.2],
  [-34,.55,5,3.5,1.1,1.1], [34,.55,-5,3.5,1.1,1.1]
 ];
 cover.forEach(([x,y,z,w,h,d],i)=>box(x,y,z,w,h,d,i%4===0?materials.rust:materials.dark));
 // Cargo stacks and pallets. Instancing keeps draw calls low.
 const crates=[];
 for(const [x,z] of [[-45,-17],[-42,-12],[-20,-40],[-44,38],[-25,39],[44,17],[42,12],[20,40],[44,-38],[25,-39]]){
  crates.push([x,.62,z,1.25,1.24,1.25,0],[x+1.1,.62,z+.2,1.15,1.24,1.15,.05]);
  addCollider(x,z,1.25,1.25);addCollider(x+1.1,z+.2,1.15,1.15);
 }
 batch(crates,materials.wood);
 // Pipe racks in the southern yard and a few drums as close cover.
 for(const x of [-42,-35,35,42]){
  for(const y of [1.1,1.65,2.2]){const pipe=cylinder(x,y,30,.11,16,materials.metal,false);pipe.rotation.x=Math.PI/2;}
  box(x,2.1,30,.18,4.2,.18,materials.rust,false);
 }
 for(const [x,z] of [[-48,12],[-27,27],[27,-27],[48,-12]]){
  cylinder(x,.58,z,.42,1.16,materials.metal,true);
  const rim=new T.Mesh(new T.TorusGeometry(.4,.035,5,12),materials.rust);rim.rotation.x=Math.PI/2;rim.position.set(x,1.15,z);group.add(rim);
 }
 // Industrial silhouettes and a gantry give the map a strong skyline without a heavy mesh budget.
 for(const [x,z,h] of [[-53,-41,13],[-48,42,10],[51,-41,16],[48,42,12]]){
  const chimney=new T.Mesh(new T.CylinderGeometry(.55,.8,h,9),materials.dark);chimney.position.set(x,h/2,z);chimney.castShadow=true;group.add(chimney);
  const cap=new T.Mesh(new T.CylinderGeometry(.95,.95,.25,9),materials.rust);cap.position.set(x,h-.1,z);group.add(cap);
 }
 for(const x of [-24,0,24]){
  box(x,7,-44,.25,14,.25,materials.metal,false);
  box(x,14,-44,9,.25,.25,materials.metal,false);
 }
 // Four warm industrial lamps; one directional key light handles the whole map.
 for(const [x,z] of [[-34,-10],[0,-30],[34,10],[0,31]]){
  cylinder(x,2.5,z,.09,5,materials.metal,false);
  box(x+.65,4.9,z,.12,.12,1.3,materials.rust,false);
  const light=new T.PointLight(0xe6a94c,.42,10,2);light.position.set(x+.7,4.6,z);group.add(light);
 }
 // Team spawn points and patrol loops are distributed across the short routes.
 const locations=[
  [-47,-30],[-33,-7],[-10,-37],[10,-37],[32,-35],[48,-18],
  [47,30],[31,8],[9,37],[-10,37],[-32,35],[-48,18],
  [-27,-16],[27,16],[-27,16],[27,-16]
 ];
 const bots=locations.map(([x,z],i)=>({
  id:"arena-bot-"+String(i+1).padStart(2,"0"),
  archetype:i%7===2?"officer":i%5===1?"sentinel":"patrol",
  at:[x,0,z],yaw:x>0?Math.PI/2:-Math.PI/2,respawn:true,
  route:[[x,0,z],[x+(x>0?-5:5),0,z],[x+(x>0?-5:5),0,z+(z>0?-5:5)],[x,0,z+(z>0?-5:5)]]
 }));
 group.visible=false;
 return {group,spawns:{player:{position:[-50,0,0],yaw:-Math.PI/2},bots},bounds:{minX:-57,maxX:57,minZ:-45,maxZ:45}};
}