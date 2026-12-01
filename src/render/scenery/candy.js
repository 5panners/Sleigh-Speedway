import * as THREE from 'three';
import { rng } from '../../world/noise.js';
import { lighting } from '../lighting.js';
import { pineTree, bannerTexture } from './lowpoly.js';
import { kartFloodlights } from './floodlights.js';
import { TUNNEL, BANK, BANNER_POSTS } from '../../world/maps/candy.js';

/**
 * Candy Cane Lane surroundings: a snowy village street at dusk. Cottages with snowy roofs, glowing windows, wreaths and
 * fairy lights along their eaves; candy-cane posts beside the road; a giant wrapped present to drive through on the
 * start straight; a CANDY CANE LANE banner over the line; the town Christmas tree on the infield; carol singers by the
 * start; snowmen; a snowy pine forest; falling snow; and the kart circuits' floodlights for real light after dark.
 * Placed by lap distance + lateral offset (+ = right of travel), as the Apex Ring's scenery is.
 */
export function buildCandyScenery(view) {
  const { world, scene } = view, map = world.map, T = world.track, M = T.length, L = map.length;
  const rand = rng(1225);
  const idx = (d) => Math.round((((d % L) + L) % L) * M / L) % M;
  const frame = (d, lat = 0) => { const t = T[idx(d)], x = t.x + t.rx * lat, z = t.z + t.rz * lat; return { x, z, y: world.heightAtGrid(x, z), yaw: Math.atan2(t.tx, t.tz), t }; };
  const hw = (d) => T[idx(d)].w / 2;
  const keepOut = [];
  const free = (x, z, r) => !T.some((s) => (s.x - x) ** 2 + (s.z - z) ** 2 < (s.w / 2 + r) ** 2);
  const clear = (x, z, r) => free(x, z, r) && !keepOut.some((k) => (k.x - x) ** 2 + (k.z - z) ** 2 < (k.r + r) ** 2) && Math.abs(x) < world.half - 8 && Math.abs(z) < world.half - 8;
  const inTunnel = (d) => { const dd = ((d % L) + L) % L; return dd > TUNNEL.from - 6 && dd < TUNNEL.to + 6; };
  const group = new THREE.Group(); scene.add(group);
  const lam = (c, extra = {}) => new THREE.MeshLambertMaterial({ color: c, ...extra });
  const mat = {
    snow: lam(0xf6f9fc), white: lam(0xf3f3f0), dark: lam(0x2c2f33), red: lam(0xc62828), green: lam(0x1b5e20), gold: lam(0xe0b030),
    brick: lam(0x8e4b3a), wood: lam(0x6b4a33), skin: lam(0xf0c9a5), coat: [0xb71c1c, 0x1b5e20, 0x283593, 0x6a1b9a, 0x4e342e].map((c) => lam(c)),
    walls: [0xf2e6cf, 0xd9a28a, 0xa9c6a2, 0x9fb7d6, 0xe8d29a, 0xc98b8b].map((c) => lam(c)),
    steel: new THREE.MeshStandardMaterial({ color: 0xb8bec4, metalness: 0.75, roughness: 0.35 }),
  };
  // windows glow warmer and brighter as it gets dark
  const glow = new THREE.MeshStandardMaterial({ color: 0x3a2a10, emissive: 0xffc46e, emissiveIntensity: 0.5 });
  const BOX = new THREE.BoxGeometry(1, 1, 1); BOX.translate(0, 0.5, 0);
  // box: w across the track (local x), h up, d along the track (local z), base at y
  const box = (w, h, d, m, x, y, z, yaw = 0) => { const o = new THREE.Mesh(BOX, m); o.scale.set(w, h, d); o.position.set(x, y, z); o.rotation.y = yaw; o.castShadow = h > 1.5; o.receiveShadow = true; group.add(o); return o; };
  const solid = (x, z, w, d, yaw, h = 3, r = null) => {
    const c = Math.cos(yaw), s = Math.sin(yaw), P = (u, v) => [x + v * c + u * s, z - v * s + u * c];
    world.addWall([P(-d / 2, -w / 2), P(-d / 2, w / 2), P(d / 2, w / 2), P(d / 2, -w / 2), P(-d / 2, -w / 2)], { height: h, thickness: 0.6, style: 'building' });
    keepOut.push({ x, z, r: r ?? Math.hypot(w, d) / 2 + 1.5 });
  };
  // a point offset from frame f: `across` towards the right of travel, `along` the direction of travel
  const at = (f, across, along) => [f.x + f.t.rx * across + f.t.tx * along, f.z + f.t.rz * across + f.t.tz * along];

  // ---- textures
  const canvasTex = (w, h, draw, repeat = [1, 1]) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8; return t;
  };
  const stripes = canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#fbfbf7'; g.fillRect(0, 0, w, h); g.fillStyle = '#d0192b'; for (let y = -w; y < h + w; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 40); g.lineTo(w, y + 64); g.lineTo(0, y + 24); g.fill(); } });
  const wrap = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#c81d2c'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.9)';
    for (let k = 0; k < 4; k++) for (let j = 0; j < 4; j++) { const cx = 32 + k * 64 + (j % 2) * 32, cy = 32 + j * 64; g.beginPath(); for (let p = 0; p < 10; p++) { const r = p % 2 ? 6 : 14, a = (p / 10) * Math.PI * 2 - Math.PI / 2; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.fill(); }
  }, [3, 2]);
  const caneMat = new THREE.MeshLambertMaterial({ map: stripes }), wrapMat = new THREE.MeshLambertMaterial({ map: wrap });

  // ---- fairy lights: one instanced mesh of little bulbs, bright and unlit, brighter after dark
  const bulbs = [], BULB_COLS = [0xff3b3b, 0x3bff6a, 0xffd24a, 0x4aa8ff, 0xfff1d0, 0xff7ad9].map((c) => new THREE.Color(c));
  const bulb = (x, y, z, k = bulbs.length) => bulbs.push({ x, y, z, c: BULB_COLS[k % BULB_COLS.length] });
  const string = (ax, ay, az, bx, by, bz, n, sag = 0.4) => { for (let i = 0; i <= n; i++) { const u = i / n; bulb(ax + (bx - ax) * u, ay + (by - ay) * u - sag * 4 * u * (1 - u), az + (bz - az) * u); } };

  // ---- edge lines (white paint at the road's edges)
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf2f2f2, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  view._ribbon({ offA: (t) => t.w / 2 - 0.2, offB: (t) => t.w / 2 - 0.04, yOff: 0.02, mat: lineMat, step: 1 });
  view._ribbon({ offA: (t) => -(t.w / 2 - 0.04), offB: (t) => -(t.w / 2 - 0.2), yOff: 0.02, mat: lineMat, step: 1 });

  // ---- the giant present: a wrapped box the road runs through on the start straight, with a gold ribbon and a bow
  {
    const d0 = TUNNEL.from, d1 = TUNNEL.to, f = frame((d0 + d1) / 2), len = d1 - d0, inner = hw((d0 + d1) / 2) + TUNNEL.inset, wallT = TUNNEL.wall, H = 5.6;   // its walls are physics in the map
    const yb = Math.min(frame(d0).y, frame(d1).y, f.y) - 0.4, top = Math.max(frame(d0).y, frame(d1).y, f.y) + H;
    for (const sd of [-1, 1]) {
      const [x, z] = at(f, sd * (inner + wallT / 2), 0);
      box(wallT, top - yb, len, wrapMat, x, yb, z, f.yaw);
    }
    box(2 * (inner + wallT), 0.8, len, wrapMat, f.x, top, f.z, f.yaw);                                     // the lid
    // gold ribbon round the middle (over the lid and down both sides) and along the top
    box(2 * (inner + wallT) + 0.1, 0.84, 1.6, mat.gold, f.x, top - 0.02, f.z, f.yaw);
    for (const sd of [-1, 1]) { const [x, z] = at(f, sd * (inner + wallT + 0.03), 0); box(0.1, top - yb, 1.6, mat.gold, x, yb, z, f.yaw); }
    box(1.6, 0.84, len + 0.1, mat.gold, f.x, top - 0.02, f.z, f.yaw);
    // the front and back faces above the opening, so it reads as a box with a doorway cut through it, with the ribbon
    // running down them
    const fasc = 2.2;
    for (const sd of [-1, 1]) {
      const [x, z] = at(f, 0, sd * (len / 2 - 0.3));
      box(2 * (inner + wallT), fasc, 0.6, wrapMat, x, top - fasc, z, f.yaw);
      const [rx, rz] = at(f, 0, sd * (len / 2 - 0.02)); box(1.6, fasc + 0.8, 0.08, mat.gold, rx, top - fasc, rz, f.yaw);
    }
    // the bow: two big loops facing the road, tilted out like a bow's, and a knot
    const loopGeo = new THREE.TorusGeometry(1.5, 0.35, 8, 20);
    for (const sd of [-1, 1]) { const o = new THREE.Mesh(loopGeo, mat.gold); const [x, z] = at(f, sd * 1.5, 0); o.position.set(x, top + 2.0, z); o.rotation.order = 'YXZ'; o.rotation.y = f.yaw; o.rotation.z = -sd * 0.45; o.castShadow = true; group.add(o); }
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 8), mat.gold); knot.position.set(f.x, top + 1.1, f.z); group.add(knot);
    // a string of lights along the ceiling, inside
    for (const sd of [-1, 1]) { const [ax, az] = at(f, sd * (inner - 0.3), -len / 2 + 0.5), [bx, bz] = at(f, sd * (inner - 0.3), len / 2 - 0.5); string(ax, top - 0.25, az, bx, top - 0.25, bz, 16, 0.15); }
    keepOut.push({ x: f.x, z: f.z, r: len / 2 + 6 });
  }

  // ---- the CANDY CANE LANE banner over the road before the start gantry, on two candy-cane posts
  {
    const f = frame(BANNER_POSTS), w = hw(BANNER_POSTS) + BANK, H = 5.2;   // the posts stand in the snow bank line (physics: the map)
    const postGeo = new THREE.CylinderGeometry(0.22, 0.22, H + 1, 12);
    for (const sd of [-1, 1]) { const [x, z] = at(f, sd * w, 0); const p = new THREE.Mesh(postGeo, caneMat); p.position.set(x, frame(BANNER_POSTS, sd * w).y + (H + 1) / 2, z); p.castShadow = true; group.add(p); }
    const tex = bannerTexture('CANDY CANE LANE', { bg: '#b71c1c', fg: '#fff6d8', w: 1024, h: 128 }); tex.colorSpace = THREE.SRGBColorSpace;
    const bm = new THREE.MeshLambertMaterial({ map: tex });
    for (const face of [0, Math.PI]) {
      const o = new THREE.Mesh(new THREE.PlaneGeometry(2 * w - 0.6, 1.3), bm);
      const [x, z] = at(f, 0, face ? 0.06 : -0.06); o.position.set(x, f.y + H, z); o.rotation.y = f.yaw + face + Math.PI; group.add(o);
    }
    box(2 * w, 0.12, 0.1, mat.gold, f.x, f.y + H + 0.65, f.z, f.yaw);
    { const [ax, az] = at(f, -w, 0.1), [bx, bz] = at(f, w, 0.1); string(ax, f.y + H + 0.8, az, bx, f.y + H + 0.8, bz, 28, 0.25); }
    keepOut.push({ x: f.x, z: f.z, r: w + 2 });
  }

  // ---- candy-cane posts beside the road, between the road and the snow bank (decoration only: karts pass through them)
  const caneGeo = new THREE.CylinderGeometry(0.12, 0.12, 2.2, 10), hookGeo = new THREE.TorusGeometry(0.28, 0.12, 8, 14, Math.PI);
  const cane = (x, y, z, yaw) => {
    const p = new THREE.Mesh(caneGeo, caneMat); p.position.set(x, y + 1.1, z); group.add(p);
    const hk = new THREE.Mesh(hookGeo, caneMat); hk.position.set(x + Math.cos(yaw) * 0.28, y + 2.2, z - Math.sin(yaw) * 0.28); hk.rotation.y = yaw; group.add(hk);
  };
  for (let d = 6; d < L; d += 22) {
    if (inTunnel(d) || Math.abs(d) < 8 || L - d < 8) continue;
    for (const sd of [-1, 1]) {
      const f = frame(d, sd * (hw(d) + 2.0));
      if (!free(f.x, f.z, 1.4)) continue;
      cane(f.x, f.y, f.z, f.yaw);
    }
  }

  // ---- the town Christmas tree: the most open spot of the infield (claimed before the cottages are placed), with a
  //      gold star and spiralling lights
  {
    let best = null;
    const cx = T.reduce((a, s) => a + s.x, 0) / M, cz = T.reduce((a, s) => a + s.z, 0) / M;
    for (let gx = -60; gx <= 60; gx += 4) for (let gz = -60; gz <= 60; gz += 4) {
      const x = cx + gx, z = cz + gz, info = world.trackInfo(x, z);
      if (info.index < 0) continue;
      const room = info.dist - T[info.index].w / 2;
      if (room > 10 && clear(x, z, 6) && (!best || room > best.room)) best = { x, z, room };
    }
    if (best) {
      const y = world.heightAtGrid(best.x, best.z), Ht = 15;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 2.2, 8), mat.wood); trunk.position.set(best.x, y + 0.8, best.z); group.add(trunk);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(4.6, Ht * 0.85, 10), lam(0x2a5a2e)); cone.position.set(best.x, y + Ht * 0.5, best.z); cone.castShadow = true; group.add(cone);
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(1.0), new THREE.MeshStandardMaterial({ color: 0xffd54a, emissive: 0xffc400, emissiveIntensity: 1.2 }));
      star.position.set(best.x, y + Ht * 0.925 + 0.5, best.z);   // on the tip of the cone
      group.add(star); view.updaters.push(() => { star.rotation.y += 0.01; });
      for (let i = 0; i < 160; i++) { const u = i / 160, a = u * Math.PI * 2 * 6, r = 4.4 * (1 - u) + 0.4, h = y + 1.5 + u * Ht * 0.78; bulb(best.x + Math.cos(a) * r, h, best.z + Math.sin(a) * r, i); }
      // presents under the tree
      for (let k = 0; k < 7; k++) { const a = rand() * 6.28, r = 5.2 + rand() * 1.2, s = 0.7 + rand() * 0.7; box(s, s * 0.8, s, k % 2 ? wrapMat : mat.coat[k % 5], best.x + Math.cos(a) * r, y - 0.05, best.z + Math.sin(a) * r, rand() * 3); }
      keepOut.push({ x: best.x, z: best.z, r: 9 });
      solid(best.x, best.z, 3, 3, 0, 10, 9);
    }
  }

  // ---- cottages along the street: snowy roofs, glowing windows, a door with a wreath, a chimney, lights on the eaves
  const roofGeo = (() => {                                                          // a unit prism: ridge along z, eaves at x = ±0.5
    const g = new THREE.BufferGeometry(), v = [];
    const tri = (a, b, c) => v.push(...a, ...b, ...c);
    const A = [-0.5, 0, -0.5], B = [0.5, 0, -0.5], C = [0, 1, -0.5], D = [-0.5, 0, 0.5], E = [0.5, 0, 0.5], F = [0, 1, 0.5];
    tri(A, C, B); tri(D, E, F); tri(A, D, F); tri(A, F, C); tri(B, C, F); tri(B, F, E);
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
  })();
  const wreathGeo = new THREE.TorusGeometry(0.3, 0.1, 6, 14);
  const houses = [];
  const cottage = (d, side) => {
    const W = 7 + rand() * 3, D = 6 + rand() * 2, H = 3.2 + rand() * 1.6, lat0 = hw(d) + 6.5 + rand() * 4;
    const f = frame(d, side * (lat0 + D / 2));
    const front = frame(d, side * lat0), back = frame(d, side * (lat0 + D));
    if (!clear(f.x, f.z, Math.hypot(W, D) / 2 + 1) || !free(front.x, front.z, 4.5)) return false;
    const base = Math.min(f.y, front.y, back.y) - 0.3, wallMat = mat.walls[Math.floor(rand() * mat.walls.length)];
    box(D, H + 0.3, W, wallMat, f.x, base, f.z, f.yaw);
    const roof = new THREE.Mesh(roofGeo, mat.snow); roof.scale.set(D + 0.9, 1.6 + rand() * 0.8, W + 0.6); roof.position.set(f.x, base + H + 0.3, f.z); roof.rotation.y = f.yaw; roof.castShadow = true; group.add(roof);
    const ch = at(f, side * D * 0.2, W * 0.28); box(0.8, 2.4, 0.8, mat.brick, ch[0], base + H, ch[1], f.yaw); box(0.95, 0.25, 0.95, mat.snow, ch[0], base + H + 2.4, ch[1], f.yaw);
    // the front faces the road: door in the middle, a window either side, two upstairs if it's tall enough
    const fx = -side * (D / 2 + 0.02);
    const [dx, dz] = at(f, fx, 0); box(0.12, 2.1, 1.1, side > 0 ? mat.green : mat.red, dx, base + 0.3, dz, f.yaw);
    const wr = new THREE.Mesh(wreathGeo, mat.green); { const [x, z] = at(f, fx - side * 0.08, 0); wr.position.set(x, base + 1.85, z); wr.rotation.y = f.yaw + Math.PI / 2; group.add(wr); }
    for (const u of [-W * 0.28, W * 0.28]) { const [x, z] = at(f, fx, u); box(0.12, 1.1, 1.3, glow, x, base + 1.0, z, f.yaw); }
    if (H > 3.9) for (const u of [-W * 0.22, W * 0.22]) { const [x, z] = at(f, fx, u); box(0.12, 0.9, 1.0, glow, x, base + 2.9, z, f.yaw); }
    // lights along the front eave
    const [ax, az] = at(f, -side * (D / 2 + 0.45), -W / 2 - 0.2), [bx, bz] = at(f, -side * (D / 2 + 0.45), W / 2 + 0.2);
    string(ax, base + H + 0.25, az, bx, base + H + 0.25, bz, Math.round(W * 2.2), 0.18);
    solid(f.x, f.z, D, W, f.yaw, H + 2);
    houses.push(f);
    return true;
  };
  for (let d = 4; d < L; d += 11) for (const sd of [-1, 1]) if (!inTunnel(d)) cottage(d + rand() * 4, sd);

  // ---- carol singers by the start line, on the outside, facing the road; snowmen around the village
  {
    const side = 1, f0 = frame(-42, side * (hw(-42) + 6.5));
    if (clear(f0.x, f0.z, 3)) {
      for (let k = 0; k < 5; k++) {
        const [x, z] = at(f0, side * (Math.abs(k - 2) * 0.5), (k - 2) * 0.9), y = world.heightAtGrid(x, z);
        const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 1.15, 10), mat.coat[k]); coat.position.set(x, y + 0.57, z); coat.castShadow = true; group.add(coat);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), mat.skin); head.position.set(x, y + 1.33, z); group.add(head);
        const hat = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 10), k % 2 ? mat.red : mat.green); hat.position.set(x, y + 1.62, z); group.add(hat);
        const bob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), mat.white); bob.position.set(x, y + 1.84, z); group.add(bob);
        const [bx, bz] = at(f0, -side * 0.3, (k - 2) * 0.9); box(0.05, 0.3, 0.24, mat.red, bx, y + 0.95, bz, f0.yaw);   // song book
      }
      // a lantern on a post beside them
      const [lx, lz] = at(f0, 0, 3.2); box(0.1, 2.2, 0.1, mat.dark, lx, f0.y, lz); box(0.35, 0.45, 0.35, glow, lx, f0.y + 2.2, lz);
      keepOut.push({ x: f0.x, z: f0.z, r: 4 });
    }
    const ball = (r) => new THREE.SphereGeometry(r, 12, 9);
    let made = 0;
    for (let tries = 0; tries < 400 && made < 8; tries++) {
      const d = rand() * L, sd = rand() < 0.5 ? -1 : 1, f = frame(d, sd * (hw(d) + 5 + rand() * 4));
      if (inTunnel(d) || !clear(f.x, f.z, 2)) continue;
      const y = f.y - 0.15;
      [[0.75, 0.6], [0.55, 1.6], [0.38, 2.3]].forEach(([r, h]) => { const s = new THREE.Mesh(ball(r), mat.snow); s.position.set(f.x, y + h, f.z); s.castShadow = true; group.add(s); });
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.35, 6), lam(0xff7a1a)); const [nx, nz] = at(f, -sd * 0.45, 0); nose.position.set(nx, y + 2.3, nz); nose.rotation.z = Math.PI / 2; nose.rotation.y = f.yaw + (sd > 0 ? 0 : Math.PI); group.add(nose);
      const [sx, sz] = at(f, -sd * 0.05, 0); box(0.9, 0.12, 0.9, mat.red, sx, y + 1.95, sz, f.yaw);   // scarf
      keepOut.push({ x: f.x, z: f.z, r: 2 }); made++;
    }
  }

  // ---- floodlights right round the lap, as on the other kart circuits: they light the road after dark
  kartFloodlights(view, group, { frame, hw, free: (x, z, r) => clear(x, z, r), keepOut, BOX, box, mat, every: 48, start: 26 });

  // ---- a snowy pine forest around the village (small Christmas trees with lights near the road)
  const trees = [];
  for (let tries = 0; tries < 24000 && trees.length < 300; tries++) {
    const x = (rand() * 2 - 1) * (world.half - 15), z = (rand() * 2 - 1) * (world.half - 15);
    const info = world.trackInfo(x, z);
    if (info.index >= 0 && info.dist < T[info.index].w / 2 + 12) continue;
    if (!clear(x, z, 3)) continue;
    if (trees.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < 30)) continue;
    trees.push({ x, z, near: info.index >= 0 && info.dist < 40 });
  }
  const geos = [pineTree(4, { h: 11 }), pineTree(9, { h: 14 }), pineTree(17, { h: 9 })];
  const treeMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const capGeo = new THREE.ConeGeometry(1, 1, 8);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), sc = new THREE.Vector3();
  const caps = new THREE.InstancedMesh(capGeo, mat.snow, trees.length);
  let nc = 0;
  geos.forEach((g, v) => {
    const mine = trees.filter((_, k) => k % geos.length === v), im = new THREE.InstancedMesh(g, treeMat, Math.max(1, mine.length));
    mine.forEach((t, k) => {
      const s = 0.8 + rand() * 0.5, y = world.heightAtGrid(t.x, t.z) - 0.2, h = [11, 14, 9][v] * s;
      q.setFromAxisAngle(up, rand() * 6.28); pos.set(t.x, y, t.z); sc.set(s, s, s); m4.compose(pos, q, sc); im.setMatrixAt(k, m4);
      pos.set(t.x, y + h * 0.86, t.z); sc.set(1.6 * s, 1.4 * s, 1.6 * s); m4.compose(pos, q, sc); caps.setMatrixAt(nc++, m4);   // snow on top
      if (t.near) for (let b = 0; b < 14; b++) { const a = b * 2.4, r = 1.9 * s * (1 - b / 16); bulb(t.x + Math.cos(a) * r, y + h * (0.35 + b * 0.035), t.z + Math.sin(a) * r, b + k); }
    });
    im.count = mine.length; im.castShadow = true; group.add(im);
  });
  caps.count = nc; caps.castShadow = true; group.add(caps);

  // ---- build the bulbs: unlit, so they glow; brighter once it's dark
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const bulbMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.085, 6, 4), bulbMat, Math.max(1, bulbs.length));
  bulbs.forEach((b, i) => { m4.makeTranslation(b.x, b.y, b.z); bulbMesh.setMatrixAt(i, m4); bulbMesh.setColorAt(i, b.c); });
  bulbMesh.count = bulbs.length; bulbMesh.instanceMatrix.needsUpdate = true; if (bulbMesh.instanceColor) bulbMesh.instanceColor.needsUpdate = true;
  group.add(bulbMesh);

  // ---- falling snow: a box of flakes that follows the camera
  const N = 2600, BX = 70, BY = 28, flakes = new Float32Array(N * 3), drift = new Float32Array(N);
  for (let i = 0; i < N; i++) { flakes[i * 3] = (rand() - 0.5) * BX * 2; flakes[i * 3 + 1] = rand() * BY; flakes[i * 3 + 2] = (rand() - 0.5) * BX * 2; drift[i] = rand() * 6.28; }
  const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.BufferAttribute(flakes, 3));
  const snowPts = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.22, transparent: true, opacity: 0.9, depthWrite: false }));
  snowPts.frustumCulled = false; snowPts.userData.noBatch = true; scene.add(snowPts);
  let last = performance.now(), t = 0;
  view.updaters.push((camera) => {
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now; t += dt;
    const dk = lighting.dark;
    glow.emissiveIntensity = 0.5 + 2.6 * dk;
    bulbMat.color.setScalar(0.55 + 1.6 * dk);
    // flakes stay where they are in the world (so you drive through them) and wrap round a box that follows the camera
    const cp = camera.position, w2 = 2 * BX, y0 = cp.y - 8;
    const wrapTo = (v, c) => ((((v - c + BX) % w2) + w2) % w2) - BX + c;
    for (let i = 0; i < N; i++) {
      const k = i * 3;
      flakes[k + 1] -= dt * (1.1 + (i % 7) * 0.08);
      flakes[k] += Math.sin(t * 0.8 + drift[i]) * dt * 0.4;
      flakes[k] = wrapTo(flakes[k], cp.x); flakes[k + 2] = wrapTo(flakes[k + 2], cp.z);
      if (flakes[k + 1] < y0 || flakes[k + 1] > y0 + BY) flakes[k + 1] = y0 + ((((flakes[k + 1] - y0) % BY) + BY) % BY);
    }
    snowGeo.attributes.position.needsUpdate = true;
  });
}
