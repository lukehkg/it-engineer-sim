import Phaser from 'phaser';
import { ActiveTicket, MiniGameResult, WorkerStat } from '../types';
import { TICKETS } from '../data/tickets';
import { ITGuy } from '../entities/ITGuy';
import { Coworker } from '../entities/Coworker';
import { BotHelper } from '../entities/BotHelper';
import { TicketQueue } from '../ui/TicketQueue';
import { GoldenButtons } from '../ui/GoldenButtons';
import { HUD } from '../ui/HUD';
import { C, FONT_TITLE, FONT_BODY, hex } from '../ui/theme';

const W = 960;
const H = 640;
const SHIFT_SEC = 300;
const PATIENCE_SEC = 30;
const MAX_ACTIVE = 4;
const MAX_BOTS = 4;
const RECRUIT_EVERY = 5; // player fixes per bot recruit

/** Top-down office — coworkers raise tickets, IT Guy serves them one by one. */
export class OfficeHubScene extends Phaser.Scene {
  private guy!: ITGuy;
  private desks: Coworker[] = [];
  private queue!: TicketQueue;
  private golden!: GoldenButtons;
  private hud!: HUD;
  private bots: BotHelper[] = [];
  private playerName = 'TRAINER';

  private spawnTimer = 2;
  private spawnInterval = 8;
  private completed = 0;
  private shiftLeft = SHIFT_SEC;
  private hearts = 3;
  private score = 0;
  private serving = false;
  private gameOver = false;
  private lastDefId = '';
  private playerFixes = 0;
  private workerStats: WorkerStat[] = [];
  private playBounds = new Phaser.Geom.Rectangle(30, 100, 710, 500);

  constructor() {
    super('OfficeHub');
  }

  init(): void {
    // reset per-shift state — runs on every scene start / restart
    this.desks = [];
    this.bots = [];
    this.spawnTimer = 2;
    this.spawnInterval = 8;
    this.completed = 0;
    this.shiftLeft = SHIFT_SEC;
    this.hearts = 3;
    this.score = 0;
    this.serving = false;
    this.gameOver = false;
    this.lastDefId = '';
    this.playerFixes = 0;
    this.playerName = (localStorage.getItem('it-sim-player') || 'TRAINER').slice(0, 10).toUpperCase();
    this.workerStats = [{ name: this.playerName, fixes: 0, points: 0 }];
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

    this.add.text(210, 80, 'OFFICE HELP DESK — fix 5 cases → 🤖 BOT joins for 3 min!', {
      fontFamily: FONT_BODY, fontSize: '20px', color: hex(C.TEXT_DIM),
    }).setOrigin(0, 0.5);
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

    // bot helpers (scaled time — they freeze with the office)
    for (let i = this.bots.length - 1; i >= 0; i--) {
      const bot = this.bots[i];
      if (bot.isExpired()) {
        this.addToast(`⏰ ${bot.name} LEFT THE OFFICE`, C.GREY);
        bot.destroy();
        this.bots.splice(i, 1);
        continue;
      }
      bot.update(dt);
    }
    this.hud.setBots(this.bots.length);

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
    if (t.worker) {
      this.addToast(`🤖 ${t.worker} IS ALREADY ON IT!`, C.BLUE);
      return;
    }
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
      this.recordWorker(this.playerName, res.points);
      this.playerFixes++;
      if (this.playerFixes % RECRUIT_EVERY === 0) this.recruitBot();
    } else {
      this.loseHeart();
    }
  }

  private failTicket(cow: Coworker): void {
    cow.clearTicket();
    this.loseHeart();
  }

  // ---- bot helpers ----

  private recruitBot(): void {
    if (this.bots.length >= MAX_BOTS) {
      this.addToast('🤖 BOT CREW FULL (MAX 4)', C.GREY);
      return;
    }
    const index = this.bots.length + 1;
    const bot = new BotHelper(this, index, {
      getTarget: () => {
        const open = this.desks.filter((d) => d.hasTicket() && !d.ticket!.worker && !d.ticket!.frozen);
        return open.length ? Phaser.Utils.Array.GetRandom(open) : null;
      },
      onComplete: (cow, botName, quality) => this.botComplete(cow, botName, quality),
    });
    this.bots.push(bot);
    this.addToast(`🤖 ${bot.name} JOINED FOR 3 MINUTES!`, C.GREEN);
  }

  private botComplete(cow: Coworker, botName: string, quality: number): void {
    const t = cow.ticket;
    if (!t || t.worker !== botName) return; // desk changed hands
    const points = Math.round(t.def.basePoints * (0.5 + 0.5 * quality));
    cow.clearTicket();
    this.score += points;
    this.completed++;
    this.spawnInterval = Math.max(3.5, 8 - this.completed * 0.4);
    this.hud.setScore(this.score);
    cow.celebrate();
    this.recordWorker(botName, points);
  }

  private recordWorker(name: string, points: number): void {
    let stat = this.workerStats.find((s) => s.name === name);
    if (!stat) {
      stat = { name, fixes: 0, points: 0 };
      this.workerStats.push(stat);
    }
    stat.fixes++;
    stat.points += points;
  }

  private addToast(msg: string, fill: number): void {
    const bg = this.add.rectangle(W / 2, 128, 560, 44, fill).setStrokeStyle(4, C.INK).setDepth(26);
    const tx = this.add.text(W / 2, 128, msg, {
      fontFamily: FONT_TITLE, fontSize: '11px', color: '#fffdf4',
    }).setOrigin(0.5).setDepth(27);
    this.tweens.add({
      targets: [bg, tx], alpha: 0, delay: 1400, duration: 350,
      onComplete: () => { bg.destroy(); tx.destroy(); },
    });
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
    const stats = this.workerStats.map((s) => ({ ...s }));
    this.time.delayedCall(700, () => this.scene.start('GameOver', { score: this.score, fired, stats }));
  }
}
