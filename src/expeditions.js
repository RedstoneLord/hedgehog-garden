import { EXPEDITION_BALANCE as rules, EXPEDITION_SALES, LANDMARKS, EXPEDITION_STORY_BEATS as storyBeats,
  EXPEDITION_HISTORY_LIMIT as historyLimit, RARE_SIGHTINGS as sightings, RETROFIT_SAMPLES } from './config.js';
import { adjustStock, GOODS, homeId, homesFor, homeStock, nearestHome, stockCount } from './industry.js';
import { HOUSE, isFieldCrop } from './orchard.js';
import { distance, followRoute, roadGap } from './routes.js';
import { researchUnlocked } from './commission.js';
import { hasResearch } from './research.js';
import { recordWork } from './worker-records.js';
import { regionAt, roadDistance, terrainKind, WORLD } from './terrain.js';

const minute = 60_000;


// The timed entries describe each place from the threshold to the turn home.
const stories = {
  ruin: [
    'Половицы скрипят только под левой лапой. В прихожей до сих пор висит чужой плащ.',
    'В печи давно нет углей, а оконное стекло всё равно тёплое.',
    'На обоях отмечен рост жильцов. Самая высокая отметка едва выше плинтуса.',
    'У лестницы провалилась доска. Под ней тёмный подпол и следы старого ящика.',
    'Лестница рухнула. Ёжики выбрались через окно, оставив мешки в подполе.',
  ],
  mill: [
    'Крылья крутятся без ветра. Внутри пахнет мукой и речной водой.',
    'Жернов оставляет на пыли круг, который не совпадает с его краем.',
    'Под лестницей висит схема привода: мельник пробовал пустить жернова от воды.',
    'Старая передача дрожит. Отряд придерживает колесо, пока можно осмотреть нижний ярус.',
    'Ось сорвалась, и лестницу засыпало обломками. Припасы остались внизу.',
  ],
  pass: [
    'Отряд обвязывается верёвкой и идёт по красным вешкам вверх по склону.',
    'На камне из-под снега проступает рисунок телеги с необычно широкими колёсами.',
    'В нише ветер стихает. Тут видно старую пересыпку и полосу чёрного угля.',
    'Снег с карниза осыпается на дорогу. Один ёжик остаётся следить за склоном.',
    'Карниз рухнул. Отряд отступил по верёвке, оставив груз под снегом.',
  ],
  monolith: [
    'Вокруг камня нет ни птиц, ни кузнечиков. Слышно, как осыпается мох.',
    'В выемках от лап собирается свет, хотя кроны не пропускают солнце.',
    'Под камнем шуршит кто-то маленький. Отряд ставит фонарь и ждёт.',
    'Камень гудит, когда к нему прикасаются сразу две лапы.',
    'Земля под камнем дрогнула. Фонарь погас, и ёжики бросили припасы, чтобы выбраться.',
  ],
  greenhouse: [
    'По стёклам бегут капли. Внутри тепло даже там, где половины крыши уже нет.',
    'На заросшей грядке нашлась табличка: «Поливать только в пасмурный день».',
    'Между кадками проходит тёплая труба. Отряд идёт вдоль неё в дальний отсек.',
    'У дальнего стеллажа хрустит стекло. Ёжики накрывают припасы пустым лотком.',
    'Упала рама, и коридор завалило стеклом. Ёжики вышли через грядки без мешков.',
  ],
  cache: [
    'Замок оттаивает под лампой. За дверью вырублены ступени прямо в скале.',
    'На первой полке лежит записка: «Не класть свёклу к сырой стене».',
    'За ящиками виден второй, ещё более холодный отсек.',
    'На потолке потрескивает лёд. Ёжики передают мешки по одному.',
    'Лёд обрушился на проход. Ёжики выбрались, а мешки пришлось бросить.',
  ],
  marsh: [
    'Первый фонарь висит там, где с берега не видно ни одной доски.',
    'Огни сменяют друг друга, как будто кто-то несёт их навстречу по настилу.',
    'Среди камышей видны кусты с чёрно-синими ягодами и редкие грибы.',
    'Под последним фонарём настил уходит под воду. Отряд проверяет опоры шестом.',
    'Одна из опор ушла в ил. Ёжики выбрались по камышу, а припасы утонули.',
  ],
  survey: [
    'Под мокрым тентом сохранились вешки, угольные карандаши и кружка с отметками высоты.',
    'Следующая красная стрелка ведёт в сторону от дороги, к ящику с пробами грунта.',
    'В полевом блокноте одна и та же дорога нарисована в трёх разных местах.',
    'Ветер рвёт верёвки. Отряд сворачивает карты, пока не сорвало тент.',
    'Порыв унёс тент и перевернул ящики. Отряд отступил, бросив припасы.',
  ],
};

const betweenEvents = random => (rules.eventMinMinutes + random() * rules.eventJitterMinutes) * minute;
export const sightingInfo = Object.fromEntries(sightings.map(event => [event.id, event]));
const newExploration = () => ({ active:[], reports:{}, discoveries:{}, seedStock:{}, orders:{}, sighting:null, nextSighting:null, seen:[] });
const exploration = state => state.exploration ??= newExploration();

const liveEvent = (state, site) => site.event && state.exploration?.sighting?.id === site.event
  && state.exploration.sighting.until > state.time;
export const expeditionRequirements = (state, site) => Object.keys(site.provisions)
  .filter(key => !state.industry.producedGoods?.includes(key));
export const expeditionUnlocked = (state, site) => site.event ? liveEvent(state,site) : !expeditionRequirements(state,site).length;

export function expeditionSites(state) {
  const data = state.exploration;
  return Object.entries(LANDMARKS).flatMap(([id,site]) => {
    const active = data?.active.some(trip => trip.site === id);
    const archived = site.event && !liveEvent(state,site) && !active;
    return archived && !data?.reports[id] ? [] : [{ id,...site,active,archived,locked:!expeditionUnlocked(state,site) }];
  });
}

export const expeditionStock = (state, key) => state.exploration?.seedStock[key] ?? 0;
export function spendExpeditionSeed(state, key) {
  if (!expeditionStock(state, key)) return false;
  state.exploration.seedStock[key]--;
  return true;
}
export const hasDiscovery = (state, site) => state.exploration?.discoveries[site] === true;
export function fieldSampleOptions(state,site) {
  if (!hasResearch(state,'fieldLab') || !state.research.sites.some(item => item.kind === 'fieldLab')) return [];
  return Object.entries(RETROFIT_SAMPLES).filter(([key,sample]) => sample.site === site
    && !state.exploration?.retrofitSamples?.[key]);
}
export const retrofitSampleDiscount = (state,key) => state.exploration?.retrofitSamples?.[key] ? RETROFIT_SAMPLES[key].discount : 0;
export function spendRetrofitSample(state,key) {
  if (state.exploration?.retrofitSamples?.[key]) delete state.exploration.retrofitSamples[key];
}
export const DISCOVERY_USE = {
  ruin:'Грузовой крюк можно установить на складе.',
  mill:'Мастерскую у реки можно переделать в водяную мельницу.',
  pass:'Склад у дороги можно превратить в перевалочный двор для тракторов.',
  monolith:`Поставь статую из магазина. Ёжики в радиусе ${rules.relic.radius} шагов от неё спят на ${Math.round((1 - rules.relic.sleepTimeFactor) * 100)}% меньше.`,
  greenhouse:'Схема нужна для проекта «Фермерская теплица».',
  cache:'На складе можно устроить угол для запасов корнеплодов.',
  marsh:'Гербарий нужен для проекта «Болотные культуры».',
  survey:'При строительстве дорог теперь видна длина отрезка. Укрепление дорог стоит на 20% дешевле.',
};
export function relicSite(state, point) {
  return hasDiscovery(state,'monolith') && !state.exploration.relic && Number.isFinite(point?.x) && Number.isFinite(point?.y)
    && point.x >= WORLD.x+75 && point.y >= WORLD.y+75 && point.x < WORLD.x+WORLD.width-75 && point.y < WORLD.y+WORLD.height-75
    && terrainKind(point) === 'ground' && [HOUSE,...state.industry.houses,...state.industry.warehouses,...state.industry.workshops,
      ...state.trade.stalls,...state.trees].every(site => distance(site,point)>70);
}
export const riverDry = state => state.exploration?.sighting?.id === 'dryRiver' && state.exploration.sighting.until > state.time;
export const expeditionAvailable = worker => worker && !worker.expeditionId && !worker.train && !worker.pairing && !worker.stayAt
  && !worker.retirePending && !worker.pendingAssignment && worker.sleepUntil === null && worker.stamina > 0;

const busy = (state, worker) => worker.industryCargo || worker.fuelCan || worker.powerCargo || worker.freight
  || state.jobs.some(job => job.workers.includes(worker.id))
  || state.industry.workshops.some(shop => shop.batch?.workerId === worker.id)
  || state.industry.mines.some(mine => mine.minerId === worker.id)
  || state.industry.tractors.some(tractor => tractor.trip?.driverId === worker.id);

export const expeditionActions = {
  sendExpedition(state, { site, ids, sample }) {
    const location = Object.hasOwn(LANDMARKS, site) && LANDMARKS[site];
    if (!location || !expeditionUnlocked(state,location) || !Array.isArray(ids)
      || ids.length !== location.crew || new Set(ids).size !== ids.length
      || sample !== undefined && !fieldSampleOptions(state,site).some(([key]) => key === sample)) return false;
    const data = exploration(state);
    if (data.active.some(trip => trip.site === site)
      || Object.entries(location.provisions).some(([key, count]) => stockCount(state, key) < count)) return false;
    const workers = ids.map(id => state.workers.find(worker => worker.id === id));
    if (!workers.every(expeditionAvailable)) return false;
    for (const [key, count] of Object.entries(location.provisions)) adjustStock(state, key, -count);
    const id = state.nextId++;
    for (const worker of workers) worker.expeditionId = id;
    const searchTime = location.event ? (data.sighting.until - state.time) / sightingInfo[location.event].duration : null;
    data.active.push({ id, site, ids, phase:'waiting', log:[{at:state.time,text:'Припасы собраны. Отряд закончит текущую работу перед выходом.'}], ...(searchTime === null ? {} : {searchTime:Math.min(1,searchTime)}) });
    if (sample) {
      data.active.at(-1).sample = sample;
      addEntry(data.active.at(-1),state.time,`Задание полевой лаборатории: ${RETROFIT_SAMPLES[sample].label.toLowerCase()}.`);
    }
    return true;
  },
  setExpeditionOrder(state, { site, ids, hours, reserve = 0, enabled }) {
    const location = Object.hasOwn(LANDMARKS, site) && LANDMARKS[site];
    const data = state.exploration;
    if (!hasResearch(state,'routineTrips') || !location || location.event || !data?.reports[site]) return false;
    if (!enabled) { delete data.orders[site]; return true; }
    if (!Array.isArray(ids) || ids.length !== location.crew || new Set(ids).size !== ids.length || !rules.routineReserves.includes(reserve)
      || !ids.every(id => state.workers.some(worker => worker.id === id)) || !rules.routineHours.includes(hours)) return false;
    data.orders[site] = { ids, hours, reserve, nextAt:state.time };
    return true;
  },
  collectStrayBasket(state) {
    const data = state.exploration;
    if (data?.sighting?.id !== 'basket' || data.sighting.until <= state.time) return false;
    const { goods, base, spread } = rules.strayBasket;
    const key = goods[data.sighting.roll % goods.length];
    adjustStock(state,key,base + data.sighting.roll % spread,nearestHome(state,{...sightingInfo.basket,...data.sighting}));
    data.sighting = null;
    return true;
  },
  gatherForestMushrooms(state) {
    if (state.trade.sales < EXPEDITION_SALES || (state.exploration?.mushroomsAt ?? 0) > state.time) return false;
    const data = exploration(state);
    data.mushroomsAt = state.time + rules.mushrooms.cooldownMs;
    adjustStock(state,'mushrooms',rules.mushrooms.yield);
    data.seedStock.mushroom = (data.seedStock.mushroom ?? 0) + rules.mushrooms.seeds;
    return true;
  },
  playTournament(state, { guess }) {
    const event = state.exploration?.sighting;
    if (event?.id !== 'tournament' || event.won || event.until <= state.time) return false;
    const start = rules.tournament.startBase + event.roll % rules.tournament.startVariants;
    const delta = rules.tournament.stepBase + event.roll % rules.tournament.stepVariants;
    if (guess !== start + rules.tournament.terms * delta) { event.failedGuess = true; return true; }
    event.won = true;
    state.trade.coins += rules.tournament.coins;
    adjustStock(state,'apples',rules.tournament.apples);
    return true;
  },
  collectSighting(state, { id }) {
    const data = state.exploration;
    const event = data?.sighting;
    if (event?.id !== id || !['picnicBasket','train','circle'].includes(id) || event.collected || event.until <= state.time) return false;
    event.collected = true;
    (data.souvenirs ??= {})[id] = true;
    const message = {picnicBasket:'В корзинке портрет Картошки.',train:'На траве остался бирочный жетон поезда.',circle:'Ёжики разбежались. На земле осталась шишка с вырезанными иголками.'};
    state.notice = { text:message[id],symbol:'gold',at:state.time,serial:state.nextId++ };
    return true;
  },
  placeRelic(state, { point }) {
    if (!relicSite(state,point)) return false;
    state.exploration.relic = { x:point.x,y:point.y };
    return true;
  },
};

function forestClearing(state, random, event) {
  const spots = [event,{x:4970,y:265},{x:5235,y:460},{x:5560,y:790},{x:5940,y:960},{x:5675,y:1115},
    {x:2090,y:3090},{x:1725,y:3300},{x:2555,y:3260},{x:2910,y:3510}];
  const sites = [HOUSE,...state.trees,...state.industry.workshops,...state.industry.houses,...state.industry.warehouses,
    ...state.industry.mines,...state.trade.stalls,...state.orchards.map(orchard => orchard.basket)];
  const clear = spots.filter(spot => regionAt(spot.x,spot.y) === 'forest' && roadDistance(spot) > 95
    && state.industry.roads.every(road => roadGap(road,spot) > 95)
    && [[0,0],[65,0],[-65,0],[0,55],[0,-55]].every(([x,y]) => terrainKind({x:spot.x+x,y:spot.y+y}) === 'ground')
    && sites.every(site => distance(site,spot) > 180));
  return clear[Math.floor(random()*clear.length)] ?? event;
}

function followShadow(state, data) {
  const shadow = data.sighting;
  if (shadow?.id !== 'shadow') return;
  const target = state.workers.find(worker => worker.id === shadow.workerId);
  if (!target) { data.sighting = null; return; }
  if (shadow.trail?.at(-1)?.at > state.time - rules.shadow.sampleMs) return;
  const sample = { x:target.x, y:target.y, left:target.left ?? true, at:state.time };
  const trail = shadow.trail ??= [sample];
  const position = trail.findLast(point => point.at <= state.time - rules.shadow.lagMs) ?? trail[0];
  shadow.walking = Number.isFinite(shadow.x) && distance(shadow,{x:position.x,y:position.y+rules.shadow.offsetY}) > 1;
  shadow.left = position.left;
  Object.assign(shadow,{x:position.x,y:position.y+rules.shadow.offsetY});
  shadow.trail = [...trail.filter(point => point.at >= state.time - rules.shadow.historyMs),sample].slice(-rules.shadow.maxPoints);
}

const addEntry = (trip, at, text, kind = 'story') => (trip.log ??= []).push({at,text,kind});

function beginWalk(state, trip, workers, targets, phase, plan) {
  trip.routes = workers.map((worker,index) => {
    const route = plan(worker,targets[index]);
    if (route) route.length = route.points.reduce((sum,point,i) => sum + distance(point,route.points[i-1] ?? worker),0);
    return route;
  });
  trip.phase = phase;
  trip.start = state.time;
  delete trip.until;
  return trip.routes.every(Boolean);
}

export function expeditionWalkProgress(trip, workers) {
  const routes = trip?.routes;
  if (!routes?.length) return 0;
  return routes.reduce((sum,route,index) => {
    if (!route.length) return sum + Number(route.index === route.points.length);
    const remaining = route.points.slice(route.index).reduce((total,point,i) =>
      total + distance(point,i ? route.points[route.index+i-1] : workers[index]),0);
    return sum + Math.min(1,Math.max(0,1-remaining/route.length));
  },0) / routes.length;
}

function findLoot(state, trip, site, random) {
  const seed = site.seeds?.[Math.floor(random() * site.seeds.length)];
  const window = trip.searchTime === undefined ? 0 : rules.temporaryDiscoveryBonus * trip.searchTime;
  const chance = Math.min(rules.discoveryLimit,site.discovery + window) * (site.specimen && !researchUnlocked(state) ? rules.unidentifiedDiscoveryRate : 1);
  const found = !hasDiscovery(state,trip.site) && random() < chance;
  return { coins:site.coins, supplies:{...site.supplies}, ...(seed ? {seed} : {}), found };
}

function finishTrip(state, data, trip, workers, site) {
  const report = { workers:workers.map(worker => worker.name), time:state.time, lost:!!trip.failed, supplies:{} };
  if (trip.failed) {
    for (const worker of workers) worker.sleepUntil = state.time + Math.min(site.minutes,rules.recoveryMaxMinutes) * minute * rules.recoveryTimeRate;
    addEntry(trip,state.time,'Отряд вернулся. Припасы потеряны, ёжики восстанавливают силы.','danger');
  } else {
    const loot = trip.loot;
    Object.assign(report,loot);
    const home = nearestHome(state,workers[0] ?? HOUSE);
    state.trade.coins += loot.coins;
    for (const [item,amount] of Object.entries(loot.supplies)) adjustStock(state,item,amount,home);
    if (loot.seed) data.seedStock[loot.seed] = (data.seedStock[loot.seed] ?? 0)+rules.seedReward;
    if (loot.found) data.discoveries[trip.site] = true;
    if (trip.sample) {
      (data.retrofitSamples ??= {})[trip.sample] = true;
      addEntry(trip,state.time,`Добыт образец: ${RETROFIT_SAMPLES[trip.sample].label.toLowerCase()}. Он удешевит модернизацию.`,'arrival');
    }
    addEntry(trip,state.time,'Отряд дома. Находки оприходованы.','arrival');
  }
  for (const worker of workers) {
    if (!trip.failed) recordWork(state,worker,'expedition',1);
    delete worker.expeditionId;
  }
  report.log = trip.log;
  data.reports[trip.site] = report;
  const history = (data.history ??= {})[trip.site] ??= [];
  history.push(report);
  if (history.length > historyLimit) history.shift();
}

function advanceTrip(state, data, trip, workers, plan, random, seconds, pace) {
  const site = LANDMARKS[trip.site];
  if (trip.phase === 'waiting') {
    if (workers.some(worker => busy(state,worker))) return true;
    trip.homes = workers.map(worker => homeId(nearestHome(state,worker,undefined,0,true)));
    addEntry(trip,state.time,'Отряд вышел к месту вылазки.','arrival');
    if (!beginWalk(state,trip,workers,workers.map(() => site),'outbound',plan)) {
      trip.failed = true;
      addEntry(trip,state.time,'К входу не нашлось безопасного пути.','danger');
      finishTrip(state,data,trip,workers,site);
      return false;
    }
  }
  if (trip.phase === 'outbound' || trip.phase === 'return') {
    const arrived = workers.map((worker,index) => followRoute(worker,trip.routes[index],pace(worker),seconds,state.industry.roads));
    if (!arrived.every(Boolean)) return true;
    if (trip.phase === 'return') {
      finishTrip(state,data,trip,workers,site);
      return false;
    }
    trip.phase = 'inside';
    trip.start = state.time;
    trip.until = state.time + site.minutes * minute;
    trip.beat = 0;
    delete trip.routes;
    addEntry(trip,state.time,'Отряд скрылся за входом.','arrival');
    return true;
  }
  const duration = site.minutes * minute;
  const lines = stories[trip.site];
  while (trip.beat < storyBeats.length && trip.start + duration * storyBeats[trip.beat] <= state.time) {
    const index = trip.beat++;
    addEntry(trip,trip.start + duration * storyBeats[index],lines[index],index === 3 ? 'danger' : 'story');
  }
  if (state.time < trip.until) return true;
  const bonus = workers.reduce((sum,worker) => sum + worker.stats.foraging + worker.stats.endurance,0) / workers.length;
  trip.failed = random() < Math.max(rules.minimumRisk,site.risk - bonus * rules.riskPerSkill - (data.reports[trip.site] ? rules.revisitRiskReduction : 0));
  if (trip.failed) addEntry(trip,trip.until,lines[4],'danger');
  else {
    trip.loot = findLoot(state,trip,site,random);
    addEntry(trip,trip.until,site.story,'loot');
  }
  const homes = trip.homes.map(id => state.industry.houses.find(home => home.id === id) ?? HOUSE);
  if (beginWalk(state,trip,workers,homes,'return',plan)) return true;
  trip.failed = true;
  addEntry(trip,state.time,'Обратный путь оказался закрыт. Отряд выбрался без груза.','danger');
  finishTrip(state,data,trip,workers,site);
  return false;
}

export function advanceExpeditions(state, plan, roll, grow, seconds = 0, pace = () => 106) {
  if (!state.guide && !state.expeditionTutorialSeen && state.unlocked && state.workers.length
    && expeditionUnlocked(state,LANDMARKS.ruin)) {
    if (state.exploration?.active.length || Object.keys(state.exploration?.reports ?? {}).length) state.expeditionTutorialSeen = true;
    else {
      const {x,y} = LANDMARKS.ruin;
      state.guide = { key:'expeditions', title:'Первая вылазка', serial:state.nextId++, point:{x,y},
        text:'У заброшенного дома видна тропа. Нажми на дом на карте, собери показанные припасы и выбери ёжика. Он временно оставит работу, а находки отнесёт домой. За вылазкой можно следить в полевом журнале.' };
    }
  }
  if (state.trade.sales < EXPEDITION_SALES && !state.exploration) return;
  const data = exploration(state);
  const random = () => roll(state);
  if (state.trade.sales >= EXPEDITION_SALES) data.nextSighting ??= state.time + betweenEvents(random);
  if (data.sighting?.until <= state.time) data.sighting = null;
  if (!data.sighting && data.nextSighting !== null && data.nextSighting <= state.time) {
    const newer = sightings.filter(event => !data.seen.includes(event.id));
    const options = newer.length ? newer : sightings;
    let target = random() * options.reduce((sum,event) => sum + event.weight,0);
    const event = options.find(item => (target -= item.weight) < 0) ?? options.at(-1);
    data.sighting = { id:event.id, until:state.time + event.duration, start:state.time, roll:Math.floor(random() * rules.eventRollSize) };
    if (event.id === 'shadow' && state.workers.length) data.sighting.workerId = state.workers[data.sighting.roll % state.workers.length].id;
    if (['sinkhole','basket','giant'].includes(event.id)) {
      const {x,y} = forestClearing(state,random,event);
      Object.assign(data.sighting,{x,y});
    }
    if (event.id === 'scarecrow') {
      const plot = state.orchards.find(orchard => orchard.id.startsWith('berry')) ?? state.orchards[0];
      Object.assign(data.sighting,{ x:plot.basket.x+68,y:plot.basket.y-60 });
    }
    if (event.id === 'reverseRain') {
      const first = state.trees.find(tree => isFieldCrop(tree.variety) && tree.readyAt === null && !tree.fruit);
      if (first) {
        Object.assign(data.sighting,{ x:first.x,y:first.y });
        for (const tree of state.trees.filter(tree => tree.orchardId === first.orchardId && tree.readyAt === null
          && !tree.fruit && distance(tree,first) < rules.reverseRain.radius).slice(0,rules.reverseRain.maxCrops)) grow?.(tree);
      }
    }
    if (event.id === 'thieves') {
      const stocked = homesFor(state).filter(home => homeStock(state,home,'apples') >= rules.theft.minimumStock);
      const home = stocked.length && stocked[data.sighting.roll % stocked.length];
      if (home) {
        const amount = Math.floor(homeStock(state,home,'apples') * (rules.theft.baseShare + random() * rules.theft.extraShare));
        adjustStock(state,'apples',-amount,home);
        Object.assign(data.sighting,{ x:home.x,y:home.y,stolen:amount });
        state.notice = { text:`У запаса побывали воришки. Пропало яблок: ${amount}.`,symbol:'apple',at:state.time,serial:state.nextId++ };
      }
    }
    data.seen = [...data.seen.slice(1 - rules.eventRecentHistory),event.id];
    data.nextSighting = state.time + betweenEvents(random);
  }
  followShadow(state,data);
  if (hasResearch(state,'routineTrips')) for (const [site, order] of Object.entries(data.orders)) {
    if (order.nextAt <= state.time && Object.entries(LANDMARKS[site].provisions).every(([key,amount]) =>
      stockCount(state,key)-amount >= (order.reserve ?? 0)) && expeditionActions.sendExpedition(state,{site,ids:order.ids})) {
      order.nextAt = state.time + order.hours * 60 * minute;
    }
  }
  data.active = data.active.filter(trip => advanceTrip(state,data,trip,
    trip.ids.map(id => state.workers.find(worker => worker.id === id)),plan,random,seconds,pace));
}

export function migrateExpeditions(state) {
  const data = state.exploration;
  if (!data) return;
  data.history ??= Object.fromEntries(Object.entries(data.reports).map(([id,report]) => [id,[report]]));
  for (const trip of data.active) {
    if (!trip.legs) continue;
    trip.routes = trip.legs.map(leg => {
      const elapsed = Math.max(0,(state.time-trip.start)/(trip.until-trip.start));
      const length = leg.distances.at(-1)*Math.min(1,elapsed);
      const index = leg.distances.findIndex(distance => distance >= length);
      const points = leg.points.slice(Math.max(1,index));
      return {points,index:0};
    });
    if (trip.phase === 'return' && !trip.failed) {
      // Previously all rewards rolled at the doorstep. Finish that roll once.
      const site = LANDMARKS[trip.site];
      const random = () => {
        state.random = (Math.imul(state.random,1664525)+1013904223) >>> 0;
        return state.random / 4294967296;
      };
      trip.loot = findLoot(state,trip,site,random);
    }
    trip.log ??= [{at:state.time,text:'Вылазка продолжается по прежнему маршруту.'}];
    delete trip.legs;
    delete trip.until;
  }
}

const validLoot = loot => loot && Number.isSafeInteger(loot.coins) && loot.coins >= 0 && loot.coins <= 1000
  && loot.supplies && Object.entries(loot.supplies).every(([key,amount]) => Object.hasOwn(GOODS,key) && Number.isSafeInteger(amount) && amount >= 0 && amount <= 1000)
  && (loot.seed === undefined || ['potato','beet','carrot','pear','marshBerry'].includes(loot.seed));
const validLog = log => log === undefined || Array.isArray(log) && log.length <= 16
  && log.every(entry => Number.isFinite(entry?.at) && typeof entry.text === 'string' && entry.text.length <= 500);

export function validExploration(state) {
  const data = state.exploration;
  if (data === undefined) return true;
  if (!data || !Array.isArray(data.active) || !data.seedStock || !data.discoveries || !data.reports || !data.orders
    || data.retrofitSamples && Object.entries(data.retrofitSamples).some(([key,value]) => !Object.hasOwn(RETROFIT_SAMPLES,key) || value !== true)
    || !Array.isArray(data.seen) || data.history && Object.entries(data.history).some(([id,reports]) =>
      !Object.hasOwn(LANDMARKS,id) || !Array.isArray(reports) || reports.length > historyLimit
      || reports.some(report => !Array.isArray(report?.workers) || !validLog(report.log)))
    || Object.values(data.seedStock).some(count => !Number.isSafeInteger(count) || count < 0 || count > 1e6)
    || data.sighting && (!Object.hasOwn(sightingInfo,data.sighting.id) || !Number.isFinite(data.sighting.until)
      || data.sighting.trail !== undefined && (!Array.isArray(data.sighting.trail) || data.sighting.trail.length > rules.shadow.maxPoints
        || data.sighting.trail.some(point => !Number.isFinite(point?.x) || !Number.isFinite(point?.y) || !Number.isFinite(point?.at))))) return false;
  if (Object.entries(data.orders).some(([key,order]) => !Object.hasOwn(LANDMARKS,key) || !Array.isArray(order?.ids)
    || !rules.routineHours.includes(order.hours) || !Number.isFinite(order.nextAt))) return false;
  const members = new Set();
  for (const trip of data.active) {
    if (!trip || !Object.hasOwn(LANDMARKS,trip.site) || !Array.isArray(trip.ids) || trip.ids.length !== LANDMARKS[trip.site].crew
      || new Set(trip.ids).size !== trip.ids.length || !['waiting','outbound','inside','return'].includes(trip.phase) || trip.ids.some(id => members.has(id)
        || !state.workers.some(worker => worker.id === id && worker.expeditionId === trip.id))) return false;
    if (!validLog(trip.log) || trip.sample !== undefined && (!Object.hasOwn(RETROFIT_SAMPLES,trip.sample)
      || RETROFIT_SAMPLES[trip.sample].site !== trip.site)) return false;
    for (const id of trip.ids) members.add(id);
    if (trip.phase === 'waiting') continue;
    if (!Number.isFinite(trip.start) || trip.homes?.length !== trip.ids.length) return false;
    if (trip.legs) {
      if (!Number.isFinite(trip.until) || trip.until <= trip.start || trip.legs.length !== trip.ids.length
        || trip.legs.some(leg => !Array.isArray(leg.points) || leg.points.length !== leg.distances?.length
          || !leg.points.every(point => Number.isFinite(point.x) && Number.isFinite(point.y)) || !leg.distances.every(Number.isFinite))) return false;
    } else if (trip.phase === 'inside') {
      if (!Number.isFinite(trip.until) || trip.until <= trip.start || !Number.isInteger(trip.beat) || trip.beat < 0 || trip.beat > storyBeats.length) return false;
    } else if (trip.routes?.length !== trip.ids.length || trip.routes.some(route => !Array.isArray(route?.points)
      || !Number.isInteger(route.index) || route.index < 0 || route.index > route.points.length
      || !route.points.every(point => Number.isFinite(point.x) && Number.isFinite(point.y)))) return false;
    if (trip.phase === 'return' && !trip.failed && !trip.legs && !validLoot(trip.loot)) return false;
  }
  return state.workers.every(worker => worker.expeditionId === undefined || members.has(worker.id));
}

export { EXPEDITION_SALES, LANDMARKS };
