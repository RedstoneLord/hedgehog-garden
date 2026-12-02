import { ORCHARD_BALANCE, RECRUITMENT, START_ORCHARD, EAST_ORCHARD, FOREST_ORCHARD, BERRY_ORCHARD, HOUSE,
  STOREHOUSE, FOREST_BASKET, EAST_PLOT, EAST_BASKET, EXPEDITION_CROPS, VARIETIES, SHOP, SPRINKLER_RADIUS,
  SPRINKLER_LIMIT, GARDEN_RATES } from './config.js';
import { FOREST_CLEARING } from './terrain.js';

export const ORCHARD_NAMES = { west: 'Сад у моста', east: 'Восточный сад', forest: 'Лесной сад', berry: 'Ферма' };
const addedGarden = /^apple-([1-9]\d*)$/;
const addedBerryFarm = /^berry-([1-9]\d*)$/;
export const isBerryOrchard = id => id === BERRY_ORCHARD || addedBerryFarm.test(id);
export const isPurchasedGarden = id => addedGarden.test(id);
export const orchardName = id => {
  if (Object.hasOwn(ORCHARD_NAMES, id)) return ORCHARD_NAMES[id];
  const apple = addedGarden.exec(id);
  if (apple) return `Яблоневый сад ${apple[1]}`;
  const berries = addedBerryFarm.exec(id);
  return berries ? `Ферма ${berries[1]}` : undefined;
};



export const isFieldCrop = variety => variety === 'berry' || variety === 'wheat' || EXPEDITION_CROPS[variety]?.field === true;

export const harvestVariety = (state, job) => job.variety ?? state.trees.find(tree => tree.id === job.tree)?.variety;


export const STAT_INFO = {
  speed: { label: 'Скорость', icon: 'speed', desc: 'Скорость ходьбы.' },
  strength: { label: 'Сила', icon: 'strength', desc: 'Размер груза и скорость с тяжёлой корзиной.' },
  endurance: { label: 'Выносливость', icon: 'endurance', desc: 'Время работы до сна.' },
  dexterity: { label: 'Ловкость', icon: 'dexterity', desc: 'Скорость сбора урожая.' },
  handling: { label: 'Сноровка', icon: 'handling', desc: 'Скорость погрузки.' },
  foraging: { label: 'Поиск', icon: 'foraging', desc: 'Помогает находить цветы и редкие саженцы.' },
};
export const WORK_ROLES = { auto: 'Сбор и доставка', collect: 'Собирать яблоки', haul: 'Возить корзины', scout: 'Искать цветы', restock: 'Снабжать лавку', vendor: 'Продавать', forage: 'Искать дикие ягоды', water: 'Поливать посевы', maker: 'Готовить продукты', miner: 'Добывать уголь', porter: 'Возить грузы со станции', courier:'Доставлять по хозяйству', driver: 'Водить трактор', researcher:'Исследовать', operator:'Обслуживать генератор' };
export const WORK_ROLE_ICONS = { auto: 'work', collect: 'apple', haul: 'basket', scout: 'flower', restock: 'fastBasket', vendor: 'coin', forage: 'berry', water: 'water', maker: 'table', miner: 'fuel', porter: 'crate', courier:'crate', driver: 'fastBasket', researcher:'table', operator:'fuel' };
export const skilledWorkRate = (worker, stat, step) => 1 + Math.max(0, (worker?.stats?.[stat] ?? RECRUITMENT.defaultStat) - RECRUITMENT.defaultStat) * step;
export const DEFAULT_STATS = Object.fromEntries(Object.keys(STAT_INFO).map(id => [id, RECRUITMENT.defaultStat]));

export const emptyCargo = () => ({ red: 0, gold: 0 });
export const fruitCount = cargo => Object.keys(VARIETIES).reduce((count,key) => count + (cargo[key] ?? 0),0);
export const fruitValue = cargo => Object.entries(VARIETIES).reduce((value,[key,variety]) => value + (cargo[key] ?? 0) * variety.value,0);

export const orchardById = (state, id) => state.orchards.find(orchard => orchard.id === id);
export const berryBounds = (state, id = BERRY_ORCHARD) => id === BERRY_ORCHARD
  ? state.trade.berryFarm : isBerryOrchard(id) ? orchardById(state, id)?.plot : null;
export const basketLimit = orchard => orchard.id === FOREST_ORCHARD ? ORCHARD_BALANCE.basket.forestBase + orchard.basketLevel * ORCHARD_BALANCE.basket.forestPerLevel
  : ORCHARD_BALANCE.basket.base + orchard.basketLevel * ORCHARD_BALANCE.basket.perLevel;
export const shopLevel = (state, id, orchard) => SHOP[id].unlock
  ? Number(Boolean(orchardById(state, SHOP[id].unlock))) : (SHOP[id].general ? state : orchard)[SHOP[id].field];
export const shopPrice = (id, level) => Math.ceil(SHOP[id].base * SHOP[id].growth ** level);
export const sprinklerPrice = orchard => orchard.irrigationLevel && !orchard.sprinklers.length
  ? 0 : Math.ceil(ORCHARD_BALANCE.sprinkler.base * ORCHARD_BALANCE.sprinkler.growth ** orchard.sprinklers.length);

export function makeOrchard(id, basket) {
  return { id, basket: { ...basket }, fill: emptyCargo(), ready: [], sprinklers: [], irrigationLevel: 0, basketLevel: 0,
    compostLevel: 0, loadingLevel: 0, trailLevel: 0, specialtyLevel: 0, pulse: null };
}

function packBasket(orchard) {
  const capacity = basketLimit(orchard);
  if (fruitCount(orchard.fill) < capacity) return false;
  const cargo = emptyCargo();
  let remaining = capacity;
  for (const key of Object.keys(VARIETIES)) {
    const count = Math.min(orchard.fill[key] ?? 0, remaining);
    if (!count) continue;
    orchard.fill[key] -= count;
    cargo[key] = count;
    remaining -= count;
  }
  orchard.ready.push(cargo);
  return true;
}

function seal(orchard) {
  if (!orchard.ready.length) packBasket(orchard);
}

export function preserveCarriedFruit(orchard, jobs) {
  for (const job of jobs) {
    let primary = job.load;
    for (const [variety,count] of Object.entries(job.extraCargo ?? {})) {
      orchard.fill[variety] = (orchard.fill[variety] ?? 0) + count;
      primary -= count;
    }
    orchard.fill[job.variety] = (orchard.fill[job.variety] ?? 0) + primary;
  }
  while (packBasket(orchard)) { /* Carry over full baskets from the old save. */ }
}

export const spaceForFruit = orchard => orchard.ready.length ? 0 : Math.max(0, basketLimit(orchard) - fruitCount(orchard.fill));

export function stageFruit(orchard, kind, amount) {
  seal(orchard);
  const accepted = Math.min(amount, spaceForFruit(orchard));
  if (accepted) orchard.fill[kind] = (orchard.fill[kind] ?? 0) + accepted;
  seal(orchard);
  return accepted;
}

export function takeReady(orchard) {
  const cargo = orchard.ready.shift();
  seal(orchard);
  return cargo;
}

export { HOUSE, STOREHOUSE, FOREST_BASKET, EAST_PLOT, EAST_BASKET, EXPEDITION_CROPS, VARIETIES, SHOP, SPRINKLER_RADIUS, SPRINKLER_LIMIT, GARDEN_RATES };

export { START_ORCHARD, EAST_ORCHARD, FOREST_ORCHARD, BERRY_ORCHARD };
