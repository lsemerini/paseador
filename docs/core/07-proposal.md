# 07 · Paseador: the core proposal

**Pies para la frontera, compu para el imperio.** Feet for the frontier, a computer for the empire.

This is the synthesis of reports 01 to 06 and of the checkout as it stood on 16 December 2026 at 01:13
(`src/config/progression.ts` saved 00:26; `pace/pace.json` from the full run of 00:41, seed 1, Mars at
470.3). The checkout is being edited while this is written: line numbers were re-checked at 01:13, the
cited files had not changed by 02:09, and every line number comes with a function name.

| Label | Means |
|---|---|
| [measured] | A pace run or a specialist's probe. The baseline is the 00:41 run unless it says 01 (the 20:02 run). |
| [code] | Read in the checkout. |
| [static] | Arithmetic on the config. Not simulated. |
| [proposed] | A starting value. Nothing here was simulated by me; every new number is to be fitted with `bun run pace`. |

Chart data for sections 5, 7 and 8 is in `07-chartdata.json`, generated from the same source as the tables
marked "generated".

**Reviewed on 16 December at about 03:30.** An adversarial review (`08-critique.md`) found four blockers and
nine majors; their fixes are applied in this text and in the JSON, and listed in "Review changes" at the
end. The generator of the tables and the JSON is now `scratchpad\critic\gen.mjs`. `scratchpad\mmcheck\gen.mjs`
is the version from before the review: running it would undo the review in every generated table.

---

## 1. The pitch

About every twenty minutes the map offers one new place. You buy it from the map and go there on foot,
because it has one thing no other place has: a tram to ride, a canil, a green wave to catch. Doing that
thing with dogs on the leash for about three minutes earns the place's **capability**, which the whole
company keeps and which a later gate asks for by name. Then you inaugurate, and the place moves into
your device: hiring, routes, orders and parties are handled from a phone that grows into a computer, an
office, a control room and mission control. Money follows demand: each place has a ceiling and one bar,
robots fill the bar, and a full place stops growing, so the next dollar is always at the frontier or in a
capability that reopens every bar a little. You never go back to a place to repeat something. You go
back because something there is new to you (its first fiesta, a route of your own). That visit is
optional, and whatever repeats pays in full from the desk. Eight hours later the last walk is on Mars,
with one dog of every breed you met.

---

## 2. The diagnosis, in six bullets

1. **No gate needs a place.** 0 of 12 gates check anything but money (`canAdvance`, `sim/world.ts:724`
   [code]). A bot that squats in un-inaugurated Paraguay reaches Drones, Franquicia, Clones and Espacio
   5.7, 23.9, 45.8 and 61.6 minutes early with 13 places instead of 20 [measured, 01].
2. **Every place is the same lever.** A place is a pay step (×1.13 to ×2.86) plus a global multiplier
   (×1.15 to ×3); combined median ×2.0. The global ones multiply to ×37,118, which is 4.57 of the run's
   23 orders of magnitude, and they are paid whether or not anyone works there: Recoleta, Belgrano,
   Tigre, Ecuador and the Guayanas got 0 hires in the 00:41 run and kept their multipliers [measured].
3. **Hands are the economy for six hours.** From minute 25 to 420, 40 to 55% of income is pioneer pay or
   its frozen floor: 16,500 hand walks against 792,706 automated ones. Between 240 and 390 staff and
   robots earn 4.2%, air units 50.5%, hands 45.3% [measured, 01].
4. **Delegating is a chore for a person and free for the bot.** Each of 81 hires needs you there and a
   loop recorded by hand. The bot made 48 of them remotely with instant routes, which for a person is 35
   extra round trips and 45 to 75 minutes of repetition [measured, 01].
5. **From minute 180 there is little to buy, and after 290 there are walls.** Without air units the bot
   buys 27, 18 and 16 things in hours 4, 5 and 6. Tarifa is at 50 of 50 by minute 220 and Galpón at 8 of 8
   by 300. Eleven of the twelve walls come after minute 290 (83.7 of 89.0 minutes): 14.2 minutes before
   the Clones gate, 10.8 before Espacio. The last sprint then overshoots the plan ×14 [measured].
6. **Three things stop a person outright.** The world map is the only screen that buys a place
   (`WorldMap.ts:360`) and cannot be opened in a fresh run (`HudScene.onTravel`, `:702-708`). The staff
   panel loses its hire button at about 14 employees (`panels.ts:144-189`). And one full run pays about
   266,000 golden bones at power 1/3, so a second run would last minutes (02 measured Mars in 3.8 minutes
   with 126,851 bones, and in 53 with only 300) [code, measured].

---

## 3. Rules of the design

1. **You never go to a place to do something you already did there.** (05's golden rule.) A trip has a
   reason you can say aloud: it is new, something is happening, I can make it better.
2. **Every place has one thing only it has, and gives one capability the company keeps.** Every
   capability is asked for later, by name.
3. **A place is worth its own demand.** It fills and then it stops. Growth comes from the next place or
   from a capability that changes all of them.
4. **Presence is required once per place and optional ever after.** An optional visit pays extra only
   the first time (a place's first fiesta, a first answer in person, a route of your own). Nothing that
   repeats pays more in person than from the desk.
5. **Nothing accrues, nothing decays, ignoring a message costs nothing.**
6. **One of each:** one bar, one inbox, one fiesta, one copy of you, one ladder of branches.
7. **One file sets the pace.** Every new thing is a node in `progression.ts` with a minute and a wait,
   and every milestone is checked with `bun run pace`.

---

## 4. Core systems

### 4.1 Demand and coverage

| | |
|---|---|
| You see | One line per place, the same on the HUD, the celu and the planilla: `PALERMO · 2 estrellas · Demanda atendida 78% · circuitos 5/6 · $136K de $175K/min · Próximo robot $40K (+$14K/min, se paga en 3 min)`. Green is served, amber is demand with no robot, grey is homes that have not heard of you yet. The "de $175K" is what the place earns now divided by its `atendida` (136 / 0.78). |
| You do | Buy robots for a place until its circuits are full. From the Coordinador a policy does it for you. |
| Rule | A place earns `ceiling × atendida`. The ceiling is its own demand (its doors at its pay) times the company's capabilities. `atendida` is 05's meter: over the last 60 s, the share of time the dogs on its standard circuits were not left waiting. |
| Circuits | `N* = clamp(round(doors / 25), 6, 12)`: 6 everywhere, Colombia 7, Brasil 10, Argentina 12 (04 §2.2), and never more than the place has blocks to walk (5 in La Boca and Belgrano on today's map). 4 until the Coordinador. A hire takes the best free standard circuit by itself. Each circuit capability (4.2) adds one more to buy in every place. On the Moon each crater base adds 2, as in `craters.ts` today. A megawatt (Paraguay) puts a second robot on a circuit. Robots never move between places. |
| Two marks | **Cubierto**: half the circuits staffed, rounded up. **Completo**: all of them; a stamp that is never taken away (a new capability circuit shows as "+1"). Both are counts, so both can always be reached with money from the desk. |
| Robot price | Flat per place: `nice(0.38 × infraCost(area) / N*)`, about 0.2 minutes of income on the day of the inauguration. Villa's first four keep today's ×1.75 ladder, counted over Villa's own robots; its fifth and sixth cost what Caballito's do. No global ladder. |
| Hands | By hand a full pack pays 6 s of what the place still lacks: `6/60 × placeCeiling × (1 − atendida)`, double if the dogs did the local thing. While you are opening a place, its ceiling is its planned share of what the ground earns elsewhere. At the inauguration that ceiling is frozen in dollars, so by hand an old place is never worth more than it was on its day, staffed or not. Villa pays the normal walk. This one rule replaces `pioneerFloor` and `handFloor` (`sim/local.ts:245`, `:348`). |
| Numbers | Planned coverage with 1 to 6 robots: 31, 56, 75, 89, 97, 100% [04 §2.2]. Payback of each on the day of the inauguration: about 2, 2.7, 3.5, 5, 8 and 22 minutes [static: a robot at 0.22 minutes of company income, the place at 40% of ground income]. Palermo: six robots on block loops put 28 of 37 doors on a line and attend those 85% of the time [measured, 05]. Target: newest place 40 to 50% of ground income when mature, the three before it 35 to 45%, everything older under 10% [04]. Hands: 28% of income while you pioneer a 40% place, falling to nothing as robots arrive [04 §6.1]. |
| Why it fixes it | A place cannot be milked for ever, because it fills, and cannot be ignored, because unstaffed it earns nothing and lifts nothing. Old places cost pennies to finish. Hands stop being half the income. |

### 4.2 Capabilities: four kinds

A capability is earned **at the pioneer goal, in person**: 80 dog-points in the new place (40 on the
Moon and on Mars; 12 at a crater base, which has two or three doors). A dog you deliver there by hand
is 1 point, 3 if it did the local thing: the place's rule tagged it (`setTag`, `sim/local.ts:321`;
any kind but La Biela's tip), or it was in your pack for a rule that sets no tag (Colombia's
ciclovía, a crater hop on the Moon, a storm sat out at a dome door on Mars). In Chile each adoption
is 3 points. For a person that is about 3 minutes of plain packs, or 1 to 2 doing the local
thing. The bot delivers 23 to 75 dogs a minute by place and 14 on the Moon [measured, 01], so plain
packs take it 1 to 3.5 minutes. Points are counted in dogs, not packs, so buying leashes never makes a
goal longer. Its effect starts at the goal. Gates and the next place check the **inauguration**
(`infra:<area>`), which is locked until the goal is done.

| Kind (on screen) | What it does | In the sim (M3) | Count | Which |
|---|---|---|---|---|
| **Llave** (key) | Opens a gate or a route, and lifts all pay a little | In a node's `requires`; `capabilityMul` ×1.2 to ×1.4 (INVERSORES gives a lump of money instead) | 9 | LA LÍNEA, LA POSTAL, HORA PICO, LANCHAS, INVERSORES, ALTURA, HUBS, EL DOBLE, PUERTO ESPACIAL |
| **Circuito** (circuit) | New named demand in every place. Every bar drops until that place buys it | One purchase per place at a robot's price (the canil, the plaque, the pier: it comes with its robot); that place's pay × (1 + w), w = 0.3 to 0.4 | 6 | CANILES, CLIENTELA PREMIUM, CONTRATOS, GIRAS, ADOPCIONES, PARARRAYOS |
| **Tarifa** (ticket) | More money per walk everywhere | `capabilityMul` ×1.5 | 2 | TRATO HUMANO, LINAJE |
| **Ritmo** (rate) | More walks per client | `capabilityMul` ×1.15 to ×2 until its rule exists | 4 | FESTEJOS, ENERGÍA, URBANISMO, PASEO LUNAR |

Until a capability's own rule is built (milestone M5) it is its flat number. The rule that replaces it
must average the same, within 25%. Villa's BOCA A BOCA is the base and Mars' COLONIA is the finale: 23
places, 21 capabilities.

Why it fixes it: a place is no longer "×2 like the last one". It is the only source of a rule, and a
gate, a device or another place asks for that rule by name (column "Required later by" in section 5).

### 4.3 Presence and remote

| Thing | First time | Every time after | From |
|---|---|---|---|
| Open a place | From the map, anywhere | — | The map icon (M0), then La Guía |
| Travel | Walk to the stop | "Ir" from anywhere | El celu |
| Pioneer goal | **In person**: 80 dog-points; the place's own move counts triple (4.2) | Never again. A known place skips it in later runs. From Clones, El Doble can do one for you in 6 minutes | — |
| Inaugurate | The button appears when the goal is done. Press it there (a ribbon and a gold figurita) or from anywhere | — | El celu |
| Hire | Villa's first three: in person, loop recorded by hand | Any inaugurated place, standard circuit, one key; then in bulk; then by policy | Celu, compu, Coordinador, Manual |
| Routes | — | A standard circuit by default. A ruta de autor is optional, in person, and kept for ever | La Guía |
| Capability circuits, branches, megawatts | — | From the planilla, in bulk | La compu, Sala de control |
| Fiestas, oportunidades | Optional: the first fiesta you attend in each place, and the first answer in person to each type of oportunidad, pay extra and give a figurita | Paid in full from the desk. In person there is only the show | Celu, oficina |
| The Lab's opening, the first launch, the last walk | In person, once a run | — | — |

Required trips in a run: about 25. One per place (22), one home to open the Lab, one to Kourou for the
first launch; the crater bases are on the Moon and the last walk starts where you already are. Today
the bot that hires only where it stands makes 26 trips, but a person makes 35 more to hire and records
81 loops by hand [measured, 01].

### 4.4 The device ladder

One object that grows. Each step is a node (`dev:<id>`) and takes its wait out of the same era's gate or
infrastructure ("split, don't add", 05 §3.2). After the rounding of prices, what is removed pays the
celu and mission control in full; each of the other five adds between 0.3 and 0.6 minutes of income
[static, on the file's curve].

<!--GEN:devices-->
| Step | Node | Minute | Wait | Price (today's curve; proposed) | Needs | From now on you can | Its wait comes out of |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **El celu** | `dev:celu` | 41 | 1.2 | $40k | LA LÍNEA (Caballito inaugurated) | Hire with a standard circuit in any inaugurated place. "Ir" from anywhere. GuauSap. The bar of every place. | Palermo gate 3 → 2 |
| **La Guía** | `dev:guia` | 58 | 1 | $300k | El celu; CANILES (Palermo inaugurated) | The map as the tree: named links and what every lock needs. The plano of circuits. Ruta de autor and its 60 s trial. | infra:palermo 4 → 3 |
| **La compu** | `dev:compu` | 78 | 2.5 | $8M | La Guía; Agencia | The planilla (every place on one sheet). "Contratar todo lo que alcance". Pedidos. El ahorro, a reserve nothing automatic spends. | Agencia gate 5 → 3 |
| **Coordinador (exists)** | `up:coordinador` | 85 | 3.5 | $15M; $20M | A first hire | A hiring policy per place ("hasta cubierto", "hasta completo"). Every circuit of a place, in place of "+2 slots". | its own node, as today |
| **La oficina** | `dev:oficina` | 128 | 2 | $100M; $200M | La compu; Nordelta | Especialidades for any place (Boutique first). Oportunidades with two answers. The fiesta calendar, three hosts ahead. | Nordelta gate 4 → 2.5; guardería 4 → 2.5 |
| **Sala de control** | `dev:sala` | 228 | 3 | $1.5e14 | La oficina; Globos | El tablero ("lo que más rinde ahora"). Forecasts: fiestas, mediodía. Débito automático. Pedidos accepted by rule. The sky layer. With batch B: storm forecasts, megawatts spread by rule. | Globos gate 4 → 2.5; infra:paraguay 5 → 3.5 |
| **El Manual** | `dev:manual` | 302 | 3 | $1e18 | Sala de control; Franquicia | FRANQUICIAR: a Completo place runs itself. A template applied to every new place. | Franquicia gate 4 → 2.5; infra:peru 5 → 3.5 |
| **Control de misión** | `dev:mision` | 413 | 3 | $1e20; $2.5e21 | El Manual; Espacio | The Cuenta regresiva a Marte: each item takes 5% off the trip, up to 30%. The Moon and Mars from the desk. With batch B: launch windows. | combustible 1.5 → 1; escotilla 2 → 1.5; propulsores 2 → 1; the trip 5 → 3 |
<!--/GEN:devices-->

05's Flota, Logística and Copiar y pegar are not steps: robots do not move (4.1), and the copy of you is
El Doble (4.8). Every routine goes the same way: by hand once, one key from the celu, in bulk from the
compu, a rule from the Coordinador or the Sala, gone with the Manual. Each step requires the one before
it. A device earns nothing by itself, so the bot is told to buy each one (M1, M4, M6); otherwise its
gates arrive early by the wait that was taken out of them.

### 4.5 Standard circuits and rutas de autor

| | Standard circuit (recorrido de manual) | Ruta de autor |
|---|---|---|
| Comes from | A new `sim/circuits.ts`: the bot's `blockLoop` and `blockRank` (`sim/bot.ts:39`, `:243`) moved into the sim. From M3, chains of blocks in every place where single loops leave doors off the line: 18 of the 23 on today's map (the generator is in M3) | You walk and record it with today's recorder (`startRecording`, `world.ts:897`) |
| When | On every hire, by itself, best free circuit first | Optional, once per place, during the pioneer visit or a later one |
| Needs | LA LÍNEA. Before it, the first three Villa hires are recorded by hand: that is the tutorial | La Guía (58) |
| Worth | The planned ceiling | A 60 s trial against the circuit it replaces; kept only if better. 1 star at par, 2 at +15%, 3 at +35%; capped at +25% of the place. A hand plan beat the standard one ×1.35 to ×1.61 in Palermo [measured, 05] |
| Reaches | Doors of blocks whose loop can be walked: 1,643 of 1,769 on today's map; 126 doors are on no loop [review probe, 16 Dec 02:55; 03 counted 110 on the 20:02 map] | Any door. After ALTURA (247), "ida y vuelta" standard lines along the vereda reach 71 of the 126 too |
| Lasts | The run | Through Jubilarse. El Doble replays it |

Why it fixes it: 81 recordings become 3, and recording stops being a chore and becomes the one optional
skill expression of each place.

### 4.6 GuauSap: one inbox for state, orders, opportunities and the fiesta

The neighbours' group chat. Senders are homes and breeds ("Casa del Mestizo", "PH del Caniche",
"Edificio del Golden, 4.º B"). In code it is `inbox`; the name needs a trademark check before shipping
(fallback: "El grupo del barrio"). Rewards are paid in seconds of **company income**: what robots and
air units earn per minute over the last 60 s (ground + sky). Hands and the rewards themselves are not
part of it.

| Tab | What arrives | How often | Pays | From |
|---|---|---|---|---|
| **Estado** | A fact with a one-key verb: "Recoleta: circuito Premium sin atender. [E] Contratar $X". "Lugar nuevo: Recoleta. [G] Ir a conocerlo" | At most one per place per 10 min | — | El celu (41) |
| **Pedidos** | "PH del Caniche: 12 paseos de Caniche en Recoleta antes de 4:00". A place, a breed or tier, a count, a deadline | A new offer every 4 to 6 min; 3 offered, 2 active | 20 to 40 s of company income; with batch B also an item (a megawatt, a carga). Failing costs nothing | La compu (78). From the Sala de control (228) an offer for a place that is Cubierto is accepted by itself |
| **Oportunidades** | One event, two answers. v1: Cliente VIP, Se busca, Hoy no hay colectivos, Carpinchos de visita (05 §8.2) | One per 8 to 12 min; never in the first 5 min of a new place | 18 s, the same from afar or in person. The first time you answer each type in person: double, and a figurita | La oficina (128) |
| **Fiesta** | The calendar: the host is announced 2 min ahead | Every 12 min, 3 min long. The host is the inaugurated place that has waited longest; one that never hosted goes first, oldest first. Every place then hosts at least once in a run (32 fiestas, 23 places), and from Perú on a new place hosts within 14 min of its inauguration (12 between fiestas plus the 2 of notice; 13 at most on the planned minutes) [static] | By itself: 105 s of company income × the host's atendida. The first fiesta you attend in each place: +45 s and its figurita. Later ones are there to watch. "Todo completo": +25% while every inaugurated place is Completo | FESTEJOS (Belgrano, 103) |

Limits (05 §6.8): three slips on screen, routine slips at most one per 90 s, a "No molestar" switch, and
the device never hides the world. Clocks are not messages: mediodía (every 180 s, from Microcentro) and
storms are strips on the HUD and ask for nothing. Real names for fiestas are text only (Año Nuevo Chino,
Festival de Tango, Domingo de ciclovía, Carnaval, Inti Raymi, Fiesta de la Nieve, Día del Animal), with
the art each place already has. These names need the same read by someone who knows each place as the
place facts of section 5: a living ceremony such as Inti Raymi is swapped for a civic date if it reads
as a costume.

A fiesta or an oportunidad never asks you to go back and repeat a place's move for money: that would
be the chore this design removes (rule 1). The first time is a new thing and pays extra; after that
the desk pays in full and a visit is only to watch.

Why it fixes it: the two-minute warning points at one old place and asks "is it ready?", which is the
only question an old place should ever ask, and the answer is a purchase from the desk.

### 4.7 Five stars per place

| Star | Earned by | Gives | Where |
|---|---|---|---|
| 1 Pionero | The pioneer goal | The capability. The place is "conocido" for ever | In person |
| 2 Inaugurado | Buying its infrastructure | Robots at 100%, the next place, the place on your device | Anywhere |
| 3 Completo | Every circuit staffed | The branch ladder (4.8); full fiesta payouts | Desk |
| 4 Las razas | Every breed of the place walked once | Its page of the album | Hands or robots |
| 5 Ruta de autor | A recorded route that beats the standard one | Up to +25% there; El Doble's income | In person, optional |

Every 10 stars earned for the first time ever are worth one golden bone at Jubilarse (115 stars: 11
bones in a lifetime).

### 4.8 The late game: one verb per era

| Era (minutes) | Verb | The new act | Bought (node ids) | In person | Built on |
|---|---|---|---|---|---|
| Franquicia (300–355) | FRANQUICIAR | A Completo place becomes a franchise: it hires for itself, leaves your list and pays regalías at every mediodía | `dev:manual`, `branch:<area>:2`, `part:clones:pabellon` (349), `part:clones:incubadora` (352) | Three goals: Perú, Ecuador, Colombia | `PLACE_CHAIN`, the mediodía clock |
| Clones (355–410) | CLONAR | The Lab clones breed by breed. El Doble pioneers for you. Every country can have "un clon por casa" | `up:clonacion`, the five `up:clon*` lines, the eleven `up:firu<País>`, `part:espacio:rampa` (398), `part:espacio:tanque` (404) | Open the Lab at home in Villa del Parque; two goals: Venezuela, Guayanas | The clone lines and country purchases already in the checkout |
| Espacio (410–450) | LANZAR | Launches from Kourou land packs on the Moon; crater bases widen it | `dev:mision`, `up:cohete`, `up:combustible`, `up:escotilla`, `up:propulsores`, `city:` and `infra:` of the craters | The first launch at Kourou; the Moon's goal; each base's goal | The rocket parts and the four crater bases already in the checkout |
| Marte (450–480) | MUDARSE | Mars is settled dome by dome, and the trip is the move | `infra:marte`, `up:domo` × 15, `up:marte` | Mars' goal; El último paseo | `svc('marte')` |

**One ladder of branches, three rungs, bought from the desk.** Each rung needs the place Completo and the
rung below.

| Rung | From | Effect | In the checkout today |
|---|---|---|---|
| I Sucursal | Countries from minute 200; barrios from URBANISMO (347), where blocks grow taller with art that exists | ×1.6 on that place's own pay | New (`branch:<area>:1`) |
| II Franquicia | 300, with El Manual | The place buys its own robots and every later capability circuit, and leaves your list. At each mediodía it pays 0.5 s of company income × its atendida (about +0.28% each) | New (`branch:<area>:2`) |
| III Un clon por casa | Clones (361–406), the eleven countries | ×2 on that country's own pay: every home's dog gets a clone of its own breed | `up:firu<País>` ("Clonar <País>" today), with a new description |

Rungs I and II exist for the 21 places on Earth: 42 purchases. Their prices are local, like a robot's:
0.4 and 0.1 of the place's own infrastructure, so a new country's Sucursal is a real purchase and an
old barrio's costs pennies (M6 has the nodes).

**One copy of you.** El Doble comes from Ecuador (330): it replays your ruta de autor in one place and
pays 1.5% of company income per star of that route. When the Lab opens it reaches level 2: sent to a
place you have opened, it completes that place's pioneer goal in 6 minutes, one place at a time. You
are faster (1 to 3 minutes), so going yourself is still worth it.

**One clone mechanic: the Lab.** One screen with three shelves. Razas: Clonación levels and the five
lines the checkout already has. Casas: rung III of the ladder above. Vos: El Doble's level 2. Lines need
LINAJE (registered breeds, Perú). The Mestizo line is shown as "Adopción masiva" and needs ADOPCIONES
(Chile): the house mestizo is not cloned. **Mars**: its 15 doors take hand walks from the day you land,
which is how its goal is done. Then the Cúpula at 450, then 15 domes (each puts one of those doors on
the robots' lines, with a breed you choose), then the trip. Control de misión's Cuenta regresiva lists six things
(the four crater bases and the rocket's two parts, Escotilla and Propulsores) and each takes 5% off the
trip. The trip starts **El último paseo**: a walk on Mars with no timer and no pay, one dog of every
breed you discovered joining one by one, ending at a dome door that says "Jubilarse" (06 C4).

### 4.9 Prestige

A log law in place of the power law, and a retirement that keeps what you learnt. Section 9.

---

## 5. Master table: 23 places

Generated. "Doors" and counts of canils, landmarks and towers are 01's and 03's measurements of the map.
Kinds: Llave (key), Circuito (circuit), Tarifa (ticket), Ritmo (rate). The v1 number is what the
capability is worth until its rule is built.

<!--GEN:places-->
| # | Place (doors · circuits) | Opens / inaug. | Era | Capability | Kind: v1 number | What it changes for the whole company | Required later by | In person, once (the pioneer goal) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | **Villa del Parque** (46 · 6) | 0 / — | paseador | **BOCA A BOCA** | Base: — | Word of mouth: each walk opens the next door. The rule every other place reuses. | Everything. The Lab opens here in Clones. | The hand-played opening (0–35): walk, add leashes, record the first three loops. |
| 1 | **Caballito** (38 · 6) | 35 / 40 | empleados | **LA LÍNEA** | Llave: ×1.2 | Every hire comes with a standard circuit (a fixed line with stops, like the tram), so hiring works from anywhere. | Palermo gate. El celu (41). | Ride the tram between paradas with dogs on the leash. |
| 2 | **Palermo** (37 · 6) | 45 / 55 | palermo | **CANILES** | Circuito: +0.3 demand | A canil in every plaza 9 tiles wide or more (73 today), in every place: dogs routed through it pay double. | La Guía (58). Guardería (105). | Run packs through the park canil. |
| 3 | **La Boca** (38 · 6) | 62 / 70 | palermo | **LA POSTAL** | Llave: ×1.25 | Landmarks (198 today) draw visitors: a pack that passes one is tipped (up to 6 walks a minute per landmark). | Agencia gate. Globos gate. | Walk Caminito end to end without a dog stalling at the tango. |
| 4 | **Recoleta** (26 · 6) | 80 / 88 | agencia | **CLIENTELA PREMIUM** | Circuito: +0.4 demand | The first especialidad, usable in any place: Boutique (skip the casas; PH and edificio doors pay ×1.5). | Nordelta gate. Contratos. | Portico, Evita, portico with the pack (the cemetery cats make the dogs pull). |
| 5 | **Belgrano** (39 · 6) | 95 / 103 | agencia | **FESTEJOS** | Ritmo: ×1.15 | Starts the fiesta calendar: every 12 min one inaugurated place celebrates for 3 min and pays the whole company. | Globos gate (balloons debut at fiestas). | Get packs blessed by the dragon on Arribeños. |
| 6 | **Microcentro** (17 · 6) | 110 / 116 | agencia | **HORA PICO** | Llave: ×1.3 | The company clock: every 180 s a 36 s mediodía; each block with shops or an edificio orders an express walk worth 5. | Nordelta gate. Contratos. Regalías. | Cross the 9 de Julio on the green wave without stopping. |
| 7 | **Puerto Madero** (27 · 6) | 125 / 132 | nordelta | **CONTRATOS** | Circuito: +0.4 demand | Towers of 5 floors or more (128 today) sign abonos, paid at each mediodía if their block's express order was taken. | Serie A card (Robots). | Cross the Puente de la Mujer with dogs before it swings open. |
| 8 | **Tigre** (33 · 6) | 140 / 146 | nordelta | **LANCHAS** | Llave: ×1.2 | Robots use piers: "cadena" circuits chain small blocks and islands. Opens the river places. | Uruguay, Paraguay, Guayanas. | Island walks by lancha. |
| 9 | **Nordelta** (14 · 6) | 150 / 155 | nordelta | **INVERSORES** | Llave: no number | Investor rounds: Semilla (a lump of 3 min of income, once) and the Serie A card that opens Robots. | Robots gate (Serie A). | Lap the lake with a pack (petting a carpincho counts as a checkpoint). |
| 10 | **Argentina** (292 · 12) | 165 / 175 | robots | **GIRAS** | Circuito: +0.3 demand | Links between two places: every 120 s a link pays 20 s of the smaller place's income (×1.5 if their landscapes differ). | Globos gate. Andes links (Chile, Bolivia). | Take dogs from one city of the country to another. |
| 11 | **Uruguay** (79 · 6) | 185 / 195 | robots | **TRATO HUMANO** | Tarifa: ×1.5 | Robots share a mate at the door: premium doors, postales and contracts pay more. | Franquicia gate (with Hubs). | Share a mate at each door before the dog comes out. |
| 12 | **Chile** (89 · 6) | 205 / 212 | robots | **ADOPCIONES** | Circuito: +0.3 demand | Refugio: homes adopt a second dog (the "perros por hogar" ladder, five levels). | The Lab's Mestizo line (Clones). | Let quiltros follow you and get them adopted at a door. |
| 13 | **Paraguay** (69 · 6) | 225 / 232 | globos | **ENERGÍA** | Ritmo: ×1.5 | Megawatts: a second robot on a circuit per MW (cap 1 MW per 20 doors). Supply: 1 per inaugurated place, 2 per Turbina level. | Drones gate. Brasil. | Stop for a tereré with the pack. |
| 14 | **Bolivia** (132 · 6) | 240 / 247 | globos | **ALTURA** | Llave: ×1.2 | Robots ride cable cars: "ida y vuelta" lines along the vereda reach doors no loop reaches (71 of the 126 on today's map; in the circuit generator from M3). Pressurised batteries. | Drones gate. Globos de altura. The Moon. | Ride the teleférico between stations with dogs. |
| 15 | **Brasil** (248 · 10) | 260 / 270 | drones | **HUBS (+ ORUGAS, 285)** | Llave: ×1.4 | Helipad stops collect a whole block and its facing sides; tracked robots work the beaches. | Franquicia gate. Despacho de drones. | Fill the pack at a tower door; walk dogs on the sand. |
| 16 | **Perú** (103 · 6) | 305 / 312 | franquicia | **LINAJE** | Tarifa: ×1.5 | Breed registry: a breed with enough walks is registered, pays more and can be cloned. | Pabellón (Clones gate). Every Lab line. | Glide down the Malecón to the beach; cross a Plaza de Armas. |
| 17 | **Ecuador** (92 · 6) | 320 / 330 | franquicia | **EL DOBLE** | Llave: ×1.2 | A recorded copy of you works one place (+1.5% of company income per star of its route). From Clones it can do a pioneer goal for you, in 6 minutes. | Incubadora (Clones gate). | Climb the escalinata to the mirador with a pack. |
| 18 | **Colombia** (165 · 7) | 340 / 347 | franquicia | **URBANISMO** | Ritmo: ×1.5 | Opens the Sucursal rung to the barrios (blocks grow taller); the ciclovía speeds robots. | Clones gate. Venezuela. | Run the pack down the ciclovía. |
| 19 | **Venezuela** (50 · 6) | 360 / 368 | clones | **PARARRAYOS** | Circuito: +0.4 demand | A storm clock (70/8/18 s): a rod per place turns each storm into cargas (megawatts or launch fuel). | Tanque (Espacio gate). Shelter on Mars. | Ride the cable car up the Ávila with dogs. |
| 20 | **Las Guayanas** (95 · 6) | 380 / 390 | clones | **PUERTO ESPACIAL** | Llave: ×1.2 | The launch pad at Kourou: a launch is a rocket, cargas and a pack from every connected place. | Rampa (Espacio gate). Every launch. | Cross the borders by ferry with a pack. |
| 21 | **La Luna** (15 · 6) | 410 / 416 | espacio | **PASEO LUNAR** | Ritmo: ×2 | Each launch lands a pack; four crater bases add two circuits each. | Mars (the Cúpula needs the Moon inaugurated). | Hop craters with a pack. |
| 22 | **Marte** (15 · 6) | rocket / 450 | espacio | **COLONIA** | Final: 15 domes | Mars is settled dome by dome: 15 purchases, each puts one door on the robots' lines with a breed you choose. | Viaje a Marte (needs the 15 domes). | Shelter the pack at a dome door through the dust storms. |
<!--/GEN:places-->

Notes.

- Minutes, order and stages are the checkout's (`PLACES`, `progression.ts:160-181`; `PLACE_CHAIN`,
  `stages.ts`). Nothing moves.
- Door counts are from the map of the 20:02 run. Barrios and countries were still being edited after
  00:54 (Belgrano, La Boca, Microcentro, Recoleta, the north of Argentina, Chile, Cartagena), so the
  number of circuits must be computed from the live map (`circuits.ts`), never copied from this table.
- Every in-person goal is the place's existing rule (`RULES`, `config/local.ts`; `goal()`,
  `sim/local.ts:1175`). No new art is needed for a goal. Plain packs count too (1 point a dog against 3),
  so no timed move can hold a place shut.
- "Required later by" mixes two things. The edges an implementer adds are only those of the table in
  10.4 (M2). The rest is how a later rule uses the capability and is text for the card: Contratos and
  Regalías, the Andes links, Paraguay and the Guayanas for LANCHAS, Brasil for ENERGÍA, the Moon for
  ALTURA, Venezuela for URBANISMO, the shelter on Mars for PARARRAYOS.
- In the JSON each place also has `goal` (dog-points) and `circuitProbe` (what the review measured on
  the map of 16 December: loops, lines, doors on a circuit). The circuits in the table are the
  formula's `N*`; La Boca and Belgrano have five shapes today, so five circuits
  (`circuitProbe.circuitsToday`). Villa's `share` is null: it has no ceiling rule (M3).
- Fiction is tied to infrastructure, landmarks and institutions, never to a trait of people: a tram, a
  cemetery portico, a dam (Itaipú for ENERGÍA), a cable car, helipads, a breed registry, a ciclovía,
  lightning over a lake (Catatumbo for PARARRAYOS), a spaceport (Kourou). Place facts are from memory
  and need a check by someone who knows each one before the text ships.

---

## 6. The tree

Thick arrows are requirements that can bind: a gate, a part or a device waits for that place's
inauguration. Thin arrows are the fixed order, also checked: each place needs the one before it
inaugurated, each gate opens the places after it, each device needs the one before it. Dotted arrows
are capabilities a gate or a purchase names but which the chain already guarantees.

```mermaid
flowchart TD
  subgraph A0["0–25 · Paseador y La cuadra · PASEAR, RECOMENDAR"]
    VIL["Villa del Parque<br/>BOCA A BOCA"]
  end
  subgraph A1["25–45 · Empleados · DELEGAR"]
    CAB["Caballito 35/40<br/>LA LÍNEA (llave)"]
    CELU(["El celu 41"])
  end
  G3{{"Puerta Palermo 45<br/>pide LA LÍNEA"}}
  subgraph A2["45–75 · Palermo · EXPANDIR"]
    PAL["Palermo 45/55<br/>CANILES (circuito)"]
    BOC["La Boca 62/70<br/>LA POSTAL (llave)"]
    GUIA(["La Guía 58"])
  end
  G4{{"Puerta Agencia 75<br/>pide LA POSTAL"}}
  subgraph A3["75–120 · Agencia · ADMINISTRAR"]
    REC["Recoleta 80/88<br/>CLIENTELA PREMIUM (circuito)"]
    BEL["Belgrano 95/103<br/>FESTEJOS (ritmo)"]
    MIC["Microcentro 110/116<br/>HORA PICO (llave)"]
    COMPU(["La compu 78"])
  end
  G5{{"Puerta Nordelta 120<br/>pide HORA PICO y PREMIUM"}}
  subgraph A4["120–160 · Nordelta · FIRMAR"]
    PMA["Puerto Madero 125/132<br/>CONTRATOS (circuito)"]
    TIG["Tigre 140/146<br/>LANCHAS (llave)"]
    NOR["Nordelta 150/155<br/>INVERSORES (llave)"]
    OFI(["La oficina 128"])
  end
  G6{{"Puerta Robots 160<br/>pide INVERSORES y CONTRATOS: Serie A"}}
  subgraph A5["160–220 · Robots · ROBOTIZAR"]
    ARG["Argentina 165/175<br/>GIRAS (circuito)"]
    URU["Uruguay 185/195<br/>TRATO HUMANO (tarifa)"]
    CHI["Chile 205/212<br/>ADOPCIONES (circuito)"]
  end
  G7{{"Puerta Globos 220<br/>pide GIRAS, FESTEJOS y LA POSTAL"}}
  subgraph A6["220–255 · Globos · CONECTAR"]
    PAR["Paraguay 225/232<br/>ENERGÍA (ritmo)"]
    BOL["Bolivia 240/247<br/>ALTURA (llave)"]
    SALA(["Sala de control 228"])
    GALT["Globos de altura<br/>(pedido al hilo del aire)"]
  end
  G8{{"Puerta Drones 255<br/>pide ALTURA y ENERGÍA"}}
  subgraph A7["255–300 · Drones · DESPACHAR"]
    BRA["Brasil 260/270<br/>HUBS (llave) + ORUGAS 285"]
    DDES["Despacho de drones<br/>(pedido al hilo del aire)"]
  end
  G9{{"Puerta Franquicia 300<br/>pide HUBS y TRATO HUMANO"}}
  subgraph A8["300–355 · Franquicia · FRANQUICIAR"]
    PER["Perú 305/312<br/>LINAJE (tarifa)"]
    ECU["Ecuador 320/330<br/>EL DOBLE (llave)"]
    COL["Colombia 340/347<br/>URBANISMO (ritmo)"]
    MAN(["El Manual 302"])
    PAB["Pabellón 349"]
    INC["Incubadora 352"]
  end
  G10{{"Puerta Clones 355<br/>Pabellón + Incubadora + URBANISMO"}}
  subgraph A9["355–410 · Clones · CLONAR"]
    VEN["Venezuela 360/368<br/>PARARRAYOS (circuito)"]
    GUI["Las Guayanas 380/390<br/>PUERTO ESPACIAL (llave)"]
    LAB["El Lab, en Villa del Parque<br/>5 líneas de clonación"]
    RAM["Rampa 398"]
    TAN["Tanque 404"]
  end
  G11{{"Puerta Espacio 410<br/>Rampa + Tanque"}}
  subgraph A10["410–480 · Espacio · LANZAR, MUDARSE"]
    MIS(["Control de misión 413"])
    LUN["La Luna 410/416<br/>PASEO LUNAR (ritmo)"]
    CRA["4 bases de cráter 423–460"]
    MAR["Marte 450<br/>COLONIA"]
    DOM["15 cúpulas 452–474"]
    FIN["Viaje a Marte 475<br/>El último paseo · Jubilarse"]
  end
  VIL --> CAB
  CAB ==> G3
  CAB ==> CELU
  G3 --> PAL
  PAL --> BOC
  CELU --> GUIA
  PAL ==> GUIA
  BOC ==> G4
  G4 --> REC
  REC --> BEL
  BEL --> MIC
  GUIA --> COMPU
  REC -.-> G5
  MIC ==> G5
  G5 --> PMA
  PMA --> TIG
  TIG --> NOR
  COMPU --> OFI
  PMA -.-> G6
  NOR ==> G6
  G6 --> ARG
  ARG --> URU
  URU --> CHI
  TIG -.->|"río"| URU
  ARG ==> G7
  BEL -.-> G7
  BOC -.-> G7
  G7 --> PAR
  CHI --> PAR
  PAR --> BOL
  OFI --> SALA
  BOL ==> GALT
  PAR -.-> G8
  BOL ==> G8
  G8 --> BRA
  BRA ==> DDES
  BRA ==> G9
  URU -.-> G9
  G9 --> PER
  PER --> ECU
  ECU --> COL
  SALA --> MAN
  PER ==> PAB
  ECU ==> INC
  PAB ==> G10
  INC ==> G10
  COL ==> G10
  G10 --> VEN
  VEN --> GUI
  G10 --> LAB
  PER -.->|"razas registradas"| LAB
  CHI -.->|"adopción"| LAB
  GUI ==> RAM
  VEN ==> TAN
  RAM ==> G11
  TAN ==> G11
  G11 --> LUN
  MAN --> MIS
  BOL -.->|"baterías"| LUN
  LUN --> CRA
  LUN ==> MAR
  VEN -.->|"refugio de tormentas"| MAR
  MAR --> DOM
  DOM ==> FIN
```

The gates as data. Places open in a fixed chain (each needs the previous one inaugurated), so of the
capabilities a gate names only the newest is a binding edge; the others are printed on the gate's card
so the player reads why. Generated from the 00:41 run:

<!--GEN:gates-->
| Gate (minute) · verb | The card says it needs | Binding edge in `requires` | Also listed (implied by the chain) | In the 00:41 run: gate, place, effect |
| --- | --- | --- | --- | --- |
| **palermo** (45) · EXPANDIR | LA LÍNEA (Caballito) | `infra:caballito` | — | 45.1, 46.9: the gate waits 1.8 min |
| **agencia** (75) · ADMINISTRAR | LA POSTAL (La Boca) | `infra:laboca` | — | 71.5, 73.2: the gate waits 1.7 min |
| **nordelta** (120) · FIRMAR | HORA PICO (Microcentro) and CLIENTELA PREMIUM (Recoleta) | `infra:microcentro` | `infra:recoleta` | 122.7, 125.9: the gate waits 3.2 min |
| **robots** (160) · ROBOTIZAR | INVERSORES (Nordelta) and CONTRATOS (Puerto Madero): the Serie A card, five places Cubiertos | `infra:nordelta` | `infra:puertomadero` | 157, 150.6: 6.4 min to spare |
| **globos** (220) · CONECTAR | GIRAS (Argentina), FESTEJOS (Belgrano), LA POSTAL (La Boca) | `infra:argentina` | `infra:belgrano`, `infra:laboca` | 207.6, 173.2: 34.4 min to spare |
| **drones** (255) · DESPACHAR | ALTURA (Bolivia) and ENERGÍA (Paraguay) | `infra:bolivia` | `infra:paraguay` | 248, 250: the gate waits 2 min |
| **franquicia** (300) · FRANQUICIAR | HUBS (Brasil) and TRATO HUMANO (Uruguay) | `infra:brasil` | `infra:uruguay` | 302.7, 270.9: 31.8 min to spare |
| **clones** (355) · CLONAR | Pabellón (LINAJE, Perú), Incubadora (EL DOBLE, Ecuador), URBANISMO (Colombia) | `part:clones:pabellon`, `part:clones:incubadora`, `infra:colombia` | — | 344.2, 329.9: 14.3 min to spare |
| **espacio** (410) · LANZAR | Rampa (PUERTO ESPACIAL, Guayanas) and Tanque (PARARRAYOS, Venezuela) | `part:espacio:rampa`, `part:espacio:tanque` | — | 393.7, 379.1: 14.6 min to spare |
| **Viaje a Marte** (475) · MUDARSE | COLONIA: the Cúpula and its 15 domes | `infra:marte`, `up:domo x15` | — | 470.3, 451.2: 19.1 min to spare |
<!--/GEN:gates-->

Four edges bind in today's run (Palermo, Agencia, Nordelta, Drones), by 1.7 to 3.2 minutes. None delays
a gate by more than that, and none is ever unreachable: every required place is planned before the gate
that asks for it.

---

## 7. The eight hours

Chunks of 10 to 40 minutes; the long eras are split in two. It describes the designed game: what
belongs to batch B (megawatts, links, ORUGAS, cargas, launch windows) arrives with those rules (10.1).
Generated.

<!--GEN:timeline-->
| Minutes | Era · verb | Where you are in person | What you do | New | Becomes remote or automatic |
| --- | --- | --- | --- | --- | --- |
| 0–10 | Paseador · PASEAR | Villa del Parque | Walk one dog, then five. Shoes, leashes, treats, whistle. | The core loop. Breeds. Tips. | Nothing. |
| 10–25 | La cuadra · RECOMENDAR | Villa del Parque | Fill the block by word of mouth. PH and edificio doors (Reputación). Paseo largo. | Tiers. The plaza bonus. | Nothing. |
| 25–45 | Empleados · DELEGAR | Villa, then Caballito (35–40) | Hire three walkers and record their loops by hand, the only time it is required. In Caballito ride the tram with dogs until LA LÍNEA, then inaugurate. | Recording. The pioneer goal. The first capability. El celu (41). | From 41: every hire in an inaugurated place, on a standard circuit. |
| 45–75 | Palermo · EXPANDIR | Palermo (45–55), La Boca (62–70) | Canil runs for CANILES. Clean Caminito passes for LA POSTAL. Between packs, staff Villa and Caballito from the celu. | La Guía (58). The bar. The first COMPLETO stamp. | Staffing of every inaugurated place. |
| 75–95 | Agencia · ADMINISTRAR | Recoleta (80–88) | The Evita circuit for CLIENTELA PREMIUM. Buy the canil circuit of each place from the planilla. Take the first pedidos. | La compu (78): planilla, bulk hiring, Pedidos. Coordinador (85): hiring policy. Boutique. | Hiring by policy ("hasta completo"). |
| 95–120 | Agencia · ADMINISTRAR | Belgrano (95–103), Microcentro (110–116) | The dragon's blessing for FESTEJOS. The green wave for HORA PICO. The first fiesta (about 105): it pays by itself; go the first time in each place for its figurita. | The fiesta calendar. The mediodía clock and express walks. | Orders arrive by themselves. Fiestas pay without you. |
| 120–160 | Nordelta · FIRMAR | Puerto Madero (125–132), Tigre (140–146), Nordelta (150–155) | Bridge crossings for CONTRATOS. Island walks for LANCHAS. Lake laps for INVERSORES. Complete the Serie A card. | La oficina (128): especialidades, Oportunidades. Abonos. Semilla. | Express orders and abonos pay on the clock. No barrio needs a visit. |
| 160–185 | Robots · ROBOTIZAR | Argentina (165–175) | Every walker becomes a robot. Inter-city walks for GIRAS. Fill twelve circuits: Argentina has 292 doors. | Robot models (Galpón), Fábrica. Links between places. | All of Buenos Aires runs on policy. |
| 185–220 | Robots · ROBOTIZAR | Uruguay (185–195), Chile (205–212) | Mates at the door for TRATO HUMANO. Adoptions for ADOPCIONES. The first Sucursales. | The Sucursal rung (from 200). A second dog per home. | You travel only to new countries. |
| 220–255 | Globos · CONECTAR | Paraguay (225–232), Bolivia (240–247) | Tereré stops for ENERGÍA. Cable cars for ALTURA. Put megawatts where bars are lowest. | The sky layer over covered places. Sala de control (228). | Megawatts spread by rule. Anything cheaper than the reserve line buys itself. |
| 255–275 | Drones · DESPACHAR | Brasil (260–270) | Towers and beaches for HUBS. Ten circuits to fill. | Drone dispatch from hubs. Helipad stops. | Sucursales by policy. |
| 275–300 | Drones · DESPACHAR | Nowhere required; Brasil again for ORUGAS (285) if you like | The long stretch with one country: Sucursales in six countries, megawatts, the era's big order, Brasil's second infrastructure. | Tracked robots on the beaches (ORUGAS). | The desk carries the era. A ruta de autor in Brasil is the reason to walk. |
| 300–330 | Franquicia · FRANQUICIAR | Perú (305–312), Ecuador (320–330) | Glides for LINAJE. Mirador climbs for EL DOBLE. Franchise every Completo place: the list gets shorter. | El Manual (302). Regalías at every mediodía. Two more robot models. | Franchised places manage themselves and leave your list. |
| 330–355 | Franquicia · FRANQUICIAR | Colombia (340–347) | Ciclovía runs for URBANISMO. Put El Doble on your best route. Buy the Pabellón and the Incubadora. | El Doble. Sucursales for the barrios. Pabellón (349) and Incubadora (352). | El Doble walks your route. |
| 355–380 | Clones · CLONAR | Villa del Parque (the Lab opens), Venezuela (360–368) | One visit home to open the Lab. Ávila rides for PARARRAYOS. Register breeds and buy their lines. | The Lab: Clonación levels, five lines. El Doble level 2. | El Doble can do a pioneer goal for you (6 minutes). |
| 380–410 | Clones · CLONAR | Las Guayanas (380–390) | Ferry crossings for PUERTO ESPACIAL. "Un clon por casa", country by country. Buy the Rampa and the Tanque. | The top rung of the branch ladder. Rampa (398) and Tanque (404). | Storm cargas collect themselves. |
| 410–450 | Espacio · LANZAR | Kourou (first launch), the Moon (410–416), Copérnico, Kepler, Tycho (423–446) | Crater hops for PASEO LUNAR. Found and inaugurate three crater bases. Rocket levels and parts. | Control de misión (413): launch windows, Cuenta regresiva a Marte. | Launches on a schedule. Moon robots hired from the desk. |
| 450–480 | Espacio (Marte) · MUDARSE | Marte (the Cúpula at 450), Shackleton (455–460) | Storm shelters for COLONIA. Buy the 15 domes and choose their breeds. Finish the countdown. El último paseo (about 478). | Domes. The last walk. Jubilarse. | Everything else: the empire runs while you walk the last walk. |
<!--/GEN:timeline-->

---

## 8. The curve

### 8.1 Proposed CURVE against the file

Same era minutes and the same final income as the file (1.39e25 at minute 480). The first four rows and
Robots, Globos and Drones do not change. **The Agencia and Nordelta rows land with the economy flip (M3).
The four rows after 300 land with the late-game verbs (M6), which bring what those rows sell** (two more
robot models, the branch ladder, the domes). Until M6 the file's rows after 300 stay. Generated.

<!--GEN:curve-->
| Era | Start | Current file: income @ OOM/h → end | Proposed: income @ OOM/h → end | Lands in | Step in at the gate | OOM inside the era | Why |
| --- | --- | --- | --- | --- | --- | --- | --- |
| paseador | 0 | 60 @ 4.8 → 379 | unchanged | — | — | 0.8 | Tuned by hand; unchanged. |
| cuadra | 10 | 400 @ 4.4 → 5040 | unchanged | — | ×1.06 | 1.1 | Unchanged. |
| empleados | 25 | 5200 @ 3.05 → 5.4e4 | unchanged | — | ×1.03 | 1.02 | Unchanged. |
| palermo | 45 | 5.5e4 @ 3.4 → 2.76e6 | unchanged | — | ×1.02 | 1.7 | Unchanged. |
| agencia | 75 | 2.76e6 @ 1.5 → 3.68e7 | **2.76e6 @ 1.8** → 6.18e7 | M3 | ×1 | 1.13 → 1.35 | The slow middle. The bot does 1.2 here today; new barrios at 40% of ground income (16 to 31% today) supply the difference (section 8.2). |
| nordelta | 120 | 3.7e7 @ 1.2 → 2.33e8 | **6.2e7 @ 1.6** → 7.23e8 | M3 | ×1.01 → ×1 | 0.8 → 1.07 | The bot already does 1.63 [measured]. Closing at 7.2e8 makes the Robots step the robots' own x10, not x30. |
| robots | 160 | 7e9 @ 3.5 → 2.21e13 | unchanged | — | ×30.04 → ×9.68 | 3.5 | Unchanged. |
| globos | 220 | 2.5e13 @ 2.6 → 8.21e14 | unchanged | — | ×1.13 | 1.52 | Unchanged; depends on the air ask (section 11). |
| drones | 255 | 1.5e15 @ 3 → 2.67e17 | unchanged | — | ×1.83 | 2.25 | Unchanged; the weakest row (section 8.2). |
| franquicia | 300 | 3e17 @ 1.3 → 4.66e18 | **3e17 @ 1.8** → 1.34e19 | M6 | ×1.12 | 1.19 → 1.65 | Franchises, Sucursales and two more robot models give the era things to sell; the bot reaches Clones 10.8 min early today. |
| clones | 355 | 4.7e18 @ 0.6 → 1.67e19 | **1.4e19 @ 1.7** → 5.06e20 | M6 | ×1.01 → ×1.04 | 0.55 → 1.56 | At 0.6 a x2 costs 30 min. The cloning lines already sell more: the bot reaches Espacio 16.3 min early today. |
| espacio | 410 | 2e19 @ 3.5 → 4.31e21 | **6e20 @ 2.7** → 3.79e22 | M6 | ×1.2 → ×1.19 | 2.33 → 1.8 | A climb the buyer can follow instead of 3.5 then 7 OOM/h (income is x14 over plan at 465 today). |
| espacio (Mars step) | 450 | 4.4e21 @ 7 → 1.39e25 | **4.4e22 @ 5** → 1.39e25 | M6 | ×1.02 → ×1.16 | 3.5 → 2.5 | The last sprint, at 5 OOM/h: 15 domes. Ends where the file ends: 1.39e25. |
<!--/GEN:curve-->

If the air thread bounds sky income by ground coverage (section 11, form A), use instead: Drones 1.5e15
at 2.4 OOM/h and Franquicia 1.06e17 at 2.3. The income at 355 and the end stay the same. That moves
0.45 orders of magnitude of growth from Drones to Franquicia; it does not supply them (8.2).

### 8.2 Where each era's growth comes from [static]

A check that the plan has something to sell in every era. "Ladder" is what new places add when each
matures at its planned share of ground income (40%; 45% Palermo, Luna, Marte; 50% Argentina, Brasil):
`log10(1 / (1 − share))` each. The last number is what the era's upgrade lines must supply. Generated.

<!--GEN:budget-->
| Era | Curve asks (OOM, gate step included) | New places: ladder | Capabilities: lifts and circuits | Sky and engine share | Left for ranks and the era's engine | Supplied by |
| --- | --- | --- | --- | --- | --- | --- |
| empleados | 1.03 | 0.22 (1) | 0.08 | 0.00 | **0.73** | First hires, Capacitación, Mochila, services. |
| palermo | 1.71 | 0.48 (2) | 0.21 | 0.00 | **1.01** | VIP, Capacitación and Mochila levels, hires. |
| agencia | 1.35 | 0.67 (3) | 0.29 | 0.05 | **0.34** | Tarifa (×1.05 a level), Coordinador, Peluquería, Bicicleta, Guardería. |
| nordelta | 1.07 | 0.67 (3) | 0.17 | 0.02 | **0.22** | Tarifa levels. Enough. |
| robots | 4.49 | 0.74 (3) | 0.29 | 0.00 | **3.46** | The robots' own ×10 at the gate (0.99), Galpón (×2 a model, 5 levels), Fábrica, Tarifa to 50, first Sucursales. Enough. |
| globos | 1.57 | 0.44 (2) | 0.26 | 0.14 | **0.73** | Galpón level 6 (0.3), Sucursales (0.1). About 0.3 short on the ground: today air units fill it. |
| drones | 2.51 | 0.30 (1) | 0.15 | 0.04 | **2.02** | Galpón 7–8 (0.6), Sucursales in six countries (0.2). About 1.2 short on the ground: today air units fill it (85% of income in 270–300). |
| franquicia | 1.70 | 0.67 (3) | 0.43 | 0.00 | **0.61** | Sucursales in the new countries (0.15), Galpón 9–10 (0.6; two new models, section 10). Enough with them; 0.45 short without. |
| clones | 1.58 | 0.44 (2) | 0.14 | -0.01 | **1.01** | Clonación (2 levels, 0.6), five lines (×2 on a breed group each, about 0.3), un clon por casa (×2 local, about 0.25). Enough. |
| espacio | 1.87 | 0.26 (1) | 0.30 | -0.09 | **1.40** | Cohete (2 levels, 0.6), Combustible (0.35), Escotilla (0.3), three crater bases (0.3). Enough. |
| espacio (Mars) | 2.56 | 0.26 (1) | 0.00 | -0.01 | **2.32** | Cohete and Clonación levels (the bot bought four of each in 20 min here today), Combustible, Shackleton. Enough; price them up if it runs away again. |
<!--/GEN:budget-->

Reading it.

- Buenos Aires (75–160) becomes an expansion act: places and capabilities carry 0.96 of the 1.35 orders
  of magnitude the Agencia row asks for, and 0.84 of Nordelta's 1.07. Today a new barrio holds 16 to 31%
  of ground income when fully staffed [static: doors × payMul]. At 40% each, the six barrios of these two
  eras add about 0.5 OOM more than today, and the two rows together ask for 0.49 more by minute 160.
- **Globos and Drones are short on the ground**, by about 0.3 and 1.2 OOM, and Franquicia has 0.14 to
  spare: 1.4 OOM unsupplied between minutes 220 and 355 (`curve.groundShortfall` in the JSON). Today air
  units fill the gap and then some (85% of income in 270–300). With sky held to its planned share (form
  A of section 11) nothing fills it, and moving growth between the three rows does not change the sum.
  Galpón cannot: a model costs ×8 for ×2 (`lv('galpon', 'robots', 163, 1.5, 8)`), so it follows the
  curve at a third of its rate and is already counted.
- **What fills it, in this order** [proposed; decision 6 in section 12]. (1) The six countries of
  220–355 (Paraguay to Colombia) may mature at up to 70% of ground income, not 40 to 50%: at 66% each
  the ladder adds the missing 1.4 OOM and needs no new content. The newest place is then even more
  where the money is, and the place before it still holds about a fifth. Hand pay does not follow:
  `CAPS[area].share` stays at 0.4 to 0.5, or hands would be half the income again while you open a
  country. (2) If a place still wants
  more than 70%, the air thread raises `skyWeight`: sky stays tied to coverage, so places still drive
  it. (3) Only then lower the income planned for minute 355 and steepen Clones and Espacio, where the
  bot has growth to spare today.
- Franquicia has no upgrade line of its own: Galpón is at 8 of 8 by minute 300 [measured: the eighth is
  bought at 274.5]. Two more robot models (levels 9 and 10: about $2.5e17 and $2e18 by the same ×8, so
  about minutes 305 and 335) are the cheapest supply: one number in `upgrades.ts` and no art (`up.galpon`
  is one generic string).
- A negative number under "Sky and engine share" means that share shrinks during the era, so the ground
  has to grow that much more.

### 8.3 Income by source: targets to chart

Percent of the money earned in each 30-minute window. "Engine" is everything paid in seconds of company
income: fiestas, pedidos, oportunidades, regalías, El Doble. Rows sum to 100. In the JSON:
`incomeShare.target` (with `olderAll` = previous three + older, for a five-band chart) and
`incomeShare.measured2002` (01's measured composition, to draw beside it). Generated.

<!--GEN:shares-->
| Minutes | Hands | Newest place | Previous three | Older places | Sky | Engine | Air today [measured, 00:41 run] |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0–30 | 94 | 6 | 0 | 0 | 0 | 0 | 0 |
| 30–60 | 34 | 24 | 42 | 0 | 0 | 0 | 0 |
| 60–90 | 22 | 26 | 43 | 7 | 0 | 2 | 0 |
| 90–120 | 17 | 24 | 40 | 10 | 0 | 9 | 0 |
| 120–150 | 14 | 26 | 36 | 10 | 0 | 14 | 0 |
| 150–180 | 11 | 28 | 37 | 9 | 0 | 15 | 0 |
| 180–210 | 10 | 27 | 38 | 10 | 0 | 15 | 0 |
| 210–240 | 9 | 24 | 35 | 6 | 11 | 15 | 14 |
| 240–270 | 8 | 24 | 25 | 5 | 22 | 16 | 50 |
| 270–300 | 6 | 29 | 17 | 4 | 28 | 16 | 85 |
| 300–330 | 8 | 21 | 25 | 4 | 25 | 17 | 52 |
| 330–360 | 7 | 20 | 26 | 4 | 23 | 20 | 51 |
| 360–390 | 7 | 21 | 25 | 4 | 22 | 21 | 29 |
| 390–420 | 6 | 24 | 26 | 4 | 19 | 21 | 17 |
| 420–450 | 6 | 32 | 29 | 3 | 9 | 21 | 0 |
| 450–480 | 5 | 38 | 29 | 3 | 4 | 21 | 0 |
<!--/GEN:shares-->

How the bands are sized.

- Hands follow 04's plan: a third of the second half-hour, a tenth by hour 4, a twentieth at the end.
- Engine, as a share of company income (ground + sky) [proposed]: pedidos 5% from 78; the fiesta 12.4%
  from 103 (105 s every 12 min at a typical 85%; a player who attends two first fiestas in a half-hour
  adds up to 4 points); oportunidades 3% from 128 (18 s every 10 min); regalías 2 to 5% from 300; El
  Doble 2 to 4% from 330.
- Sky is 04's ask: about 25% of automatic income after Globos, a third after Drones, under 10% in space.
  The last column is what it is today.
- The plan is a sawtooth: income touches the curve when a place matures and sits up to 40% under it just
  before the next one (04 §4.5). The pace chart should draw that path, not the smooth line.

---

## 9. Prestige: Jubilarse

**Formula.** `bones = floor(log10(earned / 2e10)) + 6 if you reached Mars + floor(first-time stars / 10)`.
Each bone is +10% income, as today (`PRESTIGE.mulPerBone`, `config/empire.ts:70`). Retiring stays locked
until Robots.

| Earned in the run | 1e12 | 1e15 | 1e18 | 1e20 | 1e22 | 4.4e25 and Mars (a full run) |
|---|---|---|---|---|---|---|
| Bones | 1 | 4 | 7 | 9 | 11 | 21 (×3.1); 27 with 60 first-time stars |
| Today, power 1/3 | 7 | 75 | 756 | 3,500 | 16,000 | 266,000 (×26,600) |

**Expected run lengths.** Interpolated from 02's measured compression (income ×3: Mars at 219 minutes;
×11: 94; ×31: 53) at 21 to 27 bones a run, before the time saved by what carries over. To be measured
with `pace --bones`.

| Run | 1 | 2 | 3 | 4 | 5 | 10 |
|---|---|---|---|---|---|---|
| Income multiplier at the start | ×1 | ×3.1–3.7 | ×5.2–6.4 | ×7.3–9.1 | ×9.4–11.8 | about ×23 |
| Minutes to Mars | 480 | 190–215 | 135–155 | 105–125 | 90–105 | 60–68 |

Retiring early is not a shortcut in a first run: at minute 300 it has earned about 3e18, which is 8
bones in 5 hours; finishing gives 21 in 8, about 1.6 times more per hour of play [static]. Whether that
holds in later runs is for `pace --runs` to show (M7).

**What carries over.**

| Kept | Reset |
|---|---|
| Golden bones | Money, upgrades, eras |
| Breeds discovered (today) | Robots, branches, franchises |
| The device: the celu from minute 0, the compu again at the first inauguration | The rest of the ladder (bought again, cheap) |
| Known places: a place you once took to star 1 needs no pioneer goal. You open and inaugurate it from the desk and still pay for it | Capabilities: given again when each place is inaugurated |
| Rutas de autor and their stars | Standard circuits (free anyway) |
| Stars, figuritas, the album | Pedidos, fiestas in progress |
| The generation count: the sign reads "2.ª generación"; the diploma is the card you share (06 D1) | |

Each generation plays by hand only the frontier beyond the previous one. It is rule 1 applied across
runs. The run ends in El último paseo, whose last door is the Jubilarse button.

---

## 10. Scope and build plan

### 10.1 v1, later, cut

| In v1 | Milestone | Cost |
|---|---|---|
| Map reachable in a fresh run; staff panel that keeps its button; the twelve "Firulais" strings | M0 | S |
| Pace tooling: income by source and place, trips, on-site minutes, profiles, `--out` | M0 | S |
| Standard circuits in the sim; hire from anywhere; El celu; the bar (read-only) | M1 | M |
| Capabilities as data; pioneer goals; gates that require places; lock reasons on gate and map; Clones and Espacio gates in three parts; a bot that pioneers Mars and buys the parts | M2 | M |
| The economy flip: demand per place, circuits by doors and their chain generator, flat robot prices, hands worth what the place lacks, capability numbers, the Agencia and Nordelta rows | M3 | L |
| La Guía, La compu, Coordinador policy, La oficina; GuauSap (estado, pedidos, four oportunidades); stars; the Serie A card; ruta de autor with its trial | M4 | M |
| Capability rules, batch A: the eight of Buenos Aires, with the fiesta and the mediodía clock | M5a | M |
| Sala de control, El Manual, Control de misión; the branch ladder; the Lab's conditions; El Doble; the first launch; 15 domes; the countdown; El último paseo; two more robot models; the curve rows after 300 and their fit | M6 | M–L |
| Jubilarse: the log law, what carries over, the diploma | M7 | M |

Until batch B, the capabilities of Sudamérica and the Moon are their flat numbers, with one exception:
ALTURA's "ida y vuelta" lines are part of the circuit generator from M3 (a three-point route). That
leaves half the run (165 to 416) with capabilities that are a name on a number, which is the user's
complaint in a smaller size. So batch B is the first thing to add when there are hands: one file per
rule, beside M6 and M7, in this order: megawatts (ENERGÍA), links (GIRAS), a second dog per home
(ADOPCIONES), cargas (PARARRAYOS), then the rest.

Megawatts, links, cargas, launches and the breed registry are described in sections 4 to 7 as designed
and arrive with their rules. **Until then they are switched off, and nobody builds them inside another
milestone.** The Sala de control ships without megawatt rules and storm forecasts, Control de misión
without launch windows, pedidos pay seconds only (no megawatt or carga items), and the megawatts,
links, ORUGAS and cargas of the timeline are not there yet.

| Later (after v1) | Why later |
|---|---|
| Capability rules, batch B: the ten of Sudamérica and the Moon (M5b) | They work as flat numbers until then |
| More especialidades than Boutique; more oportunidades; the rival's ghost routes and podium (05 §5.4) | Content on top of systems v1 ships |
| The album with its pages (06 B3); Antojos as the rule that tells GIRAS which link pays ×1.5 (B2); Mudanzas (B4) | Need the album screen first |
| Cameras on a place (05 T3); La jornada (06 E2); Ladr.ar (E3); offline progress (E4) | Atmosphere, not core |
| Herencias, seasons, the wall of portraits (06 D1) | After prestige is measured |
| The Moon played "al revés" by hand (06 C3) | Needs its own design pass |

| Cut | Reason |
|---|---|
| Moving robots: traslados, despachante, regional pools (05 T3–T4.5, 06 E4) | With flat local prices a move saves pennies and costs a screen |
| The global hire ladder, the unconditional `inaugMul`, `handFloor` | Replaced by 4.1 |
| The infrastructure button that works from the map before the goal (`WorldMap.ts:571`) | It lets a player inaugurate a place they never saw |
| 04's `rank` and `engine` node kinds; pay as a per-minute abono | Today's upgrade lines and per-walk pay stay; less to rebuild, and the floating "+$" stays true |
| 05's conditional factor "el barrio rinde si lo atendés" (§6.7) | A bridge to the flip; the flip is M3 |
| Free order of places inside an era (03 §1) | The checkout's `PLACE_CHAIN` is the spine |
| A second Sucursal per country (04); Modo del local (06 E4) | One ladder, one especialidad switch |
| Presence bonuses, decay, cooldowns on buttons, a rival that takes clients, puppies, rarity pulls, real-calendar events, real brand names | Rejected in 06 §5 and 05 §7.3; they punish absence or break the tone |

Where each of 06's ideas went: A1 GuauSap (M4); A2 La Guía (M2 and M4); B1 Perros por hogar (ADOPCIONES'
rule, M5b); B2, B3, B4 (later); C1 the Lab (M6, with the five lines the checkout has); C2 Clon pionero
(El Doble level 2, M6); C3 Kourou, the countdown and the domes (M6), the reversed Moon (later); C4 El
último paseo (M6); D1 generations, lo aprendido and the diploma (M7), herencias and seasons (later); E1
Fiestas (M5a); E2, E3 (later); E4 Se escapó is "Se busca" (M4), Traslados and Modo del local (cut),
offline (later).

### 10.2 What this does to the work in progress

| In the checkout now | Here |
|---|---|
| Staggered places, `PLACE_CHAIN`, the tests in `tests/pace.test.ts:126-170` | Kept as they are. They are the spine of the tree. No place changes minute, order or stage |
| Clonar razas (`up:clon*`, `CLONE_LINES`, `upgrades.ts:54`) | Kept. Each gains one `requires` (M2). The Mestizo line is renamed (M6) |
| Clonar un país (`up:firu<País>`, `FIRU`, `progression.ts`) | Kept as rung III of the branch ladder; needs rung II from M6. Ecuador's and the Guayanas' were never bought in the 00:41 run: reprice |
| Rocket parts (`up:escotilla`, `up:propulsores`, `up:combustible`) | Kept. Propulsores doubles pioneer goal points instead of pioneer pay (M3) |
| Crater bases (`config/craters.ts`) | Kept. Their ×1.25 becomes the Moon's own at M3 |
| Gate waits of 6 for Clones and Espacio | Split in three payments of 2 (M2) |
| Curve rows after 300 | Changed once, at M6, with what they sell (8.1). The rows of 75–160 change at M3 |

### 10.3 Rules for the swarm

1. **Baseline first.** When the Clones and Espacio purchases in progress have landed, run `bun run pace`
   once and keep the result as `pace/baseline.json`. Until then the reference is the 00:41 run
   (`baseline0041` in `07-chartdata.json`).
2. **One pace run at a time per checkout** until M0 adds `--out`: `scripts/pace.ts` always writes
   `pace/pace.json`. A full run took 912 s; `bun run pace 1 200` takes about 2 minutes;
   `--from pace/snap-330.json` about 8. Keep snapshots at 160, 300 and 410
   (`bun run pace 1 <minute> --snap` writes `pace/snap-<minute>.json`).
3. **One owner per file per milestone.** `progression.ts`, `sim/world.ts`, `sim/bot.ts` and
   `i18n/strings.ts` are touched by every milestone: give each to one agent and have the others send it
   patches.
4. **Every milestone ends with** `bun run typecheck`, `bun run test`, one full `bun run pace`, and its
   numbers written into `ECONOMY.md`.
5. **Balance-neutral first.** M0 to M2 must leave the default bot's gates where they are (the tolerances
   below). M3 moves the economy up to minute 300 and M6 moves it after 300. M4, M5a and M6 each add
   income, so each ends with one `--fit` pass; none of them is a redesign.
6. **Keep the ids** of everything in 10.2. Names change in `strings.ts` only. One save-version bump per
   milestone that adds fields, each with a case in `tests/saveMigration.test.ts`.
7. **Dogs are named by breed.** No personal dog names in any new string.
8. **The bot is part of every milestone.** Whatever a purchase newly waits for (a goal, a part, a visit,
   a device), the default bot must do in the same milestone, or `bun run pace` stops there and the
   milestone cannot be checked. Each milestone lists its bot work.
9. **A rule that changes takes its tests with it.** Tests that pin the old rule are rewritten in the
   same change, from the list in the milestone; a test is never deleted or skipped to get to green.

### 10.4 Milestones

Each is playable by a person and checked by the bot. Order: M0, M1, M2, M3, M4, M5a, M6, M7. M5a's
fiesta arrives in M4's inbox, and M6's regalías are paid on M5a's mediodía clock. M4 can be written
beside M3 after M2, because the bar, the inbox and the planilla read the same meter. It is merged and
accepted on top of M3: the hiring policy, the Serie A card, the Completo star and everything in M6
need M3's flat robot prices. On today's ladder the 137 robots that make Earth Completo end at 1.75^136
times the first, about 1e33, so "hasta completo" would drain every dollar.

#### M0 · Unblock and baseline (S; today's economy)

| # | File | Change |
|---|---|---|
| 1 | `src/scenes/HudScene.ts` (toolbar, `:173-177`; `onTravel`, `:702-708`); `src/art/sprites/props.ts` (`ICONS`) | A map icon on the toolbar from the moment `sim.canBuyPlace(PLACE_CHAIN[0]) !== 'locked'`. It opens `openWorldMap` anywhere. Buying works anywhere; "Ir" still needs the stop |
| 2 | `src/ui/panels.ts` `openStaff` (`:144-189`) | Rows only for the place you are in, one summary line per other place, the hire button pinned under the title. Pager pattern: `src/ui/EmpirePanel.ts:53-101` |
| 3 | `src/i18n/strings.ts`, ES `:239, :245, :255, :267, :268`, EN `:805, :811, :821, :833, :834`; `src/i18n/breedStrings.ts:40`, `:137` | "Firulais" out of the twelve strings a player reads: "Un millón de mestizos idénticos…", "Clon de mestizo", "El mestizo de siempre: un poco de todo." |
| 4 | `src/sim/bot.ts` (pickups; `pickArea`, `:654`) | Wait `LOCAL.mateTime` at the door when `ruleGoal(sim).kind === 'mate'`. Today the bot manages 4 pioneer walks in 11.7 minutes in Uruguay (01) |
| 5 | `src/sim/world.ts` `earn` (`:456`), `deliver` (`:417`), `bookEmpire` (`:468`); `src/sim/clients.ts` `Business.ledger` | Every ledger entry carries its source and place |
| 6 | `scripts/pace.ts` | `--out <dir>`, `--profile <name>`, and the report fields below |
| 7 | `scripts/model/` | Copy 04's model (`eco_model3.ts`, `eco_plan3.ts`) out of the scratchpad's `core\tmp\` before it is cleaned |

```ts
export type IncomeSource = 'hand' | 'ground' | 'sky' | 'engine';
// Business.ledger: { t: number; amount: number; auto: boolean; src: IncomeSource; area?: AreaId }[]
// pace.json, each sample:  bySource: Record<IncomeSource, number>;  byArea: Partial<Record<AreaId, number>>
// pace.json, summary:      trips: number;  onSite: Partial<Record<AreaId, number>>   // minutes with the walker there
//                          handRecorded: number;  hiresByArea: Partial<Record<AreaId, number>>
```

Acceptance.

- `bun run test` and `bun run typecheck` pass.
- `bun run pace`: gates up to Robots within 1.5 minutes of the baseline (11.4, 27.4, 45.1, 71.5, 122.7,
  157.0). Later gates may come up to 3 minutes earlier, because the bot now plays Uruguay. Keep the
  result as the new baseline.
- The report shows 20 or more pioneer walks in Uruguay (4 today), income by source and by place, trips
  and on-site minutes.
- By hand: fresh save, reach Empleados, open the map, buy Caballito. With 30 employees the hire button is
  on screen.

#### M1 · La Línea and El celu (M; today's economy; balance-neutral)

The person gets what the bot already has: hiring from anywhere onto a circuit nobody has to record.

| # | File | Change |
|---|---|---|
| 1 | new `src/sim/circuits.ts` | `blockLoop` moves here from `sim/bot.ts:39`; `standardCircuits`, `nextCircuit` |
| 2 | `src/sim/world.ts` `hire` (`:772`), `canHire` (`:764`), `travel` (`:833`) | `hire(area)` assigns `nextCircuit(area)` once LA LÍNEA is earned (in M1: Caballito inaugurated; from M2: its goal done). `canHire(area)` is `'locked'` for a place you are not standing in unless you own the celu and that place is inaugurated. With the celu, travel needs no stop |
| 3 | new `src/sim/demand.ts` | The meter, read-only for now |
| 4 | `src/config/progression.ts`; new `src/config/devices.ts` | `NodeKind` gains `'device'`; `dev:celu` at 41, wait 1.2 ($40k), requires `infra:caballito`; Palermo gate wait 3 → 2 ($150k → $100k) |
| 5 | `src/sim/clients.ts`; `src/sim/save.ts` (`SAVE_VERSION`, `:43`) | `Business.device`; `Employee.circuit`; save v8 |
| 6 | new `src/ui/Celu.ts`; `src/scenes/HudScene.ts` (`updateTravel`, `:710`); `src/ui/panels.ts` | A pop-over of 124×176 (05 §7, "Pocket") that does not dim the world: each inaugurated place with its bar, n/N and "Contratar $X"; "Ir". In the staff panel a hire on a standard circuit reads "Circuito estándar · N puertas" and the red "Grabar" becomes an optional "Grabar ruta de autor" |
| 7 | `src/sim/bot.ts` `hireIn` (`:533`), `BotOptions` (`:59`) | After LA LÍNEA the bot calls `sim.hire(area)` and nothing else. Before it, it assigns a block loop as today. When a remote hire is locked it goes there first. It buys the celu. Profiles |
| 8 | new `tests/circuits.test.ts`; `tests/progression.test.ts:215` | Every area has at least 4 standard circuits that `assignRoute` accepts; a hire after La Línea has a route; a remote hire is locked without the celu. The existing test at `:215` hires in Palermo while standing in Villa with no celu and expects `'ok'`: travel to Palermo first (rule 9 of 10.3) |

```ts
// src/sim/circuits.ts
export interface Circuit { id: string; area: AreaId; blocks: number[]; points: Vec[]; doors: number[] }  // doors: client ids (clientsOnRoute)
export function blockLoop(b: BlockDef): Vec[];
export function standardCircuits(sim: SimWorld, area: AreaId): Circuit[];   // every block loop of the area assignRoute accepts; cached per map
export function nextCircuit(sim: SimWorld, area: AreaId): Circuit | null;   // free circuit with most unserved unlocked doors, each weighted 1 + 2 × tier (bot.ts:243)

// src/sim/demand.ts
export interface PlaceDemand { doors: number; unlocked: number; onCircuit: number; staffed: number; circuits: number; atendida: number }
export class Demand { step(dt: number): void; of(area: AreaId): PlaceDemand }   // 60 s ring per area: client-seconds unlocked, client-seconds waiting

// src/config/devices.ts
export const DEVICES = ['celu', 'guia', 'compu', 'oficina', 'sala', 'manual', 'mision'] as const;
export type DeviceId = (typeof DEVICES)[number];
// Business.device: number           0 none, 1 celu, 2 guia ...
// Employee.circuit: string | null   null: a hand-recorded route
// BotOptions.profile?: 'default' | 'human' | 'afar' | 'engaged' | 'squat' | 'villa' | 'idle'
```

Profiles: `default` is today's bot. `human` pays for travel (the walk to the stop plus 8 s), obeys the
device rules and walks every loop it records. `afar` never returns to an inaugurated place. `engaged`
goes in person whenever something pays for being there (from M4: only first times). `squat`, `villa`
and `idle` are 01's probes (`core\tmp\audit\`). `farm` arrives with M3.

Acceptance.

- Default bot: every gate within 2 minutes of the M0 baseline.
- `--profile human`: Mars at most 8 minutes after the default; at most 30 trips; at most 4 hand-recorded
  circuits (today every hire is one: 84 in the 00:41 run).

#### M2 · The tree (M; today's economy)

Gates ask for places, places ask for their goal, and every lock says what it needs.

| # | File | Change |
|---|---|---|
| 1 | new `src/config/capabilities.ts` | `CAPS`: one row per place, from section 5 and the JSON's `places` |
| 2 | `src/sim/clients.ts` `LocalState` (`:87`) | `goal: number` (dog-points) and `cap: boolean`. The crater bases have their own `LocalState` already (`state(id)`) |
| 3 | `src/sim/local.ts` `pay` (`:358`), `craterPay` (`:282`), `canBuyInfra` (`:293`), `canBuyCraterInfra` (`:263`), `setTag` (`:321`), `walkBonus` (`:405`), `adopt` (`:606`), `stepLeap` (`:638`), `stepStorm` (`:705`) | In the pioneer branch, for a dog you deliver yourself (`!auto`): `st.goal += didLocal(dogId) ? 3 : 1`. No division by capacity: a point is a dog. `didLocal(dogId)` is true when the place's rule marked the dog on this walk. Either it carries a tag of any kind but `'tip'`: `'rule'` in most places, `'border'` in the Guayanas, `'plaza'` in Perú, `'comuna'` in Colombia (`tag() > 1` alone would also count La Biela's tip, a café stop that is not Recoleta's rule). Or it is in a new set `did`, which three rules that set no tag fill for the dogs in your pack: Colombia's ciclovía (`walkBonus`), the Moon's hop (`stepLeap`; `ruleMul` is 1 there and on Mars, so `setTag` does nothing) and a storm that ends while you stand at a dome door on Mars (`stepStorm`). `did` is cleared where the tags are (`:384`). Chile's thing is not a delivery: each quiltro adopted adds 3 points in `adopt`. At `CAPS[area].goal` (crater bases: `CRATER_GOAL`) set `st.cap` and push `{ type: 'capability', area, id }`. `canBuyInfra` and `canBuyCraterInfra` are `'locked'` until `st.cap`. Mars' doors take hand walks as today |
| 4 | `src/config/progression.ts` `gate` (`:133`), `PLACES` (`:160`), `NODES` | `gate(era, prev, wait, requires)`; every edge of the table below. `PLACES` rows take an optional seventh element, extra `requires` for the `city:` node. `NodeKind` gains `'part'`. Four parts; `stage:clones` and `stage:espacio` wait 6 → 2 |
| 5 | `src/sim/world.ts` `canAdvance` (`:724`), `canBuy` (`:694`), `canBuyPlace` (`:527`) | One generic check, `missing(nodeId)`, replaces the special cases (Mars at `:698`, country clones at `:700`). `canAdvance` returns `'locked'` when something is missing. `Business.parts: string[]`; `buyPart(id)` |
| 6 | `src/ui/UpgradeBar.ts`; `src/ui/WorldMap.ts` (`:571`, `:601-606`); `src/scenes/HudScene.ts` (local strip, `:189-195`) | The gate button reads "Falta: LA LÍNEA (Caballito)". The map shows each place's capability and goal ("48/80", the string `wmap.walks` at `strings.ts:416` exists) and offers "Inaugurar" only after the goal. Same for crater bases |
| 7 | `src/sim/bot.ts` (`pickArea`, `:654`, `:666`; `options`, `:472`; `shopping`, `:545`; the comment at `:649` says rules are not played) | The bot does everything a purchase now waits for (rule 8 of 10.3). (a) Goals: it stays in the place whose goal is pending and walks plain packs. The filter `a !== 'marte'` at `:666` goes: today the bot never pioneers Mars, so the Cúpula and the trip would never be bought. On Mars it stands at the nearest shelter (`ruleGoal(sim)` gives `{ kind: 'shelter', phase, doors }`) while the phase is `'warn'` or `'storm'`. For a crater base it picks up at that base's doors. (b) A locked gate is not an option and the bot does not save for it; the nodes it is missing inherit its gain. (c) Parts are options of a new kind, each worth a third of its gate's gain. (d) Better: handlers for the cheap `RuleGoal` kinds (`zone`, `spots`, `route`, `canil`, `mate`) |
| 8 | `tests/pace.test.ts`; `tests/local.test.ts` | "Every gate from Palermo on requires an infrastructure, directly or through its parts"; "every capability is named by a later node" (`consumers(area)` is not empty); "the infrastructure is locked until the goal"; "a goal counts dogs: 80 plain dogs or 27 that did the local thing" |
| 9 | tests that pin the old rule | A shared helper `earnGoal(sim, area)` (sets `goal` and `cap`) before every `buyInfra` and `buyCraterInfra` that expects `'ok'`: `tests/local.test.ts:39`, `:111`; `tests/areas.test.ts:256`, `:269`; `tests/craters.test.ts:27`, `:35`, `:195`. `tests/robotEra.test.ts:52` expects `advance()` out of Nordelta to be `'ok'` with money alone: inaugurate Nordelta and Puerto Madero first. `tests/local.test.ts:629-638` expects the trip to Mars to be `'ok'` as soon as the rocket is bought: it now also needs the Cúpula (`infra:marte`) |

```ts
// src/config/capabilities.ts
export type CapKind = 'key' | 'circuit' | 'ticket' | 'rate';
export interface CapDef {
  area: RuleArea; id: CapId; kind: CapKind;
  goal: number;        // dog-points to earn it: 80 (40 on the Moon and on Mars). A dog delivered by hand is 1, 3 if didLocal
  share?: number;      // planned share of ground income when mature (from M3): 0.4; 0.45 Palermo, Luna, Marte; 0.5 Argentina, Brasil
  lift?: number;       // key, ticket, rate: company-wide pay multiplier (used from M3)
  weight?: number;     // circuit: extra demand in every place, as a share of its standard demand (from M3)
  flat: boolean;       // true until its rule ships (M5)
}
export const CAPS: Record<RuleArea, CapDef>;   // RuleArea has no Villa: Villa has no goal, no share and no ceiling
export const CRATER_GOAL = 12;                 // a crater base has 2 or 3 doors (Copérnico 2, Kepler 2, Tycho 3, Shackleton 3)

// src/config/progression.ts
export function consumers(area: AreaId): string[];   // ids of the nodes whose `requires` has infra:<area>: the card's "lo pide" list, and the test
const part = (id: string, era: StageId, minute: number, wait: number, requires: string[]): NodeDef =>
  ({ id: `part:${id}`, kind: 'part', era, requires: [`stage:${era}`, ...requires], minute, wait });

gate('palermo',    'empleados',  2,   ['infra:caballito']);            // wait 3 → 2 came with the celu (M1)
gate('agencia',    'palermo',    5,   ['infra:laboca']);
gate('nordelta',   'agencia',    4,   ['infra:microcentro', 'infra:recoleta']);
gate('robots',     'nordelta',   4,   ['infra:nordelta', 'infra:puertomadero']);
gate('globos',     'robots',     4,   ['infra:argentina', 'infra:belgrano', 'infra:laboca']);
gate('drones',     'globos',     4,   ['infra:bolivia', 'infra:paraguay']);
gate('franquicia', 'drones',     4,   ['infra:brasil', 'infra:uruguay']);
part('clones:pabellon',   'franquicia', 349, 2, ['infra:peru']);
part('clones:incubadora', 'franquicia', 352, 2, ['infra:ecuador']);
gate('clones',     'franquicia', 2,   ['part:clones:pabellon', 'part:clones:incubadora', 'infra:colombia']);
part('espacio:rampa',     'clones',     398, 2, ['infra:guianas']);
part('espacio:tanque',    'clones',     404, 2, ['infra:venezuela']);
gate('espacio',    'clones',     2,   ['part:espacio:rampa', 'part:espacio:tanque']);

// src/sim/world.ts
nodeDone(id: string): boolean;    // 'stage:x', 'infra:a', 'city:a', 'up:x' (level 1 or more), 'dev:x', 'part:x', 'hire'; from M6 'branch:a:n'
missing(id: string): string[];    // the unmet `requires` of a progression node
```

Every capability gets at least one node that names it. Only the gate edges of section 6 can bind; the
others are already guaranteed by the chain and are there so the card can say "lo pide". Generated.

<!--GEN:edges-->
| Capability (place) | Kind | Add `infra:<area>` to the `requires` of | Lands in |
| --- | --- | --- | --- |
| LA LÍNEA (Caballito) | Llave | `dev:celu`, `stage:palermo` | M1, M2 |
| CANILES (Palermo) | Circuito | `up:guarderia`, `dev:guia` | M2, M4 |
| LA POSTAL (La Boca) | Llave | `stage:agencia`, `stage:globos` | M2 |
| CLIENTELA PREMIUM (Recoleta) | Circuito | `stage:nordelta` | M2 |
| FESTEJOS (Belgrano) | Ritmo | `stage:globos` | M2 |
| HORA PICO (Microcentro) | Llave | `stage:nordelta` | M2 |
| CONTRATOS (Puerto Madero) | Circuito | `stage:robots`, `part:robots:serieA` | M2, M4 |
| LANCHAS (Tigre) | Llave | `city:uruguay` | M2 |
| INVERSORES (Nordelta) | Llave | `stage:robots`, `part:robots:serieA` | M2, M4 |
| GIRAS (Argentina) | Circuito | `stage:globos` | M2 |
| TRATO HUMANO (Uruguay) | Tarifa | `stage:franquicia` | M2 |
| ADOPCIONES (Chile) | Circuito | `up:clonMestizo` | M2 |
| ENERGÍA (Paraguay) | Ritmo | `stage:drones` | M2 |
| ALTURA (Bolivia) | Llave | `stage:drones` | M2 |
| HUBS (Brasil) | Llave | `stage:franquicia` | M2 |
| LINAJE (Perú) | Tarifa | `part:clones:pabellon`, `up:clonPalermo`, `up:clonGrandes`, `up:clonCriollos`, `up:clonBarrio` | M2 |
| EL DOBLE (Ecuador) | Llave | `part:clones:incubadora` | M2 |
| URBANISMO (Colombia) | Ritmo | `stage:clones` | M2 |
| PARARRAYOS (Venezuela) | Circuito | `part:espacio:tanque` | M2 |
| PUERTO ESPACIAL (Las Guayanas) | Llave | `part:espacio:rampa` | M2 |
| PASEO LUNAR (La Luna) | Ritmo | `infra:marte` | in the file today |
| COLONIA (Marte) | Final | `up:marte`, `up:domo` | M2, M6 |
<!--/GEN:edges-->

In this milestone a capability's money is still the place's `inaugMul` at the inauguration. The goal
gives the card, the "Inaugurar" button and, for LA LÍNEA, the standard circuits. Each part gives
something small and real: Pabellón shows the Lab's building in Villa, Incubadora shows El Doble's
silhouette, Rampa and Tanque appear at Kourou. Those are four new sprites, the only new art of this
milestone; until they exist a part is a ticked line on its gate's card and nothing waits for the art.

Acceptance.

- Against M1: Palermo and Agencia at most 2.5 minutes later, Nordelta 4, Drones 3; other gates within 2;
  Mars within 5.
- `--profile squat` stops at the Drones gate with the reason `infra:bolivia`. Today it reaches Espacio
  61.6 minutes early.
- Goal time per place: median 1.5 to 4 minutes, none over 6 (new field `summary.goalMinutes`), listed
  for the 22 places and the four crater bases, Mars included. Where the default bot falls outside that
  range, change that place's `goal`, not the rule.
- The run still ends: `up:marte` is bought, which needs the bot's work on Mars and on the parts (item 7).
- Longest wait before `stage:clones` and before `stage:espacio`: 6 minutes or less (14.2 and 10.8 today).
- "Gates get pricier with every stage" (`tests/pace.test.ts:121`) still passes: at wait 2 the Clones gate
  is $1e19 and the Espacio gate $3e19 on today's curve [static].

#### M3 · The economy flip (L; the refit up to minute 300)

Lanes: (a) code, items 1 to 8, 10 and 11; then the fit with snapshots, (b) 35–160, (c) 160–300, (d)
300–480 against the file's own rows and raise-only (the new rows after 300 are M6's, with their
supply).

| # | File | Change |
|---|---|---|
| 1 | `src/sim/clients.ts` `priceMul` (`:163`, line `:166`), `placesMul` (`:352`) | `citiesMul(b)` out; `capabilityMul(b)` in: the product of `CAPS[a].lift` over places whose `cap` is earned |
| 2 | `src/sim/clients.ts` `areaPayMul` (`:192`) | × `circuitMul(b, area)`: 1 + the weights of the capability circuits bought in that area |
| 3 | `src/config/stages.ts` `DISTRICTS[*].payMul` | Starting values from the fold table below; then fitted. The six old city districts take their country's factor |
| 4 | `src/config/local.ts` `INFRA[*].inaugMul`; `src/config/craters.ts` | `inaugMul` → 1. A crater base's ×1.25 applies to the Moon's own pay |
| 5 | `src/sim/clients.ts` `employeeSlots` (`:148`); `src/sim/circuits.ts` | `circuits(b, area)`: `min(4, N*)` before the Coordinador, `N*` after, +2 per inaugurated crater base on the Moon, and never more than the place has shapes (La Boca and Belgrano have 5 today; the Moon 12). Completo counts these and the capability circuits on offer there. `standardCircuits` becomes the chain generator below, for every place: 18 of the 23 put under 90% of their doors on a line with single loops, not seven |
| 6 | `src/config/upgrades.ts` `hireCost` (`:238`); `src/sim/world.ts` | `robotCost(area)`: Villa's first four keep `hireBase × 1.75^n` with n counted over Villa's robots; Villa's fifth and sixth cost `robotCost('caballito')`; everywhere else `nice(0.38 × infraCost(area) / N*)`. The same price buys a capability circuit there (`buyCapCircuit`): in M3 a purchase that adds its weight; its robot and its route come with its rule in M5 |
| 7 | `src/sim/local.ts` `pioneerFloor` (`:245`), `handFloor` (`:348`), `pay` (`:358`), `craterPay` (`:282`), `buyInfra` (`:300`); `EFFECT.boosters` | `handWorth(area)` replaces both floors: on a live ceiling while the place is being opened, on a ceiling frozen in dollars from the inauguration (`buyInfra` sets the new `LocalState.ceiling`). Crater doors use the Moon's. Villa pays the normal walk. `LocalState.floor` stays in the save and is ignored. Propulsores: ×2 goal points |
| 8 | `src/sim/bot.ts` `gainOf` (`:414`), `costOf` (`:455`), `pioneerRate` (`:403`), `handPay` (`:653`) | A place and its infrastructure are worth `placeCeiling`; a hire is worth the bar it adds; a capability circuit is worth its weight; costs come from `robotCost`; `handPay` reads `handWorth`. New profile `farm`: the default bot, except that it never staffs the place before the newest one and hand-walks there whenever no goal is pending |
| 9 | `scripts/pace.ts` | `--fit` (below); the planned sawtooth on the chart; fail the run on any `NaN` or `Infinity` in a sample |
| 10 | `src/config/progression.ts` `CURVE` (`:42-57`); `src/config/capabilities.ts` | The Agencia and Nordelta rows of 8.1, before the fit starts. The four rows after 300 wait for M6. `share` is a field of `CAPS` (M2), because `PLACES` has no row for the Moon or Mars |
| 11 | tests that pin the old rule | `tests/local.test.ts:115` (a walk × `INFRA.brasil.inaugMul`) and `:318` (`inaugMul ≥ 1.15`); `tests/craters.test.ts:129-134` (`placesMul`), `:139-145` (`employeeSlots`), `:219-221` (`pioneerFloor` × 2 with Propulsores); `tests/progression.test.ts:212`, `:217` (four hires on one ladder); and the two mirrors that must move with `DISTRICTS[*].payMul`: `tests/areas.test.ts:175` (`CityDef.payMul`, `config/cities.ts`) and `tests/craters.test.ts:43` (`CRATERS[c].payMul`). New: `tests/circuits.test.ts` "doors on standard circuits", `tests/local.test.ts` "an unstaffed old place pays by hand no more than its frozen ceiling" |

```ts
// Business.capCircuits: Partial<Record<AreaId, CapId[]>>           capability circuits bought, per place
// SimWorld.canBuyCapCircuit(area, cap) / buyCapCircuit(area, cap)   needs the capability earned and the place inaugurated; price robotCost(area)
capabilityMul(b)    = product of CAPS[a].lift over the places whose LocalState.cap is true       // replaces citiesMul in priceMul
circuitMul(b, area) = 1 + sum of CAPS[c].weight over b.capCircuits[area]                         // in areaPayMul
// PlaceDemand gains  ceiling: number; income: number                income: ground income of the last 60 s. ceiling, the bar's "de $X": income / atendida;
//                                                                   while atendida is 0 (no robot yet), placeCeiling(area)
// LocalState gains   ceiling: number                                dollars per minute, set once by buyInfra; 0 before

// what a place is planned to be worth while you open it: its share of everything the ground earns
share(area)           = CAPS[area].share                // 0.4 to 0.5, every one under 1; Villa has none and never gets here.
                                                        // It only sizes hand pay: it stays as planned even where the fit lets a country hold more (8.2)
plannedCeiling(area)  = share(area) / (1 - share(area)) * groundIncomeElsewhere(area)
placeCeiling(area)    = infra(area) ? max(groundIncome(area), st.ceiling)               // frozen: it never follows the empire again
                                    : max(groundIncome(area), plannedCeiling(area))     // live: only while the place is being opened
//   buyInfra(area):  st.ceiling = plannedCeiling(area)  (in the line that sets st.floor today, local.ts:306)
// what a dog walked by hand pays there (per dog; a full pack is `capacity` dogs)
handWorth(area)       = PIONEER.seconds / 60 * placeCeiling(area) * (1 - atendida(area)) / capacity     // PIONEER.seconds = 6
pay by hand           = hasRule(area) ? max(normal walk pay, handWorth(area) * (didLocal(dogId) ? 2 : 1))
                                      : normal walk pay                                                   // Villa
// a crater door pays handWorth('luna'); its own LocalState only counts the goal. didLocal: M2 item 3.
```

`groundIncome` and `groundIncomeElsewhere` read the ledger entries with `src: 'ground'` over the last
60 s: air and engine income are never part of them, which is what ends the squatting exploit.

Why the ceiling freezes. On a live ceiling an inaugurated place you never staff would pay by hand a
share of the whole empire for ever. At a 40% share a pack walked there pays 6 s of two thirds of all
other ground income (0.067 of it, twice that with the local thing), which at the bot's 2 to 6 packs a
minute is 13 to 40% of ground income for walking one old barrio, at any minute of the run. That is
"stay in one place" again. The live formula also divides by zero where a share is 1 (the JSON gave
Villa 100%) and has no number at all for the Moon and Mars, which have no row in `PLACES`. Frozen at
the inauguration, a hand walk in an old place is worth what it was worth that day, and the growth
of the next minutes makes that small. `--profile farm` (item 8) is the test: it must never be ahead of the default bot.

**The circuit generator** (item 5; `src/sim/circuits.ts`, pure, tested without Phaser). Measured on
today's maps with a probe that calls the sim's own `checkRoute` and `findPath`. Its 1,769 doors are
the 1,759 of section 5 plus the 10 of the four crater bases, which stand on the Moon's map (so the
Moon counts 25 here):

| | Doors on a line, of 1,769 | Places under 90% |
|---|---|---|
| The best `N*` single shapes per place (the old plan) | 934 (53%) with loops only; 949 (54%) with lines | 18 of 23 |
| `N*` chains from the generator below | 1,643 (93%) with loops only; 1,714 (97%) with ALTURA's lines | 4: Belgrano 72%, Bolivia 88%, Perú 82%, the Moon 64%. Until ALTURA (247) also Chile 71% and Nordelta 86% |

1. Shapes. One per block: its loop (`blockLoop`, `bot.ts:39`) when `checkRoute` accepts it, it stays
   in the place and at least one door is within `routeReach`. Once ALTURA is earned, a block with no
   valid loop gives an "ida y vuelta" line instead: `[a, b, a]` along its south vereda (doors are
   always on the south side, `clients.ts:238`), from one tile before the block to one tile past it,
   stretched up to four tiles each way until `checkRoute` accepts it. A block with neither gives no
   shape.
2. Order. Start at the top-most shape (the left-most of those); then always the nearest shape not yet
   taken, centre to centre.
3. Cut. `N = min(N*, shapes)`. Walk the order and close a group when its doors reach the doors still
   to place divided by the groups still to make, or when only one shape per remaining group is left.
   The groups come out with about the same number of doors.
4. Circuit. A group's circuit walks each of its shapes in full from the shape's first point, goes to
   the next shape's first point along `findPath` (radius 5), and after the last shape comes back
   along the same connectors, so it closes where it started. A group of one shape is that shape. If a
   chain fails `checkRoute`, the group falls back to its single shape with the most doors.
5. Every circuit must pass `assignRoute`'s own checks (`world.ts:950`). All 147 of today's do, and
   they put every door of every valid shape on a line.

The four places still under 90% are short of blocks or have doors on verges no loop reaches; those
doors are what rutas de autor are for (4.5), and the fit prices the place on the doors it has on a
line. Laps get long (up to 10,800 px in Brasil): the fit reports `atendida` at Completo per place,
and a place under 0.6 gets two more circuits (`N* + 2`, at the same robot price) before its `payMul`
is touched. Test (`tests/circuits.test.ts`): with ALTURA earned, the doors on standard circuits are
at least 90% of the doors in every place except the four above, which hold today's numbers; every
circuit passes `checkRoute` and stays in its area.

**Starting values: the fold.** Today a place gives its own `payMul` and a global `inaugMul`. Keep the
part of the global multipliers that the capabilities now give, and fold the rest into the place's own
pay: `payMul'(p) = payMul(p) × Π inaugMul / (Π lift × (1 + Σ w))`, over the places inaugurated up to p. A
place that is Completo on the day it matures then earns what it earns today, and older places stop
being lifted by newer ones. The lifts multiply to ×66 (1.82 OOM) and the circuit weights add up to ×3.1
(0.49 OOM), against 04's plan of 1.89 and 0.45. Mars also takes the ×1.95 of the three crater bases
inaugurated before it, whose ×1.25 stops being global. The last column is strictly increasing, as
`tests/pace.test.ts:163` asks. Generated.

<!--GEN:fold-->
| Place | payMul today | inaugMul today | Company lift (or circuit weight) | Fold so far | payMul to start the fit from |
| --- | --- | --- | --- | --- | --- |
| Caballito | 1.6 | ×1.15 | ×1.2 | ×0.958 | **1.53** |
| Palermo | 2.5 | ×1.3 | +0.3 (circuit) | ×0.958 | **2.4** |
| La Boca | 3 | ×1.15 | ×1.25 | ×0.882 | **2.64** |
| Recoleta | 4 | ×1.2 | +0.4 (circuit) | ×0.809 | **3.24** |
| Belgrano | 5 | ×1.2 | ×1.15 | ×0.844 | **4.22** |
| Microcentro | 7 | ×1.25 | ×1.3 | ×0.812 | **5.68** |
| Puerto Madero | 9 | ×1.25 | +0.4 (circuit) | ×0.821 | **7.39** |
| Tigre | 12 | ×1.3 | ×1.2 | ×0.89 | **10.7** |
| Nordelta | 20 | ×1.5 | — | ×1.33 | **26.7** |
| Argentina | 30 | ×1.5 | +0.3 (circuit) | ×1.75 | **52.6** |
| Uruguay | 40 | ×2 | ×1.5 | ×2.34 | **93.4** |
| Chile | 60 | ×2 | +0.3 (circuit) | ×4.15 | **249** |
| Paraguay | 80 | ×1.5 | ×1.5 | ×4.15 | **332** |
| Bolivia | 90 | ×1.5 | ×1.2 | ×5.19 | **467** |
| Brasil | 140 | ×3 | ×1.4 | ×11.1 | **1560** |
| Perú | 300 | ×2 | ×1.5 | ×14.8 | **4450** |
| Ecuador | 350 | ×1.5 | ×1.2 | ×18.5 | **6490** |
| Colombia | 450 | ×2 | ×1.5 | ×24.7 | **11100** |
| Venezuela | 550 | ×1.5 | +0.4 (circuit) | ×32.3 | **17800** |
| Las Guayanas | 700 | ×1.5 | ×1.2 | ×40.4 | **28300** |
| La Luna | 2000 | ×3 | ×2 | ×60.6 | **121000** |
| Base Copérnico | 2100 | ×1.25, the Moon's own from M3 | — | ×60.6 (the Moon's) | **127000** |
| Base Kepler | 2250 | ×1.25, the Moon's own from M3 | — | ×60.6 (the Moon's) | **136000** |
| Base Tycho | 2400 | ×1.25, the Moon's own from M3 | — | ×60.6 (the Moon's) | **145000** |
| Base Shackleton | 2600 | ×1.25, the Moon's own from M3 | — | ×60.6 (the Moon's) | **158000** |
| Marte | 5000 | ×3 | — | ×355 | **1770000** |
<!--/GEN:fold-->

**The fit.** One number per place, in chain order, with snapshots:

```
skyTarget(m) = the Sky column of 8.3 for the half-hour of m, as a fraction (incomeShare.target in the JSON)
for p in PLACE_CHAIN, then luna, the crater bases, marte:
  resume from the snapshot taken when city:p was bought; play to m = infra minute of p + 6
  T = targetIncome(m) × (1 − skyTarget(m))            // what everything except the sky is planned to earn
  I = income at m without the sky (60 s window: hand + ground + engine)
  g = ground income of p in that window
  f = clamp(1 + (T − I) / g, 0.5, 2)                  // in M3, for places that open after minute 300: clamp(…, 1, 2)
  payMul_p ← max(payMul_p × f, 1.05 × payMul of the place before p)
  repeat up to 3 times or until |I / T − 1| < 0.1
  report g / ground income of all places; warn if it leaves 0.35–0.55 (0.35–0.70 for Paraguay to Colombia)
```

- The sky is left out on both sides. Fitted against total income, the ground of 240–330 would be
  pushed down to the 0.5 clamp by air units that earn 50 to 85% of income there today, and the fit
  would report the air thread's balance as a ground problem. If the measured sky share is more than
  10 points from its target, the run says so; that number is the air thread's to fix (section 11).
- The floor of 1.05 × the place before keeps "pays more in every new place" true
  (`tests/pace.test.ts:163`), which a free clamp of 0.5 can break between two neighbours.
- `--fit` changes numbers in memory and prints a table; it writes no source file. In memory it sets
  `DISTRICTS[d].payMul` for every district of p (the six old city districts scale with their
  country, as in item 3) and the two mirrors the tests compare with it: `CityDef.payMul`
  (`config/cities.ts`) and `CRATERS[c].payMul` (`config/craters.ts`). A person or an agent copies the
  printed table into those three files in one change.
- The snapshot is the one `--snap` writes (`pace.ts:39`), kept in memory at the moment `city:p` is
  bought. The Moon and Mars have no `city:` node: theirs is taken 6 minutes before their infra minute
  (410 and 444).
- Places that open after minute 300 are fitted raise-only in M3, against the file's own rows. Their
  real fit is M6's, when their rows and what those rows sell exist.

A share that wants to leave its window means the era lacks things to sell (8.2). Between Paraguay and
Colombia the window is wide on purpose: that is the first thing that fills the hole of 8.2. Beyond
it, do not force the place: add supply, ask the air thread for more `skyWeight`, or lower the row, in
that order. Then repeat the usual loop of `ECONOMY.md` ("How to rebalance") per era.

Acceptance.

- Gates up to Franquicia within 3 minutes of plan once the air ask is in. Before it is in, none later
  than plan + 3, and the minutes by which Globos, Drones and Franquicia come early are written down as
  the sky's.
- Clones, Espacio and Mars no later than in M2's run + 3 minutes (their rows change in M6).
- No stretch over 5 minutes without a purchase between minutes 10 and 300, and at least one purchase
  every 2 minutes on average in every 10-minute window there.
- Hands within 8 points of the targets of 8.3 in every window. Newest place 35 to 55% of ground income 6
  minutes after its inauguration (up to 70% from Paraguay to Colombia).
- `--profile villa` stalls by Agencia. `--profile squat` earns nothing extra from air income.
  `--profile farm` is never ahead of the default bot at any gate.
- No `NaN` or `Infinity` in any sample of `pace.json` (the run fails on one).
- On-site time 35 to 55% of the run (`summary.onSite`). `atendida` at Completo is reported per place.
- Sky share reported per half-hour; at most 35% in any of them once the air ask is in (section 11).
- "Pays more in every new place" (`tests/pace.test.ts:163`) passes unchanged: the fold and the fit keep
  `payMul` strictly increasing. The tests of item 11 are rewritten in this milestone.

If the fit does not converge in a place, keep M3's code, keep that place's value from the fold table,
widen that era's tolerance to 6 minutes and write it in `ECONOMY.md`. Do not go back to today's
economy: M4's hiring policy, the Serie A card, the Completo star and the branch ladder of M6 all need
M3's rules (flat robot prices, the bar), though not its exact numbers.

#### M4 · La compu and GuauSap (M; written beside M3, accepted on top of it)

It needs M3's economy: the hiring policy and the Serie A card count Cubiertos, which are cheap only
with flat robot prices, and the bar's dollars are M3's ceiling.

| # | File | Change |
|---|---|---|
| 1 | `src/config/progression.ts` | `dev:guia` (58, wait 1, requires `dev:celu` and `infra:palermo`), `dev:compu` (78, 2.5, requires `dev:guia` and `stage:agencia`), `dev:oficina` (128, 2, requires `dev:compu` and `stage:nordelta`), with the waits taken out as in 4.4 (infra:palermo 4 → 3; Agencia gate 5 → 3; Nordelta gate 4 → 2.5; guardería 4 → 2.5) |
| 2 | new `src/sim/inbox.ts` | Items, caps and rewards below |
| 3 | `src/sim/world.ts` | `policy` per place, `reserve`, `stepPolicy()`: from the Coordinador, buy the next robot of a place under its policy when `money − reserve ≥ cost` |
| 4 | new `src/sim/stars.ts`; `src/sim/empire.ts` `Legacy` (`:22`) | `stars(sim, area): 0..5`; first-time stars kept in `Legacy` |
| 5 | `src/config/progression.ts`; `src/sim/world.ts` | The Serie A card is a part like M2's four, with no price: `{ ...part('robots:serieA', 'nordelta', 158, 0, ['infra:nordelta', 'infra:puertomadero']), priced: false }`, and `stage:robots` requires `part:robots:serieA`. `buyPart` is `'locked'` for it until five inaugurated places are Cubiertos, then it is free and you sign it on the gate's card. The lock reads "Falta: Serie A (3/5 lugares cubiertos)" |
| 6 | `src/sim/world.ts` (`startRecording`, `:897`; `assignRoute`, `:950`) | `startTrial(employee)`: 60 s on the recorded route against the 60 s before it on its standard circuit, both measured as the place's ground income (`groundIncome(area)`), not the robot's, so a route that only takes doors from its neighbours gains nothing; keep it if better; `Employee.author` |
| 7 | new `src/ui/Guia.ts`, `src/ui/Compu.ts`, `src/ui/Inbox.ts` | La Guía is `WorldMap.ts` with named links and `sim.missing()` on every lock. The planilla: one row per place with stars, bar, n/N, next robot and its payback, policy; "Contratar todo lo que alcance". Paper kit and pagers exist |
| 8 | `src/sim/bot.ts` (`options`, `:472`; `gainOf`, `:414`) | Devices are options of a new kind with a gate's gain (`income()`), so the bot saves for each as it does for a gate; the same rule buys the celu (M1) and the three devices of M6. It signs the Serie A card when it can. It accepts the pedidos it can meet, sets every inaugurated place to "hasta completo" and answers everything from the desk. `engaged` goes in person only when it is a first time (a place's first fiesta, a type's first answer); `afar` never goes |

```ts
// src/sim/inbox.ts
export type Reward = { seconds: number } | { item: 'figurita' | 'megawatt' | 'carga'; n: number };   // megawatt and carga from M5b
export type Verb = { do: 'hire' | 'inaugurate' | 'go' | 'branch' | 'equip'; area: AreaId };
export type InboxItem =
  | { kind: 'estado'; id: number; t: number; area: AreaId; text: StringKey; verb?: Verb }
  | { kind: 'pedido'; id: number; t: number; area: AreaId; breed?: BreedId; tier?: number; count: number; done: number;
      deadline: number; reward: Reward; state: 'offered' | 'active' | 'done' | 'expired' }
  | { kind: 'oportunidad'; id: number; t: number; area: AreaId; type: 'vip' | 'seBusca' | 'sinColectivos' | 'carpinchos';
      deadline: number; reward: Reward; answered?: 'afar' | 'here' }
  | { kind: 'fiesta'; id: number; t: number; area: AreaId; starts: number; ends: number; name: StringKey };
export const INBOX = {
  feedGap: 10, slipGap: 90, maxSlips: 3,
  pedidosOffered: 3, pedidosActive: 2, pedidoEvery: [240, 360], pedidoSeconds: [20, 40],
  oportunidadEvery: [480, 720], oportunidadSeconds: 18, oportunidadFirstHere: 2, quietAfterOpening: 300,
  fiestaEvery: 720, fiestaLength: 180, fiestaNotice: 120, fiestaSeconds: 105, fiestaFirstHere: 45, todoCompleto: 1.25,
} as const;
// oportunidadSeconds: the same from afar or in person. oportunidadFirstHere: x2 the first time each type is answered in person.
// fiestaSeconds: paid by itself, x the host's atendida. fiestaFirstHere: +45 s the first time you attend a fiesta in that place.
// Legacy.firsts: { fiestas: AreaId[]; oportunidades: string[] }   what has already paid its first time (kept through Jubilarse)
// The host (from M5a): the inaugurated place that has waited longest; one that never hosted goes first, oldest first.
// companyIncome(b, now) = the ledger entries with src 'ground' or 'sky' over the last 60 s, per minute. No hands, no engine.
// rewards in seconds are paid as  seconds / 60 × companyIncome(b, now), booked as src: 'engine'
// SimWorld.policy: Partial<Record<AreaId, 'manual' | 'cubierto' | 'completo'>>;  SimWorld.reserve: number
// Employee.author?: { stars: 1 | 2 | 3; gain: number }
```

Acceptance.

- `--profile afar` and `--profile engaged` both reach Mars within 3 minutes of the default. In an
  economy that grows this fast 10% more income is about one minute, so a looser bound would show
  nothing.
- What being there paid, in seconds of company income over the run (`summary.presenceSeconds`, new): 0
  for `afar`; for `engaged` at most 1,107 (23 first fiestas × 45 s and four first answers × 18 s; the
  fiestas count from M5a).
- Slips shown per hour at most 40; at no time more than 3 on screen (asserted in a test of `Inbox`).
- Engine income: pedidos about 5% of company income from minute 78, and 8% with oportunidades from 128,
  each within 3 points. The fiesta of M5a brings it to the targets of 8.3.
- One `--fit` pass at the end (the engine adds income): every gate within 3 minutes of M3's run.

#### M5 · Capability rules, in two batches (M each)

One file per rule in `src/sim/caps/`. When a rule ships, `CAPS[area].flat` becomes `false` in the same
change.

```ts
export interface CapRule {
  id: CapId;
  step?(sim: SimWorld, dt: number): void;                                    // clocks: mediodía, fiestas, links, storms
  payMul?(sim: SimWorld, c: Client, dogId: number, auto: boolean): number;   // per walk: canil, postal, boutique, mate
  estimate(sim: SimWorld): number;                                           // its average factor now, for the bot and the fit
}
```

| Batch | Rules | Reuses |
|---|---|---|
| a · Buenos Aires (v1) | CANILES (dogs through a canil ×2), LA POSTAL (tips at landmarks), Boutique (CLIENTELA PREMIUM), the fiesta (FESTEJOS), mediodía and express walks (HORA PICO), abonos (CONTRATOS), cadena circuits (LANCHAS), Semilla (INVERSORES) | The canil rects, 198 landmarks, tiers, the dragon and tango sprites, the avenue lights, 128 buildings of 5 floors or more, the island |
| b · Sudamérica and the Moon (after v1, or beside M6 and M7) | Links (GIRAS), the mate at the door (TRATO HUMANO), a second dog per home (ADOPCIONES), megawatts and Turbina (ENERGÍA), helipad stops, and ORUGAS as Brasil's second infrastructure at 285 (`up:orugas`, requires `infra:brasil`) (HUBS), the registry (LINAJE), the ciclovía and taller blocks (URBANISMO), cargas (PARARRAYOS), landed packs (PASEO LUNAR) | Every one is that place's existing rule (`RULES`, `config/local.ts`) |

ALTURA is not in batch B: its "ida y vuelta" lines are part of the circuit generator from M3, and its
×1.2 stays as its number. Batch B's order when there are hands: megawatts, links, the second dog,
cargas, then the rest (10.1).

Acceptance, per rule: over a 20-minute run from a snapshot (`--from`), `estimate()` and the measured
average are both within 25% of the flat number; every gate within 3 minutes of the run before it.
M5a ends with one `--fit` pass: eight rules that may each sit up to 25% from their flat number add up.

#### M6 · Late-game verbs (M–L)

| # | File | Change |
|---|---|---|
| 1 | `src/config/progression.ts` | `dev:sala` (228, requires `dev:oficina` and `stage:globos`), `dev:manual` (302, requires `dev:sala` and `stage:franquicia`), `dev:mision` (413, requires `dev:manual` and `stage:espacio`), waits 3, taken out as in 4.4. `NodeKind` gains `'branch'`: 42 nodes, built by the helper below. `up:firu<País>` gains `requires: ['branch:<area>:2']`. `lv('domo', 'espacio', 452, 0.5, 1.35, ['infra:marte'])` |
| 2 | `src/config/upgrades.ts` (`UPGRADES`, `:82`; `level('galpon', STAGE.robots, 8)`, `:117`) | `level('domo', STAGE.espacio, 15)`. Galpón 8 → 10: two more robot models, a knob for the Franquicia era |
| 3 | `src/sim/clients.ts` `areaPayMul` (`:192`); `src/sim/world.ts` | `Business.branches`; `canBuyBranch(area, rung)`: the node's `requires`, the place Completo, the rung below. Rung I ×1.6 local. Rung II: the place stays on "hasta completo" for good (it buys each later capability circuit with your money, above the reserve), leaves the planilla's active rows and pays regalías at each mediodía |
| 4 | `src/sim/world.ts` `canBuy` (`:694`); `src/sim/clients.ts` | `up:marte` needs `infra:marte` and `domo` at 15. A dome is the next Mars door in client order: `Business.domes[k]` is the breed chosen for door k (default: the breed that home has), and robots on Mars pick up only at domed doors; by hand every door works from the landing. The first `up:cohete` is `'locked'` unless `sim.area === 'guianas'` (anywhere in the Guayanas; the pad is the Rampa's sprite). `Business.lab` is set the first time `sim.area === 'villa'` after the Clones gate: arriving is the visit, and the Pabellón stands by Villa's spawn (`world/map.ts:397`). `up:clonacion` and the five lines are `'locked'` before that |
| 5 | `src/sim/world.ts`; `src/sim/local.ts` | `Business.doble`: level 1 (EL DOBLE earned) replays a ruta de autor in one place; level 2 (the Lab open): sent to one opened place or crater base whose goal is pending, it adds that goal's size / 360 points a second, so the goal is done in 6 minutes. One place at a time. It answers nothing: events pay the same from the desk |
| 6 | `src/ui/Compu.ts`; `src/sim/inbox.ts` | The Lab as a tab once opened in person; the Cuenta regresiva: six items, each −5% on `up:marte`. With the Sala, a switch "aceptar pedidos": an offer for a place that is Cubierto becomes active by itself while fewer than two are active (accepting costs nothing, so by 228 it should not cost a key either) |
| 7 | `src/scenes/WorldScene.ts`; `src/sim/save.ts` | El último paseo. A small log of the minute each place opened, for the line it draws |
| 8 | `src/i18n/strings.ts` (`up.firu<País>.desc`, `:332` on); `src/scenes/WorldScene.ts` (`FIRULAIS_LOOK`, `:61`, used at `:826`) | "Clonar <País>: un clon por casa. Sus paseos pagan x2.", "Adopción masiva", "Sucursal", "Franquicia", "Cúpula n.º k". The same-mutt look goes: pedidos by breed and the razas star need each home's own breed |
| 9 | `src/sim/bot.ts` (`options`, `:472`; `gainOf`, `:414`; `pickArea`, `:654`) | Rule 8 of 10.3. (a) After the Clones gate the bot travels to Villa once, before anything else (the Lab). (b) It is in the Guayanas when it buys the first `up:cohete`. (c) Devices by M4's rule. (d) A dome is an option worth `placeCeiling('marte') / 15`. (e) A branch rung is an option: rung I is worth 0.6 × that place's ground income; rung II is worth its regalía plus a third of rung III's gain where the country has one. (f) `afar` sends El Doble to every pending goal once the Lab is open and goes itself only to the Guayanas (the first launch) and to Mars |
| 10 | `src/config/progression.ts` `CURVE` (`:42-57`) | The four rows after 300 of 8.1. Then one `--fit` pass from the 160 snapshot, Argentina to Mars: Sucursales start at 200 and the Sala at 228, so 160–300 moves too |
| 11 | tests that pin the old rule | `tests/local.test.ts:629-638` buys the rocket standing in Villa and then the trip: move the walker to the Guayanas, and buy the 15 domes before `canBuy('marte')` is `'ok'`. `tests/craters.test.ts:189-204` buys Chile's clone right after its infrastructure: it now needs `branch:chile:2`. New: "42 branch nodes, each after what it requires" (the tree tests of `tests/pace.test.ts:57-80` cover them once they are in `NODES`), "a dome puts one door on the robots' lines", "the Lab opens on arriving in Villa after Clones" |

```ts
// src/config/progression.ts: the branch ladder as 42 nodes (rungs I and II of the 21 places on Earth).
// Built after the other nodes exist, because the price reads price('infra:<area>').
const BA: AreaId[] = [...BARRIO_IDS, 'tigre', 'nordelta'];                    // Villa and the nine barrios
const eraAt = (m: number): StageId => ERA_ROWS.filter((r) => r.start <= m).at(-1)!.era;
const infraOf = (a: AreaId) => node(`infra:${a === 'villa' ? 'caballito' : a}`);   // Villa has no infrastructure: Caballito's price
const rung = (a: AreaId, n: 1 | 2): NodeDef => {
  const ba = BA.includes(a);
  const minute = n === 1 ? (ba ? 348 : Math.max(200, infraOf(a).minute + 12)) : (ba ? 349 : Math.max(303, infraOf(a).minute + 14));
  const cost = nice((n === 1 ? 0.4 : 0.1) * price(infraOf(a).id));
  const requires = n === 1 ? [...(a === 'villa' ? [] : [`infra:${a}`]), ...(ba ? ['infra:colombia'] : [])] : [`branch:${a}:1`, 'dev:manual'];
  return { id: `branch:${a}:${n}`, kind: 'branch', era: eraAt(minute), requires: [`stage:${eraAt(minute)}`, ...requires],
    minute, wait: cost / targetIncome(minute, true), cost };
};
// NODES gains  ['villa', ...PLACE_CHAIN].flatMap((a) => [rung(a, 1), rung(a, 2)])
// Rung I: Argentina 200, Uruguay 207, Chile 224, Paraguay 244, Bolivia 259, Brasil 282, Perú 324, Ecuador 342, Colombia 359,
//         Venezuela 380, Guayanas 402; Villa and the barrios 348 (after URBANISMO, 347).
// Rung II: 303 for Argentina to Brasil (after El Manual, 302), Perú 326, Ecuador 344, Colombia 361, Venezuela 382,
//          Guayanas 404; Villa and the barrios 349. Every rung III (`up:firu<País>`, 361 to 406) is planned after its rung II.
// "Completo" and "the rung below" are not nodes: SimWorld.canBuyBranch checks them.

// Business.branches: Partial<Record<AreaId, 0 | 1 | 2 | 3>>
export const BRANCH = { sucursal: 1.6, clon: 2, regaliaSeconds: 0.5 } as const;
export const DOBLE = { perStar: 0.015, goalSeconds: 360 } as const;
// Business.doble: { area: AreaId | CraterId | null; level: 0 | 1 | 2 };  Business.domes: BreedId[];  Business.launches: number;  Business.lab: boolean
```

Acceptance.

- No stretch over 5 minutes without a purchase after minute 300 (today: 11 walls, 83.7 minutes).
- At least 40 purchases in each of hours 6, 7 and 8, counting only those that cost 0.1 minutes of
  income or more (`waitAtIncome ≥ 0.1` in `pace.json`: today 18, 32 and 48; every purchase counted,
  23, 32 and 48). Forty-two branch rungs at pennies must not pass this by themselves.
- Income between ×0.5 and ×2 of plan throughout the last 30 minutes (today ×14 at 465).
- Mars at 478 ± 4. `summary.neverBought` is empty (today `up:firuEcuador`, `up:firuGuianas`).
- The run ends: the bot opened the Lab, launched from the Guayanas and bought the 15 domes (item 9).
  `--profile afar` ends within 6 minutes of the default with El Doble doing the goals after Clones.

#### M7 · Jubilarse (M)

| # | File | Change |
|---|---|---|
| 1 | `src/config/empire.ts` `PRESTIGE` (`:70`); `src/sim/empire.ts` `bonesFor` (`:74`) | The log law. `PRESTIGE_POWER` (`progression.ts:70`) goes, with its uses in the pace report (`pace.ts:150`, `:179`, `:352`) |
| 2 | `src/sim/empire.ts` `Legacy` (`:22`); `src/sim/save.ts` `retiredSave` (`:142`) | Keep `known`, `stars`, `routes`, `generation`. A new run after a retirement starts with the celu; the compu is offered at the first inauguration |
| 3 | `src/sim/local.ts` `canBuyInfra` (`:293`) | A known place skips the goal; its capability is given at the inauguration |
| 4 | `scripts/pace.ts` | `--bones <n>` and `--runs <k>` (retire at Mars, or at a minute with `--retire-at`, and play again); bones per hour in the report |
| 5 | `src/ui/panels.ts` | The diploma, from the stats at `:85-109`; the sign "2.ª generación" |
| 6 | tests that pin the old law | `tests/empire.test.ts:65-67` (`bonesFor(PRESTIGE.scale)` is `PRESTIGE.k`; `k` goes) and `:105-110` (`bonesFor` with one argument): rewrite on the log law (`bonesFor(scale × 10, false, 0)` is 1, `× 1000` is 3, Mars adds 6). `:68-69` and `:174` build a `Legacy` from three fields: the new fields get defaults in one helper (`emptyLegacy()`), also used by the save migration |

```ts
export const PRESTIGE = { minStage: STAGE.robots, scale: 2e10, marsBonus: 6, starsPerBone: 10, mulPerBone: 0.1 } as const;
export function bonesFor(earned: number, mars: boolean, newStars: number): number;
//  max(0, floor(log10(earned / scale))) + (mars ? marsBonus : 0) + floor(newStars / starsPerBone)
export interface Legacy { bones: number; retirements: number; earned: number; known: AreaId[];
  stars: Partial<Record<AreaId, number>>; routes: Partial<Record<AreaId, Vec[]>>; generation: number;
  firsts: { fiestas: AreaId[]; oportunidades: string[] } }   // stars and firsts exist from M4; M7 adds the rest
```

Acceptance.

- `bun run pace --bones 21`: Mars between 180 and 230 minutes. `--bones 42`: between 130 and 170.
- `--runs 2 --retire-at 300` earns fewer bones per hour than `--runs 2`.
- A retired save loads with its known places and routes (`tests/saveMigration.test.ts`).

---

## 11. Asks to the other threads

### To the air thread (Globos and Drones)

The core proposal does not work between minutes 240 and 330 unless air income is bounded by the ground:
air is 50, 85, 52 and 51% of income in the four half-hours from 240 [measured], and it grows whether or
not a single place is staffed.

| # | Ask | Detail |
|---|---|---|
| 1 (form A, preferred) | Sky income is bounded by what the ground serves | In `bookEmpire` (`sim/world.ts:468`): air income per minute ≤ `skyWeight ×` the ground income of the places on Earth over the last 60 s, with `skyWeight` 0.45 after Globos and 0.65 after Drones [proposed]. Units beyond that idle. A full sky is then about 24% and 31% of income, just above the targets of 8.3, and its share falls by itself once the Moon and Mars carry the ground. Units, producers and milestones stay as they are; the bar of each place shows a sky segment |
| 1 (form B, minimum) | A planned air share per era, in `progression.ts`, that pace reports against | Targets of 8.3: 11, 22, 28, 25, 23, 22, 19, 9, 4% by half-hour from 210. Hard limit 35% in any half-hour |
| 2 | Hand pay never reads air income; engine rewards do | Hand pay: done on this side by `groundIncome` (M3). Inbox rewards are paid in seconds of company income, which is ground + sky (4.6): with the sky bounded by coverage (ask 1) that keeps events tied to places, and a fiesta is still multiplied by its host's `atendida`. Please keep air booked with `src: 'sky'` |
| 3 | Two tiers that honour the user's seeds | "Globos de altura": balloons serve the high places only with Bolivia's batteries; requires `infra:bolivia`, planned 247 or later. "Despacho de drones": drones deliver from hubs; requires `infra:brasil`, planned 270 or later |
| 4 | Producers priced by nodes | `unit:taller` and `unit:hangar` are `priced: false` today; a `wait` each lets pace see them as walls or not |
| 5 | If form A is taken | The Drones row becomes 2.4 OOM/h and Franquicia 1.06e17 at 2.3 (8.1); tell the owner of `progression.ts`. That only moves growth between two rows. With the sky held to its share the ground lacks about 1.4 OOM between 220 and 355 (8.2): the six countries of that stretch take it by maturing at up to 70% of ground income, and if that is not enough the next knob is yours, a higher `skyWeight` |

**If the answer is no, or late** (plan B; nothing below needs the air thread).

1. M0, M1 and M2 do not depend on it. With M2, gates ask for places, so the air units cannot carry a
   player past the Drones gate whatever they earn (`--profile squat` stops there).
2. M3 fits the ground to its planned share either way: the fit leaves the sky out on both sides. While
   the sky is unbounded, income in 220–330 is above the curve by what the sky earns over its target,
   and Globos, Drones and Franquicia come early by the minutes M3's acceptance writes down.
3. If the no is final, raise the rows of Globos, Drones and Franquicia to the measured total so those
   three gates land on their minutes again. No place changes its pay or its order.
4. What is lost: for about 90 minutes a new place moves the wallet less than a balloon does. Places
   stay necessary (every gate names one) and about a fifth of income, the engine, still scales with
   coverage, but "money follows demand" is not true in that stretch. That is the user's decision 3,
   and they should make it knowing this.

### To the late-game thread (Clones, Espacio, the curve after 300)

| # | Ask |
|---|---|
| 1 | Keep every id (`up:clon*`, `up:firu*`, rocket parts, craters). Names and conditions change, not ids |
| 2 | `up:firu<País>` is the top rung of the branch ladder. Its label can stay "Clonar <País>"; its text becomes "un clon por casa" (every home's dog gets a clone of its own breed) and the same-mutt look goes (`FIRULAIS_LOOK`, `WorldScene.ts:61`), because pedidos by breed and the razas star need the breeds. Reprice Ecuador's and the Guayanas' (never bought in the 00:41 run) |
| 3 | The four breed lines need `infra:peru`. `up:clonMestizo` needs `infra:chile` and is shown as "Adopción masiva" |
| 4 | Twelve strings a player reads still say "Firulais": `strings.ts` ES `:239, :245, :255, :267, :268`, EN `:805, :811, :821, :833, :834`, and the Mestizo's album line in `breedStrings.ts:40`, `:137`. The rule is breed names only. "Firulaisear" survives only in comments and ids (`world.ts:699`, `isFiru`, `FIRULAIS`, `firulaised`), which no player sees and which can stay; `breeds.ts:109` maps the old breed id for saves and must stay |
| 5 | Clones and Espacio gates: three payments of 2 instead of one of 6 (M2) |
| 6 | Propulsores doubles pioneer goal points instead of pioneer pay (M3). A crater base's ×1.25 becomes the Moon's own (M3) |
| 7 | `up:marte` needs `infra:marte` (M2) and 15 domes (M6). The bot's rule "bought the moment it's affordable" (`shopping`, `bot.ts:545`) stays, but two things must change for the run to end: today the bot never pioneers Mars (the filter at `bot.ts:666`; M2 item 7) and values an upgrade it does not know at 1% of map income (`gainOf`, `bot.ts:414`), so domes would be bought last or not at all (M6 item 9) |
| 8 | Leave the curve rows after 300 as they are until M6; then the rows of 8.1, together with what they sell |

### To the owner of `progression.ts` and the bot

| # | Ask |
|---|---|
| 1 | `NodeKind` gains `'device'`, `'part'`, `'branch'`. `requires` is enforced by one generic check in the sim (`missing`) |
| 2 | `gate()` takes extra `requires`. `PLACES` rows gain optional extra `requires` at M2. `share` lives in `CAPS` (M2), not in `PLACES`, which has no row for the Moon or Mars |
| 3 | `blockLoop`, `blockRank` and `hireIn` move from the bot to `sim/circuits.ts` and `SimWorld.hire` |
| 4 | The bot does whatever a purchase newly waits for, in the same milestone (rule 8 of 10.3): it waits for Uruguay's mate (M0); buys the celu (M1); does every goal, Mars and the crater bases included, and buys the parts (M2); buys the devices and signs the Serie A card (M4); opens the Lab in Villa, launches from the Guayanas, buys domes and branch rungs (M6). It plays `RuleGoal`s, at least the cheap kinds |
| 5 | Profiles: `default`, `human`, `afar`, `engaged`, `squat`, `villa`, `idle`, and `farm` (M3: hand-walks an unstaffed old place; must never be ahead) |
| 6 | `scripts/pace.ts`: `--out`, `--profile`, `--fit`, `--bones`, `--runs`, `--retire-at`; income by source and place; trips; on-site minutes; goal minutes; presence seconds; atendida per place; the planned sawtooth on the chart; a run fails on `NaN` or `Infinity` |

---

## 12. Open decisions for the user

| # | Decision | Recommendation | The other option |
|---|---|---|---|
| 1 | Bolivia and Brasil. You asked for Bolivia's batteries to be needed for Globos and Brasil's logistics for Drones, but Bolivia opens at 240 (after the Globos gate at 220) and Brasil at 260 (after Drones at 255) | **Keep the order of places. Batteries gate Drones, hubs gate Franquicia, and your two seeds live inside their eras as "Globos de altura" and "Despacho de drones".** No place moves and no test changes | Move Bolivia into the Robots era and Brasil into Globos: the chain, three stages, the pay order and the Drones era (left with no country) are all re-planned |
| 2 | How much of the run is on foot | **About 40%.** It is the split of a place's price: cheap to open and dear to inaugurate keeps you there longer. Keep today's prices and aim `summary.onSite` at 35 to 55% | 35% (04's first split) for a more managerial game, or 54% for a walking one |
| 3 | How air income is bounded | **Form A**: sky income limited by how well the ground is covered | Form B: only a planned share. Places then stay a sideshow for an hour and a half. If neither happens, plan B of section 11 applies: gates still need places, but for 90 minutes a balloon moves the wallet more than a country |
| 4 | The prestige law | **The log law with carry-over**: 21 bones a full run, a second run of about 3.5 hours that starts with the celu and skips what you already did | Keep the power law and rescale it (a scale near 1e24 gives the same 21 bones): one constant to change, but a run that stops before Espacio then pays no bones at all, and every ×10 earned is ×2.15 bones [static] |
| 5 | The last hours of the curve | **Spread the growth**: Franquicia 1.8, Clones 1.7, Espacio 2.7, a last sprint of 5 OOM/h, same end | Keep the file's 1.3, 0.6, 3.5 and 7: the flat tail and the runaway sprint stay |
| 6 | What fills minutes 220 to 355 once the sky is bounded. The ground lines the checkout has leave about 1.4 orders of magnitude unsupplied there (8.2) | **Let the six countries of that stretch (Paraguay to Colombia) mature at up to 70% of ground income.** No new content; the newest country is then most of the money for a while, which is the point of going there | Raise `skyWeight` (more sky, still tied to coverage), or lower the income planned for minute 355 and make Clones and Espacio steeper. Both are next in line if 70% is not enough |
| 7 | Later runs. A place you already know skips its goal, so after one full run a second run has no pioneer trip: three hours from the desk, with only the Lab's opening, the first launch and the last walk in person (4.3) | **Keep it as written and measure it** (M7): rule 1 says you never repeat, and the desk is the game by then | A short goal for known places (20 dog-points, half a minute), or one new thing per place per generation. Either brings trips back to later runs |
| 8 | Optional visits. The first draft paid +45 s at every fiesta you attended and 100% against 30% for answering in person: about 11% more income for ever to a player who keeps going back | **First times only** (as written now): a place's first fiesta, a type's first answer in person. After that the desk pays in full | The first draft's premium for every visit. It makes revisiting old places the best-paid routine in the game, which is the complaint this proposal starts from |

---

## 13. Risks

| # | Risk | Sign | What to do |
|---|---|---|---|
| 1 | The flip does not fit. 04's own model converged for 2 of 7 price splits | A place's share leaves its window, or a gate is over 3 minutes off after three passes | The fold makes the start neutral; fit place by place from snapshots; if one era will not close, keep the fold's value there, widen that era's tolerance to 6 minutes and write it down. M4 and M6 need M3's rules (flat robot prices, the bar) but not its exact numbers, so they go on; nothing goes back to today's economy |
| 2 | Standard circuits miss too many doors, so "Completo" is hollow | `onCircuit / doors` under 0.9 in a place | Single loops reach 54% of the doors with `N*` circuits; the chain generator of M3 reaches 93%, and 97% with ALTURA's lines [review probe]. Four places stay under 90% (Belgrano, Bolivia, Perú, the Moon): a ruta de autor is worth up to +25% there. The test of M3 holds these numbers as the map changes |
| 3 | Air swamps the ground from 240 to 330 | Sky over 35% of a half-hour | Ask 1 to the air thread. Without it, plan B of section 11: gates still need places and the pace is restored by three curve rows, but for 90 minutes places are not where the money is. This is the one dependency the proposal cannot route around, and it is the user's decision 3 |
| 4 | The desk becomes a click farm | Over 40 slips an hour; a player who answers nothing falls behind | The caps of 4.6 are constants and are tested; rewards are bonuses on top of a run that reaches Mars without them (`--profile afar` within 3 minutes). Pedidos are the only reward that needs a key: about 12 an hour for about 5% of income, and from the Sala (228) they accept themselves |
| 5 | The late game keeps moving while this is built | A milestone's baseline is stale | Rule 1 of 10.3: a new baseline after each landing. Ids are kept. This document's numbers are from 00:41 and say so |
| 6 | A person is not the bot | The `human` profile is over 8 minutes slower, or a goal takes a person over 6 minutes | Profiles from M1; goals count plain packs too, so no timed move can block a place; a play-test of the first 45 minutes after M2 |
| 7 | Scope for one developer's art budget | A milestone needs new sprites | Every goal, fiesta and capability reuses a rule and its art, but v1 is not art-free. New: the map icon (M0); the celu frame (M1); four part sprites, Pabellón, Incubadora's silhouette, Rampa, Tanque (M2); the Guía, compu and inbox frames in the paper kit, a star and a figurita icon (M4); the Sala, Manual and misión frames and a dome's breed mark (M6); the diploma (M7). Sixteen small pieces. None blocks a milestone: each has a text or ticked-line stand-in until its art exists. Batch b and the album are after v1 |
| 8 | Later runs are too short, or the first is too long | `--bones 21` under 180 minutes; players leave before Robots | One constant (`marsBonus`) sets run 2. Retiring is allowed from Robots and a known place skips its goal, so a short first run still makes the second one different |

Two smaller ones: the name GuauSap needs a trademark check, and every place's fiction needs a read by
someone who knows that place (section 5).

---

## Appendix A. Every contradiction between the reports, decided

| # | Question | The positions | Decision | Reason |
|---|---|---|---|---|
| 1 | Which economy the first build pays with | 04: demand per place. 05: today's stack, balance-neutral steps. 03: either, sizes follow | M0 to M2 on today's stack; the flip in M3 up to minute 300; the rows after 300 in M6, with what they sell | The bot already hires remotely on block loops, so M1 and M2 can be checked against a baseline. M3 is the refit; M4, M5a and M6 each end with one `--fit` pass |
| 2 | How a place pays after the flip | 04: an abono per minute (preferred) or per walk | Per walk | Keeps the floating "+$", the sim and the tests; nothing accrues |
| 3 | Slots | Today 4 + 2. 04: 6 to 12 circuits by doors. 03: megawatts add slots. 05: move robots | 04's circuits decide which doors are on a line; a megawatt adds a second robot to a circuit; robots never move | 03 §14.3 point 7: the two stack |
| 4 | Robot prices | Today one ×1.75 ladder. 04: flat per place | Flat per place | With one ladder the next robot always belongs to the newest place and old places never fill |
| 5 | The bar | 04: a formula of robots, stamp at all circuits. 05: a measured meter, stamp at 85% for a minute. 03: 05's meter with marks at 40, 75 and 85% | One bar: 05's meter over the doors on standard circuits. Two marks that are counts of circuits: Cubierto (half), Completo (all) | Six robots attend 64% of Palermo's demand in 05's own probe, so a percentage mark cannot be promised from the desk; a count can |
| 6 | When a capability arrives | 03: at the inauguration. 04, 06: at the goal | Its effect at the goal; gates check the inauguration | The reward lands where your feet are; the gate stays on the chain the tests guard |
| 7 | What the goal counts | 04: three minutes, the local thing. 05: n of m walks. 06: the local thing ten times | 80 dog-points (40 on the Moon and on Mars, 12 at a crater base): a dog is 1, with the local thing 3 | No timed move can block a place (03 risk 20), the place's own move is three times faster, and counting dogs means a leash never makes a goal longer |
| 8 | Inaugurating in person | 05: buy it standing there, drop the map button. 04: remote after the goal | Goal in person; the purchase from anywhere after it; the ribbon in person gives a figurita | A second trip to press a button breaks rule 1 |
| 9 | Chile | 04: a key for Globos ("wind charts", a placeholder). 03, 06: adoption | ADOPCIONES, a circuit, off the gate path | It is the rule Chile already has; the chain makes it necessary anyway |
| 10 | The Globos key | 04: Chile. 03: Argentina and La Boca | GIRAS (Argentina), with FESTEJOS and LA POSTAL named on the card | A flight needs routes between places and things to look at |
| 11 | Bolivia and Brasil | Brief: Globos and Drones. 03, 04: one era later | One era later for the gates; the two seeds as tiers inside their eras | A key must come from a place inaugurated before its gate |
| 12 | Order of places | 03: free inside an era. 06: free as an inheritance. Checkout: a chain | The chain | It is built, tested, and makes every place necessary |
| 13 | How many places a gate asks for | 04: one key. 03: one to three; 19 of 22 necessary | One to three named; the newest binds | With the chain all 22 are necessary; naming more costs nothing and explains more |
| 14 | The fiesta | 03: every 150 s for 45 s. 05: an event of 5 min. 06: every 12 min for 3 min | 06's calendar and names, 05's two answers, 03's pay in company time by coverage; 105 s by itself, and +45 s only at the first fiesta you attend in each place | One fiesta. Mediodía stays the only fast clock |
| 15 | The mode of a place | 05: four especialidades from 128. 06: Crecer, Cobrar, Cuidar. 03: Volumen or Premium from 88 | One switch. Boutique arrives with Recoleta; others later; 06's three are cut | 03 §14.2 |
| 16 | Clones | 03: El Doble at 330. 05: Copiar y pegar at 362. 06: a Lab with lines, and a Clon pionero. Checkout: Clonación levels, five lines, a clone per country | One mechanic, the Lab, with three shelves: breeds (levels and lines), homes (the country purchase, as the ladder's top rung), you (El Doble: level 1 at Ecuador, level 2 when the Lab opens) | One screen and one character; every purchase the checkout has is kept |
| 17 | Branches | 04: Sucursal ×1.6, two per country, at 75%. 03: three rungs of densification. Checkout: ×2 per country | One ladder: Sucursal, Franquicia, Un clon por casa; each needs Completo | One mechanic, one rung per era, and the checkout's purchase is the top one |
| 18 | Orders and events | 05: pedidos (2 active, 60 to 120 s) and six events an hour. 02: a board of three orders. 06: GuauSap | One inbox; 3 offered, 2 active, 20 to 40 s; one oportunidad per 8 to 12 min | With the fiesta the engine is 14 to 21% of income (8.3); at 60 to 120 s orders alone would be more |
| 19 | Device steps | 05: eleven | Eight | Three were about moving robots or the copy of you |
| 20 | How devices are paid | 05: out of the gate. 04: 0.5 to 1.5 min each | Out of the gate or infrastructure of the same era | Planned minutes move by under a minute |
| 21 | Prestige | Checkout: power 1/3. Brief: 1/2 or 1/3. 04: a log law. 02: carry knowledge | 04's log law with 02's and 06's carry-over | 266,000 bones a run today |
| 22 | The curve | 04: written on the 20:02 file. Checkout: new rows after 300 | 04's first two changes; later rows re-derived to end where the file ends | Section 8 |
| 23 | Air | 04: sky circuits. 05: a layer on the map. 03: needs bounding | An ask in two forms | It belongs to another thread |
| 24 | Pioneer pay | Today: 15 s of all automatic income. 04: 6 s of the place's ceiling × what is uncovered | 04's, on ground income: on a live ceiling while the place is being opened, frozen in dollars at the inauguration | It follows the place, fades by itself and cannot be farmed from air income, nor from an old place left unstaffed |
| 25 | The doors on no loop (110 on the 20:02 map, 126 today) | 05: the reason to record. 04: a bonus above the ceiling. 03: a standard line with ALTURA | In that order in time: a ruta de autor bonus until 247, then standard lines, which reach 71 of the 126 | 03 §14.3 point 8 |
| 26 | Circuit capabilities | 04: +w everywhere, one more robot. 03: needs a thing on the map, worth what the place holds | One purchase per place (the thing comes with its robot), flat w in v1; its rule reads the map in M5 with the same average | 03 §14.3 points 3 and 4 |
| 27 | Stars | 02: three per place. 05: three per route. 06: figuritas | Five per place; the route's stars grade the fifth | One ladder |
| 28 | Mars | Checkout: the trip once you own a rocket. 03: 15 domes. 06: the last walk | Cúpula, 15 domes, trip, last walk | The ending is a build, then the game's best move |
| 29 | New node kinds | 04: capability, rank, engine, robot, branch, part, compu | `device`, `part`, `branch`; capabilities are data, not purchases | The upgrade lines stay as they are |
| 30 | Marks on prices | 04: derive every wait from its lift | Keep hand-set waits; pace prints each wait against its natural price | A check, not a rewrite |

## Appendix B. What was checked for this document

| Check | Result |
|---|---|
| Repo files re-read at 01:13 for every line cited | `progression.ts`, `upgrades.ts`, `stages.ts`, `craters.ts`, `config/local.ts`, `config/empire.ts`, `sim/world.ts`, `sim/clients.ts`, `sim/local.ts`, `sim/bot.ts`, `sim/save.ts`, `sim/empire.ts`, `ui/panels.ts`, `ui/WorldMap.ts`, `scenes/HudScene.ts`, `i18n/strings.ts`, `scripts/pace.ts`, `tests/pace.test.ts`. Their modification times were the same at 02:09 (the latest is `strings.ts`, 00:54). Sprites, landmarks, barrios and countries changed after 00:54; none is cited by line, but door counts may have moved (section 5) |
| `pace/pace.json` (00:41, seed 1) read with a script | Gates, walls, purchases by kind and hour, hires per place, levels of every upgrade line over time, air share by half-hour, the slack of each proposed gate edge |
| Every proposed `requires` edge | Planned after what it requires, as `tests/pace.test.ts:73` asks [static, by hand] |
| Gate prices with the new waits | Still increasing, on the file's curve and on the proposed one [static] |
| Mermaid block | Parsed with mermaid 11 (`flowchart-v2`), no style lines |
| `07-chartdata.json` | Parses; share rows sum to 100; the fold's pay column is strictly increasing |
| Not done | No pace run, test or build was run by me. The repo and the six reports were not modified. Every number marked [proposed] or [static] is a starting value |
| Review probes, 16 Dec 02:20 to 03:50 (read-only scripts in `scratchpad\critic\` that import the sim) | `chains.ts`: 1,769 doors; 1,643 on a block loop `checkRoute` accepts; 71 more on "ida y vuelta" lines; the best `N*` single shapes reach 949; `N*` chains reach 1,714 (1,643 with loops only); 147 chains built, all accepted. `craterdoors.ts`: the crater bases have 2, 2, 3 and 3 doors. `doors3.ts`: the doors of each of the 23 places on today's map equal the master table (1,759, and 10 more at the crater bases). `cites.mjs`: the 48 citations that name a symbol and a line all match the checkout. `chk2.mjs`: every generated table against the JSON, share rows, fold, curve ends, budget sums, edges, device prices, goals, probe totals, inbox numbers, milestone order. `mm.mjs`: the Mermaid block parses; 49 nodes, 64 edges, no cycle, every node reachable from Villa |
| Review: not done | No pace run, test or build. The repo was not modified: no file in it is newer than 01:00 and `pace/pace.json` is still the 00:41 run. The review's fixes are specifications; none has been simulated |

## Review changes

Applied on 16 December between about 02:20 and 03:50 by the adversarial review. The findings, with
their evidence, are in `08-critique.md`; the ids below are its ids. The text before the review is kept
as `scratchpad\critic\backup\07-proposal.before-review.md`, with the JSON beside it.

| Finding | What changed | Where |
|---|---|---|
| B1 · Hand pay could be farmed for ever and could divide by zero | The ceiling is live only while a place is being opened and is frozen in dollars at the inauguration (`LocalState.ceiling`). Villa pays the normal walk; crater doors use the Moon's. `share` moves from `PLACES` to `CAPS`, and Villa's is null in the JSON. The bar's "de $X" is defined. New profile `farm`; a run fails on `NaN` | 4.1; M3 items 7 to 10, its code block, "Why the ceiling freezes" and acceptance; 11; Appendix A 24; JSON `places[0].share` |
| B2 · The goal grew with every leash and misread "the local thing" | 80 dog-points (40 on the Moon and on Mars, 12 at a crater base), counted per dog. `didLocal` is defined from the code: any tag but La Biela's tip, three new hooks (ciclovía, crater hop, storm) and Chile's adoption. Both infrastructure checks are locked until the goal | 4.2; 4.3; M2 items 2, 3, 6 and 8, its code block and acceptance; Appendix A 7; JSON `goals`, `places[].goal`, `fold.craterBases[].goal` |
| B3 · The bot could not finish a run | Rule 8 of 10.3. The bot's work is listed where each purchase starts to wait: M2 item 7 (goals, Mars, crater bases, parts, locked gates), M4 item 8 (devices, the Serie A card), M6 item 9 (the Lab, the first launch, domes, branches) | 10.3; M2; M4; M6; 11 |
| B4 · Mars needed its domes to earn the Cúpula that sells the domes | Mars' doors take hand walks from the landing. A dome puts one door on the robots' lines | 4.8; 5 (Marte); M6 item 4 |
| Major 1 · Standard circuits reached 54% of the doors | A chain generator, specified step by step and measured on today's map (93%, 97% with ALTURA's lines), for every place. `N*` is never more than the shapes a place has. A test holds the numbers | 4.1; 4.5; M3 item 5 and "The circuit generator"; 13 (risk 2); JSON `circuits`, `places[].circuitProbe` |
| Major 2 · Curve rows landed before what they sell, and M4 was said to run on either economy | The four rows after 300 move to M6. M4 is written beside M3 and accepted on top of it. The order is M0 to M7 in a line. M4, M5a and M6 each end with one fit pass. The fallback no longer returns to today's economy | 8.1 (column "Lands in"); 10.1; 10.2; 10.3 rule 5; 10.4; M3; M4; M6 item 10; Appendix A 1; JSON `curve.proposed[].landsIn`, `milestones` |
| Major 3 · The fit read the sky as ground and could break a test | The sky is left out on both sides. A floor of 1.05 × the place before. `--fit` works in memory, with the two mirrors named. The snapshot is defined. Places after 300 are raise-only until M6 | M3 "The fit" |
| Major 4 · With the air ask granted, 220 to 355 had about 1.4 orders of magnitude nothing supplied; with it refused there was no plan | The hole is named and sized. Three remedies in order (shares up to 70% for six countries, `skyWeight`, a lower middle). Plan B if the air thread says no | 8.1; 8.2; 11; 12 (3 and 6); 13 (risk 3); JSON `curve.groundShortfall`, `curve.budget[].shortOom` |
| Major 5 · Optional visits paid about 11% more for ever | In-person extras are first times only: a place's first fiesta, a type's first answer. A fiesta pays 105 s by itself; an oportunidad 18 s from anywhere. The host is the place that has waited longest. Acceptance counts seconds of presence | 1; 3 (rule 4); 4.3; 4.6; 8.3; M4 code block and acceptance; 12 (8); Appendix A 14; JSON `inbox`; timeline row 95–120 |
| Major 6 · "Company income" had two definitions | One: ground + sky over the last 60 s; no hands, no engine | 4.6; 8.3; M4 code block; 11 (air ask 2) |
| Major 7 · Existing tests break and no milestone said so | Rule 9 of 10.3. Lists of the tests to rewrite, by file and line | M1 item 8; M2 item 9; M3 item 11; M6 item 11; M7 item 6 |
| Major 8 · Data an implementer would have had to guess | The Serie A card as `part:robots:serieA`. The branch ladder as 42 nodes, with its helper, minutes and prices. Villa's fifth and sixth robots. El Doble level 2 (a goal in 6 minutes). The Lab and the first launch as checks on `sim.area`. What a dome does. Each device's `requires`. M6 counts only purchases of 0.1 minutes of income or more | 4.1; 4.4; 4.8; M4 items 1 and 5; M6 items 1, 3, 4, 5, its code block and acceptance |
| Major 9 · v1 described batch-B features it does not ship | ALTURA's lines move into M3's generator. Batch B has an order. What v1 leaves switched off is named (megawatt rules, storm forecasts, launch windows, item rewards) | 10.1; M5; 7 (first lines); 4.4 (Sala, Control de misión) |
| Minors applied | "Mi Teleférico" is "the teleférico". The trial of a ruta de autor measures the place, not the robot. Fiesta names need a local read. From the Sala, pedidos accept themselves. The art list is honest (sixteen small pieces). The legend of the tree. 110 doors on no loop are 126 on today's map. The probe's 1,769 doors are section 5's 1,759 plus the 10 of the crater bases. A new place hosts a fiesta within 14 minutes, not 12 (the notice). Later runs and optional visits are open decisions 7 and 8 | 5; 4.5 and M4 item 6; 4.6; M6 item 6; 13 (risk 7); 6; 4.5; 12 |

Not changed: the Mermaid block, the fold table, the diagnosis, the prestige law, every curve number
(only the milestone each lands in), every place's minute, order and capability.

To regenerate the tables and the JSON: `node patch-gen.mjs` and then `node gen.mjs --check`, in
`scratchpad\critic\`. `patch-gen.mjs` builds `gen.mjs` from the generator in `scratchpad\mmcheck\`, which is
left as it was before the review.
