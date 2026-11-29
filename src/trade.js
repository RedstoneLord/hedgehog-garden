import { incomingStallGoods, shelfRoom, stallStockTarget } from './market-storage.js';
export { stallCapacity } from './market-storage.js';
import { productLine } from './market-dialogue.js';
import { freightPerkBonus, perkEffect, uniqueWork, workerPerks } from './perks.js';
import { advanceScientist, depositScientist, SCIENTIST_GOODS, scientistDemand, scientistStall, waitForScientistIntake } from './commission.js';
import { decorationBonus, hasResearch } from './research.js';
import { CUSTOMERS } from './customers.js';
import { berryBounds, BERRY_ORCHARD, HOUSE, isBerryOrchard, isFieldCrop, isPurchasedGarden, makeOrchard, orchardById, orchardName, VARIETIES } from './orchard.js';
import { distance, followRoute, routeTo } from './routes.js';
import { regionAt, riverDistance, terrainKind, TRADE_ENTRANCES, TRADE_GATES, TRADE_ROADS, WORLD } from './terrain.js';

import { adjustStock, freightReserve, GOODS, homeId, homeStock, industryStations, loadingBayBonus, nearestHome, PRODUCED_GOODS, rememberProduction, stockCount } from './industry.js';
import { demandScore, marketDemand, trafficLevel } from './siting.js';
import { recordReceipt } from './resource-receipts.js';
import { recordWork } from './worker-records.js';
import { riverDry } from './expeditions.js';

export const PERMIT_PRICE = 2500;
export const FARM_PRICE = 1000;
const orchardBasePrice = 2000;
const landPriceGrowth = 2.5;
const farmPriceGrowth = 2;
export const BERRY_OFFER_DELAY = 7 * 60_000;
const firstVisitorDelay = 14_000;
const visitorIntervals = { high: 30_000, medium: 42_000, low: 55_000 };
const activeVendor = (state,stall) => state.workers.find(worker => worker.stallId === stall.id && worker.workRole === 'vendor'
  && !worker.expeditionId && !worker.pendingAssignment && !worker.retirePending && worker.sleepUntil === null
  && worker.stamina > 0 && distance(worker,stall) <= 100);
const stockedCounter = stall => stall.stock.apples >= 10 || stall.stock.berries >= 10
  || PRODUCED_GOODS.some(key => stall.stock[key] >= 8);
function visitorWait(state, stall) {
  const { base, competition } = marketDemand(state, stall, stall.road, stall.id);
  const queue = stall.customers.filter(customer => customer.phase !== 'leave').length;
  const steadyService = queue <= 2 && stockedCounter(stall) && activeVendor(state,stall);
  return visitorIntervals[trafficLevel(base)] * (steadyService ? .4 : 1) / (competition * (1 + stall.levels.sign * .22));
}
const visitorStride = 145;
const ordinaryVisitors = Object.keys(CUSTOMERS).filter(id => !CUSTOMERS[id].unique && !CUSTOMERS[id].regular);
export const MARKET_UPGRADES = {
  shelves: { label: 'Полки', desc: '+100 мест в каждом отсеке', base: 70, max: 3 },
  queue: { label: 'Очередь', desc: '+2 места для покупателей', base: 85, max: 3 },
  sign: { label: 'Вывеска', desc: 'Покупатели приходят чаще', base: 95, max: 3 },
  value: { label: 'Репутация', desc: '+12% к оплате заказа', base: 110, max: 3 },
};
export const GLOBAL_UPGRADES = {
  boots: { label: 'Дорожные башмачки', desc: 'Все ёжики ходят на 4% быстрее за уровень.', icon: 'speed', base: 170, max: 3, bonus: .04 },
  tools: { label: 'Набор садовода', desc: 'Ёжики собирают яблоки на 8% быстрее за уровень во всех садах.', icon: 'pickApple', base: 155, max: 3, bonus: .08 },
  teahouse: { label: 'Чайная у дома', desc: 'Сон всех ёжиков короче на 8% за уровень.', icon: 'bed', base: 190, max: 3, bonus: .08 },
  harnesses: { label: 'Ремни для ящиков', desc: 'Ёжики берут на 8 плодов больше за рейс из дома в любую лавку.', icon: 'crate', base: 180, max: 3, bonus: 8 },
  guild: { label: 'Торговая гильдия', desc: 'Все лавки получают на 5% больше монет за заказ за уровень.', icon: 'coin', base: 235, max: 3, bonus: .05 },
  greenhouse: { label: 'Тёплые укрытия', desc: 'Политые ягоды созревают за время на 10% меньше за уровень.', icon: 'graft', base: 260, max: 2, bonus: .10, berryFarm: true },
};
export const TRADE_ROLES = ['restock', 'vendor', 'forage', 'water'];
const goods = ['apples', 'berries', ...PRODUCED_GOODS];
export const orderLines = order => goods.filter(key => order?.[key] > 0).map(key => ({ key, label: GOODS[key].label, icon: GOODS[key].icon, quantity: order[key] }));
export const stallDemand = (state, point, id) => {
  const road = nearestRoad(point);
  return road && road.gap <= 180 && road.gap >= 46 ? demandScore(state, point, road.road, id) : 0;
};
const wildSites = [[4760,470],[4950,550],[5220,470],[5480,315],[5730,625],[5280,1530],[5850,1050]];
const additionalWildSites = [[1530,2980],[1840,3170],[2030,3470],[3960,3120],[5050,4390],[6360,945],[6620,1150]];
const patchSize = { width: 480, height: 336 };

export function newTrade() {
  return { permit: false, stallCredits: 0, stalls: [], entranceVersion:1, firstStallAt: null, coins: 0, berries: 0, berrySeeds: 0, berryKnown: false,
    berryFarm: null, wild: [], canWater: 0, marketUpgrades: 0, globalUpgrades: {}, sales: 0, visitorsSeen: [], uniqueSeen: [], orchardPerks: {}, lastLine: {} };
}
export const stallById = (state, id) => state.trade.stalls.find(stall => stall.id === id);
export const marketStock = stall => goods.reduce((n, key) => n + (stall.stock[key] ?? 0), 0);
export const queueCapacity = (stall, state) => (stall.open ? 3 : 2) + stall.levels.queue * 2 + Number(state?.upgrades.includes('queueSteward') ?? false);
export const stallPrice = state => state.trade.stallCredits ? 0 : 850 * (state.trade.stalls.length + 1);
export const marketUpgradePrice = (stall, key) => Math.ceil(MARKET_UPGRADES[key].base * 1.8 ** stall.levels[key]);
export const globalUpgradeLevel = (state, key) => state.trade.globalUpgrades?.[key] ?? 0;
export const globalUpgradePrice = (state, key) => Math.ceil(GLOBAL_UPGRADES[key].base * 1.65 ** globalUpgradeLevel(state, key));
export const globalUpgradeBonus = (state, key) => GLOBAL_UPGRADES[key].bonus * globalUpgradeLevel(state, key);
export const orderPayment = (state, stall, order) => Math.floor(order.coins * (1 + stall.levels.value * .12 + globalUpgradeBonus(state, 'guild') + (state.upgrades?.includes('marketLedger') ? .08 : 0) + (state.upgrades?.includes('trustedStall') ? .06 : 0)));
export const frontCustomer = stall => stall.customers.find(customer => customer.phase === 'queue') ?? null;
export const canServe = (stall, order) => !!order && goods.every(key => (stall.stock[key] ?? 0) >= (order[key] ?? 0));
function vendorOrders(stall, worker) {
  return stall.customers.filter(customer => customer.phase === 'queue')
    .slice(0,workerPerks(worker).includes('silverTongue') ? 2 : 1);
}
function vendorQuote(worker, order) {
  if (!workerPerks(worker).includes('silverTongue') || order.nepman) return order;
  const quote = { ...order, nepman:true, coins:Math.floor(order.coins * 1.3) };
  for (const key of goods) if (quote[key]) quote[key] = Math.ceil(quote[key] * .7);
  return quote;
}
export const farmAvailable = state => (state.trade.berryKnown && state.trade.marketUpgrades >= 2) || Boolean(state.industry?.unlocked);
const landCount = (state, berry) => state.orchards.filter(({ id }) => berry ? isBerryOrchard(id) : isPurchasedGarden(id)).length;
export const landPrice = (state, berry) => Math.ceil((berry ? FARM_PRICE : orchardBasePrice) * (berry ? farmPriceGrowth : landPriceGrowth) ** landCount(state, berry));
export const MOVE_FARM_PRICE = 160;
const onWorld = (p, margin = 0) => Number.isFinite(p?.x) && Number.isFinite(p?.y) && p.x >= WORLD.x + margin && p.y >= WORLD.y + margin
  && p.x < WORLD.x + WORLD.width - margin && p.y < WORLD.y + WORLD.height - margin;
const inPlot = (box, point, extra = 0) => point.x >= box.x - extra && point.x <= box.x + box.width + extra
  && point.y >= box.y - extra && point.y <= box.y + box.height + extra;

function project(point, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy)));
  return { x: a.x + dx * t, y: a.y + dy * t };
}

const paths = TRADE_ROADS.map(path => path.map(([x,y]) => ({x,y})));
const links = new Map();
const keyOf = point => `${point.x},${point.y}`;
function link(a,b) {
  const key = keyOf(a);
  if (!links.has(key)) links.set(key, []);
  links.get(key).push(b);
}
for (const path of paths) {
  for (let i = 1; i < path.length; i++) {
    link(path[i-1], path[i]);
    link(path[i], path[i-1]);
  }
}

function nearestRoad(point) {
  let best = null;
  for (const [road, path] of paths.entries()) {
    for (let i = 1; i < path.length; i++) {
      const a = path[i-1], b = path[i];
      const lane = project(point,a,b);
      const gap = distance(point,lane);
      if (!best || gap < best.gap) best = { lane, gap, road, a, b };
    }
  }
  return best;
}

export function marketSite(state, point, plots, ignoreId) {
  if (!onWorld(point, 100) || terrainKind(point) !== 'ground' || riverDistance(point) < 80 || distance(point, {x:2945,y:1443}) < 116
    || plots.some(plot => inPlot(plot, point, 72))
    || industryStations(state).some(site => distance(site, point) < 130)
    || state.trade.stalls.some(stall => stall.id !== ignoreId && distance(stall, point) < 165)) return null;
  const road = nearestRoad(point);
  if (road.gap < 46 || road.gap > 180) return null;
  const corners = [[-42,-32],[42,-32],[-42,26],[42,26]];
  if (corners.some(([x,y]) => terrainKind({ x: point.x + x, y: point.y + y }) !== 'ground')) return null;
  const open = corners.every(([x, y]) => terrainKind({ x: point.x + x * 2, y: point.y + y * 2 }) === 'ground');
  const demand = marketDemand(state, point, road.road, ignoreId).score;
  return { x: point.x, y: point.y, road: road.road, lane: road.lane, traffic: trafficLevel(demand), demand, open };
}

function roadRoute(gate, gateNode, lane, a, b) {
  const seen = new Set([keyOf(gateNode)]);
  const search = [{ node: gateNode, trail: [] }];
  for (const { node, trail } of search) {
    if (node === a || node === b) return [...trail, node, lane].filter(point => onWorld(point) && distance(point, gate) > 1);
    for (const next of links.get(keyOf(node)) ?? []) {
      if (!seen.has(keyOf(next))) {
        seen.add(keyOf(next));
        search.push({ node: next, trail: [...trail, node] });
      }
    }
  }
  return [lane];
}

const gateNodes = TRADE_ENTRANCES.map(([road,end]) => paths[road].at(end ? -1 : 0));
const branchGates = [[2, 0], [3, 0], [4, 1], [5, 1]];
function customerRoute(stall, gateIndex) {
  const { a,b } = nearestRoad(stall.lane);
  const gate = TRADE_GATES[gateIndex];
  return { points:roadRoute(gate,gateNodes[gateIndex],stall.lane,a,b), index:0 };
}

function note(state, text, symbol = 'coin') {
  state.notice = { text, symbol, at: state.time, serial: state.nextId++ };
}
function explain(state, key, text) {
  state.guide = { text, key, serial: state.nextId++ };
}
const mayOfferBerries = state => state.trade.berryKnown || (Number.isFinite(state.trade.firstStallAt)
  && state.time - state.trade.firstStallAt >= BERRY_OFFER_DELAY);

function chooseOffer(state, kind, random) {
  const person = CUSTOMERS[kind];
  const previous = state.trade.lastLine[kind];
  const choices = person.offers.flatMap(([, berries], index) => !berries || state.trade.berryKnown ? [index] : []);
  const fresh = choices.filter(index => index !== previous);
  const lines = fresh.length ? fresh : choices;
  const choice = person.regular && previous === undefined ? lines[0] : lines[Math.floor(random(state) * lines.length)];
  state.trade.lastLine[kind] = choice;
  return [kind, choice];
}

function nextOffer(state, random) {
  const hasBerryOrder = state.trade.stalls.some(item => item.customers.some(c => c.phase !== 'leave' && c.order.berries));
  if (!state.trade.berryKnown && !hasBerryOrder && mayOfferBerries(state)) {
    state.trade.lastLine.agatha = 0;
    return ['agatha', 0];
  }
  const uncommon = Object.keys(CUSTOMERS).filter(id => CUSTOMERS[id].unique && (state.trade.sales >= 1 || CUSTOMERS[id].firstStall) && !state.trade.uniqueSeen.includes(id)
    && !state.trade.stalls.some(item => item.customers.some(customer => customer.kind === id)));
  if (uncommon.length && (state.trade.sales >= 1 || state.trade.stalls.some(stall => stall.customers.some(customer => customer.kind === 'bobby'))) && random(state) < .25) {
    return chooseOffer(state, uncommon[Math.floor(random(state) * uncommon.length)], random);
  }
  const present = new Set(state.trade.stalls.flatMap(item => item.customers.filter(customer => customer.phase !== 'leave').map(customer => customer.kind)));
  const pool = [...ordinaryVisitors, 'bobby', 'bobby', ...(state.trade.berryKnown ? ['agatha', 'lily'] : [])];
  const absent = pool.filter(id => !present.has(id));
  const ordinary = state.trade.sales === 0 && !present.has('bobby') ? ['bobby'] : absent.length ? absent : pool;
  return chooseOffer(state, ordinary[Math.floor(random(state) * ordinary.length)], random);
}

function revealBerries(state) {
  if (state.trade.berryKnown) return;
  state.trade.berryKnown = true;
  seedWildSites(state,[...wildSites,...additionalWildSites]);
  explain(state, 'wildBerries', 'Покупатель просит ягоды! Дикие кусты растут в дальнем лесу. Собери ягоды сам или назначь ёжика на лесной сбор. После двух улучшений лавки можно купить ферму.');
}

function acceptCustomerOrder(state, customer) {
  const { order } = customer;
  if (order.accepted || (order.berries && !mayOfferBerries(state))) return false;
  order.accepted = true;
  if (order.berries) revealBerries(state);
  return true;
}

function spawnCustomer(state, stall, random) {
  const [kind, choice] = nextOffer(state, random);
  const [apples,berries,coins,line] = CUSTOMERS[kind].offers[choice];
  const firstBerry = berries && !state.trade.berryKnown;
  const feeds = stall.road === 0 ? TRADE_GATES.map((_, i) => i) : branchGates[stall.road - 1];
  // A stall on the main road draws mainly from the closer end, with occasional through traffic.
  const sorted = [...feeds].sort((a,b) => distance(TRADE_GATES[a],stall) - distance(TRADE_GATES[b],stall));
  const gate = random(state) < .72 ? sorted[0] : sorted[Math.floor(random(state) * sorted.length)];
  const order = { apples, berries, coins: Math.floor(coins * .72), line, accepted: false, commission: !!firstBerry };
  const products = state.industry?.knownProducts ?? [];
  if (!firstBerry && products.length && random(state) < .46) {
    const key = products[Math.floor(random(state) * products.length)];
    const amount = 3 + Math.floor(random(state) * 5);
    Object.assign(order, { apples: 0, berries: 0, [key]: amount, coins: 100 + amount * GOODS[key].value,
      line: productLine(key, kind, state.nextId) });
  }
  stall.customers.push({ id: state.nextId++, kind, ...TRADE_GATES[gate], gate, order, phase: 'walk',
    route: customerRoute(stall,gate) });
}

function leave(stall, customer) {
  const home = TRADE_GATES[customer.gate];
  const route = customerRoute(stall, customer.gate);
  customer.phase = 'leave';
  customer.route = { points: [stall.lane,...route.points.slice(0,-1).reverse(), home], index: 0 };
}

export function advanceCustomers(state, seconds, random) {
  for (const patch of state.trade.wild) {
    if (patch.fruit === 0 && patch.readyAt <= state.time) patch.fruit = 14;
  }
  for (const stall of state.trade.stalls) {
    const intake = waitForScientistIntake(state,stall) && !frontCustomer(stall);
    let queueSize = 0;
    stall.customers = stall.customers.filter(customer => {
      if (customer.phase === 'leave') return !followRoute(customer, customer.route, visitorStride, seconds);
      if (customer.phase === 'walk' && !intake && followRoute(customer, customer.route, visitorStride, seconds)) {
        customer.phase = 'queue';
        if (!state.trade.visitorsSeen.includes(customer.kind)) state.trade.visitorsSeen.push(customer.kind);
        if (CUSTOMERS[customer.kind].unique) state.trade.uniqueSeen.push(customer.kind);
        queueSize++;
        return true;
      }
      if (customer.phase === 'queue') {
        const i = queueSize++;
        const dx = stall.lane.x - stall.x, dy = stall.lane.y - stall.y;
        const length = Math.hypot(dx,dy) || 1;
        const ahead = Math.min(1, (i * 12 + 28) / length);
        const spot = { x: stall.x + dx * ahead + dy / length * i * 21, y: stall.y + dy * ahead - dx / length * i * 21 };
        followRoute(customer, { points: [spot], index: 0 }, 110, seconds);
      }
      return true;
    });
    const active = stall.customers.filter(customer => customer.phase !== 'leave').length;
    const extraApproach = queueSize < 2 && stockedCounter(stall) && (activeVendor(state,stall)?.stats.handling ?? 0) >= 7 ? 1 : 0;
    if (state.time >= stall.spawnAt && active < queueCapacity(stall,state) + extraApproach) {
      spawnCustomer(state,stall,random);
      stall.traffic = trafficLevel(marketDemand(state, stall, stall.road, stall.id).score);
      const returning = state.upgrades.includes('returningGuests') && state.workers.some(worker => worker.stallId === stall.id && worker.workRole === 'vendor');
      stall.spawnAt = state.time + visitorWait(state, stall) * (returning ? .95 : 1) / (1 + decorationBonus(state,stall,'market'));
    }
  }
}

const supplyHome = (state, stall, key) => nearestHome(state, stall, key, key === 'apples' ? stall.reserve : 0);
function automaticDemand(state, stall, key, worker, forOrder = false) {
  const requested = frontCustomer(stall)?.order[key] ?? 0;
  const target = forOrder ? requested : stallStockTarget(state, stall, key, requested);
  const left = target - (stall.stock[key] ?? 0) - incomingStallGoods(state, stall, key);
  if (left <= 0) return 0;
  const home = supplyHome(state, stall, key);
  const inHouse = home ? homeStock(state,home,key) - Math.max(freightReserve(state,homeId(home)),key === 'apples' && !home.id ? stall.reserve : 0) : 0;
  const capacity = 23 + worker.stats.strength * 9 + freightPerkBonus(worker) + globalUpgradeBonus(state, 'harnesses')
    + (state.upgrades.includes('tradeCrates') ? 12 : 0) + (state.upgrades.includes('trailSatchels') ? 16 : 0);
  return Math.min(left, inHouse, capacity, shelfRoom(state, stall, key));
}
function restockItem(state, stall, worker, items, forOrder = false) {
  return items.find(key => !state.jobs.some(job => job.kind === 'restock' && job.stallId === stall.id && job.key === key && !job.cargo)
    && automaticDemand(state, stall, key, worker, forOrder) > 0);
}
function completeSale(state, stall, customer, worker) {
  if (!vendorOrders(stall,worker).some(item => item.id === customer.id) || !customer.order.accepted || !canServe(stall,customer.order)) return false;
  const items = orderLines(customer.order).map(({ key, quantity }) => ({ key, quantity }));
  for (const { key, quantity } of items) stall.stock[key] -= quantity;
  const earned = Math.floor(orderPayment(state, stall, customer.order) * (1 + (worker ? perkEffect(worker,'sale') : 0)));
  uniqueWork(state,worker,'vendor');
  state.trade.coins += earned;
  recordReceipt(state, `stall:${stall.id}`, 'coin', earned);
  state.trade.sales++;
  recordWork(state,worker,'served',1);
  stall.recentSales = [{ id: customer.id, guest: customer.kind, items, earned }, ...(stall.recentSales ?? [])].slice(0, 5);
  leave(stall,customer);
  advanceScientist(state,stall.id);
  if (state.trade.sales === 1) explain(state, 'firstSale', 'Первая продажа! Монеты можно потратить на полки, вывеску и место для очереди. Продавец-ёжик тоже сможет принимать заказы.');
  else if (state.trade.sales === 15) explain(state,'expeditions','На дальних тропах теперь можно заметить необычные следы. Некоторые из них ведут к местам для временных вылазок.');
  return true;
}

export const landFootprint = point => ({ x: point.x - patchSize.width / 2, y: point.y - patchSize.height / 2, ...patchSize });

export function landSite(state, point, plots, ignoredPlot) {
  if (!onWorld(point, 260)) return null;
  const box = landFootprint(point);
  const margin = 54;
  if (plots.some(plot => plot !== ignoredPlot && box.x < plot.x + plot.width + margin && box.x + box.width > plot.x - margin
      && box.y < plot.y + plot.height + margin && box.y + box.height > plot.y - margin)
    || inPlot(box, HOUSE, margin) || industryStations(state).filter(site => site.kind !== 'tractor').some(site => inPlot(box, site, margin))
    || state.trade.stalls.some(stall => inPlot(box, stall, margin))
    || state.trade.wild.some(patch => inPlot(box, patch, 24))) return null;
  for (let y = box.y; y <= box.y + box.height; y += 24) {
    for (let x = box.x; x <= box.x + box.width; x += 24) {
      if (terrainKind({x,y}) !== 'ground') return null;
    }
  }
  return box;
}

export function farmSite(state, point, plots, moving = false, orchardId = BERRY_ORCHARD) {
  const existing = moving ? berryBounds(state, orchardId) : undefined;
  if (moving && !existing) return null;
  const box = landSite(state, point, plots, existing);
  if (!box) return null;
  const rich = ['forest','south'].includes(regionAt(point.x,point.y));
  return { ...box, rich, water: waterSource(point) };
}

function movePlot(state, orchard, oldSite, site) {
  const dx = site.x - oldSite.x, dy = site.y - oldSite.y;
  if (orchard.id === BERRY_ORCHARD) state.trade.berryFarm = site;
  else orchard.plot = site;
  for (const item of [orchard.basket, ...orchard.sprinklers, ...state.trees.filter(tree => tree.orchardId === orchard.id)]) {
    item.x += dx;
    item.y += dy;
  }
  for (const job of state.jobs.filter(job => job.kind === 'pick' && job.orchardId === orchard.id && job.phase === 'pick')) job.phase = 'seek';
}

function nearbySite(point, find, limit) {
  const step = 24;
  for (let ring = step; ring <= limit; ring += step) {
    for (let shift = -ring; shift <= ring; shift += step) {
      const offsets = [[shift, -ring], [shift, ring], [-ring, shift], [ring, shift]];
      for (const [dx, dy] of offsets) {
        const site = find({ x: point.x + dx, y: point.y + dy });
        if (site) return site;
      }
    }
  }
  return null;
}

export function migrateTradeSites(state, plots) {
  for (const stall of state.trade.stalls) {
    const find = point => marketSite(state,point,plots,stall.id);
    if (find(stall)) continue;
    const site = nearbySite(stall,find,360);
    if (!site) continue;
    const dx = site.x - stall.x, dy = site.y - stall.y;
    Object.assign(stall,site);
    for (const customer of stall.customers) {
      if (customer.phase === 'walk') Object.assign(customer,TRADE_GATES[customer.gate],{ route:customerRoute(stall,customer.gate) });
      else if (customer.phase === 'queue') {
        customer.x += dx;
        customer.y += dy;
      }
    }
  }

  const orchard = state.orchards.find(item => item.id === 'berry');
  const farm = state.trade.berryFarm;
  if (!farm || !orchard) return;
  const center = { x:farm.x + farm.width / 2, y:farm.y + farm.height / 2 };
  const find = point => farmSite(state,point,plots,true);
  if (find(center)) return;
  const site = nearbySite(center,find,960);
  if (site) movePlot(state, orchard, farm, site);
}

export function migrateMarketProgress(state) {
  const { trade } = state;
  if (!trade.expandedWildBerries && trade.berryKnown) seedWildSites(state,additionalWildSites);
  if (trade.entranceVersion !== 1) {
    for (const stall of trade.stalls) for (const customer of stall.customers) {
      if (customer.phase === 'walk' && customer.route?.index === 0 && customer.route.points.length > 1) customer.route.index = 1;
    }
    trade.entranceVersion = 1;
  }
  trade.globalUpgrades ??= {};
  for (const stall of trade.stalls) {
    if (stall.recentSales === undefined) continue;
    stall.recentSales = Array.isArray(stall.recentSales) ? stall.recentSales.filter(sale => Number.isSafeInteger(sale?.id)
      && Object.hasOwn(CUSTOMERS, sale.guest) && Number.isSafeInteger(sale.earned) && sale.earned >= 0
      && Array.isArray(sale.items) && sale.items.every(item => goods.includes(item?.key)
        && Number.isSafeInteger(item.quantity) && item.quantity > 0)).slice(0, 5) : [];
  }
  trade.visitorsSeen ??= [...new Set([
    ...trade.uniqueSeen,
    ...trade.stalls.flatMap(stall => stall.customers.filter(customer => customer.phase !== 'walk').map(customer => customer.kind)),
  ])];
  if (trade.firstStallAt !== undefined) {
    for (const stall of trade.stalls) stall.spawnAt = Math.min(stall.spawnAt, state.time + visitorWait(state, stall));
    return;
  }
  trade.firstStallAt = trade.stalls.length ? state.time : null;
  for (const stall of trade.stalls) {
    stall.spawnAt = Math.max(stall.spawnAt, state.time + firstVisitorDelay);
    if (!trade.berryKnown) stall.customers = stall.customers.filter(customer => !customer.order.berries);
  }
}

function seedWildSites(state, sites) {
  for (const [x,y] of sites) {
    const point = {x,y};
    if (state.trade.wild.some(patch => distance(patch,point) < 24)
      || state.orchards.some(orchard => orchard.plot && inPlot(orchard.plot,point,20))
      || state.trade.berryFarm && inPlot(state.trade.berryFarm,point,20)
      || industryStations(state).some(site => distance(site,point) < 90)
      || state.trade.stalls.some(stall => distance(stall,point) < 90)) continue;
    state.trade.wild.push({id:state.nextId++,x,y,fruit:12+state.trade.wild.length%3*3,readyAt:0});
  }
  state.trade.expandedWildBerries = true;
}

let banks;
function riverBanks() {
  if (banks) return banks;
  banks = [];
  for (let y = WORLD.y + 40; y < WORLD.y + WORLD.height - 30; y += 48) {
    for (let x = 2500; x < 4270; x += 24) {
      const sample = {x,y};
      if (terrainKind(sample) !== 'ground') continue;
      const offset = riverDistance(sample);
      if (offset >= 48 && offset <= 66) banks.push(sample);
    }
  }
  return banks;
}

export function waterSource(point) {
  return riverBanks().reduce((best, sample) => distance(sample,point) < distance(best,point) ? sample : best, riverBanks()[0]);
}

export function startCropGrowth(state, tree) {
  const farm = berryBounds(state, tree.orchardId);
  const duration = tree.variety === 'berry' ? (farm.rich ? 18000 : 14000) : VARIETIES[tree.variety].regrowth;
  const wetland = tree.variety === 'marshBerry' && hasResearch(state,'wetlandCrops') && riverDistance(tree) < 420;
  tree.readyAt = state.time + duration * (1 - globalUpgradeBonus(state, 'greenhouse'))
    * (state.upgrades.includes('farmWater') ? .8 : 1) * (farm?.glazed ? .78 : 1) * (wetland ? .7 : 1);
}
export function waterByPerk(state) {
  if (riverDry(state)) return;
  for (const worker of state.workers) {
    if (!worker.orchardId || worker.expeditionId || worker.stayAt || worker.train || worker.pairing || worker.retirePending
      || worker.sleepUntil !== null || worker.stamina <= 0 || (worker.rainCheckAt ?? 0) > state.time
      || !workerPerks(worker).includes('rainmaker')) continue;
    const nearby = state.trees.filter(tree => tree.orchardId === worker.orchardId && isFieldCrop(tree.variety)
      && !tree.fruit && tree.readyAt === null && distance(tree,worker) <= 145);
    nearby.sort((a,b) => distance(a,worker) - distance(b,worker)).slice(0,6).forEach(tree => startCropGrowth(state,tree));
    recordWork(state,worker,'watered',Math.min(6,nearby.length));
    worker.rainCheckAt = state.time + (nearby.length ? 6000 : 500);
  }
}
function waterPlants(state, target, amount) {
  if (riverDry(state)) return 0;
  const dry = state.trees.filter(tree => isFieldCrop(tree.variety) && tree.orchardId === target.orchardId && !tree.fruit && tree.readyAt === null
    && distance(tree,target) <= 145).sort((a,b) => distance(a,target) - distance(b,target)).slice(0,amount);
  for (const tree of dry) startCropGrowth(state, tree);
  return dry.length;
}
function wildHarvest(state, patch, amount = patch?.fruit ?? 0) {
  if (!patch?.fruit || !amount) return 0;
  const taken = Math.min(amount, patch.fruit);
  patch.fruit -= taken;
  rememberProduction(state,'berries');
  if (!patch.fruit) patch.readyAt = state.time + 145000;
  if (!state.trade.bonusSeed) {
    state.trade.berrySeeds++;
    state.trade.bonusSeed = true;
    recordReceipt(state, patch.id, 'seed', 1);
  }
  return taken;
}

export const tradeActions = {
  permit(state) {
    if (!state.unlocked || state.trade.permit || state.apples < PERMIT_PRICE || !state.orchards.some(orchard => orchard.id === 'forest')) return false;
    adjustStock(state, 'apples', -PERMIT_PRICE);
    state.trade.permit = true;
    state.trade.stallCredits++;
    explain(state, 'permit', 'Разрешение куплено. Поставь первую лавку рядом с дорогой и прими заказ. Свободные ёжики принесут нужные плоды из дома. Можно назначить снабженца, чтобы он пополнял запасы заранее.');
    return true;
  },
  placeMarket(state, { point, stallId }, { plots }) {
    const site = marketSite(state,point,plots,stallId);
    if (!site || !state.trade.permit) return false;
    if (stallId !== undefined && stallId !== null) {
      const stall = stallById(state,stallId);
      if (!stall || state.trade.coins < 80) return false;
      state.trade.coins -= 80;
      for (const customer of stall.customers) if (customer.phase === 'queue' && CUSTOMERS[customer.kind].unique) {
        state.trade.uniqueSeen = state.trade.uniqueSeen.filter(kind => kind !== customer.kind);
      }
      Object.assign(stall,site,{customers:[],spawnAt:state.time+firstVisitorDelay});
      note(state, 'Лавка перенесена.');
      return true;
    }
    const price = stallPrice(state);
    if (state.trade.coins < price) return false;
    state.trade.coins -= price;
    if (state.trade.stallCredits) state.trade.stallCredits--;
    state.trade.firstStallAt ??= state.time;
    state.trade.stalls.push({ ...site, id: state.nextId++, stock: { apples:0, berries:0 }, reserve: 100, levels: { shelves:0, queue:0, sign:0, value:0 },
      customers: [], spawnAt: state.time + firstVisitorDelay, price });
    return true;
  },
  toggleStallStocking(state, { stallId }) {
    const stall = stallById(state, stallId);
    if (!stall) return false;
    stall.stocking = stall.stocking === false;
    return true;
  },
  returnStock(state,{stallId}) {
    const stall = stallById(state,stallId);
    if (!stall || !marketStock(stall)) return false;
    for (const key of goods) {
      adjustStock(state,key,stall.stock[key]);
      stall.stock[key] = 0;
    }
    return true;
  },
  setReserve(state,{stallId, amount}) {
    const stall = stallById(state,stallId);
    if (!stall || !Number.isSafeInteger(amount) || amount < 0) return false;
    stall.reserve = amount;
    return true;
  },
  acceptOrder(state, { stallId, customerId }) {
    const stall = stallById(state,stallId);
    const customer = stall && frontCustomer(stall);
    return customer?.id === customerId && acceptCustomerOrder(state, customer);
  },
  fillOrder(state, { stallId, customerId }) {
    const stall = stallById(state,stallId);
    const customer = stall && frontCustomer(stall);
    return customer?.id === customerId && completeSale(state,stall,customer);
  },
  declineOrder(state, { stallId, customerId }) {
    const stall = stallById(state,stallId);
    const customer = stall && frontCustomer(stall);
    if (!customer || customer.id !== customerId) return false;
    if (CUSTOMERS[customer.kind].unique) state.trade.uniqueSeen = state.trade.uniqueSeen.filter(kind => kind !== customer.kind);
    leave(stall,customer);
    advanceScientist(state,stall.id);
    return true;
  },
  buyMarketUpgrade(state, { stallId, key }) {
    const stall = stallById(state,stallId);
    if (!stall || !Object.hasOwn(MARKET_UPGRADES,key) || stall.levels[key] >= MARKET_UPGRADES[key].max) return false;
    const price = marketUpgradePrice(stall,key);
    if (state.trade.coins < price) return false;
    state.trade.coins -= price;
    stall.levels[key]++;
    state.trade.marketUpgrades++;
    note(state, 'Лавка улучшена.');
    return true;
  },
  buyGlobalUpgrade(state, { key }) {
    if (!state.trade.permit || !Object.hasOwn(GLOBAL_UPGRADES, key)) return false;
    const project = GLOBAL_UPGRADES[key];
    const level = globalUpgradeLevel(state, key);
    const price = globalUpgradePrice(state, key);
    if (level >= project.max || state.trade.coins < price || (project.berryFarm && !state.trade.berryFarm)) return false;
    state.trade.coins -= price;
    state.trade.globalUpgrades[key] = level + 1;
    if (key === 'greenhouse') {
      const ratio = (1 - project.bonus * (level + 1)) / (1 - project.bonus * level);
      for (const tree of state.trees) {
        if (isFieldCrop(tree.variety) && !tree.fruit && tree.readyAt > state.time) {
          tree.readyAt = state.time + (tree.readyAt - state.time) * ratio;
        }
      }
    }
    note(state, `${project.label} — куплено.`, project.icon);
    return true;
  },
  pickWild(state, { id }) {
    const taken = wildHarvest(state,state.trade.wild.find(item => item.id === id));
    if (!taken) return false;
    state.trade.berries += taken;
    recordReceipt(state, id, 'berry', taken);
    return true;
  },
  placeGarden(state, { point }, { plots }) {
    const cost = landPrice(state, false);
    if (!state.trade.permit || state.trade.coins < cost) return false;
    const site = landSite(state, point, plots);
    if (!site) return false;
    const id = `apple-${landCount(state, false) + 1}`;
    const orchard = makeOrchard(id, { x: site.x + 68, y: site.y + site.height - 62 });
    state.orchards.push({ ...orchard, plot: site });
    state.trade.coins -= cost;
    note(state, `${orchardName(id)} открыт.`, 'seed');
    return true;
  },
  moveGarden(state, { point, orchardId }, { plots, gardenBounds }) {
    const orchard = orchardById(state, orchardId);
    if (!isPurchasedGarden(orchardId) || !orchard || state.trade.coins < MOVE_FARM_PRICE) return false;
    const site = landSite(state, point, plots, gardenBounds(orchardId));
    if (!site || (site.x === orchard.plot.x && site.y === orchard.plot.y)) return false;
    state.trade.coins -= MOVE_FARM_PRICE;
    movePlot(state, orchard, orchard.plot, site);
    note(state, 'Сад перенесён вместе с деревьями.', 'seed');
    return true;
  },
  placeFarm(state, { point, moving = false, orchardId = BERRY_ORCHARD }, { plots }) {
    const orchard = moving && orchardById(state, orchardId);
    const farm = orchard && berryBounds(state, orchardId);
    const cost = moving ? MOVE_FARM_PRICE : landPrice(state, true);
    if ((moving ? !farm : !farmAvailable(state)) || state.trade.coins < cost) return false;
    const site = farmSite(state,point,plots,moving,orchardId);
    if (!site) return false;
    if (moving && site.x === farm.x && site.y === farm.y) return false;
    state.trade.coins -= cost;
    if (orchard) {
      movePlot(state, orchard, farm, farm.glazed ? { ...site,glazed:true } : site);
      note(state, 'Ферма перенесена вместе с посевами.', 'berry');
    } else {
      const count = landCount(state, true);
      const id = count ? `berry-${count + 1}` : BERRY_ORCHARD;
      const farmOrchard = makeOrchard(id, { x: site.x + 68, y: site.y + site.height - 62 });
      if (!count) state.trade.berryFarm = site;
      else farmOrchard.plot = site;
      state.orchards.push(farmOrchard);
      state.trade.berrySeeds += 2;
      if (!count) explain(state, 'berryFarm', 'Посади кусты, набери воду у отмеченного берега, затем нажми на сухой куст. Одна лейка поливает до трёх соседних кустов. Полив можно поручить ёжику.');
      else note(state, `${orchardName(id)} открыт.`, 'berry');
    }
    return true;
  },
  buyBerrySeed(state) {
    if (!state.trade.berryFarm || state.trade.coins < 35) return false;
    state.trade.coins -= 35;
    state.trade.berrySeeds++;
    return true;
  },
  refillCan(state, { orchardId = BERRY_ORCHARD }) {
    const farm = berryBounds(state, orchardId);
    if (!farm || riverDry(state) || state.trade.canWater >= (state.trade.largeCan ? 5 : 3) || state.time < (state.trade.refillAt ?? 0)) return false;
    const previous = state.trade.canWater;
    state.trade.canWater = state.trade.largeCan ? 5 : 3;
    const center = { x: farm.x + farm.width / 2, y: farm.y + farm.height / 2 };
    state.trade.refillAt = state.time + Math.min(18000, distance(farm.water, center) * 9);
    recordReceipt(state, `water-${farm.water.x},${farm.water.y}`, 'water', state.trade.canWater - previous);
    return true;
  },
  glazeFarm(state, { orchardId }) {
    const farm = berryBounds(state,orchardId);
    if (!farm || farm.glazed || !hasResearch(state,'farmGlass') || state.trade.coins < 850) return false;
    state.trade.coins -= 850;
    farm.glazed = true;
    return true;
  },
  waterPlant(state,{id}) {
    const tree = state.trees.find(item => item.id === id && isFieldCrop(item.variety) && item.readyAt === null && !item.fruit);
    if (!tree || !state.trade.canWater) return false;
    const irrigated = waterPlants(state,tree,state.trade.canWater + Number(state.upgrades.includes('wateringTote')));
    state.trade.canWater = Math.max(0,state.trade.canWater - irrigated);
    return irrigated > 0;
  },
  buyWaterCan(state) {
    if (!state.trade.berryFarm || state.trade.largeCan || state.apples < 260) return false;
    adjustStock(state, 'apples', -260); state.trade.largeCan = true;
    return true;
  },
  buyOrchardTrade(state, { orchardId, key }) {
    if (!state.trade.permit || !orchardById(state, orchardId) || isBerryOrchard(orchardId)) return false;
    const perks = state.trade.orchardPerks[orchardId] ?? { depot:false, mulch:false };
    if (key === 'depot' && !perks.depot && state.trade.coins >= 210) {
      state.trade.coins -= 210; perks.depot = true;
    } else if (key === 'mulch' && !perks.mulch && state.trade.berries >= 90 && state.trade.berryFarm) {
      adjustStock(state, 'berries', -90); perks.mulch = true;
    } else return false;
    state.trade.orchardPerks[orchardId] = perks;
    return true;
  },
  removeMarket(state, { stallId }) {
    const stall = stallById(state,stallId);
    if (!stall) return false;
    for (const key of goods) adjustStock(state,key,stall.stock[key]);
    for (const job of state.jobs.filter(job => job.stallId === stall.id && job.cargo)) adjustStock(state,job.cargo.key,job.cargo.amount);
    for (const customer of stall.customers) if (customer.phase === 'queue' && CUSTOMERS[customer.kind].unique) {
      state.trade.uniqueSeen = state.trade.uniqueSeen.filter(kind => kind !== customer.kind);
    }
    state.jobs = state.jobs.filter(job => job.stallId !== stall.id);
    state.trade.stalls = state.trade.stalls.filter(item => item.id !== stall.id);
    for (const worker of state.workers.filter(worker => worker.stallId === stall.id)) {
      worker.stallId = state.trade.stalls[0]?.id ?? null;
      if (worker.stallId === null && ['restock','vendor'].includes(worker.workRole)) worker.workRole = 'auto';
    }
    if (stall.price) {
      const refund = Math.floor(stall.price / 2);
      state.trade.coins += refund;
      recordReceipt(state, 'coins', 'coin', refund);
    } else state.trade.stallCredits++;
    return true;
  },
};

function scientistJob(state, worker) {
  const stall = state.scientist?.stage === 'accepted' && scientistStall(state);
  if (!stall) return null;
  if (worker.workRole === 'auto' && state.jobs.some(job => job.scientist && state.workers.some(other =>
    other.id === job.workers[0] && other.workRole === 'auto'))) return null;
  const key = Object.keys(SCIENTIST_GOODS).find(key => scientistDemand(state,key) && stockCount(state,key)
    && !state.jobs.some(job => job.scientist && job.key === key && !job.cargo));
  return key ? { scientist:true, kind:'restock', phase:'house', key, orchardId:worker.orchardId, workers:[worker.id] } : null;
}

export function scheduleCommission(state, worker) {
  if (worker.workRole !== 'auto') return null;
  for (const stall of state.trade.stalls) {
    const customer = frontCustomer(stall);
    if (!customer?.order.accepted || state.workers.some(other => other.workRole === 'restock' && other.stallId === stall.id
      && other.sleepUntil === null && other.stamina > 0)) continue;
    const key = restockItem(state, stall, worker, goods, true);
    if (key) return { kind: 'restock', phase: 'house', key, stallId: stall.id,
      commissionId: customer.id, orchardId: worker.orchardId, workers: [worker.id] };
  }
  return scientistJob(state,worker);
}

export function scheduleTrade(state, worker) {
  const job = { kind: worker.workRole, orchardId: worker.orchardId, workers: [worker.id] };
  if (worker.workRole === 'forage') {
    const patch = state.trade.wild.filter(p => p.fruit && !state.jobs.some(other => other.patchId === p.id))
      .sort((a,b) => distance(worker,a) - distance(worker,b))[0];
    if (patch) return { ...job, phase: 'toPatch', patchId: patch.id };
  }
  if (worker.workRole === 'water') {
    if (riverDry(state)) return null;
    const target = state.trees.find(tree => isFieldCrop(tree.variety) && tree.orchardId === worker.orchardId && !tree.fruit && tree.readyAt === null
      && !state.jobs.some(other => other.kind === 'water' && other.treeId === tree.id));
    if (target) return { ...job, phase: workerPerks(worker).includes('rainmaker') ? 'water' : 'refill', treeId: target.id };
  }
  const stall = stallById(state,worker.stallId);
  if (!stall) return worker.workRole === 'restock' ? scientistJob(state,worker) : null;
  if (worker.workRole === 'vendor') {
    const customer = vendorOrders(stall,worker).find(({order}) => !order.accepted && (!order.berries || mayOfferBerries(state))
      || canServe(stall,vendorQuote(worker,order)));
    if (customer && !state.jobs.some(other => other.kind === 'vendor' && other.stallId === stall.id)) {
      return { ...job, phase: 'counter', stallId: stall.id, customerId: customer.id };
    }
  }
  const unstaffedSupply = worker.workRole === 'vendor' && !frontCustomer(stall)
    && !state.workers.some(other => other.workRole === 'restock' && other.stallId === stall.id);
  if (worker.workRole === 'restock' || unstaffedSupply) {
    const requested = goods.filter(key => (frontCustomer(stall)?.order[key] ?? 0) > (stall.stock[key] ?? 0));
    const order = requested.includes('berries') ? ['berries', ...requested.filter(key => key !== 'berries')] : requested;
    const key = restockItem(state, stall, worker, order, true) ?? restockItem(state, stall, worker, goods);
    if (key) return { ...job, kind:'restock', phase:'house', key, stallId:stall.id };
    if (!unstaffedSupply) return scientistJob(state,worker);
  }
  return null;
}

export function moveTradeJob(state, job, worker, stride, seconds, house, roads = [], plan = target => routeTo(worker, target, undefined, roads)) {
  const walk = target => {
    if (!job.route || job.route.x !== target.x || job.route.y !== target.y) job.route = plan(target);
    // A changed destination clears the job on a failed path so no worker stays pinned.
    const loaded = job.cargo || job.kind === 'forage' && job.phase === 'return';
    return !job.route ? null : followRoute(worker,job.route,stride * (loaded ? loadingBayBonus(state,worker) : 1),seconds,roads);
  };
  if (job.kind === 'forage') {
    if (job.phase === 'toPatch') {
      const patch = state.trade.wild.find(item => item.id === job.patchId);
      if (!patch?.fruit) return true;
      const arrived = walk(patch);
      if (arrived !== true) return arrived === null;
      job.amount = wildHarvest(state,patch,5 + worker.stats.foraging * 3 + perkEffect(worker,'extraBerries') + (state.upgrades.includes('forestPockets') ? 4 : 0) + (state.upgrades.includes('forestLining') ? 2 : 0));
      if (job.amount && workerPerks(worker).includes('berryWhisperer')) {
        job.amount *= 2;
        const dormant = state.trade.wild.filter(item => item !== patch && !item.fruit);
        if (dormant.length) {
          state.berryRandom = (Math.imul(state.berryRandom ?? state.random,1664525) + 1013904223) >>> 0;
          const other = dormant[state.berryRandom % dormant.length];
          other.readyAt = Math.min(other.readyAt,state.time + 2000);
        }
      }
      job.phase = 'return';
      recordWork(state,worker,'picked',job.amount);
      return false;
    }
    const arrived = walk(house);
    if (arrived === false) return false;
    adjustStock(state, 'berries', job.amount, house);
    uniqueWork(state,worker,'forage');
    return true;
  }
  if (job.kind === 'water') {
    const target = state.trees.find(tree => tree.id === job.treeId);
    if (!target || target.orchardId !== worker.orchardId || worker.workRole !== 'water' || target.readyAt !== null || target.fruit) return true;
    if (job.phase === 'refill') {
      const arrived = walk(berryBounds(state, target.orchardId).water);
      if (arrived !== true) return arrived === null;
      job.phase = 'water';
      return false;
    }
    const arrived = walk(target);
    if (arrived !== true) return arrived === null;
    const watered = waterPlants(state,target,workerPerks(worker).includes('rainmaker') ? 6 : (state.trade.largeCan ? 5 : 3) + perkEffect(worker,'extraWater'));
    recordWork(state,worker,'watered',watered);
    if (watered) uniqueWork(state,worker,'water');
    return true;
  }
  if (job.scientist) {
    const stall = scientistStall(state);
    if (!stall || state.scientist?.stage !== 'accepted') {
      if (job.cargo) adjustStock(state,job.key,job.cargo.amount,nearestHome(state,worker));
      return true;
    }
    if (!job.cargo) {
      const source = nearestHome(state,stall,job.key);
      if (!source || !scientistDemand(state,job.key)) return true;
      const arrived = walk(source);
      if (arrived !== true) return arrived === null;
      const amount = Math.min(scientistDemand(state,job.key),homeStock(state,source,job.key),23 + worker.stats.strength * 9 + freightPerkBonus(worker));
      if (!amount) return true;
      adjustStock(state,job.key,-amount,source);
      job.cargo = { key:job.key, amount };
      job.phase = 'stall';
    } else {
      const arrived = walk(stall);
      if (arrived === null) adjustStock(state,job.key,job.cargo.amount,nearestHome(state,worker));
      if (arrived) { depositScientist(state,job.key,job.cargo.amount,stall); uniqueWork(state,worker,'restock'); }
      return arrived !== false;
    }
    return false;
  }
  const stall = stallById(state,job.stallId);
  if (!stall) return true;
  if (job.kind === 'restock') {
    if (job.phase === 'house') {
      if (job.commissionId !== undefined && frontCustomer(stall)?.id !== job.commissionId) return true;
      const source = supplyHome(state, stall, job.key);
      if (!source) return true;
      const arrived = walk(source);
      if (arrived !== true) return arrived === null;
      const amount = automaticDemand(state, stall, job.key, worker, job.commissionId !== undefined);
      if (amount <= 0) return true;
      job.cargo = { key:job.key, amount };
      adjustStock(state,job.key,-amount,source);
      job.phase = 'stall';
      return false;
    }
    const arrived = walk(stall);
    if (arrived === false) return false;
    const { key, amount } = job.cargo;
    const accepted = arrived ? Math.min(amount, shelfRoom(state, stall, key, false)) : 0;
    if (accepted) {
      stall.stock[key] = (stall.stock[key] ?? 0) + accepted;
      recordReceipt(state, `stall:${stall.id}`, GOODS[key].icon, accepted);
      recordWork(state,worker,'delivered',accepted);
      uniqueWork(state,worker,'restock');
    }
    if (amount > accepted) adjustStock(state, key, amount - accepted, nearestHome(state, worker));
    return true;
  }
  const orders = vendorOrders(stall,worker);
  if (!orders.some(customer => customer.id === job.customerId)) return true;
  const arrived = walk(stall);
  if (arrived !== true) return arrived === null;
  job.phase = 'serve';
  for (const customer of orders) {
    if (customer.order.accepted || !customer.order.berries || mayOfferBerries(state)) {
      customer.order = vendorQuote(worker,customer.order);
      acceptCustomerOrder(state, customer);
    }
  }
  job.until ??= state.time + Math.max(2500,11900 - worker.stats.handling * 800) * .65 * perkEffect(worker,'service',1);
  if (state.time < job.until) return false;
  for (const customer of orders) if (canServe(stall,customer.order)) completeSale(state,stall,customer,worker);
  return true;
}
