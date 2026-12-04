// Kronburg depot environment pass: architecture, rail yard, vertical silhouettes and story props.
export function createDepotDetails(T,scene,materials){
 const made=[],dummy=new T.Object3D(),unitBox=new T.BoxGeometry(1,1,1);
 const add=o=>{o.userData.noHit=true;scene.add(o);made.push(o);return o;};
 const batch=(geo,mat,items)=>{
  if(!items.length)return;
  const m=new T.InstancedMesh(geo,mat,items.length);
  items.forEach((v,i)=>{dummy.position.set(v.x,v.y,v.z);dummy.rotation.set(v.rx||0,v.ry||0,v.rz||0);dummy.scale.set(v.w,v.h,v.d);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);});
  m.instanceMatrix.needsUpdate=true;m.castShadow=false;m.receiveShadow=true;return add(m);
 };
 const B=(x,y,z,w,h,d,mat,ry=0)=>batch(unitBox,mat,[{x,y,z,w,h,d,ry}]);
 const front=-18.12;
 // Main warehouse facade: stone lintels, recessed panes, heavy timber loading doors.
 const winXs=[-21.2,-8.8],frames=[],sills=[],lintels=[],bars=[];
 for(const x of winXs){
  const y=7.55,w=1.65,h=1.9,z=front-.16;
  frames.push({x:x-w/2-.065,y,z,w:.13,h:h+.25,d:.2},{x:x+w/2+.065,y,z,w:.13,h:h+.25,d:.2},
   {x,y:y-h/2-.06,z,w:w+.25,h:.12,d:.2},{x,y:y+h/2+.06,z,w:w+.25,h:.12,d:.2});
  sills.push({x,y:y-h/2-.18,z:front-.25,w:w+.48,h:.18,d:.48});
  lintels.push({x,y:y+h/2+.18,z:front-.24,w:w+.42,h:.18,d:.4});
  bars.push({x,y,z:front-.29,w:.045,h:h,d:.045},{x,y,z:front-.3,w:w,h:.045,d:.045});
 }
 batch(unitBox,materials.rust,frames);batch(unitBox,materials.roof,sills);batch(unitBox,materials.dark,lintels);batch(unitBox,materials.metal,bars);
 const darkGlass=new T.MeshBasicMaterial({color:0x172321,side:T.DoubleSide}),warmGlass=new T.MeshBasicMaterial({color:0xb17a43,side:T.DoubleSide});
 winXs.forEach((x,i)=>{const p=new T.Mesh(new T.PlaneGeometry(1.65,1.9),i?warmGlass:darkGlass);p.position.set(x,7.55,front-.12);add(p);if(i){const l=new T.PointLight(0xe6a94c,.85,7,2);l.position.set(x,7.2,front+1.25);add(l);}});
 // Loading entrance with two timber leaves, cross braces and a steel lintel.
 const doorX=-15,doorZ=front-.24;
 batch(unitBox,materials.wood,[{x:doorX-.77,y:2.0,z:doorZ,w:1.48,h:3.8,d:.18},{x:doorX+.77,y:2.0,z:doorZ,w:1.48,h:3.8,d:.18}]);
 const doorTrim=[{x:doorX,y:.12,z:doorZ-.12,w:3.45,h:.22,d:.35},{x:doorX-1.65,y:2.05,z:doorZ-.12,w:.18,h:4.15,d:.35},{x:doorX+1.65,y:2.05,z:doorZ-.12,w:.18,h:4.15,d:.35},{x:doorX,y:4.13,z:doorZ-.12,w:3.5,h:.22,d:.35}];
 batch(unitBox,materials.metal,doorTrim);
 const doorBars=[];for(let i=0;i<9;i++)doorBars.push({x:doorX-1.35+i*.34,y:2,z:doorZ-.25,w:.035,h:3.55,d:.035});batch(unitBox,materials.dark,doorBars);
 // Stone cornice, parapet, brick pilasters and drainpipes break the long flat wall.
 batch(unitBox,materials.roof,[{x:-15,y:13.05,z:front-.04,w:18.9,h:.42,d:.72},{x:-15,y:12.7,z:front-.33,w:18.6,h:.1,d:.2},{x:-15,y:13.04,z:-6.05,w:18.9,h:.42,d:.7}]);
 const pilasters=[];for(let i=0;i<7;i++)pilasters.push({x:-23.5+i*2.85,y:6.4,z:front-.12,w:.19,h:12.7,d:.28});batch(unitBox,materials.dark,pilasters);
 for(const x of [-23.55,-6.45]){
  const pipe=new T.Mesh(new T.CylinderGeometry(.07,.07,12.4,8),materials.rust);pipe.position.set(x,6.2,front-.28);add(pipe);
  const clips=[];for(let y=1;y<12;y+=1.8)clips.push({x:x+.05,y,z:front-.29,w:.22,h:.055,d:.12});batch(unitBox,materials.metal,clips);
 }
 // Painted warehouse signage and period-style warning posters generated locally.
 function signTexture(title,sub,accent){
  const c=document.createElement("canvas");c.width=512;c.height=192;const x=c.getContext("2d");
  x.fillStyle="#242722";x.fillRect(0,0,512,192);x.strokeStyle="#8f826b";x.lineWidth=8;x.strokeRect(8,8,496,176);
  x.fillStyle=accent;x.font="bold 46px Georgia";x.textAlign="center";x.fillText(title,256,78);
  x.fillStyle="#c5b99f";x.font="22px monospace";x.fillText(sub,256,132);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
 }
 const signs=[[-15,5.15,front-.42,2.7,1.0,"KRONBURG","WAREHOUSE 04","#c4b99d"],[-21.6,2.4,front-.25,.8,1.15,"ORDER","KEEP CLEAR","#a04b36"],[14,5.5,-25.72,3.0,.95,"LOTHAR","FREIGHT CONTROL","#b58b62"]];
 for(const [x,y,z,w,h,a,b,c] of signs){const mat=new T.MeshBasicMaterial({map:signTexture(a,b,c),side:T.DoubleSide});const m=new T.Mesh(new T.PlaneGeometry(w,h),mat);m.position.set(x,y,z);add(m);}
 // Second warehouse facade: high windows, ventilator louvers, steel loading shutter.
 const sideFrames=[],sideGlass=[];
 for(let i=0;i<4;i++){const x=6.5+i*5.0,y=9.2,z=-25.62,w=1.7,h=2.3;
  sideFrames.push({x:x-w/2-.06,y,z:z-.12,w:.12,h:h+.22,d:.2},{x:x+w/2+.06,y,z:z-.12,w:.12,h:h+.22,d:.2},
   {x,y:y-h/2-.06,z:z-.12,w:w+.24,h:.12,d:.2},{x,y:y+h/2+.06,z:z-.12,w:w+.24,h:.12,d:.2});
  const pane=new T.Mesh(new T.PlaneGeometry(w,h),darkGlass);pane.position.set(x,y,z-.06);add(pane);
 }
 batch(unitBox,materials.rust,sideFrames);
 const louvers=[];for(let i=0;i<8;i++)louvers.push({x:14,y:5.5+i*.19,z:-25.83,w:3.1,h:.07,d:.14});batch(unitBox,materials.metal,louvers);
 // Third low workshop: windows and a worn loading door.
 const lowFrames=[];for(const x of [-26,-22,-18]){lowFrames.push({x:x-.55,y:5.6,z:2.82,w:.1,h:1.7,d:.16},{x:x+.55,y:5.6,z:2.82,w:.1,h:1.7,d:.16},{x,y:4.75,z:2.82,w:1.2,h:.1,d:.16},{x,y:6.45,z:2.82,w:1.2,h:.1,d:.16});}
 batch(unitBox,materials.rust,lowFrames);
 // Rail-side crane gantry and industrial chimney silhouettes create a readable skyline.
 batch(unitBox,materials.metal,[{x:-2,y:4,z:-27,w:.2,h:8,d:.2},{x:18,y:4,z:-27,w:.2,h:8,d:.2},{x:8,y:8,z:-27,w:20.2,h:.2,d:.22}]);
 const hangers=[];for(let i=0;i<5;i++)hangers.push({x:-1+i*4.5,y:7.1,z:-27,w:.08,h:1.7,d:.08});batch(unitBox,materials.rust,hangers);
 for(let i=0;i<8;i++){const x=-34+i*9.1,z=-40-(i%3)*3,h=10+(i%4)*3;const chimney=new T.Mesh(new T.CylinderGeometry(.38,.58,h,8),materials.dark);chimney.position.set(x,h/2,z);add(chimney);const rim=new T.Mesh(new T.CylinderGeometry(.48,.48,.18,8),materials.rust);rim.position.set(x,h-.1,z);add(rim);}
 // Signal mast: red/amber/blue lenses are visible from the yard.
 const mast=new T.Group();mast.position.set(18.4,0,-27);
 const mastPole=new T.Mesh(new T.CylinderGeometry(.075,.12,7,8),materials.metal);mastPole.position.y=3.5;mast.add(mastPole);
 [0xc14a31,0xe6a94c,0x5f8f86].forEach((c,i)=>{const lens=new T.Mesh(new T.SphereGeometry(.16,9,7),new T.MeshBasicMaterial({color:c}));lens.position.set(0,5.6-i*.68,.12);mast.add(lens);});
 add(mast);
 // Raised loading platform, stair run, ladder and a narrow catwalk beside the wagon.
 batch(unitBox,materials.dark,[{x:11.7,y:.72,z:-16,w:5.5,h:1.44,d:2.8},{x:11.7,y:1.48,z:-16,w:5.65,h:.12,d:2.95}]);
 const stairs=[];for(let i=0;i<7;i++)stairs.push({x:8.35+i*.48,y:.12+i*.19,z:-14.45,w:.72,h:.24,d:.82});batch(unitBox,materials.wood,stairs);
 const ladder=[];for(const x of [15.1,16.05])ladder.push({x,y:1.5,z:-17.2,w:.09,h:3.1,d:.09});for(let i=0;i<10;i++)ladder.push({x:15.58,y:.18+i*.29,z:-17.2,w:1,h:.065,d:.08});batch(unitBox,materials.rust,ladder);
 batch(unitBox,materials.metal,[{x:12.1,y:3.2,z:-18.2,w:7.2,h:.12,d:.72},{x:8.65,y:3.05,z:-18.2,w:.12,h:.55,d:.12},{x:15.55,y:3.05,z:-18.2,w:.12,h:.55,d:.12}]);
 // Varied cargo: open lids, visible packing, metal straps and different silhouettes.
 const crates=[[-11,-2,1.25,.9,1.05,0],[-9.35,-2.1,.92,1.25,.9,1],[12.4,6,1.55,1.05,1.15,0],[14.15,5.9,.82,.78,.82,1],[-12.2,8.4,1.1,.72,1.35,0],[13.1,-11,1.3,1.2,1,0],[-3.7,12.8,1.65,1.05,.95,1],[1.5,13.4,.72,.72,.72,0]];
 const crateWood=new T.MeshLambertMaterial({color:0x62513b}),crateDark=new T.MeshLambertMaterial({color:0x343a34});
 const crateBodies=[],crateStraps=[],crateBraces=[],crateLids=[],cratePacks=[];
 crates.forEach(([x,z,w,h,d,open],i)=>{
  const ry=[-.12,.18,.07,-.22,.32,.1,.25,-.1][i],co=Math.cos(ry),si=Math.sin(ry);
  const local=(lx,lz)=>({x:x+lx*co+lz*si,z:z-lx*si+lz*co});
  crateBodies.push({x,y:h/2,z,w,h,d,ry});
  for(let k=0;k<4;k++){const p=local(0,-d/2-.025);crateStraps.push({...p,y:.12+k*h*.23,w:w+.025,h:.035,d:.035,ry});}
  for(const side of [-1,1]){const p=local(side*(w/2-.06),-d/2-.045);crateBraces.push({...p,y:h/2,w:.055,h:h+.04,d:.055,ry});}
  if(open){const p=local(w*.28,-d*.12);crateLids.push({...p,y:h+.16,w:w+.06,h:.07,d:d*.55,ry:ry-.16});cratePacks.push({x,y:h*.56,z,w:w*.58,h:.18,d:d*.48,ry});}
  else crateLids.push({x,y:h+.025,z,w:w+.04,h:.065,d:d+.04,ry});
 });
 batch(unitBox,crateWood,crateBodies);batch(unitBox,materials.rust,crateStraps);batch(unitBox,materials.metal,crateBraces);batch(unitBox,materials.wood,crateLids);batch(unitBox,crateDark,cratePacks);
 // Five oil drums, one toppled, with rolled rims.
 const drumGeo=new T.CylinderGeometry(.32,.32,.9,10),drums=new T.InstancedMesh(drumGeo,materials.metal,5);
 [[-5,.46,8,0],[-4.1,.46,8.1,0],[12,.46,-10,0],[12.8,.46,-10.2,0],[2,.34,12.5,Math.PI/2]].forEach((p,i)=>{dummy.position.set(p[0],p[1],p[2]);dummy.rotation.set(0,0,p[3]);dummy.scale.set(1,i===4?1.3:1,1);dummy.updateMatrix();drums.setMatrixAt(i,dummy.matrix);});
 drums.instanceMatrix.needsUpdate=true;add(drums);
 // Wet patches and scattered ballast break up the uninterrupted ground plane.
 const puddleMat=new T.MeshBasicMaterial({color:0x172322,transparent:true,opacity:.58,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,side:T.DoubleSide});
 [[-10,.023,1.8,.75],[0,.024,7.4,1.2],[12,.024,-4.5,.9],[-17,.022,-7,1.1],[7,.022,12,.65]].forEach(([x,y,z,r])=>{const p=new T.Mesh(new T.CircleGeometry(r,22),puddleMat);p.rotation.x=-Math.PI/2;p.scale.set(1.55,.68,1);p.position.set(x,y,z);add(p);});
 const debrisGeo=new T.BufferGeometry(),positions=[],colors=[];for(let i=0;i<180;i++){const x=-18+((i*73)%360)/10,z=-14+((i*47)%300)/10;positions.push(x,.035,z);const c=new T.Color(i%7===0?0x8b8068:i%3===0?0x3b403a:0x6b6252);colors.push(c.r,c.g,c.b);}
 debrisGeo.setAttribute("position",new T.Float32BufferAttribute(positions,3));debrisGeo.setAttribute("color",new T.Float32BufferAttribute(colors,3));add(new T.Points(debrisGeo,new T.PointsMaterial({size:.07,vertexColors:true,transparent:true,opacity:.78,depthWrite:false})));
 // Abandoned fire ring and a discarded coat: small narrative landmarks, not decorative clutter.
 for(let i=0;i<10;i++){const a=i/10*Math.PI*2,s=new T.Mesh(new T.DodecahedronGeometry(.15,0),materials.dark);s.position.set(-13+Math.cos(a)*.62,.1,6+Math.sin(a)*.46);s.scale.set(1,.55,.8);add(s);}
 const embers=new T.Mesh(new T.CircleGeometry(.3,14),new T.MeshBasicMaterial({color:0xc14a31}));embers.rotation.x=-Math.PI/2;embers.position.set(-13,.036,6);add(embers);
 const fire=new T.PointLight(0xd66b35,.65,4.5,2);fire.position.set(-13,.65,6);add(fire);
 const coat=new T.Group();coat.position.set(-5.8,.08,10.5);coat.rotation.y=.4;
 const fabric=new T.MeshLambertMaterial({color:0x252c29});const body=new T.Mesh(new T.BoxGeometry(.82,.075,1.12),fabric);body.position.y=.05;coat.add(body);
 for(const s of [-1,1]){const sleeve=new T.Mesh(new T.BoxGeometry(.22,.07,.72),fabric);sleeve.position.set(s*.48,.035,-.05);sleeve.rotation.y=s*.22;coat.add(sleeve);}add(coat);
 // Open service hatch with ladder disappearing below the ground.
 const ring=new T.Mesh(new T.TorusGeometry(.72,.075,6,24),materials.metal);ring.rotation.x=Math.PI/2;ring.position.set(15,.08,10);add(ring);
 const hole=new T.Mesh(new T.CircleGeometry(.64,18),new T.MeshBasicMaterial({color:0x070a09}));hole.rotation.x=-Math.PI/2;hole.position.set(15,.025,10);add(hole);
 const down=new T.Group();down.position.set(15,0,10);
 for(const x of [-.2,.2]){const rail=new T.Mesh(new T.CylinderGeometry(.035,.035,2.6,6),materials.rust);rail.position.set(x,-1.1,-.18);down.add(rail);}
 for(let i=0;i<8;i++){const rung=new T.Mesh(new T.CylinderGeometry(.025,.025,.44,6),materials.metal);rung.rotation.z=Math.PI/2;rung.position.set(0,-.2-i*.28,-.18);down.add(rung);}add(down);
 // Deliberate navigation lights: entry, satchel lane, wagon, cold sentry zone.
 [[-8,4,4,0xe6a94c,1.05,8],[1,4,-4,0xe6a94c,.85,7],[9,4,-15,0xe6a94c,1.2,9],[-20,4,-12,0x9aafbd,.5,6]].forEach(([x,y,z,c,intensity,range])=>{const l=new T.PointLight(c,intensity,range,2);l.position.set(x,y,z);add(l);const bulb=new T.Mesh(new T.SphereGeometry(.09,8,6),new T.MeshBasicMaterial({color:c}));bulb.position.copy(l.position);add(bulb);});
 // Track ballast and cable runs provide a grounded transition from yard to rails.
 const ballast=new T.BufferGeometry(),bp=[];for(let i=0;i<320;i++){const z=-30+(i*17%600)/10,x=2.15+(i%12)*.28;bp.push(x,.04+(i%4)*.006,z);}
 ballast.setAttribute("position",new T.Float32BufferAttribute(bp,3));add(new T.Points(ballast,new T.PointsMaterial({color:0x5a5b52,size:.085,transparent:true,opacity:.72})));
 for(const x of [-10.2,9.9]){const cable=new T.Mesh(new T.BoxGeometry(.12,.12,42),materials.rust);cable.position.set(x,.12,-3);add(cable);}
 return {dispose(){for(const o of made){scene.remove(o);o.traverse?.(n=>{if(n.geometry)n.geometry.dispose();if(n.material?.map)n.material.map.dispose();});}}};
}
