// Headless physics regression: drives each preset through launch, braking and cornering.
import { World } from '../src/world/World.js';
import { Vehicle } from '../src/physics/Vehicle.js';
import { Vec3 } from '../src/physics/math.js';
import { PRESETS } from '../src/vehicles/presets.js';
import { BotDriver, BOT_SKILLS } from '../src/game/BotDriver.js';

import { SURFACES } from '../src/world/Surfaces.js';
// Infinite flat asphalt isolates vehicle behaviour from the terrain.
const flatWorld = { sample(x, z, out) { out.height = 0; out.normal.set(0, 1, 0); out.surface = SURFACES[0]; return out; }, heightAt: () => 0 };
const t0 = Date.now();
const realWorld = new World();
console.log(`world built in ${Date.now() - t0} ms, track ${realWorld.trackLength} m`);
const world = flatWorld;
const DT = 1 / 600;
const kmh = (v) => (v * 3.6).toFixed(1);

for (const cfg of PRESETS.filter((p) => !process.argv[2] || p.name === process.argv[2])) {
  const car = new Vehicle(cfg, world);
  const sp = { x: -60, z: 0 };
  car.reset(new Vec3(sp.x, world.heightAt(sp.x, sp.z) + cfg.body.cgHeight + 0.05, sp.z), Math.PI / 2);
  const run = (secs, input, every = 0, label = '') => {
    car.setInput(input);
    for (let i = 0; i < secs / DT; i++) {
      car.step(DT);
      if (every && i % Math.round(every / DT) === 0) {
        const w = car.wheels;
        console.log(`  ${label} t=${(i * DT).toFixed(1)} v=${kmh(car.speed)} rpm=${car.rpm.toFixed(0)} g=${car.gear} clutch=${car.drivetrain.clutch.toFixed(2)} Fz=${w.map((x) => x.Fz.toFixed(0)).join('/')} y=${car.body.position.y.toFixed(3)}`);
      }
      if (!Number.isFinite(car.body.position.x)) { console.log('  NaN!'); process.exit(1); }
    }
  };
  console.log(`\n== ${cfg.name}`);
  run(1.5, { throttle: 0, brake: 0, steer: 0 }, 0.5, 'settle');
  let tt = 0; car.setInput({ throttle: 1 });
  while (car.speed < 100 / 3.6 && tt < 20) { car.step(DT); tt += DT; }
  console.log(`  0-100 km/h: ${tt.toFixed(2)} s (gear ${car.gear}, rpm ${car.rpm.toFixed(0)})`);
  run(3, { throttle: 1 }, 1, 'accel');
  const v0 = car.speed; let d = 0; const ps = car.body.position.clone();
  car.setInput({ throttle: 0, brake: 1 });
  let bt = 0; while (car.speed > 0.5 && bt < 15) { car.step(DT); bt += DT; }
  d = Math.hypot(car.body.position.x - ps.x, car.body.position.z - ps.z);
  console.log(`  braking ${kmh(v0)}->0 in ${bt.toFixed(2)} s, ${d.toFixed(1)} m (${(v0 * v0 / (2 * d) / 9.81).toFixed(2)} g)`);
  // steady-state cornering on the pad
  car.reset(new Vec3(-60, cfg.body.cgHeight + 0.05, 0), Math.PI / 2);
  run(1, {});
  run(6, { throttle: 0.6, brake: 0, steer: 0 });
  run(4, { throttle: 0.35, steer: 0.5 }, 1, 'corner');
  console.log(`  latG=${car.telemetry.gLat.toFixed(2)} yaw=${car.telemetry.yawRate.toFixed(2)} slip=${(car.telemetry.slipAngle * 57.3).toFixed(1)}deg pos=(${car.body.position.x.toFixed(0)},${car.body.position.z.toFixed(0)})`);
  // stability smoke test on the real circuit: a fast bot (Alien skill) lapping Candy Cane Lane for 60 s, kerbs, crests
  // and all; it must stay upright, finite and never need resetting
  const car2 = new Vehicle(structuredClone(cfg), realWorld), bot = new BotDriver(realWorld, car2, BOT_SKILLS[BOT_SKILLS.length - 1], { learn: false });
  bot.placeAt(realWorld.track.length - 40);
  let maxY = -Infinity, airborne = 0, minUp = 1;
  for (let i = 0; i < 60 / DT; i++) {
    bot.drive(DT, []); car2.step(DT);
    if (!Number.isFinite(car2.body.position.y)) { console.log('  NaN on the circuit!'); process.exit(1); }
    maxY = Math.max(maxY, car2.body.position.y);
    if (car2.wheels.every((w) => !w.contact)) airborne += DT;
    minUp = Math.min(minUp, car2.body.localDir(new Vec3(0, 1, 0), new Vec3()).y);
  }
  console.log(`  60 s on ${realWorld.map.name}: v=${kmh(car2.speed)} maxY=${maxY.toFixed(1)} air=${airborne.toFixed(2)}s lowest upright=${minUp.toFixed(2)} resets=${bot.resets || 0}`);
  if ((bot.resets || 0) > 0 || minUp < 0.5) { console.log('  FAIL: the bot needed resetting or nearly rolled'); process.exit(1); }
}
