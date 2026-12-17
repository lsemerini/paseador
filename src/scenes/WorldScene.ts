import { craterCost, isCrater } from '../config/craters';
import { firulaised } from '../sim/clients';
import Phaser from 'phaser';
import { CAPS } from '../config/capabilities';
import { capName, partName } from '../ui/tree';
import { smoothText } from '../ui/text';
import { pixelZoom } from '../view';
import { BREED_IDS, type BreedId } from '../art/sprites/dogs';
import { employeeTexture, TEX } from '../art/textures';
import { hexToInt, PALETTE } from '../art/palette';
import { sfx } from '../audio/sfx';
import { BREEDS, breedName } from '../config/breeds';
import { TUNING } from '../config/tuning';
import { ClientMarkers } from '../render/ClientMarkers';
import { incomePerMinute } from '../sim/clients';
import type { GameEvent } from '../sim/events';
import { InputController } from '../input/InputController';
import { DogView } from '../render/DogView';
import { Fx } from '../render/Fx';
import { LeashRenderer } from '../render/LeashRenderer';
import { Props } from '../render/Props';
import { Traffic } from '../render/Traffic';
import { WalkerView } from '../render/WalkerView';
import { GroundChunks } from '../render/GroundChunks';
import { zoneOf } from '../world/atlas';
import { areaRect, walkNeighbours, zoneRect } from '../world/layout';
import { DEPTH } from '../render/layers';
import { dominantTrait } from '../sim/personality';
import { t, type StringKey } from '../i18n/strings';
import { FixedStepper, SimWorld } from '../sim/world';
import { RouteLines } from '../render/RouteLines';
import { clearSave, loadSave, loadSettings, writeSave, writeSaveData, writeSettings } from '../save/storage';
import { restore, retiredSave } from '../sim/save';
import { EmpireAmbience } from '../render/EmpireAmbience';
import { LocalView } from '../render/LocalView';
import { PortenoLife } from '../render/PortenoLife';
import type { GameApi } from '../ui/panels';
import type { Lang } from '../i18n/strings';
import type { RouteProblem } from '../sim/route';
import { upgradeInfo } from '../ui/upgradeInfo';
import { TILE, type TileRect } from '../world/types';
import { WORLD } from '../world/map';
import { DISTRICTS, STAGE, STAGES, placeCost, type AreaId, type DistrictId } from '../config/stages';
import { money } from '../ui/upgradeInfo';
import { label } from '../ui/kit';
import { cityDef, isCity } from '../config/cities';
import type { Employee } from '../sim/world';

const SAVE_EVERY = 15;

interface EmployeeView {
  view: WalkerView;
  leash: LeashRenderer;
  robot: boolean;
  /** The texture it is drawn with (employeeTexture): changes when a robot gets or loses its circuit. */
  tex: string;
  /** Red record button over a walker with no circuit yet. */
  rec: Phaser.GameObjects.Image;
}

/** How a Firulaisear'd country's dogs all look: the same mutt with the same red collar. */
const FIRULAIS_LOOK = { breed: 'mestizo', collar: 0 } as const;

export class WorldScene extends Phaser.Scene implements GameApi {
  sim!: SimWorld;
  simSpeed = 1;
  showCollision = false;
  showPaths = false;
  showLabels = false;
  /** `?dogs=N`: a playground with N test dogs (they don't use capacity). */
  sandbox = false;
  get travelling(): boolean { return !!this.arrival; }

  private stepper = new FixedStepper();
  private controls!: InputController;
  private walkerView!: WalkerView;
  private dogViews = new Map<number, DogView>();
  private leashes!: LeashRenderer;
  private fx!: Fx;
  private props!: Props;
  private traffic!: Traffic;
  private debugGfx!: Phaser.GameObjects.Graphics;
  private labels = new Map<number, Phaser.GameObjects.Text>();
  private dustOdo = 0;
  /** Sim time of the last "your walkers are robots now" toast (they convert together). */
  private robotToastAt = -Infinity;
  private markers!: ClientMarkers;
  private ambience!: EmpireAmbience;
  private localView!: LocalView;
  /** Semáforos of the 9 de Julio and the carpinchos (render/PortenoLife.ts). */
  private porteno!: PortenoLife;
  /** Sim time when a speech bubble was last shown per speaker (rationing). */
  private lastSaid = new Map<string, number>();
  /** The bubble each speaker is currently showing (a new line replaces it). */
  private bubbles = new Map<string, Phaser.GameObjects.GameObject[]>();
  private nextBark = 12;
  private employeeViews = new Map<number, EmployeeView>();
  private routes!: RouteLines;
  /** Fences, shade and signs over districts that haven't opened yet. */
  private fences: Phaser.GameObjects.GameObject[] = [];
  private stopSigns: Phaser.GameObjects.GameObject[] = [];
  /** Open areas when the stop signs were drawn (they change with stages and franchises). */
  private signsFor = '';
  /** Stage and districts opened the fences (and the ground's era) were last built for. */
  private fencedAt = '';
  private cameraArea: string | null = null;
  private arrival?: Extract<GameEvent, { type: 'travel' }>;

  get loadingDestination(): boolean {
    return !!this.arrival;
  }
  /** Seconds until the next autosave; a transaction pulls it forward. */
  private saveIn = SAVE_EVERY;
  /** Set while resetting so nothing writes the old progress back. */
  private noSave = false;

  constructor() {
    super('world');
  }

  create(): void {
    const loc = WORLD;
    const params = new URLSearchParams(window.location.search);
    this.sim = new SimWorld(loc, Number(params.get('seed') ?? 7));
    this.sandbox = params.has('dogs');
    // The sandbox is a playground: it neither loads nor saves progress.
    if (!this.sandbox) {
      const data = loadSave();
      if (data) restore(this.sim, data);
      const flush = () => this.save();
      window.addEventListener('beforeunload', flush);
      document.addEventListener('visibilitychange', () => document.hidden && flush());
      this.events.once('shutdown', () => window.removeEventListener('beforeunload', flush));
    }

    this.ground = new GroundChunks(this, loc);
    this.bakeGround();

    this.fx = new Fx(this);
    this.props = new Props(this, loc, this.fx);
    this.walkerView = new WalkerView(this);
    this.leashes = new LeashRenderer(this);
    this.debugGfx = this.add.graphics().setDepth(DEPTH.debug);
    this.controls = new InputController(this);
    this.markers = new ClientMarkers(this, this.sim);
    this.routes = new RouteLines(this);
    this.ambience = new EmpireAmbience(this, () => this.sim);
    this.localView = new LocalView(this, this.fx, this.props);
    this.porteno = new PortenoLife(this, loc, this.fx, (id, kind) => this.dogViews.get(id)?.emote(this, kind, this.sim.time));

    const cam = this.cameras.main;
    // The canvas is in device pixels: the camera zooms the pixel art (src/view.ts).
    cam.setZoom(pixelZoom());
    this.fitCamera();
    cam.setRoundPixels(true);
    this.buildFences();
    this.buildStopSigns();
    this.walkerView.update(this.sim.walker);
    cam.startFollow(this.walkerView.sprite, true, 0.14, 0.14, 0, 8);

    // Sandbox: test pack sizes 1 / 5 / 10 / 20 (keys 1-4 or the HUD buttons).
    this.registry.set('sandbox', this.sandbox);
    if (this.sandbox) this.setPackSize(Number(params.get('dogs')));
    const packKeys = [1, 5, 10, 20];
    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => {
      sfx.unlock();
      const i = ['1', '2', '3', '4'].indexOf(e.key);
      if (this.sandbox && i >= 0) this.setPackSize(packKeys[i]!);
      if (e.code === 'Space') this.sim.call();
    });
    // "¡Vamos!" on right click too.
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      sfx.unlock();
      if (p.rightButtonDown()) this.sim.call();
    });
  }

  override update(_time: number, deltaMs: number): void {
    // Don't move the pack or spend simulation time while the destination is hidden.
    const steps = this.arrival ? 0 : this.stepper.steps(deltaMs / 1000, this.simSpeed);
    const input = this.controls.read();
    const w = this.sim.walker.pos;
    for (let i = 0; i < steps; i++) {
      const ox = w.x;
      const oy = w.y;
      this.sim.step(this.stepper.dt, input);
      // Cars and buses are solid: walking into one stops you (sliding along it). Traffic still brakes for you.
      if (this.traffic?.blocks(w.x, w.y) && !this.traffic.blocks(ox, oy)) {
        if (!this.traffic.blocks(w.x, oy)) w.y = oy;
        else if (!this.traffic.blocks(ox, w.y)) w.x = ox;
        else {
          w.x = ox;
          w.y = oy;
        }
      }
    }
    const dt = steps * this.stepper.dt;
    this.render(dt);
    this.saveIn -= deltaMs / 1000;
    if (this.saveIn <= 0) this.save();
  }

  // --- game API (used by the HUD panels) ------------------------------------

  save(): void {
    this.saveIn = SAVE_EVERY;
    if (this.sandbox || this.noSave) return;
    writeSave(this.sim);
  }

  /** Save soon (after a transaction), but not every frame. */
  private saveSoon(): void {
    this.saveIn = Math.min(this.saveIn, 1.5);
  }

  /** The static map, baked lazily in chunks (render/GroundChunks.ts). */
  ground!: GroundChunks;

  /** Refresh the artwork when an era changes the city. */
  private bakeGround(): void {
    this.ground.setStage(this.sim.business.stage);
  }

  /** Prioritise the current view and the screen the camera is following. */
  private updateGround(): void {
    const cam = this.cameras.main;
    const w = this.sim.walker.pos;
    const area = this.sim.area;
    const zone = zoneRect(zoneOf(area));
    // What the camera shows, clipped to the zone you are in (right after a trip the camera may
    // still be framing the old place: baking everything in between would stall the frame), and a
    // screen around the walker (where the camera is going).
    // A hidden camera doesn't update worldView. Use its clamped arrival scroll instead.
    const vw = cam.width / cam.zoom;
    const vh = cam.height / cam.zoom;
    const x = cam.scrollX + (cam.width - vw) / 2;
    const y = cam.scrollY + (cam.height - vh) / 2;
    const v = this.arrival ? { x, y, right: x + vw, bottom: y + vh } : cam.worldView;
    const zx0 = zone.x * TILE;
    const zy0 = zone.y * TILE;
    const zx1 = (zone.x + zone.w) * TILE;
    const zy1 = (zone.y + zone.h) * TILE;
    const vx0 = Math.max(v.x, zx0);
    const vy0 = Math.max(v.y, zy0);
    const vx1 = Math.min(v.right, zx1);
    const vy1 = Math.min(v.bottom, zy1);
    const views = [{ x: w.x - vw / 2, y: w.y - vh / 2, width: vw, height: vh }];
    if (vx1 > vx0 && vy1 > vy0) views.push({ x: vx0, y: vy0, width: vx1 - vx0, height: vy1 - vy0 });
    // Warm the starting neighbourhood behind the menu. After that, look ahead
    // 16 tiles around the view instead of cycling through an entire country.
    const x0 = Math.max(zone.x, Math.floor((w.x - vw / 2) / TILE) - 16);
    const y0 = Math.max(zone.y, Math.floor((w.y - vh / 2) / TILE) - 16);
    const x1 = Math.min(zone.x + zone.w, Math.ceil((w.x + vw / 2) / TILE) + 16);
    const y1 = Math.min(zone.y + zone.h, Math.ceil((w.y + vh / 2) / TILE) + 16);
    const near = this.ground.stats.baked === 0
      ? [areaRect(area), ...walkNeighbours(area).map(areaRect)]
      : [{ x: x0, y: y0, w: x1 - x0, h: y1 - y0 }];
    const ready = this.ground.update(views, near, zone, this.loadingDestination);
    if (this.arrival) {
      cam.setVisible(ready);
      if (ready) {
        this.finishTravel(this.arrival);
        this.arrival = undefined;
      }
    }
  }

  /** Jubilarse: write the next run's save (bones kept) and start it. */
  retire(): void {
    if (this.sandbox || !this.sim.canRetire()) return;
    writeSaveData(retiredSave(this.sim));
    this.noSave = true;
    window.location.reload();
  }

  resetProgress(): void {
    this.noSave = true;
    clearSave();
    window.location.reload();
  }

  setLang(lang: Lang): void {
    this.save();
    writeSettings({ ...loadSettings(), lang });
    this.noSave = true;
    window.location.reload();
  }

  startRecording(employee: number, author = false): void {
    this.sim.startRecording(employee, author);
  }

  travel(to?: AreaId): void {
    this.sim.travel(to);
  }

  private finishTravel(e: Extract<GameEvent, { type: 'travel' }>): void {
    const sim = this.sim;
    this.cameras.main.fadeIn(350, 28, 23, 38);
    this.game.events.emit('toast', t('travel.arrived', { name: t(`area.${e.area}` as StringKey) }));
    // A place still without its infrastructure: what its rule is, in one line.
    if (sim.local.pioneering(e.area)) this.game.events.emit('toast', t(`local.${e.area}.arrive` as StringKey));
    if (e.lostDogs > 0) {
      // The dogs you were walking went home without you: show what that cost.
      const { x, y } = sim.walker.pos;
      this.time.delayedCall(300, () => {
        sfx.play('deny');
        for (let i = 0; i < e.lostDogs; i++) this.fx.puff(x + (i % 2 ? 1 : -1) * (6 + i * 3), y - 2);
        this.fx.floatText(x, y - 20, `-$${money(e.lostPay)}`, hexToInt(PALETTE.red));
      });
    }
  }

  /**
   * Keep the camera inside the zone the walker is in: the whole contiguous city
   * in Buenos Aires (you walk from barrio to barrio), the place itself elsewhere.
   */
  private fitCamera(): void {
    const zone = zoneOf(this.sim.area);
    if (this.cameraArea === zone) return;
    this.cameraArea = zone;
    const r = zoneRect(zone);
    this.cameras.main.setBounds(r.x * TILE, r.y * TILE, r.w * TILE, r.h * TILE);
    // Only this zone's streets have traffic; a street that runs on into the next barrio is one lane.
    this.traffic?.destroy();
    const lanes = this.sim.location.lanes
      .filter((l) => l.y >= r.y && l.y < r.y + r.h && l.x0 < r.x + r.w && l.x1 > r.x)
      .map((l) => ({ ...l }))
      .sort((a, b) => a.y - b.y || a.dir - b.dir || a.x0 - b.x0);
    const merged: typeof lanes = [];
    for (const l of lanes) {
      const prev = merged[merged.length - 1];
      if (prev && prev.y === l.y && prev.dir === l.dir && prev.x1 === l.x0 && !prev.jam && !l.jam && !prev.vehicles && !l.vehicles) prev.x1 = l.x1;
      else merged.push(l);
    }
    this.traffic = new Traffic(this, merged);
    this.props.focus(r);
    this.buildFences();
  }

  /** Shade and a construction fence over every district that is still closed. */
  private buildFences(): void {
    for (const o of this.fences) o.destroy();
    this.fences = [];
    this.fencedAt = this.fenceKey();
    // Only the zone you are in (the city: its closed barrios; elsewhere you only go once it's open).
    const zone = zoneRect(zoneOf(this.sim.area));
    const closed = this.sim
      .closedRects()
      .filter(({ rect: r }) => r.x < zone.x + zone.w && r.x + r.w > zone.x && r.y < zone.y + zone.h && r.y + r.h > zone.y);
    const isClosed = (tx: number, ty: number) =>
      closed.some(({ rect: r }) => tx >= r.x && tx < r.x + r.w && ty >= r.y && ty < r.y + r.h);
    const grid = this.sim.grid;
    const outside = (tx: number, ty: number) => tx < 0 || ty < 0 || tx >= grid.cols || ty >= grid.rows;
    for (const { district, rect } of closed) {
      this.fences.push(
        this.add
          .rectangle(rect.x * TILE, rect.y * TILE, rect.w * TILE, rect.h * TILE, hexToInt(PALETTE.ink), 0.5)
          .setOrigin(0)
          .setDepth(DEPTH.marker - 2),
      );
      // Fence along the edges that face open ground.
      const edge = (tx: number, ty: number, ox: number, oy: number, vertical: boolean) => {
        if (outside(tx + ox, ty + oy) || isClosed(tx + ox, ty + oy) || this.sim.location.ground[ty + oy]?.[tx + ox] === 'R') return;
        const x = vertical ? (ox < 0 ? tx * TILE + 3 : (tx + 1) * TILE - 3) : tx * TILE + 8;
        const y = vertical ? ty * TILE + 8 : oy < 0 ? ty * TILE + 4 : (ty + 1) * TILE - 2;
        this.fences.push(this.add.image(x, y, TEX.fence).setAngle(vertical ? 90 : 0).setDepth(DEPTH.marker - 1));
      };
      for (let tx = rect.x; tx < rect.x + rect.w; tx++) {
        edge(tx, rect.y, 0, -1, false);
        edge(tx, rect.y + rect.h - 1, 0, 1, false);
      }
      for (let ty = rect.y; ty < rect.y + rect.h; ty++) {
        edge(rect.x, ty, -1, 0, true);
        edge(rect.x + rect.w - 1, ty, 1, 0, true);
      }
      this.fences.push(...this.areaSign(rect, district));
    }
  }

  /** What the fences depend on: the stage and the districts opened so far. */
  private fenceKey(): string {
    // Infrastructure too: a crater base's sign says which base to inaugurate first.
    const infra = Object.values(this.sim.business.local).filter((l) => l?.infra).length;
    return `${this.sim.business.stage}|${Object.keys(this.sim.business.openedAt).length}|${infra}`;
  }

  /**
   * In the middle of a closed district: "Caballito · Opens with: Empleados $1500";
   * a barrio you buy, once its stage is open: "La Boca · Inaugurate Palermo first"
   * or "La Boca · Open it from the map $3M".
   */
  private areaSign(rect: TileRect, district: string): Phaser.GameObjects.GameObject[] {
    const stage = DISTRICTS[district as DistrictId].stage;
    const cx = (rect.x + rect.w / 2) * TILE;
    const cy = (rect.y + rect.h / 2) * TILE;
    // La cuadra is Villa del Parque itself; a barrio says its name.
    const name = district === 'cuadra' ? '' : `${t(`area.${district}` as StringKey)} · `;
    const lock = this.sim.placeLock(district as AreaId);
    // A crater base on the Moon: inaugurate the Moon (or the previous base) first, then found it from the map.
    if (isCrater(district)) {
      const after = this.sim.craterLock(district);
      const text = after
        ? `${name}${t('place.after', { name: t(`area.${after}` as StringKey) })}`
        : `${name}${t('crater.found', { cost: money(craterCost(district)) })}`;
      return this.signAt(cx, cy, text);
    }
    const text =
      lock && 'after' in lock
        ? `${name}${t('place.after', { name: t(`area.${lock.after}` as StringKey) })}`
        : this.sim.business.stage >= stage && district !== 'cuadra'
          ? `${name}${t('place.buy')}  $${money(placeCost(district as AreaId))}`
          : `${name}${t('stage.locked', { name: t(`stage.${STAGES[stage]!.id}` as StringKey) })}  $${money(STAGES[stage]?.gateCost ?? 0)}`;
    return this.signAt(cx, cy, text);
  }

  private signAt(cx: number, cy: number, text: string): Phaser.GameObjects.GameObject[] {
    const label = smoothText(this, cx, cy, text, hexToInt(PALETTE.ink)).setOrigin(0.5).setDepth(DEPTH.marker);
    const bg = this.add
      .rectangle(cx, cy, label.width + 10, 13, hexToInt(PALETTE.yellow))
      .setStrokeStyle(1, hexToInt(PALETTE.ink))
      .setDepth(DEPTH.marker - 0.5);
    return [bg, label];
  }

  /** A little sign over each colectivo stop: where it goes, or that it isn't running yet. */
  private buildStopSigns(): void {
    for (const o of this.stopSigns) o.destroy();
    this.stopSigns = [];
    this.signsFor = this.sim.openAreas().join();
    for (const a of this.sim.location.areas) {
      if (a.id !== 'villa' && a.id !== 'palermo' && !this.sim.areaOpen(a.id)) continue;
      const dests = this.sim.openAreas().filter((x) => x !== a.id);
      const text = !this.sim.canTravel()
        ? t('travel.soon')
        : dests.length === 1
          ? `→ ${t(`area.${dests[0]}` as StringKey)}`
          : t('travel.sign');
      const x = a.stop.x * TILE;
      const y = a.stop.y * TILE - 24;
      const label = smoothText(this, x, y, text, hexToInt(PALETTE.paper)).setOrigin(0.5, 1).setDepth(DEPTH.marker);
      const bg = this.add.rectangle(x, y + 1, label.width + 6, 10, hexToInt(PALETTE.blue)).setOrigin(0.5, 1).setDepth(DEPTH.marker - 0.5);
      this.stopSigns.push(bg, label);
    }
  }

  private render(dt: number): void {
    const sim = this.sim;
    const w = sim.walker;
    // Delivered dogs walk into their house instead of vanishing.
    for (const e of sim.events) if (e.type === 'deliver') this.sendHome(e.dog, e.door);
    this.syncDogViews();
    this.syncEmployeeViews();
    this.walkerView.update(w, sim.tug, sim.time);
    for (const d of sim.dogs) this.dogViews.get(d.id)?.update(w, sim.time);
    for (const e of sim.employees) {
      const ev = this.employeeViews.get(e.id);
      if (ev) {
        ev.view.update(e.walker, e.tug, sim.time);
        // No circuit yet (and not being recorded): a bobbing record button over the head.
        const idle = !e.route && sim.recording?.employee !== e.id;
        ev.rec.setVisible(idle);
        if (idle) ev.rec.setPosition(ev.view.sprite.x, ev.view.sprite.y - 17 + Math.round(Math.sin(sim.time * 3 + e.id) * 1.5));
      }
      for (const d of e.dogs) this.dogViews.get(d.id)?.update(e.walker, sim.time);
    }

    this.localView.update(
      sim,
      dt,
      this.walkerView.sprite,
      sim.employees.flatMap((e) => {
        const ev = this.employeeViews.get(e.id);
        return ev ? [{ e, sprite: ev.view.sprite }] : [];
      }),
    );
    for (const e of sim.events) {
      this.onEvent(e);
      this.localView.onEvent(e, sim);
      this.game.events.emit('simEvent', e);
    }
    sim.events.length = 0;
    this.ambientBark();
    if (sim.openAreas().join() !== this.signsFor) this.buildStopSigns();
    // A stage opened without its event (a save edited by hand, the console): no stale fence or sign stays up.
    if (this.fenceKey() !== this.fencedAt) {
      this.buildFences();
      this.bakeGround();
    }
    this.markers.update(sim, sim.time);
    // Being dragged by the pack kicks up dust.
    if (Math.hypot(sim.tug.x, sim.tug.y) > 22 && Math.random() < 0.15) this.fx.dust(w.pos.x, w.pos.y, Math.sign(sim.tug.x));

    // Footstep dust.
    if (w.stepDist > 0) {
      this.dustOdo += w.stepDist * (dt > 0 ? 1 : 0);
      if (this.dustOdo > 14) {
        this.dustOdo = 0;
        this.fx.dust(w.pos.x, w.pos.y, Math.sign(w.vel.x));
      }
    }

    const movers = [w.pos, ...sim.employees.map((e) => e.walker.pos), ...sim.allDogs().map((d) => d.pos)];
    this.updateGround();
    this.props.setRivalsRetired(sim.business.stage >= STAGE.robots);
    this.props.update(sim.time, dt, w.pos, sim.flocks);
    this.traffic.update(dt, movers);
    this.ambience.update(sim.time, dt);
    this.porteno.update(sim, dt);
    const views = (ids: readonly { id: number }[]) => ids.map((d) => this.dogViews.get(d.id)).filter((v): v is DogView => !!v);
    this.leashes.draw(this.walkerView.hand(w), views(sim.dogs), w.pos.y + 0.25);
    for (const e of sim.employees) {
      const ev = this.employeeViews.get(e.id);
      ev?.leash.draw(ev.view.hand(e.walker), views(e.dogs), e.walker.pos.y + 0.25);
    }
    this.routes.draw(sim, sim.time);
    this.drawDebug();
    this.drawLabels();
    this.registry.set('dogCount', sim.dogs.length);
    this.registry.set('clientDogs', sim.clientDogs());
    this.registry.set('capacity', sim.business.capacity);
    this.registry.set('money', sim.business.money);
    this.registry.set('perMin', incomePerMinute(sim.business, sim.time));
    this.registry.set('walked', w.odometer);
    this.registry.set('hint', this.hint());
  }

  // --- game events ----------------------------------------------------------

  private onEvent(e: GameEvent): void {
    const sim = this.sim;
    switch (e.type) {
      case 'rescue':
        this.fx.puff(e.x, e.y);
        break;
      case 'yank':
      case 'hop':
        this.fx.dust(e.x, e.y);
        break;
      case 'emote':
        this.dogViews.get(e.dog)?.emote(this, e.kind, sim.time);
        if (e.kind === 'alert') this.barkOf(e.dog);
        break;
      case 'call':
        this.shout(t('shout.call'));
        sfx.play('call');
        break;
      case 'butcherStare':
        this.dogViews.get(e.dog)?.emote(this, 'heart', sim.time);
        this.sayOnce('walker', 'butcher', t('say.butcher'), () => this.walkerAnchor(), 20);
        break;
      case 'pickup': {
        const c = sim.clients.find((cl) => cl.id === e.client)!;
        if (e.employee !== null) {
          // Employees work quietly: a bark if you can see it, and the new-breed news.
          if (this.onScreen(e.x, e.y)) this.time.delayedCall(180, () => this.barkOf(e.dog));
          if (e.discovered) this.game.events.emit('toast', t('toast.newBreed', { breed: breedName(e.breed) }));
          break;
        }
        sfx.play(e.discovered && sim.business.discovered.length > 1 ? 'discover' : 'pickup');
        this.time.delayedCall(180, () => this.barkOf(e.dog));
        if (e.discovered && sim.business.discovered.length > 1)
          this.game.events.emit('toast', t('toast.newBreed', { breed: breedName(e.breed) }));
        if (sim.business.totalWalks === 0 || Math.random() < 0.5)
          this.sayOnce('owner', 'pickup', t(`say.pickup.${e.breed}`, { name: breedName(e.breed) }), () => ({ x: c.door.x, y: c.door.y - 26 }), 0);
        break;
      }
      case 'walkDone':
        if (sim.dogs.some((d) => d.id === e.dog)) sfx.play('done');
        this.fx.heart(e.x, e.y - 12);
        break;
      case 'deliver': {
        if (e.employee !== null) {
          // Automatic income: coins and a number where it happens, no chatter.
          if (this.onScreen(e.door.x, e.door.y)) {
            sfx.play('coin');
            this.fx.floatText(e.door.x, e.door.y - 10, `+$${money(e.amount + e.tip)}`, hexToInt(PALETTE.yellow));
            this.fx.celebrate(e.door.x, e.door.y + 2);
          }
          this.game.events.emit('money', e.amount + e.tip);
          this.saveSoon();
          break;
        }
        this.saveSoon();
        sfx.play('coin');
        this.fx.coins(e.door.x, e.door.y, Math.min(6, 2 + Math.round(Math.log10(Math.max(1, e.amount)) * 1.5)));
        this.fx.celebrate(e.door.x, e.door.y + 2);
        this.fx.floatText(e.door.x, e.door.y - 10, `+$${money(e.amount)}`, hexToInt(PALETTE.yellow));
        if (e.tip > 0) {
          sfx.play('tip');
          this.fx.floatText(e.door.x, e.door.y - 18, `+$${money(e.tip)}`, hexToInt(PALETTE.grass), 350);
          this.sayOnce('owner', 'tip', t('say.tip'), () => ({ x: e.door.x, y: e.door.y - 20 }), 0);
        } else if (Math.random() < 0.3) {
          this.sayOnce('owner', 'thanks', t('say.thanks'), () => ({ x: e.door.x, y: e.door.y - 20 }), 0);
        }
        this.game.events.emit('money', e.amount + e.tip);
        break;
      }
      case 'clientUnlocked': {
        const c = sim.clients.find((cl) => cl.id === e.client)!;
        sfx.play('unlock');
        this.game.events.emit('toast', t('toast.newClient', { name: breedName(c.breed) }));
        break;
      }
      case 'clientWaiting': {
        const c = sim.clients.find((cl) => cl.id === e.client)!;
        // Walking past several doors with a full pack: one boop, not five.
        if (sim.time - (this.lastSaid.get('fullSfx') ?? -Infinity) > 4) {
          this.lastSaid.set('fullSfx', sim.time);
          sfx.play('full');
        }
        this.sayOnce('owner', 'waiting', t('say.waiting'), () => ({ x: c.door.x, y: c.door.y - 26 }), 25);
        break;
      }
      case 'packFull':
        if (sim.business.capacity >= 3) this.sayOnce('walker', 'full', t('say.full'), () => this.walkerAnchor(), 30);
        break;
      case 'purchase':
        sfx.play('buy');
        this.saveSoon();
        this.fx.coins(sim.walker.pos.x, sim.walker.pos.y - 8, 2);
        this.game.events.emit('toast', t('up.bought', { name: upgradeInfo(e.item, e.level).name, n: e.level }));
        if (e.item === 'marte') {
          // The end of the run: a big send-off, then the way to the next one (Jubilarse).
          this.save();
          sfx.play('objective');
          this.cameras.main.flash(600, 242, 201, 76);
          for (let k = 0; k < 4; k++)
            this.time.delayedCall(k * 400, () => this.fx.celebrate(sim.walker.pos.x + (k - 1.5) * 20, sim.walker.pos.y - 10));
          this.game.events.emit('toast', t('end.title'));
          this.game.events.emit('toast', t('end.text'));
        }
        break;
      case 'stage': {
        sfx.play('objective');
        this.time.delayedCall(250, () => sfx.play('discover'));
        this.save();
        this.fx.celebrate(sim.walker.pos.x, sim.walker.pos.y - 6);
        this.fx.coins(sim.walker.pos.x, sim.walker.pos.y - 8, 6);
        this.cameras.main.flash(250, 242, 201, 76);
        const id = STAGES[e.stage]!.id;
        this.game.events.emit('toast', t('stage.opened', { name: t(`stage.${id}` as StringKey) }));
        this.game.events.emit('toast', t(`stage.${id}.news` as StringKey));
        this.buildFences();
        this.buildStopSigns();
        this.bakeGround();
        break;
      }
      case 'unit':
        sfx.play('buy');
        this.saveSoon();
        break;
      case 'milestone': {
        sfx.play('objective');
        const name = t(`unit.${e.unit}` as StringKey);
        this.game.events.emit('toast', t('emp.milestone', { n: e.count, name }));
        break;
      }
      case 'enterArea':
        // Walked across the avenue into the next barrio.
        this.fitCamera();
        this.game.events.emit('toast', t('travel.walkIn', { name: t(`area.${e.area}` as StringKey) }));
        if (sim.local.pioneering(e.area)) this.game.events.emit('toast', t(`local.${e.area}.arrive` as StringKey));
        break;
      case 'travel':
        sfx.play('call');
        this.saveSoon();
        this.arrival = e;
        this.fitCamera();
        this.buildStopSigns();
        this.cameras.main.centerOn(sim.walker.pos.x, sim.walker.pos.y);
        break;
      case 'robotize': {
        sfx.play('discover');
        this.saveSoon();
        const emp = sim.employees.find((x) => x.id === e.employee);
        if (emp) {
          this.fx.puff(emp.walker.pos.x, emp.walker.pos.y);
          this.fx.celebrate(emp.walker.pos.x, emp.walker.pos.y - 10);
        }
        // The whole team turns into robots at once: one toast for all of them.
        if (sim.time - this.robotToastAt > 1) this.game.events.emit('toast', t('robot.all'));
        this.robotToastAt = sim.time;
        break;
      }
      case 'city':
        sfx.play('discover');
        this.save();
        this.game.events.emit('toast', isCity(e.city) ? t('city.bought', { name: cityDef(e.city).name }) : t('barrio.bought', { name: t(`area.${e.city}` as StringKey) }));
        break;
      case 'infra': {
        // A place's infrastructure: automation works there and the place is inaugurated.
        sfx.play('objective');
        this.time.delayedCall(250, () => sfx.play('discover'));
        this.save();
        this.fx.celebrate(sim.walker.pos.x, sim.walker.pos.y - 6);
        this.fx.coins(sim.walker.pos.x, sim.walker.pos.y - 8, 4);
        this.cameras.main.flash(200, 242, 201, 76);
        this.game.events.emit('toast', t('local.inaugurated', { name: t(`area.${e.area}` as StringKey) }));
        this.game.events.emit('toast', t(`local.${e.area}.done` as StringKey));
        break;
      }
      case 'crater': {
        // A crater base on the Moon: founded (its fence comes down) or inaugurated.
        const name = t(`area.${e.crater}` as StringKey);
        this.save();
        if (e.step === 'open') {
          sfx.play('discover');
          this.game.events.emit('toast', t('crater.bought', { name }));
          break;
        }
        sfx.play('objective');
        this.time.delayedCall(250, () => sfx.play('discover'));
        this.fx.celebrate(sim.walker.pos.x, sim.walker.pos.y - 6);
        this.fx.coins(sim.walker.pos.x, sim.walker.pos.y - 8, 4);
        this.cameras.main.flash(200, 242, 201, 76);
        this.game.events.emit('toast', t('crater.inaugurated', { name, n: e.mul ?? 1 }));
        this.game.events.emit('toast', t(`crater.${e.crater}.done` as StringKey));
        break;
      }
      case 'hire': {
        sfx.play('discover');
        this.saveSoon();
        const emp = sim.employees.find((x) => x.id === e.employee);
        this.game.events.emit('toast', t('auto.hired', { name: emp?.name ?? '' }));
        break;
      }
      case 'recordStart':
        sfx.play('record');
        break;
      case 'recordCancel':
        sfx.play('deny');
        break;
      case 'routeResult': {
        const emp = sim.employees.find((x) => x.id === e.employee);
        if (e.ok) {
          sfx.play('objective');
          this.saveSoon();
          // A ruta de autor goes on its trial: that toast says it.
          if (sim.trial?.employee !== e.employee) this.game.events.emit('toast', t('rec.ok', { name: emp?.name ?? '', n: emp?.eligible.size ?? 0 }));
        } else {
          sfx.play('deny');
          this.game.events.emit('toast', t(`rec.${e.problem ?? 'tooShort'}` as `rec.${RouteProblem}`));
        }
        break;
      }
      case 'objective':
        sfx.play('objective');
        this.saveSoon();
        this.game.events.emit('toast', e.reward > 0 ? `${t('obj.done')} ${t('obj.reward', { n: e.reward })}` : t('obj.done'));
        if (e.reward > 0) {
          this.fx.floatText(sim.walker.pos.x, sim.walker.pos.y - 20, `+$${money(e.reward)}`, hexToInt(PALETTE.yellow));
          this.game.events.emit('money', e.reward);
        }
        break;
      case 'capability': {
        // M2: a pioneer goal done: its capability, and the place can be inaugurated.
        sfx.play('discover');
        this.saveSoon();
        const cap = capName(e.area);
        this.game.events.emit('toast', cap ? t('tree.capEarned', { name: cap }) : t('tree.baseEarned', { name: t(`area.${e.area}` as StringKey) }));
        break;
      }
      case 'capCircuit': {
        // M3: a capability circuit bought in a place: it pays its weight more.
        sfx.play('discover');
        this.saveSoon();
        const w = Object.values(CAPS).find((c) => c.id === e.cap)?.weight ?? 0;
        this.game.events.emit('toast', t('celu.capBought', { name: t(`cap.${e.cap}` as StringKey), area: t(`area.${e.area}` as StringKey), n: Math.round(w * 100) }));
        break;
      }
      case 'trialStart':
        // M4: a ruta de autor on its 60 s trial against the standard circuit.
        this.game.events.emit('toast', t('trial.start'));
        break;
      case 'trial': {
        this.saveSoon();
        const place = t(`area.${e.area}` as StringKey);
        if (e.kept) {
          sfx.play('discover');
          this.game.events.emit('toast', t('trial.kept', { place, stars: '★'.repeat(e.stars), n: Math.round(e.gain * 100) }));
        } else {
          sfx.play('deny');
          this.game.events.emit('toast', t('trial.lost', { n: Math.round(Math.abs(e.gain) * 100) }));
        }
        break;
      }
      case 'part':
        sfx.play('discover');
        this.save();
        this.game.events.emit('toast', t('tree.partBought', { name: partName(e.part) }));
        break;
      default:
        // A device of the ladder (07 §4.4): El celu first.
        if ((e as { type: string; device?: string }).type === 'device') {
          sfx.play('discover');
          this.save();
          const id = (e as { device?: string }).device ?? 'celu';
          this.game.events.emit('toast', id === 'celu' ? t('celu.bought') : t('dev.bought', { name: t(`dev.${id}` as StringKey), desc: t(`dev.${id}.desc` as StringKey) }));
        }
        break;
    }
  }

  /** The short goal text in the first minute: find a client, walk the dog, bring it home. */
  private hint(): string {
    const sim = this.sim;
    if (this.sandbox || sim.business.totalWalks > 0) return '';
    if (sim.walker.odometer < 80 && sim.dogs.length === 0) return t('hint.walk');
    const dog = sim.dogs.find((d) => d.clientId !== null);
    if (!dog) return t('hint.findClient');
    return dog.done ? t('hint.return', { name: breedName(dog.breed) }) : t('hint.walkDog', { name: breedName(dog.breed) });
  }

  private barkOf(dogId: number): void {
    const dog = this.sim.dogs.find((d) => d.id === dogId);
    if (dog) sfx.bark(BREEDS[dog.breed].barkPitch * (0.95 + Math.random() * 0.1));
  }

  /** Now and then somebody in the pack has something to say. */
  private ambientBark(): void {
    const sim = this.sim;
    if (sim.time < this.nextBark || sim.dogs.length === 0) return;
    this.nextBark = sim.time + 14 + Math.random() * 20 / Math.sqrt(sim.dogs.length);
    const dog = sim.dogs[Math.floor(Math.random() * sim.dogs.length)]!;
    this.barkOf(dog.id);
    this.dogViews.get(dog.id)?.emote(this, 'alert', sim.time);
  }

  /** A delivered dog trots to its door and goes inside. */
  private sendHome(dogId: number, door: { x: number; y: number }): void {
    const view = this.dogViews.get(dogId);
    if (!view) return;
    this.dogViews.delete(dogId);
    view.hideIndicators();
    const { sprite, shadow } = view;
    sprite.setFlipX(door.x < sprite.x);
    this.tweens.add({
      targets: [sprite, shadow],
      x: door.x,
      y: `+=${Math.round(door.y + 8 - sprite.y)}`,
      duration: 260,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: [sprite, shadow],
          alpha: 0,
          scaleX: 0.6,
          scaleY: 0.6,
          duration: 180,
          onComplete: () => view.destroy(),
        });
      },
    });
  }

  private onScreen(x: number, y: number): boolean {
    return this.cameras.main.worldView.contains(x, y);
  }

  private walkerAnchor(): { x: number; y: number } {
    const s = this.walkerView.sprite;
    return { x: s.x, y: s.y - s.height - 1 };
  }

  /**
   * A speech bubble. `slot` is who is talking: 'walker', or 'owner' for all
   * clients together, so a walk past five doors never stacks five bubbles; a
   * newer line replaces the older one. `topic` lines are rationed to one every
   * `cooldown` seconds.
   */
  private sayOnce(slot: 'walker' | 'owner', topic: string, text: string, anchor: () => { x: number; y: number }, cooldown: number): void {
    const last = this.lastSaid.get(topic) ?? -Infinity;
    if (this.sim.time - last < cooldown) return;
    this.lastSaid.set(topic, this.sim.time);
    this.say(text, anchor, 2200, slot);
  }

  private syncEmployeeViews(): void {
    this.sim.employees.forEach((e, i) => {
      const old = this.employeeViews.get(e.id);
      const tex = employeeTexture(i, e.robot, e.route !== null);
      if (old && old.robot === e.robot) {
        // A robot switches on (its paint) when it gets a circuit, off when it has none.
        if (old.tex !== tex) {
          old.view.sprite.setTexture(tex, old.view.sprite.frame.name);
          old.tex = tex;
          this.fx.puff(e.walker.pos.x, e.walker.pos.y - 8);
        }
        return;
      }
      // Robotizing swaps the person for a robot on the same spot.
      if (old) {
        old.view.destroy();
        old.rec.destroy();
      }
      const view = new WalkerView(this, tex);
      const rec = this.add.image(0, 0, TEX.emote('record')).setOrigin(0.5, 1).setDepth(DEPTH.emote).setVisible(false);
      this.employeeViews.set(e.id, { view, leash: old?.leash ?? new LeashRenderer(this), robot: e.robot, tex, rec });
      this.fx.puff(e.walker.pos.x, e.walker.pos.y);
    });
  }

  private syncDogViews(): void {
    const alive = new Set(this.sim.allDogs().map((d) => d.id));
    for (const [id, view] of this.dogViews) {
      if (!alive.has(id)) {
        this.fx.puff(view.sprite.x, view.sprite.y);
        view.destroy();
        this.dogViews.delete(id);
      }
    }
    for (const dog of this.sim.allDogs()) {
      if (!this.dogViews.has(dog.id)) {
        // Firulaisear: in that country every dog is a clone of the same Firulais.
        const c = this.sim.clientOf(dog);
        const look = c && firulaised(this.sim.business, c.area) ? FIRULAIS_LOOK : dog;
        this.dogViews.set(dog.id, new DogView(this, dog, look));
        this.fx.heart(dog.pos.x, dog.pos.y - 12);
      }
    }
  }

  // --- prototype / debug API ------------------------------------------------

  setPackSize(n: number): void {
    const target = Phaser.Math.Clamp(Math.floor(n), 0, 60);
    while (this.sim.dogs.length > target) this.sim.removeDog(this.sim.dogs[this.sim.dogs.length - 1]!.id);
    while (this.sim.dogs.length < target) {
      // First five are one of each breed so every personality shows up.
      const i = this.sim.dogs.length;
      this.sim.addDog(i < BREED_IDS.length ? BREED_IDS[i] : undefined);
    }
  }

  addDog(breed?: BreedId): void {
    this.sim.addDog(breed);
  }

  /** "¡Vamos!" over the walker. */
  private shout(text: string): void {
    this.say(text, () => this.walkerAnchor(), 800, 'walker');
  }

  /** A speech bubble whose bottom sits on `anchor()` (followed while visible). */
  private say(text: string, anchor: () => { x: number; y: number }, duration: number, who: string): void {
    const old = this.bubbles.get(who);
    if (old) {
      this.tweens.killTweensOf(old);
      old.forEach((o) => o.destroy());
    }
    const label = smoothText(this, 0, 0, text, 0x1c1726).setOrigin(0.5, 0);
    const bg = this.add.rectangle(0, 0, label.width + 6, 11, 0xfbf6ea).setStrokeStyle(1, 0x1c1726).setOrigin(0.5, 0);
    const group = [bg, label];
    this.bubbles.set(who, group);
    bg.setDepth(DEPTH.popup + 1);
    label.setDepth(DEPTH.popup + 2);
    const place = (lift: number) => {
      const a = anchor();
      const view = this.cameras.main.worldView;
      // Nudge a bubble that pokes out of the view back in (but don't chase an off-screen speaker).
      const half = Math.ceil(bg.width / 2) + 2;
      const x = a.x > view.left && a.x < view.right ? Phaser.Math.Clamp(a.x, view.left + half, view.right - half) : a.x;
      bg.setPosition(Math.round(x), Math.round(a.y - 12 - lift));
      label.setPosition(Math.round(x), Math.round(a.y - 11 - lift));
    };
    place(0);
    const state = { lift: 0 };
    this.tweens.add({
      targets: state,
      lift: 4,
      duration,
      // A newer line from the same speaker may have replaced this bubble already.
      onUpdate: () => bg.active && place(Math.round(state.lift)),
      onComplete: () => {
        group.forEach((o) => o.destroy());
        if (this.bubbles.get(who) === group) this.bubbles.delete(who);
      },
    });
    this.tweens.add({ targets: group, alpha: 0, delay: duration - 200, duration: 200 });
  }

  /** Debug: name, personality and current behaviour above every dog. */
  private drawLabels(): void {
    if (!this.showLabels) {
      for (const l of this.labels.values()) l.destroy();
      this.labels.clear();
      return;
    }
    const alive = new Set<number>();
    for (const d of this.sim.dogs) {
      alive.add(d.id);
      let label = this.labels.get(d.id);
      if (!label) {
        label = smoothText(this, 0, 0, '', 0xfbf6ea)
          .setOrigin(0.5, 1)
          .setDepth(DEPTH.debug)
          .setShadow(1, 1, '#1c1726');
        this.labels.set(d.id, label);
      }
      const trait = t(`trait.${dominantTrait(d.personality)}` as StringKey);
      // One compact line; the behaviour only when it is not plain following.
      label.setText(d.behavior === 'follow' ? trait : `${trait}: ${d.behavior}`);
      label.setPosition(Math.round(d.pos.x), Math.round(d.pos.y) - 14);
    }
    for (const [id, l] of this.labels) {
      if (!alive.has(id)) {
        l.destroy();
        this.labels.delete(id);
      }
    }
  }

  private drawDebug(): void {
    const g = this.debugGfx;
    g.clear();
    if (this.showCollision) {
      const grid = this.sim.grid;
      g.fillStyle(0xff0044, 0.25);
      for (let y = 0; y < grid.rows; y++)
        for (let x = 0; x < grid.cols; x++) if (grid.isSolidTile(x, y)) g.fillRect(x * TILE, y * TILE, TILE, TILE);
      g.lineStyle(1, 0x00ffff, 0.9);
      const r = TUNING.walker.radius;
      g.strokeRect(this.sim.walker.pos.x - r, this.sim.walker.pos.y - r, r * 2, r * 2);
      for (const d of this.sim.dogs) g.strokeRect(d.pos.x - 3, d.pos.y - 3, 6, 6);
    }
    if (this.showPaths) {
      const pts = this.sim.trail.points;
      g.lineStyle(1, 0xffff00, 0.6);
      g.beginPath();
      pts.forEach((p, i) => (i === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)));
      g.strokePath();
      g.lineStyle(1, 0x00ff66, 0.7);
      for (const d of this.sim.dogs) g.lineBetween(d.pos.x, d.pos.y, d.target.x, d.target.y);
    }
  }
}
