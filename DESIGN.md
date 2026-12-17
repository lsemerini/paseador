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

URL params: `?dogs=N` opens the **sandbox** with N test dogs (they don't use capacity and never
finish a walk; keys 1–4 switch 1/5/10/20), `?seed=N` sets the simulation seed.
Dev only: `?gallery` shows every generated sprite magnified; **F2** toggles the debug panel.

## Status

| Phase | Scope | State |
|---|---|---|
| 1 | Neighbourhood, walker, movement, pixel sprites, dog following, leashes, 1/5/10/20 dogs | done |
| 1.5 | Walk feel: personalities, pack readability, ¡Vamos!, leash tug, pigeons, shadows, sidewalk variety | done |
| 2 | Clients, pickups, walk distance, returning dogs, money, feedback, audio | done |
| 3 | Upgrades, economy config + simulator, objectives, collection, save system | done (POC) |
| 4 | Route recording, employees, automated income, route editing | done (POC) |
| 5 | Polish, balancing, edge cases, performance, production validation | done (POC) |
| E1–E5 | Economy plan: 5 stages, La cuadra, Palermo + colectivo, Agencia, 2-hour tune | done, **play-testing** |

Walk-feel target (signed off): walking ten dogs is fun for five minutes with no progression.
Target feel by pack size: 1 relaxing · 3 pleasant · 5 occasional distractions · 10 needs attention ·
20 controlled chaos · 40 stress test. `bun run report:pack` measures it headlessly (pace vs. solo,
leash-taut %, distraction events/min, overlap, spacing, rescues) over several seeds; tuning knobs are
`TUNING.dog` (spacing, formation, think timing), `TUNING.tug`, `TUNING.call` and the temperaments in
`config/breeds.ts`. Debug panel → **labels** shows each dog's dominant trait and current behaviour.

## Game design (summary)

- **Loop:** walk to a house with a waiting dog → it joins automatically → walk it (only real
  distance travelled counts) → bring it home → get paid → buy an upgrade that visibly changes play.
- **Progression arc:** manual work → efficiency → automation (route recording + employees) →
  expansion → optimisation → (later) permanent progression.
- **Signature mechanic (Phase 4):** record a circuit; an employee walks it forever, picking up and
  returning dogs on that circuit only. The plaza gives a walking bonus, so route design matters.
- **Breeds:** 31 breeds, and dogs are called by their breed (no personal names, to avoid regional
  stereotypes). Villa gets everyday dogs (Mestizo, Salchicha, Labrador, Beagle, Pug...), Palermo the
  fancy ones (Golden, Shiba, Samoyedo, Bulldog francés...), Nordelta the big ones (Boyero, Dogo,
  Husky, Dálmata, Pastor alemán...), and each country its own (Cimarrón, Terrier chileno, Terrier
  brasileño, Sin pelo del Perú, Dogo and Perro pila). Stats in config/breeds.ts: the Galgo is
  fastest, the Bulldog francés slow and pays more, the Golden tips, the Border Collie herds.
  Behaviour stats live in `src/config/breeds.ts`; economy fields there are reserved for Phase 2+.
- **Identity:** a fictional Villa del Parque / Villa Devoto: vainilla baldosas, casas chorizo and PHs,
  edificios with balconies, kiosco, panadería, carnicería, verdulería, brick-dust plaza with a flag
  and a potrero goal, jacarandas dropping petals, black-and-yellow taxis, colectivos, rooftop
  tanques and parrillas, a neighbour sipping mate, "se busca" posters on lamp posts.

## Core loop (Phase 2)

- **Clients** (`sim/clients.ts`): one per residential door (casa / PH / edificio), ordered by
  distance from the spawn. Each owns a fixed dog (breed from `ECONOMY.clientBreeds`, name from the
  pool). Status: `locked → available → walking → cooldown → available`. New clients unlock by word
  of mouth after N completed walks (`ECONOMY.clientUnlockWalks`).
- **Pickup:** walk within `pickupRadius` of an available door with free capacity and the dog trots
  out and joins: hop, heart, bark, owner one-liner. No dialog. With a full pack the door shows a
  waiting icon and the owner says so (rationed).
- **Walk:** only genuine travel alongside the walker counts (see `walked` below); the plaza counts
  ×1.35. Progress is a tiny bar over the dog; a tick replaces it when done, and a bobbing arrow in
  the dog's collar colour marks its home.
- **Return:** reach the home door with a finished dog to get paid once: coins fly to the HUD,
  `+$N` floats up, hearts, maybe a tip (the Golden tips most). The dog walks inside; the client rests
  6–11 s, then wants another walk.
- **Guidance:** a one-line hint walks a new player through the first loop (walk → find the house
  with the little dog → walk it → take it home), and off-screen goals get an edge pointer.
- **Economy numbers** live only in `src/config/economy.ts` and per-breed `payMul / walkMul /
  tipChance` in `config/breeds.ts`. First walk: ~10–15 s, $10.
- **Events** (`sim/events.ts`): the sim reports everything (pickup, walkDone, deliver,
  clientUnlocked, packFull, …) as plain events; the scene turns them into fx, sound, bubbles and
  toasts. Nothing in `sim/` knows about Phaser.
- **Audio** (`src/audio/sfx.ts`): Web Audio synth blips, no files. Pickup, done, coin, tip,
  new breed, new client, ¡Vamos! whistle, full-pack boop, UI click, and per-breed barks (pigeon
  alerts plus an occasional ambient bark). Mute toggle top-right, persisted in localStorage.
- Progress is not saved yet (Phase 3).

## Technical decisions

- **Phaser 3 + TypeScript (strict) + Vite + Bun.** No backend, no external assets.
- **Simulation is independent of rendering** (`src/sim/`, no Phaser imports). `FixedStepper`
  advances it at 60 Hz regardless of frame rate; debug speed multiplies steps. Seeded RNG makes
  runs reproducible and testable.
- **Pixel-perfect rendering:** native low-res canvas with integer zoom (`main.ts`, roughly 270–300
  world pixels tall), `pixelArt: true`, rounded sprite positions. Leashes are rasterised pixel by
  pixel.
- **All art is code:** sprites are string matrices (`src/art/sprites/*`) mapped through a shared
  39-colour palette (`src/art/palette.ts`). `textureFactory.ts` turns them into cached Phaser
  textures with an optional 1px outline. Animation frames are *derived* (leg rows swapped, tail
  pose swapped, eye closed, head lowered), so one matrix per breed drives 8 frames.
  To replace any texture with a PNG, load a spritesheet with the same key in `BootScene.preload`:
  the generated one is skipped.
- **Pixel font** "Baldosa" (`src/art/font.ts`) is also matrices, with á é í ó ú ü ñ ¿ ¡;
  registered as a Phaser bitmap font and reused to paint shop signs.
- **Map as data:** `src/world/villaDelParque.ts` is a character grid plus a building list and a
  prop list. `worldBaker.ts` paints the static map into one texture once at boot. New
  neighbourhoods are new `LocationDef` files. Sidewalk and asphalt variety is deterministic by tile
  hash: mostly plain baldosas, a few vainilla / worn / cracked / patched / chipped ones, and
  occasional manholes, potholes and asphalt patches. Building widths vary (1–5 tiles).
- **Depth:** `render/layers.ts` fixes the layers (world < shadows < y-sorted actors < emotes <
  debug). Every character, tree, prop and vehicle has a soft contact shadow; trees and street
  furniture have no ink outline so walker and dogs, which do, read first.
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
  - **personality** (`sim/personality.ts`): six 0–1 traits — curiosity, eagerness, loyalty, prey,
    laziness, sociability. Each breed has a temperament; every dog rolls its own around it, so two
    Firulais differ. Traits pick the formation slot (eager dogs lead *in front of* the walker, lazy
    ones trail, loyal ones stay close) and the behaviour odds: sniff, inspect a tree/lamp/bench,
    stubborn stop, greet another dog, chase pigeons, look around, happy hop;
  - **pack readability:** elliptical personal space (wider than tall, matching the sprites), a hard
    overlap pass, staggered rows and up to 5 columns as the pack grows;
  - **leash tug:** a straining dog pulls the walker (weighted by what it's doing — a pigeon chase pulls
    hardest), capped at 55% of walker speed; the walker jitters and kicks dust when tugged hard;
  - **¡Vamos!** (Space / right click, 3 s cooldown): ends every distraction, gives a short focus buff
    and a hop. It's the player's one tool for managing a big pack;
  - **pigeon flocks** are sim state: prey-driven dogs chase them, they flee from walker and dogs and
    land again after a while;
  - **emotes** (! ? ♥ z sniff) are rationed by a budget so 20 dogs don't make a bubble storm;
  - `walked` only accumulates genuine travel alongside a moving walker (no credit for standing
    still, wobbling or being rescued). This is the basis for Phase 2's walk progress.
- **Input:** hold the primary button / finger to walk toward the pointer; WASD and arrows also work.
  HUD buttons set a `uiCapture` flag so clicking them doesn't move the walker.
- **i18n:** `src/i18n/strings.ts`, Spanish (Argentina) by default, English available.
- **Dev tools:** `src/debug/` is only imported behind `import.meta.env.DEV`, so it is excluded from
  production builds. Current panel: pack size, spawn breed, collision and path overlays, sim speed,
  reset, live stats, plus business controls (+$100, capacity, unlock clients, finish walks).
  Upgrade/employee controls will be added with those systems.

## Progression (Phases 3–5, economy E1–E5)

The full economy plan and its measured results are in **ECONOMY.md**. In short:

- **Five stages** (`config/stages.ts`): Paseador → La cuadra ($1.5k) → Empleados ($20k) →
  Palermo ($250k) → Agencia ($3M), each opened by a purchase on the first slot of the bar. The HUD
  shows "Etapa n/5" and a progress bar towards the next gate.
- **One map** (`world/map.ts`, 149×42 tiles): the handcrafted Villa del Parque core, generated
  blocks for La cuadra, railway tracks, and Palermo with its park. Districts that are not open yet
  are fenced off. Palermo is reached by colectivo from the bus stop; the camera stays in the
  current neighbourhood.
- **Pay per walk** = $10 × breed × tier (casa/PH/edificio ×1/×2.5/×5) × district (×1/×1.25/×2.5)
  × Propinas, VIP, Tarifa and services. **Walks per minute** grow with leashes, speed, word of
  mouth and employees.
- **Upgrades** (`config/upgrades.ts`) belong to a stage; services are one-off. Tooltips show the
  estimated "+$/min" (`sim/estimate.ts`).
- **Employees**: 4 per neighbourhood (+2 with Coordinador), hire $8k × 1.75ⁿ. They walk a
  recorded circuit in their own neighbourhood and carry their own leashes (3 + Mochila, +4 with
  the Bicicleta). The player always gets first pick.

**Objectives** (`config/objectives.ts`): 31 goals across the stages, ending with "the biggest
agency in Buenos Aires" ($3M/min).

**Save**: versioned JSON in LocalStorage (`paseador.save`, v2; v1 saves are migrated), written every 15 s, 1.5 s after any
purchase/hire/route, and on tab hide/unload. Routes are revalidated on load. `?dogs=N` sandbox never
saves. Settings (language) live in `paseador.settings`, audio in `paseador.audio`.

**Balancing**: `bun scripts/economySim.ts [minutes] [seeds] [_] [curve|log]` runs a bot player
(`sim/bot.ts`) through the real sim for two hours and prints stage times and the $/min, walks/min
and $/walk curve. A test checks each stage opens within ±20% of its planned minute.

**Performance**: 4 employees + 44 dogs hold 200 fps uncapped (headless Chrome, dev build). The
production bundle is 1.3 MB (360 kB gzip, mostly Phaser); the debug panel is excluded from it.

## Source map

```
src/
  main.ts                 game config, integer zoom, dev panel hook
  art/                    palette, matrix helpers, texture factory, font, sprite matrices
  config/                 tuning, breeds, economy, upgrades/automation, objectives
  sim/                    grid, trail, walker, dogs, personality, clients, events, world, route,
                          save, nav + bot (pure TS, tested)
  save/                   LocalStorage wrapper (game + settings)
  ui/                     HUD kit (buttons, modal), upgrade bar, panels (staff/collection/stats/settings)
  world/                  location types + Villa del Parque data
  render/                 world baker, dog/walker views, leashes, props, traffic, fx
  scenes/                 Boot (textures), World, Hud
  input/                  pointer/keyboard to MoveInput
  i18n/                   translation dictionary
  debug/                  dev-only panel and sprite gallery
  audio/                  Web Audio sound effects
tests/                    Vitest: collision, trail, following, personality, clients, progression
scripts/packReport.ts     headless pack-feel metrics (bun run report:pack)
scripts/economySim.ts     bot-driven economy milestones (bun run sim:economy)
```

## Deliberately not built yet

Prestige, other neighbourhoods or cities, rarity/legendary dogs, synergies, weather, day/night,
daycare, vehicles for the player, Steam integration, mobile apps, traffic simulation, offline
earnings, procedural maps, monetisation.
