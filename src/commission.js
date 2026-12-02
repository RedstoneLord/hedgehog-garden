import { SCIENTIST_DELIVERY, SCIENTIST_GOODS, SCIENTIST_TRIGGER, SCIENTIST_PRICE } from './config.js';
import { adjustStock, freightShipments, GOODS, nearestHome, stockCount } from './industry.js';
import { recordReceipt } from './resource-receipts.js';

export const SCIENTIST_TARGET = 'scientist-commission';

export function scientistStall(state) {
  return state.trade.stalls.reduce((oldest, stall) => !oldest || stall.id < oldest.id ? stall : oldest, null);
}
export const researchUnlocked = state => state.scientist?.stage === 'complete';
export const scientistRemaining = (state, key) => Math.max(0, (SCIENTIST_GOODS[key] ?? 0) - (state.scientist?.bank[key] ?? 0));
export function scientistDeliveryStatus(state, key) {
  const status = { receiving:state.scientist?.intake[key] ?? 0, traveling:0, pickup:0, fuel:0 };
  for (const { trip, loaded, fuelWait } of freightShipments(state)) {
    if (trip.item !== key) continue;
    const next = trip.nextDrop;
    const amount = (trip.to === SCIENTIST_TARGET ? trip.amount - (next?.amount ?? 0) : 0)
      + (next?.to === SCIENTIST_TARGET ? next.amount : 0);
    status[fuelWait ? 'fuel' : loaded ? 'traveling' : 'pickup'] += amount;
  }
  for (const job of state.jobs) if (job.scientist && job.key === key) status.traveling += job.cargo?.amount ?? 0;
  return status;
}
export const scientistInTransit = (state,key) => Object.values(scientistDeliveryStatus(state,key)).reduce((sum,amount) => sum+amount,0);
export const scientistDemand = (state, key) => state.scientist?.stage === 'accepted'
  ? Math.max(0, scientistRemaining(state, key) - scientistInTransit(state, key)) : 0;
export const scientistReady = state => state.scientist?.stage === 'accepted' && Object.keys(SCIENTIST_GOODS).every(key => !scientistRemaining(state, key));

export function advanceScientist(state, clearCounterId) {
  const stall = scientistStall(state);
  if (!stall) return;
  if (!state.scientist && state.industry.unlocked && state.trade.coins >= SCIENTIST_TRIGGER) {
    state.scientist = { stage: 'offered', bank: {}, intake: {}, intakeUntil: 0 };
    state.guide = { key: 'scientist', serial: state.nextId++, text: 'У самой старой лавки необычный гость. Кажется, учёный приехал с большим заказом!' };
  }
  const commission = state.scientist;
  if (commission?.stage !== 'accepted' || (clearCounterId !== stall.id && state.time < commission.intakeUntil
    && stall.customers.some(customer => customer.phase === 'queue'))) return;
  for (const [key, amount] of Object.entries(commission.intake)) {
    commission.bank[key] = (commission.bank[key] ?? 0) + amount;
    recordReceipt(state, `stall:${stall.id}`, GOODS[key].icon, amount);
    delete commission.intake[key];
  }
  commission.intakeUntil = 0;
}
export function depositScientist(state, key, amount, point) {
  const commission = state.scientist;
  const stall = scientistStall(state);
  const accepted = commission?.stage === 'accepted' && stall ? Math.min(amount, Math.max(0, scientistRemaining(state, key) - (commission.intake[key] ?? 0))) : 0;
  if (accepted) {
    if (!Object.keys(commission.intake).length) commission.intakeUntil = state.time + SCIENTIST_DELIVERY.intakeMs;
    commission.intake[key] = (commission.intake[key] ?? 0) + accepted;
    advanceScientist(state);
  }
  if (amount > accepted) adjustStock(state, key, amount - accepted, nearestHome(state, point));
}
export const waitForScientistIntake = (state, stall) => scientistStall(state)?.id === stall.id && state.scientist?.stage === 'accepted'
  && (state.scientist.intakeUntil > state.time || Object.keys(state.scientist.intake).length > 0);
export const scientistActions = {
  acceptScientist(state, { stallId }) {
    if (state.scientist?.stage !== 'offered' || scientistStall(state)?.id !== stallId) return false;
    state.scientist.stage = 'accepted';
    return true;
  },
  supplyScientist(state, { key }) {
    const stall = scientistStall(state);
    if (!stall || !Object.hasOwn(SCIENTIST_GOODS, key)) return false;
    const amount = Math.min(SCIENTIST_DELIVERY.manualCargoLimit, scientistDemand(state, key), stockCount(state, key));
    if (!amount) return false;
    adjustStock(state, key, -amount);
    depositScientist(state, key, amount, stall);
    return true;
  },
  completeScientist(state) {
    if (!scientistStall(state) || !scientistReady(state) || state.trade.coins < SCIENTIST_PRICE) return false;
    state.trade.coins -= SCIENTIST_PRICE;
    state.scientist.stage = 'complete';
    state.guide = { key: 'research', serial: state.nextId++, text: 'Учёный вернулся! Открыты исследования и новые рецепты в мастерских. Выбери первый проект и заработай для него очки в ручных задачах. Для некоторых проектов пригодятся находки из экспедиций. Нажми «Где найти?» рядом с материалом, чтобы посмотреть его источники.' };
    return true;
  },
};
export function validScientist(scientist) {
  if (scientist === undefined) return true;
  if (!scientist || !['offered','accepted','complete'].includes(scientist.stage) || !Number.isFinite(scientist.intakeUntil)) return false;
  for (const stock of [scientist.bank, scientist.intake]) {
    if (!stock || Array.isArray(stock) || typeof stock !== 'object'
      || !Object.entries(stock).every(([key, amount]) => Object.hasOwn(SCIENTIST_GOODS, key) && Number.isSafeInteger(amount) && amount >= 0)) return false;
  }
  return Object.entries(SCIENTIST_GOODS).every(([key, amount]) => (scientist.bank[key] ?? 0) + (scientist.intake[key] ?? 0) <= amount
    && (scientist.stage !== 'complete' || scientist.bank[key] === amount));
}

export { SCIENTIST_GOODS, SCIENTIST_TRIGGER, SCIENTIST_PRICE };
