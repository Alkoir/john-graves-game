// Mansion estate tactical map. Legacy industrial geometry remains below the early return for reference.

function createMansion(T,scene,materials,registerCollider){
 const S=.62,group=new T.Group();group.name="Mansion · fortified estate";scene.add(group);
 const mat=(base,color)=>{const m=base.clone();m.color.setHex(color);return m;};
 const stone=mat(materials.brick,0xb2aa98),trim=mat(materials.curb,0xc8bea9),darkStone=mat(materials.dark,0x686b65);
 const roof=mat(materials.roof,0x555d5b),wood=mat(materials.wood,0x746044),metal=mat(materials.metal,0x59625e);
 const glass=new T.MeshStandardMaterial({color:0x526363,roughness:.3,metalness:.12,transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide});
 const warmGlass=new T.MeshBasicMaterial({color:0x94734e});
 const paving=mat(materials.paving||materials.ground,0xb9bbb2),grass=mat(materials.mud||materials.ground,0xa0a99a);
 const unit=new T.BoxGeometry(1,1,1),dummy=new T.Object3D();materials.applyWear?.({isMesh:true,geometry:unit});
 const addCollider=(x,z,w,d,rot=0,b=0,t=4)=>registerCollider(x*S,z*S,w*S,d*S,rot,b*S,t*S);
 const addFloorCollider=(x,z,w,d,b,t)=>{const c=addCollider(x,z,w,d,0,b,t);c.isFloor=true;return c;};
 const box=(x,y,z,w,h,d,m,solid=true,rot=0)=>{
  const o=new T.Mesh(unit,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.y=rot;o.castShadow=true;o.receiveShadow=true;
  if(!solid)o.userData.noHit=true;group.add(o);
  if(solid&&y-h/2<1.1)o.userData.collider=addCollider(x,z,w,d,rot,Math.max(0,y-h/2),y+h/2);
  return o;
 };
 const batch=(items,m)=>{if(!items.length)return;const o=new T.InstancedMesh(unit,m,items.length);items.forEach((p,i)=>{dummy.position.set(p[0],p[1],p[2]);dummy.rotation.y=p[6]||0;dummy.scale.set(p[3],p[4],p[5]);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix);});o.instanceMatrix.needsUpdate=true;o.castShadow=true;o.receiveShadow=true;o.userData.noHit=true;group.add(o);};
 const groundGeometry=new T.PlaneGeometry(116,92);materials.applyWear?.({isMesh:true,geometry:groundGeometry});
 const ground=new T.Mesh(groundGeometry,grass);ground.rotation.x=-Math.PI/2;ground.position.y=-.04;ground.receiveShadow=true;group.add(ground);
 // Walled estate grounds, broad paved court and separate garden paths.
 box(0,-.01,-24,82,.08,27,paving,false);box(0,-.005,0,15,.06,35,paving,false);
 box(0,-.005,24,82,.08,22,paving,false);
 for(const z of [-37.5,-10.5,11.5,35])box(0,.04,z,82,.12,.28,trim,false);
 // Three aligned gate openings per side keep mid and both flank routes connected.
 for(const x of [-42,42]){
  for(const [z,d] of [[-31,14],[-11,14],[11,14],[31,14]])box(x,1.25,z,.5,2.5,d,darkStone);
  for(const z of [-24,-18,-4,4,18,24]){box(x,1.45,z,.85,2.9,.85,trim);box(x,3.05,z,1.1,.25,1.1,darkStone);}
 }
 // Front and rear perimeter walls have real vehicle/person gates, not sealed edges.
 for(const z of [-38,38]){
  box(-25,1.25,z,34,2.5,.5,darkStone);box(25,1.25,z,34,2.5,.5,darkStone);
  for(const x of [-8,-5,5,8]){box(x,1.55,z,.8,3.1,.8,trim);box(x,3.25,z,1.2,.28,1.2,darkStone);}
  box(0,2.95,z,9,.32,.42,metal,false);
  for(let x=-4.5;x<=4.5;x+=.9)box(x,1.35,z,.07,2.1,.07,metal,false);
 }

 // Mansion shell: deliberately segmented walls leave real door and window apertures.
 const wallZ=(x,z,w,y=2.05,h=4.1,t=.65,m=stone)=>{const o=box(x,y,z,w,h,t,m);if(y-h/2>=1.1)addCollider(x,z,w,t,0,y-h/2,y+h/2);return o;};
 const wallX=(x,z,d,y=2.05,h=4.1,t=.65,m=stone)=>{const o=box(x,y,z,t,h,d,m);if(y-h/2>=1.1)addCollider(x,z,t,d,0,y-h/2,y+h/2);return o;};
 const windowZ=(x,z,w=2.5,y=2.45,h=1.55)=>{
  wallZ(x-w/2-.14,z,.28,y,h,.72);wallZ(x+w/2+.14,z,.28,y,h,.72);
  box(x,y-h/2-.12,z,w+.55,.22,.95,trim,false);box(x,y+h/2+.12,z,w+.55,.22,.95,trim,false);
  box(x,y,z-.02,w-.12,h-.12,.035,glass,false);
  box(x,y,z-.39,.09,h,.12,trim,false);box(x,y,z-.39,w,.09,.12,trim,false);
 };
 const windowX=(x,z,w=2.4,y=2.45,h=1.5)=>{
  wallX(x,z-w/2-.14,.28,y,h,.72);wallX(x,z+w/2+.14,.28,y,h,.72);
  box(x,y-h/2-.12,z,.95,.22,w+.55,trim,false);box(x,y+h/2+.12,z,.95,.22,w+.55,trim,false);
  box(x+.02,y,z,.035,h-.12,w-.12,glass,false);
  box(x+.39,y,z,.12,h,.09,trim,false);box(x+.39,y,z,.12,.09,w,false);
 };
 // Ground floor: three true entrances plus recessed window bays.
 // Front facade: two recessed windows and a wide, genuinely open entrance.
 wallZ(-12.125,-10,3.75);wallZ(-4.925,-10,5.65);wallZ(4.925,-10,5.65);wallZ(12.125,-10,3.75);
 windowZ(-9,-10,2.5);windowZ(9,-10,2.5);
 // Rear entrance and matching windows.
 wallZ(-12.125,10,3.75);wallZ(-4.925,10,5.65);wallZ(4.925,10,5.65);wallZ(12.125,10,3.75);
 windowZ(-9,10,2.5);windowZ(9,10,2.5);
 // Side elevations have real window cut-outs instead of glass painted over solid walls.
 for(const x of [-14,14]){
  if(x===14){
   // A real side service entrance lines up with the garage-side garden path.
   wallX(x,-9.6875,.625);wallX(x,-6.5625,.625);
  }else wallX(x,-8.125,3.75);
  wallX(x,0,7.5);wallX(x,8.125,3.75);
  windowX(x,-5,2.5);windowX(x,5,2.5);
 }
 box(13.62,2.05,-9.35,.2,4.1,.2,trim,false);box(13.62,2.05,-6.9,.2,4.1,.2,trim,false);
 box(13.62,4.0,-8.125,.2,.2,2.65,trim,false);
 // Deep stone portal and visible open doorway.
 box(-2.12,2.1,-10.38,.24,4.2,.22,trim,false);box(2.12,2.1,-10.38,.24,4.2,.22,trim,false);box(0,3.95,-10.48,4.5,.3,.32,darkStone,false);
 // Door leafs are omitted: this is a permanently open tactical entrance.
 // Interior partitions form rooms and cross-corridors, not a hollow shell.
 box(-6,2.05,-2, .35,4.1,13,stone);box(6,2.05,2,.35,4.1,10,stone);
 box(0,2.05,3,12,4.1,.35,stone);box(0,2.05,-3,4.8,4.1,.35,stone);
 // Door gaps in the partitions; lintels and jambs frame them without blocking movement.
 for(const z of [-3,3]){box(-6,1.9,z,.18,3.8,.75,trim,false);box(-6,1.9,z,.18,3.8,.75,trim,false);}
 // Main first-floor slab and upper floor. The upper slab is a real walkable collider.
 box(0,4.05,0,27.2,.3,19.2,trim,false);addFloorCollider(0,0,27.2,19.2,4.0,4.2);
 // Second-storey walls with windows and a central balcony door.
 const upperY=6.15,upperH=3.9;
 // Upper front wall keeps a central balcony doorway open.
 wallZ(-12.125,-10,3.75,upperY,upperH);wallZ(-5.625,-10,4.25,upperY,upperH);wallZ(5.625,-10,4.25,upperY,upperH);wallZ(12.125,-10,3.75,upperY,upperH);
 windowZ(-9,-10,2.5,upperY,1.55);windowZ(9,-10,2.5,upperY,1.55);
 wallZ(-12.125,10,3.75,upperY,upperH);wallZ(-5.625,10,4.25,upperY,upperH);wallZ(5.625,10,4.25,upperY,upperH);wallZ(12.125,10,3.75,upperY,upperH);
 windowZ(-9,10,2.5,upperY,1.55);windowZ(9,10,2.5,upperY,1.55);
 for(const x of [-14,14]){
  wallX(x,-8.125,3.75,upperY,upperH);wallX(x,0,7.5,upperY,upperH);wallX(x,8.125,3.75,upperY,upperH);
  windowX(x,-5,2.5,upperY,1.55);windowX(x,5,2.5,upperY,1.55);
 }
 // Interior upper partitions, openings kept at the ends for circular movement.
 box(-5,6.15,1,.3,3.9,13,stone);addCollider(-5,1,.3,13,0,4.2,8.1);
 box(5,6.15,-1,.3,3.9,13,stone);addCollider(5,-1,.3,13,0,4.2,8.1);
 // Mansion interior finish: lower walnut wainscoting, pale plaster above.
 const panelWood=mat(materials.wood,0x927653);
 const plaster=new T.MeshStandardMaterial({color:0xd8d0bd,roughness:.96,metalness:0});
 const innerTrim=mat(materials.curb,0xb8a98e);
 const wallFinish=(axis,coord,start,end,floorY,side=1)=>{
  const len=end-start,mid=(start+end)/2;
  if(axis==="x"){
   box(mid,floorY+.68,coord+side*.345,len-.12,1.28,.055,panelWood,false);
   box(mid,floorY+2.65,coord+side*.345,len-.12,2.55,.055,plaster,false);
   box(mid,floorY+1.36,coord+side*.39,len-.08,.12,.09,innerTrim,false);
   box(mid,floorY+.08,coord+side*.39,len-.08,.16,.09,innerTrim,false);
  }else{
   box(coord+side*.345,floorY+.68,mid,.055,1.28,len-.12,panelWood,false);
   box(coord+side*.345,floorY+2.65,mid,.055,2.55,len-.12,plaster,false);
   box(coord+side*.39,floorY+1.36,mid,.09,.12,len-.08,innerTrim,false);
   box(coord+side*.39,floorY+.08,mid,.09,.16,len-.08,innerTrim,false);
  }
 };
 // Ground-floor exterior wall segments: inner faces only, leaving every window aperture clear.
 for(const [x,w] of [[-12.125,3.75],[-4.925,5.65],[4.925,5.65],[12.125,3.75]]){
  wallFinish("x",-10,x-w/2,x+w/2,0,1);
  wallFinish("x",10,x-w/2,x+w/2,0,-1);
 }
 for(const x of [-14,14])for(const [z,d] of [[-8.125,3.75],[0,7.5],[8.125,3.75]])wallFinish("z",x,z-d/2,z+d/2,0,x<0?1:-1);
 // Upper floor interior finish uses the same restrained estate palette.
 for(const [x,w] of [[-12.125,3.75],[-5.625,4.25],[5.625,4.25],[12.125,3.75]]){
  wallFinish("x",-10,x-w/2,x+w/2,4.2,1);
  wallFinish("x",10,x-w/2,x+w/2,4.2,-1);
 }
 for(const x of [-14,14])for(const [z,d] of [[-8.125,3.75],[0,7.5],[8.125,3.75]])wallFinish("z",x,z-d/2,z+d/2,4.2,x<0?1:-1);
 // Room partitions get the same two-tone finish on both sides.
 for(const x of [-6,6])for(const side of [-1,1]){
  box(x+side*.2,.72,0,.055,1.3,12.7,panelWood,false);
  box(x+side*.2,2.68,0,.055,2.55,12.7,plaster,false);
  box(x+side*.24,1.4,0,.08,.12,12.7,innerTrim,false);
 }
 for(const z of [-3,3])for(const side of [-1,1]){
  box(0,.72,z+side*.2,11.8,1.3,.055,panelWood,false);
  box(0,2.68,z+side*.2,11.8,2.55,.055,plaster,false);
  box(0,1.4,z+side*.24,11.8,.12,.08,innerTrim,false);
 }
 // Door casings add depth to the interior openings.
 for(const [x,z] of [[-6,-3],[-6,3],[6,-1],[0,-10],[0,10]]){
  box(x-1.05,2.05,z,.14,4.1,.2,innerTrim,false);
  box(x+1.05,2.05,z,.14,4.1,.2,innerTrim,false);
  box(x,4.02,z,2.25,.16,.22,innerTrim,false);
 }
 // Ceiling beams and warm pendant fixtures make the upper floor feel inhabited.
 for(const z of [-7,-2,3,7])box(0,7.98,z,26,.18,.24,wood,false);
 for(const x of [-9,0,9]){
  box(x,7.72,0,.08,.48,.08,metal,false);
  const shade=new T.Mesh(new T.CylinderGeometry(.42,.62,.24,8),warmGlass);shade.position.set(x,7.43,0);group.add(shade);
  const glow=new T.PointLight(0xffc98b,.52,8,2);glow.position.set(x,7.15,0);group.add(glow);
 }
 // Roof, raised parapet and gable silhouettes.
 box(0,8.25,0,29,.35,21,roof,false);
 // Light plaster underside replaces the featureless dark ceiling inside the attic room.
 box(0,8.04,0,28.5,.05,20.5,plaster,false);
 const roofAngle=Math.atan2(2.0,11.2);
 for(const side of [-1,1]){
  const panel=new T.Mesh(new T.PlaneGeometry(30,12),new T.MeshStandardMaterial({map:roof.map,color:0xffffff,roughness:.88,side:T.DoubleSide}));
  panel.position.set(0,9.28,side*5.6);panel.rotation.x=side<0?Math.PI/2-roofAngle:Math.PI/2+roofAngle;panel.castShadow=true;panel.receiveShadow=true;panel.userData.noHit=true;group.add(panel);
 }
 for(const x of [-14,14])box(x,8.55,0,.55,.55,21,trim,false);
 for(const z of [-10,10])box(0,8.55,z,29,.55,.55,trim,false);
 const gable=(x,z,rot=0)=>{const shape=new T.Shape();shape.moveTo(-7,0);shape.lineTo(0,2.1);shape.lineTo(7,0);shape.closePath();const geo=new T.ShapeGeometry(shape);materials.applyWear?.({isMesh:true,geometry:geo});const mesh=new T.Mesh(geo,stone);mesh.position.set(x,8.4,z);mesh.rotation.y=rot;mesh.castShadow=true;group.add(mesh);};
 gable(0,-10.15);gable(0,10.15,Math.PI);
 // Accessible interior staircase: stepped visuals plus a continuous walkable ramp surface.
 for(let i=0;i<15;i++){const y=(i+1)*.28,z=7-i*.62;box(9.3,y-.09,z,2.6,.18,.68,trim,false);}
 const ramp=new T.Mesh(new T.PlaneGeometry(2.5,9.2),new T.MeshLambertMaterial({color:0x777064,side:T.DoubleSide}));ramp.position.set(9.3,2.1,2.65);ramp.rotation.x=Math.PI/2+Math.atan2(4.2,9.2);ramp.userData.noHit=true;group.add(ramp);
 // Stair stringers and handrails follow the slope; spaced balusters remain see-through.
 const stairAngle=Math.atan2(4.2,9.2),stairLength=Math.hypot(4.2,9.2);
 for(const x of [8.02,10.58]){
  const stringer=box(x,2.05,2.4,.18,.28,stairLength,wood,false);stringer.rotation.x=stairAngle;
  addCollider(x,2.4,.2,stairLength,0,.15,4.55);
  const rail=box(x,2.55,2.4,.13,.13,stairLength,innerTrim,false);rail.rotation.x=stairAngle;
  for(let i=0;i<8;i++){
   const z=6.35-i*1.12,y=.42+i*.53;
   box(x,y,z,.075,1.45,.075,wood,false);
  }
 }
 // Balcony opens from the upper front hall, with low balustrade gaps for firing.
 box(0,4.12,-13.15,13,.22,4.8,trim,false);addFloorCollider(0,-13.15,13,4.8,4.0,4.24);
 for(const x of [-6.2,-3.1,0,3.1,6.2]){box(x,4.75,-15.45,.16,1.05,.16,trim,false);addCollider(x,-15.45,.16,.16,0,4.2,5.3);}
 box(0,5.23,-15.45,12.5,.16,.18,trim,false);addCollider(0,-15.45,12.5,.18,0,4.2,5.31);
 // Main terrace on the courtyard side with stairs down to the paving.
 box(0,.12,-11.8,19,.24,3.2,trim,false);addFloorCollider(0,-11.8,19,3.2,0,.24);
 for(let i=0;i<4;i++){const top=.16+i*.08,z=-14.1-i*.55;box(0,top/2,z,18,top,.55,trim,false);addFloorCollider(0,z,18,.55,0,top);}
 // Cornices, pilasters and facade depth.
 for(const x of [-13.5,-9,-4.5,0,4.5,9,13.5]){box(x,3.95,-10.42,.34,4,.28,trim,false);box(x,8.05,-10.42,.34,3.8,.28,trim,false);}
 for(const z of [-9,-4,1,6,9])for(const x of [-14.36,14.36])box(x,4,z,.25,8,.34,trim,false);
 box(0,4.18,-10.45,28.5,.28,.5,trim,false);box(0,8.22,-10.45,29,.3,.55,trim,false);
 // First-floor furniture: a lounge, sideboard and bookcase create recognisable room roles.
 const sofa=(x,z,rot=0)=>{
  const base=box(x,.55,z,3.25,1.05,1.25,wood,true,rot);
  box(x,1.18,z+.48,3.25,.9,.28,wood,false,rot);
  for(const side of [-1,1])box(x+side*1.48,.88,z, .3,.75,1.25,wood,false,rot);
  for(const side of [-1,0,1])box(x+side*.96,1.13,z-.12,.92,.2,.92,trim,false,rot);
  return base;
 };
 sofa(-9,-5.5);
 box(-9,.38,-2.9,2.0,.12,1.2,wood,true);box(-9,.78,-2.9,1.85,.12,1.05,trim,false);
 // Bookcase against the west wall, with visible shelves and book spines.
 box(-12.15,1.3,-1.5,.55,2.6,3.0,wood,true);
 for(const y of [.48,1.18,1.88,2.55])box(-11.82,y,-1.5,.16,.09,2.8,trim,false);
 for(let i=0;i<12;i++)box(-11.72,.82+(i%3)*.7,-2.65+Math.floor(i/3)*.42,.12,.46,.26,[wood,trim,darkStone][i%3],false);
 // A compact armchair and side table finish the second ground-floor room.
 box(9,.52,-5.2,1.45,1.0,1.35,wood,true);
 box(9,1.12,-5.75,1.45,.85,.22,wood,false);
 box(10.05,.78,-5.2,.18,.58,1.35,trim,false);
 box(7.35,.42,-5.2,.7,.12,.7,wood,true);
 // Upstairs: a billiard table becomes waist-high central cover, with desks and wardrobes in the side rooms.
 box(0,4.63,0,3.65,.78,2.05,wood,true);addCollider(0,0,3.65,2.05,0,4.2,5.3);
 box(0,5.06,0,3.45,.18,1.85,new T.MeshStandardMaterial({color:0x385443,roughness:.9}),false);
 for(const x of [-1.82,1.82])for(const z of [-.98,.98])box(x,4.43,z,.22,.55,.22,wood,true);
 for(const x of [-9,9]){
  box(x,4.72,1.8,2.6,.9,1.1,wood,true);addCollider(x,1.8,2.6,1.1,0,4.2,5.2);
  box(x,5.2,1.8,2.5,.12,1.0,trim,false);
  box(x<0?-12:12,5.35,5.8,1.0,2.3,.75,wood,true);addCollider(x<0?-12:12,5.8,1,.75,0,4.2,6.5);
 }
 // Billiard rails, pockets and a few balls are lightweight visual details.
 for(const x of [-1.72,1.72])box(x,5.2,0,.16,.22,2.0,trim,false);
 for(const z of [-.92,.92])box(0,5.2,z,3.55,.22,.16,trim,false);
 for(const [x,z,c] of [[-.7,-.25,0xe8d7ae],[.1,.25,0x9d4739],[.85,-.3,0xd1c8b0]]){
  const ball=new T.Mesh(new T.SphereGeometry(.075,8,6),new T.MeshStandardMaterial({color:c,roughness:.55}));ball.position.set(x,5.19,z);group.add(ball);
 }
 // A pair of rugs break up the bare floors without adding collision.
 const rugMat=new T.MeshStandardMaterial({color:0x665447,roughness:1});
 const rug=new T.Mesh(new T.PlaneGeometry(4.2,2.8),rugMat);rug.rotation.x=-Math.PI/2;rug.position.set(-9,.035,-4);rug.userData.noHit=true;group.add(rug);
 const upperRug=new T.Mesh(new T.PlaneGeometry(5.2,3.4),new T.MeshStandardMaterial({color:0x75644d,roughness:1}));upperRug.rotation.x=-Math.PI/2;upperRug.position.set(0,4.225,-5);upperRug.userData.noHit=true;group.add(upperRug);
 // Side wings and service buildings, each with interior access and multiple exits.
 const wing=(cx,cz,w=13,d=13)=>{
  box(cx-4,2,cz-d/2,w-8,4,.6,stone);box(cx+4,2,cz-d/2,w-8,4,.6,stone);
  box(cx,3.78,cz-d/2,w,.44,.65,trim,false);
  box(cx,2,cz+d/2,w,4,.6,stone);
  box(cx-w/2,2,cz,.6,4,d,stone);box(cx+w/2,2,cz,.6,4,d,stone);
  box(cx,4.12,cz,w+.5,.24,d+.5,roof,false);addCollider(cx,cz,w,d,0,4.0,4.24);
  // side doors and windows as readable openings cut into the front facade
  box(cx-3.5,2,cz-d/2,5,4,.6,stone);box(cx+3.5,2,cz-d/2,5,4,.6,stone);
  box(cx,3.65,cz-d/2,2,.7,.65,trim,false);
  box(cx,2,cz-d/2-.02,1.9,2.9,.04,glass,false);
 };
 wing(-29,-8,13,15);wing(29,-8,13,15);wing(-29,15,12,12);wing(29,15,12,12);
 // East service garage: wide open vehicle door, rear personnel exit and a covered apron.
 const garageWall=(x,z,w)=>box(x,1.9,z,w,3.8,.55,stone);
 garageWall(23.4,-30,3.2);garageWall(34.6,-30,3.2);
 garageWall(24.6,-18,5.2);garageWall(33.4,-18,5.2);
 box(22.5,1.9,-24,.55,3.8,12,stone);box(35.5,1.9,-24,.55,3.8,12,stone);
 box(29,4,-24,14,.35,12.5,roof,false);
 // Rear personnel door is framed and open to the side garden route.
 box(29,3.55,-18,.18,.5,.2,trim,false);
 box(28.05,1.9,-18,.14,3.8,.2,trim,false);box(29.95,1.9,-18,.14,3.8,.2,trim,false);
 // Raised lintel slats above the open vehicle entrance.
 for(let y=3.1;y<=3.7;y+=.2)box(29,y,-30,7.3,.055,.12,metal,false);
 // Garage equipment and a workbench provide waist-high cover inside.
 box(25,.75,-22,1.8,1.5,1.0,metal,true);
 box(33,.62,-25,2.4,1.2,.8,wood,true);
 box(33,.1,-25,2.6,.18,1.0,trim,false);
 // Paved service path links the garage exit to the new side entrance.
 box(20,.05,-16,2.2,.1,9,paving,false);
 box(17,.05,-11.5,4.2,.1,7,paving,false);
 for(const z of [-20,-12])box(20,1.65,z,.22,3.3,.22,trim,false);
 // Covered garden arcades, arches and connecting passageways between wings.
 const arch=(x,z,rot=0)=>{const g=new T.TorusGeometry(1.65,.19,7,20,Math.PI);const m=new T.Mesh(g,trim);m.position.set(x,2.45,z);m.rotation.y=rot;m.userData.noHit=true;group.add(m);};
 for(const x of [-21,21]){box(x,1.8,-20,.45,3.6,.45,trim,false);box(x,1.8,-15,.45,3.6,.45,trim,false);arch(x,-17.5);}
 // Garden paths, low walls, beds, clipped hedges and scattered trees.
 for(const x of [-35,-23,23,35])box(x,.04,3,2.8,.12,34,paving,false);
 const beds=[[-35,-13],[-23,-13],[23,-13],[35,-13],[-35,20],[-23,20],[23,20],[35,20]];
 for(const [x,z] of beds){box(x,.12,z,4,.24,5,darkStone,false);box(x,.27,z,3.5,.16,4.5,grass,false);}
 const hedgeMat=new T.MeshLambertMaterial({color:0x596c51});
 for(const [x,z] of [[-37,-4],[-33,8],[-25,-3],[-21,9],[21,-3],[25,9],[33,-4],[37,8],[-35,28],[35,28]]){
  box(x,.65,z,3.4,1.3,.7,hedgeMat,false);
 }
 // Angular, narrow-canopy trees fit the estate's austere architectural language.
 const treePositions=[[-38,-29],[-28,-30],[-17,-32],[17,-32],[28,-30],[38,-29],[-38,29],[-28,31],[28,31],[38,29]];
 const trunkGeo=new T.CylinderGeometry(.18,.28,2.7,7),crownGeo=new T.ConeGeometry(1.08,2.55,7,2);
 const trunkInstances=new T.InstancedMesh(trunkGeo,wood,treePositions.length),crownInstances=new T.InstancedMesh(crownGeo,new T.MeshLambertMaterial({color:0x63745b}),treePositions.length);
 treePositions.forEach(([x,z],i)=>{dummy.position.set(x,1.35,z);dummy.scale.set(1,1,1);dummy.rotation.set(0,0,0);dummy.updateMatrix();trunkInstances.setMatrixAt(i,dummy.matrix);
  dummy.position.set(x,3.45,z);dummy.scale.set(1,1,1);dummy.rotation.set(0,(i%3)*.38,0);dummy.updateMatrix();crownInstances.setMatrixAt(i,dummy.matrix);
  addCollider(x,z,.75,.75,0,0,2.7);
 });
 trunkInstances.instanceMatrix.needsUpdate=true;crownInstances.instanceMatrix.needsUpdate=true;
 trunkInstances.castShadow=true;trunkInstances.receiveShadow=true;crownInstances.castShadow=true;crownInstances.receiveShadow=true;crownInstances.userData.noHit=true;
 group.add(trunkInstances,crownInstances);
 // Low garden walls and fence lines create cover without sealing flank routes.
 for(const x of [-40,-18,18,40]){box(x,.55,0,2.8,1.1,1.0,trim);box(x,.55,22,2.8,1.1,1.0,trim);}
 for(const z of [-30,-18,18,30]){box(-40,.55,z,1,1.1,3,trim);box(40,.55,z,1,1.1,3,trim);}
 // Courtyard driveway and hard cover break the long fence-line sight.
 box(-22,.08,-25,13,.12,7,darkStone,false);
 // Low-poly parked estate car: body, cabin, glass and four wheels.
 box(-22,.78,-25,4.8,1.05,2.2,metal,true);
 box(-22,1.52,-25,2.55,.78,1.92,wood,false);
 box(-22,1.55,-24.02,2.25,.58,.035,glass,false);box(-22,1.55,-25.98,2.25,.58,.035,glass,false);
 for(const x of [-23.55,-20.45])for(const z of [-26.12,-23.88]){
  const wheel=new T.Mesh(new T.CylinderGeometry(.43,.43,.22,10),new T.MeshStandardMaterial({color:0x202321,roughness:1}));
  wheel.position.set(x,.48,z);wheel.rotation.x=Math.PI/2;wheel.userData.noHit=true;group.add(wheel);
 }
 // Concrete planters, a portable generator and stacked pallets create staggered cover.
 for(const [x,z] of [[-13,-25],[13,-25],[17,-20],[17,-29]])box(x,.62,z,3.0,1.24,1.35,darkStone,true);
 box(23,.68,-26,1.7,1.35,1.25,metal,true);
 box(23,.95,-26,.95,.35,1.28,warmGlass,false);
 for(let i=0;i<4;i++)box(28,.22+i*.28,-27,2.4,.22,.9,wood,true);
 // Two outer flanking routes and a central courtyard sightline. Cover breaks spawn-to-spawn shots.
 for(const [x,z,w,d,h] of [[-8,-25,4,1.4,1.25],[8,-25,4,1.4,1.25],[-8,23,4,1.4,1.25],[8,23,4,1.4,1.25],[-19,-25,2.5,2.5,1.3],[19,-25,2.5,2.5,1.3],[-19,25,2.5,2.5,1.3],[19,25,2.5,2.5,1.3]])box(x,h/2,z,w,h,d,stone);
 // Cheap baked-style contact shadows under selected cover and tree bases (one draw call).
 const contactPositions=[[-12,-31,1.35,.8],[12,-31,1.35,.8],[-12,31,1.35,.8],[12,31,1.35,.8],[-30,-25,1.5,.9],[30,-25,1.5,.9],[-30,25,1.5,.9],[30,25,1.5,.9],...treePositions.map(([x,z])=>[x,z,1.05,.8])];
 const contactGeo=new T.CircleGeometry(1,12),contactMat=new T.MeshBasicMaterial({color:0x252823,transparent:true,opacity:.19,depthWrite:false});
 const contacts=new T.InstancedMesh(contactGeo,contactMat,contactPositions.length);
 contactPositions.forEach(([x,z,sx,sz],i)=>{dummy.position.set(x,.04,z);dummy.rotation.set(-Math.PI/2,0,0);dummy.scale.set(sx,sz,1);dummy.updateMatrix();contacts.setMatrixAt(i,dummy.matrix);});
 contacts.instanceMatrix.needsUpdate=true;contacts.renderOrder=1;contacts.userData.noHit=true;group.add(contacts);
 // Site plaques and warm courtyard lamps.
 const sign=(letter,x,z)=>{const c=document.createElement("canvas");c.width=128;c.height=128;const q=c.getContext("2d");q.fillStyle="#252b28";q.fillRect(0,0,128,128);q.strokeStyle="#c5ad83";q.lineWidth=7;q.strokeRect(5,5,118,118);q.fillStyle="#d7c49f";q.font="bold 82px sans-serif";q.textAlign="center";q.textBaseline="middle";q.fillText(letter,64,68);const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;const o=new T.Mesh(new T.PlaneGeometry(1.2,1.2),new T.MeshBasicMaterial({map:tx}));o.position.set(x,2.1,z);o.userData.noHit=true;group.add(o);};
 sign("A",35,-33);sign("B",35,33);
 const lamps=[[-8,-24],[8,-24],[-8,24],[8,24],[-30,-20],[30,-20],[-30,22],[30,22]];
 const litLampIndices=new Set([0,3,6]);
 lamps.forEach(([x,z],i)=>{box(x,3.5,z,.18,7,.18,metal,false);box(x,7,z,.7,.14,.7,warmGlass,false);
  if(litLampIndices.has(i)){const l=new T.PointLight(0xffd09a,.8,12,2);l.position.set(x,6.7,z);group.add(l);}
 });
 // Perimeter garrison sheds and gates create alternate approaches rather than dead ends.
 // Open team approach aprons outside the three estate gates.
 // Small crates, benches and stone planters as reliable head/chest cover.
 for(const [x,z] of [[-12,-31],[12,-31],[-12,31],[12,31],[-30,-25],[30,-25],[-30,25],[30,25]]){box(x,.55,z,2.4,1.1,1.2,wood);box(x,1.15,z,2.45,.12,1.25,trim,false);}
 // Decorative roof details, chimneys and roof overhang.
 for(const x of [-9,9]){box(x,9.5,-3,1.1,2.1,1.1,stone,false);box(x,10.6,-3,1.45,.2,1.45,trim,false);}
 // Pitched roof panels above the attic slab form a clear gabled silhouette.
 // Background rooflines, chimneys and tree silhouettes beyond the perimeter.
 const farMat=new T.MeshLambertMaterial({color:0x59645f});
 const farRoof=new T.MeshLambertMaterial({color:0x424b49});
 for(const [x,z,w,d,h] of [[-54,-47,12,8,8],[-36,-50,10,7,6],[0,-53,15,8,9],[37,-50,11,7,7],[55,-43,10,8,6],[-55,45,13,8,7],[-30,49,12,8,8],[8,51,14,8,6],[42,48,12,8,9]]){
  box(x,h/2,z,w,h,d,farMat,false);
  const cap=box(x,h+.25,z,w+1,.5,d+1,farRoof,false);
  cap.rotation.z=(x%2?-.08:.08);
 }
 for(const [x,z] of [[-49,-42],[-44,46],[48,-46],[53,44],[-12,54],[18,-54]]){
  const silhouette=new T.Mesh(new T.ConeGeometry(2.2,7,6),farMat);silhouette.position.set(x,3.5,z);silhouette.userData.noHit=true;group.add(silhouette);
 }
 // Outer sky dome, seamless directional shader reused from the previous arena.
 const skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,toneMapped:false,vertexShader:"varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",fragmentShader:"varying vec3 v;void main(){float h=clamp((v.y+.08)/1.08,0.,1.);vec3 c=mix(vec3(.52,.57,.57),vec3(.22,.31,.37),smoothstep(0.,1.,h));float n=sin(v.x*31.+sin(v.z*18.))*sin(v.z*23.);c+=n*.008;gl_FragColor=vec4(c,1.);}"});const sky=new T.Mesh(new T.SphereGeometry(190,40,24),skyMat);sky.position.y=-8;sky.renderOrder=-100;sky.userData.noHit=true;group.add(sky);
 // Map-local fill lifts dark corners without flattening the facade contrast.
 const fill=new T.HemisphereLight(0xe3edf0,0x777365,1.12);group.add(fill);
 const key=new T.DirectionalLight(0xffe3c2,1.12);key.position.set(-34,58,-42);key.castShadow=false;group.add(key);
 // Walkable ground-level route stays at y=0; the mansion stair is a continuous ramp.
 const heightAt=(x,z)=>{const px=x/S,pz=z/S;let h=0;if(Math.abs(px-9.3)<1.45&&pz<=7&&pz>=-2.2){const p=(7-pz)/9.2;h=Math.max(0,Math.min(1,p))*4.2*S;}return h;};
 group.scale.setScalar(S);group.visible=false;
 const scalePoint=p=>p.map(v=>v*S);
 const botSpots=[[-50,-20],[-50,0],[-50,20],[-34,-30],[-34,30],[-22,-18],[-22,18],[-8,-31],[8,-31],[-8,31],[8,31],[20,-24],[20,24],[36,-16],[36,16],[50,0]];
 const bots=botSpots.map(([x,z],i)=>({id:"arena-bot-"+String(i+1).padStart(2,"0"),archetype:i%6===2?"officer":i%4===1?"sentinel":"patrol",at:scalePoint([x,0,z]),yaw:x>0?Math.PI/2:-Math.PI/2,respawn:true,route:[[x,0,z],[x+(x>0?-3:3),0,z],[x+(x>0?-3:3),0,z+(z>0?-3:3)],[x,0,z+(z>0?-3:3)]].map(scalePoint)}));
 return {group,sky,addCollider,heightAt,spawns:{player:{position:scalePoint([-50,0,0]),yaw:-Math.PI/2},bots},bounds:{minX:-58*S,maxX:58*S,minZ:-46*S,maxZ:46*S}};
}

export function createArena(T,scene,materials,registerCollider){return createMansion(T,scene,materials,registerCollider);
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
   if(Math.abs(px-sx)>2.35)return 0;
   const progress=(dir*(pz-sz)+tread)/(count*tread);
   if(progress<0||progress>1)return 0;
   return Math.max(0,Math.min(1,progress))*rise*MAP_SCALE;
  };
  floor=Math.max(floor,ramp(-42.1,-35.5,1,39,9.24,.5),ramp(42.15,36.5,-1,43,10.3,.5));
  if(pz>-32&&pz<-27){if(px>=45.5&&px<=50.2)floor=Math.max(floor,.65*MAP_SCALE);else if(px>=44&&px<45.5)floor=Math.max(floor,.54*MAP_SCALE);else if(px>=42.5&&px<44)floor=Math.max(floor,.36*MAP_SCALE);else if(px>=41&&px<42.5)floor=Math.max(floor,.18*MAP_SCALE);}
  return floor;
 };
  return {group,sky,addCollider,heightAt,spawns:{player:{position:scalePoint([-50,0,0]),yaw:-Math.PI/2},bots:scaledBots},bounds:{minX:-58*MAP_SCALE,maxX:58*MAP_SCALE,minZ:-46*MAP_SCALE,maxZ:46*MAP_SCALE}};
}