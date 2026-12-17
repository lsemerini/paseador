# 05 — "La compu": the management layer and the automated-era experience

Role: management layer and player-experience design. Scope: the device (phone, then computer, then
mission control), what it lets the player do remotely, standard routes, the decisions and events that
keep the automated game interesting, the screens, the input and the onboarding.

Conventions used in this document:

- Everything stated about today's game cites `file:line` in the main checkout
  (`.`). Everything else is a proposal.
- **[measured]** = a number from a read-only probe I ran against the sim, or from `pace/pace.json`
  (appendix A lists the probes and their limits).
- **[proposed]** = a starting value, to be tuned with `bun run pace`.
- Mechanic names are in Spanish (the game's language, voseo) with a gloss on first use.
- All ASCII mockups use illustrative numbers.

---

## 0. The proposal in ten lines

1. **One device that grows with the business**: *el celu* (a brick phone, minute ~41), then *la compu*
   (a garage PC with a dot-matrix printer, minute ~78), then office, control room and mission
   control. Eleven steps over 8 hours, each adding a verb: reply, see, select all, delegate, watch
   and move, move many, foresee, pool, template, be in two places, autopilot.
2. **Golden rule: you never travel to repeat something you already did in that place.** Presence is
   needed only to pioneer, to cut the ribbon, and for three optional things: recording a signature
   route, playing the hands-on half of an event, and collecting.
3. **The sim already allows it.** `hire(area)` has no presence check, and the bot's 8-hour run is
   played with remote hiring and generated block circuits. Promote the bot's `hireIn` to the game as
   the *recorrido de manual* (standard route): no balance risk, the pace curve was measured with it.
4. **Recording becomes per place, not per employee**: at most ~23 optional recordings instead of 81
   mandatory ones. [measured] In Palermo a hand-made three-circuit plan beats the standard plan by
   35–61% and serves 37 of 37 doors instead of 20–28.
5. **Three distances over the living world, never a dimmed full-screen menu**: *papelitos* (one-key
   paper slips), the *celu* pop-over (the world keeps running and you keep walking), and *el mapa
   vivo* (the place you select is shown live behind a paper index card).
6. **What stays interesting**: scarce robots (each hire costs x1.75 the previous one) allocated
   across places that saturate, transfers versus new hires, one *especialidad* per place, *pedidos*
   (contracts) that ask for a configuration, and where to spend your own time.
7. **Events are opportunities with two answers**: one key from afar (about 30% of the reward) or go
   there (100% plus a sticker). Rewards are paid in seconds of automatic income, so they never need
   re-pricing. Ignoring one costs nothing.
8. **Automation of automation**: slips, then bulk actions, then the Coordinador's policy, then the
   dispatcher, then the franchise manual, then autopilot. Every routine slip is eventually replaced
   by a rule.
9. **Onboarding is one message and one key**: an employee texts "¿Sumo a alguien?" and you press E.
10. **Needs agreement from other threads**: economy (fund the tiers by splitting existing waits; add
    an "engaged" bot profile), demand (the attended-demand meter; today places saturate by slots, not
    by demand), capabilities (which place unlocks which power), air (an "Aire" tab), prestige (routes
    and album persist across Jubilarse).

---

## 1. What the code does today

### 1.1 The presence rules are in the HUD, not in the sim

| Fact | Where | Consequence for this design |
|---|---|---|
| Hiring accepts any open area; there is no position check. | `src/sim/world.ts:723-739` (`canHire(area)`, `hire(area)`) | Remote hiring is a UI change, not a sim change. |
| The staff panel only offers hiring and recording for the barrio you stand in; other employees show "trabaja en ...". | `src/ui/panels.ts:151-185` | This panel is where the "be there" rule lives today. |
| A new hire has no route and earns nothing until you record one. | `src/sim/world.ts:736` (`addEmployee(null, area)`), `src/ui/panels.ts:165-172` | Every hire today means a trip plus a recording. |
| Recording needs you in the employee's area. | `src/sim/world.ts:856-862` | Keep this one: recording is the hands-on skill. |
| A circuit must be closed, at least 160 px, inside the employee's area, and pass within 26 px of at least one client door. | `src/sim/world.ts:909-929`, `src/config/upgrades.ts:179-185` | A generated circuit can be validated with the same function. |
| Travel has no position check in the sim; the HUD shows the button only at the colectivo stop (28 px). | `src/sim/world.ts:792-796`, `src/sim/world.ts:781-785`, `src/scenes/HudScene.ts:701` | "Travel from anywhere" is also a UI change. |
| Dogs on your leash go home unpaid when you travel. | `src/sim/world.ts:799-805` | Every management trip also costs the walk in progress. |
| Infrastructure can already be bought remotely from the world map list. | `src/ui/WorldMap.ts:519-530` | Today the one thing that is remote is the inauguration, and the things that should be remote (hire, route) are not. This design inverts that. |
| Every employee in every place is stepped every frame, wherever you are. | `src/sim/world.ts:211-217` | The business really is running everywhere; only the view is local. |
| Before the infrastructure, automated walks pay 10%; after it, local rules run for automated packs too. | `src/config/local.ts:132`, `src/sim/local.ts:318`, `src/sim/local.ts:453` | "Inaugurated" is already the natural switch for "manageable from the device". |
| An automated walk that does the local thing pays `autoRuleMul` more (Palermo x2, Brasil x3, Perú x2.5, Chile and Colombia x1.5, Argentina, Paraguay and Bolivia x1.25). | `src/config/local.ts:97-122`, `src/sim/local.ts:119`, `src/sim/local.ts:469-474` | A circuit through the local spot already earns more. The game never tells the player. |
| Coins and floating numbers for automated walks appear only if the door is on screen. | `src/scenes/WorldScene.ts:486-495` | Watching a place is already where the feedback is. |
| Slots: 4 per area, +2 with the Coordinador. Hire price grows x1.75 per hire, globally. | `src/config/upgrades.ts:174-175`, `src/sim/clients.ts:146-148`, `src/config/progression.ts:210`, `src/config/upgrades.ts:188-190` | Robots are scarce by price; where each one goes is a real decision. |
| Menus are modals that dim the world to 55% ink and capture the pointer. | `src/ui/kit.ts:183-186` | The management layer must not be built on `Modal`. |
| Keyboard today: WASD and arrows walk, Space and right click are "¡Vamos!". No UI key handling. | `src/input/InputController.ts:28-35`, `src/scenes/WorldScene.ts:149-159` | E, Q, C, M, Tab, R and the digits are free. |

### 1.2 The bot already plays the game this proposal describes

`src/sim/bot.ts:504-513` (`hireIn`) hires in any area and immediately gives the new walker a
circuit around the best city block: `blockLoop` (`src/sim/bot.ts:38-44`) builds the circuit along the
veredas, `blockRank` (`src/sim/bot.ts:238-254`) orders blocks by doors nobody serves yet, weighted
`1 + 2 x tier`. The 8-hour pace report is therefore measured with remote hiring and generated
circuits. The human player is the only one who has to take the colectivo.

### 1.3 The size of the chore [measured]

From `pace/pace.json` (the latest bot run): 462 purchases in 479.3 minutes, of which **81 are
hires**, spread over 19 places (6 in Villa del Parque, Puerto Madero, Brasil, Venezuela, Guayanas,
Luna and Marte; 0 in Recoleta, Belgrano, Tigre and Ecuador). Hires per hour: 8, 7, 15, 11, 9, 3, 9,
19. For a human each of those 81 hires is a trip plus a hand-recorded circuit. At 30–45 seconds each
[my estimate, not measured] that is 40–60 minutes of an 8-hour run spent repeating the tutorial of
minute 27. The last hour has the most (19).

The same file shows the late-game problem from the brief: 12 gaps of 5 minutes or more without a
purchase between minute 328.9 and 460.0, adding up to 114 of those 131 minutes (the longest: 15.7
minutes before the Clones gate and 18.5 minutes before the second rocket level).

### 1.4 The map in numbers [measured]

One shared grid, 23 areas, 335 city blocks, 1,759 client doors. With every place open, a circuit
around a single block is typically 800–840 px long and passes 4–8 doors. The exceptions are
Microcentro (645 px, about 3 doors) and the places with small lots: Tigre (369 px), Nordelta (411 px),
Luna and Marte (463 px), with about one door per block.

| Place | Doors | Valid block circuits | Doors no block circuit reaches | Doors on the 4 / the 6 circuits with most doors |
|---|---|---|---|---|
| Villa del Parque | 46 | 8 of 8 | 0 | 26 / 37 |
| Caballito | 38 | 6 of 6 | 0 | 26 / 38 |
| Palermo | 37 | 8 of 8 | 0 | 22 / 31 |
| La Boca | 38 | 5 of 5 | 0 | 31 / 38 |
| Recoleta | 26 | 6 of 6 | 0 | 19 / 26 |
| Belgrano | 39 | 5 of 7 | 11 | 23 / 28 |
| Microcentro | 17 | 6 of 7 | 0 | 13 / 17 |
| Puerto Madero | 27 | 6 of 6 | 0 | 19 / 27 |
| Tigre | 33 | 23 of 23 | 0 | 14 / 16 |
| Nordelta | 14 | 12 of 15 | 2 | 7 / 9 |
| Argentina | 292 | 43 of 44 | 6 | 56 / 74 |
| Uruguay | 79 | 13 of 13 | 0 | 36 / 50 |
| Chile | 89 | 10 of 13 | 26 | 28 / 40 |
| Paraguay | 69 | 9 of 9 | 0 | 35 / 50 |
| Bolivia | 132 | 16 of 19 | 16 | 34 / 50 |
| Brasil | 248 | 41 of 41 | 0 | 42 / 59 |
| Perú | 103 | 13 of 16 | 19 | 34 / 48 |
| Ecuador | 92 | 13 of 13 | 0 | 35 / 51 |
| Colombia | 165 | 24 of 25 | 5 | 38 / 55 |
| Venezuela | 50 | 8 of 8 | 0 | 32 / 42 |
| Guayanas | 95 | 10 of 13 | 25 | 34 / 48 |
| Luna | 15 | 15 of 15 | 0 | 4 / 6 |
| Marte | 15 | 15 of 15 | 0 | 4 / 6 |

Three things follow, and the rest of the document leans on them:

1. **Every place has at least five valid standard circuits.** A generated route always exists.
2. **In the countries, slots bind long before demand does.** Six robots on block circuits serve 74
   of Argentina's 292 doors and 59 of Brasil's 248. Today a place "saturates" because it has 4–6
   slots, not because clients run out. (For the demand thread.)
3. **Some places have doors no standard circuit can reach** (Chile 26, Guayanas 25, Perú 19, Bolivia
   16, Belgrano 11). That is a visible, concrete reason to go and record a route by hand.

---

## 2. Phone or computer? Both, as one object that grows

**Decision: it starts as a phone and becomes the computer.** It is one system (one UI component that
gains tabs), shown as a different object in each era.

Why the phone first (minute ~41, Empleados era):

- It is how real walkers coordinate: a group chat. The first remote action can be a reply to a
  message, which is the smallest possible tutorial.
- It is in your pocket. At minute 41 you still walk most of the time (you are pioneering Caballito
  and about to pioneer Palermo), so management must work while you walk, with one key.
- With two or three places there is nothing to put on a dashboard. A list of three lines is enough.

Why it becomes the computer (minute ~78, Agencia era):

- The Agencia's own description says "Dejás de pasear vos" (`src/i18n/strings.ts:133`). That is the
  moment the fantasy turns from walker to owner.
- At minute 78 there are four inaugurated places and six more open in the next 75 minutes
  (`src/config/progression.ts:162-167`). A phone shows one place at a time; a desk shows the board,
  which is what makes "select all" possible.

Why it keeps growing: each later room adds one sense (live cameras, forecasts, templates, autopilot)
at the moment the number of places makes the previous tool tiring. The evolution matches the eras
that already exist: Nordelta's money pays for an office, the Globos era gets a control room, the
Franquicia era gets a franchise manual, Espacio gets mission control.

Three rules for the object:

1. **It is paper, not glass.** The HUD's art direction is the city's everyday paper
   (`src/ui/paper.ts:5-19`: receipt, boleto, enamel sign, notebook, ink dot). A modern app UI would
   break it. So the phone is a 1990s brick with a small green LCD and its messages arrive as paper
   slips; the computer prints on continuous green-bar paper with tractor holes; places are index
   cards; contracts are order slips on a spike. Robots and rockets next to a dot-matrix printer is
   already the tone of the game.
2. **It is with you everywhere.** Never gate management behind a trip home: that would rebuild the
   chore this document removes. The office is a frame around the screen, not a location you must
   visit. (An optional, cosmetic headquarters building in Villa del Parque is listed in section 14.)
3. **No real brand names.** The chat is "mensajes" or "el grupo"; do not use a real app's name or
   logo.

---

## 3. The ladder: when it unlocks and what each step adds

### 3.1 The eleven steps

Minutes are planned minutes on the existing curve. Prices are `targetIncome(minute) x wait`, rounded
with `nice` (`src/config/progression.ts:84-106`), computed with the real functions [measured];
the `wait` values are [proposed].

| # | Name | Era, minute | Price (wait) | Inaugurated places then | New verb | What it adds |
|---|---|---|---|---|---|---|
| T0 | La libreta (today's notebook) | 0–41 | — | 1 | — | Everything in person. You learn to hire and record by hand in Villa del Parque (objectives `hire`, `record`, `threeEmployees`, `src/config/objectives.ts:58-62`). |
| T1 | **El celu** | Empleados, ~41 (offered when the first place away from home is inaugurated; Caballito's infrastructure is planned at 40) | $40k (1.2 min) | 2 | Reply | Messages as paper slips. Status line per place. **Remote hiring with the standard route** in inaugurated places. "Ir" from the map works from anywhere. |
| T1.5 | **La Guía** (the pocket street guide) | Palermo, ~58 (right after Canil propio, planned 55) | $300k (1.0 min) | 3 | See | The *plano* of each place with live dots. Choose and re-plan circuits remotely. Unlocks the signature route, its 60-second trial and the podium. |
| T2 | **La compu** | Agencia, ~78 | $8M (2.5 min) | 4 | Select all | *El mapa vivo* (all places at once), *la planilla* (sortable sheet), bulk actions ("Contratar todo lo que alcance", "Poner al día"), the *Pedidos* inbox, *el ahorro* (a reserve automation cannot touch). |
| T2.5 | **Coordinador** (existing upgrade, planned 85, `src/config/progression.ts:223`) | Agencia, 85 | unchanged | 4–5 | Delegate | Besides its +2 slots: a hiring policy. Hires happen by themselves, "parejo" (even) or "donde más rinde" (best return), never below the reserve. |
| T3 | **La oficina** | Nordelta, ~128 | $150M (3 min) | 7 | Watch, move, specialise | *Cámaras*: the selected place is shown live. *Traslados*: move walkers between places. One *especialidad* per place. |
| T3.5 | **Flota** | Robots, ~166 | $2.5e10 (1.5 min) | 10 | Move many | Bulk transfers and the *despachante*: robots in saturated places move to the best free slot of their region by themselves. |
| T4 | **Sala de control** | Globos, ~228 | $1.5e14 (3 min) | 13 | Foresee | *El tablero*: "lo que más rinde ahora" (a ranked advisor), saturation forecast, routes with most headroom. Event radar (60 s warning). *Débito automático*: cheap upgrades buy themselves. *Ronda*: the camera tours your places. Air layer on the map (air thread). |
| T4.5 | **Logística** | Drones, ~262 | $8e15 (2.5 min) | 15 | Pool | Regional pools: the dispatcher follows events and the dog of the day across a whole region. |
| T5 | **El Manual de la franquicia** | Franquicia, ~302 | $1e18 (3 min) | 16 | Template | A new place configures itself on inauguration: crew target, best known circuits, especialidad, event policy. Regional managers apply the manual per world tab. |
| T5.5 | **Copiar y pegar** | Clones, ~362 | $3e19 (3 min) | 19 | Be in two places | Your clone attends the in-person half of an event for 50% of its reward, one at a time. |
| T6 | **Control de misión** | Espacio, ~413 | $4e20 (3 min) | 21 | Autopilot | Earth on autopilot (routine slips resolve by policy), launch windows, and the *Cuenta regresiva a Marte*, a checklist that turns the last walls into goals. |

One step roughly every 40 minutes. The count of places explains the timing: the phone handles 2–3
places, the computer arrives when 4 are about to become 10, fleet tools at 10, forecasts at 13,
templates at 16 (just before the Franquicia and Clones eras add five countries in 85 minutes),
autopilot at 21.

### 3.2 "Split, don't add": how the steps are paid for

The ten purchases above add up to 23.7 minutes of target income. Simply adding them would lengthen
the run by about 5%. The gates between eras cost 35 minutes of target income in total
(`src/config/progression.ts:217-254`: Palermo 3, Agencia 5, Nordelta 4, Robots 4, Globos 4, Drones 4,
Franquicia 4, Clones 4, Espacio 3). **Proposal: each device step takes its wait out of the gate of
its own era**, so planned era minutes do not move and a wait that was one long silence becomes two
shorter ones with a purchase in between. Example: Palermo gate 3 -> 1.8, celu 1.2. This is the
economy thread's call; the numbers above are only a starting point.

### 3.3 Automation of automation

Each routine the player performs is introduced by hand, then made bulk within one step, then made a
rule within two:

| Routine | By hand | Bulk | Rule | Gone |
|---|---|---|---|---|
| Hire | T0 in person, T1 one key per slip | T2 "Contratar todo lo que alcance" | T2.5 Coordinador policy | T5 new places staff themselves |
| Give a route | T0 record per employee | T1 standard route on hire; T1.5 "aplicar al equipo" | T2 "Poner al día" re-plans every place | T5 the manual applies your best known plan |
| Move robots | — | T3 one transfer | T3.5 bulk + despachante | T4.5 regional pools |
| Buy cheap upgrades | UpgradeBar | Catch-up bulk buy (exists: `src/ui/UpgradeBar.ts:384-398`) | T4 débito automático | — |
| Answer events | T1 one key or go | — | T5 event policy, T5.5 the clone | T6 autopilot for routine ones |

The player-facing effect: slips are frequent and simple at minute 45 and rare and interesting at
minute 300, because every simple one has turned into a rule the player chose.

---

## 4. What is remote and what still needs you there

### 4.1 The golden rule

> **Nunca vas a un lugar a hacer algo que ya hiciste ahí.**
> You never go to a place to do something you have already done there.

The corollary is the test for every feature in this document: a trip must have a reason the player
can say out loud. "It is new" (pioneer). "Something is happening" (event). "I can make it better"
(signature route). "I want to see it" (watch, collect). "I have to hire another one" is not on the
list.

### 4.2 The complete list

| Action | Before the place is inaugurated | After it is inaugurated |
|---|---|---|
| Open (buy) the place | Remote, from the map, as today (`src/ui/WorldMap.ts:326-379`: `go` buys it and travels) | — |
| Pioneer walks: the place's unique rule, paying at least 15 s of automatic income per full pack (`src/config/local.ts:143`, `src/sim/local.ts:243-246`) | **In person.** This is the content of a new place. | Optional. A hand walk still pays at least the pioneer pay of the moment you inaugurated (`src/sim/local.ts:303-305`). |
| Buy the infrastructure (inaugurate) | **In person, once** [recommendation, see below] | — |
| Hire | In person, and it pays 10% there (`src/config/local.ts:132`) | **Remote** from T1 |
| Give a route | In person, recording | **Automatic on hire** (standard route, T1). Choose and re-plan remotely (T1.5). Record a signature route: in person, optional. |
| Walkers become robots | Automatic at the Robots era (`src/sim/world.ts:698-704`) | Automatic |
| Global upgrades, air units | Anywhere, as today (the notebook tab bar and the empire panel are already global) | Anywhere |
| Move walkers between places | — | Remote from T3 |
| Especialidad of the place | — | Remote from T3 |
| Pedidos (contracts) | — | Remote |
| Events | — | One key from afar (about 30% of the reward) or in person (100% plus a sticker) |
| Pet capybaras, stickers, find the lost dog yourself | In person | In person |

**Cutting the ribbon in person.** Today the infrastructure has two buttons: one on the HUD while you
stand in the place (`src/scenes/HudScene.ts:184-190`) and one in the world map list that works from
anywhere (`src/ui/WorldMap.ts:519-530`). The second one lets a player inaugurate a place they have
never seen, which is exactly "you can stay in one location and call it a day". Recommendation: the
first purchase of a place's infrastructure is made standing in it (keep the HUD button, drop the map
button). It costs one visit per place, 22 in a run, each to a place with its own rule, and it is the
moment the place "passes to the device". Whether inauguration also needs a number of pioneer walks or
the local thing done N times belongs to the capability thread (an unused string from an earlier
design is still there: "{n}/{m} paseos para inaugurar", `src/i18n/strings.ts:340`).

### 4.3 The hand-over moment

When the infrastructure is bought the game already shows "¡Inauguraste {name}! Todo paga x{n}"
(`src/i18n/strings.ts:435`). Add, in this order:

1. The place's card is stamped **INAUGURADO** with the rubber-stamp frame that already exists
   (`src/ui/paper.ts:168-174`).
2. A slip: "{Lugar} pasó al celu." (later: "a la compu").
3. Its first remote action, offered immediately: "Contratar acá · $X · [E] Dale".

The player learns the loop by seeing it complete: pioneer by hand, cut the ribbon, the place moves
into the pocket.

### 4.4 Travel: only to pioneer or to watch

- From T1, "Ir" on the map works from anywhere. The sim already allows it
  (`src/sim/world.ts:792-796`); only the HUD ties the button to the stop
  (`src/scenes/HudScene.ts:700-713`). The colectivo stop stays as where you arrive and as a free
  button for the nearest destination.
- The slip that confirms a trip says how many dogs go home unpaid; the travel event already carries
  that (`src/sim/events.ts:62-63`).
- From T3 the cameras let you look without going. You go when you want to touch something.

### 4.5 Why watching is rewarding

Six reasons, each built from something that is already in the game:

1. **The money is only visible where you look.** Coins and "+$" pop at the doors on screen only
   (`src/scenes/WorldScene.ts:486-495`). In *el mapa vivo* the selected place is on screen, so its
   coins pop and its lines print on the receipt. Watching is the feedback loop of the genre, in the
   street instead of in a number.
2. **The place shows its state.** The crew walks the dashed circuits (`src/render/RouteLines.ts:24-29`),
   a client who wants a walk floats a dog face over the door (`src/render/ClientMarkers.ts:25-31`),
   the city itself grows with the eras (`src/world/eras.ts`) and the air layer flies over it
   (`src/render/EmpireAmbience.ts`). A saturated place looks calm: almost no door is asking.
3. **Finds (*hallazgos*) happen only on screen.** A lost dog trotting by, a client coming out with a
   breed you have not collected, a capybara family crossing. They appear in the place you are looking
   at, in person or on camera, about one per 4–6 minutes of watching, and last 30 seconds [proposed].
   On camera: click it to send the nearest robot (half reward). In person: walk up to it (full
   reward). This is the genre's golden cookie, put in the world instead of over a menu.
4. **Collection.** Breeds are discovered by whoever picks the dog up, employees included
   (`src/sim/world.ts:400-401`), so the automated business already feeds the collection screen
   (`src/ui/panels.ts:34-78`). Add the *álbum de figuritas* (sticker album): three stickers per
   place, which only you can earn: walk the place's regional breed by hand once, stand at its
   landmark, and get a three-star route or win an event there. 23 places, 69 stickers.
5. **Capybaras.** Nordelta's and Tigre's already react to dogs and can be petted by standing still
   beside them for 0.6 s (`src/sim/local.ts:1081-1093`, `src/render/PortenoLife.ts:23-32`). Add:
   petting five in one visit gives *mimo* (tips x2 in that place for 3 minutes) [proposed].
6. **El ojo del amo** (optional): tips +10% in the place you are physically in [proposed]. It is
   small on purpose: an excuse to be somewhere, never an obligation.

What watching must never be is required. Autopilot earns the baseline; looking is upside.

---

## 5. Standard routes, and why recording your own still matters

### 5.1 El recorrido de manual (the standard route)

Every place gets its circuits generated, exactly as the bot does today:

1. **Candidates**: one circuit around each city block of the place's open districts, along the middle
   of its veredas (`blockLoop`, `src/sim/bot.ts:38-44`), kept only if it passes the game's own route
   check (closed, long enough, inside the area, at least one door: `src/sim/world.ts:909-916`).
2. **Ranking**: by the doors nobody serves yet, weighted `1 + 2 x tier` (`src/sim/bot.ts:238-254`).
3. **On hire**: the new walker takes the best-ranked circuit (the bot tries the best six,
   `src/sim/bot.ts:510`).
4. **When every circuit with doors is taken**: the next walker doubles up on the busiest circuit half
   a lap behind, and the place's card says so: "ya no suma" (see 5.3, reading 5).
5. **"Poner al día"**: re-runs the ranking when new clients unlock.

Implementation: move these three functions from the bot into the sim and make the bot call them.
The pace report then does not change by a dollar, and the real game finally plays the way the report
assumes. Today a human's hand-recorded circuits may be better or worse than the bot's; with the
standard route as the default, the measured curve and the played curve are the same thing.

### 5.2 One recording per place: la ruta de autor (the signature route)

- A place owns a **plan**: its standard circuits plus up to three signature circuits [proposed].
  Walkers are spread over the plan by the game; walkers that share a circuit are spaced evenly along
  it.
- **Recording** is today's recorder, unchanged: go there, press R, walk a closed loop
  (`src/sim/world.ts:856-894`, `src/sim/route.ts:42-89`).
- **La prueba de 60 segundos** (the trial): the new plan runs for 60 seconds and its measured $/min
  is compared with the previous plan at the same crew. If it is better it stays and gets its stars.
  If it is worse the previous plan comes back by itself, with a slip: "Volvimos al de manual: rendía
  13% más." A recording can never make a place worse. (The bot already measures per-walker income
  from the deliveries, `src/sim/bot.ts:258-295`.)
- The routes you record by hand in Villa del Parque between minutes 27 and 41 become Villa's first
  plan. Nothing the player learned or made is thrown away.

The count that matters: today 81 hires mean 81 recordings. With plans, a run needs zero recordings
after minute 41 and offers about 23 optional ones.

### 5.3 What a signature route is worth [measured]

Palermo, with its Canil propio bought. Setup: all 37 clients unlocked, fixed upgrade levels, 8
simulated minutes after a 1-minute warm-up. "Standard plan" is the bot's rule from 5.1. "Hand-made"
circuits were laid out with waypoints and the game's path finder: A runs along the doors of the
middle row of blocks and comes back through the park and its canil (2,131 px, 11 doors); B and C run
out and back along the top and the bottom rows. *Atendida* is the share of time the place's clients
are not waiting for a walker.

| Plan | Walkers | Doors on a circuit | Walks/min | $/min | Against standard, same crew | Atendida |
|---|---|---|---|---|---|---|
| **People** (Palermo era, 7 dogs each) | | | | | | |
| Standard | 1 | 5 of 37 | 23.1 | 11,953 | — | 10% |
| Standard | 2 | 11 | 50.5 | 22,312 | — | 22% |
| Standard | 4 | 20 | 92.8 | 41,489 | — | 41% |
| Standard | 6 | 28 | 130.1 | 55,312 | — | 57% |
| Hand-made A | 1 | 11 | 31.9 | 13,651 | x1.14 | 15% |
| Hand-made A, two walkers | 2 | 11 | 47.4 | 22,898 | x1.03 | 24% |
| A with two walkers + 2 standard | 4 | 16 | 71.6 | 36,217 | **x0.87** | 36% |
| Hand-made A + B + C | 4 | 37 | 131.3 | 59,648 | **x1.44** | 64% |
| Hand-made A + B + C | 6 | 37 | 164.0 | 76,310 | **x1.38** | 78% |
| **Robots** (Robots era, 11 dogs each) | | | | | | |
| Standard | 1 | 5 of 37 | 33.0 | 170,159 | — | 12% |
| Standard | 2 | 11 | 71.3 | 313,764 | — | 25% |
| Standard | 4 | 20 | 133.3 | 589,864 | — | 46% |
| Standard | 6 | 28 | 185.3 | 802,371 | — | 64% |
| Hand-made A | 1 | 11 | 51.8 | 206,369 | x1.21 | 15% |
| Hand-made A, two robots | 2 | 11 | 76.8 | 351,473 | x1.12 | 26% |
| A with two robots + 2 standard | 4 | 16 | 102.8 | 496,209 | **x0.84** | 38% |
| Hand-made A + B + C | 4 | 37 | 214.3 | 951,560 | **x1.61** | 73% |
| Hand-made A + B + C | 6 | 37 | 239.4 | 1,087,035 | **x1.35** | 87% |

Readings:

1. **The standard plan is a real baseline, not a trap.** Four people earn $41k a minute on it. A
   player who never records anything plays the curve the bot plays.
2. **One signature circuit for one walker is worth little** (x1.14 to x1.21). It is not a reason for
   a trip on its own, and the interface should not pretend it is.
3. **A plan that covers every door with circuits through the local spot is worth 35–61%**, and it
   lifts attended demand from 41–64% to 64–87%. This is the optional optimisation: three recordings
   of about half a minute each, once per place.
4. **A careless mix is worse than the standard plan** (x0.84 to x0.87: the long circuit took the
   walkers the short ones needed). Hence the trial and the automatic return.
5. **Circuits saturate.** In a separate run, four robots sharing one six-door block circuit earned
   $103,918 a minute against $100,977 for a single robot (+3%); four people earned +31% over one.
   "More robots on the same loop" is never the answer, and the plano makes that visible.
6. **Longer is not better.** A two-block racetrack that does not touch the canil gave one person
   17.0 walks a minute against 27.8 on a single block, because every dog rides the whole lap while a
   walk only needs 560 px (`src/config/economy.ts:14`). The puzzle is short loops, many doors, through
   the spot.
7. **Ranking matters even inside the standard plan.** The best-ranked block earned $11,953 a minute;
   another six-door block earned $7,022.

Why the spot matters: a dog that enters a canil is tagged x2 and employees get that once the Canil
propio is bought (`src/sim/local.ts:469-474`). Most places have their equivalent in `autoRuleMul`
(`src/config/local.ts:97-122`) and in the automated branch of each rule (`src/sim/local.ts:696-770`):
Recoleta's cemetery, Belgrano's arch, La Boca's Caminito, Puerto Madero's bridge, Tigre's island and
so on. The benefit is already in the sim; the game has never shown it.

Limits of this measurement: one place, one seed, my circuits rather than a player's, fixed upgrades.
The direction is solid (it follows from how pickups and laps work); the exact percentages for other
places are an assumption until the same probe is run there.

### 5.4 Score, stars, podium, ghosts

- **Score**: the plan's measured $/min divided by the standard plan's at the same crew and the same
  moment, so upgrades cancel out. It is shown as "+38% sobre el de manual" and as "$ por robot".
- **Stars**: one star is the standard plan (par). Two stars from +15%. Three stars from +35%
  [proposed; the hand-made Palermo plan measured +35% to +61%].
- **Podium** per place, three lines in La Guía: *De manual*, *La rival*, *Vos*. The rival is the
  human walker with the huge pack who already walks Palermo and Caballito and retires when the robots
  arrive (`src/render/Props.ts:254-263`, `src/scenes/WorldScene.ts:418`). Her circuits are recorded
  by the developer with the game's own recorder, one sitting for 23 places, and are the three-star
  reference.
- **Ghost**: while you record, the best known circuit is drawn dashed and dim, as other circuits
  already are during a recording (`src/render/RouteLines.ts:28`), with a translucent walker running
  it.
- **What stars give besides income**: a sticker for three stars, and some pedidos ask for stars.
- **Persistence** [prestige thread]: plans are saved per place and survive Jubilarse. On the second
  run, inaugurating Palermo offers "usar tu plano de tres estrellas" from the first hire. This is
  permanent progression made of the player's own work, and it removes recording from later runs.
- **Online** (after launch, optional): the sim is deterministic and independent of Phaser, so a
  plan's score under a fixed exam (four robots, fixed upgrades, two simulated minutes) is
  reproducible. That allows a leaderboard per place, a "ruta de la semana", and importing a friend's
  circuit as a ghost. A circuit is a short list of points.

### 5.5 La huella del pionero (the pioneer's footprint) — optional extension

While you pioneer, the game watches your path and detects closed loops with the recorder's own
thresholds (back within 20 px of a point at least 160 px earlier, `src/config/upgrades.ts:183-185`).
On inauguration, if your best loop beats the standard circuit: "Tu huella: 9 puertas y el canil. ¿La
usan los robots? [E] Sí · [Q] De manual". It makes "do it once by hand, then it is automated the way
you did it" literal. Medium cost; not needed for a first version.

### 5.6 Where another thread can plug in

The brief's seed for Palermo is "employees use dog parks everywhere". With generated routes that
capability has an obvious home: from then on the standard generator prefers circuits that touch a
plaza (walking inside one already counts x1.35, `src/config/economy.ts:16`). A capability that
visibly redraws every standard route in the empire. For the capability thread to decide.

---

## 6. The decisions that stay interesting

Once hiring is one key and routes draw themselves, the game must not become a list of green buttons.
These are the decisions the device exists to show.

### 6.0 The meter everything reads: demanda atendida

```
atendida(place) = 1 - (time its unlocked clients spend waiting) / (time they are unlocked)
```

over the last 60 seconds. "Waiting" is the client status `available` (`src/sim/clients.ts:13`): the
client wants a walk and nobody has come. It needs no new economy: it is a reading of what the sim
already does, and it is the number the place's card, the planilla and the slips show. A place at 85%
or more for a full minute is stamped **SATURADO** [proposed]. In the Palermo probe six robots on a
plan that covers every door reached 87%; six on the standard plan reached 64% and left nine doors
without service. If the demand thread defines demand differently, the device only needs two numbers
from it per place: how much is attended and how many slots there are.

### 6.1 Where does the next robot go?

Hire prices are one global ladder: the 1st hire costs $10,000, the 5th $93,789, the 21st $7.3e8, the
41st $5.3e13, the 81st $2.8e23 [measured with `hireCost`, `src/config/upgrades.ts:188-190`]. Each
robot is the most expensive one you have ever bought, and it goes to exactly one place.

The planilla shows, per place, **"rinde"**: the estimated $/min of the next robot there (the place's
measured $/min per walker, scaled by the unserved doors on the next circuit of its plan). A place
whose circuits are all taken shows "—". Because circuits saturate (5.3, reading 5) the best place
changes as the fleet grows. Hiring stops being "is there a free slot" and becomes "where".

### 6.2 Transfer or hire?

From T3 a walker can be moved between inaugurated places. The cost is time, not money: 20 s inside a
world tab, 40 s between Buenos Aires and a country, 60 s to or from space [proposed], shown as the
trip vehicle that already exists for each pair of places (`src/world/atlas.ts:54-61`). The walker
earns nothing on the way and takes a free slot on arrival.

A new place opens with better pay; the next hire costs x1.75. Moving two robots out of a saturated
barrio is free but empties it. The planilla shows both numbers side by side.

### 6.3 One especialidad per place

From T3 each inaugurated place can hold one speciality; changing it takes a 60-second "reforma".
All numbers [proposed].

| Especialidad | Effect | Good where |
|---|---|---|
| **Volumen** | Walkers there move 25% faster. | Many doors per circuit: La Boca, Paraguay, the countries. |
| **Boutique** | PH and edificio doors pay x1.5; casa doors are skipped. Uses the existing tiers (`src/config/economy.ts:39`). | Puerto Madero (15 of its 27 doors are edificios), Palermo (22 of 37). Bad in La Boca (23 of 38 are casas). [door mix measured] |
| **Vidriera** (shop window) | This place earns 20% less; clients in the places next to it come back 15% sooner. | The middle of the Buenos Aires grid: barrios that share an edge are already known to the code (`src/world/layout.ts:102-108`). A small placement puzzle. |
| **Escuela** | This place earns 30% less; every Escuela takes one step off the hire ladder (up to three). | An old, low-paying barrio late in the run. |
| **The place's own** | Tied to the capability the place gave you. | Capability thread. |

The point is that the same card is right in one place and wrong in another, and the door mix that
decides it is already different in every place.

### 6.4 Pedidos (contracts)

At most two at a time, never a penalty for letting one lapse. A pedido asks for a *configuration*,
not for clicks:

- "40 paseos que pasen por la plaza" rewards circuits through a plaza.
- "Atendé el 80% de Palermo durante 5 minutos" rewards transfers and a good plan.
- "20 paseos de galgo" sends robots to the places where that breed lives (breeds are assigned per
  place, `src/config/economy.ts:61-92`).
- "Tres estrellas en dos lugares" rewards recording.

Rewards: 60–120 s of automatic income, or one extra slot in a place for the rest of the run. The card
is punched as it progresses, like the boleto (`src/scenes/HudScene.ts:457-515`).

### 6.5 Your own time

You are one person (two with the clone). The planilla's "ruta" and "sin servicio" columns, and from
T4 the tablero's "rutas con más margen", show where your hands are worth most: doors without
service, the gap to three stars, an event with its timer. In the walls of the late game that list is
the to-do list.

### 6.6 Money policy

- **El ahorro**: a reserve that no rule may spend: nothing, 25%, 50%, or "todo para la próxima
  etapa". The Coordinador never delays your next gate.
- **Device or growth**: each device step costs 1–3 minutes of income. Early it competes with a hire;
  late it competes with nothing, which is why the late steps fund themselves out of the gates (3.2).

### 6.7 An option for the demand and capability threads: "el barrio rinde si lo atendés"

Today every inaugurated place multiplies the whole empire whether or not anyone works there
(`src/sim/clients.ts:316-320`). The bot hired nobody in Recoleta, Belgrano, Tigre or Ecuador and kept
their multipliers [measured, 1.3]. That is the user's "you can stay in one location and call it a
day", in code. A lever that fixes it with the meter this document already needs:

```
multiplier(place) = 1 + (inaugMul - 1) x min(1, atendida(place) / 0.6)
```

A place gives its full bonus while at least 60% of its demand is attended. Every place then needs a
crew to keep its bonus, old barrios stay alive, and allocation becomes a portfolio problem instead of
"everything to the newest place". It needs more or cheaper hires to stay on the curve, so it is those
threads' decision. The rest of this document works without it.

### 6.8 Rules against the click-farm

1. **Nothing waits to be collected.** Income lands by itself, as today (`src/sim/world.ts:455-462`).
   No button has to be pressed every N seconds.
2. **Every repeated action gets a bulk form within one device step and a rule within two** (3.3).
3. **At most three slips on screen**, one decision each, identical ones merged ("3 lugares piden
   gente"). Routine slips at most one per 90 seconds. A "No molestar" switch silences everything
   except new places.
4. **Ignoring the device loses nothing.** Autopilot is the pace curve's baseline; attention is
   upside. Target [proposed]: an engaged player ends 30–50% ahead of autopilot in ground income.
5. **Every remote decision shows a result in the world within 20 seconds**: a line on the receipt, a
   new dot on the plano, a robot arriving on camera.
6. **No screen hides the world** (section 7).

---

## 7. How the screen is shown: three distances, one living world

### 7.1 The three distances

| Distance | Object | Size on a 480 x 270 screen (`src/view.ts:31-41`) | The world | You |
|---|---|---|---|---|
| **Glance** | *Papelitos*: up to three paper slips taped under the street sign | 118 x 46 px each | Running, fully visible | Keep walking. E answers the top slip, Q puts it off. |
| **Pocket** | *El celu*: a brick phone that slides up from the bottom-right corner | 124 x 176 px | Running, not dimmed, about 90% visible | Keep walking with WASD. Arrows and Enter drive the phone. |
| **Desk** | *La compu*: el mapa vivo | Full screen, but the left 60% is the world | Running. The camera shows the place you select. | You stand still. The sim does not pause. |

The player picks the distance that fits the moment: a slip while pioneering, the phone while walking
to the tram, the desk during a wall.

### 7.2 El mapa vivo

- **Tabs**: Mapa, Planilla, Pedidos, Reglas (from T2.5), Tablero (from T4).
- **Mapa, left pane.** At T2 it is the existing paper map, enlarged, with its three world tabs
  (`src/ui/WorldMap.ts:420-487`) and one dot per walker circling a tiny version of its circuit. From
  T3 it is a **camera**: the real place, rendered as always, following a robot (F) or panned with the
  arrows. Coins pop, dogs pull, the tram passes.
- **Mapa, right pane.** The *ficha* of the selected place: an index card with its enamel sign, its
  stamp, crew, income, attended demand, stars, speciality and five actions.
- **Nothing is dimmed.** The existing `Modal` darkens the screen to 55% (`src/ui/kit.ts:183`); the
  compu must not use it.
- **How the camera works.** The scene already re-targets itself when you travel: camera bounds,
  traffic, props and fences are rebuilt for the zone the walker is in
  (`src/scenes/WorldScene.ts:252-273`), and the ground is drawn in lazy chunks
  (`src/render/GroundChunks.ts`). The change is to drive that from "the place being viewed" instead
  of "the place the walker stands in". The sim needs nothing: it already steps every place
  (`src/sim/world.ts:211-217`).
- **Leaving** (Esc, Q or M) pans back to your walker.

### 7.3 What was rejected

- **A desk scene** (an illustration of a room with a monitor): it replaces the world with a menu, it
  needs new art for every room, and there is nothing to watch in it.
- **A full-screen dashboard over a dimmed world**: the same problem, cheaper.
- **A modern phone interface**: it breaks the paper art direction.
- **An office you must walk to**: it brings the trip back.

### 7.4 The paper vocabulary

| Thing | Paper object | Built from |
|---|---|---|
| A message or decision | *Papelito*: a small card taped at an angle, with a strip in the place's sign colour | `cardRects` (`src/ui/paper.ts:127`), the per-place look (`src/ui/paper.ts:27-60`), the taped toast labels (`src/scenes/HudScene.ts:579-617`) |
| The phone | A grey brick with a small green LCD | Rectangles, like every paper shape (`src/ui/paper.ts:14-16`) |
| Computer output | Continuous green-bar paper with tractor holes; it scrolls up as it prints | The receipt shape (`src/ui/paper.ts:103-110`) widened; `dots` (`src/ui/paper.ts:132-135`) for the holes |
| A place | *Ficha*: an index card headed by the place's enamel sign | `drawSign` (`src/ui/paper.ts:138-147`) |
| Status | Rubber stamps: SIN INAUGURAR, INAUGURADO, SATURADO | `stampFrame` (`src/ui/paper.ts:168-174`), as CUMPLIDO on the boleto |
| The plan of a place | A page of a pocket street guide: grid, block letters, pencil lines | `drawNotebook` (`src/ui/paper.ts:158-165`) plus lines |
| A contract | *Comanda*: an order slip, punched once per step | The boleto punch (`src/scenes/HudScene.ts:457-515`) |
| The result of a bulk action | One itemised receipt | The receipt printer (`src/scenes/HudScene.ts:288-302`) |
| Events | Envelope, newspaper headline, flyer, "Se busca" poster, photo, card, telex strip | Card shapes; the poster sprite exists (`src/art/sprites/props.ts:402-404`) |
| Something new in a tab | A red ink dot | `inkDot` (`src/ui/paper.ts:150-155`) |

### 7.5 The frame grows with the business

Only the frame around the same interface changes, five times: the brick phone; a beige monitor with
its printer; the office (a corkboard edge where the pedidos hang by pins); the control room (a row
of small monitors along the top, which are the thumbnails of *la ronda*); mission control (console
lights and a flip-clock countdown). Each frame is a handful of rectangles in the existing palette.

---

## 8. Events and notifications: reasons to come back, never chores

### 8.1 Rules

1. **Start** with the celu (minute ~41). One active event at a time until the Sala de control, then
   up to two.
2. **Rhythm**: one every 8–12 minutes [proposed]. Never in the first 5 minutes after you open a new
   place (pioneering is the content then), never while you record.
3. **Duration** 3–5 minutes, announced by a slip with its own paper. From T4 the radar gives 60
   seconds' warning.
4. **Two answers, always**: one key from afar for about 30% of the reward, or go there for all of it
   plus a sticker or a keepsake. From T5.5 a third: send the clone for 50%.
5. **No penalty.** Letting it pass costs nothing. The slip leaves by itself.
6. **Rewards in seconds of automatic income**, the unit pioneer pay already uses
   (`src/config/local.ts:143`), so they scale with the curve for 8 hours without re-pricing.
7. **The hands-on half is a variation of the walk** (60–120 seconds), built from sprites and rules
   that exist. No minigames with their own art.

### 8.2 The catalogue

| Event (paper) | From | What happens | From afar (one key) | In person | Built from |
|---|---|---|---|---|---|
| **Cliente VIP** (envelope) | T1 | A door in an inaugurated place asks for a walk with a breed that place does not have, for 4 minutes. | "Mandar al más cercano": the nearest walker whose circuit passes the door takes it; that walk pays x5. | Walk the dog yourself through the local spot: 90 s of income, a sticker, and the door stays as a top-tier client for the run. | Doors, tiers, breeds |
| **Hoy no hay colectivos** (newspaper headline) | T1, Buenos Aires | 4 minutes without vehicles between barrios. Nobody leaves the barrio, so clients come back twice as fast (normal rest is 6–11 s, `src/config/economy.ts:25-26`). | "Horas extra": pay 20 s of income; city crews walk 25% faster while it lasts. | You can only walk between barrios that share an edge (it already works: `src/sim/events.ts:64-65`). Deliver a full pack in two different barrios: 90 s and the sticker "a pata". | Adjacent barrios, traffic |
| **Fiesta en el barrio** (flyer in the place's colours) | T1.5 | 5 minutes. The place's own motif, already in the game (La Boca's tango, Belgrano's dragon, Brasil's beach): its local spot pays double. Places whose plan goes through the spot gain by themselves. | "Mandar refuerzos": two robots from a saturated place work there for the duration, above the slot limit. | Walk one full pack through the spot: 90 s and a sticker. | Local rules, `autoRuleMul` |
| **La rival te desafía** (handwritten note) | T1.5 | A 90-second race in one place: your deliveries against hers on her circuit. | Your plan races for you; two stars or more wins: 40 s. | Race her yourself. Winning: 120 s, a sticker, and her circuit as a ghost you may copy. | The rival sprite, the recorder |
| **Se busca** (poster with tear-off tabs) | T1 | A dog wanders one place for 5 minutes. | Nothing to press: any robot whose circuit passes it brings it home (30 s). Good coverage solves it; poor coverage does not. On camera: click the dog, the nearest robot diverts (60 s). | Find it, it joins your pack, take it to the door on the poster: 90 s, a sticker, and it counts for the collection. | The poster sprite (`src/art/sprites/props.ts:402-404`), circuits |
| **Carpinchos de visita** (photo) | Tigre inaugurated | 4 minutes, in places with water. No downside. | "Sacar fotos": 20 s. | Pet five: *mimo* (tips x2 there for 3 minutes), 60 s, and the sticker of the one with a benteveo on its head (`src/render/PortenoLife.ts:25`). | Capybaras, petting |
| **Perro del día** (card) | T2 | One breed pays double everywhere for 5 minutes. The planilla marks the places where it lives. | Transfer robots towards it (from T3), or do nothing and still gain where you already work. | Walk three of them by hand: the golden sticker of that breed. | Breeds per place |
| **Ventana de lanzamiento** (telex strip) | Espacio | 3 minutes: pioneer walks on the Moon and Mars pay double. | "Reservar": the next trip there is instant. | Go and pioneer. | Rockets |
| **Tormenta de polvo** (telex strip) | Marte | Mars already has dust storms as its rule (`src/sim/local.ts:659`). The radar announces the next one. | — | Be there for it. | Existing rule |

Naming note for the translation: "Perro del día", not "Día de la raza" (that is the name of the 12
October holiday in Latin America and it is contentious).

### 8.3 State slips: facts about your business, shaped as opportunities

These are not events; they come from the meters.

- "Recoleta está SATURADA (88%). Dos robots rinden más en Puerto Madero: +$71.000/min. [E] Mudarlos"
- "Belgrano: 11 puertas sin servicio. Una ruta de autor las alcanza. [G] Ir"
- "Lugar nuevo: Recoleta. [G] Ir a conocerlo"
- "La rival marcó tres estrellas en Caballito." (only for players who have recorded a signature
  route)

Limits: one state slip per place per 10 minutes, and the three-slip cap of 6.8.

### 8.4 Budget

About six events an hour. Answering all of them from afar adds roughly 4% to an hour's income;
attending all of them in person, roughly 15% [proposed: 6 x 27 s and 6 x 90 s of income]. That is the
size of the "attention premium" the economy thread has to decide whether to count in the 8 hours
(section 13).

---

## 9. The screens

Scale of the mockups: the game draws about 480 x 270 art pixels at 1080p (`src/view.ts:31-41`); one
column is roughly 5 px and one row 10 px. Texts are suggestions in the game's voice. Numbers are
illustrative.

### 9.1 The HUD with papelitos (T1, minute ~41)

```text
.-----------------.    .===========================.              [ CABALLITO · Empleados ]
| $ 61.480        |    | BOLETO 0041               |               (#) (=) (*) (o) [M] [C]*
|   33.800 / min  |    | Contestá un mensaje   0/1 |
| perros  5 / 7   |    '==========================='            .---------------------------.
| +  410  Villa   |                                             |#### VILLA DEL PARQUE #####|
| +   96  propina |                                             | Flor: "Acá sobran perros. |
'-v-v-v-v-v-v-v-v-'                                             |  ¿Sumo a alguien? Le paso |
.-----------------.            o  o                             |  mi recorrido."           |
| Pionero: $8.400 |          o  \ | /  o                        | Contratar · $ 53.593      |
| [Abono $50.000] |              \|/                            | [E] Dale      [Q] Después |
'-----------------'               @   <- vos, con 5 perros      '---------------------------'
                          ====[ TRANVÍA ]====                     '-------------------------'
                                                                   (asoma un segundo papelito)

.-----------------------------------------.
| Paseo | Servicios | Equipo* | Imperio   |                                  sigue: Palermo
'-----------------------------------------'
```

- Nothing that exists moves. The slips sit under the street sign and the toolbar
  (`src/scenes/HudScene.ts:169-182`); the pioneer card stays in the left column under the receipt
  (`src/scenes/HudScene.ts:681`); toasts stay in the centre (`src/scenes/HudScene.ts:579-617`).
- Only the top slip takes keys. A slip that spends money shows the price. If you cannot afford it,
  the button shows what is missing and the slip waits; it does not expire.
- Two new square buttons join the existing ones: [M] map and [C] celu, with the red ink dot when
  there is something new.

### 9.2 El celu (T1)

```text
The street is not dimmed and does not pause.            .------------------------.
You keep walking with W A S D.                          | .--------------------. |
                                                        | | MENSAJES        (1)| |
  arrows   move through the list                        | | Flor: "¿Sumo a     | |
  Enter    open the selected place                      | |  alguien?"   [E][Q]| |
  E / Q    answer / put off the message                 | |--------------------| |
  C        put the phone away                           | | LUGARES            | |
                                                        | |>Villa del P.   4/4 | |
A place that is not inaugurated shows no actions:       | |  21.300/min    38% | |
the list itself says "pioneer first".                   | | Caballito      1/4 | |
                                                        | |   6.100/min    12% | |
                                                        | | Palermo         -- | |
                                                        | |  sin inaugurar     | |
                                                        | '--------------------' |
                                                        |  [^] [v] [Enter]  (o)  |
                                                        '------------------------'
```

- The LCD holds about 12 lines of 20 characters in the interface font (Nunito 7 px, 10 px line
  height, `src/ui/text.ts:21-27`).
- One entry per place: crew over slots, $/min, attended demand. Enter on a place offers
  "Contratar $X" and, from T1.5, "Plano".

### 9.3 La Guía: the plano of a place (T1.5)

```text
.== LA GUÍA · PLANO 12 · PALERMO ==============================.  .-- RECORRIDOS -------------.
|    A         B         C         D                           |  | 1 ***  La rival    +41 %  |
| +-------+ +-------+ +-------+ +-------+   . atendida         |  | 2 *    De manual  en uso  |
| | .   . | | .   . | | .   . | | .   o |   o pide paseo       |  | 3 -    Vos    sin grabar  |
| +-.---.-+ +-.---.-+ +-.---.-+ +-.---.-+   x sin servicio     |  |---------------------------|
| .....>......R1......>..........>......    R robot  @ vos     |  | Equipo 6/6                |
| :   .---------------------------.    :    ..> recorrido      |  | Atendida 64 %             |
| :   |  PLAZA          [ CANIL ] |    :                       |  | Sin servicio: 9 puertas   |
| :...|....<......R2......<.......|....:                       |  |---------------------------|
|     '---------------------------'                            |  | [R] Grabar ruta de autor  |
| +-.---x-+ +-x---.-+ +-.---x-+ +-x---.-+                      |  | [P] Probar 60 s           |
| | .     | |     . | | .     | |     . |                      |  | [A] Aplicar al equipo     |
| +-------+ +-------+ +-------+ +-------+                      |  | [G] Ir a Palermo          |
'=============================================================='  '---------------------------'
```

- One page per place, like a pocket street guide: lettered blocks, the plaza, the local spot marked.
- Doors are attended, asking, or without service. Circuits are pencil lines with arrows. Walkers are
  moving letters.
- Scale: 2 px per tile for barrios (Palermo is 74 x 42 tiles, so 148 x 84 px), 1 px per tile for
  countries.
- [R] works only while you stand in the place. From anywhere else it reads "[G] Ir a grabar".
- [A] spreads the crew over the selected circuits; the trial of 5.2 starts by itself.

### 9.4 La compu: el mapa vivo (T2; the camera from T3)

```text
 [1 Mapa]  [2 Planilla]  [3 Pedidos 2]  [4 Reglas]  [5 Tablero]          $ 8,42 M · 1,75 M/min
.-- CÁMARA 3 · RECOLETA · en vivo -----------------------.  .--------------------------------.
|                                          [F] seguir    |  |########### RECOLETA ###########|
|   (la calle de verdad, como siempre: el paredón        |  |         [ INAUGURADO ]         |
|    del cementerio, los robots con sus perros,          |  | Equipo     4/6   R R R R . .   |
|    las monedas saltando en las puertas)                |  | Ingreso    412.000/min  (24 %) |
|                                                        |  | Atendida   ######....  61 %    |
|        R-07 >>  o o o o o                              |  | Recorrido  *    7 sin servicio |
|                               + $ 4.120                |  | Especialidad: Boutique         |
|                                                        |  |--------------------------------|
|   R-03 >>  o o o                   + $ 2.980           |  | [H] Contratar       $ 1,9 M    |
|                                                        |  |     rinde + 88.000/min         |
|   .- BUENOS AIRES ----.                                |  | [T] Mandar o traer un robot    |
|   | [Bel] [Rec] [Pal] |   <- mini mapa: elegís         |  | [R] Recorridos                 |
|   | [Cab] [Vil] [Mic] |      el lugar que mirás        |  | [V] Ver en vivo                |
|   | [LBo] [PMa]       |                                |  | [G] Ir                         |
|   '-------------------'                                |  |                                |
'--------------------------------------------------------'  '--------------------------------'
```

- Left: the place itself, live. Before the office (T3) this pane shows the paper map with moving
  dots instead.
- Right: the ficha. Five verbs and nothing else. "rinde" is the estimate of 6.1.
- The mini map selects the place; the arrows move through it. (Barrio positions in the mockup are
  illustrative.)

### 9.5 La planilla (T2)

```text
o PLANILLA · minuto 92                                                                           o
o                                                                                                o
o   LUGAR            EQUIPO $/MIN      %    ATENDIDA        RUTA  SIN SERV. PRÓX. ROBOT RINDE    o
o   Villa del Parque 6/6    288.000    16%  ########.. 88%  ***   0         —    SATURADO        o
o   Caballito        6/6    301.000    17%  #######... 74%  *     0         —    completo        o
o   Palermo          5/6    612.000    35%  #####..... 52%  *     13        + 71.000/min         o
o   La Boca          2/6    140.000     8%  ###....... 31%  *     22        + 66.000/min         o
o > Recoleta         4/6    412.000    24%  ######.... 61%  *     7         + 88.000/min <<      o
o   Belgrano         —      —          —    sin inaugurar   —     —         andá vos             o
o   ------------------------------------------------------------------------------------------   o
o   TOTAL            23/30  1.753.000       ahorro: 50 % para "Guardería"                        o
o                                                                                                o
o   [Shift+H] Contratar todo lo que alcance (2) · $ 4,1 M        [U] Poner al día (1)            o
```

- Sort by any column (click its header, or S to cycle). The row marked ">" is selected; Enter opens
  its ficha.
- "RINDE" marks the best place for the next robot with "<<".
- A bulk action prints one itemised receipt, line by line, on the receipt that is already on screen.

### 9.6 Pedidos and events (T2; the radar from T4)

```text
 PEDIDOS (2 de 2)                      EVENTOS
.-- COMANDA 17 ----------------.      .-- SOBRE · CLIENTE VIP -----------.
| Puerto Madero · oficinas     |      | Recoleta · Sin pelo del Perú     |
| 40 paseos por la plaza       |      | quedan 3:40                      |
| o o o o o o . . . .    24/40 |      | [E] Mandar al más cercano    x5  |
| Premio: 90 s de ingreso      |      | [G] Ir yo      90 s + figurita   |
| vence en 9:20                |      '----------------------------------'
'------------------------------'
.-- COMANDA 18 ----------------.      .-- RADAR -------------------------.
| Atender el 80 % de Palermo   |      | en 1:10   Fiesta en La Boca      |
| durante 5 minutos            |      | en 6:30   Perro del día          |
| o o . . .          2:10/5:00 |      '----------------------------------'
| Premio: +1 lugar en Palermo  |
| vence en 14:05               |
'------------------------------'
```

### 9.7 Reglas: the manual (first line at T2.5, complete at T5)

```text
.-- EL MANUAL DE LA FRANQUICIA --------------------------------------------------------------------.
| 1. Al inaugurar un lugar:  [x] contratar hasta [ 4 ] robots  [x] usar el mejor recorrido conocido|
| 2. Coordinador, contratar: ( ) parejo   (x) donde más rinde   ( ) solo cuando yo lo pida         |
| 3. El ahorro, guardar:     ( ) nada   ( ) 25 %   (x) 50 %   ( ) todo para la próxima etapa       |
| 4. Débito automático:      comprar mejoras que cuesten menos de [ 10 s ] de ingreso              |
| 5. Eventos:                (x) avisarme   ( ) mandar al clon   ( ) responder siempre a distancia |
| 6. Despachante:            [x] mover robots de lugares SATURADOS al mejor lugar libre            |
'--------------------------------------------------------------------------------------------------'
```

- Rules are sentences with holes, not a settings grid. You read the rule as you set it.
- Each line appears with the step that unlocks it: line 2 with the Coordinador, line 3 with the
  compu, line 6 with Flota, line 4 with the Sala de control, lines 1 and 5 with the Manual.

### 9.8 El tablero (T4)

```text
.-- TABLERO -----------------------------------------------------------------------------------.
| INGRESO POR ORIGEN (últimos 10 min)                                                          |
|   Calle  ###########.........  54 %       Aire  #########...........  46 %                   |
|                                                                                              |
| LO QUE MÁS RINDE AHORA                                                                       |
|   1. Robot en Brasil ..............  + 2,1 % de ingreso por cada 1 % de tu plata             |
|   2. Traslado Villa -> Chile ......  + 1,4 %   gratis, 40 s de viaje                         |
|   3. Galpón, nivel 5 ..............  + 0,9 %                                                 |
|                                                                                              |
| SE SATURAN PRONTO       Uruguay 82 %  ·  Paraguay 79 %                                       |
| RUTAS CON MÁS MARGEN    Chile: 26 puertas sin servicio  ·  Bolivia: 16  ·  Belgrano: 11      |
'----------------------------------------------------------------------------------------------'
```

- "Lo que más rinde ahora" ranks every action you can afford by income gained per peso spent. It
  extends the estimate the upgrade tooltips already show (`src/ui/UpgradeBar.ts:568`,
  `src/sim/estimate.ts:85`).

### 9.9 Cuenta regresiva a Marte (T6)

```text
.-- CUENTA REGRESIVA A MARTE · T - 41:20 a este ritmo -----------------------------------------.
| [x] Tripulación      6 robots en la Luna                                      - 5 %          |
| [x] Combustible      3 pedidos cumplidos en la era Espacio                    - 5 %          |
| [ ] Ensayo general   dos estrellas o más en 12 lugares        9 / 12          - 5 %          |
| [ ] Álbum            45 figuritas                             38 / 45         - 5 %          |
| [ ] Ventana          aprovechar una ventana de lanzamiento                    - 5 %          |
| [ ] Base             inaugurar la Luna                                        - 5 %          |
|----------------------------------------------------------------------------------------------|
| Viaje a Marte:  $ 2,0e24  ->  $ 1,8e24  (- 10 %)              [ DESPEGAR ]  falta 18 %       |
'----------------------------------------------------------------------------------------------'
```

---

## 10. Keyboard and mouse

### 10.1 Keys

| Key | Walking | With the celu open | In la compu |
|---|---|---|---|
| W A S D | Walk (as today) | Walk | Move the selection, pan the camera |
| Arrows | Walk (as today) | Move through the phone | Move the selection, pan the camera |
| Space, right click | ¡Vamos! (as today) | ¡Vamos! | — |
| E | Answer the top slip; hold 0.3 s if it spends money | Same | Main action of the selection (also Enter) |
| Q | Put the top slip off for 5 minutes | Close the phone | Back, then close (also Esc) |
| Tab | Next slip | Next slip | Next tab |
| C | Open the celu (the compu, once you own it) | Close | Close |
| M | Open the map | Open the map | Close |
| 1 to 5 | — | — | Mapa, Planilla, Pedidos, Reglas, Tablero |
| H | — | Hire in the selected place | Hire in the selected place |
| Shift + H | — | — | Hire everything affordable |
| T | — | — | Transfer: pick the origin, then the destination |
| R | Record a signature route here | Plano of the selected place | Plano of the selected place |
| V, F | — | — | Camera on the selected place; follow the next robot |
| G | — | Go to the selected place | Go to the selected place |
| U | — | — | "Poner al día" |

Mouse: every key has a button. Hovering a row previews it (the dots, or the camera). Clicking a
place on the map selects it; a second click goes there. Right click stays "¡Vamos!" in the street and
does nothing over the interface. Nothing needs dragging.

Controller (Steam Deck): Y opens the device, X answers the top slip, B puts it off or goes back, the
bumpers change tab, the D-pad moves the selection, A is the main action.

Two pieces of plumbing this needs:

1. A small key router. No interface element handles keys today.
2. Walking must ignore the arrows while the phone is open, and all movement keys while the compu is
   open. Today only the pointer is gated, by the `uiCapture` flag
   (`src/input/InputController.ts:35`, `src/ui/kit.ts:19-21`).

### 10.2 Five flows

| Goal | Keys | Screens opened |
|---|---|---|
| Hire in another place when a slip offers it | hold E | none |
| Hire everything you can afford, everywhere | C, 2, Shift + H, Enter | the planilla; one receipt prints |
| Look at a place, then go | M, arrows, V, G | the map |
| Move two robots from a saturated place | M, pick the origin, T, pick the destination, Enter, Enter | the map |
| Record a signature route | G, R, walk the loop | none: the circuit closes when you come back within 20 px of the start (`src/config/upgrades.ts:185`), the 60-second trial runs while you keep walking, the stars arrive on a slip |

---

## 11. Onboarding: the first remote action

Four principles: the manual version is learned first (it already is); the friction is felt once;
the first remote action is a reply to a person, with one key; every later power is introduced by one
slip that performs it once.

| Planned minute | What happens | What it teaches |
|---|---|---|
| 27–35 | You hire and record by hand in Villa del Parque (objectives `hire`, `record`, `threeEmployees`, `src/config/objectives.ts:58-62`). | The manual version. |
| 35–40 | Caballito opens and you pioneer it on the tram. The money for the next hire arrives while you are away: one trip back, the old way. | The friction, once. |
| 40 | Abono del Tranvía: Caballito is inaugurated. The boleto reads "Comprá el celu" and the Equipo tab gets its ink dot. | Where the answer is. |
| ~41 | You buy the celu ($40k). It rings. The first slip comes from one of your own walkers in Villa (they already have names, `src/sim/world.ts:93`): Flor: "Acá sobran perros. ¿Sumo a alguien? Le paso mi recorrido." · Contratar $53.593 · [E] Dale · [Q] Después. The boleto reads "Contestá un mensaje". | Answering is acting. |
| + 0 s | You hold E. The receipt prints "- 53.593 Villa: 1 paseadora". The boleto is punched and stamped CUMPLIDO. | It cost money and it happened over there. |
| + 20 s | A second slip, no answer needed: "Ya salió con 4 perros. +$4.100/min." Villa's lines start printing on your receipt. | Income from a place you are not in, caused by one key. |
| 45–55 | Palermo opens. The phone lists it as "sin inaugurar" with no actions. You pioneer it; Canil propio at 55. Slip: "Palermo pasó al celu. Contratar acá, con el recorrido de manual." | The rule: pioneer first, then it is remote. |
| ~58 | La Guía. While you are in Palermo: "El recorrido de manual no pasa por el canil. Una ruta de autor rinde más. [R] Grabar." | Recording is now optional, and has a reason you can see. |
| ~78 | La compu. The planilla opens once by itself with one button lit: "Contratar todo lo que alcance (3)". | Bulk. |
| 85 | Coordinador. Slip: "¿Contrato yo cuando alcance? [E] Sí, donde más rinde · [Q] No, yo aviso." | Delegation, offered as a choice. |
| Each later step | One slip that performs the new verb once. Then silence. | |

Details that keep it short:

- No pause, no arrows over the interface, no page of text. One message, one key.
- If Villa is full (4 of 4), the first message comes from Caballito.
- If the player ignores the phone, everything still works in person exactly as today; the staff
  panel stays (`src/ui/panels.ts:144-189`).
- Two new objectives after `threeEmployees`: `buyCelu` and `firstRemote`. The existing
  `palermoStaff` objective (one walker with a route in Palermo, `src/config/objectives.ts:68`) is
  met by a remote hire, because the standard route comes with it.

---

## 12. What it feels like: the rhythm and three moments

| About every | What arrives | If you ignore it |
|---|---|---|
| 2–3 minutes | A slip: one optional decision | Nothing |
| 8–12 minutes | An event | Nothing |
| 20 minutes | A new place: 5–8 minutes of pioneering by hand, with its own rule | Slower growth, as today |
| 40 minutes | A new power of the device: a new verb | Slower growth |

**Minute 63, the phone.** You have just got off the colectivo in La Boca, which opened a minute ago.
You pick up six dogs and look for Caminito. A slip: Palermo, "Hay lugar para otro · $287.229". You
hold E without stopping. The receipt prints the hire; twenty seconds later Palermo's lines are
arriving on it. Another slip: "Se busca: un caniche en Villa del Parque." There is nothing to press:
your walkers cover that barrio. A minute later: "Lo encontró Vero. +30 s." You never left Caminito.

**Minute 141, the office.** Tigre opened a minute ago and you are crossing between islands with four
dogs. M. Recoleta is stamped SATURADO and its card says another robot adds nothing. T, Puerto Madero,
Enter, Enter: two walkers leave Recoleta in a colectivo and twenty seconds later they are dots on
Puerto Madero's plano. V: the camera shows your crew at the bridge. A slip: "Cliente VIP en
Belgrano". E: the nearest walker takes it. M again and you are back on the river. Ninety seconds,
four decisions, no trip.

**Minute 344, the wall before Clones.** Nothing in the notebook is affordable for the next ten
minutes. The tablero's "rutas con más margen" says Chile: 26 doors without service. G. You land in Chile,
press R and walk a loop past the doors no standard circuit reaches. The trial runs while you adopt a
quiltro: "Chile: dos estrellas, +24%". A flyer: "Fiesta en Brasil". You go, walk one full pack along
the beach and collect 90 seconds of income, which at this point is more than anything the notebook
could have sold you. The gate arrives sooner, and you were playing instead of waiting.

---

## 13. Fit with the 8-hour curve

1. **No new waiting.** The ten device purchases are funded by splitting the era gates (3.2). Planned
   era minutes and place minutes stay where they are.
2. **Standard routes make the measured game and the played game the same.** The bot's circuits become
   the default circuits. Signature routes are upside on top of the curve, not a requirement under
   it.
3. **What this layer adds to the late walls** (minute 329–460: 114 of 131 minutes are waiting
   [measured, 1.3]). It does not create purchases; the economy and capability threads own that. It
   creates things to do whose reward is measured in waiting time:
   - three device steps inside the span (Manual 302, Copiar y pegar 362, Control de misión 413);
   - about six events an hour, two pedidos at a time;
   - route headroom: 97 doors that no standard circuit reaches in Chile, Guayanas, Perú, Bolivia
     and Belgrano [measured, 1.4], plus the podium of every place;
   - the clone at 362, which lets you take two opportunities at once;
   - the *Cuenta regresiva a Marte*: each item takes 5% off the trip, up to 30% [proposed], so the
     last 45 minutes (which today hold gaps of 18.5 and 8.4 minutes) are a checklist built from
     systems that already exist.
4. **The attention premium has to be measured.** Proposal: the pace report runs three bot profiles
   and shows the spread. *Autopilot*: today's bot, standard routes, no events. *From afar*: answers
   every slip with one key. *Engaged*: attends half the events in person and records two-star plans
   in half the places. Tune the 8 hours to the middle profile [proposed]; autopilot should finish at
   most about 10% later, so that nobody is punished for letting it run.

---

## 14. Building it: what changes where, and in what order

### 14.1 Sim

| Change | Where | Size |
|---|---|---|
| Move `blockLoop`, `blockRank` and the hire-with-route step out of the bot into the sim; the bot calls them | `src/sim/bot.ts:38-44`, `:238-254`, `:504-513` | S |
| Device level as a purchase per step; nodes on the curve | `src/config/progression.ts:193-260`, `src/config/upgrades.ts:50-92` | S |
| A plan per place (circuits, stars) instead of only a route per employee; saved, and kept across Jubilarse | `src/sim/world.ts:909-929`, `src/sim/save.ts:39`, `:81` (save version 7 to 8) | M |
| The attended-demand meter per place | `src/sim/world.ts:340-377` (where client status changes) | S |
| Transfers with travel time | next to `hire`, `src/sim/world.ts:731-739` | S |
| Events: a seeded scheduler in the sim, new entries in the event union | `src/sim/events.ts:11-70` | M for the first four, S each after |
| Hiring policy and reserve | next to `canHire`, `src/sim/world.ts:723-729` | S |

### 14.2 Interface

| Change | Where | Size |
|---|---|---|
| Slips (papelitos) | new, on `src/ui/paper.ts` shapes and the toast code (`src/scenes/HudScene.ts:579-617`) | S |
| The celu pop-over, not a `Modal` | new; the list is the staff panel without the "here" rule (`src/ui/panels.ts:151-185`) | S |
| "Ir" from anywhere once you own the celu | `src/scenes/HudScene.ts:701` | S |
| The compu: the world map promoted to tabs, undimmed | `src/ui/WorldMap.ts:287-547` | M |
| Remote row buttons | the pattern exists: the infrastructure button in the map list (`src/ui/WorldMap.ts:519-530`) | S |
| The plano | new; reads doors, circuits and positions | M |
| The camera on another place | `src/scenes/WorldScene.ts:252-273`, `src/render/Props.ts:66-80`, `src/render/GroundChunks.ts` | M |
| Key router; walking gated by the open screen | `src/input/InputController.ts:28-35` | S |

### 14.3 Order

1. **Remote hiring with the standard route, slips, and the celu list.** Small, and it removes the
   user's complaint by itself: no more trips to hire and record.
2. **The planilla, bulk hiring, the reserve, the Coordinador's policy.**
3. **Plans per place, the signature route, the trial, the stars.**
4. **The camera.**
5. **Four events**: Cliente VIP, Se busca, Fiesta, La rival. The rest are small once these exist.
6. **Transfers and especialidad**, after the capability and demand threads settle.
7. **Tablero, the manual, the clone, the countdown.**
8. **The sticker album** (mostly content).
9. Later: online boards and ghosts; a cosmetic headquarters in Villa del Parque (a garage that grows
   with the device).

### 14.4 Risks

- **Switching the camera between places rebuilds traffic, props and fences** each time
  (`src/scenes/WorldScene.ts:252-273`). Moving quickly through the map could stutter. Delay the
  switch by about 150 ms and keep the last two places warm.
- **Too many slips.** The caps in 6.8 are part of the design, not polish.
- **E pressed by accident.** Spending needs a 0.3-second hold.
- **A player who never records.** Fine by design: they play the curve.
- **A place where no circuit can be generated.** Not found: every place has at least five valid
  ones [measured, 1.4]. Fallback if a later map breaks that: copy a colleague's circuit half a lap
  behind.

---

## 15. What needs another thread's agreement

| Thread | What this document assumes | What it asks |
|---|---|---|
| **Economy / pace** | Device steps are paid by splitting gate waits; events and pedidos pay in seconds of income; signature routes are upside. | Set the waits. Add the three bot profiles. Decide whether transfers and specialities are counted in the curve. |
| **Demand / saturation** | A per-place "attended" number and a slot count. Today places saturate by slots (4–6), and in the countries most doors stay unserved at full crew [measured, 1.4]. | Decide whether demand or slots should bind, and whether to adopt "el barrio rinde si lo atendés" (6.7). |
| **Capabilities** | "Inaugurated" is the switch that makes a place manageable from the device. The ribbon is cut in person. | Say what inaugurating requires. Map capabilities to device powers where it fits: Palermo, parks in the standard routes (5.6); Recoleta, the Boutique speciality; Puerto Madero, the Pedidos tab; Tigre, transfers across water; Brasil, regional pools. |
| **Air (globos, drones)** | Nothing. The air economy keeps its panel (`src/ui/EmpirePanel.ts:131-192`). | Whether it wants an "Aire" tab in the compu and lanes drawn on the map at the Sala de control. Any coupling (drones carrying robots, for example, to shorten transfers) is that thread's to propose. |
| **Prestige** | Plans and stickers survive Jubilarse; device steps do not. | Whether bones can buy "start with the celu", and whether a complete album page gives a permanent perk. |

---

## Appendix A. The probes behind the [measured] numbers

All read-only: they import the game's sim modules, build a `SimWorld`, and print. Nothing in the
repository was written. They live outside it, in
`scratchpad\compu-agent\`,
and run with `bun run <file>`.

| Probe | What it does | Used in |
|---|---|---|
| `count2.ts` | Opens every place and unlocks every client, builds the block circuit of each of the 335 blocks, validates it with the game's `checkRoute` and area test, and counts the doors each one reaches. | 1.4 |
| `route_exp.ts` | Palermo: one block circuit, a two-block racetrack, and a hand-made circuit through the canil, with one and four walkers, people and robots, 8 simulated minutes. | 5.3, readings 5–7 |
| `route_exp2.ts` | Palermo: the bot's standard plan for 1, 2, 4 and 6 walkers against hand-made plans; also samples client status twice a second for the attended-demand figure. | 5.3 table, 6.0 |
| `price.ts` | Prices the device steps with the game's `targetIncome` and `nice`; lists the hire ladder; lists the gaps of 5 minutes or more in `pace/pace.json`. | 1.3, 3.1, 6.1 |
| `hires.ts` | Counts the bot's hires in `pace/pace.json` by place and by hour, and the purchases by kind (81 hires, 22 infrastructures, 19 places, 11 gates, 177 upgrade levels, 152 air-unit purchases). | 1.3, 6.7 |
| `geo.ts` | Prints Palermo's rectangle, blocks, plaza and canil, used to lay out the hand-made circuits. | 5.3, 9.3 |

(`mock.ts` in the same folder only pads the ASCII mockups of section 9; it measures nothing.)

Limits to keep in mind:

- The route experiments cover one place (Palermo), one seed, fixed upgrade levels, all clients
  unlocked, and circuits I laid out with waypoints rather than circuits a player walked.
- "Standard plan" in `route_exp2.ts` re-implements the bot's ranking outside the bot; it follows the
  same rule (unserved doors weighted `1 + 2 x tier`) but it is not the bot's code path.
- The 30–45 seconds per hire in 1.3, the event budget in 8.4 and every number marked [proposed] are
  estimates or starting values, not measurements.
