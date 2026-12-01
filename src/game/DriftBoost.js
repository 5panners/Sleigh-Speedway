import { Vec3 } from '../physics/math.js';

/**
 * Drift boost (Sleigh Speedway): hold the drift button (the handbrake: Space / A) while steering at speed and the kart
 * slides into a held, controllable drift; the longer it drifts, the hotter the sparks (blue, then gold); let go and it
 * gets a speed boost. A game layer on top of the physics: the rear tyres' sideways grip is loosened, the steering picks
 * the arc the drift carves (fully into the turn: a 12 m radius; centred: 33 m; countersteering: 90 m) while the front wheels point
 * along the direction of travel by themselves, the slip angle is held by easing the kart's yaw rate (deeper the more you
 * steer in), and the drift keeps most of its entry speed. A slide past ~57 degrees is a spin, which ends the drift with no boost.
 *
 * Jingle level (sticky): a tap starts the drift, and it lasts while the player keeps steering. Sparkle has no drifting.
 * Below drift speed the button is still the handbrake.
 */
export const DRIFT = {
  minSpeed: 6,             // m/s (~22 km/h) to start a drift
  minSteer: 0.25,          // how much steering starts one
  angle: [0.16, 0.40],     // slip angle held (rad): countersteering .. steering fully into the turn (9-23 degrees)
  kick: 0.9,               // rad/s of yaw rate thrown in to start the slide
  rearGrip: 0.55,          // the rear tyres' sideways grip while drifting
  hold: 7,                 // 1/s: how firmly the slip angle is held
  radius: [90, 12],        // m: the arc a drift carves, countersteering .. steering fully into the turn (log scale between)
  carve: 1,                // how much of the gap to that arc is closed each step (the steering steers the drift)
  maxLat: 9.8,             // m/s²: a drift turns no harder than 1 g (the kart grips ~1.15 g), so drifting a corner isn't faster than
                           // driving it: the boost is the reward
  scrub: 8,                // m/s²: how hard a drift sheds speed to make a tighter arc than its speed allows
  keepSpeed: 0.92,         // a drift holds at least this share of its entry speed...
  keepAccel: 3.5,          // ...adding up to this (m/s²) to do it
  tiers: [0.75, 1.7],      // s of drifting for blue sparks, then gold
  boostTime: [0.7, 1.2],   // s of boost for blue, gold
  boostAccel: [5, 7],      // m/s² of boost for blue, gold
  boostTop: 1.2,           // a boost can take the kart this far past its normal top speed
  spin: 1.0,               // rad: past this it's a spin, not a drift
  straighten: 0.35,        // s after a drift for the slide to be wound out
};

const FWD = new Vec3(0, 0, 1), _f = new Vec3();
/** the arc (m) a drift carves for a stick position s (-1 countersteering .. +1 fully into the turn), and back */
export const driftRadius = (s) => DRIFT.radius[1] * (DRIFT.radius[0] / DRIFT.radius[1]) ** ((1 - s) / 2);
export const driftStickFor = (R) => 1 - 2 * Math.log(R / DRIFT.radius[1]) / Math.log(DRIFT.radius[0] / DRIFT.radius[1]);
/**
 * the stick (signed, + right) that drifts a car through point (x, z) ahead: the arc from where it's travelling through
 * that point (pure pursuit), as a stick position. dir = the drift's direction (+1 right). How a player aims a drift; Jingle
 * level and the tests use it to aim at the racing line.
 */
export function aimStick(car, x, z, dir) {
  const vel = car.body.velocity, p = car.body.position, hv = Math.hypot(vel.x, vel.z) || 1;
  const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 1;
  const alpha = Math.atan2((vel.x * dz - vel.z * dx) / hv, (vel.x * dx + vel.z * dz) / hv);   // + = the point is right of travel
  const k = (2 * Math.sin(alpha) / d) * dir;                                                    // + = curving into the drift's turn
  return dir * (k <= 1e-3 ? -1 : clamp(driftStickFor(1 / k), -1, 1));
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class DriftBoost {
  constructor(vehicle) {
    this.car = vehicle;
    const c = vehicle.config, tr = c.transmission, top = tr.gearRatios.at(-1) * tr.finalDrive;
    this.topSpeed = (c.engine.limiterRPM / top) * (2 * Math.PI / 60) * c.wheels.rear.radius;   // flat out in top gear (m/s)
    this.reset();
  }

  /** back to idle, undoing anything a drift changed (call when the kart is moved) */
  reset() {
    if (this.phase === 'drift') this._release();
    this.phase = 'idle'; this.dir = 0; this.charge = 0; this.tier = 0; this.boostT = 0; this.boostTier = 0;
    this.events = []; this._btn = false; this._pressAge = Infinity; this._prev = null; this.beta = 0; this.vEntry = 0; this.t = 0; this._lastA = 0;
  }

  get drifting() { return this.phase === 'drift'; }
  get boosting() { return this.boostT > 0; }

  /**
   * call every physics step, after the player's input is set on the kart and before vehicle.step(dt).
   * button: the drift button is down; steer: the player's steering (-1..1, + right); arcSteer: the stick that picks the
   * drift's arc, if not the player's own (Jingle blends in an aim at the racing line); sticky: Jingle's one-tap drift;
   * enabled: drifting allowed (not on Sparkle, not on the grid). Pushes 'drift', 'tier1', 'tier2', 'boost' and 'spin'
   * to this.events (the caller empties it).
   */
  step(dt, { button = false, steer = 0, arcSteer = steer, sticky = false, enabled = true } = {}) {
    const car = this.car, b = car.body, vel = b.velocity;
    const f = b.localDir(FWD, _f); f.y = 0;
    const fl = Math.hypot(f.x, f.z) || 1; f.x /= fl; f.z /= fl;
    const hv = Math.hypot(vel.x, vel.z);
    this.beta = hv > 1 ? Math.atan2(f.x * vel.z - f.z * vel.x, f.x * vel.x + f.z * vel.z) : 0;   // + = travelling to the right of the nose
    let wPath = 0;                                                         // how fast the direction of travel is turning (+ = right)
    if (this._prev && hv > 1) { const p = this._prev; wPath = Math.atan2(p.x * vel.z - p.z * vel.x, p.x * vel.x + p.z * vel.z) / dt; }
    this._prev = { x: vel.x, z: vel.z };
    const lastA = this._lastA; this._lastA = 0;
    const grounded = car.wheels.filter((w) => w.contact).length >= 2;        // karts lift an inside wheel in corners
    // a press counts for a moment: keyboard steering ramps in, so steer and button pressed together reach the threshold
    // a little after the button, and players press them in either order
    if (button && !this._btn) this._pressAge = 0; else if (button) this._pressAge += dt; else this._pressAge = Infinity;
    this._btn = button;
    const pressed = button && this._pressAge < 0.35;
    const yawTo = (want, rate) => { const now = -b.angularVelocity.y; b.angularVelocity.y = -(now + (want - now) * Math.min(1, rate * dt)); };

    if (this.phase !== 'drift') {
      if (enabled && pressed && grounded && car.forwardSpeed > DRIFT.minSpeed && Math.abs(steer) > DRIFT.minSteer) this._start(steer, hv);
      else if (this.phase === 'straighten') {
        this.t -= dt;
        yawTo(wPath + 8 * this.beta, 12);                                  // wind the slide out: beta -> 0
        if (this.t <= 0 || Math.abs(this.beta) < 0.04) this.phase = 'idle';
      }
    }
    if (this.phase === 'drift') {
      this.t += dt;
      const s = clamp(arcSteer * this.dir, -1, 1);
      const target = -this.dir * (DRIFT.angle[0] + (DRIFT.angle[1] - DRIFT.angle[0]) * (s + 1) / 2);
      // dbeta/dt = wPath - yawRate, so this yaw rate brings beta to the target at DRIFT.hold per second
      // the arc the stick asks for, and the speed that arc can be drifted at (no more than DRIFT.maxLat sideways): a drift
      // into a tight corner scrubs off speed to make it, as a real one does, instead of running wide
      const Rwant = driftRadius(s), vArc = Math.sqrt(DRIFT.maxLat * Rwant);
      if (grounded && hv > vArc) { const k = Math.max(0, 1 - Math.min(DRIFT.scrub, (hv - vArc) / 0.25) * dt / hv); vel.x *= k; vel.z *= k; }
      const hv2 = Math.hypot(vel.x, vel.z);
      if (grounded) {
        // the steering steers the drift: turn the direction of travel towards the arc it asks for...
        // (the travel direction's turn rate last step included this correction: what the tyres alone did is the rest)
        const R = Math.max(Rwant, hv2 * hv2 / DRIFT.maxLat), wCmd = this.dir * hv2 / R, wTyres = wPath - lastA / dt;
        const a = (wCmd - wTyres) * dt * DRIFT.carve, c = Math.cos(a), sn = Math.sin(a);      // + a = turn right
        this._lastA = a;
        const vx = vel.x, vz = vel.z; vel.x = vx * c - vz * sn; vel.z = vx * sn + vz * c;
        // ...and keep the nose tucked in at the slip angle (dbeta/dt = wPath - yawRate, so this brings beta to the target)
        yawTo(wCmd - DRIFT.hold * (target - this.beta), 40);           // firmly: the tyres push back every step
      }
      // the stick only picks the arc: the front wheels point along the direction of travel (a natural countersteer), so
      // they never fight the slide however the stick is held
      car.input.steer = clamp(this.beta / (car.config.steering.maxAngle * Math.PI / 180), -1, 1);
      if (hv2 > 1 && hv2 < Math.min(DRIFT.keepSpeed * this.vEntry, vArc)) { const a = DRIFT.keepAccel * dt / hv2; vel.x += vel.x * a; vel.z += vel.z * a; }
      this.charge += dt * (Math.abs(this.beta) > 0.12 ? 1 : 0.25);
      const tier = this.charge >= DRIFT.tiers[1] ? 2 : this.charge >= DRIFT.tiers[0] ? 1 : 0;
      if (tier > this.tier) { this.tier = tier; this.events.push(`tier${tier}`); }
      const released = sticky ? Math.abs(steer) < 0.15 || steer * this.dir < -0.5 : !button;
      if (Math.abs(this.beta) > DRIFT.spin) this._end(false, 'spin');
      else if (hv < DRIFT.minSpeed * 0.6 || !enabled) this._end(false);
      else if (released && this.t > 0.15) this._end(true);
    }
    if (this.boostT > 0) {
      this.boostT -= dt;
      if (hv < this.topSpeed * DRIFT.boostTop && grounded) { const a = DRIFT.boostAccel[this.boostTier - 1] * dt; vel.x += f.x * a; vel.z += f.z * a; }
    }
  }

  _start(steer, hv) {
    const car = this.car;
    this.phase = 'drift'; this.dir = Math.sign(steer); this.charge = 0; this.tier = 0; this.vEntry = hv; this.t = 0; this._lastA = 0;
    this._pressAge = Infinity;                                             // one press, one drift
    this._assists = { ...car.assists }; this._directSteer = car.directSteer;
    car.directSteer = true;                                                // the drift sets the front wheels' angle itself
    car.assists.stability = false; car.assists.tcs = false;               // they would fight the slide
    car.drifting = true;
    for (const w of car.wheels) if (w.axle === 'rear') w.latGrip = DRIFT.rearGrip;
    car.body.angularVelocity.y -= this.dir * DRIFT.kick;                   // throw it in: + yaw rate (right) is -angularVelocity.y
    this.events.push('drift');
  }

  _release() {
    const car = this.car;
    for (const w of car.wheels) w.latGrip = 1;
    if (this._assists) car.assists = { ...car.assists, stability: this._assists.stability, tcs: this._assists.tcs };
    if (this._directSteer !== undefined) car.directSteer = this._directSteer;
    car.drifting = false;
  }

  _end(ok, why) {
    this._release();
    if (ok && this.tier > 0) { this.boostTier = this.tier; this.boostT = DRIFT.boostTime[this.tier - 1]; this.events.push('boost'); }
    if (why) this.events.push(why);
    this.phase = 'straighten'; this.t = DRIFT.straighten; this.tier = 0; this.charge = 0;
  }
}
