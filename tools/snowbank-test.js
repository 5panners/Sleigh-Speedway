// Candy Cane Lane's snow banks are soft: a kart that runs into one sinks into the snow and is eased back out, keeping
// its speed on a glancing hit, instead of bouncing off a hard wall. Each run drives the Elf Kart into the straight bank
// beside the start straight at a set speed and angle (no steering, throttle held), and compares the soft bank with the
// same bank made hard.
//   node tools/snowbank-test.js
import { World } from '../src/world/World.js';
import { MAPS } from '../src/world/maps/index.js';
import { Vehicle } from '../src/physics/Vehicle.js';
import { PRESETS } from '../src/vehicles/presets.js';
import { Vec3 } from '../src/physics/math.js';
import { BANK } from '../src/world/maps/candy.js';

const map = MAPS.candy, world = new World(map), DT = 1 / 600, G = 9.81;
const banks = world.walls.filter((w) => w.style === 'snowbank'), soft = banks[0].cushion;
const cfg = PRESETS.find((p) => p.name === 'Elf Kart');
const run = (kmh, deg, cushion) => {
  for (const w of banks) w.cushion = cushion;
  // just after the start line: clear of the start gantry (0 m), the banner posts (-24 m) and the present's funnels (36 m on)
  const t = map.sampleAt(world, 6), side = 1, lat = t.w / 2 + BANK - 3.2;           // start 3.2 m short of the bank's centre line
  const x = t.x + t.rx * lat * side, z = t.z + t.rz * lat * side;
  const yaw = Math.atan2(t.tx, t.tz) - side * deg * Math.PI / 180;                 // turned towards the bank (right = -yaw)
  const car = new Vehicle(structuredClone(cfg), world);
  car.reset(new Vec3(x, world.heightAt(x, z) + cfg.body.cgHeight + 0.02, z), yaw);
  const v0 = kmh / 3.6, f = car.body.localDir(new Vec3(0, 0, 1), new Vec3());
  car.body.velocity.set(f.x * v0, 0, f.z * v0); for (const w of car.wheels) w.omega = v0 / w.radius;
  let peak = 0, prev = car.speed, core = false, depth = 0, minV = Infinity, touched = false, up = 1, vIn = 0;
  for (let i = 0; i < 1.6 / DT; i++) {
    car.setInput({ throttle: 1, steer: 0 }); car.step(DT);
    const wc = car.wallContact; car.wallContact = null;
    if (wc && !touched) vIn = car.speed;
    if (wc) { touched = true; if (wc.snow) depth = Math.max(depth, wc.depth); else core = true; }
    if (touched) { peak = Math.max(peak, (prev - car.speed) / DT / G); minV = Math.min(minV, car.speed); }
    prev = car.speed; up = Math.min(up, car.body.localDir(new Vec3(0, 1, 0), new Vec3()).y);
  }
  return { peak, vIn: vIn * 3.6, minV: minV * 3.6, end: car.speed * 3.6, core, depth, up, touched };
};
let fail = false;
console.log(`soft snow banks (cushion ${soft} m) vs the same banks made hard`);
for (const [kmh, deg] of [[60, 8], [60, 15], [60, 30], [40, 45], [60, 90], [30, 90]]) {
  const s = run(kmh, deg, soft), h = run(kmh, deg, 0);
  // never through to the hard core, always gentler than the hard bank, never rolled; glancing hits keep most of their speed
  const keep = deg <= 15 ? 0.85 : deg <= 30 ? 0.6 : 0;
  const ok = s.touched && s.up > 0.5 && !s.core && s.peak < h.peak && s.minV >= s.vIn * keep;
  if (!ok) fail = true;
  console.log(`${String(kmh).padStart(3)} km/h at ${String(deg).padStart(2)}°: soft peak ${s.peak.toFixed(1)} g, ${s.vIn.toFixed(0)} → lowest ${s.minV.toFixed(0)} km/h, after 1.6 s ${s.end.toFixed(0)} km/h, sank ${(s.depth * 100).toFixed(0)} cm${s.core ? ', hit the core' : ''}  |  hard peak ${h.peak.toFixed(1)} g, lowest ${h.minV.toFixed(0)} km/h  ${ok ? 'ok' : 'FAIL'}`);
}
for (const w of banks) w.cushion = soft;
process.exit(fail ? 1 : 0);
