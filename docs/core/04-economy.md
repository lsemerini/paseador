# 04 · Economy model: demand, saturation, capabilities and the curve

Role: economy modeller. Scope: the math that makes (a) every place saturate, (b) growth require
expansion, (c) capabilities matter more than flat multipliers, while (d) `src/config/progression.ts`
stays the single place to rebalance.

How to read the tags:

- **[code]** read in the repository, cited as `file:line`.
- **[measured]** the real pace bot (`runBot`, seed 1, full 479-minute run) instrumented by a
  throwaway probe, or the `pace/pace.json` of the same evening (a full seed-1 run ending at 479.3).
- **[model]** my throwaway model of the *proposed* economy (a greedy buyer over a plan; no game sim).
  It shows that the design can be fitted to the curve; its numbers are illustrative, not a balance.
- **[proposed]** a design decision for the user.

Nothing in the repository was edited. Scripts are listed in the appendix.

**Snapshot.** Section 1 and every [measured] number describe the working tree as read on 2026-12-15
between about 19:30 and 21:00. Other sessions are editing the checkout: from 23:01 to 23:20 the late
game changed under this document (section 1.7), and `pace/pace.json` now holds a partial run resumed
from minute 330. Line numbers were re-checked against the tree at 23:24. Every citation also names
its symbol; search for the symbol if a line has moved again.

---

## 0. The proposal in twelve lines

1. **A place is worth a fixed amount of demand.** Income of a place = its ceiling x the share of its
   demand that is served. The ceiling is *derived from the curve* (as prices already are), not typed.
2. **Saturation is by demand, not by slots.** Today six slots serve 74 of Argentina's 292 doors. Each
   place gets 6 to 12 standard circuits sized so that together they reach every door; the k-th robot
   adds less than the one before (23%, 20%, 17%, 14%, 11%, 8%, 5%, 2% of the place with eight).
3. **Every robot in a place costs about the same and each one adds less.** Prices are local (per
   place), not one global ladder. An old place is cheap to finish; the newest place is where money goes.
4. **A capability is one of four things**: a *key* (opens an era or a route), a *circuit* (new
   demand in every place, so every gauge drops and every place can grow again), a *ticket* (more $ per
   walk) or a *rate* (more walks per client).
5. **One income equation with five named terms**:
   `Huesos x Tarifa x Frecuencia x SUM over places (Demanda x Cobertura)`. The 4.57 orders of magnitude
   that today come from "every inaugurated place multiplies everything" are deleted.
6. **The newest place is 40-50% of income when it matures**, the three before it another 35-45%, and
   everything older under 10%. Growth without a new place stops at the era's rank caps and at the
   next key.
7. **Natural price**: something that adds x orders of magnitude costs `60 x / k` minutes of income,
   where k is the curve's growth in OOM per hour. It explains today's late walls (Clones: k = 0.6, so
   a x2 level costs 30 minutes) and gives the anti-wall rule (no purchase bigger than what 3 minutes buy).
8. **Curve changes**: lift Agencia and Nordelta, shrink the Robots step from x30 to x9.7, and replace
   the flat Clones (0.6 OOM/h) plus Espacio sprint (3.5) with 1.8 and 2.4. Same era minutes, same end.
9. **Pioneer pay**: a full pack pays 6 seconds of *that place's* ceiling (12 with the local thing),
   times the share of the place nobody serves yet. Hands earn about 28% while you open a place and
   fade to zero as robots take over; about 9% of the run instead of today's ~50%.
10. **Prestige**: neither 1/2 nor 1/3. With +10% per bone a power law gives x12,664 (1/3) or
    x1,839,566 (1/2) after one run. Use one bone per order of magnitude earned above $2e10, plus 6
    for landing on Mars: 20 bones a run, so runs last about 8 h, 3.2 h, 2.0 h, 1.6 h, 1.3 h.
11. **[model]** With natural prices and a per-era fit, the model's gates land within 2 minutes of
    plan and Mars at minute 481, with a purchase every 0.7-1.3 minutes on average and no gap over 5.7
    minutes (4.5 when opening a place is cheap and inaugurating it is dear). The fit is fragile: it
    converged for two of the seven price splits tried (section 8).
12. **Needs agreement**: air (sky circuits instead of free-floating units), compu (the gauge, local
    robot prices), capabilities (names and which place carries which kind), prestige (what persists).

---

## 1. What the economy does today

### 1.1 It is a stack of multipliers that adds up to the curve [code, static]

The curve grows 22.21 orders of magnitude (OOM) from minute 0 to 480 (`progression.ts:42-55`). The
multipliers at their maximum levels add up to 22.05:

| Source | Where | Maximum | OOM |
|---|---|---|---|
| Every place's `inaugMul`, multiplied together (`placesMul`) | `config/local.ts:97-122`, `sim/clients.ts:352-357` | x37,117 | **4.57** |
| Rockets, x3 per level, 8 levels | `config/upgrades.ts:163-202` | x6,561 | 3.82 |
| Pay ladder of the district you walk in (`payMul` 1 to 5,000) | `config/stages.ts:83-124` | x5,000 | 3.70 |
| Clonación, x2 per level, 10 levels | `config/upgrades.ts:163-202` | x1,024 | 3.01 |
| Galpón (robot model), x2 per level, 8 levels | same | x256 | 2.41 |
| Tarifa, 1.05^50 | same | x11.5 | 1.06 |
| A robot's walk pays x10 | `config/upgrades.ts:209-215`, `sim/clients.ts:143-145` | x10 | 1.00 |
| Services | `config/upgrades.ts:154-160` | x6.1 | 0.79 |
| Client tier (casa, PH, edificio) | `config/economy.ts:39` | x5 | 0.70 |
| Propinas, 1.08^20 | `config/upgrades.ts:163-202` | x4.66 | 0.67 |
| VIP, 1.1^8 | same | x2.14 | 0.33 |
| **Total** | | | **22.05** |

(The table is the tree of 20:45. At 23:21 Rockets are x2 a level and there are five new lines; a walk
on Mars then adds up to 22.16 OOM. See 1.7.)

Places contribute 8.27 OOM. More than half of that (4.57) is `placesMul`: a global multiplier you keep
whether or not anyone works in the place. That is the user's "they move the needle the same way" and
"you can stay in one location" in one line of code: `walkPay = 10 x breed x tier x payMul x priceMul`,
and `priceMul` contains every other factor in the table (`sim/clients.ts:163-169`, `203-207`; since
tonight `walkPay` also has a factor local to the place, 1.7).

### 1.2 Places saturate by slots, not by demand [code, measured]

A place accepts `slotsPerArea = 4` employees, 6 with the Coordinador (`config/upgrades.ts:224-225`,
`sim/clients.ts:148-152`, checked in `sim/world.ts:768`). The number is the same for a 14-door barrio
and a 292-door country.

- The compu thread measured it on the map (05-compu.md, section 1.4): the six block circuits with
  most doors reach **74 of Argentina's 292 doors (25%)** and 59 of Brasil's 248 (24%). Colombia 55 of
  165, Bolivia 50 of 132, Perú 48 of 103, Guayanas 48 of 95, Chile 40 of 89, Tigre 16 of 33, Luna and
  Marte 6 of 15. In the Buenos Aires barrios the same six circuits reach 80-100%.
- My probe of the real bot agrees from the other side: an employee delivers about 35 walks a minute
  and a robot about 47, in every place. Automatic walks grow from 37 a minute (minute 32-41) to 782
  (151-160) and 3,233 at the end, in step with the number of walkers and nothing else.

So today a place's automatic income is `walkers (at most 6) x ~47 walks/min x pay per walk`. Demand
never enters. Three consequences:

1. "Saturated" means "out of slots". In a country three doors out of four never see a walker and
   there is nothing the player can do about it.
2. All the difference between places has to live in `payMul` and `inaugMul`, which is why places feel
   like the same lever with a bigger number.
3. Capabilities that add clients would do nothing: the walkers are the limit, not the clients.

The fix is in section 2.2: the number of circuits comes from the place's demand, and the place's value
comes from the curve.

### 1.3 Hands earn half of everything for six hours [measured]

Share of all money earned by the player's own walks, per window of the real bot's run:

| Minutes | Hand share | of which pioneer walks (share of all money) | Hand walks/min | Automatic walks/min |
|---|---|---|---|---|
| 32-41 | 54% | 30% | 36 | 37 |
| 60-72 | 59% | 49% | 60 | 354 |
| 90-100 | 43% | 24% | 31 | 500 |
| 121-130 | 46% | 23% | 37 | 628 |
| 151-160 | 4% | 0% | 25 | 782 |
| 193-204 | 42% | 16% | 50 | 1,575 |
| 231-244 | 50% | 42% | 42 | 1,815 |
| 261-271 | 48% | 39% | 38 | 1,985 |
| 321-337 | 55% | 21% | 53 | 2,428 |
| 395-402 | 64% | 52% | 71 | 2,690 |
| 431-451 | 26% | 21% | 14 | 3,004 |

Forty hand walks a minute match 2,000 robot walks a minute. The reason is arithmetic, not skill. A
pioneer pack pays at least `pioneerSeconds = 15` seconds of *total automatic income*, recomputed at
every walk for as long as the place has no infrastructure (`config/local.ts:143`,
`sim/local.ts:244-249`). At 40 walks a minute and 12 dogs a pack that is 3.3 packs x 15 s = 50
seconds of automatic income per minute, so hands = 50 / (60 + 50) = **45%** of the total. The measured
43-59% is that formula. After the inauguration `handFloor` freezes that pay in dollars
(`sim/local.ts:348-350`); it fades only as income outgrows it, and by then the next place is open and
the live rule is back. While the rule is tied to total income, the automated game can never be the
game.

### 1.4 One global hire ladder starves the map [measured]

`hireCost(n) = hireBase x 1.75^n` with n counted over every place (`config/upgrades.ts:238-240`,
`sim/world.ts:769`). The bot made 81 hires, only 50 of them before minute 280. At the end Recoleta,
Belgrano, Tigre and Ecuador have **zero** walkers; La Boca has 1. They keep their global multiplier
anyway (1.1).

### 1.5 The late walls are in the curve [code, static]

See section 5.1 for the rule. In short: Clones grows 0.6 OOM an hour (`progression.ts:53`), so a x2
Clonación level is worth 30 minutes of the curve, and with its price growing x2.5 a level the curve
affords one level every 39.8 minutes (`log10(2.5) / 0.6` hours). The evening's `pace/pace.json` had 14
gaps of 5 minutes or more, 12 of them after minute 328, the longest 15.7 and 18.4 minutes. Espacio
then asks for 3.5 OOM an hour and the bot's income was 0.09 falling to 0.00 of the plan between
minutes 410 and 470. Another session is adding purchases to these two eras as I write (1.7).

### 1.6 The Robots gate is a x30 jump [code]

Nordelta closes at $2.33e8 a minute and Robots opens at $7e9 (`progression.ts:48-49`): one click
multiplies income by 30. The robots themselves explain x10. The pace file shows the result: the bot is
8.75 times over the plan at minute 200.

### 1.7 The tree moved while this was written [code, read at 23:22]

Between 23:01 and 23:20 other sessions changed the late game in the working tree. None of it is in
the measurements above, and the values changed again between two of my reads ten minutes apart, so
read the numbers as a direction.

| In the tree at 23:22 | What it does | What it would be in this proposal |
|---|---|---|
| **Clonar razas**: five lines planned at 359-396 (`CLONE_LINE_MUL`, `config/upgrades.ts:62`; `breedCloneMul`, `sim/clients.ts:178`) | x2 for the breeds of a line (x3 until 23:18) | A rank track of Clones, or better the demand waves of section 8 |
| **Firulaisear un país**: one per inaugurated country, planned at 361-406 (`FIRULAIS`, `config/upgrades.ts:72`; `areaPayMul`, `sim/clients.ts:192`) | x2 on that country's walks (x5 until 23:18). Its comment: "cheap for the old ones (their walks are a sliver of income), dear for the newest" | The same thing as a Sucursal: a multiplier of one place, bought from the desk. Make both the `branch` kind, with one price rule and the 75% served requirement |
| **Bases lunares**: four crater bases founded at 423-455 (`config/craters.ts:50-55`, `progression.ts:198-203`) | Each is a small place with pioneer walks and its infrastructure; x1.25 on every walk of the empire (x1.5 until 23:18) and +2 robot slots on the Moon | Places 23 to 26. They fill the hole this plan has in Espacio (4.3). Their global multiplier goes away with every other `inaugMul`; "+2 slots" becomes "+2 circuits of demand on the Moon" |
| **Combustible** (3 levels, space walks x1.5 each), **Escotilla** (robots x2), **Propulsores** (pioneer pay x2) (`config/upgrades.ts:197-201`) | Espacio lines | Engine and ticket lines. Propulsores doubles the hand rule of 1.3; under section 6 it would double six seconds of one place |
| Rockets x2 a level (x3 until 23:18); Clonación's price x4 a level (x2.5 until 23:19) (`config/upgrades.ts:195`, `progression.ts:287`) | | The Rockets row of 1.1 becomes 2.41 OOM. A walk on Mars adds up to 22.16 OOM: still the curve |
| `scripts/pace.ts --snap` and `--from` | Resume a run from minute 330 | Useful today; the computed bot of section 10 would make it unnecessary |

What the partial run of 23:16 shows (resumed from minute 330, with the higher values that were in
the tree until 23:18): the bot's income goes from 0.32 of the plan at minute 360 to 1.7 times the plan
at 400; it opens Espacio at 401.7 and lands on Mars at **411.7**, with income at 5.8 times the plan at
410 and 32 times at 411. That is warning 2 of section 5.3 (being ahead compounds, because prices
follow the plan's clock). The budget check of section 10 flags it without a run: under today's curve
the Clones era grows 0.55 OOM in 55 minutes, and the two new lines sold 1.18 OOM in that run (x3 and
x5). At x2 and x2 they still sell 0.60.

Nothing here changes the proposal. It sharpens two points: a multiplier of one place bought from the
desk is one mechanic and deserves one kind (Sucursal, Firulais), and Clones at 0.6 OOM an hour cannot
host new purchases without walls or a runaway (4.2).

---

## 2. Demand per place

### 2.1 The model in one formula [proposed]

```
income(place) = V x Suc x G x W x cobertura x boca
                `-- ceiling of the place --'
```

| Symbol | Meaning | Who moves it |
|---|---|---|
| `V` | Value of the place in $/min at G = 1: its neighbourhood demand. Derived from the curve (section 4.1). | Nobody. It is the place. |
| `Suc` | Sucursales: other cities of the same country, x1.6 each. | Player, from the computer. |
| `G` | Global: Tarifa x Frecuencia (section 3). | Capabilities, ranks, eras. |
| `W` | Demand weight: 1 for the standard circuits, plus each *circuit capability* you own (+0.3 to +0.8). | Capabilities. Same for every place. |
| `cobertura` | Share of the demand that has a robot: staffed weight / W. **This is the gauge.** | Player: robots, per place. |
| `boca` | Boca en boca: 0.3 rising to 1 over about 5 minutes of activity in a new place. It is the existing unlock ramp (`config/economy.ts:33`). | Time. |

The ceiling is what the place pays with every circuit staffed. Income rises to it and stays there. The
only ways to earn more from a saturated place are the ones that raise the ceiling of *every* place.

### 2.2 Circuits: saturation by demand, not by slots [proposed]

Replace "4 slots, 6 with the Coordinador" with **standard circuits sized by the place's doors**:

```
N*(place) = clamp(round(doors / 25), 6, 12)        // robots that saturate the standard demand
coverage after n robots = 1 - (1 - n / N*)^2       // the n-th circuit weighs (2(N* - n) + 1) / N*^2
```

| Robots | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| N* = 6 | 31% | 56% | 75% | 89% | 97% | 100% | | | | | | |
| N* = 8 | 23% | 44% | 61% | 75% | 86% | 94% | 98% | 100% | | | | |
| N* = 12 | 16% | 31% | 44% | 56% | 66% | 75% | 83% | 89% | 94% | 97% | 99% | 100% |

- N* = 6 in the barrios, Tigre, Nordelta, Luna, Marte and the smaller countries; Colombia 7; Brasil
  10; Argentina 12. The model below uses 8 everywhere; N* changes how many purchases a place takes,
  not what it is worth.
- **A standard circuit may span several blocks.** Argentina has 43 valid block circuits
  (05-compu.md, 1.4): twelve routes of three or four blocks pass every door; six one-block routes
  pass a quarter. In Tigre, Nordelta, Luna and Marte (about one door per block) a route is three
  blocks. Capacity then matters where it should: a route with 24 doors needs the bigger backpacks.
- The quadratic shape is close to the map. In the barrios the four best block circuits reach 57-82%
  of the doors and six reach 80-100% (05-compu.md, 1.4); the formula with N* = 8 gives 75% and 94%.
- **100% is reachable from the computer.** Doors that no standard circuit reaches (Chile 26, Guayanas
  25, Perú 19) are a bonus above the planned ceiling for a hand-recorded route, never a hole in the
  gauge. Suggested cap: +25% of that place.

**Robot prices are local and flat.** In a place every robot costs about the same and each one adds
less. Do not use one global x1.75 ladder: with places worth x1.7 each, the next robot always belongs to
the newest place and old places never fill (1.4).

```
robot price(place) = robotShare x placePrice(place) / (N* - 1 + circuits you own when it opens)
placePrice(place)  = natural price of what the place adds (section 5.1)
robotShare         = 0.35 to 0.40 of the place's price (the rest opens and inaugurates it, section 8)
```

[model] With 0.35 that is 0.15-0.43 minutes of total income per robot at the moment the place is
inaugurated; the same robot is pocket change twenty minutes later. Payback of successive robots in a
new place: about 2, 2.5, 3, 4, 5, 7, 11 and 20 minutes. The last two are bad buys on day one and
obvious buys later, which is the "rise, then level" shape. The model reaches 75% served 0.7-1.7
minutes after the inauguration and 90% after 1.1-2.1 minutes; with half of the place's price in its
robots it takes 1-3 and 2-4 minutes.

How the sim pays it (two options, recommendation first):

1. **Abono (flow).** From the first inauguration a place pays per minute:
   `ceiling x atendida`, where `atendida` is the compu thread's meter (share of unlocked clients not
   waiting, last 60 s; 05-compu.md, 6.0). Each delivery shows that walker's share as the floating
   "+$". Nothing needs calibrating: 100% attended is the planned ceiling by definition. The fiction is
   already in the game's vocabulary: clients on a monthly abono.
2. **Per walk.** Keep `walkPay`, with `payMul(place) = V / walks per minute of the place when fully
   attended`. That reference has to be measured per place by the pace tool and stored. Pay per walk is
   then no longer monotonic (Argentina has 21 times Nordelta's doors and 2.6 times its value), so
   `tests/pace.test.ts:163` ("pays more in every new place") becomes "is worth more".

Either way the pace bot should *compute* automatic income with the coverage formula instead of
simulating walkers. My model plays 8 hours in 0.3 s; that is what makes an automatic fit possible
(section 10).

### 2.3 How the ceiling of every place rises [proposed]

| Lever | Effect on a place | Bought or earned | Why old places stay worth a click |
|---|---|---|---|
| **Circuit capability** (Parques, Premium, Contratos, Ruta 40, Teleféricos) | A new named circuit in *every* place: W grows by 0.3-0.4. Every gauge drops (8/8 becomes 8/9). | Earned by pioneering one place. | One robot per place restores 100%. The newest four places hold ~87% of the gain; the rest is one "contratar en todos" button. |
| **Sky circuits** (Globos +0.8, Drones +0.4) | Same, from the era gates. Not on Luna or Marte. | Era gate, then units per place. Needs the air thread's agreement (section 9). | Same sweep. |
| **Sucursal** | x1.6 on that place's value, up to two per country. Needs the place at 75% served. | Bought from the computer. Reuses the city districts that already exist (`config/stages.ts:92-97`). | It is the only way to make an old *country* grow on its own. |
| **Ticket and rate capabilities, ranks, era engine** | Raise G, so every ceiling. | Section 3. | They multiply *served* demand: an unstaffed place gets nothing. |
| **Capacity** (mochila, fábrica) | Bigger packs: needed for multi-block routes in big places. | Existing upgrades. | Lifts coverage where routes are long. |

A robot on a capability circuit in an old place is priced at the natural price of what it adds *now*
(section 5.1), not at the place's old prices, so deploying a new capability is a short cascade of real
purchases (newest place first) and then a bulk action for the tail.

Optional [proposed]: **Marca**, +0.25% Tarifa per staffed circuit anywhere (about +80% with everything
staffed, monotonic, never lost). It makes the last robot of the oldest barrio worth buying. It is one
more multiplier, so add it only if the back catalogue feels dead in play-tests.

### 2.4 What the player sees [proposed]

On the place's card (celu, compu, and the HUD when you stand there):

```
PALERMO                      Demanda atendida  86%   [##########------]
Circuitos  5/8   + Parque ok   + Premium --          $1,2M/min de $1,4M
Próximo robot: $40K  (+$70K/min, se paga en 34 s)      [E] Contratar
Boca en boca: 31/37 hogares
```

- One bar, three colours: served (green), demand with no robot (amber: what the next robot adds),
  homes that have not heard of you yet (grey, fills by itself).
- "de $1,4M" is the ceiling. When a capability arrives the ceiling number jumps and the bar shows a new
  amber segment: «Palermo ahora tiene circuito Premium: +$400K/min sin atender».
- At 100%: stamp SATURADO (the compu thread proposes 85%; I suggest 100% of the *standard* circuits so
  the stamp survives a new capability with a "+1" badge instead of being taken away).
- The planilla's "rinde" column (05-compu.md, 6.1) is `gain / price` of the next robot in each place.

Rules that keep saturation from feeling like a punishment:

1. Income of a place never goes down. A new capability lowers the *percentage*, never the dollars.
2. The gauge reaches 100% with money alone, from the computer.
3. The message at 100% is a direction: «Palermo está completo. Para ganar más acá: una Sucursal (no
   aplica a barrios), una capacidad nueva (Recoleta: Premium), o subir la Tarifa.»
4. Old robots are cheap. Finishing a place you left at 75% costs less than one robot of the newest.

---

## 3. The income equation of the empire

```
Ingreso = Huesos x Tarifa x Frecuencia x SUM over places ( V x Suc x W x cobertura x boca )  +  manos
```

| Term | What it is on screen | Comes from | Size over minutes 45-480 [model plan] |
|---|---|---|---|
| `V`, summed | Clientes: what each place is worth | **Places**: each new one is worth x1.7-2.6 the one before | 6.33 OOM (33%), with Sucursales |
| `W` | Circuitos: demand weight, 1.0 to 4.0 | **Capabilities** (circuit kind) and **eras** (sky circuits) | 0.60 OOM (3%) |
| `cobertura` | The gauge | **Robots**, bought per place | 0 to 1; it is the reason to buy robots |
| `Tarifa` | $ per walk | **Capabilities** (ticket and key kinds, x1.2-1.5 when earned) and their **ranks** (bought) | 1.9 OOM base effects (10%) + about 3.7 OOM of ranks (19%) |
| `Frecuencia` | Walks per client | **Eras**: the gate's step (robots x9.7, drones x1.8) and one engine line per era; **rate** capabilities | 1.57 OOM steps (8%) + about 5.3 OOM engine levels (28%) |
| `Huesos` | Golden bones | **Prestige** | x1 in run 1 |
| `manos` | Your own walks | Pioneer rule (section 6) | 5-30% of an hour's money |

Total 19.24 OOM from minute 45 to 480.

**Where today's lines go.**

| Today | Becomes |
|---|---|
| `inaugMul`, `placesMul` (4.57 OOM) | Deleted. A place's worth is its own ceiling, and it must be staffed. |
| `payMul` per district | Derived from `V` (section 4.1). |
| Propinas, Tarifa, VIP, services | **Ranks of capabilities** (Tarifa). Every rank track is named after the capability it belongs to and its cap rises with each place you inaugurate. "Every multiplier has a place of origin." |
| Galpón, Fábrica, Clonación, Cohete | **The era's engine** (Frecuencia): one line per era, levels sized by the natural price (5.1). |
| Mochila, Capacitación, bicicleta | Coverage tools: what one walker can serve. |
| 4 + 2 slots | N* circuits by demand (2.2). |
| Global hire ladder x1.75 | Flat local robot prices (2.2). |
| Air units | Sky circuits (section 9, needs agreement). |

**Is the multiplier soup in check?** Honest answer: nineteen orders of magnitude cannot come from
adding demand; W only goes from 1 to 4. Most growth is still multiplication. What changes:

- The player reads **two** global numbers (Tarifa, Frecuencia) instead of eleven hidden ones.
- **Keys are hard requirements.** Ten of the 22 capabilities open a gate or a route. No key, no era.
- **Ranks are capped by places.** Stay in one place and the rank tracks stop two or three levels later.
- **Engine levels multiply served demand.** They cannot replace opening a place, because 40-50% of
  income is always the newest one.
- If you want places to carry more: raising every place's `share` from 0.40 to 0.50 moves about 1.7 OOM
  from ranks to places (each place worth x2 the last instead of x1.67). The price is a deader back
  catalogue: the newest four places would hold 94% of income instead of 87%.

---

## 4. Fitting it to the curve

### 4.1 Derived yields: the place's value is the residual of the curve [proposed]

Prices are already derived: `price(id) = nice(targetIncome(minute) x wait)` (`progression.ts:320-329`).
Do the same for yields. Give each place a planned **share** and each node a planned **lift**; the
module computes what every place must be worth for the plan to land on the curve.

```
mature(p)   = infra minute of p + 6
auto(m)     = (1 - handShare(m)) x targetIncome(m)             // what the staff must earn
back(m)     = 0.98 x SUM over earlier places ( V x Suc(m) x W(m) ) x Gfixed(m) x ranks(m)

ranks up to mature(p):  chosen so that  back = (1 - share_p) x auto        // the tech budget
V_p = ( auto(mature) - back ) / ( 0.90 x Gfixed x ranks x W )              // the residual
```

`Gfixed` is the product of the gate steps and capability lifts planned by then; `W` the planned demand
weight. `progression.ts` keeps importing nothing (`progression.ts:23`): it needs only CURVE, the place
rows and the nodes' lifts. New fields:

```ts
// PLACES rows gain:  share (0.40; 0.50 for Argentina and Brasil; 0.45 Palermo, Luna, Marte),
//                    capability { id, kind: 'key'|'circuit'|'ticket'|'rate', lift | weight, opens? },
//                    branches: number[]   // planned minutes
// NodeDef gains:     lift?: number        // planned effect; if `wait` is omitted, the price is natural
export function placeValue(area): number          // V
export function plannedGlobal(minute): number     // gates x capabilities x planned ranks
export function plannedWeight(minute): number     // W
export function plannedIncome(minute): number     // the plan's own path (a sawtooth, see 4.5)
```

To rebalance you still edit one file: the CURVE, a place's minute or share, a capability's lift.
Values, prices and rank counts follow.

### 4.2 Proposed CURVE [proposed]

| Era | Start | Today: income @ OOM/h | Proposed | Step in at the gate (today / proposed) | Why |
|---|---|---|---|---|---|
| paseador, cuadra, empleados, palermo | 0, 10, 25, 45 | unchanged | unchanged | | |
| agencia | 75 | 2.76e6 @ 1.5 | 2.76e6 @ **1.8** | x1.00 | The slow middle: at 1.5 a x1.25 costs 3.9 minutes |
| nordelta | 120 | 3.7e7 @ 1.2 | **6.2e7 @ 1.6** | x1.00 | At 1.2 a x2 costs 15 minutes; it closes at 7.2e8 instead of 2.3e8 |
| robots | 160 | 7e9 @ 3.5 | unchanged | **x30 / x9.7** | The step is now the robots' own x10 |
| globos | 220 | 2.5e13 @ 2.6 | unchanged | x1.13 | |
| drones | 255 | 1.5e15 @ 3.0 | unchanged | x1.83 | |
| franquicia | 300 | 3e17 @ 1.6 | 3e17 @ **2.0** | x1.12 | Feeds the tail |
| clones | 355 | 8.8e18 @ 0.6 | **2.5e19 @ 1.8** | x1.00 / x1.22 | The flat tail: a x2 costs 30 minutes today, 10 here |
| espacio | 410 | 8e19 @ 3.5 | **1.5e21 @ 2.4** | x2.56 / x1.34 | A climb the buyer can follow, not a sprint |
| end (480) | | 9.69e23 | 9.46e23 | | Same |

Same era minutes, so every gate, place and test about minutes stays where it is.

### 4.3 Places, values and capabilities [model plan]

Capability names are placeholders; the capability thread owns the fiction. What this table fixes is
the **kind**, the **size** and **which gate each key opens**.

| # | Place | Opens / inaug. | V ($/min at G = 1) | x previous | Share when mature | Capability | Kind | Effect | Opens |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Villa del Parque | 0 / 27 | 6.07e3 | | 100% | | | | |
| 2 | Caballito | 35 / 40 | 4.41e3 | x0.73 | 40% | Abono | key | x1.2 | Palermo era |
| 3 | Palermo | 45 / 55 | 9.34e3 | x2.12 | 45% | Parques | circuit | +0.3 demand everywhere | |
| 4 | La Boca | 62 / 70 | 1.44e4 | x1.54 | 40% | Turistas | key | x1.25 | Agencia |
| 5 | Recoleta | 80 / 88 | 2.48e4 | x1.73 | 40% | Premium | circuit | +0.4 | |
| 6 | Belgrano | 95 / 103 | 4.29e4 | x1.73 | 40% | Festivales | rate | x1.25 | |
| 7 | Microcentro | 110 / 116 | 7.40e4 | x1.73 | 40% | Hora pico | key | x1.3 | Nordelta era |
| 8 | Puerto Madero | 125 / 132 | 1.28e5 | x1.73 | 40% | Contratos | circuit | +0.4 | |
| 9 | Tigre | 140 / 146 | 2.20e5 | x1.73 | 40% | Río | key | x1.2 | Uruguay |
| 10 | Nordelta | 150 / 155 | 3.80e5 | x1.73 | 40% | Inversores | key | | **Robots** |
| 11 | Argentina | 165 / 175 | 9.85e5 | x2.59 | 50% | Ruta 40 | circuit | +0.3 | |
| 12 | Uruguay | 185 / 195 | 1.80e6 | x1.83 | 40% | Termo | ticket | x1.5 | |
| 13 | Chile | 205 / 212 | 3.11e6 | x1.73 | 40% | (wind charts) | key | x1.3 | **Globos** |
| 14 | Paraguay | 225 / 232 | 6.15e6 | x1.98 | 40% | Energía | rate | x1.5 | |
| 15 | Bolivia | 240 / 247 | 1.26e7 | x2.06 | 40% | Baterías | key | x1.2 | **Drones** |
| 16 | Brasil | 260 / 270 | 3.68e7 | x2.91 | 50% | Logística | key | x1.4 | **Franquicia** |
| 17 | Perú | 305 / 312 | 9.83e7 | x2.67 | 40% | Altura | ticket | x1.5 | |
| 18 | Ecuador | 320 / 330 | 2.13e8 | x2.16 | 40% | Laboratorio | key | x1.2 | **Clones** |
| 19 | Colombia | 340 / 347 | 4.59e8 | x2.16 | 40% | Ciclovías | rate | x1.5 | |
| 20 | Venezuela | 360 / 368 | 9.93e8 | x2.16 | 40% | Teleféricos | circuit | +0.4 | |
| 21 | Guayanas | 380 / 390 | 1.71e9 | x1.73 | 40% | Kourou | key | x1.2 | **Espacio** |
| 22 | Luna | 412 / 420 | 7.25e9 | x4.23 | 45% | Gravedad | rate | x2 | |
| 23 | Marte | 440 / 448 | 1.37e10 | x1.89 | 45% | | | | |

Notes:

- **A key must come from a place inaugurated before its gate.** That fixes the chain: the last place
  of an era carries the key of the next. The brief's seeds fit with one shift: Bolivia (247) cannot
  gate Globos (220) and Brasil (270) cannot gate Drones (255). Either take them as above (batteries
  for Drones, logistics for Franquicia, which also reads well), or keep the brief's wording by making
  them the *enabler of the sky circuit* instead of the gate: Globos opens at 220 but balloons only
  serve high places with Bolivia's batteries; drones only deliver with Brasil's logistics.
- Caballito's x0.73 and Luna's x4.23 are artefacts of the plan (the end of the manual phase; no sky
  circuits in space). Everything else sits on the x1.7 ladder the 40% share implies:
  `ladder = 1 / (1 - share)`.
- Sucursales planned: Argentina 200 and 245; Uruguay 235; Chile 250; Paraguay 275; Brasil 280 and 292;
  Bolivia 290; Perú 335; Ecuador 350; Colombia 372; Venezuela 398; Guayanas 405.
- Circuits planned: Parques 54, Premium 87, Contratos 131, Ruta 40 174, Globos 221 (sky), Drones 256
  (sky), Teleféricos 367. W: 1.0, 1.3, 1.7, 2.1, 2.4, 3.2, 3.6, 4.0.
- Not in this table or in the model: the four crater bases that entered the tree tonight (1.7). As
  places 23 to 26, at 423-460, they would bring the Moon's x4.23 back to the ladder and make Espacio
  an expansion act instead of an engine act (4.4). The table inaugurates Marte at 448; the tree plans
  it at 450.

### 4.4 Where each era's growth comes from [model plan]

OOM per era, including the step of the gate that opens it:

| Era | Curve | Gate step | Capability effects | Ground circuits | Sky circuits | Ranks + engine | Place ladder + Sucursales |
|---|---|---|---|---|---|---|---|
| palermo | 1.71 | 0.00 | 0.10 | 0.11 | | 1.02 | 0.54 |
| agencia | 1.35 | 0.00 | 0.21 | 0.12 | | 0.39 | 0.66 |
| nordelta | 1.07 | 0.00 | 0.08 | 0.09 | | 0.21 | 0.71 |
| robots | 4.49 | 0.99 | 0.29 | 0.06 | | 2.11 | 1.05 |
| globos | 1.57 | 0.05 | 0.26 | | 0.12 | 0.58 | 0.56 |
| drones | 2.51 | 0.26 | 0.15 | | 0.05 | 1.16 | 0.90 |
| franquicia | 1.88 | 0.05 | 0.43 | | | 0.74 | 0.67 |
| clones | 1.74 | 0.09 | 0.08 | 0.07 | | 0.74 | 0.79 |
| espacio | 2.93 | 0.13 | 0.30 | | | 2.05 | 0.45 |
| **45-480** | **19.24** | 1.57 (8%) | 1.89 (10%) | 0.45 (2%) | 0.15 (1%) | 8.99 (47%) | 6.33 (33%) |

Reading it:

- **Buenos Aires (75-160) is the expansion act**: places and their capabilities are 80-90% of the
  growth, ranks are small (0.2-0.4 OOM). Today the same stretch is almost all Tarifa (1.06 of 1.13 OOM
  in the plan). Tarifa should be trimmed to about x4 in total here.
- **Robots and Espacio are engine acts** (2.1 OOM each): one named line, many levels.
- "Ranks + engine" is the residual. If it comes out huge in a stretch, the plan lacks a place there.
  The stretch 276-318 has x12.4 with no new place: Brasil alone carries the Drones era. It is the
  weakest spot of the plan and of the model (section 5.3). Bring Perú forward, or add a place.

### 4.5 The stack, hour by hour (the chart to draw)

Stacked area, x = minutes, y = share of income (0-100%), bands from the bottom: hands, older places,
previous three places, newest place, sky circuits. Planned values [model plan] and what the model's
buyer did [model]:

| Hour | Hands (plan / model) | Sky circuits | Newest place | Previous three | Older | Plan's income vs the smooth curve |
|---|---|---|---|---|---|---|
| 1 (from min 34) | 32% / 9% | 0% | 23% / 43% | 45% / 48% | 0% | 0.78-1.04 |
| 2 | 18% / 11% | 0% | 26% / 36% | 47% / 44% | 10% / 9% | 0.74-1.03 |
| 3 | 14% / 15% | 0% | 30% / 38% | 45% / 38% | 11% / 9% | 0.66-1.04 |
| 4 | 11% / 12% | 11% / 19% | 27% / 27% | 45% / 38% | 6% / 5% | 0.66-1.06 |
| 5 | 10% / 1% | 30% / 33% | 39% / 42% | 18% / 20% | 4% / 4% | 0.60-1.22 |
| 6 | 8% / 20% | 31% / 27% | 23% / 24% | 35% / 27% | 3% / 2% | 0.59-1.03 |
| 7 | 8% / 4% | 28% / 29% | 29% / 28% | 32% / 35% | 4% / 4% | 0.56-1.10 |
| 8 | 5% / 2% | 8% / 9% | 44% / 46% | 38% / 39% | 4% / 5% | 0.65-1.04 |

(The model's hour 1 covers minutes 45-60 only.)

What the chart says:

- The newest place plus the three before it are 65-90% of income at every hour. A player who stops
  expanding loses the top band within 20 minutes of curve.
- "Older" is 2-11%. Old places are kept alive by cheap completion and capability sweeps, not by
  income. That is inherent to exponential growth; Sucursales and the optional Marca are the levers.
- Sky circuits are a third of income in hours 5-7 and fade in space. That band belongs to the air
  thread.
- **The plan is a sawtooth, not the smooth curve.** A place arrives as a lump worth +67%, so the plan
  touches the curve when a place matures and sits up to 40% under it just before the next one. The
  pace chart should draw this planned path, or the user will chase a line no purchase order can follow.
- Top five places at chosen minutes [model plan]: minute 180: Argentina 45%, Nordelta 23%, Tigre 13%,
  Puerto Madero 8%, Microcentro 4%. Minute 360: Colombia 42%, Ecuador 31%, Perú 14%, Brasil 9%, Bolivia
  2%. Minute 479: Marte 47%, Luna 25%, Guayanas 13%, Venezuela 8%, Colombia 4%. Minute 300: Brasil 69%
  (the single-place era again).

### 4.6 New kinds of node [proposed]

`NodeKind` today: `'stage' | 'level' | 'service' | 'hire' | 'city' | 'unit' | 'infra'`
(`progression.ts:110`). Add:

| Kind | Example id | Priced how | Notes |
|---|---|---|---|
| `capability` | `cap:parques` | Free: earned at the pioneer goal | Carries `lift` or `weight`; a key is listed in a gate's `requires` |
| `rank` | `rank:abono` | Natural price per level from its `lift` and its planned minute (`until` instead of `growth`) | Cap = f(places inaugurated). Replaces propinas, tarifa, vip, services |
| `engine` | `engine:robots` | Same | One per era. Replaces galpón, clonación, cohete |
| `robot` | `robot:palermo` | Flat: `robotShare` (0.35-0.40) of the place's price, spread over its circuits | Replaces `hire` |
| `branch` | `branch:brasil:1` | Natural price of what it adds | Needs 75% served |
| `part` | `stage:robots#2` | The gate's price / parts | Megaprojects: gates and the trip to Mars in three payments |
| `compu` | `compu:planilla` | A pure unlock, 0.5-1.5 minutes | Funded by splitting the gate of its era, as the compu thread asks ("split, don't add") |

---

## 5. Prices: the natural price and the budget of an era

### 5.1 The natural price [proposed, static]

If the curve grows k OOM an hour and all money is spent on growth, then money earned between two
purchases equals what the next one costs. It follows that:

```
wait(lift, minute) = rho x 60 x log10(lift) / k(minute)        minutes of planned income
```

A purchase that adds x OOM costs `60x/k` minutes. `rho` (about 0.7) is the share left after the era's
gate, which adds nothing by itself and takes its part first: `gate wait = 9 / k` minutes, about 35% of
what the era earns.

| Era | k | Income doubles every | x1.12 | x1.25 | x2 | A place (+67% and a x1.25 capability) | Gate | Era earns, in minutes of its closing income |
|---|---|---|---|---|---|---|---|---|
| palermo | 3.4 | 5.3 min | 0.6 | 1.2 | 3.7 | 3.9 | 2.6 | 7.5 |
| agencia | 1.8 | 10.0 | 1.1 | 2.3 | 7.0 | 7.4 | 5.0 | 13.8 |
| nordelta | 1.6 | 11.3 | 1.3 | 2.5 | 7.9 | 8.4 | 5.6 | 14.9 |
| robots | 3.5 | 5.2 | 0.6 | 1.2 | 3.6 | 3.8 | 2.6 | 7.4 |
| globos | 2.6 | 6.9 | 0.8 | 1.6 | 4.9 | 5.2 | 3.5 | 9.7 |
| drones | 3.0 | 6.0 | 0.7 | 1.4 | 4.2 | 4.5 | 3.0 | 8.6 |
| franquicia | 2.0 | 9.0 | 1.0 | 2.0 | 6.3 | 6.7 | 4.5 | 12.8 |
| clones | 1.8 | 10.0 | 1.1 | 2.3 | 7.0 | 7.4 | 5.0 | 14.2 |
| espacio | 2.4 | 7.5 | 0.9 | 1.7 | 5.3 | 5.6 | 3.8 | 10.8 |

(minutes at rho = 0.7, proposed curve.)

What it explains about today, with rho = 1:

| Today's era | k | x1.25 costs | x2 costs | x3 costs |
|---|---|---|---|---|
| agencia | 1.5 | 3.9 min | 12.0 | 19.1 |
| nordelta | 1.2 | 4.8 | 15.1 | 23.9 |
| franquicia | 1.6 | 3.6 | 11.3 | 17.9 |
| **clones** | **0.6** | **9.7** | **30.1** | 47.7 |
| espacio | 3.5 | 1.7 | 5.2 | 8.2 |

A slow curve sells little. No pricing trick changes that: at 0.6 OOM an hour the curve hands out one
doubling every 30 minutes. Either the era grows faster (4.2) or it sells small things (a x1.05 costs
2.1 minutes there).

Two more consequences:

- **A fast era earns little.** At 3.5 OOM an hour a whole era earns 7.4 minutes of its closing income.
  A 4-minute gate is 54% of it. That is why gate waits must be `9/k`, not a constant 4.
- `wait` can be derived. A node with a `lift` and a `minute` needs no hand-typed wait.

### 5.2 The budget of an era [model]

Planned spend should match what a buyer earns in every era (in the fitted model that is 97-128% of the
plan's nominal earnings; see 5.3 for why it is over 100%). Shares of what each era spends, in the
fitted model:

| Era | Gate | Opening and inaugurating places | Robots | Sucursales | Ranks and engine |
|---|---|---|---|---|---|
| palermo | 31% | 16% | 9% | | 42% |
| agencia | 32% | 36% | 19% | | 11% |
| nordelta | 31% | 37% | 20% | | 11% |
| robots | 30% | 14% | 7% | 1% | 48% |
| globos | 31% | 19% | 11% | 5% | 34% |
| drones | 38% | 1% | 1% | 11% | 48% |
| franquicia | 37% | 30% | 16% | 8% | 8% |
| clones | 34% | 10% | 5% | 13% | 38% |
| espacio | 27% | 2% | 1% | | 70% |

Typical prices in minutes of total planned income at the moment they are planned [model]: open a place
1.0-2.7; inaugurate it 1.2-4.0; a robot 0.15-0.43; a x1.25 rank 1.2-1.6 on average in fast eras and 1.8-2.4
in slow ones (single ranks up to 2.9).

### 5.3 Does a buyer follow it? [model]

The model's buyer uses the real bot's late-game rule, `1 / (time to afford + payback)`, and its
impulse rule (`sim/bot.ts:565`, `575-591`).

| | Agencia | Nordelta | Robots | Globos | Drones | Franquicia | Clones | Espacio | Mars |
|---|---|---|---|---|---|---|---|---|---|
| Plan | 75 | 120 | 160 | 220 | 255 | 300 | 355 | 410 | 477-480 |
| Natural prices, no fitting | 67.7 | 102.2 | 132.0 | 176.1 | 202.6 | 242.8 | 294.4 | 338.8 | 407.5 |
| After a per-era fit | 75.0 | 120.0 | 160.0 | 220.0 | 255.0 | 300.3 | 354.4 | 411.8 | 481.2 |
| Today's game, real bot | 71.5 | 122.7 | 157.0 | 207.6 | 248.0 | 302.7 | 355.1 | 402.2 | 479.3 |

- Unfitted, the buyer runs about 17% fast. It out-earns the plan's nominal path because it staffs a
  place in two minutes instead of six, earns more by hand than the average the plan assumes, and buys
  in order of return rather than in order of minute.
- The fit multiplies what each era sells by 0.94-1.49 (so rho ends at 0.67-0.83). It is the loop the
  user does by eye with `bun run pace`, automated: 30 runs, 9 seconds.
- Fitted, income stays within -5 and +8 minutes of the curve up to minute 285. It lags 8-15 minutes
  between 300 and 330 (the single-place Drones era) and about 10 minutes in Espacio, while the gates
  still land on time.

Two warnings the model gave, both true of today's game as well:

1. **Falling behind does not correct itself.** Prices follow the plan's clock, so a player who is
   late pays more minutes for everything. With a buyer that postpones gates the same prices end 25
   minutes late by Espacio.
2. **Being ahead does not either**; it compounds.

Cheap insurance [proposed]: pay the pioneer pack on `max(actual ceiling, planned ceiling)` of the place
(section 6). A late player earns relatively more in the next place and catches up; a player who is
ahead gets nothing extra.

---

## 6. Pioneer economics

### 6.1 The rule [proposed]

```
pay of a full pack in a place you are opening
    = pioneerSeconds x ceiling(place) / 60 x (1 - cobertura) x (2 if the local thing, else 1)
pioneerSeconds = 6
ceiling(place) = max(actual, planned at the place's minute)      // the catch-up floor
```

Each dog gets its share of the pack, as today. Outside a place you are opening, a hand walk pays the
normal walk. `handFloor` goes away.

Differences from today's "at least 15 s of total automatic income":

| | Today | Proposed |
|---|---|---|
| Tied to | Total automatic income | The ceiling of the place being opened |
| In the old unit, per pack | 15 s, always | 4 s plain, 8 s with the local thing (a 40% place is worth 0.67 of everything else) |
| Fades | Not while you pioneer (live, on total income); frozen in dollars afterwards (`handFloor`) | With the gauge: zero when robots serve the place |
| Bigger places | Same | Pay more: Argentina and Brasil (50%) pay 6 and 12 s |
| Hands' share of income while you pioneer | 45% (measured 43-59%) | 28% in a 40% place, 36% in a 50% place, falling to 0 |
| Hands' share of the whole run | about 50% from minute 32 to 400 | about 9% (1-24% by era) [model] |

Arithmetic: 3.3 packs a minute x 6 s x 1.7 (most packs do the local thing) = 0.57 ceilings a minute.
The place's ceiling is 0.67 of the rest of the empire, so hands add +38% of income, which is 28% of
the total.

### 6.2 Why it is the best use of time for 5-15 minutes, then stops

Timeline of a place, with model minutes:

| Step | Minutes | What you earn by hand |
|---|---|---|
| Open it from the map, travel | 0.5 | |
| Pioneer walks until the goal (about 3 minutes of walks, 60-120 with the local thing) | 3.5 | +38% of income; the place has no other income yet |
| **Capability earned** | | The reason you came |
| Keep walking until you can inaugurate | 0-8 | Same +38% |
| Inaugurate; the first robot is included | | Falls as the gauge rises |
| Robots 2 to 4: gauge at 75% | 1-3 | A quarter of the pay |
| Leave: the celu has the place now | | Under 10% of income |

[model] Time on site per place: 3.9 to 12.1 minutes, median 6. In total 153 of 435 minutes (35%); by
hour from the second: 27, 26, 19, 12, 30, 20, 14 minutes. With the cheaper opening and dearer
inauguration of section 8 it is 6.2 to 18.7 minutes per place, median 10, and 236 minutes in total:
the split of a place's price is the knob that sets how long you stay.

- It is the best use of your hands because nothing else pays: old places are served, so a hand walk
  there is worth one robot walk.
- It gives way by itself because your own robots take the demand you were serving.
- The goal should count the place's local thing, not plain walks, so that the three minutes are the
  new rule and not the old loop. The capability thread owns the goals.
- Inaugurating needs the goal, in person. After the goal, everything is remote.

---

## 7. Prestige (Jubilarse)

### 7.1 Power 1/2 or 1/3: neither [code, static]

`bones = floor(6 x (earned / 5e11)^power)` and each bone is +10% income forever
(`config/empire.ts:70-78`, `sim/empire.ts:69-77`; the power is `progression.ts:68`). The bone
multiplier is inside `priceMul` (`sim/clients.ts:164`), so it speeds up everything. [model] With every
price unchanged, a run with multiplier B lasts about `511 / B + 20` minutes.

| Retire after earning | Minute | Power 1/3 | Next run | Power 1/2 | Next run |
|---|---|---|---|---|---|
| $1e15 | ~240 | 75 bones, x8.5 | ~80 min | 268 bones, x27.8 | ~38 min |
| $3e18 | ~300 | 1,090 bones, x110 | ~25 min | 14,696 bones, x1,471 | ~20 min |
| $4.7e24 (Mars) | 479 | 126,627 bones, x12,664 | ~20 min | 18,395,651 bones, x1,839,566 | ~20 min |

- With either power the second run is a formality of 20-80 minutes, limited only by walking.
- Both make *not finishing* the right play: retire at minute 240 and you reach Mars 80 minutes later,
  in 5 h 20 instead of 8 h.
- A power law fits games whose numbers never end. Paseador ends at Mars, 22 OOM away. Its prestige
  must be modest and bounded.

If one of the two has to stay: 1/3, and move `scale` from 5e11 to about 1e23 so that only the last two
OOM count (a full run then gives 22 bones). But that makes early retirement worthless, which the log
law below does better.

### 7.2 Recommended law [proposed]

```
bones(run) = floor(log10(earned / 2e10)) + (6 if the run ended on Mars)      // +10% each, as today
```

One bone per order of magnitude above the Robots era, plus the trip. A full run gives 14 + 6 = 20.

| Run | Starts with | Lasts about | Earns |
|---|---|---|---|
| 1 | 0 bones, x1 | 8.0 h | 20 |
| 2 | 20 bones, x3 | 3.2 h | 20 |
| 3 | 40 bones, x5 | 2.0 h | 20 |
| 4 | 60 bones, x7 | 1.6 h | 20 |
| 5 | 80 bones, x9 | 1.3 h | 20 |
| 6 | 100 bones, x11 | 1.1 h | 20 |

- Target lengths: run 2 a long evening (3-3.5 h), run 3 two hours, then towards one hour.
- Early retirement is a consolation, not an exploit: 5 bones at $1e15, 8 at $3e18, 11 at $1e21, 20 on
  Mars. The last 70 minutes are the best-paid of the run.
- [model] From minute 45 to Mars, playing every place from the computer: 246 minutes at x2, 169 at
  x3, 130 at x4, 107 at x5, 72 at x8, 52 at x12. Pioneering all 21 places by hand again: 211, 148,
  120, 103, 88, 82. The 3.5-minute goals put a floor of about 80 minutes under a hand-played run.
- The first 45 minutes I assume scale as `45 / B + 8`; they are walk-gated (`config/economy.ts:33`).
  This part is an assumption, not a model result.

### 7.3 What carries over [proposed]

| Carries over | Does not |
|---|---|
| **The device.** The celu from minute 0; the compu from the first inauguration. | Money, robots, ranks, engine levels, Sucursales |
| **Places you pioneered are "conocidos".** You open and inaugurate them from the computer, with the standard route and your recorded routes. You still pay for them. | **Capabilities.** They are the structure of the run: a known place gives its capability back when you inaugurate it. Keys still gate eras. |
| Recorded routes, album, dogs, cosmetics | The pioneer goal of known places (skipped) |
| Bones | |

So run 2 is a different game: the first run was eight hours of opening places by hand, the second is
three hours of running the same empire from the desk, and the hands go only where the first run did
not reach. A player who retired early still has places to pioneer.

For players who like the walking [proposed, optional]: pioneering a known place by hand again earns a
**star** for it: +1 to the cap of that capability's rank track, in that run and later ones. Never
required; one star per place.

The run ends on Mars. Do not allow idling after the trip to farm bones.

---

## 8. No walls: a purchase or a decision every 3-5 minutes

**Rules that can be checked without playing** [proposed]:

1. **Size limit.** No single purchase costs more than 3 minutes of income at its planned minute.
   Exceptions: gates (rule 2) and inaugurations (up to 4-5 minutes; you are pioneering while you
   save). From 5.1: the biggest lift allowed is `10^(k x 3 / (60 x rho))`: x1.75 at k = 3.4, x1.34
   at 1.8, x1.30 at 1.6, x1.48 at 2.4. In slow eras sell small ranks (x1.12), not x2 levels. Measure
   the minutes against `plannedIncome` (the sawtooth of 4.5), not the smooth curve: just before a new
   place the plan sits at 0.56-0.65 of the curve, so 3 curve-minutes are up to 5 real ones.
2. **Gates are megaprojects.** A gate is `9/k` minutes of income (2.6 to 5.6), paid in three parts.
   The trip to Mars too.
3. **Budget identity.** Planned spend of an era close to what a buyer earns in it. [model] In the two
   fitted runs below that is 97-128% and 109-144% of the plan's nominal earnings (a buyer out-earns
   the nominal path, 5.3). So the report shows the ratio per era and flags an era far from its
   neighbours; a fixed band would be false precision.
4. **Supply.** At least one planned purchase per 2 minutes in every 10-minute window.
5. **A local lane that is always affordable.** Robots cost 0.15-0.43 minutes. While you save for a
   gate there is a robot or a sweep to buy.
6. **Per-level pricing from the curve.** A line's level n is priced at its own planned minute. Today a
   line has one price and a `growth`; Clonación's ten levels spanned 3.6 OOM of price (5.4 since
   23:19) in an era that grows 0.55 (`progression.ts:229-307`), which is the measured wall.

[model] Result with these rules:

| Era | Purchases | One every | Longest gap |
|---|---|---|---|
| palermo | 34 in 30 min | 0.9 min | 3.3 min |
| agencia | 46 in 45 | 1.0 | 3.4 |
| nordelta | 49 in 40 | 0.8 | 4.7 |
| robots | 76 in 60 | 0.8 | 3.9 |
| globos | 52 in 35 | 0.7 | 3.7 |
| drones | 48 in 45 | 0.9 | 4.6 |
| franquicia | 45 in 54 | 1.2 | 5.2 |
| clones | 76 in 57 | 0.8 | 5.3 |
| espacio | 53 in 69 | 1.3 | 5.7 |

479 purchases: 264 robots, 42 sky circuits, 92 ranks, 41 for places, 24 gate parts, 13 Sucursales, 3
Mars parts. Median gap 0.25 minutes, 90th percentile 2.5, longest 5.7. Without counting robots in
places older than the last two: 422 purchases, the same gaps. Today: 462 purchases, median 0.3, but
14 gaps of 5 minutes or more, up to 18.4 [measured, `pace/pace.json`].

**Where the waits are.** 29 gaps are longer than 3 minutes: 19 are saving to open the next place, 3
saving to inaugurate one, 3 are the parts of the Espacio gate, 3 a rank and 1 a robot. Three of them
pass 5 minutes: before Perú (5.2), Guayanas (5.3) and the Moon (5.7). So the run behind these tables
breaks the 5-minute rule three times, all after minute 300 and for one reason: prices are minutes of
the *smooth* curve, the plan sits at 0.56-0.65 of it just before a new place (4.5), and every older
place is already full. A 2.7-minute opening is then 4 to 6 real minutes with nothing to buy.

**The fix that was tested: open cheap, inaugurate dear.** A place's price is split between opening
it, inaugurating it and its robots. The tables use 25 / 40 / 35. With 10 / 50 / 40 the wait moves
from the map to the place, where you are pioneering while you save:

| [model] | 25 / 40 / 35 (the tables of this document) | 10 / 50 / 40 |
|---|---|---|
| Opening a place, minutes of planned income | 1.0-2.7 | 0.4-1.1 |
| Inaugurating it | 1.2-4.0 | 2.0-5.4 |
| One robot | 0.15-0.43 | 0.16-0.53 |
| Longest gap between purchases | 5.7 min | 4.5 min |
| Gaps over 3 minutes, and of 5 or more | 29, 3 | 27, 0 |
| What those gaps wait for | 19 openings, 3 inaugurations | 7 openings, 12 inaugurations |
| Gates against the plan; Mars | within 1.8 min; 481.2 | within 1.0 min; 478.6 |
| Income against the curve | 15 min behind to 8 ahead | 12 behind to 6.5 ahead |
| Minutes on site | 153 of 435 (35%) | 236 of 434 (54%) |
| On site per place | 3.9-12.1, median 6 | 6.2-18.7, median 10 |
| Hands, share of an era's money | 1-24% | 2-29% |

The price of the second column: Perú, Colombia and Marte take 16-19 minutes on site, over the 5-15
target, and the player is on the map for half of the run instead of a third. The split is three
numbers in `progression.ts`. I would start from 10 / 50 / 40 and bring Perú forward (4.4), because a
wait spent pioneering is play and a wait spent looking at a price is not.

Caveat on the fit [model]: it is fragile. Of seven splits tried it converged for these two. With
20 / 30 / 50, 15 / 45 / 40, 15 / 35 / 50, 12 / 48 / 40 and 20 / 45 / 35 the gates drifted 10-32
minutes and Mars landed between 436 and 490. The cadence did not move: in all seven runs 479-480
purchases, median gap 0.25-0.35, 90th percentile 2.05-2.5, longest 4.35-5.7.

**The end of Clones is thin.** In both fitted runs the 12 minutes before Espacio (about 400 to 412)
hold nothing but the three parts of the gate, 4.1 minutes apart. It passes the rule only because the
gate is paid in parts. The plan needs supply there: its two Sucursales (planned at 398 and 405) were
bought at 392 and 414 by the model's buyer, so add a rank track that opens with Guayanas, or a place.

**Purchases come in bursts.** Each inauguration is followed by about 15 purchases in two minutes (the
place's robots, its capability circuits and its sky circuits), then a quiet stretch until the next
place. "One every 0.7-1.3 minutes" is an average over both; the gap rows are the honest reading.

**What fills a wait** (decisions, not purchases, so they are not in the numbers above):

- Which place gets the next robot (the "rinde" column).
- Sucursal or rank: both are on the table when a country reaches 75%.
- Which rank track, when two capabilities have room.
- The compu thread's pedidos and events fill exactly this slot.

**Late-game sinks** [proposed]: rank tracks keep rising with each inaugurated place; 13 Sucursales, most
of them after minute 235; sky circuits per place; the Mars trip in parts; and for Clones, growth as
*waves*: a Clonación level adds dogs to every home (every gauge drops), robots re-saturate. The same
x2, seen twice. The sinks that entered the tree tonight (1.7) are of these same kinds: Clonar razas is
a rank track, Firulaisear is a Sucursal, the crater bases are places. Price them with 5.1 and they
fit; priced by hand in an era that grows 0.6 OOM an hour they are walls or a runaway.

---

## 9. Air units (another thread's decision)

Today air units are a separate income line with their own curve; in `pace/pace.json` they are 40-60% of
income from minute 250 to 400 and over 100% of the plan at minute 300.

Proposal, to be agreed with the air thread: **air units are sky circuits of the places**. The Globos
gate adds a circuit worth +0.8 of a place's standard demand to every place on Earth, Drones another
+0.4. A balloon or a drone is the "robot" of that circuit, bought per place or as fleet levels that
cover places in order.

- Air becomes bounded by construction: 25% of income after Globos, 33% after Drones, about 30% until
  Espacio, then under 10% because Luna and Marte have no sky.
- It appears in the same gauge ("Suelo 8/8, Cielo 1/2"), so la compu needs no separate economy.
- If the air thread keeps its own units, the minimum this design needs from it is a **planned air
  share per era** in `progression.ts`, so that place values can be derived around it.

---

## 10. Additions to the pace report

So that the user can adjust by eye:

| # | Chart or table | What it shows | Why |
|---|---|---|---|
| 1 | **Income stack by place** (stacked area, plan and bot) | Hands, older places, previous three, newest, sky | The answer to "does growth need expansion" |
| 2 | **Saturation lines** | One line per place, 0-100%, with ticks where a capability lowered it | Shows rise-then-level and the sweeps |
| 3 | **Capability and rank timeline** | A lane per capability: earned, ranks bought, cap raised | Shows whether ranks wait for places |
| 4 | **Lead or lag in minutes** | The plan minute whose income the bot has, minus the clock | A ratio is misleading: 10 minutes ahead in a fast era reads as x7.5 |
| 5 | **The planned sawtooth** | `plannedIncome(minute)` next to the smooth CURVE | The bot should follow the saw, not the line |
| 6 | **Budget identity** | Per era and per 10 minutes: planned earnings vs planned spend by kind | Finds walls and runaways before any run |
| 7 | **Natural price check** | Per node: its wait vs `60 log10(lift) / k`; flag over 3 minutes | The anti-wall rule |
| 8 | **Supply** | Planned purchases per 10 minutes | Finds empty stretches such as 276-318 |
| 9 | **Hands** | Share of income and minutes on site per place | Pioneer rule tuning |
| 10 | **Implied share** | Each place's share of income when it matures; warn outside 30-55% | Catches a place that moves no needle |
| 11 | **Coverage check** | Formula coverage vs the sim's measured `atendida`, per place | Keeps the fast bot honest |
| 12 | **Prestige** | `pace --runs 3`: length of runs 2 and 3 with the bones earned | Section 7 |

And two changes to the tool:

- **Compute automatic income, do not simulate it.** With coverage as a formula a full run takes under
  a second.
- Then **`pace --fit`** is possible: nudge one number per era until the gates land. The user reviews
  nine numbers instead of hunting through waits.

---

## 11. What this needs from the other threads, and risks

- **Compu.** The gauge here is their `atendida` meter. Their "scarce robots on a x1.75 ladder"
  (05-compu.md, 6.1) conflicts with local flat prices; I recommend local (1.4). Their lever "el barrio
  rinde si lo atendés" (6.7) is unnecessary once `inaugMul` is gone. Transfers and especialidades work
  unchanged on top of coverage.
- **Capabilities.** Needs each capability to be one of four kinds with a size, and the key chain of
  4.3. Circuit capabilities need a visible client segment (park regulars, towers, offices).
- **Ideas (06).** "Perros por hogar" is a fiction for W and for the Clones waves; "Lo aprendido" is
  the handbook of 7.3.
- **Air.** Section 9.
- **Late game, in flight.** Another session is reworking Clones and Espacio in the checkout tonight
  (1.7). Section 1 predates it. When it settles, rerun `eco_static.ts` (seconds) and the bot probe
  (15-20 minutes) and refresh 1.1, 1.3 and 1.5.
- **Risk: the model is not the game.** It has no map and no walkers, and its buyer is one heuristic.
  The unfitted run is 17% fast, a different buyer is 25 minutes late, and the per-era fit converged
  for two of seven price splits (section 8). The numbers that should survive are structural: shares,
  the natural price, the pioneer arithmetic, the bone law, and the cadence (stable in every run).
- **Risk: one place per era is too few.** Drones has only Brasil. Any era with a single place leans
  on ranks and on Sucursales.
- **Risk: sweeps become chores.** A circuit capability is up to 22 purchases. The bulk action must
  exist from the first circuit (Parques, minute 54) or the design recreates the problem it solves.
- **Open**: per-walk pay or abono flow (2.2); N* per place (2.2); `share` 0.40 or 0.50 (section 3);
  Marca (2.3).

---

## Appendix. Scripts and how to rerun

All in `scratchpad\core\tmp\`,
run from the repository directory with `bun <path>`. None writes into the repository.

| Script | What it does |
|---|---|
| `eco_clients.ts` | Doors per place from the real `WORLD` (1,759 in 23 places) |
| `eco_botprobe.ts`, `eco_probe_report.ts` | Runs the real bot once and reports hand and automatic earnings (sections 1.2-1.4). Output in `botprobe.jsonl` |
| `eco_static.ts` | Today's multiplier stack, budget and bone tables (1.1, 7.1) |
| `eco_plan3.ts` | The proposed plan: curve, places, capabilities, derived values, OOM budget (section 4) |
| `eco_model3.ts` | The model buyer. `nofit` for raw natural prices; `rounds=30` for the fit; `prestige` for runs with bones. Environment: `GATEGAIN` (how much the buyer wants gates, default 0.3; the tables here use 1), `SCITY`, `SINFRA`, `SSTAFF` (split of a place's price) |
| `eco_tables.ts` | The tables of sections 2.2, 4.3, 4.5, 5.1 and 7 |

Model settings behind the tables: 8 circuits per place; place price split 25% open, 40% inaugurate,
35% robots; ranks of x1.25; gates in three parts at `9/k` minutes; pioneer 6 s; goal 3 minutes; 40 hand
walks a minute in packs of 12; boca en boca 0.3 to 1 in 5 minutes; start at minute 45 with the plan's
state. Output of the fitted run: `out_g1.txt` in the same folder. The variant of section 8
(`GATEGAIN=1 SCITY=0.10 SINFRA=0.50 SSTAFF=0.40`, `rounds=30`): `out_s_0.10_0.50_0.40.txt`. The five
splits whose fit did not converge: `out_split.txt` (20 / 30 / 50), `out_s_0.15_0.45_0.40.txt` and
`out_s_0.15_0.45_0.40_r60.txt`, `out_s_0.15_0.35_0.50.txt`, `out_s_0.12_0.48_0.40_r30.txt`,
`out_s_0.20_0.45_0.35_r30.txt`. The buyer that postpones gates (`GATEGAIN=0.6`): `out_g0.6.txt`.
`eco_chk.ts` lists when each Sucursal was bought and what was bought around the Espacio gate.
