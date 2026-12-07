// Mansion · Fortified Estate v2.0 (CS-style tactical map)
// Physics reference: S = 0.62 -> 1.0 unit = 0.62 m | Comfortable jump <= 2.35 units (1.46 m)

function createMansion(T, scene, materials, registerCollider) {
 const S = 0.62;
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
  return { map: wrap(cA, true), bumpMap: wrap(cB, false), roughnessMap: wrap(cR, false) };
 };

 const pbrStone = makePBRMaps(256, (a, b, r, s) => {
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
 });

 const pbrCobble = makePBRMaps(256, (a, b, r, s) => {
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
 });

 const pbrBrick = makePBRMaps(256, (a, b, r, s) => {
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
 });

 const pbrPlank = makePBRMaps(256, (a, b, r, s) => {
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
 });

 const pbrRoof = makePBRMaps(256, (a, b, r, s) => {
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
 });

 const texCrate = (() => {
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
 })();

 // --- Materials ---
 const pbrMat = (color, pbr, bumpScale = 0.055, roughness = 0.92, metalness = 0.04) =>
  new T.MeshStandardMaterial({
   color,
   map: pbr?.map || null,
   bumpMap: pbr?.bumpMap || null,
   bumpScale,
   roughnessMap: pbr?.roughnessMap || null,
   roughness,
   metalness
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

 // --- World-Space UV Box Cache (prevents texture stretching on walls & floors) ---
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

 const dummy = new T.Object3D();
 const addCollider = (x, z, w, d, rot = 0, b = 0, t = 4) =>
  registerCollider(x * S, z * S, w * S, d * S, rot, b * S, t * S);

 const addFloorCollider = (x, z, w, d, b, t) => {
  const c = addCollider(x, z, w, d, 0, b, t);
  c.isFloor = true;
  return c;
 };

 const box = (x, y, z, w, h, d, m, solid = true, rot = 0) => {
  const o = new T.Mesh(boxGeometry(w, h, d, m), m);
  o.position.set(x, y, z);
  o.scale.set(w, h, d);
  o.rotation.y = rot;
  o.castShadow = true;
  o.receiveShadow = true;
  if (!solid) o.userData.noHit = true;
  group.add(o);
  if (solid) {
   o.userData.collider = addCollider(x, z, w, d, rot, Math.max(0, y - h / 2), y + h / 2);
  }
  return o;
 };

 // Walkable slabs block bullets (noHit = false) and register isFloor colliders.
 const floorSlab = (x, y, z, w, h, d, m) => {
  const o = new T.Mesh(boxGeometry(w, h, d, m), m);
  o.position.set(x, y, z);
  o.scale.set(w, h, d);
  o.castShadow = true;
  o.receiveShadow = true;
  group.add(o);
  o.userData.collider = addFloorCollider(x, z, w, d, Math.max(0, y - h / 2), y + h / 2);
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

 // Decorative architectural half-arch (non-blocking visual polish)
 const stoneArch = (x, y, z, radius, rotY = 0, tube = 0.24) => {
  const m = new T.Mesh(new T.TorusGeometry(radius, tube, 8, 18, Math.PI), trim);
  m.position.set(x, y, z);
  m.rotation.y = rotY;
  m.castShadow = true;
  m.userData.noHit = true;
  group.add(m);
  box(x, y + radius + 0.08, z, 0.45, 0.45, 0.65, darkStone, false, rotY); // Keystone
 };

 // --- Ground & Lane Paving ---
 const groundGeo = new T.PlaneGeometry(124, 100);
 materials.applyWear?.({ isMesh: true, geometry: groundGeo });
 const ground = new T.Mesh(groundGeo, grass);
 ground.rotation.x = -Math.PI / 2;
 ground.position.y = -0.05;
 ground.receiveShadow = true;
 group.add(ground);

 box(-49.5, -0.015, 0, 13, 0.06, 78, paving, false);        // T-Spawn Apron
 box(49.5, -0.015, 0, 13, 0.06, 78, paving, false);         // CT-Spawn Apron
 box(-28.5, -0.01, 0, 29, 0.06, 26, courtyardPaving, false); // West Forecourt
 box(28.5, -0.01, 0, 29, 0.06, 26, courtyardPaving, false);  // East Connector
 box(0, -0.01, -28.5, 86, 0.06, 25, paving, false);         // A-Lane & A-Site
 box(0, -0.01, 28.5, 86, 0.06, 25, courtyardPaving, false); // B-Lane & B-Site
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

 const windowZ = (z, x, w, y0, wallH, sillH = 1.1, winH = 1.85, m = stone, shutters = false) => {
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

 const windowX = (x, z, w, y0, wallH, sillH = 1.1, winH = 1.85, m = stone, shutters = false) => {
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

 const doorwayZ = (z, x, w, y0, wallH, doorH = 3.5, m = stone) => {
  wallZ(z, x - w / 2, x + w / 2, y0 + doorH, wallH - doorH, m);
  box(x - w / 2 + 0.08, y0 + doorH / 2, z, 0.18, doorH, WALL_T + 0.22, trim, false);
  box(x + w / 2 - 0.08, y0 + doorH / 2, z, 0.18, doorH, WALL_T + 0.22, trim, false);
  box(x, y0 + doorH + 0.08, z, w + 0.35, 0.22, WALL_T + 0.26, trim, false);
 };

 const doorwayX = (x, z, w, y0, wallH, doorH = 3.5, m = stone) => {
  wallX(x, z - w / 2, z + w / 2, y0 + doorH, wallH - doorH, m);
  box(x, y0 + doorH / 2, z - w / 2 + 0.08, WALL_T + 0.22, doorH, 0.18, trim, false);
  box(x, y0 + doorH / 2, z + w / 2 - 0.08, WALL_T + 0.22, doorH, 0.18, trim, false);
  box(x, y0 + doorH + 0.08, z, WALL_T + 0.26, 0.22, w + 0.35, trim, false);
 };

 // ============================================================================
 // 1. GRAND MANSION (Mid, x: -14..+14, z: -10..+10, Floor 1 -> Floor 2 -> Roof!)
 // ============================================================================
 // Ground floor height = 4.6 | 2nd floor top = 4.6 | Roof deck top = 9.0
 box(0, 0.015, 0, 27.6, 0.04, 19.6, wood, false);

 // --- Ground Floor Shell (y: 0 -> 4.3, slab sits 4.3..4.6) ---
 for (const x of [-14, 14]) {
  wallX(x, -10.35, -7.3, 0, 4.3);
  windowX(x, -6, 2.6, 0, 4.3, 1.15, 1.9, stone, true);
  wallX(x, -4.7, -1.9, 0, 4.3);
  doorwayX(x, 0, 3.8, 0, 4.3, 3.5);
  wallX(x, 1.9, 4.7, 0, 4.3);
  windowX(x, 6, 2.6, 0, 4.3, 1.15, 1.9, stone, true);
  wallX(x, 7.3, 10.35, 0, 4.3);
 }
 // Entry porticos (arches over West and East grand doors)
 for (const side of [-1, 1]) {
  box(side * 15.1, 2.15, -2.1, 0.55, 4.3, 0.55, trim);
  box(side * 15.1, 2.15, 2.1, 0.55, 4.3, 0.55, trim);
  stoneArch(side * 15.1, 3.7, 0, 2.0, Math.PI / 2, 0.2);
 }

 for (const z of [-10, 10]) {
  wallZ(z, -13.65, -10.3, 0, 4.3);
  windowZ(z, -8.9, 2.8, 0, 4.3, 1.15, 1.9, stone, true);
  wallZ(z, -7.5, -1.7, 0, 4.3);
  doorwayZ(z, 0, 3.4, 0, 4.3, 3.5);
  wallZ(z, 1.7, 7.5, 0, 4.3);
  windowZ(z, 8.9, 2.8, 0, 4.3, 1.15, 1.9, stone, true);
  wallZ(z, 10.3, 13.65, 0, 4.3);
 }

 // Ground Floor Columns & Clean Open Partitions
 for (const cx of [-5.2, 2.2]) {
  for (const cz of [-3.8, 3.8]) {
   box(cx, 2.15, cz, 0.72, 4.3, 0.72, trim);
   box(cx, 0.2, cz, 0.96, 0.4, 0.96, darkStone, false);
   box(cx, 4.1, cz, 0.96, 0.4, 0.96, trim, false);
  }
 }
 for (const z of [-4.0, 4.0]) {
  box(-12.2, 2.15, z, 2.9, 4.3, 0.36, plaster);
  box(-9.45, 3.85, z, 2.6, 0.9, 0.36, plaster); // Wide doorway x: -10.75..-8.15
  box(-6.7, 2.15, z, 2.9, 4.3, 0.36, plaster);
 }
 // Enclosed stairwell shaft walls on 1st floor (x = 7.6 and x = 11.2, open ONLY at z=+7.8 bottom!)
 // Prevents players on y=0 from walking beneath the heightAt stair ramp
 box(7.6, 2.15, -5.85, 0.36, 4.3, 7.6, plaster);
 box(7.6, 3.85, 0.0, 0.36, 0.9, 4.1, plaster);   // Archway into foyer (z: -2..+2)
 box(7.6, 2.15, 4.9, 0.36, 4.3, 5.7, plaster);   // Closes side of stair shaft (z: +2..+7.75)
 box(11.2, 2.15, 3.0, 0.36, 4.3, 9.8, plaster);  // East side of stair shaft (leaves x:11.2..13.6 hallway clear!)
 box(9.4, 1.1, 2.8, 3.4, 2.2, 0.4, darkWood);    // Solid under-stair closet door at z=+2.8

 // --- 2nd Floor Slab WITH CLEAN STAIRWELL CUTOUT (top y = 4.6) ---
 floorSlab(-3.05, 4.45, 0, 21.2, 0.3, 19.3, wood);       // x: -13.65..+7.55
 floorSlab(10.6, 4.45, -5.725, 6.1, 0.3, 7.85, wood);    // North Landing (z: -9.65..-1.8)
 floorSlab(10.6, 4.45, 8.825, 6.1, 0.3, 1.65, wood);     // South Edge (z: +8.0..+9.65)
 floorSlab(12.425, 4.45, 3.1, 2.45, 0.3, 9.8, wood);     // East Corridor (x: 11.2..13.65)

 // --- East Interior Grand Staircase (x: 7.8..11.0, climbs South->North z=+7.8 -> -1.8 to y=4.6) ---
 for (let i = 0; i < 20; i++) {
  const y = (i + 1) * (4.6 / 20);
  const z = 7.56 - i * 0.48;
  box(9.4, y - 0.11, z, 3.2, 0.22, 0.5, trim, false);
 }
 // Balustrade around 2nd floor stairwell opening
 box(7.6, 5.1, 3.1, 0.2, 1.0, 9.8, darkWood);
 box(9.4, 5.1, 8.0, 3.6, 1.0, 0.2, darkWood);
 box(11.2, 5.1, 3.1, 0.2, 1.0, 9.8, darkWood);

 // --- Second Floor Shell (y: 4.6 -> 8.7, slab sits 8.7..9.0) ---
 for (const x of [-14, 14]) {
  wallX(x, -10.35, -7.3, 4.6, 4.1);
  windowX(x, -6, 2.6, 4.6, 4.1, 1.0, 1.9, stone, true);
  wallX(x, -4.7, -1.8, 4.6, 4.1);
  doorwayX(x, 0, 3.6, 4.6, 4.1, 3.4); // French doors onto West & East Balconies
  wallX(x, 1.8, 4.7, 4.6, 4.1);
  windowX(x, 6, 2.6, 4.6, 4.1, 1.0, 1.9, stone, true);
  wallX(x, 7.3, 10.35, 4.6, 4.1);
 }
 for (const z of [-10, 10]) {
  wallZ(z, -13.65, -10.3, 4.6, 4.1);
  windowZ(z, -8.9, 2.8, 4.6, 4.1, 1.0, 1.9, stone, true);
  wallZ(z, -7.5, -1.4, 4.6, 4.1);
  windowZ(z, 0, 2.8, 4.6, 4.1, 1.0, 1.9, stone, true);
  wallZ(z, 1.4, 7.5, 4.6, 4.1);
  windowZ(z, 8.9, 2.8, 4.6, 4.1, 1.0, 1.9, stone, true);
  wallZ(z, 10.3, 13.65, 4.6, 4.1);
 }
 for (const px of [-4.5, 4.5]) {
  box(px, 6.65, -8.8, 0.32, 4.1, 1.7, plaster);
  box(px, 8.25, -6.5, 0.32, 0.9, 2.9, plaster);
  box(px, 6.65, -3.3, 0.32, 4.1, 3.5, plaster);
  box(px, 8.25, 0, 0.32, 0.9, 3.1, plaster);
  box(px, 6.65, 3.3, 0.32, 4.1, 3.5, plaster);
  box(px, 8.25, 6.5, 0.32, 0.9, 2.9, plaster);
  box(px, 6.65, 8.8, 0.32, 4.1, 1.7, plaster);
 }

 // --- West & East Upper Balconies (y = 4.6) ---
 // West Balcony (x: -17.8..-14.0, z: -6.4..+6.4)
 floorSlab(-15.9, 4.48, 0, 3.8, 0.24, 12.8, trim);
 box(-17.65, 5.08, 0, 0.28, 0.96, 12.8, trim);
 box(-15.9, 5.08, 6.26, 3.6, 0.96, 0.28, trim);
 // NOTE: North edge (z=-6.4, x:-17.6..-14.4) stays OPEN for the West Exterior Stairs!

 // West Exterior Stone Staircase ("Apartments" Route: climbs South z=-15.6 -> z=-6.4 to West Balcony y=4.6)
 // Solid masonry plinth underneath so nobody walks under the heightAt ramp
 // Stepped solid under-plinth: each tread is supported without blocking the stair route.
 for (let i = 0; i < 18; i++) {
  const top = (i + 1) * (4.6 / 18);
  const z = -15.35 + i * 0.51;
  box(-16.0, top / 2, z, 3.1, top, 0.52, stone, false); // Treads visual
  addCollider(-16.0, z, 3.1, 0.52, 0, 0, Math.max(0.05, top - 0.35)); // Solid base strictly under feet
 }
 box(-17.7, 3.0, -11.0, 0.26, 6.0, 9.4, trim); // Outer stair wall rail

 // East Balcony (x: +14.0..+17.8, z: -6.4..+6.4)
 floorSlab(15.9, 4.48, 0, 3.8, 0.24, 12.8, trim);
 box(17.65, 5.08, -2.1, 0.28, 0.96, 8.6, trim); // Leaves z:+2.2..+6.4 open for Roof Steps!
 box(15.9, 5.08, -6.26, 3.6, 0.96, 0.28, trim);
 box(15.9, 5.08, 6.26, 3.6, 0.96, 0.28, trim);

 for (const side of [-1, 1]) {
  for (const cz of [-5.2, -2.6, 0, 2.6, 5.2]) box(side * 14.8, 4.15, cz, 1.6, 0.45, 0.38, trim, false);
 }

 // --- PLAYABLE MANSION ROOF TERRACE (y = 9.0) + TWO ACCESS ROUTES ---
 // Route A: Smooth stepped floorSlab stairs from East Balcony (z=+2.4, y=4.6 -> z=+9.6, y=9.0)
 for (let i = 0; i < 20; i++) {
  const stepTop = 4.6 + (i + 1) * (4.4 / 20); // 0.22 unit risers (13.6 cm!)
  const sz = 2.6 + i * 0.36;
  floorSlab(16.1, stepTop - 0.11, sz, 2.6, 0.22, 0.38, trim);
 }
 floorSlab(15.8, 8.88, 9.6, 3.4, 0.24, 2.0, trim); // Landing connecting cleanly to Roof SE corner

 // Route B: Parkour / Jump-crates on West Balcony (z=+2.5..+5.5) for quick flanking onto Roof!
 // Jumps: 4.6 -> 6.0 (+0.87m) -> 7.45 (+0.90m) -> 9.0 (+0.96m) — super smooth!
 floorSlab(-16.4, 5.3, 4.9, 1.8, 1.4, 1.8, crateMat); // top = 6.0
 floorSlab(-16.4, 6.72, 2.9, 1.7, 1.45, 1.7, crateMat); // top = 7.45

 // Mansion Roof Deck (walkable floorSlab at y = 9.0, with skylight cutout or raised skylight box)
 floorSlab(0, 8.85, 0, 28.0, 0.3, 20.0, darkStone);
 // Sloped terracotta eaves overhanging the facade (aesthetic pitched profile!)
 for (const side of [-1, 1]) {
  const eaveZ = box(0, 8.82, side * 10.65, 30.2, 0.22, 1.8, roofMat, false);
  eaveZ.rotation.x = side * 0.36;
  const eaveX = box(side * 14.65, 8.82, 0, 1.8, 0.22, 22.0, roofMat, false);
  eaveX.rotation.z = -side * 0.36;
 }
 // Waist-high Roof Parapet Walls (with gaps at SE corner for East Stairs & SW corner for West Parkour!)
 box(-4.5, 9.48, -9.85, 19.0, 0.96, 0.32, trim); // North parapet
 box(9.5, 9.48, -9.85, 8.6, 0.96, 0.32, trim);
 box(-2.5, 9.48, 9.85, 23.0, 0.96, 0.32, trim);  // South parapet (leaves x:9..14 open for landing)
 box(13.85, 9.48, -1.8, 0.32, 0.96, 16.0, trim); // East parapet (leaves z:6.2..9.8 open for SE roof stairs)
 box(-13.85, 9.48, -3.5, 0.32, 0.96, 12.8, trim); // West parapet (leaves z:2.9..6.0 open for West parkour)
 box(-13.85, 9.48, 8.0, 0.32, 0.96, 3.8, trim);

 // Roof Tactical Cover: Raised Glass Skylight Pavilion, Chimneys, HVAC & Crates
 box(0, 9.45, 0, 7.6, 0.9, 4.6, trim); // Skylight base
 box(0, 10.15, 0, 7.0, 0.5, 4.0, glass, false); // Glass roof skylight
 for (const cx of [-8.5, 8.5]) {
  box(cx, 10.2, -4.5, 1.4, 2.4, 1.4, brickWall);
  box(cx, 11.5, -4.5, 1.7, 0.24, 1.7, trim, false);
 }
 box(-7.5, 9.6, 5.2, 2.2, 1.2, 1.8, metal); // HVAC unit cover
 box(7.5, 9.6, 4.8, 1.8, 1.2, 1.8, crateMat);

 // Facade trim, interior beams, chandeliers, light shafts & furnishings
 for (const x of [-14, -10.5, -4.5, 4.5, 10.5, 14]) {
  for (const z of [-10.42, 10.42]) box(x, 4.4, z, 0.42, 8.8, 0.28, trim, false);
 }
 for (const z of [-10, -4.5, 4.5, 10]) {
  for (const x of [-14.42, 14.42]) box(x, 4.4, z, 0.28, 8.8, 0.42, trim, false);
 }
 box(0, 4.52, 0, 29.0, 0.26, 21.0, trim, false);
 for (const z of [-7, -2.5, 2.5, 7]) box(0, 8.55, z, 27.2, 0.22, 0.26, darkWood, false);
 for (const lx of [-8.5, 0, 8.5]) {
  box(lx, 8.15, 0, 0.08, 0.65, 0.08, metal, false);
  cylinder(lx, 7.75, 0, 0.5, 0.22, warmGlass, false, 10);
  const pl = new T.PointLight(0xffcb88, 0.65, 12, 2);
  pl.position.set(lx, 7.4, 0);
  group.add(pl);
 }
 const hallLight = new T.PointLight(0xffc985, 0.6, 13, 2);
 hallLight.position.set(-2, 3.6, 0);
 group.add(hallLight);

 // Volumetric-style sunbeams inside 2nd-floor hall
 const beamMat = new T.MeshBasicMaterial({
  color: 0xffe6b3, transparent: true, opacity: 0.06, depthWrite: false, side: T.DoubleSide
 });
 for (const bx of [-8.9, 0, 8.9]) {
  const beam = new T.Mesh(new T.CylinderGeometry(0.7, 1.8, 4.4, 8, 1, true), beamMat);
  beam.position.set(bx, 6.4, -7.8);
  beam.rotation.x = 0.35;
  beam.userData.noHit = true;
  group.add(beam);
 }

 // Interior Furnishings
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
 // 2. WEST FORECOURT (Mid West) + T-SPAWN VINTAGE SEDAN
 // ============================================================================
 cylinder(-26, 0.48, 0, 3.1, 0.96, trim, true, 16);
 cylinder(-26, 0.85, 0, 2.6, 0.14, waterMat, false, 16);
 cylinder(-26, 1.25, 0, 0.55, 1.7, darkStone, true, 10);
 cylinder(-26, 1.95, 0, 1.2, 0.2, trim, false, 12);
 for (const z of [-8.5, 8.5]) {
  box(-34, 0.52, z, 3.2, 1.04, 1.3, darkStone);
  box(-34, 1.18, z, 2.7, 0.55, 0.9, hedgeMat, false);
  box(-19, 0.52, z, 2.8, 1.04, 1.3, darkStone);
  box(-19, 1.18, z, 2.3, 0.55, 0.9, hedgeMat, false);
 }

 // Detailed Vehicle Builder (SUV / Sedan)
 const buildCar = (x, z, rotY, bodyColor, isSUV = true) => {
  const carMat = new T.MeshStandardMaterial({ color: bodyColor, roughness: 0.36, metalness: 0.48 });
  const rimMat = new T.MeshStandardMaterial({ color: 0xb7bebc, roughness: 0.3, metalness: 0.7 });
  const tireMat = new T.MeshStandardMaterial({ color: 0x1c1f1e, roughness: 0.95 });
  box(x, 0.72, z, 4.9, 0.88, 2.25, carMat, true, rotY);                      // Main chassis
  box(x, 1.38, z, isSUV ? 2.8 : 2.2, isSUV ? 0.68 : 0.56, 1.92, carMat, true, rotY); // Cabin
  box(x, 1.4, z + (rotY === 0 ? 0.97 : 0), isSUV ? 2.4 : 1.9, 0.48, 0.04, glass, false, rotY);
  box(x, 1.4, z - (rotY === 0 ? 0.97 : 0), isSUV ? 2.4 : 1.9, 0.48, 0.04, glass, false, rotY);
  // Headlights & Taillights
  const cos = Math.cos(rotY), sin = Math.sin(rotY);
  const placeRel = (rx, ry, rz, w, h, d, m) => {
   box(x + rx * cos + rz * sin, ry, z - rx * sin + rz * cos, w, h, d, m, false, rotY);
  };
  for (const sz of [-0.72, 0.72]) {
   placeRel(2.46, 0.78, sz, 0.06, 0.24, 0.42, warmGlass);
   placeRel(-2.46, 0.78, sz, 0.06, 0.24, 0.42, new T.MeshBasicMaterial({ color: 0xb82e26 }));
  }
  placeRel(2.47, 0.72, 0, 0.06, 0.36, 0.95, metal); // Front grille
  if (isSUV) placeRel(0, 1.76, 0, 2.2, 0.08, 1.6, metal); // Roof rack
  for (const wx of [-1.55, 1.55]) {
   for (const wz of [-1.1, 1.1]) {
    const px = x + wx * cos + wz * sin, pz = z - wx * sin + wz * cos;
    const wheel = new T.Mesh(new T.CylinderGeometry(0.43, 0.43, 0.26, 12), tireMat);
    wheel.position.set(px, 0.43, pz);
    wheel.rotation.x = Math.PI / 2;
    wheel.rotation.z = rotY;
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
 buildCar(-49.5, -16, Math.PI / 2, 0x3b4844, false); // T-Spawn Sedan
 buildCar(-23.0, -29, 0, 0x262d30, true);           // A-Long Armored SUV

 // ============================================================================
 // 3. NORTH LANE (A-Long) & BOMBSITE A (Climbable Garage "Heaven" + Kiosk Roof)
 // ============================================================================
 // A-Long Guard Kiosk (x: -36..-30, z: -41..-34) + Jumpable Supply Dumpster onto Roof!
 wallZ(-34, -36, -33.2, 0, 3.2, stone);
 doorwayZ(-34, -31.8, 2.4, 0, 3.2, 2.5, stone);
 wallZ(-34, -30.6, -30, 0, 3.2, stone);
 wallZ(-41, -36, -30, 0, 3.2, stone);
 doorwayX(-30, -37.5, 2.8, 0, 3.2, 2.5, stone);
 wallX(-30, -41, -38.9, 0, 3.2, stone);
 wallX(-30, -36.1, -34, 0, 3.2, stone);
 wallX(-36, -41, -34, 0, 3.2, stone);
 floorSlab(-33, 3.28, -37.5, 6.8, 0.28, 7.8, roofMat); // Walkable Kiosk Roof (y=3.42)
 box(-28.7, 0.85, -39.5, 2.0, 1.7, 2.4, containerMat); // Step-up dumpster (1.7 = 1.05m -> roof +1.07m)

 // A-Long Archway Chokepoint (x = -6)
 wallX(-6, -42.5, -33.0, 0, 3.7, stone);
 wallX(-6, -22.0, -16.5, 0, 3.7, stone);
 box(-6, 4.0, -27.5, 0.9, 0.55, 11.4, trim, false);
 stoneArch(-6, 3.5, -27.5, 5.2, Math.PI / 2, 0.3);
 box(-12, 0.58, -25.5, 2.8, 1.16, 1.3, sandbagMat);
 box(4, 0.65, -33.5, 3.0, 1.3, 1.4, darkStone);
 box(5, 0.6, -20.5, 2.2, 1.2, 1.2, crateMat);

 // --- Bombsite A: Estate Garage (x: 22..38, z: -41..-29) + Climbable "Heaven" Roof (y=4.2) ---
 wallZ(-41, 22, 38, 0, 4.0, brickWall);
 wallZ(-29, 22, 26.5, 0, 4.0, brickWall);
 doorwayZ(-29, 30, 7.0, 0, 4.0, 3.2, brickWall);
 wallZ(-29, 33.5, 38, 0, 4.0, brickWall);
 for (let sy = 3.25; sy <= 3.75; sy += 0.16) box(30, sy, -29.15, 6.9, 0.08, 0.1, metal, false);
 wallX(22, -41, -36.8, 0, 4.0, brickWall);
 windowX(22, -35, 3.6, 0, 4.0, 1.15, 1.6, brickWall);
 wallX(22, -33.2, -29, 0, 4.0, brickWall);
 wallX(38, -41, -36.5, 0, 4.0, brickWall);
 doorwayX(38, -35, 3.0, 0, 4.0, 3.0, brickWall);
 wallX(38, -33.5, -29, 0, 4.0, brickWall);

 // Garage Walkable Roof Terrace ("A Heaven", y = 4.2)
 floorSlab(30, 4.05, -35, 16.8, 0.3, 12.8, darkStone);
 box(30, 4.55, -41.2, 16.4, 0.7, 0.32, trim); // North parapet
 box(25.5, 4.55, -28.8, 7.4, 0.7, 0.32, trim); // South parapet (leaves gap at x:29..34 & x:22..25)
 box(30, 4.8, -35.5, 2.6, 1.2, 2.2, metal);    // Rooftop HVAC cover

 // CT-Side Exterior Stairs up to Garage Roof (x: 38.4..40.6, z: -31.0 -> -40.2, solid plinth below)
 for (let i = 0; i < 18; i++) {
  const top = (i + 1) * (4.2 / 18);
  const z = -31.25 - i * 0.5;
  box(39.5, top / 2, z, 2.2, top, 0.51, metal, false);
  addCollider(39.5, z, 2.2, 0.51, 0, 0, Math.max(0.05, top - 0.35));
 }
 box(40.65, 2.8, -35.6, 0.22, 5.6, 9.4, metal); // Outer handrail wall

 // Garage Interior Props (Workbench, Tire Stack, Oil Drums)
 box(24.5, 0.65, -38.5, 3.2, 1.3, 1.2, metal);
 box(34.5, 0.58, -38.5, 2.6, 1.16, 1.1, wood);
 cylinder(24, 0.6, -32.2, 0.45, 1.2, containerMat, true, 10);
 for (let ty = 0.2; ty <= 0.8; ty += 0.26) {
  const tire = new T.Mesh(new T.TorusGeometry(0.42, 0.16, 8, 14), new T.MeshStandardMaterial({ color: 0x1e201f, roughness: 0.9 }));
  tire.rotation.x = Math.PI / 2; tire.position.set(36, ty, -38.5); tire.userData.noHit = true; group.add(tire);
 }
 const gLight = new T.PointLight(0xffd296, 0.72, 14, 2);
 gLight.position.set(30, 3.5, -35);
 group.add(gLight);

 // A-Site Raised Loading Platform (top y = 1.05) + Step-Up Crates onto Garage Roof!
 floorSlab(19.5, 0.525, -21.0, 6.0, 1.05, 7.0, trim);
 const dockRamp = box(15.0, 0.52, -22.75, Math.hypot(3.0, 1.05), 0.16, 3.5, trim, false);
 dockRamp.rotation.z = Math.atan2(1.05, 3.0);
 box(19.5, 1.48, -24.25, 5.8, 0.86, 0.36, darkStone);
 // Skill-climb from Loading Dock (y=1.05) -> Crate (y=2.65) -> Garage Roof (y=4.2)! Every jump <= 1.0m!
 floorSlab(21.4, 1.85, -26.8, 2.0, 1.6, 2.0, crateMat); // top = 2.65

 // A-Site Cover & Boost Crates
 box(29.5, 0.65, -21.5, 2.5, 1.3, 2.5, crateMat);
 box(29.5, 1.85, -21.5, 1.35, 1.1, 1.35, crateMat); // Boost crate (top = 2.4 -> 1.49m)
 box(31.4, 0.55, -21.5, 1.15, 1.1, 1.15, crateMat);
 box(36.0, 1.05, -23.5, 2.6, 2.1, 5.2, containerMat);
 box(24.5, 0.52, -26.2, 3.4, 1.04, 1.1, sandbagMat);

 // ============================================================================
 // 4. SOUTH LANE (B-Long) + COVERED WINE GALLERY ("Тёмка") + BOMBSITE B
 // ============================================================================
 // Garden Pavilion (x: -33..-25, z: 24..32) + Parkour Steps onto Roof (y = 3.6)
 for (const px of [-33, -25]) {
  for (const pz of [24, 32]) box(px, 1.8, pz, 0.72, 3.6, 0.72, trim);
 }
 floorSlab(-29, 3.72, 28, 9.6, 0.28, 9.6, roofMat); // Walkable Gazebo Roof (top = 3.86)
 box(-29, 0.52, 28, 2.2, 1.04, 2.2, darkStone);
 floorSlab(-35.0, 0.65, 26.0, 2.0, 1.3, 2.0, darkStone); // Step 1 (1.3 -> 0.80m)
 floorSlab(-35.0, 1.9, 28.5, 1.8, 1.4, 1.8, crateMat);   // Step 2 (2.6 -> 0.80m -> Gazebo roof 3.86 = 0.78m!)

 // Timber Pergola along B-Long (z: 22..28) with Warm String Lights!
 for (let x = -14; x <= 6; x += 5.0) {
  box(x, 1.75, 22.0, 0.5, 3.5, 0.5, trim);
  box(x, 1.75, 27.5, 0.5, 3.5, 0.5, trim);
  box(x, 3.62, 24.75, 0.34, 0.28, 6.0, darkWood, false);
 }
 for (const z of [22.0, 27.5]) box(-4, 3.48, z, 21.5, 0.24, 0.36, darkWood, false);
 // String lights overhead (instanced glowing bulbs)
 const bulbGeo = new T.SphereGeometry(0.11, 6, 6);
 const bulbs = new T.InstancedMesh(bulbGeo, warmGlass, 18);
 for (let i = 0; i < 18; i++) {
  dummy.position.set(-13.5 + i * 1.15, 3.32 - Math.sin((i % 5) * 0.6) * 0.14, i % 2 === 0 ? 23.2 : 26.3);
  dummy.scale.set(1, 1, 1); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
  bulbs.setMatrixAt(i, dummy.matrix);
 }
 bulbs.instanceMatrix.needsUpdate = true; bulbs.userData.noHit = true; group.add(bulbs);

 // Covered Wine Gallery / "Тёмка" Tunnel along South Edge (x: -16..+14, z: 34.5..41.0, roof y=4.2!)
 wallZ(41.0, -16, 14, 0, 4.0, brickWall); // Solid South back wall
 // North gallery wall (z=34.5) with 3 wide arched entryways into B-Long
 wallZ(34.5, -16, -12, 0, 4.0, brickWall);
 doorwayZ(34.5, -9.5, 5.0, 0, 4.0, 3.2, brickWall);
 wallZ(34.5, -7, -2, 0, 4.0, brickWall);
 doorwayZ(34.5, 0.5, 5.0, 0, 4.0, 3.2, brickWall);
 wallZ(34.5, 3, 8, 0, 4.0, brickWall);
 doorwayZ(34.5, 10.5, 5.0, 0, 4.0, 3.2, brickWall);
 wallZ(34.5, 13, 14, 0, 4.0, brickWall);
 // Walkable roof terrace on top of Wine Gallery (connects smoothly to Wine Barn roof!)
 floorSlab(-1, 4.05, 37.75, 30.0, 0.3, 6.8, darkStone);
 box(-1, 4.55, 34.5, 29.6, 0.7, 0.3, trim); // Low cover parapet on gallery roof
 // Wine casks & warm amber light inside the tunnel
 for (const cx of [-13.5, -4.5, 5.5]) cylinder(cx, 0.65, 39.2, 0.65, 1.3, darkWood, true, 10);
 const tunnelLight = new T.PointLight(0xffb463, 0.8, 16, 2);
 tunnelLight.position.set(-1, 3.3, 37.7);
 group.add(tunnelLight);

 // --- Bombsite B: Wine Barn (x: 22..38, z: 29..41) + Climbable Roof (y = 4.2) ---
 wallZ(41, 22, 38, 0, 4.0, brickWall);
 wallZ(29, 22, 26.5, 0, 4.0, brickWall);
 doorwayZ(29, 30, 7.0, 0, 4.0, 3.3, brickWall);
 wallZ(29, 33.5, 38, 0, 4.0, brickWall);
 stoneArch(30, 3.2, 29, 3.3, 0, 0.22);
 wallX(22, 29, 33.5, 0, 4.0, brickWall);
 doorwayX(22, 35, 3.0, 0, 4.0, 3.1, brickWall);
 wallX(22, 36.5, 41, 0, 4.0, brickWall);
 wallX(38, 29, 33.5, 0, 4.0, brickWall);
 doorwayX(38, 35, 3.0, 0, 4.0, 3.1, brickWall);
 wallX(38, 36.5, 41, 0, 4.0, brickWall);

 // Wine Barn Walkable Roof (y = 4.2, connects smoothly via bridge to Wine Gallery Roof at x:14..22!)
 floorSlab(30, 4.05, 35, 16.8, 0.3, 12.8, darkStone);
 floorSlab(18.0, 4.05, 37.75, 8.2, 0.3, 6.2, darkStone); // Catwalk bridge connecting Wine Gallery & Wine Barn roofs!
 box(30, 4.55, 28.8, 16.4, 0.7, 0.32, trim);           // North roof parapet
 // CT-Side Exterior Stone Stairs up to Wine Barn Roof (x: 38.4..40.6, z: 31.0 -> 40.2)
 for (let i = 0; i < 18; i++) {
  const top = (i + 1) * (4.2 / 18);
  const z = 31.25 + i * 0.5;
  box(39.5, top / 2, z, 2.2, top, 0.51, stone, false);
  addCollider(39.5, z, 2.2, 0.51, 0, 0, Math.max(0.05, top - 0.35));
 }
 box(40.65, 2.8, 35.6, 0.22, 5.6, 9.4, trim);
 // B-Long Crate Climb onto Wine Gallery/Barn Roof (jumps <= 0.90m!)
 floorSlab(16.0, 0.7, 32.2, 2.0, 1.4, 2.0, crateMat); // top = 1.4
 floorSlab(18.2, 1.4, 32.2, 2.0, 2.8, 2.0, crateMat); // top = 2.8 -> roof 4.2

 for (const bx of [25, 27.2, 33, 35.2]) cylinder(bx, 0.72, 38.5, 0.72, 1.44, darkWood, true, 12);
 const bBarnLight = new T.PointLight(0xffb974, 0.75, 14, 2);
 bBarnLight.position.set(30, 3.5, 35);
 group.add(bBarnLight);

 // --- Bombsite B: Courtyard Fountain & Cover ---
 box(28, 0.48, 22, 4.2, 0.96, 4.2, trim);
 box(28, 0.88, 22, 3.5, 0.14, 3.5, waterMat, false);
 cylinder(28, 1.25, 22, 0.55, 1.6, darkStone, true, 10);
 cylinder(28, 1.9, 22, 1.15, 0.2, trim, false, 12);
 box(20, 0.65, 20.0, 2.2, 1.3, 2.2, crateMat);
 box(35.5, 0.65, 24.0, 2.4, 1.3, 1.8, crateMat);
 box(35.5, 1.75, 24.0, 1.3, 1.0, 1.3, crateMat);
 box(33.5, 0.54, 17.2, 3.6, 1.08, 1.1, sandbagMat);
 box(28.5, 1.15, 15.8, 9.0, 2.3, 0.65, stone);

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
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const q = c.getContext("2d");
  q.strokeStyle = hex; q.lineWidth = 10; q.setLineDash([22, 14]); q.strokeRect(14, 14, 228, 228);
  q.setLineDash([]); q.fillStyle = "rgba(24,26,24,0.38)"; q.fillRect(24, 24, 208, 208);
  q.fillStyle = hex; q.font = "900 148px sans-serif"; q.textAlign = "center"; q.textBaseline = "middle";
  q.fillText(letter, 128, 134);
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
  const m = new T.Mesh(new T.PlaneGeometry(5.6, 5.6), new T.MeshBasicMaterial({
   map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2
  }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.03, z); m.userData.noHit = true; group.add(m);
 };
 addSiteDecal("A", 29.0, -25.8, "#e2a24f");
 addSiteDecal("B", 29.0, 25.5, "#e26e4f");

 const addSign = (text, x, y, z, rotY, accent) => {
  const c = document.createElement("canvas"); c.width = 256; c.height = 128;
  const q = c.getContext("2d");
  q.fillStyle = "#202523"; q.fillRect(0, 0, 256, 128);
  q.strokeStyle = accent; q.lineWidth = 8; q.strokeRect(6, 6, 244, 116);
  q.fillStyle = accent; q.font = "bold 58px sans-serif"; q.textAlign = "center"; q.textBaseline = "middle";
  q.fillText(text, 128, 66);
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
  const p = new T.Mesh(new T.PlaneGeometry(2.2, 1.1), new T.MeshBasicMaterial({ map: tex }));
  p.position.set(x, y, z); p.rotation.y = rotY; p.userData.noHit = true; group.add(p);
 };
 addSign("SITE A", 25.2, 2.8, -28.55, 0, "#e5ad63");
 addSign("SITE B", 25.2, 2.8, 28.55, Math.PI, "#e57d63");
 addSign("MANSION", -14.48, 5.1, 0, -Math.PI / 2, "#d8caa8");

 // Wall Ivy Clusters (instanced organic detail on estate masonry)
 const ivySpots = [
  [-14.4, 2.4, -8.5], [-14.4, 3.2, 8.2], [14.4, 2.6, -8.2], [14.4, 3.0, 8.5],
  [-8.0, 2.8, -10.4], [8.0, 2.4, 10.4], [22.4, 2.6, 31.2], [37.6, 2.8, 31.2], [-14.0, 3.6, 22.0]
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

 // Rainwater Puddles (glossy reflections on courtyard cobbles)
 const puddles = [[-32, -2, 3.2], [-21, 5, 2.6], [19, -29, 3.0], [26, 18, 2.8], [32, -4, 3.0], [-14, -27, 2.5]];
 const puddleGeo = new T.CircleGeometry(1, 14);
 const puddleInst = new T.InstancedMesh(puddleGeo, puddleMat, puddles.length);
 puddles.forEach(([px, pz, pr], i) => {
  dummy.position.set(px, 0.028, pz); dummy.rotation.set(-Math.PI / 2, 0, i * 0.7); dummy.scale.set(pr, pr * 0.72, 1);
  dummy.updateMatrix(); puddleInst.setMatrixAt(i, dummy.matrix);
 });
 puddleInst.instanceMatrix.needsUpdate = true; puddleInst.userData.noHit = true; group.add(puddleInst);

 // Cypress Trees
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
  addCollider(tx, tz, 0.8, 0.8, 0, 0, 2.8);
 });
 tTrunk.instanceMatrix.needsUpdate = true; tCrown.instanceMatrix.needsUpdate = true;
 tTrunk.castShadow = tCrown.castShadow = true; tCrown.userData.noHit = true;
 group.add(tTrunk, tCrown);

 // Soft Contact Shadows (fake AO under trees, vehicles & cover)
 const aoSpots = [
  ...trees.map(([x, z]) => [x, z, 1.6, 1.6]),
  [-23, -29, 3.2, 1.7], [-49.5, -16, 1.7, 3.2], [-26, 0, 3.6, 3.6], [28, 22, 2.8, 2.8]
 ];
 const aoMat = new T.MeshBasicMaterial({ color: 0x1e211d, transparent: true, opacity: 0.22, depthWrite: false });
 const aoInst = new T.InstancedMesh(new T.CircleGeometry(1, 12), aoMat, aoSpots.length);
 aoSpots.forEach(([ax, az, sx, sz], i) => {
  dummy.position.set(ax, 0.025, az); dummy.rotation.set(-Math.PI / 2, 0, 0); dummy.scale.set(sx, sz, 1);
  dummy.updateMatrix(); aoInst.setMatrixAt(i, dummy.matrix);
 });
 aoInst.instanceMatrix.needsUpdate = true; aoInst.userData.noHit = true; group.add(aoInst);

 // Courtyard Lanterns
 const lamps = [[-36, -6], [-36, 6], [-20, -23], [-20, 23], [19, -15], [19, 15], [38, -11], [38, 11]];
 lamps.forEach(([lx, lz], i) => {
  cylinder(lx, 2.1, lz, 0.12, 4.2, metal, false, 8);
  box(lx, 4.35, lz, 0.46, 0.48, 0.46, warmGlass, false);
  if (i % 2 === 0) {
   const l = new T.PointLight(0xffcf91, 0.58, 13, 2);
   l.position.set(lx, 4.1, lz);
   group.add(l);
  }
 });

 // Distant Estate Villas beyond perimeter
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

 // Procedural Golden-Hour Cloud Sky Dome
 const skyMat = new T.ShaderMaterial({
  side: T.BackSide, depthWrite: false, fog: false, toneMapped: false,
  vertexShader: "varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
  fragmentShader: `
   precision highp float;
   varying vec3 vD;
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
    float cl=fbm(normalize(vec3(d.x,d.y*0.65,d.z))*6.5+vec3(1.5,2.1,0.8));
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

 // --- Walkable Ramps (strictly no ground overlap underneath!) ---
 const heightAt = (x, z) => {
  const px = x / S, pz = z / S;
  let h = 0;
  // 1. Mansion East Interior Staircase (enclosed shaft, climbs z: +7.8 -> -1.8 to y=4.6)
  if (px >= 7.7 && px <= 11.1 && pz <= 7.85 && pz >= -1.85) {
   h = Math.max(h, Math.max(0, Math.min(1, (7.8 - pz) / 9.6)) * 4.6 * S);
  }
  // 2. Mansion West Exterior Stone Stairs (solid plinth below, climbs z: -15.6 -> -6.4 to y=4.6)
  if (px >= -17.6 && px <= -14.4 && pz >= -15.65 && pz <= -6.35) {
   h = Math.max(h, Math.max(0, Math.min(1, (pz + 15.6) / 9.2)) * 4.6 * S);
  }
  // 3. A-Site Loading Platform Ramp (x: 13.5..16.5, z: -24.5..-21.0 to y=1.05)
  }
  // 3. A-Site Loading Platform Ramp (x: 13.5..16.5, z: -24.5..-21.0 to y=1.05)
  if (px >= 13.45 && px <= 16.55 && pz >= -24.55 && pz <= -20.95) {
   h = Math.max(h, Math.max(0, Math.min(1, (px - 13.5) / 3.0)) * 1.05 * S);
  }
  // 4. A-Site Garage Exterior "Heaven" Stairs (solid plinth below, z: -31.0 -> -40.2 to y=4.2)
  if (px >= 38.25 && px <= 40.65 && pz <= -30.95 && pz >= -40.25) {
   h = Math.max(h, Math.max(0, Math.min(1, (-31.0 - pz) / 9.2)) * 4.2 * S);
  }
  // 5. B-Site Wine Barn Exterior Roof Stairs (solid plinth below, z: 31.0 -> 40.2 to y=4.2)
  if (px >= 38.25 && px <= 40.65 && pz >= 30.95 && pz <= 40.25) {
   h = Math.max(h, Math.max(0, Math.min(1, (pz - 31.0) / 9.2)) * 4.2 * S);
  }
  return h;
 };

 group.scale.setScalar(S);
 group.visible = false;
 const scalePoint = p => [p[0] * S, p[1] * S, p[2] * S];

 // --- Verified Obstacle-Free Bot Spawns & Patrol Routes ---
 const botSpecs = [
  { at: [-20, 0, -21], route: [[-20, 0, -21], [-11, 0, -21], [-11, 0, -28], [-20, 0, -28]] },
  { at: [-11, 0, -34], route: [[-11, 0, -34], [-11, 0, -27], [-2, 0, -27], [-2, 0, -34]] },
  { at: [-32, 0, -11], route: [[-32, 0, -12], [-22, 0, -12], [-22, 0, -5], [-32, 0, -5]] },
  { at: [-32, 0, 11],  route: [[-32, 0, 12], [-22, 0, 12], [-22, 0, 5], [-32, 0, 5]] },
  { at: [-2, 0, -6.5], route: [[-2, 0, -6.5], [4, 0, -6.5], [4, 0, -2], [-2, 0, -2]] },
  { at: [-2, 0, 6.5],  route: [[-2, 0, 6.5], [4, 0, 6.5], [4, 0, 2], [-2, 0, 2]] },
  { at: [3.5, 0, 0],   route: [[4.5, 0, 0], [-1.5, 0, 0], [-1.5, 0, -2], [4.5, 0, -2]] },
  { at: [28, 0, -34],  route: [[26, 0, -34], [34, 0, -34], [34, 0, -31], [26, 0, -31]] },
  { at: [25, 0, -23.5], route: [[25, 0, -23.5], [25, 0, -18.5], [33, 0, -18.5], [25, 0, -18.5]] },
  { at: [36, 0, -17.5], route: [[36, 0, -18], [31, 0, -18], [31, 0, -27], [36, 0, -27]] },
  { at: [29, 0, 34],   route: [[26, 0, 34], [33, 0, 34], [33, 0, 31], [26, 0, 31]] },
  { at: [21, 0, 26],   route: [[21, 0, 26], [24, 0, 26], [24, 0, 18], [21, 0, 18]] },
  { at: [36, 0, 19],   route: [[36, 0, 19], [36, 0, 27], [32, 0, 27], [32, 0, 19]] },
  { at: [28, 0, -5],   route: [[28, 0, -5], [20, 0, -5], [20, 0, 0], [28, 0, 0]] },
  { at: [28, 0, 5],    route: [[28, 0, 5], [20, 0, 5], [20, 0, 0], [28, 0, 0]] },
  { at: [48, 0, 0],    route: [[48, 0, -8], [48, 0, 8], [45, 0, 8], [45, 0, -8]] }
 ];

 const bots = botSpecs.map((b, i) => ({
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