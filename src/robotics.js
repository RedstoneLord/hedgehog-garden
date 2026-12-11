import { CONTRACT_BALANCE, GOODS, RECIPES, MINERAL_SUPPLY, POWER_BALANCE, ROBOTICS as rules, LATE_UPGRADE_BALANCE } from './config.js';
import { SCIENTIST_TARGET, scientistStall } from './commission.js';
import { riverDry } from './expeditions.js';
import {
  adjustStock, canCraft, canMine, deliveryOffers, freightIndex, homeId, incomingGoods,
  industrySite, loadFreight, nearestHome, restockWorkshopJars, robotTractorTrip, startRobotProduction, stockCount, unloadFreight, workshopInputs,
} from './industry.js';
import { HOUSE, VARIETIES, isFieldCrop } from './orchard.js';
import { blendObservation, newRobotNetwork, noteRobotEvent, observeOperation, rememberRobotObservation, workerOnDuty } from './robot-memory.js';
import { distance, followRoute } from './routes.js';
import { powerNetworks, researchActions, researchQuote } from './research.js';
import { canServe, frontCustomer, serveWithRobot, canDigClay, clayBank, digClay, storeClay, wildHarvest } from './trade.js';
import { riverDistance } from './terrain.js';

const sites = state => state.research?.sites ?? [];
export const robotCenters = state => sites(state).filter(site => site.kind === 'dataCenter');
export const robotGeneration = state => state.research?.projects.includes('robotNetwork') ? 3
  : state.research?.projects.includes('robotPlanning') ? 2 : 1;
export const robotModels = ['', 'Мята', 'Горн', 'Контур'];
// Names are stable even for legacy saves and across generation changes.
export function robotName(robot) {
  const index = Math.max(0,(robot.number || 1)-1);
  const suffix = Math.floor(index/rules.names.length);
  return rules.names[index%rules.names.length] + (suffix ? `-${suffix+1}` : '');
}
export const robotMaterials = rules.materials;
export const robotLimit = state => robotCenters(state).length * rules.perCenter;
export const robotPrice = state => Math.ceil(rules.buildCoins * rules.buildGrowth ** (state.robotics?.units.length ?? 0));
export const robotDrain = (state,rate) => rate * (state.upgrades.includes('robotEfficientCells') ? LATE_UPGRADE_BALANCE.robotDrain : 1);
export const robotChargeRate = state => rules.chargeRate * (state.upgrades.includes('robotChargeCoils') ? LATE_UPGRADE_BALANCE.robotChargeRate : 1);
export const robotCargoCapacity = (state,generation=robotGeneration(state)) => rules.capacity[generation]
  + (state.upgrades.includes('robotCargoRacks') ? LATE_UPGRADE_BALANCE.robotCargo : 0);
export const robotBasketCapacity = (state,generation=robotGeneration(state)) => rules.baskets[generation]
  + (state.upgrades.includes('robotCargoRacks') ? LATE_UPGRADE_BALANCE.robotBaskets : 0);

export function coolingAvailable(state, center, powered = true) {
  return !riverDry(state) && (riverDistance(center) <= rules.intakeReach || sites(state).some(site =>
    site.kind === 'pump' && (!powered || site.power >= rules.minPower) && distance(site,center) <= rules.pumpReach));
}

export function centerStatus(state, center) {
  if (!coolingAvailable(state,center)) return 'water';
  if (!(center.power >= rules.minPower)) return 'power';
  return 'online';
}

const chargers = state => sites(state).filter(site => site.kind === 'dataCenter' && centerStatus(state,site) === 'online'
  || site.kind === 'robotCharger' && site.availablePower >= rules.minPower);

export function robotBuildProblem(state, center) {
  if (centerStatus(state,center) !== 'online') return 'Подключи питание и подведи воду к дата-центру.';
  if ((state.robotics?.units.length ?? 0) >= robotLimit(state)) return 'Все места заняты. Ещё один дата-центр увеличит лимит.';
  if (state.trade.coins < robotPrice(state)) return 'Не хватает монет.';
  if (Object.entries(rules.materials).some(([item,amount]) => stockCount(state,item) < amount)) return 'Не хватает деталей.';
  return null;
}

export const robotActions = {
  expandRobotDock(state,{id}) {
    const center = robotCenters(state).find(site => site.id === id);
    if (!center || center.extraDock || !state.research.projects.includes('robotPlanning')
      || state.trade.coins < rules.dockCoins || stockCount(state,'terminals') < rules.dockParts) return false;
    state.trade.coins -= rules.dockCoins;
    adjustStock(state,'terminals',-rules.dockParts);
    center.extraDock = true;
    return true;
  },
  buildRobot(state,{ id }) {
    const center = robotCenters(state).find(site => site.id === id);
    if (!center || !state.research.projects.includes('robotics') || robotBuildProblem(state,center)) return false;
    state.trade.coins -= robotPrice(state);
    for (const [item,amount] of Object.entries(rules.materials)) adjustStock(state,item,-amount);
    const network = state.robotics ??= newRobotNetwork();
    const robot = { id:`robot:${state.nextId++}`, number:network.units.length + 1, x:center.x,y:center.y,
      battery:rules.newCharge, water:rules.waterTank, status:'idle', deliveries:0, units:0, jobs:0 };
    network.units.push(robot);
    noteRobotEvent(state,{type:'build',robot:robot.id,to:id});
    return true;
  },
};

export function robotPoint(state,id) {
  if (id === 'house') return HOUSE;
  if (id === SCIENTIST_TARGET) return state.scientist?.stage === 'accepted' ? scientistStall(state) : null;
  if (id?.startsWith('stall:')) return state.trade.stalls.find(stall => `stall:${stall.id}` === id);
  if (id === 'clay-bank') return clayBank();
  if (id?.startsWith('wild:')) return state.trade.wild.find(patch => `wild:${patch.id}` === id);
  if (id?.startsWith('flower:')) return state.flowers.find(flower => `flower:${flower.id}` === id);
  const orchard = state.orchards.find(orchard => orchard.id === id);
  return orchard?.basket ?? industrySite(state,id) ?? sites(state).find(site => site.id === id)
    ?? state.trees.find(tree => `plant:${tree.id}` === id);
}

const duration = (length,speed) => length / speed * 1000;
const routeLength = (origin,route) => route.points.slice(route.index)
  .reduce((sum,point,index) => sum + distance(index ? route.points[route.index + index - 1] : origin,point),0);
const routeKey = ({source,to}) => `${source}→${to}`;
const pickupKey = ({source,item}) => `load|${source}|${item}`;
const demandKey = ({to,item}) => `${to}|${item}`;
const carries = task => ['freight','harvest','forage','digClay'].includes(task.kind);
const jobKey = task => task.kind === 'freight' ? `${routeKey(task)}|${task.item}` : `${task.kind}|${task.source ?? task.to}`;
function topology(state) {
  const versions = state.upgrades.filter(key => ['roots','plot1','plot2'].includes(key));
  const plots = state.orchards.map(({id,plot,basket}) => [id,plot?.x,plot?.y,basket.x,basket.y]);
  const roads = state.industry.roads.map(({from,to,level}) => [from.x,from.y,to.x,to.y,level]);
  const layout = JSON.stringify([versions,plots,roads]);
  let hash = 2166136261;
  for (let index = 0; index < layout.length; index++) hash = Math.imul(hash ^ layout.charCodeAt(index),16777619);
  return (hash >>> 0).toString(36);
}
const routeStamp = (map,job) => `${map}:${job.from.x},${job.from.y}:${job.toPoint.x},${job.toPoint.y}`;
const live = (state,entry) => entry && state.time - entry.last <= rules.recentMs * (state.upgrades.includes('sharedLog') ? 1.6 : 1);
const generators = state => sites(state).filter(site => site.kind === 'generator');

export function workshopForecast(state, shop, inbound=(id,item)=>incomingGoods(state,id,item)) {
  const prior = state.robotics?.stations[shop.id];
  const sample = live(state,prior) && prior.recipe === shop.recipe ? prior : null;
  const needs = workshopInputs(shop);
  const inputs = Object.entries(needs).map(([item,perBatch]) => {
    const stock = shop.inputs[item] ?? 0;
    const incoming = inbound(shop.id,item);
    const consecutive = Math.floor(stock / perBatch);
    const cadence = sample?.cadence;
    const horizon = consecutive > 0 && !cadence ? null : Math.max(0,(shop.batch?.until ?? state.time) - state.time) + consecutive * (cadence ?? 0);
    return {item,stock,incoming,perBatch,horizon,covered:stock + incoming >= perBatch};
  }).sort((a,b) => (a.horizon ?? Infinity) - (b.horizon ?? Infinity));
  return { inputs, sample };
}

export function learnedRoutes(state) {
  const map = topology(state);
  return Object.values(state.robotics?.routes ?? {}).map(record => ({
    ...record, usable:live(state,record) && record.stamp.startsWith(`${map}:`),
  })).sort((a,b) => b.last - a.last);
}

function observeDemand(state, offers) {
  const network = state.robotics;
  if (state.time < (network.observeAt ?? 0)) return;
  network.observeAt = state.time + rules.demandTrendMs;
  const current = new Map();
  for (const offer of offers) {
    const key = demandKey(offer);
    current.set(key,Math.max(current.get(key) ?? 0,offer.backlog));
  }
  for (const [key,amount] of current) {
    const previous = network.demand[key];
    const continuous = previous && state.time - previous.last <= rules.demandTrendMs * 1.5;
    rememberRobotObservation(network.demand,key,{
      amount, since:continuous ? previous.since : state.time, last:state.time,
      trend:continuous ? blendObservation(previous.trend,amount - previous.amount,network.online,state.upgrades) : 0,
    });
  }
}

function reliefAt(state,id) {
  return state.jobs.reduce((count,job) => count + (job.kind === 'pick' && job.waitingForBasket
    && job.orchardId === id ? job.workers.length : 0),0);
}

function unstaffed(state,site,role) {
  return !state.workers.some(worker => worker.siteId === site.id && worker.workRole === role && workerOnDuty(worker));
}
const roleUnstaffed = (state,role) => !state.workers.some(worker=>worker.workRole===role && workerOnDuty(worker));

function localWork(state,generation,robot,emergency) {
  const occupied = new Set(state.robotics.units.filter(robot => robot.task?.kind !== 'freight')
    .map(({task}) => task?.source ?? task?.to));
  const repairs = generation >= 3 ? generators(state).filter(site => {
    const cost = state.research.projects.includes('controls') ? POWER_BALANCE.controlsCoalRepair : POWER_BALANCE.coalRepair;
    return !occupied.has(site.id) && site.broken && unstaffed(state,site,'operator') && stockCount(state,'coal') >= cost
      && (!emergency || emergency.has(site.id));
  }).map(site => ({kind:'repair',to:site.id,from:site,toPoint:site,priority:9,amount:1,workMs:rules.repairMs,
    reason:emergency ? 'Авария сети. В запасе есть уголь, генератор можно восстановить от батареи.'
      : 'Сломанный генератор снижает мощность сети. Уголь для ремонта в запасе.'})) : [];
  if (emergency) return repairs;
  const options = [];
  if (generation >= 2) for (const shop of state.industry.workshops) {
    const automated = shop.level === 3 || shop.riverMill;
    const ready = automated ? generation >= 3 && shop.batch && !shop.batch.workerId && !shop.batch.robotId
      : canCraft(state,shop,shop.recipe);
    if (occupied.has(shop.id) || state.industry.paused[shop.id] || shop.automatic === false || !unstaffed(state,shop,'maker') || !ready) continue;
    options.push({kind:'craft',to:shop.id,from:shop,toPoint:shop,priority:5,item:shop.recipe,amount:RECIPES[shop.recipe].amount,
      workMs:automated ? Math.max(0,shop.batch.until - state.time) * rules.assistedBatchFactor : RECIPES[shop.recipe].ms,
      reason:automated ? 'Ускоряет текущую партию на свободной станции.' : 'В свободной мастерской есть всё для партии.'});
  }
  if (generation >= 3) for (const tractor of state.industry.tractors) {
    if (occupied.has(tractor.id)) continue;
    const trip = robotTractorTrip(state,tractor);
    if (trip) options.push({kind:'drive',to:tractor.id,from:tractor,toPoint:trip.nextDrop?.toPoint ?? trip.toPoint,
      priority:6,amount:trip.amount,item:trip.item,workMs:trip.workMs,reason:'Свободный заправленный трактор может отвезти груз.'});
  }
  if (generation >= 3) for (const stall of state.trade.stalls) {
    const id = `stall:${stall.id}`;
    const customer = frontCustomer(stall);
    if (!customer || occupied.has(id) || state.workers.some(worker => worker.stallId === stall.id && worker.workRole === 'vendor' && workerOnDuty(worker))
      || !canServe(stall,customer.order)) continue;
    options.push({kind:'serve',to:id,from:stall,toPoint:stall,priority:5,amount:1,customerId:customer.id,
      workMs:rules.serviceMs,reason:'В лавке ждёт покупатель, товар на полке, продавец свободен.'});
  }
  options.push(...repairs);
  const project = generation >= 3 ? state.research.active : null;
  const progress = state.research.progress?.[project];
  if (project && progress?.points < researchQuote(project).points) {
    const networks = powerNetworks(state).filter(net => net.nodes.some(node => node.output > 0 || node.charge > 0
      || node.kind === 'generator' && !node.broken && (node.stock[node.fuel] > 0 || node.residual?.[node.fuel] > 0)));
    for (const lab of networks.flatMap(net => net.consumers).filter(site => ['lab','fieldLab'].includes(site.kind))) {
      if (occupied.has(lab.id) || !unstaffed(state,lab,'researcher')) continue;
      options.push({kind:'research',to:lab.id,from:lab,toPoint:lab,priority:3,amount:1,project,workMs:rules.labShiftMs,
        reason:'В подключённой лаборатории есть свободное место для выбранного исследования.'});
    }
  }
  if (generation >= 3) for (const mine of state.industry.mines) {
    if (occupied.has(mine.id) || state.industry.paused[mine.id] || !unstaffed(state,mine,'miner') || !canMine(state,mine)) continue;
    options.push({kind:'mine',to:mine.id,from:mine,toPoint:mine,priority:3,item:'coal',amount:1,
      workMs:rules.mineWorkMs,reason:'Шахта свободна, на площадке есть место для угля.'});
  }
  if (generation >= 3) {
    if (state.trade.berryKnown && roleUnstaffed(state,'forage')) {
      for (const patch of state.trade.wild) {
        const source = `wild:${patch.id}`;
        if (!patch.fruit || occupied.has(source) || state.jobs.some(job=>job.patchId===patch.id && job.phase==='toPatch')) continue;
        const home = nearestHome(state,patch);
        options.push({kind:'forage',source,to:homeId(home),from:patch,toPoint:home,item:'berries',
          amount:Math.min(patch.fruit,rules.forageCargo),priority:3,workMs:0,reason:'Спелые дикие ягоды остались без сборщика.'});
      }
    }
    if (canDigClay(state) && roleUnstaffed(state,'digClay') && !occupied.has('clay-bank')
      && !state.jobs.some(job=>job.kind==='digClay' && job.phase==='toBank')) {
      const bank=clayBank(), home=nearestHome(state,bank);
      options.push({kind:'digClay',source:'clay-bank',to:homeId(home),from:bank,toPoint:home,item:'clay',
        amount:MINERAL_SUPPLY.clay.amount,priority:4,workMs:0,reason:'Берег свободен. Глина нужна хозяйству.'});
    }
    if (state.workers.length && roleUnstaffed(state,'scout')) for (const flower of state.flowers) {
      const id=`flower:${flower.id}`;
      if (occupied.has(id)) continue;
      options.push({kind:'scout',to:id,from:flower,toPoint:flower,amount:1,priority:4,workMs:0,
        reason:'Обнаружен цветок бодрости, свободного разведчика нет.'});
    }
  }
  const orchardCrews = new Map(state.orchards.map(orchard => [orchard.id,new Set()]));
  for (const worker of state.workers) if (workerOnDuty(worker)) orchardCrews.get(worker.orchardId)?.add(worker.workRole);
  const claims = new Set(state.jobs.flatMap(job => [job.tree,job.treeId]));
  for (const tree of state.trees) {
    const id = `plant:${tree.id}`;
    const crew = orchardCrews.get(tree.orchardId);
    if (!crew || occupied.has(id) || claims.has(tree.id)) continue;
    if (generation >= 3 && tree.fruit && !crew.has('collect') && !crew.has('auto')) {
      const home = nearestHome(state,tree);
      options.push({kind:'harvest',source:id,to:homeId(home),from:tree,toPoint:home,priority:3,
        item:tree.variety,amount:Math.min(tree.fruit,rules.harvestCargo),orchard:tree.orchardId,workMs:0,
        reason:'Урожай поспел на участке без сборщика.'});
    } else if (robot.water && !riverDry(state) && isFieldCrop(tree.variety) && !tree.fruit && tree.readyAt === null && !crew.has('water') && !crew.has('farm')) {
      options.push({kind:'water',to:id,from:tree,toPoint:tree,priority:4,amount:1,workMs:0,
        reason:'На грядке сухо, в баке робота есть вода.'});
    }
  }
  return options;
}

function returnPath(actor,bases,plan) {
  let best;
  for (const base of [...bases].sort((a,b) => distance(a,actor) - distance(b,actor))) {
    if (best && distance(base,actor) >= best.length) break;
    const route = plan(actor,base);
    if (!route) continue;
    const length = routeLength(actor,route);
    if (!best || length < best.length) best = { id:base.id,route,length };
  }
  return best;
}

function chooseTask(state, robot, generation, bases, plan, offers, map, emergency, inbound) {
  const network = state.robotics;
  const speed = rules.speed[generation];
  const loadEstimate = job => {
    const estimate = network.operations[pickupKey(job)];
    return live(state,estimate) ? estimate.ms : rules.pickupMs[generation];
  };
  const generatorIds = new Set(generators(state).map(site => site.id));
  const forecasts = new Map(generation < 2 ? [] : state.industry.workshops.map(shop => [shop.id,workshopForecast(state,shop,inbound)]));
  const dependent = new Map();
  if (generation >= 3) for (const [id,{inputs}] of forecasts) for (const input of inputs) {
    if (!input.covered) dependent.set(input.item,(dependent.get(input.item) ?? 0) + (state.industry.priority[id] ?? 1));
  }
  const estimate = job => {
    const entry = network.routes[routeKey(job)];
    return live(state,entry) && entry.stamp === routeStamp(map,job)
      ? entry.ms * rules.speed[entry.generation] / speed : duration(distance(job.from,job.toPoint),speed);
  };
  const onward = new Map();
  if (generation >= 3) for (const offer of offers) {
    if (!offer.urgent || estimate(offer) > rules.followupWindowMs) continue;
    if (!onward.has(offer.source)) onward.set(offer.source,new Set());
    onward.get(offer.source).add(offer.to);
  }
  const workforce = new Map(state.orchards.map(orchard => [orchard.id,reliefAt(state,orchard.id)]));
  const shortlist = [...offers.map(trip => ({kind:'freight',...trip})),...localWork(state,generation,robot,emergency)].flatMap(job => {
    const failure = network.failures[jobKey(job)];
    if (failure?.until > state.time && failure.map === map) return [];
    const outcomeMs = duration(distance(robot,job.from),speed) + (carries(job) ? estimate(job) + loadEstimate(job) : job.workMs);
    const demand = network.demand[demandKey(job)];
    const wait = live(state,demand) ? Math.min(7,(state.time - demand.since) / rules.demandTrendMs) : 0;
    const relief = job.item === 'basket' ? workforce.get(job.source) ?? 0 : 0;
    const input = forecasts.get(job.to)?.inputs.find(input => input.item === job.item);
    const imminent = input?.horizon != null && input.incoming < input.perBatch && input.horizon <= Math.min(rules.forecastHorizonMs,
      outcomeMs * (state.research.projects.includes('outageForecast') ? 3 : 1.5));
    const manifest = state.contracts?.active[job.to];
    const timeToDeparture = manifest && manifest.departAt - state.time;
    const departureSoon = generation >= 2 && timeToDeparture > 0 && timeToDeparture < outcomeMs + rules.followupWindowMs;
    const urgent = job.urgent || imminent || departureSoon && state.research.projects.includes('transferNetwork');
    const chain = job.kind === 'craft' ? dependent.get(job.item) ?? 0 : 0;
    const power = generatorIds.has(job.to) && job.kind === 'freight';
    const nextStops = onward.get(job.to);
    const followup = job.kind === 'freight' && nextStops && nextStops.size > Number(nextStops.has(job.source));
    const score = (job.priority + Number(urgent)*4 + relief*rules.backlogWeight + wait + chain + Number(power)*2 + Number(!!followup) + Number(!!departureSoon)*3
      + Math.max(0,demand?.trend ?? 0) / 5) * (1 + Math.log1p(job.amount)) / (1 + outcomeMs / 20_000);
    const reason = chain ? 'Продукт этой партии нужен другим мастерским для продолжения работы.' : job.reason ?? (relief ? `У полной корзины ждут сборщики: ${relief}.`
      : power ? 'Пополняет запас топлива для электросети.' : imminent ? 'К следующей партии не хватит сырья.'
      : departureSoon ? 'Готовит заказ к ближайшему отправлению.'
      : job.urgent ? 'Без этого груза производство ждёт.' : wait >= 2 ? 'Станция давно ждёт пополнения.'
      : followup ? 'После разгрузки рядом останется срочный обратный рейс.'
      : 'Пополняет запас по короткому доступному маршруту.');
    return [{job,score,reason,eta:outcomeMs,relief}];
  }).sort((a,b) => b.score - a.score).slice(0,rules.routeCandidates);
  let best;
  let batteryLimited = false;
  for (const candidate of shortlist) {
    const { job } = candidate;
    const route = plan(robot,job.from);
    const loadedRoute = carries(job) && route ? plan(job.from,job.toPoint) : null;
    if (!route || carries(job) && !loadedRoute) continue;
    const back = returnPath(job.toPoint,bases,plan);
    if (!back) continue;
    const pickup = duration(routeLength(robot,route),speed);
    const transit = loadedRoute ? duration(routeLength(job.from,loadedRoute),speed) : job.workMs;
    const energy = robotDrain(state,rules.travelDrain) * (pickup + duration(back.length,speed) + (loadedRoute ? transit : 0)) / 1000
      + (loadedRoute ? 0 : job.workMs * robotDrain(state,job.kind === 'drive' ? rules.inCabDrain : rules.workDrain) / 1000);
    if (energy + rules.safeCharge > robot.battery) {
      batteryLimited = true;
      continue;
    }
    const eta = pickup + (loadedRoute && network.routes[routeKey(job)]?.stamp === routeStamp(map,job) ? estimate(job) : transit) + (loadedRoute ? loadEstimate(job) : 0);
    const score = candidate.score * (20_000 + candidate.eta) / (20_000 + eta);
    if (!best || best.score < score) best = {...candidate,route,eta,score,energy,returnTo:back.id};
  }
  if (!best) return {batteryLimited};
  const {job,route,reason,eta,relief,energy,returnTo} = best;
  return {task:{kind:job.kind,item:job.item,source:job.source,to:job.to,contract:job.contract,amount:job.amount,route,
    from:{x:job.from.x,y:job.from.y}, toPoint:{x:job.toPoint.x,y:job.toPoint.y}, started:state.time,
    eta,reason,relief,energy,returnTo,customerId:job.customerId,project:job.project,workMs:job.workMs,orchard:job.orchard,stamp:routeStamp(map,job),generation,travel:0,loaded:false}};
}

function fail(state,robot,why,map) {
  const {task} = robot;
  const previous = state.robotics.failures[jobKey(task)];
  const failures = (previous?.map === map ? previous.count : 0) + 1;
  rememberRobotObservation(state.robotics.failures,jobKey(task),{
    until:state.time + rules.failureDelayMs * Math.min(failures,4), last:state.time,map,count:failures,
  });
  noteRobotEvent(state,{type:'cancel',robot:robot.id,to:task.to,why});
  delete robot.task;
  delete robot.charge;
  robot.status = 'idle';
  robot.planAt = state.time + rules.planningMs;
}

function drive(state,robot,route,seconds,generation,onMove) {
  const drain=robotDrain(state,rules.travelDrain);
  return followRoute(robot,route,rules.speed[generation],Math.min(seconds,robot.battery / drain),state.industry.roads,spent => {
    robot.battery = Math.max(0,robot.battery - spent * drain);
    onMove?.(spent * 1000);
  });
}

function chargeRobot(state,robot,bases,plan,seconds,generation) {
  let base = bases.find(site => site.id === robot.charge?.id);
  if (!base) {
    if (state.time < (robot.chargeAt ?? 0)) return;
    robot.charge = returnPath(robot,bases,plan);
    delete robot.chargeArrived;
    base = bases.find(site => site.id === robot.charge?.id);
    if (!base) {
      robot.chargeAt = state.time + rules.idleRetryMs;
      robot.status = 'offline';
      return;
    }
    noteRobotEvent(state,{type:'charge',robot:robot.id,to:base.id});
  }
  // A protected emergency reserve cannot be used for ordinary work. It
  // allows even a fully discharged robot to crawl back to a powered charger.
  // No cargo is lost and no battery is magically restored out in the garden.
  if (!robot.battery) {
    if (!robot.rescue && distance(robot,base)>1) {
      robot.rescue=true;
      noteRobotEvent(state,{type:'recover',robot:robot.id,to:base.id,why:'Основная батарея разрядилась. Возвращается на аварийном резерве.'});
    }
    robot.status='recovering';
    if (!followRoute(robot,robot.charge.route,rules.rescueSpeed,seconds,state.industry.roads)) return;
  } else if (!drive(state,robot,robot.charge.route,seconds,generation)) {
    robot.status='charging';
    return;
  }
  delete robot.rescue;
  robot.status = 'charging';
  const ahead = state.robotics.units.filter(unit => unit.charge?.id === base.id && unit.battery < rules.fullEnough
    && distance(unit,base) <= 1).sort((a,b) => (a.chargeArrived ?? state.time) - (b.chargeArrived ?? state.time) || a.number-b.number);
  robot.chargeArrived ??= state.time;
  if (ahead.indexOf(robot) >= 1 + Number(Boolean(base.extraDock))) return;
  robot.battery = Math.min(rules.battery,robot.battery + robotChargeRate(state) * base.power * seconds);
  if (base.kind === 'dataCenter') robot.water = rules.waterTank;
  if (robot.battery >= rules.fullEnough) {
    delete robot.charge;
    delete robot.chargeArrived;
    robot.status = 'idle';
    robot.planAt = state.time + rules.planningMs;
  }
}

function complete(state,robot,task) {
  const network = state.robotics;
  if (task.kind === 'freight') {
    if (!task.recovery && !task.movedDestination && network.online) {
      const key = routeKey(task);
      const old = network.routes[key]?.stamp === task.stamp ? network.routes[key] : null;
      const ms = task.travel * rules.speed[task.generation] / rules.speed[robotGeneration(state)];
      const oldMs = old ? old.ms * rules.speed[old.generation] / rules.speed[robotGeneration(state)] : null;
      rememberRobotObservation(network.routes,key,{source:task.source,to:task.to,stamp:task.stamp,
        ms:blendObservation(oldMs,ms,network.online,state.upgrades),
        spread:blendObservation(old?.spread,Math.abs((oldMs ?? ms) - ms),network.online,state.upgrades), samples:(old?.samples ?? 0) + 1, generation:robotGeneration(state),last:state.time});
      noteRobotEvent(state,{type:'learned',robot:robot.id,from:task.source,to:task.to,spent:ms,
        why:`Оценка пути: ${Math.round(network.routes[key].ms/1000)} с · замеров: ${network.routes[key].samples}.`});
    }
    network.totals.deliveries++;
    network.totals.units += task.amount;
    network.totals.relief += task.relief;
    robot.deliveries++;
    robot.units += task.amount;
  } else {
    if (task.workBegan !== undefined && network.online) {
      const key = `${task.kind}|${task.to}`;
      observeOperation(state,key,state.time - task.workBegan,{kind:task.kind,to:task.to});
      const estimate = network.operations[key];
      noteRobotEvent(state,{type:'learned',robot:robot.id,to:task.to,
        why:`Оценка работы: ${Math.round(estimate.ms/1000)} с · замеров: ${estimate.samples}.`});
    }
    network.totals.jobs = (network.totals.jobs ?? 0) + 1;
    robot.jobs++;
  }
  noteRobotEvent(state,{type:task.kind === 'freight' ? 'delivered' : 'worked',robot:robot.id,
    to:task.to,from:task.source,item:task.item,amount:task.amount,kind:task.kind,spent:state.time - task.started,
    ...(task.impact ? {why:task.impact} : {})});
  delete robot.task;
  robot.status = 'idle';
  robot.planAt = state.time + rules.planningMs;
}

function loadHarvest(state,task,tree,harvest) {
  if (tree.variety !== task.item || !tree.fruit || state.jobs.some(job => job.tree === tree.id)
    || state.workers.some(worker => worker.orchardId === task.orchard && ['auto','collect'].includes(worker.workRole) && workerOnDuty(worker))) return false;
  task.amount = harvest(tree,task.amount);
  task.baskets = [{[tree.variety]:task.amount}];
  return task.amount > 0;
}

function activeStationJob(state,task,site) {
  if (task.kind === 'serve') return frontCustomer(site)?.id === task.customerId
    && !state.workers.some(worker => worker.stallId === site.id && worker.workRole === 'vendor' && workerOnDuty(worker));
  if (task.kind === 'repair') return site.broken && unstaffed(state,site,'operator');
  return state.research.active === task.project && unstaffed(state,site,'researcher');
}

function runTask(state,robot,seconds,generation,bases,plan,deposit,water,harvest,flower,map) {
  const {task} = robot;
  if (task.working) {
    const site = robotPoint(state,task.to);
    if (task.kind === 'drive') {
      if (site?.trip?.robotId === robot.id) robot.battery = Math.max(0,robot.battery - robotDrain(state,rules.inCabDrain) * seconds);
      else if (task.interrupted) {fail(state,robot,'Рейс прерван, груз возвращён на склад.',map);robot.refuel=true;}
      else complete(state,robot,task);
      return;
    }
    if (['research','serve','repair'].includes(task.kind)) {
      if (!robot.battery) {fail(state,robot,'Батарея разрядилась, требуется зарядка.',map);robot.refuel=true;return;}
      if (!site || !activeStationJob(state,task,site)) {
        fail(state,robot,'Работа на станции больше не нужна.',map);
        return;
      }
      robot.battery = Math.max(0,robot.battery - robotDrain(state,rules.workDrain) * seconds);
      task.worked = (task.worked ?? 0) + seconds * 1000;
      if (task.worked >= task.workMs) {
        const accepted = task.kind === 'serve' ? serveWithRobot(state,site,task.customerId)
          : task.kind === 'repair' ? researchActions.repairGenerator(state,{id:site.id}) : task.study > 0;
        if (accepted) complete(state,robot,task);
        else fail(state,robot,'Условия на станции изменились.',map);
      }
      return;
    }
    if (site && (site.batch?.robotId === robot.id || site.mineRobot === robot.id)) {
      if (!robot.battery) {
        // Preserve the committed batch and its paid ingredients, but release
        // the robot so a stalled factory cannot trap it forever.
        if(site.batch?.robotId===robot.id)delete site.batch.robotId;
        if(site.mineRobot===robot.id)delete site.mineRobot;
        fail(state,robot,'Батарея разрядилась. Незавершённая партия остаётся на станции.',map);
        robot.refuel=true;
        return;
      }
      robot.status = 'working';
      robot.battery = Math.max(0,robot.battery - robotDrain(state,rules.workDrain) * seconds);
    } else complete(state,robot,task);
    return;
  }
  if (!task.loaded && state.time - task.started > Math.max(rules.reservationMs,task.eta*2)) {
    fail(state,robot,'Не успел доехать за зарезервированным грузом.',map);
    return;
  }
  if (robot.battery <= rules.safeCharge && !task.recovery) {
    if (!task.loaded) {
      fail(state,robot,'Отменил задачу, чтобы сохранить заряд.',map);
      robot.refuel = true;
      return;
    }
    task.recovery = true;
    task.to = homeId(nearestHome(state,robot));
    task.relief = 0;
    noteRobotEvent(state,{type:'recover',robot:robot.id,to:task.to,why:'Мало заряда. Оставит груз на ближайшем складе.'});
  }
  const id = carries(task) && !task.loaded ? task.source : task.to;
  let point = robotPoint(state,id);
  if (!point && task.loaded) {
    task.recovery = true;
    task.relief = 0;
    task.to = homeId(nearestHome(state,robot));
    point = robotPoint(state,task.to);
  }
  if (!point) {
    fail(state,robot,'Станция больше недоступна.',map);
    return;
  }
  if (task.route?.x !== point.x || task.route?.y !== point.y) {
    task.route = plan(robot,point);
    if (task.loaded && (task.toPoint.x !== point.x || task.toPoint.y !== point.y)) {
      task.stamp = routeStamp(map,{...task,toPoint:point});
      task.movedDestination = true;
    }
  }
  if (!task.route || !robot.battery) {
    if (!task.loaded) fail(state,robot,'Не удалось добраться до станции.',map);
    else {
      task.recovery = true;
      task.relief = 0;
      task.to = homeId(nearestHome(state,robot));
      robot.refuel = true;
      chargeRobot(state,robot,bases,plan,seconds,generation);
    }
    return;
  }
  robot.status = task.loaded ? 'hauling' : 'approach';
  if (!drive(state,robot,task.route,seconds,task.generation,spent => { if (task.loaded) task.travel += spent; })) return;
  if (carries(task)) {
    if (!task.loaded) {
      task.loadingAt ??= state.time;
      robot.status = 'loading';
      if (state.time - task.loadingAt < rules.pickupMs[task.generation]) return;
    }
    if (task.loaded) {
      // A fuel change during the trip can make the original tank incompatible.
      const wrongFuel = point.kind === 'generator' && point.fuel !== task.item;
      if (!task.recovery && (wrongFuel || state.industry.paused[task.to])) {
        task.recovery = true;
        task.to = homeId(nearestHome(state,robot));
        noteRobotEvent(state,{type:'recover',robot:robot.id,to:task.to,why:'Станция больше не принимает этот груз.'});
        return;
      }
      const input = point.kind === 'workshop' && RECIPES[point.recipe]?.needs[task.item];
      const before = input && (point.inputs[task.item] ?? 0);
      if (task.kind==='digClay') storeClay(state,task.amount,nearestHome(state,point));
      else unloadFreight(state,task.kind === 'harvest' ? {...task,source:task.orchard} : task,deposit);
      if (input && before < input && point.inputs[task.item] >= input) {
        task.impact = `Запаса этого ингредиента теперь хватит на ${Math.floor(point.inputs[task.item]/input)} парт. До доставки не хватало даже на одну.`;
      }
      complete(state,robot,task);
      return;
    }
    const destination = robotPoint(state,task.to);
    const load = () => {
      if (task.kind==='harvest') return loadHarvest(state,task,point,harvest);
      if (task.kind==='forage') {
        if (!roleUnstaffed(state,'forage') || state.jobs.some(job=>job.patchId===point.id && job.phase==='toPatch')) return false;
        task.amount=wildHarvest(state,point,task.amount);
        return task.amount>0;
      }
      if (task.kind==='digClay') {
        if (!roleUnstaffed(state,'digClay') || state.jobs.some(job=>job.kind==='digClay' && job.phase==='toBank')) return false;
        task.amount=digClay(state);
        return task.amount>0;
      }
      return loadFreight(state,task);
    };
    if (!destination || state.industry.paused[task.to] || state.industry.paused[task.source]
      || !(task.route = plan(robot,destination))
      || !load()) {
      fail(state,robot,'Груз забрали или его станция закрылась.',map);
      return;
    }
    task.loaded = true;
    task.loadedAt = state.time;
    observeOperation(state,pickupKey(task),state.time - task.loadingAt,{kind:'loading',to:task.source,item:task.item});
    task.from = {x:point.x,y:point.y};
    task.toPoint = {x:destination.x,y:destination.y};
    task.stamp = routeStamp(map,task);
    noteRobotEvent(state,{type:'loaded',robot:robot.id,from:task.source,to:task.to,item:task.item,amount:task.amount,
      spent:state.time - task.started,why:task.item === 'basket' && task.relief ? `Освобождено место для урожая. При выборе рейса у корзины ждали сборщики: ${task.relief}.` : undefined});
    return;
  }
  if (task.kind === 'scout') {
    if (!roleUnstaffed(state,'scout') || !flower?.(point.id)) {fail(state,robot,'Цветок уже собран или разведчик вернулся к работе.',map);return;}
    complete(state,robot,task);
  } else if (task.kind === 'water') {
    const orchard = state.orchards.find(orchard => orchard.id === point.orchardId);
    if (riverDry(state) || !robot.water || !orchard || point.readyAt !== null || point.fruit
      || state.jobs.some(job => job.tree === point.id)
      || state.workers.some(worker => worker.orchardId === orchard.id && ['water','farm'].includes(worker.workRole) && workerOnDuty(worker))) {
      fail(state,robot,'Грядка уже полита или нет воды.',map);
      return;
    }
    robot.water--;
    water(point);
    complete(state,robot,task);
  } else if (task.kind === 'drive') {
    const trip = robotTractorTrip(state,point);
    const back = trip && returnPath(trip.nextDrop?.toPoint ?? trip.toPoint,bases,plan);
    if (!back || robot.battery < rules.safeCharge + robotDrain(state,rules.inCabDrain) * trip.workMs / 1000
      + robotDrain(state,rules.travelDrain) * duration(back.length,rules.speed[generation]) / 1000) {
      fail(state,robot,'Для рейса трактора не хватает груза, топлива или заряда.',map);
      return;
    }
    point.trip = {...trip,robotId:robot.id};
    task.working = true;
    task.workBegan = state.time;
    robot.status = 'working';
  } else if (['serve','repair','research'].includes(task.kind)
    ? activeStationJob(state,task,point) : startRobotProduction(state,point,task.kind,robot.id)) {
    task.working = true;
    task.workBegan = state.time;
    robot.status = 'working';
  } else fail(state,robot,'Место заняли или материалы закончились.',map);
}

export function advanceRobotics(state,seconds,{plan,deposit,water,harvest,flower}) {
  const centers = robotCenters(state);
  if (!centers.length && !state.robotics) return;
  const network = state.robotics ??= newRobotNetwork();
  const bases = chargers(state);
  const online = bases.filter(base => base.kind === 'dataCenter').length;
  if (network.online !== online) {
    network.online = online;
    noteRobotEvent(state,{type:'network',online});
  }
  const generation = robotGeneration(state);
  const map = topology(state);
  const cooled = !online && generation >= 3 && network.units.length ? centers.filter(site => coolingAvailable(state,site,false)) : [];
  const emergency = cooled.length ? new Set(powerNetworks(state).filter(net => net.consumers.some(site => cooled.includes(site)))
    .flatMap(net => net.nodes.filter(site => site.kind === 'generator').map(site => site.id))) : null;
  const offers = index => deliveryOffers(state,robotCargoCapacity(state,generation)
    + (state.contracts?.awards.gardenFleet && !state.contracts.awardSites?.gardenFleet ? CONTRACT_BALANCE.majorCargoBonus : 0),robotBasketCapacity(state,generation),generation,index);
  if (online && state.time >= (network.observeAt ?? 0)) {
    if (generation >= 2 && network.units.length) for (const shop of state.industry.workshops) {
      if (shop.level < 3 && !state.industry.paused[shop.id] && unstaffed(state,shop,'maker')) restockWorkshopJars(state,shop);
    }
    observeDemand(state,offers());
  }
  for (const robot of network.units) {
    if (robot.refuel || robot.charge) {
      chargeRobot(state,robot,bases,plan,seconds,generation);
      if (robot.status === 'idle') {
        delete robot.refuel;
        if (robot.task?.loaded) delete robot.task.route;
      }
    } else if (robot.task) runTask(state,robot,seconds,generation,bases,plan,deposit,water,harvest,flower,map);
    else if (!online && !emergency?.size) robot.status = 'offline';
    else if (state.time >= (robot.planAt ?? 0)) {
      const index=freightIndex(state);
      const {task,batteryLimited} = chooseTask(state,robot,generation,online ? bases : cooled,plan,online ? offers(index) : [],map,online ? null : emergency,index.incoming);
      if (task) {
        robot.task = task;
        robot.status = 'approach';
        noteRobotEvent(state,{type:'decision',robot:robot.id,from:task.source,to:task.to,item:task.item,
          amount:task.amount,kind:task.kind,why:task.reason,eta:task.eta});
      } else if (online && (robot.battery < rules.fullEnough - rules.safeCharge || batteryLimited && robot.battery < rules.fullEnough)) {
        robot.refuel = true;
        chargeRobot(state,robot,bases,plan,seconds,generation);
      } else {
        robot.status = online ? 'idle' : 'offline';
        robot.planAt = state.time + rules.idleRetryMs * (state.upgrades.includes('fleetDispatch') ? .6 : 1);
      }
    }
  }
}

const quantity = value => Number.isSafeInteger(value) && value >= 0;
const point = value => value && Number.isFinite(value.x) && Number.isFinite(value.y);
const route = value => !value || point(value) && Array.isArray(value.points) && value.points.every(point)
  && quantity(value.index) && value.index <= value.points.length;
const table = value => value && typeof value === 'object' && !Array.isArray(value)
  && Object.keys(value).length <= rules.memoryLimit && Object.values(value).every(row => row && Number.isFinite(row.last));
export function validRobotics(data) {
  return data === undefined || data && Array.isArray(data.units) && new Set(data.units.map(robot => robot?.id)).size === data.units.length
    && table(data.routes) && table(data.operations) && table(data.stations) && table(data.failures) && table(data.demand)
    && Array.isArray(data.logs) && data.logs.length <= rules.historyLimit
    && data.logs.every(log => log && typeof log.type === 'string' && Number.isFinite(log.at))
    && data.totals && ['deliveries','units','relief'].every(key => quantity(data.totals[key]))
    && data.units.every(robot => point(robot) && /^robot:\d+$/.test(robot.id) && quantity(robot.number)
      && Number.isFinite(robot.battery) && robot.battery >= 0 && robot.battery <= rules.battery
      && ['idle','offline','charging','recovering','approach','loading','working','hauling'].includes(robot.status)
      && ['deliveries','units','jobs','water'].every(key => quantity(robot[key])) && robot.water <= rules.waterTank && route(robot.charge?.route)
      && (!robot.task || ['freight','craft','mine','water','serve','repair','research','harvest','drive','forage','digClay','scout'].includes(robot.task.kind) && typeof robot.task.to === 'string'
        && point(robot.task.from) && point(robot.task.toPoint) && quantity(robot.task.amount) && route(robot.task.route)
        && (!carries(robot.task) || typeof robot.task.source === 'string'
          && (robot.task.kind === 'harvest' || robot.task.item === 'basket' ? !robot.task.loaded || Array.isArray(robot.task.baskets)
            && robot.task.baskets.length === (robot.task.kind === 'harvest' ? 1 : robot.task.amount) && robot.task.baskets.every(basket =>
              basket && Object.entries(basket).every(([key,amount]) => Object.hasOwn(VARIETIES,key) && quantity(amount)))
            : Object.hasOwn(GOODS,robot.task.item)))));
}
