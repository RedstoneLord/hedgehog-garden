import {trackForecast} from './forecast-telemetry.js';
import { nativeShipmentIndex } from './native-engine.js';
import { contractSlot, isTerminal, receiveContractCargo, remainingContract, terminalReward } from './contracts.js';
import { CONTRACT_BALANCE, CONTRACT_OFFERS, ESTATE_MODERN, PRODUCED_GOODS, ROBOTICS, TRADE_ROADS, LATE_UPGRADE_BALANCE } from './config.js';
import { PATH_BALANCE, INDUSTRY_BALANCE as rules, FARM_BALANCE, RECRUITMENT, COAL_SITES, PRODUCTION_PRICE,
  JAR_PRICE, ROAD_PRICE, WAREHOUSE_UPGRADES, CELLAR_GOODS, BUILDINGS, GOODS, RECIPES, STATION_UPGRADES, MINERAL_SUPPLY,
  TRACTOR_SECONDS_PER_FUEL as secondsPerFuel } from './config.js';
import { shelfRoom, stallStockTarget, stallCapacity } from './market-storage.js';
import { canImproveFactoryBatch, freightPerkBonus, movementPerks, perkEffect, uniqueWork, workerPerks } from './perks.js';
import { depositScientist, researchUnlocked, SCIENTIST_GOODS, SCIENTIST_TARGET, scientistDemand, scientistStall } from './commission.js';
import { fuelCapacity, hasResearch, researchSite, researchSites } from './research.js';
import { EXPEDITION_CROPS, HOUSE, skilledWorkRate, takeReady } from './orchard.js';
import { canWalkStraight, closestRoadSegment, distance, findRoute, findFreightRoute, followRoute, projectRoad, roadGap, routeTo } from './routes.js';
import { riverDistance, roadDistance, terrainKind, WORLD } from './terrain.js';
import { recordReceipt } from './resource-receipts.js';
import { hasDiscovery } from './expeditions.js';
import { recordWork } from './worker-records.js';
import { observeWorkshopBatch, workerOnDuty } from './robot-memory.js';

export { PRODUCED_GOODS };
export const tractorFuelSeconds = state => secondsPerFuel / (state.upgrades.includes('efficientEngines') ? LATE_UPGRADE_BALANCE.tractorFuelFactor : 1);
export function recipeUnlocked(state, key) {
  if (!Object.hasOwn(RECIPES,key)) return false;
  const { commission, research } = RECIPES[key];
  return (!commission || researchUnlocked(state)) && (!research || hasResearch(state,research)
    || state.research?.legacyRecipes?.includes(key) === true);
}
export const INDUSTRY_ROLES = ['maker', 'miner', 'driver', 'porter', 'courier', 'researcher', 'operator'];
export const FREIGHT_WORKPLACE = 'freight-network';
const buildingGroups = { workshop: 'workshops', mine: 'mines', house: 'houses', warehouse: 'warehouses', tractor: 'tractors', truckStop:'truckStops', riverPort:'riverPorts' };

export function newIndustry() {
  return { unlocked: false, wheatSeeds: 0, stock: {}, houses: [], warehouses: [], workshops: [], mines: [], tractors: [], roads: [], truckStops:[], riverPorts:[],
    knownProducts: [], knownGoods: [], producedGoods: [], deliveries: 0, logisticsVersion: 1, priority: {}, paused: {}, reserves:{} };
}
export const extraHouseCapacity = state => rules.housing.additional + (hasResearch(state,'expandedBeds') ? rules.housing.expandedBeds : 0) + (hasResearch(state,'rowHousing') ? rules.housing.rowHousing : 0);
export const housingCapacity = state => rules.housing.first + extraHouseCapacity(state) * state.industry.houses.length
  + (hasResearch(state,'expandedBeds') ? rules.housing.expandedBeds : 0);
export const buildingPrice = (state, kind) => {
  const item = BUILDINGS[kind];
  const count = state.industry[buildingGroups[kind]].length;
  const taper = item.taper;
  if (taper && count > taper.startCount) {
    const progress = (count - taper.startCount) / taper.steps;
    return Math.ceil(taper.price * (taper.target / taper.price) ** progress);
  }
  return Math.ceil(item.price * item.growth ** count);
};
export const upgradeWorkshopPrice = shop => shop.level === 1 ? rules.station.tier2Price : rules.station.factoryPrice;
export const stockCount = (state, key) => key === 'apples' ? state.apples
  : key === 'berries' ? state.trade.berries : state.industry?.stock[key] ?? 0;
const localStorageSites = state => [...state.industry.houses, ...(state.industry.warehouses ?? [])];
export const housesFor = state => [HOUSE, ...state.industry.houses];
export const homesFor = state => [HOUSE, ...localStorageSites(state)];
export const isStockSite = site => site?.kind === 'house' || site?.kind === 'warehouse';
export const storageLabel = site => site.kind === 'warehouse' ? `Склад ${site.number}` : site.id ? `Дом ${site.number}` : 'Первый дом';
export const homeId = home => home?.id ?? 'house';
export const freightReserve = (state, id) => state.industry.reserves?.[id] ?? 0;
export function homeStock(state, home, key) {
  if (home?.id) return home.stock?.[key] ?? 0;
  return Math.max(0, stockCount(state, key) - localStorageSites(state).reduce((sum, site) => sum + (site.stock?.[key] ?? 0), 0));
}
export function rememberGood(state, key) {
  if (key === 'apples' || !Object.hasOwn(GOODS, key)) return;
  const known = state.industry.knownGoods ??= [];
  if (!known.includes(key)) known.push(key);
}

export function rememberProduction(state, key) {
  const goods = state.industry.producedGoods ??= [];
  if (!goods.includes(key)) goods.push(key);
}

export function discoveredGoods(state) {
  const known = new Set(['apples', ...(state.industry.knownGoods ?? []), ...state.industry.knownProducts]);
  if (state.trade.berryKnown || state.trade.berryFarm) known.add('berries');
  if (state.industry.unlocked) known.add('jars');
  if (state.industry.unlocked && state.trade.berryFarm) known.add('wheat');
  if (state.industry.mines.length) known.add('coal');
  if (hasResearch(state, 'biofuel')) known.add('biofuel');

  const storage = [...state.industry.workshops.flatMap(site => [site.inputs, site.output]),
    ...state.trade.stalls.map(stall => stall.stock), ...researchSites(state).map(site => site.stock), state.scientist?.bank, state.scientist?.intake];
  if (state.industry.mines.some(mine => mine.fuel > 0) || state.industry.tractors.some(tractor => tractor.tank > 0)) known.add('fuel');
  return Object.keys(GOODS).filter(key => known.has(key) || stockCount(state, key) > 0 || storage.some(stock => (stock?.[key] ?? 0) > 0));
}

export function adjustStock(state, key, amount, home) {
  if (!amount) return;
  if (amount > 0 || stockCount(state, key) > 0) rememberGood(state, key);
  if (home?.id) {
    home.stock ??= {};
    home.stock[key] = (home.stock[key] ?? 0) + amount;
  } else if (home === undefined && amount < -homeStock(state, HOUSE, key)) {
    let remaining = -amount - homeStock(state, HOUSE, key);
    for (const site of localStorageSites(state)) {
      const debit = Math.min(remaining, homeStock(state, site, key));
      if (!debit) continue;
      site.stock[key] -= debit;
      remaining -= debit;
    }
  }
  if (key === 'apples') state.apples += amount;
  else if (key === 'berries') state.trade.berries += amount;
  else state.industry.stock[key] = stockCount(state, key) + amount;
  if (amount > 0) recordReceipt(state, homeId(home), GOODS[key].icon, amount);
}

export function nearestHome(state, point, key, reserve = 0, housingOnly = false, quantity = 1) {
  const candidates = housingOnly ? housesFor(state) : homesFor(state);
  if (candidates.length === 1 && !key) return HOUSE;
  const homes = candidates.filter(home => !key || homeStock(state,home,key) >= quantity + Math.max(freightReserve(state,homeId(home)),home.id ? 0 : reserve))
    .sort((a, b) => distance(point, a) - distance(point, b));
  return homes.find(home => canWalkStraight(point, home) || findRoute(point, home, state.industry.roads)) ?? (key ? null : HOUSE);
}

const tuning = (site, key) => site.improvements?.[key] ?? 0;
export const stationCapacity = (site,state) => rules.station.baseCapacity + rules.station.storageUpgrade * tuning(site, 'buffer') + (state && hasResearch(state,'modular') ? rules.station.modularBonus : 0);
export const stationUpgradePrice = (site, key) => STATION_UPGRADES[key].cost * (1 + tuning(site, key));
export const stationUpgradeLimit = (site, key) => site.level === 3 && key !== 'efficiency'
  ? rules.station.factoryImprovementMax : rules.station.normalImprovementMax;
export const factoryReady = shop => shop.level === 2 && ['speed','yield','buffer'].every(key => tuning(shop, key) > 0);

export function migrateLogistics(state) {
  const { industry } = state;
  for (const home of localStorageSites(state)) home.stock ??= {};
  for (const key of Object.keys(GOODS)) {
    if (localStorageSites(state).reduce((sum, home) => sum + (home.stock[key] ?? 0), 0) > stockCount(state, key)) return false;
  }
  if (industry.logisticsVersion === 1) return true;
  for (const mine of industry.mines) mine.refineAt = null;
  industry.logisticsVersion = 1;
  return true;
}

export function industryStations(state) {
  return [...state.industry.workshops, ...state.industry.mines, ...state.industry.tractors, ...(state.industry.truckStops ?? []), ...(state.industry.riverPorts ?? []), ...localStorageSites(state)];
}
export function industryWorkplaces(state) {
  const sites = industryStations(state).filter(site => !isStockSite(site) && !isTerminal(site)).map((site) => ({
    ...site, industryId: site.id, icon: BUILDINGS[site.kind].icon,
    label: `${industryStationName(site)} ${site.number}`,
    roles: site.riverMill ? ['porter'] : site.kind === 'workshop' ? ['maker', 'porter']
      : site.kind === 'mine' ? ['miner', 'porter'] : ['driver'],
  }));
  if (state.industry.unlocked) sites.push({ id:FREIGHT_WORKPLACE, industryId:FREIGHT_WORKPLACE, label:'Доставка по хозяйству', icon:'crate', roles:['courier'] });
  return sites;
}
export const industrySite = (state, id) => industryStations(state).find(site => site.id === id);
export const industryStationName = site => site.riverMill ? 'Водяная мельница' : site.level === 3 ? 'Фабрика' : BUILDINGS[site.kind].label;

const onMap = point => Number.isFinite(point?.x) && Number.isFinite(point?.y)
  && point.x >= WORLD.x + rules.placement.mapMargin && point.x < WORLD.x + WORLD.width - rules.placement.mapMargin
  && point.y >= WORLD.y + rules.placement.mapMargin && point.y < WORLD.y + WORLD.height - rules.placement.mapMargin;
const coalSite = point => COAL_SITES.find(site => distance(point, site) <= rules.mine.selectRadius);
const nearRoad = (state, point, range) => roadDistance(point) <= range || state.industry.roads.some(road => roadGap(road,point) <= range);
export function warehouseUpgradeAvailable(state, site, key) {
  return site?.kind === 'warehouse' && Object.hasOwn(WAREHOUSE_UPGRADES,key) && !site.extras?.[key]
    && hasDiscovery(state,WAREHOUSE_UPGRADES[key].discovery) && state.trade.coins >= WAREHOUSE_UPGRADES[key].cost
    && (key !== 'roadsideDepot' || nearRoad(state,site,rules.warehouse.roadsideReach));
}
export const loadingBayBonus = (state, worker) => state.industry.warehouses.some(warehouse =>
  warehouse.extras?.loadingBay && distance(worker,warehouse) < rules.warehouse.bayRadius) ? rules.warehouse.baySpeed : 1;
export const roadUpgradePrice = (state, road) => Math.ceil(rules.road.upgradeMultiplier * ROAD_PRICE * distance(road.from,road.to) / rules.road.priceLength
  * (hasDiscovery(state,'survey') ? rules.road.surveyMultiplier : 1) * (state.upgrades.includes('gravelShoulder') ? ESTATE_MODERN.roadPavingDiscount : 1));
const publicRoadSegments = TRADE_ROADS.flatMap(path => path.slice(1).map(([x,y],index) =>
  ({from:{x:path[index][0],y:path[index][1]},to:{x,y}})));

export function snapRoadPoint(state, point) {
  const anchors = [...industryStations(state),...state.orchards.map(orchard => orchard.basket),
    ...[...state.industry.roads,...publicRoadSegments].map(road => projectRoad(point,road))];
  return anchors.filter(anchor => distance(point,anchor) <= ESTATE_MODERN.roadSnap).sort((a,b) => distance(a,point)-distance(b,point))[0] ?? point;
}

export function roadUnderPointer(state,point) {
  return state.industry.roads.filter(road => road.level === 1 && roadGap(road,point) <= ESTATE_MODERN.roadClick)
    .sort((a,b) => roadGap(a,point)-roadGap(b,point))[0];
}

export function roadPlan(state, from, to) {
  const length = distance(from,to);
  const cost = Math.ceil(ROAD_PRICE * length / rules.road.priceLength);
  const problem = !onMap(from) || !onMap(to) ? 'За границей участка'
    : length < rules.road.minLength ? 'Слишком короткий отрезок' : length > rules.road.maxLength ? 'Слишком длинный отрезок'
    : !canWalkStraight(from,to) ? 'Здесь дорогу прерывает вода'
    : state.industry.roads.some(road => roadGap(road,from) < rules.road.overlapDistance && roadGap(road,to) < rules.road.overlapDistance) ? 'Здесь уже есть дорога'
    : state.trade.coins < cost ? 'Не хватает монет' : null;
  return { length, cost, problem, secondsSaved:(length/ESTATE_MODERN.previewStride)*(1-1/PATH_BALANCE.roadSpeed),
    connects: industryStations(state).filter(site => roadGap({from,to},site) <= rules.road.tractorAccess).length };
}
export function buildingSite(state, kind, point, plots) {
  if (!onMap(point) || !Object.hasOwn(BUILDINGS, kind)) return null;
  const site = kind === 'mine' ? coalSite(point) : point;
  if (!site || terrainKind(site) === 'river' || (kind !== 'tractor' && terrainKind(site) !== 'ground')
    || (kind === 'tractor' && roadDistance(site) > rules.road.tractorAccess && !state.industry.roads.some(road => roadGap(road, site) < rules.road.tractorAccess))
    || kind === 'truckStop' && !nearRoad(state,site,CONTRACT_BALANCE.roadReach)
    || kind === 'riverPort' && riverDistance(site) > CONTRACT_BALANCE.bankReach
    || distance(site, HOUSE) < rules.placement.houseGap
    || plots.some(plot => site.x > plot.x - rules.placement.plotMargin && site.x < plot.x + plot.width + rules.placement.plotMargin
      && site.y > plot.y - rules.placement.plotMargin && site.y < plot.y + plot.height + rules.placement.plotMargin)
    || [...industryStations(state), ...state.trade.stalls].some(other => distance(site, other) < rules.placement.stationGap)
    || (kind !== 'mine' && coalSite(site))) return null;
  return { x: site.x, y: site.y };
}

function notify(state, text, symbol) {
  state.notice = { text, symbol, at: state.time, serial: state.nextId++ };
}

export const baseBatchAmount = (state, shop, key) => RECIPES[key].amount + tuning(shop, 'yield') * rules.station.baseYieldUpgrade
  + (state.upgrades.includes('largerBatches') ? rules.station.largerBatchBonus : 0)
  + (key === 'fuel' && state.upgrades.includes('efficientFuel') ? rules.station.efficientFuelBonus : 0);
const outputRoom = (state, shop) => stationCapacity(shop,state) - Object.values(shop.output).reduce((sum, qty) => sum + qty, 0) - (shop.sideBatch?.amount ?? 0);

export function canCraft(state, shop, key, manual = false) {
  if (!shop || shop.kind !== 'workshop' || shop.batch || (shop.riverMill && key !== 'flour') || !manual && (shop.setupUntil ?? 0) > state.time || !recipeUnlocked(state,key)) return false;
  const recipe = RECIPES[key];
  return shop.level >= recipe.level && baseBatchAmount(state,shop,key) <= outputRoom(state,shop)
    && Object.entries(recipe.needs).every(([item, qty]) => {
      const missing = qty - (shop.inputs[item] ?? 0);
      const home = manual && missing > 0 && nearestHome(state,shop,item,0,false,missing);
      const stored = home ? homeStock(state, home, item) : 0;
      return missing <= stored;
    });
}
function startBatch(state, shop, key, method, worker) {
  const manual = method === 'manual';
  const needsFuel = method === 'factory' && !shop.electric && key !== 'fuel'
    && (!tuning(shop, 'efficiency') || !shop.fuelCoast);
  if (!canCraft(state, shop, key, manual) || method === 'factory' && shop.electric && !shop.power || (needsFuel && !shop.inputs.fuel)) return false;
  const recipe = RECIPES[key];
  for (const [item, qty] of Object.entries(recipe.needs)) {
    const local = Math.min(qty, shop.inputs[item] ?? 0);
    if (local > 0) rememberGood(state, item);
    shop.inputs[item] = (shop.inputs[item] ?? 0) - local;
    if (local < qty) adjustStock(state,item,local - qty,nearestHome(state,shop,item,0,false,qty-local));
  }
  if (needsFuel) {
    rememberGood(state, 'fuel');
    shop.inputs.fuel--;
  }
  if (method === 'factory' && key !== 'fuel') shop.fuelCoast = needsFuel;
  const stakhanov = workerPerks(worker).includes('batchMaster');
  const speed = (method === 'factory' ? rules.crafting.factorySpeed : method === 'worker' ? rules.crafting.workerSpeed : 1) * (shop.riverMill && key === 'flour' ? rules.crafting.millSpeed : 1) *
    (1 + rules.station.baseSpeedUpgrade * tuning(shop, 'speed')) * (method === 'factory' && hasResearch(state,'factoryEfficiency') ? rules.crafting.efficientFactorySpeed : 1) * (state.upgrades.includes('batchCraft') ? rules.crafting.batchCraftSpeed : 1) *
    (state.upgrades.includes('packingLine') ? rules.crafting.packingLineSpeed : 1) * (state.upgrades.includes('furnaceCrew') ? rules.crafting.furnaceCrewSpeed : 1) * (key === 'fuel' && state.upgrades.includes('coalKiln') ? rules.crafting.coalKilnSpeed : 1)
    * (state.upgrades.includes('assemblyCalibration') ? LATE_UPGRADE_BALANCE.craftSpeed : 1);
  const amount = Math.min(outputRoom(state,shop), Math.floor(baseBatchAmount(state,shop,key) * (stakhanov ? rules.crafting.stakhanovYield : 1)) + perkEffect(worker,'batch'));
  if (key === shop.recipe) observeWorkshopBatch(state,shop,key,needsFuel ? { ...recipe.needs, fuel:1 } : recipe.needs);
  if (manual) state.industry.firstManualBatch = true;
  shop.batch = { key, method, amount, until: state.time + recipe.ms * (stakhanov ? rules.crafting.stakhanovTime : 1) * perkEffect(worker,'craft',1) / (speed * skilledWorkRate(worker,'dexterity',rules.crafting.dexterityRate)) };
  if (worker) shop.batch.workerId = worker.id;
  return true;
}

const storedMineGoods = ['fuel','copper','quartz','coal'];
export const mineOutput = mine => Object.fromEntries(storedMineGoods.filter(key => mine[key] > 0).map(key => [key,mine[key]]));

function collectMineMinerals(state, mine) {
  for (const key of ['copper','quartz']) {
    const rule = MINERAL_SUPPLY[key];
    if (!hasResearch(state,rule.project) || (mine[key] ?? 0) >= stationCapacity(mine,state)) continue;
    if (rule.chance !== undefined) {
      state.mineralRandom = (Math.imul(state.mineralRandom ?? state.random,1664525) + 1013904223) >>> 0;
      if (state.mineralRandom / 4294967296 >= rule.chance) continue;
    }
    const amount = Math.min(rule.amount,stationCapacity(mine,state) - (mine[key] ?? 0));
    mine[key] = (mine[key] ?? 0) + amount;
    rememberGood(state,key);
    rememberProduction(state,key);
    recordReceipt(state,mine.id,GOODS[key].icon,amount);
  }
}

const baseCoal = mine => rules.mine.baseYield + rules.mine.yieldUpgrade * tuning(mine,'yield');
export const canMine = (state,mine) => mine?.kind === 'mine' && !mine.mineAt && mine.coal + baseCoal(mine) <= stationCapacity(mine,state);
function startMining(state,mine,worker) {
  if (!canMine(state,mine)) return false;
  mine.mineAt = state.time + rules.mine.timeMs * perkEffect(worker,'mine',1) / ((1 + rules.station.baseSpeedUpgrade * tuning(mine,'speed')) * skilledWorkRate(worker,'strength',rules.mine.strengthRate));
  // Keep the miner's bonus if they rest, change job, or reload before the cycle ends.
  let yieldFactor = 1;
  if (workerPerks(worker).includes('stoneListener')) {
    state.miningRandom = (Math.imul(state.miningRandom ?? state.random,1664525) + 1013904223) >>> 0;
    if (state.miningRandom / 4294967296 < rules.mine.strikeChance) yieldFactor = rules.mine.strikeMultiplier;
  }
  mine.pendingCoal = Math.min(stationCapacity(mine,state) - mine.coal, (baseCoal(mine) + perkEffect(worker,'coal')) * yieldFactor);
  if (worker) mine.minerId = worker.id;
  return true;
}

export function startRobotProduction(state, site, kind, id) {
  if (!site || state.industry.paused[site.id] || kind === 'craft' && site.automatic === false) return false;
  if (state.workers.some(worker => worker.siteId === site.id && worker.workRole === (kind === 'craft' ? 'maker' : 'miner')
    && workerOnDuty(worker))) return false;
  if (kind === 'craft') {
    if (site.level === 3 || site.riverMill) {
      if (!site.batch || site.batch.robotId || site.batch.workerId) return false;
      site.batch.until = state.time + (site.batch.until - state.time) * ROBOTICS.assistedBatchFactor;
    } else if (!startBatch(state,site,site.recipe,'robot')) return false;
    site.batch.robotId = id;
    return true;
  }
  if (!startMining(state,site)) return false;
  site.mineRobot = id;
  return true;
}

export function robotTractorTrip(state, tractor) {
  if (tractor.trip || state.industry.paused[tractor.id]
    || state.workers.some(worker => worker.siteId === tractor.id && worker.workRole === 'driver' && workerOnDuty(worker))) return null;
  const trip = chooseDelivery(state,tractor);
  if (!trip) return null;
  const roads = state.industry.roads;
  const stretches = [[tractor,trip.from],[trip.from,trip.toPoint]];
  if (trip.nextDrop) stretches.push([trip.toPoint,trip.nextDrop.toPoint]);
  let length = 0;
  for (const [from,to] of stretches) {
    const route = findFreightRoute(from,to,roads);
    if (!route) return null;
    const points = routeTo(from,to,route).points;
    length += points.reduce((total,point,index) => total + distance(points[index-1] ?? from,point),0);
  }
  const seconds = length / rules.tractor.speed;
  return tractor.tank > rules.tractor.emptyTank + seconds / tractorFuelSeconds(state) ? {...trip,workMs:seconds * 1000} : null;
}

export const industryActions = {
  unlockProduction(state) {
    if (!state.trade.permit || state.industry.unlocked || state.trade.coins < PRODUCTION_PRICE) return false;
    state.trade.coins -= PRODUCTION_PRICE;
    state.industry.unlocked = true;
    state.industry.wheatSeeds += FARM_BALANCE.productionWheatSeeds;
    state.guide = { key: 'production', serial: state.nextId++, text: 'Поставь мастерскую и выбери рецепт. Ёжик сможет готовить по этому рецепту. На ферме теперь можно посадить пшеницу. Для топлива ищи месторождения в северных горах.' };
    return true;
  },
  buildIndustry(state, { kind, point }, { plots }) {
    if (!state.trade.permit || (!state.industry.unlocked && kind !== 'house')) return false;
    const location = buildingSite(state, kind, point, plots);
    if (!location) return false;
    const price = buildingPrice(state, kind);
    if (state.trade.coins < price) return false;
    state.trade.coins -= price;
    const group = state.industry[buildingGroups[kind]];
    const site = { ...location, id: `${kind}:${state.nextId++}`, kind, number: group.length + 1 };
    if (kind === 'workshop') Object.assign(site, { level: 1, recipe: 'slices', automatic: true, batch: null, inputs: {}, output: {} });
    if (isStockSite(site)) site.stock = {};
    if (kind === 'mine') Object.assign(site, { fuel: 0, coal: 0 });
    if (kind === 'tractor') site.trip = null;
    group.push(site);
    notify(state, `${BUILDINGS[kind].label} готов к работе.`, BUILDINGS[kind].icon);
    return true;
  },
  upgradeWorkshop(state, { id }) {
    const shop = industrySite(state, id);
    if (shop?.kind !== 'workshop' || shop.riverMill || shop.level >= 3 || (shop.level === 2 && !factoryReady(shop))) return false;
    const price = upgradeWorkshopPrice(shop);
    if (state.trade.coins < price) return false;
    state.trade.coins -= price;
    shop.level++;
    if (shop.level === 3) {
      for (const worker of state.workers.filter(worker => worker.siteId === id && worker.workRole === 'maker')) {
        worker.siteId = null;
        worker.workRole = 'auto';
      }
    }
    notify(state, shop.level === 3 ? 'Фабрика работает на топливе.' : 'Открыты новые рецепты.', 'table');
    return true;
  },
  upgradeStation(state, { id, key }) {
    const site = industrySite(state, id);
    if (!site || !['mine','workshop'].includes(site.kind) || !Object.hasOwn(STATION_UPGRADES, key)
      || (key === 'efficiency' && site.level !== 3) || tuning(site, key) >= stationUpgradeLimit(site, key)) return false;
    const cost = stationUpgradePrice(site, key);
    if (state.trade.coins < cost) return false;
    state.trade.coins -= cost;
    site.improvements ??= {};
    site.improvements[key] = tuning(site, key) + 1;
    return true;
  },
  setFreight(state, { id, priority, paused, reserve }) {
    if (id !== 'house' && !industrySite(state, id) && !state.trade.stalls.some(stall => `stall:${stall.id}` === id)) return false;
    if ([1, 2, 3].includes(priority)) state.industry.priority[id] = priority;
    else if (typeof paused === 'boolean') state.industry.paused[id] = paused;
    else if (Number.isSafeInteger(reserve) && reserve >= 0 && reserve <= rules.maxFreightReserve) (state.industry.reserves ??= {})[id] = reserve;
    else return false;
    return true;
  },
  upgradeWarehouse(state, { id, key }) {
    const site = industrySite(state,id);
    if (!warehouseUpgradeAvailable(state,site,key)) return false;
    state.trade.coins -= WAREHOUSE_UPGRADES[key].cost;
    (site.extras ??= {})[key] = true;
    return true;
  },
  useProvisions(state) {
    if (!stockCount(state, 'provisions')) return false;
    const crew = state.workers.filter(worker => worker.sleepUntil === null && worker.stamina < rules.provisions.tiredThreshold);
    if (!crew.length) return false;
    adjustStock(state, 'provisions', -1);
    for (const worker of crew) worker.stamina = Math.min(rules.provisions.limit, worker.stamina + rules.provisions.restored);
    notify(state, 'Паёк восстановил силы уставшей команды.', 'bread');
    return true;
  },
  chooseRecipe(state, { id, key }) {
    const shop = industrySite(state, id);
    if (shop?.kind !== 'workshop' || shop.riverMill || !recipeUnlocked(state,key) || RECIPES[key].level > shop.level || shop.recipe === key) return false;
    shop.recipe = key;
    const maker = state.workers.find(worker => worker.siteId === shop.id && worker.workRole === 'maker');
    shop.setupUntil = state.time + ESTATE_MODERN.workshopSetupMs * (hasResearch(state,'quickFixture') ? ESTATE_MODERN.quickSetupFactor : 1)
      * (state.upgrades.includes('toolRoll') ? ESTATE_MODERN.toolRollFactor : 1) * perkEffect(maker,'setup',1);
    return true;
  },
  toggleWorkshop(state, { id }) {
    const shop = industrySite(state, id);
    if (shop?.kind !== 'workshop') return false;
    shop.automatic = shop.automatic === false;
    return true;
  },
  convertRiverMill(state, { id }) {
    const shop = industrySite(state,id);
    if (!hasDiscovery(state,'mill') || shop?.kind !== 'workshop' || shop.level !== 1 || shop.batch || shop.riverMill
      || riverDistance(shop) > rules.crafting.millRange || state.trade.coins < rules.crafting.millPrice) return false;
    state.trade.coins -= rules.crafting.millPrice;
    shop.riverMill = true;
    shop.recipe = 'flour';
    for (const worker of state.workers.filter(worker => worker.siteId === id && worker.workRole === 'maker')) worker.workRole = 'porter';
    return true;
  },
  craft(state, { id, key }) {
    return startBatch(state, industrySite(state, id), key, 'manual');
  },
  buyJars(state, { amount = rules.defaultJarPurchase }) {
    if (!state.industry.unlocked || !rules.jarPurchaseSizes.includes(amount) || state.trade.coins < amount * JAR_PRICE) return false;
    state.trade.coins -= amount * JAR_PRICE;
    adjustStock(state, 'jars', amount);
    rememberProduction(state,'jars');
    return true;
  },
  buyWheatSeed(state) {
    if (!state.industry.unlocked || !state.trade.berryFarm || state.trade.coins < FARM_BALANCE.wheatSeedPrice) return false;
    state.trade.coins -= FARM_BALANCE.wheatSeedPrice;
    state.industry.wheatSeeds++;
    return true;
  },
  takeIndustryStock(state, { id }) {
    const site = industrySite(state, id);
    if (!site || !['mine','workshop'].includes(site.kind)) return false;
    const home = nearestHome(state, site);
    let room = rules.station.manualTransfer;
    const output = site.kind === 'mine' ? site : site.output;
    for (const item of site.kind === 'mine' ? storedMineGoods : Object.keys(output)) {
      const reserved = state.industry.tractors.reduce((sum, { trip }) => sum
        + (trip?.source === id && trip.item === item && !trip.loaded ? trip.amount : 0), 0);
      const amount = Math.min(room, Math.max(0, (output[item] ?? 0) - reserved));
      if (!amount) continue;
      adjustStock(state, item, amount, home);
      output[item] -= amount;
      room -= amount;
    }
    if (room < rules.station.manualTransfer && site.kind === 'workshop') state.industry.firstWorkshopDelivery = true;
    return room < rules.station.manualTransfer;
  },
  mineCoal(state, { id }) {
    return startMining(state,industrySite(state,id));
  },
  makeFuel(state, fields) {
    return industryActions.mineCoal(state, fields);
  },
  buildRoad(state, { from, to }) {
    if (!state.industry.unlocked || !onMap(from) || !onMap(to)) return false;
    const { cost, problem } = roadPlan(state,from,to);
    if (problem) return false;
    state.trade.coins -= cost;
    state.industry.roads.push({ id: state.nextId++, from: { x: from.x, y: from.y }, to: { x: to.x, y: to.y }, level: 1 });
    return true;
  },
  upgradeRoad(state, { id }) {
    const road = state.industry.roads.find(item => item.id === id);
    if (!state.industry.unlocked || !road || road.level > 1) return false;
    const cost = roadUpgradePrice(state,road);
    if (state.trade.coins < cost) return false;
    state.trade.coins -= cost;
    road.level = 2;
    return true;
  },
  paveRoad(state, { point }) {
    if (!state.industry.unlocked || !onMap(point) || roadDistance(point) > rules.road.paveReach) return false;
    const segment = closestRoadSegment(point);
    if (!segment) return false;
    const { from, to } = segment;
    const length = distance(from, to);
    const vx = (to.x - from.x) / length, vy = (to.y - from.y) / length;
    const t = Math.max(0, Math.min(length, (point.x - from.x) * vx + (point.y - from.y) * vy));
    const start = Math.max(0, t - rules.road.paveHalfLength), end = Math.min(length, t + rules.road.paveHalfLength);
    const a = { x: from.x + start * vx, y: from.y + start * vy };
    const b = { x: from.x + end * vx, y: from.y + end * vy };
    if (state.trade.coins < roadPlan(state,a,b).cost + roadUpgradePrice(state,{from:a,to:b})) return false;
    if (!industryActions.buildRoad(state, { from: a, to: b })) return false;
    return industryActions.upgradeRoad(state, { id: state.industry.roads.at(-1).id });
  },
};

const freightLoads = freight => freight ? [freight,...(freight.more ?? [])] : [];
export function* freightShipments(state) {
  for (const { trip, fuelWaitAt } of state.industry.tractors) if (trip) yield {trip,loaded:!!trip.loaded,fuelWait:fuelWaitAt !== undefined};
  for (const { freight } of state.workers) for (const trip of freightLoads(freight)) yield {trip,loaded:!!freight.loaded};
  for (const { task } of state.robotics?.units ?? []) if (task?.kind === 'freight' && !task.recovery) yield {trip:task,loaded:task.loaded};
}

function pickupReservations(state) {
  const amounts = new Map();
  for (const {trip,loaded} of freightShipments(state)) {
    if (loaded) continue;
    const key = `${trip.source}/${trip.item}`;
    amounts.set(key,(amounts.get(key) ?? 0)+trip.amount);
  }
  return amounts;
}

// One coherent index per dispatch pass. There can be hundreds of
// destination/item queries in a large market, but the reservations do
// not change while a single offer list is being constructed.
export function freightIndex(state) {
  const shipments=[...freightShipments(state)];
  const active=trip=>trip.contract===undefined||state.contracts?.active[trip.to]?.serial===trip.contract;
  const native=nativeShipmentIndex(shipments,active);
  if(native)return native;
  const reserved=new Map(),incoming=new Map();
  const add=(table,site,item,amount)=>{
    const key=`${site}/${item}`;
    table.set(key,(table.get(key)??0)+amount);
  };
  for(const {trip,loaded} of shipments) {
    if(!loaded)add(reserved,trip.source,trip.item,trip.amount);
    if(!active(trip))continue;
    add(incoming,trip.to,trip.item,trip.amount-(trip.nextDrop?.amount??0));
    if(trip.nextDrop)add(incoming,trip.nextDrop.to,trip.item,trip.nextDrop.amount);
  }
  return {reserved:(site,item)=>reserved.get(`${site}/${item}`)??0,incoming:(site,item)=>incoming.get(`${site}/${item}`)??0};
}

function sourceStock(state, site, item) {
  if (!site) return 0;
  return site.kind === 'workshop' ? site.output[item] ?? 0 : site.kind === 'mine' ? site[item] ?? 0 : homeStock(state,site,item);
}
const cargoItems = cargo => cargo ? [cargo,...(cargo.more ?? [])] : [];
export function validPorterCargo(cargo) {
  return !cargo || (cargo.more === undefined || Array.isArray(cargo.more) && cargo.more.length <= 5)
    && cargoItems(cargo).every(part => part && Object.hasOwn(GOODS,part.item) && Number.isSafeInteger(part.amount) && part.amount > 0);
}
export function returnPorterCargo(state, worker) {
  if (!worker.industryCargo) return;
  const home = nearestHome(state,worker);
  for (const {item,amount} of cargoItems(worker.industryCargo)) adjustStock(state,item,amount,home);
  delete worker.industryCargo;
}
export function incomingGoods(state, id, key) {
  let amount = 0;
  for (const {trip} of freightShipments(state)) {
    if (trip.item !== key || trip.contract !== undefined && state.contracts?.active[trip.to]?.serial !== trip.contract) continue;
    if (trip.to === id) amount += trip.amount - (trip.nextDrop?.amount ?? 0);
    if (trip.nextDrop?.to === id) amount += trip.nextDrop.amount;
  }
  return amount;
}
function budget(state, store, key, incoming = (id,item) => incomingGoods(state,id,item)) {
  return (store.inputs[key] ?? 0) + incoming(store.id,key)
    + state.workers.reduce((sum,{industryCargo}) => sum + (industryCargo?.siteId === store.id
      ? cargoItems(industryCargo).reduce((total,part) => total + (part.item === key ? part.amount : 0),0) : 0),0);
}

export function workshopInputs(shop) {
  const needs = { ...RECIPES[shop.recipe].needs };
  if (shop.level === 3 && !shop.electric && shop.recipe !== 'fuel') needs.fuel = rules.crafting.factoryFuelBuffer;
  return needs;
}

function inputTarget(state, shop, needs, key) {
  return needs[key] * Math.max(rules.station.minimumInputBatches,Math.floor(stationCapacity(shop,state) / Object.values(needs).reduce((sum,value) => sum+value,0)));
}

function urgentWorkshopInputs(state, shop, needs) {
  if (shop.batch || shop.automatic === false || outputRoom(state,shop) < baseBatchAmount(state,shop,shop.recipe)) return [];
  return Object.keys(needs).filter(key => (shop.inputs[key] ?? 0) < (key === 'fuel' ? 1 : needs[key]));
}

const trailerLimit = (state, base, item, from, to, powered) => base
  + (item === 'fuel' && state.upgrades.includes('fuelCrates') ? rules.tractor.fuelCrates : 0)
  + (powered && item !== 'basket' && (from?.extras?.roadsideDepot || to?.extras?.roadsideDepot) ? rules.warehouse.trailerBonus : 0);

export function deliveryOffers(state, cargoLimit, basketCount = 0, robotGeneration = 0, index=freightIndex(state)) {
  const options = [];
  const platforms = homesFor(state);
  const sources = new Map([...platforms.map(home => [homeId(home),home]), ...state.industry.workshops.map(site => [site.id,site]),
    ...state.industry.mines.map(site => [site.id,site])]);
  const incoming = index.incoming;
  const cachedStock=new Map();
  const stock=(source,item)=>{
    const key=`${source}/${item}`;
    if(!cachedStock.has(key))cachedStock.set(key,sourceStock(state,sources.get(source),item));
    return cachedStock.get(key);
  };
  const restocking=new Map();
  for(const job of state.jobs)if(job.kind==='restock'&&job.cargo) {
    const key=`${job.stallId}/${job.cargo.key}`;
    restocking.set(key,(restocking.get(key)??0)+job.cargo.amount);
  }

  const offer = (from, to, amount, priority, item, source, destination, urgent = false) => {
    if (amount <= 0 || state.industry.paused[source] || state.industry.paused[destination]) return;
    const backlog = amount;
    const reserved = index.reserved(source,item);
    amount = item === 'basket' ? amount - reserved : Math.min(amount,stock(source,item)
      - Math.max(freightReserve(state,source),source === 'house' && item === 'apples' ? to.reserve ?? 0 : 0) - reserved);
    if (amount > 0) {
      options.push({ from:{x:from.x,y:from.y}, toPoint:{x:to.x,y:to.y}, item, source, to:destination,
        amount:Math.min(item === 'basket' ? basketCount : trailerLimit(state,cargoLimit,item,from,to,basketCount)
          + ((basketCount || robotGeneration) && isTerminal(to) && state.contracts?.awardSites?.gardenFleet
            && terminalReward(state,to,'gardenFleet') ? CONTRACT_BALANCE.majorCargoBonus : 0),amount),
        contract:state.contracts?.active[destination]?.serial, backlog, priority: priority * (state.industry.priority[destination] ?? 1), urgent });
    }
  };
  const meeting = state.scientist?.stage === 'accepted' && scientistStall(state);
  if (meeting) for (const item of Object.keys(SCIENTIST_GOODS)) {
    const need = scientistDemand(state,item);
    if (!need) continue;
    for (const home of platforms) offer(home, meeting, Math.min(homeStock(state,home,item), need), rules.freightPriority.scientist, item, homeId(home), SCIENTIST_TARGET);
    for (const shop of state.industry.workshops) offer(shop, meeting, Math.min(shop.output[item] ?? 0, need), rules.freightPriority.scientist, item, shop.id, SCIENTIST_TARGET);
    if (item === 'coal' || item === 'fuel') for (const mine of state.industry.mines) offer(mine, meeting, Math.min(mine[item], need), rules.freightPriority.scientist, item, mine.id, SCIENTIST_TARGET);
  }
  for (const terminal of [...state.industry.truckStops ?? [],...state.industry.riverPorts ?? []]) {
    const manifest = contractSlot(state,terminal);
    if (!manifest) continue;
    for (const item of Object.keys(CONTRACT_OFFERS[manifest.offer].needs)) {
      const need = Math.max(0,remainingContract(state,terminal.id,item,false)-incoming(terminal.id,item));
      if (!need) continue;
      const urgent = manifest.deadline - state.time < CONTRACT_BALANCE.departureMs[terminal.kind] * 2;
      for (const home of platforms) offer(home,terminal,need,urgent ? 7 : 4,item,homeId(home),terminal.id,urgent);
      for (const shop of state.industry.workshops) offer(shop,terminal,need,urgent ? 8 : 5,item,shop.id,terminal.id,urgent);
      for (const mine of state.industry.mines) if (storedMineGoods.includes(item)) {
        offer(mine,terminal,need,urgent ? 7 : 4,item,mine.id,terminal.id,urgent);
      }
    }
  }
  for (const generator of researchSites(state).filter(site => site.kind === 'generator')) {
    const key = generator.fuel;
    const need = fuelCapacity(state) - (generator.stock[key] ?? 0) - incoming(generator.id,key);
    if (need <= 0) continue;
    for (const home of platforms) offer(home, generator, Math.min(homeStock(state,home,key),need), rules.freightPriority.generator, key, homeId(home),generator.id);
    for (const shop of state.industry.workshops) offer(shop, generator, Math.min(shop.output[key] ?? 0,need),rules.freightPriority.generator,key,shop.id,generator.id);
    if (key === 'coal') for (const mine of state.industry.mines) offer(mine,generator,Math.min(mine.coal,need),rules.freightPriority.generator,key,mine.id,generator.id);
  }
  // A late robot can bring fuel to a parked, unstaffed tractor. Use the
  // same reservations and source reserves as all other freight.
  if (robotGeneration >= 3) for (const tractor of state.industry.tractors) {
    if (tractor.trip || tractor.tank >= ROBOTICS.tractorFuelBelow
      || state.workers.some(worker => worker.siteId === tractor.id && worker.workRole === 'driver' && workerOnDuty(worker))) continue;
    const need = Math.ceil(ROBOTICS.tractorFuelTarget - (tractor.tank ?? 0) - incoming(tractor.id,'fuel'));
    if (need <= 0) continue;
    for (const home of platforms) offer(home,tractor,need,5,'fuel',homeId(home),tractor.id,true);
    for (const shop of state.industry.workshops) offer(shop,tractor,need,5,'fuel',shop.id,tractor.id,true);
    for (const mine of state.industry.mines) offer(mine,tractor,need,5,'fuel',mine.id,tractor.id,true);
  }
  if (basketCount) for (const orchard of state.orchards) {
    if (orchard.ready.length && !state.jobs.some(job => job.orchardId === orchard.id && job.kind === 'delivery' && ['toBasket', 'load'].includes(job.phase))) {
      const home = nearestHome(state,orchard.basket);
      offer(orchard.basket,home,orchard.ready.length,rules.freightPriority.basket,'basket',orchard.id,homeId(home));
    }
  }
  for (const mine of state.industry.mines) {
    if (mine.fuel >= rules.mine.exportFuelMinimum) offer(mine, HOUSE, mine.fuel, rules.freightPriority.export, 'fuel', mine.id, 'house');
    const home = nearestHome(state,mine);
    if (mine.coal >= rules.mine.exportCoalMinimum) offer(mine, home, mine.coal, rules.freightPriority.export, 'coal', mine.id, homeId(home));
    for (const key of ['copper','quartz']) offer(mine,home,mine[key] ?? 0,rules.freightPriority.export,key,mine.id,homeId(home));
  }
  for (const cellar of state.industry.warehouses.filter(site => site.extras?.rootCellar)) {
    for (const item of CELLAR_GOODS) {
      const room = rules.warehouse.rootCellarLimit - homeStock(state,cellar,item) - incoming(cellar.id,item);
      if (room <= 0) continue;
      for (const home of platforms) {
        if (!home.extras?.rootCellar) offer(home,cellar,Math.min(room,homeStock(state,home,item)),rules.freightPriority.rootCellar,item,homeId(home),cellar.id);
      }
    }
  }
  for (const shop of state.industry.workshops) {
    for (const [item, qty] of Object.entries(shop.output)) {
      if (qty >= rules.station.minimumExport || shop.automatic === false || ['fuel','provisions'].includes(item)) {
        const home = nearestHome(state, shop);
        offer(shop, home, qty, rules.freightPriority.export, item, shop.id, homeId(home));
      }
    }
    if (shop.automatic === false || !(shop.level === 3 || shop.riverMill
      || robotGeneration >= 2 || state.workers.some(worker => worker.siteId === shop.id && worker.workRole === 'maker'))) continue;
    const inputs = workshopInputs(shop);
    const missing = urgentWorkshopInputs(state,shop,inputs);
    for (const item of Object.keys(inputs)) {
      const current = budget(state,shop,item,incoming);
      const need = Math.max(0, inputTarget(state,shop,inputs,item) - current);
      const urgent = missing.includes(item) && current < (item === 'fuel' ? 1 : inputs[item]);
      for (const home of platforms) offer(home, shop, need, rules.freightPriority.workshopStock, item, homeId(home), shop.id,urgent);
      for (const other of state.industry.workshops) {
        if (other !== shop) offer(other, shop, need, rules.freightPriority.workshopDirect, item, other.id, shop.id,urgent);
      }
      if (storedMineGoods.includes(item)) for (const mine of state.industry.mines) offer(mine, shop, need, rules.freightPriority.workshopDirect, item, mine.id, shop.id,urgent);
    }
  }
  for (const stall of state.trade.stalls) {
    const order = stall.customers.find(customer => customer.phase === 'queue')?.order;
    const stocked = state.workers.some(worker => worker.stallId === stall.id && ['restock','vendor'].includes(worker.workRole));
    const robotStock = robotGeneration >= 3 && !state.workers.some(worker => worker.stallId === stall.id && worker.workRole === 'vendor' && workerOnDuty(worker));
    if (!order?.accepted && !stocked && !robotStock) continue;
    const stallId=`stall:${stall.id}`;
    for (const item of ['apples', 'berries', ...PRODUCED_GOODS]) {
      const requested = order?.accepted || robotStock ? order?.[item] ?? 0 : 0;
      const target = stocked || robotStock && ['apples','berries'].includes(item) ? stallStockTarget(state,stall,item,requested) : requested;
      if(!target)continue;
      const inbound=incoming(stallId,item)+(restocking.get(`${stall.id}/${item}`)??0);
      const current=stall.stock[item]??0;
      const capacity=Math.max(0,stallCapacity(stall)-current-inbound);
      const amount=target-current-inbound;
      if(amount<=0||capacity<=0)continue;
      for (const house of platforms) {
        const warehouse = Math.max(0, homeStock(state, house, item) - (item === 'apples' && !house.id ? stall.reserve : 0));
        offer(house, stall, Math.min(amount, warehouse, capacity), requested > (stall.stock[item] ?? 0) ? rules.freightPriority.urgentMarket : rules.freightPriority.stockedMarket, item, homeId(house), `stall:${stall.id}`);
      }
      for (const shop of state.industry.workshops) {
        offer(shop, stall, Math.min(amount, shop.output[item] ?? 0, capacity), requested > (stall.stock[item] ?? 0) ? rules.freightPriority.urgentMarket : rules.freightPriority.stockedMarket, item, shop.id, `stall:${stall.id}`);
      }
    }
  }
  return options;
}

function chooseDelivery(state, tractor) {
  const trailer = state.upgrades.includes('roadFreight');
  const cargoLimit = (trailer ? rules.tractor.trailer : rules.tractor.cargo) + (state.upgrades.includes('freightHub') ? rules.tractor.freightHub : 0) + (hasResearch(state,'freight') ? rules.tractor.freightResearch : 0)
    + (state.contracts?.awards.gardenFleet && !state.contracts.awardSites?.gardenFleet ? CONTRACT_BALANCE.majorCargoBonus : 0);
  const options = deliveryOffers(state,cargoLimit,trailer ? rules.tractor.trailerBaskets : rules.tractor.baskets);
  const efficiency = (trip, cost) => trip.priority * (trip.item === 'basket' ? trip.amount * rules.tractor.tripBasketWeight : trip.amount + rules.tractor.tripCargoBonus) / (rules.tractor.tripStartDistance + cost);
  const estimate = trip => (distance(tractor, trip.from) + distance(trip.from, trip.toPoint)) / PATH_BALANCE.pavedSpeed;
  let best = null;
  let score = 0;
  let urgent = false;
  for (const trip of options.sort((a,b) => Number(b.urgent)-Number(a.urgent) || efficiency(b,estimate(b))-efficiency(a,estimate(a)))) {
    if (urgent && !trip.urgent) break;
    if (trip.urgent === urgent && efficiency(trip, estimate(trip)) <= score && best) break;
    const empty = findFreightRoute(tractor, trip.from, state.industry.roads);
    const full = empty && findFreightRoute(trip.from, trip.toPoint, state.industry.roads);
    if (!full) continue;
    const value = efficiency(trip, empty.cost + full.cost);
    if (trip.urgent === urgent && value <= score) continue;
    best = { contract:trip.contract, item: trip.item, amount: trip.amount, source: trip.source, to: trip.to, from: { x: trip.from.x, y: trip.from.y }, toPoint: { x: trip.toPoint.x, y: trip.toPoint.y },
      route: routeTo(tractor, trip.from, empty), loadedRoute: routeTo(trip.from, trip.toPoint, full) };
    score = value;
    urgent = trip.urgent;
  }
  if (best && best.contract === undefined && best.item !== 'basket' && !best.to.startsWith('house')) {
    const source = industrySite(state, best.source);
    const stock = sourceStock(state,source ?? HOUSE,best.item) - (pickupReservations(state).get(`${best.source}/${best.item}`) ?? 0);
    const stallReserve = best.source === 'house' && best.item === 'apples'
      ? state.trade.stalls.find(stall => `stall:${stall.id}` === best.to)?.reserve ?? 0 : 0;
    const space = Math.min(stock - Math.max(freightReserve(state,best.source),stallReserve),
      trailerLimit(state,cargoLimit,best.item,source,industrySite(state,best.to),true)) - best.amount;
    if (space <= 0) return best;
    for (const other of options) {
      if (other.contract !== undefined || other.source !== best.source || other.item !== best.item || other.to === best.to || other.to.startsWith('house')
        || distance(best.toPoint, other.toPoint) > rules.tractor.extraStopReach || other.to.startsWith('stall:') && best.item === 'apples') continue;
      if (!findFreightRoute(best.toPoint, other.toPoint, state.industry.roads)) continue;
      const amount = Math.min(space, other.amount);
      best.nextDrop = { to: other.to, toPoint: { x: other.toPoint.x, y: other.toPoint.y }, amount };
      best.amount += amount;
      break;
    }
  }
  return best;
}

export function loadFreight(state, trip) {
  if (trip.contract !== undefined && state.contracts?.active[trip.to]?.serial !== trip.contract) return false;
  if (trip.item === 'basket') {
    const orchard = state.orchards.find(item => item.id === trip.source);
    if (!orchard) return false;
    trip.baskets = [];
    while (trip.baskets.length < trip.amount && orchard.ready.length) trip.baskets.push(takeReady(orchard,state.time));
    trip.amount = trip.baskets.length;
    return trip.amount > 0;
  }
  const firstAmount = trip.amount - (trip.nextDrop?.amount ?? 0);
  const source = industrySite(state, trip.source);
  if (trip.source === 'house' || isStockSite(source)) {
    const stall = state.trade.stalls.find(stall => `stall:${stall.id}` === trip.to);
    const reserve = Math.max(freightReserve(state,trip.source),trip.item === 'apples' && !source ? stall?.reserve ?? 0 : 0);
    trip.amount = Math.min(trip.amount, Math.max(0, homeStock(state, source ?? HOUSE, trip.item) - reserve));
    adjustStock(state, trip.item, -trip.amount, source ?? HOUSE);
  } else if (source?.kind === 'mine') {
    trip.amount = Math.min(trip.amount,Math.max(0,(source[trip.item] ?? 0)-freightReserve(state,source.id)));
    source[trip.item] -= trip.amount;
  } else if (source?.kind === 'workshop') {
    trip.amount = Math.min(trip.amount,Math.max(0,(source.output[trip.item] ?? 0)-freightReserve(state,source.id)));
    source.output[trip.item] = (source.output[trip.item] ?? 0) - trip.amount;
  } else return false;
  if (trip.nextDrop) {
    trip.nextDrop.amount = Math.max(0, trip.amount - firstAmount);
    if (!trip.nextDrop.amount) delete trip.nextDrop;
  }
  return trip.amount > 0;
}

export function unloadFreight(state, trip, deposit, worker) {
  trackForecast(state,'freight',trip.amount);
  if (industrySite(state, trip.source)?.kind === 'workshop') state.industry.firstWorkshopDelivery = true;
  if (trip.baskets) {
    const orchard = state.orchards.find(orchard => orchard.id === trip.source);
    if (orchard && Number.isFinite(trip.loadedAt)) orchard.lastTravelMs = state.time - trip.loadedAt;
    for (const cargo of trip.baskets) deposit(state, cargo, trip.source, worker, homesFor(state).find(home => homeId(home) === trip.to) ?? (trip.toPoint && nearestHome(state, trip.toPoint)) ?? HOUSE);
    return;
  }
  const shop = state.industry.workshops.find(shop => shop.id === trip.to);
  const stall = state.trade.stalls.find(stall => `stall:${stall.id}` === trip.to);
  const generator = researchSite(state,trip.to);
  recordWork(state,worker,'delivered',trip.amount);
  const terminal = industrySite(state,trip.to);
  if (isTerminal(terminal)) {
    const accepted = trip.contract === undefined || state.contracts?.active[terminal.id]?.serial === trip.contract
      ? receiveContractCargo(state,terminal.id,trip.item,trip.amount) : 0;
    if (accepted && worker) {
      worker.lastContract = terminal.id;
      if (workerPerks(worker).includes('ferryKeeper')) state.contracts.active[terminal.id].holdDeparture = true;
      uniqueWork(state,worker,'terminal');
    }
    if (accepted < trip.amount) adjustStock(state,trip.item,trip.amount - accepted,nearestHome(state,terminal));
  }
  else if (trip.to === SCIENTIST_TARGET) depositScientist(state,trip.item,trip.amount,worker ?? trip.toPoint);
  else if (generator?.kind === 'generator') {
    const accepted = Math.min(trip.amount,Math.max(0,fuelCapacity(state) - (generator.stock[trip.item] ?? 0)));
    generator.stock[trip.item] = (generator.stock[trip.item] ?? 0) + accepted;
    recordReceipt(state, generator.id, GOODS[trip.item].icon, accepted);
    if (accepted < trip.amount) adjustStock(state,trip.item,trip.amount - accepted,nearestHome(state,generator));
  }
  else if (terminal?.kind === 'tractor' && trip.item === 'fuel') {
    terminal.tank = (terminal.tank ?? 0) + trip.amount;
    recordReceipt(state,terminal.id,'fuel',trip.amount);
  }
  else if (shop) {
    shop.inputs[trip.item] = (shop.inputs[trip.item] ?? 0) + trip.amount;
    recordReceipt(state, shop.id, GOODS[trip.item].icon, trip.amount);
  }
  else if (stall) {
    const accepted = Math.min(trip.amount, shelfRoom(state, stall, trip.item, false));
    if (accepted) stall.stock[trip.item] = (stall.stock[trip.item] ?? 0) + accepted;
    recordReceipt(state, `stall:${stall.id}`, GOODS[trip.item].icon, accepted);
    if (trip.amount > accepted) adjustStock(state, trip.item, trip.amount - accepted, nearestHome(state, stall));
  }
  else adjustStock(state, trip.item, trip.amount, homesFor(state).find(home => homeId(home) === trip.to) ?? HOUSE);
}

function workerAt(state, site, worker, seconds, plan = (actor, target) => routeTo(actor, target, undefined, state.industry.roads)) {
  if (distance(worker, site) <= 1) {
    delete worker.industryRoute;
    return true;
  }
  const route = worker.industryRoute;
  if (!route || route.x !== site.x || route.y !== site.y) worker.industryRoute = plan(worker, site);
  if (!worker.industryRoute) return null;
  worker.stamina = Math.max(0, worker.stamina - seconds * rules.porter.staminaDrain);
  const hauling = worker.freight?.loaded && workerPerks(worker).includes('longHauler');
  const roadside = researchSites(state).some(site => site.kind === 'roadShelter' && distance(worker,site) <= ESTATE_MODERN.roadsideRange);
  const cargo = worker.freight?.loaded || worker.industryCargo || worker.fuelCan || worker.powerCargo;
  return followRoute(worker, worker.industryRoute, (rules.porter.speed + (worker.stats.speed - RECRUITMENT.defaultStat) * rules.porter.speedPerStat) * movementPerks(state,worker)
    * (roadside ? 1 + ESTATE_MODERN.roadsideBoost : 1) * (hauling ? rules.porter.longHaulSpeed : 1) * (cargo ? loadingBayBonus(state,worker) : 1), seconds, state.industry.roads);
}

function dockReady(state,trip,worker) {
  const manifest = state.contracts?.active[trip.to];
  if (!manifest || manifest.serial !== trip.contract) return true;
  const rush = manifest.departAt - state.time <= CONTRACT_BALANCE.dockRushMs ? perkEffect(worker,'dockUrgency',1) : 1;
  if (trip.dockAt === undefined) {
    trip.dockAt = state.time + CONTRACT_BALANCE.dockWorkMs / rush;
    if (rush > 1) {
      worker.perkCue = 'preciseDock';
      worker.perkCueUntil = state.time + 850;
    }
  }
  return state.time >= trip.dockAt;
}

const porterCapacity = (state,worker) => Math.max(1,rules.porter.cargo + Math.floor(worker.stats.strength * rules.porter.cargoPerStrength) + freightPerkBonus(worker)
  + (state.upgrades.includes('houseDispatch') ? rules.porter.dispatchBonus : 0) + (state.upgrades.includes('freightBags') ? LATE_UPGRADE_BALANCE.freightCargo : 0));

function moveGlobalCourier(state, worker, seconds, walk, deposit, queue) {
  const value = trip => (trip.priority + Math.min(rules.porter.queueMaxBonus,(state.time - (queue[trip.to] ?? state.time)) / rules.porter.waitBonusMs)
    + (trip.loadedAt ? (state.time-trip.loadedAt) / rules.porter.loadedBonusMs : 0)) /
    (1 + (trip.loadedAt ? distance(worker,trip.toPoint) : distance(worker,trip.from) + distance(trip.from,trip.toPoint)) / rules.porter.distanceScale);
  if (!worker.freight && (worker.freightRetryAt ?? 0) <= state.time) {
    const limit = porterCapacity(state,worker);
    const options = deliveryOffers(state,limit + perkEffect(worker,'shortCargo')).map(offer =>
      distance(offer.from,offer.toPoint) <= ESTATE_MODERN.shortBasketReach ? offer : {...offer,amount:Math.min(limit,offer.amount)}).sort((a,b) => Number(b.urgent)-Number(a.urgent) || value(b)-value(a));
    const reachable = (from,to) => canWalkStraight(from,to) || findRoute(from,to,state.industry.roads);
    const offer = options.find(trip => reachable(worker,trip.from) && reachable(trip.from,trip.toPoint));
    if (offer) {
      const more = [];
      const carried = new Set([offer.item]);
      if (workerPerks(worker).includes('longHauler')) {
        for (const alternate of options) if (alternate.source === offer.source && !carried.has(alternate.item)
          && reachable(alternate.from,alternate.toPoint)) {
          more.push(alternate);
          carried.add(alternate.item);
        }
      }
      worker.freight = { ...offer, more, loaded:false };
    }
    else worker.freightRetryAt = state.time + rules.porter.retryMs;
  }
  const trip = worker.freight;
  if (!trip) return;
  const currentStall = state.trade.stalls.find(stall => `stall:${stall.id}` === trip.to);
  if (currentStall) trip.toPoint = {x:currentStall.x,y:currentStall.y};
  if (trip.to === SCIENTIST_TARGET) {
    const stall = scientistStall(state);
    if (!stall || state.scientist?.stage !== 'accepted') { returnWorkerFreight(state,worker); return; }
    trip.toPoint = {x:stall.x,y:stall.y};
  }
  const target = trip.loaded ? trip.toPoint : trip.from;
  const arrived = walk(target,worker,seconds);
  if (arrived === null) {
    returnWorkerFreight(state,worker);
    worker.freightRetryAt = state.time+rules.porter.retryMs;
  }
  if (!arrived) return;
  if (!trip.loaded) {
    const loads = freightLoads(trip).filter(order => loadFreight(state,order)).map(({more,...order}) => ({ ...order,loadedAt:state.time }));
    loads.sort((a,b) => value(b)-value(a));
    if (loads.length) worker.freight = { ...loads[0],more:loads.slice(1),loaded:true };
    else delete worker.freight;
    return;
  }
  if (!dockReady(state,trip,worker)) return;
  unloadFreight(state,trip,deposit,worker);
  queue[trip.to] = state.time;
  worker.stamina = Math.max(0,worker.stamina-rules.porter.deliveredStrain);
  uniqueWork(state,worker,'restock');
  if (trip.more.length) {
    trip.more.sort((a,b) => value(b)-value(a));
    worker.freight = { ...trip.more[0],more:trip.more.slice(1),loaded:true };
  } else delete worker.freight;
}

export function returnWorkerFreight(state, worker) {
  if (worker.freight?.loaded) {
    const home = nearestHome(state,worker);
    for (const { item,amount } of freightLoads(worker.freight)) adjustStock(state,item,amount,home);
  }
  delete worker.freight;
}

function refuelVehicle(state, tractor, driver, seconds, walk, topUp = false) {
  if (workerPerks(driver).includes('roadCaptain')) return walk(tractor,driver,seconds);
  const tank = tractor.tank ?? 0;
  if (tank > (topUp ? rules.tractor.topUpBelow : rules.tractor.emptyTank) && !driver.fuelCan && !driver.refueling) return walk(tractor,driver,seconds);
  if (driver.fuelCan === undefined) {
    const sources = [...homesFor(state),...state.industry.workshops,...state.industry.mines];
    const availableFuel = site => {
      const total = site.kind === 'workshop' ? site.output.fuel ?? 0
        : site.kind === 'mine' ? site.fuel : homeStock(state,site,'fuel');
      const id = homeId(site);
      const booked = pickupReservations(state).get(`${id}/fuel`) ?? 0;
      return state.industry.paused[id] ? 0 : Math.max(0,total - freightReserve(state,id) - booked);
    };
    const source = sources.filter(site => availableFuel(site) > 0 && (tank <= rules.tractor.emptyTank || availableFuel(site) >= rules.tractor.topUpMinimum))
      .sort((a,b) => distance(tractor,a) - distance(tractor,b))
      .find(site => (canWalkStraight(tractor,site) || findRoute(tractor,site,state.industry.roads))
        && (canWalkStraight(driver,site) || findRoute(driver,site,state.industry.roads)));
    if (!source) {
      delete driver.refueling;
      return tank > rules.tractor.emptyTank && walk(tractor,driver,seconds);
    }
    driver.refueling = true;
    const pickup = walk(source,driver,seconds);
    if (pickup === null) delete driver.refueling;
    if (!pickup) return false;
    driver.fuelCan = Math.min(rules.tractor.refuelAmount + perkEffect(driver,'refuel'),availableFuel(source));
    if (source.kind === 'workshop') source.output.fuel -= driver.fuelCan;
    else if (source.kind === 'mine') source.fuel -= driver.fuelCan;
    else adjustStock(state,'fuel',-driver.fuelCan,source);
    delete driver.refueling;
  }
  if (!walk(tractor,driver,seconds)) return false;
  tractor.tank = (tractor.tank ?? 0) + driver.fuelCan;
  recordReceipt(state,tractor.id,'fuel',driver.fuelCan);
  delete driver.fuelCan;
  return true;
}

function movePorter(state, site, worker, seconds, walk) {
  const cargo = worker.industryCargo;
  if (cargo) {
    if (cargo.siteId && cargo.siteId === site.id) {
      if (walk(site, worker, seconds)) {
        for (const {item,amount} of cargoItems(cargo)) {
          site.inputs[item] = (site.inputs[item] ?? 0) + amount;
          recordReceipt(state,site.id,GOODS[item].icon,amount);
          recordWork(state,worker,'delivered',amount);
        }
        delete worker.industryCargo;
        uniqueWork(state,worker,'restock');
      }
      return;
    }
    const home = homesFor(state).find(item => homeId(item) === cargo.homeId) ?? HOUSE;
    if (walk(home, worker, seconds)) {
      adjustStock(state, cargo.item, cargo.amount, home);
      recordWork(state,worker,'delivered',cargo.amount);
      if (site.kind === 'workshop') state.industry.firstWorkshopDelivery = true;
      delete worker.industryCargo;
      uniqueWork(state,worker,'restock');
    }
    return;
  }
  if (state.industry.paused[site.id]) return;
  const booked = pickupReservations(state);
  const available = (source,key) => sourceStock(state,source,key) - freightReserve(state,homeId(source))
    - (booked.get(`${homeId(source)}/${key}`) ?? 0);
  const needs = site.kind === 'workshop' && site.automatic !== false ? workshopInputs(site) : {};
  const fetch = keys => {
    for (const key of keys) {
      const room = inputTarget(state,site,needs,key) - budget(state,site,key);
      if (room <= 0) continue;
      const home = homesFor(state).filter(home => !state.industry.paused[homeId(home)] && available(home,key) > 0
        && (canWalkStraight(home,site) || findRoute(home,site,state.industry.roads))).sort((a,b) => distance(site,a)-distance(site,b))[0];
      if (!home) continue;
      const arrived = walk(home,worker,seconds);
      if (arrived === null) continue;
      if (arrived) {
        let capacity = porterCapacity(state,worker);
        const order = [key,...Object.keys(needs).filter(item => item !== key)];
        const load = new Map();
        const allocate = (item,target) => {
          const packed = load.get(item) ?? 0;
          const amount = Math.min(capacity,available(home,item)-packed,target-budget(state,site,item)-packed);
          if (amount <= 0) return;
          load.set(item,packed+amount);
          capacity -= amount;
        };
        for (const item of order) allocate(item,needs[item]);
        for (const item of order) allocate(item,inputTarget(state,site,needs,item));
        for (const [item,amount] of load) adjustStock(state,item,-amount,home);
        const [first,...more] = [...load].map(([item,amount]) => ({item,amount}));
        if (first) worker.industryCargo = {...first,siteId:site.id,...(more.length ? {more} : {})};
      }
      return true;
    }
    return false;
  };
  if (Object.keys(needs).length && fetch(urgentWorkshopInputs(state,site,needs).filter(key =>
    budget(state,site,key) < (key === 'fuel' ? 1 : needs[key])))) return;
  const stock = site.kind === 'mine' ? mineOutput(site) : site.output;
  const item = Object.keys(stock).find(key => available(site,key) > 0);
  if (item) {
    if (walk(site,worker,seconds)) {
      const output = site.kind === 'mine' ? site : site.output;
      const amount = Math.min(available(site,item),porterCapacity(state,worker));
      output[item] -= amount;
      worker.industryCargo = { item,amount,homeId:homeId(nearestHome(state,site)) };
    }
    return;
  }
  fetch(Object.keys(needs));
}

export function restockWorkshopJars(state,shop) {
  const jarsNeeded = RECIPES[shop.recipe].needs.jars ?? 0;
  if (!jarsNeeded || shop.automatic === false) return;
  const jarsToBuy = jarsNeeded * rules.crafting.jarsPurchaseBatches - stockCount(state,'jars') - budget(state,shop,'jars');
  if (jarsToBuy < jarsNeeded * rules.crafting.jarsReorderBatches || state.trade.coins < jarsToBuy * JAR_PRICE) return;
  state.trade.coins -= jarsToBuy * JAR_PRICE;
  adjustStock(state, 'jars', jarsToBuy, nearestHome(state,shop));
  rememberProduction(state,'jars');
}

function finishBatch(state,shop,batch) {
  const {key} = batch;
  const amount = batch.amount ?? RECIPES[key].amount + Number(state.upgrades.includes('largerBatches'));
  trackForecast(state,'crafted',amount,key,shop.id);
  if (batch.intermediate) shop.inputs[key] = (shop.inputs[key] ?? 0) + amount;
  else shop.output[key] = (shop.output[key] ?? 0) + amount;
  rememberGood(state,key);
  rememberProduction(state,key);
  if (GOODS[key].value && !state.industry.knownProducts.includes(key)) state.industry.knownProducts.push(key);
  recordReceipt(state,shop.id,GOODS[key].icon,amount);
  state.xpProgress += amount * rules.crafting.xpPerOutput;
  const maker = state.workers.find(worker => worker.id === batch.workerId);
  recordWork(state,maker,'crafted',amount);
  uniqueWork(state,maker,'maker');
  const recycle = perkEffect(maker,'jarRecycle');
  if (recycle && RECIPES[key].needs.jars) {
    maker.jarCycles = (maker.jarCycles ?? 0) + 1;
    if (maker.jarCycles % recycle === 0) {
      shop.inputs.jars = (shop.inputs.jars ?? 0) + 1;
      maker.perkCue = 'cleanMix'; maker.perkCueUntil = state.time + 850;
    }
  }
}

function runParallelBatch(state,shop,maker) {
  if (!perkEffect(maker,'parallelBatch') || shop.sideBatch) return null;
  const primary = shop.batch;
  shop.batch = null;
  const required = Object.keys(RECIPES[shop.recipe].needs).find(item => (shop.inputs[item] ?? 0) < RECIPES[shop.recipe].needs[item] * 2
    && item !== shop.recipe && canCraft(state,shop,item));
  if (required && startBatch(state,shop,required,'worker',maker)) {
    shop.sideBatch = { ...shop.batch,intermediate:true };
    maker.perkCue = 'soloWorks'; maker.perkCueUntil = state.time + 1300;
  }
  shop.batch = primary;
  return shop.sideBatch ? required : null;
}

function chooseAlternateBatch(state,shop,maker) {
  const part = runParallelBatch(state,shop,maker);
  if (part) return part;
  if (!perkEffect(maker,'fallbackBatch')) return null;
  const candidate = Object.keys(RECIPES).find(key => key !== shop.recipe && canCraft(state,shop,key));
  if (!candidate || !startBatch(state,shop,candidate,'worker',maker)) return null;
  maker.perkCue = 'shiftOwner'; maker.perkCueUntil = state.time + 1200;
  return candidate;
}

export function advanceIndustry(state, seconds, deposit, plan) {
  if (!state.industry.unlocked) return;
  const walk = (site, worker, elapsed) => workerAt(state, site, worker, elapsed, plan);
  const available = (role, site) => state.workers.find(worker => worker.siteId === site && worker.workRole === role
    && !state.jobs.some(job => job.workers.includes(worker.id)) && !worker.stayAt && !worker.pairing
    && (!worker.expeditionId && !worker.retirePending && !worker.pendingAssignment || worker.industryCargo || worker.fuelCan) && worker.sleepUntil === null && worker.stamina > 0);
  const couriers = state.workers.filter(worker => worker.workRole === 'courier');
  if (couriers.length) {
    const queue = state.industry.freightWait ??= {};
    if (state.time >= (state.industry.freightCheckAt ?? 0)) {
      const waiting = new Set(deliveryOffers(state,rules.tractor.cargo).map(trip => trip.to));
      for (const id of waiting) queue[id] ??= state.time;
      for (const id of Object.keys(queue)) if (!waiting.has(id) && !couriers.some(worker => worker.freight?.to === id)) delete queue[id];
      state.industry.freightCheckAt = state.time + rules.porter.retryMs;
    }
    for (const worker of couriers) if (worker.freight || !worker.expeditionId && !worker.retirePending && !worker.pendingAssignment && worker.stamina > 0 && worker.sleepUntil === null) {
      moveGlobalCourier(state,worker,seconds,walk,deposit,queue);
    }
  }
  const covering = new Map(state.industry.workshops.flatMap(shop =>
    [shop.batch?.workerId,shop.sideBatch?.workerId].filter(Boolean).map(id => [id,shop.id])));
  for (const shop of state.industry.workshops) {
    if (shop.electric && shop.batch?.method === 'factory') shop.batch.until += 1000 * seconds * (1 - (shop.power ?? 0));
    if (shop.batch?.until <= state.time) {
      finishBatch(state,shop,shop.batch);
      shop.batch = null;
    }
    if (shop.sideBatch?.until <= state.time) {
      finishBatch(state,shop,shop.sideBatch);
      delete shop.sideBatch;
    }
    const assigned = available('maker', shop.id);
    const maker = assigned && (!covering.has(assigned.id) || covering.get(assigned.id) === shop.id) ? assigned : undefined;
    if (maker || shop.level === 3) restockWorkshopJars(state,shop);
    const porter = available('porter', shop.id);
    if (porter) movePorter(state, shop, porter, seconds, walk);
    if (shop.automatic === false) continue;
    if (shop.level === 3) {
      const helper = maker && canImproveFactoryBatch(maker) && walk(shop,maker,seconds) ? maker : undefined;
      if (!shop.batch && startBatch(state,shop,shop.recipe,'factory',helper) && helper) {
        helper.stamina = Math.max(0,helper.stamina - RECIPES[shop.recipe].ms / rules.crafting.helperStaminaMs);
      }
    } else if (shop.batch && maker && distance(shop,maker) <= 1) {
      runParallelBatch(state,shop,maker);
    } else if (shop.riverMill && !shop.batch) startBatch(state,shop,'flour','worker',undefined);
    else if (!shop.batch) {
      const substitute = !maker && state.workers.find(worker => perkEffect(worker,'relief') && worker.workRole === 'maker'
        && !covering.has(worker.id) && worker.sleepUntil === null && worker.stamina > 0 && !worker.train && !worker.pairing && !worker.stayAt
        && !worker.expeditionId && !worker.retirePending && !worker.pendingAssignment && distance(worker,shop) <= ESTATE_MODERN.reliefRadius
        && !state.jobs.some(job => job.workers.includes(worker.id)) && canCraft(state,shop,shop.recipe)
        && !canCraft(state,industrySite(state,worker.siteId),industrySite(state,worker.siteId)?.recipe));
      const operator = maker ?? substitute;
      if (!operator || !walk(shop,operator,seconds)) continue;
      const key = startBatch(state,shop,shop.recipe,'worker',operator) ? shop.recipe : chooseAlternateBatch(state,shop,operator);
      if (key) {
        covering.set(operator.id,shop.id);
        operator.stamina = Math.max(0,operator.stamina - RECIPES[key].ms / 1000);
        if (substitute) { substitute.perkCue = 'reliefShift'; substitute.perkCueUntil = state.time + 1250; }
      }
    }
  }
  for (const mine of state.industry.mines) {
    const miner = available('miner', mine.id);
    if (mine.mineAt && mine.mineAt <= state.time) {
      const starter = state.workers.find(worker => worker.id === mine.minerId);
      const amount = mine.pendingCoal ?? baseCoal(mine);
      recordWork(state,starter,'mined',amount);
      mine.coal += amount;
      trackForecast(state,'mined',amount,'coal',mine.id);
      recordReceipt(state, mine.id, 'coal', amount);
      rememberGood(state, 'coal');
      collectMineMinerals(state,mine);
      mine.mineAt = null;
      delete mine.pendingCoal;
      delete mine.minerId;
      delete mine.mineRobot;
      uniqueWork(state,starter,'miner');
    }
    const porter = available('porter', mine.id);
    if (porter) movePorter(state, mine, porter, seconds, walk);
    if (miner && canMine(state,mine) && walk(mine,miner,seconds) && startMining(state,mine,miner)) {
      miner.stamina = Math.max(0, miner.stamina - rules.mine.strain);
    }
  }
  for (const tractor of state.industry.tractors) {
    const driver = available('driver', tractor.id);
    if (!tractor.trip) {
      delete tractor.fuelWaitAt;
      if (!driver || state.industry.paused[tractor.id] || tractor.retryAt > state.time) continue;
      if (!refuelVehicle(state,tractor,driver,seconds,walk,true)) continue;
      if (driver.retirePending || driver.pendingAssignment) continue;
      const trip = chooseDelivery(state, tractor);
      if (!trip) {
        tractor.retryAt = state.time + rules.tractor.retryMs;
        continue;
      }
      tractor.trip = { ...trip, driverId: driver.id };
    }
    const trip = tractor.trip;
    const targetStall = trip.to === SCIENTIST_TARGET ? scientistStall(state)
      : state.trade.stalls.find(stall => `stall:${stall.id}` === trip.to);
    if ((trip.to.startsWith('stall:') || trip.to === SCIENTIST_TARGET) && !targetStall) {
      if (!trip.loaded) { tractor.trip = null; continue; }
      const home = nearestHome(state,tractor);
      trip.to = homeId(home);
      trip.toPoint = { x:home.x, y:home.y };
    } else if (targetStall) trip.toPoint = { x: targetStall.x, y: targetStall.y };
    const sourcePlot = state.orchards.find(orchard => orchard.id === trip.source);
    if (sourcePlot) trip.from = { ...sourcePlot.basket };
    const target = trip.loaded ? trip.toPoint : trip.from;
    if (trip.route.x !== target.x || trip.route.y !== target.y) {
      const planned = findFreightRoute(tractor, target, state.industry.roads);
      const route = planned && routeTo(tractor, target, planned);
      if (!route) {
        if (trip.loaded) unloadFreight(state, { ...trip, to: 'house' }, deposit);
        tractor.trip = null;
        continue;
      }
      trip.route = route;
    }
    const rider = state.workers.find(worker => worker.id === trip.driverId);
    const robot = trip.robotId && state.robotics?.units.find(unit => unit.id === trip.robotId);
    const freeFuel = workerPerks(rider).includes('roadCaptain');
    if (trip.robotId && (!(tractor.tank > rules.tractor.emptyTank) || !robot || !robot.battery)) {
      if (trip.loaded) unloadFreight(state,{...trip,to:homeId(nearestHome(state,tractor))},deposit);
      if (robot?.task) robot.task.interrupted=true;
      tractor.trip = null;
      continue;
    }
    if (!freeFuel && (!(tractor.tank > rules.tractor.emptyTank) || rider?.fuelCan || rider?.refueling)
      && (!rider || !refuelVehicle(state,tractor,rider,seconds,walk))) {
      tractor.fuelWaitAt ??= state.time;
      if (!trip.loaded && state.time-tractor.fuelWaitAt >= rules.tractor.abandonedPickupMs && !rider?.fuelCan && !rider?.refueling) tractor.trip = null;
      continue;
    }
    delete tractor.fuelWaitAt;
    const fuelSeconds=tractorFuelSeconds(state);
    const driveSeconds = freeFuel ? seconds : Math.min(seconds,tractor.tank * fuelSeconds);
    const arrived = followRoute(tractor, trip.route, (state.upgrades.includes('tractorGears') ? rules.tractor.upgradedSpeed : rules.tractor.speed) * (rider ? perkEffect(rider,'drive',1) * skilledWorkRate(rider,'speed',rules.tractor.speedPerStat) : 1), driveSeconds, state.industry.roads,
      freeFuel ? undefined : traveled => { tractor.tank = Math.max(0,tractor.tank - traveled / fuelSeconds); });
    if (rider) Object.assign(rider, { x: tractor.x, y: tractor.y, left: tractor.left });
    if (robot) Object.assign(robot,{ x:tractor.x, y:tractor.y, left:tractor.left });
    if (!arrived) continue;
    if (!trip.loaded && loadFreight(state, trip)) {
      trip.loaded = true;
      const planned = findFreightRoute(tractor, trip.toPoint, state.industry.roads);
      if (planned) trip.route = routeTo(tractor, trip.toPoint, planned);
      else {
        unloadFreight(state, { ...trip, to: 'house' }, deposit);
        tractor.trip = null;
      }
      continue;
    }
    if (trip.loaded) {
      if (!dockReady(state,trip,rider)) continue;
      const next = trip.nextDrop;
      unloadFreight(state, next ? { ...trip, amount: trip.amount - next.amount } : trip, deposit, rider);
      state.industry.deliveries++;
      if (next) {
        Object.assign(trip, next);
        delete trip.nextDrop;
        continue;
      }
      if (rider) { rider.stamina = Math.max(0, rider.stamina - rules.tractor.driverStrain); uniqueWork(state,rider,'driver'); }
    }
    tractor.trip = null;
  }
}

export function resumeOfflineIndustry(state, savedAt, now) {
  if (!hasResearch(state,'offlineShop') || !Number.isFinite(savedAt) || now <= savedAt) return state;
  const upgraded = hasResearch(state,'offlineShop2');
  let remaining = upgraded ? rules.offline.upgradedBatches : rules.offline.baseBatches;
  const elapsed = Math.min(now - savedAt,upgraded ? rules.offline.upgradedMs : rules.offline.baseMs);
  if (elapsed < rules.offline.minimumMs) return state;
  const available = new Map();
  for (const shop of state.industry.workshops) {
    if (shop.automatic === false || shop.electric) continue;
    const worker = state.workers.find(item => item.siteId === shop.id && item.workRole === 'maker'
      && item.sleepUntil === null && !item.expeditionId && !item.train);
    if (worker || shop.batch || shop.level === 3 || shop.riverMill) available.set(shop,{ time:elapsed, worker });
  }
  for (let progressed = true; remaining > 0 && progressed;) {
    progressed = false;
    for (const [shop,{time,worker}] of available) {
      if (!remaining) break;
      if (!shop.batch && !startBatch(state,shop,shop.recipe,shop.level === 3 ? 'factory' : 'worker',worker)) {
        available.delete(shop);
        continue;
      }
      const left = Math.max(1,shop.batch.until - state.time);
      if (left > time) {
        shop.batch.until -= time;
        available.delete(shop);
        continue;
      }
      const {key} = shop.batch;
      const amount = shop.batch.amount ?? RECIPES[key].amount + Number(state.upgrades.includes('largerBatches'));
      shop.output[key] = (shop.output[key] ?? 0) + amount;
      rememberGood(state,key);
      rememberProduction(state,key);
      if (GOODS[key].value && !state.industry.knownProducts.includes(key)) state.industry.knownProducts.push(key);
      shop.batch = null;
      available.get(shop).time -= left;
      remaining--;
      progressed = true;
    }
  }
  return state;
}

const validPoint = point => Number.isFinite(point?.x) && Number.isFinite(point?.y);
const validQty = qty => Number.isSafeInteger(qty) && qty >= 0;
const validStock = stock => stock && !Array.isArray(stock) && typeof stock === 'object'
  && Object.entries(stock).every(([key, qty]) => Object.hasOwn(GOODS, key) && validQty(qty));

export function validIndustry(industry) {
  return typeof industry.unlocked === 'boolean' && validQty(industry.wheatSeeds) && validQty(industry.deliveries)
    && validStock(industry.stock) && industry.priority && typeof industry.priority === 'object'
    && !Array.isArray(industry.priority) && Object.values(industry.priority).every(value => [1, 2, 3].includes(value))
    && industry.reserves && typeof industry.reserves === 'object' && !Array.isArray(industry.reserves)
    && Object.values(industry.reserves).every(value => validQty(value) && value <= rules.maxFreightReserve)
    && industry.paused && typeof industry.paused === 'object' && !Array.isArray(industry.paused)
    && Object.values(industry.paused).every(value => typeof value === 'boolean') && Array.isArray(industry.knownProducts)
    && industry.knownProducts.every(key => PRODUCED_GOODS.includes(key))
    && Array.isArray(industry.knownGoods) && industry.knownGoods.every(key => Object.hasOwn(GOODS, key))
    && Array.isArray(industry.producedGoods) && industry.producedGoods.length <= Object.keys(GOODS).length
    && industry.producedGoods.every(key => Object.hasOwn(GOODS,key))
    && Object.entries(buildingGroups).every(([kind, group]) => Array.isArray(industry[group]) && industry[group].every(site => validPoint(site)
      && typeof site.id === 'string' && site.kind === kind && validQty(site.number) && (!isStockSite(site) || site.stock === undefined || validStock(site.stock))))
    && industry.warehouses.every(site => site.extras === undefined || site.extras && !Array.isArray(site.extras)
      && typeof site.extras === 'object' && Object.entries(site.extras).every(([key,value]) => Object.hasOwn(WAREHOUSE_UPGRADES,key) && value === true))
    && industry.workshops.every(shop => [1, 2, 3].includes(shop.level) && Object.hasOwn(RECIPES, shop.recipe)
      && validStock(shop.inputs) && validStock(shop.output) && (!shop.batch
        || Object.hasOwn(RECIPES, shop.batch.key) && Number.isFinite(shop.batch.until)))
    && industry.mines.every(mine => validQty(mine.fuel) && validQty(mine.coal)
      && ['copper','quartz'].every(key => mine[key] === undefined || validQty(mine[key]))
      && (mine.pendingCoal === undefined || validQty(mine.pendingCoal) && Number.isFinite(mine.mineAt))
      && (mine.minerId === undefined || typeof mine.minerId === 'string'))
    && industry.tractors.every(tractor => !tractor.trip || (validPoint(tractor.trip.from) && validPoint(tractor.trip.toPoint)
      && typeof tractor.trip.to === 'string' && validQty(tractor.trip.amount)
      && (!tractor.trip.nextDrop || typeof tractor.trip.nextDrop.to === 'string' && validPoint(tractor.trip.nextDrop.toPoint)
        && validQty(tractor.trip.nextDrop.amount) && tractor.trip.nextDrop.amount <= tractor.trip.amount)
      && ['basket', ...Object.keys(GOODS)].includes(tractor.trip.item)
      && [tractor.trip.route, tractor.trip.loadedRoute].every(route => route?.points?.every(validPoint) && validQty(route.index))))
    && Array.isArray(industry.roads) && industry.roads.every(road => validPoint(road.from) && validPoint(road.to) && [1, 2].includes(road.level));
}

export { COAL_SITES, PRODUCTION_PRICE, JAR_PRICE, ROAD_PRICE, WAREHOUSE_UPGRADES, BUILDINGS, GOODS, RECIPES, STATION_UPGRADES };
