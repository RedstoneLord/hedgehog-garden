import {trackForecast,isForecast} from './forecast-telemetry.js';
import { resetRenderPaths } from './routes.js';
import { resolvedPlantPoint, retrofitActions, rowSlots, updateLoadingYards } from './plot-retrofits.js';
import { ESTATE_MODEL, ESTATE_MODERN, PLOT_RETROFITS, LATE_UPGRADE_BALANCE } from './config.js';
import { advanceContracts, contractActions, validContracts } from './contracts.js';
import { advanceRobotics, centerStatus, robotActions, robotCenters, validRobotics } from './robotics.js';
import { PERK_WEIGHT_TOTAL, ORCHARD_BALANCE as orchardBalance, RECRUITMENT, STARTING_RESOURCES,
  WORKER_BALANCE as workerBalance, XP_REWARDS, FLOWER_BALANCE, UNIQUE_EFFECTS, EXPEDITION_BALANCE,
  moveToNewMap, PLOTS, START_BASKET, BALANCE, ORIGINAL_UPGRADES as originalUpgrades, UPGRADES,
  COMMON_HEDGEHOG_NAMES as commonNames, RARE_HEDGEHOG_NAMES as rareNames, HEDGE_NAME_LIMIT } from './config.js';
import { recordEstateWalks, restoreEstateWalks } from './estate-map.js';
import { advanceDialogue } from './hedge-dialogue.js';
import { rollHedgehogVariant } from './hedgehog-look.js';
import { workerSex } from './hedgehog-sex.js';
import { advanceDevelopment, developmentActions, expireLodge, reservedHousing } from './development.js';
import { advanceScientist, scientistActions, validScientist } from './commission.js';
import { advanceResearch, decorationBonus, hasResearch, loungeNear, migrateResearch, poweredNear, researchActions, researchSites, researchWorkplaces, researchQuote, validResearch } from './research.js';
import { movementPerks, perkEffect, rollPerk, uniqueWork, workerPerks } from './perks.js';
export { PERKS } from './perks.js';
import { FOREST_CLEARING, terrainKind, WORLD } from './terrain.js';
import { canWalkStraight, distance, findGardenRoute, findRoute, followRoute, routeTo } from './routes.js';
import {
  basketLimit, berryBounds, BERRY_ORCHARD, DEFAULT_STATS, EAST_BASKET, EAST_ORCHARD, EAST_PLOT, EXPEDITION_CROPS, FOREST_BASKET, FOREST_ORCHARD, fruitCount, fruitValue, GARDEN_RATES, harvestVariety, HOUSE, makeOrchard,
  isBerryOrchard, isFieldCrop, isPurchasedGarden, orchardById, orchardName, preserveCarriedFruit, SHOP, shopLevel, shopPrice, spaceForFruit, SPRINKLER_LIMIT, SPRINKLER_RADIUS, sprinklerPrice,
  stageFruit, START_ORCHARD, takeReady, VARIETIES, WORK_ROLES,
} from './orchard.js';

import { advanceCustomers, canServe, clayReady, CLAY_WORKPLACE, farmAvailable, frontCustomer, globalUpgradeBonus, landPrice, migrateMarketProgress, migrateTradeSites, moveTradeJob, newTrade, PERMIT_PRICE, scheduleCommission, scheduleTrade, startCropGrowth, TRADE_ROLES, tradeActions, waterByPerk } from './trade.js';

import { adjustStock, advanceIndustry, extraHouseCapacity, GOODS, housingCapacity, homeStock, INDUSTRY_ROLES, industryActions, industrySite, industryWorkplaces, loadingBayBonus, migrateLogistics, nearestHome, newIndustry, rememberProduction, returnPorterCargo, returnWorkerFreight, stockCount, validIndustry, validPorterCargo } from './industry.js';
import { soilRate } from './siting.js';
import { RECEIPT_DURATION, recordReceipt, restoreReceipts } from './resource-receipts.js';
import { advanceExpeditions, expeditionActions, migrateExpeditions, riverDry, spendExpeditionSeed, validExploration } from './expeditions.js';
import { decodeSave, validEstateStock } from './save-format.js';
import { copyWorkerRecords, recordWork } from './worker-records.js';

export { WORLD };
const OLD_SAVE = 'itmo-apple-orchard-v1';
const PREVIOUS_SAVE = 'itmo-apple-orchard-v2';
const ORCHARD_SAVE = 'itmo-apple-orchard-v3';
export const SAVE_KEY = 'itmo-apple-orchard-v4';
const MAP_VERSION = 3;
const PREVIOUS_FOREST_CLEARING = { x:4860, y:870, width:774, height:520 };



export const GUIDE = { id: 'potato', name: 'Картошка', quills: 0, skin: 0, hat: null, pose: 0 };
export function hedgehogName(value) {
  if (typeof value !== 'string') return null;
  const name = value.trim().normalize('NFC');
  return name && Array.from(name).length <= HEDGE_NAME_LIMIT && !/\p{Cc}/u.test(name) ? name : null;
}
export const plotIndex = state => state.upgrades.includes('plot2') ? 2 : Number(state.upgrades.includes('plot1'));
const plotCache = new WeakMap();
function basePlot(state,id) {
  if (id === FOREST_ORCHARD) return FOREST_CLEARING;
  if (id === EAST_ORCHARD) return EAST_PLOT;
  if (isBerryOrchard(id)) return berryBounds(state,id);
  return isPurchasedGarden(id) ? orchardById(state,id)?.plot : PLOTS[plotIndex(state)];
}

export function plotBounds(state, id = START_ORCHARD) {
  const base = basePlot(state,id);
  const level = plotIndex(state);
  if (!base || !level || id === START_ORCHARD || isBerryOrchard(id)) return base;
  if (!plotCache.has(state)) plotCache.set(state,new Map());
  const cache = plotCache.get(state);
  const cached = cache.get(id);
  if (cached?.base === base && cached.level === level) return cached.plot;
  const obstacles = [PLOTS.at(-1), ...state.orchards.filter(orchard => orchard.id !== id && orchard.id !== START_ORCHARD)
    .map(orchard => basePlot(state,orchard.id)).filter(Boolean)];
  const sites = [HOUSE,...state.trade.stalls,...industryStationsForBounds(state)];
  const expansion = orchardBalance.expansion;
  const blocked = (x,y) => x < WORLD.x + expansion.terrainMargin || y < WORLD.y + expansion.terrainMargin
    || x > WORLD.x + WORLD.width - expansion.terrainMargin || y > WORLD.y + WORLD.height - expansion.terrainMargin
    || terrainKind({x,y}) !== 'ground' || obstacles.some(plot => inside(plot,{x,y},-expansion.plotInset))
    || sites.some(site => Math.abs(site.x-x) < expansion.siteHalfWidth && Math.abs(site.y-y) < expansion.siteHalfHeight);
  const growth = (vertical, end) => {
    const across = vertical ? base.y : base.x;
    const span = vertical ? base.height : base.width;
    const edge = vertical ? base.x + end * base.width : base.y + end * base.height;
    let distance = 0;
    for (let offset = expansion.growthStep; offset <= level * expansion.growthPerLevel; offset += expansion.growthStep) {
      let clear = true;
      for (let at = across; at <= across + span; at += expansion.checkStep) {
        const point = edge + (end ? offset : -offset);
        if (vertical ? blocked(point,at) : blocked(at,point)) { clear = false; break; }
      }
      if (!clear) break;
      distance = offset;
    }
    return distance;
  };
  const left = growth(true,0), right = growth(true,1), top = growth(false,0), bottom = growth(false,1);
  const plot = { ...base,x:base.x-left,y:base.y-top,width:base.width+left+right,height:base.height+top+bottom };
  cache.set(id,{base,level,plot});
  return plot;
}
const industryStationsForBounds = state => [...state.industry.workshops,...state.industry.mines,...state.industry.houses,...state.industry.warehouses];
export const orchardPlots = state => state.orchards.map(orchard => plotBounds(state, orchard.id));
export const constructionPlots = state => [
  PLOTS.at(-1), plotBounds(state,EAST_ORCHARD), plotBounds(state,FOREST_ORCHARD),
  ...state.orchards.filter(({ id }) => isBerryOrchard(id) || isPurchasedGarden(id)).map(({ id }) => plotBounds(state, id)),
];
export const FOREST_WORKPLACE = 'wild';
export const stallWorkplace = id => `stall:${id}`;
const orchardRoles = ['auto', 'collect', 'haul'];
const marketRoles = ['restock', 'vendor'];

export function workplaces(state) {
  return [
    ...state.orchards.map(({ id }) => ({
      id, label: orchardName(id), icon: isBerryOrchard(id) ? 'berry' : 'seed', orchardId: id,
      roles: isBerryOrchard(id) ? [...orchardRoles, 'water'] : orchardRoles,
    })),
    { id: FOREST_WORKPLACE, label: 'Дикий лес', icon: 'flower', roles: state.trade.berryKnown ? ['scout', 'forage'] : ['scout'] },
    ...(hasResearch(state,'riverClay') ? [{ id: CLAY_WORKPLACE, label: 'Берег реки', icon: 'clay', roles: ['digClay'] }] : []),
    ...state.trade.stalls.map(({ id }, index) => ({
      id: stallWorkplace(id), label: `Лавка ${index + 1}`, icon: 'market', stallId: id, roles: marketRoles,
    })),
    ...industryWorkplaces(state),
    ...researchWorkplaces(state),
  ];
}

export function workerWorkplace(worker) {
  if (INDUSTRY_ROLES.includes(worker.workRole)) return worker.siteId;
  if (marketRoles.includes(worker.workRole)) return stallWorkplace(worker.stallId);
  if (worker.workRole === 'scout' || worker.workRole === 'forage') return FOREST_WORKPLACE;
  if (worker.workRole === 'digClay') return CLAY_WORKPLACE;
  return worker.orchardId;
}

export function workRoleLabel(place, role, workplace) {
  if (role === 'maker' && workplace?.level === 3) return 'Настраивать фабрику';
  return isBerryOrchard(place) && role === 'collect' ? 'Собирать урожай' : WORK_ROLES[role];
}
export const groupCapacity = state => state.upgrades.includes('group3') ? 4 : state.upgrades.includes('group2') ? 3 : 1 + Number(state.upgrades.includes('group1'));
export const mealActive = (state,worker) => (worker.mealUntil ?? 0) > state.time;
export const flowerActive = state => state.boostUntil > state.time;
export const potatoAvailable = state => !state.unlocked && state.apples >= BALANCE.mystery;
export function hirePrice(state) {
  const growthSteps = Math.max(0, state.workers.length - 1);
  const transitionStart = RECRUITMENT.hireTaperStart;
  const transitionLength = RECRUITMENT.hireTaperSteps;
  const afterTransition = Math.max(0, growthSteps - transitionStart - transitionLength);
  let price = BALANCE.firstHire * BALANCE.hireGrowth ** Math.min(growthSteps, transitionStart);
  for (let step = 1; step <= Math.min(transitionLength, growthSteps - transitionStart); step++) {
    price *= BALANCE.hireGrowth - RECRUITMENT.hireTaperReduction * step / transitionLength;
  }
  price *= (BALANCE.hireGrowth - RECRUITMENT.hireTaperReduction) ** afterTransition;
  return Math.min(Number.MAX_SAFE_INTEGER, Math.ceil(price));
}
export const rerollPrice = state => Math.ceil(hirePrice(state) * RECRUITMENT.rerollPriceRate + (state.recruitRerollSpend ?? 0) * RECRUITMENT.rerollSpendRate);
export const seedPrice = state => Math.min(Number.MAX_SAFE_INTEGER, Math.ceil(BALANCE.seed * BALANCE.seedGrowth ** state.seedPurchases * (state.upgrades.includes('seedSatchel') ? RECRUITMENT.seedSatchelRate : 1)));
export const nextLevelXp = level => BALANCE.firstLevelXp + Math.round((level - 1) * BALANCE.levelXpGrowth);
export const productionRate = state => state.deliveries.reduce((sum, event) => sum + event.amount, 0) / (BALANCE.productionWindow / 1000);
const baseTreeYield = (state, variety, orchard) => variety === 'berry'
  ? VARIETIES.berry.yield + (berryBounds(state, orchard.id).rich ? orchardBalance.yieldBonus.richBerries : 0) + (state.upgrades.includes('berryBaskets') ? orchardBalance.yieldBonus.berryBaskets : 0) + (state.upgrades.includes('farmHarvest') ? orchardBalance.yieldBonus.farmHarvestBerry : 0) + (hasResearch(state,'fieldTrials') ? orchardBalance.yieldBonus.fieldTrials : 0) + (state.upgrades.includes('firstFarm') && state.orchards.find(item => isBerryOrchard(item.id))?.id === orchard.id ? orchardBalance.yieldBonus.firstFarm : 0)
  : variety === 'wheat' ? VARIETIES.wheat.yield + (state.upgrades.includes('farmHarvest') ? orchardBalance.yieldBonus.farmHarvestWheat : 0) + (hasResearch(state,'fieldTrials') ? orchardBalance.yieldBonus.fieldTrials : 0)
    : isFieldCrop(variety) ? VARIETIES[variety].yield + (hasResearch(state,'rootBeds') ? orchardBalance.yieldBonus.rootBeds : 0)
    : VARIETIES[variety].yield + (orchard.id === START_ORCHARD && state.upgrades.includes('heritageOrchard') ? orchardBalance.yieldBonus.heritageOrchard : 0) + (state.upgrades.includes('orchardStewards') ? orchardBalance.yieldBonus.orchardStewards : 0) + (state.upgrades.includes('crop') ? orchardBalance.yieldBonus.crop : 0) + orchard.compostLevel * orchardBalance.yieldBonus.compostPerLevel
  + (orchard.id === START_ORCHARD && state.upgrades.includes('bridgeOrchardCare') ? orchardBalance.yieldBonus.bridgeOrchard : 0)
  + (variety !== 'red' && state.upgrades.includes('grafting') ? orchardBalance.yieldBonus.grafting : 0)
  + (orchard.id === START_ORCHARD && variety === 'red' ? orchard.specialtyLevel * orchardBalance.yieldBonus.redRootstock : 0);
const growthRate = (orchard, tree) => {
  const water = orchard.sprinklers.some(sprinkler => distance(sprinkler, tree) <= SPRINKLER_RADIUS) ? orchard.irrigationLevel * GARDEN_RATES.water : 0;
  const specialty = orchard.id === EAST_ORCHARD && tree.variety === 'gold' ? orchard.specialtyLevel * GARDEN_RATES.amber : 0;
  return (1 + water) * (1 + specialty);
};
const treeYield = (state,variety,orchard) => {
  const base = baseTreeYield(state,variety,orchard);
  return hasResearch(state,'greenhouseModern') && isFieldCrop(variety) && berryBounds(state,orchard.id)?.glazed
    ? Math.ceil(base * PLOT_RETROFITS.glassBoost) : base;
};
const regrowthTime = (state, tree) => {
  return VARIETIES[tree.variety].regrowth * (state.upgrades.includes('roots') ? orchardBalance.timeMultiplier.fenced : 1)
    * (state.upgrades.includes('canopyCare') ? LATE_UPGRADE_BALANCE.canopyTime : 1)
    / growthRate(orchardById(state, tree.orchardId), tree) / (state.trade.orchardPerks[tree.orchardId]?.mulch ? orchardBalance.timeMultiplier.mulchRate : 1);
};
const flowerDuration = state => BALANCE.flowerDuration + (state.upgrades.includes('flower') ? FLOWER_BALANCE.upgradeDurationMs : 0);
const carryCapacity = (state, worker) => Math.max(workerBalance.baseCarry, workerBalance.baseCarry + Math.floor(worker.stats.strength / workerBalance.strengthPerCarry) + perkEffect(worker, 'carry') + (state.upgrades.includes('carry') ? workerBalance.carryUpgrade : 0));
const staminaLimit = (state, worker) => Math.max(workerBalance.minimumStamina, Math.round((workerBalance.baseStamina + worker.stats.endurance * workerBalance.staminaPerEndurance + perkEffect(worker, 'stamina') + (state.upgrades.includes('longShift') ? workerBalance.longShiftStamina : 0)) * perkEffect(worker, 'endurance', 1) * (mealActive(state,worker) ? 1 + ESTATE_MODERN.warmMealBoost + perkEffect(worker,'meal') : 1)));
const harvestTime = (state, workers, variety) => {
  const dexterity = Math.max(...workers.map(worker => worker.stats.dexterity));
  const tools = variety === 'berry' ? 0 : globalUpgradeBonus(state, 'tools');
  const sorting = !isFieldCrop(variety) && state.upgrades.includes('fruitSorting') ? orchardBalance.timeMultiplier.fruitSorting : 1;
  return orchardBalance.baseHarvestMs * sorting / (1 + decorationBonus(state, workers[0], 'work')) * Math.min(...workers.map(worker => perkEffect(worker, 'harvest', 1))) * (state.upgrades.includes('picking') ? orchardBalance.timeMultiplier.picking : 1) * (state.upgrades.includes('gardenCrew') ? orchardBalance.timeMultiplier.gardenCrew : 1) / ((1 + dexterity * orchardBalance.harvestDexterity) * (1 + tools));
};
const loadingTime = worker => orchardBalance.baseLoadingMs / (1 + worker.stats.handling * orchardBalance.loadingHandling);
function basketSpeed(state, worker) {
  const aura = state.jobs.some(job => job.kind === 'delivery' && job.phase === 'haul' && state.workers.some(peer =>
    peer !== worker && job.workers.includes(peer.id) && distance(peer,worker) <= workerBalance.basketAuraRadius && workerPerks(peer).includes('bridgekeeper')));
  return speed(state,worker) * Math.min(workerBalance.basketSpeedMax,workerBalance.basketSpeedBase + worker.stats.strength * workerBalance.basketStrength) * (state.upgrades.includes('paving') ? orchardBalance.basketPaving : 1)
    * Math.max(aura ? workerBalance.basketAuraSpeed : 1,perkEffect(worker,'haul',1)) * loadingBayBonus(state,worker);
}

function upgradeDiscovered(state, gate) {
  switch (gate) {
    case undefined: return true;
    case 'market': return state.trade.permit;
    case 'berries': return state.trade.berryKnown || state.trade.berries > 0;
    case 'farm': return Boolean(state.trade.berryFarm);
    case 'amber': return state.goldDiscovered;
    case 'production': return state.industry.unlocked;
    case 'eitherTutorial': return hasResearch(state, 'irrigation') || hasResearch(state, 'electricity');
    default: return hasResearch(state, gate);
  }
}

export function upgradeStatus(state, id) {
  const item = UPGRADES[id];
  if (!item || !state.unlocked || !upgradeDiscovered(state, item.gate)) return 'locked';
  if (state.upgrades.includes(id)) return 'done';
  if (item.requires && !state.upgrades.includes(item.requires)) return 'locked';
  return state.xp >= item.cost ? 'ready' : 'pending';
}

export function visibleUpgrades(state) {
  return Object.keys(UPGRADES).filter(id => upgradeStatus(state, id) !== 'locked');
}

function previousLevel(state) {
  const spent = state.upgrades.reduce((points, id) => points + (originalUpgrades[id]?.cost ?? UPGRADES[id]?.cost ?? 0), 0);
  return 1 + state.xp + spent;
}

function random(state) {
  state.random = (Math.imul(state.random, 1664525) + 1013904223) >>> 0;
  return state.random / 4294967296;
}

const choose = (state, values) => values[Math.floor(random(state) * values.length)];
function generateWorker(state, orchard = state.orchards[0]) {
  const exoticName = random(state) < RECRUITMENT.rareNameChance;
  const rareQuills = random(state) < RECRUITMENT.rareQuillChance;
  const rareSkin = random(state) < RECRUITMENT.rareSkinChance;
  const hasHat = random(state) < RECRUITMENT.hatChance;
  const names = (exoticName ? rareNames : commonNames).filter(name => !state.workers.some(worker => worker.name === name));
  const baseName = choose(state, names.length ? names : commonNames);
  const name = state.workers.some(worker => worker.name === baseName) ? `${baseName} ${state.workers.length + 1}` : baseName;
  const worker = {
    id: `worker-${state.nextId++}`, name, ...orchard.basket, left: false,
    quills: rareQuills ? RECRUITMENT.ordinaryColors + Math.floor(random(state) * RECRUITMENT.rareColors) : Math.floor(random(state) * RECRUITMENT.ordinaryColors),
    skin: rareSkin ? RECRUITMENT.ordinaryColors + Math.floor(random(state) * RECRUITMENT.rareColors) : Math.floor(random(state) * RECRUITMENT.ordinaryColors),
    hat: hasHat ? choose(state, RECRUITMENT.hats) : null,
    pose: Math.floor(random(state) * RECRUITMENT.poses),
    perk: random(state) < BALANCE.perkChance ? rollPerk(random(state) * PERK_WEIGHT_TOTAL, random(state)) : null,
    trips: 0, orchardId: orchard.id, workRole: 'auto', sleepUntil: null,
    stats: Object.fromEntries(Object.keys(DEFAULT_STATS).map(id => [id, RECRUITMENT.statBase + Math.floor(random(state) * RECRUITMENT.statRollSize) + Math.floor(random(state) * RECRUITMENT.statRollSize)])),
  };
  worker.sex = state.random >>> 31 ? 'male' : 'female';
  const variant = rollHedgehogVariant(random(state),RECRUITMENT.coatVariantChance);
  if (variant) worker.quills = worker.skin = variant;
  worker.stamina = staminaLimit(state, worker);
  state.workers.push(worker);
  return worker;
}

function spawnFlower(state) {
  if (state.flowers.length) return false;
  for (let index = 0; index < FLOWER_BALANCE.spawnAttempts; index++) {
    const x = WORLD.x + FLOWER_BALANCE.spawnMarginX + random(state) * (WORLD.width - 2 * FLOWER_BALANCE.spawnMarginX);
    const y = WORLD.y + FLOWER_BALANCE.spawnYInset + random(state) * (WORLD.height - FLOWER_BALANCE.spawnYSpanInset);
    const plots = state.orchards ? orchardPlots(state) : [];
    if ([PLOTS.at(-1), EAST_PLOT, FOREST_CLEARING, ...plots].some(plot => inside(plot, { x, y }, -36)) || terrainKind({ x, y }) !== 'ground') continue;
    state.flowers.push({ id: state.nextId++, x, y, variant: Math.floor(random(state) * FLOWER_BALANCE.variants) });
    return true;
  }
  return false;
}

export function newGame(seed = Math.floor(Math.random() * 4294967296)) {
  const state = {
    version: 4, mapVersion: MAP_VERSION, basketCapacityVersion: 1, balanceVersion: 1, random: seed >>> 0, time: 0, playtimeMs: 0, nextId: 1, ...STARTING_RESOURCES, seedPurchases: 0,
    trees: [], orchards: [makeOrchard(START_ORCHARD, START_BASKET)], unlocked: false, workers: [], favorites: [],
    upgrades: [], jobs: [], quote: null, lastTalk: null, flowerAt: 0, flowers: [], boostUntil: 0,
    deliveries: [], basketReceipt: null, notice: null, guide: null, firstDelivery: false, firstCoOp: false,
    goldDiscovered: false, eastDelivered: false, shelvesLevel: 0, trade: newTrade(), industry: newIndustry(),
  };
  spawnFlower(state);
  return state;
}

const inside = (rect, point, margin = 0) => Number.isFinite(point?.x) && Number.isFinite(point?.y)
  && point.x >= rect.x + margin && point.x <= rect.x + rect.width - margin
  && point.y >= rect.y + margin && point.y <= rect.y + rect.height - margin;
export const orchardAt = (state, point, margin = 0) => state.orchards.find(orchard => inside(plotBounds(state, orchard.id), point, margin));
const bedOffsets = [[-48, 35], [0, 57], [48, 35], [-53, -33], [0, -57], [53, -33], [-66, 2], [66, 2]];
export function orchardBeds(state, orchard) {
  if (!state.upgrades.includes('naps')) return [];
  const plot = plotBounds(state, orchard.id);
  return bedOffsets.map(([x, y]) => ({ x: x + orchard.basket.x, y: y + orchard.basket.y }))
    .filter(point => inside(plot, point, 15) && terrainKind(point) === 'ground'
      && state.trees.every(tree => Math.abs(tree.x - point.x) >= 36 || Math.abs(tree.y - point.y) >= 36 || distance(tree, point) >= placement.treeSprinklerSpacing)
      && orchard.sprinklers.every(sprinkler => distance(sprinkler, point) >= 29))
    .slice(0, 4);
}

const placement = orchardBalance.placement;

export function canPlant(state, point, variety = 'red') {
  const project = EXPEDITION_CROPS[variety]?.research;
  if (project && !hasResearch(state,project)) return false;
  const orchard = orchardAt(state, point, placement.treeMargin);
  if (orchard?.rows !== undefined) point = resolvedPlantPoint(state,orchard,plotBounds(state,orchard.id),point);
  const spacing = orchard?.rows === undefined ? placement.treeSpacing : PLOT_RETROFITS.rowStep - 1;
  return Boolean(orchard && isFieldCrop(variety) === isBerryOrchard(orchard.id)
    && (orchard.rows === undefined || rowSlots(orchard,plotBounds(state,orchard.id)).some(slot => slot.x === point.x && slot.y === point.y))
    && (variety !== 'forest' || orchard.id === FOREST_ORCHARD)
    && terrainKind(point) === 'ground' && distance(orchard.basket, point) >= placement.treeBasketSpacing &&
    orchard.sprinklers.every(sprinkler => distance(sprinkler, point) >= placement.treeSprinklerSpacing) && state.trees.every(tree => distance(tree, point) >= spacing));
}
export function canMoveBasket(state, point, orchardId = START_ORCHARD) {
  const orchard = orchardById(state, orchardId);
  return Boolean(orchard && inside(plotBounds(state, orchardId), point, placement.equipmentMargin) && terrainKind(point) !== 'river'
    && orchard.sprinklers.every(sprinkler => distance(sprinkler, point) >= placement.basketSprinklerSpacing)
    && state.trees.every(tree => distance(tree, point) >= placement.treeBasketSpacing));
}
export function canPlaceSprinkler(state, point, orchardId = START_ORCHARD, sprinklerId = null) {
  const orchard = orchardById(state, orchardId);
  return Boolean(orchard && !isBerryOrchard(orchard.id) && inside(plotBounds(state, orchardId), point, placement.equipmentMargin) && terrainKind(point) === 'ground'
    && (sprinklerId !== null || orchard.sprinklers.length < SPRINKLER_LIMIT)
    && distance(orchard.basket, point) >= placement.basketSprinklerSpacing && state.trees.every(tree => distance(tree, point) >= placement.treeSprinklerSpacing)
    && orchard.sprinklers.every(sprinkler => sprinkler.id === sprinklerId || distance(sprinkler, point) >= placement.sprinklerSpacing));
}

const freightCollectingBasket = (state, orchardId) => state.industry.tractors.some(({ trip }) => trip?.source === orchardId && !trip.loaded)
  || state.robotics?.units.some(({task}) => task?.item === 'basket' && task.source === orchardId && !task.loaded);
export const canSendBasket = (state, orchard) => Boolean(orchard?.ready.length)
  && !state.jobs.some(job => job.orchardId === orchard.id && job.kind === 'delivery' && job.cargo && ['toBasket','load'].includes(job.phase));

function rescaleGrowth(state, orchard, oldRate) {
  for (const tree of state.trees) {
    if (tree.orchardId !== orchard.id || tree.fruit || tree.readyAt === null) continue;
    const remaining = Math.max(0, tree.readyAt - state.time);
    tree.readyAt = state.time + remaining * oldRate(tree) / growthRate(orchard, tree);
  }
}

function guide(state, text, key) {
  state.guide = { text, key, serial: state.nextId++ };
}

function notice(state, text, symbol = 'apple') {
  state.notice = { text, symbol, at: state.time, serial: state.nextId++ };
}

function earnLevels(state, showReceipt = true) {
  const previous = state.xp;
  while (state.xpProgress >= nextLevelXp(state.level)) {
    state.xpProgress -= nextLevelXp(state.level);
    state.level += 1;
    state.xp += state.level < XP_REWARDS.largerRewardLevel ? XP_REWARDS.base : XP_REWARDS.laterBase + Math.floor(Math.sqrt((state.level - XP_REWARDS.largerRewardLevel) / XP_REWARDS.laterStep));
  }
  if (showReceipt) recordReceipt(state, 'xp', 'xp', state.xp - previous);
}

function deposit(state, cargo, orchardId, worker, home = HOUSE) {
  const amount = fruitValue(cargo);
  adjustStock(state, 'apples', amount, home);
  adjustStock(state, 'berries', cargo.berry ?? 0, home);
  adjustStock(state, 'wheat', cargo.wheat ?? 0, home);
  for (const [kind, count] of Object.entries(cargo)) {
    const good = EXPEDITION_CROPS[kind]?.good;
    if (good && count > 0) adjustStock(state,good,count,home);
  }
  const alreadyReceived = state.basketReceipt?.at === state.time ? state.basketReceipt.amount : 0;
  const berries = (state.basketReceipt?.at === state.time ? state.basketReceipt.berries ?? 0 : 0) + (cargo.berry ?? 0);
  state.basketReceipt = { at: state.time, amount: alreadyReceived + amount, ...(berries ? { berries } : {}), home: home.id ?? 'house', id: state.nextId++ };
  const harvested = amount + fruitCount(cargo) - (cargo.red ?? 0) - (cargo.gold ?? 0) - (cargo.forest ?? 0);
  state.xpProgress += state.trade.permit ? Math.ceil(harvested * orchardBalance.postPermitXpRate) : harvested;
  earnLevels(state);
  if (worker) {
    recordWork(state,worker,'delivered',fruitCount(cargo));
    uniqueWork(state,worker,'haul');
    state.deliveries.push({ amount, at: state.time });
    if (!state.firstDelivery) {
      state.firstDelivery = true;
      guide(state, 'Ёжики складывают яблоки в садовую корзину. Когда она полна, один везёт её к дому, пока остальные собирают следующую.', 'firstDelivery');
    }
  }
  if (!amount) return;
  const firstEast = orchardId === EAST_ORCHARD && !state.eastDelivered;
  if (firstEast) state.eastDelivered = true;
  if (firstEast || random(state) < orchardBalance.amberSeedChance + (worker?.stats.foraging ?? 0) * orchardBalance.amberSeedChancePerForaging) {
    state.goldSeeds += 1;
    if (!state.goldDiscovered) {
      state.goldDiscovered = true;
      notice(state, 'В корзине нашёлся янтарный саженец. Его плоды в доме стоят вдвое больше.', 'gold');
    }
    recordReceipt(state, home.id ?? 'house', 'seed', 1);
  }
}

function pick(state, tree, amount) {
  const taken = Math.min(amount, tree.fruit);
  tree.fruit -= taken;
  if (taken) {
    trackForecast(state,'harvested',taken,VARIETIES[tree.variety].good ?? ({berry:'berries',wheat:'wheat'}[tree.variety] ?? 'apples'),tree.orchardId);
    tree.pulse = { at: state.time, id: state.nextId++ };
    rememberProduction(state, VARIETIES[tree.variety].good ?? ({berry:'berries',wheat:'wheat'}[tree.variety] ?? 'apples'));
  }
  if (!tree.fruit) tree.readyAt = isFieldCrop(tree.variety) ? null : state.time + regrowthTime(state, tree) * (orchardById(state,tree.orchardId)?.rootstock ? PLOT_RETROFITS.rootstock.regrow : 1);
  return taken;
}

const waitingForOldPickup = (state, orchard) => state.jobs.some(job => job.kind === 'delivery' && job.orchardId === orchard.id
  && (job.phase === 'toBasket' || job.phase === 'load') && job.cargo);

function basketSpace(state, orchard) {
  if (waitingForOldPickup(state, orchard)) return 0;
  return spaceForFruit(orchard);
}

function availableSpace(state, orchard) {
  const space = basketSpace(state, orchard);
  if (!space) return 0;
  // Picked fruit already on the way to the basket takes up space too.
  const reserved = state.jobs.reduce((sum, job) => sum + (job.kind === 'pick' && job.orchardId === orchard.id ? job.load : 0), 0);
  return Math.max(0, space - reserved);
}

function stage(state, orchard, variety, amount) {
  const accepted = stageFruit(orchard, variety, amount,state.time);
  if (accepted) {
    orchard.pulse = { id: state.nextId++, at: state.time, amount: accepted };
    recordReceipt(state, `basket-${orchard.id}`, VARIETIES[variety].icon ?? (['berry', 'wheat', 'gold'].includes(variety) ? variety : 'apple'), accepted);
  }
  return accepted;
}

function collectFlower(state, id, worker) {
  if (!state.flowers.some(flower => flower.id === id)) return false;
  state.flowers = state.flowers.filter(flower => flower.id !== id);
  uniqueWork(state,worker,'scout');
  recordWork(state,worker,'flowers',1);
  state.boostUntil = state.time + flowerDuration(state) + (workerPerks(worker).includes('woodlandSense') ? FLOWER_BALANCE.woodlandDurationMs : 0);
  state.flowerAt = state.time + BALANCE.flowerCooldown + Math.floor(random(state) * BALANCE.flowerJitter);
  notice(state, worker ? `${worker.name} нашёл цветок бодрости. Ёжики ускорились.` : 'Цветок бодрости: ёжики ускорились.', 'flower');
  return true;
}

const actions = {
  dismissGuide(state, { serial }) {
    if (state.guide?.serial !== serial || !state.guide) return false;
    if (state.guide.key === 'expeditions') state.expeditionTutorialSeen = true;
    if (state.guide.key === 'firstFarmReady') state.trade.firstFarmGuideSeen = true;
    state.guide = null;
    return true;
  },
  plant(state, { point, variety = 'red' }) {
    if (!Object.hasOwn(VARIETIES, variety) || !canPlant(state, point, variety)) return false;
    const seed = { red: 'seeds', gold: 'goldSeeds', forest: 'forestSeeds', berry: 'berrySeeds', wheat: 'wheatSeeds' }[variety];
    const inventory = variety === 'wheat' ? state.industry : variety === 'berry' ? state.trade : state;
    if (Object.hasOwn(EXPEDITION_CROPS,variety)) {
      if (!spendExpeditionSeed(state,variety)) return false;
    } else {
      if (!inventory[seed]) return false;
      inventory[seed]--;
    }
    const orchard = orchardAt(state, point, placement.treeMargin);
    point = resolvedPlantPoint(state,orchard,plotBounds(state,orchard.id),point);
    state.trees.push({ id: state.nextId++, orchardId: orchard.id, variety, x: point.x, y: point.y, fruit: isFieldCrop(variety) ? 0 : treeYield(state, variety, orchard), readyAt: isFieldCrop(variety) ? null : 0 });
    notice(state, isFieldCrop(variety) ? 'Посевы готовы. Полей их, чтобы вырос урожай.' : `${VARIETIES[variety].label} посажена.`, variety === 'berry' ? 'berry' : 'seed');
    return true;
  },
  harvest(state, { id }) {
    const tree = state.trees.find(item => item.id === id);
    if (!tree?.fruit) return false;
    const orchard = orchardById(state, tree.orchardId);
    const space = availableSpace(state, orchard);
    if (!space) return false;
    const amount = pick(state, tree, space);
    stage(state, orchard, tree.variety, amount);
    return true;
  },
  removeTree(state, { id }) {
    if (!state.upgrades.includes('clearing') || !state.trees.some(tree => tree.id === id)) return false;
    state.trees = state.trees.filter(tree => tree.id !== id);
    state.jobs = state.jobs.filter(job => job.kind !== 'pick' || job.tree !== id || job.phase === 'basket');
    notice(state, 'Яблоня срублена. Место свободно для посадки.', 'axe');
    return true;
  },
  sendBasket(state, { orchardId = START_ORCHARD }) {
    const orchard = orchardById(state, orchardId);
    if (!canSendBasket(state, orchard)) return false;
    const carrier = { ...orchard.basket, left: false };
    const home = nearestHome(state, carrier);
    const route = planGardenWalk(state, carrier, home);
    if (!route) return false;
    state.jobs = state.jobs.filter(job => job.kind !== 'delivery' || job.orchardId !== orchardId || !['toBasket','load'].includes(job.phase));
    for (const tractor of state.industry.tractors) {
      if (tractor.trip?.item === 'basket' && tractor.trip.source === orchardId && !tractor.trip.loaded) tractor.trip = null;
    }
    state.jobs.push({ id: state.nextId++, kind: 'manual', phase: 'haul', workers: [], orchardId, carrier, route, homeId: home.id ?? 'house', cargo: takeReady(orchard,state.time), loadedAt:state.time });
    notice(state, 'Полная корзина отправлена к дому.', 'basket');
    return true;
  },
  unlock(state) {
    if (!potatoAvailable(state)) return false;
    adjustStock(state, 'apples', -BALANCE.mystery);
    state.unlocked = true;
    const friend = generateWorker(state);
    guide(state, `Я Картошка! Я привёл друга — ${friend.name}. Он уже работает в саду: собирает яблоки и отвозит полную корзину к дому. Ты тоже можешь собирать и отправлять корзины. Открой «Ёжики» и нажми на его имя, чтобы посмотреть характеристики или назначить работу.`, 'intro');
    return true;
  },
  buySeed(state) {
    const price = seedPrice(state);
    if (state.apples < price) return false;
    adjustStock(state, 'apples', -price);
    state.seeds += 1;
    state.seedPurchases += 1;
    return true;
  },
  buyForestSeed(state) {
    if (!orchardById(state, FOREST_ORCHARD) || state.apples < orchardBalance.forestSeedPrice) return false;
    adjustStock(state, 'apples', -orchardBalance.forestSeedPrice);
    state.forestSeeds++;
    return true;
  },
  moveBasket(state, { point, orchardId = START_ORCHARD }) {
    const orchard = orchardById(state, orchardId);
    if (!orchard || !canMoveBasket(state, point, orchardId)) return false;
    orchard.basket = { x: point.x, y: point.y };
    notice(state, 'Корзина перенесена.', 'basket');
    return true;
  },
  placeSprinkler(state, { point, orchardId = START_ORCHARD, sprinklerId = null }) {
    const orchard = orchardById(state, orchardId);
    if (!state.unlocked || !orchard || !canPlaceSprinkler(state, point, orchardId, sprinklerId)) return false;
    const previous = { ...orchard };
    const sprinkler = { id: sprinklerId ?? state.nextId++, x: point.x, y: point.y };
    if (sprinklerId !== null) {
      if (!orchard.sprinklers.some(item => item.id === sprinklerId)) return false;
      orchard.sprinklers = orchard.sprinklers.map(item => item.id === sprinklerId ? sprinkler : item);
    } else {
      const price = sprinklerPrice(orchard);
      if (state.apples < price) return false;
      adjustStock(state, 'apples', -price);
      orchard.irrigationLevel ||= 1;
      orchard.sprinklers = [...orchard.sprinklers, sprinkler];
    }
    rescaleGrowth(state, orchard, tree => growthRate(previous, tree));
    notice(state, sprinklerId === null ? 'Разбрызгиватель установлен.' : 'Разбрызгиватель перенесён.', 'water');
    return true;
  },
  previewRecruit(state) {
    if (!state.unlocked || state.recruitOffer) return false;
    state.recruitOffer = generateWorker(state);
    state.workers.pop();
    return true;
  },
  exchangeSeeds(state) {
    if (!state.upgrades.includes('seedExchange') || state.goldSeeds < orchardBalance.exchangeAmber) return false;
    state.goldSeeds -= orchardBalance.exchangeAmber;
    state.seeds += orchardBalance.exchangeOrdinary;
    return true;
  },
  rerollRecruit(state) {
    const price = rerollPrice(state);
    if (!state.recruitOffer || state.apples < price) return false;
    adjustStock(state,'apples',-price);
    state.recruitRerollSpend = (state.recruitRerollSpend ?? 0) + price;
    delete state.recruitOffer;
    return actions.previewRecruit(state);
  },
  renamePreset(state, { name, next }) {
    const title = hedgehogName(next);
    const preset = state.crews?.find(item => item.name === name);
    if (!preset || !title || state.crews.some(item => item.name === title)) return false;
    preset.name = title;
    return true;
  },
  removePreset(state, { name }) {
    if (!state.crews?.some(item => item.name === name)) return false;
    state.crews = state.crews.filter(item => item.name !== name);
    return true;
  },
  saveCrew(state, { name, ids }) {
    const title = hedgehogName(name);
    if (!title) return false;
    const members = state.workers.filter(worker => ids === undefined || ids.includes(worker.id)).map(worker => ({
      id: worker.id, place: workerWorkplace(worker), role: worker.workRole,
    }));
    if (!members.length) return false;
    state.crews ??= [];
    state.crews = [...state.crews.filter(crew => crew.name !== title), { name: title, members, ...(ids === undefined ? { favorites:[...state.favorites] } : {}) }].slice(-8);
    return true;
  },
  assignCrew(state, { ids, place, role, name }) {
    return commitCrewAssignments(state,crewAssignmentPlan(state,{ids,place,role,name}));
  },
  applyEstatePlan(state, { key, at, members }) {
    if (!estateModelOnline(state) || key !== estatePlanKey(state) || !Number.isFinite(at)
      || at > state.time || state.time - at > ESTATE_MODEL.planLifetimeMs
      || !Array.isArray(members) || !members.length || members.length > state.workers.length
      || !members.every(member => member && ['id','place','role'].every(field => typeof member[field] === 'string'))
      || new Set(members.map(member => member.id)).size !== members.length) return false;
    const plan = crewAssignmentPlan(state,{members});
    if (plan.rows.some(({worker,status}) => status === 'skip' || !estateWorkerMovable(worker))) return false;
    return commitCrewAssignments(state,plan);
  },
  recruit(state, { orchardId = START_ORCHARD }) {
    const price = hirePrice(state);
    const orchard = orchardById(state, orchardId);
    if (!state.unlocked || !orchard || state.workers.length + reservedHousing(state) >= housingCapacity(state) || state.apples < price) return false;
    adjustStock(state, 'apples', -price);
    const worker = state.recruitOffer ?? generateWorker(state, orchard);
    if (state.recruitOffer) {
      Object.assign(worker, orchard.basket, { orchardId: orchard.id, stamina: staminaLimit(state, worker) });
      if (state.workers.some(other => other.name === worker.name)) worker.name = `${worker.name} ${state.workers.length + 1}`;
      state.workers.push(worker);
      delete state.recruitOffer;
    }
    delete state.recruitRerollSpend;
    notice(state, `${worker.name} теперь помогает в саду.`, 'group');
    return true;
  },
  assignOrchard(state, { id, orchardId, point }) {
    if (point) orchardId = orchardAt(state, point)?.id;
    if (!orchardById(state, orchardId)) return false;
    return actions.assignWorkplace(state, { id, place: orchardId });
  },
  assignStall(state, { id, stallId }) {
    return actions.assignWorkplace(state, { id, place: stallWorkplace(stallId) });
  },
  assignWorkplace(state, { id, place }) {
    const worker = state.workers.find(item => item.id === id);
    const target = workplaces(state).find(item => item.id === place);
    if (!worker || worker.expeditionId || worker.train || worker.pairing || worker.retirePending || !target
      || state.industry.tractors.some(tractor => tractor.trip?.driverId === id)
      || (['tractor','lab','generator'].includes(target.kind) && state.workers.some(other => other.id !== id && other.siteId === target.id))) return false;
    if (workerWorkplace(worker) === place) {
      if (!worker.stayAt) return false;
      delete worker.stayAt;
      return true;
    }
    returnPorterCargo(state,worker);
    if (worker.freight) returnWorkerFreight(state,worker);
    if (worker.fuelCan) adjustStock(state, 'fuel', worker.fuelCan, nearestHome(state, worker));
    delete worker.fuelCan;
    delete worker.refueling;
    if (worker.powerCargo) adjustStock(state,worker.powerCargo.key,worker.powerCargo.amount,nearestHome(state,worker));
    delete worker.powerCargo;
    delete worker.researchRoute;
    delete worker.stayAt;
    worker.siteId = target.industryId ?? null;
    delete worker.industryRoute;
    delete worker.industryDropoff;
    delete worker.restRoute;
    if (target.orchardId) worker.orchardId = target.orchardId;
    if (target.stallId !== undefined) worker.stallId = target.stallId;
    if (!target.roles.includes(worker.workRole)) worker.workRole = target.roles[0];
    notice(state, `${worker.name} теперь работает здесь — ${target.label}.`, 'hedge');
    return true;
  },
  resumeWork(state, { id }) {
    const worker = state.workers.find(item => item.id === id);
    if (!worker?.stayAt || worker.train || worker.retirePending) return false;
    delete worker.stayAt;
    return true;
  },
  assignRole(state, { id, role }) {
    const worker = state.workers.find(item => item.id === id);
    if (!worker || worker.expeditionId || worker.train || worker.pairing || worker.retirePending || worker.workRole === role) return false;
    const place = workerWorkplace(worker);
    if (!workplaces(state).find(item => item.id === place)?.roles.includes(role)) return false;
    returnPorterCargo(state,worker);
    if (worker.fuelCan) adjustStock(state, 'fuel', worker.fuelCan, nearestHome(state, worker));
    delete worker.fuelCan;
    delete worker.refueling;
    delete worker.stayAt;
    worker.workRole = role;
    notice(state, `${worker.name} — ${workRoleLabel(place, role, industrySite(state,place)).toLowerCase()}.`, 'hedge');
    return true;
  },
  renameWorker(state, { id, name }) {
    const worker = state.workers.find(item => item.id === id);
    const next = hedgehogName(name);
    if (!worker || !next || next === worker.name) return false;
    worker.name = next;
    for (const child of [...state.workers, ...(state.lodge?.waiting.map(entry => entry.worker) ?? [])]) {
      const parent = child.parents?.find(parent => parent.id === id);
      if (parent) parent.name = next;
    }
    return true;
  },
  shopUpgrade(state, { id, orchardId = START_ORCHARD }) {
    if (!state.unlocked || !Object.hasOwn(SHOP, id)) return false;
    const orchard = orchardById(state, orchardId);
    if (!orchard || (SHOP[id].orchardId && SHOP[id].orchardId !== orchardId)) return false;
    const level = shopLevel(state, id, orchard);
    const price = shopPrice(id, level);
    if (level >= SHOP[id].max || state.apples < price || (id === 'sprinkler' && !orchard.sprinklers.length)) return false;
    adjustStock(state, 'apples', -price);
    if (id === 'secondPlot') {
      state.orchards.push(makeOrchard(EAST_ORCHARD, EAST_BASKET));
      guide(state, 'Восточный сад открыт. Выбери сад на карте, чтобы заняться его улучшениями. У моста можно увеличить урожай обычных яблок, а на востоке быстрее выращивать янтарные.', 'east');
    } else if (id === 'forestPlot') {
      state.orchards.push(makeOrchard(FOREST_ORCHARD, FOREST_BASKET));
      state.forestSeeds += orchardBalance.forestStarterSeeds;
      guide(state, `Лесной сад открыт. Посади там лесные саженцы. Эти яблони дают крупный урожай. За ${PERMIT_PRICE} яблок можно открыть торговлю.`, 'forest');
    } else if (SHOP[id].general) {
      state[SHOP[id].field] += 1;
    } else {
      const previous = { ...orchard };
      orchard[SHOP[id].field] += 1;
      if (id === 'sprinkler' || id === 'amberGrove') rescaleGrowth(state, orchard, tree => growthRate(previous, tree));
    }
    notice(state, `${SHOP[id].label} — куплено.`, SHOP[id].icon);
    return true;
  },
  favorite(state, { id }) {
    if (!state.workers.some(worker => worker.id === id)) return false;
    if (state.favorites.includes(id)) state.favorites = state.favorites.filter(item => item !== id);
    else {
      if (state.favorites.length >= groupCapacity(state)) return false;
      state.favorites.push(id);
    }
    return true;
  },
  upgrade(state, { id }) {
    if (!Object.hasOwn(UPGRADES, id) || upgradeStatus(state, id) !== 'ready') return false;
    const item = UPGRADES[id];
    state.xp -= item.cost;
    state.upgrades.push(id);
    if (id === 'roots') {
      for (const tree of state.trees) {
        if (!isFieldCrop(tree.variety) && !tree.fruit && tree.readyAt !== null) tree.readyAt = state.time + Math.max(0, tree.readyAt - state.time) * orchardBalance.timeMultiplier.fenced;
      }
    }
    if (id==='canopyCare' || id==='irrigationRows') for (const tree of state.trees) {
      if (isFieldCrop(tree.variety)===(id==='irrigationRows') && !tree.fruit && tree.readyAt>state.time) {
        tree.readyAt=state.time+(tree.readyAt-state.time)*LATE_UPGRADE_BALANCE[id==='canopyCare'?'canopyTime':'fieldTime'];
      }
    }
    if (id === 'flower' && flowerActive(state)) state.boostUntil += FLOWER_BALANCE.upgradeDurationMs;
    if (id === 'longShift') {
      for (const worker of state.workers) worker.stamina += workerBalance.longShiftStamina;
    }
    notice(state, `${item.name}: улучшение открыто.`, item.icon);
    return true;
  },
  flower(state, { id }) {
    return collectFlower(state, id);
  },
  help(state) {
    if (!state.unlocked) return false;
    const plots = orchardPlots(state);
    const crowded = plots.some(plot => soilRate(plot, plots) < .8);
    const waitingOrder = state.trade.stalls.some(stall => {
      const order = frontCustomer(stall)?.order;
      return order?.accepted && !canServe(stall, order);
    });
    const noFuel = state.industry.tractors.some(tractor => !tractor.trip) && !(state.industry.stock.fuel > 0);
    const message = crowded ? 'Грядки и сады посажены слишком тесно. Перенеси один участок подальше. При переносе зелёная подсветка покажет землю для быстрого роста.'
      : state.trade.permit && state.workers.length + reservedHousing(state) >= housingCapacity(state) ? `Все места у дома заняты. Новый дом даст ещё ${extraHouseCapacity(state)} мест. У каждого дома свой запас, а в «Хозяйстве» видно, где что лежит.`
        : noFuel ? 'Тракторы ждут топлива. Привези готовое топливо на склад, откуда водитель сможет его забрать.'
          : waitingOrder ? 'В лавке ждёт заказ. В сводке хозяйства видно, чего не хватает и какие грузы уже в пути.'
            : state.industry.unlocked ? 'Поставь мастерскую рядом с дорогой и назначь ёжика. Для первой партии яблочных долек хватит яблок.'
              : 'Нажми на яблоню, чтобы помочь со сбором. Полную корзину отвезёт свободный ёжик. Место работы можно выбрать в его профиле.';
    guide(state, message, 'help');
    return true;
  },
};

export const estateModelOnline = state => hasResearch(state,'estateModel')
  && robotCenters(state).some(site => centerStatus(state,site) === 'online');

export const estateWorkerMovable = worker => worker && !(worker.retirePending || worker.train || worker.pairing
  || worker.expeditionId || worker.pendingAssignment || worker.stayAt);

export function estatePlanKey(state) {
  const place = ({id,x,y}) => [id,x,y];
  return JSON.stringify([
    state.workers.map(worker => [worker.id,workerWorkplace(worker),worker.workRole,worker.pendingAssignment,
      worker.stayAt,worker.retirePending,worker.train?.siteId,worker.pairing,worker.expeditionId,worker.stats,workerPerks(worker)]),
    state.orchards.map(({id,basket,sprinklers,yard,rows,rootstock}) => [id,basket.x,basket.y,sprinklers.map(place),yard,rows,rootstock]),
    state.trees.map(({id,x,y,variety}) => [id,x,y,variety]),
    state.industry.workshops.map(shop => [...place(shop),shop.recipe,shop.level,shop.electric,shop.automatic,shop.improvements]),
    [state.industry.mines,state.industry.tractors,state.industry.houses,state.industry.warehouses,
      state.industry.truckStops,state.industry.riverPorts,researchSites(state)].map(sites => (sites ?? []).map(place)),
    state.trade.stalls.map(stall => [...place(stall),stall.open,stall.levels]),
    state.industry.roads,state.industry.priority,state.industry.paused,state.industry.reserves,
    Object.entries(state.contracts?.active ?? {}).map(([id,contract]) => [id,contract.serial]),
    state.research?.active,state.research?.active ? (state.research.progress?.[state.research.active]?.points??0)>=researchQuote(state.research.active).points : false,
    state.research?.projects,state.upgrades,state.favorites,state.robotics?.units.map(unit => unit.id),
  ]);
}

export function crewAssignmentPlan(state, { ids, place, role, name, members: custom }) {
  const saved = state.crews?.find(crew => crew.name === name);
  const members = custom ?? saved?.members ?? (Array.isArray(ids) ? [...new Set(ids)].map(id => ({ id, place, role })) : []);
  const places = new Map(workplaces(state).map(target => [target.id, target]));
  const workers = new Map(state.workers.map(worker => [worker.id, worker]));
  const busy = new Set([...state.jobs.flatMap(job => job.workers),
    ...state.industry.workshops.flatMap(site => [site.batch?.workerId,site.sideBatch?.workerId]),
    ...state.industry.tractors.map(site => site.trip?.driverId)]);
  const occupied = new Map(state.workers.filter(worker => worker.siteId).map(worker => [worker.siteId,worker.id]));
  for (const worker of state.workers) if (worker.pendingAssignment?.place && !occupied.has(worker.pendingAssignment.place)) {
    occupied.set(worker.pendingAssignment.place,worker.id);
  }
  const rows = members.map(member => {
    const worker = workers.get(member.id);
    const target = places.get(member.place);
    const single = ['tractor','lab','generator'].includes(target?.kind) || custom && target?.kind === 'fieldLab';
    if (!worker || worker.retirePending || !target?.roles.includes(member.role)
      || single && occupied.has(target.id) && occupied.get(target.id) !== worker.id) return { member, worker, target, status:'skip' };
    if (single) occupied.set(target.id, worker.id);
    if (workerWorkplace(worker) === member.place && worker.workRole === member.role && !worker.stayAt && !worker.pendingAssignment) {
      return { member, worker, target, status:'unchanged' };
    }
    const waiting = worker.expeditionId || worker.train || worker.pairing || worker.industryCargo || worker.freight || worker.fuelCan || worker.powerCargo || busy.has(worker.id);
    return { member, worker, target, status:waiting ? 'pending' : 'now' };
  });
  const favorites = saved?.favorites?.filter(id => workers.has(id)).slice(0,groupCapacity(state));
  return { rows, favorites };
}

function commitCrewAssignments(state,plan) {
  if (!plan.rows.length) return false;
  let assigned = 0, pending = 0, unchanged = 0;
  for (const {member,worker,status} of plan.rows) {
    if (status === 'unchanged') { unchanged++; continue; }
    if (status === 'skip') continue;
    if (status === 'pending') {
      worker.pendingAssignment = { ...member };
      pending++;
    } else if (applyPresetAssignment(state,member)) assigned++;
  }
  if (plan.favorites) state.favorites = plan.favorites;
  notice(state,[`Назначено ${assigned}`,pending && `После текущей работы ${pending}`,
    unchanged && `Уже на месте ${unchanged}`,plan.rows.length > assigned + pending + unchanged && `Пропущено ${plan.rows.length-assigned-pending-unchanged}`].filter(Boolean).join(' · '),'group');
  return true;
}

function applyPresetAssignment(state,member) {
  const worker = state.workers.find(item => item.id === member.id);
  const target = workplaces(state).find(item => item.id === member.place);
  if (!worker || !target?.roles.includes(member.role)) return false;
  if (workerWorkplace(worker) !== member.place && !actions.assignWorkplace(state,member)) return false;
  delete worker.pendingAssignment;
  delete worker.stayAt;
  if (worker.workRole !== member.role) actions.assignRole(state,member);
  return true;
}

function cloneGameState(state) {
  const next = structuredClone({
    ...state,
    workers:state.workers.map(({records,...worker}) => worker),
  });
  for (const [index,worker] of state.workers.entries()) {
    if (Object.hasOwn(worker,'records')) next.workers[index].records = copyWorkerRecords(worker.records);
  }
  return next;
}

export function act(state, action, fields = {}) {
  const handlers = [actions, tradeActions, industryActions, scientistActions, researchActions, developmentActions, expeditionActions, robotActions, contractActions, retrofitActions].find(group => Object.hasOwn(group, action));
  if (!handlers) return state;
  const next = cloneGameState(state);
  const accepted = handlers[action](next, fields, { plots: constructionPlots(next), gardenBounds:id => plotBounds(next,id) });
  return accepted ? next : state;
}

function speed(state, worker) {
  const favorite = state.favorites.includes(worker.id) ? BALANCE.favoriteBoost : 1;
  const pace = state.upgrades.includes('pace') ? workerBalance.paceUpgrade : 1;
  return BALANCE.stride * movementPerks(state,worker) * (1 + (worker.stats.speed - RECRUITMENT.defaultStat) * workerBalance.speedPerStat) * favorite * pace * (1 + globalUpgradeBonus(state, 'boots'));
}

export const flowerDetection = (worker, state) => workerBalance.flowerDetectionBase + worker.stats.foraging * workerBalance.flowerDetectionStat + perkEffect(worker, 'detect') + (state?.upgrades.includes('keenScent') ? workerBalance.keenScentDistance : 0);

export function workerCharacteristics(state, worker) {
  return { speed: speed(state, worker), carry: carryCapacity(state, worker), trips: worker.trips ?? 0,
    stamina: worker.stamina, maxStamina: staminaLimit(state, worker), sleeping: worker.sleepUntil !== null, detection: flowerDetection(worker, state) };
}

const appleHarvest = { target:'яблоне', crop:'яблоки' };
const harvestLabels = {
  red:appleHarvest, gold:appleHarvest, forest:appleHarvest,
  berry:{ target:'ягодному кусту', crop:'ягоды' },
  wheat:{ target:'пшеничным грядкам', crop:'пшеницу' },
  potato:{ target:'грядке с картофелем', crop:'картофель' },
  beet:{ target:'грядке со свёклой', crop:'свёклу' },
  carrot:{ target:'морковной грядке', crop:'морковь' },
  mushroom:{ target:'грибнице', crop:'грибы' },
  pear:{ target:'груше', crop:'груши' },
  marshBerry:{ target:'болотному кусту', crop:'болотные ягоды' },
};
const unknownHarvest = { target:'посадкам', crop:'урожай' };

function harvestActivity(state, job) {
  const harvest = harvestLabels[harvestVariety(state, job)] ?? unknownHarvest;
  if (job.phase === 'seek') return `Идёт к ${harvest.target}`;
  if (job.phase === 'pick') return `Собирает ${harvest.crop}`;
  const extras = Object.entries(job.extraCargo ?? {}).filter(([, count]) => count > 0);
  const crops = new Set(extras.map(([variety]) => (harvestLabels[variety] ?? unknownHarvest).crop));
  if (job.load > extras.reduce((total, [, count]) => total + count, 0)) crops.add(harvest.crop);
  const cargo = crops.size > 1 ? 'смешанный урожай' : [...crops][0] ?? harvest.crop;
  if (job.waitingForBasket) return `Ждёт места в корзине · ${cargo}`;
  return `Несёт ${cargo} в корзину`;
}

export function workerActivity(state, worker) {
  if (worker.expeditionId) return state.exploration?.active.find(trip => trip.id === worker.expeditionId)?.phase === 'waiting'
    ? 'Собирается в экспедицию' : 'В экспедиции';
  if (worker.retirePending) return 'Завершает работу перед отдыхом';
  if (worker.train) return 'На тренировке';
  if (worker.pairing) return 'В семейном отеле';
  if (worker.pendingAssignment) return 'Заканчивает работу перед переводом';
  if (worker.stayAt) return 'Ждёт нового назначения';
  if (worker.sleepUntil !== null) return 'Спит';
  const job = state.jobs.find(item => item.workers.includes(worker.id));
  if (!job && INDUSTRY_ROLES.includes(worker.workRole)) return workRoleLabel(worker.siteId,worker.workRole,industrySite(state,worker.siteId));
  if (!job && worker.workRole === 'haul') return 'Ждёт полную корзину';
  if (!job && worker.workRole === 'digClay') return riverDry(state) ? 'Ждёт, когда река наполнится' : clayReady(state) ? 'Ждёт, когда снова можно копать' : 'Готовится идти за глиной';
  if (!job) return worker.workRole === 'scout' ? 'Готовится к поиску' : 'Ждёт урожая';
  if (job.kind === 'pick') return worker.workRole === 'haul' && job.phase !== 'basket' ? 'Заканчивает сбор' : harvestActivity(state, job);
  if (job.kind === 'restock') return job.phase === 'house' ? 'Идёт за товаром' : 'Несёт товар в лавку';
  if (job.kind === 'forage' && job.phase === 'return') return 'Несёт ягоды к дому';
  if (job.kind === 'digClay') return job.phase === 'return' ? 'Несёт глину на хранение' : 'Идёт к берегу за глиной';
  if (TRADE_ROLES.includes(job.kind)) return WORK_ROLES[job.kind];
  if (job.kind === 'rest') return 'Идёт к лежанке';
  if (job.kind === 'scout') return job.phase === 'approach' ? 'Заметил цветок' : 'Ищет цветы';
  if (job.kind === 'transfer') return 'Идёт в другой сад';
  if (job.kind === 'delivery') return { toBasket: 'Идёт за корзиной', load: 'Загружает корзину', haul: 'Несёт корзину к дому', unload: 'Разгружает корзину', return: 'Возвращается в сад' }[job.phase];
}

function planGardenWalk(state, actor, target) {
  const plan = findGardenRoute(actor, target, state.industry.roads, state.upgrades.includes('roots') ? orchardPlots(state) : []);
  return plan && routeTo(actor, target, plan);
}

function walkTo(state, actor, job, target, stride, seconds) {
  if (!job.route || job.route.x !== target.x || job.route.y !== target.y) job.route = planGardenWalk(state, actor, target);
  return job.route && followRoute(actor, job.route, stride, seconds, state.industry.roads);
}

function walkGroup(state, workers, job, target, seconds) {
  const stride = Math.min(...workers.map(worker => speed(state, worker)));
  return workers.map(worker => {
    let route = job.routes[worker.id];
    if (!route || route.x !== target.x || route.y !== target.y) {
      route = planGardenWalk(state, worker, target);
      job.routes[worker.id] = route;
    }
    return route && followRoute(worker, route, stride, seconds, state.industry.roads);
  }).every(Boolean);
}

function canPickAhead(state, orchard, pickers) {
  if (pickers.every(worker => worker.workRole !== 'auto')) return true;
  // Keep a courier available when a flexible worker queues a harvest.
  const gathering = new Set(state.jobs.filter(job => job.kind === 'pick').flatMap(job => job.workers));
  for (const worker of pickers) gathering.add(worker.id);
  return state.workers.some(worker => worker.orchardId === orchard.id && ['auto','haul'].includes(worker.workRole)
    && !gathering.has(worker.id) && !worker.train && !worker.pairing && !worker.stayAt && !worker.expeditionId
    && !worker.retirePending && !worker.pendingAssignment);
}

function movePick(state, job, workers, orchard, seconds, tree) {
  if (job.phase === 'seek') {
    if (!tree?.fruit) return true;
    if (walkGroup(state, workers, job, tree, seconds)) {
      job.phase = 'pick';
      job.until = state.time + harvestTime(state, workers, tree.variety);
    }
    return false;
  }
  if (job.phase === 'pick') {
    if (!tree?.fruit) return true;
    if (state.time < job.until) return false;
    const lead = state.workers.find(worker => worker.orchardId === orchard.id && worker.sleepUntil === null
      && distance(worker,tree) <= workerBalance.basketAuraRadius && perkEffect(worker,'crew'));
    const strength = workers.reduce((sum, worker) => sum + carryCapacity(state, worker), workers.length > 1 ? workerBalance.coOpCarryBonus : 0);
    const space = availableSpace(state, orchard);
    const capacity = space || (!basketSpace(state, orchard) && canPickAhead(state, orchard, workers) ? basketLimit(orchard) : 0);
    const amount = Math.min(strength + (lead ? perkEffect(lead,'crew') : 0), capacity);
    if (lead && amount > strength) { lead.perkCue = 'crewChief'; lead.perkCueUntil = state.time + 850; }
    if (!amount) return true;
    job.load = pick(state, tree, amount);
    if (workers.some(worker => workerPerks(worker).includes('orchardEye'))) {
      const nearby = state.trees.filter(other => other !== tree && other.orchardId === orchard.id && other.fruit && distance(tree,other) < UNIQUE_EFFECTS.orchardEyeRange
        && !state.jobs.some(task => task !== job && task.kind === 'pick' && task.tree === other.id && task.phase !== 'basket'))
        .sort((a,b) => distance(tree,a)-distance(tree,b)).slice(0,UNIQUE_EFFECTS.orchardEyeExtraPlants);
      let room = capacity - job.load;
      if (room > 0) job.extraCargo = {};
      for (const other of nearby) {
        if (room <= 0) break;
        const picked = pick(state,other,Math.min(strength,room));
        job.extraCargo[other.variety] = (job.extraCargo[other.variety] ?? 0) + picked;
        job.load += picked;
        room -= picked;
      }
    }
    if (job.load) for (const worker of workers) uniqueWork(state,worker,'harvest');
    for (const worker of workers) recordWork(state,worker,'picked',job.load / workers.length);
    job.variety = tree.variety;
    job.phase = 'basket';
    return false;
  }
  if (!walkGroup(state, workers, job, orchard.basket, seconds * (workers.length > 1 ? Math.max(...workers.map(worker => perkEffect(worker,'coopPace',1))) : 1))) {
    delete job.waitingForBasket;
    return false;
  }
  // Workers at the basket can unload into its actual free space. A crowded
  // queue must never reserve every slot against itself.
  const space = basketSpace(state, orchard);
  if (!space) {
    job.waitingForBasket = true;
    return false;
  }
  const gleaned = job.load < space && workers.some(worker => perkEffect(worker, 'glean') > 0) && random(state) < Math.max(...workers.map(worker => perkEffect(worker, 'glean')));
  const extras = Object.entries(job.extraCargo ?? {});
  const primary = job.load - extras.reduce((sum,[,count]) => sum+count,0);
  let accepted = stage(state, orchard, job.variety, Math.min(space, primary + Number(gleaned)));
  for (const [variety,count] of extras) {
    if (accepted >= space) break;
    const stored = stage(state,orchard,variety,Math.min(count,space-accepted));
    accepted += stored;
    job.extraCargo[variety] -= stored;
  }
  job.load = Math.max(0, job.load - accepted);
  if (job.load && !basketSpace(state, orchard)) job.waitingForBasket = true;
  else delete job.waitingForBasket;
  return job.load === 0;
}

function moveDelivery(state, job, worker, orchard, seconds, bonusBaskets) {
  if (job.phase === 'toBasket' || (job.phase === 'load' && (job.route?.x !== orchard.basket.x || job.route?.y !== orchard.basket.y))) {
    job.phase = 'toBasket';
    if (walkTo(state, worker, job, orchard.basket, speed(state, worker), seconds)) {
      job.phase = 'load';
      job.loadingSince = state.time;
      job.until = state.time + loadingTime(worker) * perkEffect(worker,'hitch',1) * (poweredNear(state,orchard.basket) ? orchardBalance.timeMultiplier.poweredLoading : 1) * (state.upgrades.includes('basketHooks') ? orchardBalance.timeMultiplier.basketHooks : 1) * (state.upgrades.includes('quickPacking') ? orchardBalance.timeMultiplier.quickPacking : 1)
        * (state.upgrades.includes('basketTakeoff') ? orchardBalance.timeMultiplier.basketTakeoff : 1)
        / (1 + orchard.loadingLevel * GARDEN_RATES.loading + (state.trade.orchardPerks[orchard.id]?.depot ? orchardBalance.depotLoadingRate : 0));
    }
    return false;
  }
  if (job.phase === 'load') {
    if (state.time < job.until) return false;
    job.cargo ??= takeReady(orchard,state.time,{arrived:job.loadingSince});
    if (!job.cargo) return true;
    const home = nearestHome(state, orchard.basket);
    if (workerPerks(worker).includes('lightHitch') && orchard.ready.length && distance(orchard.basket,home) <= ESTATE_MODERN.shortBasketReach) {
      const extra = takeReady(orchard,state.time);
      for (const [item,count] of Object.entries(extra)) job.cargo[item] = (job.cargo[item] ?? 0) + count;
      worker.perkCue = 'lightHitch'; worker.perkCueUntil = state.time + 850;
    }
    uniqueWork(state,worker,'basketSwap');
    job.homeId = home.id ?? 'house';
    if (workerPerks(worker).includes('bridgekeeper')) {
      const cargo = Object.fromEntries(Object.entries(job.cargo).map(([key,value]) => [key,Math.floor(value / UNIQUE_EFFECTS.bonusBasketShare)]));
      for (let index = 0; index < UNIQUE_EFFECTS.bonusBasketCount; index++) {
        const carrier = { x:worker.x + (index-1)*9, y:worker.y + (index+1)*5, left:false };
        const route = planGardenWalk(state,carrier,home);
        if (route) bonusBaskets.push({ id:state.nextId++, kind:'manual', phase:'haul', workers:[], orchardId:orchard.id,
          carrier, route, homeId:job.homeId, cargo:{ ...cargo }, bonus:true });
      }
    }
    job.phase = 'haul';
    job.loadedAt = state.time;
    return false;
  }
  if (job.phase === 'haul') {
    const harness = orchard.id === FOREST_ORCHARD && orchard.specialtyLevel ? orchardBalance.forestHarness : 1;
    const home = industrySite(state,job.homeId) ?? (job.homeId === 'house' ? HOUSE : nearestHome(state,orchard.basket));
    if (walkTo(state, worker, job, home, basketSpeed(state, worker) * (1 + orchard.trailLevel * GARDEN_RATES.hauling) * harness * (state.upgrades.includes('loadingAccess') ? ESTATE_MODERN.trayStride : 1), seconds)) {
      job.phase = 'unload';
      orchard.lastTravelMs = state.time - (job.loadedAt ?? state.time);
      job.until = state.time + loadingTime(worker) * (state.upgrades.includes('pantry') ? orchardBalance.timeMultiplier.pantry : 1) / (1 + state.shelvesLevel * GARDEN_RATES.shelves);
    }
    return false;
  }
  if (job.phase === 'unload') {
    if (state.time < job.until) return false;
    deposit(state, job.cargo, job.orchardId, worker, industrySite(state,job.homeId) ?? (job.homeId === 'house' ? HOUSE : nearestHome(state,orchard.basket)));
    worker.trips += 1;
    job.cargo = null;
    job.phase = 'return';
    return false;
  }
  return walkTo(state, worker, job, orchardById(state, worker.orchardId).basket, speed(state, worker), seconds);
}

const SCOUT_SECTOR = workerBalance.scoutSector;
const patrolStops = [[1, 1], [0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 2], [0, 2], [0, 1]];

function scoutRoute(state, worker) {
  const clue = state.flowers[0];
  let sector;
  if (clue) {
    // Scouts know a rough area. Only nearby scouts can see the flower itself.
    sector = { x: Math.floor(clue.x / SCOUT_SECTOR), y: Math.floor(clue.y / SCOUT_SECTOR) };
  } else {
    const heading = Math.floor(random(state) * 8) * Math.PI / 4;
    sector = { x: Math.floor(worker.x / SCOUT_SECTOR) + Math.round(Math.cos(heading)),
      y: Math.floor(worker.y / SCOUT_SECTOR) + Math.round(Math.sin(heading)) };
  }
  const seed = Math.floor((worker.scoutStep ?? 0) / patrolStops.length);
  for (let attempt = 0; attempt < patrolStops.length; attempt++) {
    const step = worker.scoutStep = (worker.scoutStep ?? 0) + 1;
    const [x, y] = patrolStops[(step - 1) % patrolStops.length];
    const jitter = (seed % 3 - 1) * 26;
    const point = {
      x: Math.max(WORLD.x + 36, Math.min(WORLD.x + WORLD.width - 36, sector.x * SCOUT_SECTOR + x * 160 + 80 + jitter)),
      y: Math.max(WORLD.y + 36, Math.min(WORLD.y + WORLD.height - 36, sector.y * SCOUT_SECTOR + y * 160 + 80 - jitter)),
    };
    if (distance(worker, point) < 36 || terrainKind(point) === 'river') continue;
    const route = routeTo(worker, point);
    if (route) return route;
  }
  return null;
}

function moveScout(state, job, worker, seconds) {
  if (worker.workRole !== 'scout' || worker.stamina <= 0) return true;
  const flower = state.flowers.find(item => distance(worker, item) <= flowerDetection(worker, state) && canWalkStraight(worker, item));
  const stride = speed(state, worker) * workerBalance.scoutSpeed;
  if (flower) {
    job.phase = 'approach';
    job.route = null;
    if (distance(worker, flower) <= workerBalance.flowerPickRange || followRoute(worker, { points: [flower], index: 0 }, stride, seconds)) {
      collectFlower(state, flower.id, worker);
      return true;
    }
    return false;
  }
  job.phase = 'patrol';
  job.route ??= scoutRoute(state, worker);
  return !job.route || followRoute(worker, job.route, stride, seconds, state.industry.roads);
}

function startSleep(state, worker) {
  const relic = state.exploration?.relic;
  let meal;
  if (hasResearch(state,'canteen')) {
    const home = nearestHome(state,worker,undefined,0,true);
    if (distance(worker,home) <= ESTATE_MODERN.mealReach) meal = ESTATE_MODERN.restFood.find(item => homeStock(state,home,item) > 0);
    if (meal) {
      adjustStock(state,meal,-1,home);
      recordWork(state,worker,'meals',1);
      worker.lastMeal = meal;
      worker.mealWork = {};
    }
  }
  worker.sleepUntil = state.time + (state.upgrades.includes('naps') ? workerBalance.napMs : workerBalance.sleepMs) * (1 - globalUpgradeBonus(state, 'teahouse')) * (state.upgrades.includes('shiftPlanning') ? workerBalance.shiftPlanningSleep : 1) * perkEffect(worker, 'rest', 1) * (state.upgrades.includes('orchardTeams') ? workerBalance.teamSleep : 1) * (hasResearch(state,'recovery') ? workerBalance.recoverySleep : 1) * (loungeNear(state,worker) ? workerBalance.loungeSleep : 1)
    * (relic && distance(worker,relic)<EXPEDITION_BALANCE.relic.radius ? EXPEDITION_BALANCE.relic.sleepTimeFactor : 1) * (meal ? ESTATE_MODERN.restFactor : 1);
  if (meal) worker.mealUntil = worker.sleepUntil + ESTATE_MODERN.mealDurationMs;
}

function restAtBed(state, worker) {
  const orchard = orchardById(state, worker.orchardId);
  if (worker.workRole === 'scout' && distance(worker, orchard.basket) > SCOUT_SECTOR) {
    startSleep(state, worker);
    return;
  }
  const beds = orchardBeds(state, orchard);
  const free = beds.filter(bed => !state.workers.some(other => other !== worker && other.sleepUntil !== null && distance(bed, other) < workerBalance.bedSeparation)
    && !state.jobs.some(job => job.kind === 'rest' && distance(bed, job.bed) < workerBalance.bedSeparation));
  for (const bed of [...free, ...beds]) {
    const route = routeTo(worker, bed);
    if (!route) continue;
    state.jobs.push({ id: state.nextId++, kind: 'rest', workers: [worker.id], orchardId: orchard.id, bed, route });
    return;
  }
  startSleep(state, worker);
}

function moveJobs(state, seconds) {
  const byId = new Map(state.workers.map(worker => [worker.id, worker]));
  const treesById = new Map(state.trees.map(tree => [tree.id, tree]));
  const orchardsById = new Map(state.orchards.map(orchard => [orchard.id, orchard]));
  const bonusBaskets = [];
  state.jobs = state.jobs.filter(job => {
    if (job.kind === 'manual') {
      if (!followRoute(job.carrier, job.route, job.bonus ? workerBalance.bonusBasketSpeed : workerBalance.manualCourierSpeed, seconds, state.industry.roads)) return true;
      if (!fruitCount(job.cargo)) return false;
      deposit(state, job.cargo, job.orchardId, undefined, industrySite(state, job.homeId) ?? HOUSE);
      return false;
    }
    const workers = job.workers.map(id => byId.get(id));
    const orchard = orchardsById.get(job.orchardId);
    if (job.kind === 'rest') {
      const worker = workers[0];
      if (worker.orchardId !== orchard.id || !orchardBeds(state, orchard).some(bed => distance(bed, job.bed) < 1)) return false;
      if (!followRoute(worker, job.route, speed(state, worker), seconds, state.industry.roads)) return true;
      startSleep(state, worker);
      return false;
    }
    if (!job.waitingForBasket || workers.some(worker => distance(worker,orchard.basket) > 1)) {
      for (const worker of workers) worker.stamina = Math.max(0, worker.stamina - seconds * (job.kind === 'pick' ? perkEffect(worker,'harvestStamina',1) : 1));
    }
    if (TRADE_ROLES.includes(job.kind)) return !moveTradeJob(state, job, workers[0], speed(state, workers[0]), seconds, nearestHome(state, state.trade.stalls.find(stall => stall.id === job.stallId) ?? orchard.basket), state.industry.roads, target => planGardenWalk(state, workers[0], target));
    if (job.kind === 'scout') return !moveScout(state, job, workers[0], seconds);
    if (job.kind === 'transfer') {
      const worker = workers[0];
      const destination = orchardById(state, worker.orchardId);
      return !walkTo(state, worker, job, destination.basket, speed(state, worker), seconds);
    }
    const finished = job.kind === 'pick' ? movePick(state, job, workers, orchard, seconds, treesById.get(job.tree))
      : moveDelivery(state, job, workers[0], orchard, seconds, bonusBaskets);
    return !finished;
  });
  state.jobs.push(...bonusBaskets);
}

function startPick(state, orchard, workers, tree, planned) {
  const routes = Object.fromEntries(workers.map((worker, i) => [worker.id, state.upgrades.includes('roots') ? planGardenWalk(state, worker, tree) : routeTo(worker, tree, planned?.[i])]));
  if (Object.values(routes).some(route => !route)) return false;
  const ids = workers.map(worker => worker.id);
  state.jobs.push({ id: state.nextId++, kind: 'pick', phase: 'seek', workers: ids, orchardId: orchard.id, tree: tree.id, load: 0, routes });
  return true;
}

function dispatchBasket(state, orchard, idle) {
  if (!orchard.ready.length || freightCollectingBasket(state, orchard.id)
    || state.jobs.some(job => job.orchardId === orchard.id && job.kind === 'delivery' && ['toBasket','load'].includes(job.phase))) return;
  const couriers = idle.filter(worker => (worker.workRole !== 'collect' || workerPerks(worker).includes('gardenHeart'))).sort((a, b) => Number(b.workRole === 'haul') - Number(a.workRole === 'haul'));
  for (const worker of couriers) {
    const route = planGardenWalk(state, worker, orchard.basket);
    if (!route) continue;
    state.jobs.push({ id: state.nextId++, kind: 'delivery', phase: 'toBasket', workers: [worker.id], orchardId: orchard.id, route, cargo: null });
    idle.splice(idle.indexOf(worker), 1);
    return worker.id;
  }
}

function applyFruitHandoffs(state) {
  if (!state.workers.some(worker => perkEffect(worker,'handoff') || perkEffect(worker,'crew'))) return;
  const busy = new Set(state.jobs.flatMap(job => job.workers));
  for (const job of state.jobs) {
    if (job.kind !== 'pick' || job.phase !== 'basket' || job.workers.length !== 1 || !job.load
      || (job.handoffAt ?? 0) > state.time) continue;
    const original = state.workers.find(worker => worker.id === job.workers[0]);
    const orchard = orchardById(state,job.orchardId);
    if (!original || !orchard) continue;
    const leader = state.workers.find(worker => worker.orchardId === orchard.id && perkEffect(worker,'crew')
      && worker.sleepUntil === null && worker.stamina > 0 && !worker.train && !worker.expeditionId && !worker.stayAt
      && distance(worker,original) <= workerBalance.basketAuraRadius);
    const relay = leader && !job.waitingForBasket && (job.relayCount ?? 0) < ESTATE_MODERN.harvestRelayLimit;
    if (!relay && (job.handedOff || original.stamina > staminaLimit(state,original)*.35)) continue;
    const receiver = state.workers.find(worker => worker.orchardId === orchard.id && ['collect','auto'].includes(worker.workRole)
      && !busy.has(worker.id) && worker.sleepUntil === null && (relay ? worker.stamina > 0 : worker.stamina > original.stamina) && !worker.train && !worker.pairing
      && !worker.expeditionId && !worker.retirePending && !worker.pendingAssignment && !worker.stayAt
      && (relay || perkEffect(worker,'handoff'))
      && distance(worker,original) <= ESTATE_MODERN.handoffDistance && distance(worker,orchard.basket) + 10 < distance(original,orchard.basket)
      && planGardenWalk(state,worker,orchard.basket));
    if (!receiver) continue;
    job.workers = [receiver.id];
    job.routes = {};
    job.handedOff = true;
    job.handoffAt = state.time + 850;
    busy.add(receiver.id);
    if (relay) {
      job.relayCount = (job.relayCount ?? 0) + 1;
      original.perkCue = leader.perkCue = 'crewChief';
      original.perkCueUntil = leader.perkCueUntil = state.time + 900;
    }
    receiver.perkCue = relay ? 'crewChief' : workerPerks(receiver).includes('distantPartner') ? 'distantPartner' : 'handoff';
    receiver.perkCueUntil = state.time + 900;
  }
}

function assignJobs(state, seconds) {
  applyFruitHandoffs(state);
  const busy = new Set(state.jobs.flatMap(job => job.workers));
  const drivers = new Set(state.industry.tractors.map(tractor => tractor.trip?.driverId));
  const idle = state.workers.filter(worker => !busy.has(worker.id) && !drivers.has(worker.id) && !worker.train && !worker.pairing && !worker.stayAt
    && !worker.retirePending && !worker.pendingAssignment && !worker.expeditionId && !worker.freight);
  const commissionWorkers = new Set();
  for (const worker of idle) {
    if (worker.sleepUntil !== null && worker.sleepUntil <= state.time) {
      worker.stamina = staminaLimit(state, worker);
      worker.sleepUntil = null;
    }
    if (worker.sleepUntil === null && worker.stamina <= 0) {
      if (INDUSTRY_ROLES.includes(worker.workRole)) {
        const home = nearestHome(state, industrySite(state, worker.siteId) ?? worker, undefined, 0, true);
        if (distance(home, worker) <= 1) startSleep(state, worker);
        else {
          if (!worker.restRoute || worker.restRoute.x !== home.x || worker.restRoute.y !== home.y) worker.restRoute = routeTo(worker, home, undefined, state.industry.roads);
          if (!worker.restRoute) startSleep(state, worker);
          else if (followRoute(worker, worker.restRoute, speed(state, worker), seconds, state.industry.roads)) startSleep(state, worker);
        }
      } else restAtBed(state, worker);
    } else if (worker.sleepUntil === null && TRADE_ROLES.includes(worker.workRole)) {
      const job = scheduleTrade(state, worker);
      if (job) state.jobs.push({ ...job, id: state.nextId++ });
    } else if (worker.sleepUntil === null && worker.workRole === 'scout') {
      state.jobs.push({ id: state.nextId++, kind: 'scout', phase: 'patrol', workers: [worker.id], orchardId: worker.orchardId, route: null });
    } else if (worker.sleepUntil === null && worker.workRole === 'auto' && state.trade.stalls.length) {
      const orchard = state.orchards.find(orchard => orchard.id === worker.orchardId);
      const waiting = state.upgrades.includes('basketTakeoff') && orchard?.ready.length
        && state.jobs.some(job => job.kind === 'pick' && job.phase === 'basket' && job.orchardId === orchard.id);
      if (waiting && dispatchBasket(state,orchard,[worker])) {
        commissionWorkers.add(worker.id);
        continue;
      }
      const job = scheduleCommission(state, worker);
      if (job) {
        state.jobs.push({ ...job, id: state.nextId++ });
        commissionWorkers.add(worker.id);
      }
    }
  }
  const crews = new Map();
  for (const worker of idle) {
    if (worker.sleepUntil !== null || worker.stamina <= 0 || worker.workRole === 'scout'
      || TRADE_ROLES.includes(worker.workRole) || INDUSTRY_ROLES.includes(worker.workRole) || commissionWorkers.has(worker.id)) continue;
    if (!crews.has(worker.orchardId)) crews.set(worker.orchardId, []);
    crews.get(worker.orchardId).push(worker);
  }
  if (!crews.size) return;
  const reservedTrees = new Set();
  for (const job of state.jobs) {
    for (const workerId of job.workers) busy.add(workerId);
    if (job.kind === 'pick' && job.phase !== 'basket') reservedTrees.add(job.tree);
  }
  const readyTrees = new Map();
  for (const tree of state.trees) {
    if (!tree.fruit || !crews.has(tree.orchardId) || reservedTrees.has(tree.id)) continue;
    if (!readyTrees.has(tree.orchardId)) readyTrees.set(tree.orchardId, []);
    readyTrees.get(tree.orchardId).push(tree);
  }
  for (const orchard of state.orchards) {
    const crew = crews.get(orchard.id);
    const heart = crew?.find(worker => workerPerks(worker).includes('gardenHeart'));
    if (heart && !riverDry(state)) {
      const target = state.trees.find(tree => tree.orchardId === orchard.id && isFieldCrop(tree.variety)
        && tree.readyAt === null && !tree.fruit && distance(heart,tree) <= ESTATE_MODERN.heartRange);
      if (target) { startCropGrowth(state,target); heart.perkCue = 'gardenHeart'; heart.perkCueUntil = state.time + 850; }
    }
    if (!crew?.length) continue;
    const courier = dispatchBasket(state, orchard, crew);
    if (courier) busy.add(courier);
    const pickers = crew.filter(worker => worker.workRole !== 'haul');
    const full = !basketSpace(state, orchard);
    const trees = full || availableSpace(state, orchard) ? readyTrees.get(orchard.id) ?? [] : [];
    const distant = trees.find(tree => tree.fruit >= workerBalance.coOpFruitMinimum && distance(orchard.basket, tree) >= BALANCE.coOpDistance);
    const team = pickers.slice(0, workerBalance.coOpSize);
    if (team.length === workerBalance.coOpSize && distant && (!full || canPickAhead(state, orchard, team)) && startPick(state, orchard, team, distant)) {
      for (const worker of pickers.splice(0, workerBalance.coOpSize)) busy.add(worker.id);
      trees.splice(trees.indexOf(distant), 1);
    }
    for (const worker of pickers) {
      if (!trees.length) break;
      if (full && !canPickAhead(state, orchard, [worker])) continue;
      const nearest = trees.map(tree => ({ tree, gap: distance(tree, worker) })).sort((a, b) => a.gap - b.gap).slice(0, workerBalance.pickerCandidateLimit)
        .map(({ tree }) => ({ tree, route: findRoute(worker, tree, state.industry.roads) })).filter(entry => entry.route)
        .sort((a, b) => a.route.cost - b.route.cost)[0];
      if (nearest && startPick(state, orchard, [worker], nearest.tree, [nearest.route])) {
        busy.add(worker.id);
        trees.splice(trees.indexOf(nearest.tree), 1);
      }
    }
    for (const worker of crew) {
      if (!inside(plotBounds(state, orchard.id), worker) && !busy.has(worker.id)) {
        const route = planGardenWalk(state, worker, orchard.basket);
        if (route) state.jobs.push({ id: state.nextId++, kind: 'transfer', phase: 'walk', workers: [worker.id], orchardId: orchard.id, route });
      }
    }
  }

}

function activeTick(state, elapsed) {
  if (elapsed <= 0) return false;
  if (!state.trees.length && !state.jobs.length && !state.workers.length && !state.boostUntil && !state.flowerAt && !state.notice && !state.resourceReceipts?.length && !state.industry.unlocked && !state.trade.stalls.length && !state.lodge?.waiting.length) return false;
  return true;
}

export function advance(state, elapsed, now) {
  if (!activeTick(state,elapsed)) return state;
  return advanceOwned(cloneGameState(state),state,elapsed,now);
}

// A simulation that owns its state (e.g. a forecast) can avoid copying the
// entire estate at every step. Exposed snapshots must use advance instead.
export function advanceMutable(state,elapsed,now) {
  if (!activeTick(state,elapsed)) return state;
  const previous = {time:state.time,workers:state.workers.map(({id,x,y,stamina})=>({id,x,y,stamina})),
    industry:{tractors:state.industry.tractors.map(({trip})=>({trip:trip && {driverId:trip.driverId}}))},
    exploration:state.exploration?.sighting ? {sighting:{...state.exploration.sighting}} : state.exploration};
  resetRenderPaths();
  return advanceOwned(state,previous,elapsed,now);
}

function advanceOwned(next, state, elapsed, now) {
  next.time += elapsed;
  if (next.quote?.until <= next.time) next.quote = null;
  if (next.notice && next.time - next.notice.at >= 4100) next.notice = null;
  if (next.basketReceipt && next.time - next.basketReceipt.at >= 800) next.basketReceipt = null;
  if (next.resourceReceipts?.length) next.resourceReceipts = next.resourceReceipts.filter(receipt => next.time - receipt.at < RECEIPT_DURATION);
  next.deliveries = next.deliveries.filter(event => next.time - event.at <= BALANCE.productionWindow);
  const plots = orchardPlots(next);
  const rates = new Map(next.orchards.map((orchard, index) => [orchard.id, soilRate(plots[index], plots)]));
  const growthOrchards = new Map(next.orchards.map(orchard => [orchard.id, orchard]));
  const dryUntil = riverDry(state) ? state.exploration.sighting.until : state.time;
  for (const tree of next.trees) {
    if (tree.fruit) continue;
    const dry = isFieldCrop(tree.variety) && !(tree.tankWaterUntil > state.time) ? Math.min(elapsed,dryUntil - state.time) : 0;
    if (dry) {
      if (tree.readyAt !== null && tree.readyAt > state.time) tree.readyAt += dry;
      if (dry === elapsed) continue;
    }
    if (isFieldCrop(tree.variety) && tree.readyAt === null
      && growthOrchards.get(tree.orchardId).sprinklers.some(sprinkler => distance(sprinkler, tree) <= SPRINKLER_RADIUS)) startCropGrowth(next, tree);
    if (tree.readyAt !== null && tree.readyAt > state.time) tree.readyAt += (elapsed-dry) * (1 - rates.get(tree.orchardId));
    if (tree.readyAt !== null && tree.readyAt <= next.time) tree.fruit = treeYield(next, tree.variety, growthOrchards.get(tree.orchardId));
  }
  waterByPerk(next);
  advanceScientist(next);
  advanceCustomers(next, elapsed / 1000, random);
  moveJobs(next, elapsed / 1000);
  assignJobs(next, elapsed / 1000);
  advanceResearch(next, elapsed / 1000, (actor,target) => planGardenWalk(next,actor,target), (tree,stored) => {
    if (stored || !riverDry(next)) startCropGrowth(next,tree);
  },(worker,job) => uniqueWork(next,worker,job));
  updateLoadingYards(next,(_state,_point,orchard) => orchard.yardPower >= .5);
  advanceIndustry(next, elapsed / 1000, deposit, (actor, target) => planGardenWalk(next, actor, target));
  advanceRobotics(next,elapsed / 1000,{plan:(actor,target) => planGardenWalk(next,actor,target),
    deposit,water:tree => startCropGrowth(next,tree),harvest:(tree,amount) => pick(next,tree,amount),
    flower:id => collectFlower(next,id)});
  advanceContracts(next,riverDry(next));
  advanceExpeditions(next,(actor,target) => planGardenWalk(next,actor,target),random,tree => startCropGrowth(next,tree),elapsed / 1000,
    worker => speed(next,worker));
  advanceDevelopment(next, elapsed / 1000, (actor,target) => planGardenWalk(next,actor,target), () => generateWorker(next),
    assignment => applyPresetAssignment(next,assignment), worker => staminaLimit(next,worker),now);
  const staminaBefore = new Map(state.workers.map(worker => [worker.id,worker.stamina]));
  for (const worker of next.workers) recordWork(next,worker,'stamina',(staminaBefore.get(worker.id) ?? worker.stamina) - worker.stamina);
  if(!isForecast(next))recordEstateWalks(next, state);
  advanceDialogue(next, BALANCE.talkCooldown);
  earnLevels(next);
  if (next.flowerAt && next.time >= next.flowerAt) {
    if (!next.flowers.length) spawnFlower(next);
    next.flowerAt = next.flowers.length ? 0 : next.time + BALANCE.flowerCooldown;
  }
  if (next.boostUntil <= next.time) next.boostUntil = 0;
  if (!next.guide && next.workers.length && !next.trade.berryFarm && !next.trade.firstFarmGuideSeen
    && farmAvailable(next) && next.trade.coins >= landPrice(next,true)) {
    guide(next,'Пора купить первую ягодную ферму! Выбери свободную поляну недалеко от воды. Я дам тебе черенки, чтобы сразу посадить первые кусты.','firstFarmReady');
  }
  return next;
}

function migrateOrchard(state) {
  const basket = terrainKind(state.basket) === 'river' ? START_BASKET : state.basket;
  const orchard = makeOrchard(START_ORCHARD, basket);
  state.orchards = [orchard];
  for (const tree of state.trees) {
    tree.orchardId = START_ORCHARD;
    tree.variety = 'red';
  }
  for (const worker of state.workers) {
    if (terrainKind(worker) === 'river') Object.assign(worker, basket);
    worker.orchardId = START_ORCHARD;
    worker.workRole = 'auto';
    worker.stats = { ...DEFAULT_STATS };
    worker.stamina = staminaLimit(state, worker);
    worker.sleepUntil = null;
    worker.trips ??= 0;
  }
  let carried = state.jobs.reduce((count, job) => count + (job.load ?? 0), 0);
  while (carried >= basketLimit(orchard)) {
    orchard.ready.push({ red: basketLimit(orchard), gold: 0 });
    carried -= basketLimit(orchard);
  }
  orchard.fill.red = carried;
  state.jobs = [];
  state.goldSeeds = 0;
  state.goldDiscovered = false;
  state.eastDelivered = false;
  state.version = 4;
  state.basketCapacityVersion = 1;
  delete state.basket;
  return state;
}

function migrateFieldRules(state) {
  for (const worker of state.workers) {
    worker.workRole ??= 'auto';
    if (worker.workRole === 'water' && state.trade.berryFarm && !isBerryOrchard(worker.orchardId)) worker.orchardId = BERRY_ORCHARD;
  }
  if (!state.basketCapacityVersion) {
    for (const orchard of state.orchards) {
      if (!orchard.ready.length && !waitingForOldPickup(state, orchard)) continue;
      const carried = state.jobs.filter(job => job.kind === 'pick' && job.orchardId === orchard.id && job.load > 0);
      preserveCarriedFruit(orchard, carried);
      state.jobs = state.jobs.filter(job => !carried.includes(job));
    }
    state.basketCapacityVersion = 1;
  }
  for (const orchard of state.orchards) {
    if (orchard.sprinklers) continue;
    const { sprinkler, sprinklerAt } = orchard;
    orchard.sprinklers = [];
    orchard.irrigationLevel = sprinkler ?? 0;
    orchard.compostLevel = 0;
    orchard.loadingLevel = 0;
    orchard.trailLevel = 0;
    orchard.specialtyLevel = 0;
    delete orchard.sprinkler;
    delete orchard.sprinklerAt;
    if (!sprinkler) continue;
    let point = sprinklerAt;
    if (point === undefined) {
      const anchor = state.trees.find(tree => tree.orchardId === orchard.id) ?? orchard.basket;
      const offsets = [[55, 0], [-55, 0], [0, 55], [0, -55], [65, 55], [-65, -55]];
      point = offsets.map(([dx, dy]) => ({ x: anchor.x + dx, y: anchor.y + dy }))
        .find(candidate => canPlaceSprinkler(state, candidate, orchard.id));
    }
    if (point) orchard.sprinklers.push({ id: state.nextId++, ...point });
    if (sprinklerAt === undefined) {
      for (const tree of state.trees.filter(tree => tree.orchardId === orchard.id && !tree.fruit)) {
        const watered = orchard.sprinklers.some(item => distance(item, tree) <= SPRINKLER_RADIUS);
        if (!watered) tree.readyAt = state.time + Math.max(0, tree.readyAt - state.time) * (1 + sprinkler * .12);
      }
    }
  }
  return state;
}

function updateBalance(state) {
  if (state.balanceVersion === 1) return state;
  for (const orchard of state.orchards) {
    const previous = orchard.sprinklers;
    if (previous.length > SPRINKLER_LIMIT) {
      const extras = previous.slice(SPRINKLER_LIMIT);
      state.apples += extras.reduce((refund, _, i) => refund + Math.ceil(orchardBalance.sprinkler.base * orchardBalance.sprinkler.growth ** (SPRINKLER_LIMIT + i)), 0);
      orchard.sprinklers = previous.slice(0, SPRINKLER_LIMIT);
    }
    rescaleGrowth(state, orchard, tree => {
      const water = previous.some(item => distance(item, tree) <= SPRINKLER_RADIUS) ? orchard.irrigationLevel * .12 : 0;
      const amber = orchard.id === EAST_ORCHARD && tree.variety === 'gold' ? orchard.specialtyLevel * .25 : 0;
      const base = VARIETIES[tree.variety].regrowth;
      const fence = state.upgrades.includes('roots') ? base * .75 / (base - 1000) : 1;
      return (1 + water) * (1 + amber) * fence;
    });
  }
  state.balanceVersion = 1;
  return state;
}

function migrateTerrain(state) {
  if (state.mapVersion >= MAP_VERSION) return state;
  const orchard = orchardById(state,FOREST_ORCHARD);
  if (orchard) {
    const move = item => {
      item.x += FOREST_CLEARING.x - PREVIOUS_FOREST_CLEARING.x;
      item.y += FOREST_CLEARING.y - PREVIOUS_FOREST_CLEARING.y;
    };
    for (const item of [orchard.basket, ...orchard.sprinklers, ...state.trees.filter(tree => tree.orchardId === orchard.id)]) move(item);
    const forestWorkers = new Set(state.jobs.filter(job => job.orchardId === orchard.id).flatMap(job => job.workers));
    const movedWorkers = new Set();
    for (const worker of state.workers) {
      if ((worker.orchardId === orchard.id || forestWorkers.has(worker.id)) && inside(PREVIOUS_FOREST_CLEARING,worker)) {
        move(worker);
        movedWorkers.add(worker.id);
      }
    }
    state.jobs = state.jobs.filter(job => {
      const affected = job.orchardId === orchard.id || job.workers.some(id => movedWorkers.has(id));
      if (!affected || job.kind === 'manual') return true;
      if (job.kind === 'rest') return false;
      if (job.kind === 'pick') {
        job.routes = {};
        if (job.phase === 'pick') job.phase = 'seek';
      } else job.route = null;
      return true;
    });
  }
  migrateTradeSites(state,constructionPlots(state));
  state.mapVersion = MAP_VERSION;
  return state;
}

function readGame(raw, legacy) {
  try {
    const state = decodeSave(raw);
    if ((([3,4].includes(state?.version) && Array.isArray(state.orchards)) || (state?.version === 2 && state.basket))
      && Array.isArray(state.trees) && Array.isArray(state.workers) && Array.isArray(state.upgrades)) {
      const previousBalance = state.xpProgress === undefined;
      state.xpProgress ??= 0;
      state.level ??= previousLevel(state);
      state.shelvesLevel ??= 0;
      state.forestSeeds ??= 0;
      state.trade ??= newTrade();
      const trackProduction = Array.isArray(state.industry?.producedGoods);
      state.industry = { ...newIndustry(), logisticsVersion: 0, ...state.industry };
      if (!validIndustry(state.industry) || !validEstateStock(state) || !validScientist(state.scientist) || !validResearch(state.research) || !validRobotics(state.robotics) || !validContracts(state) || !validExploration(state)
        || state.research && state.scientist?.stage !== 'complete') return null;
      migrateResearch(state);
      if (!migrateLogistics(state)) return null;
      if (!trackProduction) {
        for (const key of Object.keys(GOODS)) if (stockCount(state,key) > 0 || state.industry.knownGoods.includes(key)
          || state.industry.knownProducts.includes(key) || state.industry.workshops.some(shop => shop.output[key] > 0)) rememberProduction(state,key);
        if (state.unlocked) rememberProduction(state,'apples');
      }
      migrateExpeditions(state);
      const workshopsById = new Set(state.industry.workshops.map(shop => shop.id));
      for (const worker of [...state.workers,state.recruitOffer,...(state.lodge?.waiting ?? []).map(entry => entry.worker)].filter(Boolean)) {
        worker.sex = workerSex(worker);
        if (worker.workRole === 'buyer') {
          worker.workRole = workshopsById.has(worker.siteId) ? 'porter' : 'auto';
          if (worker.workRole === 'auto') worker.siteId = null;
        }
        if (worker.pendingAssignment?.role === 'buyer') worker.pendingAssignment.role = 'porter';
        if (worker.perk === 'sharpBuyer') worker.perk = null;
        if (worker.perks?.includes('sharpBuyer')) worker.perks = worker.perks.filter(id => id !== 'sharpBuyer');
        if (worker.pendingPerks?.includes('sharpBuyer')) worker.pendingPerks = worker.pendingPerks.filter(id => id !== 'sharpBuyer');
      }
      if (state.perkReveals?.some(item => item.perk === 'sharpBuyer')) state.perkReveals = state.perkReveals.filter(item => item.perk !== 'sharpBuyer');
      if (state.crews !== undefined && (!Array.isArray(state.crews) || !state.crews.every(crew => hedgehogName(crew?.name)
        && Array.isArray(crew.members) && crew.members.every(member => typeof member?.id === 'string'
          && typeof member.place === 'string' && (member.role === 'buyer' || Object.hasOwn(WORK_ROLES, member.role)))))) return null;
      for (const crew of state.crews ?? []) for (const member of crew.members) {
        if (member.role === 'buyer') member.role = 'porter';
      }
      if (state.workers.some(worker => !validPorterCargo(worker.industryCargo))) return null;
      const offer = state.recruitOffer;
      if (offer && (typeof offer.id !== 'string' || !hedgehogName(offer.name)
        || !Object.keys(DEFAULT_STATS).every(key => Number.isFinite(offer.stats?.[key])))) return null;
      migrateMarketProgress(state);
      restoreEstateWalks(state);
      state.version = 4;
      const previousGoal = BALANCE.firstLevelXp + (state.level - 1) * 2;
      if (!Number.isSafeInteger(state.xpProgress) || state.xpProgress < 0 || !Number.isSafeInteger(state.level) || state.level < 1
        || state.xpProgress >= previousGoal) return null;
      earnLevels(state, false);
      state.basketReceipt ??= null;
      restoreReceipts(state);
      state.flowers = (state.flowers ?? []).slice(0, 1);
      if (previousBalance) state.flowerAt = state.flowers.length ? 0 : state.time + BALANCE.flowerCooldown;
      state.seedPurchases ??= Math.max(0, state.trees.length + state.seeds - 1);
      if ((state.mapVersion ?? 0) < 2) {
        state.basket = moveToNewMap(state.basket);
        state.trees = state.trees.map(moveToNewMap);
        state.workers = state.workers.map(moveToNewMap);
        state.flowers = state.flowers.map(moveToNewMap).filter(flower => terrainKind(flower) === 'ground');
        if (!state.flowers.length && !state.flowerAt) spawnFlower(state);
        state.mapVersion = 2;
      }
      expireLodge(state);
      return migrateTerrain(updateBalance(state.basket ? migrateOrchard(state) : migrateFieldRules(state)));
    }
    const previous = state?.version === 1 ? state : JSON.parse(legacy);
    if (previous?.version === 1 && Array.isArray(previous.trees)) {
      const migrated = newGame();
      migrated.apples = previous.apples;
      migrated.xp = previous.xp;
      migrated.seeds = previous.seeds?.red ?? 0;
      migrated.goldSeeds = previous.seeds?.gold ?? 0;
      migrated.trees = previous.trees.map(tree => {
        const variety = tree.kind === 'gold' ? 'gold' : 'red';
        return moveToNewMap({ id: migrated.nextId++, orchardId: START_ORCHARD, variety, x: 985 + tree.x * 64, y: 596 + tree.y * 59, fruit: Math.min(VARIETIES[variety].yield, tree.fruit), readyAt: 0 });
      });
      migrated.goldDiscovered = migrated.goldSeeds > 0 || migrated.trees.some(tree => tree.variety === 'gold');
      migrated.seedPurchases = Math.max(0, migrated.trees.filter(tree => tree.variety === 'red').length + migrated.seeds - 1);
      if (previous.expanded) migrated.upgrades.push('plot1', 'plot2');
      if (previous.capacity > 2) migrated.upgrades.push('group1');
      migrated.level = previousLevel(migrated);
      if (previous.hedgehogs?.some(hedge => hedge.id === 'potato')) {
        migrated.unlocked = true;
        generateWorker(migrated);
        for (const legacyWorker of previous.hedgehogs.filter(hedge => hedge.id !== 'potato')) {
          const worker = generateWorker(migrated);
          if (previous.favorites?.includes(legacyWorker.id) && migrated.favorites.length < groupCapacity(migrated)) migrated.favorites.push(worker.id);
        }
        for (const worker of migrated.workers) {
          worker.stats = { ...DEFAULT_STATS };
          worker.stamina = staminaLimit(migrated, worker);
        }
        guide(migrated, 'Теперь я подсказываю из интерфейса, а в саду помогает мой друг. Твои деревья и яблоки на месте.', 'migration');
      }
      return migrated;
    }
  } catch { return null; }
  return null;
}

export function restoreGame(raw, legacy = null) {
  return readGame(raw, legacy) ?? newGame();
}

export function importGame(raw) {
  const state = readGame(raw, null);
  const validPlot = orchard => {
    const plot = orchard.plot;
    return plot && [plot.x, plot.y, plot.width, plot.height].every(Number.isFinite) && plot.width > 0 && plot.height > 0
      && (!isBerryOrchard(orchard.id) || [plot.water?.x, plot.water?.y].every(Number.isFinite));
  };
  if (!state || ![state.time, state.apples, state.xp, state.level, state.seeds, state.random, state.nextId].every(value => Number.isFinite(value) && value >= 0)
    || !state.level || !Array.isArray(state.jobs) || !Array.isArray(state.favorites) || !Array.isArray(state.deliveries)
    || !state.orchards.length || new Set(state.orchards.map(orchard => orchard.id)).size !== state.orchards.length
    || !state.orchards.every(orchard => orchardName(orchard.id) && Array.isArray(orchard.ready)
      && (!(isPurchasedGarden(orchard.id) || (isBerryOrchard(orchard.id) && orchard.id !== BERRY_ORCHARD)) || validPlot(orchard))
      && [orchard.basket?.x, orchard.basket?.y, orchard.fill?.red, orchard.fill?.gold, orchard.basketLevel, orchard.irrigationLevel].every(Number.isFinite))
    || !state.workers.every(worker => Object.hasOwn(WORK_ROLES, worker.workRole) && orchardById(state, worker.orchardId)
      && typeof worker.name === 'string' && [worker.x, worker.y, worker.stamina].every(Number.isFinite)
      && Object.keys(DEFAULT_STATS).every(id => Number.isFinite(worker.stats?.[id])))
    || !state.trees.every(tree => Object.hasOwn(VARIETIES, tree.variety) && orchardById(state, tree.orchardId)
      && [tree.x, tree.y, tree.fruit].every(Number.isFinite) && (tree.readyAt === null || Number.isFinite(tree.readyAt)))
    || !state.jobs.every(job => ['manual', 'pick', 'delivery', 'transfer', 'rest', 'scout', ...TRADE_ROLES].includes(job.kind)
      && orchardById(state, job.orchardId) && Array.isArray(job.workers)
      && job.workers.every(id => state.workers.some(worker => worker.id === id))
      && (job.kind !== 'digClay' || job.phase === 'toBank' || job.phase === 'return' && Number.isSafeInteger(job.amount) && job.amount > 0)
      && (job.kind === 'manual' ? job.carrier && job.route && job.cargo : job.workers.length > 0))) return null;
  return state;
}

export function readStoredGame(storage) {
  const raw = storage?.getItem(SAVE_KEY) ?? storage?.getItem(ORCHARD_SAVE) ?? storage?.getItem(PREVIOUS_SAVE) ?? null;
  const legacy = storage?.getItem(OLD_SAVE) ?? null;
  const game = readGame(raw,legacy);
  return { game, damaged:!game && (raw !== null || legacy !== null) };
}

export function loadGame(storage) {
  return readStoredGame(storage).game ?? newGame();
}

export { PLOTS, START_BASKET, BALANCE, UPGRADES, HEDGE_NAME_LIMIT };
