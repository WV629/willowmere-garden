// Screenshot scenes for ?shot=cover|spring|autumn|winter. Each one stages a real,
// playable garden state — the same code path as a player reaching that day — then
// paints it, so every screenshot is a genuine render of the game, not a mock-up.
import { CROP_BY_ID } from './config.js';
import { createGame } from './state.js';
import { createRandom } from './random.js';

function setPlot(game, i, crop, progress, moisture = 80, extra = {}) {
  const plot = game.plots[i];
  plot.crop = crop;
  plot.progress = progress;
  plot.moisture = moisture;
  plot.weed = false;
  plot.aphids = false;
  plot.withered = false;
  Object.assign(plot, extra);
}

function setBasket(game, entries) {
  game.basket = {};
  for (const [id, n] of Object.entries(entries)) game.basket[id] = n;
}

function setSeeds(game, entries) {
  game.seeds = {};
  for (const [id, n] of Object.entries(entries)) game.seeds[id] = n;
}

/** Summer, mid-season: beds full at every growth stage, can in hand over a thirsty bed. */
function stageCover(game) {
  game.day = 14;
  game.weather = 'sunny';
  game.tomorrow = 'rain';
  game.coins = 128;
  game.stars = 3;
  game.harvests = 23;
  game.earned = 210;
  game.planted = 31;
  game.watered = 40;
  game.can = 75;
  game.tool = 'can';
  game.selectedSeed = 'tomato';
  setSeeds(game, { lettuce: 3, radish: 2, carrot: 4, strawberry: 5, tomato: 6, corn: 3, sunflower: 4, pumpkin: 2, eggplant: 3, blueberry: 2, potato: 3, kale: 2 });
  setBasket(game, { tomato: 4, strawberry: 3, carrot: 5, lettuce: 2 });
  const layout = [
    ['lettuce', 1], ['radish', 1], ['strawberry', 1], ['tomato', 0.8], ['corn', 0.6], ['sunflower', 0.9],
    ['carrot', 0.5], ['tomato', 1], ['corn', 1], ['sunflower', 1], ['eggplant', 0.7], ['blueberry', 0.45],
    ['lettuce', 0.3], ['strawberry', 0.6], ['tomato', 0.9], ['pumpkin', 0.55], ['corn', 0.75], ['eggplant', 1],
    ['kale', 0.4], ['potato', 0.6], ['carrot', 1], ['pumpkin', 0.8], ['blueberry', 0.85], ['sunflower', 0.35],
  ];
  layout.forEach(([crop, progress], i) => setPlot(game, i, crop, progress, 55 + ((i * 37) % 40)));
  // One bed is thirsty — the can is watering it right now.
  game.plots[3].moisture = 15;
  game.plots[4].moisture = 20;
  game.quests[0] = { id: 'q14-0', villager: 'Mabel', color: '#c96ba0', crop: 'tomato', amount: 4, reward: 95, stars: 1, done: false };
  game.quests[1] = { id: 'q14-1', villager: 'Old Tom', color: '#7a6a53', crop: 'carrot', amount: 5, reward: 80, stars: 1, done: false };
  game.quests[2] = { id: 'q14-2', villager: 'Pip', color: '#4a90d9', crop: 'strawberry', amount: 3, reward: 75, stars: 1, done: false };
  game.dayLog = ['Rain watered every bed.', '3 crops ripened overnight.', 'Aphids on the Tomato! Catch them with the net.'];
  game.message = '';
  game.messageTimer = 0;
  // Water droplets over the thirsty tomato bed.
  const rng = createRandom(42);
  for (let i = 0; i < 10; i += 1) {
    game.particles.push({
      x: 380 + rng() * 60, y: 130 + rng() * 30,
      vx: 0, vy: 0, life: 1, t: 0.2, color: '#5aa9e6', size: 2 + rng() * 2,
    });
  }
  return { mouse: { x: 410, y: 150 } };
}

/** Spring rain: fresh sprouts and seedlings, the trowel out, shop stocked. */
function stageSpring(game) {
  game.day = 4;
  game.weather = 'rain';
  game.tomorrow = 'sunny';
  game.coins = 52;
  game.stars = 0;
  game.harvests = 2;
  game.earned = 16;
  game.planted = 9;
  game.watered = 12;
  game.can = 100;
  game.tool = 'trowel';
  game.selectedSeed = 'carrot';
  setSeeds(game, { lettuce: 6, radish: 5, carrot: 4, strawberry: 2, tomato: 0, corn: 0, sunflower: 0, pumpkin: 0, eggplant: 0, blueberry: 0, potato: 2, kale: 3 });
  setBasket(game, { lettuce: 2 });
  const layout = [
    ['lettuce', 0.55], ['radish', 0.3], ['carrot', 0.15], ['strawberry', 0.2], [null, 0], [null, 0],
    ['lettuce', 0.8], ['radish', 0.5], ['carrot', 0.35], [null, 0], [null, 0], [null, 0],
    ['kale', 0.25], ['potato', 0.2], [null, 0], [null, 0], [null, 0], [null, 0],
    [null, 0], [null, 0], [null, 0], [null, 0], [null, 0], [null, 0],
  ];
  layout.forEach(([crop, progress], i) => {
    if (crop) setPlot(game, i, crop, progress, 95);
    else {
      game.plots[i].crop = null;
      game.plots[i].progress = 0;
      game.plots[i].moisture = 90;
    }
  });
  game.plots[7].weed = true;
  game.quests[0] = { id: 'q4-0', villager: 'Rosie', color: '#d94f4f', crop: 'lettuce', amount: 4, reward: 47, stars: 1, done: false };
  game.quests[1] = { id: 'q4-1', villager: 'Bramble', color: '#5a7d3c', crop: 'radish', amount: 3, reward: 45, stars: 1, done: false };
  game.quests[2] = { id: 'q4-2', villager: 'Mabel', color: '#c96ba0', crop: 'carrot', amount: 4, reward: 67, stars: 1, done: false };
  game.dayLog = ['Rain watered every bed.', 'Spring rain — perfect planting weather!'];
  return { mouse: { x: 500, y: 260 } };
}

/** Autumn harvest: pumpkins and tomatoes ripe, basket full, an order delivered. */
function stageAutumn(game) {
  game.day = 26;
  game.weather = 'sunny';
  game.tomorrow = 'cloudy';
  game.coins = 246;
  game.stars = 6;
  game.harvests = 41;
  game.earned = 430;
  game.planted = 48;
  game.watered = 52;
  game.can = 50;
  game.tool = 'hand';
  game.selectedSeed = 'pumpkin';
  setSeeds(game, { lettuce: 1, radish: 2, carrot: 3, strawberry: 1, tomato: 2, corn: 1, sunflower: 0, pumpkin: 5, eggplant: 2, blueberry: 3, potato: 4, kale: 3 });
  setBasket(game, { pumpkin: 3, tomato: 5, eggplant: 2, blueberry: 4, potato: 3 });
  const layout = [
    ['pumpkin', 1], ['pumpkin', 0.9], ['tomato', 1], ['eggplant', 1], ['blueberry', 1], ['corn', 0.8],
    ['pumpkin', 0.75], ['tomato', 1], ['carrot', 1], ['potato', 0.9], ['kale', 1], ['blueberry', 0.7],
    ['eggplant', 0.85], ['pumpkin', 1], ['tomato', 0.6], ['carrot', 0.5], ['potato', 1], ['kale', 0.8],
    ['blueberry', 1], ['pumpkin', 0.65], ['eggplant', 0.5], ['kale', 0.6], ['potato', 0.7], ['carrot', 0.9],
  ];
  layout.forEach(([crop, progress], i) => setPlot(game, i, crop, progress, 60 + ((i * 29) % 35)));
  game.quests[0] = { id: 'q26-0', villager: 'Mabel', color: '#c96ba0', crop: 'pumpkin', amount: 3, reward: 117, stars: 1, done: true };
  game.quests[1] = { id: 'q26-1', villager: 'Old Tom', color: '#7a6a53', crop: 'blueberry', amount: 4, reward: 175, stars: 1, done: false };
  game.quests[2] = { id: 'q26-2', villager: 'Pip', color: '#4a90d9', crop: 'tomato', amount: 5, reward: 125, stars: 1, done: false };
  game.dayLog = ['Mabel is delighted! +117 coins, +1★', '5 crops ripened overnight.', 'Autumn sun — pumpkins love it.'];
  return { mouse: { x: 300, y: 160 } };
}

/** Winter: snow over hardy kale and potatoes, frost-bitten tomato withered, pond still. */
function stageWinter(game) {
  game.day = 35;
  game.weather = 'snow';
  game.tomorrow = 'frost';
  game.coins = 310;
  game.stars = 8;
  game.harvests = 52;
  game.earned = 560;
  game.planted = 60;
  game.watered = 64;
  game.can = 100;
  game.tool = 'can';
  game.selectedSeed = 'kale';
  setSeeds(game, { lettuce: 0, radish: 1, carrot: 2, strawberry: 0, tomato: 0, corn: 0, sunflower: 0, pumpkin: 1, eggplant: 0, blueberry: 1, potato: 5, kale: 6 });
  setBasket(game, { kale: 3, potato: 4 });
  const layout = [
    ['kale', 1], ['kale', 0.7], ['potato', 0.9], ['potato', 0.6], ['kale', 0.4], ['potato', 1],
    ['kale', 0.85], ['potato', 0.5], ['kale', 1], ['potato', 0.75], ['kale', 0.55], ['potato', 0.3],
    ['tomato', 0.6], ['kale', 0.9], ['potato', 1], ['kale', 0.65], ['potato', 0.45], ['kale', 0.8],
    ['potato', 0.85], ['kale', 0.5], ['potato', 0.95], ['kale', 0.75], ['potato', 0.6], ['kale', 1],
  ];
  layout.forEach(([crop, progress], i) => setPlot(game, i, crop, progress, 45 + ((i * 23) % 30)));
  game.plots[12].withered = true;
  game.plots[12].crop = 'tomato';
  game.plots[12].progress = 0.6;
  game.quests[0] = { id: 'q35-0', villager: 'Rosie', color: '#d94f4f', crop: 'kale', amount: 4, reward: 71, stars: 1, done: false };
  game.quests[1] = { id: 'q35-1', villager: 'Bramble', color: '#5a7d3c', crop: 'potato', amount: 5, reward: 90, stars: 1, done: false };
  game.quests[2] = { id: 'q35-2', villager: 'Old Tom', color: '#7a6a53', crop: 'kale', amount: 3, reward: 57, stars: 1, done: false };
  game.dayLog = ['Snow kept the soil damp.', 'Frost withered 1 tender crop!', 'Only hardy crops survive winter.'];
  const rng = createRandom(7);
  for (let i = 0; i < 24; i += 1) {
    game.particles.push({
      x: 230 + rng() * 800, y: 70 + rng() * 580,
      vx: 0, vy: 0, life: 1, t: 0.1, color: '#ffffff', size: 2 + rng() * 2,
    });
  }
  return { mouse: { x: 700, y: 300 } };
}

export function stageShot(name, seed) {
  const game = createGame(seed);
  if (name === 'spring') return { game, ...stageSpring(game) };
  if (name === 'autumn') return { game, ...stageAutumn(game) };
  if (name === 'winter') return { game, ...stageWinter(game) };
  return { game, ...stageCover(game) };
}

export { CROP_BY_ID };
