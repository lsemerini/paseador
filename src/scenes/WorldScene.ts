import Phaser from 'phaser';
import { BREED_IDS, type BreedId } from '../art/sprites/dogs';
import { TEX } from '../art/textures';
import { TUNING } from '../config/tuning';
import { InputController } from '../input/InputController';
import { DogView } from '../render/DogView';
import { Fx } from '../render/Fx';
import { LeashRenderer } from '../render/LeashRenderer';
import { Props } from '../render/Props';
import { Traffic } from '../render/Traffic';
import { WalkerView } from '../render/WalkerView';
import { bakeWorld } from '../render/worldBaker';
import { FixedStepper, SimWorld } from '../sim/world';
import { TILE } from '../world/types';
import { VILLA_DEL_PARQUE } from '../world/villaDelParque';

export class WorldScene extends Phaser.Scene {
  sim!: SimWorld;
  simSpeed = 1;
  showCollision = false;
  showPaths = false;

  private stepper = new FixedStepper();
  private controls!: InputController;
  private walkerView!: WalkerView;
  private dogViews = new Map<number, DogView>();
  private leashes!: LeashRenderer;
  private fx!: Fx;
  private props!: Props;
  private traffic!: Traffic;
  private debugGfx!: Phaser.GameObjects.Graphics;
  private dustOdo = 0;

  constructor() {
    super('world');
  }

  create(): void {
    const loc = VILLA_DEL_PARQUE;
    const params = new URLSearchParams(window.location.search);
    this.sim = new SimWorld(loc, Number(params.get('seed') ?? 7));

    if (!this.textures.exists(TEX.world)) this.textures.addCanvas(TEX.world, bakeWorld(loc));
    this.add.image(0, 0, TEX.world).setOrigin(0, 0).setDepth(-10000);

    this.fx = new Fx(this);
    this.props = new Props(this, loc, this.fx);
    this.traffic = new Traffic(this, loc.lanes, this.sim.grid.widthPx);
    this.walkerView = new WalkerView(this);
    this.leashes = new LeashRenderer(this);
    this.debugGfx = this.add.graphics().setDepth(20000);
    this.controls = new InputController(this);

    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.sim.grid.widthPx, this.sim.grid.heightPx);
    cam.setRoundPixels(true);
    this.walkerView.update(this.sim.walker);
    cam.startFollow(this.walkerView.sprite, true, 0.14, 0.14, 0, 8);

    // Prototype pack sizes: 1 / 5 / 10 / 20 (keys 1-4 or the HUD buttons).
    this.setPackSize(Number(params.get('dogs') ?? 1));
    const packKeys = [1, 5, 10, 20];
    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => {
      const i = ['1', '2', '3', '4'].indexOf(e.key);
      if (i >= 0) this.setPackSize(packKeys[i]!);
    });
  }

  override update(_time: number, deltaMs: number): void {
    const steps = this.stepper.steps(deltaMs / 1000, this.simSpeed);
    const input = this.controls.read();
    for (let i = 0; i < steps; i++) this.sim.step(this.stepper.dt, input);
    const dt = steps * this.stepper.dt;
    this.render(dt);
  }

  private render(dt: number): void {
    const sim = this.sim;
    const w = sim.walker;
    this.syncDogViews();
    this.walkerView.update(w);
    for (const view of this.dogViews.values()) view.update(w, sim.time);

    for (const e of sim.events) {
      if (e.type === 'rescue') this.fx.puff(e.x, e.y);
      if (e.type === 'yank' || e.type === 'hop') this.fx.dust(e.x, e.y);
    }
    sim.events.length = 0;

    // Footstep dust.
    if (w.stepDist > 0) {
      this.dustOdo += w.stepDist * (dt > 0 ? 1 : 0);
      if (this.dustOdo > 14) {
        this.dustOdo = 0;
        this.fx.dust(w.pos.x, w.pos.y, Math.sign(w.vel.x));
      }
    }

    const movers = [w.pos, ...sim.dogs.map((d) => d.pos)];
    this.props.update(sim.time, dt, w.pos, movers);
    this.traffic.update(dt, movers);
    this.leashes.draw(this.walkerView.hand(w), [...this.dogViews.values()], w.pos.y + 0.25);
    this.drawDebug();
    this.registry.set('dogCount', sim.dogs.length);
    this.registry.set('walked', w.odometer);
  }

  private syncDogViews(): void {
    const alive = new Set(this.sim.dogs.map((d) => d.id));
    for (const [id, view] of this.dogViews) {
      if (!alive.has(id)) {
        this.fx.puff(view.sprite.x, view.sprite.y);
        view.destroy();
        this.dogViews.delete(id);
      }
    }
    for (const dog of this.sim.dogs) {
      if (!this.dogViews.has(dog.id)) {
        this.dogViews.set(dog.id, new DogView(this, dog));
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
