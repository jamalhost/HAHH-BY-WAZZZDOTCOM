import { GameSessionSummary } from '../types';
import { getScoreReactionCopy } from './engine';

const MODE_LABELS: Record<GameSessionSummary['mode'], string> = {
  solo: 'Solo Mode',
  daily: 'Daily HAH?!',
  survival: 'Survival Mode',
  trap: 'Mode Jebakan',
  speed: 'Speed Quiz',
  mix: 'Mix Quiz',
  practice: 'Practice Mode',
  world: 'World Challenge',
};

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function renderShareScoreCanvas(
  canvas: HTMLCanvasElement,
  summary: GameSessionSummary,
  playerName: string,
  level: number
): void {
  const width = 1080;
  const height = 1080;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Bold graphic background
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, width, height);

  // Geometric accent blocks
  ctx.fillStyle = '#2563EB';
  ctx.beginPath();
  ctx.arc(930, 140, 220, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#A855F7';
  ctx.beginPath();
  ctx.arc(130, 960, 250, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FF5C8A';
  ctx.beginPath();
  ctx.arc(940, 920, 110, 0, Math.PI * 2);
  ctx.fill();

  // Main card with hard offset shadow
  ctx.fillStyle = '#030712';
  drawRoundRect(ctx, 78, 92, 924, 896, 48);
  ctx.fill();

  ctx.fillStyle = '#F8FAFC';
  drawRoundRect(ctx, 64, 78, 924, 896, 48);
  ctx.fill();

  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 8;
  drawRoundRect(ctx, 64, 78, 924, 896, 48);
  ctx.stroke();

  // Brand lockup header bar
  ctx.fillStyle = '#FACC15';
  drawRoundRect(ctx, 112, 128, 220, 74, 22);
  ctx.fill();
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = '#111827';
  ctx.font = '800 42px Poppins, Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText('HAH?!', 222, 166);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#334155';
  ctx.font = '700 28px Inter, Arial, sans-serif';
  ctx.fillText(MODE_LABELS[summary.mode], 936, 166);

  // Player & reaction headline
  const reaction = getScoreReactionCopy(summary.accuracy, summary.mode);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#2563EB';
  ctx.font = '700 28px Inter, Arial, sans-serif';
  ctx.fillText(`${playerName} · Level ${level}`, 112, 266);

  ctx.fillStyle = '#111827';
  ctx.font = '800 58px Poppins, Arial, sans-serif';
  ctx.fillText(reaction.headline, 112, 336);

  // Giant score block
  ctx.fillStyle = '#2563EB';
  drawRoundRect(ctx, 112, 412, 828, 228, 32);
  ctx.fill();
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = '#DBEAFE';
  ctx.font = '700 28px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(summary.isNewBest ? 'REKOR BARU SKOR AKHIR' : 'SKOR AKHIR', 526, 466);

  ctx.fillStyle = '#FACC15';
  ctx.font = '800 116px Poppins, Arial, sans-serif';
  ctx.fillText(summary.score.toLocaleString('id-ID'), 526, 558);

  // 3 stat tiles
  const stats = [
    { label: 'Benar', value: `${summary.correctCount}/${summary.totalQuestions}`, bg: '#EDE9FE', color: '#7E22CE' },
    { label: 'Akurasi', value: `${summary.accuracy}%`, bg: '#FCE7F3', color: '#BE185D' },
    { label: 'Max Combo', value: `${summary.maxCombo}x`, bg: '#FEF9C3', color: '#A16207' },
  ];

  stats.forEach((s, i) => {
    const sx = 112 + i * 284;
    ctx.fillStyle = s.bg;
    drawRoundRect(ctx, sx, 684, 260, 148, 24);
    ctx.fill();
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.font = '600 24px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.label, sx + 130, 728);

    ctx.fillStyle = s.color;
    ctx.font = '800 48px Poppins, Arial, sans-serif';
    ctx.fillText(s.value, sx + 130, 786);
  });

  // Footer CTA
  ctx.fillStyle = '#111827';
  ctx.font = '700 28px Poppins, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THINK. GUESS. WHAT?!  ·  Berani ngalahin skor ini?', 526, 906);
}
