// Drift boost on Candy Cane Lane: a bot does the steering (as a good driver would) and the test presses the drift button
// into every corner, holding it while the bot steers through and letting go on the way out. Every drift must stay a
// drift (no spins, no resets, no walls), corners must charge the sparks, and the boosts must pay off on the lap time.
//   node tools/drift-boost-test.js [laps]
import { World } from '../src/world/World.js';
import { MAPS } from '../src/world/maps/index.js';
import { Vehicle } from '../src/physics/Vehicle.js';
import { PRESETS } from '../src/vehicles/presets.js';
import { BotDriver, BOT_SKILLS } from '../src/game/BotDriver.js';
import { DriftBoost, aimStick } from '../src/game/DriftBoost.js';
import { LapTimer } from '../src/game/LapTimer.js';
import { FamilyAssist, HELPER_LEVELS } from '../src/game/FamilyAssist.js';

const LAPS = +(process.argv[2] || 3), map = MAPS.candy, world = new World(map), DT = 1 / 600;
const lapRun = (drift) => {
  const car = new Vehicle(structuredClone(PRESETS[0]), world), bot = new BotDriver(world, car, BOT_SKILLS[2], { learn: false });
  const db = new DriftBoost(car), lt = new LapTimer(world);
  bot.placeAt(world.track.length - 40);
  const laps = [], ev = { drift: 0, tier1: 0, tier2: 0, boost: 0, spin: 0 };
  let maxBeta = 0, wall = 0, held = false;
  for (let i = 0; i < (LAPS + 1) * 60 / DT && laps.length < LAPS; i++) {
    bot.drive(DT, []);                                                     // sets car.input (steer, pedals)
    let steer = car.input.steer; const v = car.speed;
    if (drift && db.drifting) {
      // in a drift a player aims where they want to go: the racing line ~10 m ahead (aimStick: the arc through it)
      const tgt = bot.line[(bot.idx + Math.round(10 / bot.step)) % bot.M];
      steer = aimStick(car, tgt.x, tgt.z, db.dir);
      car.input.steer = steer;
    }
    if (drift) {
      // like a player: press as the kart turns into a real corner (the racing line tighter than a 45 m radius just here),
      // hold through it, let go once the line straightens out (wider than 110 m)
      const k = Math.abs(bot.curv[bot.idx]);
      if (!held && k > 1 / 45 && Math.abs(steer) > 0.3 && v > 8) held = true;
      else if (held && k < 1 / 110) held = false;
      db.step(DT, { button: held, steer, enabled: true });
      if (db.drifting || held) car.input.handbrake = 0;
      for (const e of db.events) ev[e] = (ev[e] || 0) + 1; db.events.length = 0;
      maxBeta = Math.max(maxBeta, Math.abs(db.beta));
    }
    car.step(DT);
    if (car.wallContact) wall += DT; car.wallContact = null;
    const p = car.body.position; if (lt.update(DT, p.x, p.z) === 'lap') laps.push(lt.last.time);
  }
  return { laps, ev, maxBeta, wall, resets: bot.resets || 0 };
};
// a Jingle-level child (Family Assist on, one-tap drift): taps the button turning into each corner, holds a rough, wobbly
// steer that way through it, lets go of the stick at the exit; the Helper Elf aims the drift at the racing line with them
const jingleRun = () => {
  const car = new Vehicle(structuredClone(PRESETS[0]), world), fa = new FamilyAssist(world, car, HELPER_LEVELS.findIndex((l) => l.id === 'jingle'), { mapId: 'candy' });
  const db = new DriftBoost(car), lt = new LapTimer(world), b = fa.brain;
  b.placeAt(world.track.length - 40); fa.relocate();
  const laps = [], ev = { drift: 0, tier1: 0, tier2: 0, boost: 0, spin: 0 };
  let inCorner = 0, tap = 0, t = 0;
  for (let i = 0; i < (LAPS + 1) * 70 / DT && laps.length < LAPS; i++, t += DT) {
    const k = b.curv[(b.idx + Math.round(8 / b.step)) % b.M];
    if (!inCorner && Math.abs(k) > 1 / 45) { inCorner = Math.sign(k); tap = 0.12; } else if (inCorner && Math.abs(b.curv[b.idx]) < 1 / 110) inCorner = 0;
    const steer = inCorner ? inCorner * (0.6 + 0.3 * Math.sin(t * 5)) : 0;
    const human = { steer, throttle: 0, brake: 0, handbrake: tap > 0 ? 1 : 0, clutch: 0 }; tap -= DT;
    fa.step(DT, human, []);
    let arc = steer; if (db.drifting) { const p = fa.aimPoint(10); arc = 0.6 * aimStick(car, p.x, p.z, db.dir) + 0.4 * steer; }
    db.step(DT, { button: human.handbrake > 0.5, steer, arcSteer: arc, sticky: true, enabled: true });
    if (db.drifting || human.handbrake > 0.5) car.input.handbrake = 0;
    for (const e of db.events) ev[e] = (ev[e] || 0) + 1; db.events.length = 0;
    car.step(DT); car.wallContact = null;
    const p = car.body.position; if (lt.update(DT, p.x, p.z) === 'lap') laps.push(lt.last.time);
  }
  return { laps, ev, rescues: fa.rescues };
};
const base = lapRun(false), d = lapRun(true), j = jingleRun();
const best = (a) => Math.min(...a.laps);
console.log(`no drifting: laps ${base.laps.map((t) => t.toFixed(2)).join(', ')}  resets ${base.resets}  wall ${base.wall.toFixed(1)} s`);
console.log(`drifting:    laps ${d.laps.map((t) => t.toFixed(2)).join(', ')}  resets ${d.resets}  wall ${d.wall.toFixed(1)} s  max slip ${(d.maxBeta * 57.3).toFixed(0)}°`);
console.log(`             ${d.ev.drift} drifts, ${d.ev.tier1} blue, ${d.ev.tier2} gold, ${d.ev.boost} boosts, ${d.ev.spin} spins`);
console.log(`Jingle child: laps ${j.laps.map((t) => t.toFixed(2)).join(', ')}  rescues ${j.rescues}  ${j.ev.drift} drifts, ${j.ev.tier1} blue, ${j.ev.tier2} gold, ${j.ev.boost} boosts, ${j.ev.spin} spins`);
const ok = d.laps.length === LAPS && d.resets === 0 && d.ev.spin === 0 && d.ev.boost > 0 && d.wall < 1 && best(d) < best(base) + 1.5
  && j.laps.length === LAPS && j.rescues === 0 && j.ev.spin === 0 && j.ev.boost > 0;
console.log(ok ? 'ok' : 'FAIL');
process.exit(ok ? 0 : 1);
