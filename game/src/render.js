// Willowmere Garden — canvas renderer: beds, crops at four growth stages, the watering
// can in hand, seed shop, harvest basket, quests, season calendar, and day summaries.
// Everything is drawn with plain canvas shapes (no image files), so the game is one
// self-contained page and every screenshot is a real render of this code.
import {
  CANVAS_WIDTH, CANVAS_HEIGHT, BEDS, PLOTS_PER_BED, PLOT_W, PLOT_H,
  CROPS, CROP_BY_ID, TOOLS, SEASONS, SEASON_COLORS, SEASON_BG, WEATHER,
  CAN_CAPACITY, stageOf, seasonOf, dayInSeason, yearOf,
} from './config.js';
import { plotCenter } from './state.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_SUMMARY = 'summary';
export const SCREEN_YEAR = 'year';

const GARDEN_X = 232;
const GARDEN_Y = 118;
const COL_PITCH = 104;
const ROW_PITCH = 92;

export function plotRect(i) {
  const col = i % PLOTS_PER_BED;
  const row = Math.floor(i / PLOTS_PER_BED);
  return { x: GARDEN_X + col * COL_PITCH, y: GARDEN_Y + row * ROW_PITCH, w: PLOT_W, h: PLOT_H };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = 'normal') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "DejaVu Sans", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.32, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draw one crop at its growth stage, centred at (x, y) on the soil line. */
function drawCrop(ctx, crop, stage, t, withered) {
  const x = 0;
  const y = 0;
  ctx.save();
  ctx.translate(x, y);
  if (withered) {
    ctx.strokeStyle = '#8a7a5a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-8, -12, -16, -6);
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(8, -14, 14, -8);
    ctx.stroke();
    ctx.fillStyle = '#a08b62';
    ctx.beginPath();
    ctx.ellipse(-14, -4, 5, 2, -0.4, 0, Math.PI * 2);
    ctx.ellipse(12, -6, 5, 2, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  if (stage === 0) {
    leaf(ctx, -3, -2, 10, -0.5, '#6fbf4a');
    leaf(ctx, 3, -2, 10, 0.5, '#7ed155');
    ctx.restore();
    return;
  }
  const sway = Math.sin(t * 1.4 + x * 0.1) * 1.5;
  if (crop.shape === 'tall') {
    const h = stage === 1 ? 18 : stage === 2 ? 34 : 46;
    ctx.strokeStyle = '#4a8c2f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(sway, -h / 2, sway * 1.4, -h);
    ctx.stroke();
    leaf(ctx, -2, -h * 0.4, 14, -0.9, '#5da83c');
    leaf(ctx, 2, -h * 0.6, 14, 0.9, '#6fbf4a');
    if (stage === 3) {
      ctx.fillStyle = crop.id === 'sunflower' ? '#3a2a12' : '#e8c832';
      ctx.beginPath();
      ctx.arc(sway * 1.4, -h - 6, crop.id === 'sunflower' ? 11 : 8, 0, Math.PI * 2);
      ctx.fill();
      if (crop.id === 'sunflower') {
        ctx.fillStyle = '#ffd94d';
        for (let i = 0; i < 8; i += 1) {
          const a = (i / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(sway * 1.4 + Math.cos(a) * 14, -h - 6 + Math.sin(a) * 14, 5, 3, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#3a2a12';
        ctx.beginPath();
        ctx.arc(sway * 1.4, -h - 6, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (crop.shape === 'vine') {
    const spread = stage === 1 ? 10 : stage === 2 ? 20 : 28;
    ctx.strokeStyle = '#3f7d2c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-spread, -8, -spread - 6, -16);
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(spread, -10, spread + 4, -20);
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(0, -14, sway, -24);
    ctx.stroke();
    leaf(ctx, -spread * 0.5, -8, 12, -0.7, '#5da83c');
    leaf(ctx, spread * 0.5, -10, 12, 0.7, '#6fbf4a');
    leaf(ctx, 0, -18, 12, 0.2, '#7ed155');
    if (stage === 3) {
      const fruitR = crop.id === 'pumpkin' ? 13 : 8;
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(-spread * 0.6, -4, fruitR, 0, Math.PI * 2);
      ctx.arc(spread * 0.55, -6, fruitR * 0.85, 0, Math.PI * 2);
      ctx.arc(2, -14, fruitR * 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(-spread * 0.6 - 3, -7, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.shape === 'bush') {
    const r = stage === 1 ? 10 : stage === 2 ? 18 : 24;
    ctx.fillStyle = '#3f7d2c';
    ctx.beginPath();
    ctx.arc(-r * 0.4, -r * 0.5, r * 0.7, 0, Math.PI * 2);
    ctx.arc(r * 0.4, -r * 0.5, r * 0.7, 0, Math.PI * 2);
    ctx.arc(0, -r * 0.9, r * 0.7, 0, Math.PI * 2);
    ctx.fill();
    if (stage === 3) {
      ctx.fillStyle = crop.fruit;
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 7) * Math.PI * 2 + 0.4;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.55, -r * 0.6 + Math.sin(a) * r * 0.4, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (crop.shape === 'berry') {
    const r = stage === 1 ? 9 : stage === 2 ? 15 : 20;
    ctx.fillStyle = '#4a8c2f';
    ctx.beginPath();
    ctx.arc(0, -r * 0.5, r, 0, Math.PI * 2);
    ctx.fill();
    leaf(ctx, -r * 0.5, -r, 10, -0.6, '#6fbf4a');
    leaf(ctx, r * 0.5, -r, 10, 0.6, '#6fbf4a');
    if (stage === 3) {
      ctx.fillStyle = crop.fruit;
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.5, -r * 0.5 + Math.sin(a) * r * 0.45, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (crop.shape === 'root') {
    const h = stage === 1 ? 12 : stage === 2 ? 20 : 26;
    leaf(ctx, -4, -h * 0.5, h * 0.7, -0.6, '#5da83c');
    leaf(ctx, 4, -h * 0.5, h * 0.7, 0.6, '#6fbf4a');
    leaf(ctx, 0, -h * 0.7, h * 0.8, 0, '#7ed155');
    if (stage >= 2) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(0, 2, 7, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // leafy: lettuce / kale — layered leaves
    const r = stage === 1 ? 10 : stage === 2 ? 17 : 23;
    ctx.fillStyle = crop.color;
    for (let i = 0; i < 5; i += 1) {
      const a = -Math.PI / 2 + (i - 2) * 0.5;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * r * 0.55, -r * 0.6 + Math.sin(a) * r * 0.4, r * 0.45, r * 0.3, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(0, -r * 0.55, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPlot(ctx, game, i, t, hover) {
  const r = plotRect(i);
  const plot = game.plots[i];
  const wet = plot.moisture / 100;
  // Soil: darker and richer when wet.
  ctx.fillStyle = plot.weed ? '#6b8e4e' : `rgb(${Math.round(122 - wet * 40)},${Math.round(84 - wet * 22)},${Math.round(52 - wet * 12)})`;
  rr(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 1;
  for (let f = 1; f <= 3; f += 1) {
    ctx.beginPath();
    ctx.moveTo(r.x + 8, r.y + (f * r.h) / 4);
    ctx.lineTo(r.x + r.w - 8, r.y + (f * r.h) / 4);
    ctx.stroke();
  }
  // Moisture dots.
  if (plot.moisture > 60) {
    ctx.fillStyle = 'rgba(90,169,230,0.5)';
    for (let d = 0; d < 3; d += 1) {
      ctx.beginPath();
      ctx.arc(r.x + 14 + d * 12, r.y + r.h - 10, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h - 14;
  if (plot.weed) {
    ctx.strokeStyle = '#3f7d2c';
    ctx.lineWidth = 2;
    for (let w = -1; w <= 1; w += 1) {
      ctx.beginPath();
      ctx.moveTo(cx + w * 16, cy);
      ctx.quadraticCurveTo(cx + w * 16 - 6, cy - 18, cx + w * 16 - 2, cy - 26);
      ctx.stroke();
    }
    text(ctx, 'weeds!', cx, r.y + 14, 11, '#e8f5d8', 'center', 'bold');
  } else if (plot.crop) {
    const crop = CROP_BY_ID[plot.crop];
    ctx.save();
    ctx.translate(cx, cy);
    drawCrop(ctx, crop, stageOf(plot.progress), t + i, plot.withered);
    ctx.restore();
    if (plot.progress >= 1 && !plot.withered) {
      // Ripe glow + sparkle.
      ctx.strokeStyle = 'rgba(255,215,77,0.9)';
      ctx.lineWidth = 2;
      rr(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 9);
      ctx.stroke();
      text(ctx, '★ ripe!', cx, r.y + 13, 11, '#ffd94d', 'center', 'bold');
    } else if (plot.progress > 0) {
      // Growth bar.
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      rr(ctx, r.x + 14, r.y + r.h - 8, r.w - 28, 4, 2);
      ctx.fill();
      ctx.fillStyle = '#8fd35a';
      rr(ctx, r.x + 14, r.y + r.h - 8, (r.w - 28) * plot.progress, 4, 2);
      ctx.fill();
    }
    if (plot.aphids) {
      ctx.fillStyle = '#2b2b2b';
      for (let a = 0; a < 4; a += 1) {
        ctx.beginPath();
        ctx.arc(cx - 18 + a * 12, cy - 34 - (a % 2) * 6, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      text(ctx, 'aphids!', cx, r.y + 13, 11, '#ff8c42', 'center', 'bold');
    }
    if (plot.withered) text(ctx, 'withered', cx, r.y + 13, 11, '#d8cbb0', 'center', 'bold');
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    text(ctx, '+ plant', cx, cy - 6, 12, 'rgba(255,255,255,0.55)', 'center');
  }
  if (hover === i) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2.5;
    rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 11);
    ctx.stroke();
  }
}

function drawCan(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.15 + Math.sin(t * 2) * 0.03);
  ctx.fillStyle = '#3f7fb5';
  rr(ctx, -16, -14, 30, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#2f6390';
  ctx.fillRect(-18, -18, 34, 6);
  ctx.strokeStyle = '#2f6390';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(14, -8);
  ctx.quadraticCurveTo(30, -14, 34, 2);
  ctx.stroke();
  ctx.fillStyle = '#7fb8dd';
  ctx.fillRect(30, -2, 8, 6);
  ctx.restore();
}

function drawBee(ctx, bee, t) {
  const x = bee.x + Math.sin(t * 2.2) * 6;
  const y = bee.y + Math.cos(t * 1.7) * 5;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.ellipse(0, 0, 7, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b2b2b';
  ctx.fillRect(-2, -5, 2, 10);
  ctx.fillRect(2, -5, 2, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(-2, -8, 5, 3, -0.5, 0, Math.PI * 2);
  ctx.ellipse(3, -8, 5, 3, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawGame(ctx, game, view) {
  const { screen, mouse, hoverPlot, t } = view;
  const season = seasonOf(game.day);
  // Sky / grass background.
  ctx.fillStyle = SEASON_BG[season];
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  if (season === 3) {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(0, 54, CANVAS_WIDTH, CANVAS_HEIGHT - 54);
  }

  drawTopBar(ctx, game, screen);
  drawSeedShop(ctx, game, view);
  drawGarden(ctx, game, view);
  drawRightPanel(ctx, game, view);
  drawToolbar(ctx, game, view);

  // Particles (water drops, harvest sparkles).
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (screen === SCREEN_TITLE) drawTitle(ctx, game, t);
  if (screen === SCREEN_SUMMARY) drawSummary(ctx, game);
  if (screen === SCREEN_YEAR) drawYearSummary(ctx, game);

  // Tool cursor follows the mouse over the garden.
  if (screen === SCREEN_PLAY && mouse) {
    const inGarden = mouse.x > 220 && mouse.x < 1036 && mouse.y > 60 && mouse.y < 664;
    if (inGarden) {
      if (game.tool === 'can') drawCan(ctx, mouse.x, mouse.y - 6, t);
      else if (game.tool === 'net') {
        ctx.strokeStyle = '#8a6d3b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(mouse.x, mouse.y, 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(mouse.x + 10, mouse.y + 10);
        ctx.lineTo(mouse.x + 24, mouse.y + 24);
        ctx.stroke();
      } else if (game.tool === 'trowel') {
        ctx.fillStyle = '#9a9a9a';
        ctx.beginPath();
        ctx.moveTo(mouse.x, mouse.y + 14);
        ctx.lineTo(mouse.x - 8, mouse.y - 6);
        ctx.lineTo(mouse.x + 8, mouse.y - 6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#8a6d3b';
        ctx.fillRect(mouse.x - 2, mouse.y - 18, 4, 12);
      }
    }
  }
}

function drawTopBar(ctx, game, screen) {
  const season = seasonOf(game.day);
  ctx.fillStyle = '#2f5d3a';
  ctx.fillRect(0, 0, CANVAS_WIDTH, 54);
  text(ctx, 'Willowmere Garden', 16, 28, 24, '#fdf3d0', 'left', 'bold');
  text(ctx, `Year ${yearOf(game.day)} · Day ${game.day} · ${SEASONS[season]} ${dayInSeason(game.day)}/10`, 300, 28, 16, '#cfe8b8');
  const w = WEATHER[game.weather];
  text(ctx, `${w.icon} ${w.label}`, 640, 28, 16, '#fdf3d0');
  text(ctx, `◉ ${game.coins} coins`, 800, 28, 16, '#ffd94d', 'left', 'bold');
  text(ctx, `★ ${game.stars}`, 920, 28, 16, '#ffd94d', 'left', 'bold');
  text(ctx, `Harvested ${game.harvests}`, 1000, 28, 15, '#cfe8b8');
  // End Day button.
  ctx.fillStyle = screen === SCREEN_PLAY ? '#f2b134' : '#8a8a8a';
  rr(ctx, 1150, 10, 116, 34, 8);
  ctx.fill();
  text(ctx, 'End Day ⏎', 1208, 28, 15, '#3a2a12', 'center', 'bold');
}

function drawSeedShop(ctx, game, view) {
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  rr(ctx, 8, 62, 208, 650, 12);
  ctx.fill();
  text(ctx, 'Seed Shop', 112, 82, 17, '#2f5d3a', 'center', 'bold');
  text(ctx, 'click a packet to buy + plant', 112, 100, 11, '#6a7a5a', 'center');
  let y = 118;
  for (const crop of CROPS) {
    const owned = game.seeds[crop.id] ?? 0;
    const selected = game.selectedSeed === crop.id;
    const afford = game.coins >= crop.cost;
    ctx.fillStyle = selected ? '#ffe9a8' : owned > 0 ? '#ffffff' : '#f0ead8';
    rr(ctx, 16, y, 192, 44, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#f2b134';
      ctx.lineWidth = 2;
      rr(ctx, 16, y, 192, 44, 8);
      ctx.stroke();
    }
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(34, y + 22, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(34, y + 22, 5, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, 52, y + 14, 13, '#2b2b2b', 'left', 'bold');
    text(ctx, `◉${crop.cost}`, 200, y + 14, 12, afford ? '#2f5d3a' : '#c0392b', 'right', 'bold');
    const seasons = crop.seasons.map((s) => SEASONS[s].slice(0, 2)).join('/');
    text(ctx, `${crop.days}d · ${seasons} · sells ${crop.sell}`, 52, y + 32, 11, '#6a7a5a');
    text(ctx, `×${owned}`, 200, y + 32, 12, '#2b2b2b', 'right');
    y += 48;
  }
  text(ctx, 'Out-of-season crops grow half speed.', 112, 700, 11, '#6a7a5a', 'center');
}

function drawGarden(ctx, game, view) {
  const { t, hoverPlot } = view;
  const season = seasonOf(game.day);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  rr(ctx, 224, 62, 808, 602, 12);
  ctx.fill();
  text(ctx, 'The Beds — click a plot to work it', 240, 82, 15, '#2f5d3a', 'left', 'bold');
  const tip = season === 3
    ? 'Winter: only hardy crops (Kale, Potato) survive frost.'
    : season === 1
      ? 'Summer: tomatoes, corn and sunflowers love the heat.'
      : season === 2
        ? 'Autumn: pumpkins and blueberries pay best now.'
        : 'Spring: lettuce, radish and carrots sprout fast.';
  text(ctx, tip, 1020, 82, 12, '#6a7a5a', 'right');
  // Fence + path behind beds.
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(232, 100);
  ctx.lineTo(848, 100);
  ctx.stroke();
  for (let i = 0; i < game.plots.length; i += 1) drawPlot(ctx, game, i, t, hoverPlot);
  // Pond (refill) + shed strip.
  ctx.fillStyle = '#7ec8e3';
  rr(ctx, 868, 118, 156, 120, 12);
  ctx.fill();
  ctx.fillStyle = '#5aa9e6';
  rr(ctx, 876, 126, 140, 104, 10);
  ctx.fill();
  text(ctx, 'Pond', 946, 150, 14, '#123a52', 'center', 'bold');
  text(ctx, 'click to refill can', 946, 170, 11, '#123a52', 'center');
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.ellipse(920, 200, 30, 6, 0, 0, Math.PI * 2);
  ctx.ellipse(970, 214, 24, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Beehive + scarecrow.
  ctx.fillStyle = '#e8b64c';
  rr(ctx, 868, 252, 70, 60, 8);
  ctx.fill();
  ctx.fillStyle = '#8a6d3b';
  ctx.fillRect(868, 270, 70, 3);
  ctx.fillRect(868, 290, 70, 3);
  text(ctx, 'Beehive', 903, 330, 12, '#2b2b2b', 'center', 'bold');
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(990, 252);
  ctx.lineTo(990, 312);
  ctx.moveTo(962, 272);
  ctx.lineTo(1018, 272);
  ctx.stroke();
  ctx.fillStyle = '#f2b134';
  ctx.beginPath();
  ctx.arc(990, 264, 10, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'Scarecrow', 990, 330, 12, '#2b2b2b', 'center', 'bold');
  // Sunflowers attract a bee.
  const hasSunflower = game.plots.some((p) => p.crop === 'sunflower' && p.progress >= 0.5);
  if (hasSunflower) drawBee(ctx, game.bee, t);
  // Day log.
  ctx.fillStyle = 'rgba(47,93,58,0.08)';
  rr(ctx, 868, 348, 156, 128, 10);
  ctx.fill();
  text(ctx, 'Garden notes', 946, 366, 13, '#2f5d3a', 'center', 'bold');
  const notes = game.dayLog.slice(-5);
  notes.forEach((line, i) => {
    text(ctx, line.length > 26 ? line.slice(0, 25) + '…' : line, 876, 388 + i * 18, 11, '#3a4a3a');
  });
  if (notes.length === 0) text(ctx, 'A quiet day in the garden.', 876, 388, 11, '#6a7a5a');
  // Stats strip.
  ctx.fillStyle = 'rgba(47,93,58,0.9)';
  rr(ctx, 224, 492, 624, 40, 10);
  ctx.fill();
  text(ctx, `Planted ${game.planted} · Watered ${game.watered} · Earned ◉${game.earned} total`, 240, 513, 13, '#fdf3d0');
  text(ctx, `Can: ${game.can}/${CAN_CAPACITY}`, 820, 513, 13, '#9fd0f0', 'right', 'bold');
  // Flower border along the garden path: marigolds, daisies and lavender.
  const flowerColors = ['#ff8c42', '#ffd94d', '#b388eb', '#ff6b9d', '#ffffff'];
  for (let f = 0; f < 14; f += 1) {
    const fx = 250 + f * 44;
    const fy = 600 + ((f * 13) % 24);
    const color = flowerColors[f % flowerColors.length];
    ctx.strokeStyle = '#4a8c2f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fx, fy + 18);
    ctx.lineTo(fx, fy + 2);
    ctx.stroke();
    ctx.fillStyle = color;
    for (let p = 0; p < 5; p += 1) {
      const a = (p / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * 6, fy + Math.sin(a) * 6, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f2b134';
    ctx.beginPath();
    ctx.arc(fx, fy, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, 'The flower border keeps the bees happy — sunflowers boost their neighbours.', 240, 648, 12, '#6a7a5a');
}

function drawRightPanel(ctx, game, view) {
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  rr(ctx, 1040, 62, 232, 650, 12);
  ctx.fill();
  // Season calendar: ten day cells.
  const season = seasonOf(game.day);
  text(ctx, `${SEASONS[season]} — Year ${yearOf(game.day)}`, 1156, 82, 16, '#2f5d3a', 'center', 'bold');
  const cellW = 20;
  const startX = 1048;
  for (let d = 1; d <= 10; d += 1) {
    const x = startX + (d - 1) * (cellW + 1);
    const isToday = d === dayInSeason(game.day);
    ctx.fillStyle = isToday ? SEASON_COLORS[season] : d < dayInSeason(game.day) ? '#d8d8d8' : '#ffffff';
    rr(ctx, x, 94, cellW, 30, 5);
    ctx.fill();
    ctx.strokeStyle = '#b0b0b0';
    ctx.lineWidth = 1;
    rr(ctx, x, 94, cellW, 30, 5);
    ctx.stroke();
    text(ctx, String(d), x + cellW / 2, 110, 12, isToday ? '#fff' : '#2b2b2b', 'center', 'bold');
  }
  text(ctx, `Today: ${WEATHER[game.weather].icon} ${WEATHER[game.weather].label}  ·  Tomorrow: ${WEATHER[game.tomorrow].icon} ${WEATHER[game.tomorrow].label}`, 1156, 140, 12, '#3a4a3a', 'center');
  // Quest board.
  text(ctx, 'Village Orders', 1156, 168, 15, '#2f5d3a', 'center', 'bold');
  let y = 186;
  for (const q of game.quests) {
    const crop = CROP_BY_ID[q.crop];
    const have = game.basket[q.crop] ?? 0;
    const ready = have >= q.amount;
    ctx.fillStyle = q.done ? '#e2f0d8' : ready ? '#fff3c4' : '#ffffff';
    rr(ctx, 1048, y, 216, 56, 8);
    ctx.fill();
    ctx.fillStyle = q.color;
    ctx.beginPath();
    ctx.arc(1066, y + 16, 8, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, q.villager, 1080, y + 16, 12, '#2b2b2b', 'left', 'bold');
    text(ctx, q.done ? '✓ delivered' : `◉${q.reward} + ★`, 1256, y + 16, 12, q.done ? '#5da83c' : '#b8860b', 'right', 'bold');
    text(ctx, `${q.amount}× ${crop.name}  (${have}/${q.amount})`, 1080, y + 38, 12, '#3a4a3a');
    if (!q.done && ready) text(ctx, 'Deliver →', 1256, y + 38, 11, '#2f5d3a', 'right', 'bold');
    y += 62;
  }
  // Harvest basket.
  text(ctx, 'Harvest Basket', 1156, 384, 15, '#2f5d3a', 'center', 'bold');
  let by = 402;
  const entries = Object.entries(game.basket);
  if (entries.length === 0) {
    text(ctx, 'Nothing harvested yet.', 1156, 420, 12, '#6a7a5a', 'center');
  } else {
    for (const [id, n] of entries) {
      const crop = CROP_BY_ID[id];
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.arc(1062, by, 7, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, `${crop.name} ×${n}`, 1076, by, 13, '#2b2b2b');
      text(ctx, `◉${crop.sell * n}`, 1248, by, 13, '#2f5d3a', 'right', 'bold');
      by += 22;
    }
  }
  // Sell button.
  ctx.fillStyle = entries.length > 0 ? '#5da83c' : '#9a9a9a';
  rr(ctx, 1048, 560, 216, 38, 8);
  ctx.fill();
  text(ctx, 'Sell Harvest', 1156, 580, 15, '#fff', 'center', 'bold');
  // Garden level.
  const level = 1 + Math.floor(game.harvests / 10);
  const intoLevel = game.harvests % 10;
  text(ctx, `Garden Level ${level}`, 1156, 622, 14, '#2f5d3a', 'center', 'bold');
  ctx.fillStyle = '#d8d8d8';
  rr(ctx, 1048, 634, 216, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#f2b134';
  rr(ctx, 1048, 634, 216 * (intoLevel / 10), 10, 5);
  ctx.fill();
  text(ctx, `${intoLevel}/10 harvests to next level`, 1156, 660, 11, '#6a7a5a', 'center');
  text(ctx, 'Deliver orders & sell harvests to grow rich!', 1156, 688, 11, '#6a7a5a', 'center');
}

function drawToolbar(ctx, game, view) {
  ctx.fillStyle = 'rgba(47,93,58,0.92)';
  rr(ctx, 224, 664, 808, 48, 10);
  ctx.fill();
  let x = 240;
  for (const tool of TOOLS) {
    const active = game.tool === tool.id;
    ctx.fillStyle = active ? '#f2b134' : 'rgba(255,255,255,0.15)';
    rr(ctx, x, 672, 130, 32, 8);
    ctx.fill();
    text(ctx, `[${tool.key}] ${tool.name}`, x + 65, 689, 12, active ? '#3a2a12' : '#fdf3d0', 'center', 'bold');
    x += 136;
  }
  const tool = TOOLS.find((t) => t.id === game.tool);
  text(ctx, tool.hint, 800, 689, 11, '#cfe8b8');
  // Water gauge.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  rr(ctx, 224, 540, 624, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#5aa9e6';
  rr(ctx, 224, 540, 624 * (game.can / CAN_CAPACITY), 14, 7);
  ctx.fill();
}

function drawTitle(ctx, game, t) {
  ctx.fillStyle = 'rgba(30,50,30,0.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // A little garden vignette behind the title.
  for (let i = 0; i < 8; i += 1) {
    const crop = CROPS[i % CROPS.length];
    ctx.save();
    ctx.translate(180 + i * 130, 560);
    drawCrop(ctx, crop, 3, t + i, false);
    ctx.restore();
  }
  text(ctx, 'Willowmere Garden', 640, 200, 64, '#fdf3d0', 'center', 'bold');
  text(ctx, 'Four seasons of planting, watering and harvesting', 640, 260, 22, '#cfe8b8', 'center');
  text(ctx, 'Plant seeds · Water the beds · Harvest ripe crops · Fill village orders', 640, 300, 17, '#fdf3d0', 'center');
  ctx.fillStyle = '#f2b134';
  rr(ctx, 520, 340, 240, 52, 12);
  ctx.fill();
  text(ctx, 'Click to start', 640, 367, 20, '#3a2a12', 'center', 'bold');
  text(ctx, 'Mouse: work the plots · 1-4: tools · Space: end day · M: sound', 640, 430, 15, '#cfe8b8', 'center');
  const best = game.best ?? 0;
  if (best > 0) text(ctx, `Best garden: ◉${best} earned`, 640, 462, 15, '#ffd94d', 'center');
}

function drawSummary(ctx, game) {
  ctx.fillStyle = 'rgba(30,50,30,0.6)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = '#fdf8e8';
  rr(ctx, 390, 150, 500, 380, 16);
  ctx.fill();
  text(ctx, `Day ${game.day - 1} is done — ${SEASONS[seasonOf(game.day - 1)]}, Day ${dayInSeason(game.day - 1)}`, 640, 190, 18, '#2f5d3a', 'center', 'bold');
  const lines = game.dayLog.length > 0 ? game.dayLog : ['A quiet day in the garden.'];
  lines.forEach((line, i) => {
    text(ctx, '• ' + line, 420, 230 + i * 26, 14, '#3a4a3a');
  });
  text(ctx, `Tomorrow: ${WEATHER[game.weather].icon} ${WEATHER[game.weather].label}`, 640, 230 + lines.length * 26 + 10, 15, '#2f5d3a', 'center', 'bold');
  text(ctx, `Coins: ◉${game.coins}   Stars: ★${game.stars}   Harvested: ${game.harvests}`, 640, 440, 15, '#3a4a3a', 'center');
  ctx.fillStyle = '#5da83c';
  rr(ctx, 520, 470, 240, 44, 10);
  ctx.fill();
  text(ctx, `Start Day ${game.day} →`, 640, 493, 17, '#fff', 'center', 'bold');
}

function drawYearSummary(ctx, game) {
  const s = game.yearSummary;
  ctx.fillStyle = 'rgba(30,50,30,0.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = '#fdf8e8';
  rr(ctx, 390, 170, 500, 340, 16);
  ctx.fill();
  text(ctx, 'The Year in the Garden', 640, 210, 26, '#2f5d3a', 'center', 'bold');
  text(ctx, `Coins on hand: ◉${s.coins}`, 640, 270, 18, '#3a4a3a', 'center');
  text(ctx, `Earned all year: ◉${s.earned}`, 640, 305, 18, '#3a4a3a', 'center');
  text(ctx, `Crops harvested: ${s.harvests}   ·   Stars: ★${s.stars}`, 640, 340, 18, '#3a4a3a', 'center');
  ctx.fillStyle = '#5da83c';
  rr(ctx, 520, 390, 240, 44, 10);
  ctx.fill();
  text(ctx, 'Start Year 2 →', 640, 413, 17, '#fff', 'center', 'bold');
}
