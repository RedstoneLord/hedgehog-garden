import { INDUSTRY_BALANCE, UNIQUE_EFFECTS, FLOWER_BALANCE, FLOWER_SPEED, PERK_TIERS, PERKS_BY_TIER as byTier,
  UNIQUE_JOB_PERKS as uniqueJobs } from './config.js';
export const PERKS = Object.fromEntries(byTier.flatMap((entries, i) => entries.map(([id, name, desc, icon, effects]) =>
  [id, { name, desc, icon, tier: PERK_TIERS[i].id, effects }])));
const multipliers = new Set(['speed','rest','harvest','endurance','haul','drive','research','wear','craft','service','mine','repair','training','harvestStamina','hitch','setup','coopPace','replant']);
export function perkEffect(worker, key, fallback = 0) {
  const values = workerPerks(worker).map(id => PERKS[id]?.effects[key]).filter(value => value !== undefined);
  if (!values.length) return fallback;
  if (multipliers.has(key)) return values.reduce((total,value) => total * value,1);
  if (key === 'glean') return Math.min(1, values.reduce((total,value) => total+value,0));
  return values.reduce((total,value) => total+value,0);
}
export function rollPerk(roll, choice) {
  const tier = PERK_TIERS.find(item => (roll -= item.weight) < 0) ?? PERK_TIERS.at(-1);
  const entries = byTier[PERK_TIERS.indexOf(tier)];
  return entries[Math.floor(choice * entries.length)][0];
}

for (const [id,name,desc,icon,effects] of Object.values(uniqueJobs)) PERKS[id] = { name,desc,icon,effects,tier:'unique' };

export const workerPerks = worker => worker?.perks ?? (worker?.perk && PERKS[worker.perk] ? [worker.perk] : []);
export function uniqueWork(state, worker, job) {
  const perk = uniqueJobs[job];
  if (!worker || !perk || worker.pendingPerks?.includes(perk[0]) || workerPerks(worker).includes(perk[0])) return;
  state.perkRandom = (Math.imul(state.perkRandom ?? state.random,1664525) + 1013904223) >>> 0;
  if (state.perkRandom / 4294967296 >= perk[5]) return;
  const [id] = perk;
  const perks = workerPerks(worker);
  if (perks.length < UNIQUE_EFFECTS.maxPerks) worker.perks = [...perks,id];
  else (worker.pendingPerks ??= []).push(id);
  (state.perkReveals ??= []).push({ id:state.nextId++, workerId:worker.id, x:worker.x, y:worker.y, name:worker.name, perk:id });
}

export function movementPerks(state, worker) {
  const bloom = state.boostUntil > state.time
    ? FLOWER_SPEED + perkEffect(worker,'bloom') + (state.upgrades.includes('flowerPower') ? FLOWER_BALANCE.upgradeBoost : 0) : 1;
  return perkEffect(worker,'speed',1) * bloom;
}
export const freightPerkBonus = worker => perkEffect(worker, 'cargo') + UNIQUE_EFFECTS.freightPerCarry * perkEffect(worker, 'carry');
export const canImproveFactoryBatch = worker => (worker?.stats?.dexterity ?? 5) > 5 || perkEffect(worker, 'craft', 1) < 1 || workerPerks(worker).includes('batchMaster');

const percent = value => Math.round(value * 100);
const jobNotes = {
  carry: [['restock','porter'], value => `${value < 0 ? '−' : '+'}${UNIQUE_EFFECTS.freightPerCarry * Math.abs(value)} ед. груза за пеший рейс.`],
  craft: [['maker'], value => `На ${percent(1 - value)}% меньше времени на партию.`],
  service: [['vendor'], value => `На ${percent(1 - value)}% меньше времени на обслуживание в лавке.`],
  mine: [['miner'], value => `На ${percent(1 - value)}% меньше времени на добычу угля.`],
  coal: [['miner'], value => `+${value} угля за цикл.`],
  extraBerries: [['forage'], value => `+${value} диких ягод за поход.`],
  extraWater: [['water'], value => `+${value} к числу политых растений за раз.`],
  research: [['researcher'], value => `Исследует на ${percent(value - 1)}% быстрее.`],
  wear: [['operator'], value => `Генератор изнашивается на ${percent(1 - value)}% медленнее.`],
  repair: [['operator'], value => `На ${percent(1 - value)}% меньше времени на ремонт генератора.`],
  fuelCarry: [['operator'], value => `+${value} ед. топлива за рейс к генератору.`],
  drive: [['driver'], value => `Ведёт трактор на ${percent(value - 1)}% быстрее.`],
  refuel: [['driver'], value => `+${value} ед. топлива при заправке трактора.`],
  training: [['training'], value => `На ${percent(1 - value)}% меньше времени на тренировку.`],
};
const rolesForUnique = { basketSwap:['auto','haul'],terminal:['driver','courier'],backupFuel:['operator'], harvest:['auto','collect'], scout:['scout'], haul:['auto','haul'], restock:['restock','courier','porter'] };
const uniqueRoles = Object.fromEntries(Object.entries(uniqueJobs).map(([job,perk]) => [perk[0], rolesForUnique[job] ?? [job]]));

const knownNeeds = {
  cleanTable:['maker'],cleanMix:['maker'],reliefShift:['maker'],shiftOwner:['maker'],soloWorks:['maker'],
  packedLoad:['courier','porter'], preciseDock:['driver','courier'],quietMechanic:['operator'],soloSchool:['training'],
};
export function perkDescription(id, jobs, hideUndiscovered = false) {
  const perk = PERKS[id];
  if (!perk) return '';
  if (hideUndiscovered && knownNeeds[id] && !knownNeeds[id].some(role => jobs.has(role))) {
    return 'Эффект откроется, когда этот вид работы станет доступен.';
  }
  if (perk.tier === 'unique') {
    if (hideUndiscovered && !uniqueRoles[id].some(role => jobs.has(role))) {
      return 'Эффект откроется, когда этот вид работы станет доступен.';
    }
    if (id === 'longHauler' && jobs.has('courier')) {
      return `${perk.desc} В доставке по хозяйству забирает разные товары из одного места, развозит их по нужным точкам и идёт с грузом на ${percent(INDUSTRY_BALANCE.porter.longHaulSpeed - 1)}% быстрее.`;
    }
    return perk.desc;
  }
  const notes = Object.entries(perk.effects).flatMap(([key,value]) => {
    const note = jobNotes[key];
    return Number.isFinite(value) && note?.[0].some(role => jobs.has(role)) ? [note[1](value)] : [];
  });
  return [perk.desc, ...notes].join(' ');
}

export { FLOWER_SPEED, PERK_TIERS };
