import { MARKET_BALANCE } from './config.js';
import { incomingGoods } from './industry.js';

export const stallCapacity = stall => MARKET_BALANCE.shelvesCapacity + stall.levels.shelves * MARKET_BALANCE.capacityPerShelf;

export function shelfRoom(state, stall, key, reservations = true) {
  const inbound = reservations ? incomingStallGoods(state,stall,key) : 0;
  return Math.max(0,stallCapacity(stall) - (stall.stock[key] ?? 0) - inbound);
}

export function incomingStallGoods(state, stall, key) {
  return incomingGoods(state, `stall:${stall.id}`, key) + state.jobs.reduce((sum, job) =>
    sum + (job.kind === 'restock' && job.stallId === stall.id && job.cargo?.key === key ? job.cargo.amount : 0), 0);
}

export function stallStockTarget(state, stall, key, requested = 0) {
  if (stall.stocking === false) return requested;
  const buffer = key === 'apples' || (key === 'berries' && state.trade.berryKnown) || state.industry.knownProducts.includes(key)
    ? stallCapacity(stall) : 0;
  return Math.max(requested, buffer);
}
