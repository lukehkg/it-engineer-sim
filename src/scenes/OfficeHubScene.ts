import Phaser from 'phaser';
import { ActiveTicket, MiniGameResult } from '../types';
import { TICKETS } from '../data/tickets';
import { ITGuy } from '../entities/ITGuy';
import { Coworker } from '../entities/Coworker';
import { TicketQueue } from '../ui/TicketQueue';
import { GoldenButtons } from '../ui/GoldenButtons';
import { HUD } from '../ui/HUD';
import { C, FONT_TITLE, FONT_BODY, hex } from '../ui/theme';

const W = 960;
const H = 640;
const SHIFT_SEC = 300;
const PATIENCE_SEC = 30;
const MAX_ACTIVE = 4;

/** Top-down office — coworkers raise tickets, IT Guy serves them one by one. */
export class OfficeHubScene extends Phaser.Scene {
  private guy!: ITGuy;
  private desks: Coworker[] = [];
  private queue!: TicketQueue;
  private golden!: GoldenButtons;
  private hud!: HUD;

  private spawnTimer = 2;
  private spawnInterval = 8;
  private completed = 0;
  private shiftLeft = SHIFT_SEC;
  private hearts = 3;
  private score = 0;
  private serving = false;
  private gameOver = false;
  private lastDefId = '';
  private playBounds = new Phaser.Geom.Rectangle(30, 100, 710, 500);

  constructor() {
    super('OfficeHub');
  }

  init(): void {
    // reset per-shift state — runs on every scene start / restart
    this.desks = [];
    this.spawnTimer = 2;
    this.spawnInterval = 8;
    this.completed = 0;
    this.shiftLeft = SHIFT_SEC;
    this.hearts = 3;
    this.score = 0;
    this.serving = false;
    this.gameOver = false;
    this.lastDefId = '';
  }

  create(): void {
    if (this.registry.get('timeScale') === undefined) this.registry.set('timeScale', 1);
    this.buildOffice();

    const spots = [
      { x: 150, y: 230 }, { x: 400, y: 230 }, { x: 650, y: 230 },
      { x: 150, y: 450 }, { x: 400, y: 450 }, { x: 650, y: 450 },
    ];
    const shirts = [C.TEAL, C.PURPLE, C.GREEN, C.YELLOW, C.BLUE, C.RED];
    spots.forEach((s, i) => this.desks.push(new Coworker(this, i, s.x, s.y, shirts[i])));

    this.guy = new ITGuy(this, 400, 590);
    this.hud = new HUD(this);
    this.golden = new GoldenButtons(this);
    this.queue = new TicketQueue(this, (deskIndex) => this.serve(deskIndex));

    this.add.text(30, 74, 'OFFICE HELP DESK — walk to a desk and fix, one by one!', {
      fontFamily: FONT_BODY, fontSize: '20px', color: hex(C.TEXT_DIM),
    });
    this.add.text(30, 612, 'WASD / arrows to move', {
      fontFamily: FONT_BODY, fontSize: '18px', color: hex(C.TEXT_DIM),
    });
  }

  private buildOffice(): void {
    // floor
    this.add.rectangle(W / 2, H / 2, W, H, C.CREAM);
    const grid = this.add.graphics();
    grid.lineStyle(1, C.INK, 0.07);
    for (let x = 30; x <= 750; x += 60) grid.lineBetween(x, 100, x, 600);
    for (let y = 120; y <= 620; y += 60) grid.lineBetween(30, y, 750, y);
    // wall band + windows
    const wall = this.add.graphics();
    wall.fillStyle(0xe0cfa8, 1);
    wall.fillRect(0, 0, 770, 66);
    wall.lineStyle(4, C.INK, 1);
    wall.strokeRect(-2, -2, 774, 70);
    [90, 300, 510].forEach((wx) => {
      wall.fillStyle(0x8fd3ff, 1);
      wall.fillRect(wx, 14, 120, 36);
      wall.lineStyle(3, C.INK, 1);
      wall.strokeRect(wx, 14, 120, 36);
      wall.lineBetween(wx + 60, 14, wx + 60, 50);
    });
    // corner plants (decor)
    [{ x: 34, y: 596 }, { x: 744, y: 596 }].forEach((p) => {
      const g = this.add.graphics();
      g.fillStyle(0x9a6a43, 1);
      g.fillRect(p.x - 10, p.y - 10, 20, 18);
      g.fillStyle(0x2ea043, 1);
      g.fillCircle(p.x, p.y - 22, 14);
      g.fillCircle(p.x - 10, p.y - 14, 10);
      g.fillCircle(p.x + 10, p.y - 14, 10);
    });
  }

  update(_time: number, deltaMs: number): void {
    const raw = Math.min(deltaMs, 100);
    this.golden.update(raw); // golden buttons run on real time
    if (this.gameOver) return;

    const ts = (this.registry.get('timeScale') as number) ?? 1;
    const dt = (raw / 1000) * ts;

    // shift clock (frozen while time is frozen)
    this.shiftLeft -= dt;
    this.hud.setTime(this.shiftLeft);
    if (this.shiftLeft <= 0) {
      this.endShift(false);
      return;
    }

    // spawner — ramps up with every completed fix
    this.spawnTimer += dt;
    if (this.spawnTimer >= this.spawnInterval) {
      this.spawnTimer = 0;
      this.trySpawn();
    }
    this.hud.setSpeed(8 / this.spawnInterval);

    // patience drains on every open ticket
    for (const cow of this.desks) {
      const t = cow.ticket;
      if (t && !t.frozen) {
        t.patience -= dt;
        cow.setPatience(Phaser.Math.Clamp(t.patience / t.patienceMax, 0, 1));
        if (t.patience <= 0) this.failTicket(cow);
      }
    }

    // player moves on real time — freeze/slow never traps the player
    this.guy.update(raw, this.playBounds);
    this.queue.sync(this.activeTickets());
  }

  private activeTickets(): ActiveTicket[] {
    return this.desks.map((d) => d.ticket).filter((t): t is ActiveTicket => t !== null);
  }

  private trySpawn(): void {
    const free = this.desks.filter((d) => !d.hasTicket());
    if (free.length === 0 || this.activeTickets().length >= MAX_ACTIVE) return;
    const pool = TICKETS.filter((t) => t.id !== this.lastDefId);
    const def = Phaser.Utils.Array.GetRandom(pool);
    const cow = Phaser.Utils.Array.GetRandom(free);
    this.lastDefId = def.id;
    cow.showTicket(def, PATIENCE_SEC);
  }

  private serve(deskIndex: number): void {
    if (this.serving || this.gameOver) return;
    const cow = this.desks[deskIndex];
    const t = cow.ticket;
    if (!t) return;
    this.serving = true;
    t.frozen = true; // patience pauses while the fix is open
    this.guy.moveTo(cow.serveX, cow.serveY, () => {
      this.scene.launch('FixMiniGame', {
        def: t.def,
        deskIndex,
        onDone: (res: MiniGameResult) => this.onMiniDone(res),
      });
    });
  }

  private onMiniDone(res: MiniGameResult): void {
    this.serving = false;
    const cow = this.desks[res.deskIndex];
    cow.clearTicket();
    if (res.success) {
      this.score += res.points;
      this.completed++;
      this.spawnInterval = Math.max(3.5, 8 - this.completed * 0.4);
      this.hud.setScore(this.score);
      cow.celebrate();
    } else {
      this.loseHeart();
    }
  }

  private failTicket(cow: Coworker): void {
    cow.clearTicket();
    this.loseHeart();
  }

  private loseHeart(): void {
    this.hearts--;
    this.hud.setHearts(this.hearts);
    this.hud.flash();
    if (this.hearts <= 0) this.endShift(true);
  }

  private endShift(fired: boolean): void {
    if (this.gameOver) return;
    this.gameOver = true;
    this.time.delayedCall(700, () => this.scene.start('GameOver', { score: this.score, fired }));
  }
}
