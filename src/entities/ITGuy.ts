import Phaser from 'phaser';

const SPEED = 0.24; // px per ms

/** The player-controlled IT engineer — pixel guy, WASD/arrows + tween auto-walk. */
export class ITGuy {
  readonly container: Phaser.GameObjects.Container;
  busy = false;

  private keys: Record<string, Phaser.Input.Keyboard.Key> | null;

  constructor(private scene: Phaser.Scene, x: number, y: number) {
    const g = scene.add.graphics();
    // shadow
    g.fillStyle(0x2b1d2e, 0.25);
    g.fillEllipse(0, 24, 32, 10);
    // legs
    g.fillStyle(0x2b1d2e, 1);
    g.fillRect(-8, 8, 6, 15);
    g.fillRect(2, 8, 6, 15);
    // body — blue shirt + golden badge
    g.fillStyle(0x3e7cb1, 1);
    g.fillRect(-11, -8, 22, 18);
    g.fillStyle(0xf2b134, 1);
    g.fillRect(-4, -3, 8, 9);
    // head
    g.fillStyle(0xf0c8a0, 1);
    g.fillRect(-9, -26, 18, 18);
    // hair
    g.fillStyle(0x2b1d2e, 1);
    g.fillRect(-9, -29, 18, 6);
    // glasses
    g.lineStyle(2, 0x2b1d2e, 1);
    g.strokeRect(-7, -20, 6, 5);
    g.strokeRect(1, -20, 6, 5);

    this.container = scene.add.container(x, y, [g]).setDepth(10);
    this.keys = scene.input.keyboard?.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT') as Record<string, Phaser.Input.Keyboard.Key>;
  }

  /** manual movement — always uses UNSCALED delta so freeze/slow never slows the player */
  update(rawDelta: number, bounds: Phaser.Geom.Rectangle): void {
    if (this.busy || !this.keys) return;
    const step = SPEED * rawDelta;
    let dx = 0;
    let dy = 0;
    if (this.keys.A.isDown || this.keys.LEFT.isDown) dx -= step;
    if (this.keys.D.isDown || this.keys.RIGHT.isDown) dx += step;
    if (this.keys.W.isDown || this.keys.UP.isDown) dy -= step;
    if (this.keys.S.isDown || this.keys.DOWN.isDown) dy += step;
    this.container.x = Phaser.Math.Clamp(this.container.x + dx, bounds.x, bounds.x + bounds.width);
    this.container.y = Phaser.Math.Clamp(this.container.y + dy, bounds.y, bounds.y + bounds.height);
  }

  /** tween to a point (serving a desk), then callback */
  moveTo(x: number, y: number, onArrive: () => void): void {
    this.busy = true;
    const dist = Phaser.Math.Distance.Between(this.container.x, this.container.y, x, y);
    this.scene.tweens.add({
      targets: this.container,
      x, y,
      duration: Math.max(300, dist * 1.8),
      ease: 'Sine.easeInOut',
      onComplete: () => {
        this.busy = false;
        onArrive();
      },
    });
  }
}
