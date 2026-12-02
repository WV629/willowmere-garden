// Willowmere Garden — game state: plots, days, weather, quests, shop, save/load.
// A plot holds one crop (or nothing), its growth progress, soil moisture, and troubles
// (weeds on empty plots, aphids on crops, withered crops after a frost).
import {
  BEDS, PLOTS_PER_BED, CAN_CAPACITY, CAN_PER_WATER, CROPS, CROP_BY_ID,
  START_COINS, START_SEEDS, VILLAGERS, WEATHER, seasonOf, dayInSeason,
} from './config.js';
import { createRandom, pick, chance } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_DAY_DONE = 1;

function emptyPlot() {
  return { crop: null, progress: 0, moisture: 40, weed: false, aphids: false, withered: false, boosted: false };
}

export function newQuests(rng, day) {
  const quests = [];
  const villagers = [...VILLAGERS];
  for (let i = 0; i < 3; i += 1) {
    const villager = villagers.splice(Math.floor(rng() * villagers.length), 1)[0];
    const crop = pick(rng, CROPS);
    const amount = 2 + Math.floor(rng() * 4);
    quests.push({
      id: `q${day}-${i}`,
      villager: villager.name,
      color: villager.color,
      crop: crop.id,
      amount,
      reward: crop.sell * amount + 15 + Math.floor(rng() * 20),
      stars: 1,
      done: false,
    });
  }
  return quests;
}

export function rollWeather(rng, season) {
  const roll = rng();
  if (season === 3) {
    if (roll < 0.35) return 'snow';
    if (roll < 0.5) return 'frost';
    if (roll < 0.75) return 'cloudy';
    return 'sunny';
  }
  if (season === 1) {
    if (roll < 0.08) return 'heatwave';
    if (roll < 0.28) return 'rain';
    if (roll < 0.5) return 'cloudy';
    return 'sunny';
  }
  if (roll < 0.22) return 'rain';
  if (roll < 0.48) return 'cloudy';
  return 'sunny';
}

export function createGame(seed) {
  const rng = createRandom(seed);
  const plots = [];
  for (let b = 0; b < BEDS; b += 1) {
    for (let p = 0; p < PLOTS_PER_BED; p += 1) plots.push(emptyPlot());
  }
  const game = {
    seed,
    day: 1,
    coins: START_COINS,
    earned: 0,
    stars: 0,
    harvests: 0,
    planted: 0,
    watered: 0,
    can: CAN_CAPACITY,
    tool: 'trowel',
    selectedSeed: 'lettuce',
    seeds: { ...START_SEEDS },
    basket: {},
    plots,
    quests: newQuests(rng, 1),
    weather: 'sunny',
    tomorrow: 'sunny',
    message: 'Welcome to Willowmere! Plant a seed to begin.',
    messageTimer: 0,
    particles: [],
    bee: { x: 640, y: 300, tx: 640, ty: 300, t: 0 },
    dayLog: [],
    muted: false,
    over: false,
    yearSummary: null,
  };
  game.weather = rollWeather(rng, seasonOf(1));
  game.tomorrow = rollWeather(rng, seasonOf(2));
  // A couple of starter plots so the first frame is already a garden.
  plantAt(game, 0, 'lettuce', true);
  plantAt(game, 1, 'radish', true);
  game.plots[0].progress = 0.7;
  game.plots[1].progress = 0.4;
  game.plots[0].moisture = 80;
  game.plots[1].moisture = 70;
  return game;
}

/** Plant a seed in plot i. Silent when free (starter plots). Returns a note or null. */
export function plantAt(game, i, cropId, free = false) {
  const plot = game.plots[i];
  const crop = CROP_BY_ID[cropId];
  if (!crop || plot.crop || plot.withered) return null;
  if (plot.weed) return 'Clear the weeds first (trowel).';
  if (!free) {
    if ((game.seeds[cropId] ?? 0) <= 0) return `No ${crop.name} seeds — buy some in the shop.`;
    game.seeds[cropId] -= 1;
  }
  plot.crop = cropId;
  plot.progress = 0;
  plot.moisture = Math.max(plot.moisture, 30);
  plot.aphids = false;
  game.planted += 1;
  return null;
}

export function waterAt(game, i) {
  const plot = game.plots[i];
  if (game.can < CAN_PER_WATER) return 'The can is empty — refill at the pond.';
  if (plot.moisture >= 95) return 'That soil is already soaked.';
  game.can -= CAN_PER_WATER;
  plot.moisture = Math.min(100, plot.moisture + 60);
  game.watered += 1;
  burst(game, plotCenter(i).x, plotCenter(i).y - 10, 8, '#5aa9e6');
  return null;
}

export function harvestAt(game, i) {
  const plot = game.plots[i];
  if (!plot.crop || plot.progress < 1) return null;
  const crop = CROP_BY_ID[plot.crop];
  game.basket[plot.crop] = (game.basket[plot.crop] ?? 0) + 1;
  game.harvests += 1;
  burst(game, plotCenter(i).x, plotCenter(i).y - 20, 10, crop.fruit);
  plot.crop = null;
  plot.progress = 0;
  plot.moisture = 45;
  return `${crop.name} harvested!`;
}

/** Clear weeds / withered plants, or catch aphids. Returns a note or null. */
export function tendAt(game, i) {
  const plot = game.plots[i];
  if (plot.weed) {
    plot.weed = false;
    return 'Weeds cleared.';
  }
  if (plot.withered) {
    plot.crop = null;
    plot.withered = false;
    plot.progress = 0;
    return 'Withered plant cleared.';
  }
  if (plot.aphids) {
    plot.aphids = false;
    burst(game, plotCenter(i).x, plotCenter(i).y - 20, 6, '#ffb703');
    return 'Aphids caught! The crop can grow again.';
  }
  return null;
}

export function buySeed(game, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (game.coins < crop.cost) return `Need ${crop.cost} coins for ${crop.name} seeds.`;
  game.coins -= crop.cost;
  game.seeds[cropId] = (game.seeds[cropId] ?? 0) + 1;
  game.selectedSeed = cropId;
  return null;
}

export function sellBasket(game) {
  let total = 0;
  let count = 0;
  for (const [id, n] of Object.entries(game.basket)) {
    total += CROP_BY_ID[id].sell * n;
    count += n;
  }
  if (count === 0) return 'The harvest basket is empty.';
  game.basket = {};
  game.coins += total;
  game.earned += total;
  return `Sold ${count} crops for ${total} coins!`;
}

export function deliverQuest(game, quest) {
  if (quest.done) return null;
  if ((game.basket[quest.crop] ?? 0) < quest.amount) {
    return `Need ${quest.amount}× ${CROP_BY_ID[quest.crop].name} in the basket.`;
  }
  game.basket[quest.crop] -= quest.amount;
  if (game.basket[quest.crop] === 0) delete game.basket[quest.crop];
  game.coins += quest.reward;
  game.earned += quest.reward;
  game.stars += quest.stars;
  quest.done = true;
  return `${quest.villager} is delighted! +${quest.reward} coins, +${quest.stars}★`;
}

export function refillCan(game) {
  if (game.can >= CAN_CAPACITY) return 'The can is already full.';
  game.can = CAN_CAPACITY;
  burst(game, 1000, 620, 8, '#5aa9e6');
  return 'Can refilled at the pond.';
}

/** Plot i's centre in garden coordinates (set by render's layout; mirrored here). */
export function plotCenter(i) {
  const col = i % PLOTS_PER_BED;
  const row = Math.floor(i / PLOTS_PER_BED);
  return { x: 232 + col * 104 + 48, y: 118 + row * 92 + 41 };
}

export function plotAt(x, y) {
  for (let i = 0; i < BEDS * PLOTS_PER_BED; i += 1) {
    const c = plotCenter(i);
    if (Math.abs(x - c.x) <= 48 && Math.abs(y - c.y) <= 41) return i;
  }
  return -1;
}

function burst(game, x, y, n, color) {
  for (let i = 0; i < n; i += 1) {
    game.particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 120,
      vy: -40 - Math.random() * 80,
      life: 0.6 + Math.random() * 0.3,
      t: 0,
      color,
      size: 2 + Math.random() * 3,
    });
  }
}

/** Sunflowers draw a bee; it boosts the growth of neighbouring plots. */
export function sunflowerBoost(game, i) {
  const col = i % PLOTS_PER_BED;
  const row = Math.floor(i / PLOTS_PER_BED);
  for (let di = -1; di <= 1; di += 1) {
    for (let dj = -1; dj <= 1; dj += 1) {
      const c = col + di;
      const r = row + dj;
      if (c < 0 || c >= PLOTS_PER_BED || r < 0 || r >= BEDS) continue;
      const plot = game.plots[r * PLOTS_PER_BED + c];
      if (plot.crop === 'sunflower' && plot.progress >= 0.5) return true;
    }
  }
  return false;
}

/** Advance one day: grow crops, dry soil, roll pests/weeds, set tomorrow's weather. */
export function endDay(game) {
  const rng = createRandom(game.seed * 1000 + game.day * 77 + 13);
  const season = seasonOf(game.day);
  const weather = WEATHER[game.weather];
  const log = [];
  let grown = 0;
  let withered = 0;
  for (let i = 0; i < game.plots.length; i += 1) {
    const plot = game.plots[i];
    plot.moisture = Math.max(0, Math.min(100, plot.moisture + weather.water - weather.dry));
    if (!plot.crop) {
      if (!plot.weed && chance(rng, 0.08)) {
        plot.weed = true;
        log.push('Weeds sprouted in an empty bed.');
      }
      continue;
    }
    const crop = CROP_BY_ID[plot.crop];
    if (plot.withered) continue;
    if (game.weather === 'frost' && !crop.hardy) {
      plot.withered = true;
      withered += 1;
      continue;
    }
    if (plot.aphids) continue;
    const inSeason = crop.seasons.includes(season);
    const rate = (inSeason ? 1 : 0.5) * (sunflowerBoost(game, i) ? 1.25 : 1);
    if (plot.moisture > 0) {
      plot.progress = Math.min(1, plot.progress + rate / crop.days);
      if (plot.progress >= 1) grown += 1;
    }
    if (!plot.aphids && chance(rng, 0.06)) {
      plot.aphids = true;
      log.push(`Aphids on the ${crop.name}! Catch them with the net.`);
    }
  }
  if (grown > 0) log.push(`${grown} crop${grown > 1 ? 's' : ''} ripened overnight.`);
  if (withered > 0) log.push(`Frost withered ${withered} tender crop${withered > 1 ? 's' : ''}!`);
  if (game.weather === 'rain') log.push('Rain watered every bed.');
  if (game.weather === 'heatwave') log.push('The heatwave dried the soil fast.');
  game.day += 1;
  game.weather = game.tomorrow;
  game.tomorrow = rollWeather(rng, seasonOf(game.day + 1));
  game.can = CAN_CAPACITY;
  if (dayInSeason(game.day) === 1) {
    game.quests = newQuests(rng, game.day);
    log.push(`A new season begins — ${['Spring', 'Summer', 'Autumn', 'Winter'][seasonOf(game.day)]}! Fresh orders on the board.`);
  }
  if (game.day > 40 && !game.over) {
    game.over = true;
    game.yearSummary = {
      year: 1,
      coins: game.coins,
      earned: game.earned,
      harvests: game.harvests,
      stars: game.stars,
    };
    log.push('The year is over — what a garden!');
  }
  game.dayLog = log;
  return EVENT_DAY_DONE;
}

export function startNewYear(game) {
  game.day = 1;
  game.over = false;
  game.yearSummary = null;
  game.plots = [];
  for (let b = 0; b < BEDS; b += 1) {
    for (let p = 0; p < PLOTS_PER_BED; p += 1) game.plots.push(emptyPlot());
  }
  const rng = createRandom(game.seed + 999);
  game.quests = newQuests(rng, 1);
  game.weather = rollWeather(rng, 0);
  game.tomorrow = rollWeather(rng, 0);
  game.message = 'Year 2! The soil remembers your care — keep growing.';
  game.dayLog = ['A fresh year, a fresh garden.'];
}

export function saveGame(game) {
  try {
    const { particles, bee, ...rest } = game;
    window.localStorage.setItem('willowmere-garden-save-v1', JSON.stringify(rest));
  } catch {
    // Storage off: the garden lasts this visit only.
  }
}

export function loadGame() {
  try {
    const raw = window.localStorage.getItem('willowmere-garden-save-v1');
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.plots)) return null;
    data.particles = [];
    data.bee = { x: 640, y: 300, tx: 640, ty: 300, t: 0 };
    return data;
  } catch {
    return null;
  }
}
