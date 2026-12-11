import { ROBOTICS, LATE_UPGRADE_BALANCE } from './config.js';

export function newRobotNetwork() {
  return { units:[], routes:{}, operations:{}, stations:{}, demand:{}, logs:[], failures:{}, totals:{ deliveries:0, units:0, relief:0 } };
}

export function noteRobotEvent(state, entry) {
  const history = state.robotics.logs;
  history.push({ at:state.time, ...entry });
  if (history.length > ROBOTICS.historyLimit) history.splice(0, history.length - ROBOTICS.historyLimit);
}

export function workerOnDuty(worker) {
  return worker.sleepUntil === null && worker.stamina > 0 && !worker.train && !worker.expeditionId
    && !worker.pairing && !worker.stayAt && !worker.retirePending && !worker.pendingAssignment;
}

export const learningWeight = (online,upgrades=[]) => Math.min(.8, ROBOTICS.learningAlpha * (1 + Math.max(0,online - 1) * ROBOTICS.learningPerCenter)
  * (upgrades.includes('networkLearning') ? LATE_UPGRADE_BALANCE.robotLearning : 1));
export function blendObservation(previous, sample, online,upgrades) {
  const weight = learningWeight(online,upgrades);
  return previous == null ? sample : previous + (sample - previous) * weight;
}

export function rememberRobotObservation(table, key, value) {
  if (!Object.hasOwn(table,key) && Object.keys(table).length >= ROBOTICS.memoryLimit) {
    const oldest = Object.keys(table).reduce((a,b) => table[a].last <= table[b].last ? a : b);
    delete table[oldest];
  }
  table[key] = value;
}

export function observeWorkshopBatch(state, shop, recipe, use) {
  const network = state.robotics;
  if (!network?.online) return;
  const previous = network.stations[shop.id];
  const match = previous?.recipe === recipe ? previous : null;
  const gap = match && state.time - match.last;
  const cadence = gap > 0
    ? blendObservation(match.cadence, gap, network.online,state.upgrades)
    : null;
  rememberRobotObservation(network.stations,shop.id,{
    recipe, last:state.time, samples:(match?.samples ?? 0) + 1, cadence, use,
  });
}

export function observeOperation(state,key,ms,meta) {
  const network = state.robotics;
  if (!network?.online) return;
  const previous = network.operations[key];
  rememberRobotObservation(network.operations,key,{
    ms:blendObservation(previous?.ms,ms,network.online,state.upgrades),
    samples:(previous?.samples ?? 0)+1,last:state.time,...meta,
  });
}
