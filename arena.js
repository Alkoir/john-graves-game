// Mansion · Fortified Estate v2.1 (Bug-fixed colliders, anti-tunneling floors, seamless ramps)
// Physics reference: S = 0.62 -> 1.0 unit = 0.62 m | Comfortable jump <= 2.35 units (1.46 m)

const ARENA_TEXTURE_CACHE=new WeakMap();
const BOT_SPECS = [
  { at: [-20, 0, -21], route: [[-20, 0, -21], [-11, 0, -21], [-11, 0, -28], [-20, 0, -28]] },
  { at: [-11, 0, -34], route: [[-11, 0, -34], [-11, 0, -27], [-2, 0, -27], [-2, 0, -34]] },
  { at: [-32, 0, -11], route: [[-32, 0, -12], [-22, 0, -12], [-22, 0, -5], [-32, 0, -5]] },
  { at: [-32, 0, 11],  route: [[-32, 0, 12], [-22, 0, 12], [-22, 0, 5], [-32, 0, 5]] },
  { at: [-2, 0, -6.5], route: [[-2, 0, -6.5], [4, 0, -6.5], [4, 0, -2], [-2, 0, -2]] },
  { at: [-2, 0, 6.5],  route: [[-2, 0, 6.5], [4, 0, 6.5], [4, 0, 2], [-2, 0, 2]] },
  { at: [3.5, 0, 0],   route: [[4.5, 0, 0], [-1.5, 0, 0], [-1.5, 0, -2], [4.5, 0, -2]] },
  { at: [28, 0, -33],  route: [[26, 0, -33], [34, 0, -33], [34, 0, -30], [26, 0, -30]] },
  { at: [25, 0, -22],  route: [[25, 0, -22], [25, 0, -18], [33, 0, -18], [25, 0, -18]] },
  { at: [36, 0, -17.5], route: [[36, 0, -18], [31, 0, -18], [31, 0, -25], [36, 0, -25]] },
  { at: [29, 0, 32],   route: [[26, 0, 32], [33, 0, 32], [33, 0, 29.5], [26, 0, 29.5]] },
  { at: [21, 0, 24],   route: [[21, 0, 24], [24, 0, 24], [24, 0, 18], [21, 0, 18]] },
  { at: [36, 0, 19],   route: [[36, 0, 19], [36, 0, 26], [32, 0, 26], [32, 0, 19]] },
  { at: [28, 0, -5],   route: [[28, 0, -5], [20, 0, -5], [20, 0, 0], [28, 0, 0]] },
  { at: [28, 0, 5],    route: [[28, 0, 5], [20, 0, 5], [20, 0, 0], [28, 0, 0]] },
  { at: [48, 0, 0],    route: [[48, 0, -8], [48, 0, 8], [45, 0, 8], [45, 0, -8]] }
 ];
function createMansion(T, scene, materials, registerCollider) {
 const DIM=Object.freeze({scale:.62,stairWidth:3.2,stairSteps:20,exteriorSteps:18,rampGridCell:16});
 const S=DIM.scale;
 const textureCache=ARENA_TEXTURE_CACHE.get(T)||new Map();ARENA_TEXTURE_CACHE.set(T,textureCache);
 const cachedTextureSet=(key,create)=>{if(!textureCache.has(key))textureCache.set(key,create());return textureCache.get(key);};
 const group = new T.Group();
 group.name = "Mansion · fortified estate";
 scene.add(group);

 // --- Procedural PBR Texture Generator (albedo + bump + roughness) ---
 const makePBRMaps = (size, draw) => {
  const cA = document.createElement("canvas");
  const cB = document.createElement("canvas");
  const cR = document.createElement("canvas");
  cA.width = cA.height = cB.width = cB.height = cR.width = cR.height = size;
  const qA = cA.getContext("2d");
  const qB = cB.getContext("2d");
  const qR = cR.getContext("2d");
  draw(qA, qB, qR, size);
  const wrap = (canvas, srgb) => {
   const t = new T.CanvasTexture(canvas);
   if (srgb) t.colorSpace = T.SRGBColorSpace;
   t.wrapS = t.wrapT = T.RepeatWrapping;
   t.anisotropy = 4;
   return t;
  };
  const normalCanvas=document.createElement("canvas");normalCanvas.width=normalCanvas.height=size;
  const normalCtx=normalCanvas.getContext("2d"),height=qB.getImageData(0,0,size,size).data,normal=normalCtx.createImageData(size,size);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=(y*size+x)*4,left=height[(y*size+Math.max(0,x-1))*4]/255,right=height[(y*size+Math.min(size-1,x+1))*4]/255,up=height[(Math.max(0,y-1)*size+x)*4]/255,down=height[(Math.min(size-1,y+1)*size+x)*4]/255;let nx=-(right-left)*2.2,ny=-(down-up)*2.2,nz=1,k=1/Math.hypot(nx,ny,nz);nx*=k;ny*=k;nz*=k;normal.data[i]=(nx*.5+.5)*255;normal.data[i+1]=(ny*.5+.5)*255;normal.data[i+2]=(nz*.5+.5)*255;normal.data[i+3]=255;}
  normalCtx.putImageData(normal,0,0);const normalMap=wrap(normalCanvas,false);normalMap.colorSpace=T.NoColorSpace;
  return {map:wrap(cA,true),bumpMap:wrap(cB,false),roughnessMap:wrap(cR,false),normalMap};
 };

 const pbrStone=cachedTextureSet("pbrStone",()=>makePBRMaps(256,(a,b,r,s)=>{
  a.fillStyle = "#afa694"; a.fillRect(0, 0, s, s);
  b.fillStyle = "#383838"; b.fillRect(0, 0, s, s);
  r.fillStyle = "#f0f0f0"; r.fillRect(0, 0, s, s);
  const rows = 8, cols = 4, rh = s / rows, cw = s / cols;
  for (let y = 0; y < rows; y++) {
   const off = (y % 2) * (cw * 0.5);
   for (let x = -1; x <= cols; x++) {
    const v = 166 + ((y * 23 + x * 37) % 26);
    a.fillStyle = `rgb(${v + 10},${v + 4},${v - 10})`;
    a.fillRect(x * cw + off + 2.5, y * rh + 2.5, cw - 5, rh - 5);
    const bv = 180 + ((y * 13 + x * 19) % 45);
    b.fillStyle = `rgb(${bv},${bv},${bv})`;
    b.fillRect(x * cw + off + 2.5, y * rh + 2.5, cw - 5, rh - 5);
    const rv = 195 + ((y * 17 + x * 29) % 40);
    r.fillStyle = `rgb(${rv},${rv},${rv})`;
    r.fillRect(x * cw + off + 2.5, y * rh + 2.5, cw - 5, rh - 5);
   }
  }
  a.fillStyle = "rgba(50,45,38,0.10)";
  for (let i = 0; i < 480; i++) {
   const px = (i * 73) % s, py = (i * 137) % s;
   a.fillRect(px, py, 2, 2);
   b.fillStyle = "rgba(0,0,0,0.22)";
   b.fillRect(px, py, 2, 2);
  }
 }));

 const pbrCobble=cachedTextureSet("pbrCobble",()=>makePBRMaps(256,(a,b,r,s)=>{
  a.fillStyle = "#76756d"; a.fillRect(0, 0, s, s);
  b.fillStyle = "#242424"; b.fillRect(0, 0, s, s);
  r.fillStyle = "#e8e8e8"; r.fillRect(0, 0, s, s);
  const rows = 8, cols = 8, rh = s / rows, cw = s / cols;
  for (let y = 0; y < rows; y++) {
   const off = (y % 2) * (cw * 0.5);
   for (let x = -1; x <= cols; x++) {
    const v = 144 + ((y * 31 + x * 47) % 30);
    a.fillStyle = `rgb(${v + 4},${v + 2},${v - 4})`;
    a.fillRect(x * cw + off + 2, y * rh + 2, cw - 4, rh - 4);
    b.fillStyle = `rgb(${195 + (v % 35)},${195 + (v % 35)},${195 + (v % 35)})`;
    b.fillRect(x * cw + off + 2, y * rh + 2, cw - 4, rh - 4);
    const rv = 155 + ((y * 11 + x * 23) % 50);
    r.fillStyle = `rgb(${rv},${rv},${rv})`;
    r.fillRect(x * cw + off + 2, y * rh + 2, cw - 4, rh - 4);
   }
  }
 }));

 const pbrBrick=cachedTextureSet("pbrBrick",()=>makePBRMaps(256,(a,b,r,s)=>{
  a.fillStyle = "#87796b"; a.fillRect(0, 0, s, s);
  b.fillStyle = "#303030"; b.fillRect(0, 0, s, s);
  r.fillStyle = "#f2f2f2"; r.fillRect(0, 0, s, s);
  const rows = 12, cols = 6, rh = s / rows, cw = s / cols;
  for (let y = 0; y < rows; y++) {
   const off = (y % 2) * (cw * 0.5);
   for (let x = -1; x <= cols; x++) {
    const v = (y * 23 + x * 37) % 28;
    a.fillStyle = `rgb(${152 + v},${106 + Math.floor(v * 0.7)},${88 + Math.floor(v * 0.5)})`;
    a.fillRect(x * cw + off + 1.8, y * rh + 1.8, cw - 3.6, rh - 3.6);
    b.fillStyle = "#d8d8d8";
    b.fillRect(x * cw + off + 1.8, y * rh + 1.8, cw - 3.6, rh - 3.6);
    r.fillStyle = "#d0d0d0";
    r.fillRect(x * cw + off + 1.8, y * rh + 1.8, cw - 3.6, rh - 3.6);
   }
  }
 }));

 const pbrPlank=cachedTextureSet("pbrPlank",()=>makePBRMaps(256,(a,b,r,s)=>{
  a.fillStyle = "#6c5238"; a.fillRect(0, 0, s, s);
  b.fillStyle = "#505050"; b.fillRect(0, 0, s, s);
  r.fillStyle = "#c8c8c8"; r.fillRect(0, 0, s, s);
  const rows = 8, rh = s / rows;
  for (let y = 0; y < rows; y++) {
   const v = (y * 19) % 20;
   a.fillStyle = `rgb(${120 + v},${92 + v},${62 + Math.floor(v * 0.7)})`;
   a.fillRect(0, y * rh + 1.5, s, rh - 3);
   b.fillStyle = "#d4d4d4";
   b.fillRect(0, y * rh + 1.5, s, rh - 3);
   const rv = 150 + ((y * 29) % 45);
   r.fillStyle = `rgb(${rv},${rv},${rv})`;
   r.fillRect(0, y * rh + 1.5, s, rh - 3);
   a.fillStyle = "rgba(32,22,12,0.25)";
   a.fillRect((y * 97) % (s - 8), y * rh, 2, rh);
  }
 }));

 const pbrRoof=cachedTextureSet("pbrRoof",()=>makePBRMaps(256,(a,b,r,s)=>{
  a.fillStyle = "#464e4d"; a.fillRect(0, 0, s, s);
  b.fillStyle = "#404040"; b.fillRect(0, 0, s, s);
  r.fillStyle = "#d8d8d8"; r.fillRect(0, 0, s, s);
  const rows = 10, rh = s / rows;
  for (let y = 0; y < rows; y++) {
   const sh = 74 + (y % 2) * 10;
   a.fillStyle = `rgb(${sh},${sh + 7},${sh + 6})`;
   a.fillRect(0, y * rh, s, rh - 2);
   b.fillStyle = `rgb(${150 + (y % 2) * 35},${150 + (y % 2) * 35},${150 + (y % 2) * 35})`;
   b.fillRect(0, y * rh, s, rh - 2);
   for (let x = 0; x < 8; x++) {
    a.fillStyle = "rgba(18,22,22,0.28)";
    a.fillRect(x * (s / 8) + ((y % 2) * 16), y * rh, 2, rh);
   }
  }
 }));

 const texCrate=cachedTextureSet("crate",()=>{
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const q = c.getContext("2d");
  q.fillStyle = "#94744c"; q.fillRect(0, 0, 256, 256);
  q.strokeStyle = "#5c4427"; q.lineWidth = 20; q.strokeRect(10, 10, 236, 236);
  q.beginPath(); q.moveTo(14, 14); q.lineTo(242, 242); q.stroke();
  q.fillStyle = "rgba(40,28,16,0.22)";
  for (let y = 36; y < 224; y += 26) q.fillRect(20, y, 216, 2);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
 });

 // --- Materials ---
 const pbrMat = (color, pbr, bumpScale = 0.055, roughness = 0.92, metalness = 0.04) =>
  new T.MeshStandardMaterial({
   color,map:pbr?.map||null,bumpMap:pbr?.bumpMap||null,bumpScale,normalMap:pbr?.normalMap||null,normalScale:new T.Vector2(.12,.12),roughnessMap:pbr?.roughnessMap||null,roughness,metalness
  });

 const stone = pbrMat(0xdcd5c6, pbrStone, 0.05, 0.92, 0.02);
 const trim = new T.MeshStandardMaterial({ color: 0xcbc1aa, map: materials.curb?.map || null, roughness: 0.82, metalness: 0.04 });
 const darkStone = pbrMat(0x70736c, pbrStone, 0.06, 0.94, 0.04);
 const plaster = new T.MeshStandardMaterial({ color: 0xe3dbc8, roughness: 0.95, metalness: 0 });
 const brickWall = pbrMat(0xd6c4b4, pbrBrick, 0.055, 0.92, 0.02);
 const roofMat = pbrMat(0xc7cecb, pbrRoof, 0.06, 0.85, 0.08);
 const wood = pbrMat(0x967652, pbrPlank, 0.04, 0.82, 0.03);
 const darkWood = pbrMat(0x634a32, pbrPlank, 0.045, 0.85, 0.04);
 const crateMat = new T.MeshStandardMaterial({ color: 0xd8c19e, map: texCrate, roughness: 0.86, metalness: 0.04 });
 const metal = new T.MeshStandardMaterial({ color: 0x4d5654, map: materials.metal?.map || null, roughness: 0.45, metalness: 0.55 });
 const containerMat = new T.MeshStandardMaterial({ color: 0x3f5752, map: materials.metal?.map || null, roughness: 0.58, metalness: 0.35 });
 const sandbagMat = new T.MeshStandardMaterial({ color: 0x8e8064, map: materials.mud?.map || null, roughness: 0.96, metalness: 0 });
 const paving = pbrMat(0xd6d6ce, pbrCobble, 0.06, 0.95, 0.03);
 const courtyardPaving = pbrMat(0xc9c3b6, pbrCobble, 0.055, 0.94, 0.03);
 const grass = new T.MeshStandardMaterial({ color: 0x778968, map: materials.ground?.map || null, roughness: 0.98, metalness: 0 });
 const hedgeMat = new T.MeshLambertMaterial({ color: 0x495f41 });
 const glass = new T.MeshStandardMaterial({
  color: 0x678384, roughness: 0.16, metalness: 0.18, transparent: true, opacity: 0.22, depthWrite: false, side: T.DoubleSide
 });
 const waterMat = new T.MeshStandardMaterial({
  color: 0x417a7f, roughness: 0.12, metalness: 0.18, transparent: true, opacity: 0.8
 });
 const puddleMat = new T.MeshStandardMaterial({
  color: 0x4d5b5d, roughness: 0.06, metalness: 0.35, transparent: true, opacity: 0.48, depthWrite: false
 });
 const warmGlass = new T.MeshBasicMaterial({ color: 0xffcf8b });
 for(const [mat,kind] of [[stone,"stone"],[trim,"stone"],[darkStone,"stone"],[plaster,"stone"],[brickWall,"brick"],[roofMat,"stone"],[wood,"wood"],[darkWood,"wood"],[crateMat,"wood"],[metal,"metal"],[containerMat,"metal"],[sandbagMat,"stone"],[paving,"stone"],[courtyardPaving,"stone"]])mat.userData.impactKind=kind;

 // --- World-Space UV Box Cache ---
 const unit = new T.BoxGeometry(1, 1, 1);
 const geoCache = new Map();
 const boxGeometry = (w, h, d, mat) => {
  const map = mat?.map;
  if (!map || map === texCrate) return unit;
  const density = map === pbrCobble.map ? 0.28 : map === pbrPlank.map ? 0.36 : map === pbrBrick.map ? 0.34 : map === pbrRoof.map ? 0.26 : 0.24;
  const key = [w, h, d, density].map(v => Math.round(v * 20) / 20).join(":");
  if (geoCache.has(key)) return geoCache.get(key);
  const g = unit.clone();
  const uv = g.attributes.uv;
  for (let face = 0; face < 6; face++) {
   const us = (face < 2 ? d : w) * density;
   const vs = (face < 2 ? h : face < 4 ? d : h) * density;
   for (let j = 0; j < 4; j++) {
    const i = face * 4 + j;
    uv.setXY(i, uv.getX(i) * us, uv.getY(i) * vs);
   }
  }
  uv.needsUpdate = true;
  materials.applyWear?.({ isMesh: true, geometry: g });
  geoCache.set(key, g);
  return g;
 };

 const dummy=new T.Object3D();
 const batchRepeatedMeshes=root=>{const buckets=new Map();for(const o of [...root.children]){if(!o.isMesh||o.isInstancedMesh||!o.geometry||!o.material||Array.isArray(o.material)||!o.visible||o.material.transparent||o.renderOrder!==0||o.userData.noBatch)continue;const k=[o.geometry.uuid,o.material.uuid,o.userData.noHit?1:0,o.castShadow?1:0,o.receiveShadow?1:0].join("|");if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(o);}let n=0;for(const a of buckets.values()){if(a.length<3)continue;const f=a[0],inst=new T.InstancedMesh(f.geometry,f.material,a.length),m=new T.Matrix4();inst.userData.noHit=!!f.userData.noHit;inst.userData.impactKind=f.userData.impactKind||f.material?.userData?.impactKind||"generic";inst.castShadow=f.castShadow;inst.receiveShadow=f.receiveShadow;a.forEach((o,i)=>{o.updateMatrix();m.copy(o.matrix);inst.setMatrixAt(i,m);});inst.instanceMatrix.needsUpdate=true;root.add(inst);a.forEach(o=>root.remove(o));n+=a.length;}return n;};
 const buildStairRun=(count,material,fn)=>{const mesh=new T.InstancedMesh(unit,material,count);mesh.userData.impactKind=material?.userData?.impactKind||"stone";for(let i=0;i<count;i++){fn(i,dummy);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);return mesh;};
 const addCollider = (x, z, w, d, rot = 0, b = 0, t = 4) =>
  registerCollider(x * S, z * S, w * S, d * S, rot, b * S, t * S);

 const addFloorCollider = (x, z, w, d, b, t) => {
  const c = addCollider(x, z, w, d, 0, b, t);
  c.isFloor = true;
  return c;
 };

 const box = (x, y, z, w, h, d, m, solid = true, rot = 0) => {
  const o = new T.Mesh(boxGeometry(w, h, d, m), m);
  if(m?.userData?.impactKind)o.userData.impactKind=m.userData.impactKind;
  o.position.set(x, y, z);
  o.scale.set(w, h, d);
  o.rotation.y = rot;
  o.castShadow = solid;
  o.receiveShadow = solid;
  if (!solid) o.userData.noHit = true;
  group.add(o);
  if (solid) {
   o.userData.collider = addCollider(x, z, w, d, rot, Math.max(0, y - h / 2), y + h / 2);
  }
  return o;
 };

 // Anti-tunneling floor slab: visual thickness is `h`, collider thickness is `colH` (default 0.95)
 // so fast falling/jumping frames never tunnel through upper floors!
 const floorSlab = (x, yCenter, z, w, h, d, m, colH = 0.95) => {
  const o = new T.Mesh(boxGeometry(w, h, d, m), m);
  if(m?.userData?.impactKind)o.userData.impactKind=m.userData.impactKind;
  o.position.set(x, yCenter, z);
  o.scale.set(w, h, d);
  o.castShadow = true;
  o.receiveShadow = true;
  group.add(o);
  const top = yCenter + h / 2;
  const bottom = Math.max(0, top - Math.max(h, colH));
  o.userData.collider = addFloorCollider(x, z, w, d, bottom, top);
  return o;
 };

 const cylinder = (x, y, z, r, h, m, solid = true, seg = 12) => {
  const o = new T.Mesh(new T.CylinderGeometry(r, r, h, seg), m);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  if (!solid) o.userData.noHit = true;
  group.add(o);
  if (solid) addCollider(x, z, r * 2, r * 2, 0, Math.max(0, y - h / 2), y + h / 2);
  return o;
 };

 const stoneArch = (x, y, z, radius, rotY = 0, tube = 0.24) => {
  const m = new T.Mesh(new T.TorusGeometry(radius, tube, 8, 18, Math.PI), trim);
  m.position.set(x, y, z);
  m.rotation.y = rotY;
  m.castShadow = false;
  m.receiveShadow = false;
  m.userData.noHit = true;
  group.add(m);
  box(x, y + radius + 0.08, z, 0.45, 0.45, 0.65, darkStone, false, rotY);
 };

 // --- Ground & Lane Paving ---
 const groundGeo = new T.PlaneGeometry(124, 100);
 materials.applyWear?.({ isMesh: true, geometry: groundGeo });
 const ground = new T.Mesh(groundGeo, grass);
 ground.rotation.x = -Math.PI / 2;
 ground.position.y = -0.05;
 ground.receiveShadow = true;
 group.add(ground);

 const westPaving=box(-49.5, -0.015, 0, 13, 0.06, 78, paving, false);westPaving.userData.noHit=false;
 const eastPaving=box(49.5, -0.015, 0, 13, 0.06, 78, paving, false);eastPaving.userData.noHit=false;
 const westCourtPaving=box(-28.5, -0.01, 0, 29, 0.06, 26, courtyardPaving, false);westCourtPaving.userData.noHit=false;
 const eastCourtPaving=box(28.5, -0.01, 0, 29, 0.06, 26, courtyardPaving, false);eastCourtPaving.userData.noHit=false;
 const northPaving=box(0, -0.01, -28.5, 86, 0.06, 25, paving, false);northPaving.userData.noHit=false;
 const southPaving=box(0, -0.01, 28.5, 86, 0.06, 25, courtyardPaving, false);southPaving.userData.noHit=false;
 for (const z of [-14.5, 14.5]) box(-28, 0.02, z, 26, 0.08, 3.2, grass, false);
 for (const z of [-14.5, 14.5]) box(28, 0.02, z, 26, 0.08, 3.2, grass, false);
 for (const z of [-41.2, -16.1, -12.9, 12.9, 16.1, 41.2]) box(0, 0.05, z, 86, 0.14, 0.3, trim, false);

 // --- Perimeter & 3-Gate Fortified Estate Walls ---
 box(0, 1.9, -45.5, 114, 3.8, 0.8, darkStone);
 box(0, 1.9, 45.5, 114, 3.8, 0.8, darkStone);
 box(-56.8, 1.9, 0, 0.8, 3.8, 91, darkStone);
 box(56.8, 1.9, 0, 0.8, 3.8, 91, darkStone);

 const buildEstateSideWall = (wx) => {
  const segs = [[-37.75, 13.5], [-14.25, 19.5], [14.25, 19.5], [37.75, 13.5]];
  for (const [cz, d] of segs) {
   box(wx, 1.5, cz, 0.7, 3.0, d, stone);
   box(wx, 3.12, cz, 0.9, 0.24, d + 0.1, trim, false);
  }
  for (const z of [-31, -24, -4.5, 4.5, 24, 31]) {
   box(wx, 1.85, z, 1.15, 3.7, 1.15, trim);
   box(wx, 3.85, z, 1.4, 0.3, 1.4, darkStone, false);
  }
  for (const [gz, gw] of [[-27.5, 7.0], [0, 9.0], [27.5, 7.0]]) {
   box(wx, 3.7, gz, 0.28, 0.26, gw, metal, false);
   stoneArch(wx, 3.65, gz, gw * 0.42, Math.PI / 2, 0.16);
  }
 };
 buildEstateSideWall(-43);
 buildEstateSideWall(43);

 for (const wz of [-43, 43]) {
  box(0, 1.6, wz, 86, 3.2, 0.7, stone);
  box(0, 3.3, wz, 86.4, 0.26, 0.95, trim, false);
  for (let x = -36; x <= 36; x += 12) box(x, 1.7, wz, 1.0, 3.4, 1.0, trim, false);
 }

 // --- Wall / Window / Doorway Builders ---
 const WALL_T = 0.7;
 const wallX = (x, z1, z2, y0, h, m = stone) => box(x, y0 + h / 2, (z1 + z2) / 2, WALL_T, h, z2 - z1, m);
 const wallZ = (z, x1, x2, y0, h, m = stone) => box((x1 + x2) / 2, y0 + h / 2, z, x2 - x1, h, WALL_T, m);

 const windowZ = (z, x, w, y0, wallH, sillH = 1.1, winH = 1.9, m = stone, shutters = false) => {
  wallZ(z, x - w / 2, x + w / 2, y0, sillH, m);
  const headY = y0 + sillH + winH;
  wallZ(z, x - w / 2, x + w / 2, headY, wallH - sillH - winH, m);
  box(x, y0 + sillH + 0.06, z, w + 0.35, 0.16, WALL_T + 0.28, trim, false);
  box(x, headY - 0.06, z, w + 0.35, 0.18, WALL_T + 0.28, trim, false);
  box(x, y0 + sillH + winH / 2, z, w - 0.1, winH - 0.1, 0.04, glass, false);
  box(x, y0 + sillH + winH / 2, z, 0.08, winH, 0.12, darkWood, false);
  box(x, y0 + sillH + winH / 2, z, w, 0.08, 0.12, darkWood, false);
  if (shutters) {
   const sideZ = z < 0 ? z - 0.42 : z + 0.42;
   for (const sx of [-1, 1]) box(x + sx * (w / 2 + 0.38), y0 + sillH + winH / 2, sideZ, 0.55, winH - 0.08, 0.08, darkWood, false);
   box(x, y0 + sillH - 0.06, sideZ, w * 0.72, 0.24, 0.34, darkWood, false);
   box(x, y0 + sillH + 0.12, sideZ, w * 0.66, 0.2, 0.26, hedgeMat, false);
  }
 };

 const windowX = (x, z, w, y0, wallH, sillH = 1.1, winH = 1.9, m = stone, shutters = false) => {
  wallX(x, z - w / 2, z + w / 2, y0, sillH, m);
  const headY = y0 + sillH + winH;
  wallX(x, z - w / 2, z + w / 2, headY, wallH - sillH - winH, m);
  box(x, y0 + sillH + 0.06, z, WALL_T + 0.28, 0.16, w + 0.35, trim, false);
  box(x, headY - 0.06, z, WALL_T + 0.28, 0.18, w + 0.35, trim, false);
  box(x, y0 + sillH + winH / 2, z, 0.04, winH - 0.1, w - 0.1, glass, false);
  box(x, y0 + sillH + winH / 2, z, 0.12, winH, 0.08, darkWood, false);
  box(x, y0 + sillH + winH / 2, z, 0.12, 0.08, w, darkWood, false);
  if (shutters) {
   const sideX = x < 0 ? x - 0.42 : x + 0.42;
   for (const sz of [-1, 1]) box(sideX, y0 + sillH + winH / 2, z + sz * (w / 2 + 0.38), 0.08, winH - 0.08, 0.55, darkWood, false);
  }
 };

 const doorwayZ = (z, x, w, y0, wallH, doorH = 3.6, m = stone) => {
  wallZ(z, x - w / 2, x + w / 2, y0 + doorH, wallH - doorH, m);
  box(x - w / 2 + 0.08, y0 + doorH / 2, z, 0.18, doorH, WALL_T + 0.22, trim, false);
  box(x + w / 2 - 0.08, y0 + doorH / 2, z, 0.18, doorH, WALL_T + 0.22, trim, false);
  box(x, y0 + doorH + 0.08, z, w + 0.35, 0.22, WALL_T + 0.26, trim, false);
 };

 const doorwayX = (x, z, w, y0, wallH, doorH = 3.6, m = stone) => {
  wallX(x, z - w / 2, z + w / 2, y0 + doorH, wallH - doorH, m);
  box(x, y0 + doorH / 2, z - w / 2 + 0.08, WALL_T + 0.22, doorH, 0.18, trim, false);
  box(x, y0 + doorH / 2, z + w / 2 - 0.08, WALL_T + 0.22, doorH, 0.18, trim, false);
  box(x, y0 + doorH + 0.08, z, WALL_T + 0.26, 0.22, w + 0.35, trim, false);
 };

 // ============================================================================
 // 1. GRAND MANSION (Floor 1: 0..4.6 | Floor 2: 4.6..9.2 | Roof: 9.2)
 // ============================================================================
 box(0, 0.015, 0, 27.6, 0.04, 19.6, wood, false);

 // --- Ground Floor Shell (y: 0 -> 4.3, 2nd floor top = 4.6) ---
 for (const x of [-14, 14]) {
  wallX(x, -10.35, -7.3, 0, 4.3);
  windowX(x, -6, 2.6, 0, 4.3, 1.15, 1.9, stone, true);
  wallX(x, -4.7, -1.9, 0, 4.3);
  doorwayX(x, 0, 3.8, 0, 4.3, 3.6);
  wallX(x, 1.9, 4.7, 0, 4.3);
  windowX(x, 6, 2.6, 0, 4.3, 1.15, 1.9, stone, true);
  wallX(x, 7.3, 10.35, 0, 4.3);
 }
 for (const side of [-1, 1]) {
  box(side * 15.1, 2.15, -2.1, 0.55, 4.3, 0.55, trim);
  box(side * 15.1, 2.15, 2.1, 0.55, 4.3, 0.55, trim);
  stoneArch(side * 15.1, 3.7, 0, 2.0, Math.PI / 2, 0.2);
 }

 for (const z of [-10, 10]) {
  wallZ(z, -13.65, -10.3, 0, 4.3);
  windowZ(z, -8.9, 2.8, 0, 4.3, 1.15, 1.9, stone, true);
  wallZ(z, -7.5, -1.7, 0, 4.3);
  doorwayZ(z, 0, 3.4, 0, 4.3, 3.6);
  wallZ(z, 1.7, 7.5, 0, 4.3);
  windowZ(z, 8.9, 2.8, 0, 4.3, 1.15, 1.9, stone, true);
  wallZ(z, 10.3, 13.65, 0, 4.3);
 }

 // Ground Floor Columns & Clean Partitions
 for (const cx of [-5.2, 1.8]) {
  for (const cz of [-3.8, 3.8]) {
   box(cx, 2.15, cz, 0.72, 4.3, 0.72, trim);
   box(cx, 0.2, cz, 0.96, 0.4, 0.96, darkStone, false);
   box(cx, 4.1, cz, 0.96, 0.4, 0.96, trim, false);
  }
 }
 for (const z of [-4.0, 4.0]) {
  box(-12.2, 2.15, z, 2.9, 4.3, 0.36, plaster);
  box(-9.45, 3.9, z, 2.6, 0.8, 0.36, plaster);
  box(-6.7, 2.15, z, 2.9, 4.3, 0.36, plaster);
 }
 // Enclosed Stairwell Shaft (x: 7.0..10.6, leaves roomy 3.0-unit East Corridor at x:10.6..13.65!)
 box(7.0, 2.15, -5.85, 0.36, 4.3, 7.6, plaster);
 box(7.0, 3.9, 0.0, 0.36, 0.8, 4.1, plaster);   // Archway z: -2..+2
 box(7.0, 2.15, 4.9, 0.36, 4.3, 5.7, plaster);   // Seals West side of stairs (z: +2..+7.75)
 box(10.6, 2.15, 3.0, 0.36, 4.3, 9.8, plaster);  // Seals East side of stairs
 box(8.8, 1.65, -1.9, 3.4, 3.3, 0.36, darkWood); // Seals North back of stairs on y=0 (1.3u below stair top y=4.6!)

 // --- 2nd Floor Slab WITH STAIRWELL CUTOUT (top y = 4.6, anti-tunneling colH = 0.95) ---
 // Stairwell void: x in [7.0, 10.6], z in [-1.6, +8.0]
 floorSlab(-3.325, 4.45, 0, 20.65, 0.3, 19.3, wood, 0.95);     // x: -13.65..+7.0
 floorSlab(10.325, 4.45, -5.625, 6.65, 0.3, 8.05, wood, 0.95); // North Landing (z: -9.65..-1.6, overlaps ramp!)
 floorSlab(10.325, 4.45, 8.825, 6.65, 0.3, 1.65, wood, 0.95);  // South Edge (z: +8.0..+9.65)
 floorSlab(12.125, 4.45, 3.2, 3.05, 0.3, 9.6, wood, 0.95);     // East Corridor (x: 10.6..13.65)

 // --- East Interior Grand Staircase (x: 7.2..10.4, climbs z:+7.8 -> -1.8 to y=4.6) ---
 buildStairRun(DIM.stairSteps,trim,(i,o)=>{const y=(i+1)*(4.6/DIM.stairSteps);o.position.set(8.8,y-.11,7.56-i*.48);o.scale.set(DIM.stairWidth,.22,.5);});
 box(7.0, 5.1, 3.2, 0.22, 1.0, 9.6, darkWood);
 box(8.8, 5.1, 8.0, 3.6, 1.0, 0.22, darkWood);
 box(10.6, 5.1, 3.2, 0.22, 1.0, 9.6, darkWood);

 // --- Second Floor Shell (y: 4.6 -> 8.9, Roof top = 9.2) ---
 for (const x of [-14, 14]) {
  wallX(x, -10.35, -7.3, 4.6, 4.3);
  windowX(x, -6, 2.6, 4.6, 4.3, 1.0, 1.95, stone, true);
  wallX(x, -4.7, -1.8, 4.6, 4.3);
  doorwayX(x, 0, 3.6, 4.6, 4.3, 3.6);
  wallX(x, 1.8, 4.7, 4.6, 4.3);
  windowX(x, 6, 2.6, 4.6, 4.3, 1.0, 1.95, stone, true);
  wallX(x, 7.3, 10.35, 4.6, 4.3);
 }
 for (const z of [-10, 10]) {
  wallZ(z, -13.65, -10.3, 4.6, 4.3);
  windowZ(z, -8.9, 2.8, 4.6, 4.3, 1.0, 1.95, stone, true);
  wallZ(z, -7.5, -1.4, 4.6, 4.3);
  windowZ(z, 0, 2.8, 4.6, 4.3, 1.0, 1.95, stone, true);
  wallZ(z, 1.4, 7.5, 4.6, 4.3);
  windowZ(z, 8.9, 2.8, 4.6, 4.3, 1.0, 1.95, stone, true);
  wallZ(z, 10.3, 13.65, 4.6, 4.3);
 }
 for (const px of [-4.5, 4.5]) {
  box(px, 6.75, -8.8, 0.32, 4.3, 1.7, plaster);
  box(px, 8.5, -6.5, 0.32, 0.8, 2.9, plaster);
  box(px, 6.75, -3.3, 0.32, 4.3, 3.5, plaster);
  box(px, 8.5, 0, 0.32, 0.8, 3.1, plaster);
  box(px, 6.75, 3.3, 0.32, 4.3, 3.5, plaster);
  box(px, 8.5, 6.5, 0.32, 0.8, 2.9, plaster);
  box(px, 6.75, 8.8, 0.32, 4.3, 1.7, plaster);
 }

 // --- West & East Balconies (overlap straight through x=±14 doorways -> ZERO threshold gaps!) ---
 // West Balcony (x: -17.8 .. -13.4, z: -6.6 .. +6.6, top = 4.6)
 floorSlab(-15.6, 4.45, 0, 4.4, 0.3, 13.2, trim, 0.95);
 box(-17.65, 5.1, 0, 0.28, 1.0, 13.0, trim);
 box(-15.7, 5.1, 6.45, 4.0, 1.0, 0.28, trim); // North edge z=-6.4 stays OPEN for West Exterior Stairs!

 // West Exterior Stone Staircase (climbs South z:-15.6 -> -6.2 to West Balcony y=4.6, NO jagged step colliders!)
 for (let i = 0; i < 18; i++) {
  const top = (i + 1) * (4.6 / 18);
  const z = -15.35 + i * 0.51;
  box(-16.0, top / 2, z, 3.1, top, 0.52, stone, false);
 }
 box(-16.0, 1.65, -6.35, 3.2, 3.3, 0.4, stone); // Seals North back under stair top (1.3u below ramp y=4.6)
 box(-17.7, 3.0, -11.0, 0.28, 6.0, 9.6, trim); // Outer stair balustrade wall (x:-17.84..-17.56)

 // East Balcony (x: +13.4 .. +17.8, z: -6.6 .. +6.6, top = 4.6)
 floorSlab(15.6, 4.45, 0, 4.4, 0.3, 13.2, trim, 0.95);
 box(17.65, 5.1, 0, 0.28, 1.0, 13.0, trim);
 box(15.7, 5.1, -6.45, 4.0, 1.0, 0.28, trim); // South edge z=+6.4 stays OPEN for Roof Stair Tower!

 for (const side of [-1, 1]) {
  for (const cz of [-5.2, -2.6, 0, 2.6, 5.2]) box(side * 14.8, 4.15, cz, 1.6, 0.45, 0.38, trim, false);
 }

 // --- PLAYABLE MANSION ROOF TERRACE (y = 9.2) + SEAMLESS RAMP TOWER + WEST PARKOUR ---
 // Route A: Enclosed SE Exterior Stone Roof-Stair Tower (x: 14.2..17.6, z: +6.4..+15.0, climbs y: 4.6 -> 9.2!)
 // Solid ground base underneath (y: 0..4.35) prevents ground players from entering heightAt footprint!
 box(15.9, 2.15, 10.7, 3.5, 4.3, 8.6, stone); // Solid stone tower base on y=0
 for (let i = 0; i < 18; i++) {
  const top = 4.6 + (i + 1) * (4.6 / 18);
  const z = 6.65 + i * 0.46;
  box(15.9, (4.3 + top) / 2, z, 3.1, top - 4.3, 0.48, trim, false);
 }
 box(17.65, 7.0, 10.7, 0.28, 5.4, 8.8, trim); // Outer parapet wall
 box(14.15, 7.0, 11.4, 0.28, 5.4, 7.2, trim); // Inner parapet wall
 // SE Roof Terrace Landing (connects stair top z=14.8 directly onto Roof Deck z=10.0!)
 floorSlab(13.8, 9.05, 12.6, 7.8, 0.3, 5.4, darkStone, 0.95);
 box(13.8, 9.68, 15.15, 7.8, 0.96, 0.32, trim);
 box(10.05, 9.68, 12.6, 0.32, 0.96, 5.2, trim);

 // Route B: Wide Jump-Crates on West Balcony (z: +2.0..+5.5, each jump ~0.9m, NO overlap!)
 floorSlab(-16.1, 3.0, 4.8, 2.2, 6.0, 2.2, crateMat, 6.0);  // top = 6.0 (from 4.6 -> +0.87m)
 floorSlab(-16.1, 3.8, 2.3, 2.2, 7.6, 2.2, crateMat, 7.6);  // top = 7.6 (from 6.0 -> +0.99m -> roof 9.2 = +0.99m!)

 // Mansion Roof Deck (y = 9.2, colH = 0.95 -> bottom 8.25 leaves 2.26m headroom on 2nd floor!)
 floorSlab(0, 9.05, 0, 28.0, 0.3, 20.0, darkStone, 0.95);
 for (const side of [-1, 1]) {
  const eaveZ = box(0, 9.0, side * 10.65, 30.2, 0.22, 1.8, roofMat, false);
  eaveZ.rotation.x = side * 0.36;
  const eaveX = box(side * 14.65, 9.0, 0, 1.8, 0.22, 22.0, roofMat, false);
  eaveX.rotation.z = -side * 0.36;
 }
 // Waist-high Roof Parapet Walls (clear openings at SE Landing x:10.3..13.8 & West Parkour z:1.4..3.6)
 box(0, 9.68, -9.85, 28.0, 0.96, 0.32, trim);
 box(-2.0, 9.68, 9.85, 24.0, 0.96, 0.32, trim);
 box(13.85, 9.68, 0, 0.32, 0.96, 19.6, trim);
 box(-13.85, 9.68, -4.3, 0.32, 0.96, 11.4, trim);
 box(-13.85, 9.68, 6.8, 0.32, 0.96, 6.2, trim);

 // Roof Cover (Skylight, Chimneys, HVAC & Crates)
 box(0, 9.65, 0, 7.6, 0.9, 4.6, trim);
 box(0, 10.35, 0, 7.0, 0.5, 4.0, glass, false);
 for (const cx of [-8.5, 8.5]) {
  box(cx, 10.4, -4.5, 1.4, 2.4, 1.4, brickWall);
  box(cx, 11.7, -4.5, 1.7, 0.24, 1.7, trim, false);
 }
 box(-7.5, 9.8, 5.2, 2.2, 1.2, 1.8, metal);
 box(7.5, 9.8, 4.8, 1.8, 1.2, 1.8, crateMat);

 // Facade trim, chandeliers, light shafts & furnishings
 for (const x of [-14, -10.5, -4.5, 4.5, 10.5, 14]) {
  for (const z of [-10.42, 10.42]) box(x, 4.5, z, 0.42, 9.0, 0.28, trim, false);
 }
 for (const z of [-10, -4.5, 4.5, 10]) {
  for (const x of [-14.42, 14.42]) box(x, 4.5, z, 0.28, 9.0, 0.42, trim, false);
 }
 box(0, 4.52, 0, 29.0, 0.26, 21.0, trim, false);
 for (const z of [-7, -2.5, 2.5, 7]) box(0, 8.75, z, 27.2, 0.22, 0.26, darkWood, false);
 for (const lx of [-8.5, 0, 8.5]) {
  box(lx, 8.35, 0, 0.08, 0.65, 0.08, metal, false);
  cylinder(lx, 7.95, 0, 0.5, 0.22, warmGlass, false, 10);
  if(lx===0){const pl=new T.PointLight(0xffcb88,.65,12,2);pl.position.set(lx,7.6,0);group.add(pl);}
 }

 const beamMat = new T.MeshBasicMaterial({
  color: 0xffe6b3, transparent: true, opacity: 0.06, depthWrite: false, side: T.DoubleSide
 });
 for (const bx of [-8.9, 0, 8.9]) {
  const beam = new T.Mesh(new T.CylinderGeometry(0.7, 1.8, 4.4, 8, 1, true), beamMat);
  beam.position.set(bx, 6.6, -7.8);
  beam.rotation.x = 0.35;
  beam.userData.noHit = true;
  group.add(beam);
 }

 box(-12.2, 1.3, -7.2, 0.6, 2.6, 2.8, darkWood);
 box(-9.2, 0.48, -6.5, 2.2, 0.96, 1.0, wood);
 box(-9.2, 0.48, 7.2, 3.2, 0.96, 1.25, darkWood);
 box(-9.2, 1.05, 7.68, 3.2, 0.85, 0.28, darkWood, false);
 box(-9.2, 0.35, 5.4, 1.8, 0.7, 0.9, wood);
 box(0, 5.02, 0, 3.6, 0.84, 2.0, darkWood);
 box(0, 5.48, 0, 3.3, 0.12, 1.7, new T.MeshStandardMaterial({ color: 0x2f543e, roughness: 0.92 }), false);
 for (const [bx, bz, c] of [[-0.6, -0.2, 0xf0e2b6], [0.2, 0.25, 0xa83c32], [0.85, -0.25, 0x2f3438]]) {
  const ball = new T.Mesh(new T.SphereGeometry(0.08, 8, 6), new T.MeshStandardMaterial({ color: c, roughness: 0.4 }));
  ball.position.set(bx, 5.59, bz);
  ball.userData.noHit = true;
  group.add(ball);
 }
 box(-9.2, 5.05, -6.5, 2.4, 0.9, 1.05, wood);
 box(-12.2, 5.7, 6.2, 0.9, 2.2, 2.2, darkWood);
 const rug1 = new T.Mesh(new T.PlaneGeometry(4.4, 3.2), new T.MeshStandardMaterial({ color: 0x6e473b, roughness: 1 }));
 rug1.rotation.x = -Math.PI / 2; rug1.position.set(-9.2, 0.045, 6.5); rug1.userData.noHit = true; group.add(rug1);
 const rug2 = new T.Mesh(new T.PlaneGeometry(5.6, 3.8), new T.MeshStandardMaterial({ color: 0x5c5144, roughness: 1 }));
 rug2.rotation.x = -Math.PI / 2; rug2.position.set(0, 4.615, 0); rug2.userData.noHit = true; group.add(rug2);

 // ============================================================================
 // 2. WEST FORECOURT (Mid West) + VEHICLES (exact AABB colliders, zero invisible edges!)
 // ============================================================================
 // Stepped square stone fountain (exact visual == collider match!)
 box(-26, 0.48, 0, 5.4, 0.96, 5.4, trim);
 box(-26, 0.88, 0, 4.6, 0.14, 4.6, waterMat, false);
 box(-26, 1.25, 0, 1.1, 1.7, 1.1, darkStone);
 box(-26, 1.95, 0, 2.2, 0.2, 2.2, trim, false);
 for (const z of [-8.5, 8.5]) {
  box(-34, 0.52, z, 3.2, 1.04, 1.3, darkStone);
  box(-34, 1.18, z, 2.7, 0.55, 0.9, hedgeMat, false);
  box(-19, 0.52, z, 2.8, 1.04, 1.3, darkStone);
  box(-19, 1.18, z, 2.3, 0.55, 0.9, hedgeMat, false);
 }

 const buildCar = (x, z, facingZ, bodyColor, isSUV = true) => {
  const carMat = new T.MeshStandardMaterial({ color: bodyColor, roughness: 0.36, metalness: 0.48 });
  const rimMat = new T.MeshStandardMaterial({ color: 0xb7bebc, roughness: 0.3, metalness: 0.7 });
  const tireMat = new T.MeshStandardMaterial({ color: 0x1c1f1e, roughness: 0.95 });
  const len = 4.9, wid = 2.25, cabL = isSUV ? 2.8 : 2.2, cabH = isSUV ? 0.68 : 0.56;
  const w = facingZ ? wid : len, d = facingZ ? len : wid;
  box(x, 0.72, z, w, 0.88, d, carMat, true); // Strictly axis-aligned AABB (no rotated snag!)
  box(x, 1.38, z, facingZ ? 1.92 : cabL, cabH, facingZ ? cabL : 1.92, carMat, true);
  if (isSUV) box(x, 1.76, z, facingZ ? 1.6 : 2.2, 0.08, facingZ ? 2.2 : 1.6, metal, false);
  for (const s1 of [-1.55, 1.55]) {
   for (const s2 of [-1.1, 1.1]) {
    const wx = facingZ ? x + s2 : x + s1, wz = facingZ ? z + s1 : z + s2;
    const wheel = new T.Mesh(new T.CylinderGeometry(0.43, 0.43, 0.26, 12), tireMat);
    wheel.position.set(wx, 0.43, wz);
    wheel.rotation.x = Math.PI / 2;
    if (facingZ) wheel.rotation.z = Math.PI / 2;
    wheel.userData.noHit = true;
    group.add(wheel);
    const rim = new T.Mesh(new T.CylinderGeometry(0.24, 0.24, 0.28, 8), rimMat);
    rim.position.copy(wheel.position);
    rim.rotation.copy(wheel.rotation);
    rim.userData.noHit = true;
    group.add(rim);
   }
  }
 };
 buildCar(-49.5, -16, true, 0x3b4844, false); // T-Spawn Sedan (North-South aligned)
 buildCar(-23.0, -29, false, 0x262d30, true); // A-Long Armored SUV (East-West aligned)

 // ============================================================================
 // 3. NORTH LANE (A-Long) & BOMBSITE A (Garage shifted z:-39..-27 so East door is 100% clear!)
 // ============================================================================
 wallZ(-34, -36, -33.2, 0, 3.2, stone);
 doorwayZ(-34, -31.8, 2.4, 0, 3.2, 2.5, stone);
 wallZ(-34, -30.6, -30, 0, 3.2, stone);
 wallZ(-41, -36, -30, 0, 3.2, stone);
 doorwayX(-30, -37.5, 2.8, 0, 3.2, 2.5, stone);
 wallX(-30, -41, -38.9, 0, 3.2, stone);
 wallX(-30, -36.1, -34, 0, 3.2, stone);
 wallX(-36, -41, -34, 0, 3.2, stone);
 floorSlab(-33, 3.28, -37.5, 6.8, 0.28, 7.8, roofMat, 0.95);
 floorSlab(-28.7, 0.85, -39.5, 2.0, 1.7, 2.4, containerMat, 1.7); // Step-up dumpster onto Kiosk Roof

 wallX(-6, -42.5, -33.0, 0, 3.7, stone);
 wallX(-6, -22.0, -16.5, 0, 3.7, stone);
 box(-6, 4.0, -27.5, 0.9, 0.55, 11.4, trim, false);
 stoneArch(-6, 3.5, -27.5, 5.2, Math.PI / 2, 0.3);
 box(-12, 0.58, -25.5, 2.8, 1.16, 1.3, sandbagMat);
 box(4, 0.65, -33.5, 3.0, 1.3, 1.4, darkStone);
 box(5, 0.6, -20.5, 2.2, 1.2, 1.2, crateMat);

 // --- Bombsite A: Estate Garage (x: 22..38, z: -39..-27) + Clear North "Heaven" Stairs ---
 wallZ(-39, 22, 38, 0, 4.1, brickWall);
 wallZ(-27, 22, 26.5, 0, 4.1, brickWall);
 doorwayZ(-27, 30, 7.0, 0, 4.1, 3.4, brickWall);
 wallZ(-27, 33.5, 38, 0, 4.1, brickWall);
 for (let sy = 3.45; sy <= 3.9; sy += 0.16) box(30, sy, -27.15, 6.9, 0.08, 0.1, metal, false);
 wallX(22, -39, -34.8, 0, 4.1, brickWall);
 windowX(22, -33, 3.6, 0, 4.1, 1.15, 1.65, brickWall);
 wallX(22, -31.2, -27, 0, 4.1, brickWall);
 wallX(38, -39, -34.5, 0, 4.1, brickWall);
 doorwayX(38, -33, 3.0, 0, 4.1, 3.2, brickWall); // Completely unobstructed East Exit!
 wallX(38, -31.5, -27, 0, 4.1, brickWall);

 // Garage Walkable Roof ("A Heaven", top y = 4.4, colH = 0.95 -> bottom 3.45)
 floorSlab(30, 4.25, -33, 16.8, 0.3, 12.8, darkStone, 0.95);
 box(25.5, 4.75, -39.2, 7.6, 0.7, 0.32, trim);  // North parapet (leaves x:29.5..33.5 open for stairs!)
 box(25.5, 4.75, -26.8, 7.4, 0.7, 0.32, trim);
 box(30, 5.0, -33.5, 2.6, 1.2, 2.2, metal);

 // Garage North-Side Exterior Stairs (z: -42.2..-39.4, climbs West x: 40.0 -> 30.8 to y=4.4, NO step colliders!)
 buildStairRun(DIM.exteriorSteps,metal,(i,o)=>{const top=(i+1)*(4.4/DIM.exteriorSteps);o.position.set(39.75-i*.51,top/2,-40.8);o.scale.set(.52,top,2.7);});
 box(30.6, 1.6, -40.8, 0.4, 3.2, 2.8, brickWall); // Seals West back under stair top (1.2u below y=4.4!)
 box(35.3, 2.7, -42.25, 9.8, 5.4, 0.25, metal);  // Outer stair guard wall

 box(24.5, 0.65, -36.5, 3.2, 1.3, 1.2, metal);
 box(34.5, 0.58, -36.5, 2.6, 1.16, 1.1, wood);
 const gLight = new T.PointLight(0xffd296, 0.72, 14, 2);
 gLight.position.set(30, 3.5, -33);
 group.add(gLight);

 // A-Site Loading Platform (y=1.05) + Step-Up Crates onto Garage Roof
 floorSlab(19.5, 0.525, -21.0, 6.0, 1.05, 7.0, trim, 1.05);
 const dockRamp = box(15.0, 0.52, -22.75, Math.hypot(3.0, 1.05), 0.16, 3.5, trim, false);
 dockRamp.rotation.z = Math.atan2(1.05, 3.0);
 box(19.5, 1.48, -24.25, 5.8, 0.86, 0.36, darkStone);
 floorSlab(21.4, 1.35, -25.6, 2.2, 2.7, 2.2, crateMat, 2.7); // top=2.7 -> roof 4.4 (jump=1.05m!)

 // A-Site Cover & Boost Crates (all floorSlabs for clean standing)
 floorSlab(29.5, 0.65, -21.5, 2.5, 1.3, 2.5, crateMat, 1.3);
 floorSlab(31.4, 0.55, -21.5, 1.3, 1.1, 1.3, crateMat, 1.1);
 floorSlab(29.5, 1.85, -21.5, 1.4, 1.1, 1.4, crateMat, 1.1);
 floorSlab(36.0, 1.05, -22.5, 2.6, 2.1, 4.8, containerMat, 2.1);
 box(24.5, 0.52, -24.8, 3.4, 1.04, 1.1, sandbagMat);

 // ============================================================================
 // 4. SOUTH LANE (B-Long), COVERED GALLERY & BOMBSITE B (Wine Barn shifted z: 27..39)
 // ============================================================================
 for (const px of [-33, -25]) {
  for (const pz of [24, 32]) box(px, 1.8, pz, 0.72, 3.6, 0.72, trim);
 }
 floorSlab(-29, 3.72, 28, 9.6, 0.28, 9.6, roofMat, 0.95);
 box(-29, 0.52, 28, 2.2, 1.04, 2.2, darkStone);
 floorSlab(-35.0, 0.65, 26.0, 2.0, 1.3, 2.0, darkStone, 1.3);
 floorSlab(-35.0, 1.35, 28.5, 2.0, 2.7, 2.0, crateMat, 2.7);

 for (let x = -14; x <= 6; x += 5.0) {
  box(x, 1.75, 22.0, 0.5, 3.5, 0.5, trim);
  box(x, 1.75, 27.5, 0.5, 3.5, 0.5, trim);
  box(x, 3.62, 24.75, 0.34, 0.28, 6.0, darkWood, false);
 }
 for (const z of [22.0, 27.5]) box(-4, 3.48, z, 21.5, 0.24, 0.36, darkWood, false);
 const bulbs = new T.InstancedMesh(new T.SphereGeometry(0.11, 6, 6), warmGlass, 18);
 for (let i = 0; i < 18; i++) {
  dummy.position.set(-13.5 + i * 1.15, 3.32 - Math.sin((i % 5) * 0.6) * 0.14, i % 2 === 0 ? 23.2 : 26.3);
  dummy.scale.set(1, 1, 1); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
  bulbs.setMatrixAt(i, dummy.matrix);
 }
 bulbs.instanceMatrix.needsUpdate = true; bulbs.userData.noHit = true; group.add(bulbs);

 // Covered Wine Gallery ("Тёмка", x: -16..+14, z: 33.5..39.0, Roof top = 4.4!)
 wallZ(39.0, -16, 14, 0, 4.1, brickWall);
 wallZ(33.5, -16, -12, 0, 4.1, brickWall);
 doorwayZ(33.5, -9.5, 5.0, 0, 4.1, 3.3, brickWall);
 wallZ(33.5, -7, -2, 0, 4.1, brickWall);
 doorwayZ(33.5, 0.5, 5.0, 0, 4.1, 3.3, brickWall);
 wallZ(33.5, 3, 8, 0, 4.1, brickWall);
 doorwayZ(33.5, 10.5, 5.0, 0, 4.1, 3.3, brickWall);
 wallZ(33.5, 13, 14, 0, 4.1, brickWall);
 floorSlab(-1, 4.25, 36.25, 30.4, 0.3, 6.2, darkStone, 0.95);
 box(-1, 4.75, 33.4, 29.8, 0.7, 0.3, trim);
 for (const cx of [-13.5, -4.5, 5.5]) cylinder(cx, 0.65, 37.6, 0.65, 1.3, darkWood, true, 10);
 const tunnelLight = new T.PointLight(0xffb463, 0.8, 16, 2);
 tunnelLight.position.set(-1, 3.3, 36.2);
 group.add(tunnelLight);

 // --- Bombsite B: Wine Barn (x: 22..38, z: 27..39) + Clear South Roof Stairs ---
 wallZ(39, 22, 38, 0, 4.1, brickWall);
 wallZ(27, 22, 26.5, 0, 4.1, brickWall);
 doorwayZ(27, 30, 7.0, 0, 4.1, 3.4, brickWall);
 wallZ(27, 33.5, 38, 0, 4.1, brickWall);
 stoneArch(30, 3.3, 27, 3.3, 0, 0.22);
 wallX(22, 27, 31.0, 0, 4.1, brickWall);
 doorwayX(22, 32.5, 3.0, 0, 4.1, 3.2, brickWall); // Clear West Arch
 wallX(22, 34.0, 39, 0, 4.1, brickWall);
 wallX(38, 27, 31.0, 0, 4.1, brickWall);
 doorwayX(38, 32.5, 3.0, 0, 4.1, 3.2, brickWall); // Clear East Arch
 wallX(38, 34.0, 39, 0, 4.1, brickWall);

 // Wine Barn Roof & Catwalk Bridge (all top = 4.4, overlapping cleanly!)
 floorSlab(30, 4.25, 33, 16.8, 0.3, 12.8, darkStone, 0.95);
 floorSlab(18.0, 4.25, 36.25, 8.8, 0.3, 6.2, darkStone, 0.95); // Connects Gallery Roof & Barn Roof!
 box(30, 4.75, 26.8, 16.4, 0.7, 0.32, trim);

 // Wine Barn South-Side Exterior Stairs (z: 39.4..42.2, climbs West x: 40.0 -> 30.8 to y=4.4)
 buildStairRun(DIM.exteriorSteps,stone,(i,o)=>{const top=(i+1)*(4.4/DIM.exteriorSteps);o.position.set(39.75-i*.51,top/2,40.8);o.scale.set(.52,top,2.7);});
 box(30.6, 1.6, 40.8, 0.4, 3.2, 2.8, brickWall); // Seals West back under stair top
 box(35.3, 2.7, 42.25, 9.8, 5.4, 0.25, trim);

 // B-Long Crate Climb onto Wine Gallery/Barn Roof (clear of West doorway at z=32.5!)
 floorSlab(16.0, 0.75, 29.0, 2.2, 1.5, 2.2, crateMat, 1.5); // top = 1.5
 floorSlab(18.4, 1.45, 29.0, 2.2, 2.9, 2.2, crateMat, 2.9); // top = 2.9 -> Barn Roof 4.4 (jump 0.93m!)

 for (const bx of [25, 27.2, 33, 35.2]) cylinder(bx, 0.72, 36.8, 0.72, 1.44, darkWood, true, 12);
 const bBarnLight = new T.PointLight(0xffb974, 0.75, 14, 2);
 bBarnLight.position.set(30, 3.5, 33);
 group.add(bBarnLight);

 // --- Bombsite B: Fountain & Cover ---
 box(28, 0.48, 21.5, 4.2, 0.96, 4.2, trim);
 box(28, 0.88, 21.5, 3.5, 0.14, 3.5, waterMat, false);
 box(28, 1.25, 21.5, 1.0, 1.6, 1.0, darkStone);
 box(28, 1.9, 21.5, 2.0, 0.2, 2.0, trim, false);
 floorSlab(20, 0.65, 20.0, 2.2, 1.3, 2.2, crateMat, 1.3);
 floorSlab(35.5, 0.65, 23.0, 2.4, 1.3, 1.8, crateMat, 1.3);
 floorSlab(35.5, 1.75, 23.0, 1.3, 1.0, 1.3, crateMat, 1.0);
 box(33.5, 0.54, 17.0, 3.6, 1.08, 1.1, sandbagMat);
 box(28.5, 1.15, 15.6, 9.0, 2.3, 0.65, stone);

 // ============================================================================
 // 5. EAST CONNECTOR & CT-SPAWN
 // ============================================================================
 for (const z of [-7.5, 7.5]) {
  box(24, 0.56, z, 2.8, 1.12, 1.3, darkStone);
  box(24, 1.25, z, 2.3, 0.55, 0.9, hedgeMat, false);
 }
 box(34, 0.62, 0, 2.8, 1.24, 3.2, sandbagMat);
 for (const z of [-12, 12]) box(49.5, 0.58, z, 2.6, 1.16, 1.4, sandbagMat);
 box(53.5, 0.68, 0, 2.2, 1.36, 4.2, crateMat);

 // ============================================================================
 // 6. DECALS, IVY, PUDDLES, CONTACT SHADOWS, TREES & CLOUD SKY
 // ============================================================================
 const addSiteDecal = (letter, x, z, hex) => {
  const tex=cachedTextureSet("decal:"+letter+":"+hex,()=>{
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const q = c.getContext("2d");
  q.strokeStyle = hex; q.lineWidth = 10; q.setLineDash([22, 14]); q.strokeRect(14, 14, 228, 228);
  q.setLineDash([]); q.fillStyle = "rgba(24,26,24,0.38)"; q.fillRect(24, 24, 208, 208);
  q.fillStyle = hex; q.font = "900 148px sans-serif"; q.textAlign = "center"; q.textBaseline = "middle";
  q.fillText(letter, 128, 134);
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;return texture;
  });
  const m = new T.Mesh(new T.PlaneGeometry(5.6, 5.6), new T.MeshBasicMaterial({
   map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2
  }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.03, z); m.userData.noHit = true; group.add(m);
 };
 addSiteDecal("A", 29.0, -24.8, "#e2a24f");
 addSiteDecal("B", 29.0, 24.5, "#e26e4f");

 const addSign = (text, x, y, z, rotY, accent) => {
  const tex=cachedTextureSet("sign:"+text+":"+accent,()=>{
  const c = document.createElement("canvas"); c.width = 256; c.height = 128;
  const q = c.getContext("2d");
  q.fillStyle = "#202523"; q.fillRect(0, 0, 256, 128);
  q.strokeStyle = accent; q.lineWidth = 8; q.strokeRect(6, 6, 244, 116);
  q.fillStyle = accent; q.font = "bold 58px sans-serif"; q.textAlign = "center"; q.textBaseline = "middle";
  q.fillText(text, 128, 66);
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;return texture;
  });
  const p = new T.Mesh(new T.PlaneGeometry(2.2, 1.1), new T.MeshBasicMaterial({ map: tex }));
  p.position.set(x, y, z); p.rotation.y = rotY; p.userData.noHit = true; group.add(p);
 };
 addSign("SITE A", 25.2, 2.8, -26.55, 0, "#e5ad63");
 addSign("SITE B", 25.2, 2.8, 26.55, Math.PI, "#e57d63");
 addSign("MANSION", -14.48, 5.1, 0, -Math.PI / 2, "#d8caa8");

 const ivySpots = [
  [-14.4, 2.4, -8.5], [-14.4, 3.2, 8.2], [14.4, 2.6, -8.2], [14.4, 3.0, 8.5],
  [-8.0, 2.8, -10.4], [8.0, 2.4, 10.4], [22.4, 2.6, 29.2], [37.6, 2.8, 29.2], [-14.0, 3.6, 22.0]
 ];
 const ivyMesh = new T.InstancedMesh(unit, hedgeMat, ivySpots.length * 4);
 ivySpots.forEach(([ix, iy, iz], idx) => {
  for (let k = 0; k < 4; k++) {
   dummy.position.set(ix + ((k % 2) - 0.5) * 0.45, iy - k * 0.55, iz + ((k >> 1) - 0.5) * 0.45);
   dummy.scale.set(0.55, 0.75, 0.55); dummy.rotation.set(0, k * 0.5, 0); dummy.updateMatrix();
   ivyMesh.setMatrixAt(idx * 4 + k, dummy.matrix);
  }
 });
 ivyMesh.instanceMatrix.needsUpdate = true; ivyMesh.userData.noHit = true; group.add(ivyMesh);

 const puddles = [[-32, -2, 3.2], [-21, 5, 2.6], [19, -29, 3.0], [26, 18, 2.8], [32, -4, 3.0], [-14, -27, 2.5]];
 const puddleInst = new T.InstancedMesh(new T.CircleGeometry(1, 14), puddleMat, puddles.length);
 puddles.forEach(([px, pz, pr], i) => {
  dummy.position.set(px, 0.028, pz); dummy.rotation.set(-Math.PI / 2, 0, i * 0.7); dummy.scale.set(pr, pr * 0.72, 1);
  dummy.updateMatrix(); puddleInst.setMatrixAt(i, dummy.matrix);
 });
 puddleInst.instanceMatrix.needsUpdate = true; puddleInst.userData.noHit = true; group.add(puddleInst);

 const trees = [
  [-40, -39], [-18, -39], [16, -39], [40, -39],
  [-40, 39], [-18, 39], [16, 39], [40, 39],
  [-40, -14], [-40, 14], [40, -14], [40, 14],
  [-52, -32], [-52, 32], [52, -32], [52, 32]
 ];
 const tTrunk = new T.InstancedMesh(new T.CylinderGeometry(0.22, 0.34, 2.8, 7), darkWood, trees.length);
 const tCrown = new T.InstancedMesh(new T.ConeGeometry(1.15, 4.4, 8), new T.MeshLambertMaterial({ color: 0x455b41 }), trees.length);
 trees.forEach(([tx, tz], i) => {
  dummy.position.set(tx, 1.4, tz); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
  tTrunk.setMatrixAt(i, dummy.matrix);
  dummy.position.set(tx, 4.5, tz); dummy.rotation.set(0, (i % 4) * 0.4, 0); dummy.updateMatrix();
  tCrown.setMatrixAt(i, dummy.matrix);
  addCollider(tx, tz, 0.75, 0.75, 0, 0, 2.8);
 });
 tTrunk.instanceMatrix.needsUpdate = true; tCrown.instanceMatrix.needsUpdate = true;
 tTrunk.castShadow = tCrown.castShadow = true; tCrown.userData.noHit = true;
 group.add(tTrunk, tCrown);

 const aoSpots = [
  ...trees.map(([x, z]) => [x, z, 1.6, 1.6]),
  [-23, -29, 3.2, 1.7], [-49.5, -16, 1.7, 3.2], [-26, 0, 3.4, 3.4], [28, 21.5, 2.8, 2.8]
 ];
 const aoInst = new T.InstancedMesh(new T.CircleGeometry(1, 12), new T.MeshBasicMaterial({
  color: 0x1e211d, transparent: true, opacity: 0.22, depthWrite: false
 }), aoSpots.length);
 aoSpots.forEach(([ax, az, sx, sz], i) => {
  dummy.position.set(ax, 0.025, az); dummy.rotation.set(-Math.PI / 2, 0, 0); dummy.scale.set(sx, sz, 1);
  dummy.updateMatrix(); aoInst.setMatrixAt(i, dummy.matrix);
 });
 aoInst.instanceMatrix.needsUpdate = true; aoInst.userData.noHit = true; group.add(aoInst);

 const lamps = [[-36, -6], [-36, 6], [-20, -23], [-20, 23], [19, -15], [19, 15], [38, -11], [38, 11]];
 lamps.forEach(([lx, lz], i) => {
  cylinder(lx, 2.1, lz, 0.12, 4.2, metal, false, 8);
  box(lx, 4.35, lz, 0.46, 0.48, 0.46, warmGlass, false);
  if(i===0||i===4){const l=new T.PointLight(0xffcf91,.58,13,2);l.position.set(lx,4.1,lz);group.add(l);}
 });

 const farMat = new T.MeshLambertMaterial({ color: 0x7b7f76 });
 const farRoof = new T.MeshLambertMaterial({ color: 0x524c47 });
 const farVillas = [
  [-72, -55, 16, 12, 9], [-35, -62, 18, 12, 8], [12, -64, 20, 14, 10], [65, -56, 16, 12, 8],
  [-72, 55, 16, 12, 8], [-25, 62, 18, 12, 9], [28, 62, 18, 12, 8], [68, 54, 15, 12, 9]
 ];
 for (const [fx, fz, fw, fd, fh] of farVillas) {
  box(fx, fh / 2, fz, fw, fh, fd, farMat, false);
  box(fx, fh + 0.4, fz, fw + 1.2, 0.8, fd + 1.2, farRoof, false);
 }

 const skyMat = new T.ShaderMaterial({
  uniforms:{uTime:{value:0}},
  side: T.BackSide, depthWrite: false, fog: false, toneMapped: false,
  vertexShader: "varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
  fragmentShader: `
   precision highp float;
   varying vec3 vD;
   uniform float uTime;
   float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
   float n3(vec3 x){
    vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);
    return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);
   }
   float fbm(vec3 p){float n=0.,a=.5;for(int i=0;i<4;i++){n+=n3(p)*a;p=p*2.02+vec3(5.3,2.7,7.1);a*=.5;}return n;}
   void main(){
    vec3 d=normalize(vD);
    float h=clamp((d.y+0.08)/1.08,0.0,1.0);
    vec3 c=mix(vec3(0.75,0.69,0.60),vec3(0.32,0.44,0.54),smoothstep(0.0,0.45,h));
    c=mix(c,vec3(0.13,0.23,0.34),smoothstep(0.45,1.0,h));
    float cl=fbm(normalize(vec3(d.x,d.y*0.65,d.z))*6.5+vec3(1.5+uTime*0.006,2.1,0.8+uTime*0.003));
    float mask=smoothstep(0.50,0.75,cl)*smoothstep(0.04,0.38,h);
    c=mix(c,vec3(0.92,0.84,0.74),mask*0.32);
    float sun=max(dot(d,normalize(vec3(-0.45,0.40,-0.79))),0.0);
    c+=vec3(1.0,0.82,0.58)*pow(sun,40.0)*0.30+vec3(1.0,0.85,0.66)*pow(sun,5.0)*0.08;
    c+=(h31(gl_FragCoord.xyz)-0.5)/255.0;
    gl_FragColor=vec4(max(c,0.0),1.0);
   }`
 });
 const sky = new T.Mesh(new T.SphereGeometry(200, 44, 28), skyMat);
 sky.position.y = -8; sky.renderOrder = -100; sky.userData.noHit = true; group.add(sky);

 const fill = new T.HemisphereLight(0xdbeaf4, 0x746d60, 1.05);
 group.add(fill);
 const key = new T.DirectionalLight(0xffe1b8, 1.22);
 key.position.set(-44, 64, -56);
 key.castShadow = false;
 group.add(key);

 // --- Seamless Ramps (overlap cleanly into landings, ZERO ground conflicts!) ---
 const rampZones=[
{minX:7.15,maxX:10.45,minZ:-2.1,maxZ:7.9,sample:(x,z)=>Math.max(0,Math.min(1,(7.8-z)/9.6))*4.6*S},
{minX:-17.55,maxX:-14.35,minZ:-15.65,maxZ:-6.1,sample:(x,z)=>Math.max(0,Math.min(1,(z+15.6)/9.2))*4.6*S},
{minX:14.3,maxX:17.5,minZ:6.2,maxZ:15.1,sample:(x,z)=>(4.6+Math.max(0,Math.min(1,(z-6.4)/8.6))*4.6)*S},
{minX:13.45,maxX:16.6,minZ:-24.55,maxZ:-20.95,sample:(x,z)=>Math.max(0,Math.min(1,(x-13.5)/3))*1.05*S},
{minX:30.5,maxX:40.05,minZ:-42.1,maxZ:-39.4,sample:(x,z)=>Math.max(0,Math.min(1,(40-x)/9.2))*4.4*S},
{minX:30.5,maxX:40.05,minZ:39.4,maxZ:42.1,sample:(x,z)=>Math.max(0,Math.min(1,(40-x)/9.2))*4.4*S}];
 const rampGrid=new Map(),cellKey=(x,z)=>Math.floor(x/DIM.rampGridCell)+":"+Math.floor(z/DIM.rampGridCell);
 for(const zone of rampZones)for(let gx=Math.floor(zone.minX/DIM.rampGridCell);gx<=Math.floor(zone.maxX/DIM.rampGridCell);gx++)for(let gz=Math.floor(zone.minZ/DIM.rampGridCell);gz<=Math.floor(zone.maxZ/DIM.rampGridCell);gz++){const k=gx+":"+gz;if(!rampGrid.has(k))rampGrid.set(k,[]);rampGrid.get(k).push(zone);}
 const heightAt=(x,z)=>{const px=x/S,pz=z/S,list=rampGrid.get(cellKey(px,pz));if(!list)return 0;let h=0;for(const zone of list){if(px<zone.minX||px>zone.maxX||pz<zone.minZ||pz>zone.maxZ)continue;h=Math.max(h,zone.sample(px,pz));}return h;};

 const batchedMeshCount=batchRepeatedMeshes(group);
 group.traverse(o=>{if(o.userData?.noHit){o.castShadow=false;o.receiveShadow=false;}});
 group.scale.setScalar(S);
 group.visible = false;
 const scalePoint = p => [p[0] * S, p[1] * S, p[2] * S];

 // --- Verified Obstacle-Free Bot Spawns & Patrol Routes ---


 const bots = BOT_SPECS.map((b, i) => ({
  id: "arena-bot-" + String(i + 1).padStart(2, "0"),
  archetype: i % 6 === 2 ? "officer" : i % 4 === 1 ? "sentinel" : "patrol",
  at: scalePoint(b.at),
  yaw: b.at[0] > 0 ? Math.PI / 2 : -Math.PI / 2,
  respawn: true,
  route: b.route.map(scalePoint)
 }));

 return {
  group,
  sky,
  updateSky:t=>{skyMat.uniforms.uTime.value=t;},
  batchedMeshCount,
  dispose:()=>{const gs=new Set(),ms=new Set();group.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)for(const m of (Array.isArray(o.material)?o.material:[o.material]))ms.add(m);});scene.remove(group);for(const g of gs)g.dispose();for(const m of ms)m.dispose();},
  addCollider,
  heightAt,
  spawns: {
   player: { position: scalePoint([-51, 0, 0]), yaw: -Math.PI / 2 },
   bots
  },
  bounds: { minX: -56.5 * S, maxX: 56.5 * S, minZ: -45.2 * S, maxZ: 45.2 * S }
 };
}

export function createArena(T, scene, materials, registerCollider) {
 return createMansion(T, scene, materials, registerCollider);
}
