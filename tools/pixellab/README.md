# PixelLab art pipeline

Dev-only scripts used to generate art with the PixelLab API (v2).
Needs Python + Pillow. The API key comes from `PIXELLAB_API_KEY` in
`~/work/truquera/.env.local` (never committed).

- `pl.py balance` — credits left.
- `pl.py obj spec.json out.png` — submit a map object (`/map-objects`); then
  `objfetch.py` polls every `*.png.json` in `pl/obj/` and downloads finished PNGs.
- `pl.py tiles spec.json outdir` — `/create-tiles-pro` sheet (`"use_palette": true`
  locks it to `src/art/palette.ts`).
- `quant.py in.png out.png` — snap to the game palette, drop soft alpha, trim.
- `cmp.py out.png 4 label=a.png ...` — side-by-side at 4x on vereda and grass.
- `sheet.py dir out.png` — 3x3 tiled contact sheet (checks tile seams).

Picked art lives in `src/art/png/` and is wired up in `src/art/pngArt.ts`
(same key as the matrix sprite, so the PNG wins). `?nopl` shows the matrix art.

Findings: 16px ground tiles did not beat the hand-made matrices (busy, visibly
repeating). Map objects at ~32x40 with `view: "low top-down"` are a clear upgrade
once quantized. Cost: a map object is ~$0.006; a 16-tile sheet 10 generations.

More findings (2026-12-15):
- Small props: generate with `/map-objects` at 32px+, then shrink with `pl.resize()`
  (`/resize`, ~$0.01, keeps detail, forced palette via `palette.png`). Lamp, bench, planter done this way.
- Regular buildings: AI redraws fail. `/map-objects` + init_image shrinks and crops them;
  `/create-image-bitforge` + init_image either copies (strength >= 600) or destroys (300).
  Buildings stay procedural (they also carry shops, eras, neon).
- Landmarks: generated versions are generic and lose what makes the real place
  recognisable (e.g. the Pilar's tiled dome); kept the hand-painted ones.

Batch workflow (`batch.py specs.json CUR_DIR OUT_DIR`, then `install.py TEXLIST OUT_DIR key=seed|key=flip:seed`):
- Works: trees, palms, larger props, big vehicles (tram, trolley), the Fragata (3-masted, flipped).
- Fails: anything with a short side under ~24px (boats, drones, people, dogs) turns to mush;
  cars/colectivos/balloons lose the chunky readable style (and the dog in the basket);
  dark AI vehicles vanish on brick (Willys reverted after in-game A/B).
- Animated sheets (calesita, lanterns, tango) are skipped: one generated frame kills the animation.
  2-frame vehicle/boat sheets differ by a few px, so `install.py` repeats the frame.
- `upright-*` landmarks: `render/Props.ts` keeps a preloaded PNG when it matches the painted canvas size.
- API limits: canvas sizes even (multiple of 4 above 200px); `/resize` references <= 200px;
  Tier 1 = 8 concurrent jobs (429 -> wait); 404/410 on a poll = job failed.

Ground (Wang autotiling, 2026-12-15):
- `tileset.py NAME "lower" "upper" OUT [transition] [style.png] [seed]` -> `/create-tileset` pro mode, styled from a 1x game
  screenshot (style image and palette are mutually exclusive). `TS_EXTRA='{"raggedness":0,"roundness":0}'` for city blocks.
  `wangdemo.py` lays a set out on a test map. Installed as `src/art/png/wang-street-<NW><NE><SW><SE>.png` (L/U).
- Variants: `/create-tiles-pro` with `style_images` = the set's plain tile and a numbered description ->
  `wangv-walk-*` (cracks, chip, stain, meter cover, patch, vainilla, granite 64 panes) and `wangv-road-*` (patches, cracks, adoquines).
- `src/render/wangGround.ts`: fills every cell with its paving (frentista patchwork per 3x3 cells; granite downtown,
  adoquines in La Boca), then draws only a 4px curb band from each edge tile. Chaining a second set via
  upper_base_tile_id did NOT keep the sidewalk identical, so grass meets paving at plain cell edges.

More pipelines (2026-12-15, later):
- `stylegen.py OUT "desc" ref.png...` -> `/generate-with-style-v2`: up to 64 sprites matching our own refs at native size.
  The big win for small sprites: cars/taxi (26x14), 25 colectivo liveries (42x15), street furniture, BA tree species.
  Pools are picked up by prefix: `ba-car-N`, `ba-bus-N` (render/Traffic.ts), `ba-tree-N` (render/Props.ts, porteño areas only).
- `edit.py SRC OUT "desc" SEED` -> `/edit-image-pixen` (keeps composition; sides multiple of 4, <=256): world map relief
  (`worldmap-relief.png`, ui/WorldMap.ts derives land + regions from it) and landmark refinement (`upright-*`).
  Landmark edits: keep "same colours" prompt (a lineless prompt recoloured roofs); reject ones that lose bases/text.
- Water: `wangv-water-*` from the all-water tile of a Wang set (tiles-pro style refs copy STRUCTURE: never use a paving
  tile as a water style ref). Landmark painters (tigre, puertomadero, baLandmarks pond) use `fillGroundTex`.
- Facade tiles via probe-colour legend: tried, not better than the hand matrices at 16px. Grass Wang tiles: too noisy.

Landmarks / map, round 2 (2026-12-15):
- Edits with ground (lawn, sand, rocks): run with `NOBG=0` (edit.py), then mask the result with the original's alpha.
  no_background=True strips painted ground — that was why Colonia, Pampulha, Wulff failed the first time.
- Landmarks wider than 256px: edit the central 256px crop, paste back, keep the original edge strips (fine up to ~290px;
  at 320px the seam shows — Santa Cruz rejected). Max 8 concurrent background jobs (Tier 1).
- 32 `upright-*` installed. Rejected: Puente de la Mujer (garbles cables twice), bodega (lost bricks), Santa Cruz (seam),
  Brasilia/Fin del Mundo/Cartagena reloj (no visible gain). People sheets: edits break the walk cycle -> stay hand-made.
- `worldmap-ba.png` (140x168): Buenos Aires tab, from a hand sketch (geography) + pixen edit, river flood-filled to brown.
- Buildings: facade tiles stay hand-made (pixen refine of a composed facade only adds plaster noise, or changes the
  layout). Rooftops got PixelLab tiles instead (tiles-pro with the old roof tile as style ref): `wangv-roof-{clay,clayDk,mem,cem}-N`,
  picked per building in `roofTile()` (render/wangGround.ts): one material per roof, tiles varied inside it.

HD pilot, characters and finishing (2026-12-16, `?hd`):
- Roof props: `gen2.py` with `style_obj.png` (anchor crop) at 24-64px -> 36-64 candidates per call; `hdpool.py SRC KIND picks`
  -> `src/art/hd/hdroof-<kind>-<n>.png` (tank, ac, sky, grill, plants, laundry). Laundry sheets hold stray fragments:
  keep the widest column run. `worldBaker` routes HD roofs through `bakeEraRoof`'s collision-aware placer (`hdRoof`, `Spr`).
- Paint/grass/plaza: procedural in `ground_hd.py` (`wangv-mark-*` worn lane paint and zebras, `wangv-grass-0..3`,
  `wangv-flowers-*`, `wangv-path-ladrillo`), drawn by `wangGround.ts`.
- Characters: `gen2.py` with `style_people.png` (anchor's walker + dogs crop), one call per view/breed, then
  `anim.py` (`/animate-pixminimax`, 4 frames, ~1 generation): walk / wag / sniff / jump. Dogs are generated with a
  bright GREEN collar so `hdchar.py dog` can find it, recolour it to the 4 collar colours and record the leash point in
  `src/art/hd/meta.json` (`hdDogCollar`). `hdchar.py walker` also writes the 12 employee hoodies (hue swap).
  Frame picks: walk 1,2 / wag 0,2 / sniff 3,4 / jump 3 (pixminimax frame 0 = the input).
- Anything still 16px is Scale2x'd in HD (`art/scale2x.ts`: `registerSheet` for sprites, `paintSmooth` for shop signs),
  so the whole screen sits on the 32px pixel grid.
  Since 2026-12-16 also everything else (`art/hdSmooth.ts`): the HD bake ctx swaps any 16px canvas/PNG drawn at ~1:1 for
  its cached Scale2x copy (`smoothDraws`), city styles' painted buildings go through `paintSmooth`, landmarks are painted
  once to a trimmed 16px layer and doubled per chunk (`paintLayer` + `drawSmoothPart`), painted city ground (sand, calçadão,
  cliffs, water) goes on one 16px layer per chunk, 16px PNG textures from `art/png` and `paintedSheet` sprites and
  uprights are swapped for smoothed textures (frames halved). HD robots (`robot`, `robot-idle`, `robot-<i>`, walker frame
  layout, 40px gen2 + pixminimax walk, chest panel recoloured per employee) and era roof pools `hdroof-solar`/`hdroof-helipad`.
- Vehicles: the code expects every vehicle sprite to face RIGHT (left-bound lanes mirror it). PixelLab drew the 3/4 cars
  and the taxi facing LEFT despite the prompt; they were mirrored per frame on 2026-12-16. Check new batches.

Full HD conversion swarm (2026-12-16, 6 agents + integrator; ~893 generations, account at 102 left):
- Facade tags: `src/art/hd/fac-<tag>_<kind>-w<W>f<F>-d<D>-<n>.png` (`render/hdFacades.ts`). Tag = `BuildingDef.style` when the
  building has one (it then never falls back to the Villa set), else the AREA id (porteño areas fall back to untagged
  `fac-<kind>-...` = Villa). Tags may hold dashes (`^fac-([a-z-]+_)?`), not capitals (`chinoTemplo` can't match yet).
  casa and ph stand in for each other; a facade with door bay D also serves bay W-1-D mirrored.
- Installed tags: BA styles `lb-conventillo`, `lb-bodegon`, `pm-dock`, `pm-torre`, `frances` (Recoleta), `tg-palafito`,
  `chino`, `nordelta`, `garita`; BA areas `microcentro`, `caballito`, `belgrano`; city styles `salteno`, `colonial`,
  `galeria`, `fueguina`, `cusco`, `sillar`, `balcon`, `chapa`, `ladrillo`, `ecuador-colonial`, `rambla`, `praia`
  (copy of rambla), `moderno`, `curitiba-madeira`, `marplatense`, `chalet`, `guianas-stilt`, `floripa-acoriana`.
  `bldinv.cjs` lists which combos exist per area; uncovered combos keep the Scale2x'd 16px fronts.
- `gen2.py --bg` = KEEP the background (`no_background: false`). Facades MUST use `--bg`: without it PixelLab strips
  plaster walls and `hdinstall.py` rejects the holes. Candidates per 10-generation call: 32x64 -> 25, 64x64 -> 16,
  64x96 -> 9, 86-170px -> 4, above -> 1 (a 160x160 call cost 15).
- `hdinstall.py`: checks coverage only; its frame test (`dark > 2`) compares a fraction with 2 and never fires, and
  opaque white margins pass too: look at every sheet. Agents fixed sky/white strips with scratch scripts (crop the strip,
  repeat plain wall rows/columns, never resample): `swarm/barrios-north/{skyfill,vfit}.py`, `swarm/cities-coast/fill2.py`.
  Taller variants were made by repeating storeys / dropping window columns of a whole facade (Microcentro, Puerto Madero).
- Lot sprites (Moon/Mars): `worldBaker.bakeHdLot()` draws a standalone sprite per building for `domo*` styles, looked up
  as `hdPool(style without dashes + kind)` -> `hdroof-domocasa|domoph|domoedificio|domomartecasa|domomarteph|domomarteedificio-<n>`
  (Mars small domes = Moon ones rust-tinted). Era roof pools `hdroof-solar-*`, `hdroof-helipad-*`. HD robots `robot`,
  `robot-idle`, `robot-0..11` (walker frame layout, 20x34).
- Screenshots: `shotarea2.cjs` needs `?hd&dogs` (sandbox) to teleport. The whole world is one location: every area is
  reachable by placing the walker at `location.areas[i].spawn` + a `travel` event, then `cam.stopFollow()`,
  `cam.setBounds(-1e5,-1e5,2e5,2e5)` and `centerOn` any tile. Vite reloads the page when files under src change
  (new PNGs, the other sessions' edits): wait for `window.__paseador` again and retry.
- Still old art (Scale2x): rascacielos/torre (`bakeTower` has no HD hook), favela/salvador/recife/manaus/cartagena/
  barranquilla/bh/brasilia styles, most edificios and shops abroad, styled shops, one-off combos, landmarks, Chino temple,
  Nordelta roofs, `sillar-portal`, Tigre `tg-puesto`, pedestrians, porteño life, era roof gadgets other than solar/helipad.

HD terrain (2026-12-16, swarm 2 `terrain`): `terrain_hd.py` paints the rest of the ground procedurally in the anchor's
muted palette (no credits): `wangv-water-{plata,muddy,river,lake,sea,pacific}` (256px = 8x8 cells, seamless), surf strips
`wfoamN/S-<kind>`, river walls `wwall-N/S`, lake banks `wbank-*`, `sand` (+`sand-wet`), `calcadao` (Copacabana),
`brick`, `cliff` (+`-top` railing, `-foot` rubble), `regolith-`/`crater-`/`craterrim-` for luna/marte, `filler`,
`rail-*` (track, ballast, fences, crossing rails, barrier sprite), `mark-bike`/`mark-cone`, `curb-N/S`, `edge-N/S`,
patio floors/macetas/parra, `roof-tar*`, `cazuela`, era sprites (`era-chargepost`, `era-climber`, `era-tetherbase`,
`era-tether`). Multi-cell textures are sampled per cell by `wangGround.drawGroundCell` (32 HD px per cell); sprites by
`drawGroundSprite`. `cityBaker.paintHdGround` is the HD branch of `paintCityGround`. Landmarks that ask
`fillGroundTex('water-*')` on their 16px layer get that rect cleared and the HD water laid under the layer
(`captureWater` + `worldBaker.bakeSmoothLandmark`), so Tigre's Lujan is brown and the diques murky. Rerun the script
to tweak colours (`OUT=dir` writes elsewhere for previews).

Andes / south finishing (2026-12-16, swarm2 abroad-andes-south):
- `hdderive.py TAG TARGET SOURCE [--max N] [--dry DIR]`: makes a missing facade combo from a style's installed fronts with
  no credits (crop to the door bay, repeat a window bay or a middle storey on the best-matching seam, mirror window bays
  left of a door; `heal()` hides the outline a bay brings to an inner seam). All residential combos of colonial, salteno,
  fueguina, galeria, rambla/praia, ecuador-colonial, cusco, chalet, sillar, sillar-portal, balcon, marplatense, chapa,
  ladrillo, guayaquil-penas were filled this way from 1-3 generated sizes.
- Styled shops: `fac-<style>_tienda-w2f2-d0` (one 64x64 call per style, "no text, no lettering") widened by hdderive; KINDS
  in render/hdFacades.ts falls back from every shop kind to `tienda`, and worldBaker `hdStyledSign` cuts the painted sign
  board (ink frame) out of the 16px painting and draws it Scale2x'd over the HD front.
- Roofs: `roof_andes.py` (procedural) -> `hdroof-tejas-*`, `hdroof-tejasdk-*` (barrel tiles), `hdroof-chapaazul-*`;
  render/hdRoofs.ts maps each Andean style to a family; `bare: true` (tile roofs) skips the rooftop props.
- gen2 at 64x64 --bg: 16 candidates for $0.08 when the subscription generations are used up (96x64: 9).

HD landmarks (2026-12-16, swarm 2):
- `edit2.py SRC[,SRC..] OUT[,OUT..] "desc" [--nobg]` -> `/edit-images-v2` (Pro, up to 512x512, keeps structure, text and
  colours remarkably well). Input = the Scale2x'd 16px painting; output same size. Cost per call ~$0.08 (<=170px) to
  $0.15 (512px), batches share a call: <=64px 16 images, <=80px 9, <=128px 4. Use `--nobg` for sprites, none for baked art.
  `edit_up.py` (pixen, 1x -> 2x target, 1 generation) is cheaper but redraws/changes designs: not used.
- Hooks: `art/hd/upright-<key>.png` and `split-<name>-<x>-<y>.png` (Props.upright, exactly 2x the painted canvas) and
  `art/hd/landmark-<name>.png` (worldBaker.bakeSmoothLandmark via hdFacades.hdLandmark: exactly 2x the trimmed 16px layer
  that `paintLayer` paints; size mismatch -> old Scale2x path). Scratch pipeline (dump of every painted layer, cluster/tile
  splitter for >512px art, post masks: semi-transparent shadows and dropped thin poles revert to the source):
  `%TEMP%/claude/.../swarm2/landmarks/{dump.cjs,run.py,big.py,jobs2.py}`.

Scale standard (2026-12-16, world px = HD px / 2): walker 18 tall; dogs 11-23 long (meta.json sizes); cars/taxi 28-37
(gen2 80x40 canvas, side profile facing RIGHT, no --bg: 16 cutouts per call, ~$0.08); colectivos ~60 (the 41px HD
buses were LENGTHENED by repeating a door-free body span, which keeps the real liveries: regenerating with a livery
--ref lost the colours to the style image). Traffic.ts sizes shadows by the drawn width. Bus lineup check:
scratchpad scale_lineup.png. A white frame/sky strip on facades: hdtrim.py (run by hdinstall.py).

HD default, swarm 2 finish (2026-12-16; HD is the default, `?nohd` = old 16px art; account ended at 0 generations, $0.00):
- New tools: `roof_hd.py` (stub: the porteño chapa/pizarra/zinc roof generator was overwritten; tiles are installed),
  `roof_andes.py` (tejas/tejasdk/chapaazul), `terrain_hd.py` (75 `wangv-*` ground/water/rail/era textures, no credits),
  `hdderive.py` (missing facade combos from installed fronts), `edit2.py` (landmark refine via /edit-images-v2).
  Tower and tropics composers (repeat whole storeys/bays, move the door bay, no resampling) live in the swarm2 scratch
  dirs (`towers/compose.py`, `abroad-tropics/fac.py`).
- Hooks: `render/hdRoofs.ts hdStyledRoof` (style -> roof family; `tejas*`/`pizarra` roofs default to `bare`: no AC, tanks or
  era gadgets on pitched tile/slate roofs); `bakeTower` takes `fac-torre_edificio-*` fronts; `bakeChalet` HD path
  (`hdroof-chaletdos/chalettres-*`); `hdFacades.hdLettered` (lettered fronts: never mirrored, no game sign);
  `worldBaker.hdStyledSign`; era gadgets `hdroof-{dome,vat,mast,antenna,pool,beacon}`; the franquicia rooftop billboard
  is painted at 2x in code (`billboard()`); character/critter sheets load from `art/hd/<key>@WxH.png`.
- Still old (measured with `window.__hdLeftovers`, verifier tour, stage 0 and 11): ~115 landmarks/backdrops (all abroad
  plus BA `diques`, `vueltaDeRocha`, `tranviaVias`, `tgRio`, `recoletaCementerio` ground), ~11 BA styled one-offs (Chino
  temple: tag `chinoTemplo` needs a lowercase tag or regex change, tg-puesto x4, pm-dock x2, bodegones x2, mc-teatro,
  mc-pizzeria, nordelta casa-w5f2, frances casa-w3f3/kiosco-w2f4, chino x4), 3-5 porteño combos (kiosco-w3f2-d1,
  panaderia-w2f4-d1, tigre kiosco-w2f1-d1, edificio-w3f4-d0 / w2f5-d1 at stage 11) with their 16px shop sign and awning,
  ~190 smoothed sprite textures (abroad critters/people/vehicles, cow, swan, quiltros, recoleta cats/cafe, paragliders,
  belgrano dragon, mc-neon-*, calesita, bikes, limo, rocket, drone, balloons, tg-mimbre, lb-barco-1, banner).
  Re-run: `swarm2/auditor/audit_hd.cjs OUTDIR 0,11` next to playwright-core (~10 min).

HD swarm 3 + verifier (2026-12-16; landmarks north/south, characters BA/abroad, props-vehicles, BA one-offs):
- Installed: ~45 critter sheets abroad, all BA critters (cafe tables, cats, cow, swan, calesita, dragon), 50+ `icon-*`,
  `emote-*`, `pack-walker`, `helmet`, `flame`, `dust`, 66 vehicle/boat/cable-car/prop sheets (`mc-neon-0..3` included),
  ~95 `upright-*` and ~60 `landmark-*` (incl. `andes`, `rioBackdrop`, `vueltaDeRocha`), BA one-off fronts (`mc-teatro`,
  `mc-pizzeria`, `pm-dock_cafe|kiosco`, `chinoTemplo_kiosco` (the tag regex now takes capitals), `tg-puesto`, nordelta w5f2).
- Verifier sweep (`scratchpad/v3/sweep.py`, `cmp.py`): every file loads, sheets are whole multiples of `@WxH`, frame counts
  equal the 16px sheets (read in `?nohd`), facades exactly W*32 x F*32, no duplicate keys or backups in `art/hd`.
  Removed as half-done/wrong (back on old art): `landmark-illimani` (tile seams), `upright-manaus-teatro` (mismatched
  halves, ghosted right edge), `hire-home` (house marker became a diamond). White sky/frame pixels on the border of
  `pm-dock_cafe-0/2/4`, `pm-dock_kiosco-0`, `mc-pizzeria_panaderia-1` replaced by the nearest inner pixel (no resampling).
- Made but never installed (interrupted run, scratch `swarm3/landmarks-south/out/*.e1.png`): diques, tgRio, tranviaVias;
  diques has translucent squares along the quay. `swarm3/landmarks-north` big_cart (cartagena-murallas) is unfinished.
- Scripts must press Play now: the HTML start screen pauses the game (`document.getElementById('play').click()`), else
  sprite scans find nothing. Shots: `v3_shot.cjs OUT "?dogs" name=style:<style>|lm:<landmark>|area:<id>[:dx:dy:zoom]`.
- Still old after this round: 73 landmarks/backdrops (mountains, coasts, rivers abroad; BA `diques`, `tgRio`,
  `tranviaVias`, Recoleta cemetery base; `illimani`; Luna craters), upright `manaus-teatro`, `upright-monumento`,
  `hire-home` / `home-arrow` (tinted markers). Buildings, roofs, towers, signs, ground: none at stage 0 or 11.
  BA area combos without an area-tagged front use the Villa HD front (`villa-fallback`, ~170 spots): HD, not 16px.

### HD completion pass (2026-12-16)

The earlier missing-art lists are historical. The default HD set now covers all 132 baked landmark
names, including the 73 former fallbacks. The two upright monuments, both missing split layers
(Valparaíso and Cartagena), and the employee house now have their own sprites.

- Run `python tools/pixellab/check_hd.py` after installing sheets. It checks decoding, unique keys,
  frame divisions, blank or frozen animations, dog poses, collars and metadata. The final two
  Manaus dolphin frames are intentionally transparent. Generate eight distinct dog poses before
  recoloring, especially the blink and both sniff frames.
- PixelLab refined the dancers, readers, street life, theatre, monument and lunar craters.
  The other scenery uses procedural 2× detail, including granite, rail heads, vegetation,
  snow shadows, water reflections and timber. Preserve the original transparent water masks.
  Keep the lettering on the original grid when reassembling the monument and crater plates.
- `landmark-*.png` files are loaded as HTML images for the map baker. Look them up with
  `hdLandmark(name)` in `render/hdFacades.ts`. Only the baked map chunks need GPU textures.
  Uprights and splits still use Phaser textures and must match twice the trimmed painting size.
- Regional shop painters pass the local name to `setShopLabel`. The HD baker draws the sign
  over unlettered fronts at native resolution. The 122 positions include the Cono Sur signs
  that the previous pixel scan missed.
- In a dev game after Play, inspect `window.__hdLeftovers.smoothedTextures()` after visiting
  every area. Check `window.__hdLeftovers.dump()` after baking all areas and stages.
  The only expected category is `villa-fallback`, which reuses a Villa HD facade.
