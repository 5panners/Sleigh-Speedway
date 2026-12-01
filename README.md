# Sleigh Speedway

A magical family Christmas kart racer: the whole family, from a 4-year-old to a grandparent, races on one screen, and everyone finishes smiling. Spec: [Sleigh Speedway — Family Christmas Kart Racer Spec](https://claude.ai/artifact/7mJn34RjjeSBgYg74abXKh).

It runs on a **copy** of the Vehicle Sim engine (physics, tracks, rendering, input, bots, online races), taken from Vehicle Sim build 96 (commit `b3d3d6c`, 1 December 2026). The copy belongs to this game now: change it freely. Fixes made later in Vehicle Sim have to be copied across by hand. Vehicle Sim's own README is kept at [docs/VEHICLE_SIM_README.md](docs/VEHICLE_SIM_README.md) as the engine reference.

## Run it

```bash
npm start
```

Then open http://localhost:8090. It uses port 8090, not Vehicle Sim's 8080, because saved settings are kept per browser address: on different ports, the two games don't overwrite each other's controls, car and helper level.

## What's in so far

- **Elf Kart** (`src/vehicles/presets.js`): a forgiving family kart. About 65 km/h flat out, automatic, with an open rear differential so it pulls away even with the wheel turned. Its tyres slide gently and recover, and ABS, traction and stability control are on. It's the default car, and the Apex Ring is the default track.
- **Family Assist** (`src/game/FamilyAssist.js`): per-player driving help. A hidden bot drives the player's kart in the background and its driving is blended with the player's. Pick a **Helper Elf** level with **Y** (Shift+Y goes back) or in the Vehicle menu (Esc):

| Level | Who it's for | What it does |
|---|---|---|
| Sparkle | Ages 3–6, first race | The kart drives itself; left/right picks a lane up to 2 m either side of the racing line |
| Jingle | Ages 6–9, casual | Steering pulls to the racing line; the kart does the pedals (your brake always wins) |
| Holly | Regular players | You drive; ABS, traction and stability control on |
| Frost | Racing fans | No help: the raw kart (the default) |

  At Jingle and Sparkle, the Helper Elf also catches slides, straightens the wheels in the air and takes the wheel over jumps and sharp crests (found from the ground shape, on any track). A **Rescue Reindeer** puts a stuck kart back on the track.

The rest of the spec (gifts, split-screen, characters, festive tracks, presentation) isn't built yet.

## Tests

```bash
npm run test:assist
```

```bash
npm run test:physics
```

```bash
npm run test:walls
```

`test:assist` drives the Elf Kart round a circuit (Apex Ring by default; `node tools/assist-test.js city` for others) with no input, full left, full right and a weaving stick, at Sparkle and Jingle. Each run must finish with no rescues and no spins, and Sparkle must stay on the asphalt.

## Controls

The same as Vehicle Sim (see [docs/VEHICLE_SIM_README.md](docs/VEHICLE_SIM_README.md#controls)), plus **Y** for the Helper Elf level.
