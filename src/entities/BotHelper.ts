import Phaser from 'phaser';
import { WorkerStat } from '../types';
import { Coworker } from './Coworker';
import { C, FONT_TITLE, hex } from '../ui/theme';

const SPEED = 190; // px per second
const WORK_SEC = 4;
const ARRIVE_DIST = 8;

export interface BotCallbacks {
  /** pick an unclaimed ticket desk, or null */
  getTarget: () => Coworker | null;
  /** called when the bot finishes a fix */
  onComplete: (cow: Coworker, botName: string, quality: number) => void;
}

/**
 * Temporary bot helper — recruits itself every 5 player fixes, works for 3 minutes,
 * then leaves. Walks to open tickets and completes them autonomously.
 */
export class BotHelper {
  readonly name: string;
  readonly container: Phaser.GameObjects.Container;
  readonly leftAt: number;

  private state: 'idle' | 'moving' | 'working' = 'idle';
  private thinkIn = 1.2;
  private workLeft = 0;
  private target: Coworker | null = null;
  private bar!: Phaser.GameObjects.Graphics;

  constructor(private scene: Phaser.Scene, index: number, private cb: BotCallbacks, lifeMs = 180000) {
    this.name = `BOT-${index}`;
    this.leftAt = Date.now() + lifeMs;

    const g = scene.add.graphics();
    // shadow
    g.fillStyle(0x2b1d2e, 0.25);
    g.fillEllipse(0, 20, 26, 8);
    // treads
    g.fillStyle(0x2b1d2e, 1);
    g.fillRect(-11, 10, 22, 8);
    // body — grey with gold core
    g.fillStyle(0x8a8f98, 1);
    g.fillRect(-10, -8, 20, 18);
    g.fillStyle(0xf2b134, 1);
    g.fillRect(-4, -2, 8, 8);
    // head + antenna
    g.fillStyle(0xb9a98e, 1);
    g.fillRect(-7, -20, 14, 10);
    g.fillStyle(0xd94f30, 1);
    g.fillRect(-2, -26, 4, 5);
    g.lineStyle(2, 0x2b1d2e, 1);
    g.lineBetween(0, -21, 0, -26);
    // eyes
    g.fillStyle(0x8fd3ff, 1);
    g.fillRect(-5, -18, 4, 3);
    g.fillRect(1, -18, 4, 3);

    // floating name tag
    const tag = scene.add.text(0, -34, this.name, {
      fontFamily: FONT_TITLE, fontSize: '8px', color: hex(C.INK),
      backgroundColor: '#f2b134', padding: { x: 3, y: 2 },
    }).setOrigin(0.5);

    this.container = scene.add.container(30, 600, [g, tag]).setDepth(11);
    this.bar = scene.add.graphics().setDepth(14);
  }

  /** scaled seconds — bots pause when time is frozen, like the rest of the office */
  update(dt: number): void {
    if (this.state === 'idle') {
      this.thinkIn -= dt;
      if (this.thinkIn <= 0) {
        const t = this.cb.getTarget();
        if (t) {
          this.target = t;
          this.state = 'moving';
        } else {
          this.thinkIn = 1;
        }
      }
    } else if (this.state === 'moving') {
      if (!this.target || !this.target.hasTicket()) {
        this.reset();
        return;
      }
      const tx = this.target.serveX - 46;
      const ty = this.target.serveY;
      const dist = Phaser.Math.Distance.Between(this.container.x, this.container.y, tx, ty);
      if (dist <= ARRIVE_DIST) {
        this.state = 'working';
        this.workLeft = WORK_SEC;
        if (this.target.ticket) {
          this.target.ticket.worker = this.name;
          this.target.ticket.frozen = true;
        }
      } else {
        const angle = Math.atan2(ty - this.container.y, tx - this.container.x);
        this.container.x += Math.cos(angle) * SPEED * dt;
        this.container.y += Math.sin(angle) * SPEED * dt;
      }
    } else if (this.state === 'working') {
      if (!this.target || !this.target.hasTicket()) {
        this.reset();
        return;
      }
      this.workLeft -= dt;
      this.drawWorkBar(this.target, this.workLeft / WORK_SEC);
      if (this.workLeft <= 0) {
        const t = this.target;
        this.reset();
        this.cb.onComplete(t, this.name, 0.85);
      }
    }
  }

  private reset(): void {
    this.state = 'idle';
    this.target = null;
    this.thinkIn = 1.2;
    this.bar.clear();
  }

  private drawWorkBar(cow: Coworker, frac: number): void {
    const bx = cow.x - 30;
    const by = cow.y + 46;
    this.bar.clear();
    this.bar.fillStyle(C.INK, 1);
    this.bar.fillRect(bx - 1, by - 1, 62, 10);
    this.bar.fillStyle(0xf2b134, 1);
    this.bar.fillRect(bx, by, Math.max(0, 60 * Phaser.Math.Clamp(frac, 0, 1)), 8);
  }

  isExpired(): boolean {
    return Date.now() >= this.leftAt;
  }

  destroy(): void {
    this.bar.destroy();
    this.container.destroy();
  }
}
