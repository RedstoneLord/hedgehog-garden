import { ESTATE_MODERN, WORKER_DEVELOPMENT as development, UNIQUE_EFFECTS, RECRUITMENT, PERK_WEIGHT_TOTAL, RETIRE_WINDOW } from './config.js';
import { researchUnlocked } from './commission.js';
import { adjustStock, housingCapacity, nearestHome, stockCount } from './industry.js';
import { HOUSE, DEFAULT_STATS } from './orchard.js';
import { movementPerks, perkEffect, PERKS, rollPerk, workerPerks } from './perks.js';
import { hasResearch, researchSite } from './research.js';
import { distance, followRoute } from './routes.js';
import { workerSex } from './hedgehog-sex.js';
import { rollHedgehogVariant } from './hedgehog-look.js';

const stats = Object.keys(DEFAULT_STATS);
const bounded = value => Math.max(development.minStat, Math.min(development.maxStat, Math.round(value)));
const colors = RECRUITMENT.ordinaryColors + RECRUITMENT.rareColors;
const hats = [null, ...RECRUITMENT.hats];
function draw(state) {
  state.random = (Math.imul(state.random,1664525) + 1013904223) >>> 0;
  return state.random / 4294967296;
}
const pick = (state,list) => list[Math.floor(draw(state) * list.length)];
export function trainingCost(state, worker, stat) {
  const level = worker?.stats[stat] ?? development.maxStat;
  const mentor = hasResearch(state,'mentoring') && state.workers.some(other => other !== worker
    && other.stats[stat] >= Math.max(ESTATE_MODERN.restMentorLevel,level+3) && other.sleepUntil === null);
  const duration = Math.round((mentor ? ESTATE_MODERN.mentorFactor : 1)
    * (state.upgrades.includes('coursePrep') ? ESTATE_MODERN.fatigueStudyFactor : 1) * development.trainBaseMs * (level + 1) ** development.trainGrowth * (level < development.apprenticeLevel && state.upgrades.includes('apprenticeship') ? development.apprenticeMultiplier : 1) * perkEffect(worker,'training',1));
  return { duration, materials: level >= development.advancedMaterialLevel ? Math.ceil((level - development.provisionStartLevel) * development.provisionsPerLevel * (state.upgrades.includes('instructorBench') ? development.benchMultiplier : 1)) : 0,
    available: level < development.maxStat && (level < development.advancedLevel || hasResearch(state,'advancedCourses')) };
}
export function chooseOffspring(state, first, second) {
  const result = { ...first.stats };
  const extreme = draw(state) < development.extremeStatChance ? pick(state,stats) : undefined;
  for (const key of stats) {
    const initialA = first.originalStats?.[key] ?? first.stats[key];
    const initialB = second.originalStats?.[key] ?? second.stats[key];
    const mean = (initialA + initialB + development.trainedStatShare * (first.stats[key] - initialA + second.stats[key] - initialB)) / 2;
    result[key] = extreme ? (key === extreme ? development.maxStat : development.minStat) : bounded(mean + (draw(state) < development.statMutationChance ? pick(state,development.statMutations) : 0));
  }
  const a = workerPerks(first), b = workerPerks(second);
  const perks = [...new Set([...a,...b])].map(id => ({
    id, rank: draw(state),
    eligible: draw(state) < (PERKS[id]?.tier === 'unique' ? (id === 'orchardEye' ? development.rareUniqueInheritance : development.uniqueInheritance) : a.includes(id) && b.includes(id) ? development.sharedPerkInheritance : development.singlePerkInheritance),
  })).filter(item => item.eligible).sort((a,b) => a.rank-b.rank).slice(0,UNIQUE_EFFECTS.maxPerks).map(item => item.id);
  if (perks.length < UNIQUE_EFFECTS.maxPerks && draw(state) < development.newPerkChance) {
    const perk = rollPerk(draw(state)*PERK_WEIGHT_TOTAL,draw(state));
    if (!perks.includes(perk)) perks.push(perk);
  }
  const parents = [first,second];
  const variant = rollHedgehogVariant(draw(state),development.coatVariantMutationChance);
  const quills = variant ?? (draw(state) < development.colorMutationChance ? Math.floor(draw(state)*colors) : pick(state,parents).quills);
  const skin = variant ?? (draw(state) < development.colorMutationChance ? Math.floor(draw(state)*colors) : pick(state,parents).skin);
  const tipParent = pick(state,parents);
  const tips = variant ?? tipParent.quillTips ?? tipParent.quills;
  return { stats:result, originalStats:{...result}, perks, perk:null,
    quills, skin, ...(tips === quills ? {} : {quillTips:tips}),
    hat: draw(state) < development.hatMutationChance ? pick(state,hats) : pick(state,parents).hat };
}
export const reservedHousing = state => (state.pairingJobs ?? []).length;
const busy = (state, worker) => worker.expeditionId || worker.freight || state.jobs.some(job => job.workers.includes(worker.id))
  || state.industry.workshops.some(site => site.batch?.workerId === worker.id || site.sideBatch?.workerId === worker.id)
  || state.industry.tractors.some(({trip}) => trip?.driverId === worker.id) || worker.industryCargo || worker.fuelCan || worker.powerCargo;
const present = (state, id) => state.workers.find(worker => worker.id === id);
const validSite = (state, id, kind) => researchSite(state,id)?.kind === kind;
export const availableForDevelopment = (state, worker) =>
  Boolean(worker && !worker.train && !worker.pairing && !worker.retirePending && !busy(state,worker));
export const trainerStudents = (state,id) => state.workers.filter(worker => worker.train?.siteId === id);
export const trainerCapacity = state => 1 + Number(hasResearch(state,'masterSchool'))
  + (state.workers.some(worker => workerPerks(worker).includes('soloSchool') && worker.sleepUntil === null) ? ESTATE_MODERN.schoolBonus : 0);
export const trainerStudent = (state, siteId) => state.workers.find(worker => worker.train?.siteId === siteId);
export const pairingAt = (state, id) => state.pairingJobs?.find(job => job.siteId === id);
export const pairingInProgress = (state, id) => pairingAt(state,id)?.until > state.time;
export const developmentActions = {
  startTraining(state, { id, siteId, stat, repeat = 1, perk = false }) {
    const worker = present(state,id);
    if (!Object.hasOwn(DEFAULT_STATS,stat) || !availableForDevelopment(state,worker)
      || !validSite(state,siteId,'trainer') || trainerStudents(state,siteId).length >= trainerCapacity(state)
      || !Number.isInteger(repeat) || repeat < 1 || repeat > ESTATE_MODERN.scheduleMax
      || repeat > 1 && !hasResearch(state,'trainingSchedule') || typeof perk !== 'boolean') return false;
    const quote = trainingCost(state,worker,stat);
    if (!quote.available || stockCount(state,'provisions') < quote.materials) return false;
    adjustStock(state,'provisions',-quote.materials);
    worker.originalStats ??= { ...worker.stats };
    worker.train = { stat, siteId, duration:quote.duration, repeat, perk };
    worker.stayAt = siteId;
    return true;
  },
  startPairing(state, { siteId, first, second }) {
    const a = present(state,first), b = present(state,second);
    if (!validSite(state,siteId,'mating') || !availableForDevelopment(state,a) || !availableForDevelopment(state,b) || workerSex(a) === workerSex(b)
      || state.workers.length + reservedHousing(state) >= housingCapacity(state)
      || stockCount(state,'provisions') < development.pairingProvisions || pairingAt(state,siteId)) return false;
    adjustStock(state,'provisions',-development.pairingProvisions);
    const result = chooseOffspring(state,a,b);
    result.sex = state.random >>> 31 ? 'male' : 'female';
    const job = { id:state.nextId++, siteId, first, second, result };
    (state.pairingJobs ??= []).push(job);
    a.pairing = job.id; b.pairing = job.id;
    return true;
  },
  previewWardrobe(state, { id, siteId }) {
    const worker = present(state,id);
    if (!worker || !validSite(state,siteId,'wardrobe') || worker.wardrobe || state.trade.coins < development.wardrobePrice) return false;
    state.trade.coins -= development.wardrobePrice;
    const looks = [];
    const seen = new Set([`${worker.quills}/${worker.skin}/${worker.quillTips ?? worker.quills}/${worker.hat}`]);
    while (looks.length < development.wardrobePreviews) {
      const variant = rollHedgehogVariant(draw(state),development.wardrobeVariantChance);
      const look = { quills:variant ?? Math.floor(draw(state)*colors), skin:variant ?? Math.floor(draw(state)*colors), hat:pick(state,hats) };
      const key = `${look.quills}/${look.skin}/${look.quills}/${look.hat}`;
      if (!seen.has(key)) { seen.add(key); looks.push(look); }
    }
    worker.wardrobe = looks;
    return true;
  },
  applyWardrobe(state, { id, index }) {
    const worker = present(state,id);
    if (!worker?.wardrobe || !Number.isInteger(index) || index < -1 || index >= worker.wardrobe.length) return false;
    if (index >= 0) {
      Object.assign(worker,worker.wardrobe[index]);
      delete worker.quillTips;
    }
    delete worker.wardrobe;
    return true;
  },
  retireWorker(state, { id, now = Date.now() }) {
    const worker = present(state,id);
    if (!researchUnlocked(state) || !worker || !Number.isFinite(now) || worker.train || worker.pairing || worker.retirePending) return false;
    worker.retirePending = true;
    if (!busy(state,worker)) sendToLodge(state,worker,now);
    return true;
  },
  retrieveWorker(state, { id, now = Date.now() }) {
    const worker = state.lodge?.waiting.find(entry => entry.worker.id === id);
    if (!worker || !Number.isFinite(now) || worker.until <= now || state.workers.length + reservedHousing(state) >= housingCapacity(state)) return false;
    state.workers.push(worker.worker);
    state.lodge.waiting = state.lodge.waiting.filter(entry => entry !== worker);
    return true;
  },
  replacePerk(state, { id, earn, replace }) {
    const worker = present(state,id);
    const perks = worker && workerPerks(worker);
    if (!worker?.pendingPerks?.includes(earn) || perks.includes(earn) || (perks.length >= UNIQUE_EFFECTS.maxPerks && !perks.includes(replace))) return false;
    worker.perks = perks.length >= UNIQUE_EFFECTS.maxPerks ? perks.map(perk => perk === replace ? earn : perk) : [...perks,earn];
    worker.pendingPerks = worker.pendingPerks.filter(perk => perk !== earn);
    if (worker.trainingPerk === earn) delete worker.trainingPerk;
    return true;
  },
  declineTrainingPerk(state,{id}) {
    const worker = present(state,id);
    if (!worker?.trainingPerk) return false;
    worker.pendingPerks = worker.pendingPerks.filter(key => key !== worker.trainingPerk);
    delete worker.trainingPerk;
    return true;
  },
  dismissPerkReveal(state, { id }) {
    if (state.perkReveals?.[0]?.id !== id) return false;
    state.perkReveals.shift();
    return true;
  },
};
function sendToLodge(state, worker, now) {
  state.lodge ??= { waiting:[], names:[] };
  delete worker.retirePending;
  delete worker.stayAt;
  delete worker.pendingAssignment;
  state.workers = state.workers.filter(other => other.id !== worker.id);
  state.favorites = state.favorites.filter(id => id !== worker.id);
  state.lodge.waiting.push({ worker, until:now + RETIRE_WINDOW });
}
export function expireLodge(state, now = Date.now()) {
  if (!state.lodge) return;
  state.lodge.waiting = state.lodge.waiting.filter(entry => {
    if (entry.until > now) return true;
    state.lodge.names.push(entry.worker.name);
    return false;
  });
}
const effectsForCourse = {
  speed:['speed','drive','haul','coopPace'],strength:['carry','cargo','shortCargo','crew'],
  endurance:['stamina','endurance','rest','meal','harvestStamina'],dexterity:['harvest','craft','setup','jarRecycle'],
  handling:['service','hitch','repair','doubleBasket'],foraging:['detect','research','extraWater','extraBerries'],
};
function recommendTrainingPerk(state,worker,stat) {
  if (worker.trainingPerk || worker.stats[stat] % ESTATE_MODERN.trainingPerkStep !== 0 || draw(state) >= ESTATE_MODERN.trainingPerkChance) return;
  const eligible = key => !workerPerks(worker).includes(key) && !worker.pendingPerks?.includes(key);
  let candidate;
  for (let attempt = 0; attempt < 8; attempt++) {
    const perk = rollPerk(draw(state)*PERK_WEIGHT_TOTAL,draw(state));
    if (!eligible(perk)) continue;
    candidate ??= perk;
    if (effectsForCourse[stat]?.some(effect => Object.hasOwn(PERKS[perk].effects,effect))) { candidate = perk; break; }
  }
  if (!candidate) return;
  worker.trainingPerk = candidate;
  (worker.pendingPerks ??= []).push(candidate);
  state.notice = {text:`${worker.name} может освоить перк «${PERKS[candidate].name}».`,symbol:'arrowUp',at:state.time,serial:state.nextId++};
}

export function advanceDevelopment(state, seconds, plan, createWorker, applyAssignment, maxStamina, now = Date.now()) {
  expireLodge(state,now);
  const at = (worker,site) => {
    if (distance(worker,site) <= development.arrivalRange) return true;
    if (worker.developmentRoute?.x !== site.x || worker.developmentRoute?.y !== site.y) worker.developmentRoute = plan(worker,site);
    return worker.developmentRoute && followRoute(worker,worker.developmentRoute,development.stride * movementPerks(state,worker),seconds,state.industry.roads);
  };
  for (const worker of state.workers) {
    if (worker.retirePending && !busy(state,worker)) sendToLodge(state,worker,now);
    else if (worker.train) {
      const course = worker.train, site = researchSite(state,course.siteId);
      if (!site || !at(worker,site)) continue;
      course.until ??= state.time + course.duration;
      if (course.until <= state.time) {
        worker.stats[course.stat] = bounded(worker.stats[course.stat] + 1);
        worker.stamina = Math.min(worker.stamina,maxStamina(worker));
        delete worker.train;
        if (course.perk) recommendTrainingPerk(state,worker,course.stat);
        if (course.repeat > 1 && !worker.pendingAssignment) developmentActions.startTraining(state,{
          id:worker.id,siteId:course.siteId,stat:course.stat,repeat:course.repeat-1,perk:course.perk,
        });
      }
    } else if (worker.pendingAssignment && !worker.pairing && !busy(state,worker)) {
      const fields = worker.pendingAssignment;
      delete worker.pendingAssignment;
      applyAssignment(fields);
    }
  }
  if (!state.pairingJobs?.length) return;
  state.pairingJobs = state.pairingJobs.filter(job => {
    const a = present(state,job.first), b = present(state,job.second), site = researchSite(state,job.siteId);
    if (!a || !b || !site) {
      if (a) delete a.pairing;
      if (b) delete b.pairing;
      adjustStock(state,'provisions',development.pairingProvisions,nearestHome(state,site ?? HOUSE));
      return false;
    }
    const arrived = [a,b].map(worker => at(worker,site)).every(Boolean);
    if (!arrived) return true;
    job.until ??= state.time + development.pairingMs;
    if (job.until > state.time) return true;
    delete a.pairing; delete b.pairing;
    const child = createWorker();
    Object.assign(child,job.result,site && {x:site.x,y:site.y});
    child.parents = [a,b].map(worker => ({id:worker.id,name:worker.name,sex:workerSex(worker)}));
    child.stamina = maxStamina(child);
    state.notice = { text:`В семейном отеле появился ёжик: ${child.name}!`, symbol:'hedge', at:state.time, serial:state.nextId++ };
    return false;
  });
}

export { RETIRE_WINDOW };
