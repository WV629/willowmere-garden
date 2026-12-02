// Willowmere Garden — mouse and keyboard input: clicks on plots, shop packets, quest
// deliveries, the pond, and the toolbar; keys 1-4 pick tools, Space ends the day.
import { TOOLS, CROP_BY_ID } from './config.js';
import { plotAt, plantAt, waterAt, harvestAt, tendAt, buySeed, sellBasket, deliverQuest, refillCan } from './state.js';
import { plotRect } from './render.js';

export const ACTION_CONFIRM = 'confirm';

export function createInput(canvas, game, hooks) {
  const input = {
    mouse: { x: -100, y: -100 },
    hoverPlot: -1,
  };

  function canvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  function inRect(p, x, y, w, h) {
    return p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h;
  }

  function shopPacketAt(p) {
    if (p.x < 16 || p.x > 208) return null;
    const index = Math.floor((p.y - 118) / 48);
    if (index < 0 || index >= 12 || p.y < 118) return null;
    return Object.keys(CROP_BY_ID)[index] ?? null;
  }

  function questAt(p) {
    if (p.x < 1048 || p.x > 1264) return null;
    const index = Math.floor((p.y - 186) / 62);
    if (index < 0 || index >= game.quests.length || p.y < 186) return null;
    return game.quests[index];
  }

  function click(p) {
    if (hooks.screen === 'title') {
      hooks.start();
      return;
    }
    if (hooks.screen === 'summary') {
      if (inRect(p, 520, 470, 240, 44)) hooks.closeSummary();
      return;
    }
    if (hooks.screen === 'year') {
      if (inRect(p, 520, 390, 240, 44)) hooks.newYear();
      return;
    }
    // End Day button.
    if (inRect(p, 1150, 10, 116, 34)) {
      hooks.endDay();
      return;
    }
    // Pond: refill the can.
    if (inRect(p, 868, 118, 156, 120)) {
      const note = refillCan(game);
      if (note) hooks.note(note);
      hooks.sound('water');
      return;
    }
    // Seed shop: buy one packet and select it.
    const packet = shopPacketAt(p);
    if (packet) {
      const note = buySeed(game, packet);
      if (note) hooks.note(note);
      else hooks.sound('coin');
      return;
    }
    // Quest board: deliver a ready order.
    const quest = questAt(p);
    if (quest && !quest.done) {
      const note = deliverQuest(game, quest);
      if (note) {
        hooks.note(note);
        if (note.includes('delighted')) hooks.sound('quest');
      }
      return;
    }
    // Sell harvest button.
    if (inRect(p, 1048, 560, 216, 38)) {
      const note = sellBasket(game);
      hooks.note(note);
      if (note.startsWith('Sold')) hooks.sound('coin');
      return;
    }
    // Toolbar tools.
    for (let i = 0; i < TOOLS.length; i += 1) {
      if (inRect(p, 240 + i * 136, 672, 130, 32)) {
        game.tool = TOOLS[i].id;
        hooks.sound('click');
        return;
      }
    }
    // A garden plot.
    const i = plotAt(p.x, p.y);
    if (i >= 0) {
      const plot = game.plots[i];
      let note = null;
      if (game.tool === 'can') {
        note = waterAt(game, i);
        if (!note) hooks.sound('water');
      } else if (game.tool === 'hand') {
        note = harvestAt(game, i);
        if (note) hooks.sound('harvest');
      } else if (game.tool === 'net') {
        note = tendAt(game, i);
        if (note) hooks.sound('click');
      } else {
        // Trowel: clear trouble first, else plant the selected seed.
        if (plot.weed || plot.withered || plot.aphids) {
          note = tendAt(game, i);
          if (note) hooks.sound('click');
        } else if (!plot.crop) {
          note = plantAt(game, i, game.selectedSeed);
          if (!note) hooks.sound('plant');
        } else {
          note = 'Already growing here — water it or wait.';
        }
      }
      if (note) hooks.note(note);
    }
  }

  canvas.addEventListener('mousemove', (event) => {
    input.mouse = canvasPos(event);
    input.hoverPlot = plotAt(input.mouse.x, input.mouse.y);
  });
  canvas.addEventListener('mouseleave', () => {
    input.mouse = { x: -100, y: -100 };
    input.hoverPlot = -1;
  });
  canvas.addEventListener('click', (event) => click(canvasPos(event)));

  window.addEventListener('keydown', (event) => {
    if (event.key === ' ') {
      event.preventDefault();
      if (hooks.screen === 'play') hooks.endDay();
    }
    const tool = TOOLS.find((t) => t.key === event.key);
    if (tool) game.tool = tool.id;
    if (event.key === 'm' || event.key === 'M') hooks.toggleMute();
  });

  return input;
}
