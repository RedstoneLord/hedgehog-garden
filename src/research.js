import { nativePowerNetworks, nativePowerDispatch } from './native-engine.js';
import { POWER_BALANCE as power, RESEARCH_REWARDS as rewards, RESEARCH_PROGRESS as pacing, RECRUITMENT, PROJECTS, RESEARCH_BUILDINGS, LEGACY_RECIPE_RESEARCH,
  FUELS, WIRE_RANGE, GRID_COVERAGE, POWER_OUTPUT as output, POWER_CONSUMPTION as consumerTypes,
  BATTERY_CAPACITIES as capacities, ROBOTICS, ESTATE_MODERN, PLOT_RETROFITS, LATE_UPGRADE_BALANCE } from './config.js';
import { movementPerks, perkEffect, workerPerks } from './perks.js';
import { researchUnlocked } from './commission.js';
import { HOUSE, isFieldCrop, skilledWorkRate } from './orchard.js';
import { adjustStock, canCraft, GOODS, industryStations, nearestHome, homeStock, stockCount } from './industry.js';
import { distance, followRoute } from './routes.js';
import { regionAt, riverDistance, terrainKind, WORLD } from './terrain.js';
import { recordReceipt } from './resource-receipts.js';
import { coolingAvailable } from './robotics.js';
import { hasDiscovery, riverDry } from './expeditions.js';
import { recordWork } from './worker-records.js';
import { correctResearchAnswer, makeLeisureChallenge, makeResearchChallenge } from './research-challenges.js';

export const RESEARCH_BRANCHES = {
  agricultural: 'Земледелие', electrical: 'Электричество', industry: 'Производство',
  workforce: 'Ёжики', comfort: 'Декор и уют', leisure: 'Досуг', shared: 'Общие технологии',
};
// Each project has work, a material order, and a coin charge. The first tier is
// deliberately small relative to the commission so it has an immediate payoff.
export const hasResearch = (state, key) => state.research?.projects?.includes(key) ?? false;
export const researchSites = state => state.research?.sites ?? [];
export const researchSite = (state, id) => researchSites(state).find(site => site.id === id);
export const stationLabel = site => RESEARCH_BUILDINGS[site.kind]?.[0] ?? '';
export const wireRange = state => state.upgrades.includes('insulatedPoles') ? WIRE_RANGE * power.insulation : WIRE_RANGE;
export const fuelCapacity = state => hasResearch(state, 'controls') ? power.controlsFuelCapacity : power.fuelCapacity;
const workerAt = (worker, site) => distance(worker, site) < power.pickupRadius;
const typeFor = { lab:'researcher', fieldLab:'researcher', generator:'operator' };

export function researchWorkplaces(state) {
  return researchSites(state).filter(site => typeFor[site.kind]).map(site => ({
    id: site.id, industryId: site.id, kind: site.kind, label: stationLabel(site), icon: RESEARCH_BUILDINGS[site.kind][1], roles: [typeFor[site.kind]],
  }));
}
const workshopDemand = (state, site) => site.electric && (site.batch?.method === 'factory' || !site.batch && site.automatic !== false && canCraft(state,site,site.recipe)) ? power.electricFactoryDemand : 0;
export const chargeCapacity = site => capacities[site.kind] ?? 0;
export function researchBuildSite(state, kind, point) {
  if (!researchUnlocked(state) || !Object.hasOwn(RESEARCH_BUILDINGS, kind) || !Number.isFinite(point?.x) || !Number.isFinite(point?.y)) return null;
  const { x, y } = point;
  const { placement } = power;
  if (x < WORLD.x + placement.mapMargin || y < WORLD.y + placement.mapMargin
    || x > WORLD.x + WORLD.width - placement.mapMargin || y > WORLD.y + WORLD.height - placement.mapMargin
    || terrainKind(point) !== 'ground' || kind === 'wheel' && riverDistance(point) > placement.bankRange
    || kind === 'turbine' && regionAt(x,y) === 'forest') return null;
  const clearance = kind === 'pole' ? placement.poleGap : placement.buildingGap;
  if ([HOUSE, ...researchSites(state), ...industryStations(state), ...state.trade.stalls, ...state.orchards.map(plot => plot.basket)].some(site => distance(site, point) < clearance)
    || state.trees.some(tree => distance(tree, point) < placement.treeGap)) return null;
  return { x, y };
}
export function researchAvailable(state, key) {
  if (!researchUnlocked(state) || !Object.hasOwn(PROJECTS,key) || hasResearch(state,key)) return false;
  if (key === 'biofuel' && !state.industry.workshops.length
    || key === 'farmGlass' && !hasDiscovery(state,'greenhouse') || key === 'wetlandCrops' && !hasDiscovery(state,'marsh')) return false;
  return PROJECTS[key][3].every(prior => hasResearch(state,prior));
}

const projectCosts = Object.fromEntries(Object.entries(PROJECTS).map(([key,[,,tier,,points,coins,materials]]) => [key,{
  points:Math.ceil(points * pacing.pointScale[tier]),
  coins:Math.ceil(coins * pacing.coinScale[tier]),
  materials:Object.fromEntries(Object.entries(materials).map(([item, qty]) => [item,Math.ceil(qty * pacing.materialScale[tier])])),
  time:pacing.minimumWorkMs[tier],
}]));
export const researchQuote = key => projectCosts[key];
export const researchProgress = (state, key) => state.research?.progress?.[key] ?? { points:0, time:0 };
export const researchCooldown = state => Math.max(0, (state.research?.manualReadyAt ?? 0) - state.time);

export function researchRemaining(state, key) {
  const quote = researchQuote(key);
  const progress = researchProgress(state,key);
  return {
    points: Math.max(0,quote.points - progress.points),
    time: Math.max(0,quote.time - progress.time),
    coins: state.trade.coins < quote.coins,
    materials: Object.entries(quote.materials).some(([item,qty]) => stockCount(state,item) < qty),
  };
}

export function researchBlocked(state, key) {
  if (!researchAvailable(state,key)) return true;
  const {points,time,coins,materials} = researchRemaining(state,key);
  return Boolean(points || time || coins || materials);
}

export function migrateResearch(state) {
  const research = state.research;
  if (!research) return;
  if (!research.recipeCatalog) {
    research.legacyRecipes = Object.entries(LEGACY_RECIPE_RESEARCH).filter(([,key]) => hasResearch(state,key)).map(([key]) => key);
    research.recipeCatalog = true;
  }
  if (research.progress) return;
  research.progress = Object.fromEntries(Object.entries(research.assistantCredit ?? {})
    .filter(([key, points]) => researchAvailable(state,key) && Number.isSafeInteger(points) && points > 0)
    .map(([key, points]) => [key,{ points:Math.min(points, researchQuote(key).points), time:0 }]));
  research.legacyPoints = research.rp;
  delete research.rp;
  delete research.assistantCredit;
  if (research.challenge && !research.challenge.leisure) research.challenge = null;
  for (const site of research.sites) if (site.kind === 'lab') {
    delete site.work;
    delete site.assistantProject;
  }
}

export function initializeResearch(state) {
  state.research ??= { projects:[], sites:[], progress:{}, challenge:null, recipeCatalog:true };
  migrateResearch(state);
  return state.research;
}

function addProjectPoints(state, key, points) {
  const progress = state.research.progress[key];
  const amount = Math.min(points,researchQuote(key).points-progress.points);
  progress.points += amount;
  return amount;
}

function closeChallenge(state, result) {
  const research = state.research;
  const challenge = research.challenge;
  if (!challenge.leisure) research.manualReadyAt = state.time + rewards.manualCooldownMs;
  research.challenge = null;
  research.challengeResult = { ...result, project:challenge.project, stationId:challenge.stationId };
}

const pick = (state, count) => {
  state.random = (1664525 * state.random + 1013904223) >>> 0;
  return Math.floor(state.random / 4294967296 * count);
};

export const researchActions = {
  selectResearchProject(state, { key }) {
    if (!researchAvailable(state,key) || state.research?.active === key) return false;
    const research = initializeResearch(state);
    if (research.challenge && !research.challenge.leisure) closeChallenge(state,{kind:'abandoned'});
    const progress = research.progress[key] ??= { points:0, time:0 };
    if (research.legacyPoints > 0) {
      addProjectPoints(state,key,Math.min(research.legacyPoints,Math.floor(researchQuote(key).points * pacing.legacyShare)));
      delete research.legacyPoints;
    }
    research.active = key;
    return true;
  },
  buyResearch(state, { key }) {
    if (researchBlocked(state,key)) return false;
    const { coins, materials } = researchQuote(key);
    state.trade.coins -= coins;
    for (const [item, qty] of Object.entries(materials)) adjustStock(state,item,-qty);
    const research = state.research;
    research.projects.push(key);
    delete research.progress[key];
    if (research.active === key) {
      delete research.active;
      if (research.challenge && !research.challenge.leisure) closeChallenge(state,{kind:'abandoned'});
    }
    return true;
  },
  startChallenge(state, { type, difficulty, stationId }) {
    const leisure = researchSite(state,stationId)?.kind === 'puzzle';
    if (!researchUnlocked(state) || !['math','logic','quiz',...(leisure && hasResearch(state,'games') ? ['memory'] : [])].includes(type)
      || ![1,2,3].includes(difficulty) || stationId !== undefined && !leisure) return false;
    const research = initializeResearch(state);
    const project = leisure ? undefined : research.active;
    if (research.challenge || !leisure && (!project || researchCooldown(state)
      || researchProgress(state,project).points >= researchQuote(project).points)) return false;
    const makeChallenge = leisure ? makeLeisureChallenge : makeResearchChallenge;
    research.challenge = { ...makeChallenge(type,difficulty,count => pick(state,count)), difficulty, leisure, project,
      stationId, serial:state.nextId++, attempts:0 };
    delete research.challengeResult;
    return true;
  },
  solveChallenge(state, { guess, serial }) {
    const research = state.research;
    const challenge = research?.challenge;
    if (!challenge || serial !== challenge.serial || !challenge.leisure && challenge.project !== research.active) return false;
    if (!correctResearchAnswer(challenge,guess)) {
      if (challenge.leisure) return false;
      if (++challenge.attempts >= rewards.manualAttempts) closeChallenge(state,{kind:'failed'});
      return true;
    }
    const amount = challenge.leisure ? rewards.leisureCoins[challenge.difficulty]
      : addProjectPoints(state,challenge.project,rewards.manualRP[challenge.difficulty]);
    if (challenge.leisure) state.trade.coins += amount;
    recordReceipt(state, challenge.stationId ?? 'manual-research', challenge.leisure ? 'coin' : 'flask', amount);
    closeChallenge(state,{kind:'correct',amount});
    return true;
  },
  abandonChallenge(state) {
    if (!state.research?.challenge) return false;
    closeChallenge(state,{kind:'abandoned'});
    return true;
  },
  buildResearch(state, { kind, point }) {
    const site = researchBuildSite(state, kind, point);
    if (!site) return false;
    const [, , coins, gate] = RESEARCH_BUILDINGS[kind];
    if (gate && !hasResearch(state,gate) || state.trade.coins < coins) return false;
    state.trade.coins -= coins;
    initializeResearch(state).sites.push({ ...site, kind, id: `research:${state.nextId++}`,
      ...(kind === 'generator' ? { fuel: 'coal', stock: {}, charge: 0, wear: 0 } : kind === 'battery' ? { charge: 0 } : {}) });
    return true;
  },
  upgradeWaterTower(state,{id}) {
    const site = researchSite(state,id);
    if (site?.kind !== 'tower' || site.largeTank || state.trade.coins < PLOT_RETROFITS.tower.upgradeCoins) return false;
    state.trade.coins -= PLOT_RETROFITS.tower.upgradeCoins;
    site.largeTank = true;
    return true;
  },
  selectFuel(state, { id, key }) {
    const site = researchSite(state,id);
    if (site?.kind !== 'generator' || !Object.hasOwn(FUELS,key) || key === 'biofuel' && !hasResearch(state,key)) return false;
    site.fuel = key;
    return true;
  },
  carryFuel(state, { id }) {
    const site = researchSite(state,id);
    if (site?.kind !== 'generator') return false;
    const amount = Math.min(power.manualFuel, fuelCapacity(state) - (site.stock[site.fuel] ?? 0), stockCount(state,site.fuel));
    if (amount <= 0) return false;
    adjustStock(state,site.fuel,-amount);
    site.stock[site.fuel] = (site.stock[site.fuel] ?? 0) + amount;
    recordReceipt(state, site.id, GOODS[site.fuel].icon, amount);
    return true;
  },
  repairGenerator(state, { id }) {
    const site = researchSite(state,id);
    const cost = hasResearch(state,'controls') ? power.controlsCoalRepair : power.coalRepair;
    if (site?.kind !== 'generator' || !site.broken || stockCount(state,'coal') < cost) return false;
    adjustStock(state,'coal',-cost);
    site.broken = false;
    site.wear = 0;
    return true;
  },
  retrofitFactory(state, { id }) {
    const site = state.industry.workshops.find(site => site.id === id);
    if (!hasResearch(state,'retrofit') || site?.level !== 3 || site.batch) return false;
    site.electric = !site.electric;
    return true;
  },
  playChance(state, { id, stake }) {
    if (researchSite(state,id)?.kind !== 'chance' || !rewards.stakes.includes(stake) || state.trade.coins < stake) return false;
    const won = pick(state,100) < rewards.chanceWinPercent;
    state.trade.coins += won ? stake : -stake;
    recordReceipt(state, id, 'coin', won ? stake : -stake);
    state.research.chance = { id, won, stake, serial: state.nextId++ };
    return true;
  },
};

export function powerNetworks(state) {
  const sites = researchSites(state);
  const anchors = sites.filter(site => site.kind === 'pole' || Object.hasOwn(output,site.kind) || site.kind === 'battery');
  const networks = [];
  const seen = new Set();
  const range = wireRange(state);
  const consumers = sites.filter(site => Object.hasOwn(consumerTypes,site.kind))
    .concat(state.industry.workshops.filter(site => site.electric),state.orchards.filter(orchard => orchard.yard)
      .map(orchard => ({...orchard.basket,id:`yard:${orchard.id}`,kind:'loadingYard',orchard})));
  const native = nativePowerNetworks(anchors,consumers,range,GRID_COVERAGE);
  if (native !== undefined) return native;
  for (const anchor of anchors) {
    if (seen.has(anchor.id)) continue;
    const nodes = [anchor], links = [];
    seen.add(anchor.id);
    for (const node of nodes) for (const other of anchors) {
      if (!seen.has(other.id) && distance(node,other) <= range) {
        links.push([node,other]); nodes.push(other); seen.add(other.id);
      }
    }
    networks.push({ nodes, links, consumers: [], supply: 0, demand: 0, fraction: 0 });
  }
  for (const site of consumers) {
    let selected, nearest = GRID_COVERAGE;
    for (const net of networks) for (const node of net.nodes) {
      const gap = distance(site,node);
      if (gap > nearest) continue;
      selected = net; nearest = gap;
    }
    selected?.consumers.push(site);
  }
  return networks;
}
export function gridPlacement(state, kind, point) {
  const connector = ['generator','pole','battery','wheel','turbine'].includes(kind);
  const consumer = Object.hasOwn(consumerTypes,kind);
  if (!connector && !consumer) return null;
  const range = connector ? wireRange(state) : GRID_COVERAGE;
  const nets = powerNetworks(state).filter(net => net.nodes.some(site => distance(point,site) <= range));
  if (!connector && nets.length > 1) nets.sort((a,b) => Math.min(...a.nodes.map(node => distance(point,node))) - Math.min(...b.nodes.map(node => distance(point,node)))).splice(1);
  const links = nets.map(net => net.nodes.reduce((nearest,node) => distance(point,node) < distance(point,nearest) ? node : nearest, net.nodes[0]));
  const supply = (output[kind] ?? 0) + nets.reduce((sum,net) => sum + (net.nodes[0].grid?.supply ?? 0),0);
  const demand = (consumerTypes[kind] ?? 0) + nets.reduce((sum,net) => sum + (net.nodes[0].grid?.demand ?? 0),0);
  return { links, supply, demand, coverage:range, consumers:nets.reduce((sum,net) => sum + net.consumers.length,0) };
}
const fuelSeconds = site => (site.residual?.[site.fuel] ?? 0) + (site.stock[site.fuel] ?? 0) * FUELS[site.fuel];
function useFuel(site, seconds) {
  site.residual ??= {};
  let left = site.residual[site.fuel] ?? 0;
  while (left < seconds && site.stock[site.fuel] > 0) {
    site.stock[site.fuel]--;
    left += FUELS[site.fuel];
  }
  site.residual[site.fuel] = Math.max(0,left-seconds);
}
export function poweredNear(state, point) {
  if (!hasResearch(state,'poweredLoading')) return false;
  return researchSites(state).some(site => (site.output > 0 || site.power > 0) && distance(site,point) <= GRID_COVERAGE);
}
export function loungeNear(state, worker) {
  return hasResearch(state,'lounge') && researchSites(state).some(site => site.kind === 'lounge' && distance(site,worker) <= power.loungeRadius);
}
export function decorationBonus(state, point, kind) {
  const sites = researchSites(state);
  return kind === 'work'
    ? Math.min(power.shelterLimit, sites.filter(site => site.kind === 'shelter' && distance(site,point) < power.shelterRadius).length * power.shelterBonus)
    : Math.min(power.decorLimit, sites.filter(site => (['sign','square'].includes(site.kind) || site.kind === 'lamp' && site.power > 0) && distance(site,point) < power.decorRadius).length
      * (state.upgrades.includes('marketBeautification') ? power.upgradedDecorBonus : power.decorBonus));
}

export function advanceResearch(state, seconds, plan, water, earned) {
  if (!state.research || !seconds) return;
  const research = initializeResearch(state);
  const project = research.active;
  const projectProgress = project && research.progress[project];
  const quote = project && researchQuote(project);
  if (projectProgress) projectProgress.time = Math.min(quote.time, projectProgress.time + Math.round(seconds*1000));
  const researching = projectProgress && projectProgress.points < quote.points;
  const robotLabs = new Set((state.robotics?.units ?? []).flatMap(({task}) =>
    task?.kind === 'research' && task.working && task.project === project ? [task.to] : []));
  const sites = researchSites(state);
  if (!sites.length && !state.industry.workshops.some(site => site.electric)) return;
  const busy = new Set(state.jobs.flatMap(job => job.workers));
  const atSite = new Map();
  for (const worker of state.workers) {
    if (busy.has(worker.id) || worker.stayAt || worker.pairing || ((worker.expeditionId || worker.pendingAssignment || worker.retirePending) && !worker.powerCargo) || worker.sleepUntil !== null || !['researcher','operator'].includes(worker.workRole)) continue;
    const site = researchSite(state,worker.siteId);
    if (!site || atSite.has(site.id)) continue;
    if (site.kind === 'generator') {
      if (!worker.powerCargo && workerAt(worker,site) && perkEffect(worker,'switchFuel')
        && !fuelSeconds(site) && !stockCount(state,site.fuel)) {
        const alternative = Object.keys(FUELS).find(item => item !== site.fuel && (item !== 'biofuel' || hasResearch(state,item))
          && ((site.stock[item] ?? 0) > 0 || stockCount(state,item) > 0));
        if (alternative) {
          site.fuel = alternative;
          worker.perkCue = 'reserveShift'; worker.perkCueUntil = state.time + 1350;
        }
      }
      if (worker.powerCargo) {
        if (workerAt(worker,site)) {
          const { key, amount } = worker.powerCargo;
          const accepted = Math.min(amount,Math.max(0,fuelCapacity(state) - (site.stock[key] ?? 0)));
          site.stock[key] = (site.stock[key] ?? 0) + accepted;
          recordReceipt(state, site.id, GOODS[key].icon, accepted);
          if (amount > accepted) adjustStock(state,key,amount - accepted,nearestHome(state,site));
          delete worker.powerCargo;
          if (accepted) earned?.(worker,'backupFuel');
        }
      } else if (!site.broken && (site.stock[site.fuel] ?? 0) < power.generatorReorder) {
        const home = nearestHome(state,site,site.fuel);
        if (home && workerAt(worker,home)) {
          const amount = Math.min(homeStock(state,home,site.fuel),fuelCapacity(state) - (site.stock[site.fuel] ?? 0),power.operatorFuel + perkEffect(worker,'fuelCarry'));
          adjustStock(state,site.fuel,-amount,home);
          worker.powerCargo = { key:site.fuel, amount };
        } else if (home) {
          walk(worker,home);
          continue;
        }
      }
    }
    if (!workerAt(worker,site)) walk(worker,site);
    if (workerAt(worker,site)) atSite.set(site.id,worker);
  }
  function walk(worker,target) {
    const route = worker.researchRoute;
    if (!route || route.x !== target.x || route.y !== target.y) worker.researchRoute = plan(worker,target);
    if (worker.researchRoute) followRoute(worker,worker.researchRoute,(power.operatorSpeed + (worker.stats.speed - RECRUITMENT.defaultStat) * power.operatorSpeedPerStat) * movementPerks(state,worker),seconds,state.industry.roads);
  }
  for (const site of [...sites,...state.industry.workshops.filter(site => site.electric)]) {
    site.power = 0;
    if (site.kind === 'robotCharger') site.availablePower = 0;
    if (output[site.kind]) site.output = 0;
  }
  const networks = powerNetworks(state);
  for (const orchard of state.orchards) if (orchard.yard) orchard.yardPower = 0;
  const powerHedgehogs = state.workers.filter(worker => workerPerks(worker).includes('steadyCurrent'));
  const personalSupply = new Map();
  for (const worker of powerHedgehogs) {
    if (worker.workRole !== 'operator' || worker.expeditionId || worker.sleepUntil !== null || worker.stayAt || worker.train || worker.pairing) continue;
    let nearest, gap = GRID_COVERAGE;
    for (const net of networks) for (const node of net.nodes) {
      const length = distance(worker,node);
      if (length < gap) { gap = length; nearest = net; }
    }
    if (nearest) personalSupply.set(nearest,(personalSupply.get(nearest) ?? 0) + power.currentPower);
  }
  for (const net of networks) {
    const want = site => ['lab','fieldLab'].includes(site.kind) ? (researching && (atSite.has(site.id) || robotLabs.has(site.id)) ? consumerTypes.lab : 0)
      : site.kind === 'dataCenter' && !coolingAvailable(state,site,false) ? 0
      : site.kind === 'robotCharger' && !state.robotics?.units.some(robot => robot.charge?.id === site.id
        && distance(robot,site) <= 1 && robot.battery < ROBOTICS.fullEnough) ? 0
      : site.kind === 'loadingYard' ? (site.orchard.ready.length > (site.orchard.readyStaged ?? 0)
        && (site.orchard.readyStaged ?? 0) < site.orchard.yard + Number(state.upgrades.includes('reinforcedPallets'))
          + (state.upgrades.includes('yardExtension') ? LATE_UPGRADE_BALANCE.yardSlots : 0) ? consumerTypes.loadingYard : 0)
      : site.kind === 'pump' && hasResearch(state,'efficientPumps') ? power.efficientPumpDemand : consumerTypes[site.kind] ?? workshopDemand(state,site);
    const required = new Map(net.consumers.map(site => [site,want(site)]));
    const generators = net.nodes.filter(site => site.kind === 'generator' && !site.broken);
    const banks = net.nodes.filter(site => chargeCapacity(site));
    const renewable = net.nodes.reduce((sum,site) => sum + (site.kind === 'wheel' ? output.wheel : site.kind === 'turbine' ? output.turbine : 0),personalSupply.get(net) ?? 0);
    const thermal = generators.map(site => [site, Math.min(output.generator, output.generator * fuelSeconds(site) / seconds)]);
    for (const site of net.nodes) if (['wheel','turbine'].includes(site.kind)) site.output = output[site.kind];
    const dispatch = nativePowerDispatch(net.consumers.map(site=>({demand:required.get(site),interruptible:['lamp','robotCharger'].includes(site.kind)})),
      thermal.map(([,capacity])=>capacity),banks.map(site=>({capacity:chargeCapacity(site),charge:site.charge ?? 0})),
      renewable,seconds,power.batteryChargeRate,power.batteryDrawRate,hasResearch(state,'overloadProtection'));
    const suspended = new Set();
    let remaining, charging;
    if (dispatch) {
      net.supply=dispatch.supply;
      net.demand=dispatch.demand;
      net.consumers.forEach((site,index)=>{if (dispatch.suspended[index]) suspended.add(site);});
    } else {
      net.demand = [...required.values()].reduce((sum,value) => sum + value,0);
      net.supply = renewable + thermal.reduce((sum,[,cap]) => sum + cap,0);
      if (hasResearch(state,'overloadProtection') && net.supply < net.demand) {
        for (const [site,need] of required) {
          if (net.demand <= net.supply) break;
          if (need && ['lamp','robotCharger'].includes(site.kind)) {
            net.demand -= need;
            suspended.add(site);
          }
        }
      }
      charging = net.demand > 0 && net.supply >= net.demand
        ? Math.min(power.batteryChargeRate,banks.reduce((sum,site) => sum + (chargeCapacity(site) - (site.charge ?? 0)) / seconds,0)) : 0;
      remaining = Math.max(0,net.demand + charging - renewable);
    }
    for (const [index,[site,cap]] of thermal.entries()) {
      const spent = dispatch ? dispatch.spent[index] : Math.min(remaining,cap);
      if (!dispatch) remaining -= spent;
      site.output = spent;
      if (spent) useFuel(site,seconds * spent / output.generator);
      const operator = atSite.get(site.id);
      if (spent && !powerHedgehogs.some(worker => distance(worker,site) <= power.currentProtectionRadius)) {
        site.wear = (site.wear ?? 0) + seconds * spent / output.generator * (operator ? power.operatorWear * perkEffect(operator,'wear',1) : 1)
          * (state.upgrades.includes('longCouplings') ? ESTATE_MODERN.spareRepairWear : 1)
          * (hasResearch(state,'overloadProtection') ? ESTATE_MODERN.poolWear : 1)
          * (state.upgrades.includes('powerPatrol') ? ESTATE_MODERN.patrolWear : 1);
        if (site.wear >= (hasResearch(state,'bearings') ? power.bearingBreakWear : power.baseBreakWear)) site.broken = true;
        if (operator && Math.floor(site.wear / power.maintenanceInterval) > Math.floor((site.wear - seconds * spent / output.generator * power.operatorWear) / power.maintenanceInterval)) earned?.(operator,'operator');
      }
    }
    if (dispatch) {
      banks.forEach((site,index)=>{if (dispatch.charges[index] !== undefined) site.charge=dispatch.charges[index];});
      net.fraction=dispatch.fraction;
    } else {
      const served = Math.max(0,net.demand - remaining);
      let storageNeed = net.demand - served;
      for (const bank of banks) if (storageNeed > 0 && bank.charge > 0) {
        const drawn = Math.min(power.batteryDrawRate,storageNeed,bank.charge / seconds);
        bank.charge -= drawn * seconds;
        storageNeed -= drawn;
      }
      let surplus = Math.max(0,charging - remaining);
      for (const bank of banks) if (surplus > 0) {
        const stored = Math.min(surplus,(chargeCapacity(bank) - (bank.charge ?? 0)) / seconds);
        bank.charge = (bank.charge ?? 0) + stored * seconds;
        surplus -= stored;
      }
      net.fraction = net.demand ? (net.demand - storageNeed) / net.demand : 0;
    }
    for (const node of net.nodes) node.grid = { supply:net.supply, demand:net.demand };
    for (const site of net.consumers) {
      site.power = suspended.has(site) ? 0 : net.fraction;
      if (site.kind === 'loadingYard') site.orchard.yardPower = site.power;
      if (site.kind === 'robotCharger') site.availablePower = Math.min(1,net.supply / Math.max(net.demand,consumerTypes.robotCharger));
    }
  }
  for (const site of sites) {
    const operator = atSite.get(site.id);
    if (operator && site.kind === 'generator' && site.broken) {
      site.repair = (site.repair ?? 0) + seconds * skilledWorkRate(operator,'handling',power.repairRatePerHandling);
      if (site.repair >= (state.upgrades.includes('maintainerKit') ? power.kitRepairSeconds : power.repairSeconds) * perkEffect(operator,'repair',1) && researchActions.repairGenerator(state,{id:site.id})) {
        site.repair = 0;
        recordWork(state,operator,'repairs',1);
        earned?.(operator,'operator');
      }
    } else if (operator && site.kind === 'generator' && !site.broken && perkEffect(operator,'preventive')
      && site.wear >= power.baseBreakWear * ESTATE_MODERN.preventiveThreshold && stockCount(state,'coal') >= ESTATE_MODERN.preventiveCoal) {
      adjustStock(state,'coal',-ESTATE_MODERN.preventiveCoal);
      site.wear -= ESTATE_MODERN.preventiveWear;
      operator.perkCue = 'quietMechanic'; operator.perkCueUntil = state.time + 1200;
    } else if (['lab','fieldLab'].includes(site.kind) && (operator || robotLabs.has(site.id)) && site.power && researching) {
      const rate = !operator ? ROBOTICS.labRate : (hasResearch(state,'labExpansion') ? power.labExpansionRate : 1) * perkEffect(operator,'research',1)
        * skilledWorkRate(operator,'foraging',power.labForagingRate) * (state.upgrades.includes('fieldNotes') ? power.fieldNotesRate : 1);
      const assistant = workerPerks(operator).includes('brightSpark') ? 1 / power.assistantWorkPerRP : 0;
      const amount = addProjectPoints(state,project,seconds * site.power * (rate / power.labWorkPerRP + assistant)
        * (site.kind === 'fieldLab' ? ESTATE_MODERN.fieldLabRate : 1) * (state.upgrades.includes('fieldObservations') ? ESTATE_MODERN.fieldStudyRate : 1));
      if (!operator) {
        const robot = state.robotics.units.find(({task}) => task?.kind === 'research' && task.to === site.id && task.working);
        if (robot) robot.task.study = (robot.task.study ?? 0) + amount;
      }
      const total = (site.reportWork ?? 0) + amount;
      const reward = Math.floor(total + Number.EPSILON);
      site.reportWork = total - reward;
      if (reward) {
        recordWork(state,operator,'research',reward);
        recordReceipt(state,site.id,'flask',reward);
        if (operator) earned?.(operator,'researcher');
      }
    } else if (site.kind === 'tower') {
      const { cycle,cap,largeCap,pumpReach,radius,fillPerCycle,plantGraceMs } = PLOT_RETROFITS.tower;
      site.tankAt ??= state.time + cycle * 1000;
      if (state.time < site.tankAt) continue;
      site.tankAt = state.time + cycle * 1000;
      if (!riverDry(state) && sites.some(pump => pump.kind === 'pump' && pump.power && distance(site,pump) <= pumpReach)) {
        site.tank = Math.min(site.largeTank ? largeCap : cap,(site.tank ?? 0) + fillPerCycle);
      }
      for (const tree of state.trees) {
        if (!site.tank) break;
        if (!isFieldCrop(tree.variety) || tree.fruit || distance(tree,site) > radius) continue;
        if (tree.readyAt === null) {
          site.tank--;
          tree.tankWaterUntil = state.time + plantGraceMs;
          water(tree,true);
        } else if (riverDry(state) && !(tree.tankWaterUntil > state.time)) {
          site.tank--;
          tree.tankWaterUntil = state.time + plantGraceMs;
        }
      }
    } else if (site.kind === 'pump' && site.power) {
      site.work = (site.work ?? 0) + seconds * site.power;
      if (site.work >= power.pumpCycle) {
        site.work %= power.pumpCycle;
        const radius = hasResearch(state,'wideSpray') ? power.widePumpRadius : power.pumpRadius;
        for (const tree of state.trees) if (distance(site,tree) <= radius) {
          if (isFieldCrop(tree.variety) && !tree.fruit && tree.readyAt === null) water(tree);
          else if (hasResearch(state,'orchardCare') && !isFieldCrop(tree.variety) && tree.readyAt > state.time) tree.readyAt -= power.orchardPumpBonusMs;
        }
      }
    }
  }
}

function validProjectProgress(data) {
  return !Array.isArray(data.progress) && typeof data.progress === 'object'
    && Object.entries(data.progress).every(([key, progress]) => Object.hasOwn(projectCosts,key)
      && Number.isFinite(progress?.points) && progress.points >= 0 && progress.points <= projectCosts[key].points
      && Number.isFinite(progress.time) && progress.time >= 0 && progress.time <= projectCosts[key].time)
    && (data.active === undefined || Object.hasOwn(data.progress,data.active) && !data.projects?.includes(data.active))
    && (data.manualReadyAt === undefined || Number.isFinite(data.manualReadyAt) && data.manualReadyAt >= 0)
    && (data.legacyPoints === undefined || Number.isSafeInteger(data.legacyPoints) && data.legacyPoints >= 0)
    && (data.legacyRecipes === undefined || Array.isArray(data.legacyRecipes)
      && data.legacyRecipes.every(key => Object.hasOwn(LEGACY_RECIPE_RESEARCH,key)));
}

export function validResearch(data) {
  if (data === undefined) return true;
  return data && (data.progress ? validProjectProgress(data) : Number.isSafeInteger(data.rp) && data.rp >= 0)
    && Array.isArray(data.projects)
    && data.projects.every(key => Object.hasOwn(PROJECTS,key)) && Array.isArray(data.sites)
    && new Set(data.sites.map(site => site?.id)).size === data.sites.length
    && data.sites.every(site => site && Object.hasOwn(RESEARCH_BUILDINGS,site.kind) && typeof site.id === 'string'
      && Number.isFinite(site.x) && Number.isFinite(site.y)
      && (site.kind !== 'generator' || Object.hasOwn(FUELS,site.fuel) && site.stock && Object.entries(site.stock).every(([key,qty]) => Object.hasOwn(FUELS,key) && Number.isSafeInteger(qty) && qty >= 0)));
}

export { PROJECTS, RESEARCH_BUILDINGS, FUELS, GRID_COVERAGE };
