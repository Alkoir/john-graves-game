// Compact three-lane industrial combat map. Scale: one Three.js unit = one metre.
export function createArena(T,scene,materials,addCollider){
 const group=new T.Group();group.name="Kronburg · compact industrial combat district";scene.add(group);
 const wear=geometry=>{materials.applyWear?.({isMesh:true,geometry});return geometry;};
 const unit=wear(new T.BoxGeometry(1,1,1)),dummy=new T.Object3D();
 // Arena-only wall tint: lift dark concrete without changing the campaign's night palette.
 const arenaWall=new T.MeshLambertMaterial({color:0xbfc1ba,map:materials.textures.concrete});
 const laneJoint=new T.MeshLambertMaterial({color:0x686f6b});
 const lanePaint=new T.MeshBasicMaterial({color:0x82785f});
 const box=(x,y,z,w,h,d,mat,solid=true)=>{
  const mesh=new T.Mesh(unit,mat);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);
  mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
  if(solid)addCollider(x,z,w,d);
  return mesh;
 };
 const cylinder=(x,y,z,r,h,mat,solid=true)=>{
  const mesh=new T.Mesh(wear(new T.CylinderGeometry(r,r,h,10)),mat);mesh.position.set(x,y,z);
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
 const ground=new T.Mesh(wear(new T.PlaneGeometry(116,92)),materials.ground);
 ground.rotation.x=-Math.PI/2;ground.position.y=-.025;ground.receiveShadow=true;group.add(ground);
 // Three short, connected lanes: north loading alley, central street and south pipe yard.
 box(0,-.012,-30,108,.035,13,materials.paving,false);
 box(0,-.01,0,108,.04,17,materials.paving,false);
 box(0,-.012,30,108,.035,13,materials.mud,false);
 // Painted, worn lane edges and drains.
 for(const z of [-37,-21,-9,9,21,37])box(0,.012,z,104,.025,.12,materials.curb,false);
 for(const x of [-42,-21,0,21,42])for(const z of [-30,0,30])box(x,.014,z,1.4,.018,.08,materials.rust,false);
 // Outer walls.
 box(0,2,-46,116,4,.8,arenaWall);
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
  // A visible stone base and shallow roof lip break the warehouse silhouette.
  box(cx,.34,cz-d/2-.08,w,.62,.95,materials.curb,false);
  box(cx,h-.12,cz-d/2-.08,w+.7,.24,.95,materials.roof,false);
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
  // Raised concrete plinth and parapet give the machine hall a readable profile.
  box(cx,.36,cz-d/2-.08,w,.68,.92,materials.curb,false);
  box(cx,h-.08,cz-d/2-.08,w+.65,.24,.92,materials.roof,false);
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
 const lowCover=cover.map(([x,y,z,w,h,d])=>[x,y*.75,z,w,h*.75,d]);
 lowCover.forEach(([x,y,z,w,h,d],i)=>box(x,y,z,w,h,d,i%4===0?materials.rust:materials.paving));
 // Raised cap strips and corner ribs give cover a readable silhouette against the floor.
 const coverTrimMat=new T.MeshLambertMaterial({color:0x747b75});
 const coverTrim=[];
 for(const [x,y,z,w,h,d] of lowCover){
  coverTrim.push([x,y+h/2+.025,z,w+.04,.045,d+.04,0]);
  for(const side of [-1,1])coverTrim.push([x+side*(w/2-.12),y,z,.09,h-.08,d+.035,0]);
 }
 batch(coverTrim,coverTrimMat);
 // Cargo stacks and pallets. Instancing keeps draw calls low.
 const crates=[],crateBands=[];
 for(const [x,z] of [[-45,-17],[-42,-12],[-20,-40],[-44,38],[-25,39],[44,17],[42,12],[20,40],[44,-38],[25,-39]]){
  crates.push([x,.62,z,1.25,1.24,1.25,0],[x+1.1,.62,z+.2,1.15,1.24,1.15,.05]);
  for(const cx of [x,x+1.1])for(const side of [-1,1])crateBands.push([cx+side*.53,.62,z,.035,1.12,1.28,0]);
  addCollider(x,z,1.25,1.25);addCollider(x+1.1,z+.2,1.15,1.15);
 }
 batch(crates,materials.wood);batch(crateBands,materials.metal);
 // Additional tactical cargo from the expanded layout: stacked loading crates
 // at the north warehouse, side connectors and southern factory approach.
 const largeCrates=[
  [-29,.75,-29,2,1.5,2,.1],[-8,.75,-29,2,1.5,2,0],
  [8,.75,-29,2,1.5,2,0],[29,.75,-29,2,1.5,2,-.1],
  [-33,.75,10,2,1.5,2,.4],[33,.75,10,2,1.5,2,-.4],
  [-6,.75,33,2,1.5,2,.15],[6,.75,33,2,1.5,2,-.15]
 ];
 const smallCrates=[
  [-29,2.05,-29,1.2,1.1,1.2,.3],[29,2.05,-29,1.2,1.1,1.2,-.3],
  [-8,.55,0,1.2,1.1,1.2,.2],[-21,.55,22,1.2,1.1,1.2,0],
  [21,.55,22,1.2,1.1,1.2,0],[-35,.55,-10,1.2,1.1,1.2,.2],
  [35,.55,-10,1.2,1.1,1.2,-.2]
 ];
 batch(largeCrates,materials.wood);batch(smallCrates,materials.wood);
 const cargoTrim=[];
 for(const [x,y,z,w,h,d] of largeCrates){
  cargoTrim.push([x,y+h/2+.018,z,w+.035,.035,d+.035,0]);
  for(const side of [-1,1])cargoTrim.push([x+side*(w/2-.08),y,z,.045,h-.04,d+.045,0]);
 }
 batch(cargoTrim,materials.metal);
 for(const [x,y,z,w,h,d] of [...largeCrates,...smallCrates])addCollider(x,z,w,d);
 // Pipe racks in the southern yard and a few drums as close cover.
 for(const x of [-42,-35,35,42]){
  for(const y of [1.1,1.65,2.2]){const pipe=cylinder(x,y,30,.11,16,materials.metal,false);pipe.rotation.x=Math.PI/2;}
  box(x,2.1,30,.18,4.2,.18,materials.rust,false);
 }
 const barrelPositions=[[-48,12],[-27,27],[27,-27],[48,-12],
  [-35,-25],[-34,-26.1],[35,-25],[34,-26.1],[-25,31],[25,31],
  [-12,18],[12,18],[-13,-21],[13,-21]];
 for(const [x,z] of barrelPositions){
  cylinder(x,.625,z,.45,1.25,materials.metal,true);
  const rim=new T.Mesh(wear(new T.TorusGeometry(.4,.035,5,12)),materials.rust);rim.rotation.x=Math.PI/2;rim.position.set(x,1.2,z);group.add(rim);
 }
 // Industrial silhouettes and a gantry give the map a strong skyline without a heavy mesh budget.
 for(const [x,z,h] of [[-53,-41,13],[-48,42,10],[51,-41,16],[48,42,12]]){
  const chimney=new T.Mesh(wear(new T.CylinderGeometry(.55,.8,h,9)),materials.dark);chimney.position.set(x,h/2,z);chimney.castShadow=true;group.add(chimney);
  const cap=new T.Mesh(wear(new T.CylinderGeometry(.95,.95,.25,9)),materials.rust);cap.position.set(x,h-.1,z);group.add(cap);
 }
 // Low-poly factory blocks beyond the perimeter create a distant industrial skyline.
 for(const b of [
  {x:-76,z:-64,w:28,h:19,d:24},{x:78,z:-62,w:32,h:23,d:26},
  {x:-78,z:63,w:24,h:16,d:28},{x:76,z:65,w:26,h:21,d:24},
  {x:0,z:-75,w:46,h:14,d:20}
 ]){
  const silhouette=new T.Mesh(unit,arenaWall);silhouette.position.set(b.x,b.h/2,b.z);
  silhouette.scale.set(b.w,b.h,b.d);silhouette.castShadow=false;silhouette.receiveShadow=false;group.add(silhouette);
  const faceZ=b.z<0?b.z+b.d/2+.16:b.z-b.d/2-.16;
  box(b.x,b.h+.12,b.z,b.w+.65,.24,b.d+.65,materials.roof,false);
  for(const offset of [-.34,.34]){
   box(b.x+offset*b.w,b.h*.48,faceZ,.34,b.h*.9,.38,materials.curb,false);
   box(b.x+offset*b.w,b.h*.72,faceZ+(b.z<0?-.08:.08),b.w*.2,.12,.08,materials.metal,false);
  }
  for(const offset of [-.12,.12]){
   box(b.x+offset*b.w,b.h*.62,faceZ+(b.z<0?-.12:.12),b.w*.14,b.h*.2,.06,materials.glass,false);
  }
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
 // Readable architecture pass: facade rhythm, lit windows, loading doors and elevated steelwork.
 const concreteMid=new T.MeshLambertMaterial({color:0x858b86});
 const concreteEdge=new T.MeshLambertMaterial({color:0xa4a49a});
 const steelPaint=new T.MeshLambertMaterial({color:0x626b68});
 const windowGlass=new T.MeshBasicMaterial({color:0x344744});
 const warmGlass=new T.MeshBasicMaterial({color:0x9b7045});
 const facadeDetails=[];
 // Low base courses and roof edges separate walls from the floor and skyline.
 for(const [x,z,w,d] of [[-31,-35.12,19.8,.34],[31,14.42,20.8,.34],[31,35.58,20.8,.34]]){
  facadeDetails.push([x,.28,z,w,.5,d],[x,9.45,z,w+.45,.16,d+.12]);
 }
 // Warehouse west: pilasters, lintels, recessed upper windows and a visible loading-bay frame.
 for(const x of [-40,-34,-28,-22]){
  facadeDetails.push([x,4.5,-35.18,.22,9,.28],[x,9.05,-35.18,5.8,.22,.3]);
 }
 batch(facadeDetails,concreteEdge);
 for(const x of [-37,-31,-25]){
  box(x,6.2,-35.24,2.1,1.75,.08,materials.glass,false);
  box(x,6.2,-35.31,.09,1.9,.08,steelPaint,false);
  box(x,6.2,-35.31,2.2,.09,.08,steelPaint,false);
  box(x,6.2,-35.39,1.85,1.5,.035,windowGlass,false);
 }
 box(-31,2.1,-35.35,6.8,4.1,.22,steelPaint,false);
 for(const x of [-34,-32,-30,-28])box(x,2.1,-35.49,.07,3.7,.08,concreteEdge,false);
 // Eastern hall side walls: clerestory windows sit inside the actual wall planes.
 for(const z of [17,23,29,35]){
  box(20.58,4.9,z,.24,9.5,.3,concreteEdge,false);
  box(41.42,4.9,z,.24,9.5,.3,concreteEdge,false);
 }
 for(const z of [20,26,32]){
  for(const x of [20.64,41.36]){
   box(x,7.1,z,.06,1.65,2.15,windowGlass,false);
   box(x+(x<30?-.07:.07),7.1,z,.08,1.78,.08,concreteEdge,false);
   box(x+(x<30?-.07:.07),7.1,z, .08,.08,2.25,concreteEdge,false);
  }
 }
 // Repeated wall ribs and steel braces add scale cues to the long perimeter walls.
 for(const z of [-39,-27,-15,-3,9,21,33,41]){
  box(-57.25,2.5,z,.28,5,.42,concreteMid,false);
  box(57.25,2.5,z,.28,5,.42,concreteMid,false);
 }
 for(const x of [-42,-21,0,21,42]){
  box(x,4.15,-45.45,.28,.28,.35,steelPaint,false);
  box(x,4.15,45.45,.28,.28,.35,steelPaint,false);
 }
 // Overhead catwalks, cross-bracing and service pipes create foreground/midground depth.
 for(const x of [-18,18]){
  for(const z of [-18,18]){
   box(x,5.4,z,.22,10.8,.22,steelPaint,false);
   box(x,10.7,z,7.8,.22,.22,steelPaint,false);
   box(x,5.4,z,7.8,.18,.18,steelPaint,false);
  }
  box(x,5.5,0,.16,.16,38,materials.rust,false);
  box(x,6.0,0,.11,.11,38,steelPaint,false);
 }
 for(const z of [-12,0,12]){
  box(0,8.7,z,36,.16,.16,steelPaint,false);
  for(const x of [-16,0,16])box(x,7.1,z,.12,3.2,.12,materials.rust,false);
 }
 // Extra cargo variation: pallets, steel straps, warning stripes and stacked freight.
 for(const [x,z] of [[-47,-7],[-39,8],[-18,-28],[18,28],[39,-8],[47,7]]){
  box(x,.13,z,2.5,.22,1.8,materials.wood,false);
  for(let k=-1;k<=1;k++)box(x+k*.72,.28,z,.08,.08,1.72,steelPaint,false);
  box(x,1.05,z,1.65,1.35,1.45,materials.wood,false);
  for(const side of [-1,1])box(x+side*.84,1.05,z,.055,1.4,1.52,materials.rust,false);
 }
 // Light is used as navigation: cool fill for silhouette separation, warm pools at routes and cover.
 const arenaFill=new T.HemisphereLight(0xc5d0d3,0x77736a,.78);group.add(arenaFill);
 const arenaKey=new T.DirectionalLight(0xd0dbe0,.72);arenaKey.position.set(-24,30,18);group.add(arenaKey);
 const lightPoints=[
  [-34,5,-10,0xe5b77d,1.15,17],[-5,5,-30,0xd2dce0,.78,15],
  [30,5,8,0xe4ad68,1.1,17],[0,5,31,0xd4dfe0,.82,15],
  [-18,4,15,0xd5e0e3,.68,13],[18,4,-15,0xe0b17a,.72,13]
 ];
 for(const [x,y,z,color,intensity,range] of lightPoints){
  const light=new T.PointLight(color,intensity,range,2);light.position.set(x,y,z);group.add(light);
  const fixture=new T.Mesh(new T.BoxGeometry(.42,.12,.42),new T.MeshBasicMaterial({color}));
  fixture.position.set(x,y+.7,z);group.add(fixture);
 }
 // Concrete expansion joints and lane-edge seams give the ground scale and readable texture.
 const floorSeams=[];
 for(const z of [-37,-21,-9,9,21,37])for(let x=-48;x<=48;x+=12)floorSeams.push([x,.023,z,.045,.025,5.8,0]);
 for(const x of [-48,-36,-24,-12,0,12,24,36,48])for(const z of [-30,0,30])floorSeams.push([x,.023,z,.045,.025,13,0]);
 batch(floorSeams,laneJoint);
 // Faded broken lane guides: subtle enough for combat, visible enough to read the three routes.
 const routeMarks=[];
 for(const z of [-30,0,30])for(let x=-45;x<=45;x+=9){
  routeMarks.push([x,.017,z-5.25,2.8,.012,.055,0],[x,.017,z+5.25,2.8,.012,.055,0]);
 }
 batch(routeMarks,lanePaint);
 // Low-intensity floor markers make the three lanes legible without flattening the whole scene.
 for(const [x,z] of [[-30,-30],[0,-30],[30,-30],[-30,0],[0,0],[30,0],[-30,30],[0,30],[30,30]]){
  const marker=new T.Mesh(new T.BoxGeometry(2.2,.025,.16),new T.MeshBasicMaterial({color:0x9a7954}));
  marker.position.set(x,.025,z);group.add(marker);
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