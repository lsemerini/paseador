# Paseador economy

## Current game · 16 December 2026

This is a finite, active incremental game. Walk a place, learn its rule, open the
infrastructure, then staff repeatable routes. The 480-minute campaign and roughly
20 minutes between new places are design goals. The observations below are bot times.

| Act | Stage names in the game | Planned starts in minutes |
| --- | --- | --- |
| Buenos Aires | Paseador, La cuadra, Empleados, Palermo, Agencia, Alta gama | 0, 10, 25, 45, 75, 120 |
| Sudamérica | Robots, Globos, Drones, Franquicia, Clones | 160, 220, 255, 300, 355 |
| Espacio | Espacio, then the colony purchase | 410, finish around 480 |

- **Travel and unlocks.** `src/config/network.ts` lists inbound areas. A single open line suffices.
  `src/config/progression.ts` also requires the stage and any independent prerequisites.
  Microcentro accepts Palermo or Caballito. Uruguay requires Puerto Madero and Tigre.
  Guianas accepts Brasil or Venezuela. Map order is a display choice. The graph works at
  area level, with no individual city fares inside Argentina. The old stage ID
  `nordelta` displays as Alta gama. Nordelta is still a place.
- **Walking and hiring.** Local service and unmet demand set the manual floor per dog.
  An inauguration locks in at least the existing ground income. Robot prices use
  `nice(0.38 × infrastructure / standard routes)`. Villa's first four hires use
  the tutorial ladder and later ones use Caballito's price. Bulk hiring simulates
  successive prices and protects the same reserve during execution.
- **Routes.** A 60-second trial compares two copies of local service with matching
  personnel and prices. Only the winning worker earns the explicit bonus, up to
  25%. Actual deliveries also depend on route quality. Rejection restores the route,
  eligible doors and badge together.
- **Air.** Paid flights are limited to 30% of recent Earth ground income, 45% with
  Bolivia's infrastructure, 53% with Brasil's infrastructure and Drones. At steady
  state the last limit is 34.6% of ground plus air. Measure actual half-hours
  separately. Producers still build units while demand is low. The shop shows
  paid output and capacity. The Moon and Mars create no new air demand.
- **Calls.** [The phone story](docs/core/09-story.md) follows player milestones.
  Skipping dialogue costs nothing. From Globos, Pausa → Llamadas includes the
  control room. With La oficina it can accept orders in covered places.
- **Finish.** Visit Villa del Parque during Clones to open the lab. Buy the first
  rocket in the Guianas. Mars infrastructure requires Moon infrastructure, a
  rocket and the local goal. Buy 15 domes to enable robot service door by door.
  Each of four optional lunar bases, the hatch and boosters takes 5% off the
  colony, up to 30% total. The colony earns the finish bonus. An optional free
  walk closes the story. The wider South American and lunar capability expansion
  remains on [the roadmap](docs/core/07-proposal.md).
- **Jubilarse.** From Robots, each retirement grants
  `max(0, floor(log10(earned / 2e10)))` bones, plus six for finishing and one
  for every newly completed group of ten lifetime stars. Each bone adds 10%
  to the base multiplier. Existing balances stay intact. Breeds, stars, first
  attendance records and winning routes survive. Known areas skip the pioneer
  goal and recover capabilities on paid inauguration. The phone returns immediately,
  the computer at the first inauguration. Money, upgrades and staff reset.
- **Reloads.** Save v14 adds call history, the sign, dome breeds and last walk
  progress. Pre-v14 saves with Mars infrastructure keep all 15 doors. Save v13
  introduced persistence for economic clocks, demand, ledger, pending production,
  orders and trial rollback data. Older saves lacking earnings history rebuild a
  minute of it before finalizing a new ceiling. Movement and dogs in transit can
  differ after reload.

## Campaign checks · 16 December 2026

With the new lab, launch and dome requirements, seed 1 opened 23 places,
completed 26 goals, bought its first rocket at minute 375.1, built the domes
over minutes 410.6–441.3 and bought the colony at 455.3. This single automated
run excludes reading and the optional last walk. Reproduce with
`bun run pace 1 540 --out pace/story-s1 --snap`.

The earlier runs below used the pre-story colony ending and the corrected rolling minute of walks.
The default bot makes instant trips and buys in bursts. It completed 69–73
orders with no expirations. A person can take longer.

| Seed | Robots | Globos | Drones | Franquicia | Clones | Espacio | Colony | Peak air¹ | Longest gap | Bones |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 156.9 | 219.0 | 254.6 | 279.4 | 327.6 | 374.4 | 431.4 | 24.5% | 8.2 | 30 |
| 2 | 156.3 | 218.8 | 254.6 | 279.7 | 329.4 | 374.7 | 431.6 | 24.2% | 7.7 | 30 |
| 3 | 156.0 | 219.0 | 254.6 | 280.5 | 327.3 | 375.0 | 431.4 | 24.6% | 8.3 | 30 |

¹ Highest complete 30-minute share of total income. Times in game minutes.
All three runs opened 23 places, completed 26 goals including the four lunar
bases and bought every progression node at least once. Relative ledger error
was below 3 × 10⁻¹⁴. From minutes 90 to 330, rewards averaged about 15.5% of
total income across 24 equally weighted half-hours. This includes first bonuses.
Individual windows varied widely. Keep the current rates pending human testing.

**Open balance questions.** The 480-minute target is still about 49 minutes away.
Drones starts on plan, then Franquicia arrives 20 minutes early and Espacio
35 minutes early. Brasil accounts for 90–92% of ground income six minutes
after inauguration. Check that jump before raising all gate prices. The bot
spent 7.5–8.3 minutes saving for the final purchase alone. Use the planned
launch, colony and last walk to distribute the remaining time across decisions.
The current builds still miss the five-minute target for gaps between purchases.

| Additional probe | Seed 1 result |
| --- | --- |
| Interface constraints, stopped at 220 min | Robots at 159.3 |
| Inbox offers declined, stopped at 220 min | Robots at 157.9 |
| 21 starting bones, income multiplier only | Finish at 167.7, ahead of the proposed 180–230 |
| 42 starting bones, income multiplier only | Finish at 116.4, ahead of the proposed 130–170 |

**Local evidence.** The three default runs and both early probes use source
`025ba22ec45b`. Reports are under `pace/validated-s1` through `pace/validated-s3`,
`pace/early-interface-s1` and `pace/early-no-inbox-s1`. Later changes make
old dome purchases respect lunar requirements, clarify lock messages and split
first attendance out of reward totals. The two starting-bone checks use source
`77fff90fc9bf` under `pace/validated-legacy-21` and `pace/validated-legacy-42`.
Each directory contains `pace.json` and `index.html`. These are local generated
files. The source hash includes the UI and the reporter as well as simulation code.

## Measuring changes

Use a new output directory per build. Each report records its source hash,
seed, profile, flags, observed interval and overrides. `--snap` saves a restart
point. A resumed run should be compared over the observed interval only.

```sh
bun run pace 1 540 --out pace/check-s1
bun run pace 1 540 --profile interface --out pace/interface-check
bun run pace 1 540 --profile no-inbox --out pace/no-inbox-check
bun run pace 1 360 --bones 21 --out pace/legacy-21
bun run pace 1 540 --runs 2 --out pace/generations
bun run pace 1 540 --runs 2 --retire-at 300 --out pace/early-retirement
```

`--bones` isolates the income multiplier. `--runs` carries the real retirement save
forward. Charts describe the last generation. The generation table compares time
and bones per hour. A limit means the bot stopped before the finish.

For pacing, use exact cost divided by current income before thresholding at six
seconds. Count distinct purchase times separately. A bot purchase can be automatic.
Wall intervals include the tail of a stalled run. Saving time estimates how long
the bot's last shopping decision was to wait for cash. It can overlap walking.
For income mix, use equal-weight complete half-hours of the same act. Total
campaign dollars heavily weight the final minutes. `engine` divides by all
income, `rewardsPctAutomation` by ground plus air. Check recurring inbox payouts
and one-time grants separately. The first and last windows may be partial.

## How to rebalance

Most progression prices come from the curve. Planned minutes select a fixed price
at configuration time. A player reaching a stage late pays the same price.

1. **Edit `src/config/progression.ts`.**
   - `CURVE`: the target income. One row per era: the minute it opens, $/min at that moment,
     and orders of magnitude per hour inside it (log-linear). A row whose `income` is above
     where the previous one ended is a visible step (a new layer). Rows with `step` are jumps
     inside an era caused by one purchase (Nordelta's infrastructure, say).
   - `NODES`: the progression tree. Each purchase (stage gate, upgrade, hire, city, air unit,
     local infrastructure) has `requires` (all parents), optional `requiresAny`
     (one inbound connection), a planned `minute` and a `wait` in minutes of
     target income. Level upgrades also have `growth`
     (price ×growth per level). `cost` overrides the derived price (only the first minutes).
   - Price = targetIncome(minute) × wait, rounded to a nice number (1, 1.5, 2, 2.5, 3, 4, 5, 6,
     8 × 10^k). Stage gates, upgrades, hires, cities and infrastructure all read it
     (`stages.ts`, `upgrades.ts`, `cities.ts`, `local.ts`). Air units keep their prices in
     `empire.ts` (planned here, priced there).
   - Rules of thumb: something to buy every 1–2 minutes; a gate costs ~4 minutes of income;
     no stretch over `WALL_MINUTES` (5) without a purchase except right before a new layer.
2. **`bun run pace`** (`bun run pace 2` for another seed, `bun run pace 1 200` to stop at
   minute 200). The bot plays the real simulation (walks, hires, routes, travel, pioneer walks,
   infrastructure, cities, air units, the trip to Mars): about 15–20 minutes for the full run (`bun run pace 1 180`: ~1.5 minutes).
   It prints each stage's planned vs actual minute, the bot's growth per era next to the
   plan's, nodes far off plan, walls, and writes `pace/pace.json` and `pace/index.html`.
3. **Open `pace/index.html`**: $/min on a log scale (plan vs bot, era bands, the air units'
   share), minutes between purchases (walls in red) and the tree (each node planned → actual,
   coloured by how early or late the bot bought it).

Check which prerequisite was last, actual income, free production and spending
before moving prices. A late gate can reflect a blocked walk or an earlier purchase.
See `PRESTIGE` in `src/config/empire.ts` for the retirement constants.

---

## Historical plans and test log

The remaining sections preserve the two-hour prototype, earlier eight-hour plans
and measurements through M5a. Older formulas, display names and test results
describe those builds. Use the current contract above for implementation decisions.

## Places: one every ~20 minutes

The 8-hour run (`RUN_END` 480) is three acts, one per world: **Buenos Aires** until ~160,
**Sudamérica** until ~400, **Espacio** after. A new place opens roughly every 20 minutes, and
each one goes through its own cycle before the next: you arrive (robots/employees there earn
10%), you walk there by hand as its pioneer (a full pack pays ≥15 s of automatic income), you
buy its infrastructure (automation works, the place multiplies every walk by `inaugMul`).

**How places are staggered.** Every place past Villa del Parque is *bought*, like countries
always were: barrios on the map (their fence comes down), countries on the world map. A place
can be bought once its district's stage is reached **and** the previous place in
`PLACE_CHAIN` (`src/config/stages.ts`) has its infrastructure. Its price is its `city:<id>`
node and its infrastructure's is `infra:<id>` (`src/config/progression.ts`, table `PLACES`:
area, era, minute it opens, wait, infrastructure minute, wait). Palermo is opened by its own
gate, the Moon by Espacio, Mars by the rocket. Saves from before (v6 and older) keep every
barrio their stage had already opened (`sim/save.ts`, `OLD_BARRIO_STAGE`).

| Stage (planned start) | Places it opens (planned minute) |
|---|---|
| Paseador (0) | Villa del Parque |
| Empleados (25) | Caballito (35) |
| Palermo (45) | Palermo (45), La Boca (62) |
| Agencia (75) | Recoleta (80), Belgrano (95), Microcentro (110) |
| Nordelta (120) | Puerto Madero (125), Tigre (140), Nordelta (150) |
| Robots (160) | Argentina (165), Uruguay (185), Chile (205) |
| Globos (220) | Paraguay (225), Bolivia (240) |
| Drones (255) | Brasil (260) |
| Franquicia (300) | Perú (305), Ecuador (320), Colombia (340) |
| Clones (355) | Venezuela (360), Guayanas (380) |
| Espacio (410) | Luna (416), crater bases Copérnico (423), Kepler (432), Tycho (441), Shackleton (455), Marte (450 infra); the trip to Mars ends the run (~475) |

Pay per walk (`DISTRICTS[...].payMul`) rises with every place in that order: Villa 1, Caballito
1.6, Palermo 2.5, La Boca 3, Recoleta 4 ... Nordelta 20, Argentina 30 ... Guayanas 700,
Luna 2000, the crater bases 2100–2600, Marte 5000 (`tests/pace.test.ts` checks it, and the 20-minute rhythm).

**The bot** opens each place, walks there as its pioneer when that beats its best hand pay,
and buys the infrastructure. It values a new place by the pioneer income it brings
(15 s of automatic income per pack, air units included) plus its inauguration: late in the
run the air units dwarf the map, and without the pioneer value it left the countries for
last (Perú to the Guayanas all in ten minutes).

**Measured** (`bun run pace`, seed 1), stage opened at minute. "Before" is the run before the
Clones/Espacio content below (seed 1):

| Stage | Plan | Before | Now |
|---|---|---|---|
| La cuadra | 10 | 11.4 | 11.4 |
| Empleados | 25 | 27.4 | 27.4 |
| Palermo | 45 | 45.1 | 45.1 |
| Agencia | 75 | 71.5 | 71.5 |
| Nordelta | 120 | 122.7 | 122.7 |
| Robots | 160 | 157.0 | 157.0 |
| Globos | 220 | 207.6 | 207.6 |
| Drones | 255 | 248.0 | 248.0 |
| Franquicia | 300 | 302.7 | 302.7 |
| Clones | 355 | 355.1 | 344.2 |
| Espacio | 410 | 402.2 | 393.7 |
| Moon infrastructure | 416 | ~455 | 401.8 |
| Mars infrastructure | 450 | ~490 | 451.2 |
| Trip to Mars | ~475 | 479.3 | 470.3 |

Crater bases (open / infrastructure, plan → bot): Copérnico 423/428 → 415.4/430.5, Kepler
432/437 → 432.7/442.3, Tycho 441/446 → 443.2/444.7, Shackleton 455/460 → 454.6/456.9.

Walls (> 5 min without buying) after minute 330: 14.2 before the Clones gate and 10.8 before the
Espacio gate (both right before a new layer), 8.1 from Espacio to the Moon's infrastructure (the
pioneer walk), and the rest 5–6 minutes (Venezuela's and the Guayanas' infrastructure, Clonación
3, Cohete 2, Mars' base). Before 330 the run is unchanged except two 8–9 minute waits at 290 and
321 (drone units and Colombia's infrastructure). 492 purchases in all, median gap 0.3 min.

Air units are still 40–60% of income from 250 to 400 (100% for a moment around 300).

### Clones and Espacio: what there is to buy (minutes 330–475)

Every purchase is a node in `src/config/progression.ts` with a curve-derived price.

- **Clonar razas** (`clonMestizo`, `clonBarrio`, `clonPalermo`, `clonGrandes`, `clonCriollos`;
  Clones, 359–396): one cloning line per breed group (`CLONE_LINES` in `config/upgrades.ts`;
  every breed is in exactly one). Walks of those breeds pay ×2. Waits 0.5–1.2: priced by the
  line's share of income (Barrio and Criollos ~30% each, Palermo and Grandes ~10%).
- **Firulaisear un país** (`firu<Country>`, 11 of them, Clones, 361–406): needs that country's
  infrastructure. Its walks pay ×2 and its dogs are drawn as identical Firulais clones. The
  shop shows one row (the cheapest available one); the world map has a button per country.
  Waits 0.2–1 by the country's share (Brasil ~40%, Paraguay ~4%).
- **The rocket in parts** (Espacio): Cohete keeps its id and levels (robots ×2 a level now,
  was ×3; growth ×9), plus **Nafta de yerba** (`combustible`, 3 levels, Moon and Mars walks
  ×1.5 each), **Escotilla perruna** (`escotilla`, robots ×2) and **Propulsores**
  (`propulsores`, pioneer pay ×2), 412–434.
- **Bases lunares por cráter** (Espacio, 423–460): Copérnico, Kepler, Tycho and Shackleton,
  each with its own cycle like a place: found it (`city:<id>`, after the Moon's
  infrastructure or the previous base's), walk there as its pioneer (robots there earn 10%
  until then), buy its infrastructure (`infra:<id>`: Esclusa canina, Invernadero de pasto,
  Trineo lunar, Bebedero de hielo), which makes every walk ×1.25 and gives the Moon +2 robot
  slots. They are districts of the `luna` area (`config/craters.ts`): one map, one rocket stop,
  no new save id; their domes are appended after the Moon's, so no client id moves, and their
  state lives in `Business.local` (save v7 unchanged).
- **Curve:** Franquicia 1.3 OOM/h (was 1.6), Clones from 4.7e18 (was 8.8e18), Espacio from
  2e19 (was 8e19) with a step at Mars' base (450: 4.4e21, 7 OOM/h): Mars' base opens the final
  sprint, where Clonación and Cohete levels compound into the trip (Clonación growth ×6, was ×2.5).
  The Clones gate costs 6 minutes, the Espacio gate 6.

**The bot** values lines, firu, fuel and the hatch by the slice of automatic income they
multiply (`sliceGainPerMin` in `sim/estimate.ts`), crater bases like places (pioneer income plus
inauguration plus 2 slots), and walks a base's clients first while it is the pioneer.

**Faster iteration:** `bun run pace 1 330 --snap` stops at minute 330 and writes
`pace/snap-330.json`; `bun run pace 1 --from pace/snap-330.json` replays only the rest (~8 min
instead of ~16). Re-snap after changing anything planned before 330.

## Goals

1. **A 2-hour arc.** Something new arrives at a steady rhythm until the end, and the last stage
   still feels bigger than the one before it.
2. **Scale on two axes at once.** Income = **$ per walk × walks per minute**. Both grow, by
   roughly the same factor each:
   - Money per walk goes from $10 to about $8,000 (×800).
   - Walks per minute go from about 6 to about 400 (×65).
3. **Never slow, always readable.**
   - Something cheap to buy every minute or so; the big goals take longer (see "Payback" below).
   - There is never more than about 60 s without something to buy or aim at.
   - The player can always see the next stage and what it will give them.

## The stages

Each stage multiplies income by about ×9–10. It brings one new lever for **pay per walk** and one
for **walks per minute**. A big milestone purchase opens it, costing about 4 minutes of the
previous stage's income. Stages get longer as the game goes on, because there is more to
juggle: 10, 15, 20, 30 and 45 minutes.

| # | Stage | Minutes | $ / walk | Walks / min | $ / min at end | Gate cost |
|---|---|---|---|---|---|---|
| 1 | **Paseador** | 0–10 | 10 → 25 | 6 → 16 | ~400 | — |
| 2 | **La cuadra** | 10–25 | 25 → 120 | 16 → 30 | ~3.6k | ~$1.5k |
| 3 | **Empleados** | 25–45 | 120 → 300 | 30 → 120 | ~36k | ~$15k |
| 4 | **Palermo** | 45–75 | 300 → 2,000 | 120 → 180 | ~360k | ~$150k |
| 5 | **Agencia** | 75–120 | 2,000 → 8,000 | 180 → 400 | ~3M | ~$1.5M |

### 1. Paseador: you and a few dogs

- **Pay per walk:** Propinas, plus breed differences (the Bulldog francés pays more, Salchicha walks are short).
- **Walks per minute:** Correas (1 → 6 dogs), Zapatillas, Premios.
- Close to today's opening, which already feels right (first upgrade at 0:15, second dog at 0:40).

### 2. La cuadra: the neighbourhood opens up

- **Gate:** "Volantes en la plaza". The map expands to the neighbouring blocks and the client pool
  grows from 15 to about 40 doors.
- **Pay per walk:** client tiers become visible and much wider apart:
  - común ×1
  - bueno ×3, with a collar ribbon
  - premium ×10, in apartment buildings
  Reputación stars unlock each tier.
- **Walks per minute:** more clients and shorter cooldowns, so you are never left waiting for dogs.
- **First "service":** Paseo largo, an add-on that multiplies pay. Services are the main lever
  for money per walk from here on.

### 3. Empleados: automation

- **Gate:** automation, then hire (today's route recording stays).
- **Pay per walk:** services Baño ×2 and Adiestramiento ×3, applied to every walk, yours or an
  employee's.
- **Walks per minute:** each employee becomes its own upgrade target:
  - capacity 3 → 8 dogs
  - speed
  - a second route
  Up to 4 employees in Villa del Parque.

### 4. Palermo: a second neighbourhood

- **Gate:** "Abrir en Palermo". You travel between neighbourhoods by colectivo from a bus stop on
  the map.
- **Pay per walk:** the base pay is ×10 (richer clients, fancier breeds), with its own tiers.
- **Walks per minute:** your employees keep Villa del Parque running while you are away, and
  Palermo gets its own 4 employee slots.
- New breeds, which also fills out the collection.

### 5. Agencia: running the business

- **Gate:** "Agencia". You stop being the main earner.
- **Pay per walk:** late services (Peluquería, Guardería) and a "tarifa" level that raises prices
  across all neighbourhoods.
- **Walks per minute:** a coordinator per neighbourhood boosts every employee there. Vehicles (a
  bike with a dog trailer) carry more dogs.
- Ends at about minute 120 with a final objective, "Agencia más grande de Buenos Aires". A prestige
  reset could follow later (out of scope).

## How purchases are structured

- **Repeatable upgrades:** small, cheap and frequent. They make the ≤60 s rhythm.
- **Milestones:** one-off purchases that multiply income (stage gates, services, tiers). Each
  costs about 3–5 minutes of current income and gives roughly ×1.5–×3.
- **Prices are set per stage.** A stage's repeatable upgrades are priced for that stage's income,
  so they are always affordable and never trivial. Earlier upgrades keep growing, but stop being
  the best buy.
- **Payback** (cost ÷ income gained per minute) starts at under a minute and grows to about
  20 minutes late in the game. The original rule (1–3 minutes everywhere) turned out to be
  impossible: see "Payback" under "As built".

## What makes it readable

- Tooltips show the gain in income, e.g. "+$40/min" or "+25% per walk", not just the new level.
- A **stage bar** replaces the single objective. It shows the current stage, progress to the next
  gate, and the next stage's name and icon.
- Locked things are visible on the map: the next blocks greyed out, Palermo on the bus-stop sign,
  premium buildings marked.
- Pay pops show money per walk growing: a $10 coin early, a $2,000 one late.

## Tooling

- **`bun run pace`:** the full run against the plan (see "How to rebalance").
- **`bun run sim:economy 120`:** the bot plays all five stages. It reports $/min, $/walk and
  walks/min every minute, each stage's start time, the longest time with nothing to buy, and the
  worst payback.
- **Target checks:** a test fails if a stage starts more than ±20% away from its planned minute
  or there is a gap of more than 60 s without income.
- **Model sheet:** a script prints the planned curve next to the simulated one for each stage.

## Work order

| Step | Content | Size |
|---|---|---|
| E1 | Target checks + per-minute sim output + "+$/min" tooltips + stage bar (on today's content) | S |
| E2 | Stage 2: map expansion (~40 doors), visible client tiers, services framework | L |
| E3 | Stage 3: per-employee upgrades, Baño/Adiestramiento | M |
| E4 | Stage 4: Palermo map, colectivo travel, per-neighbourhood clients/employees/saves | L |
| E5 | Stage 5: Agencia, coordinators, vehicles, final objective; full 2 h tune + play-test | M |

Re-run the checks after every step; stages that are not built yet are reported as "pending".

## As built

`bun scripts/economySim.ts 120 2` (two seeds, about 25 s each):

| | Plan | Seed 1 | Seed 2 |
|---|---|---|---|
| La cuadra opens | 10:00 | 11:47 | 11:28 |
| Empleados opens | 25:00 | 27:33 | 27:17 |
| First employee | | 29:03 | 29:08 |
| Palermo opens | 45:00 | 46:49 | 47:19 |
| Agencia opens | 75:00 | 67:02 | 67:29 |
| Earned in 2 h | | $149M | $145M |
| Share earned by employees | | 88% | 88% |
| Purchases | | 134 | 133 |
| Longest without income | < 60 s | 16 s | 17 s |

Both axes grow, as asked:

| Minute | $/min | Walks/min | $/walk |
|---|---|---|---|
| 10 | 377 | 21 | 18 |
| 25 | 5.2k | 33 | 157 |
| 45 | 53k | 148 | 359 |
| 75 | 713k | 296 | 2.4k |
| 120 | 10.3M | 487 | 21k |

### Final numbers

- **Gates:** La cuadra $1,500 · Empleados $20k · Palermo $250k · Agencia $3M at the time; now
  derived from the curve in `src/config/progression.ts` (same order of magnitude).
- **Pay per walk** = $10 × breed × tier × district × price multipliers.
  - Tiers (casa / PH / edificio): ×1 / ×2.5 / ×5. Reputación unlocks the second and third.
  - Districts: Villa ×1, La cuadra ×1.25, Palermo ×2.5. Palermo's word of mouth is ×4 faster.
  - Price multipliers: Propinas 1.08^l, VIP 1.1^l (Palermo stage, 8 levels), Tarifa 1.05^l
    (Agencia, 40 small levels), and services Paseo largo ×1.5, Baño ×1.3, Adiestramiento ×1.5,
    Peluquería ×1.4, Guardería ×1.5.
- **Employees:** 4 per neighbourhood (+2 each with Coordinador). Hire cost $8k × 1.75^n.
  Each carries **their own leashes: 3 + Mochila level** (+4 with the Bicicleta), and walks
  faster with Capacitación.
- VIP became a levelled upgrade instead of a one-off, and Tarifa many small steps instead of a
  few big ones: otherwise the last 40 minutes ran out of things to buy.

### Payback

Payback is roughly 1 ÷ the income growth rate. To spread ×25,000 over 120 minutes with stages
of 15–30 minutes, income can only grow a few percent a minute late in the game, so a
purchase that adds 5% pays back in ~20 minutes. A 1–3 minute rule everywhere would end the game
in about 30 minutes. What keeps it from feeling slow is the rhythm instead: the bot buys
something ~every 50 s on average, the longest wait (~7 min) is saving for a stage gate with the
progress bar in view, and the worst payback is ~25 min (late VIP / Tarifa levels).

### Changes from the earlier POC rules

- The subthread rule "each routed employee raises the Correas ceiling by 3" was replaced:
  employees no longer share the player's leashes, so Correas is only the player's pack again.
- `business.automation` became `business.stage`; v1 saves load as stage Empleados (objectives
  and word of mouth restart, money, upgrades and routes are kept).

## Before (measured)

40 minutes of the bot on the POC numbers, before this plan:

| Minute | $/min | Notes |
|---|---|---|
| 0–8 | 60 → 500 | Good: purchases every 20–40 s |
| 8–25 | 500 → 700 | Flat. Payback reaches 13 min (6th leash) and 26 min (7th) |
| 26 | 700 → 2,200 | First employee |
| 27–40 | 2,400 → 3,500 | Flat again; all 15 clients already unlocked |

Causes:
- Costs grow exponentially while rewards grow linearly (+1 dog, +15% pay).
- The 15-client ceiling arrives early.
- There is no layer that multiplies income.
- Nothing shows what comes next.

## Core redesign log

The core redesign is `docs/core/07-proposal.md` (review notes in `08-critique.md`), built milestone
by milestone (§10.4). Decisions taken while the user was away (§12): keep place order (#1), ~40% on
foot (#2), the air layer belongs to another thread, so Plan B of §11 (#3: nothing in globos, drones,
talleres, hangares or EmpireAmbience changes; the only air change is booking its income with
`src: 'sky'`), log law with carry-over (#4, M7), spread late growth (#5, M6), six countries mature
to 70% (#6), #7 as written, first times only (#8).

### M0 · Unblock and baseline (16 Dec)

Built: the map icon on the toolbar from Empleados (buy places from anywhere; "Ir" still needs the
stop); the staff panel shows only the place you are in, one line per other place, the hire button
pinned; "Firulais" out of player text; every ledger entry carries `src` (`hand`, `ground`, `sky`,
`engine`) and `area`; `scripts/pace.ts` takes `--out <dir>` and `--profile <name>` and reports
`samples[].bySource` / `byArea`, `summary.trips`, `travels`, `onSite`, `handRecorded`,
`hiresByArea`, `pioneerWalks` and `sharesBy30` (income by source per 30 min); 04's model is in
`scripts/model/` (`@ts-nocheck`, verbatim). The bot stands at the door in Uruguay for the mate.

**A sim bug, fixed:** with two doors in reach the mate restarted every step (`allowPickup` switched
client and reset the timer), so a mate could never finish once Silbato widened the reach. Now the
mate in progress keeps its door while that door is still in reach. That, not the bot, is why
the bot managed 4 pioneer walks in Uruguay; now it does 109.

Baseline. The run before M0 (`pace/pre-m0.json`, same seed) reproduces the 00:41 run exactly.
`pace/baseline.json` is M0 (measured on a copy of the tree with M1's three rules switched off):

| Gate | 00:41 / pre-M0 | **M0 baseline** | Δ |
|---|---|---|---|
| cuadra · empleados | 11.4 · 27.4 | 11.4 · 27.4 | 0 |
| palermo · agencia · nordelta · robots | 45.1 · 71.5 · 122.7 · 157.0 | 45.1 · 71.5 · 122.7 · 157.0 | 0 |
| globos · drones · franquicia | 207.6 · 248.0 · 302.7 | 201.6 · 242.0 · 297.2 | −6.0 · −6.0 · −5.5 |
| clones · espacio · Mars | 344.2 · 393.7 · 470.3 | 337.8 · 387.7 · 463.8 | −6.4 · −6.0 · −6.5 |

Acceptance: gates up to Robots identical (tolerance 1.5) ✓. Later gates are 5.5 to 6.5 minutes
early, not 3: Uruguay now inaugurates at 182.5 instead of 187.7 and its walks pay pioneer pay.
**Decision:** accepted (that is the point of the item; the bot now plays Uruguay), and this run is
the baseline M1 and M2 are measured against. Pioneer walks in Uruguay: 109 (≥ 20 ✓). Seeds 2 and
3 of M0: Mars at 468.5 and 463.1.

### M1 · La Línea and El celu (16 Dec)

Built: `src/sim/circuits.ts` (`blockLoop` moved from the bot, `standardCircuits`, `nextCircuit`,
ranking as the bot's `blockRank`); `src/sim/demand.ts` (the meter, read-only: a 60 s ring per place; before its first sample it reads the doors as they are, and a place with nothing to serve reads 0% unless someone works there);
`src/config/devices.ts` and the node `dev:celu` (minute 41, wait 1.2, $40k, needs
`infra:caballito`); Palermo gate wait 3 → 2 ($150k → $100k). In `SimWorld`: `hire(area)` gives the
best free standard circuit once LA LÍNEA is earned (M1: Caballito inaugurated) and walkers without a
route pick one up by themselves; `canHire` is `'locked'` away from the place unless you own the celu
and the place is inaugurated (`hireLock` says why); `canTravelNow()` is the stop or the celu;
`Business.device`, `Employee.circuit`; save v8 (migration test). Every place has 5 to 43 standard
circuits on today's map (La Boca and Belgrano 5; Argentina 43); the Moon's 8 reach 8 of its 25 doors.

Bot: after LA LÍNEA it calls `sim.hire(area)` only; before it, a block loop (counted as
hand-recorded); a hire that is locked because it is away makes it travel there first; it buys the
celu (worth an era gate's gain). Profiles `default`, `human` (walks to the stop without the celu,
+8 s a trip, stays 3 minutes before moving by choice and only for half again the pay, walks and
records every loop it records, waits for the celu instead of commuting to hire), `afar`, `engaged`
(= default until M4), `squat`, `villa`, `idle` (01's probes, ported as profiles).

Default bot against the M0 baseline. One seed is not enough: a change of 0.1 minute at minute 46
moves Mars by up to 8 minutes (M0 itself moved Mars 3.5 minutes when only `travel` stopped clearing
the path), so three seeds:

| Gate | M0 s1 / s2 / s3 | M1 s1 / s2 / s3 | Mean Δ |
|---|---|---|---|
| palermo | 45.1 / 47.9 / 47.5 | 43.2 / 46.1 / 45.7 | −1.8 |
| agencia | 71.5 / 74.5 / 72.3 | 71.4 / 74.4 / 74.7 | +0.7 |
| nordelta | 122.7 / 124.0 / 121.7 | 121.6 / 124.7 / 123.8 | +0.6 |
| robots | 157.0 / 161.6 / 157.4 | 156.9 / 160.1 / 161.1 | +0.7 |
| globos | 201.6 / 207.3 / 199.7 | 201.9 / 205.3 / 206.1 | +1.6 |
| drones | 242.0 / 248.0 / 242.6 | 243.3 / 246.8 / 247.6 | +1.7 |
| franquicia | 297.2 / 302.7 / 297.3 | 297.8 / 301.3 / 302.2 | +1.4 |
| clones | 337.8 / 344.3 / 337.1 | 340.4 / 342.5 / 342.0 | +1.9 |
| espacio | 387.7 / 394.1 / 387.8 | 380.7 / 392.5 / 393.6 | −0.9 |
| Mars | 463.8 / 468.5 / 463.1 | 455.3 / 468.3 / 469.3 | −0.8 |

Acceptance "every gate within 2 minutes of M0": met on the mean of three seeds and on seed 2 gate
by gate; seed 1 alone is 8.5 minutes early at Mars and seed 3 6.2 late, which is the bot's own
noise. **Decision:** judge balance on the three-seed mean from here on (`bun run pace 2 --out
pace/s2`, `bun run pace 3 --out pace/s3`, in parallel), and keep seed 1 as `pace/pace.json`.
Palermo is 1.8 early because its gate is $50k cheaper and the bot only gets the celu after
inaugurating Caballito (47, as in the baseline), so it buys the gate first; the plan's order (celu
41, gate 45) needs Caballito's goal by 40, which is M2's.

`--profile human` (seed 1, `pace/m1-human/`): Mars **464.3** (+9.0 on the default's lucky 455.3, +0.5
on the M0 baseline and on the default's three-seed mean 464.3: ✓ by the mean), **23 trips** (≤ 30 ✓;
one per place plus the Moon and Mars twice), **2 hand-recorded circuits** (≤ 4 ✓; the default
records 84 in M0). It skips Ecuador on foot (inaugurates it from afar, which M2's goals forbid).

Income by source, percent per 30 minutes, seed 1 (hand / ground / sky / engine):

| From | M0 baseline | M1 |
|---|---|---|
| 0 · 30 · 60 · 90 | 94/2/0/5 · 44/55/0/1 · 50/50/0/0 · 50/50/0/0 | 94/2/0/5 · 47/50/0/2 · 50/50/0/0 · 51/49/0/0 |
| 120 · 150 · 180 · 210 | 47/53/0/0 · 38/62/0/0 · 26/72/2/0 · 51/25/24/0 | 47/53/0/0 · 36/64/0/0 · 27/72/1/0 · 51/27/22/0 |
| 240 · 270 · 300 · 330 | 44/8/48/0 · 7/3/90/0 · 51/1/48/0 · 46/4/50/0 | 45/7/48/0 · 8/3/89/0 · 50/1/50/0 · 44/3/53/0 |
| 360 · 390 · 420 · 450 | 56/16/28/0 · 21/70/9/0 · 39/61/0/0 · 0/100/0/0 | 49/19/32/0 · 21/76/3/0 · 2/98/0/0 · 0/100/0/0 |

Hands are half the income for six hours, as 01 found; that is M3's flip.

For M2: the bot's goal work (rule 8), Caballito's goal by minute 40 so the celu comes before the
Palermo gate, `summary.goalMinutes`, and the human profile must walk Ecuador's goal.

### M2 · The tree (16 Dec)

Built: `src/config/capabilities.ts` (`CAPS`, one row per place: id, kind, goal 80 dog-points, 40 on
the Moon and Mars; `CRATER_GOAL` 12; `share`/`lift`/`weight` stored for M3, `flat` until M5).
`LocalState.goal`/`cap`: a dog delivered by hand while pioneering is 1 point, 3 if it did the local
thing (any tag but La Biela's tip, or the new `did` set: Colombia's ciclovía, a hop on the Moon, a
storm sat out at a dome door on Mars); each adoption in Chile is 3. At the goal the capability is
earned (event `capability`) and only then can the place (or crater base) be inaugurated. LA LÍNEA
(standard circuits) now comes with Caballito's goal, not its inauguration. `progression.ts`: node
kind `part`, `gate(era, prev, wait, requires)` with every edge of §10.4's table, `PLACES` rows take
extra `requires` for the `city:` node (Uruguay needs Tigre: LANCHAS), four parts (Pabellón 349,
Incubadora 352, Rampa 398, Tanque 404, wait 2 each), Clones and Espacio gates 6 → 2, `up:guarderia`
needs Palermo, the clone lines need Perú (the Mestizo line Chile), Viaje a Marte needs `infra:marte`;
`consumers(area)`, `PART_IDS`. `SimWorld`: `nodeDone`, `missing`, `gateMissing`, `canAdvance`
'locked' while a gate misses something, one generic check in `canBuy` / `canBuyDevice` /
`canBuyPlace` (replaces the Mars and Clonar <País> special cases), `Business.parts`, `buyPart`. Save
v9 (a v8 save keeps every inaugurated place's capability and counts its pioneer walks towards
the goal of a place it has not inaugurated; migration test). Pace: `summary.goalMinutes`, `goalAt`,
`gateMissing`. UI: `src/ui/tree.ts` (names of capabilities, kinds, parts and any node a lock waits
for); the gate button reads "Falta: HORA PICO (Microcentro) +1" and opens a card with every
requirement ticked, the goal of a place ("Meta 31/80") and the parts with their price (bought
there); the world map shows each pioneering place's capability and goal ("LA POSTAL 31/80
perros"), its in-person move on hover, and offers "Inaugurar" (and a crater base's
infrastructure) only after the goal; the HUD's pioneer card adds "Meta pionera 48/80 · Gana LA
LÍNEA" and enables the infrastructure button at the goal; toasts on a capability and a part; four
9×9 part icons (Pabellón, Incubadora, Rampa, Tanque; not placed in the world yet); a debug "goal"
button. Strings ES + EN.

Bot (rule 8): it goes to the first place whose goal is pending (barrios and countries in chain
order, then the Moon and its crater bases, then Mars) and stays until it is done, walking plain
packs; it now pioneers Mars, standing at the nearest dome door while a storm is announced or
blowing; a locked gate is not an option, and the infrastructure (or the part) it misses inherits
the gate's gain (a part: a third); parts are options; a device yields to an era gate that is on
offer. Not built: (d), playing the cheap rules. A quick try (pace through the canil / zone / spot
instead of the plaza) changed no goal time measurably and was reverted.

**Balance.** Gates now wait for places, so the bot inaugurates Microcentro before the Nordelta
gate instead of after it, and every later place opened ~5 minutes sooner: with M1's prices Robots
came 7.8 early on the three-seed mean and Mars 11.1. **Decision:** the three Nordelta-era places
cost more: `city:` wait 2 → 3 and `infra:` 3.5 → 5.5 (Puerto Madero, Tigre, Nordelta). Default
bot, three seeds (`pace/m2`, `pace/m2-s2`, `pace/m2-s3`; seed 1 is also `pace/pace.json`):

| Gate | M1 s1 / s2 / s3 | M2 s1 / s2 / s3 | Mean Δ | Allowed |
|---|---|---|---|---|
| palermo | 43.2 / 46.1 / 45.7 | 44.9 / 48.1 / 47.2 | +1.7 | +2.5 ✓ |
| agencia | 71.4 / 74.4 / 74.7 | 75.5 / 77.0 / 76.6 | +2.9 | +2.5 ✗ (0.4) |
| nordelta | 121.6 / 124.7 / 123.8 | 121.5 / 125.7 / 121.9 | −0.3 | +4 ✓ |
| robots | 156.9 / 160.1 / 161.1 | 155.3 / 162.4 / 156.9 | −1.2 | ±2 ✓ |
| globos | 201.9 / 205.3 / 206.1 | 198.8 / 207.7 / 200.5 | −2.1 | ±2 ✗ (0.1) |
| drones | 243.3 / 246.8 / 247.6 | 242.2 / 250.9 / 244.0 | −0.2 | +3 ✓ |
| franquicia | 297.8 / 301.3 / 302.2 | 295.4 / 303.8 / 296.7 | −1.8 | ±2 ✓ |
| clones | 340.4 / 342.5 / 342.0 | 332.9 / 340.6 / 334.0 | −5.8 | ±2 ✗ |
| espacio | 380.7 / 392.5 / 393.6 | 378.8 / 386.6 / 382.0 | −6.5 | ±2 ✗ |
| Mars | 455.3 / 468.3 / 469.3 | 456.0 / 465.2 / 457.8 | −4.6 | ±5 ✓ |

- Palermo is later because the bot now does the plan's order (Caballito's goal 39.3–42.1, its
  infrastructure, the gate, then the celu); Agencia inherits it (+0.4 over the tolerance, inside a
  single seed's noise). A try with a cheaper La Boca made Agencia later, so it was reverted.
- Clones and Espacio are early by design: their wait 6 is now three payments of 2, two of them
  (the parts) paid as soon as their place is inaugurated. **Decision:** accepted; Mars stays within 5.
- Longest stretch without buying in the 40 purchases before `stage:clones`: 8.5 / 8.6 / 8.5
  minutes (14.2 in the 00:41 run), before `stage:espacio` 7.9 / 8.1 / 7.8 (10.8). Better, not ≤ 6:
  the wall moved to saving for `infra:colombia` and `infra:guianas` (wait 5 and 3.5), which the
  gates now need. Left for M3's refit.
- Goal minutes (first point to capability), three seeds: median 1.8; every place 1.1 to 3.3
  (Palermo, Nordelta, Argentina, the Moon and Mars are the slowest, 2.6–3.3); crater bases 0.4 to
  1.0 (2–3 doors, 12 points, picked first at ×20). Inside 1.5–4 median, none over 6 ✓; no goal changed.
- The run ends: `up:marte` bought in all three; Mars' Cúpula at 437.5 / 446.6 / 439.4 after its
  goal at 385.7 / 397.6 / 385.7 (the bot sits out storms at the dome doors).
- Never bought: `up:firuPeru`, `up:firuEcuador` (M1: Ecuador, Guayanas). Repriced at M6.
- Trips: 36 (M1: 26), one more per place for its goal.

`--profile human` (seed 1, `pace/m2-human/`): Mars **456.2** (default seed 1 456.0; three-seed mean
459.7 ✓ ≤ +8), **30 trips** (≤ 30 ✓), **2 hand-recorded** (≤ 4 ✓), and it walks Ecuador's goal in
person (arrives 305.6, goal 306.9, 6.7 minutes on site). `--profile squat` (`pace/m2-squat/`,
300 minutes): stops at the Drones gate missing `infra:bolivia` and `infra:paraguay` (its squat) ✓;
before M2 it reached Espacio 61.6 minutes early.

For M3: the walls before Colombia and the Guayanas; Agencia's +2.9; the default bot does not play
the rules (every goal is plain packs, 80 dogs), so a goal is 1.1–3.3 minutes and the first-time
"triple" never shows in its numbers; trips rose to 36.

### M3 · The economy flip (16 Dec)

Built. **Pay.** A place earns per walk as before (Appendix A #2), but the global ladder is gone:
`inaugMul`, `handFloor`, `citiesMul`/`placesMul` and the robots' ×1.75 ladder are removed. `priceMul`
takes `capabilityMul` (Π `CAPS[a].lift` of the places whose goal is done) and `areaPayMul` takes
`circuitMul` (1 + Σ weights of the capability circuits bought in that place) and, on the Moon only, the
crater bases' `moonMul` (was `inaugMul` ×1.25, now the Moon's own). `payMul` per place is the fold of
§8 (`config/stages.ts`, mirrored in `config/cities.ts` and `config/craters.ts`), then fitted (below).
**Hands** (`sim/local.ts`): a pack delivered by hand pays `max(walk, 6 s × placeCeiling × (1 −
atendida) / capacity)`, ×2 with the local thing; `placeCeiling` is the planned ceiling (`share/(1 −
share)` × ground income elsewhere) until the inauguration freezes `LocalState.ceiling`; after that it is
`max(ground, ceiling)`, so buying infrastructure never lowers what a hand pack is worth (the
never-a-downgrade test, rewritten for rule 9). Chile's adoptions and the Moon's crater pay use the same
hand worth. Propulsores is now ×2 goal points. **Robots** (`sim/world.ts hireCost`): Villa's first four
keep the ×1.75 ladder over Villa's own robots, the 5th and 6th cost Caballito's, every other place has a
flat price `nice(0.38 × infraCost / N*)`. **Circuits** (`sim/circuits.ts`, chain generator):
`N* = clamp(round(doors/25), 6, 12)`; 1,645 of 1,769 doors on a loop (1,714 with ALTURA's lines);
under 90%: Belgrano, Bolivia, Perú, the Moon (risk 2 as written). Slots = circuits (4 before
Coordinador); a re-cut re-gives everyone a new circuit. Capability circuits are bought per place
(`buyCapCircuit`, priced as a robot; event `capCircuit`). **Meter**: `PlaceDemand.income/ceiling`.
**UI**: the celu's line 2 reads "$X de $Y/min" and its button becomes "+1 circuito $X" when the place is
full and a capability circuit is offered (checked in a browser: Villa 4/6 19%, Palermo 92%, Caballito
52%, the button bought CANILES in Villa); the map says "Inaugurada · atendida N%"; the inauguration toast
says the robots work at full speed (no ×N). Strings ES + EN. **Save v10** (`capCircuits`,
`LocalState.ceiling`; a v9 save keeps its places, its standard circuits are re-given; migration tests).
**Pace**: `--fit` (from snapshots in memory, `--fit-from <place>`), `--pay '{...}'` (try values without
editing the config), the planned sawtooth on the chart, `onFoot`, `atendidaCompleto`, `newestShare`,
`skyBy30`, `buyRhythm`, and a run fails on NaN/Infinity. **Bot** (rule 8): profile `farm` (leaves the
place before the newest one unstaffed and walks it); options `capCircuit`; hand pay = hand worth; no
hires in a place whose goal is pending (with flat prices it filled Microcentro with robots that took
the goal's dogs: stuck at 58/80 for 80 minutes in one try); a late hire counts the capability circuits
the place can still add. `clientOf` indexes by id (a late run is ~10% faster).

**Decisions.**
- **Caballito's abono ×1.5 → ×1.1.** With flat robot prices Caballito was ~70% of ground income at
  46 and its pay is already at the floor (1.05 × La cuadra, the "pays more in every new place" test).
- **The fit did not converge past Buenos Aires** (`pace/m3fit`, `pace/m3fit2`): I/T at each place's
  minute is dominated by the gate before it (Robots' ×10 makes Tigre and Nordelta read 87× the plan
  whatever their pay), lowering a place below 1.05 × the previous one is not allowed, and the fitted
  Argentina/Uruguay/Chile (28 / 40.6 / 199) left Drones 12 minutes late. So the fit was done by gate,
  from a minute-150 snapshot with `--pay`. Buenos Aires: La Boca 3.6, Recoleta 4.5, Belgrano 5.2,
  Microcentro 6, Puerto Madero 6.3 (Caballito 1.31 and Palermo 1.38 at the floor). **§13 risk 1
  fallback for the Robots era:** Argentina, Uruguay and Chile keep the fold (52.6 / 93.4 / 249) and
  Tigre/Nordelta too (10.7 / 26.7); its tolerance is 6 minutes. **The countries after Chile ×6**
  (Paraguay 1,990 … Guayanas 170,000): at the fold a robot there paid back in ~4 hours next to air
  units, the bot left Paraguay to Guayanas empty and Mars was not reached by 540. **The Moon, its
  crater bases and Mars ×1.5** (Luna 182,000, bases 190,500–237,000, Mars 2.66M): the least that keeps
  the Moon over the Guayanas; ×2.5 took Mars to 432.
- **Plan B (air untouched).** No curve row was raised: Globos, Drones and Franquicia are not late
  (Globos is early because the ground is, before any sky). The sky is the problem: 67–80% of income in
  240–300 and 93–97% in 300–360 (plan 22–28%), then 0 from 390 (plan 19, 9). Risk 3 for the air thread.

**Acceptance.** Default bot, three seeds (`pace/m3`, `pace/m3-s2`, `pace/m3-s3`):

| Gate | Plan | M2 mean | M3 s1 / s2 / s3 | M3 mean | vs plan |
|---|---|---|---|---|---|
| palermo | 45 | 46.7 | 44.0 / 45.4 / 45.9 | 45.1 | +0.1 ✓ |
| agencia | 75 | 76.4 | 74.0 / 76.3 / 76.1 | 75.5 | +0.5 ✓ |
| nordelta | 120 | 123.0 | 119.7 / 122.5 / 122.2 | 121.5 | +1.5 ✓ |
| robots | 160 | 158.2 | 155.2 / 157.9 / 157.7 | 156.9 | −3.1 (6 allowed, fallback) |
| globos | 220 | 202.3 | 197.9 / 201.5 / 200.4 | 199.9 | −20.1 (early; fold kept) |
| drones | 255 | 245.7 | 246.9 / 252.4 / 249.4 | 249.6 | −5.4 (early ✓ Plan B) |
| franquicia | 300 | 298.6 | 301.9 / 303.3 / 303.8 | 303.0 | +3.0 ✓ (≤ +3) |
| clones | 355 | 335.8 | 354.6 / 360.0 / 356.4 | 357.0 | +2.0; M2 +21.2 ✗ |
| espacio | 410 | 382.5 | 394.7 / 399.8 / 396.9 | 397.1 | −12.9; M2 +14.6 ✗ |
| Mars | 480 | 459.7 | 439.6 / 444.9 / 442.1 | 442.2 | −37.8; M2 −17.5 ✓ |

- Clones and Espacio are later than M2 but near the plan: M2 had them 20–28 minutes early "by design"
  (their parts). Mars is 17 minutes earlier than M2.
- `--profile human` (`pace/m3-human`): Mars 442.9 (+3.3 on seed 1 ✓), 29 trips ✓, 2 hand-recorded ✓.
  `--profile farm` (`pace/m3-farm`): never ahead (Palermo ties at 44.0; then +4 to +37 behind; Mars
  477.1) ✓. `squat` stops at the Drones gate ✓, but its income is 97–98% sky from 240: air is not
  tied to places (air thread). `villa` stalls before Palermo ✓.
- Hands, % per half-hour (mean): 0–30 95 (94 ✓), 30–60 20 (34 ✗), 60–90 15 (22 ✓), 90–120 9 (17 ✓),
  120–150 16 (14 ✓), 150–180 6 (11 ✓), 180–210 13 (10 ✓), 210–240 14 (9 ✓), 240–270 6 (8 ✓), 270–300
  0.3 (6 ✓). 30–60 is short because Caballito's ground is 68% of it.
- On foot opening places 44% ✓. Atendida once Completo: 45% (Bolivia) to 87% (Moon), median ~66%.
- Newest place's share 6 minutes after inauguration: in window Palermo, La Boca, Recoleta, Uruguay,
  Chile, Paraguay; out: Caballito 68, Belgrano 31, Microcentro 20, Puerto Madero 31, Tigre 20, Nordelta
  19, Argentina 72, Bolivia 36, Brasil 86, Luna 8, Marte 71; Perú to Guayanas 0 (the bot staffs them
  after the sky purchases).
- Buying rhythm 10–300: longest stretch 8.5–8.9 minutes ✗ (saving for Agencia at 67–74 and for
  Paraguay at 208–217); thin 10-minute windows at 70, 190, 210, 290.
- No NaN/Inf. Tests 349 passed (50 data-driven skips, as before); typecheck clean.

For M4: the sky (risk 3) decides 240–390 and the ground cannot be fitted under it; Robots-era places
over their window (Argentina 72%); hands 30–60; walls before Agencia and Paraguay; the bot staffs a new
country late when air units out-score it; a person can still hire robots in a place whose goal is
pending (the bot no longer does).

### M4 · La compu and GuauSap (16 Dec)

Built. **Devices** (`config/devices.ts`, `config/progression.ts`): the ladder after El celu is **La Guía**
(Palermo era, minute 58, $300k), **La compu** (Agencia, 78, $8M) and **La oficina** (Nordelta, 128,
$200M); a toast for each (`dev.bought`). **La Guía** (`ui/Guia.ts`): the map as the tree (named links,
"Falta: …", a **Plano** per place: circuits "Circuito N · M puertas", in use/free, doors atendida / pide
paseo / sin recorrido, the crew, "Atendida N%"), and **la ruta de autor**: record a closed loop in an
inaugurated place with a robot, then a **60 s trial** against the place's income before it (kept at par
or better: ★ 0%, ★★ +15%, ★★★ +35%; else the robot goes back to its circuit; a new author gives the old
one the circuit it left). **La compu** (`ui/Compu.ts`): **la planilla** (every place in a row: stars,
crew, $/min, atendida, next robot's price, "rinde" on the planned coverage curve 31/56/75/89/97/100%,
payback, policy), **"Contratar todo lo que alcance"** and **"Completar"** per place (best payback
first, never spending **el ahorro**), the **Pedidos** tab. **Coordinador** = a **policy** per place (a
mano / hasta cubierto / hasta completo: hires once a second, completo also buys the capability
circuits, never below el ahorro, which is a sum or "la próxima etapa"). **GuauSap** (`sim/inbox.ts`,
`ui/Inbox.ts`, the celu's GuauSap tab): **estado** slips per place (go / inaugurate / hire / equip, E
does it, Q dismisses; nothing when a policy covers it or the verb is locked), **pedidos** with La compu
(N walks of a breed in a place within 4–6 min, ≤3 offered, ≤2 active, pay 15–25 s of company income),
**oportunidades** with La oficina (VIP, Se busca, Sin colectivos, Carpinchos: from here or in person,
the first in person ×2 and a figurita; one at a time, none in the 5 min after opening a place). Caps:
≤3 slips on screen, one per 90 s, loud ones first. **Five stars per place** (`sim/stars.ts`): Pionero,
Inaugurado, Completo (stamped), Razas, Autor; shown in the planilla, the celu and La Guía. **Serie A**: a
card on the Robots gate, signed (free) once 5 places are cubiertos (half their circuits staffed). Hiring
in person is locked while a place's pioneer goal is pending (`hireLock 'goal'`, "Primero el objetivo
del lugar"). Keys E/Q/C/G/P/M/Esc. **Save v11** (policies, el ahorro, Completo stamps, authors, legacy
stars/firsts; a trial in progress saves as the route before it; v10 migration tests). **Bot** (rule 8):
buys devices, signs Serie A, every inaugurated place to "hasta completo" (el ahorro = what it saves
for), accepts every pedido, answers oportunidades from the desk (`engaged` goes in person only for a
first time with no goal pending).

**Decisions.**
- Hiring in a place whose goal is pending: locked in person too (the bot already didn't; robots took
  the goal's dogs). The celu/planilla show why.
- Pedido pay 15–25 s (spec 20–40): 20–40 gave 7.6% / 11.6% of company income from 78 / 128.
- Fiestas and especialidades: not built (M5a). The +25% cap on a ruta de autor's gain is not enforced.
  The inbox is not saved (it refills in a minute).
- **Pay** (the device waits make the Agencia gate cheaper; the desk adds 5–11% from 78): La Boca 3.6→3,
  Recoleta 4.5→3.8, Belgrano 5.2→4.4, Microcentro 6→5.1, Puerto Madero 6.3→7; the Robots gate wait
  4→3 (Serie A is now part of it); the countries after Chile: Paraguay, Bolivia, Brasil ×0.7, Perú to
  Guayanas ×0.85 (mirrored in `cities.ts`; districts scaled). Monotonic as before.
- **The `--fit` pass** (`pace/m4fit`, 330 min) again did not converge past Buenos Aires (Nordelta "not
  earning by its minute", Paraguay pushed to 4,580): its values put Robots at 146.5 (−10 vs M3). Not
  applied; the fit was done by gate with `--pay`, three seeds each try.

**Acceptance.** Default bot, three seeds (`pace/m4`, `pace/m4-s2`, `pace/m4-s3`):

| Gate | M3 mean | M4 s1 / s2 / s3 | M4 mean | vs M3 |
|---|---|---|---|---|
| palermo | 45.1 | 44.0 / 45.4 / 45.9 | 45.1 | 0 ✓ |
| agencia | 75.5 | 71.5 / 73.2 / 73.4 | 72.7 | −2.8 ✓ |
| nordelta | 121.5 | 122.5 / 119.4 / 124.0 | 122.0 | +0.5 ✓ |
| robots | 156.9 | 159.0 / 155.6 / 160.5 | 158.4 | +1.5 ✓ |
| globos | 199.9 | 199.3 / 196.5 / 201.7 | 199.2 | −0.7 ✓ |
| drones | 249.6 | 249.3 / 247.1 / 251.9 | 249.4 | −0.2 ✓ |
| franquicia | 303.0 | 300.2 / 297.9 / 302.4 | 300.2 | −2.8 ✓ |
| clones | 357.0 | 358.3 / 355.4 / 360.2 | 358.0 | +1.0 ✓ |
| espacio | 397.1 | 398.8 / 396.6 / 399.6 | 398.3 | +1.2 ✓ |
| Mars | 442.2 | 443.8 / 442.7 / 445.1 | 443.9 | +1.7 ✓ |

- `afar` Mars 446.6 (+2.8 on seed 1 ✓), presence 0 s ✓; `engaged` 437.4 (−6.4, ahead), presence 72 s
  (≤1107 ✓, 4 in person); `human` 445.6, 27 trips, 2 hand-recorded.
- Engine (pedidos + oportunidades) % of company income: from 78 5.0–7.4 (target 5 ± 3 ✓), from 128
  8.2–11.0 (8 ± 3 ✓). 71–72 pedidos done, 0 expired; 29–30 oportunidades. Slips ≤22/h (≤40 ✓), ≤3 on
  screen (tested). Serie A signed at 151–157. Policy hires 76–99.
- With the M4 pay before the late-country cut (`pace/m4-squat`, `-villa`, `-farm`): squat stops at the
  Drones gate ✓, villa stalls before Palermo ✓, farm never ahead (Palermo ties, Mars 462.3) ✓.
- No NaN/Inf. Tests 372 passed (50 data-driven `runIf` skips, as before; 20 in `tests/desk.test.ts`);
  typecheck clean.

For M5a: fiestas (constants in `INBOX`, not generated), especialidades, the ruta de autor's +25% cap,
saving the inbox; "hold E 0.3 s" for bulk actions was not built; engine share is near the top of its
band after 128 on two seeds (11%), so fiestas should come with a smaller pedido share.

### M5a · Capability rules, batch a (16 Dec)

**Pacing was not re-measured.** By the user's change of plan there were no three-seed runs, no
profile runs (human/afar/engaged) and no `--fit` pass; the only run is one smoke check to minute 200
(`pace/m5a-smoke`, seed 1). Gates and pay are as M4 left them.

Built. `src/sim/caps/` (one file per rule, `CapRule`: `step`, `walkMul`, `estimate`, `placeGain`),
`sim.caps` (class `Caps`), knobs in `src/config/capRules.ts`. `CAPS[...].flat` is false for the eight,
so `capabilityMul` and `circuitMul` no longer apply their flat lift or weight (LA LÍNEA keeps ×1.2;
batch b stays flat).
- **CANILES**: bought in a place, a canil in its biggest plaza (two in a place of 12 circuits); 40 dogs
  a minute go through it and pay ×2. Six robots walk 100–200 dogs a minute (measured), hence 40, not
  03's 12. Not offered where there is no plaza.
- **LA POSTAL**: every landmark of an inaugurated place gathers a group of visitors every 18 s (5 at
  most); a robot passing within 112 px, or your pack with 6 dogs, cashes 6 walks each.
- **CLIENTELA PREMIUM**: PH and edificio doors pay ×1.5 where bought (by hand too). **Especialidades**
  (La oficina): Volumen or **Boutique** per place (robots skip the casas, plates ×1.6), 60 s reforma.
- **FESTEJOS**: the fiesta calendar in GuauSap (`inbox.stepFiesta`): every 12 min, 3 min long, 2 min
  notice; host = the inaugurated place that waited longest (never hosted first, Villa then the
  chain); pays 105 s of company income × the host's atendida at the end (×1.25 if every place is
  Completo); the first fiesta you attend in a place +45 s and a figurita. Real names per place, text only.
- **HORA PICO**: the mediodía clock (every 180 s, 36 s, 8 s warning; a HUD strip). Each block with a
  shop or an edificio orders a paseo exprés; the first line that passes takes it. A mediodía is worth
  60 s of the place's walk income split among its orders, so a place earns by the share of its blocks
  its lines pass ("capturado 7/9").
- **CONTRATOS**: bought in a place, its four tallest towers (5 floors or more) sign; at each mediodía's
  end a tower whose block took its order pays 20 s of the place's walk income. Not offered where
  there are no towers (Recoleta, La Boca, Tigre, Nordelta).
- **LANCHAS**: a line within 48 px of water has a pier: its walks pay ×2. On today's map the lines of
  La Boca and Puerto Madero do not reach the water; Palermo, Tigre and Nordelta do.
- **INVERSORES**: the Semilla, 3 minutes of company income once at Nordelta's goal (engine).
- M4's leftovers: the ruta de autor gives a place at most +25% (`authorCap`); GuauSap is saved;
  E is held 0.3 s on a slip that spends money; pedidos pay 10–16 s (was 15–25: the fiesta takes the room).
- **Save v12**: the inbox (messages, clocks relative to now, fiesta hosts, what it paid) and each
  place's especialidad (with the reforma's seconds left). v11 loads with an empty inbox, Volumen everywhere.
- **Bot** (rule 8): values a capability circuit by its rule's `placeGain`; with La oficina sets each
  premium place to the especialidad that pays more; `engaged` goes to a place's first fiesta when no
  goal is pending. **Pace** reports `summary.capRules` (flat, mean estimate, measured, by 30 min);
  `scripts/capProbe.ts <snapshot> <minutes>` prints each rule by place.
- UI: HUD strips (mediodía, fiesta), fiesta slips and toasts, the calendar and especialidad in La
  compu, rule lines in La Guía's plano, canils drawn outside Palermo, floats on rule payouts
  (strings in `src/i18n/capStrings.ts`).

Smoke run (seed 1, to 200): rule factors, flat → measured (mean estimate): caniles 1.30 → 1.11 (1.28),
postal 1.25 → 1.43 (1.36), premium 1.40 → 1.39 (1.42), festejos 1.15 → 1.23 (1.13; on company income),
horaPico 1.30 → 1.28 (1.31), contratos 1.40 → 1.38 (1.34), lanchas 1.20 → 1.05 (1.14). Inside 25% of
the flat effect: premium, horaPico, contratos, festejos' estimate. Out: caniles low over the run (a
canil saturates as places grow), postal high, lanchas low. Gates on that seed: palermo 44.0, agencia
69.3 (M4 71.5), nordelta 116.5 (122.5), robots 159.0 (159.0). Engine % of company income: 78–128 17.4,
128+ 28.4 (the Semilla and the fiestas; plan 9–16).

For M5b/M6: measure M5a properly (three seeds, profiles, the fit by gate) before tuning; caniles,
postal and lanchas need their knobs (canil size, walks per postal, pier reach); engine share is high
(lower `fiestaSeconds` or pedidos further); presence for `engaged` now counts fiestas (≤ 1,107).
