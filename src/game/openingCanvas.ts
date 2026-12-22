import {
  OPENING_CREDIT_IG,
  OPENING_DURATION_MS,
  OPENING_FEATURES,
  OPENING_FPS,
  OPENING_HEIGHT,
  OPENING_SCENE_BOUNDS,
  OPENING_WIDTH,
  OPENING_WORDS,
  OpeningImageKey,
  clamp01,
  easeOutBack,
  easeOutCubic,
  formatQuestionCountLabel,
  getOpeningState,
  lerp,
} from './openingTimeline';
import { scheduleOpeningJingle } from './sound';

export type OpeningImagesMap = Partial<Record<OpeningImageKey, HTMLImageElement>>;

const IMAGE_URLS: Record<OpeningImageKey, string> = {
  mascot: '/src/assets/images/hero_mascot_hah_1797689769269.jpg',
  solo: '/src/assets/images/mode_solo_art_1797689769543.jpg',
  daily: '/src/assets/images/mode_daily_art_1797689769766.jpg',
  trap: '/src/assets/images/mode_trap_art_1797689771142.jpg',
};

const CONFETTI_COLORS = ['#FACC15', '#FF5C8A', '#2563EB', '#A855F7', '#22D3EE', '#FFFFFF'];

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const scale = Math.max(w / iw, h / ih);
  const sw = w / scale;
  const sh = h / scale;
  const sx = (iw - sw) / 2;
  const sy = (ih - sh) / 2;
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function drawHalftonePattern(ctx: CanvasRenderingContext2D, w: number, h: number, alpha = 0.08) {
  ctx.save();
  ctx.fillStyle = `rgba(255,255,255,${alpha})`;
  const step = 42;
  for (let y = 20; y < h; y += step) {
    const offsetX = Math.floor(y / step) % 2 === 0 ? 0 : step / 2;
    for (let x = 20 + offsetX; x < w; x += step) {
      ctx.beginPath();
      ctx.arc(x, y, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawStarburst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  rays: number,
  rotation: number,
  colorA: string,
  colorB: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  const step = (Math.PI * 2) / rays;
  for (let i = 0; i < rays; i += 1) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, outerR, i * step, (i + 0.52) * step);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
    ctx.fill();
  }
  ctx.restore();
}

function drawConfetti(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  localSec: number,
  count: number,
  seedOffset: number,
  spreadRadius = 760
) {
  const t = clamp01(localSec / 1.8);
  const ease = easeOutCubic(t);
  for (let i = 0; i < count; i += 1) {
    const s = seedOffset + i * 17.3;
    const angle = seededRandom(s) * Math.PI * 2;
    const dist = (0.28 + seededRandom(s + 1) * 0.85) * spreadRadius * ease;
    const gravity = localSec * localSec * (45 + seededRandom(s + 2) * 85);
    const x = cx + Math.cos(angle) * dist;
    const y = cy + Math.sin(angle) * dist * 0.72 + gravity;
    const size = 9 + seededRandom(s + 3) * 14;
    const rot = seededRandom(s + 4) * Math.PI * 2 + localSec * (seededRandom(s + 5) > 0.5 ? 6 : -6);
    const fade = 1 - Math.max(0, (localSec - 1.35) / 0.85);
    if (fade <= 0.02) continue;

    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    if (i % 3 === 0) {
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.48, 0, Math.PI * 2);
      ctx.fill();
    } else if (i % 3 === 1) {
      ctx.fillRect(-size / 2, -size * 0.28, size, size * 0.56);
    } else {
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.55);
      ctx.lineTo(size * 0.52, size * 0.45);
      ctx.lineTo(-size * 0.52, size * 0.45);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawHahWordmark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  angleRad = -0.04
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleRad);
  ctx.font = `900 ${size}px "Poppins", "Inter", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;

  // Thick comic offset shadow
  ctx.fillStyle = '#0F172A';
  ctx.fillText('HAH?!', size * 0.06, size * 0.08);
  ctx.lineWidth = Math.max(10, size * 0.14);
  ctx.strokeStyle = '#0F172A';
  ctx.strokeText('HAH?!', size * 0.06, size * 0.08);

  // Outer pink pop stroke
  ctx.lineWidth = Math.max(10, size * 0.16);
  ctx.strokeStyle = '#111827';
  ctx.strokeText('HAH?!', 0, 0);

  // Crisp bright yellow fill
  const grad = ctx.createLinearGradient(0, -size * 0.45, 0, size * 0.45);
  grad.addColorStop(0, '#FEF08A');
  grad.addColorStop(0.55, '#FACC15');
  grad.addColorStop(1, '#F59E0B');
  ctx.fillStyle = grad;
  ctx.fillText('HAH?!', 0, 0);

  // Subtle top highlight accent on text
  ctx.lineWidth = Math.max(2, size * 0.015);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.strokeText('HAH?!', 0, -size * 0.02);

  ctx.restore();
}

function drawBadgePill(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  bg: string,
  fg: string,
  fontSize = 22
) {
  ctx.save();
  ctx.font = `800 ${fontSize}px "Poppins", "Inter", system-ui, sans-serif`;
  const padX = fontSize * 1.1;
  const tw = ctx.measureText(text).width;
  const bw = tw + padX * 2;
  const bh = fontSize * 2.0;

  // Hard offset shadow
  ctx.fillStyle = '#111827';
  drawRoundedRect(ctx, cx - bw / 2 + 5, cy - bh / 2 + 5, bw, bh, bh / 2);
  ctx.fill();

  ctx.fillStyle = bg;
  drawRoundedRect(ctx, cx - bw / 2, cy - bh / 2, bw, bh, bh / 2);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#111827';
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + 1);
  ctx.restore();
}

function drawArtworkCard(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | undefined,
  cx: number,
  cy: number,
  size: number,
  tiltRad: number,
  fallbackColor: string,
  label: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tiltRad);
  const half = size / 2;

  // Offset shadow
  ctx.fillStyle = '#111827';
  drawRoundedRect(ctx, -half + 14, -half + 14, size, size, 42);
  ctx.fill();

  // Yellow outer rim
  ctx.fillStyle = '#FACC15';
  drawRoundedRect(ctx, -half - 8, -half - 8, size + 16, size + 16, 48);
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#111827';
  ctx.stroke();

  // Clipped inner frame
  ctx.save();
  drawRoundedRect(ctx, -half, -half, size, size, 40);
  ctx.clip();
  ctx.fillStyle = fallbackColor;
  ctx.fillRect(-half, -half, size, size);
  if (img && img.complete && img.naturalWidth > 0) {
    drawImageCover(ctx, img, -half, -half, size, size);
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${Math.round(size * 0.22)}px "Poppins", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, 0);
  }
  ctx.restore();

  ctx.lineWidth = 6;
  ctx.strokeStyle = '#111827';
  drawRoundedRect(ctx, -half, -half, size, size, 40);
  ctx.stroke();

  ctx.restore();
}

function drawColdOpen(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  wordIndex: number,
  wordProgress: number
) {
  const word = OPENING_WORDS[wordIndex];
  const bg = word.bg;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Rotating subtle comic rays
  drawStarburst(
    ctx,
    w / 2,
    h / 2,
    w * 0.9,
    18,
    wordIndex * 0.4 + wordProgress * 0.35,
    'rgba(255,255,255,0.12)',
    'rgba(17,24,39,0.08)'
  );
  drawHalftonePattern(ctx, w, h, 0.14);

  // Expanding shockwave ring on hit
  const ringP = easeOutCubic(clamp01(wordProgress * 1.6));
  ctx.save();
  ctx.strokeStyle = word.fg;
  ctx.globalAlpha = (1 - ringP) * 0.55;
  ctx.lineWidth = 18 * (1 - ringP) + 4;
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 120 + ringP * 540, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Giant kinetic slam word
  const pop = easeOutBack(clamp01(wordProgress / 0.38), 2.1);
  const scale = lerp(2.1, 1.0, pop) + wordProgress * 0.06;
  const tilt = (wordIndex === 0 ? -0.05 : wordIndex === 1 ? 0.04 : -0.03);

  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);

  const fontSize = wordIndex === 2 ? 215 : 195;
  ctx.font = `900 ${fontSize}px "Poppins", "Inter", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';

  // Comic block shadow (bright pop shadow on yellow WHAT?! word for crisp depth)
  const shadowColor = wordIndex === 2 ? '#FF5C8A' : '#111827';
  ctx.fillStyle = shadowColor;
  ctx.fillText(word.text, 14, 16);
  ctx.lineWidth = 22;
  ctx.strokeStyle = shadowColor;
  ctx.strokeText(word.text, 14, 16);

  ctx.lineWidth = 20;
  ctx.strokeStyle = '#111827';
  ctx.strokeText(word.text, 0, 0);
  ctx.fillStyle = word.fg;
  ctx.fillText(word.text, 0, 0);

  ctx.restore();

  // Corner step indicator dots (1, 2, 3)
  ctx.save();
  for (let i = 0; i < 3; i += 1) {
    const active = i <= wordIndex;
    ctx.beginPath();
    ctx.arc(w / 2 + (i - 1) * 44, h - 78, active ? 11 : 8, 0, Math.PI * 2);
    ctx.fillStyle = active ? '#111827' : 'rgba(255,255,255,0.45)';
    ctx.fill();
  }
  ctx.restore();
}

function drawLogoReveal(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  sceneProgress: number,
  elapsedMs: number,
  images: OpeningImagesMap
) {
  const localSec = (elapsedMs - 1800) / 1000;

  // Deep electric navy studio backdrop
  const bgGrad = ctx.createRadialGradient(w * 0.48, h * 0.5, 60, w * 0.5, h * 0.5, w * 0.78);
  bgGrad.addColorStop(0, '#2563EB');
  bgGrad.addColorStop(0.58, '#1E1B4B');
  bgGrad.addColorStop(1, '#0B1120');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  drawStarburst(
    ctx,
    w * 0.68,
    h * 0.5,
    w * 0.95,
    22,
    localSec * 0.45,
    'rgba(168,85,247,0.2)',
    'rgba(37,99,235,0.06)'
  );
  drawHalftonePattern(ctx, w, h, 0.08);

  // Diagonal comic accent stripe
  ctx.save();
  ctx.fillStyle = 'rgba(255,92,138,0.22)';
  ctx.beginPath();
  ctx.moveTo(w * 0.52, 0);
  ctx.lineTo(w * 0.72, 0);
  ctx.lineTo(w * 0.42, h);
  ctx.lineTo(w * 0.22, h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Confetti burst synced to reveal
  drawConfetti(ctx, w * 0.5, h * 0.5, localSec, 44, 11, 720);

  // Left: HAH?! Emblem + Tagline + Micro Label
  const logoPop = easeOutBack(clamp01(sceneProgress / 0.28), 1.45);
  ctx.save();
  const logoScale = lerp(0.2, 1.0, logoPop);
  ctx.translate(w * 0.31, h * 0.43);
  ctx.scale(logoScale, logoScale);
  drawHahWordmark(ctx, 0, 0, 168, -0.045);
  ctx.restore();

  const tagP = easeOutCubic(clamp01((sceneProgress - 0.18) / 0.25));
  ctx.save();
  ctx.globalAlpha = tagP;
  drawBadgePill(
    ctx,
    'KUISNYA GEN Z BANGET!',
    w * 0.31,
    h * 0.65 + (1 - tagP) * 40,
    '#FF5C8A',
    '#FFFFFF',
    24
  );
  ctx.restore();

  const subP = easeOutCubic(clamp01((sceneProgress - 0.3) / 0.25));
  ctx.save();
  ctx.globalAlpha = subP;
  ctx.font = '700 24px "Inter", system-ui, sans-serif';
  ctx.fillStyle = '#E2E8F0';
  ctx.textAlign = 'center';
  ctx.fillText('Receh, absurd, tapi bikin nagih parah!', w * 0.31, h * 0.76 + (1 - subP) * 20);
  ctx.restore();

  // Right: Tilted Mascot Frame with clean breathing room during overshoot
  const mascotPop = easeOutBack(clamp01((sceneProgress - 0.08) / 0.3), 1.15);
  const mx = lerp(w + 260, w * 0.755, mascotPop);
  const my = h * 0.5 + Math.sin(localSec * 4.2) * 8;
  drawArtworkCard(ctx, images.mascot, mx, my, 360, 0.045 + Math.sin(localSec * 3) * 0.015, '#A855F7', 'HAH?!');
}

function drawFeatureCards(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  featureIndex: number,
  featureProgress: number,
  totalQuestionCount: number,
  images: OpeningImagesMap
) {
  const card = OPENING_FEATURES[featureIndex];
  ctx.fillStyle = card.bgHex;
  ctx.fillRect(0, 0, w, h);

  // Subtle spinning rays + halftone
  drawStarburst(
    ctx,
    w * 0.76,
    h * 0.5,
    w * 0.9,
    16,
    featureIndex * 0.8 + featureProgress * 0.35,
    'rgba(255,255,255,0.12)',
    'rgba(17,24,39,0.08)'
  );
  drawHalftonePattern(ctx, w, h, 0.1);

  // Top-left mini HAH?! brand stamp
  drawHahWordmark(ctx, 130, 74, 52, -0.04);

  // Slide index badge top-right
  drawBadgePill(
    ctx,
    `0${featureIndex + 1} / 0${OPENING_FEATURES.length}`,
    w - 115,
    72,
    '#111827',
    '#FACC15',
    20
  );

  // Content slide-in
  const enter = easeOutBack(clamp01(featureProgress / 0.36), 1.5);
  const slideX = lerp(-140, 0, enter);
  const titleText = card.dynamicQuestionCount
    ? formatQuestionCountLabel(totalQuestionCount)
    : card.title;

  ctx.save();
  ctx.translate(slideX, 0);

  // Eyebrow pill
  ctx.font = '800 22px "Poppins", "Inter", sans-serif';
  const eyebrowW = ctx.measureText(card.eyebrow).width + 44;
  ctx.fillStyle = '#111827';
  drawRoundedRect(ctx, 88 + 4, 200 + 4, eyebrowW, 48, 24);
  ctx.fill();
  ctx.fillStyle = card.accentHex;
  drawRoundedRect(ctx, 88, 200, eyebrowW, 48, 24);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#111827';
  ctx.stroke();
  ctx.fillStyle = '#111827';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(card.eyebrow, 110, 225);

  // Big headline (auto-fit so it never touches the right artwork card)
  const maxTitleWidth = 650;
  let titleFontSize = 70;
  ctx.font = `900 ${titleFontSize}px "Poppins", "Inter", sans-serif`;
  while (titleFontSize > 44 && ctx.measureText(titleText).width > maxTitleWidth) {
    titleFontSize -= 2;
    ctx.font = `900 ${titleFontSize}px "Poppins", "Inter", sans-serif`;
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.lineJoin = 'round';
  ctx.fillStyle = '#111827';
  ctx.fillText(titleText, 93, 281);
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#111827';
  ctx.strokeText(titleText, 88, 276);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(titleText, 88, 276);

  // Subtitle wrapped cleanly
  ctx.font = '600 30px "Inter", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  const words = card.subtitle.split(' ');
  const maxWidth = 620;
  let line = '';
  let lineY = 382;
  for (let i = 0; i < words.length; i += 1) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, 88, lineY);
      line = words[i];
      lineY += 42;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, 88, lineY);

  // Bottom highlight badge
  ctx.font = '800 20px "Poppins", "Inter", sans-serif';
  const badgeW = ctx.measureText(card.badgeText).width + 44;
  ctx.fillStyle = '#111827';
  drawRoundedRect(ctx, 88, 520, badgeW, 50, 14);
  ctx.fill();
  ctx.fillStyle = '#FACC15';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(card.badgeText, 110, 546);

  ctx.restore();

  // Right Artwork Card with snappy zoom-in
  const artEnter = easeOutBack(clamp01(featureProgress / 0.42), 1.15);
  const artX = lerp(w + 260, w * 0.79, artEnter);
  const artTilt = (featureIndex % 2 === 0 ? -0.055 : 0.055);
  drawArtworkCard(
    ctx,
    images[card.imageKey],
    artX,
    h * 0.52,
    348,
    artTilt,
    '#111827',
    'HAH?!'
  );
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(' ');
  let line = '';
  let currY = y;
  for (let i = 0; i < words.length; i += 1) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, currY);
      line = words[i];
      currY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, currY);
}

function drawInstagramCreditPill(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  handle: string
) {
  ctx.save();
  const label = `IG: ${handle}`;
  ctx.font = '800 24px "Poppins", "Inter", sans-serif';
  const tw = ctx.measureText(label).width;
  const iconSize = 34;
  const gap = 14;
  const padX = 28;
  const bw = padX * 2 + iconSize + gap + tw;
  const bh = 60;
  const left = cx - bw / 2;
  const top = cy - bh / 2;

  // Hard offset shadow
  ctx.fillStyle = '#0F172A';
  drawRoundedRect(ctx, left + 5, top + 5, bw, bh, bh / 2);
  ctx.fill();

  // Dark pill body
  ctx.fillStyle = '#111827';
  drawRoundedRect(ctx, left, top, bw, bh, bh / 2);
  ctx.fill();

  // Instagram gradient border
  const borderGrad = ctx.createLinearGradient(left, top, left + bw, top + bh);
  borderGrad.addColorStop(0, '#FACC15');
  borderGrad.addColorStop(0.5, '#FF5C8A');
  borderGrad.addColorStop(1, '#A855F7');
  ctx.lineWidth = 4;
  ctx.strokeStyle = borderGrad;
  ctx.stroke();

  // Crisp Instagram glyph
  const ix = left + padX;
  const iy = cy - iconSize / 2;
  const igGrad = ctx.createLinearGradient(ix, iy + iconSize, ix + iconSize, iy);
  igGrad.addColorStop(0, '#FACC15');
  igGrad.addColorStop(0.5, '#EC4899');
  igGrad.addColorStop(1, '#8B5CF6');
  ctx.fillStyle = igGrad;
  drawRoundedRect(ctx, ix, iy, iconSize, iconSize, 9);
  ctx.fill();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.6;
  drawRoundedRect(ctx, ix + 6, iy + 6, iconSize - 12, iconSize - 12, 5.5);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(ix + iconSize / 2, iy + iconSize / 2, 5.2, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(ix + iconSize - 9.5, iy + 9.5, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Label text
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, ix + iconSize + gap, cy + 1);
  ctx.restore();
}

function drawUpdateNotice(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  sceneProgress: number,
  elapsedMs: number
) {
  const localSec = (elapsedMs - OPENING_SCENE_BOUNDS.featuresEnd) / 1000;

  // Deep electric violet-to-navy studio backdrop
  const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.48, 80, w * 0.5, h * 0.5, w * 0.78);
  bgGrad.addColorStop(0, '#4C1D95');
  bgGrad.addColorStop(0.55, '#1E1B4B');
  bgGrad.addColorStop(1, '#0B1120');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  drawStarburst(
    ctx,
    w / 2,
    h / 2,
    w * 0.95,
    20,
    localSec * 0.25,
    'rgba(37,99,235,0.16)',
    'rgba(255,92,138,0.06)'
  );
  drawHalftonePattern(ctx, w, h, 0.08);

  // Subtle corner brand & IG watermark
  drawHahWordmark(ctx, 130, 72, 50, -0.04);
  ctx.save();
  ctx.font = '700 20px "Poppins", "Inter", sans-serif';
  ctx.fillStyle = 'rgba(250,204,21,0.9)';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(OPENING_CREDIT_IG, w - 72, 72);
  ctx.restore();

  // Main comic card frame
  const cardPop = easeOutBack(clamp01(sceneProgress / 0.26), 1.3);
  ctx.save();
  ctx.translate(w / 2, h * 0.52);
  ctx.scale(lerp(0.84, 1.0, cardPop), lerp(0.84, 1.0, cardPop));

  const cw = 1040;
  const ch = 470;
  const left = -cw / 2;
  const top = -ch / 2;

  // Hard offset shadow
  ctx.fillStyle = '#0B1120';
  drawRoundedRect(ctx, left + 12, top + 14, cw, ch, 40);
  ctx.fill();

  // Yellow outer rim
  ctx.fillStyle = '#FACC15';
  drawRoundedRect(ctx, left - 6, top - 6, cw + 12, ch + 12, 44);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#111827';
  ctx.stroke();

  // Inner dark indigo panel
  ctx.fillStyle = '#111827';
  drawRoundedRect(ctx, left, top, cw, ch, 38);
  ctx.fill();

  // Eyebrow pill
  drawBadgePill(ctx, 'INFO PENTING NIH!', 0, top + 58, '#FF5C8A', '#FFFFFF', 22);

  // Big headline
  ctx.font = '900 58px "Poppins", "Inter", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FACC15';
  ctx.fillText('TERUS DI-UPDATE!', 0, top + 132);

  // Two side-by-side info sub-cards
  const subW = 445;
  const subH = 202;
  const subY = top + 186;
  const gap = 36;

  // Left sub-card: Continuous updates
  const leftCardP = easeOutCubic(clamp01((sceneProgress - 0.12) / 0.28));
  ctx.save();
  ctx.globalAlpha = leftCardP;
  ctx.translate(0, (1 - leftCardP) * 28);
  const lx = -gap / 2 - subW;
  ctx.fillStyle = 'rgba(37,99,235,0.24)';
  drawRoundedRect(ctx, lx, subY, subW, subH, 26);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#60A5FA';
  ctx.stroke();

  ctx.fillStyle = '#93C5FD';
  ctx.font = '800 22px "Poppins", "Inter", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('SOAL & FITUR BARU', lx + 28, subY + 26);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 23px "Inter", system-ui, sans-serif';
  drawWrappedText(
    ctx,
    'Soal baru, fitur seru & sistem game bakal terus kita update rutin biar gak bosenin!',
    lx + 28,
    subY + 68,
    subW - 56,
    34
  );
  ctx.restore();

  // Right sub-card: Honest apology for bugs
  const rightCardP = easeOutCubic(clamp01((sceneProgress - 0.22) / 0.28));
  ctx.save();
  ctx.globalAlpha = rightCardP;
  ctx.translate(0, (1 - rightCardP) * 28);
  const rx = gap / 2;
  ctx.fillStyle = 'rgba(168,85,247,0.24)';
  drawRoundedRect(ctx, rx, subY, subW, subH, 26);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#C084FC';
  ctx.stroke();

  ctx.fillStyle = '#F9A8D4';
  ctx.font = '800 22px "Poppins", "Inter", sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('MAAF KALAU ADA BUG', rx + 28, subY + 26);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 23px "Inter", system-ui, sans-serif';
  drawWrappedText(
    ctx,
    'Maaf banget ya kalau masih nemu bug atau error. Kabarin aja biar langsung diberesin!',
    rx + 28,
    subY + 68,
    subW - 56,
    34
  );
  ctx.restore();

  // Bottom mini status note
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '700 20px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Terima kasih udah ikut main & dukung dari awal!', 0, top + ch - 40);

  ctx.restore();
}

function drawFinale(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  sceneProgress: number,
  elapsedMs: number,
  totalQuestionCount: number,
  images: OpeningImagesMap
) {
  const localSec = (elapsedMs - OPENING_SCENE_BOUNDS.updateNoticeEnd) / 1000;

  const bgGrad = ctx.createRadialGradient(w / 2, h * 0.45, 80, w / 2, h * 0.5, w * 0.78);
  bgGrad.addColorStop(0, '#3B0764');
  bgGrad.addColorStop(0.55, '#1E1B4B');
  bgGrad.addColorStop(1, '#0B1120');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  drawStarburst(
    ctx,
    w / 2,
    h * 0.44,
    w * 0.95,
    24,
    localSec * 0.35,
    'rgba(250,204,21,0.14)',
    'rgba(37,99,235,0.06)'
  );
  drawHalftonePattern(ctx, w, h, 0.09);

  // Dual confetti fountains
  drawConfetti(ctx, w * 0.25, h * 0.48, localSec, 32, 77, 620);
  drawConfetti(ctx, w * 0.75, h * 0.48, localSec, 32, 131, 620);

  // Decorative mini mascot circles on left & right shoulders
  const sidePop = easeOutBack(clamp01((sceneProgress - 0.1) / 0.3), 1.4);
  if (images.mascot && images.mascot.complete && images.mascot.naturalWidth > 0) {
    const drawMini = (mx: number, my: number, tilt: number) => {
      ctx.save();
      ctx.translate(mx, my);
      ctx.scale(sidePop, sidePop);
      ctx.rotate(tilt);
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(0, 0, 72, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#111827';
      ctx.stroke();
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, 62, 0, Math.PI * 2);
      ctx.clip();
      drawImageCover(ctx, images.mascot!, -62, -62, 124, 124);
      ctx.restore();
      ctx.restore();
    };
    drawMini(185, 255, -0.14);
    drawMini(w - 185, 255, 0.14);
  }

  // Grand HAH?! wordmark
  const logoPop = easeOutBack(clamp01(sceneProgress / 0.28), 1.55);
  ctx.save();
  ctx.translate(w / 2, h * 0.29);
  ctx.scale(lerp(0.35, 1.0, logoPop), lerp(0.35, 1.0, logoPop));
  drawHahWordmark(ctx, 0, 0, 185, -0.025);
  ctx.restore();

  // Indonesian Gen Z Tagline
  const tagP = easeOutCubic(clamp01((sceneProgress - 0.12) / 0.24));
  ctx.save();
  ctx.globalAlpha = tagP;
  ctx.font = '800 30px "Poppins", "Inter", sans-serif';
  ctx.fillStyle = '#FACC15';
  ctx.textAlign = 'center';
  ctx.letterSpacing = '6px';
  ctx.fillText('MIKIR. TEBAK. HAH?!', w / 2, h * 0.47);
  ctx.restore();

  // Pulsing GAS MAIN SEKARANG! pill
  const btnP = easeOutBack(clamp01((sceneProgress - 0.2) / 0.28), 1.5);
  const pulse = 1 + Math.sin(localSec * 7.5) * 0.028;
  ctx.save();
  ctx.translate(w / 2, h * 0.61);
  ctx.scale(btnP * pulse, btnP * pulse);
  drawBadgePill(ctx, 'GAS MAIN SEKARANG!', 0, 0, '#FACC15', '#111827', 31);
  ctx.restore();

  // Prominent Instagram Credit Badge
  const igP = easeOutBack(clamp01((sceneProgress - 0.3) / 0.28), 1.35);
  ctx.save();
  ctx.globalAlpha = clamp01(igP);
  ctx.translate(w / 2, h * 0.765);
  ctx.scale(lerp(0.85, 1.0, igP), lerp(0.85, 1.0, igP));
  drawInstagramCreditPill(ctx, 0, 0, OPENING_CREDIT_IG);
  ctx.restore();

  // Compact bottom recap line
  const statP = easeOutCubic(clamp01((sceneProgress - 0.36) / 0.24));
  ctx.save();
  ctx.globalAlpha = statP;
  ctx.font = '600 20px "Inter", system-ui, sans-serif';
  ctx.fillStyle = '#CBD5E1';
  ctx.textAlign = 'center';
  ctx.fillText(
    `${Math.floor(totalQuestionCount).toLocaleString('id-ID')}+ Soal  ·  195 Negara  ·  Mode Keluarga TV  ·  Terus Di-Update`,
    w / 2,
    h * 0.895
  );
  ctx.restore();
}

export async function preloadOpeningImages(): Promise<OpeningImagesMap> {
  if (typeof Image === 'undefined') return {};
  const entries = Object.entries(IMAGE_URLS) as [OpeningImageKey, string][];
  const map: OpeningImagesMap = {};
  await Promise.all(
    entries.map(
      ([key, url]) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            map[key] = img;
            resolve();
          };
          img.onerror = () => resolve();
          img.src = url;
        })
    )
  );
  return map;
}

export interface RenderOpeningOptions {
  totalQuestionCount: number;
  images: OpeningImagesMap;
}

export function renderOpeningFrame(
  ctx: CanvasRenderingContext2D,
  elapsedMs: number,
  options: RenderOpeningOptions
) {
  const w = OPENING_WIDTH;
  const h = OPENING_HEIGHT;
  const state = getOpeningState(elapsedMs);

  ctx.save();
  ctx.clearRect(0, 0, w, h);

  // Impact micro camera shake on beats
  if (state.shake > 0.2) {
    const sx = (Math.sin(elapsedMs * 0.19) * state.shake);
    const sy = (Math.cos(elapsedMs * 0.23) * state.shake);
    ctx.translate(sx, sy);
  }

  if (state.scene === 'cold_open') {
    drawColdOpen(ctx, w, h, state.wordIndex, state.wordProgress);
  } else if (state.scene === 'logo_reveal') {
    drawLogoReveal(ctx, w, h, state.sceneProgress, state.elapsedMs, options.images);
  } else if (state.scene === 'features') {
    drawFeatureCards(
      ctx,
      w,
      h,
      state.featureIndex,
      state.featureProgress,
      options.totalQuestionCount,
      options.images
    );
  } else if (state.scene === 'update_notice') {
    drawUpdateNotice(ctx, w, h, state.sceneProgress, state.elapsedMs);
  } else {
    drawFinale(
      ctx,
      w,
      h,
      state.sceneProgress,
      state.elapsedMs,
      options.totalQuestionCount,
      options.images
    );
  }

  ctx.restore();

  // Subtle impact white flash on beats
  if (state.flashAlpha > 0.01) {
    ctx.save();
    ctx.fillStyle = `rgba(255,255,255,${state.flashAlpha})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}

export interface RecordOpeningResult {
  blob: Blob;
  mimeType: string;
  ext: 'webm' | 'mp4';
  hasAudio: boolean;
}

function pickSupportedMimeType(wantAudio: boolean): { mimeType: string; ext: 'webm' | 'mp4' } {
  const candidates: Array<{ mimeType: string; ext: 'webm' | 'mp4' }> = wantAudio
    ? [
        { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
        { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
        { mimeType: 'video/webm', ext: 'webm' },
        { mimeType: 'video/mp4', ext: 'mp4' },
      ]
    : [
        { mimeType: 'video/webm;codecs=vp9', ext: 'webm' },
        { mimeType: 'video/webm;codecs=vp8', ext: 'webm' },
        { mimeType: 'video/webm', ext: 'webm' },
        { mimeType: 'video/mp4', ext: 'mp4' },
      ];

  for (const c of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: 'video/webm', ext: 'webm' };
}

/**
 * Records the complete 1280x720 30fps opening video to a downloadable Blob using MediaRecorder.
 * Attempts to mux the synthesized Web Audio jingle directly into the video stream.
 */
export async function recordOpeningWebm(params: {
  totalQuestionCount: number;
  images?: OpeningImagesMap;
  includeAudio?: boolean;
  onProgress?: (pct: number) => void;
}): Promise<RecordOpeningResult> {
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
    throw new Error('Browser ini belum mendukung perekaman video otomatis.');
  }

  const images = params.images ?? (await preloadOpeningImages());
  const canvas = document.createElement('canvas');
  canvas.width = OPENING_WIDTH;
  canvas.height = OPENING_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx || typeof canvas.captureStream !== 'function') {
    throw new Error('Canvas video stream tidak tersedia di browser ini.');
  }

  const videoStream = canvas.captureStream(OPENING_FPS);
  const combinedStream = new MediaStream();
  videoStream.getVideoTracks().forEach((t) => combinedStream.addTrack(t));

  let exportAudioCtx: AudioContext | null = null;
  let stopJingle: (() => void) | null = null;
  let hasAudio = false;

  if (params.includeAudio !== false) {
    try {
      const AudioContextCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioContextCtor) {
        exportAudioCtx = new AudioContextCtor();
        if (exportAudioCtx.state === 'suspended') {
          await exportAudioCtx.resume().catch(() => {});
        }
        const dest = exportAudioCtx.createMediaStreamDestination();
        stopJingle = scheduleOpeningJingle(exportAudioCtx, dest, 0.05);
        const audioTracks = dest.stream.getAudioTracks();
        if (audioTracks.length > 0) {
          audioTracks.forEach((t) => combinedStream.addTrack(t));
          hasAudio = true;
        }
      }
    } catch {
      hasAudio = false;
    }
  }

  const { mimeType, ext } = pickSupportedMimeType(hasAudio);
  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(combinedStream, {
      mimeType,
      videoBitsPerSecond: 4_000_000,
    });
  } catch {
    recorder = new MediaRecorder(combinedStream);
  }

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  // Paint frame 0 before starting recorder so there is no blank first frame
  renderOpeningFrame(ctx, 0, { totalQuestionCount: params.totalQuestionCount, images });

  const blobPromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: recorder.mimeType || mimeType }));
    };
    recorder.onerror = () => {
      reject(new Error('Gagal merekam video opening.'));
    };
  });

  recorder.start(250);

  await new Promise<void>((resolve) => {
    const startTs = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = Math.min(OPENING_DURATION_MS, now - startTs);
      renderOpeningFrame(ctx, elapsed, {
        totalQuestionCount: params.totalQuestionCount,
        images,
      });
      params.onProgress?.(Math.min(100, Math.round((elapsed / OPENING_DURATION_MS) * 100)));

      if (elapsed >= OPENING_DURATION_MS) {
        // Hold one brief moment on finale frame so last beat is crisp
        window.setTimeout(() => resolve(), 220);
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    // Fallback safety timer if tab throttles rAF
    const safety = window.setTimeout(() => {
      window.cancelAnimationFrame(rafId);
      renderOpeningFrame(ctx, OPENING_DURATION_MS, {
        totalQuestionCount: params.totalQuestionCount,
        images,
      });
      resolve();
    }, OPENING_DURATION_MS + 1200);

    // Clear safety once resolved
    void blobPromise.finally(() => window.clearTimeout(safety));
  });

  if (recorder.state !== 'inactive') {
    recorder.stop();
  }
  if (stopJingle) stopJingle();
  if (exportAudioCtx) {
    exportAudioCtx.close().catch(() => {});
  }
  combinedStream.getTracks().forEach((t) => t.stop());

  const blob = await blobPromise;
  params.onProgress?.(100);
  return { blob, mimeType: blob.type || mimeType, ext, hasAudio };
}
