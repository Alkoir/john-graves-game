// Плотный реквизит депо: рельсы, следы работы и читаемые ориентиры.
export function createDepotDetails(T,scene,materials){
 const made=[],add=o=>{o.userData.noHit=true;scene.add(o);made.push(o);return o;};
 const dummy=new T.Object3D();
 const addBox=(x,y,z,w,h,d,mat,rot=0)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.rotation.y=rot;m.castShadow=false;m.receiveShadow=true;return add(m);};
 // Нормальная колея: поперечные шпалы и две продольные стальные нити.
 const sleeperGeo=new T.BoxGeometry(2.65,.14,.24),sleeperMat=materials.wood,sleepers=new T.InstancedMesh(sleeperGeo,sleeperMat,54);
 for(let i=0;i<54;i++){dummy.position.set(4.1,.09,-32+i*1.18);dummy.rotation.y=0;dummy.scale.set(1,1,1);dummy.updateMatrix();sleepers.setMatrixAt(i,dummy.matrix);}
 sleepers.instanceMatrix.needsUpdate=true;add(sleepers);
 const railGeo=new T.BoxGeometry(.13,.2,64),rails=new T.InstancedMesh(railGeo,materials.metal,2);
 for(let i=0;i<2;i++){dummy.position.set(3.2+i*1.8,.16,0);dummy.updateMatrix();rails.setMatrixAt(i,dummy.matrix);}rails.instanceMatrix.needsUpdate=true;add(rails);
 // Разбитые края платформы и сток воды.
 for(let i=0;i<9;i++){const x=-8+i*1.65;addBox(x,.055,11+(i%2)*.16,.7,.08,.22,materials.dark,(i%3-.9)*.08);}
 const puddleMat=new T.MeshBasicMaterial({color:0x172322,transparent:true,opacity:.58,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,side:T.DoubleSide});
 [[-10,.02,1.8,.75],[0,.021,7.4,1.2],[12,.022,-4.5,.9]].forEach(([x,y,z,r])=>{const m=new T.Mesh(new T.CircleGeometry(r,18),puddleMat);m.rotation.x=-Math.PI/2;m.scale.set(1.55,.7,1);m.position.set(x,y,z);add(m);});
 // Four cargo types, with different proportions, slats and partial/open lids.
 const crateDefs=[
  {x:-11,z:-2,w:1.25,h:.9,d:1.05,mat:materials.wood,open:false},
  {x:-9.4,z:-2.1,w:.92,h:1.25,d:.9,mat:materials.dark,open:true},
  {x:12.5,z:6,w:1.55,h:1.05,d:1.15,mat:materials.wood,open:false},
  {x:14.1,z:5.9,w:.82,h:.78,d:.82,mat:materials.rust,open:true},
  {x:-12.2,z:8.4,w:1.1,h:.72,d:1.35,mat:materials.wood,open:false},
  {x:13.1,z:-11,w:1.3,h:1.2,d:1,mat:materials.dark,open:false}
 ];
 crateDefs.forEach((c,i)=>{
  const g=new T.Group();g.position.set(c.x,0,c.z);g.rotation.y=[-.12,.18,.07,-.22,.32,.1][i];
  const sideMat=c.mat;
  const body=new T.Mesh(new T.BoxGeometry(c.w,c.h,c.d),sideMat);body.position.y=c.h/2;g.add(body);
  for(let k=0;k<3;k++){const plank=new T.Mesh(new T.BoxGeometry(c.w+.025,.045,.035),materials.rust);plank.position.set(0,.15+k*c.h*.27,-c.d/2-.022);g.add(plank);}
  for(const sx of [-1,1]){const brace=new T.Mesh(new T.BoxGeometry(.055,c.h+.04,.055),materials.metal);brace.position.set(sx*(c.w/2-.06),c.h/2,-c.d/2-.04);g.add(brace);}
  if(c.open){const lid=new T.Mesh(new T.BoxGeometry(c.w+.06,.07,c.d*.55),materials.wood);lid.position.set(c.w*.25,c.h+.16,-c.d*.12);lid.rotation.z=-.16;g.add(lid);const inner=new T.Mesh(new T.BoxGeometry(c.w*.55,.18,c.d*.5),materials.dark);inner.position.set(0,c.h*.55,0);g.add(inner);const paper=new T.Mesh(new T.BoxGeometry(c.w*.32,.012,c.d*.25),materials.roof);paper.position.set(-c.w*.08,c.h*.66,.05);g.add(paper);}
  else{const lid=new T.Mesh(new T.BoxGeometry(c.w+.04,.065,c.d+.04),materials.wood);lid.position.y=c.h+.025;g.add(lid);}
  add(g);
 });
 // Маркировка грузов и плакаты на фасаде главного корпуса.
 const signMat=new T.MeshBasicMaterial({color:0x9a8b70,side:T.DoubleSide});
 const sign=new T.Mesh(new T.PlaneGeometry(1.45,.48),signMat);sign.position.set(-16.5,3.15,-18.12);add(sign);
 const posterMat=new T.MeshBasicMaterial({color:0x713c2e,side:T.DoubleSide});
 [-21.5,-11.2].forEach((x,i)=>{const p=new T.Mesh(new T.PlaneGeometry(.72,1.05),posterMat);p.position.set(x,2.05,-18.13);add(p);addBox(x,1.5,-18.15,.76,.045,.04,materials.rust);});
 // Водосточная труба, колена и кронштейны на переднем углу корпуса.
 addBox(-23.78,4.1,-18.2,.12,8.1,.14,materials.rust);
 for(let y=1;y<8;y+=1.5)addBox(-23.68,y,-18.24,.25,.045,.08,materials.metal);
 // Два тёплых окна: свет служит ориентиром, а не случайным пятном.
 const windowGlow=new T.MeshBasicMaterial({color:0xe6a94c,transparent:true,opacity:.62,side:T.DoubleSide});
 [[-20.2,7.55,-18.09],[-12.7,7.55,-18.09]].forEach(([x,y,z])=>{const pane=new T.Mesh(new T.PlaneGeometry(1.45,1.75),windowGlow);pane.position.set(x,y,z);add(pane);const light=new T.PointLight(0xe6a94c,.7,6,2);light.position.set(x,y-.3,z+1.2);add(light);});
 // Следы недавнего привала: угли, камни и брошенная шинель.
 const stoneMat=materials.dark,emberMat=new T.MeshBasicMaterial({color:0xc14a31});
 for(let i=0;i<8;i++){const a=i/8*Math.PI*2,x=-13+Math.cos(a)*.58,z=6+Math.sin(a)*.42;const stone=new T.Mesh(new T.DodecahedronGeometry(.16,0),stoneMat);stone.position.set(x,.12,z);stone.scale.set(1,.55,.8);add(stone);}
 const embers=new T.Mesh(new T.CircleGeometry(.34,12),emberMat);embers.rotation.x=-Math.PI/2;embers.position.set(-13,.035,6);add(embers);
 const fireLight=new T.PointLight(0xd66b35,.85,5,2);fireLight.position.set(-13,.7,6);add(fireLight);
 const coat=new T.Group();coat.position.set(-5.8,.08,10.5);coat.rotation.y=.4;
 const cloth=new T.Mesh(new T.BoxGeometry(.82,.08,1.12),new T.MeshLambertMaterial({color:0x252c29}));cloth.position.y=.05;coat.add(cloth);
 for(const s of [-1,1]){const sleeve=new T.Mesh(new T.BoxGeometry(.22,.07,.72),cloth.material);sleeve.position.set(s*.48,.035,-.05);sleeve.rotation.y=s*.22;coat.add(sleeve);}
 add(coat);
 // Открытый сервисный люк: заметная метка на земле и уходящая вниз лестница.
 const hatchRing=new T.Mesh(new T.TorusGeometry(.72,.075,6,20),materials.metal);hatchRing.rotation.x=Math.PI/2;hatchRing.position.set(15,.08,10);add(hatchRing);
 const hatchDark=new T.Mesh(new T.CircleGeometry(.64,16),new T.MeshBasicMaterial({color:0x090c0b}));hatchDark.rotation.x=-Math.PI/2;hatchDark.position.set(15,.025,10);add(hatchDark);
 for(let i=0;i<5;i++){addBox(15,.0-i*.23,9.55-i*.27,.42,.055,.09,materials.rust);}
 // Мелкий мусор — один буфер точек, а не десятки отдельных мешей.
 const debrisGeo=new T.BufferGeometry(),pos=[],col=[];
 for(let i=0;i<70;i++){const x=-17+((i*37)%340)/10,z=-13+((i*23)%280)/10;pos.push(x,.035,z);const c=new T.Color(i%4===0?0x8b8068:i%3===0?0x3b403a:0x6b6252);col.push(c.r,c.g,c.b);}
 debrisGeo.setAttribute("position",new T.Float32BufferAttribute(pos,3));debrisGeo.setAttribute("color",new T.Float32BufferAttribute(col,3));
 const debris=add(new T.Points(debrisGeo,new T.PointsMaterial({size:.075,vertexColors:true,transparent:true,opacity:.72,depthWrite:false})));
 return {dispose(){for(const o of made){scene.remove(o);o.traverse?.(n=>{if(n.geometry)n.geometry.dispose();});}}};
}
