# 03 · Places and capabilities: what each place gives the whole business

Role: place and capability designer. This document says what each of the 23 places gives the
company, how those capabilities gate the eras and each other, and where each one falls in the
8 hours.

What this rests on:

- **Read:** `src/config/local.ts`, `src/sim/local.ts`, `src/config/progression.ts`,
  `src/config/stages.ts`, `src/config/upgrades.ts`, `src/config/empire.ts`, `src/config/cities.ts`,
  `src/config/economy.ts`, `src/config/breeds.ts`, `src/sim/world.ts`, `src/sim/clients.ts`,
  `src/sim/bot.ts`, `src/world/eras.ts`, the headers of every map file, and the last
  `pace/pace.json` (generated 2026-12-15). File references are to the main checkout.
- **Measured** with a read-only script over `WORLD` and `buildClients`: doors, plazas, landmarks,
  shops, edificio blocks, tall buildings, water, sand and ciclovía tiles per place, and clients
  per breed (Appendix A).
- **Checked:** every proposed tree edge against the planned minutes and against the last bot
  run (section 5.3). The graph in 5.1 parses with Mermaid 12.4.1 (33 nodes, 43 links, 10
  frames); I did not look at the rendered picture.
- **Cross-read**, after designing this: the audit (01), the genre research (02), the economy
  model (04, which arrived at 23:26, last of all), the compu design (05) and the ideas document
  (06). Section 14 says where we agree, what I changed because of them and what still has to be
  merged. The largest changes: three gate edges taken from 04's key chain, Premium redefined as
  05's Boutique, goals sized in places cubiertos against measured coverage, and Trato humano
  rewritten because my first version took budget away instead of adding it.
- **Not done:** nothing here was simulated. Every multiplier in this document is a tuning target,
  not a result. I counted map features and which doors a block circuit reaches, not what a line
  with stops would earn.

**The code and the pace report moved while I was finishing.** Every `file:line` here, and every
"today", describes the main checkout as it stood until about 23:05 (local) on 2026-12-15. That
is the tree the other documents cite and the one that produced the full bot run all of us
quote (`pace/pace.json`, generated 20:02 local, Mars at 479.3). From 23:05 another thread's
late-game work started landing in it: cloning lines per breed group, a purchase per country
called "Firulaisear", rocket parts, four crater bases on the Moon, new planned minutes for the
Moon and Mars, and a different curve from minute 300 on. `pace/pace.json` was overwritten at
least seven times between 23:10 and 00:10 the next morning: twice by runs of the new tree up
to minute 330, and five times by partial runs that start from a snapshot at minute 330 and
reach Mars anywhere between minute 412 and minute 538. The planning file was still being
edited at 00:10, three minutes before my last look. Three consequences:

- Line numbers in at least eight files no longer match. Appendix C gives the shifts. I measured
  them at 23:10 and again at 23:58, with the same result. Each reference names its function or
  constant, so search by name.
- The full 20:02 run is no longer on disk. I took its numbers before 23:10, and from the audit
  where I say so. Its first 330 minutes can still be checked: the run of the new tree that was
  on disk at 23:53 has the same minutes for 24 of the 34 edges of section 5.3, four of the five
  binding ones among them, and the same hire counts I size goals against. The other ten edges
  have their dependent after minute 330 and rest on the 20:02 run alone. The partial runs of
  the new tree already disagree with it there (section 7.4).
- Sections 7.2 and 7.3 describe Clones and Espacio as they were. Section 7.4 says how the new
  work relates to them. I read it five times between 23:10 and 00:13, found something changed
  each time, and did not analyse it.

Three things I take from the other documents:

- **Cubierto and completo.** A place is *cubierto* when at least half of its doors are on a
  line, and *completo* when its demand is served. The meter for the second is 05's *demanda
  atendida* (the share of time a place's unlocked clients are not waiting, over the last 60 s)
  and the stamp is its SATURADO, proposed there at 85% for a full minute. The thresholds belong
  to the demand thread. Section 14.2 says why I use the weaker word for most goals.
- **La compu.** I use the name for the whole device of 05: the celu from minute ~41, la Guía
  from ~58, la compu proper from ~78, and its later rooms. Where a card says "from la compu"
  before minute 78, it means the device as it is then. Section 6 says which rows each capability
  adds to it.
- **Names.** My *línea* is 05's *recorrido de manual*. The circuit you record by hand is 05's
  *ruta de autor*.

Terms used throughout:

| Term | Meaning |
|---|---|
| Capability | What a place's infrastructure gives the whole company, in place of today's flat multiplier. |
| Línea | The standard circuit a walker follows without you recording it: the loop of a block, or one of the two other shapes in card 1. |
| Parada | A stop on a línea (canil, photo spot, pier, cable station, hub, beach). |
| Segmento | A kind of demand in a place: neighbours, tourists, premium doors, offices, contracts. |
| Nivel | A capability's level (I to III, a few go further), bought from la compu. |
| Cubierto | A place with at least half of its doors on a line. |
| Completo | A place whose demand is served: 05's SATURADO stamp. |
| A walk | The unit I size rewards in. A walker finishes 32 to 40 a minute on a block circuit, person or robot (01-audit, section 4.1); I use 36. |
| Off the gate path | A place no era gate and no other place requires. It still pays to do it. |

---

## 1. The proposal in short

1. **Today the reward for inaugurating a place is one number.** Each of the 22 infrastructures
   multiplies every walk in the game by its `inaugMul` (`placesMul`,
   `src/sim/clients.ts:316-320`; the table is `src/config/local.ts:97-122`). The 22 numbers
   multiply to about ×37,000, which is 4.6 of the 22.2 orders of magnitude the plan covers (from
   $60 a minute to about $9.7e23). That is the user's "they move the needle the same way".
2. **Keep the cycle, change the reward.** Pioneer by hand, buy the infrastructure, automate: all
   of it stays, with every local rule as it is. What the infrastructure now gives is a
   **capability**: the thing you did by hand in that place becomes something every place can do.
3. **A capability reads the map.** Caniles need a plaza at least 9 tiles wide: Uruguay has 8,
   Microcentro none. Contracts need buildings of 5 floors or more: Puerto Madero has 13, Recoleta
   none. Adoptions need casas and PHs: Tigre has no edificios, Palermo is 59% edificios. So the same
   capability is worth a lot in one place and nothing in another, and each place ends up with its
   own profile.
4. **The capabilities form the tree.** Nine of the eleven era gates and the final purchase ask
   for named capabilities, each gate for at least one from the era just before it. Fourteen
   places name the capability that opens them. A locked card says what it needs and where to
   get it: "Uruguay. Necesita: Lanchas (Tigre)".
5. **Each era has a verb**: pasear, recomendar, delegar, expandir, administrar, firmar, robotizar,
   conectar, despachar, franquiciar, clonar, lanzar (section 3).
6. **From Tigre on, the eras climb a transport ladder**: water (lancha, minute 146), road (Ruta
   40, 175), slow air (globos, 220), fast air (drones, 255), space (410).
7. **It is not a straight line.** Belgrano, Uruguay, Chile and half of Brasil are off the gate
   path. Places can be opened in any order their requirements allow. There are ten standing
   choices (section 9).
8. **The three thin eras get systems.** Franquicia: places that run themselves. Clones: three
   requirements (what to clone, who, where they live) and a lab back in Villa del Parque. Espacio:
   launches that build Mars dome by dome. The last full bot run made 19, 16 and 38 purchases in
   those eras, against 91 in Drones.
9. **Fit with the plan.** All 34 core edges respect the planned minutes. In the last full bot run
   29 of them already hold; five would bind, by 1.7 to 8.9 minutes. Two planned minutes move
   (Bolivia's and the Guayanas' infrastructure, 2 and 5 minutes earlier), and Brasil gets a
   second infrastructure.
10. **Cost.** The 22 capabilities are built from five reusable blocks (section 2.3). Until a
    capability is built it can keep today's flat factor under its new name, so the systems can
    ship one at a time.
11. **What the tree fixes by itself.** The audit's parked bot sat in one place from the Globos
    gate, never inaugurated it, and reached the next four gates 6 to 62 minutes ahead of the
    planned run (01-audit, section 4.4). With these edges it stops at the Drones gate, and the
    gate says why.
12. **What it cannot fix alone.** In the last full run the ground (walkers and robots) earned
    4.2% of the money between minutes 240 and 390; air units earned 50.5% and walks by hand
    45.3% (01-audit, section 5.1). Capabilities act on the ground. Unless the air economy is
    bounded by the map (section 8) or rebalanced by its own thread, the seven capabilities from
    Bolivia to the Guayanas would gate eras while paying almost nothing. This is the largest open
    dependency of the proposal.

---

## 2. What a capability is

### 2.1 How it works today

- Until its infrastructure is bought, automation in a place earns 10% (`preInfraAutoMul`,
  `src/config/local.ts:132`) and a walk by hand pays at least 15 s of your automatic income for a
  full pack (`pioneerSeconds`, `src/config/local.ts:143`; `pioneerFloor`,
  `src/sim/local.ts:243-246`).
- Doing the local move tags the dogs ×2 or ×3, and the tag multiplies the pioneer floor too
  (`pay`, `src/sim/local.ts:313-328`).
- Buying the infrastructure lets automation there pay in full with a local bonus, and multiplies
  every walk in the game by `inaugMul`. The toast says "inaugurated ×n"
  (`src/scenes/WorldScene.ts:624`).
- Places open in one fixed line: each needs the previous one's infrastructure (`PLACE_CHAIN`,
  `src/config/stages.ts:132-135`; `PLACE_NODES`, `src/config/progression.ts:181-185`).
- The bot values a place by that factor (`src/sim/bot.ts:412-425`) and never plays the local move
  (`src/sim/bot.ts:612-613`). The plan is therefore tuned for plain pioneer walks.
- The factor is paid whether or not anyone works in the place. In the last full run the bot
  hired nobody in Recoleta, Belgrano, Tigre or Ecuador and kept all four factors (01-audit,
  section 4.7; 05-compu, section 1.3).
- No gate asks for a place. `canAdvance` checks money only (`src/sim/world.ts:683-687`), and a
  place asks only for the previous one in the chain (`canBuyPlace`, `src/sim/world.ts:526-535`).
- What limits a place is its lines, not its walkers' packs. A walker on a block circuit
  finishes 32 to 40 walks a minute whether it is a person or a robot, because the doors on the
  circuit are the limit (01-audit, section 4.1). A place has 4 walker slots, 6 with the
  coordinator, whatever its size (`src/config/upgrades.ts:174-175`). Several numbers below are
  sized against this.

### 2.2 Three tests for a capability

1. **The pioneer activity teaches it.** The capability is the local move, generalised. You rode a
   tram between stops in Caballito; now every block has a line with stops.
2. **It reads the map.** Its value in a place depends on something you can count there.
3. **Something later names it.** A gate or a place says "Necesita: X (lugar)".

### 2.3 Five building blocks

Every capability is one of five kinds of rule. This is what keeps 22 capabilities within reach
of one developer.

| Block | What it is | Grows from | Capabilities |
|---|---|---|---|
| Parada | A stop that a línea includes when it lies within reach of its block | `Spots` (`src/sim/localSpots.ts`), dog tags (`setTag`, `src/sim/local.ts:276`), rides (`shortcut`, `src/sim/local.ts:898`) | Caniles, La Postal, Lanchas, Altura, Hubs, Orugas |
| Segmento | A layer of demand on a kind of door | Client tiers (`tierPay`, `src/config/economy.ts:39`), `adopt` (`src/sim/local.ts:560`) | Premium, Contratos, Adopciones, Linaje, Urbanismo, Colonia |
| Reloj | A company-wide clock with phases | Mars' storm cycle (`stormPhase`, `src/sim/local.ts:639`), the tram timetable (`src/sim/local.ts:989`) | Hora pico, Festejos, Pararrayos |
| Vínculo | An edge between two places that pays per cycle | The world map's vehicles (`src/ui/WorldMap.ts:28-30`) | Giras, Día en el Delta, embarques, Paseo lunar |
| Recurso | A counted stock you allocate from la compu | Walker slots (`employeeSlots`, `src/sim/clients.ts:146-148`) | Energía, concesiones, contract slots, cargas |

Two are one-offs: Inversores is a card of goals, and El Doble reuses the route recorder.

A parada is "within reach" when it lies within `stopReach` tiles of the block's perimeter. I
suggest prototyping at 8 tiles. This constant decides how much the parada capabilities are worth,
and I could not measure it without building it. 05 measured what a detour costs, in Palermo: one
person on a two-block circuit finished 17.0 walks a minute against 27.8 on a single block; a
plan of three hand-made circuits through the canil earned 35% to 61% more than the standard
plan; a careless mix of long and short circuits earned 13% to 16% less (05-compu, section 5.3).
So a stop has to be worth its detour, and the generator must be able to leave one out.

### 2.4 What stays and what changes

Stays: pioneer pay, the 10% rule, every local rule and its bonus, the price of each
infrastructure and, with two exceptions (section 5.4), its planned minute, and the local bonus
after it (`autoBonus`).

Changes:

1. `inaugMul` leaves `placesMul`.
2. The infrastructure grants the capability. The toast becomes "Inauguraste La Boca. Toda la
   empresa aprende: LA POSTAL", and la compu shows each other place gaining a row with its own
   number ("Palermo: 5 puntos de postal"). This is the moment the player sees one place change all
   the others.
3. The order of places is set by eras and capabilities, not by one chain.
4. After inauguration, nothing in that place needs you again. Anything in person is a first or a
   pleasure, never upkeep. This is 05's golden rule ("nunca vas a un lugar a hacer algo que ya
   hiciste ahí") seen from the place's side.

**What inaugurating requires.** 05 asks the capability thread to say. My answer is three things:

1. The price, as today.
2. Being in the place, as 05 recommends. Today the purchase checks only that the place is open
   and the money (`canBuyInfra`, `src/sim/local.ts:248-253`), and the world map sells it from
   anywhere.
3. The pioneer goal: the local move done by hand, about three minutes of it. A capability is
   that move made general, so the company can only learn what you have done. The count is per
   place, because one move takes 5 s and another 45: four tram rides in Caballito, ten packs
   through the canil in Palermo, ten clean passes of Caminito, three laps of Nordelta's lake.
   The button reads "Primero: cruzá la 9 de Julio con la onda verde (3 de 10)" until then.
   `LocalState.walks` already counts hand walks before the infrastructure
   (`src/sim/clients.ts:89`), and an unused string for such a counter is still in the game
   (`src/i18n/strings.ts:340`). The size is 04's (its section 6.2: about three minutes, counted
   in the local thing and not in plain walks) and 06 counts the same ten for its figurita 2. My
   first draft asked for one success; three minutes is what makes the visit long enough to
   learn the rule, and it is still one visit, which is what the user's "doing it once" asks.

When the capability arrives. Here the inauguration grants it. 04 grants it at the goal, a few
minutes earlier, and leaves the infrastructure to do one thing: hand the place to the device.
Every edge in section 5.3 passes either way, with more room in 04's version. Which is right
depends on pioneer pay. With today's rule a key must hang on the purchase, or standing in a
place you never inaugurate becomes free again (01-audit, section 4.4). With 04's rule (a pack
pays 6 s of that place's own ceiling, fading as robots take over) the goal can carry the key.

The third has a cost. The bot plays plain pioneer walks only, so it must learn one scripted move
per place or the pace run must waive the condition. The softer form, if a timed move proves
frustrating: the button is always there and the move only gilds the ribbon.

Some infrastructure names no longer match what the purchase gives. Where that happens the card in
section 6 proposes a new name (strings only). An earlier capability also solves the local robot
problem of later places: with Orugas from Brasil, robots already cross Lima's beach when you
arrive in Perú. That is a visible payoff of the tree, and it frees those later infrastructures to
be about something new.

### 2.5 How it keeps the curve

- **Same budget.** Each capability's tuning target is the factor its place has today (last column
  of the master table). The total stays near ×37,000. Part of each target arrives at
  inauguration, the rest through its levels and as the capability reaches new places.
- **Fallback.** A capability that is not built yet keeps its flat factor. The tree and la compu
  can ship first. I would give that factor the conditional form 05 proposes (its section 6.7):
  a place gives its factor in full only while at least 60% of its demand is attended. Even the
  fallback then stops paying for places nobody works in.
- **Levels fill walls.** Capability levels, Turbina, canils, contracts, franchises, densification
  steps, lightning rods and domes are all small purchases. They are planned where the last full
  run had walls: 290–299, 329–355 and ten walls between 361 and 460 (`pace/pace.json` of 20:02,
  `walls`).
- **Split, don't add.** New purchases must not lengthen the run. 05's rule for its device steps
  applies here too (its section 3.2): a capability level takes its wait out of the gate or the
  infrastructure of its own era, so planned minutes stay where they are.
- **Slot prices.** With a freer order, the n-th place you open costs the price of slot n (today's
  `city:` prices in order), whichever place it is. The same for infrastructures.

**What the budget acts on.** The targets are factors on ground income, as `inaugMul` is today.
The audit gives the rule to turn a factor into time: ×K on all income brings every purchase
forward by about 60 × log10(K) / g minutes, where g is the era's growth in orders of magnitude
per hour (01-audit, section 2.3). By that rule the 22 targets are worth 1 to 18 minutes each
(Appendix A has the table). That holds while the ground is most of the automatic income, which
is until about minute 240. From 240 to 390 it was 4.2% of the money, so in that stretch the same
targets are worth a few seconds to two minutes. Three kinds of capability keep their value there
whatever the air economy does:

- those paid in seconds of the company's automatic income: Festejos, El Doble, the investors'
  lump sums;
- those that an era gate names, which matter because the gate is closed without them;
- those that add purchases to an empty stretch: Turbina, densification, lightning rods.

The rest (Altura, Hubs, Orugas, Linaje, Urbanismo's demand, most of Energía) need the ground to
be a real share of income between Globos and Clones. Section 8 has my proposal for that; the
decision is the air thread's.

**Pioneer pay is the other half of that picture.** It follows automatic income while a place is
not inaugurated and freezes when it is, so the strongest play today is never to finish a place
(01-audit, problem 2). The gates in this tree put a limit on that: 15 of the 22 infrastructures
are named by a gate, and four more by a place. They do not remove the incentive to wait until
the gate forces the purchase. The economy thread has to make sure a capability is worth more
than the pioneer pay it ends.

---

## 3. Eras and their verbs

Each era changes what you do, and its gate says what it needs. Minutes are today's (`CURVE`,
`src/config/progression.ts:42-55`).

| Era | Minute | Verb | What you do now that you could not before | The gate needs (new) |
|---|---|---|---|---|
| Paseador | 0 | PASEAR | Walk dogs by hand | nothing |
| La cuadra | 10 | RECOMENDAR | Word of mouth, flyers, PH and edificio clients | nothing |
| Empleados | 25 | DELEGAR | Hire and record a circuit; first other place (Caballito) | nothing |
| Palermo | 45 | EXPANDIR | Carry what one place taught you to the others (caniles, postales) | La Línea (Caballito) |
| Agencia | 75 | ADMINISTRAR | La compu: every place on one screen, hire and build without travelling | La Postal (La Boca) |
| Nordelta | 120 | FIRMAR | Commit: contracts with a condition, then an investment round with goals | Premium (Recoleta) and Hora pico (Microcentro) |
| Robots | 160 | ROBOTIZAR | Every walker becomes a robot and pays ×10; a robot has pack to spare, so lines and doors are what limit a place; the world map opens | Inversores, Serie A (Nordelta) |
| Globos | 220 | CONECTAR | Join places over water and mountains | Giras (Argentina) and La Postal (La Boca) |
| Drones | 255 | DESPACHAR | Answer orders where they appear instead of walking fixed lines | Energía (Paraguay) and Altura (Bolivia) |
| Franquicia | 300 | FRANQUICIAR | Hand a finished place over: it runs itself, pays royalties and gives you its robots back | Hubs (Brasil) and 8 places cubiertos |
| Clones | 355 | CLONAR | Copy the dogs and yourself | Linaje (Perú), El Doble (Ecuador), Urbanismo (Colombia) |
| Espacio | 410 | LANZAR | Launches that carry dogs to the Moon and build Mars | Puerto espacial (Guayanas) and Pararrayos (Venezuela) |
| Viaje a Marte | 475 | MUDARSE | The last purchase | Colonia: 15 domes (Marte) |

The places of each era build the key to the next one: every gate from Palermo on asks for at
least one capability from the era before it. Agencia's barrios give Premium and Hora pico,
which open the corporate world of the Nordelta era. That era's three places give contracts,
river logistics and investors, which open Robots. And so on to the spaceport.

What CONECTAR and DESPACHAR mean for balloons and drones belongs to the air thread. Section 8 has
my proposal for it.

---

## 4. Master table of places

"Target" is the place's factor today (`src/config/local.ts:99-121`), kept as the tuning target
of its capability. Counts are measured (Appendix A).

| # | Place | Opens / inaugurated | Capability | What changes in every place | It reads | Requires | Unlocks | Target |
|---|---|---|---|---|---|---|---|---|
| 0 | Villa del Parque | 0 | Boca a boca | The base loop. Home of la compu and, at Clones, of the lab | doors | nothing | everything | base |
| 1 | Caballito | 35 / 40 | **La Línea** | A standard circuit per block; hire into any place without travelling; lines have stops | blocks | Empleados | Palermo era | ×1.15 |
| 2 | Palermo | 45 / 55 | **Caniles** | Build a canil in any plaza 9+ tiles wide; dogs through it pay ×2 | 73 plazas that fit one | its gate | Recoleta; Guardería | ×1.3 |
| 3 | La Boca | 62 / 70 | **La Postal** | Visitors at landmarks tip big packs | 198 landmarks | Palermo era | Agencia; Globos | ×1.15 |
| 4 | Recoleta | 80 / 88 | **Clientela Premium** | A mode per place: skip the casas, PH and edificio doors pay ×1.5 | 793 PH and edificio doors | Caniles | Nordelta era | ×1.2 |
| 5 | Belgrano | 95 / 103 | **Festejos** | Every 150 s one place celebrates and pays up to 30 s of company income | coverage | Agencia | off the gate path | ×1.2 |
| 6 | Microcentro | 110 / 116 | **Hora pico** | A company clock: shops and edificio blocks order express walks at midday; a flying squad | 165 shops, 198 edificio blocks | Agencia | Nordelta era | ×1.25 |
| 7 | Puerto Madero | 125 / 132 | **Contratos** | Buildings of 5+ floors sign a contract that pays a fee every midday | 128 tall buildings | Premium, Hora pico | Nordelta | ×1.25 |
| 8 | Tigre | 140 / 146 | **Lanchas** | Pier stops wherever there is water; lines that chain small blocks; the first excursion link | water in 15 places; blocks of one door | Nordelta era | Uruguay, Paraguay, Guayanas | ×1.3 |
| 9 | Nordelta | 150 / 155 | **Inversores** | Rounds with goals; Serie A pays for Robots; a term sheet to choose | company goals | Contratos | Robots | ×1.5 |
| 10 | Argentina | 165 / 175 | **Giras** | Links between two places that pay every cycle | pairs of places | Robots | Chile, Bolivia; Globos | ×1.5 |
| 11 | Uruguay | 185 / 195 | **Trato humano** | Robots share a mate at the door: postales, premium doors and contracts pay double | people-facing segments | Lanchas | off the gate path | ×2 |
| 12 | Chile | 205 / 212 | **Adopciones** | Street dogs are placed in homes with room: two per casa, one per PH | 966 casas, 378 PHs | Giras | off the gate path | ×2 |
| 13 | Paraguay | 225 / 232 | **Energía** | Megawatts: extra robot slots in the places you choose | doors per place | Lanchas | Brasil; Drones | ×1.5 |
| 14 | Bolivia | 240 / 245 (247 today) | **Altura** | Robots ride every cable car and work at altitude; lines go up a hill and back | rides on 6 maps; 110 doors no block circuit reaches | Giras | Perú, Ecuador, Colombia; Drones; Luna | ×1.5 |
| 15 | Brasil | 260 / 270 and 285 | **Hubs** and **Orugas** | One stop collects an edificio block and the facing sides of its neighbours; robots and dogs on beaches | 198 edificio blocks; sand in 7 places | Energía | Franquicia (Hubs) | ×3 |
| 16 | Perú | 305 / 312 | **Linaje** | Breeds are registered: ×2 each, and only then clonable | 31 breeds | Altura | Clones | ×2 |
| 17 | Ecuador | 320 / 330 | **El Doble** | A recorded copy of you works a place for good | your own play | Altura | Clones | ×1.5 |
| 18 | Colombia | 340 / 347 | **Urbanismo** | Per place: three densification steps and a ciclovía | blocks | Altura | Clones; Venezuela | ×2 |
| 19 | Venezuela | 360 / 368 | **Pararrayos** | A storm clock: each storm charges one rod per place | one rod per place | Urbanismo | Espacio; Mars | ×1.5 |
| 20 | Guayanas | 380 / 385 (390 today) | **Puerto espacial** | Launches | embarques | Lanchas | Espacio | ×1.5 |
| 21 | Luna | 410 / 420 | **Paseo lunar** | Each launch lands a pack from every connected place | launches | Espacio, Altura | Marte | ×3 |
| 22 | Marte | with a rocket / 440 | **Colonia** | 15 domes, built by launches | launches | Luna, Cohete, Pararrayos | Viaje a Marte | ×3 |

---

## 5. The tree

### 5.1 Graph

Boxes are places with their inauguration minute and capability. Each frame is an era with its
verb. A thick arrow means "this era gate requires it". A thin arrow means "this place requires
it". Dashed boxes are off the gate path.

```mermaid
flowchart TD
  classDef gate fill:#fff3c4,stroke:#8a6d00,stroke-width:2px,color:#111
  classDef cap fill:#e7f3e7,stroke:#2f6f3a,color:#111
  classDef opt fill:#eceff8,stroke:#55608a,stroke-dasharray:5 3,color:#111

  subgraph S1["Empleados (25) · DELEGAR"]
    CAB["Caballito 40<br/>LA LÍNEA"]
  end
  subgraph S2["Palermo (45) · EXPANDIR"]
    G2{{"Puerta Palermo"}}
    PAL["Palermo 55<br/>CANILES"]
    BOC["La Boca 70<br/>LA POSTAL"]
  end
  subgraph S3["Agencia (75) · ADMINISTRAR"]
    G3{{"Puerta Agencia"}}
    REC["Recoleta 88<br/>PREMIUM"]
    BEL["Belgrano 103<br/>FESTEJOS"]
    MIC["Microcentro 116<br/>HORA PICO"]
  end
  subgraph S4["Nordelta (120) · FIRMAR"]
    G4{{"Puerta Nordelta"}}
    PMA["Puerto Madero 132<br/>CONTRATOS"]
    TIG["Tigre 146<br/>LANCHAS"]
    NOR["Nordelta 155<br/>INVERSORES"]
  end
  subgraph S5["Robots (160) · ROBOTIZAR"]
    G5{{"Puerta Robots"}}
    ARG["Argentina 175<br/>GIRAS"]
    URU["Uruguay 195<br/>TRATO HUMANO"]
    CHI["Chile 212<br/>ADOPCIONES"]
  end
  subgraph S6["Globos (220) · CONECTAR"]
    G6{{"Puerta Globos"}}
    PAR["Paraguay 232<br/>ENERGÍA"]
    BOL["Bolivia 245<br/>ALTURA"]
  end
  subgraph S7["Drones (255) · DESPACHAR"]
    G7{{"Puerta Drones"}}
    BRH["Brasil 270<br/>HUBS"]
    BRO["Brasil 285<br/>ORUGAS"]
  end
  subgraph S8["Franquicia (300) · FRANQUICIAR"]
    G8{{"Puerta Franquicia"}}
    PER["Perú 312<br/>LINAJE"]
    ECU["Ecuador 330<br/>EL DOBLE"]
    COL["Colombia 347<br/>URBANISMO"]
  end
  subgraph S9["Clones (355) · CLONAR"]
    G9{{"Puerta Clones"}}
    VEN["Venezuela 368<br/>PARARRAYOS"]
    GUY["Guayanas 385<br/>PUERTO ESPACIAL"]
  end
  subgraph S10["Espacio (410) · LANZAR"]
    G10{{"Puerta Espacio"}}
    LUN["Luna 420<br/>PASEO LUNAR"]
    MAR["Marte 440<br/>COLONIA"]
    FIN(["Viaje a Marte 475"])
  end

  G2 --> G3 --> G4 --> G5 --> G6 --> G7 --> G8 --> G9 --> G10

  CAB ==> G2
  CAB --> BOC
  BOC ==> G3
  PAL --> REC
  REC ==> G4
  MIC ==> G4
  REC --> PMA
  MIC --> PMA
  PMA --> NOR
  NOR ==> G5
  TIG --> URU
  TIG --> PAR
  TIG --> GUY
  ARG --> CHI
  ARG --> BOL
  ARG ==> G6
  BOC ==> G6
  PAR ==> G7
  BOL ==> G7
  PAR --> BRH
  BRH --- BRO
  BOL --> PER
  BOL --> ECU
  BOL --> COL
  BOL --> LUN
  BRH ==> G8
  PER ==> G9
  ECU ==> G9
  COL ==> G9
  COL --> VEN
  VEN ==> G10
  GUY ==> G10
  VEN --> MAR
  LUN --> MAR
  MAR ==> FIN

  class G2,G3,G4,G5,G6,G7,G8,G9,G10,FIN gate
  class CAB,PAL,BOC,REC,MIC,PMA,TIG,NOR,ARG,PAR,BOL,BRH,PER,ECU,COL,VEN,GUY,LUN,MAR cap
  class BEL,URU,CHI,BRO opt
```

How to read it as a player. Minimum path to Mars: Caballito, Palermo, La Boca, Recoleta,
Microcentro, Puerto Madero, Nordelta, Argentina, Tigre (by Paraguay at the latest), Paraguay,
Bolivia, Brasil's Hubs, Perú, Ecuador, Colombia, Venezuela, Guayanas, Luna, Marte. Belgrano,
Uruguay, Chile and Brasil's Orugas are yours to time or skip.

### 5.2 Two seeds from the user's list that I moved, and why

- **"Bolivia: batteries for Globos."** Bolivia opens at minute 240, after the Globos gate at 220,
  so it cannot gate that era without reordering the continent. Balloons do not run on batteries
  either; drones do. Bolivia's batteries now gate **Drones** (planned 247 against 255) together
  with Paraguay's power, and they are also what Moon robots need. Globos is gated by what a
  sightseeing flight needs: routes between places (Giras) and things to look at (La Postal).
- **"Brasil: logistics for Drones."** Brasil opens at 260, after the Drones gate at 255. Its
  logistics (one stop per block, drawn as a helipad) now gate **Franquicia**, because a place
  that collects its dogs by itself is what can run unattended. I still propose to the air thread
  that drones dispatch from those helipads (section 8).

If the user prefers the seeds as written, the alternative is to swap Bolivia into the Robots era
(open 185, inaugurate 195, before Uruguay and Chile) and to open and inaugurate Brasil before
the Drones gate. That brings Bolivia 55 minutes forward, pushes Uruguay, Chile and Paraguay one
slot back (15 to 20 minutes each), and moves Brasil about 15 minutes forward into the Globos
era, which changes the era its district belongs to. I do not recommend it.

06-ideas noticed the same clash and offers a third way: let Bolivia gate the Taller, not the
era. `unit:taller` is planned at 225 (`src/config/progression.ts:239`) and Bolivia's
infrastructure at 247, so that edge fails the same test by 22 minutes, and the Taller belongs to
the air thread (section 8).

### 5.3 The edges, checked

These are the `requires` to add to `NODES` (`src/config/progression.ts:193-260`). "Binding" means
the edge can actually stop a player. "Implied" means the era ladder already guarantees it, so it
costs nothing and only serves as the reason shown on the card. The last two columns compare the
requirement with its dependent, in the plan and in the last full bot run (`pace/pace.json` of
20:02).

`NODES` only plans and prices. The sim keeps its own checks and they must learn the same edges:
`canAdvance` looks at money only (`src/sim/world.ts:683-687`), and `canBuyPlace` at the previous
place in the chain (`src/sim/world.ts:526-535`; `placeAfter`, `src/config/stages.ts:152-156`).

| Node | New requirement | Kind | Plan (min) | Last bot run (min) |
|---|---|---|---|---|
| `stage:palermo` | `infra:caballito` | binding | 45 after 40 | 45.1 before 46.9, **binds by 1.8** |
| `stage:agencia` | `infra:laboca` | binding | 75 after 70 | 71.5 before 73.2, **binds by 1.7** |
| `stage:nordelta` | `infra:recoleta` | binding | 120 after 88 | 122.7 after 97.7, holds |
| `stage:nordelta` | `infra:microcentro` | binding | 120 after 116 | 122.7 before 125.9, **binds by 3.2** |
| `stage:robots` | `infra:nordelta` | binding | 160 after 155 | 157.0 after 150.6, holds |
| `stage:globos` | `infra:argentina` | binding | 220 after 175 | 207.6 after 173.2, holds |
| `stage:globos` | `infra:laboca` | implied | 220 after 70 | holds |
| `stage:drones` | `infra:paraguay` | binding | 255 after 232 | 248.0 after 222.7, holds |
| `stage:drones` | `infra:bolivia` | binding | 255 after 247 | 248.0 before 250.0, **binds by 2.0** |
| `stage:franquicia` | `infra:brasil` (Hubs) | binding | 300 after 270 | 302.7 after 270.9, holds |
| `stage:clones` | `infra:peru` | binding | 355 after 312 | 355.1 after 311.3, holds |
| `stage:clones` | `infra:ecuador` | binding | 355 after 330 | 355.1 after 320.8, holds |
| `stage:clones` | `infra:colombia` | binding | 355 after 347 | 355.1 after 337.4, holds |
| `stage:espacio` | `infra:guianas` | binding | 410 after 390 | 402.2 before 411.1, **binds by 8.9** |
| `stage:espacio` | `infra:venezuela` | binding | 410 after 368 | 402.2 after 380.4, holds |
| `up:marte` | `infra:marte` | binding | 475 after 440 | 479.3 after 477.4, holds |
| `city:laboca` | `infra:caballito` | implied | 62 after 40 | holds |
| `city:recoleta` | `infra:palermo` | binding | 80 after 55 | 75.7 after 57.5, holds |
| `city:puertomadero` | `infra:microcentro` | implied | 125 after 116 | holds |
| `city:puertomadero` | `infra:recoleta` | implied | 125 after 88 | holds |
| `city:nordelta` | `infra:puertomadero` | binding | 150 after 132 | 145.8 after 135.5, holds |
| `city:uruguay` | `infra:tigre` | binding | 185 after 146 | 175.9 after 144.0, holds |
| `city:chile` | `infra:argentina` | binding | 205 after 175 | 192.7 after 173.2, holds |
| `city:paraguay` | `infra:tigre` | binding | 225 after 146 | 215.7 after 144.0, holds |
| `city:bolivia` | `infra:argentina` | implied | 240 after 175 | holds |
| `city:brasil` | `infra:paraguay` | implied | 260 after 232 | holds |
| `city:peru`, `city:ecuador`, `city:colombia` | `infra:bolivia` | implied | 305, 320, 340 after 247 | hold |
| `city:venezuela` | `infra:colombia` | implied | 360 after 347 | holds |
| `city:guianas` | `infra:tigre` | implied | 380 after 146 | holds |
| `infra:luna` | `infra:bolivia` | implied | 420 after 247 | holds |
| `infra:marte` | `infra:venezuela` | implied | 440 after 368 | holds |
| `up:guarderia` | `infra:palermo` | binding | 105 after 55 | 109.1 after 57.5, holds |

That is 34 edges. All 34 pass the test that a requirement is planned no later than what depends
on it (`tests/pace.test.ts:75`). In the last full run 29 hold and five bind. Three of the five
are the Palermo, Agencia and Nordelta gates, by 1.8, 1.7 and 3.2 minutes: the bot bought those
infrastructures just after the gate, and would now buy them just before. The other two are
Drones, by 2.0, and Espacio, by 8.9.

What this check does and does not show. The run was played under today's economy and today's
single chain, so it shows that the new edges ask for almost nothing the bot does not already do
in that order. It says nothing about whether the new capabilities deliver the income the plan
expects. That needs `bun run pace` once they exist.

The 20:02 file has since been overwritten (the note at the top). At 23:53 the file on disk was
a run of the changed tree up to minute 330. I compared it with this table: the 24 edges whose
dependent falls before minute 330 have the same minutes, the four binding ones included. The
other ten cannot be re-read.

What the edges do to the runs the audit measured (01-audit, section 4):

- **Parked in one place.** Its bot stood in Paraguay from the Globos gate, never bought the
  infrastructure, opened nothing else, and still reached the Drones, Franquicia, Clones and
  Espacio gates 6, 24, 46 and 62 minutes ahead of the planned run. With these edges it stops at
  the Drones gate, which reads "Necesita: Energía (Paraguay) y Altura (Bolivia)".
- **Never opening the next place.** The same answer: the next gate that names a capability is
  closed, and says which place has it. Today the cost only shows in the last 19 minutes.
- **Never staffing an old place.** A bot that hired only where it stood finished 22 minutes
  earlier than the plan. The edges do not change that by themselves. What does is the count of
  places cubiertos that Serie A, the contract slots and the Franquicia gate ask for (cards 7 and
  9, section 7.1).

The existing edges stay: each place still needs its era, and Mars still needs the Moon and a
rocket (`src/config/progression.ts:189-190`). The edge "each place needs the previous place's
infrastructure" goes away.

### 5.4 Planned minutes that move, and new nodes

| Change | From | To | Why |
|---|---|---|---|
| `infra:bolivia` | 247 | 245 | Leaves 10 minutes before the Drones gate. The bot bought it at 250.0. |
| Brasil, second infrastructure (new node) | none | 285 | Orugas. Gives the long Drones era a second pioneer cycle, inside the 290–299 wall. |
| `infra:guianas` | 390 | 385 | Espacio now needs it. The bot bought it at 411.1, late like everything after 360. `city:guianas` stays at 380: opening it earlier would break the pinned rule that the Moon's infrastructure comes within 40 minutes of the last place opening (it is at exactly 40 today). |

Tests and checks that change on purpose (the audit's question 8). The pinned plan tests are in
`tests/pace.test.ts`, under "places: one at a time":

| What | Where | Change |
|---|---|---|
| A gate needs only money | `canAdvance`, `src/sim/world.ts:683-687` | It also checks the infrastructures in its `requires`. |
| A place needs the previous place's infrastructure | `PLACE_NODES`, `src/config/progression.ts:181-185`; `placeAfter`, `src/config/stages.ts:152-156`; `canBuyPlace`, `src/sim/world.ts:526-535` | Replaced by the edges of 5.3. `PLACE_CHAIN` stays as the planned order. |
| One infrastructure per place | `LocalState.infra` is one boolean, `src/sim/clients.ts:87`; the test loops `infraCost(a)` over every rule area | Brasil needs a second flag and a second node, and a save migration. |
| A place's price is its own node's | the test "is what the configs charge" | Only if slot prices are adopted (section 2.5). |
| Not changed | the tests "opens a new place roughly every 20 minutes", "plays each world as an act" and "pays more in every new place" | Planned openings, the era of each place and the pay ladder stay as they are. |

New purchases, with the minute of the first one. All are bought from la compu.

| Node | First at | Count | Notes |
|---|---|---|---|
| Canil in a plaza | 55 | up to 73 | Per plaza; a bulk button. |
| Capability levels II and III | from 65 | about 30 | One or two per era per capability. |
| Contract signing | 132 | up to 128 | Limited by contract slots. |
| Semilla, Serie A, B, C | 155, 159, 215, 295 | 4 | Goals, not prices. |
| Turbina | 233 | 10 levels | +2 MW each. |
| Franchise a place | 301 | up to 21 | Needs the place completo. |
| Densification step | 347 | up to 63 | Three per place. |
| Ciclovía | 347 | up to 21 | One per place. |
| Pararrayos | 368 | up to 21 | One per place; a bulk button. |
| Dome on Mars | 441 | 15 | Each also needs 3 launches. |

---

## 6. Place by place

Each card gives: identity, the pioneer activity as it is today and any tweak, the capability and
its exact effect, what the player sees, what it requires and unlocks, what limits the place's own
demand, and its role in the curve. "Build from" names the code it reuses.

### 0. Villa del Parque (start): Boca a boca

- **Identity.** Low houses and PHs around the station, the Santa Ana church and the Agronomía
  campus with its cows (`fauba`, `santaAna`, `estacion`, `src/world/baLandmarks.ts:49-81`). Home.
- **Activity.** The first 35 minutes: walk by hand, flyers, reputation, the first employees and
  their hand-recorded circuits.
- **Gives.** The referral chain everything starts from (`unlockWalks`,
  `src/config/economy.ts:33`), and two addresses that matter later: la compu sits in your house
  here (Agencia, minute 75), and the Agronomía pavilion becomes the cloning lab (Clones, 355).
- **Saturation.** 46 doors, the most of any barrio (31 casas, 6 PH, 9 edificios), one plaza, the
  lowest pay. It is the first place to fill. Its second lives: a canil (one plaza fits),
  adoptions (37 casas and PHs), densification (all 8 blocks can use the growth art that exists),
  the lab.
- **Role.** Minutes 0 to 35.

### 1. Caballito (opens 35, inaugurated 40): LA LÍNEA

- **Identity.** The geographic centre of the city: the historic tram and its depot, Parque
  Rivadavia with its second-hand book stalls, the calesita (`src/world/barrios/caballito.ts`).
- **Pioneer activity (today).** Stand at a parada while the tram is stopped: you and the pack
  ride to the next one and every dog pays ×2. A tram leaves every 45 s
  (`src/sim/local.ts:1008-1038`; `src/config/local.ts:176`). No change.
- **Capability.** A fixed line with stops, for every place. It is the purchase that hands
  inaugurated places to the device: 05's celu arrives right after it, at minute ~41.
  1. Every block has a standard circuit, the loop the bot already draws (`blockLoop`,
     `src/sim/bot.ts:38-44`; ranked by `blockRank`, `src/sim/bot.ts:238`).
  2. You can hire into any inaugurated place from the device. The new walker takes the best free
     línea. The sim already allows this (`hire(area)`, `src/sim/world.ts:731-739`) and the bot
     already plays this way (`hireIn`, `src/sim/bot.ts:504-513`). Only the panel ties hiring to
     where you stand (`src/ui/panels.ts:151`), and recording needs you there
     (`src/sim/world.ts:858`).
  3. Recording stays, as 05 designs it: the *ruta de autor* belongs to the place and not to one
     walker, it is optional, and a 60-second trial keeps it only if it beats the standard plan.
  4. A línea has paradas. Every later parada capability adds a kind of stop, and the generator
     ranks a circuit by the stops it touches as well as by its doors.
  5. The block loop is not enough everywhere (measured, Appendix A). Two more shapes are
     defined here and each arrives with the capability that teaches it. Until then only a ruta
     de autor does their job, which keeps 05's reason to record one.
     - *Cadena*, with Lanchas (Tigre, 146): one loop round two or three adjacent blocks, where
       a single block has too few doors to keep a walker busy. A block loop carries 1.0 to 1.4
       doors on average in Tigre, Nordelta, the Moon and Mars against 2.8 to 7.7 elsewhere
       (01-audit, section 4.1).
     - *Ida y vuelta*, with Altura (Bolivia, 245): out and back along one face of a block that
       backs onto a hill, a cliff or the edge of the map. No valid block loop reaches 110 doors
       in 8 places, among them all 26 on Valparaíso's paseo and all 16 on El Alto's rim.
- **What the player sees.** New hires get off the colectivo at the bus stop (every area has a
  `busStop` prop, `src/world/map.ts:273`) and start on their block. The place card draws each
  línea as a strip with its stop icons.
- **Requires / unlocks.** Requires Empleados. Unlocks the Palermo gate, and with it everything
  after.
- **Saturation.** 38 doors (13 casas, 11 PH, 14 edificios), one plaza, 8 tall buildings. Its 6
  blocks are all valid circuits and six walkers put every door on a line (05-compu, section
  1.4). An average place, which suits the first lesson.
- **Role.** Target ×1.15. Its real value is that from here on you staff places without going to
  them. The celu at ~41 and la compu at ~78 build on it.
- **Build from.** The bot's helpers above, moved into the sim as 05 proposes (its section 5.1).
  The two other shapes are built with Lanchas and Altura. Art: none.

### 2. Palermo (gate 45, inaugurated 55): CANILES

- **Identity.** The Bosques: the Rosedal and its lakes, the Planetario, the Jardín Japonés,
  Floralis Genérica, the Monumento de los Españoles (`src/world/baLandmarks.ts:97-161`). It is
  where the city's dog walkers gather their packs; other pack walkers are already drawn there.
- **Pioneer activity (today).** Take the pack into the park's canil: each dog runs loose a moment
  and pays ×2 (`src/sim/local.ts:469-474`). No change.
- **Capability.** From la compu, build a canil in any plaza at least 9 tiles wide, the size rule
  Palermo uses today (`src/sim/local.ts:199-201`). A canil is a parada: dogs that pass through it
  pay ×2, the same tag as in Palermo. It lets 4 dogs run at a time for 20 s each, which is 12
  dogs a minute, a third of what one walker delivers; levels II and III raise that to 18 and
  24. Plazas become a resource. Brasil has 13 that fit, Uruguay and Argentina 8 each, most
  barrios one, and Microcentro, La Boca and Puerto Madero none. Once Caniles is owned, the
  standard generator prefers circuits that touch a canil, which is where 05 suggests this
  capability should live (its section 5.6). Its Palermo measurement is the best evidence there
  is for the size: three hand-made circuits through the canil, covering every door, earned 35%
  to 61% more than the standard plan.
- **What the player sees.** A fenced canil with loose dogs appears in each plaza (Palermo's art).
  Place card: "Canil: 12 de 12 perros por minuto".
- **Requires / unlocks.** Requires its own era gate. Unlocks Recoleta and the Guardería service.
- **Saturation.** 37 doors, 22 of them edificios (59%, the highest share on Earth), 7 tall
  buildings. It fills fast in volume and is the natural first premium place.
- **Role.** Target ×1.3. The first time one place visibly changes another.
- **Build from.** `canils` and `stepCanil`, today built for Palermo only. Art: the existing canil.

### 3. La Boca (opens 62, inaugurated 70): LA POSTAL

- **Identity.** Caminito's painted conventillos, tango couples dancing for visitors, street
  painters, La Bombonera, the Riachuelo (`src/world/barrios/laboca.ts`).
- **Pioneer activity (today).** Walk 192 px of Caminito without any dog stopping to watch a tango
  couple (a dog within 22 px stops for 2.5 s): the pack pays ×2 (`src/sim/local.ts:841-869`;
  `src/config/local.ts:185`). **Tweak:** when you clear it, an onlooker takes a photo and tips
  one extra walk. That is the first postal.
- **Capability.** A client who does not live behind a door. Every landmark of every place
  becomes a photo spot. Visitors gather there, one group every 20 s, up to 5 waiting. A pack of 6
  dogs or more that passes cashes every waiting group at 2 walks each. A landmark therefore
  yields at most 6 walks a minute however many walkers pass, a sixth of what one walker
  delivers: this income is capped by landmarks, not by walkers. Argentina has 43, Brasil 27,
  Belgrano 2. Levels shorten the 20 s. Sizing: at minute 70 the four open places have 16
  landmarks; with half of them on a line that is 48 walks a minute against about 360 from the
  ten walkers the bot has by then, which is the ×1.15 target.
- **What the player sees.** Visitors with cameras at the Obelisco, the Planetario, the Fragata. A
  flash and "+$ postal" when a big pack passes. Place card: "Postales: 3 puntos, 16 de 18 por
  minuto".
- **Requires / unlocks.** Requires the Palermo era. Unlocks the Agencia gate: an agency lives on
  being known, and the photos are its first publicity. Later, with Giras, the Globos gate.
- **Saturation.** 38 doors (23 casas, 5 edificios), 3 landmarks, no plaza big enough for a canil,
  no tall buildings. Here you find out that Caniles does nothing for this place.
- **Role.** Target ×1.15 when bought. It grows with every landmark-rich country you open.
- **Build from.** Landmark props, tags and the floating bonus (`bonus`, `src/sim/local.ts:293`).
  Art: a visitor with a camera (a recolour of a pedestrian) and a flash.

### 4. Recoleta (opens 80, inaugurated 88): CLIENTELA PREMIUM

- **Identity.** The Cementerio with Evita's vault and its resident cats, the Basílica del Pilar,
  La Biela under the old gomero (`src/world/barrios/recoleta.ts`).
- **Pioneer activity (today).** In through the portico, to Evita's vault and out again: the pack
  pays ×2. Cats make the dogs pull, which halves your speed for 2 s. Three seconds at La Biela
  add a 10% tip (`src/sim/local.ts:792-806`, `923-935`). **Tweak:** ×3 instead of ×2 when every
  dog in the pack comes from a PH or an edificio. A chosen clientele is worth more.
- **Capability.** Each place gets a **Modo**. It is the same switch as 05's *especialidad*, and
  Premium is its Boutique; I use its numbers so there is one definition. Volumen is today's
  service. In Premium the place's walkers skip casa doors, and PH and edificio doors pay ×1.5,
  or ×2 when the walk includes a canil, a photo spot or a pier. Doors are already worth 1, 2.5
  and 5 by kind (`tierPay`, `src/config/economy.ts:39`), so the trade can be read off the door
  mix: ×1.46 in Puerto Madero, ×1.42 in Palermo, ×1.38 in Recoleta, ×1.37 in Microcentro, ×1.3
  in Belgrano and Caballito, nothing in Villa del Parque or La Boca (×0.99 and ×1.03), and a
  loss in Tigre (×0.60), which has no edificios. With a premium stop on the line each figure is
  a third higher. The cost is paid in doors and not in pack size, because doors are what limits
  a line (section 2.1); my first draft halved the pack, which stops being a cost the day walkers
  become robots. Switching takes 60 s.
- **What the player sees.** Premium doors get a brass plate and the casa doors of that place
  lose their marker. Place card: "Modo: Premium, 19 de 26 puertas".
- **Requires / unlocks.** Requires Caniles. Unlocks the Nordelta gate, with Hora pico.
- **Saturation.** 26 doors, 14 edificios, 3 plazas (2 fit a canil), and no building of 5 floors,
  so no contracts here: Recoleta is premium, not corporate. Its 6 block circuits reach every
  door; three walkers reach half.
- **Role.** Target ×1.2. Sizing: with the five places open at minute 88, each in its better
  mode and equally covered, the door arithmetic above gives ×1.29 for the company. It gives
  every edificio place a second ceiling.
- **Build from.** Client tiers. Premium is a state of an existing client, never a new client,
  because client ids are append-only (`src/config/stages.ts:78-80`). Art: a door plate. The
  existing `vip` level track (`src/config/progression.ts:218`) could become its levels.

### 5. Belgrano (opens 95, inaugurated 103): FESTEJOS. Off the gate path

- **Identity.** The Barrio Chino on Arribeños with its arch and its dragon dance, the Barrancas
  and the glorieta where people dance milonga (`src/world/barrios/belgrano.ts`).
- **Pioneer activity (today).** The dragon goes up and down Arribeños every 40 s; dogs within
  24 px of it pay ×2 (`src/sim/local.ts:704-710`; `src/config/local.ts:181`). No change. It
  teaches being in the right place at the right moment.
- **Capability.** Every 150 s one inaugurated place, in turn, holds a 45 s festejo, announced
  20 s before. It pays up to 30 s of the whole company's automatic income, the measure pioneer
  pay already uses, in proportion to the share of that place's doors that are on a line. It
  needs nothing from you. The first festejo you attend in each place leaves a lantern there: +2%
  festejo pay for good, 22 lanterns at most. Levels raise the 30 s to 40 and 50. 05 has a
  "Fiesta en el barrio" event and 06 a fiesta pulse; they are one system with this, and section
  14.2 proposes how to merge them.
- **What the player sees.** Lantern strings over the main street (Belgrano's `lanterns` prop), a
  parade, and on la compu "Festejo en Recoleta en 0:20". Each place names its own real
  celebration in text only.
- **Requires / unlocks.** Requires Agencia. Unlocks nothing. It pairs with the flying squad of
  Hora pico.
- **Saturation.** 39 doors (15 casas, 8 PH, 16 edificios), 8 tall buildings, 2 landmarks.
- **Role.** Target ×1.2. It makes coverage worth something beyond its own place.
- **Build from.** The dragon and the storm clock pattern. Art: confetti particles.

### 6. Microcentro (opens 110, inaugurated 116): HORA PICO

- **Identity.** The Obelisco on the 9 de Julio, the Teatro Colón, Corrientes with its theatres
  and bookshops, the offices of the City (`src/world/barrios/microcentro.ts`).
- **Pioneer activity (today).** Cross the 9 de Julio from one vereda to the other without
  standing still for 0.4 s: the pack pays ×2. The lights cycle every 12 s with 5 s of green, the
  south half 6 s later (`src/sim/local.ts:815-838`; `src/world/barrios/microcentro.ts:35-44`). No
  change.
- **Capability.** A company clock. Every 180 s, **mediodía** lasts 36 s, with an 8 s warning. In
  every place, each shop and each block of edificios orders one **paseo exprés** worth 5 walks.
  The first walker whose line passes that block during the window takes it, if its pack has
  room, which it nearly always has (section 2.1). Orders nobody takes expire, with no penalty.
  So a place captures the orders of the blocks its lines pass and no others: the reward is for
  where your lines are, not for how many walkers you have. The capability also brings the
  **Cuadrilla volante**: a squad of 4 walkers that only works during pulses (mediodía and
  festejos) and goes to open orders that no line passes. Levels II to IV add a squad each.
- **What the player sees.** A clock on la compu ("Mediodía en 1:12"), office workers at shop
  doors holding leashes, a van dropping the squad, and "Capturado: 78%". The clock is a strip
  on the device, not a message: nothing about it asks to be answered.
- **Requires / unlocks.** Requires Agencia. Unlocks the Nordelta gate, with Premium.
- **Saturation.** 17 doors, the fewest of any barrio, with 7 shops and 6 edificio blocks: 13
  orders per mediodía for 17 doors, the highest ratio anywhere. Its blocks are short (a circuit
  is 645 px against 800 to 840 elsewhere, 05-compu section 1.4) and carry about 3 doors each,
  so three walkers put half its doors on a line and six put all of them. You come here for the
  clock, not for the clients.
- **Role.** Target ×1.25. Sizing: at minute 116 the seven open places hold 34 shops and 44
  edificio blocks, so 78 orders per mediodía. All captured, that is 130 walks a minute against
  about 540 from the fifteen walkers the bot has by then: +24%. It is the first reward that
  depends on how much of a place your lines cover.
- **Build from.** The storm clock (`src/sim/local.ts:639-650`). Art: none.

### 7. Puerto Madero (opens 125, inaugurated 132): CONTRATOS

- **Identity.** The docks turned offices: the four diques, the Puente de la Mujer, the Fragata
  Sarmiento, the old cranes, the glass towers (`src/world/barrios/puertomadero.ts`).
- **Pioneer activity (today).** Cross the deck of the Puente de la Mujer with the pack: ×2. The
  bridge is passable for 30 s and swung open for 12, never with anyone on the deck
  (`src/sim/local.ts:715-725`, `1058-1076`; `src/config/local.ts:187`). **Tweak:** a tower's
  porter offers a trial: bring that tower's dogs back before the bridge next opens and they pay
  ×3. A promise with a deadline.
- **Capability.** Every building of 5 floors or more can sign a contract (FIRMAR, from la compu).
  A signed tower pays an **abono** at each mediodía: 20 s of its place's automatic income, if
  the express order of the tower's own block was taken in that mediodía. Otherwise it pays
  nothing that cycle, and nothing else happens. So a contract is kept by having a line past the
  tower, which you can see on the plano, and each one adds 11% to its place. A signature lasts
  ten mediodías (30 minutes) and renews by itself; a contract can only be moved when it renews.
  Contract slots: 3, plus one per level, plus one for every 3 places cubiertos. There are 128
  such buildings on Earth: Brasil 27, Colombia 16, Puerto Madero 13, Uruguay 11, Argentina 10.
  Recoleta, La Boca, Tigre, Nordelta, Paraguay, Bolivia and the Guayanas have none. The decision
  is where to spend the slots, and when: a tower in the place that earns most today, or a slot
  kept for the country that opens in ten minutes.
- **What the player sees.** A plaque by the tower's door. La compu: "Contratos: 5 de 6, cobrados
  5 este mediodía". In 05's device they sit in the Pedidos tab as the standing kind: a pedido
  is a one-off order with a deadline, a contract is the same promise renewed every mediodía.
- **Requires / unlocks.** Requires the Nordelta era, whose gate asked for Premium and Hora pico;
  contracts are built on both. Unlocks Nordelta.
- **Saturation.** 27 doors (15 edificios), 13 tall buildings, 5 small plazas with no room for a
  canil. In Premium it keeps 24 of its 27 doors, the best ratio of any barrio.
- **Role.** Target ×1.25. Sizing: a contract adds 11% to its place, so six of them in a place
  that earns 40% of the company add 27%; one in each of six places adds at most 11% in all.
  Contracts want to be stacked where the money is, and what limits that is the number of towers
  there with a line past them and the 30 minutes a signature lasts. It is the first income that
  does not come walk by walk, which is what investors want to see.
- **Build from.** Hora pico's clock and orders. Art: a plaque.

### 8. Tigre (opens 140, inaugurated 146): LANCHAS

- **Identity.** The Paraná delta: the Estación Fluvial, the Puerto de Frutos, the Museo de Arte
  Tigre, island houses on stilts reached by lancha colectiva, carpinchos on the bank
  (`src/world/barrios/tigre.ts`).
- **Pioneer activity (today).** Dogs that set foot on the island pay ×2. The only way across is a
  footbridge. After "Lancha propia" you can also ride between two pairs of piers by standing on
  one for 0.5 s (`src/sim/local.ts:726-728`, `938-946`). No change.
- **Capability.** Water becomes a road.
  1. **Reach.** Uruguay (there is a real boat line from Tigre to Carmelo, on the Uruguayan
     shore), Paraguay (up the Paraná and Paraguay rivers to Asunción) and the Guayanas (their two
     river ferries) can only be opened with it.
  2. **Muelles.** Wherever a street meets water, la compu can place a pier stop. A pack that
     boards rides to the next pier; the ride counts as walked distance and the dogs pay ×1.5.
     There is water in 15 of the 21 places on Earth: Palermo's lakes, the Riachuelo, the diques,
     Nordelta's lake, every coast and river.
  3. **The first excursion.** "Día en el Delta": one link that brings a pack from another barrio
     to the island every 120 s. It is a sample of what Giras will do.
  4. **Cadena.** The standard generator learns to string small blocks into one line (card 1),
     as the lancha strings the island's piers. A chain of three stilt houses carries three
     doors where a loop carried one, so 9 circuits reach every door of Tigre where 23 did, and
     4 make it cubierto. The same shape serves Nordelta's lots and, later, the domes of the
     Moon and Mars. This is arithmetic on the block list, not a generated route.
- **What the player sees.** Lanchas with dogs at the bow, a pier icon on líneas, the island's
  doors lighting up on the place card.
- **Requires / unlocks.** Requires the Nordelta era. Unlocks Uruguay, Paraguay and the Guayanas.
- **Saturation.** 33 doors, all casas and PHs, 21 of them on the island. By hand the island is
  one footbridge away, so two thirds of the place is slow for you until the lancha. For walkers
  the limit is another one: every island door is on a valid block circuit, but the island's
  blocks are small and carry one door each. The two mainland circuits hold 12 doors; each
  further circuit adds one. Half of Tigre's doors take 7 circuits and all of them 23 (Appendix
  A), so with six slots and block loops Tigre stops at 16 of 33, one door short of cubierto.
  Its own capability is what fixes that.
- **Role.** Target ×1.3. It starts the transport ladder.
- **Build from.** `shortcut` and `ride` (`src/sim/local.ts:898-911`), Tigre's piers. Art: exists.

### 9. Nordelta (opens 150, inaugurated 155): INVERSORES

- **Identity.** The planned lake city north of Tigre: barrios behind a garita, the central lake,
  the golf clubhouse, the shopping centre and its pier, and the carpinchos that took the lawns
  back (`src/world/places/nordelta.ts`).
- **Pioneer activity (today).** Pass the four flags around the lake and every dog on the leash
  pays ×2. Petting a carpincho counts as the nearest flag you are missing
  (`src/sim/local.ts:477-502`, `1081-1104`). **Tweak:** the four flags carry the names of the
  four goals of the round.
- **Capability.** Growth by rounds (FINANCIAR).
  - **Semilla**, on inauguration: a lump sum of 3 minutes of income.
  - **Serie A** closes when four goals are green: 7 barrios inaugurated, 5 places cubiertos, 4
    contracts that paid in at least 4 of their last 5 mediodías, and one pitch walk (lap the lake
    once with the investor's Galgo, while you are in Nordelta to inaugurate it). It pays the
    Robots gate in full. Robots cannot be bought with cash alone. Seven is the minimum path, so
    Belgrano and Tigre stay optional before Robots.
  - **Term sheet.** Choose one fund: Crecimiento (opening places costs 20% less) or Rentabilidad
    (contracts and premium pay 25% more). It can be renegotiated once, at Serie B.
  - **Serie B** before Globos and **Serie C** before Franquicia repeat the pattern with bigger
    goals and no walk: they close from la compu. You have already lapped that lake.
- **What the player sees.** A "Ronda" card on la compu with four flags turning green, a handshake
  at the clubhouse, the factory truck arriving at Robots.
- **Requires / unlocks.** Requires Contratos. Unlocks the Robots gate.
- **Saturation.** 14 doors, the fewest on Earth, and no edificios. Few clients, but they hold the
  capital. Its lots are large, so a block circuit carries one or two doors: 4 circuits for half
  of them, and 2 doors that no block circuit reaches.
- **Role.** Target ×1.5. The wait before Robots becomes work on coverage and contracts. Sizing
  of the coverage goal: the five cheapest places to cover (Caballito, Recoleta, Microcentro, La
  Boca, Puerto Madero) take 3 walkers each, 15 in all (Appendix A). The bot had 19 walkers at
  minute 157, placed so that, by my count from its hire list, only three places were cubiertos.
  So the goal is within the plan's head-count and asks for the walkers to be spread: by hiring
  where the goal points, or by moving them, which 05's device allows from minute ~128 (its
  *traslados*). My first draft asked for 6 places completos. 05 measured Palermo with a full
  crew of six people on the standard plan at 57% attended, against the 85% its stamp asks for,
  so that goal could not be met at this point of the run.
- **Build from.** A card that reads numbers the game already has. Art: none.

### 10. Argentina (opens 165, inaugurated 175): GIRAS

- **Identity.** One road down the whole country: Salta and the Cerro de los Siete Colores,
  Córdoba's sierras, Mendoza's vineyards under the Aconcagua, Rosario's Monumento a la Bandera,
  Bariloche on the Nahuel Huapi, Mar del Plata's Rambla and sea lions, Ushuaia and the Beagle
  Channel (`src/world/countries/argentina.ts`; `src/config/cities.ts:71-76`).
- **Pioneer activity (today).** A dog walked into a city other than its home's pays ×2
  (`src/sim/local.ts:729-735`). No change. A dog that travels is worth more.
- **Capability.** Links between places (CONECTAR). On the world map, draw a **gira** between two
  inaugurated places. Every 120 s a combi takes a pack from each end to the other. A gira pays
  20 s of the income of the smaller of the two places, ×1.5 if their landscapes differ. Each
  place carries one or two landscape tags set by hand: ciudad, barrio, agua, playa, sierra,
  altura, selva, nieve. Giras are limited by **concesiones**: 3 to start, plus one per level, one
  per country inaugurated and one per franchise. A place can sit on 2 giras. One place you name
  **cabecera** can sit on 5.
  Because a gira pays its smaller end, it rewards a balanced network. Because the number of
  possible pairs grows with every place, each expansion makes it worth more.
- **What the player sees.** Dotted roads on the world map with a small combi going back and forth
  (the map already animates a colectivo, a train, a remís, a plane and a rocket). In the
  destination, a visiting pack of breeds that do not live there.
- **Requires / unlocks.** Requires Robots. Unlocks Chile (over the Andes from Mendoza) and Bolivia
  (north from Salta), and the Globos gate with La Postal.
- **Saturation.** The largest place: 292 doors over 8 sections, 43 landmarks, 8 plazas that fit a
  canil. Six robots on block circuits put 74 of its doors on a line (05-compu, section 1.4);
  half of them take 15 circuits and every reachable door takes 39 (Appendix A). It is limited
  by slots until Energía, and it cannot be cubierto before then.
- **Role.** Target ×1.5. The world map becomes a board you play on.
- **Build from.** `src/ui/WorldMap.ts`. Art: none.

### 11. Uruguay (opens 185, inaugurated 195): TRATO HUMANO. Off the gate path

- **Identity.** Colonia del Sacramento's cobbled old town and lighthouse, Montevideo's Rambla and
  the Palacio Salvo, La Mano on the beach at Punta del Este, a thermos under every arm
  (`src/world/countries/uruguay.ts`; `src/config/cities.ts:78-83`).
- **Pioneer activity (today).** Stand 1.2 s at the door to share a mate before the dog comes out:
  that dog pays ×2 (`src/sim/local.ts:409-427`). No change.
- **Capability.** Robots learn the mate. A robot with a thermos stops 1.2 s at the door, as you
  did, and everything a person pays for beyond the plain walk doubles: the premium rate goes
  from ×1.5 to ×2 (from ×2 to ×2.5 with a premium stop), a photo group pays 4 walks instead of
  2, and an abono is 40 s instead of 20. The plain walk of a casa in Volumen does not change.
  So it is worth most where those three segments are: little in Tigre (four landmarks, no
  edificios, no towers), a lot in Puerto Madero and Brasil. It also moves the Premium line: at
  ×2, Premium is worth ×1.32 in Villa del Parque, ×1.37 in La Boca and ×1.43 in Nordelta,
  where at ×1.5 it made no real difference (×0.99, ×1.03 and ×1.07). Tigre still loses (×0.80).
- **What the player sees.** Robots with a thermos under the arm. At a premium door the robot
  pours, the neighbour comes out, and then the dog. La compu: "Trato humano: postales, premium
  y contratos pagan doble", and each place card shows its premium figure again.
- **Requires / unlocks.** Requires Lanchas. Unlocks nothing by gate. It is the largest single
  income step of the Robots era after the robots themselves.
- **Saturation.** 79 doors, 30 edificios (38%), 8 plazas that all fit a canil (the best ratio per
  door anywhere), 11 tall buildings, 528 tiles of beach.
- **Role.** Target ×2. Sizing from cards 3, 4 and 7: premium places gain ×1.33, postales take
  the company from +15% to +30%, six stacked contracts from +27% to +53%. Together about ×1.6
  to ×1.8, with the rest in its levels. My first draft held the robot's ×10 back from these
  three segments until Uruguay. That took ×2 out of the total budget instead of adding it, and
  it made every Premium place worse than Volumen from 160 to 195, so players would have
  switched modes twice for nothing.
- **Build from.** The mate wait (`allowPickup`). Art: a thermos on the robot sprite.

### 12. Chile (opens 205, inaugurated 212): ADOPCIONES. Off the gate path

- **Identity.** Valparaíso's painted hills and ascensores, Viña del Mar, Santiago under the
  cordillera with the Gran Torre and the San Cristóbal funicular, and quiltros asleep on every
  corner (`src/world/countries/chile.ts`; `src/config/cities.ts:85-90`).
- **Pioneer activity (today).** Quiltros follow you. Bring one to a door at least 160 px from
  where it slept and it is adopted: it pays a walk and the next client waiting in Santiago
  appears (`src/sim/local.ts:518-586`). No change. You can create clients.
- **Capability.** Every inaugurated place gets a refugio counter. Every 20 s one street dog is
  placed in a home that has room: a casa takes two more dogs (it has a patio), a PH one, a flat
  none. A door then hands over all its dogs at one pickup, as São Paulo's towers do. Levels II
  and III double the rate each, and a canil in the place doubles it again (adoption fairs). In
  pay, with doors worth 1, 2.5 and 5 by kind, a place filled with adopted dogs earns +160% in
  Tigre, +129% in Nordelta, +108% in Paraguay, +97% in La Boca, +85% in Villa del Parque, but
  +25% in Palermo and +28% in Puerto Madero. It is the mirror of Premium, and the two pull the
  Modo of a place apart: a place in Premium skips its casas and so gives up their adoptions.
  With both capabilities and Trato humano, Volumen wins where casas outnumber PHs and edificios
  by 5 to 3 (Villa del Parque, Tigre, Paraguay, Perú, Colombia) and Premium wins elsewhere
  (Brasil, Argentina, Uruguay, Chile itself); Bolivia and La Boca are close to even.
- **What the player sees.** A street dog trotting behind a robot to a door, a heart, a second dog
  on that door. Place card: "Adopciones: 12 de 68".
- **Requires / unlocks.** Requires Giras. Unlocks nothing by gate. Adopted dogs are Mestizos,
  which the lab will not clone (section 7.2).
- **Saturation.** 89 doors and 15 quiltros. Its 26 doors on Valparaíso's hills are exactly the
  ones no block circuit reaches (Appendix A): the cerro blocks back onto the slope, so a loop
  round them is not a valid route. They wait for the *ida y vuelta* shape, and for Altura to
  let robots use the ascensores.
- **Role.** Target ×2. Sizing: over the world's door mix the adopted dogs add 72% to what doors
  pay, so ×1.7 when every place is full; the rest is its levels IV and V at Clones (section
  7.2). It arrives over time and not at once: a barrio fills in 12 to 23 minutes at level I,
  and Brasil's 327 adoptions need level III to take under half an hour.
- **Build from.** `adopt`, the quiltro sprites, and `towerExtras` for several dogs at one door
  (`src/sim/local.ts:433-436`). Art: none.

### 13. Paraguay (opens 225, inaugurated 232): ENERGÍA

- **Identity.** Asunción on its bay: the Palacio de los López, the Costanera, Mercado 4, lapachos
  in bloom over red earth, tereré in the shade. Upriver, the Itaipú dam shared with Brasil. The
  dam is in the art brief (`src/config/cities.ts:92-96`) but is not drawn yet.
- **Pioneer activity (today).** Stand 1.2 s with the pack at one of the 9 tereré spots: the pack
  pays ×2 (`src/sim/local.ts:947-952`). No change. Stop in the shade and recharge.
- **Capability.** Megawatts you allocate (ASIGNAR). Today every place has 4 walker slots, 6 with
  the coordinator, whatever its size (`src/config/upgrades.ts:174-175`): 6 robots for Nordelta's
  14 doors and 6 for Argentina's 292. Six robots on block circuits put 74 of Argentina's doors
  on a line and 59 of Brasil's 248 (05-compu, section 1.4); half of either country takes 15
  circuits (Appendix A). With Energía, 1 MW powers one extra robot slot in the place you choose.
  A place can take one MW for every 20 doors: 14 in Argentina, 12 in Brasil, 8 in Colombia, 2
  in Villa del Parque, none in Microcentro or Nordelta. Moving a megawatt costs nothing; the
  slot moves at once and its robot follows as one of 05's *traslados* (20 to 60 s on the road).
  Supply: 1 MW per inaugurated place, 2 per Turbina level (10 levels), and later storm charges
  from Venezuela. The places on Earth could take 74 MW between them and you have 13 on the day
  you buy this, so where they go is a decision for the rest of the run. One button spreads them by
  unserved doors.
- **What the player sees.** An Energía bar on la compu ("31 de 34 MW asignados") with a stepper
  per place. Charging posts in the shade where robots stop, as they stop at tereré spots today.
- **Requires / unlocks.** Requires Lanchas. Unlocks Brasil (the bridge by Itaipú) and, with
  Altura, the Drones gate.
- **Saturation.** 69 doors (45 casas, 7 edificios), 3 landmarks, 6 plazas that fit a canil, no
  tall buildings. A volume place: four circuits reach half of its doors and nine reach all.
- **Role.** Target ×1.5. Turbina's ten levels are purchases for minutes 232 to 300. A megawatt
  is only worth something with a robot on it, so this capability turns the hire ladder and the
  robots of full barrios into the question "who goes to Argentina".
- **Build from.** `employeeSlots` made per place. Art: a charging post; the dam as a backdrop.
  Proposed name: "Convenio de Itaipú".

### 14. Bolivia (opens 240, inaugurated 245; 247 today): ALTURA

- **Identity.** La Paz in its bowl under the Illimani, the cabins of Mi Teleférico crossing
  between El Alto and the centre, Sucre's white streets, Santa Cruz. The Salar de Uyuni is in the
  art brief (`src/world/countries/bolivia.ts`; `src/config/cities.ts:99-103`).
- **Pioneer activity (today).** Ride the teleférico between its two stations with the pack: each
  dog pays ×2 and the ride counts as walked. Robots crawl up the zigzag street at half speed
  (`src/sim/local.ts:953-964`, `354`). No change.
- **Capability.** Lithium batteries and the cable pass.
  1. Robots ride every cable car, funicular, ascensor and lift on the maps: Valparaíso's
     ascensores, Quito's Panecillo, Medellín's Metrocable and Comuna 13, Caracas' Ávila,
     Salvador's Elevador Lacerda. Rides count as walked distance, as in La Paz.
  2. The standard generator learns the line that goes up and comes back, the *ida y vuelta* of
     card 1: out along a street with no way round, by a ride or a stair where there is one, and
     back. It is what reaches the doors no block circuit can: 110 in 8 places (Chile 26, the
     Guayanas 25, Perú 19, Bolivia 16, Belgrano 11, Argentina 6, Colombia 5, Nordelta 2). Chile's
     are exactly the doors on Valparaíso's hills and Bolivia's exactly those on El Alto's rim.
     Until Altura only a *ruta de autor* reaches them, which is the reason 05 gives for
     recording one.
  3. Altitude is why Perú, Ecuador and Colombia stay closed until you have it. Cusco, Arequipa,
     Quito, Cuenca and Bogotá are all above 2,000 m, and robots without these batteries would
     crawl there as they do on La Paz's zigzag today.
  4. Pressurised batteries are what drones and Moon robots run on.
- **What the player sees.** Robots boarding cabins with their packs; a battery on the robot card.
  On the plano, doors marked "sin servicio" in eight places get a line on the same day.
- **Requires / unlocks.** Requires Giras. Unlocks Perú, Ecuador and Colombia, the Drones gate with
  Energía, and the Moon's infrastructure.
- **Saturation.** 132 doors (82 casas), no tall buildings, no water. 16 of its 19 blocks give a
  valid circuit and 9 of them reach half the doors. The 16 doors on El Alto's rim are on none.
- **Role.** Target ×1.5. The 110 doors are 6% of the world's, but 29% of Chile's, 26% of the
  Guayanas' and 18% of Perú's.
- **Build from.** `shortcut`, `speedMul`. Three rides work today, for the player: La Paz's
  teleférico, the Ávila and the Elevador Lacerda (`src/sim/local.ts:953-980`). Valparaíso's
  ascensores are drawn but only animated (`src/world/countries/chile.ts:28-31`), and Medellín's
  Metrocable has its station spot defined but unused (`src/world/countries/colombia.ts:48`). Each
  needs a pair of station spots. The new line shape is generator work, not a flag: today a loop
  round those blocks fails the route check (Valparaíso's three cerro blocks are rejected as
  blocked by the slope). I did not generate an ida y vuelta or run one through the route check.
  Art: none.

### 15. Brasil (opens 260, inaugurated 270 and 285): HUBS and ORUGAS

- **Identity.** Nine neighbourhoods of a continent: Rio's Copacabana under the Pão de Açúcar, São
  Paulo's Paulista and its towers with helipads, Salvador's Pelourinho and the Elevador Lacerda,
  Brasília's cathedral, Curitiba's tube stations, Manaus, Recife, Belo Horizonte, Florianópolis
  (`src/world/countries/brasil.ts`; `src/config/cities.ts:106-110`).
- **Pioneer activity (today).** Three rules. In São Paulo, pick up at a tower door and every
  available neighbour of the block hands over a dog too (`towerExtras`,
  `src/sim/local.ts:433-436`). In Rio, a dog that walks 60 px on sand pays ×3
  (`src/sim/local.ts:505-515`). In Salvador the Elevador is a shortcut
  (`src/sim/local.ts:975-980`). Robots cross sand at 45% speed (`src/config/local.ts:159`). No
  change.
- **Capability.** Two infrastructures, in the order you choose.
  - **Hubs**, from São Paulo. The tower rule made universal and automatic: a line that passes a
    hub takes the dogs of every door of its block and of the sides of the neighbouring blocks
    that face it. A circuit therefore serves more doors per lap, and doors per circuit are what
    limit a place (section 2.1). By the geometry of a block that is up to twice as many; I did
    not measure it. A hub can go on any of the 198 edificio blocks on Earth (Brasil 30,
    Argentina 27, Colombia 15, Perú 14). A place that collects its dogs this way needs fewer
    lines to be completo, which is why Franquicia asks for it. Each hub is drawn as a helipad;
    the sprite exists (`src/art/sprites/eras.ts:91`).
  - **Orugas**, from Rio. Robots cross sand at full speed everywhere, and beaches become stops:
    dogs that run 60 px on sand pay the beach bonus. Beach tiles: Brasil 835, Uruguay 528,
    Argentina 432, Colombia 268, Perú 144, Chile 88.
- **What the player sees.** A block's dogs coming down together at the hub door. Robots on tracks
  on the sand, dogs in the surf.
- **Requires / unlocks.** Requires Energía. Hubs unlock the Franquicia gate. Orugas is off the
  gate path.
- **Saturation.** 248 doors, 27 tall buildings, 13 plazas that fit a canil, 27 landmarks. Every
  capability has something to read here. All 41 of its blocks give a valid circuit; six robots
  put 59 doors on a line, 15 circuits reach half and 39 reach all. It can take 12 MW.
- **Role.** Target ×3 in all, about ×1.7 each. The second cycle lands inside the 290–299 wall.
- **Build from.** `towerExtras`, `stepBeach`, `speedMul`. Art: exists. A second infrastructure
  needs a second flag, because `LocalState.infra` is one boolean (`src/sim/clients.ts:87`), and
  with it a save migration. Proposed names: "Helipuertos" and "Orugas y pasarelas" (today's).

### 16. Perú (opens 305, inaugurated 312): LINAJE

- **Identity.** Lima's Malecón over the Pacific with its paragliders, Cusco's Plaza de Armas and
  Inca walls, Arequipa's white stone. Home of the Perro sin pelo del Perú, a breed pictured on
  pre-Inca pottery and protected as national heritage (`src/world/countries/peru.ts`;
  `src/config/cities.ts:113-117`).
- **Pioneer activity (today).** Paraglide from the Malecón to the beach, a beach walk at ×2.5,
  and the Plazas de Armas add ×1.5 (`src/sim/local.ts:592-623`, `505-515`, `761-763`). **Tweak:**
  the plaza bonus becomes an exposición: +10% for each different breed in the pack, up to ×2.
- **Capability.** El Registro. From the day you buy it, a breed is registered when it has been
  walked 50 times per home it has in your places, robots included. The lone Bobtail needs 50
  walks; the 525 Mestizos need 26,250. A registered breed pays ×2 everywhere and can be cloned
  later. That is 31 milestones across the Franquicia era, and the collection screen becomes a
  board of progress. Sizing: a door on a line is walked about 6 times a minute (36 walks from a
  walker over the six doors of a usual circuit), so a breed with all its homes on lines
  registers in about 8 minutes and one with a quarter of them on lines in more than half an
  hour. The Terrier brasileño lives in 87 homes, all in Brasil, where six robots reach 59 of
  248 doors. The registry is what sends megawatts there.
- **What the player sees.** "¡Caniche registrado!" with a rosette on the collection screen.
  Registered dogs wear a tag. Each unregistered breed shows where it lives and how many of its
  homes are on a line. 06's album has the same milestone as a gold figurita per breed (its B3
  and C1); they should be one screen.
- **Requires / unlocks.** Requires Altura. Unlocks the Clones gate, with El Doble and Urbanismo.
- **Saturation.** 103 doors (67 casas), 11 landmarks, 144 tiles of beach. 13 of its 16 blocks
  give a valid circuit. The 19 doors of its Arequipa section are on none; they get their line
  from the ida y vuelta, which you own by the time you arrive.
- **Role.** Target ×2, reached breed by breed.
- **Build from.** Walk counts per breed, the collection screen. Art: a rosette. Proposed name:
  "Registro genealógico".

### 17. Ecuador (opens 320, inaugurated 330): EL DOBLE

- **Identity.** Quito's old town under the Virgen del Panecillo, Guayaquil's Malecón 2000,
  Cuenca's blue domes. The Mitad del Mundo monument on the equator line is in the art brief
  (`src/world/countries/ecuador.ts`; `src/config/cities.ts:120-124`) but not drawn yet.
- **Pioneer activity (today).** Climb to the Panecillo's mirador: the pack pays ×2, and the
  stairs count double as walked (`src/sim/local.ts:742-744`, `359-364`). **Tweak:** paint the
  equator line across one plaza. Standing on it with the pack plays the gag: one foot in each
  hemisphere, in two places at once.
- **Capability.** A copy of you that works a place for good. It copies something you made: the
  place's *ruta de autor*, the circuit you recorded there by hand, with the stars 05 gives it
  (one star is the standard plan, two from +15%, three from +35%; its section 5.4). The
  **doble** walks that route as one more walker above the slot limit and does the local move
  the way you do. Each star it works under adds 1.5% of the company's automatic income. Sent to
  a place you never recorded in, it works the standard plan for one star. Left in a place that
  has no infrastructure yet, it pioneers for you at half pay. One doble at first; levels give a
  second and a third; Clones lifts the limit. So the stars you earned at minute 60 get a second
  payoff at minute 330, and a place where you never recorded becomes worth one last visit.
  Three documents describe this character: here it works a place, in 06 it pioneers (its C2),
  in 05 it attends events from minute 362 (its T5.5). It should be one character with those
  three jobs, bought once.
- **What the player sees.** A tinted copy of you walking a pack, who waves when you visit. On
  the place's card: "Doble: 3 estrellas".
- **Requires / unlocks.** Requires Altura. Unlocks the Clones gate.
- **Saturation.** 92 doors, 15 landmarks (the most per door of any country), 6 plazas that fit a
  canil.
- **Role.** Target ×1.5, reached in Clones: three dobles at three stars add 13.5%; 22 of them
  add 99% (section 7.2). It is "do it once, then it is managed" in its most literal form, and
  it is paid in company time, so it keeps its value whatever the air economy does.
- **Build from.** The recorder and 05's plan per place. The doble's own income is computed from
  the stars, not re-simulated: the bot does not play local moves (`src/sim/bot.ts:612-613`) and
  replaying a recording against live clients is fragile. Art: a tinted player, an equator
  line. Proposed name: "Observatorio Mitad del Mundo".

### 18. Colombia (opens 340, inaugurated 347): URBANISMO

- **Identity.** Bogotá's Sunday ciclovía under Monserrate, Medellín's Metrocable and the open-air
  escalators of Comuna 13, Cartagena's walled city, the wax palms of the Eje Cafetero
  (`src/world/countries/colombia.ts`; `src/config/cities.ts:127-131`).
- **Pioneer activity (today).** On the ciclovía you walk 1.6 times faster and every pixel counts
  double; Comuna 13's mirador adds ×1.5 (`src/sim/local.ts:349`, `359-364`, `764-766`). No
  change. Public works change what a street can do.
- **Capability.** The city can be improved, place by place (DENSIFICAR).
  - **Densificar**, 3 steps per place. Buildings gain floors and each step adds 30% to the
    place's residential demand. The art and the pay rule exist (`grownBuilding`,
    `src/world/eras.ts:63`; `growthMul`, `src/sim/clients.ts:283-291`), but today they follow the
    era, not a purchase (`GROWTH_STEPS`, `src/world/eras.ts:40-44`).
  - **Ciclovía**, once per place: one avenue closed to cars, where robots move 1.6 times faster.
  - Each step also raises the clone level a place can house (section 7.2).
- **What the player sees.** Scaffolding, then a taller block. A green lane on one avenue.
- **Requires / unlocks.** Requires Altura. Unlocks the Clones gate and Venezuela.
- **Saturation.** 165 doors, 16 tall buildings, 360 tiles of ciclovía, 7 plazas that fit a canil.
- **Role.** Target ×2, spread over up to 84 purchases (63 steps and 21 lanes) from 347 to 410.
- **Build from.** The growth code. Art: this is the one real art cost in the document. Only plain
  porteño blocks can grow today (`blockGrows`, `src/world/eras.ts:93`): all of Villa del Parque,
  Palermo and Caballito, part of Belgrano and Microcentro, one block in Tigre, and nothing else:
  30 of 335 blocks (Appendix A). Every other place needs a generic extra-floor overlay, or a
  cheap stand-in such as a second doorbell on the door. Proposed name: "Plan urbano".

### 19. Venezuela (opens 360, inaugurated 368): PARARRAYOS

- **Identity.** Caracas under the Ávila with its cable car and the Cota Mil, Lake Maracaibo and
  its bridge, and on the horizon the Catatumbo lightning, a storm that returns most nights of the
  year (`src/world/countries/venezuela.ts`). The Catatumbo is already an animated sprite
  (`src/art/sprites/venezuela.ts:231-232`).
- **Pioneer activity (today).** Stand 0.3 s at the Ávila station with dogs: a 4 s ride up and
  back finishes every dog's walk and pays ×2 (`src/sim/local.ts:965-974`). **Tweak:** walks
  finished while the Catatumbo flashes pay double again. It teaches the storm clock before Mars.
- **Capability.** Storms become power. A company storm clock starts, on Mars' cycle: 70 s calm,
  8 s warning, 18 s storm (`src/config/local.ts:168`). Each place can hold one pararrayos, bought
  per place or in bulk. Every storm gives one **carga** per pararrayos. A carga is either used at
  once as 1 MW until the next storm, or stored for launches (section 7.3).
- **What the player sees.** A lightning rod on the tallest roof of each place, a flash on la
  compu's clock, the carga counter going up.
- **Requires / unlocks.** Requires Urbanismo. Unlocks the Espacio gate with Puerto espacial, and
  Mars' infrastructure.
- **Saturation.** 50 doors, 7 tall buildings, 5 landmarks.
- **Role.** Target ×1.5.
- **Build from.** The storm clock, the Catatumbo sprite. Art: a rod. Proposed name: "Pararrayos
  del Catatumbo". The map also has oil derricks on the lake; I chose the lightning because it is
  the natural wonder and oil is a loaded subject.

### 20. Las Guayanas (opens 380, inaugurated 385; 390 today): PUERTO ESPACIAL

- **Identity.** Three countries side by side: Georgetown's wooden cathedral, Paramaribo's white
  wooden houses, Cayenne's Place des Palmistes, and on the coast the Kourou launch site, which is
  already drawn in Cayenne's backdrop (`src/world/countries/guianas.ts`;
  `src/render/landmarks/guianas.ts:434`).
- **Pioneer activity (today).** Cross borders by ferry: each border a dog crosses adds one more
  multiple, ×2 and then ×3 (`src/sim/local.ts:751-760`). No change. It works in stages, like a
  rocket.
- **Capability.** Launches (LANZAR). La compu gets a launch pad. A launch needs a rocket (each
  Cohete level adds one, with a 120 s turnaround), 10 cargas and a payload: one **tanda** of dogs
  from each place that has an **embarque**, which is a gira pointed at the Guayanas.
- **What the player sees.** The rocket on Kourou's pad, a countdown on la compu, the launch seen
  from Cayenne.
- **Requires / unlocks.** Requires Lanchas. Unlocks the Espacio gate, with Pararrayos.
- **Saturation.** 95 doors, 13 landmarks, no tall buildings.
- **Role.** Target ×1.5, and it carries the whole Espacio era.
- **Build from.** The world map's rocket. Art: exists. Proposed name: "Plataforma de Kourou".

### 21. La Luna (inaugurated 420): PASEO LUNAR

- **Identity.** A first base of 15 domes on a grey plain of craters, the Earth in a black sky
  (`src/world/places/luna.ts`).
- **Pioneer activity (today).** Push into a crater for 0.2 s and you hop over it, up to 10 tiles
  (`src/sim/local.ts:592-636`). No change.
- **Capability.** The excursion every dog on Earth wants. Each launch lands one tanda per
  embarque. Walked on the Moon, they pay Moon rates (district pay 2,000,
  `src/config/stages.ts:97`). Income now depends on launches per minute times embarques, so the
  whole network you built on Earth feeds the Moon.
- **Requires / unlocks.** Requires Espacio and Altura. Unlocks Mars, with a rocket and Pararrayos.
- **Saturation.** 15 domes. Its residents are few; its visitors are as many as you can launch.
- **Role.** Target ×3.

### 22. Marte (inaugurated 440): COLONIA

- **Identity.** Red dunes and a row of domes. Dust storms arrive on a clock
  (`src/world/places/marte.ts`).
- **Pioneer activity (today).** A storm lasts 18 s in every 96. More than 3 s in the open and
  your dogs go home unpaid. A dome door is shelter (`src/sim/local.ts:659-681`). No change. You
  learnt this clock in Venezuela.
- **Capability.** Mars is built, dome by dome. The 15 domes start empty. Each is a purchase plus
  3 launches of payload, and you choose which registered breed moves in. Domes 5, 10 and 15 are
  milestones. The Viaje a Marte needs the fifteenth.
- **Requires / unlocks.** Requires the Moon and a rocket, as today
  (`src/config/progression.ts:190`), and Pararrayos. Unlocks the Viaje a Marte.
- **Role.** Target ×3, and the ending.

### What all this asks of la compu

05 designs the device: the *plano* of a place (La Guía), the *ficha* of a place with its five
verbs, the *planilla* with a row per place, and the tabs Mapa, Planilla, Pedidos, Reglas and
Tablero (its section 9). A capability should add to those and not open screens of its own. A
row or a mark only appears once its capability is owned.

| Capability | On the plano | On the ficha or the planilla | Elsewhere |
|---|---|---|---|
| La Línea | The pencilled circuits 05 already draws | "Contratar", already there | |
| Caniles | The canil in the plaza (05's mock-up already has it) | "Canil: 12 de 12 por minuto" | Bulk: build one in every plaza that fits |
| La Postal | A camera on each landmark a line passes | "Postales: 3 puntos, 16 de 18 por minuto" | |
| Premium | Casa doors greyed in a Premium place | 05's "Especialidad" row | |
| Hora pico | Blocks with an open order blink | "Mediodía: capturado 78%" | A clock strip beside the money |
| Contratos | A plaque on a signed tower | "Contratos: 2" | A standing list in the Pedidos tab |
| Festejos | Lanterns on the main street | | The same clock strip |
| Inversores | | | The round as a punched card in Pedidos, four holes |
| Lanchas, Altura, Hubs, Orugas | A stop icon each; the count of doors "sin servicio" falls | 05's "sin servicio" column | |
| Giras | | "Giras: 2 de 2" | Dotted links on the Mapa tab |
| Adopciones | A second dog on a door | "Adopciones: 12 de 68" | |
| Energía | | A new planilla column, "MW", with a stepper | "31 de 34 MW" beside the money |
| Linaje | | | The collection screen (06's album) |
| El Doble | Your copy as a moving letter | "Doble: 3 estrellas" | |
| Urbanismo, Pararrayos | Taller blocks; a rod | One button each on the ficha | Bulk: every place at once |
| Franquiciar | | The stamp FRANQUICIA; the place leaves the planilla | One folded row: "14 franquicias" |
| Launches, domes | | | 05's Cuenta regresiva a Marte |

Three rules keep this from becoming the chore it replaces. They are 05's rules, applied to my
purchases:

- **Clocks never send slips.** Mediodía, festejo and storm run by themselves and show on the
  strip. 05 allows at most three slips on screen and one routine slip per 90 s (its section
  6.8); a clock that fires every 150 or 180 s would use the whole allowance.
- **Every per-place purchase is born with its bulk form**: canils, contract signatures,
  megawatts, lightning rods, densification steps, franchises. One device step later it gets a
  line in Reglas ("Al inaugurar un lugar: construir canil, poner pararrayos").
- **Nothing here asks for a trip.** After the inauguration, everything in this table is done
  from the device.

One timing clash to settle with 05: it gives places their especialidad with the office, at
minute ~128. Premium is bought at 88 and the Nordelta gate at 120 asks for it, so its switch
has to be on the ficha from 88. I suggest the Boutique especialidad arrives with Recoleta and
the office adds the other three.

---

## 7. The late game: Franquicia, Clones, Espacio

In the last full run (`pace/pace.json` of 20:02) the bot made 19 purchases between minutes 300
and 355, 16 between 355 and 410, and 38 between 410 and 480, against 91 in the 45 minutes of
Drones. Thirteen of its fourteen walls are after minute 290. These three eras need things to
do, not bigger numbers.

### 7.1 Franquicia (300–355): places that run themselves

The gate needs Hubs and 8 places cubiertos. The eight cheapest take 27 robots (five places at 3
and three at 4, Appendix A). By my count from its hire list, the bot at minute 300 had 50
robots and four places cubiertos, so about half a dozen transfers would have made eight. Then,
place by place:

- **FRANQUICIAR** a place needs it completo, which is a higher bar than the gate's: 05's
  SATURADO stamp. It costs 2 minutes of that place's income.
- A franchise hires its own crew and **gives you your robots back**. They return to your pool,
  free to be sent anywhere. Every barrio you franchise releases up to six robots for the
  megawatts of Argentina and Brasil. This is the era's loop: finish a place, hand it over, and
  carry its robots to where doors are still waiting.
- A franchise buys its own per-place improvements (canils, lightning rods, densification) when
  the company can afford them. It leaves your list. La compu folds all franchises into one row:
  "14 franquicias: $X por minuto".
- It pays **regalías**: every franchise earns 4% more for each franchise you have. With 21, that
  is ×1.84 on all of them.
- It locks the place's Modo, Premium or Volumen, for good. This is where the per-place choice
  becomes a commitment.
- It adds one concesión for giras.

05 plans *El Manual de la franquicia* for the same minute (its T5, ~302): the sheet of rules a
new place configures itself by. The two are halves of one thing. The Manual says how a
franchise is run; the button says which places are franchises. I suggest the Manual is what the
Franquicia gate hands you, and FRANQUICIAR is its last line.

Also in this era: Perú, Ecuador and Colombia (six purchases), 31 breed registrations, Serie C,
the last Turbina levels.

### 7.2 Clones (355–410): what, who and where

The gate asks three questions, and each has a place behind it:

| Question | Capability | Place |
|---|---|---|
| What can be cloned? | Linaje: only registered breeds | Perú |
| Who does the cloning walk? | El Doble: the technique of copying a living routine | Ecuador |
| Where do the clones live? | Urbanismo: densified blocks | Colombia |

What the era contains:

- **El Laboratorio**, at the Agronomía pavilion in Villa del Parque (`fauba`,
  `src/world/baLandmarks.ts:49`). The game's last science happens where it started, next to the
  cows. Today `clonacion` is one upgrade of ten levels, ×2 each (`src/config/upgrades.ts:88`,
  `149`). In the lab it is sold by **líneas de cría**: a line doubles the dogs per home
  of one registered breed. The ideas document (06, C1) slices this into about a hundred
  purchases; I adopt that and add the two conditions below.
- **Housing.** A place can house clones up to level 3 as it is, and up to levels 6, 8 and 10 with
  one, two and three densification steps. So the ×1,024 of clones is paid out through housing,
  and money goes to up to 63 densification steps during the era.
- **The Mestizo is never cloned**, since no two are alike. Mestizos grow by adoption instead:
  Chile's refugio gets levels IV and V here. Mestizos are 525 of the 1,759 homes, in 22 of the 23
  places, so this matters.
- **A doble in every place.** The limit of three is lifted. Every place can hold one, and it is
  worth the stars of the route you recorded there. That is up to 22 recordings, each in a place
  with a different local rule, spread over an hour. It is the return of hand play at the end,
  by choice, with a bounded reward (66 stars at most, +99% in all). From here on the doble also
  takes 05's and 06's jobs: it attends the in-person half of an event, and once you have done
  the local move in Venezuela or the Guayanas yourself it keeps pioneering there at half pay
  while you are elsewhere.
- Venezuela and the Guayanas, and a lightning rod per place.

### 7.3 Espacio (410–480): launches that build Mars

The gate needs the spaceport and the lightning rods. The loop:

1. **Cargas** come from storms: one per pararrayos every 96 s. With 21 rods that is about 13 a
   minute.
2. **Payload** comes from embarques: one tanda per connected place every 120 s. Giras you point
   at the Guayanas stop paying as giras and start feeding rockets. That is a real trade.
3. **Rockets** come from Cohete levels (8 today, `src/config/upgrades.ts:90`): one rocket each,
   120 s turnaround.
4. A **launch** takes one rocket, 10 cargas and the waiting payload. A "Programa de lanzamientos"
   switch launches whenever all three are ready, so it never needs you.
5. **The Moon** (420) turns each landed tanda into lunar walks.
6. **Mars** (440) takes 15 domes at 3 launches each: 45 launches in 35 minutes, 1.3 a minute.
   Four rockets allow 2 a minute, but cargas allow only 1.3, with nothing left over for the Moon.
   Cargas are the tight resource on purpose, so that rod levels matter, but 10 per launch is a
   first guess that needs tuning.
7. Storms on Mars stop landings for 18 s in every 96 until the Cúpula is bought.

Purchases in the era: 8 rockets, 15 domes, 2 infrastructures, the last capability levels.
The Viaje a Marte stops being a price you wait for and becomes a building site you watch fill.

Where it shows. 05 plans a *Cuenta regresiva a Marte* for minute ~413 (its T6): a checklist
whose items each take 5% off the trip. The dome count belongs on it ("Domos: 9 de 15").

One choice left open on purpose. 06 proposes that Mars has no signal and is run in person (its
C3). With these edges either works; it is a decision about the feel of the last half hour. My
preference: the pioneer walks and the storm stay in person, as in every place, and the domes
are bought from the device, so that "you never go back to do the same thing" holds to the end.

### 7.4 What landed in the code while I was finishing

Another thread is building late-game content in the main checkout. I read it five times: at
23:10, 23:38 and 23:53 on 2026-12-15 and at 00:07 and 00:13 on the 16th
(`src/config/progression.ts`, `src/config/upgrades.ts`, `src/config/craters.ts`,
`src/i18n/strings.ts`). Something had changed each time, so treat all of it as moving. The
table is the last read.

| New in the code | What it is | How it relates to this document |
|---|---|---|
| **Clonar razas** | Five purchases planned from 359 to 396, one per group of breeds (the Mestizo alone, then groups of 12, 7, 7 and 4 breeds). Walks of those breeds pay ×2 (×3 at 23:10). | The same idea as the líneas de cría of 7.2 and of 06's C1, in 5 slices where 06 has 103. My two conditions attach to it unchanged: a line can be bought when its breeds are registered (Linaje), and its dogs need housing (Urbanismo). Its first line clones the Mestizo, which 06 and I both keep unclonable. |
| **Firulaisear un país** | Eleven purchases planned from 361 to 406, one per country. Each requires that country's infrastructure. Walks there pay ×2. | The first purchases in the code that require a named place, which is the mechanism section 5.3 asks for. They are the same mechanic as 04's Sucursal and my densification step (section 14.3, point 9). Two cautions: each is a flat ×2, the pattern this document replaces; and the name is built on "Firulais", a dog's personal name, where the user's rule is that dogs go by breed (06 flags the older Clones strings for the same reason). |
| **Rocket parts** | Nafta de yerba, 3 levels from 416: walks on the Moon and Mars ×1.5 each. Escotilla perruna, 425: robots ×2. Propulsores, 434: pioneer walks ×2. | More purchases in the emptiest era, which 7.3 also wants. In the launch loop they would be upgrades to the loop and not factors: fuel shortens the turnaround, the hatch enlarges a tanda, thrusters cut the launches a dome needs. |
| **Four crater bases on the Moon** | Copérnico, Kepler, Tycho and Shackleton, founded at 423, 432, 441 and 455 and inaugurated at 428, 437, 446 and 460. Each is a district of the Moon with its own pioneer cycle. Inaugurating one multiplies every walk by ×1.25 (×1.5 at 23:10) and gives the Moon two more robot slots. | Four more pioneer cycles where the run was emptiest, which is good. Also four more flat factors, ×2.44 together. In this design each base would be a landing site: one more tanda per launch, plus its slots. The two slots per base are the first per-place slot change in the code, the lever Energía uses. |
| **Planned minutes in Espacio** | The Moon's infrastructure at 416 (it was 420) and Mars' at 450 (440). The trip to Mars is at 475, as before; at 00:07 it was at 478. | My cards, table and graph keep 420 and 440. Every edge still respects the planned minutes. The 35 minutes I give the 15 domes become 25. |
| **The curve from minute 300** | `CURVE` has Franquicia at 1.3 orders of magnitude an hour (it was 1.6), Clones opening at $4.7e18 a minute (8.8e18) and Espacio at $2e19 (8e19). At 00:13 it also had a new last row: from Mars' infrastructure at minute 450 the plan climbs 7 orders of magnitude an hour. The plan's end at minute 480 was $9.7e23 a minute until 23:05 (22.2 orders of magnitude in all), $2.4e23 at 23:53 (21.6) and $1.4e25 at 00:13 (23.4). | The shares of the plan I quote and the minutes in Appendix A use the curve as it stood until 23:05. Up to minute 450 the change goes the opposite way from 04's proposal for the same stretch (Clones from 2.5e19 at 1.8 an hour, Espacio from 1.5e21 at 2.4): the two differ by ×5 at minute 355 and by ×75 at minute 410. After 450 it puts 3.5 orders of magnitude into the half hour where I put fifteen domes. |

What follows from it:

- Sections 7.2 and 7.3 are proposals against a baseline that is being replaced. The lab and the
  launch loop should be fitted to what that thread ships, with them.
- The budget in section 2.5 ("the same total, about ×37,000") was computed on the 22 factors
  that existed. The new purchases add factors of their own: ×2 on every breed once the five
  lines are bought, ×2 on every country, ×2.44 from the craters.
- No full pace run of the new tree is on disk. At 23:53 the file was a run up to minute 330. At
  00:07 and at 00:13 it was a partial run from a snapshot at minute 330, landing on Mars at
  462.8 and then at 464.8. In both, the bot buys the Clones gate at 332.5, before Colombia's
  infrastructure at 340.4, so my Clones edge would bind by 7.9 minutes; and it buys the
  Espacio gate at 391.2, after the Guayanas' infrastructure at 375.8, so the edge that bound
  by 8.9 in the 20:02 run holds by 15.4. Which late edges bind depends on tuning that is
  still in progress. The check against the plan does not: all 34 edges respect the planned
  minutes in the file as I read it at 00:13.

---

## 8. Globos and drones. Needs the air thread's agreement

Everything in this section touches the air economy, which another thread owns. It is a proposal
to that thread, not a decision.

What is mine and does not need them: the two era gates. Globos needs Giras and La Postal. Drones
needs Energía and Altura.

**Why this section matters more than its length.** Balloons and drones are a separate stream of
computed units (`src/config/empire.ts`). In the last full run air was 31% of income at minute
240 and 52% at 260 (`samples` in the 20:02 report). Over minutes 240 to 390 air units earned
50.5% of the money, walks by hand 45.3% and walkers and robots 4.2% (01-audit, section 5.1).
Seven capabilities are inaugurated in that stretch, from Bolivia at 245 to the Guayanas at 385,
and all of them act on walkers and robots. At a 4% share, ×1.5 on the ground is ×1.02 on the
company. There are three ways out, and the first two are the air thread's to choose:

1. Air units serve ground demand (the proposal below). The map then caps them and the
   capabilities feed them.
2. Air units stay as they are but are capped by map features (the smaller version below).
3. Air stays as it is. Then, from minute 240, a capability's worth is its gate and its
   purchases, and its income should be paid in company time (seconds of automatic income), as
   Festejos and El Doble already are. That is mine to do, and it is the fallback.

**What I propose to them: air units as a medium for ground demand.** If air units served
segments that live on the map, the map would cap them:

- **Globos fly giras and collect postales.** A road gira needs a land route. A balloon gira joins
  any two places, over the Río de la Plata or the Andes, and collects a postal at each landmark
  it passes. Balloon income would then be bounded by concesiones and by 198 landmarks.
- **Drones dispatch from hubs.** A drone serves express orders (mediodía, festejos, contracts) in
  any place with a helipad. Drone income would be bounded by 198 edificio blocks and by
  megawatts.
- **Megawatts and cargas feed both.** Talleres and hangares draw MW.

06 reaches the same proposal from the dogs' side (its B2: air units as the sky tier of the
excursion network, with income bounded by the demand of the place the dogs come from).

**The smaller version, if they prefer to keep units as they are:** cap unit counts by map
features of inaugurated places (balloons per plaza, drones per helipad) or by megawatts.

**Two edges I would like but cannot have as planned.** "Taller needs Energía" and "Hangar needs
Hubs" both fail the plan: `unit:taller` is planned at 225 and Paraguay's infrastructure at 232;
`unit:hangar` at 260 and Brasil's at 270. In the last run they would bind by 15.0 and 22.5
minutes. They only work if the air thread moves those two nodes later, or as caps instead of
locks.

---

## 9. Branches and choices

| # | Choice | When | What it trades |
|---|---|---|---|
| 1 | Order of places inside an era | From Agencia | Recoleta first gets Premium early; Microcentro first gets the clock early. Slot prices keep it fair. |
| 2 | The three off-path places | Belgrano 95, Uruguay 185, Chile 205 | Income now against speed to the next gate. All three can be done later at a lower relative price. |
| 3 | Modo per place | From Recoleta; locked at Franquicia | Premium pays where PHs and edificios carry the place. It costs the casa doors and, after Chile, their adoptions. Uruguay moves the line one way and Chile the other. |
| 4 | Contracts: where and when | From Puerto Madero | Stack them where the money is today, or keep a slot for the country that opens in ten minutes. A signature lasts 30 minutes. |
| 5 | Term sheet | Serie A, once more at Serie B | Crecimiento (places 20% cheaper) against Rentabilidad (contracts and premium +25%). |
| 6 | Giras: which pairs, and the cabecera | From Argentina | A hub in Buenos Aires links barrios to everything; a hub in Brasil links the big places to each other. |
| 7 | Megawatts | From Paraguay | Which places get more robot slots, up to one per 20 doors. Free to move, with an automatic spread; the robots have to follow. |
| 8 | Brasil's order | 260–285 | Hubs first reaches Franquicia sooner; Orugas first pays sooner in the five beach countries. |
| 9 | What to franchise, and where its robots go | From Franquicia | A franchise locks its Modo and returns its robots. Barrios first frees robots for the countries; countries first earns more royalties. |
| 10 | Dobles, breed lines, dome breeds | From Ecuador | Where your copy works, which breed you clone first, who moves to Mars. |

Choices 3 to 9 are made on la compu and all but the franchise can be revisited. That is the
optimisation stage the genre expects after automation. 05 lists the decisions the device itself
adds (where the next robot goes, transfer or hire, pedidos; its section 6); these ten are the
ones the capabilities add on top.

---

## 10. Synergies

| Pair | What they do together |
|---|---|
| Caniles and Premium | A canil stop takes a premium door from ×1.5 to ×2. Edificio blocks near a plaza are the best premium blocks. |
| Caniles and Adopciones | A canil doubles its place's adoption rate (adoption fairs). |
| La Postal and Giras | A visiting pack arriving at a landmark pays a postal on top. |
| Hora pico and Contratos | A contract is paid at mediodía if the express order of its own block was taken. |
| Hora pico and Hubs | A hub takes the express orders of its block and of the sides facing it, so one line captures more of them. |
| Festejos and the Cuadrilla volante | The squad goes to festejos between middays. |
| Lanchas and Premium | A pier counts as the premium stop in places with no plaza for a canil: La Boca, Puerto Madero. |
| Lanchas and the Moon | The cadena learnt on Tigre's island is what makes a line worth a robot among domes that stand one to a block. |
| Trato humano and Contratos, Premium, La Postal | All three double. |
| Energía and Linaje | Megawatts put a breed's homes on lines, and walks on lines are what register it: the Terrier brasileño waits for Brasil's megawatts. |
| Energía and Franquicia | A franchise returns its robots; megawatts are the slots they go to. |
| Energía and Pararrayos | Storm charges are megawatts. |
| Altura and Puerto espacial | Pressurised batteries are a condition for the Moon. |
| Linaje and Adopciones | Registered breeds are cloned; Mestizos are adopted. Two ways to grow dogs per home. |
| Urbanismo and Premium | Densified blocks gain flats, so a casa place can turn Premium late. |
| El Doble and 05's stars | A doble is worth the stars of the route you recorded in that place. |
| El Doble and any new place | Once you have done its move, a doble keeps pioneering a frontier place while you are elsewhere. |
| Giras and Puerto espacial | A gira turned embarque feeds rockets instead of paying. |

One pair pulls apart on purpose: Premium and Adopciones want opposite things from a place's
casas (card 12).

---

## 11. The 8 hours as the player lives them

Minutes are the plan's. Times in brackets are hours and minutes.

- **0 (0:00), Villa del Parque.** I walk a Mestizo around the block, then three dogs, then six.
  Flyers, a better reputation, the first edificio clients.
- **25 (0:25), Empleados.** I hire my first walker and record the circuit by walking it once
  around my best block.
- **33 (0:33).** Villa is filling. My three walkers have its three best blocks and the doors
  there are always out walking. The next block would add less than the last one did. The map
  shows Caballito.
- **35 (0:35), Caballito.** My walkers earn a tenth here, so I walk it myself. I wait at the
  parada, the tram comes, the pack rides to the next stop and pays double.
- **40 (0:40), Abono del Tranvía: La Línea.** I rode the tram four times and the button lit.
  Every block now has a line. A minute later I have a celu, and I hire one more walker for
  Villa from where I stand. It gets off the colectivo and takes a block I never recorded.
- **45 (0:45), Palermo.** It asked for La Línea. The park has a canil. Dogs I take inside run
  loose and pay double.
- **55 (0:55), Canil propio: Caniles.** The card of Villa says "Plaza: cabe un canil". I build
  it from the celu, and Caballito's too. The lines that pass those plazas earn about a third
  more. I did not go back.
- **62 (1:02), La Boca.** No plaza here is big enough for a canil. I learn the place by walking
  Caminito without letting the dogs stop at the tango.
- **70 (1:10), Pase de Caminito: La Postal.** Visitors appear at the Planetario, the Rosedal, the
  tram depot. My big packs get photographed. Villa has three landmarks; Palermo has five.
- **75 (1:15), Agencia.** It asked for La Postal. I get la compu: every place on one screen. From
  now on I travel to pioneer or to watch.
- **80 (1:20), Recoleta.** It asked for Caniles. A pack picked only from PHs and edificios pays
  triple through the cemetery.
- **88 (1:28), Convenio: Premium.** I switch Palermo to Premium: 30 of its 37 doors are PHs and
  edificios, and it earns about 40% more. Villa stays in Volumen, where it would gain nothing.
- **95 (1:35), Belgrano.** Not required. I go for the dragon, and at 103 festejos start: every
  two and a half minutes one of my places lights up.
- **110 (1:50), Microcentro.** Seventeen doors. I am not here for the clients. I learn to cross
  the 9 de Julio on the green wave, and at 116 the company gets a clock. At midday every shop
  orders an express walk. The lines that pass a shop pick it up, and a van drops my flying
  squad on the blocks no line passes.
- **120 (2:00), the Nordelta era.** It asked for Premium and Hora pico.
- **125 (2:05), Puerto Madero.** At 132 I sign my first three towers. Each pays every midday
  that one of my lines passes its block in time.
- **140 (2:20), Tigre.** Most of the doors are on the island and there is one footbridge. At 146
  the lancha fixes that for me, and my walkers get lines that chain the stilt houses three at a
  time. Piers appear on Palermo's lakes and the Riachuelo, and a locked card changes: "Uruguay.
  Necesita: Lanchas (Tigre). Listo".
- **150 (2:30), Nordelta.** Fourteen doors and a lake with four flags. At 155 the gate pass gets
  me into the clubhouse, the seed money arrives, and I lap the lake with the investor's Galgo
  while I am here. Serie A shows four goals. I have three places cubiertos and need five. La
  compu shows La Boca with one walker and Microcentro with two, so I move two walkers out of
  Villa del Parque and hire one, from here.
- **159 (2:39).** Serie A closes on la compu. The round pays for the factory.
- **160 (2:40), Robots.** Every walker is a robot and pays ten times more. Nothing else changes
  on the plano: the same lines, the same doors. A robot has pack to spare, so what limits a
  barrio is now plainly its doors. Growth is no longer in Buenos Aires.
- **165 (2:45), Argentina.** The world map opens. 292 doors, and six robots put 74 of them on a
  line. I walk a dog from Mendoza into Córdoba and it pays double.
- **175 (2:55), Ruta 40: Giras.** I draw three roads on the map: Palermo to Bariloche, Microcentro
  to Mar del Plata, Tigre to Salta. Little combis start crossing.
- **185 (3:05), Uruguay.** Not required. I share a mate at each door. At 195 my robots carry a
  thermos: premium doors, postales and contracts pay double. Villa del Parque is now worth
  switching to Premium.
- **205 (3:25), Chile.** Not required either. Quiltros follow me and I find them homes. At 212
  the refugio starts placing street dogs in every place I own, two to a casa. Tigre will more
  than double, so it stays in Volumen.
- **220 (3:40), Globos.** It asked for Giras and La Postal.
- **225 (3:45), Paraguay.** I went up the river with the lanchas. Tereré in the shade. At 232 I
  get 13 megawatts and send nine of them to Argentina. The robots of two full barrios follow.
- **240 (4:00), Bolivia.** The teleférico. At 245 robots ride cable cars everywhere and my lines
  learn to go up a hill and come back. The 26 doors on Valparaíso's hills, which no line could
  reach, get one.
- **255 (4:15), Drones.** It asked for Energía and Altura.
- **260 (4:20), Brasil.** The biggest place since Argentina. In São Paulo a whole tower comes
  down at one door. At 270 every block of edificios I own has a hub. At 285, tracks for the sand:
  Punta del Este and Mar del Plata get their beaches.
- **300 (5:00), Franquicia.** It asked for Hubs and eight places cubiertos. I franchise Villa del
  Parque first. It hires its own crew, leaves my list, starts paying royalties and sends me
  back six robots, which go to Brasil.
- **305–347 (5:05–5:47), Perú, Ecuador, Colombia.** Breeds get registered one by one; the
  Terrier brasileño waits until Brasil has more lines. In Quito I record a route up the
  Panecillo and leave a copy of myself walking it. A second copy goes to Palermo, where I
  earned three stars hours ago. In Medellín I learn to add floors.
- **355 (5:55), Clones.** It asked what to clone, who and where. The lab opens at Agronomía, back
  home, beside the cows.
- **360–385 (6:00–6:25), Venezuela and the Guayanas.** I take my ten rides on the Ávila cable
  car and leave a doble pioneering Venezuela while I go on. Lightning rods go up on every
  roof. In Cayenne I can see the rocket.
- **410 (6:50), Espacio.** First launch: ten cargas, a rocket, a pack from every place I
  connected.
- **420 (7:00), the Moon.** My dogs from Caballito are walking in craters.
- **440–475 (7:20–7:55), Mars.** Fifteen empty domes. Each takes three launches. I choose the
  Husky for the first one. Between launches I visit the places where I still lack a star and
  leave a doble.
- **475 (7:55), Viaje a Marte.** The fifteenth dome is lit.

---

## 12. Capabilities by type

**New client types and segments**

| Capability | Client |
|---|---|
| La Postal | Tourists at landmarks, who do not live behind a door |
| Clientela Premium | PHs and edificios served on their own, at a higher rate |
| Hora pico | Offices: shops and edificio blocks, at midday |
| Contratos | Whole towers, on a recurring fee |
| Adopciones | Adopted street dogs: two more per casa, one per PH |
| Giras | Visiting packs from another place |
| Paseo lunar, Colonia | Earth dogs on the Moon; residents of Mars |

**New verbs**

| Verb | Capability | Where you do it |
|---|---|---|
| Soltar | Caniles | automatic at the stop |
| Firmar | Contratos | la compu |
| Financiar | Inversores | la compu, plus one walk at Serie A |
| Conectar | Giras | world map |
| Asignar | Energía | la compu |
| Franquiciar | Franquicia era | la compu |
| Registrar | Linaje | automatic |
| Copiarse | El Doble | la compu; the route it copies was recorded in person, once, by choice |
| Densificar | Urbanismo | la compu |
| Lanzar | Puerto espacial | la compu |

**Logistics and route features**

La Línea (standard circuits and stops), Lanchas (piers, lines that chain small blocks, water
places), Altura (cable cars, lines up a hill and back, altitude), Hubs (one stop for a block
and the sides facing it), Orugas (beaches), Giras (links), Puerto espacial (launches), and
Urbanismo's ciclovías.

**Time-based**

Hora pico (every 180 s), Festejos (every 150 s), Pararrayos (every 96 s), Adopciones (a ramp of
a quarter to half an hour per place), Linaje (a ramp per breed), contract terms (30 minutes),
launch cadence.

**Social, about people**

Boca a boca (the base), Trato humano (robots with manners), Inversores (rounds and a term sheet),
Adopciones (finding homes), Franquicia's royalties (a network effect), Linaje (the registry).

**Resources**

Megawatts (Energía), cargas (Pararrayos), concesiones (Giras), contract slots (Contratos), canil
capacity (Caniles), payload (embarques), and the robots a franchise returns.

---

## 13. Open design risks

In three groups: what the proposal depends on, what has to be decided between documents, and
what is tuning or build.

**A. What the proposal depends on**

1. **Nothing here is simulated.** Every factor is a target. A map-reading capability has more
   variance than a flat factor, so each one needs its own `bun run pace`. The check in 5.3 only
   covers ordering. My own sizing already leaves three targets short: Trato humano (about ×1.7
   of ×2), Adopciones (×1.7 of ×2 before its late levels) and El Doble (×1.14 at minute 330 of
   ×1.5). The flat-factor fallback of 2.5 is what keeps the curve in the meantime.
2. **The ground is 4% of the money from minute 240 to 390.** Without one of the three ways out
   in section 8, the seven capabilities from Bolivia to the Guayanas are gates and purchases
   and not income. Two air edges I wanted do not fit the plan. This belongs to the air thread.
3. **The code moved under all six documents** (the note at the top, and 7.4). Line numbers are a
   snapshot, the full run is gone from disk, and the late game is being extended on the pattern
   this proposal replaces. Someone has to decide which of the two the late game follows before
   either is tuned.
4. **The bot.** It values places by `inaugMul` (`src/sim/bot.ts:412-425`) and does not play local
   moves. It needs a value for each capability, a rule for megawatts, giras, contracts and
   Modo, the pioneer goals of 2.4, and to meet the goals counted in places cubiertos. Until
   then the pace report is not a fair test. 04 proposes a bot that computes automatic income
   (its section 10), which would make all of this cheaper.
5. **Pioneer pay.** It follows automatic income until you inaugurate and freezes afterwards, so
   waiting is rewarded (01-audit, problem 2). The tree limits the wait, because the next gate
   is closed, but does not remove it. 04's rule removes it. With today's rule the keys must
   stay on the infrastructure (section 2.4).

**B. Decisions between documents**

6. **Four things exist in three versions each.** The fiesta (05's event, 06's E1, my Festejos).
   The mode of a place (05's especialidad, 06's Modo del local, my Modo). The copy of yourself
   (05's T5.5, 06's C2, my Doble). The multiplier of one place bought from the desk (04's
   Sucursal, my densification, the code's Firulaisear). Section 14 proposes one of each; until
   someone decides, they are twelve systems.
7. **Who gives the big countries their slots.** 04 sizes a place's circuits by its doors from
   the start, 6 to 12. I keep six everywhere and add megawatts from Paraguay at 232. Both
   cannot carry the same weight. Section 14.3 proposes to stack them: its circuits decide
   which doors are on a line, and megawatts how often they are served.
8. **Three thresholds on three meters.** Cubierto, half the doors on a line, can be measured
   today. Completo is 05's stamp at 85% attended, which a full standard crew did not reach in
   its Palermo probe (57% with people, 64% with robots). 04 suggests 100% of the standard
   circuits for the stamp and 75% for its Sucursales. Franchising asks for completo. One bar
   with three marks has to be agreed (section 14.2). With six slots and block loops, eight
   places cannot even be cubiertos: Tigre, Chile and Perú miss by one circuit, Mars by two,
   and Bolivia, Colombia, Argentina and Brasil by more (Appendix A). Each has its fix in the
   tree: the cadena, the ida y vuelta, megawatts.
9. **Modo balance.** Trato humano pushes every place toward Premium and Adopciones pushes casa
   places toward Volumen. With my numbers the line falls at five casas to three other doors.
   If either number moves much, one mode wins everywhere and the choice is gone.
10. **Megawatts and transfers together can empty old places.** Slots move for free and robots
    follow, so the best play may be to send everything to the newest country. The cap of one
    megawatt per 20 doors limits it and the goals in places cubiertos pull the other way.
    Whether that is enough needs the bot.
11. **Off-path places carry big factors.** Uruguay and Chile are ×2 each. A player who skips
    them falls behind the curve by up to ×4 until they go back. Either accept it, since the
    price of going back keeps falling in relative terms, or make the Globos gate ask for "any
    3 countries". In 04's model a skipped place is 40% of income, a stronger pull than a gate.

**C. Tuning and build**

12. **Reach is unknown.** I counted plazas, landmarks and beaches, not how many líneas touch
    them. `stopReach` decides whether Caniles is worth ×1.1 or ×1.6. The only measurement is
    05's, in Palermo: a plan through the canil that covers every door earned 35% to 61% more, a
    careless mix 13% to 16% less, and a two-block circuit gave 17.0 walks a minute against
    27.8. So a stop must be worth its detour, and the generator needs 05's 60-second trial
    before it keeps a line with a stop. The cadena and the ida y vuelta are arithmetic on the
    block list; neither was generated.
13. **Scope.** 22 capabilities is a lot for one developer. The five blocks and the flat-factor
    fallback are the mitigation. A sensible first cut is the tree edges (data only), La Línea
    with remote hiring, and the six parada capabilities; the rest keep their factor until built.
14. **Five edges bind in the last full run.** Three by 1.7 to 3.2 minutes at the Palermo, Agencia
    and Nordelta gates, where the bot only has to buy an infrastructure before the gate and not
    after. Drones waits 2.0 minutes for Bolivia. Espacio waits 8.9 for the Guayanas, and that
    one matters: the bot reached their infrastructure at 411 against a plan of 390, because
    income after 360 ran at a fraction of the plan. The late game must be fixed for that gate
    to land on time. In the partial runs of the changed tree the late picture is already
    different: in the last two I read, Espacio holds by 15.4 minutes and Clones would bind
    by 7.9 (section 7.4).
15. **Clocks and pressure.** Hora pico, festejos and storms must be fully capturable without the
    player. In-person attendance gives firsts only. If testing shows people feel they must
    watch the clock, lengthen the windows before anything else.
16. **Load on the player.** One new row per place every 20 minutes, and up to about 390 small
    purchases over the run if every canil, signature, step and rod is bought (the table in
    5.4). The three rules at the end of section 6 are the mitigation, and they are 05's caps:
    no slips from clocks, a bulk form on the first day, a rule one device step later. 04 names
    the same risk for its own sweeps.
17. **Contracts outside Buenos Aires.** A contract pays when a line passes its tower in time.
    Six robots put a quarter of a big country's doors on a line, so most towers there cannot be
    kept until megawatts arrive. That is intended, but it means the ×1.25 arrives late where
    most towers are (Brasil 27, Colombia 16).
18. **Trato humano is close to a plain factor.** It doubles three extras. If a stronger form is
    wanted, 06's regulars are the candidate (its B4): a robot with a thermos is what turns a
    home into a regular.
19. **Dobles rest on 05's stars.** They inherit that system's tuning (par, +15%, +35%) and its
    single-place measurement. Up to 22 recordings is hand play by choice, but it can read as
    the chore the user complained about; a doble on the standard plan, for one star, needs no
    visit.
20. **The pioneer goal can block a place.** A timed move a player cannot pull off (the green
    wave, Caminito without a stop) would hold a gate shut. The softer form is in 2.4.
21. **Free order and slot prices.** They change how prices are looked up and need a save
    migration. The pools are small (two or three places), so the freedom is modest.
22. **Art.** New: a visitor with a camera, a door plate, a contract plaque, a thermos, a charging
    post, a lightning rod, a rosette, an equator line, a tinted player, an empty dome lot, the
    Itaipú backdrop. The expensive one is densification outside the porteño blocks.
23. **Saves.** Client ids are append-only (`src/config/stages.ts:78-80`): premium doors, adopted
    dogs, clones and Mars residents must be states of existing clients, not new ones. Brasil's
    second infrastructure needs a second flag.
24. **Performance.** Megawatts add robots and packs to simulate in the largest maps. Unmeasured.
25. **Real places.** Festejos name real celebrations in text only. Comuna 13 is presented as the
    public works it is known for. Venezuela uses lightning, not oil. Itaipú is shown as shared.
    Kourou is in French Guiana and is drawn where it is.

---

## 14. Fit with the other documents

I designed sections 1 to 12 from the code and then read the other five documents. This section
says, for each one, what is the same, what I changed and what is still open. The open points
are risks 6 to 11 seen from the other side.

### 14.1 The audit's eight questions (01, Appendix C)

| # | The audit asks | Answer in this document |
|---|---|---|
| 1 | Does any gate, upgrade or unit need a specific place? | Yes. Nine of the eleven gates and the final purchase name capabilities. 15 of the 22 infrastructures are named by a gate and four more by a place (section 5.3). Guardería needs Caniles. No air unit needs a place: the two edges I wanted fail the plan (section 8). |
| 2 | What do the hands do once automation exists, and for what share of income? | Three things. The pioneer goal of each new place: about three minutes of its local move, some 66 minutes over the run. Pioneer walks until the inauguration, as today. And by choice, firsts and rutas de autor, which El Doble later pays for. The share of income does not change here: pioneer pay keeps today's rule, so it stays at 40–55% until the economy thread changes it. 04's rule brings it to about 9%. |
| 3 | What happens to a player who never opens the next place? | The next gate that names its capability stays closed and says where to get it. The longest anyone can go without inaugurating a required place is one era. The audit's parked bot stops at the Drones gate. A player who never finishes Caballito stops at minute 45. |
| 4 | What happens to a player who never goes back to an old place? | Nobody goes back in person; that is the design. What an unstaffed old place costs now: Serie A asks for 5 places cubiertos, every three of them add a contract slot, the Franquicia gate asks for 8, a festejo in a place with no lines pays nothing, a breed whose homes are off the lines does not register, and only a place that is completo can be franchised and return its robots. |
| 5 | How many minutes is the reward worth on this curve? | By the audit's rule the 22 targets are worth 1.1 to 17.6 minutes each: 146 together, or 73 once the ground's share of automatic income is counted (Appendix A). They are today's sizes under new rules, not new growth. |
| 6 | Does the reward survive the air units? | In part. The seven capabilities from Bolivia to the Guayanas are worth 78 minutes at face value and 11 with the air share. What survives is listed in section 2.5: income paid in company time, gates, and purchases. The rest needs one of the three ways out in section 8. |
| 7 | Can a human do what the pace bot does? | For hiring, yes: La Línea and the celu give the human the bot's remote hires on standard circuits (48 of its 81 hires were made from another place). For pioneering the gap turns round: the bot never plays a local move, and the pioneer goal asks the human for three minutes of one. The bot has to learn one scripted move per place, or the pace run has to waive the goal. The defects in the audit's section 3.4 are not treated here. |
| 8 | What is left after Jubilarse, and which pinned tests change? | Prestige is not designed here. I agree with 04 (its section 7.3): capabilities do not carry over, because they are the structure of a run, and places you have already pioneered skip the goal and are inaugurated from the desk. Since the gates name capabilities, a second run is still ordered by the tree. The tests that change on purpose are in section 5.4. |

### 14.2 With 05, la compu

Taken as it is: the device ladder and its minutes, the golden rule, the standard route moved
from the bot into the sim, the 60-second trial, the stars, the *demanda atendida* meter, the
caps on slips, and its words (plano, ficha, planilla, ruta de autor).

**How the capabilities sit on its ladder.**

| 05's step (minute) | Capability beside it | Relation |
|---|---|---|
| El celu (~41) | La Línea (40) | The celu is offered when Caballito is inaugurated. La Línea is what it hires onto. |
| La Guía (~58) | Caniles (55) | The canil is the first stop drawn on a plano. |
| La compu (~78) | La Postal (70), which opens Agencia (75) | Every later capability adds rows to its planilla and never a screen (section 6). |
| La oficina (~128) | Premium (88), Inversores (155) | The especialidad row is needed 40 minutes earlier, with Recoleta. Its traslados are how Serie A's five places cubiertos get covered. |
| Flota (~166) | Robots (160) | The despachante moves robots; from 232 megawatts move the slots they go to. |
| Sala de control (~228) | Energía (232) | "MW" is a planilla column that its tablero can advise on. |
| Logística (~262) | Hubs (270) | 05 asks for Brasil to carry the regional pools. The two are 8 minutes apart: plan Logística at ~272, or make it what Hubs gives the device. |
| El Manual (~302) | The Franquicia gate (300) | Two halves of one thing (section 7.1). |
| Copiar y pegar (~362) | El Doble (330) | One character (the table further down). |
| Control de misión (~413) | Launches and domes | The launch programme and the dome count go on its Cuenta regresiva. |

**Its asks to this thread** (its section 15).

- *What inaugurating requires.* The price, being there, and the pioneer goal (section 2.4).
- *Palermo: parks in the standard routes.* Yes. Once Caniles is owned the generator prefers
  circuits that touch a canil (card 2).
- *Recoleta: the Boutique speciality.* Adopted, with its numbers (card 4).
- *Puerto Madero: the Pedidos tab.* Contracts are the standing kind of pedido and live in that
  tab, outside its limit of two pedidos at a time (card 7).
- *Tigre: transfers across water.* Compatible, and cheap to add: after Lanchas, a traslado to
  or from Tigre, Uruguay, Paraguay and the Guayanas takes the short time. What Lanchas itself
  gives the device is the cadena, which is what Tigre's plano lacks (card 8).
- *Brasil: regional pools.* The Logística row above.

**Cubierto and completo.** Three documents put a threshold on how well a place is served, on
three different meters.

| Name | From | Defined as | On 05's meter, by its Palermo probe | Used for |
|---|---|---|---|---|
| Cubierto | this document | Half of the doors on a line | About 40% attended | Serie A (5 places), contract slots (one per 3), the Franquicia gate (8) |
| Ready for a branch | 04 | 75% of demand served | 75% | Sucursales, and so densification |
| Saturado, completo | 05 | 85% attended for a full minute | Reached only with every door on a line | The stamp; franchising |
| Saturado | 04 | Every standard circuit staffed | 64% with six robots on today's block loops; 87% on a plan that passes every door | The stamp |

The probe behind the fourth column (05, section 5.3): with robots, the share of time a place
is attended was 0.84 to 0.89 of the share of its doors that were on a line, at one, two, four
and six robots; with people it was 0.75. Six robots on the standard plan had 28 of Palermo's 37
doors on a line and 64% attended; six people, 57%. I use cubierto for goals because it can be
met at that point of the run, read off the plano, and computed today from the plan without a
new meter. Completo is kept for the one decision that should be hard, which is franchising. My
proposal is one bar per place, 05's, with three marks on it at 40%, 75% and 85%, and to restate
my goals on that bar once the meter exists.

**Three systems that should be one each.** The fourth, the branch, is in 14.3.

| | 05 | 06 | This document | One system |
|---|---|---|---|---|
| The fiesta | An event of 5 minutes: the local spot pays double; reinforcements from afar, a sticker in person | E1: every 12 minutes one place holds a 3-minute fiesta; its homes ask twice as often and pay double; a figurita in person | Festejos: every 150 s, for 45 s, up to 30 s of company income by the place's coverage | 06's calendar and its real names, 05's two answers, and my pay rule for the automatic half: 144 s of company income per fiesta is the same +20% as 30 s every 150 s. Belgrano's infrastructure starts the calendar. My 150 s clock goes, which leaves mediodía as the only fast clock. |
| The mode of a place | Especialidad, from ~128: Volumen (walkers 25% faster), Boutique, Vidriera, Escuela | E4, Modo del local: Crecer, Cobrar, Cuidar | Modo, from 88: Volumen or Premium; a franchise locks it | 05's switch. Boutique is my Premium and arrives with Recoleta; the other three arrive with the office. 06's Crecer and Cobrar describe a place that is still filling and can be how the switch behaves until the place is cubierto, not two more options. A franchise locks whatever is set. |
| The copy of you | T5.5, ~362: your clone attends the in-person half of an event for 50% | C2: at Clones, a clone pioneers at half pay wherever you have done the local move ten times | El Doble, 330: works a place for the stars of the route you recorded there | One character, bought at Ecuador. It works a place from 330. From Clones on it also pioneers and attends events, which is when 05 and 06 want those jobs. 05's purchase at ~362 becomes its second level. |

Against 05's Volumen, which is 25% faster than today's service, my Premium figures still split
the barrios: Premium in Puerto Madero, Palermo, Recoleta and Microcentro (×1.37 to ×1.46),
about even in Belgrano and Caballito (×1.30 and ×1.32), Volumen everywhere else.

**Where we differ.**

- *When the especialidad arrives*: ~128 there, 88 here (the end of section 6).
- *Clocks are not events.* 05 budgets one event every 8 to 12 minutes and at most three slips
  on screen. Mediodía and storms fire every 180 and 96 s. They are strips on the device that
  ask for nothing; if they were slips they would use its whole allowance.
- *The reason to record a route.* 05 offers the 97 doors no standard circuit reaches in five
  places as a reason to go and record. Here the ida y vuelta gives those doors a standard
  line at minute 245, so that reason ends there; Perú and the Guayanas open after it and
  never have it. What is left is the better reason: stars, which a recording earns and a
  standard line does not, and which El Doble pays for.
- *Its conditional factor* (its section 6.7) is my fallback for capabilities that are not
  built yet (section 2.5). 04 calls it unnecessary once `inaugMul` is gone. Both are right: it
  is only for the time in between.

### 14.3 With 04, the economy model

04 arrived last and is the document mine depends on most, because it replaces the thing my
targets multiply.

**The same in both.**

- A place stops being a flat multiplier. A capability is earned by pioneering one place and
  changes all of them. Keys gate eras.
- A key must come from a place inaugurated before its gate, so Bolivia cannot gate Globos and
  Brasil cannot gate Drones. Its note to 4.3 and my section 5.2 reach this separately, with the
  same answer: batteries for Drones, logistics for Franquicia.
- Nine of its ten keys sit on the same place as mine: Caballito for the Palermo era, La Boca
  for Agencia, Microcentro for the Nordelta era, Tigre for Uruguay, Nordelta for Robots, Bolivia
  for Drones, Brasil for Franquicia, Ecuador for Clones, the Guayanas for Espacio. The first
  three I took from it. My first tree let La Boca wait until the Globos gate at minute 220.
- The pioneer goal: about three minutes, counted in the local move and not in plain walks.
- Anything bought once per place needs its bulk form on the first day.

**Different, with what I propose.**

1. **The budget.** I kept today's ×37,118 (4.57 orders of magnitude) as the 22 targets, because
   I designed against today's economy. 04 deletes that stack. In its plan, from minute 45 on,
   capabilities carry 2.34 orders of magnitude (1.89 as effects and 0.45 as ground circuits, its
   table 4.4) and the places' own demand carries 6.33. If its model is adopted, its "Effect"
   column replaces my "Target" column and the rules in my cards stay as they are. My targets
   are sizes for today's economy only.
2. **Kinds.** 04 asks for every capability to be one of its four kinds, with a visible client
   segment for each circuit. The table below does that. It has 23 rows, because Brasil gives
   two. Fifteen are the kind 04 gives their place, Urbanismo is in part, five are not (Premium,
   Adopciones, Energía, Pararrayos, Paseo lunar) and two it does not have (Orugas, Colonia).
3. **A capability reads the map; 04's weight is the same everywhere.** Its circuit adds +0.3
   to +0.4 of demand to every place alike. Mine is worth what the place holds. They fit if the
   weight gets a profile: w(place) = w̄ × (features per door in the place) / (features per
   door in the world). The average over all doors is still w̄, so 04's fit does not move. For
   Caniles at w̄ = 0.3 that gives 0.73 in Uruguay, 0.38 in Brasil, 0.20 in Palermo and in
   Argentina, and 0 in Microcentro.
4. **A circuit needs a robot there and a stop here.** In 04 a circuit capability lowers every
   gauge and one more robot per place restores it. Here it needs a thing on the map (a canil, a
   plaque, a pier) and a line that passes it. They can be one purchase: the canil is the robot
   of the Parques circuit, at 04's price. Where a place has no plaza that fits there is nothing
   to buy and its gauge does not drop.
5. **The tenth key.** 04 hangs the Globos key on Chile, as a placeholder ("wind charts"). I
   hang it on Argentina and La Boca: a sightseeing flight needs routes between places and
   things to look at. Chile keeps the capability its own rule teaches, adoption, and stays off
   the gate path. An edge from Chile to Globos would pass both tests (212 before 220 in the
   plan, 198.6 before 207.6 in the bot run), so this is a choice about fiction and about how
   many places a player may skip, not about timing.
6. **How many places a gate may ask for.** 04 names ten keys and says nothing about the chain
   between places. My tree makes 19 of the 22 infrastructures necessary. In 04's economy that
   is more than is needed: a skipped place is 40% of income when it matures, which pulls
   harder than a gate. In today's economy the gate is the only pull. So: keep my edges if the
   first build still pays with today's stack, and relax them towards 04's ten keys plus the
   route edges (water, altitude) when demand per place exists. The edges are data, so this
   costs nothing to change.
7. **Who gives the big countries their slots.** The fact is shared: six robots on block loops
   put 74 of Argentina's 292 doors on a line. 04 answers at the root: each place has 6 to 12
   standard circuits by its doors, a circuit may span three or four blocks, and together they
   pass every door. I answer with a resource: six slots everywhere and, from Paraguay at 232,
   megawatts, one per 20 doors. Both cannot carry the same weight. The only measurement is
   05's Palermo probe. Dividing its attended figures by the share of doors on the circuit: one
   robot on a five-door block kept its doors attended 89% of the time, one robot on an
   eleven-door circuit 50%, and two robots on that circuit 88%. By that, and it is one probe
   in one barrio, twelve long circuits would put all of Argentina on a line and attend it
   about half the time. So the two can be stacked instead of chosen between: 04's circuits
   come with the place and decide which doors are on a line; megawatts add a second robot to a
   long circuit and decide how often those doors are served. My cap of one megawatt per 20
   doors is close to its one circuit per 25. Until Paraguay the countries would be about half
   attended, against about a fifth today.
8. **The 110 doors no block loop reaches.** Three positions: 05 makes them the reason to
   record by hand; 04 makes them a bonus above the ceiling for a recorded route, capped at 25%
   of the place; I give them a standard line with Altura. In order they agree: a bonus for a
   ruta de autor until minute 245, then a new amber segment on eight gauges ("Valparaíso: 26
   puertas del cerro sin atender"), which is how 04 shows any new circuit.
9. **The branch.** 04's Sucursal (×1.6 on a country, from the desk, at 75% served, planned
   from minute 200), my densification step (+30% in a place, three per place, from 347) and
   the Firulaisear that landed in the code (×2 on a country, from 361) are one mechanic: a
   multiplier of one place bought from the desk. 04 already proposes one kind for it,
   `branch`. I agree, as one ladder of three rungs per place: Sucursales for the countries
   from 200, as 04 plans them; Urbanismo at 347 opens the same ladder to the barrios, where
   the growth art that exists can show it, and makes each rung house clones (section 7.2);
   the purchases in the code become the top rung and need a name that follows the breed rule.
10. **When the capability arrives.** At the goal there, at the inauguration here (section
    2.4). It depends on which pioneer pay is adopted.
11. **Robot prices.** 04 recommends flat prices per place in place of one ×1.75 ladder. That
    helps this design: finishing an old barrio becomes cheap, so the goals counted in places
    cubiertos cost little, and megawatt slots are priced in the country they go to. Where my
    cards say "the hire ladder" they describe today's rule.
12. **The curve and prestige** are 04's. One warning: the curve in the checkout was being
    changed while we wrote, and not towards 04's proposal (section 7.4).

**The 22 capabilities in 04's four kinds.** "Target" is today's factor; "04" is the effect
its table 4.3 gives that place.

| Capability | Kind, in 04's terms | What the player sees it serve | Target | 04 | Same kind? |
|---|---|---|---|---|---|
| La Línea | key (Palermo era); it is also what makes a robot a circuit | lines on the plano | ×1.15 | key, ×1.2 | yes |
| Caniles | circuit, by plazas that fit a canil | dogs loose in the canil | ×1.3 | circuit, +0.3 | yes |
| La Postal | key (Agencia; Globos) and circuit, by landmarks | visitors with cameras | ×1.15 | key, ×1.25 | yes, plus a segment |
| Premium | ticket on PH and edificio doors, paid for in coverage of casas | brass plates | ×1.2 | circuit, +0.4 | no: a mode, not added demand |
| Festejos | rate, paid in company time by coverage | the celebrating place | ×1.2 | rate, ×1.25 | yes |
| Hora pico | key (Nordelta era) and circuit, by shops and edificio blocks | offices at midday | ×1.25 | key, ×1.3 | yes, plus a segment |
| Contratos | circuit, by buildings of 5 floors or more, limited by slots | signed towers | ×1.25 | circuit, +0.4 | yes |
| Lanchas | key (Uruguay, Paraguay, Guayanas), coverage (cadena), ticket at piers | piers; island doors | ×1.3 | key, ×1.2 | yes |
| Inversores | key (Robots) | the round's card | ×1.5 | key | yes |
| Giras | circuit between two places, limited by concesiones; key (Chile, Bolivia, Globos) | visiting packs | ×1.5 | circuit, +0.3 | yes, plus a key |
| Trato humano | ticket on postales, premium doors and contracts | the thermos | ×2 | ticket, ×1.5 | yes |
| Adopciones | rate: more dogs per casa and per PH | a second dog at a door | ×2 | key, ×1.3 (Globos) | no |
| Energía | coverage: robot slots where you put them; key (Brasil; Drones) | the MW column | ×1.5 | rate, ×1.5 | no |
| Altura | key (Drones; Perú, Ecuador, Colombia; the Moon), coverage (ida y vuelta) | cabins; doors "sin servicio" | ×1.5 | key, ×1.2 | yes |
| Hubs | key (Franquicia), coverage (doors per circuit) | helipads | ×1.7 | key, ×1.4 | yes |
| Orugas | circuit, by beach tiles | dogs in the surf | ×1.7 | none | new |
| Linaje | ticket per registered breed; key (Clones) | rosettes | ×2 | ticket, ×1.5 | yes, plus a key |
| El Doble | key (Clones); income in company time per star | your copy | ×1.5 | key, ×1.2 | yes |
| Urbanismo | `branch`, three rungs per place; rate (ciclovía); key (Clones; Venezuela) | taller blocks; a green lane | ×2 | rate, ×1.5 | in part |
| Pararrayos | a resource (cargas); key (Espacio; Mars) | rods; the charge counter | ×1.5 | circuit, +0.4 | no |
| Puerto espacial | key (Espacio) | the pad at Kourou | ×1.5 | key, ×1.2 | yes |
| Paseo lunar | circuit, fed by launches | Earth dogs in craters | ×3 | rate, ×2 | no |
| Colonia | 04's `part`: the trip to Mars paid in 15 domes | the domes | ×3 | none | new |

### 14.4 With 06, the ideas

Appendix B compares its capability seeds and its parents for each place with mine. Beyond
those:

- **Adopted.** The lab that sells cloning in slices (its C1; section 7.2). Kourou as the
  Guayanas' capability and as a requirement of Espacio (C3). Mars built dome by dome, with a
  breed chosen for each (C3). The count of ten for the pioneer goal (its figurita 2).
- **Adoption** (its B1). 06 gives every home a second dog and every shop a first one, in five
  levels: ×2.09 dogs in all. I place two per casa, one per PH and none in a flat: ×2.31 in
  dogs, +72% in pay, and different in every place, which is what makes it a choice against
  Premium. Its 165 shop dogs are a good third level, since shops are where Hora pico already
  orders walks.
- **Antojos** (B2) and giras. Its breeds crave something a place has, and the dogs travel to
  it. My giras are the links they travel on. The two fit as one system: its table of eight
  experiences replaces my hand-set landscape tags, and a gira pays its ×1.5 when it carries a
  breed to the experience it craves. The album then says which gira to draw next.
- **The album** (B3) is the screen for Linaje's 31 milestones, and its "Completo" figurita is
  the same mark as completo here.
- **Mudanzas** (B4). Compatible, and a way to make Trato humano more than a factor: a robot
  with a thermos is what turns a home into a regular (risk 18).
- **The reversed Moon** (C3). There the Moon has no dogs: rockets land them and you deliver
  them to the domes. Here each launch lands a tanda from every connected place. 06 gives the
  loop you play by hand on the Moon; I give what feeds it. They need each other.
- **"No signal" on Mars** (C3). Left open in section 7.3.
- **La jornada** (E2) proposes a six-minute day with one rush hour per place and a second from
  Microcentro. Mine is one company clock every 180 s with no day and no tint. It is the smaller
  build of the same seed, and 06's own verdict on the day is "do it last".
- **GuauSap** (A1) is how most of the lines I list under "what the player sees" should be
  told: the neighbours' group announces a capability, a need and a full place.

### 14.5 With 02, the genre research

Its ten patterns, and where this document answers them:

| # | Pattern | Here |
|---|---|---|
| 1 | Complements, not substitutes | Each capability is the only source of its rule, and it reads the map, so the same rule is worth different amounts in each place. |
| 2 | Gates name places; open two or three at once | Nine gates name capabilities. Inside an era the order is free, with slot prices (section 2.5). |
| 3 | Doing it once buys its automation | The pioneer goal is the local move by hand; the capability is that move done by everyone, everywhere. |
| 4 | Remote parity | After the inauguration nothing in a place asks for a trip, and nothing waits there to be collected (section 2.4). |
| 5 | Visible saturation; growth from retroactive capabilities | Each capability adds a row with its own "x de y" to every place. A gira pays its smaller end, which is the weakest-branch rule. |
| 6 | Decisions are allocations of scarce things | Megawatts, concesiones, contract slots, dobles, and a mode per place that takes 60 s to change. No bonus for standing in a place. |
| 7 | Orders give the minute its "why" | 05's pedidos; here, contracts as the standing kind and the investors' rounds as cards of goals. |
| 8 | A ladder per place | Canil, signatures, megawatts, three rungs of densification, ciclovía, rod, doble, franchise. Stars are 05's. Franchising takes the place of re-inauguration. |
| 9 | Walls become activities; manual rewards relative to income | Levels and per-place purchases are planned in the walls. Festejos and El Doble pay in seconds of company income. |
| 10 | Prestige carries knowledge | Not designed here (14.1, question 8). |

Its table of real-world hooks (its section 4.3) has the same anchor as mine for Caballito,
Puerto Madero, Tigre, Paraguay, Bolivia, the Guayanas and, in part, Colombia. Where it
differs, its hooks are mostly powers of the device: la compu itself for Microcentro, the app
for Uruguay, continental coverage for Argentina, cameras for Ecuador. Those powers are now
05's ladder, bought at set minutes. I kept to hooks that are already the place's local rule
(test 1 in section 2.2), so the mate stays Uruguay's and the quiltros Chile's. Its Atacama
observatories would be a better fiction than "wind charts" if Chile were to carry a key, but
the map has no observatory and Chile's rule is adoption.

### 14.6 What has to be decided, in the order I would decide it

| # | Decision | My recommendation | Risk |
|---|---|---|---|
| 1 | Which economy the first build pays with: today's stack or 04's demand per place | It sets the sizes, the number of edges and the slot rule. With today's stack: my targets, as conditional factors until each capability is built. With 04's: its sizes, my rules. | 1, 7 |
| 2 | What bounds the air units | One of the three ways out in section 8. Without it the capabilities from Bolivia to the Guayanas are gates and purchases only. | 2 |
| 3 | What the late game follows: the content landing in the checkout, or 7.2 and 7.3 | Fit the lab and the launch loop to what that thread ships, and put my conditions on it (registered breeds, housing, domes). | 3 |
| 4 | One fiesta, one mode, one copy of you, one branch | The four rows proposed in 14.2 and 14.3. | 6 |
| 5 | One bar per place with three marks | 05's meter, marked at 40%, 75% and 85%. | 8 |
| 6 | When a capability arrives: at the goal or at the inauguration | At the inauguration while pioneer pay follows total income; at the goal once it follows the place. | 5 |
| 7 | Whether Chile carries a key | No: keep Uruguay and Chile as the two large off-path places, and decide risk 11 instead. | 11 |

---

## Appendix A. Measurements

From a read-only script over `WORLD` and `buildClients`. "Canil" is plazas at least 9 tiles wide
and 5 deep. "Tall" is edificios of 5 floors or more. "Plain blocks" are blocks with no styled
building, the only ones the existing growth art covers. Water, sand and ciclovía are tile counts.

| Place | Doors | Casa / PH / edificio | Plazas (canil) | Landmarks | Shops | Edificio blocks | Tall | Water | Sand | Ciclovía | Plain blocks |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Villa del Parque | 46 | 31 / 6 / 9 | 1 (1) | 3 | 5 | 8 | 3 | 0 | 0 | 0 | 8 of 8 |
| Caballito | 38 | 13 / 11 / 14 | 1 (1) | 5 | 2 | 6 | 8 | 0 | 0 | 0 | 6 of 6 |
| Palermo | 37 | 7 / 8 / 22 | 1 (1) | 5 | 5 | 8 | 7 | 51 | 0 | 0 | 8 of 8 |
| La Boca | 38 | 23 / 10 / 5 | 2 (0) | 3 | 5 | 3 | 0 | 462 | 0 | 0 | 0 of 5 |
| Recoleta | 26 | 7 / 5 / 14 | 3 (2) | 3 | 4 | 6 | 0 | 0 | 0 | 0 | 0 of 6 |
| Belgrano | 39 | 15 / 8 / 16 | 1 (1) | 2 | 6 | 7 | 8 | 0 | 0 | 0 | 3 of 7 |
| Microcentro | 17 | 5 / 3 / 9 | 1 (0) | 4 | 7 | 6 | 4 | 0 | 0 | 0 | 4 of 7 |
| Puerto Madero | 27 | 3 / 9 / 15 | 5 (0) | 4 | 4 | 6 | 13 | 366 | 0 | 0 | 0 of 6 |
| Tigre | 33 | 26 / 7 / 0 | 3 (1) | 4 | 2 | 0 | 0 | 1,211 | 0 | 0 | 1 of 23 |
| Nordelta | 14 | 7 / 7 / 0 | 2 (1) | 3 | 1 | 0 | 0 | 429 | 8 | 0 | 0 of 15 |
| Argentina | 292 | 166 / 73 / 53 | 12 (8) | 43 | 26 | 27 | 10 | 2,958 | 432 | 104 | 0 of 44 |
| Uruguay | 79 | 32 / 17 / 30 | 8 (8) | 11 | 4 | 10 | 11 | 1,530 | 528 | 0 | 0 of 13 |
| Chile | 89 | 43 / 22 / 24 | 8 (4) | 11 | 6 | 9 | 9 | 974 | 88 | 0 | 0 of 13 |
| Paraguay | 69 | 45 / 17 / 7 | 8 (6) | 3 | 5 | 5 | 0 | 864 | 0 | 0 | 0 of 9 |
| Bolivia | 132 | 82 / 30 / 20 | 3 (3) | 7 | 10 | 12 | 0 | 0 | 0 | 0 | 0 of 19 |
| Brasil | 248 | 144 / 39 / 65 | 16 (13) | 27 | 25 | 30 | 27 | 2,577 | 835 | 0 | 0 of 41 |
| Perú | 103 | 67 / 14 / 22 | 4 (3) | 11 | 12 | 14 | 4 | 216 | 144 | 0 | 0 of 16 |
| Ecuador | 92 | 55 / 21 / 16 | 9 (6) | 15 | 8 | 11 | 1 | 486 | 0 | 0 | 0 of 13 |
| Colombia | 165 | 106 / 24 / 35 | 13 (7) | 16 | 15 | 15 | 16 | 942 | 268 | 360 | 0 of 25 |
| Venezuela | 50 | 27 / 8 / 15 | 3 (2) | 5 | 4 | 5 | 7 | 792 | 0 | 0 | 0 of 8 |
| Guayanas | 95 | 54 / 28 / 13 | 8 (5) | 13 | 9 | 10 | 0 | 1,719 | 0 | 0 | 0 of 13 |
| Luna | 15 | 4 / 8 / 3 | 1 (0) | 0 | 0 | 3 | 0 | 0 | 0 | 0 | 0 of 15 |
| Marte | 15 | 4 / 3 / 8 | 1 (0) | 0 | 0 | 8 | 0 | 0 | 0 | 0 | 0 of 15 |
| **Total** | **1,759** | **966 / 378 / 415** | **114 (73)** | **198** | **165** | **209** | **128** | | | | **30 of 335** |

Other counts:

- Doors within 3 tiles of water: Brasil 17, Tigre 11, Nordelta 2, Palermo 1, Guayanas 1, none
  elsewhere. Doors within 4 tiles of sand: Brasil 17, none elsewhere. Water and beaches are
  mostly at the edges of the maps, which is why piers and beaches are designed as stops on a
  line and not as doors to unlock.
- Tigre: 21 of 33 doors are on the island. Bolivia: 16 doors on El Alto's rim. Chile: 26 doors
  on Valparaíso's paseo.
- Clients per breed: Mestizo 525 (in 22 places), Labrador 139, Golden 105, Border collie 91,
  Terrier brasileño 87 (Brasil only), down to Dálmata 4 and Bobtail 1.
- Today's factors multiply to ×7.54 over the nine barrios, ×547 over the eleven countries and ×9
  over the Moon and Mars: ×37,118 in all, 4.57 orders of magnitude.
- Bot purchases per era in the last run: Robots 75, Globos 49, Drones 91, Franquicia 19, Clones
  16, Espacio 38.

### Coverage by block circuits

From a second read-only script that uses the bot's `blockLoop`, the game's own route check and
`clientsOnRoute`. I ran it again at 00:05 on the changed tree and the Earth and Mars rows came
out the same. Circuits are picked greedily by the doors they add. The standard generator ranks
by tier-weighted doors that nobody serves, so it can need one circuit more: in Palermo it put
20 and 28 doors on a line with four and six walkers (05, section 5.3), where the best four and
six circuits hold 22 and 31. The fourth and sixth figures of each row agree with 05's own table
(its section 1.4) in all 22 places.

| Place | Doors | Valid block circuits | Doors on the best 1 to 8 circuits | Circuits for half the doors | Circuits for every reachable door | Doors no block circuit reaches |
|---|---|---|---|---|---|---|
| Villa del Parque | 46 | 8 | 7, 14, 20, 26, 32, 37, 42, 46 | 4 | 8 | 0 |
| Caballito | 38 | 6 | 7, 14, 20, 26, 32, 38 | 3 | 6 | 0 |
| Palermo | 37 | 8 | 6, 12, 17, 22, 27, 31, 34, 37 | 4 | 8 | 0 |
| La Boca | 38 | 5 | 8, 16, 24, 31, 38 | 3 | 5 | 0 |
| Recoleta | 26 | 6 | 5, 10, 15, 19, 23, 26 | 3 | 6 | 0 |
| Belgrano | 39 | 5 | 7, 13, 18, 23, 28 | 4 | 5 | 11 |
| Microcentro | 17 | 6 | 4, 7, 10, 13, 15, 17 | 3 | 6 | 0 |
| Puerto Madero | 27 | 6 | 6, 11, 15, 19, 23, 27 | 3 | 6 | 0 |
| Tigre | 33 | 23 | 6, 12, 13, 14, 15, 16, 17, 18 | 7 | 23 | 0 |
| Nordelta | 14 | 12 | 2, 4, 6, 7, 8, 9, 10, 11 | 4 | 9 | 2 |
| Argentina | 292 | 43 | 15, 30, 44, 56, 65, 74, 82, 90 | 15 | 39 | 6 |
| Uruguay | 79 | 13 | 10, 19, 28, 36, 44, 50, 55, 60 | 5 | 13 | 0 |
| Chile | 89 | 10 | 7, 14, 21, 28, 34, 40, 46, 52 | 7 | 10 | 26 |
| Paraguay | 69 | 9 | 9, 18, 27, 35, 43, 50, 57, 63 | 4 | 9 | 0 |
| Bolivia | 132 | 16 | 9, 18, 26, 34, 42, 50, 58, 65 | 9 | 16 | 16 |
| Brasil | 248 | 41 | 13, 23, 33, 42, 51, 59, 67, 75 | 15 | 39 | 0 |
| Perú | 103 | 13 | 9, 18, 26, 34, 41, 48, 54, 60 | 7 | 13 | 19 |
| Ecuador | 92 | 13 | 9, 18, 27, 35, 43, 51, 58, 65 | 6 | 13 | 0 |
| Colombia | 165 | 24 | 11, 20, 29, 38, 47, 55, 63, 70 | 10 | 24 | 5 |
| Venezuela | 50 | 8 | 9, 18, 26, 32, 37, 42, 46, 50 | 3 | 8 | 0 |
| Guayanas | 95 | 10 | 10, 18, 26, 34, 41, 48, 55, 61 | 6 | 10 | 25 |
| Marte | 15 | 15 | 1, 2, 3, 4, 5, 6, 7, 8 | 8 | 15 | 0 |

What the cards take from it:

- With six slots and block loops, 14 places can be cubiertos. Eight cannot: Tigre, Chile and
  Perú need a seventh circuit, Mars an eighth, Bolivia 9, Colombia 10, Argentina and Brasil 15
  each.
- The five cheapest places to cover by minute 155 take 15 walkers (three each). The eight
  cheapest by minute 300 take 27 (five places at three, three at four).
- Tigre: two mainland blocks of 14 × 6 and 11 × 4 tiles hold six doors each, and 21 blocks of
  3 × 3 or 4 × 3 tiles hold one door each. I read that from the block list; my probe's
  island/mainland label failed, so "the 21 small blocks are the island's" rests on their size
  and on the count of 21 island doors.
- The 110 doors no block circuit reaches lie along single streets: Valparaíso's paseo (26;
  its three cerro blocks fail the route check as blocked), Georgetown (25), Arequipa (19), El
  Alto's rim (16), and one face each in Belgrano (11), Argentina (6), Colombia (5) and Nordelta
  (2). 05 counts the same doors in its section 1.4.
- The Moon is left out. Its map gained the crater bases' domes at 23:06 and has 25 doors in
  my last run, where it had 15. My probe does not open the new districts, so its row would not
  be comparable. Before the change it read like Mars: 15 circuits of one door.

### What each target is worth in minutes

The audit's rule (its section 2.3): a factor K on all income brings every purchase forward by
60 × log10(K) / g minutes, where g is the growth of the era in orders of magnitude an hour.
The last two columns count only the ground's part. K becomes 1 + (K − 1) × the share of
automatic income that walkers and robots earned in the window of the last full run in which
the place is inaugurated (01-audit, section 5.1). The curve is the one that stood until 23:05.
With Franquicia at 1.3 an hour, as the checkout has it now, the "Minutes" of Perú, Ecuador and
Colombia are 13.9, 8.1 and 13.9.

| Place | Target | g | Minutes | Ground share | Minutes with the share |
|---|---|---|---|---|---|
| Caballito | ×1.15 | 3.05 | 1.2 | 100% | 1.2 |
| Palermo | ×1.3 | 3.4 | 2.0 | 100% | 2.0 |
| La Boca | ×1.15 | 3.4 | 1.1 | 100% | 1.1 |
| Recoleta | ×1.2 | 1.5 | 3.2 | 100% | 3.2 |
| Belgrano | ×1.2 | 1.5 | 3.2 | 100% | 3.2 |
| Microcentro | ×1.25 | 1.5 | 3.9 | 100% | 3.9 |
| Puerto Madero | ×1.25 | 1.2 | 4.8 | 100% | 4.8 |
| Tigre | ×1.3 | 1.2 | 5.7 | 100% | 5.7 |
| Nordelta | ×1.5 | 1.2 | 8.8 | 100% | 8.8 |
| Argentina | ×1.5 | 3.5 | 3.0 | 100% | 3.0 |
| Uruguay | ×2 | 3.5 | 5.2 | 100% | 5.2 |
| Chile | ×2 | 3.5 | 5.2 | 76% | 4.2 |
| Paraguay | ×1.5 | 2.6 | 4.1 | 76% | 3.2 |
| Bolivia | ×1.5 | 2.6 | 4.1 | 9.6% | 0.5 |
| Brasil | ×3 | 3.0 | 9.5 | 5.8% | 1.0 |
| Perú | ×2 | 1.6 | 11.3 | 2.0% | 0.3 |
| Ecuador | ×1.5 | 1.6 | 6.6 | 1.8% | 0.1 |
| Colombia | ×2 | 1.6 | 11.3 | 1.8% | 0.3 |
| Venezuela | ×1.5 | 0.6 | 17.6 | 11% | 2.3 |
| Guayanas | ×1.5 | 0.6 | 17.6 | 31% | 6.3 |
| Luna | ×3 | 3.5 | 8.2 | 70% | 6.5 |
| Marte | ×3 | 3.5 | 8.2 | 70% | 6.5 |
| **All 22** | | | **146** | | **73** |

Two cautions. Paraguay's 76% is the window it is bought in; eight minutes later the share is
9.6% and the same target is worth half a minute. And the seven rows from Bolivia to the
Guayanas add up to 78 minutes at face value and 11 with the share, which is the size of the
dependency on the air thread.

## Appendix B. Differences with the capability seeds in 06-ideas, section 3

I read that section after designing mine. Where we agree I kept one wording; where we differ, this
is why.

| Place | 06-ideas | This document | Note |
|---|---|---|---|
| Caballito | Standard routes | La Línea | Same. |
| La Boca | La marca: new places open with clients | La Postal: tourists at landmarks | Mine adds a client type that reads the map. Theirs could be its level II. |
| Belgrano | Importación: robot parts, needed for Robots | Festejos, off the gate path | Robots already has one clear gate (investors), and the dragon is the rule you learn there. I also preferred not to tie the Barrio Chino to imports. |
| Argentina | Larga distancia | Giras | Same idea; mine defines the link. |
| Uruguay | Fidelidad: regulars level faster | Trato humano | Compatible; they could be one capability. |
| Chile | Refugio: adoption | Adopciones | Same. |
| Paraguay | Energía | Energía | Same; mine makes it an allocated resource. |
| Bolivia | Lithium batteries, with the timing problem noted | Altura, gating Drones | Resolves the timing problem (section 5.2). |
| Perú | Caminos: franchises manage themselves | Linaje: the breed registry | Self-management is the Franquicia era's own verb here. |
| Ecuador | Estación científica (Galápagos) | El Doble (Mitad del Mundo) | Both gate Clones. Their "clon pionero" (C2) is my doble, moved earlier so it is a requirement. |
| Colombia | Café: a second hora pico | Urbanismo | Clones need housing; a second clock adds little. |
| Venezuela | Catatumbo powers clone levels | Pararrayos: charges for megawatts and launches | Same anchor, pointed at Espacio. |
| Guayanas | Puerto espacial | Puerto espacial | Same. |
| Luna | Gravedad baja: cheap launches | Paseo lunar | Compatible. |

Three more notes on that section:

- Its Bolivia row offers the Taller as the thing to gate in place of the Globos era. That edge
  fails the plan by 22 minutes (section 5.2).
- Its Paraguay row points Energía at talleres and hangares. I wanted the same edge; it fails
  the plan by 7 minutes (section 8).
- Its Perú row, franchises that manage themselves, is here the verb of the Franquicia era
  and, on the device, 05's Manual.

06 also proposes a parent for each place, drawn on the map as a named link (its A2). Against
the edges of section 5.3:

| Place | 06: link and parent | Here | Same? |
|---|---|---|---|
| Uruguay | El buque por el Río de la Plata; Tigre | Lanchas (Tigre) | Yes |
| Chile | Cruce de los Andes; Argentina | Giras (Argentina) | Yes |
| Paraguay | Hidrovía Paraná–Paraguay; Tigre and Argentina | Lanchas (Tigre); Argentina comes with the Globos gate | Yes |
| Bolivia | La Quiaca–Villazón; Argentina | Giras (Argentina) | Yes |
| Brasil | Puente de la Amistad; Paraguay | Energía (Paraguay) | Yes |
| Perú | Lago Titicaca; Bolivia | Altura (Bolivia) | Yes |
| Ecuador, Colombia | Panamericana; the place before each | Altura (Bolivia) for both | No: here the three countries of the Franquicia era open in any order |
| Venezuela | Puente Simón Bolívar; Colombia | Urbanismo (Colombia) | Yes |
| Guayanas | Roraima and the tepuis; Venezuela | Lanchas (Tigre) | No: here Venezuela and the Guayanas open in either order |
| Luna | Kourou; the Guayanas | The Espacio gate, which needs the Guayanas, and Altura | Yes, plus batteries |
| Marte | La ventana de lanzamiento; Luna | Luna, a rocket and Pararrayos | Yes, plus the rods |

Its link names are good labels for these edges on the map. 06 notes that they are from memory
and need checking before they ship.

## Appendix C. Where the cited lines are now

Line numbers in this document are those of the main checkout until about 23:05 on
2026-12-15. The files below changed after that. I measured the shifts at 23:10 and again at
23:58 and got the same figures. `src/config/progression.ts` changed again at 00:02 and 00:10:
at my last look everything in it below `CURVE` was two lines further down than this table
says. Search by name.

| File | Shift | Cited line → line now |
|---|---|---|
| `src/sim/world.ts` | +1, then +41 from `canAdvance` | `canBuyPlace` 526 → 527; `canAdvance` 683 → 724; `canHire` 723 → 764; `hire` 731 → 772; `travel` 792 → 833; `startRecording` 856 → 897 |
| `src/sim/clients.ts` | +2 to +36 | `LocalState` 85 → 87; `employeeCapacity` 135 → 137; `employeeSlots` 146 → 148; `priceMul` 159 → 163; `walkPay` 168 → 203; `growthMul` 283 → 319; `placesMul` 316 → 352 |
| `src/config/progression.ts` | None up to line 190; +36 from `NODES`; +43 to +46 at the end | `NODES` 193 → 229; `vip` 218 → 254; `guarderia` 226 → 262; `taller` 239 → 275; `hangar` 244 → 280; `clonacion` 251 → 287; `cohete` 255 → 298; the trip to Mars 256 → 302 |
| `src/config/upgrades.ts` | +32 to +50 | `clonacion` 88 → 120; `cohete` 90 → 126; `EFFECT` 119 → 163; `ROBOTS` 159 → 209; `slotsPerArea` 174 → 224; `routeReach` 180 → 230 |
| `src/config/stages.ts` | +1 to +6 | the Moon's district 97 → 98; `PLACE_CHAIN` 132 → 138; `placeAfter` 152 → 158 |
| `src/sim/bot.ts` | +1 to +38 | `blockLoop` 38 → 39; `blockRank` 238 → 243; the value of a place 412 → 426; `hireIn` 504 → 533; "plain pioneer walks only" 612 → 650 |
| `src/sim/local.ts` | +2 to +46 | `pioneerFloor` 243 → 245; `canBuyInfra` 248 → 293; `setTag` 276 → 321; `towerExtras` 433 → 479; `adopt` 560 → 606; `stormPhase` 639 → 685 |
| `src/scenes/WorldScene.ts` | +19 | the inauguration toast 624 → 643 |
| `tests/pace.test.ts` | +1 | |

Also changed after 23:05 and cited here: `src/ui/panels.ts` (line 151 is where it was),
`src/ui/WorldMap.ts`, `src/i18n/strings.ts` and `src/world/places/luna.ts` (not measured). Not
changed: `src/config/local.ts`, `src/config/economy.ts`, `src/config/cities.ts`,
`src/world/eras.ts`, `src/world/baLandmarks.ts` and the barrio and country maps.
