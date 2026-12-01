// Candy Cane Lane's giant present: a kart driving flat out with no steering at all (a child holding the stick straight)
// from anywhere across the road's right or left margin must be funnelled through the present by the snow banks, not
// stopped against its walls. Each run starts 40 m before the present and must come out the far side still moving.
//   node tools/candy-test.js
import { World } from '../src/world/World.js';
import { MAPS } from '../src/world/maps/index.js';
import { Vehicle } from '../src/physics/Vehicle.js';
import { PRESETS } from '../src/vehicles/presets.js';
import { Vec3 } from '../src/physics/math.js';
import { TUNNEL } from '../src/world/maps/candy.js';

const map = MAPS.candy, world = new World(map), DT = 1 / 600, T = world.track, M = T.length;
const cfg = PRESETS.find((p) => p.name === 'Elf Kart');
const near = (p) => { let bi = 0, bd = Infinity; for (let i = 0; i < M; i++) { const d = (T[i].x - p.x) ** 2 + (T[i].z - p.z) ** 2; if (d < bd) { bd = d; bi = i; } } return map.dist(world, T[bi]); };
let fail = false;
for (const lat of [0, 3, 7, 7.8, 8.4, -3, -7, -7.8, -8.4]) {
  const t = map.sampleAt(world, 10), x = t.x + t.rx * lat, z = t.z + t.rz * lat;
  const car = new Vehicle(structuredClone(cfg), world);
  car.reset(new Vec3(x, world.heightAt(x, z) + 0.4, z), Math.atan2(t.tx, t.tz));
  let wall = 0, slowest = Infinity, through = false;
  for (let i = 0; i < 9 / DT && !through; i++) {
    car.setInput({ throttle: 1, steer: 0 }); car.step(DT);
    if (car.wallContact) wall += DT; car.wallContact = null;
    const d = near(car.body.position);
    if (i * DT > 3) slowest = Math.min(slowest, car.speed * 3.6);
    if (d > TUNNEL.to + 3 && d < TUNNEL.to + 40) through = true;
  }
  const ok = through && slowest > 10;
  if (!ok) fail = true;
  console.log(`start ${String(lat).padStart(4)} m across: ${through ? 'through the present' : 'did NOT get through'}, slowest ${slowest.toFixed(0)} km/h after pulling away, wall contact ${wall.toFixed(2)} s  ${ok ? 'ok' : 'FAIL'}`);
}
process.exit(fail ? 1 : 0);
