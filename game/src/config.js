// Voidlight Expedition — tuning, world content and upgrade catalogue.
// Every number the game balances on lives here, so a balance pass touches
// one file. All names are original to this game.

export const VIEW = { width: 1280, height: 720 };
export const SECTOR = { width: 6400, height: 4200 };

// Physics: thrust is an acceleration, drag bleeds speed so the ship drifts
// instead of stopping dead. Fuel burns only while thrusting or boosting.
export const SHIP_TUNING = {
  thrust: 260, // px/s^2
  boostMultiplier: 1.9,
  boostFuelPerSecond: 6,
  thrustFuelPerSecond: 1.6,
  drag: 0.35, // per second, exponential
  maxSpeed: 420,
  turnRate: 3.4, // rad/s
  radius: 14,
  hullMax: 100,
  fuelMax: 100,
  cargoMax: 40,
};

// One run's clock: the mission is scored on time, fuel left and discoveries.
export const MISSION = {
  planetsToChart: 7,
  relicName: 'Starfall Relic',
  startCredits: 120,
  fuelPrice: 2, // credits per unit of fuel
  repairPrice: 3, // credits per hull point
  orePrice: 6, // credits per unit of ore sold
  dataPrice: 4, // credits per unit of data sold
};

// Planets are placed by world.js from these definitions, in this order, so
// the sector reads the same every run for a given seed.
export const PLANETS = [
  { name: 'Ember', kind: 'lava', color: '#e2583e', radius: 64, ore: 14, data: 6, blurb: 'A cracked lava world, its rivers glowing through the dark.' },
  { name: 'Tidepool', kind: 'ocean', color: '#3e9fd8', radius: 72, ore: 6, data: 12, blurb: 'One endless ocean under a thin sky; something moves below.' },
  { name: 'Verdant', kind: 'jungle', color: '#58b368', radius: 68, ore: 8, data: 14, blurb: 'A jungle planet breathing spores into orbit.' },
  { name: 'Rustfall', kind: 'desert', color: '#d88a3e', radius: 60, ore: 18, data: 4, blurb: 'Red dunes hide the wrecks of a colony that gave up.' },
  { name: 'Glacier', kind: 'ice', color: '#bfe6f2', radius: 58, ore: 10, data: 10, blurb: 'Ice plains split by blue crevasses a kilometre deep.' },
  { name: 'Hollow', kind: 'ringed', color: '#c9a86a', radius: 78, ore: 16, data: 8, blurb: 'A ringed giant with a hollow moon trailing behind it.' },
  { name: 'Vesper', kind: 'storm', color: '#9a6fd8', radius: 66, ore: 12, data: 16, blurb: 'A storm world where lightning never stops striking.' },
];

export const STATIONS = [
  { name: 'Port Lantern', color: '#ffd166' },
  { name: 'Wayfarer Rest', color: '#7fe0c3' },
];

// Anomalies are the scanner's prey: each holds data and a log line.
export const ANOMALIES = [
  { name: 'Whisper Signal', data: 18, blurb: 'A signal counting down in a language no one speaks.' },
  { name: 'Derelict Ark', data: 22, blurb: 'A generation ship, dark for a century, its gardens still lit.' },
  { name: 'Crystal Field', data: 16, blurb: 'Crystals hum in harmony when the scanner passes over them.' },
  { name: 'Gravity Knot', data: 20, blurb: 'Space folds here; the compass spins and settles, spins again.' },
  { name: 'Frozen Comet', data: 14, blurb: 'A comet with a city frozen inside its heart.' },
];

// Upgrades sold at stations. Each tier costs more and replaces the last.
export const UPGRADES = [
  { id: 'tank', name: 'Fuel Tank', tiers: [
    { level: 2, cost: 90, fuelMax: 150, blurb: 'Auxiliary tanks: +50 fuel capacity.' },
    { level: 3, cost: 180, fuelMax: 220, blurb: 'Long-haul tanks: +70 fuel capacity.' },
  ] },
  { id: 'scanner', name: 'Deep Scanner', tiers: [
    { level: 2, cost: 110, range: 900, blurb: 'Wide-band array: scan reaches twice as far.' },
    { level: 3, cost: 210, range: 1500, blurb: 'Relic-tuned array: scan reaches across the sector.' },
  ] },
  { id: 'hull', name: 'Hull Plating', tiers: [
    { level: 2, cost: 100, hullMax: 150, blurb: 'Ablative plating: +50 hull.' },
    { level: 3, cost: 190, hullMax: 220, blurb: 'Void-forged plating: +70 hull.' },
  ] },
  { id: 'engine', name: 'Ion Engine', tiers: [
    { level: 2, cost: 130, thrust: 330, blurb: 'Ion drive: stronger thrust, same thirst.' },
    { level: 3, cost: 240, thrust: 420, blurb: 'Twin ion drive: the fastest legal engine.' },
  ] },
  { id: 'cargo', name: 'Cargo Hold', tiers: [
    { level: 2, cost: 80, cargoMax: 80, blurb: 'Expanded racks: hold twice the ore.' },
    { level: 3, cost: 160, cargoMax: 140, blurb: 'Freighter racks: hold nearly four times the ore.' },
  ] },
];

export const SCAN = { baseRange: 520, cooldownSeconds: 1.2, revealSeconds: 6 };
export const MINING = { range: 90, orePerSecond: 6, asteroidOre: 8 };
export const ASTEROID_COUNT = 46;
export const STAR_COUNT = 420;
