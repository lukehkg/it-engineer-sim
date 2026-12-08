import Phaser from 'phaser';
import { C, FONT_TITLE, hex } from '../ui/theme';

type Mode = 'none' | 'freeze' | 'slow';

const DURATION_SEC = 8;
const COOLDOWN_SEC = 25;
const R = 30;

/**
 * The two golden buttons:
 *   ❄️ FREEZE TIME — timeScale 0 for 8s
 *   🐢 SLOW MOMENT — timeScale 0.5 for 8s
 * Shared 25s cooldown; never both at once. Uses UNSCALED delta — never freezes itself.
 */
export class GoldenButtons {
  private mode: Mode = 'none';
  private activeLeft = 0;
  private cooldownLeft = 0;
  private ring!: Phaser.GameObjects.Graphics;
  private buttons: { mode: Mode; circle: Phaser.GameObjects.Arc; label: Phaser.GameObjects.Text }[] = [];

  constructor(private scene: Phaser.Scene) {
    if (scene.registry.get('timeScale') === undefined) scene.registry.set('timeScale', 1);
    this.makeButton(58, 42, 'freeze', '❄️', 'FREEZE');
    this.makeButton(148, 42, 'slow', '🐢', 'SLOW');
    this.ring = scene.add.graphics().setDepth(60);
  }

  private makeButton(x: number, y: number, mode: Mode, emoji: string, caption: string): void {
    const circle = this.scene.add.circle(x, y, R, 0xf2b134).setStrokeStyle(4, C.INK)
      .setInteractive({ useHandCursor: true });
    circle.on('pointerdown', () => this.press(mode));
    const label = this.scene.add.text(x, y, emoji, { fontSize: '24px' }).setOrigin(0.5);
    this.scene.add.text(x, y + R + 12, caption, {
      fontFamily: FONT_TITLE, fontSize: '8px', color: hex(C.INK),
    }).setOrigin(0.5);
    this.buttons.push({ mode, circle, label });
    void label;
  }

  private press(mode: Mode): void {
    if (this.mode !== 'none' || this.cooldownLeft > 0) return;
    this.mode = mode;
    this.activeLeft = DURATION_SEC;
    this.scene.registry.set('timeScale', mode === 'freeze' ? 0 : 0.5);
    this.scene.tweens.add({ targets: this.buttons.find((b) => b.mode === mode)!.circle, scaleX: 1.15, scaleY: 1.15, yoyo: true, duration: 120 });
  }

  private end(): void {
    this.mode = 'none';
    this.cooldownLeft = COOLDOWN_SEC;
    this.scene.registry.set('timeScale', 1);
  }

  /** raw (unscaled) delta in ms */
  update(rawDelta: number): void {
    if (this.mode !== 'none') {
      this.activeLeft -= rawDelta / 1000;
      if (this.activeLeft <= 0) this.end();
    } else if (this.cooldownLeft > 0) {
      this.cooldownLeft -= rawDelta / 1000;
      if (this.cooldownLeft < 0) this.cooldownLeft = 0;
    }

    this.ring.clear();
    this.buttons.forEach((b) => {
      const active = this.mode === b.mode;
      const idle = this.mode === 'none' && this.cooldownLeft <= 0;
      // fill state
      b.circle.setFillStyle(active ? (b.mode === 'freeze' ? 0x8fd3ff : 0xbde0a0) : idle ? 0xf2b134 : 0xb9a98e);
      b.label.setAlpha(active || idle ? 1 : 0.45);
      // cooldown / active ring
      if (active) {
        const frac = this.activeLeft / DURATION_SEC;
        this.drawRing(b.circle.x, b.circle.y, frac, 0x3e7cb1);
      } else if (this.cooldownLeft > 0) {
        const frac = 1 - this.cooldownLeft / COOLDOWN_SEC;
        this.drawRing(b.circle.x, b.circle.y, frac, 0xf2b134);
      }
    });
  }

  private drawRing(x: number, y: number, frac: number, color: number): void {
    this.ring.lineStyle(5, color, 1);
    this.ring.beginPath();
    this.ring.arc(x, y, R + 7, Phaser.Math.DegToRad(-90), Phaser.Math.DegToRad(-90 + 360 * frac));
    this.ring.strokePath();
  }
}
