import { CONTRACT_BALANCE as rules, CONTRACT_OFFERS, GOODS } from './config.js';
import { adjustStock, freightShipments, incomingGoods, nearestHome, recipeUnlocked, stockCount } from './industry.js';
import { recordReceipt } from './resource-receipts.js';
import { hasResearch } from './research.js';
import { findFreightRoute } from './routes.js';

export const isTerminal = site => ['truckStop','riverPort'].includes(site?.kind);
export const terminalSides = state => [...(state.industry.truckStops ?? []), ...(state.industry.riverPorts ?? [])];
const completed = state => state.contracts?.completed ?? 0;
const active = (state,id) => state.contracts?.active[id];
export const contractSlot = (state,site) => active(state,site.id);
export const terminalReward = (state,site,key) => Boolean(state.contracts?.awards[key]
  && (state.contracts.awardSites?.[key] === undefined || state.contracts.awardSites[key] === site?.id));
const timeWindow = (state,site) => rules.departureMs[site.kind] / (site.extraBay ? rules.baySpeed : 1)
  / (site.kind === 'riverPort' && terminalReward(state,site,'riverWorks') ? rules.baySpeed : 1);
const nextSlot = (state,site) => state.time + timeWindow(state,site);

export function terminalOffers(state,site) {
  return Object.entries(CONTRACT_OFFERS).filter(([key,offer]) => offer.via.includes(site.kind)
    && (!offer.gate || hasResearch(state,offer.gate))
    && (!offer.major || !state.contracts?.awards[key])
    && Object.keys(offer.needs).every(item => recipeUnlocked(state,item) || state.industry.producedGoods.includes(item)
      || ['apples','berries','wheat','coal'].includes(item)));
}

export function remainingContract(state, id, item, countIncoming = true) {
  const manifest = active(state,id);
  if (!manifest || manifest.deadline <= state.time) return 0;
  const need = CONTRACT_OFFERS[manifest.offer].needs[item] ?? 0;
  return Math.max(0,need - (manifest.stock[item] ?? 0) - (manifest.relay?.stock[item] ?? 0) - (countIncoming ? incomingGoods(state,id,item) : 0));
}

export function receiveContractCargo(state,id,item,amount) {
  const accepted = Math.min(amount,remainingContract(state,id,item,false));
  if (accepted > 0) {
    const manifest = active(state,id);
    manifest.stock[item] = (manifest.stock[item] ?? 0) + accepted;
    recordReceipt(state,id,GOODS[item].icon,accepted);
  }
  return accepted;
}

function returnCargo(state,site,manifest) {
  for (const [item,amount] of Object.entries(manifest.stock)) adjustStock(state,item,amount,nearestHome(state,site));
  if (manifest.relay) {
    const home = nearestHome(state,terminalSides(state).find(item => item.id === manifest.relay.from) ?? site);
    for (const [item,amount] of Object.entries(manifest.relay.stock)) adjustStock(state,item,amount,home);
  }
}

function relayContract(state,site,manifest,offer,dry) {
  if (manifest.redirected || !hasResearch(state,'transferNetwork')) return false;
  const retry = dry && site.kind === 'riverPort' ? Infinity : nextSlot(state,site);
  const routes = terminalSides(state).flatMap(other => {
    if (other.id === site.id || active(state,other.id) || state.industry.paused[other.id]
      || !offer.via.includes(other.kind) || dry && other.kind === 'riverPort') return [];
    const route = findFreightRoute(site,other,state.industry.roads);
    if (!route) return [];
    const until = state.time + Math.ceil(route.cost / rules.relayStride * 1000);
    const departAt = Math.max(until,nextSlot(state,other));
    return departAt < Math.min(retry,manifest.deadline) ? [{other,until,departAt}] : [];
  }).sort((a,b) => a.departAt - b.departAt);
  if (!routes.length) return false;
  const {other,until,departAt} = routes[0];
  manifest.relay = {from:site.id,until,stock:manifest.stock};
  manifest.stock = {};
  manifest.departAt = departAt;
  manifest.redirected = true;
  state.contracts.active[other.id] = manifest;
  delete state.contracts.active[site.id];
  for (const {trip} of freightShipments(state)) if (trip.to === site.id && trip.contract === manifest.serial) {
    trip.to = other.id;
    trip.toPoint = {x:other.x,y:other.y};
    trip.movedDestination = true;
    delete trip.dockAt;
  }
  return true;
}

export const contractActions = {
  acceptContract(state,{id,key}) {
    const site = terminalSides(state).find(site => site.id === id);
    if (!state.industry.unlocked || !site || active(state,id) || !terminalOffers(state,site).some(([offer]) => offer === key)) return false;
    const ledger = state.contracts ??= {active:{},awards:{},completed:0,recent:[]};
    const offer = CONTRACT_OFFERS[key];
    ledger.active[id] = {offer:key, serial:state.nextId++, stock:{},deadline:state.time+offer.minutes*60_000,
      ...(offer.major ? {rewardSite:id} : {}),
      departAt:nextSlot(state,site), missed:0};
    return true;
  },
  supplyContract(state,{id,item}) {
    const site = terminalSides(state).find(site => site.id === id);
    const qty = site && Math.min(rules.manualCargo,stockCount(state,item),remainingContract(state,id,item));
    if (!qty) return false;
    adjustStock(state,item,-qty);
    receiveContractCargo(state,id,item,qty);
    return true;
  },
  cancelContract(state,{id}) {
    const site = terminalSides(state).find(site => site.id === id);
    const manifest = active(state,id);
    if (!site || !manifest) return false;
    returnCargo(state,site,manifest);
    delete state.contracts.active[id];
    return true;
  },
  upgradeTerminal(state,{id}) {
    const site = terminalSides(state).find(site => site.id === id);
    if (!site || site.extraBay || !hasResearch(state,'freightTerminals') || state.trade.coins < rules.bayCoins
      || stockCount(state,'bushings') < rules.bayBushings) return false;
    state.trade.coins -= rules.bayCoins;
    adjustStock(state,'bushings',-rules.bayBushings);
    site.extraBay = true;
    return true;
  },
};

export function advanceContracts(state,riverDry) {
  if (!state.contracts) return;
  for (const site of terminalSides(state)) {
    const manifest = active(state,site.id);
    if (!manifest) continue;
    const offer = CONTRACT_OFFERS[manifest.offer];
    if (state.time >= manifest.deadline) {
      returnCargo(state,site,manifest);
      state.contracts.recent.unshift({id:site.id,offer:manifest.offer,at:state.time,expired:true});
      delete state.contracts.active[site.id];
    } else {
      if (manifest.relay && state.time >= manifest.relay.until) {
        const {stock} = manifest.relay;
        delete manifest.relay;
        for (const [item,amount] of Object.entries(stock)) receiveContractCargo(state,site.id,item,amount);
      }
      if (state.time < manifest.departAt) continue;
      const loaded = Object.entries(offer.needs).every(([item,amount]) => (manifest.stock[item] ?? 0) >= amount);
      if ((site.kind === 'riverPort' && riverDry) || !loaded) {
        if (!loaded && !riverDry && manifest.holdDeparture && !manifest.held) {
          manifest.held = true;
          manifest.departAt = state.time + rules.heldDepartureMs;
          continue;
        }
        manifest.missed++;
        if (relayContract(state,site,manifest,offer,riverDry)) continue;
        manifest.departAt = nextSlot(state,site);
        continue;
      }
      const coins = Math.round(offer.coins * (state.upgrades.includes('freightReputation') ? rules.reputationFactor : 1));
      state.trade.coins += coins;
      recordReceipt(state,site.id,'coin',coins);
      state.contracts.completed++;
      if (offer.major) {
        state.contracts.awards[manifest.offer] = true;
        (state.contracts.awardSites ??= {})[manifest.offer] = manifest.rewardSite ?? site.id;
      }
      state.contracts.recent.unshift({id:site.id,offer:manifest.offer,at:state.time,coins});
      delete state.contracts.active[site.id];
    }
    state.contracts.recent.length = Math.min(state.contracts.recent.length,rules.historyLimit);
  }
}

export function terminalTraffic(state,site) {
  const manifest = active(state,site.id);
  if (!manifest || manifest.departAt - state.time > rules.approachMs) return null;
  const share = Math.max(0,Math.min(1,1 - (manifest.departAt - state.time) / rules.approachMs));
  return {x:site.x + (site.kind === 'riverPort' ? 100 : -250)*(1-share),y:site.y + 105*(1-share)};
}

export function validContracts(state) {
  const data = state.contracts;
  if (data === undefined) return true;
  if (!data || !data.active || !data.awards || !Array.isArray(data.recent) || data.recent.length > rules.historyLimit
    || !Number.isSafeInteger(completed(state)) || completed(state) < 0) return false;
  if (data.awardSites && Object.entries(data.awardSites).some(([key,id]) => !data.awards[key] || typeof id !== 'string')) return false;
  return Object.entries(data.active).every(([id,manifest]) => {
    const offer = manifest && Object.hasOwn(CONTRACT_OFFERS,manifest.offer) && CONTRACT_OFFERS[manifest.offer];
    return terminalSides(state).some(site => site.id === id) && offer && manifest.stock
      && [manifest.deadline,manifest.departAt].every(Number.isFinite)
      && (!manifest.relay || Number.isFinite(manifest.relay.until) && typeof manifest.relay.from === 'string'
        && manifest.relay.stock && Object.entries(manifest.relay.stock).every(([item,amount]) =>
          Number.isSafeInteger(amount) && amount >= 0 && amount + (manifest.stock[item] ?? 0) <= (offer.needs[item] ?? 0)))
      && Object.entries(manifest.stock).every(([item,amount]) => Number.isSafeInteger(amount) && amount >= 0
        && amount <= (offer.needs[item] ?? 0));
  }) && Object.keys(data.awards).every(key => Object.hasOwn(CONTRACT_OFFERS,key) && CONTRACT_OFFERS[key].major && data.awards[key] === true);
}
