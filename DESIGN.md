# Paseador — Design Notes

An incremental game about becoming a professional dog walker in Buenos Aires:
start with one dog, end up running an automated dog-walking business.
Target: an affordable premium Steam release with a browser demo.

```
bun install
bun run dev      # http://localhost:5173
bun run test     # Vitest: simulation tests
bun run build    # type-check + production build into dist/
```

URL params: `?dogs=N` sets the starting pack size, `?seed=N` the simulation seed.
Dev only: `?gallery` shows every generated sprite magnified; **F2** toggles the debug panel.

## Status

| Phase | Scope | State |
|---|---|---|
| 1 | Neighbourhood, walker, movement, pixel sprites, dog following, leashes, 1/5/10/20 dogs | **done, play-testing** |
| 2 | Clients, pickups, walk distance, returning dogs, money, feedback, audio | next |
| 3 | Upgrades, economy config + simulator, objectives, collection, save system | |
| 4 | Route recording, employees, automated income, route editing | |
| 5 | Polish, balancing, edge cases, performance, production validation | |

Phase 2 should start only once moving around with the pack feels good. Things to judge
while play-testing: walker speed (`TUNING.walker.speed`), how long the pack trails
(`followPerRank`, `steer`, arrival gain in `sim/dogs.ts`), how often dogs get distracted
(`config/breeds.ts`).

## Game design (summary)

- **Loop:** walk to a house with a waiting dog → it joins automatically → walk it (only real
  distance travelled counts) → bring it home → get paid → buy an upgrade that visibly changes play.
- **Progression arc:** manual work → efficiency → automation (route recording + employees) →
  expansion → optimisation → (later) permanent progression.
- **Signature mechanic (Phase 4):** record a circuit; an employee walks it forever, picking up and
  returning dogs on that circuit only. The plaza gives a walking bonus, so route design matters.
- **Breeds:** Firulais (mixed, balanced), Pancho (dachshund, short walks), Mora (golden, tips),
  Rocco (bulldog, slow, stubborn stops, pays more), Messi (border collie, fast, herds nearby dogs).
  Behaviour stats live in `src/config/breeds.ts`; economy fields there are reserved for Phase 2+.
- **Identity:** a fictional Villa del Parque / Villa Devoto: vainilla baldosas, casas chorizo and PHs,
  edificios with balconies, kiosco, panadería, carnicería, verdulería, brick-dust plaza with a flag
  and a potrero goal, jacarandas dropping petals, black-and-yellow taxis, colectivos, rooftop
  tanques and parrillas, a neighbour sipping mate, "se busca" posters on lamp posts.

## Technical decisions

- **Phaser 3 + TypeScript (strict) + Vite + Bun.** No backend, no external assets.
- **Simulation is independent of rendering** (`src/sim/`, no Phaser imports). `FixedStepper`
  advances it at 60 Hz regardless of frame rate; debug speed multiplies steps. Seeded RNG makes
  runs reproducible and testable.
- **Pixel-perfect rendering:** native low-res canvas with integer zoom (`main.ts`, roughly 270–300
  world pixels tall), `pixelArt: true`, rounded sprite positions. Leashes are rasterised pixel by
  pixel.
- **All art is code:** sprites are string matrices (`src/art/sprites/*`) mapped through a shared
  34-colour palette (`src/art/palette.ts`). `textureFactory.ts` turns them into cached Phaser
  textures with an optional 1px outline. Animation frames are *derived* (leg rows swapped, tail
  pose swapped, eye closed, head lowered), so one matrix per breed drives 8 frames.
  To replace any texture with a PNG, load a spritesheet with the same key in `BootScene.preload`:
  the generated one is skipped.
- **Pixel font** "Baldosa" (`src/art/font.ts`) is also matrices, with á é í ó ú ü ñ ¿ ¡;
  registered as a Phaser bitmap font and reused to paint shop signs.
- **Map as data:** `src/world/villaDelParque.ts` is a character grid plus a building list and a
  prop list. `worldBaker.ts` paints the static map into one texture once at boot. New
  neighbourhoods are new `LocationDef` files.
- **Collision:** tile grid; entities are small boxes that slide along walls, with movement
  sub-stepped so nothing tunnels.
- **Dog following** (`src/sim/dogs.ts`):
  - the walker leaves a breadcrumb trail; each dog targets a point at its own distance along it,
    offset sideways (with a slow sway), so the pack bends around corners instead of cutting through
    buildings;
  - steering with arrival, soft separation between dogs and from the walker's feet, per-breed speed;
  - leash constraint (pull, still colliding with walls);
  - when standing still, dogs mill around the walker instead of queueing (kept out of the spot in
    front of the walker so the walker stays visible);
  - if the target is hidden behind a building, the dog heads for the furthest-forward trail point it
    can see; if it is still unreachable or too far for ~1.6 s, it is rescued next to the walker with a
    dust puff;
  - behaviours: sniff, look around, run ahead, inspect a tree/lamp/bench, stubborn stop (Rocco),
    happy hop; a distracted dog gets yanked back when the leash goes taut;
  - `walked` only accumulates genuine travel alongside a moving walker (no credit for standing
    still, wobbling or being rescued). This is the basis for Phase 2's walk progress.
- **Input:** hold the primary button / finger to walk toward the pointer; WASD and arrows also work.
  HUD buttons set a `uiCapture` flag so clicking them doesn't move the walker.
- **i18n:** `src/i18n/strings.ts`, Spanish (Argentina) by default, English available.
- **Dev tools:** `src/debug/` is only imported behind `import.meta.env.DEV`, so it is excluded from
  production builds. Current panel: pack size, spawn breed, collision and path overlays, sim speed,
  reset, live stats. Money/upgrade/employee/economy controls will be added with those systems.

## Source map

```
src/
  main.ts                 game config, integer zoom, dev panel hook
  art/                    palette, matrix helpers, texture factory, font, sprite matrices
  config/                 tuning (movement/following), breeds (behaviour + future economy)
  sim/                    grid, trail, walker, dogs, world + fixed stepper  (pure TS, tested)
  world/                  location types + Villa del Parque data
  render/                 world baker, dog/walker views, leashes, props, traffic, fx
  scenes/                 Boot (textures), World, Hud
  input/                  pointer/keyboard to MoveInput
  i18n/                   translation dictionary
  debug/                  dev-only panel and sprite gallery
tests/                    Vitest: collision, trail, stepper, 20-dog following scenarios
```

## Deliberately not built yet

Prestige, other neighbourhoods or cities, rarity/legendary dogs, synergies, weather, day/night,
daycare, vehicles for the player, Steam integration, mobile apps, traffic simulation, offline
earnings, procedural maps, monetisation.
