// Willowmere Garden — configuration: crops, seasons, weather, quests, tuning.
// Every number the game uses lives here, so balancing is one file.
export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;
export const STEP = 1 / 60;
export const SAVE_KEY = 'willowmere-garden-save-v1';
export const BEST_KEY = 'willowmere-garden-best-v1';

/** Garden geometry: 4 beds of 6 plots. */
export const BEDS = 4;
export const PLOTS_PER_BED = 6;
export const PLOT_W = 96;
export const PLOT_H = 82;

/** One in-game year: four seasons of ten days. */
export const DAYS_PER_SEASON = 10;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_COLORS = ['#7ec850', '#f2b134', '#d97b29', '#7fb3d5'];
export const SEASON_BG = ['#e8f5d8', '#fdf3d0', '#fbeed3', '#e4eef7'];

/** A crop: id, display name, days to mature, seed cost, sell price, best seasons, hardiness. */
export const CROPS = [
  { id: 'lettuce',    name: 'Lettuce',    days: 2, cost: 3,  sell: 8,  seasons: [0],       hardy: false, color: '#5da83c', fruit: '#8fd35a', shape: 'leafy' },
  { id: 'radish',     name: 'Radish',     days: 3, cost: 4,  sell: 10, seasons: [0],       hardy: false, color: '#c94f6d', fruit: '#e56b8c', shape: 'root' },
  { id: 'kale',       name: 'Kale',       days: 3, cost: 5,  sell: 14, seasons: [2, 3],    hardy: true,  color: '#2f7d4f', fruit: '#4da96b', shape: 'leafy' },
  { id: 'carrot',     name: 'Carrot',     days: 4, cost: 5,  sell: 13, seasons: [0, 2],    hardy: false, color: '#e07b28', fruit: '#f08c3a', shape: 'root' },
  { id: 'strawberry', name: 'Strawberry', days: 4, cost: 8,  sell: 20, seasons: [0, 1],    hardy: false, color: '#d93a4b', fruit: '#ff5a6e', shape: 'berry' },
  { id: 'potato',     name: 'Potato',     days: 4, cost: 6,  sell: 15, seasons: [2, 3],    hardy: true,  color: '#b98a4a', fruit: '#d9b380', shape: 'root' },
  { id: 'tomato',     name: 'Tomato',     days: 5, cost: 8,  sell: 22, seasons: [1],       hardy: false, color: '#d9382b', fruit: '#ff4d3d', shape: 'vine' },
  { id: 'sunflower',  name: 'Sunflower',  days: 5, cost: 7,  sell: 18, seasons: [1],       hardy: false, color: '#f2b134', fruit: '#ffd94d', shape: 'tall' },
  { id: 'corn',       name: 'Corn',       days: 6, cost: 10, sell: 28, seasons: [1],       hardy: false, color: '#e8c832', fruit: '#ffe066', shape: 'tall' },
  { id: 'eggplant',   name: 'Eggplant',   days: 6, cost: 10, sell: 26, seasons: [1, 2],    hardy: false, color: '#6b3fa0', fruit: '#8b5cf6', shape: 'vine' },
  { id: 'pumpkin',    name: 'Pumpkin',    days: 7, cost: 12, sell: 34, seasons: [2],       hardy: false, color: '#e07b28', fruit: '#ff8c2b', shape: 'vine' },
  { id: 'blueberry',  name: 'Blueberry',  days: 8, cost: 14, sell: 40, seasons: [1, 2],    hardy: false, color: '#3b4a8c', fruit: '#5b6ee1', shape: 'bush' },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

/** Tools: 1 trowel plants, 2 watering can waters, 3 hand harvests, 4 net clears pests. */
export const TOOLS = [
  { id: 'trowel', name: 'Trowel', key: '1', hint: 'Plant seeds · clear weeds' },
  { id: 'can',    name: 'Watering Can', key: '2', hint: 'Water a plot (refill at the pond)' },
  { id: 'hand',   name: 'Hand', key: '3', hint: 'Harvest ripe crops' },
  { id: 'net',    name: 'Bug Net', key: '4', hint: 'Catch aphids off a crop' },
];

export const CAN_CAPACITY = 100;
export const CAN_PER_WATER = 25;
export const START_COINS = 40;
export const START_SEEDS = { lettuce: 4, radish: 3, carrot: 2, kale: 2 };

/** Weather for a day: how it changes the garden overnight. */
export const WEATHER = {
  sunny:    { label: 'Sunny',    icon: '☀', water: 0,  dry: 25 },
  cloudy:   { label: 'Cloudy',   icon: '☁', water: 0,  dry: 15 },
  rain:     { label: 'Rain',     icon: '☂', water: 100, dry: 0 },
  heatwave: { label: 'Heatwave', icon: '♨', water: 0,  dry: 55 },
  snow:     { label: 'Snow',     icon: '❄', water: 20, dry: 5 },
  frost:    { label: 'Frost',    icon: '✳', water: 0,  dry: 10 },
};

/** Villagers who post orders on the quest board. */
export const VILLAGERS = [
  { name: 'Mabel',  color: '#c96ba0' },
  { name: 'Old Tom', color: '#7a6a53' },
  { name: 'Pip',    color: '#4a90d9' },
  { name: 'Rosie',  color: '#d94f4f' },
  { name: 'Bramble', color: '#5a7d3c' },
];

/** Growth stages shown on screen: 0 sprout, 1 seedling, 2 growing, 3 ripe. */
export function stageOf(progress) {
  if (progress >= 1) return 3;
  if (progress >= 0.66) return 2;
  if (progress >= 0.33) return 1;
  return 0;
}

export function seasonOf(day) {
  return Math.floor(((day - 1) % 40) / DAYS_PER_SEASON);
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function yearOf(day) {
  return Math.floor((day - 1) / 40) + 1;
}
