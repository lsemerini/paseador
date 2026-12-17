# 08 · Critique of 07-proposal.md

Adversarial review, 16 December 2026, about 02:20 to 03:50. Reviewed: `07-proposal.md` and
`07-chartdata.json` as they stood at 02:58, against BRIEF.md, reports 01 to 06 and the checkout
(read-only).

## Verdict

The direction answers the brief. Gates name places, a place is worth its own demand and then fills,
everything that repeats moves to the device, and presence is asked once per place. The tree, the planned
minutes, the gate prices and the Mermaid block were correct as written.

It could not have been built unattended as written. Four defects would have stopped the pace bot or
brought the user's complaint straight back, and nine more would have made an implementer guess or
break tests. All thirteen are now fixed in `07-proposal.md` and `07-chartdata.json`, and listed there
under "Review changes".

Three things to know before the swarm starts:

1. **The fixes are specifications. Nothing in this review was simulated.** No pace run, test or build
   was run. Every new number (goal sizes, first-time rewards, the 70% window) is a starting value.
2. **The bot work is the largest cost the proposal did not count** (B3). From M2 on, a milestone can
   be checked only if the bot can do what its purchases wait for. Build M2 item 7 before the lock it
   serves.
3. **Three fixes are decisions for the user**, written as 6, 7 and 8 in section 12, each with a
   recommended default the swarm can build on.

## The six questions

| # | Question | Answer | Findings |
|---|---|---|---|
| 1 | Does it fix the user's problem? | Yes, after two fixes. Before them, an inaugurated place left unstaffed paid 13 to 40% of all ground income by hand for ever, and going back to every fiesta and event paid about 11% more for ever | B1, Major 5 |
| 2 | Does the curve hold for 8 hours? | Up to minute 220 and after 355, yes on paper. Between 220 and 355 about 1.4 orders of magnitude have no supply once the sky is bounded, and there was no plan if the air thread says no | Major 4, Major 2 |
| 3 | Is the tree correct? | Yes. Every edge is planned after what it requires, there is no cycle, every place is reachable and needed, and the Mermaid block parses. One cycle existed in the text about Mars, not in the graph | B4 |
| 4 | Can it be built in order and checked with `bun run pace`? | Not as written: the bot stopped at the first locked gate and never reached the end; M4 claimed to run on either economy; the fit could not be applied | B2, B3, Majors 2, 3, 7, 8 |
| 5 | Do the numbers agree? | The arithmetic of the tables holds (fold, curve ends, budget, shares, prestige). The contradictions were between sections: Villa's share of 1 in a formula that divides by 1 − share; M4 on "either economy" in the text and on the new one in the JSON; company income with and without air; seven places said to need chains where 18 do | B1, Majors 1, 2, 6 |
| 6 | Rule violations? | No personal dog name in any new string, and M0 already removes "Firulais" from the twelve strings a player reads. One real brand name, and three names that need a local read | Minors |

Dominant strategies tried against the fixed text:

| Strategy | Result |
|---|---|
| Stay in one place | Closed. A place fills; `--profile villa` must stall by Agencia (M3 acceptance) |
| Squat in a place you never inaugurate | Closed. Every gate from Palermo on has an `infra:` edge; hand pay reads ground income only. Inaugurating always pays more than squatting, because the robots' income stays and the next place offers the same hand pay on a larger base |
| Farm an old place left unstaffed | Was open (B1). Closed by the frozen ceiling; `--profile farm` is the test |
| Skip places | Closed. `PLACE_CHAIN` plus the gate edges make all 22 necessary |
| Never walk | Possible only from Clones, with El Doble doing each goal in 6 minutes against 1 to 3 for a person. By design; `--profile afar` measures it |
| Click-farm GuauSap | Closed. 40 slips an hour at most, pedidos about 5% of income and accepted by themselves from the Sala, a fiesta pays by itself. Was open through presence (Major 5) |
| Retire early and loop | Closed in a first run: 8 bones in 5 hours against 21 in 8. M7's acceptance checks later runs |

## Blockers

### B1 · Hand pay could be farmed for ever, and could divide by zero

**Was.** Section 4.1 "Hands" and M3 item 7: `handWorth(area)` "replaces both floors, before and after
the inauguration", on `placeCeiling(area) = max(groundIncome(area), share / (1 − share) ×
groundIncomeElsewhere(area))`.

**Evidence.**

- Computation. At a 40% share an unstaffed place has a ceiling of 0.667 × the rest of the ground. A
  pack pays 6 s of it: 0.067 of all other ground income. 01's bot delivers 23 to 74.5 dogs a minute on
  site (01-audit, pioneer table: Nordelta 118 walks in 5.2 minutes, the Guayanas 983 in 13.2), which is
  about 2 to 6 packs of twelve. That is 13 to 40% of ground income, double with the local thing, at any
  minute of the run, growing with the empire.
- So the best play is to inaugurate a place, never staff it and walk it for ever. That is "stay in one
  location and call it a day", and it contradicts 04 §6.1 (hands fall to nothing as robots arrive).
- Data. The JSON gave Villa `share: 1`, so `1 / (1 − 1)`. M3 item 10 put `share` in `PLACES`, which
  has no row for Villa, the Moon or Mars (`progression.ts:160-181`; the Moon and Mars are `infra(...)`
  calls at `:191-192`).

**Fix (applied).** The ceiling is live only while a place is being opened. `buyInfra` freezes it in
dollars (`LocalState.ceiling`, set in the line that sets `st.floor` today, `local.ts:306`). Villa pays
the normal walk; crater doors use the Moon's. `share` is a field of `CAPS`. A new profile `farm` must
never be ahead of the default bot, and a pace run fails on `NaN` or `Infinity`.
Where: 4.1; M3 items 7 to 10, its code block, "Why the ceiling freezes", acceptance; JSON
`places[0].share` is null.

### B2 · The pioneer goal grew with every leash and misread "the local thing"

**Was.** Section 4.2: "10 pack-points". M2 item 3: `st.goal += (tag > 1 ? 3 : 1) / capacity`. Crater
bases: 5.

**Evidence.**

- A point was a full pack, so the goal was 10 × capacity dogs. All eleven leashes are bought by minute
  32 in the 00:41 run (capacity 12 before Caballito opens at 36.7): every goal is 120 plain dog-walks,
  and each leash a player buys makes it longer.
- The Moon: 120 / 13.7 dogs a minute (01-audit) is 8.8 minutes, against the milestone's own limit of 6.
  A crater base: 60 dog-walks through 2 or 3 doors (probe `craterdoors.ts`: Copérnico 2, Kepler 2,
  Tycho 3, Shackleton 3).
- `tag > 1` is the wrong signal. It is never true on the Moon or Mars (`ruleMul` is 1 there, and
  `setTag` does nothing unless the multiplier is higher, `local.ts:321`). It is never set by Colombia's
  ciclovía (`walkBonus`, `:405`) or by Chile's adoption, which pays outside `pay` (`adopt`, `:606`,
  amount at `:613`). It is true for La Biela's café tip (kind `'tip'`, `:978`), which is not Recoleta's
  rule.
- The lock named only `canBuyInfra` (`:293`). Crater bases go through `canBuyCraterInfra` (`:263`) and
  needed no goal.

**Fix (applied).** 80 dog-points (40 on the Moon and on Mars, 12 at a crater base). A dog delivered by
hand is 1 point, 3 if `didLocal`, defined from the code: any tag but `'tip'`; a new set `did` filled by
the ciclovía, the crater hop and a storm sat out at a dome door; 3 points per adoption in `adopt`. Both
infrastructure checks are locked until the goal. The acceptance lists goal minutes for the 22 places
and the four bases. Where: 4.2; 4.3; M2 items 2, 3, 6, 8, code block, acceptance; JSON `goals`.

### B3 · The bot could not finish a run, so no milestone from M2 on could be checked

**Evidence.**

- `options()` (`bot.ts:472`) offers the next gate whenever it has a price, and `canAdvance` is money
  only (`world.ts:724`). With gates that wait for places, the bot saves for a gate it cannot buy.
- `pickArea` filters Mars out (`bot.ts:666`: `a !== 'marte'`). With B2's lock the Cúpula waits for
  Mars' goal, so `infra:marte` and `up:marte` are never bought and the run has no end.
- Parts, devices, the Serie A card, the visit to the Lab, the launch from the Guayanas, domes and
  branch rungs are not things the bot knows. An upgrade it does not know is valued at 1% of map income
  (`gainOf`, `bot.ts:414-420`), so domes come last or never.
- The proposal gave the bot two lines of work for all of this: M2 item 7 ("Minimum: plain packs still
  reach the goal") and M4 item 8 (pedidos and the hiring policy). M6 had none. Ask 7 to the late-game
  thread said the bot's rule "then needs no change". Rule 4 of 10.3 asks for a full pace run at the
  end of every milestone.

**Fix (applied).** Rule 8 of 10.3: the bot is part of every milestone. Its work is listed where each
purchase starts to wait: M2 item 7 (goals, Mars, crater bases, parts, a locked gate is not an option),
M4 item 8 (devices, the Serie A card), M6 item 9 (the Lab, the first launch, domes, branches). M2's
acceptance now says "the run still ends".

### B4 · Mars needed its domes to earn the Cúpula that sells the domes

**Was.** Section 4.8: "the Cúpula at 450, then 15 domes (each opens one of Mars' 15 doors with a breed
you choose)".

**Evidence.** The Cúpula is `infra:marte`, locked until Mars' goal. The goal is hand walks at Mars'
doors. The doors opened with domes. Domes need the Cúpula. Nothing on Mars could start.

**Fix (applied).** Mars' doors take hand walks from the landing, as in the checkout today. A dome puts
one door on the robots' lines. Where: 4.8; 5 (Marte); M6 item 4.

## Majors

### Major 1 · Standard circuits reached 54% of the doors

**Was.** `N*` standard circuits per place, each one block loop; chains "where single loops put under
90% of the doors on a line", for seven named places. No generator.

**Evidence** (probe `chains.ts`, which calls the sim's own `checkRoute` and `findPath` on the map of
16 December 02:55).

| | Doors on a line, of 1,769 | Places under 90% |
|---|---|---|
| The best `N*` single shapes per place | 949 (54%); 934 with loops only | 18 of 23 |
| `N*` chains from the generator now in M3 | 1,714 (97%); 1,643 (93%) with loops only | 4 |

"Completo" would have stamped a place with half its doors served, and the bar would have read full
there. La Boca and Belgrano have five shapes, fewer than `N*` = 6.

**Fix (applied).** A chain generator in five steps (shapes, order, cut, circuit, check), for every
place. 147 chains built on today's map, all accepted by `checkRoute`. `N = min(N*, shapes)`. The four
places that stay under 90% are named with their numbers (Belgrano 72%, Bolivia 88%, Perú 82%, the Moon
64%). A test holds the numbers. Where: 4.1; 4.5; M3 item 5 and "The circuit generator"; risk 2; JSON
`circuits`.

Not verified: `atendida` on long chains. Laps reach 10,800 px in Brasil. The fit reports it, and a
place under 0.6 gets `N* + 2` circuits.

### Major 2 · Curve rows landed before what they sell, and M4 was said to run on either economy

**Evidence.**

- M3 item 10 landed all six changed rows. The four after minute 300 are sized on the branch ladder, the
  domes and two robot models, which arrive in M6. From M3 to M5a every price after 300 would have
  followed the new rows (Espacio starts at 6e20 a minute against 2e19 in the file, ×30) with only
  today's things to sell. Every pace run in between would have missed its late gates for a reason no
  agent in those milestones could fix.
- M4's header said "either economy" and 10.4 said "M4 does not wait for M3". The JSON said M4 runs on
  "demand and coverage". M4's policy "hasta completo" cannot run on today's ladder: the 137 robots that
  make Earth Completo end at 1.75^136, about 1e33 times the first.
- The fallback said "ship M4 to M7 on today's economy", against the same fact.

**Fix (applied).** Agencia and Nordelta rows in M3; the four rows after 300 in M6. Order M0 to M7 in a
line. M4 is written beside M3 and accepted on top of it. M4, M5a and M6 each end with one fit pass. The
fallback keeps M3's rules and widens a tolerance. Where: 8.1 (column "Lands in"); 10.1 to 10.4; JSON
`milestones`, `curve.proposed[].landsIn`.

### Major 3 · The fit read the sky as ground and could break a test

**Was.** `T = targetIncome(m)`, `I = income at m`, `payMul_p ← payMul_p × clamp(1 + (T − I) / g, 0.5, 2)`.

**Evidence.**

- Air is 50, 85, 52 and 51% of income in the four half-hours from 240 [measured, 00:41 run]. `I`
  included it, so the fit would push each country's `payMul` to the 0.5 clamp, up to three times, to
  correct a balance that belongs to the air thread.
- Two neighbours fitted on their own can invert. `tests/pace.test.ts:163` ("pays more in every new
  place") forbids it, and the acceptance said that test passes unchanged.
- The result had nowhere to go: `payMul` lives in `DISTRICTS` (`stages.ts:83`) with two mirrors that
  tests pin (`tests/areas.test.ts:175`, `tests/craters.test.ts:43`).
- "The snapshot taken when `city:p` was bought": the Moon and Mars have no `city:` node.

**Fix (applied).** The sky is left out on both sides. A floor of 1.05 × the place before. `--fit` works
in memory, prints a table and names the three places to copy it to. Snapshots are defined (410 and 444
for the Moon and Mars). Places after 300 are raise-only until M6. Where: M3 "The fit".

### Major 4 · The air dependency had a hole on one side and no plan on the other

**Evidence** (static, from the budget table of 8.2).

- With the sky held to its planned share (form A, the preferred ask), the ground lines of the checkout
  leave 0.33 (Globos) + 1.22 (Drones) − 0.14 (Franquicia) = 1.41 orders of magnitude unsupplied between
  220 and 355. The proposal's remedy moved 0.45 between two rows, which does not change the sum.
- Galpón cannot fill it: a model costs ×8 for ×2 (`lv('galpon', 'robots', 163, 1.5, 8)`), and is
  already counted.
- Nothing said what to build if the air thread says no, or answers late.

**Fix (applied).** The hole is named and sized (8.2; JSON `curve.groundShortfall`). Remedies in order:
the six countries of 220 to 355 may mature at up to 70% of ground income (at 66% each the ladder adds
the 1.4), then a higher `skyWeight`, then a lower income at 355. Plan B in section 11, four points:
M0 to M2 do not depend on the answer, M3 fits the ground either way, three rows rise if the no is
final, and what is lost is stated. Decisions 3 and 6. Not simulated.

### Major 5 · Optional visits paid about 11% more for ever

**Was.** `fiestaHere: 45` at every fiesta attended; `oportunidadSeconds: 40` with `afar: 0.3`.

**Evidence.**

- 45 s per 720 s is 6.25%. (1 − 0.3) × 40 s per 600 s is 4.67%. Together 10.9% more company income, for
  ever, for travelling to an old place every 12 minutes and to an event every 10. The best-paid routine
  in the game would have been the complaint in the brief.
- The acceptance could not see it. "`afar` at most 10% later, `engaged` at most 15% earlier" is 47 and
  70 minutes of a 470-minute run. At 1.8 OOM/h, 11% more income is about a minute and a half
  (log10(1.11) / 1.8 hours).

**Fix (applied).** First times only: +45 s at the first fiesta you attend in each place, ×2 for the
first answer in person to each type of oportunidad. A fiesta pays 105 s by itself, an oportunidad 18 s
from anywhere. The host is the place that has waited longest, so all 23 places host at least once in 32
fiestas. Acceptance: both profiles within 3 minutes of the default, and `summary.presenceSeconds` 0 for
`afar`, at most 1,107 for `engaged` (23 × 45 + 4 × 18). Decision 8. Where: 1; 3 (rule 4); 4.3; 4.6;
8.3; M4; JSON `inbox`.

### Major 6 · "Company income" had two definitions

**Evidence.** M4's code block paid rewards on `incomePerMinute(b, now, 'auto')`, which includes air.
Air ask 2 said air is excluded from company income for inbox rewards. The two readings differ by the
whole sky on every reward: about ×1.5 on the proposal's own targets (ground 50% and sky 28% of the
money in 270 to 300, section 8.3), and ×13 on today's measured split (staff and robots 4.2%, air 50.5%
between 240 and 390, section 2). The engine targets of 8.3 hold under only one.

**Fix (applied).** One definition: ground + sky over the last 60 s; no hands, no engine. Where: 4.6;
8.3; M4 code block; air ask 2.

### Major 7 · Existing tests break and no milestone said so

**Evidence** (each line read in the checkout).

| Milestone | Tests that pin the old rule |
|---|---|
| M1 | `tests/progression.test.ts:215` hires in Palermo while standing in Villa with no celu |
| M2 | `tests/local.test.ts:39`, `:111`; `tests/areas.test.ts:256`, `:269`; `tests/craters.test.ts:27`, `:35`, `:195` (infrastructure with no goal). `tests/robotEra.test.ts:52` (a gate on money alone). `tests/local.test.ts:629-638` (the trip to Mars) |
| M3 | `tests/local.test.ts:115`, `:318` (`inaugMul`); `tests/craters.test.ts:129-134`, `:139-145`, `:219-221`; `tests/progression.test.ts:212`, `:217` (one hire ladder); the mirrors `tests/areas.test.ts:175`, `tests/craters.test.ts:43` |
| M6 | `tests/local.test.ts:629-638`; `tests/craters.test.ts:189-204` |
| M7 | `tests/empire.test.ts:65-67`, `:68-69`, `:105-110`, `:174` |

An unattended agent with a red suite either stops or deletes tests.

**Fix (applied).** Rule 9 of 10.3: a rule that changes takes its tests with it, and a test is never
deleted or skipped to get to green. Each milestone lists its tests and what each becomes (M1 item 8,
M2 item 9, M3 item 11, M6 item 11, M7 item 6).

### Major 8 · Data an implementer would have had to guess

| Missing | Now |
|---|---|
| The Serie A card: an id of no existing kind, which fails "every requirement exists" (`tests/pace.test.ts:57-71`) | `part:robots:serieA`, minute 158, `priced: false`, with its lock text (M4 item 5) |
| The branch ladder: no ids, minutes or prices | 42 nodes built by a helper; every minute checked by hand against `tests/pace.test.ts:73`; each `up:firu<País>` planned after its rung II (M6 code block) |
| Villa's fifth and sixth robots | They cost what Caballito's do (4.1; M3 item 6) |
| El Doble level 2: "half speed" | The goal's size / 360 points a second: 6 minutes (M6 item 5) |
| The Lab opens "at your door" | The first time `sim.area === 'villa'` after the Clones gate (M6 item 4) |
| What a dome does | The next Mars door in client order goes on the robots' lines (M6 item 4) |
| Each device's `requires` | Listed (M4 item 1; M6 item 1) |
| M6: "at least 40 purchases in each of hours 6, 7 and 8" | Cheap rungs could pass it: hour 6 has today's 23 purchases plus 31 rungs, 26 of them at pennies (20 in the barrios, 6 in old countries). Now only purchases of 0.1 minutes of income or more count: 18, 32 and 48 today |

### Major 9 · v1 described batch-B features it does not ship

**Evidence.** Sections 4, 5 and 7 describe megawatts, links, cargas, storm forecasts, launch windows
and item rewards as part of the game. All belong to batch B, after v1. An agent building the Sala de
control from 4.4 would have built megawatt rules no milestone owns.

**Fix (applied).** 10.1 names what v1 leaves switched off and says nobody builds it inside another
milestone. ALTURA's lines move into M3's generator, because the circuits need them. Batch B has an
order: megawatts, links, the second dog, cargas, then the rest.

## Minors

| # | Finding | Evidence | Fix | Status |
|---|---|---|---|---|
| 1 | A real brand name | "Ride Mi Teleférico" (section 5, Bolivia); 10.1 cuts real brand names | "the teleférico" | Applied |
| 2 | The trial of a ruta de autor measured the robot | A route that only takes doors from its neighbours would win the trial and add nothing | Both minutes measured as the place's ground income | Applied (4.5; M4 item 6) |
| 3 | Pedidos needed a key for ever | About 12 accept-clicks an hour for 5% of income | From the Sala (228), an offer for a place that is Cubierto accepts itself | Applied (4.6; M6 item 6) |
| 4 | Hidden art | Risk 7 said one icon and two frames | Sixteen small pieces, listed by milestone, each with a text stand-in so none blocks | Applied (risk 7) |
| 5 | Doors on no loop | "110 today" is the 20:02 map; 126 on the map of 02:55 | Both numbers, with their dates | Applied (4.5; Appendix A 25) |
| 6 | A fiesta "in turn" left the rule open | 32 fiestas, 23 places | The place that has waited longest; a new place hosts within 14 minutes from Perú on | Applied (4.6) |
| 7 | Fiesta names | Inti Raymi is a living ceremony | Same local read as the place facts; a civic date if it reads as a costume | Applied as text (4.6) |
| 8 | The tree's legend | It called only thick arrows requirements. Thin ones are checked too: the chain, a gate opening its places, a device after the one before | Rewritten: thick can bind, thin is the fixed order and is also checked, dotted is implied by the chain | Applied (6) |
| 9 | Hire counts differ | 81 hires in section 2 (01's 20:02 run), 84 in M1 (00:41 run) | Each keeps its source | Left; both are right |
| 10 | TRATO HUMANO (Uruguay) | The name reads as a trait of people; section 5 says fiction is never one | Name it after the thing, for example LA RONDA or EL MATE. The id stays | Not applied: a naming choice for the user |
| 11 | Quiltros (Chile) | Street dogs as a country's one thing. It is the checkout's existing rule | A local read before the text ships | Not applied; noted in section 5 |
| 12 | GuauSap | A pun on a trademark | The proposal already asks for a check and has a fallback name | No change |
| 13 | A place's own move is never required | Plain packs clear every goal: 80 dogs against 27 | Kept on purpose (03 risk 20: no timed move may hold a place shut). The move is three times faster | Not changed |
| 14 | Later runs have no pioneer trips | A known place skips its goal | Decision 7, with the alternative | For the user |
| 15 | Franquicia's verb is thin | A franchise leaves the list and pays 0.28% at each mediodía | None proposed; watch it in play | Open |

## Checked and found sound

- Every proposed `requires` edge is planned after what it requires and inside its era, as
  `tests/pace.test.ts:73` asks, including the 42 branch nodes and `part:robots:serieA`.
- Gate prices still increase on the file's curve and on the proposed one (`tests/pace.test.ts:121`).
- The Mermaid block parses (mermaid 11, flowchart-v2): 49 nodes, 11 subgraphs, 64 edges, none
  undeclared, no cycle, every node reachable from Villa.
- Every place is on the path: the chain plus one binding edge per gate.
- Text against JSON, by script (`chk2.mjs`): the fold (×37,118 inaugurations, ×65.9 lifts, ×3.1
  circuits), both curves ending at 1.391e25, the budget summing to 21.44 OOM, share rows summing to
  100, device prices, the timeline, the prestige table, goals, probe totals, inbox numbers.
- Door counts in the master table match the map: 1,759 in the 23 places, and the probe's 1,769 adds
  the 10 doors of the four crater bases, which stand on the Moon's map.
- Repo citations. The 48 in the proposal that name a symbol and a line were checked again by script at
  03:45 (`cites.mjs`): all 48 match. Every line cited in this critique was read again by hand. No repo
  file has changed since 01:00.
- Baseline facts quoted from the 00:41 run were recomputed from a copy of `pace/pace.json`: purchases
  per hour, 12 walls (89.0 minutes), 84 hires, eleven leashes by minute 32, Mars at 470.3.
- The prestige table: 21 bones for a full run; "about ×23" at run 10 is right.
- No personal dog name in any proposed string.

## Not verified, and what stays open

- **Nothing was simulated.** The frozen ceiling, the goal sizes, the generator's `atendida`, the 70%
  window and the first-time rewards are all starting values for `bun run pace`.
- **v1 still has capabilities that are a name on a number.** The eleven of Sudamérica and the Moon
  stay flat until batch B. Section 10.1 says so itself. It is the user's complaint in a smaller size,
  for half the run (165 to 416).
- **The air thread.** Form A is still the preferred answer. Plan B keeps places necessary but not
  where the money is for about 90 minutes.
- **Line numbers drift.** The checkout was being edited during the review. Every citation carries a
  function name.
- **The map moves.** Door counts changed between 20:02 and 02:55. The circuit test holds today's
  numbers and must be updated with the map, never loosened.

## Files

- Proposal: `docs/core/07-proposal.md`
- Chart data: `docs/core/07-chartdata.json`
- Both as they were before the review: `scratchpad\critic\backup\`
- Generator of the tables and the JSON: `scratchpad\critic\gen.mjs`,
  built by `patch-gen.mjs` in the same folder. Run `node patch-gen.mjs` and then `node gen.mjs --check`.
- **Do not run** `scratchpad\mmcheck\gen.mjs`.
  It is the generator from before the review and would undo the review in every generated table.
- Checkers and probes, in the same `critic` folder: `chk2.mjs`, `mm.mjs`, `cites.mjs`, `chains.ts`,
  `chains-loops.ts`, `craterdoors.ts`, `doors3.ts`, and `pace-0041.json` (a copy of the 00:41 run).
- The repo was not modified. No file in it is newer than 01:00, and `pace/pace.json` is still the
  00:41 run. `bun run pace` was not run.
