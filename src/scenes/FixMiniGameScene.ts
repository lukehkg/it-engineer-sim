import Phaser from 'phaser';
import { FixStep, MiniGameResult, TicketDef } from '../types';
import { C, FONT_TITLE, FONT_BODY, hex } from '../ui/theme';

const W = 960;
const H = 640;
const PANEL_W = 720;
const PANEL_H = 470;

/**
 * Cooking Mama style fix overlay: timed steps (click / choose).
 * Honors the registry timeScale so FREEZE / SLOW work here too.
 */
export class FixMiniGameScene extends Phaser.Scene {
  private def!: TicketDef;
  private deskIndex = 0;
  private onDone!: (res: MiniGameResult) => void;

  private parts: Phaser.GameObjects.GameObject[] = [];
  private stepIndex = 0;
  private qualitySum = 0;
  private stepLeft = 0;
  private stepMax = 1;
  private bar!: Phaser.GameObjects.Graphics;
  private finished = false;

  constructor() {
    super('FixMiniGame');
  }

  init(data: { def?: TicketDef; deskIndex?: number; onDone?: (res: MiniGameResult) => void }): void {
    this.def = data.def!;
    this.deskIndex = data.deskIndex ?? 0;
    this.onDone = data.onDone ?? (() => undefined);
    this.parts = [];
    this.stepIndex = 0;
    this.qualitySum = 0;
    this.finished = false;
  }

  create(): void {
    // modal dim — blocks hub clicks underneath
    this.add.rectangle(W / 2, H / 2, W, H, C.INK, 0.55).setDepth(50).setInteractive();
    this.renderStep();
  }

  update(_time: number, deltaMs: number): void {
    if (this.finished) return;
    const raw = Math.min(deltaMs, 100);
    const ts = (this.registry.get('timeScale') as number) ?? 1;
    this.stepLeft -= (raw / 1000) * ts;
    const frac = Phaser.Math.Clamp(this.stepLeft / this.stepMax, 0, 1);
    const cx = W / 2;
    const barY = H / 2 + 84;
    this.bar.clear();
    this.bar.fillStyle(C.INK, 1);
    this.bar.fillRect(cx - 262, barY - 2, 524, 20);
    this.bar.fillStyle(frac > 0.4 ? C.GREEN : C.RED, 1);
    this.bar.fillRect(cx - 260, barY, Math.max(0, 520 * frac), 16);
    if (this.stepLeft <= 0) this.failStep('TOO SLOW!');
  }

  private renderStep(): void {
    // clear previous step UI
    this.parts.forEach((p) => p.destroy());
    this.parts = [];
    this.bar = this.add.graphics().setDepth(52);

    const step = this.def.steps[this.stepIndex];
    const cx = W / 2;
    const cy = H / 2;
    this.stepMax = step.timeLimitSec;
    this.stepLeft = step.timeLimitSec;

    // panel
    const g = this.add.graphics().setDepth(51);
    g.fillStyle(C.INK, 0.5);
    g.fillRect(cx - PANEL_W / 2 + 8, cy - PANEL_H / 2 + 8, PANEL_W, PANEL_H);
    g.fillStyle(C.CREAM, 1);
    g.fillRect(cx - PANEL_W / 2, cy - PANEL_H / 2, PANEL_W, PANEL_H);
    g.lineStyle(5, C.INK, 1);
    g.strokeRect(cx - PANEL_W / 2, cy - PANEL_H / 2, PANEL_W, PANEL_H);
    this.parts.push(g);

    // header
    this.parts.push(this.add.rectangle(cx, cy - PANEL_H / 2 + 30, PANEL_W - 60, 8, this.def.accent).setDepth(52));
    this.parts.push(this.add.text(cx, cy - PANEL_H / 2 + 62, `FIX: ${this.def.request}`, {
      fontFamily: FONT_TITLE, fontSize: '15px', color: hex(C.INK),
    }).setOrigin(0.5).setDepth(52));
    this.parts.push(this.add.text(cx - PANEL_W / 2 + 24, cy - PANEL_H / 2 + 96,
      `${this.def.coworker} · DESK ${this.deskIndex + 1}`, {
        fontFamily: FONT_BODY, fontSize: '20px', color: hex(C.TEXT_DIM),
      }).setOrigin(0, 0.5).setDepth(52));
    this.parts.push(this.add.text(cx + PANEL_W / 2 - 24, cy - PANEL_H / 2 + 96,
      `STEP ${this.stepIndex + 1}/${this.def.steps.length}`, {
        fontFamily: FONT_TITLE, fontSize: '10px', color: hex(this.def.accent),
      }).setOrigin(1, 0.5).setDepth(52));

    // big icon + label
    this.parts.push(this.add.text(cx, cy - 22, step.icon, { fontSize: '64px' }).setOrigin(0.5).setDepth(52));
    this.parts.push(this.add.text(cx, cy + 34, step.label, {
      fontFamily: FONT_BODY, fontSize: '27px', color: hex(C.INK),
      align: 'center', wordWrap: { width: PANEL_W - 120 },
    }).setOrigin(0.5).setDepth(52));

    if (step.type === 'click') {
      this.makeDoButton(cx, cy + 160, step);
    } else {
      const opts = step.options ?? [];
      opts.forEach((opt, i) => {
        const n = opts.length;
        const y = cy + 105 + i * 52;
        this.makeOptionButton(cx, y, 540, 40, opt, i === step.correct);
      });
    }
  }

  private makeDoButton(x: number, y: number, step: FixStep): void {
    const shadow = this.add.rectangle(x + 5, y + 5, 280, 62, C.INK, 0.45).setDepth(52);
    const btn = this.add.rectangle(x, y, 280, 62, 0xf2b134).setStrokeStyle(4, C.INK)
      .setInteractive({ useHandCursor: true }).setDepth(52);
    const label = this.add.text(x, y, 'DO IT!', {
      fontFamily: FONT_TITLE, fontSize: '16px', color: hex(C.INK),
    }).setOrigin(0.5).setDepth(53);
    btn.on('pointerdown', () => this.completeStep(step));
    btn.on('pointerover', () => btn.setFillStyle(0xffd066));
    btn.on('pointerout', () => btn.setFillStyle(0xf2b134));
    this.parts.push(shadow, btn, label);
  }

  private makeOptionButton(x: number, y: number, w: number, h: number, label: string, correct: boolean): void {
    const bg = this.add.rectangle(x, y, w, h, 0xfffbef).setStrokeStyle(3, C.INK)
      .setInteractive({ useHandCursor: true }).setDepth(52);
    const tx = this.add.text(x, y, label, {
      fontFamily: FONT_BODY, fontSize: '24px', color: hex(C.INK),
      align: 'center', wordWrap: { width: w - 20 },
    }).setOrigin(0.5).setDepth(53);
    bg.on('pointerdown', () => {
      if (correct) {
        this.completeStep(this.def.steps[this.stepIndex]);
      } else {
        // wrong: red flash + time penalty, keep trying
        bg.setFillStyle(C.RED);
        tx.setColor('#fffdf4');
        this.stepLeft = Math.max(0.4, this.stepLeft - 2.5);
        this.cameras.main.shake(120, 0.012);
        this.time.delayedCall(280, () => {
          bg.setFillStyle(0xfffbef);
          tx.setColor(hex(C.INK));
        });
      }
    });
    bg.on('pointerover', () => { if (bg.fillColor === 0xfffbef) bg.setFillStyle(0xfff3c4); });
    bg.on('pointerout', () => { if (bg.fillColor === 0xfff3c4) bg.setFillStyle(0xfffbef); });
    this.parts.push(bg, tx);
  }

  private completeStep(step: FixStep): void {
    if (this.finished) return;
    void step;
    this.qualitySum += Phaser.Math.Clamp(this.stepLeft / this.stepMax, 0, 1);
    this.stepIndex++;
    if (this.stepIndex >= this.def.steps.length) {
      this.finish(true);
    } else {
      this.renderStep();
    }
  }

  private failStep(msg: string): void {
    if (this.finished) return;
    this.finished = true;
    const cx = W / 2, cy = H / 2;
    const banner = this.add.rectangle(cx, cy, 420, 84, C.RED).setStrokeStyle(5, C.INK).setDepth(60);
    const tx = this.add.text(cx, cy, msg, {
      fontFamily: FONT_TITLE, fontSize: '17px', color: '#fffdf4',
    }).setOrigin(0.5).setDepth(61);
    this.time.delayedCall(1000, () => {
      banner.destroy();
      tx.destroy();
      this.finish(false);
    });
  }

  private finish(success: boolean): void {
    const steps = this.def.steps.length;
    const quality = success ? Phaser.Math.Clamp(this.qualitySum / steps, 0, 1) : 0;
    const points = success ? Math.round(this.def.basePoints * (0.5 + 0.5 * quality)) : 0;
    this.scene.stop();
    this.onDone({ deskIndex: this.deskIndex, success, points, quality });
  }
}
