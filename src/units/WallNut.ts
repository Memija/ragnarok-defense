import { Defender } from '../entities/Defender';
import { Game } from '../engine/Game';

export class WallNut extends Defender {
  constructor(x: number, y: number, row: number, col: number) {
    super(x, y, 60, 80, 1800, 50, row, col);
  }

  update(deltaTime: number, game: Game) {
    super.update(deltaTime, game);
  }

  private static readonly BASE_STUD_XS = [-18, -6, 6, 18] as const;
  private static readonly MERLON_XS = [-17, -5.5, 6] as const;
  private static readonly MERLON_RADII: [number, number, number, number] = [3, 3, 0, 0];
  private static readonly BAND_RIVET_XS = [-16, -8, 0, 8, 16] as const;
  private static readonly SPRITE_BOUNDS = { padLeft: 10, padRight: 10, padTop: 10, padBottom: 14 };

  draw(ctx: CanvasRenderingContext2D) {
    const hpRatio = Math.max(0, this.health / this.maxHealth);
    const tier = hpRatio < 0.35 ? 2 : hpRatio < 0.65 ? 1 : 0;
    const runePulse = 0.75 + Math.sin(this.animTimer / 180) * 0.25;

    this.drawCachedSprite(
      ctx,
      `def|wallnut|${tier}`,
      WallNut.SPRITE_BOUNDS,
      1,
      0,
      (ctx) => {
        const cx = this.x + this.width * 0.5;
        const cy = this.y + this.height * 0.5;

        // --- Ground Shadow ---
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.beginPath();
        ctx.ellipse(cx, cy + 36, 26, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // --- 1. Stepped Stone Foundation Plinth ---
        const baseGrad = ctx.createLinearGradient(cx - 25, cy + 24, cx + 25, cy + 36);
        baseGrad.addColorStop(0, '#1e293b');
        baseGrad.addColorStop(0.5, '#334155');
        baseGrad.addColorStop(1, '#0f172a');
        ctx.fillStyle = baseGrad;
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(cx - 25, cy + 24, 50, 13, 3);
        ctx.fill();
        ctx.stroke();

        // Foundation base iron studs
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        for (const ox of WallNut.BASE_STUD_XS) {
          ctx.moveTo(cx + ox + 2, cy + 30);
          ctx.arc(cx + ox, cy + 30, 2, 0, Math.PI * 2);
        }
        ctx.fill();

        // --- 2. Main Fortress Tower Body ---
        const bodyGrad = ctx.createLinearGradient(cx - 21, cy - 18, cx + 21, cy + 24);
        bodyGrad.addColorStop(0, '#334155');
        bodyGrad.addColorStop(0.3, '#475569');
        bodyGrad.addColorStop(0.7, '#334155');
        bodyGrad.addColorStop(1, '#1e293b');
        ctx.fillStyle = bodyGrad;
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(cx - 21, cy - 18, 42, 43, 3);
        ctx.fill();
        ctx.stroke();

        // Stone brick horizontal & vertical mortar lines
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx - 20, cy - 4);
        ctx.lineTo(cx + 20, cy - 4);
        ctx.moveTo(cx - 20, cy + 10);
        ctx.lineTo(cx + 20, cy + 10);
        ctx.moveTo(cx - 7, cy - 18); ctx.lineTo(cx - 7, cy - 4);
        ctx.moveTo(cx + 8, cy - 18); ctx.lineTo(cx + 8, cy - 4);
        ctx.moveTo(cx, cy - 4);       ctx.lineTo(cx, cy + 10);
        ctx.moveTo(cx - 10, cy + 10); ctx.lineTo(cx - 10, cy + 24);
        ctx.moveTo(cx + 10, cy + 10); ctx.lineTo(cx + 10, cy + 24);
        ctx.stroke();

        // --- 3. Fortified Crenellations (Battlements) ---
        const battlementGrad = ctx.createLinearGradient(cx - 23, cy - 32, cx + 23, cy - 18);
        battlementGrad.addColorStop(0, '#475569');
        battlementGrad.addColorStop(1, '#1e293b');
        ctx.fillStyle = battlementGrad;
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.5;

        ctx.beginPath();
        ctx.roundRect(cx - 23, cy - 20, 46, 5, 2);
        ctx.fill();
        ctx.stroke();

        const merlonWidth = 11;
        const merlonHeight = 12;
        const merlonY = cy - 31;
        ctx.beginPath();
        for (const mx of WallNut.MERLON_XS) {
          ctx.roundRect(cx + mx, merlonY, merlonWidth, merlonHeight, WallNut.MERLON_RADII);
        }
        ctx.fill();
        ctx.stroke();

        // --- 4. Heavy Iron Reinforcement Bands & Rivets ---
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(cx - 21, cy + 2, 42, 4);
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1;
        ctx.strokeRect(cx - 21, cy + 2, 42, 4);

        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        for (const rx of WallNut.BAND_RIVET_XS) {
          ctx.moveTo(cx + rx + 1.5, cy + 4);
          ctx.arc(cx + rx, cy + 4, 1.5, 0, Math.PI * 2);
        }
        ctx.fill();

        // --- 5. Runic Protection Shield Emblem (baked glow once, zero per-frame shadowBlur) ---
        ctx.save();
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#38bdf8';

        const shieldGrad = ctx.createRadialGradient(cx, cy - 7, 2, cx, cy - 7, 13);
        shieldGrad.addColorStop(0, '#1e293b');
        shieldGrad.addColorStop(1, '#0c4a6e');
        ctx.fillStyle = shieldGrad;
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy - 7, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Carved Norse Bastion Rune (ᛟ - Odal / Protection)
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(cx, cy - 14);
        ctx.lineTo(cx - 5, cy - 9);
        ctx.lineTo(cx, cy - 4);
        ctx.lineTo(cx + 5, cy - 9);
        ctx.closePath();
        ctx.moveTo(cx - 5, cy - 9);
        ctx.lineTo(cx - 7, cy - 2);
        ctx.moveTo(cx + 5, cy - 9);
        ctx.lineTo(cx + 7, cy - 2);
        ctx.stroke();
        ctx.restore();

        // --- 6. Arrow Slit ---
        ctx.fillStyle = '#020617';
        ctx.beginPath();
        ctx.roundRect(cx - 2, cy + 12, 4, 8, 1);
        ctx.fill();

        // --- 7. Damage Cracks (When under siege) ---
        if (tier >= 1) {
          ctx.strokeStyle = '#020617';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(cx - 16, cy + 18);
          ctx.lineTo(cx - 8, cy + 12);
          ctx.lineTo(cx - 12, cy + 3);
          ctx.lineTo(cx - 6, cy - 3);
          ctx.stroke();
        }
        if (tier >= 2) {
          ctx.strokeStyle = '#020617';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(cx + 18, cy + 20);
          ctx.lineTo(cx + 10, cy + 8);
          ctx.lineTo(cx + 14, cy - 2);
          ctx.lineTo(cx + 8, cy - 14);
          ctx.moveTo(cx - 14, cy - 26);
          ctx.lineTo(cx - 8, cy - 20);
          ctx.stroke();
        }
      },
      (c) => {
        // Subtle live breathing rune aura (zero shadowBlur)
        const cx = this.x + this.width * 0.5;
        const cy = this.y + this.height * 0.5;
        c.strokeStyle = `rgba(56, 189, 248, ${(0.12 + runePulse * 0.22).toFixed(2)})`;
        c.lineWidth = 3.5;
        c.beginPath();
        c.arc(cx, cy - 7, 12.5, 0, Math.PI * 2);
        c.stroke();
      }
    );
  }
}
