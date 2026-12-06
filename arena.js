// Mansion · Fortified Estate — tactical Counter-Strike style map

function createMansion(T, scene, materials, registerCollider) {
 const S = 0.62;
 const group = new T.Group();
 group.name = "Mansion · fortified estate";
 scene.add(group);

 // --- Procedural tileable textures for crisp architectural surfaces ---
 const makeCanvasTex = (size, draw, repeat = true) => {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const q = c.getContext("2d");
  draw(q, size);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  if (repeat) {
   t.wrapS = t.wrapT = T.RepeatWrapping;
   t.anisotropy = 4;
  }
  return t;
 };

 const texStone = makeCanvasTex(256, (q, s) => {
  q.fillStyle = "#b5ac99";
  q.fillRect(0, 0, s, s);
  const rows = 8, cols = 4, rh = s / rows, cw = s / cols;
  for (let r = 0; r < rows; r++) {
   const off = (r % 2) * (cw * 0.5);
   for (let c = -1; c <= cols; c++) {
    const shade = 166 + ((r * 19 + c * 31) % 24);
    q.fillStyle = `rgb(${shade + 8},${shade + 2},${shade - 12})`;
    q.fillRect(c * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
   }
  }
  q.fillStyle = "rgba(65,60,52,0.12)";
  for (let i = 0; i < 420; i++) q.fillRect((i * 73) % s, (i * 137) % s, 2, 2);
 });

 const texCobble = makeCanvasTex(256, (q, s) => {
  q.fillStyle = "#8a8a82";
  q.fillRect(0, 0, s, s);
  const rows = 8, cols = 8, rh = s / rows, cw = s / cols;
  for (let r = 0; r < rows; r++) {
   const off = (r % 2) * (cw * 0.5);
   for (let c = -1; c <= cols; c++) {
    const v = 148 + ((r * 29 + c * 43) % 26);
    q.fillStyle = `rgb(${v + 4},${v + 2},${v - 5})`;
    q.fillRect(c * cw + off + 1.5, r * rh + 1.5, cw - 3, rh - 3);
   }
  }
 });

 const texPlank = makeCanvasTex(256, (q, s) => {
  q.fillStyle = "#7a5e42";
  q.fillRect(0, 0, s, s);
  const rows = 8, rh = s / rows;
  for (let r = 0; r < rows; r++) {
   const v = (r * 17) % 18;
   q.fillStyle = `rgb(${120 + v},${92 + v},${64 + Math.floor(v * 0.7)})`;
   q.fillRect(0, r * rh + 1, s, rh - 2);
   q.fillStyle = "rgba(35,24,14,0.22)";
   q.fillRect(((r * 97) % (s - 10)), r * rh, 2, rh);
  }
 });

 const texBrick = makeCanvasTex(256, (q, s) => {
  q.fillStyle = "#8c7d6e";
  q.fillRect(0, 0, s, s);
  const rows = 12, cols = 6, rh = s / rows, cw = s / cols;
  for (let r = 0; r < rows; r++) {
   const off = (r % 2) * (cw * 0.5);
   for (let c = -1; c <= cols; c++) {
    const v = (r * 23 + c * 37) % 24;
    q.fillStyle = `rgb(${154 + v},${110 + Math.floor(v * 0.7)},${92 + Math.floor(v * 0.5)})`;
    q.fillRect(c * cw + off + 1.5, r * rh + 1.5, cw - 3, rh - 3);
   }
  }
 });

 const texRoof = makeCanvasTex(256, (q, s) => {
  q.fillStyle = "#485150";
  q.fillRect(0, 0, s, s);
  const rows = 10, rh = s / rows;
  for (let r = 0; r < rows; r++) {
   const shade = 74 + (r % 2) * 8;
   q.fillStyle = `rgb(${shade},${shade + 7},${shade + 6})`;
   q.fillRect(0, r * rh, s, rh - 2);
   for (let c = 0; c < 8; c++) {
    q.fillStyle = "rgba(20,24,24,0.28)";
    q.fillRect(c * (s / 8) + ((r % 2) * 16), r * rh, 1.5, rh);
   }
  }
 });

 const texCrate = makeCanvasTex(256, (q, s) => {
  q.fillStyle = "#91724b";
  q.fillRect(0, 0, s, s);
  q.strokeStyle = "#5c4529";
  q.lineWidth = 18;
  q.strokeRect(9, 9, s - 18, s - 18);
  q.beginPath();
  q.moveTo(14, 14);
  q.lineTo(s - 14, s - 14);
  q.stroke();
  q.fillStyle = "rgba(50,36,20,0.2)";
  for (let y = 36; y < s - 30; y += 28) q.fillRect(18, y, s - 36, 2);
 });

 // --- Materials ---
 const stdMat = (color, map, roughness = 0.88, metalness = 0.04) =>
  new T.MeshStandardMaterial({ color, map: map || null, roughness, metalness });

 const stone = stdMat(0xd9d2c3, texStone, 0.9, 0.02);
 const trim = stdMat(0xc9bfa8, materials.curb?.map || null, 0.82, 0.04);
 const darkStone = stdMat(0x6d7069, texStone, 0.92, 0.04);
 const plaster = stdMat(0xe0d8c5, null, 0.95, 0);
 const brickWall = stdMat(0xd4c2b2, texBrick, 0.9, 0.02);
 const roofMat = stdMat(0xc5ccc9, texRoof, 0.84, 0.08);
 const wood = stdMat(0x8a6b48, texPlank, 0.82, 0.02);
 const darkWood = stdMat(0x5e462f, texPlank, 0.84, 0.03);
 const crateMat = stdMat(0xd6be9a, texCrate, 0.86, 0.04);
 const metal = stdMat(0x525c5a, materials.metal?.map || null, 0.52, 0.45);
 const containerMat = stdMat(0x465b56, materials.metal?.map || null, 0.62, 0.32);
 const sandbagMat = stdMat(0x8c7f64, materials.mud?.map || null, 0.96, 0);
 const paving = stdMat(0xd4d4cc, texCobble, 0.92, 0.02);
 const courtyardPaving = stdMat(0xc7c2b6, texCobble, 0.9, 0.02);
 const grass = stdMat(0x7c8e6e, materials.ground?.map || null, 0.98, 0);
 const hedgeMat = new T.MeshLambertMaterial({ color: 0x4c6144 });
 const glass = new T.MeshStandardMaterial({
  color: 0x627c7d, roughness: 0.2, metalness: 0.15, transparent: true, opacity: 0.22, depthWrite: false, side: T.DoubleSide
 });
 const waterMat = new T.MeshStandardMaterial({
  color: 0x487a7e, roughness: 0.18, metalness: 0.12, transparent: true, opacity: 0.78
 });
 const warmGlass = new T.MeshBasicMaterial({ color: 0xffcc88 });

 // --- World-space UV box cache (prevents texture stretching) ---
 const unit = new T.BoxGeometry(1, 1, 1);
 const geoCache = new Map();
 const boxGeometry = (w, h, d, mat) => {
  const map = mat?.map;
  if (!map || map === texCrate) return unit;
  const density = map === texCobble ? 0.28 : map === texPlank ? 0.36 : map === texBrick ? 0.34 : map === texRoof ? 0.26 : 0.24;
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

 // Solid boxes always register their exact vertical collider range [y-h/2, y+h/2].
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

 // --- Ground & Lane Surfaces ---
 const groundGeo = new T.PlaneGeometry(122, 98);
 materials.applyWear?.({ isMesh: true, geometry: groundGeo });
 const ground = new T.Mesh(groundGeo, grass);
 ground.rotation.x = -Math.PI / 2;
 ground.position.y = -0.05;
 ground.receiveShadow = true;
 group.add(ground);

 // T-Spawn West Road, CT-Spawn East Road, Courtyard, A-Long, B-Long & Connector
 box(-49.5, -0.015, 0, 13, 0.06, 78, paving, false);       // T-Spawn Apron
 box(49.5, -0.015, 0, 13, 0.06, 78, paving, false);        // CT-Spawn Apron
 box(-28.5, -0.01, 0, 29, 0.06, 26, courtyardPaving, false); // West Forecourt
 box(28.5, -0.01, 0, 29, 0.06, 26, courtyardPaving, false);  // East Connector
 box(0, -0.01, -28.5, 86, 0.06, 25, paving, false);        // A-Lane & A-Site
 box(0, -0.01, 28.5, 86, 0.06, 25, courtyardPaving, false); // B-Lane & B-Site
 // Lawn strips framing the mansion and driveways
 for (const z of [-14.5, 14.5]) box(-28, 0.02, z, 26, 0.08, 3.2, grass, false);
 for (const z of [-14.5, 14.5]) box(28, 0.02, z, 26, 0.08, 3.2, grass, false);
 // Curb stone borders along main avenues
 for (const z of [-41.2, -16.1, -12.9, 12.9, 16.1, 41.2]) box(0, 0.05, z, 86, 0.14, 0.3, trim, false);

 // --- Outer Boundary & 3-Gate Fortified Estate Walls ---
 // Far outer perimeter enclosing T-Spawn and CT-Spawn cleanly
 box(0, 1.8, -45.5, 114, 3.6, 0.8, darkStone);
 box(0, 1.8, 45.5, 114, 3.6, 0.8, darkStone);
 box(-56.8, 1.8, 0, 0.8, 3.6, 91, darkStone);
 box(56.8, 1.8, 0, 0.8, 3.6, 91, darkStone);

 // Estate inner perimeter walls at x = -43 (West) and x = +43 (East)
 // Each has 3 aligned gates: A-Gate (z=-27.5, w=7), Mid-Gate (z=0, w=9), B-Gate (z=+27.5, w=7)
 const buildEstateSideWall = (wx) => {
  const segs = [
   [-37.75, 13.5], // -44.5 .. -31.0
   [-14.25, 19.5], // -24.0 .. -4.5
   [14.25, 19.5],  // +4.5  .. +24.0
   [37.75, 13.5]   // +31.0 .. +44.5
  ];
  for (const [cz, d] of segs) {
   box(wx, 1.5, cz, 0.7, 3.0, d, stone);
   box(wx, 3.12, cz, 0.9, 0.24, d + 0.1, trim, false);
  }
  for (const z of [-31, -24, -4.5, 4.5, 24, 31]) {
   box(wx, 1.8, z, 1.1, 3.6, 1.1, trim);
   box(wx, 3.75, z, 1.35, 0.3, 1.35, darkStone, false);
  }
  // Iron arch headers over the three gates
  for (const [gz, gw] of [[-27.5, 7.0], [0, 9.0], [27.5, 7.0]]) {
   box(wx, 3.65, gz, 0.28, 0.26, gw, metal, false);
   for (let dz = -gw / 2 + 0.6; dz <= gw / 2 - 0.6; dz += 0.8) {
    box(wx, 3.35, gz + dz, 0.07, 0.55, 0.07, metal, false);
   }
  }
 };
 buildEstateSideWall(-43);
 buildEstateSideWall(43);

 // North & South Estate Walls at z = ±43 with stone pilasters
 for (const wz of [-43, 43]) {
  box(0, 1.6, wz, 86, 3.2, 0.7, stone);
  box(0, 3.3, wz, 86.4, 0.26, 0.95, trim, false);
  for (let x = -36; x <= 36; x += 12) box(x, 1.7, wz, 1.0, 3.4, 1.0, trim, false);
 }

 // --- Architectural Wall / Window / Door Helpers ---
 const WALL_T = 0.7;
 const wallX = (x, z1, z2, y0, h, m = stone) => {
  const d = z2 - z1, cz = (z1 + z2) / 2;
  return box(x, y0 + h / 2, cz, WALL_T, h, d, m);
 };
 const wallZ = (z, x1, x2, y0, h, m = stone) => {
  const w = x2 - x1, cx = (x1 + x2) / 2;
  return box(cx, y0 + h / 2, z, w, h, WALL_T, m);
 };
 const windowZ = (z, x, w, y0, wallH, sillH = 1.1, winH = 1.7, m = stone) => {
  wallZ(z, x - w / 2, x + w / 2, y0, sillH, m);
  const headY = y0 + sillH + winH;
  wallZ(z, x - w / 2, x + w / 2, headY, wallH - sillH - winH, m);
  box(x, y0 + sillH + 0.06, z, w + 0.35, 0.16, WALL_T + 0.28, trim, false);
  box(x, headY - 0.06, z, w + 0.35, 0.18, WALL_T + 0.28, trim, false);
  box(x, y0 + sillH + winH / 2, z, w - 0.1, winH - 0.1, 0.04, glass, false);
  box(x, y0 + sillH + winH / 2, z, 0.08, winH, 0.12, darkWood, false);
  box(x, y0 + sillH + winH / 2, z, w, 0.08, 0.12, darkWood, false);
 };
 const windowX = (x, z, w, y0, wallH, sillH = 1.1, winH = 1.7, m = stone) => {
  wallX(x, z - w / 2, z + w / 2, y0, sillH, m);
  const headY = y0 + sillH + winH;
  wallX(x, z - w / 2, z + w / 2, headY, wallH - sillH - winH, m);
  box(x, y0 + sillH + 0.06, z, WALL_T + 0.28, 0.16, w + 0.35, trim, false);
  box(x, headY - 0.06, z, WALL_T + 0.28, 0.18, w + 0.35, trim, false);
  box(x, y0 + sillH + winH / 2, z, 0.04, winH - 0.1, w - 0.1, glass, false);
  box(x, y0 + sillH + winH / 2, z, 0.12, winH, 0.08, darkWood, false);
  box(x, y0 + sillH + winH / 2, z, 0.12, 0.08, w, darkWood, false);
 };
 const doorwayZ = (z, x, w, y0, wallH, doorH = 3.2, m = stone) => {
  wallZ(z, x - w / 2, x + w / 2, y0 + doorH, wallH - doorH, m);
  box(x - w / 2 + 0.08, y0 + doorH / 2, z, 0.18, doorH, WALL_T + 0.22, trim, false);
  box(x + w / 2 - 0.08, y0 + doorH / 2, z, 0.18, doorH, WALL_T + 0.22, trim, false);
  box(x, y0 + doorH + 0.08, z, w + 0.35, 0.22, WALL_T + 0.26, trim, false);
 };
 const doorwayX = (x, z, w, y0, wallH, doorH = 3.2, m = stone) => {
  wallX(x, z - w / 2, z + w / 2, y0 + doorH, wallH - doorH, m);
  box(x, y0 + doorH / 2, z - w / 2 + 0.08, WALL_T + 0.22, doorH, 0.18, trim, false);
  box(x, y0 + doorH / 2, z + w / 2 - 0.08, WALL_T + 0.22, doorH, 0.18, trim, false);
  box(x, y0 + doorH + 0.08, z, WALL_T + 0.26, 0.22, w + 0.35, trim, false);
 };

 // ============================================================================
 // 1. GRAND MANSION (Mid, x: -14..+14, z: -10..+10, 2 full storeys + balconies)
 // ============================================================================
 // Hardwood floors inside the Mansion
 box(0, 0.015, 0, 27.6, 0.04, 19.6, wood, false);

 // --- Ground Floor Shell (y: 0 -> 4.0) ---
 // West & East Walls: windows at z=±6 (w=2.6), wide central doors at z=0 (w=3.6)
 for (const x of [-14, 14]) {
  wallX(x, -10.35, -7.3, 0, 4.0);
  windowX(x, -6, 2.6, 0, 4.0);
  wallX(x, -4.7, -1.8, 0, 4.0);
  doorwayX(x, 0, 3.6, 0, 4.0, 3.3);
  wallX(x, 1.8, 4.7, 0, 4.0);
  windowX(x, 6, 2.6, 0, 4.0);
  wallX(x, 7.3, 10.35, 0, 4.0);
 }
 // North & South Walls: windows at x=±8.9 (w=2.8), doors at x=0 (w=3.2)
 for (const z of [-10, 10]) {
  wallZ(z, -13.65, -10.3, 0, 4.0);
  windowZ(z, -8.9, 2.8, 0, 4.0);
  wallZ(z, -7.5, -1.6, 0, 4.0);
  doorwayZ(z, 0, 3.2, 0, 4.0, 3.2);
  wallZ(z, 1.6, 7.5, 0, 4.0);
  windowZ(z, 8.9, 2.8, 0, 4.0);
  wallZ(z, 10.3, 13.65, 0, 4.0);
 }

 // Ground Floor Interior Architecture:
 // 4 grand foyer stone columns (clear mid lanes, great peek cover)
 for (const cx of [-5.2, 2.2]) {
  for (const cz of [-3.8, 3.8]) {
   box(cx, 2.0, cz, 0.72, 4.0, 0.72, trim);
   box(cx, 0.2, cz, 0.96, 0.4, 0.96, darkStone, false);
   box(cx, 3.82, cz, 0.96, 0.36, 0.96, trim, false);
  }
 }
 // Side room partitions (x: -13.65..-5.2 at z=±4.0) with real open doorways
 for (const z of [-4.0, 4.0]) {
  box(-12.2, 2.0, z, 2.9, 4.0, 0.36, plaster);
  box(-9.45, 3.55, z, 2.6, 0.9, 0.36, plaster); // Doorway lintel x: -10.75..-8.15
  box(-6.7, 2.0, z, 2.9, 4.0, 0.36, plaster);
 }
 // Stair enclosure: keep the north wall, but open the full south approach to the first tread.
 box(7.75, 2.0, -5.8, 0.36, 4.0, 7.6, plaster);
 // Visual guardrail only: a solid waist-high wall still collides with the full player capsule.
 box(7.75, 0.72, 5.8, 0.18, 1.44, 7.6, trim, false);

 // --- 2nd Floor Slab WITH GENEROUS STAIRWELL VOID ---
 // Clear opening: x [7.35, 11.65], z [-2.2, 8.5]. The full stair flight stays open above.
 // Four non-overlapping slabs preserve the north landing, south edge and east hallway.
 floorSlab(-3.175, 4.05, 0, 21.05, 0.3, 19.3, wood);      // x: -13.7..+7.35
 floorSlab(10.5, 4.05, -5.925, 6.3, 0.3, 7.45, wood);    // x: +7.35..+13.65, z: -9.65..-2.2
 floorSlab(10.5, 4.05, 9.075, 6.3, 0.3, 1.15, wood);    // x: +7.35..+13.65, z: +8.5..+9.65
 floorSlab(12.65, 4.05, 3.15, 2.0, 0.3, 10.7, wood);    // x: +11.65..+13.65, z: -2.2..+8.5

 // --- Playable Interior Staircase (x: 8.0..11.0, climbs South->North from z=+7.5 to z=-1.5) ---
 for (let i = 0; i < 18; i++) {
  const y = (i + 1) * (4.2 / 18);
  const z = 7.25 - i * 0.5;
  box(9.5, y - 0.11, z, 3.0, 0.22, 0.52, trim, false);
 }
 // Smooth visual ramp underneath treads + solid under-stair closet wall at z=+3.2
 const stairLen = Math.hypot(4.2, 9.0);
 const stairAng = Math.atan2(4.2, 9.0);
 const underRamp = box(9.5, 1.95, 3.0, 2.9, 0.22, stairLen, darkWood, false);
 underRamp.rotation.x = stairAng;
 // Removed the full-width under-stair block: it intersected the playable stair route.
 // Decorative right-hand rail only; collision here was narrowing the stair lane and trapping the capsule.
 const stairRail = box(11.45, 2.65, 3.0, 0.16, 0.16, stairLen, darkWood, false);
 stairRail.rotation.x = stairAng;
 // Landing guardrails protect exposed edges while keeping the stairwell opening clear.
 box(7.48, 4.7, 3.15, 0.18, 1.0, 10.7, darkWood);
 // Keep the stair foot open: a solid cross-rail here sealed the ground-floor exit.
 box(9.5, 4.7, 8.48, 4.1, 1.0, 0.18, darkWood, false);
 box(11.62, 4.7, 3.15, 0.18, 1.0, 10.7, darkWood);

 // --- Second Floor Shell (y: 4.2 -> 8.2, height 4.0) ---
 for (const x of [-14, 14]) {
  wallX(x, -10.35, -7.3, 4.2, 4.0);
  windowX(x, -6, 2.6, 4.2, 4.0, 0.95, 1.8);
  wallX(x, -4.7, -1.7, 4.2, 4.0);
  doorwayX(x, 0, 3.4, 4.2, 4.0, 3.2); // Opens onto West & East Balconies!
  wallX(x, 1.7, 4.7, 4.2, 4.0);
  windowX(x, 6, 2.6, 4.2, 4.0, 0.95, 1.8);
  wallX(x, 7.3, 10.35, 4.2, 4.0);
 }
 for (const z of [-10, 10]) {
  wallZ(z, -13.65, -10.3, 4.2, 4.0);
  windowZ(z, -8.9, 2.8, 4.2, 4.0, 0.95, 1.8);
  wallZ(z, -7.5, -1.4, 4.2, 4.0);
  windowZ(z, 0, 2.8, 4.2, 4.0, 0.95, 1.8);
  wallZ(z, 1.4, 7.5, 4.2, 4.0);
  windowZ(z, 8.9, 2.8, 4.2, 4.0, 0.95, 1.8);
  wallZ(z, 10.3, 13.65, 4.2, 4.0);
 }
 // Upper interior partitions (x = -4.5 and x = +4.5, each with 3 open doorways)
 for (const px of [-4.5, 4.5]) {
  box(px, 6.2, -8.8, 0.32, 4.0, 1.7, plaster);
  box(px, 7.75, -6.5, 0.32, 0.9, 2.9, plaster); // Doorway z: -7.95..-5.05
  box(px, 6.2, -3.3, 0.32, 4.0, 3.5, plaster);
  box(px, 7.75, 0, 0.32, 0.9, 3.1, plaster);    // Doorway z: -1.55..+1.55
  box(px, 6.2, 3.3, 0.32, 4.0, 3.5, plaster);
  box(px, 7.75, 6.5, 0.32, 0.9, 2.9, plaster);  // Doorway z: +5.05..+7.95
  box(px, 6.2, 8.8, 0.32, 4.0, 1.7, plaster);
 }

 // --- West & East Playable Balconies (y = 4.2, overlooking Mid & East Connector) ---
 for (const side of [-1, 1]) {
  const bx = side * 15.6;
  // Extend the balcony slab inward so it overlaps the upper-floor landing collider.
  floorSlab(bx, 4.08, 0, 4.8, 0.24, 13.0, trim);
  // Decorative stone corbels underneath balconies
  for (const cz of [-5.2, -2.6, 0, 2.6, 5.2]) {
   box(side * 14.8, 3.75, cz, 1.6, 0.45, 0.38, trim, false);
  }
  // Waist-high balustrade (h = 0.95): blocks body, lets you shoot over cleanly
  const railX = side * 17.65;
  box(railX, 4.65, 0, 0.28, 0.9, 13.0, trim);
  box(side * 15.9, 4.65, -6.38, 3.6, 0.9, 0.28, trim);
  box(side * 15.9, 4.65, 6.38, 3.6, 0.9, 0.28, trim);
  for (const bz of [-6.35, -3.2, 0, 3.2, 6.35]) {
   box(railX, 4.72, bz, 0.4, 1.05, 0.4, darkStone, false);
  }
 }

 // --- Facade Trim, Pilasters, Pitched Roof & Chimneys ---
 for (const x of [-14, -10.5, -4.5, 4.5, 10.5, 14]) {
  for (const z of [-10.42, 10.42]) box(x, 4.1, z, 0.42, 8.2, 0.28, trim, false);
 }
 for (const z of [-10, -4.5, 4.5, 10]) {
  for (const x of [-14.42, 14.42]) box(x, 4.1, z, 0.28, 8.2, 0.42, trim, false);
 }
 // Split the belt cornice around the stairwell: the previous full-width strip
 // visually capped the stair opening even though the floor slab was cut away.
 box(-3.575, 4.12, 0, 21.85, 0.26, 21.0, trim, false);
 box(13.075, 4.12, 0, 2.85, 0.26, 21.0, trim, false);
 box(9.5, 4.12, -6.35, 4.3, 0.26, 8.3, trim, false);
 box(9.5, 4.12, 9.5, 4.3, 0.26, 2.0, trim, false);
 box(0, 8.22, 0, 29.4, 0.3, 21.4, trim, false);  // Eave cornice
 // Solid ceiling slab at y = 8.2
 floorSlab(0, 8.3, 0, 28.6, 0.24, 20.6, plaster);
 // Warm timber ceiling beams & pendant chandeliers inside 2nd floor
 for (const z of [-7, -2.5, 2.5, 7]) box(0, 8.04, z, 27.2, 0.22, 0.26, darkWood, false);
 for (const lx of [-8.5, 0, 8.5]) {
  box(lx, 7.68, 0, 0.08, 0.6, 0.08, metal, false);
  cylinder(lx, 7.3, 0, 0.5, 0.22, warmGlass, false, 10);
  const pl = new T.PointLight(0xffcb88, 0.65, 11, 2);
  pl.position.set(lx, 7.0, 0);
  group.add(pl);
 }
 // Ground floor warm hall light
 const hallLight = new T.PointLight(0xffc985, 0.55, 12, 2);
 hallLight.position.set(-2, 3.4, 0);
 group.add(hallLight);

 // Pitched gabled roof over Mansion (no flat slab silhouette!)
 const roofRise = 2.6, roofHalf = 10.9;
 const rAng = Math.atan2(roofRise, roofHalf);
 const rLen = Math.hypot(roofRise, roofHalf);
 for (const side of [-1, 1]) {
  const slope = box(0, 8.35 + roofRise / 2, side * (roofHalf / 2), 29.6, 0.24, rLen + 0.5, roofMat, false);
  slope.rotation.x = side * rAng;
 }
 box(0, 8.35 + roofRise + 0.05, 0, 29.8, 0.28, 0.45, trim, false); // Ridge cap
 // End gable triangles (East & West)
 for (const gx of [-14.2, 14.2]) {
  const shape = new T.Shape();
  shape.moveTo(-10.5, 0);
  shape.lineTo(0, roofRise);
  shape.lineTo(10.5, 0);
  shape.closePath();
  const gMesh = new T.Mesh(new T.ShapeGeometry(shape), stone);
  gMesh.position.set(gx, 8.35, 0);
  gMesh.rotation.y = gx < 0 ? -Math.PI / 2 : Math.PI / 2;
  gMesh.material = new T.MeshStandardMaterial({ color: 0xc9c0ae, roughness: 0.9, side: T.DoubleSide });
  gMesh.castShadow = true;
  gMesh.userData.noHit = true;
  group.add(gMesh);
 }
 // Twin stone chimneys
 for (const cx of [-8.5, 8.5]) {
  box(cx, 10.2, -3.5, 1.3, 3.2, 1.3, brickWall, false);
  box(cx, 11.85, -3.5, 1.6, 0.24, 1.6, trim, false);
 }

 // --- Mansion Interior Furnishings (Tactical cover + room identity) ---
 // Ground floor: NW Study bookcase & desk, SW Lounge sofa & coffee table
 box(-12.2, 1.3, -7.2, 0.6, 2.6, 2.8, darkWood); // NW bookcase
 box(-9.2, 0.48, -6.5, 2.2, 0.96, 1.0, wood);    // NW oak desk
 box(-9.2, 0.48, 7.2, 3.2, 0.96, 1.25, darkWood); // SW sofa base
 box(-9.2, 1.05, 7.68, 3.2, 0.85, 0.28, darkWood, false);
 box(-9.2, 0.35, 5.4, 1.8, 0.7, 0.9, wood);       // Coffee table
 // 2nd floor: Billiard table (waist-high center cover) + side desks & wardrobes
 box(0, 4.62, 0, 3.6, 0.84, 2.0, darkWood);
 box(0, 5.08, 0, 3.3, 0.12, 1.7, new T.MeshStandardMaterial({ color: 0x2f543e, roughness: 0.92 }), false);
 for (const [bx, bz, c] of [[-0.6, -0.2, 0xf0e2b6], [0.2, 0.25, 0xa83c32], [0.85, -0.25, 0x2f3438]]) {
  const ball = new T.Mesh(new T.SphereGeometry(0.08, 8, 6), new T.MeshStandardMaterial({ color: c, roughness: 0.4 }));
  ball.position.set(bx, 5.19, bz);
  ball.userData.noHit = true;
  group.add(ball);
 }
 box(-9.2, 4.65, -6.5, 2.4, 0.9, 1.05, wood);
 box(-12.2, 5.3, 6.2, 0.9, 2.2, 2.2, darkWood);
 // Decorative rugs
 const rug1 = new T.Mesh(new T.PlaneGeometry(4.4, 3.2), new T.MeshStandardMaterial({ color: 0x6e473b, roughness: 1 }));
 rug1.rotation.x = -Math.PI / 2; rug1.position.set(-9.2, 0.045, 6.5); rug1.userData.noHit = true; group.add(rug1);
 const rug2 = new T.Mesh(new T.PlaneGeometry(5.6, 3.8), new T.MeshStandardMaterial({ color: 0x5c5144, roughness: 1 }));
 rug2.rotation.x = -Math.PI / 2; rug2.position.set(0, 4.215, 0); rug2.userData.noHit = true; group.add(rug2);

 // ============================================================================
 // 2. WEST FORECOURT (Mid West, x: -42..-14, z: -13..+13)
 // ============================================================================
 // Grand Stone Fountain breaking spawn-to-door sniping while allowing crisp Mid duels
 cylinder(-26, 0.48, 0, 3.1, 0.96, trim, true, 16);
 cylinder(-26, 0.85, 0, 2.6, 0.14, waterMat, false, 16);
 cylinder(-26, 1.25, 0, 0.55, 1.7, darkStone, true, 10);
 cylinder(-26, 1.95, 0, 1.2, 0.2, trim, false, 12);
 // Flanking hedges and stone planters framing Mid
 for (const z of [-8.5, 8.5]) {
  box(-34, 0.52, z, 3.2, 1.04, 1.3, darkStone);
  box(-34, 1.18, z, 2.7, 0.55, 0.9, hedgeMat, false);
  box(-19, 0.52, z, 2.8, 1.04, 1.3, darkStone);
  box(-19, 1.18, z, 2.3, 0.55, 0.9, hedgeMat, false);
 }

 // ============================================================================
 // 3. NORTH LANE (A-Long) & BOMBSITE A (Garage, Loading Dock, Crate Stack)
 // ============================================================================
 // A-Long Guard Kiosk (x: -36..-30, z: -41..-34) — enterable security post
 wallZ(-34, -36, -33.2, 0, 3.2, stone);
 doorwayZ(-34, -31.8, 2.4, 0, 3.2, 2.5, stone);
 wallZ(-34, -30.6, -30, 0, 3.2, stone);
 wallZ(-41, -36, -30, 0, 3.2, stone);
 doorwayX(-30, -37.5, 2.8, 0, 3.2, 2.5, stone);
 wallX(-30, -41, -38.9, 0, 3.2, stone);
 wallX(-30, -36.1, -34, 0, 3.2, stone);
 wallX(-36, -41, -34, 0, 3.2, stone);
 box(-33, 3.35, -37.5, 6.8, 0.28, 7.8, roofMat, false);

 // Armored Estate SUV parked in A-Long (x=-23, z=-29) — solid waist/chest cover
 box(-23, 0.72, -29, 4.9, 0.95, 2.25, metal);
 box(-23, 1.46, -29, 2.5, 0.72, 1.9, containerMat);
 box(-23, 1.48, -28.03, 2.2, 0.52, 0.04, glass, false);
 box(-23, 1.48, -29.97, 2.2, 0.52, 0.04, glass, false);
 for (const wx of [-24.55, -21.45]) {
  for (const wz of [-30.1, -27.9]) {
   const wheel = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 0.24, 12), new T.MeshStandardMaterial({ color: 0x1e2120, roughness: 0.95 }));
   wheel.position.set(wx, 0.42, wz);
   wheel.rotation.x = Math.PI / 2;
   wheel.userData.noHit = true;
   group.add(wheel);
  }
 }

 // A-Long Archway Chokepoint (x = -6): wide 11-unit central opening (z: -33..-22)
 wallX(-6, -42.5, -33.0, 0, 3.6, stone);
 wallX(-6, -22.0, -16.5, 0, 3.6, stone);
 box(-6, 3.9, -27.5, 0.9, 0.55, 11.4, trim, false);
 // Tactical cover along A-Long & A-Short
 box(-12, 0.58, -25.5, 2.8, 1.16, 1.3, sandbagMat);
 box(4, 0.65, -33.5, 3.0, 1.3, 1.4, darkStone);
 box(5, 0.6, -20.5, 2.2, 1.2, 1.2, crateMat);

 // --- Bombsite A: Estate Garage (x: 22..38, z: -41..-29) ---
 wallZ(-41, 22, 38, 0, 4.0, brickWall);
 // South Garage Facade (z=-29) with wide 7-unit open vehicle bay (x: 26.5..33.5)
 wallZ(-29, 22, 26.5, 0, 4.0, brickWall);
 doorwayZ(-29, 30, 7.0, 0, 4.0, 3.2, brickWall);
 wallZ(-29, 33.5, 38, 0, 4.0, brickWall);
 for (let sy = 3.25; sy <= 3.75; sy += 0.16) box(30, sy, -29.15, 6.9, 0.08, 0.1, metal, false);
 // West wall with window slit onto A-Long
 wallX(22, -41, -36.8, 0, 4.0, brickWall);
 windowX(22, -35, 3.6, 0, 4.0, 1.15, 1.6, brickWall);
 wallX(22, -33.2, -29, 0, 4.0, brickWall);
 // East wall with personnel exit toward CT-East
 wallX(38, -41, -36.5, 0, 4.0, brickWall);
 doorwayX(38, -35, 3.0, 0, 4.0, 3.0, brickWall);
 wallX(38, -33.5, -29, 0, 4.0, brickWall);
 // Garage roof & interior workbenches
 floorSlab(30, 4.12, -35, 16.8, 0.24, 12.8, roofMat);
 const gSlope1 = box(30, 4.85, -38.2, 17.2, 0.2, 6.8, roofMat, false);
 gSlope1.rotation.x = -0.22;
 const gSlope2 = box(30, 4.85, -31.8, 17.2, 0.2, 6.8, roofMat, false);
 gSlope2.rotation.x = 0.22;
 box(24.5, 0.65, -38.5, 3.2, 1.3, 1.2, metal);   // Tool cabinet
 box(34.5, 0.58, -38.5, 2.6, 1.16, 1.1, wood);   // Workbench
 const gLight = new T.PointLight(0xffd296, 0.7, 13, 2);
 gLight.position.set(30, 3.5, -35);
 group.add(gLight);

 // --- Bombsite A: Raised Loading Platform + Ramp + CS Cover ---
 // Platform (x: 16.5..22.5, z: -24.5..-17.5, top y=1.05) + West Ramp (x: 13.5..16.5, z: -24.5..-21.0)
 floorSlab(19.5, 0.525, -21.0, 6.0, 1.05, 7.0, trim);
 const dockRamp = box(15.0, 0.52, -22.75, Math.hypot(3.0, 1.05), 0.16, 3.5, trim, false);
 dockRamp.rotation.z = Math.atan2(1.05, 3.0);
 // North waist-high parapet on dock for overlooking A-Long/Garage
 box(19.5, 1.48, -24.25, 5.8, 0.86, 0.36, darkStone);
 // Bombsite A Tactical Cover (crates, container, sandbags)
 box(29.5, 0.65, -21.5, 2.5, 1.3, 2.5, crateMat);         // Primary site crate
 box(29.5, 1.85, -21.5, 1.35, 1.1, 1.35, crateMat);       // Boost-able upper crate
 box(31.4, 0.55, -21.5, 1.15, 1.1, 1.15, crateMat);       // Step-up crate
 box(36.0, 1.05, -23.5, 2.6, 2.1, 5.2, containerMat);     // Steel freight container
 box(24.5, 0.52, -26.2, 3.4, 1.04, 1.1, sandbagMat);      // Sandbag line

 // ============================================================================
 // 4. SOUTH LANE (B-Long) & BOMBSITE B (Pavilion, Pergola, Wine Barn, Fountain)
 // ============================================================================
 // Garden Pavilion / Gazebo in B-Long (x: -33..-25, z: +24..+32) — 4-pillar open cover
 for (const px of [-33, -25]) {
  for (const pz of [24, 32]) box(px, 1.8, pz, 0.72, 3.6, 0.72, trim);
 }
 box(-29, 3.72, 28, 9.6, 0.28, 9.6, roofMat, false);
 box(-29, 4.18, 28, 5.2, 0.65, 5.2, roofMat, false);
 box(-29, 0.52, 28, 2.2, 1.04, 2.2, darkStone); // Central stone table inside gazebo

 // Timber Garden Pergola & Hedgerow Alley (x: -15..+9, z: +33..+38)
 for (let x = -14; x <= 8; x += 5.5) {
  box(x, 1.75, 33, 0.55, 3.5, 0.55, trim);
  box(x, 1.75, 38.5, 0.55, 3.5, 0.55, trim);
  box(x, 3.62, 35.75, 0.34, 0.28, 6.2, darkWood, false);
 }
 for (const z of [33, 38.5]) box(-3, 3.48, z, 23.5, 0.24, 0.36, darkWood, false);
 // Hedges & planters along B-Long
 box(-18, 0.55, 23.5, 3.4, 1.1, 1.3, darkStone);
 box(-18, 1.25, 23.5, 2.9, 0.65, 0.9, hedgeMat, false);
 box(-5, 0.55, 25.0, 3.6, 1.1, 1.2, darkStone);
 box(5, 0.62, 21.5, 2.4, 1.24, 1.3, crateMat);
 box(4, 0.55, 35.5, 3.2, 1.1, 1.3, sandbagMat);

 // --- Bombsite B: Wine Barn / Orangerie (x: 22..38, z: +29..+41) ---
 wallZ(41, 22, 38, 0, 4.0, brickWall);
 // North Entrance facing B-Site (z=29)
 wallZ(29, 22, 26.5, 0, 4.0, brickWall);
 doorwayZ(29, 30, 7.0, 0, 4.0, 3.3, brickWall);
 wallZ(29, 33.5, 38, 0, 4.0, brickWall);
 // West & East open arches (z: 33.5..36.5) for smooth B-Long <-> CT flow
 wallX(22, 29, 33.5, 0, 4.0, brickWall);
 doorwayX(22, 35, 3.0, 0, 4.0, 3.1, brickWall);
 wallX(22, 36.5, 41, 0, 4.0, brickWall);
 wallX(38, 29, 33.5, 0, 4.0, brickWall);
 doorwayX(38, 35, 3.0, 0, 4.0, 3.1, brickWall);
 wallX(38, 36.5, 41, 0, 4.0, brickWall);
 // Wine Barn Roof & Oak Wine Casks inside
 floorSlab(30, 4.12, 35, 16.8, 0.24, 12.8, roofMat);
 const wSlope1 = box(30, 4.85, 31.8, 17.2, 0.2, 6.8, roofMat, false);
 wSlope1.rotation.x = -0.22;
 const wSlope2 = box(30, 4.85, 38.2, 17.2, 0.2, 6.8, roofMat, false);
 wSlope2.rotation.x = 0.22;
 for (const bx of [25, 27.2, 33, 35.2]) cylinder(bx, 0.72, 38.5, 0.72, 1.44, darkWood, true, 12);
 const bBarnLight = new T.PointLight(0xffb974, 0.72, 13, 2);
 bBarnLight.position.set(30, 3.5, 35);
 group.add(bBarnLight);

 // --- Bombsite B: Courtyard Fountain & Cover ---
 box(28, 0.48, 22, 4.2, 0.96, 4.2, trim);
 box(28, 0.88, 22, 3.5, 0.14, 3.5, waterMat, false);
 cylinder(28, 1.25, 22, 0.55, 1.6, darkStone, true, 10);
 cylinder(28, 1.9, 22, 1.15, 0.2, trim, false, 12);
 box(21, 0.65, 21.5, 2.2, 1.3, 2.2, crateMat);
 box(35.5, 0.65, 24.0, 2.4, 1.3, 1.8, crateMat);
 box(35.5, 1.75, 24.0, 1.3, 1.0, 1.3, crateMat); // Boost crate
 box(33.5, 0.54, 17.2, 3.6, 1.08, 1.1, sandbagMat);
 // Retaining wall separating B-Site from East Connector (with wide flanks at x:16..22 and x:36..41)
 box(28.5, 1.15, 15.8, 9.0, 2.3, 0.65, stone);

 // ============================================================================
 // 5. EAST CONNECTOR & CT-SPAWN COVER
 // ============================================================================
 for (const z of [-7.5, 7.5]) {
  box(24, 0.56, z, 2.8, 1.12, 1.3, darkStone);
  box(24, 1.25, z, 2.3, 0.55, 0.9, hedgeMat, false);
 }
 box(34, 0.62, 0, 2.8, 1.24, 3.2, sandbagMat);
 // CT-Spawn security barriers outside East Gate
 for (const z of [-12, 12]) box(49.5, 0.58, z, 2.6, 1.16, 1.4, sandbagMat);
 box(51.5, 0.68, 0, 2.2, 1.36, 4.2, crateMat);

 // ============================================================================
 // 6. BOMBSITE STENCIL MARKINGS, WALL SIGNS, TREES, LAMPS & HORIZON
 // ============================================================================
 const addSiteDecal = (letter, x, z, hex) => {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const q = c.getContext("2d");
  q.strokeStyle = hex;
  q.lineWidth = 10;
  q.setLineDash([22, 14]);
  q.strokeRect(14, 14, 228, 228);
  q.setLineDash([]);
  q.fillStyle = "rgba(24,26,24,0.38)";
  q.fillRect(24, 24, 208, 208);
  q.fillStyle = hex;
  q.font = "900 148px sans-serif";
  q.textAlign = "center";
  q.textBaseline = "middle";
  q.fillText(letter, 128, 134);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  const mat = new T.MeshBasicMaterial({
   map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2
  });
  const m = new T.Mesh(new T.PlaneGeometry(5.6, 5.6), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, 0.03, z);
  m.userData.noHit = true;
  group.add(m);
 };
 addSiteDecal("A", 29.0, -25.8, "#d99b4e");
 addSiteDecal("B", 29.0, 25.5, "#d96b4e");

 const addSign = (text, x, y, z, rotY, accent) => {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 128;
  const q = c.getContext("2d");
  q.fillStyle = "#222725";
  q.fillRect(0, 0, 256, 128);
  q.strokeStyle = accent;
  q.lineWidth = 8;
  q.strokeRect(6, 6, 244, 116);
  q.fillStyle = accent;
  q.font = "bold 62px sans-serif";
  q.textAlign = "center";
  q.textBaseline = "middle";
  q.fillText(text, 128, 66);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  const p = new T.Mesh(new T.PlaneGeometry(2.2, 1.1), new T.MeshBasicMaterial({ map: tex }));
  p.position.set(x, y, z);
  p.rotation.y = rotY;
  p.userData.noHit = true;
  group.add(p);
 };
 addSign("SITE A", 25.2, 2.8, -28.55, 0, "#e5ad63");
 addSign("SITE B", 25.2, 2.8, 28.55, Math.PI, "#e57d63");
 addSign("MANSION", -14.48, 4.95, 0, -Math.PI / 2, "#d8caa8");

 // Mediterranean Cypress Trees (instanced trunks & crowns + slim trunk colliders)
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
 tTrunk.instanceMatrix.needsUpdate = true;
 tCrown.instanceMatrix.needsUpdate = true;
 tTrunk.castShadow = tCrown.castShadow = true;
 tCrown.userData.noHit = true;
 group.add(tTrunk, tCrown);

 // Courtyard Lantern Posts & Subtle Warm Glows
 const lamps = [[-36, -6], [-36, 6], [-20, -23], [-20, 23], [19, -15], [19, 15], [38, -11], [38, 11]];
 lamps.forEach(([lx, lz], i) => {
  cylinder(lx, 2.1, lz, 0.12, 4.2, metal, false, 8);
  box(lx, 4.35, lz, 0.46, 0.48, 0.46, warmGlass, false);
  if (i % 2 === 0) {
   const l = new T.PointLight(0xffcf91, 0.55, 13, 2);
   l.position.set(lx, 4.1, lz);
   group.add(l);
  }
 });

 // Distant Estate Villas & Cypress Hills outside perimeter walls (grounded horizon)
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

 // Golden-hour procedural sky dome (dithered, zero seams)
 const skyMat = new T.ShaderMaterial({
  side: T.BackSide, depthWrite: false, fog: false, toneMapped: false,
  vertexShader: "varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
  fragmentShader: `
   varying vec3 vD;
   float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
   void main(){
    vec3 d=normalize(vD);
    float h=clamp((d.y+0.08)/1.08,0.0,1.0);
    vec3 c=mix(vec3(0.72,0.68,0.61),vec3(0.32,0.44,0.54),smoothstep(0.0,0.45,h));
    c=mix(c,vec3(0.14,0.24,0.34),smoothstep(0.45,1.0,h));
    float sun=max(dot(d,normalize(vec3(-0.45,0.42,-0.78))),0.0);
    c+=vec3(1.0,0.82,0.58)*pow(sun,36.0)*0.28+vec3(1.0,0.85,0.65)*pow(sun,5.0)*0.07;
    c+=(h31(gl_FragCoord.xyz)-0.5)/255.0;
    gl_FragColor=vec4(max(c,0.0),1.0);
   }`
 });
 const sky = new T.Mesh(new T.SphereGeometry(200, 40, 24), skyMat);
 sky.position.y = -8;
 sky.renderOrder = -100;
 sky.userData.noHit = true;
 group.add(sky);

 // Balanced daylight fill + warm directional key for crisp CS silhouette contrast
 const fill = new T.HemisphereLight(0xd9e8f2, 0x736c5f, 1.05);
 group.add(fill);
 const key = new T.DirectionalLight(0xffe1b8, 1.2);
 key.position.set(-42, 64, -56);
 key.castShadow = false;
 group.add(key);

 // --- Walkable Ramps: Mansion Main Staircase + A-Site Loading Dock Ramp ---
 const heightAt = (x, z) => {
  const px = x / S, pz = z / S;
  let h = 0;
  // Mansion Grand Staircase: x in [7.95, 11.05], z climbs South->North (+7.5 -> -1.5) to y=4.2
  if (px >= 7.75 && px <= 11.5 && pz <= 7.8 && pz >= -3.2) {
   const p = Math.max(0, Math.min(1, (7.5 - pz) / 9.0));
   h = Math.max(h, p * 4.2 * S);
  }
  // Upper-storey walkable surfaces. Use the same height field as the
  // staircase so the player cannot fall through if a slab collider is missed.
  const upperY = 4.2 * S;
  const mainWestFloor = px >= -13.7 && px <= 7.35 && pz >= -9.65 && pz <= 9.65;
  const northLanding = px >= 7.35 && px <= 13.65 && pz >= -9.65 && pz <= -2.2;
  const southLanding = px >= 7.35 && px <= 13.65 && pz >= 8.5 && pz <= 9.65;
  const eastHall = px >= 11.65 && px <= 13.65 && pz >= -2.2 && pz <= 8.5;
  const westBalcony = px >= -18.0 && px <= -13.2 && pz >= -6.5 && pz <= 6.5;
  const eastBalcony = px >= 13.2 && px <= 18.0 && pz >= -6.5 && pz <= 6.5;
  if (mainWestFloor || northLanding || southLanding || eastHall || westBalcony || eastBalcony) {
   h = Math.max(h, upperY);
  }
  // A-Site Loading Platform West Ramp: x in [13.5, 16.5], z in [-24.5, -21.0] to y=1.05
  if (px >= 13.45 && px <= 16.55 && pz >= -24.55 && pz <= -20.95) {
   const p = Math.max(0, Math.min(1, (px - 13.5) / 3.0));
   h = Math.max(h, p * 1.05 * S);
  }
  return h;
 };

 group.scale.setScalar(S);
 group.visible = false;
 const scalePoint = p => [p[0] * S, p[1] * S, p[2] * S];

 // --- Verified, Obstacle-Free Bot Spawns & Patrol Routes ---
 const botSpecs = [
  { at: [-20, 0, -21], route: [[-20, 0, -21], [-12, 0, -21], [-12, 0, -29], [-20, 0, -29]] },
  { at: [-12, 0, -34], route: [[-12, 0, -34], [-12, 0, -26], [-2, 0, -26], [-2, 0, -34]] },
  { at: [-32, 0, -11], route: [[-32, 0, -11], [-22, 0, -11], [-22, 0, -6], [-32, 0, -6]] },
  { at: [-32, 0, 11],  route: [[-32, 0, 11], [-22, 0, 11], [-22, 0, 6], [-32, 0, 6]] },
  { at: [-2, 0, -6.5], route: [[-2, 0, -6.5], [4, 0, -6.5], [4, 0, -2], [-2, 0, -2]] },
  { at: [-2, 0, 6.5],  route: [[-2, 0, 6.5], [4, 0, 6.5], [4, 0, 2], [-2, 0, 2]] },
  { at: [3, 0, 0],     route: [[3, 0, 0], [-2, 0, 0], [-2, 0, -2.5], [3, 0, -2.5]] },
  { at: [28, 0, -34],  route: [[26, 0, -34], [34, 0, -34], [34, 0, -31], [26, 0, -31]] },
  { at: [24, 0, -24],  route: [[24, 0, -24], [32, 0, -25], [32, 0, -27], [24, 0, -27]] },
  { at: [38, 0, -19],  route: [[38, 0, -19], [38, 0, -27], [34, 0, -27], [34, 0, -19]] },
  { at: [29, 0, 34],   route: [[26, 0, 34], [33, 0, 34], [33, 0, 31], [26, 0, 31]] },
  { at: [23, 0, 26],   route: [[23, 0, 26], [23, 0, 19], [18, 0, 19], [18, 0, 26]] },
  { at: [36, 0, 19],   route: [[36, 0, 19], [36, 0, 27], [32, 0, 27], [32, 0, 19]] },
  { at: [28, 0, -4],   route: [[28, 0, -4], [20, 0, -4], [20, 0, 0], [28, 0, 0]] },
  { at: [28, 0, 4],    route: [[28, 0, 4], [20, 0, 4], [20, 0, 0], [28, 0, 0]] },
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
  bounds: { minX: -57 * S, maxX: 57 * S, minZ: -45.5 * S, maxZ: 45.5 * S }
 };
}

export function createArena(T, scene, materials, registerCollider) {
 return createMansion(T, scene, materials, registerCollider);
}