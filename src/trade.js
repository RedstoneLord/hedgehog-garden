import {trackForecast} from './forecast-telemetry.js';
import { ESTATE_MODERN, PLOT_RETROFITS, PRODUCED_GOODS, LATE_UPGRADE_BALANCE } from './config.js';
import { MINERAL_SUPPLY, LAND_PLACEMENT as landPlacement, MARKET_BALANCE as market, FARM_BALANCE as farmRules,
  UNIQUE_EFFECTS, STARTING_TRADE, EXPEDITION_SALES, WILD_BERRY_SITES as wildSites,
  ADDITIONAL_WILD_BERRY_SITES as additionalWildSites, LAND_FOOTPRINT as patchSize,
  BRANCH_GATES as branchGates, PERMIT_PRICE, FARM_PRICE, ORCHARD_LAND_PRICE as orchardBasePrice,
  ORCHARD_LAND_GROWTH as landPriceGrowth, FARM_LAND_GROWTH as farmPriceGrowth, MOVE_FARM_PRICE,
  BERRY_OFFER_DELAY, FIRST_VISITOR_DELAY as firstVisitorDelay, VISITOR_INTERVALS as visitorIntervals,
  VISITOR_STRIDE as visitorStride, MARKET_UPGRADES, GLOBAL_UPGRADES } from './config.js';
import { incomingStallGoods, shelfRoom, stallStockTarget, stallCapacity } from './market-storage.js';
export { stallCapacity } from './market-storage.js';
import { productLine } from './market-dialogue.js';
import { freightPerkBonus, perkEffect, uniqueWork, workerPerks } from './perks.js';
import { advanceScientist, depositScientist, SCIENTIST_GOODS, scientistDemand, scientistStall, waitForScientistIntake } from './commission.js';
import { decorationBonus, hasResearch } from './research.js';
import { CUSTOMERS } from './customers.js';
import { berryBounds, BERRY_ORCHARD, HOUSE, isBerryOrchard, isFieldCrop, isPurchasedGarden, makeOrchard, orchardById, orchardName, VARIETIES, WORK_ROLES } from './orchard.js';
import { distance, followRoute, routeTo } from './routes.js';
import { regionAt, riverDistance, terrainKind, TRADE_ENTRANCES, TRADE_GATES, TRADE_ROADS, WORLD } from './terrain.js';

import { adjustStock, freightReserve, freightIndex, GOODS, homeId, homeStock, homesFor, industryStations, loadingBayBonus, nearestHome, rememberProduction, stockCount } from './industry.js';
import { demandScore, marketDemand, trafficLevel } from './siting.js';
import { recordReceipt } from './resource-receipts.js';
import { recordWork } from './worker-records.js';
import { workerOnDuty } from './robot-memory.js';
import { retrofitSampleDiscount, riverDry, spendRetrofitSample } from './expeditions.js';

const activeVendor = (state,stall) => state.workers.find(worker => worker.stallId === stall.id && worker.workRole === 'vendor'
  && !worker.expeditionId && !worker.pendingAssignment && !worker.retirePending && worker.sleepUntil === null
  && worker.stamina > 0 && distance(worker,stall) <= market.staffedRadius);
const stockedCounter = stall => stall.stock.apples >= market.fruitStockThreshold || stall.stock.berries >= market.fruitStockThreshold
  || PRODUCED_GOODS.some(key => stall.stock[key] >= market.productStockThreshold);
export const fairActive = (state,stall) => (stall.fairUntil ?? 0) > state.time;
export const exhibitionVarieties = (state,stall) => new Set(state.trees.filter(tree => tree.fruit
  && distance(tree,stall) <= ESTATE_MODERN.exhibitionRadius).map(tree => tree.variety)).size;
function visitorWait(state, stall) {
  const { base, competition } = marketDemand(state, stall, stall.road, stall.id);
  const queue = stall.customers.filter(customer => customer.phase !== 'leave').length;
  const steadyService = queue <= market.steadyQueue && stockedCounter(stall) && activeVendor(state,stall);
  return visitorIntervals[trafficLevel(base)] * (steadyService ? market.staffedTrafficFactor : 1) / (competition * (1 + stall.levels.sign * market.signTrafficBonus));
}
const ordinaryVisitors = Object.keys(CUSTOMERS).filter(id => !CUSTOMERS[id].unique && !CUSTOMERS[id].regular);
export const TRADE_ROLES = ['restock', 'vendor', 'forage', 'water', 'digClay'];
export const CLAY_WORKPLACE = 'river-bank';
const goods = ['apples', 'berries', ...PRODUCED_GOODS];
export const orderLines = order => goods.filter(key => order?.[key] > 0).map(key => ({ key, label: GOODS[key].label, icon: GOODS[key].icon, quantity: order[key] }));
export const stallDemand = (state, point, id) => {
  const road = nearestRoad(point);
  return road && road.gap <= market.roadGapMax && road.gap >= market.roadGapMin ? demandScore(state, point, road.road, id) : 0;
};

export function newTrade() {
  return { permit: false, stallCredits: 0, stalls: [], entranceVersion:1, firstStallAt: null, coins: STARTING_TRADE.coins, berries: STARTING_TRADE.berries, berrySeeds: 0, berryKnown: false,
    berryFarm: null, wild: [], canWater: 0, marketUpgrades: 0, globalUpgrades: {}, sales: 0, visitorsSeen: [], uniqueSeen: [], orchardPerks: {}, lastLine: {} };
}
export const stallById = (state, id) => state.trade.stalls.find(stall => stall.id === id);
export const marketStock = stall => goods.reduce((n, key) => n + (stall.stock[key] ?? 0), 0);
export const queueCapacity = (stall, state) => (stall.open ? market.openQueue : market.closedQueue) + stall.levels.queue * market.extraQueuePerUpgrade + Number(state?.upgrades.includes('queueSteward') ?? false);
export const stallPrice = state => state.trade.stallCredits ? 0 : market.stallPriceStep * (state.trade.stalls.length + 1);
export const marketUpgradePrice = (stall, key) => Math.ceil(MARKET_UPGRADES[key].base * market.stallUpgradeGrowth ** stall.levels[key]);
export const globalUpgradeLevel = (state, key) => state.trade.globalUpgrades?.[key] ?? 0;
export const globalUpgradePrice = (state, key) => Math.ceil(GLOBAL_UPGRADES[key].base * market.globalUpgradeGrowth ** globalUpgradeLevel(state, key));
export const globalUpgradeBonus = (state, key) => GLOBAL_UPGRADES[key].bonus * globalUpgradeLevel(state, key);
export const orderPayment = (state, stall, order) => Math.floor(order.coins * (1 + stall.levels.value * market.valuePerLevel + globalUpgradeBonus(state, 'guild') + (state.upgrades?.includes('marketLedger') ? market.ledgerBonus : 0) + (state.upgrades?.includes('trustedStall') ? market.trustedStallBonus : 0)));
export const frontCustomer = stall => stall.customers.find(customer => customer.phase === 'queue') ?? null;
export const canServe = (stall, order) => !!order && goods.every(key => (stall.stock[key] ?? 0) >= (order[key] ?? 0));
function vendorOrders(stall, worker) {
  return stall.customers.filter(customer => customer.phase === 'queue')
    .slice(0,workerPerks(worker).includes('silverTongue') ? UNIQUE_EFFECTS.doubleOrders : 1);
}
function vendorQuote(worker, order) {
  if (!workerPerks(worker).includes('silverTongue') || order.nepman) return order;
  const quote = { ...order, nepman:true, coins:Math.floor(order.coins * UNIQUE_EFFECTS.vendorPay) };
  for (const key of goods) if (quote[key]) quote[key] = Math.ceil(quote[key] * UNIQUE_EFFECTS.vendorGoods);
  return quote;
}
export const farmAvailable = state => (state.trade.berryKnown && state.trade.marketUpgrades >= farmRules.upgradesToBuy) || Boolean(state.industry?.unlocked);
export const wildBerryPatch = state => state.trade.wild.find(patch => patch.fruit > 0) ?? state.trade.wild[0];
const landCount = (state, berry) => state.orchards.filter(({ id }) => berry ? isBerryOrchard(id) : isPurchasedGarden(id)).length;
export const landPrice = (state, berry) => Math.ceil((berry ? FARM_PRICE : orchardBasePrice) * (berry ? farmPriceGrowth : landPriceGrowth) ** landCount(state, berry));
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
  const { placement } = market;
  if (!onWorld(point, placement.mapMargin) || terrainKind(point) !== 'ground' || riverDistance(point) < placement.riverMargin || distance(point, HOUSE) < placement.houseGap
    || plots.some(plot => inPlot(plot, point, placement.plotGap))
    || industryStations(state).some(site => distance(site, point) < placement.stationGap)
    || state.trade.stalls.some(stall => stall.id !== ignoreId && distance(stall, point) < placement.stallGap)) return null;
  const road = nearestRoad(point);
  if (road.gap < market.roadGapMin || road.gap > market.roadGapMax) return null;
  const { corners } = placement;
  if (corners.some(([x,y]) => terrainKind({ x: point.x + x, y: point.y + y }) !== 'ground')) return null;
  const open = corners.every(([x, y]) => terrainKind({ x: point.x + x * placement.openScale, y: point.y + y * placement.openScale }) === 'ground');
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
function customerRoute(stall, gateIndex) {
  const { a,b } = nearestRoad(stall.lane);
  const gate = TRADE_GATES[gateIndex];
  return { points:roadRoute(gate,gateNodes[gateIndex],stall.lane,a,b), index:0 };
}

function note(state, text, symbol = 'coin') {
  state.notice = { text, symbol, at: state.time, serial: state.nextId++ };
}
function explain(state, key, text, point) {
  state.guide = { text, key, serial: state.nextId++, ...(point && { point:{ x:point.x, y:point.y } }) };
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
  const uncommon = Object.keys(CUSTOMERS).filter(id => CUSTOMERS[id].unique && (state.trade.sales >= market.uniqueAfterSales || CUSTOMERS[id].firstStall) && !state.trade.uniqueSeen.includes(id)
    && !state.trade.stalls.some(item => item.customers.some(customer => customer.kind === id)));
  if (uncommon.length && (state.trade.sales >= market.uniqueAfterSales || state.trade.stalls.some(stall => stall.customers.some(customer => customer.kind === market.firstOrdinaryVisitor))) && random(state) < market.uniqueVisitorChance) {
    return chooseOffer(state, uncommon[Math.floor(random(state) * uncommon.length)], random);
  }
  const present = new Set(state.trade.stalls.flatMap(item => item.customers.filter(customer => customer.phase !== 'leave').map(customer => customer.kind)));
  const pool = [...ordinaryVisitors, ...market.featuredVisitors, ...(state.trade.berryKnown ? market.berryVisitors : [])];
  const absent = pool.filter(id => !present.has(id));
  const ordinary = state.trade.sales === 0 && !present.has(market.firstOrdinaryVisitor) ? [market.firstOrdinaryVisitor] : absent.length ? absent : pool;
  return chooseOffer(state, ordinary[Math.floor(random(state) * ordinary.length)], random);
}

function revealBerries(state) {
  if (state.trade.berryKnown) return;
  state.trade.berryKnown = true;
  seedWildSites(state,[...wildSites,...additionalWildSites]);
  const upgrades = farmAvailable(state) ? '' : ` Купи два улучшения лавки, чтобы открыть ферму.`;
  const farmHint = state.trade.berryFarm ? '' : `${upgrades} Копи ${landPrice(state,true)} монет на ферму и проверяй прогресс в «Целях сада».`;
  explain(state, 'wildBerries', `В Диком лесу поспели ягоды. Нажми на спелый куст или назначь ёжика в Дикий лес на работу «${WORK_ROLES.forage}». Гости попросят ягоды, когда они появятся в запасах.${farmHint}`,wildBerryPatch(state));
}

function acceptCustomerOrder(state, stall, customer) {
  const { order } = customer;
  if (order.accepted || (order.berries && !mayOfferBerries(state))) return false;
  if (!refreshRequest(state,stall,customer)) {
    leave(stall,customer);
    return true;
  }
  order.accepted = true;
  if (order.berries) revealBerries(state);
  return true;
}

function orderStock(state, stall, key, current) {
  let stock = stockCount(state,key) + state.industry.workshops.reduce((sum,shop) => sum + (shop.output[key] ?? 0),0);
  for (const other of state.trade.stalls) {
    const booked = other.customers.reduce((sum,customer) => sum + (customer === current || customer.phase === 'leave' ? 0 : customer.order[key] ?? 0),0);
    const shelf = other.stock[key] ?? 0;
    stock -= other === stall ? booked - shelf : Math.max(0,booked - shelf);
  }
  return Math.max(0,Math.floor(stock));
}

function refreshRequest(state,stall,customer) {
  const {order} = customer;
  if (order.accepted || order.commission) return true;
  const lines = orderLines(order);
  let total = 0;
  const original = lines.reduce((sum,line) => sum + line.quantity,0);
  for (const {key,quantity} of lines) {
    order[key] = Math.min(quantity,orderStock(state,stall,key,customer));
    total += order[key];
  }
  if (!total) return false;
  if (total < original) {
    order.coins = Math.max(1,Math.floor(order.coins * total / original));
    const current = orderLines(order);
    order.line = current.length === 1 ? productLine(current[0].key,customer.kind,customer.id) : 'Возьму яблоки и ягоды из твоих запасов.';
  }
  return true;
}

function spawnCustomer(state, stall, random) {
  const stock = Object.fromEntries(goods.map(key => [key,orderStock(state,stall,key)]));
  if (!Object.values(stock).some(Boolean)) return;
  const [kind, choice] = nextOffer(state, random);
  const [apples,berries,coins,line] = CUSTOMERS[kind].offers[choice];
  const feeds = stall.road === 0 ? TRADE_GATES.map((_, i) => i) : branchGates[stall.road - 1];
  // A stall on the main road draws mainly from the closer end, with occasional through traffic.
  const sorted = [...feeds].sort((a,b) => distance(TRADE_GATES[a],stall) - distance(TRADE_GATES[b],stall));
  const gate = random(state) < market.nearestEntranceChance ? sorted[0] : sorted[Math.floor(random(state) * sorted.length)];
  const appleCount = Math.min(apples,stock.apples);
  const berryCount = Math.min(berries,stock.berries);
  const order = { apples:appleCount, berries:berryCount, coins: Math.max(1,Math.floor(coins * market.rawPriceRate
    * (appleCount + berryCount) / (apples + berries))), line, accepted:false, commission:false };
  const products = PRODUCED_GOODS.filter(key => stock[key] > 0);
  const fair = fairActive(state,stall);
  if (products.length && (fair || !appleCount && !berryCount || random(state) < market.productOrderChance)) {
    const key = products[Math.floor(random(state) * products.length)];
    const amount = Math.min(stock[key],market.productOrderMin + Math.floor(random(state) * market.productOrderVariants));
    Object.assign(order, { apples: 0, berries: 0, [key]: amount, coins: market.productOrderBaseCoins + amount * GOODS[key].value,
      line: productLine(key, kind, state.nextId) });
    if (fair) {
      order.coins = Math.floor(order.coins * ESTATE_MODERN.fairPay);
      order.line = `Мне для ярмарки! ${order.line}`;
    }
  } else if (!appleCount && !berryCount) {
    const key = stock.apples ? 'apples' : stock.berries ? 'berries' : null;
    if (!key) return;
    const amount = Math.min(stock[key],apples + berries);
    Object.assign(order,{[key]:amount,coins:Math.max(1,Math.floor(coins * market.rawPriceRate * amount / (apples + berries))),
      line:productLine(key,kind,state.nextId)});
  } else if (appleCount !== apples || berryCount !== berries) {
    order.line = appleCount && berryCount ? 'Возьму яблоки и ягоды из твоих запасов.' : productLine(appleCount ? 'apples' : 'berries',kind,state.nextId);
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
  if (!state.trade.berryKnown && mayOfferBerries(state)
    && !state.trade.stalls.some(stall => stall.customers.some(customer => customer.phase !== 'leave' && customer.order.commission))) revealBerries(state);
  for (const patch of state.trade.wild) {
    if (patch.fruit === 0 && patch.readyAt <= state.time) patch.fruit = farmRules.wildRegrownYield;
  }
  for (const stall of state.trade.stalls) {
    const intake = waitForScientistIntake(state,stall) && !frontCustomer(stall);
    let queueSize = 0;
    stall.customers = stall.customers.filter(customer => {
      if (customer.phase === 'leave') return !followRoute(customer, customer.route, visitorStride, seconds);
      if (customer.phase === 'walk' && !intake && followRoute(customer, customer.route, visitorStride, seconds)) {
        if (!refreshRequest(state,stall,customer)) {
          leave(stall,customer);
          return true;
        }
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
        const ahead = Math.min(1, (i * market.queueAlongSpacing + market.queueFirstOffset) / length);
        const spot = { x: stall.x + dx * ahead + dy / length * i * market.queueSideSpacing, y: stall.y + dy * ahead - dx / length * i * market.queueSideSpacing };
        followRoute(customer, { points: [spot], index: 0 }, market.queueStride, seconds);
      }
      return true;
    });
    const active = stall.customers.filter(customer => customer.phase !== 'leave').length;
    const extraApproach = queueSize < market.steadyQueue && stockedCounter(stall) && (activeVendor(state,stall)?.stats.handling ?? 0) >= market.extraApproachHandling ? market.bonusQueue : 0;
    if (state.time >= stall.spawnAt && active < queueCapacity(stall,state) + extraApproach) {
      spawnCustomer(state,stall,random);
      stall.traffic = trafficLevel(marketDemand(state, stall, stall.road, stall.id).score);
      const returning = state.upgrades.includes('returningGuests') && state.workers.some(worker => worker.stallId === stall.id && worker.workRole === 'vendor');
      const show = hasResearch(state,'exhibition') && (stall.exhibitionAward || exhibitionVarieties(state,stall) >= ESTATE_MODERN.exhibitionCrops);
      stall.spawnAt = state.time + visitorWait(state, stall) / (show ? 1 + ESTATE_MODERN.exhibitionBonus : 1)
        * (fairActive(state,stall) ? ESTATE_MODERN.fairTrafficFactor : 1)
        * (returning ? market.returningVisitorFactor : 1) / (1 + decorationBonus(state,stall,'market'));
    }
  }
}

const supplyHome = (state, stall, key) => nearestHome(state, stall, key, key === 'apples' ? stall.reserve : 0);
function automaticDemand(state, stall, key, worker, forOrder = false, inbound=key=>incomingStallGoods(state,stall,key)) {
  const requested = frontCustomer(stall)?.order[key] ?? 0;
  const target = forOrder ? requested : stallStockTarget(state, stall, key, requested);
  const current=stall.stock[key]??0;
  if(target<=current)return 0;
  const incoming=inbound(key);
  const left = target - current - incoming;
  if (left <= 0) return 0;
  const home = supplyHome(state, stall, key);
  const inHouse = home ? homeStock(state,home,key) - Math.max(freightReserve(state,homeId(home)),key === 'apples' && !home.id ? stall.reserve : 0) : 0;
  const capacity = market.cargoBase + worker.stats.strength * market.cargoPerStrength + freightPerkBonus(worker) + globalUpgradeBonus(state, 'harnesses')
    + (state.upgrades.includes('tradeCrates') ? market.tradeCrates : 0) + (state.upgrades.includes('trailSatchels') ? market.trailSatchels : 0);
  return Math.min(left, inHouse, capacity, Math.max(0,stallCapacity(stall)-current-incoming));
}
function restockItem(state, stall, worker, items, forOrder = false) {
  const reserved=new Set(),cargo=new Map();
  for(const job of state.jobs)if(job.kind==='restock'&&job.stallId===stall.id) {
    if(!job.cargo)reserved.add(job.key);
    else cargo.set(job.cargo.key,(cargo.get(job.cargo.key)??0)+job.cargo.amount);
  }
  let index;
  const inbound=key=>(index??=freightIndex(state)).incoming(`stall:${stall.id}`,key)+(cargo.get(key)??0);
  return items.find(key => !reserved.has(key) && automaticDemand(state, stall, key, worker, forOrder,inbound) > 0);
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
  stall.recentSales = [{ id: customer.id, guest: customer.kind, items, earned }, ...(stall.recentSales ?? [])].slice(0, market.recentSalesLimit);
  leave(stall,customer);
  advanceScientist(state,stall.id);
  if (state.trade.sales === 1) explain(state, 'firstSale', 'Первая продажа! Монеты можно потратить на полки, вывеску и место для очереди. Продавец-ёжик тоже сможет принимать заказы.');
  else if (state.trade.sales === EXPEDITION_SALES) explain(state,'expeditions','На дальних тропах теперь можно заметить необычные следы. Некоторые из них ведут к местам для временных вылазок.');
  return true;
}

export function serveWithRobot(state, stall, customerId) {
  const customer = frontCustomer(stall);
  if (!customer || customer.id !== customerId || !canServe(stall,customer.order)
    || (!customer.order.accepted && customer.order.berries && !mayOfferBerries(state))
    || state.workers.some(worker => worker.stallId === stall.id && worker.workRole === 'vendor' && workerOnDuty(worker))) return false;
  acceptCustomerOrder(state,stall,customer);
  return completeSale(state,stall,customer);
}

export const landFootprint = point => ({ x: point.x - patchSize.width / 2, y: point.y - patchSize.height / 2, ...patchSize });

export function landSite(state, point, plots, ignoredPlot) {
  if (!onWorld(point, landPlacement.edge)) return null;
  const box = landFootprint(point);
  const margin = landPlacement.clearance;
  if (plots.some(plot => plot !== ignoredPlot && box.x < plot.x + plot.width + margin && box.x + box.width > plot.x - margin
      && box.y < plot.y + plot.height + margin && box.y + box.height > plot.y - margin)
    || inPlot(box, HOUSE, margin) || industryStations(state).filter(site => site.kind !== 'tractor').some(site => inPlot(box, site, margin))
    || state.trade.stalls.some(stall => inPlot(box, stall, margin))
    || state.trade.wild.some(patch => inPlot(box, patch, landPlacement.wildClearance))) return null;
  for (let y = box.y; y <= box.y + box.height; y += landPlacement.groundCheckStep) {
    for (let x = box.x; x <= box.x + box.width; x += landPlacement.groundCheckStep) {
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
        && Number.isSafeInteger(item.quantity) && item.quantity > 0)).slice(0, market.recentSalesLimit) : [];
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
    state.trade.wild.push({id:state.nextId++,x,y,fruit:farmRules.initialWildYield+state.trade.wild.length%farmRules.initialWildSpread*farmRules.initialWildYieldStep,readyAt:0});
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
  const duration = tree.variety === 'berry' ? (farm.rich ? farmRules.richBerryMs : farmRules.regularBerryMs) : VARIETIES[tree.variety].regrowth;
  const wetland = tree.variety === 'marshBerry' && hasResearch(state,'wetlandCrops') && riverDistance(tree) < farmRules.wetlandRadius;
  tree.readyAt = state.time + duration * (1 - globalUpgradeBonus(state, 'greenhouse'))
    * (state.upgrades.includes('irrigationRows') ? LATE_UPGRADE_BALANCE.fieldTime : 1)
    * (state.upgrades.includes('farmWater') ? farmRules.waterUpgradeFactor : 1) * (farm?.glazed ? hasResearch(state,'greenhouseModern') ? 1 / PLOT_RETROFITS.glassBoost : farmRules.glassFactor : 1) * (wetland ? farmRules.wetlandFactor : 1);
}
export function waterByPerk(state) {
  if (riverDry(state)) return;
  for (const worker of state.workers) {
    if (!worker.orchardId || worker.expeditionId || worker.stayAt || worker.train || worker.pairing || worker.retirePending
      || worker.sleepUntil !== null || worker.stamina <= 0 || (worker.rainCheckAt ?? 0) > state.time
      || !workerPerks(worker).includes('rainmaker')) continue;
    const nearby = state.trees.filter(tree => tree.orchardId === worker.orchardId && isFieldCrop(tree.variety)
      && !tree.fruit && tree.readyAt === null && distance(tree,worker) <= farmRules.waterRadius);
    nearby.sort((a,b) => distance(a,worker) - distance(b,worker)).slice(0,farmRules.rainmakerPlants).forEach(tree => startCropGrowth(state,tree));
    recordWork(state,worker,'watered',Math.min(farmRules.rainmakerPlants,nearby.length));
    worker.rainCheckAt = state.time + (nearby.length ? farmRules.rainmakerIntervalMs : farmRules.rainmakerRetryMs);
  }
}
function waterPlants(state, target, amount) {
  if (riverDry(state)) return 0;
  const dry = state.trees.filter(tree => isFieldCrop(tree.variety) && tree.orchardId === target.orchardId && !tree.fruit && tree.readyAt === null
    && distance(tree,target) <= farmRules.waterRadius).sort((a,b) => distance(a,target) - distance(b,target)).slice(0,amount);
  for (const tree of dry) startCropGrowth(state, tree);
  return dry.length;
}
export function wildHarvest(state, patch, amount = patch?.fruit ?? 0) {
  if (!patch?.fruit || !amount) return 0;
  const taken = Math.min(amount, patch.fruit);
  patch.fruit -= taken;
  trackForecast(state,'harvested',taken,'berries','wild');
  rememberProduction(state,'berries');
  if (!patch.fruit) patch.readyAt = state.time + farmRules.wildRegrowthMs;
  if (!state.trade.bonusSeed) {
    state.trade.berrySeeds++;
    state.trade.bonusSeed = true;
    recordReceipt(state, patch.id, 'seed', 1);
  }
  return taken;
}

let clayPoint;
export const clayBank = () => clayPoint ??= waterSource(MINERAL_SUPPLY.clay.near);
export const clayReady = state => Math.max(0, (state.trade.clayReadyAt ?? 0) - state.time);
export const canDigClay = state => hasResearch(state,MINERAL_SUPPLY.clay.project) && !clayReady(state) && !riverDry(state);

export function digClay(state) {
  if (!canDigClay(state)) return 0;
  state.trade.clayReadyAt = state.time + MINERAL_SUPPLY.clay.cooldownMs;
  trackForecast(state,'mined',MINERAL_SUPPLY.clay.amount,'clay','clay-bank');
  return MINERAL_SUPPLY.clay.amount;
}

export function storeClay(state, amount, home) {
  adjustStock(state,'clay',amount,home);
  rememberProduction(state,'clay');
}

export const tradeActions = {
  enterExhibition(state,{stallId}) {
    const stall = stallById(state,stallId);
    const display = ESTATE_MODERN.exhibitionDisplay;
    if (!stall || stall.exhibitionAward || !hasResearch(state,'exhibition')
      || exhibitionVarieties(state,stall) < ESTATE_MODERN.exhibitionVarieties
      || orderStock(state,stall,'apples') < display || orderStock(state,stall,'berries') < display
      || stockCount(state,'apples') < display || stockCount(state,'berries') < display) return false;
    adjustStock(state,'apples',-display);
    adjustStock(state,'berries',-display);
    stall.exhibitionAward = true;
    state.trade.coins += ESTATE_MODERN.exhibitionPrize;
    note(state,'Жюри наградило сад. У лавки установлен кубок выставки.','gold');
    return true;
  },
  startMarketFair(state,{stallId}) {
    const stall = stallById(state,stallId);
    if (!stall || !stall.open || !hasResearch(state,'estateFair') || fairActive(state,stall)
      || (stall.fairReadyAt ?? 0) > state.time || state.trade.coins < ESTATE_MODERN.fairCost) return false;
    state.trade.coins -= ESTATE_MODERN.fairCost;
    stall.fairUntil = state.time + ESTATE_MODERN.fairDurationMs;
    stall.fairReadyAt = stall.fairUntil + ESTATE_MODERN.fairOrderMs;
    stall.spawnAt = Math.min(stall.spawnAt,state.time);
    note(state,'Ярмарка открыта. Гости приходят чаще и доплачивают за готовые товары.','coin');
    return true;
  },
  digRiverClay(state) {
    const amount = digClay(state);
    if (!amount) return false;
    storeClay(state,amount,nearestHome(state,clayBank()));
    return true;
  },
  permit(state) {
    if (!state.unlocked || state.trade.permit || state.apples < PERMIT_PRICE || !state.orchards.some(orchard => orchard.id === 'forest')) return false;
    adjustStock(state, 'apples', -PERMIT_PRICE);
    state.trade.permit = true;
    state.trade.stallCredits += market.firstStallCredits;
    explain(state, 'permit', 'Разрешение куплено. Поставь первую лавку рядом с дорогой и прими заказ. Свободные ёжики принесут нужные плоды из дома. Можно назначить снабженца, чтобы он пополнял запасы заранее.');
    return true;
  },
  placeMarket(state, { point, stallId }, { plots }) {
    const site = marketSite(state,point,plots,stallId);
    if (!site || !state.trade.permit) return false;
    if (stallId !== undefined && stallId !== null) {
      const stall = stallById(state,stallId);
      if (!stall || state.trade.coins < market.relocationPrice) return false;
      state.trade.coins -= market.relocationPrice;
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
    state.trade.stalls.push({ ...site, id: state.nextId++, stock: { apples:0, berries:0 }, reserve: market.initialReserve, levels: { shelves:0, queue:0, sign:0, value:0 },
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
    return customer?.id === customerId && acceptCustomerOrder(state, stall, customer);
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
    const orchard = makeOrchard(id, { x: site.x + landPlacement.basketX, y: site.y + site.height - landPlacement.basketY });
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
      const farmOrchard = makeOrchard(id, { x: site.x + landPlacement.basketX, y: site.y + site.height - landPlacement.basketY });
      if (!count) state.trade.berryFarm = site;
      else farmOrchard.plot = site;
      state.orchards.push(farmOrchard);
      state.trade.berrySeeds += farmRules.starterBerrySeeds;
      if (!count) explain(state, 'berryFarm', 'Посади кусты, набери воду у отмеченного берега, затем нажми на сухой куст. Одна лейка поливает до трёх соседних кустов. Полив можно поручить ёжику.');
      else note(state, `${orchardName(id)} открыт.`, 'berry');
    }
    return true;
  },
  buyBerrySeed(state) {
    if (!state.trade.berryFarm || state.trade.coins < farmRules.berrySeedPrice) return false;
    state.trade.coins -= farmRules.berrySeedPrice;
    state.trade.berrySeeds++;
    return true;
  },
  refillCan(state, { orchardId = BERRY_ORCHARD }) {
    const farm = berryBounds(state, orchardId);
    if (!farm || riverDry(state) || state.trade.canWater >= (state.trade.largeCan ? farmRules.largeCan : farmRules.normalCan) || state.time < (state.trade.refillAt ?? 0)) return false;
    const previous = state.trade.canWater;
    state.trade.canWater = state.trade.largeCan ? farmRules.largeCan : farmRules.normalCan;
    const center = { x: farm.x + farm.width / 2, y: farm.y + farm.height / 2 };
    state.trade.refillAt = state.time + Math.min(farmRules.maxRefillMs, distance(farm.water, center) * farmRules.refillMsPerStep);
    recordReceipt(state, `water-${farm.water.x},${farm.water.y}`, 'water', state.trade.canWater - previous);
    return true;
  },
  glazeFarm(state, { orchardId }) {
    const farm = berryBounds(state,orchardId);
    const discount = retrofitSampleDiscount(state,'glaze');
    if (!farm || farm.glazed || !hasResearch(state,'farmGlass') || state.trade.coins < farmRules.glazedPrice - discount) return false;
    state.trade.coins -= farmRules.glazedPrice - discount;
    if (discount) spendRetrofitSample(state,'glaze');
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
    if (!state.trade.berryFarm || state.trade.largeCan || state.apples < farmRules.wateringCanPrice) return false;
    adjustStock(state, 'apples', -farmRules.wateringCanPrice); state.trade.largeCan = true;
    return true;
  },
  buyOrchardTrade(state, { orchardId, key }) {
    if (!state.trade.permit || !orchardById(state, orchardId) || isBerryOrchard(orchardId)) return false;
    const perks = state.trade.orchardPerks[orchardId] ?? { depot:false, mulch:false };
    if (key === 'depot' && !perks.depot && state.trade.coins >= farmRules.depotPrice) {
      state.trade.coins -= farmRules.depotPrice; perks.depot = true;
    } else if (key === 'mulch' && !perks.mulch && state.trade.berries >= farmRules.mulchPrice && state.trade.berryFarm) {
      adjustStock(state, 'berries', -farmRules.mulchPrice); perks.mulch = true;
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
      const refund = Math.floor(stall.price * market.moveRefundRate);
      state.trade.coins += refund;
      recordReceipt(state, 'coins', 'coin', refund);
    } else state.trade.stallCredits += market.firstStallCredits;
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
  if (worker.workRole === 'digClay') {
    if (!canDigClay(state) || state.jobs.some(other => other.kind === 'digClay' && other.phase === 'toBank')) return null;
    return { ...job, phase:'toBank' };
  }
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
    const loaded = job.cargo || job.phase === 'return' && (job.kind === 'forage' || job.kind === 'digClay');
    return !job.route ? null : followRoute(worker,job.route,stride * (loaded ? loadingBayBonus(state,worker) : 1),seconds,roads);
  };
  if (job.kind === 'digClay') {
    if (job.phase === 'toBank') {
      if (worker.workRole !== 'digClay' || !canDigClay(state)) return true;
      const bank = clayBank();
      const arrived = walk(bank);
      if (arrived !== true) return arrived === null;
      job.amount = digClay(state);
      job.homeId = homeId(nearestHome(state,bank));
      job.phase = 'return';
      return false;
    }
    const home = homesFor(state).find(site => homeId(site) === job.homeId) ?? nearestHome(state,worker);
    const arrived = walk(home);
    if (arrived === false) return false;
    storeClay(state,job.amount,arrived ? home : nearestHome(state,worker));
    recordWork(state,worker,'delivered',job.amount);
    return true;
  }
  if (job.kind === 'forage') {
    if (job.phase === 'toPatch') {
      const patch = state.trade.wild.find(item => item.id === job.patchId);
      if (!patch?.fruit) return true;
      const arrived = walk(patch);
      if (arrived !== true) return arrived === null;
      job.amount = wildHarvest(state,patch,farmRules.forageBase + worker.stats.foraging * farmRules.foragePerStat + perkEffect(worker,'extraBerries') + (state.upgrades.includes('forestPockets') ? farmRules.forestPockets : 0) + (state.upgrades.includes('forestLining') ? farmRules.forestLining : 0));
      if (job.amount && workerPerks(worker).includes('berryWhisperer')) {
        job.amount *= farmRules.berryWhisperYield;
        const dormant = state.trade.wild.filter(item => item !== patch && !item.fruit);
        if (dormant.length) {
          state.berryRandom = (Math.imul(state.berryRandom ?? state.random,1664525) + 1013904223) >>> 0;
          const other = dormant[state.berryRandom % dormant.length];
          other.readyAt = Math.min(other.readyAt,state.time + farmRules.berryWhisperRegrowthMs);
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
    const watered = waterPlants(state,target,workerPerks(worker).includes('rainmaker') ? farmRules.rainmakerPlants : (state.trade.largeCan ? farmRules.largeCan : farmRules.normalCan) + perkEffect(worker,'extraWater'));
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
      const amount = Math.min(scientistDemand(state,job.key),homeStock(state,source,job.key),market.cargoBase + worker.stats.strength * market.cargoPerStrength + freightPerkBonus(worker));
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
      acceptCustomerOrder(state, stall, customer);
    }
  }
  job.until ??= state.time + Math.max(market.serviceMinimumMs,market.serviceBaseMs - worker.stats.handling * market.serviceHandlingMs) * market.serviceTimeFactor * perkEffect(worker,'service',1);
  if (state.time < job.until) return false;
  for (const customer of orders) if (canServe(stall,customer.order)) completeSale(state,stall,customer,worker);
  return true;
}

export { PERMIT_PRICE, FARM_PRICE, MOVE_FARM_PRICE, BERRY_OFFER_DELAY, MARKET_UPGRADES, GLOBAL_UPGRADES };
