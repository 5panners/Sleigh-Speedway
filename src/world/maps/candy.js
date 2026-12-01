// Candy Cane Lane: the Sleigh Speedway's first festive circuit. A snowy village street at dusk on the Apex Ring's layout
// (723 m, clockwise, eight corners), widened from 8 m to 12 m for families: room to pass, room to make a mistake.
//
// The layout (centreline, corners) is Vehicle Sim's Apex Ring kart circuit, designed as an image and exported by
// tools/design-kart-circuit.py to kart-track.js; its small undulations (about 3 m in total) are kept too. What's new:
// the width, no pit lane (a village street has none), snow banks instead of tyre walls, snowy ground, a winter sky with
// the northern lights, and a dusk start time. Off the road the ground drives like grass (slower, but nothing that stops a
// kart dead); it is only drawn as snow. Scenery: src/render/scenery/candy.js.
import { CENTERLINE, LENGTH, CORNER_DISTANCES } from './kart-track.js';
import { SURF } from '../Surfaces.js';
import { fbm } from '../noise.js';

export const CORNERS = Object.fromEntries(CORNER_DISTANCES.map((d, i) => [`Turn ${i + 1}`, d]));
const wrap = (s) => ((s % LENGTH) + LENGTH) % LENGTH;

const SP = LENGTH / CENTERLINE.length;
const TAU = Math.PI * 2;
const elevation = (s) => 1.0 * Math.sin(TAU * s / LENGTH + 0.4) + 0.55 * Math.sin(TAU * 2 * s / LENGTH + 1.7) + 0.25 * Math.sin(TAU * 3 * s / LENGTH);   // as the Apex Ring
export const WIDTH = 12;
const SNOW = [0.9, 0.93, 0.97];
// the giant present on the start straight: lap distance it spans (m), how far its inner walls stand outside the road
// edge, and how thick they are. Its walls (and the snow banks funnelling into it) are physics, so they're built here,
// where the headless tests see them too; src/render/scenery/candy.js draws the box over them.
export const TUNNEL = { from: 52, to: 70, inset: 1.8, wall: 0.8, funnel: 16 };
export const BANK = 3.6;        // the snow banks stand this far outside the road edge
const SNOWBANK_FRICTION = 0.08; // slippery: a kart that meets a bank slides along it instead of being rubbed to a stop
const SNOWBANK_CUSHION = 0.4;   // the outer 40 cm of each face is soft snow: karts sink in and are eased back out
export const BANNER_POSTS = -24; // lap distance of the CANDY CANE LANE banner (posts in the bank line), well before the start gantry

export default {
  id: 'candy',
  name: 'Candy Cane Lane',
  length: LENGTH,
  size: 520,
  trackWidth: WIDTH,
  kerbs: 'corners',
  kerbCurvature: 0.012,           // red-and-white kerbs where the radius is under ~85 m: candy canes
  blend: 12,
  signedBank: true,
  flatReach: 10,
  botMargin: 1.0,
  runoff: BANK - 0.5,      // cleared tarmac right up to the snow banks: no half-on-snow drag pulling a kart into them
  scenery: 'candy',
  corners: CORNERS,
  pit: null,
  pitBand: undefined,
  flatWidth() { return 0; },
  prepare() {},
  paintTrackside() { return undefined; },
  trackPoints: CENTERLINE.map(([x, z], i) => [x, z, elevation(i * SP), 0, WIDTH]),
  dist(world, sample) { return sample.i * LENGTH / world.trackLength; },
  sampleAt(world, s) { return world.track[Math.round(wrap(s) * world.trackLength / LENGTH) % world.trackLength]; },
  outside(world, s) { let c = 0; for (let d = -25; d <= 25; d += 4) c += this.sampleAt(world, s + d).curv; return -Math.sign(c || 1); },
  terrain(x, z) { return fbm(x * 0.012, z * 0.012, 3) * 2.2 + fbm(x * 0.05 + 9, z * 0.05, 2) * 0.25; },
  paint() { return SURF.Grass; },
  hour: 17.4,                     // dusk: the lights are coming on, the sky is still blue at the top
  aurora: 1,                      // the northern lights over the village (src/render/Nature.js skyMaterial)
  auroraDir: 0,                   // centred over the start straight's direction of travel (towards -x)
  sky: { top: 0x5f86c4, bottom: 0xdde6f0, fog: 0xd8e0ea, sun: 1.6, hemi: 1.5, fogNear: 150, fogFar: 900 },
  surfaceColor(sid) { return sid === SURF.Grass || sid === SURF.Dirt ? SNOW : null; },
  groundTint() { return 1; },
  noRibbon: undefined,

  // snow banks both sides all the way round (low, white, 1 m thick), never across another leg of the lap
  walls(world) {
    const T = world.track, M = T.length;
    for (const side of [-1, 1]) {
      let run = [];
      const flush = () => { if (run.length > 2) world.addWall(run, { height: 0.75, thickness: 1.0, style: 'snowbank', friction: SNOWBANK_FRICTION, cushion: SNOWBANK_CUSHION }); run = []; };
      for (let i = 0; i < M; i += 2) {
        const s = T[i], hw = s.w / 2;
        let off = hw + BANK;
        if (s.curv * side > 0) { const R = 1 / Math.max(1e-4, Math.abs(s.curv)); off = Math.min(off, Math.max(hw + 1.2, R - 3)); }   // the inside of a hairpin can't fold over
        const x = s.x + s.rx * off * side, z = s.z + s.rz * off * side;
        const info = world.trackInfo(x, z), other = T[info.index];
        if (other) {
          const gap = Math.abs(info.index - i), wrapGap = Math.min(gap, M - gap);
          if (wrapGap > 40 && info.dist < other.w / 2 + 3) { flush(); continue; }
        }
        run.push([x, z]);
      }
      flush();
    }
    // the present: its two side walls, and snow banks curving in from the bank line to its walls at both mouths, so a
    // kart running wide is guided in instead of meeting the box's flat face
    const at = (d, lat) => { const t = this.sampleAt(world, d); return [t.x + t.rx * lat, t.z + t.rz * lat]; };
    const hwAt = (d) => this.sampleAt(world, d).w / 2, wallLat = (d) => hwAt(d) + TUNNEL.inset + TUNNEL.wall / 2;
    const H = 7;
    for (const sd of [-1, 1]) {
      const pts = []; for (let d = TUNNEL.from; d <= TUNNEL.to + 1e-6; d += (TUNNEL.to - TUNNEL.from) / 6) pts.push(at(d, sd * wallLat(d)));
      world.addWall(pts, { height: H, thickness: TUNNEL.wall, style: 'building' });
      for (const [dOut, dIn] of [[TUNNEL.from - TUNNEL.funnel, TUNNEL.from], [TUNNEL.to + TUNNEL.funnel, TUNNEL.to]]) {
        const f = []; for (let k = 0; k <= 6; k++) { const u = k / 6, e = u * u * (3 - 2 * u), d = dOut + (dIn - dOut) * u; f.push(at(d, sd * (hwAt(d) + BANK + (wallLat(d) - hwAt(d) - BANK) * e))); }
        world.addWall(f, { height: 0.75, thickness: 1.0, style: 'snowbank', friction: SNOWBANK_FRICTION, cushion: SNOWBANK_CUSHION });
      }
      // the start banner's candy-cane posts
      const [px, pz] = at(BANNER_POSTS, sd * (hwAt(BANNER_POSTS) + BANK));
      world.addWall([[px - 0.3, pz], [px + 0.3, pz]], { height: 6, thickness: 0.6, style: 'building' });
    }
  },

  spawns(world) {
    const on = (s, lat = 0) => { const t = this.sampleAt(world, s); return { x: t.x + t.rx * lat, z: t.z + t.rz * lat, yaw: Math.atan2(t.tx, t.tz) }; };
    const out = { 'Grid (start/finish)': on(-12, -2) };
    Object.entries(CORNERS).forEach(([name, d]) => { out[name] = on(d - 40); });
    return out;
  },
};
