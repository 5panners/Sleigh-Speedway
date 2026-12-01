// Sleigh Speedway's vehicles. Every number is documented in docs/VEHICLE_PROPERTIES.md.
//
// One kart for now: the Elf Kart, written out in full. It began as Vehicle Sim's Rotax Max Senior Kart (itself the KZ
// Shifter Kart's chassis) and was retuned to be forgiving for families:
//  - ~10 hp with a broad, flat band from low revs, on tall single-speed gearing (8.4:1 overall): about 65-70 km/h flat
//    out, so a TV screen stays readable; the clutch bites low (3,500 rpm) so it creeps away gently
//  - an open rear differential instead of a racing kart's solid axle: with the wheel turned a solid axle scrubs so hard
//    that this small engine can't pull away (2 km/h after 3 s at full lock, 20 km/h with the diff), and children start
//    with the wheel turned
//  - wide tyres whose grip falls away gently past the limit, a little more rear grip than front (it pushes wide rather
//    than spins), a lower centre of mass, brakes on both axles, and ABS, traction and stability control on
// The Family Assist layer (src/game/FamilyAssist.js) adds the Helper Elf levels on top.
// New vehicles: deepMerge(ELF_KART, { ...what differs }) and push it onto PRESETS.

export function deepMerge(base, over) {
  if (over === undefined) return structuredClone(base);
  if (Array.isArray(over) || typeof over !== 'object' || over === null) return structuredClone(over);
  const out = structuredClone(base ?? {});
  for (const k of Object.keys(over)) out[k] = deepMerge(base?.[k], over[k]);
  return out;
}

export const ELF_KART = {
  name: 'Elf Kart',
  description: 'Sleigh Speedway family kart: about 70 km/h flat out, automatic, a differential so it pulls away even with the wheel turned, forgiving tyres that slide gently and recover, brakes front and rear, ABS, traction and stability control on. Pick a Helper Elf level (Y) for steering and speed help.',
  color: 0x2e7d32,
  style: 'kart',
  body: {
    mass: 150,
    cgHeight: 0.21,
    weightDistFront: 0.36,
    groundClearance: 0.03,
    dimensions: { width: 1.4, height: 0.95, length: 1.85 },
    inertiaScale: { x: 0.6, y: 0.6, z: 0.7 },
    bodyFriction: 0.4,
  },
  geometry: { wheelbase: 1.04, trackFront: 1.15, trackRear: 1.4 },
  suspension: {
    front: {
      springRate: 60000,
      bumpDamping: 900,
      reboundDamping: 1200,
      fastBumpThreshold: 0.1,
      fastBumpFactor: 0.5,
      restLength: 0.03,
      travel: 0.02,
      bumpStopRate: 250000,
      rideHeightOffset: 0,
      antiRollBar: 9000,
      camber: -0.5,
      camberGain: 0,
      toe: 0,
      caster: 14,
      rollCenterHeight: 0.05,
      steerJacking: 0.04,
    },
    rear: {
      springRate: 55000,
      bumpDamping: 900,
      reboundDamping: 1200,
      fastBumpThreshold: 0.1,
      fastBumpFactor: 0.5,
      restLength: 0.03,
      travel: 0.02,
      bumpStopRate: 250000,
      rideHeightOffset: 0,
      antiRollBar: 6000,
      camber: 0,
      camberGain: 0,
      toe: 0,
      caster: 6,
      rollCenterHeight: 0.07,
    },
    antiDive: 0,
    antiSquat: 0,
  },
  wheels: { front: { radius: 0.14, width: 0.12, inertia: 0.03 }, rear: { radius: 0.143, width: 0.18, inertia: 0.05 } },
  tires: {
    front: {
      peakFrictionX: 1.5,
      peakFrictionY: 1.55,
      peakSlipRatio: 0.09,
      peakSlipAngle: 7,
      shapeX: { C: 1.6, E: 0.2 },
      shapeY: { C: 1.2, E: 0.3 },
      loadSensitivity: 0.12,
      nominalLoad: 400,
      relaxationLengthX: 0.1,
      relaxationLengthY: 0.15,
      rollingResistance: 0.012,
      camberStiffness: 0.6,
      optimalTemp: 60,
      tempWindow: 25,
      heatRate: 6,
      coolRate: 0.03,
    },
    rear: {
      peakFrictionX: 1.5,
      peakFrictionY: 1.7,
      peakSlipRatio: 0.09,
      peakSlipAngle: 7,
      shapeX: { C: 1.6, E: 0.2 },
      shapeY: { C: 1.2, E: 0.35 },
      loadSensitivity: 0.12,
      nominalLoad: 450,
      relaxationLengthX: 0.1,
      relaxationLengthY: 0.15,
      rollingResistance: 0.012,
      camberStiffness: 0.6,
      optimalTemp: 60,
      tempWindow: 25,
      heatRate: 6,
      coolRate: 0.03,
    },
  },
  engine: {
    torqueCurve: [[2000, 6], [3500, 8.5], [5000, 9.5], [6500, 10], [8000, 10], [9500, 9.2], [10500, 7.5], [11000, 5]],
    idleRPM: 2000,
    redlineRPM: 10500,
    limiterRPM: 11000,
    limiterCutTime: 0.05,
    inertia: 0.012,
    engineBrakingTorque: 3,
    throttleResponse: 10,
    turbo: { maxBoost: 0, spoolRate: 3 },
    cylinders: 1,
  },
  transmission: {
    gearRatios: [1],
    reverseRatio: -1,
    finalDrive: 8.4,
    shiftTime: 0.04,
    clutchMaxTorque: 60,
    efficiency: 0.94,
    autoShiftUpRPM: 11000,
    autoShiftDownRPM: 2500,
    clutchEngageRPM: 3500,
    clutchFullRPM: 5500,
  },
  drivetrain: {
    layout: 'RWD',
    centerSplitFront: 0.4,
    frontDiff: { type: 'open', preload: 0, powerLock: 0, coastLock: 0 },
    rearDiff: { type: 'open', preload: 0, powerLock: 0, coastLock: 0 },
    centerDiff: { type: 'lsd', preload: 100, powerLock: 0.5, coastLock: 0.3 },
  },
  brakes: { maxTorque: 360, bias: 0.4, handbrakeTorque: 200 },
  steering: { maxAngle: 26, ackermann: 1, steerSpeed: 4.5, speedSensitivity: 0.9, countersteerAssist: 0.5 },
  aero: { dragCoefficient: 0.7, frontalArea: 0.55, liftCoefFront: 0, liftCoefRear: 0, angularDrag: 0.3, airDensity: 1.225 },
  assists: { abs: true, tcs: true, stability: true, autoGearbox: true, autoClutch: true },
  accent: 0xd32f2f,
  view: { hood: [0.62, -0.12] },
};

export const PRESETS = [ELF_KART];
