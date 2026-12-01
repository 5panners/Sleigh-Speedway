# Sleigh Speedway

A magical family Christmas kart racer: the whole family, from a 4-year-old to a grandparent, races on one screen, and everyone finishes smiling. Spec: [Sleigh Speedway — Family Christmas Kart Racer Spec](https://claude.ai/artifact/7mJn34RjjeSBgYg74abXKh).

It's Christmas-only: one festive track and one family kart so far, with more of each to come. It runs on a **copy** of the Vehicle Sim engine (physics, rendering, input, bots, online races), taken from Vehicle Sim build 96 (commit `b3d3d6c`, 1 December 2026), with Vehicle Sim's other tracks and cars removed. The copy belongs to this game now: change it freely. Fixes made later in Vehicle Sim have to be copied across by hand. Vehicle Sim's own README is kept at [docs/VEHICLE_SIM_README.md](docs/VEHICLE_SIM_README.md) as the engine reference; the tracks and cars it describes aren't in this game.

## Run it

```bash
npm start
```

Then open http://localhost:8090. It uses port 8090, not Vehicle Sim's 8080, because saved settings are kept per browser address: on different ports, the two games don't overwrite each other's controls, car and helper level.

## The track: Candy Cane Lane

A snowy village street at dusk (`src/world/maps/candy.js`, scenery in `src/render/scenery/candy.js`): 723 m, clockwise, eight corners, 12 m wide. The layout is Vehicle Sim's Apex Ring kart circuit.

- Cottages with snowy roofs, glowing windows, wreaths and fairy lights; candy-cane posts and red-and-white candy-cane kerbs; carol singers; snowmen; a snowy pine forest; falling snow.
- A giant wrapped present to drive through on the start straight, and a CANDY CANE LANE banner over the road before the start.
- The town Christmas tree on the infield, with a gold star, spiralling lights and presents underneath.
- **The northern lights**: green and violet curtains across the sky, brightening as it gets dark (`skyMaterial` in `src/render/Nature.js`; a map turns them on with `aurora: 1`). The race starts at dusk (17:24).
- **Soft snow banks** instead of tyre walls, with cleared tarmac up to them. The outer 40 cm of each bank is a cushion: a kart sinks into the snow, is eased back out and turned to run along the bank, throwing up snow (`SOFT` in `src/physics/Vehicle.js`, a wall's `cushion` option). Against the same bank made hard, the worst jolt drops from 8–425 g to 2–54 g and glancing hits keep 90–95% of their speed. Banks curve in at both ends of the present to funnel wide karts through it.

## The kart and the help

- **Elf Kart** (`src/vehicles/presets.js`): a forgiving family kart. About 65 km/h flat out, automatic, with an open rear differential so it pulls away even with the wheel turned. Its tyres slide gently and recover, and ABS, traction and stability control are on.
- **Family Assist** (`src/game/FamilyAssist.js`): per-player driving help. A hidden bot drives the player's kart in the background and its driving is blended with the player's. Pick a **Helper Elf** level with **Y** (Shift+Y goes back) or in the Vehicle menu (Esc):

| Level | Who it's for | What it does |
|---|---|---|
| Sparkle | Ages 3–6, first race | The kart drives itself; left/right picks a lane up to 2 m either side of the racing line |
| Jingle | Ages 6–9, casual | Steering pulls to the racing line; the kart does the pedals (your brake always wins) |
| Holly | Regular players | You drive; ABS, traction and stability control on |
| Frost | Racing fans | No help: the raw kart (the default) |

  At Jingle and Sparkle, the Helper Elf also catches slides, straightens the wheels in the air and takes the wheel over jumps and sharp crests (found from the ground shape, on any track). A **Rescue Reindeer** puts a stuck kart back on the track.

- **Drift boost** (`src/game/DriftBoost.js`): hold the drift button (**Space** / **A**) while steering at over ~22 km/h and the kart slides into a held drift. The stick picks the arc (fully into the turn: 12 m; centred: 33 m; countersteering: 90 m) and the front wheels countersteer by themselves. Sparks charge white, then blue (0.75 s), then gold (1.7 s); let go for a boost (blue: 0.7 s, gold: 1.2 s, up to 20% past top speed), with a chime and a whoosh. A drift turns no harder than 1 g and scrubs speed for a tight arc, so the boost is the reward, not the drift itself. **Jingle**: one tap starts a drift that lasts while you steer, and the Helper Elf aims it at the racing line with you. **Sparkle**: no drifting. Below drift speed the button is still the handbrake.

The rest of the spec (gifts, split-screen, characters, more tracks, presentation) isn't built yet. The bots don't drift, so a player who drifts well gains on them; the spec's kind rubber-banding will have to allow for it.

## Tests

```bash
npm run test:assist
```

```bash
npm run test:candy
```

```bash
npm run test:snowbanks
```

```bash
npm run test:drift
```

```bash
npm run test:physics
```

```bash
npm run test:walls
```

- `test:assist` drives the Elf Kart round Candy Cane Lane with no input, full left, full right and a weaving stick, at Sparkle and Jingle. Each run must finish with no rescues and no spins, and Sparkle must stay on the asphalt.
- `test:candy` drives flat out with no steering at all from right across the road and its margins into the giant present: every run must come out the far side still moving.
- `test:snowbanks` drives into a snow bank at 8° to 90° and compares it with the same bank made hard: never through to the hard core, always gentler, glancing hits keep their speed.
- `test:drift` laps with a driver who drifts every corner (aiming at the racing line) against one who doesn't, and with a Jingle child who taps drift into corners with a wobbly stick: no spins, no resets, no walls, and the boosts must pay off.
- `test:physics` runs acceleration, braking and cornering checks, then 60 s of fast bot laps of Candy Cane Lane (no resets, no rolling).
- `test:walls` crashes the Elf Kart into a wall head-on, at glancing angles and sideways.

## Controls

The same as Vehicle Sim (see [docs/VEHICLE_SIM_README.md](docs/VEHICLE_SIM_README.md#controls)), plus **Y** for the Helper Elf level. The handbrake button (**Space** / **A**) is the drift button at speed.
