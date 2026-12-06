// Compact three-lane industrial combat map. Scale: one Three.js unit = one metre.
export function createArena(T,scene,materials,registerCollider){
 const MAP_SCALE=.62;
 const addCollider=(x,z,w,d,rotation=0,bottom=0,top=4)=>registerCollider(x*MAP_SCALE,z*MAP_SCALE,w*MAP_SCALE,d*MAP_SCALE,rotation,bottom*MAP_SCALE,top*MAP_SCALE);
 const group=new T.Group();group.name="Kronburg · compact industrial combat district";scene.add(group);
 const wear=geometry=>{materials.applyWear?.({isMesh:true,geometry});return geometry;};
 const unit=wear(new T.BoxGeometry(1,1,1)),dummy=new T.Object3D();
 // Arena-only wall tint: lift dark concrete without changing the campaign's night palette.
 const arenaWall=new T.MeshLambertMaterial({color:0xa7ada6,map:materials.textures.concrete});
 const farFacade=new T.MeshLambertMaterial({color:0x727b76,map:materials.textures.concrete});
 const laneJoint=new T.MeshLambertMaterial({color:0x686f6b});
 const lanePaint=new T.MeshBasicMaterial({color:0x82785f});
 const concreteMid=new T.MeshLambertMaterial({color:0x858b86});
 const concreteEdge=new T.MeshLambertMaterial({color:0xa4a49a});
 const steelPaint=new T.MeshLambertMaterial({color:0x626b68});
 const windowGlass=new T.MeshBasicMaterial({color:0x344744});
 const warmGlass=new T.MeshBasicMaterial({color:0x9b7045});
  const coverTrimMat=new T.MeshLambertMaterial({color:0x505a55});
 const boxGeometryCache=new Map();
 const boxGeometry=(w,h,d,mat)=>{
  const map=mat?.map,tiles=map===materials.textures.concrete?[28,28,.42]:map===materials.textures.brick?[16,16,.7]:map===materials.textures.metal?[12,12,.45]:map===materials.textures.wood?[3,3,.35]:map===materials.textures.roof?[18,18,.3]:map===materials.textures.ground?[56,44,.45]:[1,1,.45];
  const density=tiles[2],key=[w,h,d,density].map(v=>Math.round(v*100)/100).join(":");
  if(boxGeometryCache.has(key))return boxGeometryCache.get(key);
  const g=unit.clone(),uv=g.attributes.uv;
  // BoxGeometry face order: ±X, ±Y, ±Z. UV repeat now follows the real world dimensions.
  for(let face=0;face<6;face++){
   const uSize=face<2?d:w,vSize=face<2?h:face<4?d:h;
   const us=uSize*density/tiles[0],vs=vSize*density/tiles[1];
   for(let j=0;j<4;j++){const i=face*4+j;uv.setXY(i,uv.getX(i)*us,uv.getY(i)*vs);}
  }
  uv.needsUpdate=true;boxGeometryCache.set(key,g);return g;
 };
 const box=(x,y,z,w,h,d,mat,solid=true,rotation=0)=>{
  const mesh=new T.Mesh(boxGeometry(w,h,d,mat),mat);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.rotation.y=rotation;
  mesh.castShadow=true;mesh.receiveShadow=true;
  const collidable=solid&&y-h/2<1.1;
  if(!collidable)mesh.userData.noHit=true;
  group.add(mesh);
  if(collidable){mesh.userData.collider=addCollider(x,z,w,d,rotation,Math.max(0,y-h/2),y+h/2);}
  return mesh;
 };
 const cylinder=(x,y,z,r,h,mat,solid=true)=>{
  const mesh=new T.Mesh(wear(new T.CylinderGeometry(r,r,h,10)),mat);mesh.position.set(x,y,z);
  mesh.castShadow=true;mesh.receiveShadow=true;
  const collidable=solid&&y-h/2<1.1;
  if(!collidable)mesh.userData.noHit=true;
  group.add(mesh);
  if(collidable)addCollider(x,z,r*2,r*2,0,Math.max(0,y-h/2),y+h/2);
  return mesh;
 };
 const batch=(items,mat,solid=false)=>{
  if(!items.length)return;
  const mesh=new T.InstancedMesh(unit,mat,items.length);
  items.forEach((p,i)=>{dummy.position.set(p[0],p[1],p[2]);dummy.rotation.y=p[6]||0;dummy.scale.set(p[3],p[4],p[5]);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
  mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.noHit=!solid;group.add(mesh);
 };
 // Direction-based procedural sky: no equirectangular UV seam and subtle dithering prevents gradient banding.
 const skyMaterial=new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,fog:false,toneMapped:false,
  vertexShader:`
   varying vec3 vSkyDir;
   void main(){vSkyDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
  `,
  fragmentShader:`
   precision highp float;
   varying vec3 vSkyDir;
   float hash31(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
   float noise3(vec3 x){
    vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);
    float a=mix(hash31(i),hash31(i+vec3(1.,0.,0.)),f.x);
    float b=mix(hash31(i+vec3(0.,1.,0.)),hash31(i+vec3(1.,1.,0.)),f.x);
    float c=mix(hash31(i+vec3(0.,0.,1.)),hash31(i+vec3(1.,0.,1.)),f.x);
    float e=mix(hash31(i+vec3(0.,1.,1.)),hash31(i+vec3(1.,1.,1.)),f.x);
    return mix(mix(a,b,f.y),mix(c,e,f.y),f.z);
   }
   float fbm(vec3 p){float n=0.,a=.5;for(int i=0;i<4;i++){n+=noise3(p)*a;p=p*2.03+vec3(7.1,3.7,5.3);a*=.5;}return n;}
   void main(){
    vec3 d=normalize(vSkyDir);
    float h=clamp((d.y+.10)/1.10,0.,1.);
    vec3 sky=mix(vec3(.537,.596,.604),vec3(.31,.405,.46),smoothstep(0.,.48,h));
    sky=mix(sky,vec3(.105,.19,.275),smoothstep(.42,1.,h));
    float cloud=fbm(normalize(vec3(d.x,d.y*.72,d.z))*7.0+vec3(2.,1.4,3.1));
    float cloudMask=smoothstep(.52,.76,cloud)*smoothstep(.02,.42,h);
    sky=mix(sky,vec3(.69,.73,.72),cloudMask*.20);
    float sun=max(dot(d,normalize(vec3(.28,.58,-.76))),0.);
    sky+=vec3(1.,.78,.56)*pow(sun,48.)*.18+vec3(1.,.83,.66)*pow(sun,7.)*.035;
    sky+=(hash31(gl_FragCoord.xyz+vec3(17.,31.,7.))-.5)/255.;
    gl_FragColor=vec4(max(sky,vec3(0.)),1.);
   }
  `
 });
 const sky=new T.Mesh(new T.SphereGeometry(190,48,32),skyMaterial);
 sky.position.y=-8;sky.renderOrder=-100;sky.userData.noHit=true;group.add(sky);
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
   // Opening at the upper end of the west stairs connects them to the roof.
   const stairGapZ=cz+d/2-1.5,stairGap=2.8,wallStart=cz-d/2,wallEnd=cz+d/2;
   box(cx-w/2,h/2,(wallStart+stairGapZ-stairGap/2)/2,t,h,stairGapZ-stairGap/2-wallStart,materials.brick);
   box(cx-w/2,h/2,(stairGapZ+stairGap/2+wallEnd)/2,t,h,wallEnd-(stairGapZ+stairGap/2),materials.brick);
   box(cx+w/2,h/2,cz,t,h,d,materials.brick);
  }
  box(cx,h+.12,cz,w+.7,.24,d+.7,materials.roof,false);
  addCollider(cx,cz,w+.7,d+.7,0,h,h+.24);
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
  // Opening at the lower end of the east stairs connects them to the roof.
  const stairGapZ=cz-d/2+1.5,stairGap=2.8,wallStart=cz-d/2,wallEnd=cz+d/2;
  box(cx+w/2,h/2,(wallStart+stairGapZ-stairGap/2)/2,t,h,stairGapZ-stairGap/2-wallStart,materials.brick);
  box(cx+w/2,h/2,(stairGapZ+stairGap/2+wallEnd)/2,t,h,wallEnd-(stairGapZ+stairGap/2),materials.brick);
  box(cx-w/2+3.1,h/2,cz-d/2,6.2,h,t,materials.brick);
  box(cx+w/2-3.1,h/2,cz-d/2,6.2,h,t,materials.brick);
  box(cx,h-.5,cz-d/2,gap,h-1,t,materials.brick);
  box(cx,h+.15,cz,w+.8,.3,d+.8,materials.roof,false);
  addCollider(cx,cz,w+.8,d+.8,0,h,h+.3);
  // Raised concrete plinth and parapet give the machine hall a readable profile.
  box(cx,.36,cz-d/2-.08,w,.68,.92,materials.curb,false);
  box(cx,h-.08,cz-d/2-.08,w+.65,.24,.92,materials.roof,false);
  for(const x of [cx-6,cx,cx+6])box(x,6.8,cz+d/2+.4,2.5,.2,.25,materials.rust,false);
 };
 factory(31,25);
 // Full-height exterior access stairs with low, even risers.
 const addRoofStairs=(x,startZ,direction,steps,roofHeight,landingX,landingZ)=>{
  const rise=roofHeight/steps,tread=.5,width=2.15;
  for(let i=0;i<steps;i++){
   const top=(i+1)*rise,z=startZ+direction*(i*tread);
   box(x,top-.075,z,width,.15,tread,materials.curb,false);
   box(x,top+.018,z,width+.04,.035,tread+.04,steelPaint,false);
  }
  box(landingX,roofHeight-.075,landingZ,2.1,.15,2.0,materials.curb,false);
 };
 addRoofStairs(-42.1,-35.5,1,39,9.24,-40.35,-16);
 addRoofStairs(42.15,36.5,-1,43,10.3,40.55,15);
 // Small central service building creates a close mid fight with two readable ways around it.
 // Build the service building from wall segments so its loading doorway is physically open.
 box(-1,2.1,.35,9,4.2,.3,materials.dark);
 box(-5.35,2.1,-3,.3,4.2,7,materials.dark);
 box(3.35,2.1,-3,.3,4.2,7,materials.dark);
 box(-4.21,2.1,-6.35,2.58,4.2,.3,materials.dark);
 box(2.21,2.1,-6.35,2.58,4.2,.3,materials.dark);
 box(-1,3.72,-6.35,3.85,.96,.3,materials.dark);
 box(-1,.34,-6.62,9.15,.62,.42,materials.curb,false);
 box(-1,4.25,-3,9.5,.25,7.5,materials.roof,false);
 // Recessed roller shutter with a deep portal frame and visible horizontal slats.
 box(-1,2.05,-6.57,3.85,2.95,.22,steelPaint,false);
 box(-1,2.02,-6.705,3.35,2.55,.055,windowGlass,false);
 for(let y=.92;y<=3.12;y+=.22)box(-1,y,-6.75,3.25,.035,.045,concreteEdge,false);
 for(const x of [-2.92,.92]){
  box(x,2.08,-6.78,.16,3.05,.22,concreteEdge,false);
  box(x,2.08,-6.91,.055,2.78,.05,materials.rust,false);
 }
 box(-1,3.66,-6.78,4.15,.2,.24,steelPaint,false);
 box(-1,3.83,-6.78,4.3,.12,.26,materials.rust,false);
 // Small service access door and conduit on the east side.
 box(3.57,1.55,-3.1,.08,2.75,1.45,steelPaint,false);
 box(3.625,1.55,-3.1,.035,2.45,1.18,windowGlass,false);
 for(const z of [-5.6,-4.4,-3.2,-2,-.8])box(3.68,2.5,z,.12,2.8,.08,materials.rust,false);
 // Roof vents and short steps make the entrance sit in the yard, not on a blank block.
 for(const x of [-3.8,-1,1.8])box(x,4.52,-3,1.1,.24,.72,steelPaint,false);
 for(let i=0;i<3;i++)box(-1,.12+i*.18,-6.98-i*.22,3.2,.16,.28,materials.curb,false);
 box(-4.95,2.1,-3,.18,4.25,.22,concreteEdge,false);
 box(2.95,2.1,-3,.18,4.25,.22,concreteEdge,false);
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
 // Two substantial concrete traffic barriers add cover without closing the center lane.
 for(const [x,z,rot] of [[-7,5,-.12],[8,-5,.12]]){
  const barrier=box(x,.48,z,4.6,.96,.72,materials.curb,true,rot);
  box(x,.99,z,4.35,.12,.78,coverTrimMat,false).rotation.y=rot;
  for(const side of [-1,1])box(x+side*1.85,.5,z,.12,.78,.78,steelPaint,false).rotation.y=rot;
 }
 // Raised cap strips and corner ribs give cover a readable silhouette against the floor.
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
 batch(crates,materials.wood,true);batch(crateBands,materials.metal);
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
 batch(largeCrates,materials.wood,true);batch(smallCrates,materials.wood,true);
 const cargoTrim=[];
 for(const [x,y,z,w,h,d] of largeCrates){
  cargoTrim.push([x,y+h/2+.018,z,w+.035,.035,d+.035,0]);
  for(const side of [-1,1])cargoTrim.push([x+side*(w/2-.08),y,z,.045,h-.04,d+.045,0]);
 }
 batch(cargoTrim,materials.metal);
 for(const [x,y,z,w,h,d] of [...largeCrates,...smallCrates])if(y-h/2<1.1)addCollider(x,z,w,d);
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
  const rim=new T.Mesh(wear(new T.TorusGeometry(.4,.035,5,12)),materials.rust);rim.rotation.x=Math.PI/2;rim.position.set(x,1.2,z);rim.userData.noHit=true;group.add(rim);
 }
 // Industrial silhouettes and a gantry give the map a strong skyline without a heavy mesh budget.
 for(const [x,z,h] of [[-53,-41,13],[-48,42,10],[51,-41,16],[48,42,12]]){
  const chimney=new T.Mesh(wear(new T.CylinderGeometry(.55,.8,h,9)),materials.dark);chimney.position.set(x,h/2,z);chimney.castShadow=true;chimney.userData.noHit=true;group.add(chimney);
  const cap=new T.Mesh(wear(new T.CylinderGeometry(.95,.95,.25,9)),materials.rust);cap.position.set(x,h-.1,z);cap.userData.noHit=true;group.add(cap);
 }
 // Low-poly factory blocks beyond the perimeter create a distant industrial skyline.
 for(const b of [
  {x:-76,z:-64,w:28,h:19,d:24},{x:78,z:-62,w:32,h:23,d:26},
  {x:-78,z:63,w:24,h:16,d:28},{x:76,z:65,w:26,h:21,d:24},
  {x:0,z:-75,w:46,h:14,d:20}
 ]){
  const silhouette=box(b.x,b.h/2,b.z,b.w,b.h,b.d,farFacade,false);silhouette.castShadow=false;silhouette.receiveShadow=false;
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
 }
 // A pair of cross-girders lands directly on the two existing gantry columns.
 for(const z of [-18,18]){
  box(0,8.7,z,36,.24,.28,steelPaint,false);
  box(0,8.48,z,35.5,.08,.34,materials.rust,false);
  for(const x of [-12,-6,0,6,12]){
   box(x,8.28,z,.08,.42,.32,steelPaint,false);
  }
 }
 // Service lines run along the supported side rails rather than floating across the yard.
 for(const x of [-18,18]){
  box(x,5.5,0,.16,.16,36,materials.rust,false);
  box(x,6.0,0,.11,.11,36,steelPaint,false);
 }
 // Extra cargo variation: pallets, steel straps, warning stripes and stacked freight.
 for(const [x,z] of [[-47,-7],[-39,8],[-18,-28],[18,28],[39,-8],[47,7]]){
  box(x,.13,z,2.5,.22,1.8,materials.wood,false);
  for(let k=-1;k<=1;k++)box(x+k*.72,.28,z,.08,.08,1.72,steelPaint,false);
  box(x,1.05,z,1.65,1.35,1.45,materials.wood,false);
  for(const side of [-1,1])box(x+side*.84,1.05,z,.055,1.4,1.52,materials.rust,false);
 }
 // CS-style tactical layout: T approach, open mid, and two distinct site routes.
 const crateWood=materials.wood.clone();crateWood.color.setHex(0x92704f);
 const coverConcrete=materials.curb.clone();coverConcrete.color.setHex(0x8b918b);
 const containerMetal=materials.metal.clone();containerMetal.color.setHex(0x68736f);
 const sandbagMat=materials.mud.clone();sandbagMat.color.setHex(0x81765f);
 const tacticalBrick=materials.brick.clone();tacticalBrick.color.setHex(0x92745e);
 // T spawn exit: a broken approach with a narrow choke before mid.
 for(const z of [-3.25,3.25]){box(-34,1.35,z,23,2.7,.58,tacticalBrick);box(-21.5,1.05,z,5,2.1,.58,coverConcrete);}
 box(-21.5,1.2,-2.25,5,2.4,.58,tacticalBrick);box(-21.5,1.2,2.25,5,2.4,.58,tacticalBrick);
 // Open mid with staggered cover to break long sightlines.
 box(-5,.62,-5,4.8,1.24,1.15,coverConcrete);box(4,.88,5,3.2,1.76,1.35,containerMetal);
 box(0,.52,1.7,2.8,1.04,1.05,sandbagMat);box(-10,.58,7,3.6,1.16,1.05,crateWood);box(10,.58,-7,3.6,1.16,1.05,crateWood);
 // A route: bent passage and compact site.
 box(22.5,1.2,-18.2,11,2.4,.58,tacticalBrick);box(22.5,1.2,-12.2,11,2.4,.58,tacticalBrick);
 box(29.2,1.15,-17.1,3.2,2.3,.65,coverConcrete);box(35,1.15,-22.4,7,2.3,.65,coverConcrete);
 box(39,.58,-28,5.2,1.16,1.05,coverConcrete);box(47,.82,-34,2.4,1.64,2.4,crateWood);
 box(35,.72,-35,3.2,1.44,1.4,containerMetal);box(45,.52,-23,3.8,1.04,1.05,sandbagMat);
 box(39,1.65,-39,5.5,.3,3.2,containerMetal,false);
 // B route is narrower, more enclosed and turns at the factory approach.
 box(22.5,1.2,12.2,11,2.4,.58,tacticalBrick);box(22.5,1.2,18.2,11,2.4,.58,tacticalBrick);
 box(29.2,1.15,17.1,3.2,2.3,.65,coverConcrete);box(35,1.15,22.4,7,2.3,.65,coverConcrete);
 // B-site uses the factory apron for close-quarters fights.
 box(43,.58,27,4.8,1.16,1.05,coverConcrete);box(45,.72,36,3.2,1.44,1.5,crateWood);
 box(35,.72,36,3.2,1.44,1.5,containerMetal);box(47,.52,21,3.8,1.04,1.05,sandbagMat);
 // Pallets and layered sandbags are real cover, not just decoration.
 for(const [x,z] of [[-13,-9],[-13,9],[8,12],[8,-12],[37,-31],[37,31]]){
  box(x,.13,z,2.8,.22,1.9,crateWood,false);for(let k=-1;k<=1;k++)box(x+k*.82,.27,z,.09,.08,1.78,containerMetal,false);
 }
 for(const [x,z] of [[-15,-6],[-15,6],[12,-10],[12,10],[42,-18],[42,18]])for(let row=0;row<2;row++)box(x,.28+row*.34,z+row*.08,2.5,.56,1.05,sandbagMat);
 // Hidden wall easter eggs: weathered tribute posters and a hand-painted Russian slogan.
 const makeWallPoster=(x,y,z,rotation,variant=0)=>{
  const frame=new T.Mesh(new T.BoxGeometry(2.48,3.25,.055),new T.MeshLambertMaterial({color:0x292c28}));
  frame.position.set(x,y,z+(rotation===Math.PI?.055:-.055));frame.rotation.y=rotation;frame.userData.noHit=true;group.add(frame);
  // Serve the original bar photograph through an image proxy with CORS enabled.
  // The source host does not reliably permit WebGL cross-origin texture access.
  const photoUrl="https://wsrv.nl/?url=images.meme-arsenal.com%2F13b8d326afb55813cca72cb171af3c91.jpg&w=512&h=512&fit=cover&output=jpg";
  const photoLoader=new T.TextureLoader();
  photoLoader.setCrossOrigin("anonymous");
  const photoTexture=photoLoader.load(photoUrl,texture=>{
   texture.colorSpace=T.SRGBColorSpace;
   texture.magFilter=T.NearestFilter;
   texture.minFilter=T.NearestFilter;
   texture.generateMipmaps=false;
   texture.needsUpdate=true;
  },undefined,()=>console.warn("Billy bar photograph failed to load from image proxy"));
  photoTexture.magFilter=T.NearestFilter;
  photoTexture.minFilter=T.NearestFilter;
  photoTexture.generateMipmaps=false;
  const photoMaterial=new T.MeshBasicMaterial({map:photoTexture,side:T.DoubleSide});
  const photo=new T.Mesh(new T.PlaneGeometry(2.32,2.18),photoMaterial);
  photo.position.set(x,y+.34,z+(rotation===Math.PI?.095:-.095));photo.rotation.y=rotation;photo.userData.noHit=true;photo.userData.noImpact=true;group.add(photo);
  const labelCanvas=document.createElement("canvas");labelCanvas.width=512;labelCanvas.height=160;
  const c=labelCanvas.getContext("2d");c.fillStyle="#c5b99b";c.fillRect(0,0,512,160);
  c.fillStyle="#282d2a";c.fillRect(12,12,488,136);c.strokeStyle="#d1b16e";c.lineWidth=5;c.strokeRect(20,20,472,120);
  c.fillStyle="#e0c58b";c.textAlign="center";c.textBaseline="middle";c.font="bold 42px sans-serif";
  c.fillText(variant?"BILLY H.":"BILLY HERRINGTON",256,66);
  c.font="bold 20px monospace";c.fillText(variant?"THE LEGEND LIVES":"ANIKI · INDUSTRIAL DISTRICT",256,111);
  const labelTexture=new T.CanvasTexture(labelCanvas);labelTexture.colorSpace=T.SRGBColorSpace;
  const label=new T.Mesh(new T.PlaneGeometry(2.32,.72),new T.MeshBasicMaterial({map:labelTexture,side:T.DoubleSide}));
  label.position.set(x,y-1.12,z+(rotation===Math.PI?.095:-.095));label.rotation.y=rotation;label.userData.noHit=true;label.userData.noImpact=true;group.add(label);
 };
 makeWallPoster(-29,2.35,-45.48,0,0);
 makeWallPoster(29,2.35,45.48,Math.PI,1);
 const makeGraffiti=(x,y,z,rotation)=>{
  const canvas=document.createElement("canvas");canvas.width=768;canvas.height=256;const c=canvas.getContext("2d");
  c.clearRect(0,0,768,256);
  c.save();c.translate(384,128);c.rotate(-.035);
  c.font="900 112px sans-serif";c.textAlign="center";c.textBaseline="middle";
  c.lineJoin="round";c.strokeStyle="rgba(20,22,19,.75)";c.lineWidth=17;c.strokeText("НЕ СДАВАЙСЯ",0,0);
  c.fillStyle="#d7b66e";c.fillText("НЕ СДАВАЙСЯ",0,0);
  c.restore();
  // A few dry-brush breaks make it read as paint on rough concrete.
  for(let i=0;i<24;i++){const px=(i*97+23)%768,py=(i*53+19)%256;c.fillStyle="rgba(34,37,31,.38)";c.fillRect(px,py,8+(i%13),2+(i%4));}
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const paint=new T.Mesh(new T.PlaneGeometry(5.1,1.7),new T.MeshBasicMaterial({map:tex,transparent:true,side:T.DoubleSide,depthWrite:false}));
  paint.position.set(x,y,z);paint.rotation.y=rotation;paint.userData.noHit=true;paint.userData.noImpact=true;group.add(paint);
 };
 makeGraffiti(-57.48,2.25,0,Math.PI/2);
 const makeSiteSign=(letter,x,z)=>{
  const canvas=document.createElement("canvas");canvas.width=128;canvas.height=128;const ctx=canvas.getContext("2d");
  ctx.fillStyle="#202824";ctx.fillRect(0,0,128,128);ctx.strokeStyle="#a98a5d";ctx.lineWidth=7;ctx.strokeRect(5,5,118,118);
  ctx.fillStyle=letter==="A"?"#d6b47a":"#a9c0bd";ctx.font="bold 82px sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(letter,64,68);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
  const plate=new T.Mesh(new T.BoxGeometry(1.35,1.35,.08),new T.MeshBasicMaterial({map:tex}));
  plate.position.set(x,2.45,z);plate.userData.noHit=true;group.add(plate);
 };
 makeSiteSign("A",48,-40.2);makeSiteSign("B",48,40.2);
 // A-site: solid, climbable metal platform with three low concrete treads.
 box(47.5,.55,-29.5,5.2,.2,5.2,containerMetal,true);
 box(41.75,.09,-29.5,1.55,.18,3.2,coverConcrete,true);
 box(43.25,.27,-29.5,1.55,.18,3.2,coverConcrete,true);
 box(44.75,.45,-29.5,1.55,.18,3.2,coverConcrete,true);
 // Industrial access stairs to the B-site freight container (six 24 cm risers).
 for(let i=0;i<6;i++){
  const top=(i+1)*.24,x=40-i*.8;
  box(x,top/2,36,.9,top,1.65,coverConcrete,true);
  box(x,top+.055,36,.94,.11,1.69,steelPaint,false);
 }
 for(const side of [-1,1]){
  box(38,.62,36+side*.91,5.2,.09,.09,steelPaint,false);
  box(38,.31,36+side*.91,5.2,.07,.07,coverTrimMat,false);
 }
 // One global shadow-casting key light handles shadows; this softer arena key adds warm shape without a second shadow pass.
 const arenaFill=new T.HemisphereLight(0xb7c9d3,0x77736a,.54);group.add(arenaFill);
 const arenaKey=new T.DirectionalLight(0xffdfb0,.88);arenaKey.position.set(58,66,-72);arenaKey.castShadow=false;
 arenaKey.shadow.mapSize.set(1024,1024);arenaKey.shadow.camera.left=-68;arenaKey.shadow.camera.right=68;arenaKey.shadow.camera.top=58;arenaKey.shadow.camera.bottom=-58;arenaKey.shadow.camera.near=.1;arenaKey.shadow.camera.far=210;arenaKey.shadow.bias=-.0003;arenaKey.shadow.camera.updateProjectionMatrix();group.add(arenaKey);
 const lightPoints=[
  [-34,5,-10,0xe5b77d,1.15,17],[-5,5,-30,0xd2dce0,.78,15],
  [30,5,8,0xe4ad68,1.1,17],[0,5,31,0xd4dfe0,.82,15],
  [-18,4,15,0xd5e0e3,.68,13],[18,4,-15,0xe0b17a,.72,13]
 ];
 for(const [x,y,z,color,intensity,range] of lightPoints){
  const light=new T.PointLight(color,intensity,range,2);light.position.set(x,y,z);group.add(light);
  const fixture=new T.Mesh(new T.BoxGeometry(.42,.12,.42),new T.MeshBasicMaterial({color}));
  fixture.position.set(x,y+.7,z);fixture.userData.noHit=true;group.add(fixture);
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
  marker.position.set(x,.025,z);marker.userData.noHit=true;group.add(marker);
 }
 // Team spawn points and patrol loops are distributed across the short routes.
 const locations=[[-12,0],[-5,-9],[5,9],[12,0],[34,-27],[42,-34],[48,-23],[33,-36],[34,27],[43,31],[48,23],[47,36],[-29,0],[-24,-7],[-24,7],[14,0]];
 const bots=locations.map(([x,z],i)=>({
  id:"arena-bot-"+String(i+1).padStart(2,"0"),
  archetype:i%7===2?"officer":i%5===1?"sentinel":"patrol",
  at:[x,0,z],yaw:x>0?Math.PI/2:-Math.PI/2,respawn:true,
  route:[[x,0,z],[x+(x>0?-2:2),0,z],[x+(x>0?-2:2),0,z+(z>0?-2:2)],[x,0,z+(z>0?-2:2)]]
 }));
 group.scale.setScalar(MAP_SCALE);group.visible=false;
 const scalePoint=p=>[p[0]*MAP_SCALE,p[1]*MAP_SCALE,p[2]*MAP_SCALE];
 const scaledBots=bots.map(bot=>({...bot,at:scalePoint(bot.at),route:bot.route.map(scalePoint)}));
 const heightAt=(x,z)=>{
  const px=x/MAP_SCALE,pz=z/MAP_SCALE;
  let floor=0;
  const ramp=(sx,sz,dir,count,rise,tread)=>{
   if(Math.abs(px-sx)>1.55)return 0;
   const progress=(dir*(pz-sz)+tread*.5)/(count*tread);
   if(progress<0||progress>1)return 0;
   return Math.max(0,Math.min(1,progress))*rise*MAP_SCALE;
  };
  floor=Math.max(floor,ramp(-42.1,-35.5,1,39,9.24,.5),ramp(42.15,36.5,-1,43,10.3,.5));
  if(pz>-32&&pz<-27){if(px>=45.5&&px<=50.2)floor=Math.max(floor,.65*MAP_SCALE);else if(px>=44&&px<45.5)floor=Math.max(floor,.54*MAP_SCALE);else if(px>=42.5&&px<44)floor=Math.max(floor,.36*MAP_SCALE);else if(px>=41&&px<42.5)floor=Math.max(floor,.18*MAP_SCALE);}
  return floor;
 };
  return {group,sky,addCollider,heightAt,spawns:{player:{position:scalePoint([-50,0,0]),yaw:-Math.PI/2},bots:scaledBots},bounds:{minX:-58*MAP_SCALE,maxX:58*MAP_SCALE,minZ:-46*MAP_SCALE,maxZ:46*MAP_SCALE}};
}