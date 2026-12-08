import Phaser from 'phaser';
import { LEVELS } from '../levels/levelData';
import { LevelData } from '../types';
import { getHint } from '../api';
import { PART_STYLE, DEFAULT_STYLE } from '../ui/palette';
import { C, FONT_TITLE, FONT_BODY, hex, fmtTime, spriteKey } from '../ui/theme';

type ItemGO = Phaser.GameObjects.Container & {
  itemIndex: number;
  homeX: number;
  homeY: number;
  placed: boolean;
};

const W = 960;
const H = 640;

export class LevelScene extends Phaser.Scene {
  private levelIndex = 0;
  private level!: LevelData;
  private items: ItemGO[] = [];
  private slots: { x: number; y: number; index: number; filled: boolean }[] = [];
  private realTotal = 0;
  private placedCount = 0;
  private mcqQueue: number[] = [];
  private timeLeft = 300;
  private timerEvent?: Phaser.Time.TimerEvent;
  private timerText!: Phaser.GameObjects.Text;
  private modalOpen = false;
  private hintBusy = false;
  private lastWrong = '';

  constructor() {
    super('Level');
  }

  init(data: { level?: number }): void {
    this.levelIndex = data.level ?? 0;
    this.items = [];
    this.slots = [];
    this.placedCount = 0;
    this.mcqQueue = [];
    this.modalOpen = false;
    this.hintBusy = false;
    this.lastWrong = '';
    this.timeLeft = LEVELS[this.levelIndex].timeLimitSec;
    if (this.levelIndex === 0) localStorage.setItem('it-sim-run-total', '0');
  }

  /** chunky pixel panel: hard shadow + 4px ink border */
  private pixelPanel(x: number, y: number, w: number, h: number, fill: number, depth = 0): Phaser.GameObjects.Graphics {
    const g = this.add.graphics();
    g.fillStyle(C.INK, 0.35);
    g.fillRect(x - w / 2 + 6, y - h / 2 + 6, w, h);
    g.fillStyle(fill, 1);
    g.fillRect(x - w / 2, y - h / 2, w, h);
    g.lineStyle(4, C.INK, 1);
    g.strokeRect(x - w / 2, y - h / 2, w, h);
    g.setDepth(depth);
    return g;
  }

  private pixelButton(x: number, y: number, w: number, h: number, label: string, fill: number, onClick: () => void, depth = 0): { rect: Phaser.GameObjects.Rectangle; tx: Phaser.GameObjects.Text; all: Phaser.GameObjects.GameObject[] } {
    const shadow = this.add.rectangle(x + 4, y + 4, w, h, C.INK, 0.45).setDepth(depth);
    const rect = this.add.rectangle(x, y, w, h, fill).setStrokeStyle(4, C.INK).setDepth(depth).setInteractive({ useHandCursor: true });
    const tx = this.add.text(x, y, label, {
      fontFamily: FONT_TITLE, fontSize: '12px', color: '#fffdf4',
    }).setOrigin(0.5).setDepth(depth + 1);
    rect.on('pointerdown', onClick);
    rect.on('pointerover', () => rect.setFillStyle(Phaser.Display.Color.IntegerToColor(fill).brighten(24).color));
    rect.on('pointerout', () => rect.setFillStyle(fill));
    return { rect, tx, all: [shadow, rect, tx] };
  }

  preload(): void {
    // AI-generated part sprites (public/assets/parts/*.png) — missing files fall back to emoji
    this.load.on('loaderror', () => { /* texture absent → makeItem uses emoji fallback */ });
    for (const lv of LEVELS) {
      for (const p of lv.puzzle) {
        const key = spriteKey(p.name);
        if (!this.textures.exists(key)) this.load.image(key, `assets/parts/${key}.png`);
      }
    }
  }

  create(): void {
    this.level = LEVELS[this.levelIndex];

    // ---- flat cream pixel background ----
    this.add.rectangle(W / 2, H / 2, W, H, C.CREAM);
    this.add.rectangle(W / 2, H / 2, W - 24, H - 24).setStrokeStyle(5, C.INK);

    // ---- top bar ----
    this.add.text(24, 18, `LEVEL ${this.level.id} ${this.level.title}`, {
      fontFamily: FONT_TITLE, fontSize: '17px', color: hex(C.INK),
    });
    this.add.text(24, 52, this.level.subtitle, {
      fontFamily: FONT_BODY, fontSize: '24px', color: hex(C.TEXT_DIM), wordWrap: { width: 660 },
    });
    this.timerText = this.add.text(W - 210, 16, '', {
      fontFamily: FONT_TITLE, fontSize: '20px', color: hex(C.INK),
    });
    this.pixelButton(W - 110, 74, 168, 44, 'HINT', C.BLUE, () => void this.onHint());

    // ---- puzzle box ----
    const bx = 30, by = 108, bw = 700, bh = 250;
    this.pixelPanel(bx + bw / 2, by + bh / 2, bw, bh, C.PANEL);
    this.add.text(bx + 14, by + 10, 'PUZZLE BOX - place every part in its slot', {
      fontFamily: FONT_TITLE, fontSize: '10px', color: hex(C.INK),
    });

    const cols = 4, sw = 160, sh = 70, gx = 8, gy = 14;
    const gridW = cols * sw + (cols - 1) * gx;
    const sx0 = bx + (bw - gridW) / 2 + sw / 2;
    const sy0 = by + 60;
    this.realTotal = this.level.puzzle.filter((p) => !p.fake).length;
    const realParts = this.level.puzzle.filter((p) => !p.fake);
    this.slots = realParts.map((p, i) => {
      const st = PART_STYLE[p.name] ?? DEFAULT_STYLE;
      const cx = sx0 + (i % cols) * (sw + gx);
      const cy = sy0 + Math.floor(i / cols) * (sh + gy);
      const g = this.add.graphics();
      g.fillStyle(C.INK, 0.30);
      g.fillRect(cx - sw / 2 + 3, cy - sh / 2 + 3, sw, sh);
      g.fillStyle(0xfff7e6, 1);
      g.fillRect(cx - sw / 2, cy - sh / 2, sw, sh);
      g.lineStyle(3, C.INK, 1);
      g.strokeRect(cx - sw / 2, cy - sh / 2, sw, sh);
      g.fillStyle(st.color, 1);
      g.fillRect(cx - sw / 2 + 4, cy - sh / 2 + 4, sw - 8, 8);
      this.add.text(cx, cy - 10, `${i + 1}`, {
        fontFamily: FONT_TITLE, fontSize: '13px', color: hex(C.INK),
      }).setOrigin(0.5);
      this.add.text(cx, cy + 20, p.slotHint, {
        fontFamily: FONT_BODY, fontSize: '23px', color: '#4a3a4a',
        align: 'center', wordWrap: { width: sw - 12 },
      }).setOrigin(0.5);
      return { x: cx, y: cy, index: i, filled: false };
    });

    // ---- parts tray (2 rows: real parts + decoys shuffled together) ----
    this.pixelPanel(W / 2, H - 116, W - 36, 200, C.PANEL);
    this.add.text(34, H - 212, 'PARTS TRAY - some parts are FAKE decoys!', {
      fontFamily: FONT_TITLE, fontSize: '10px', color: hex(C.INK),
    });

    const order = Phaser.Utils.Array.Shuffle(this.level.puzzle.map((_, i) => i));
    const rowY = [H - 152, H - 82];
    order.forEach((itemIndex, k) => {
      const p = this.level.puzzle[itemIndex];
      const row = k < 6 ? 0 : 1;
      const col = row === 0 ? k : k - 6;
      const inRow = row === 0 ? 6 : order.length - 6;
      const rowWidth = inRow * 104 + (inRow - 1) * 10;
      const x0 = (W - rowWidth) / 2 + 52;
      this.makeItem(x0 + col * 114, rowY[row], p.name, itemIndex);
    });

    // ---- drag events ----
    this.input.on('dragstart', (_p: Phaser.Input.Pointer, go: Phaser.GameObjects.GameObject) => {
      const obj = go as ItemGO;
      if (!obj.placed) obj.setDepth(20);
    });
    this.input.on('drag', (_p: Phaser.Input.Pointer, go: Phaser.GameObjects.GameObject, dx: number, dy: number) => {
      const obj = go as ItemGO;
      if (!obj.placed && !this.modalOpen) { obj.x = dx; obj.y = dy; }
    });
    this.input.on('dragend', (_p: Phaser.Input.Pointer, go: Phaser.GameObjects.GameObject) => {
      const obj = go as ItemGO;
      if (!obj.placed && !this.modalOpen) this.onDrop(obj);
    });

    // ---- MCQ queue + timer ----
    this.mcqQueue = Phaser.Utils.Array.Shuffle(this.level.mcqs.map((_, i) => i));
    this.updateTimerText();
    this.timerEvent = this.time.addEvent({ delay: 1000, loop: true, callback: () => this.tick() });
  }

  private makeItem(x: number, y: number, label: string, itemIndex: number): ItemGO {
    const w = 104, h = 60;
    const st = PART_STYLE[label] ?? DEFAULT_STYLE;
    const c = this.add.container(x, y) as unknown as ItemGO;
    const g = this.add.graphics();
    g.fillStyle(C.INK, 0.9);
    g.fillRect(-w / 2 + 3, -h / 2 + 3, w, h);
    g.fillStyle(st.color, 1);
    g.fillRect(-w / 2, -h / 2, w, h);
    g.lineStyle(3, C.INK, 1);
    g.strokeRect(-w / 2, -h / 2, w, h);
    const icon = this.add.text(0, -14, st.icon, {
      fontSize: '22px',
      fontFamily: '"Segoe UI Emoji", "Noto Color Emoji", "Apple Color Emoji", sans-serif',
    }).setOrigin(0.5).setVisible(!this.textures.exists(spriteKey(label)));
    // AI sprite (white sticker panel) or emoji fallback
    const sprite = this.add.image(0, -13, spriteKey(label)).setDisplaySize(46, 42)
      .setVisible(this.textures.exists(spriteKey(label)));
    const t = this.add.text(0, 17, label, {
      fontFamily: FONT_BODY, fontSize: '22px', color: '#fffdf4',
      align: 'center', wordWrap: { width: w - 8 },
    }).setOrigin(0.5).setShadow(2, 2, hex(C.INK));
    c.add([g, icon, sprite, t]);
    c.itemIndex = itemIndex;
    c.homeX = x;
    c.homeY = y;
    c.placed = false;
    c.setInteractive(new Phaser.Geom.Rectangle(-w / 2, -h / 2, w, h), Phaser.Geom.Rectangle.Contains);
    this.input.setDraggable(c);
    this.items.push(c);
    return c;
  }

  private tick(): void {
    this.timeLeft--;
    this.updateTimerText();
    if (this.timeLeft <= 0) this.timeUp();
  }

  private updateTimerText(): void {
    this.timerText.setText(this.timeLeft >= 60 ? fmtTime(this.timeLeft) : `0:${String(this.timeLeft).padStart(2, '0')}`);
    this.timerText.setColor(this.timeLeft <= 60 ? hex(C.RED) : hex(C.INK));
  }

  private onDrop(obj: ItemGO): void {
    const p = this.level.puzzle[obj.itemIndex];
    const slot = this.slots.find(
      (s) => !s.filled && Phaser.Math.Distance.Between(obj.x, obj.y, s.x, s.y) < 92,
    );

    if (p.fake) {
      // decoy part — belongs nowhere
      if (slot) this.flashSlot(slot.index, C.RED);
      this.lastWrong = p.name;
      this.toast('FAKE PART! It does not belong here!', C.RED);
      this.tweens.add({ targets: obj, x: obj.homeX, y: obj.homeY, duration: 320, ease: 'Back.easeOut' });
      return;
    }

    if (slot && slot.index === p.slot) {
      slot.filled = true;
      obj.placed = true;
      obj.setPosition(slot.x, slot.y);
      obj.setDepth(2);
      this.input.setDraggable(obj, false);
      this.flashSlot(slot.index, C.GREEN);
      this.placedCount++;
      if (this.mcqQueue.length) this.showMCQ(this.mcqQueue.shift()!, () => this.afterStep());
      else this.afterStep();
    } else {
      if (slot) this.flashSlot(slot.index, C.RED);
      this.lastWrong = p.name;
      this.tweens.add({ targets: obj, x: obj.homeX, y: obj.homeY, duration: 320, ease: 'Back.easeOut' });
    }
  }

  private toast(msg: string, fill: number): void {
    const bg = this.add.rectangle(W / 2, 130, 560, 44, fill).setStrokeStyle(4, C.INK).setDepth(26);
    const tx = this.add.text(W / 2, 130, msg, {
      fontFamily: FONT_TITLE, fontSize: '11px', color: '#fffdf4',
    }).setOrigin(0.5).setDepth(27);
    this.tweens.add({
      targets: [bg, tx], alpha: 0, delay: 1400, duration: 350,
      onComplete: () => { bg.destroy(); tx.destroy(); },
    });
  }

  private afterStep(): void {
    if (this.placedCount === this.realTotal && this.mcqQueue.length === 0) {
      this.levelClear();
    } else if (this.mcqQueue.length) {
      this.showMCQ(this.mcqQueue.shift()!, () => this.afterStep());
    }
  }

  private flashSlot(index: number, color: number): void {
    const s = this.slots[index];
    const r = this.add.rectangle(s.x + 3, s.y + 3, 166, 76, color)
      .setStrokeStyle(4, C.INK).setDepth(15);
    this.tweens.add({ targets: r, alpha: 0, duration: 900, onComplete: () => r.destroy() });
  }

  private showMCQ(qIndex: number, done: () => void): void {
    this.modalOpen = true;
    const q = this.level.mcqs[qIndex];
    const cx = W / 2, cy = H / 2;
    const panelW = 680, panelH = 410;
    const parts: Phaser.GameObjects.GameObject[] = [];

    parts.push(this.add.rectangle(cx, cy, W, H, C.INK, 0.55).setDepth(30).setInteractive());
    const panel = this.add.graphics().setDepth(31);
    panel.fillStyle(C.INK, 0.6);
    panel.fillRect(cx - panelW / 2 + 8, cy - panelH / 2 + 8, panelW, panelH);
    panel.fillStyle(C.CREAM, 1);
    panel.fillRect(cx - panelW / 2, cy - panelH / 2, panelW, panelH);
    panel.lineStyle(5, C.INK, 1);
    panel.strokeRect(cx - panelW / 2, cy - panelH / 2, panelW, panelH);
    parts.push(panel);
    parts.push(this.add.rectangle(cx, cy - panelH / 2 + 34, panelW - 80, 6, C.RED).setDepth(31));
    parts.push(this.add.text(cx, cy - panelH / 2 + 72, q.question, {
      fontFamily: FONT_TITLE, fontSize: '13px', color: hex(C.INK),
      align: 'center', wordWrap: { width: panelW - 80 },
    }).setOrigin(0.5).setDepth(32));

    const btns: Phaser.GameObjects.Rectangle[] = [];
    const labels: Phaser.GameObjects.Text[] = [];

    q.choices.forEach((choice, i) => {
      const y = cy - 58 + i * 70;
      const shadow = this.add.rectangle(cx + 4, y + 4, 580, 56, C.INK, 0.4).setDepth(32);
      const bg = this.add.rectangle(cx, y, 580, 56, 0xfffbef)
        .setStrokeStyle(4, C.INK).setDepth(32).setInteractive({ useHandCursor: true });
      const tx = this.add.text(cx, y, choice, {
        fontFamily: FONT_BODY, fontSize: '27px', color: hex(C.INK),
        align: 'center', wordWrap: { width: 550 },
      }).setOrigin(0.5).setDepth(33);
      btns.push(bg); labels.push(tx); parts.push(shadow, bg, tx);

      bg.on('pointerdown', () => {
        const ok = i === q.answer;
        bg.fillColor = ok ? C.GREEN : C.RED;
        const ex = this.add.text(cx, cy + panelH / 2 - 30,
          `${ok ? 'CORRECT!' : 'WRONG.'} ${q.explain}`, {
            fontFamily: FONT_BODY, fontSize: '24px',
            color: ok ? hex(C.GREEN) : hex(C.RED), align: 'center', wordWrap: { width: panelW - 80 },
          }).setOrigin(0.5).setDepth(33);
        btns.forEach((b, j) => { b.disableInteractive(); if (j !== i) b.setAlpha(0.45); labels[j].setAlpha(0.45); });
        this.time.delayedCall(1700, () => {
          parts.forEach((p) => p.destroy());
          ex.destroy();
          this.modalOpen = false;
          done();
        });
      });
    });
  }

  private async onHint(): Promise<void> {
    if (this.hintBusy || this.modalOpen) return;
    this.hintBusy = true;
    const missing = this.level.puzzle.filter((p) => !p.fake && !this.slots[p.slot].filled).map((p) => p.name);
    const wrong = this.lastWrong ? [this.lastWrong] : [];
    const hint = await getHint({ level: this.level.id, missing, wrong });

    const bubbleBg = this.add.rectangle(W / 2, 132, 700, 56, C.INK).setStrokeStyle(4, C.YELLOW).setDepth(25);
    const bubbleTx = this.add.text(W / 2, 132, `HINT: ${hint}`, {
      fontFamily: FONT_BODY, fontSize: '23px', color: '#fffdf4',
      align: 'center', wordWrap: { width: 670 },
    }).setOrigin(0.5).setDepth(26);
    this.tweens.add({
      targets: [bubbleBg, bubbleTx], alpha: 0, delay: 6000, duration: 400,
      onComplete: () => { bubbleBg.destroy(); bubbleTx.destroy(); },
    });
    this.hintBusy = false;
  }

  private levelClear(): void {
    this.timerEvent?.remove();
    const used = this.level.timeLimitSec - this.timeLeft;
    const key = `it-sim-best-l${this.level.id}`;
    const prev = Number(localStorage.getItem(key) ?? 0);
    if (!prev || used < prev) localStorage.setItem(key, String(used));
    const unlocked = Number(localStorage.getItem('it-sim-unlocked') ?? 1);
    localStorage.setItem('it-sim-unlocked', String(Math.max(unlocked, this.level.id + 1)));

    const last = this.levelIndex >= LEVELS.length - 1;
    if (last) {
      const total = Number(localStorage.getItem('it-sim-run-total') ?? 0) + used;
      localStorage.setItem('it-sim-run-total', String(total));
      this.showEndPanel(true, 'ALL 3 ROUNDS CLEAR!', () => this.scene.start('Submit', { total }));
    } else {
      const total = Number(localStorage.getItem('it-sim-run-total') ?? 0) + used;
      localStorage.setItem('it-sim-run-total', String(total));
      this.showEndPanel(true, `LEVEL ${this.level.id} CLEAR!`, () => this.scene.restart({ level: this.levelIndex + 1 }));
    }
  }

  private timeUp(): void {
    this.timerEvent?.remove();
    this.showEndPanel(false, "TIME'S UP!", () => this.scene.restart({ level: this.levelIndex }));
  }

  private showEndPanel(win: boolean, msg: string, onNext: () => void): void {
    const cx = W / 2, cy = H / 2;
    const overlay = this.add.rectangle(cx, cy, W, H, C.INK, 0.6).setDepth(40).setInteractive();
    const panel = this.add.graphics().setDepth(41);
    panel.fillStyle(C.INK, 0.5);
    panel.fillRect(cx - 300 + 8, cy - 140 + 8, 600, 280);
    panel.fillStyle(C.CREAM, 1);
    panel.fillRect(cx - 300, cy - 140, 600, 280);
    panel.lineStyle(5, C.INK, 1);
    panel.strokeRect(cx - 300, cy - 140, 600, 280);

    const title = this.add.text(cx, cy - 62, msg, {
      fontFamily: FONT_TITLE, fontSize: '19px',
      color: win ? hex(C.GREEN) : hex(C.RED),
    }).setOrigin(0.5).setDepth(42);

    const last = this.levelIndex >= LEVELS.length - 1;
    const nextLabel = win ? (last ? 'FINISH' : 'NEXT ROUND') : 'RETRY';
    const nextFill = win ? C.GREEN : C.YELLOW;
    const retry = this.pixelButton(cx - 130, cy + 62, 200, 52, 'RETRY', C.GREY,
      () => this.scene.restart({ level: this.levelIndex }), 42);
    const next = this.pixelButton(cx + 130, cy + 62, 200, 52, nextLabel, nextFill, onNext, 42);
    retry.tx.setColor('#2b1d2e');
    [overlay, title].forEach((o) => o.setDepth(40));
    [retry.all, next.all].flat().forEach((o) => (o as unknown as { setDepth: (d: number) => void }).setDepth(42));
  }
}

