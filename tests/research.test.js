import assert from 'node:assert/strict';
import { test } from 'node:test';
import { act, advance, importGame, newGame, rerollPrice, workerWorkplace } from '../src/game.js';
import { adjustStock, recipeUnlocked, stockCount } from '../src/industry.js';
import { advanceScientist, depositScientist, researchUnlocked, SCIENTIST_GOODS, SCIENTIST_PRICE, SCIENTIST_TARGET, scientistDeliveryStatus, scientistReady, scientistStall } from '../src/commission.js';
import { advanceResearch, powerNetworks, researchActions, researchBlocked, researchBuildSite, researchCooldown, researchProgress, researchQuote, researchRemaining } from '../src/research.js';
import { CLAY_WORKPLACE } from '../src/trade.js';
import { visibleResearchProjects } from '../src/discovery-copy.js';
import { COAL_SITES, EXPEDITION_CROPS, GOODS, INDUSTRY_BALANCE, LANDMARKS, MINERAL_SUPPLY, POWER_BALANCE, PROJECTS, RECIPES, RESEARCH_REWARDS } from '../src/config.js';
import { makeResearchChallenge } from '../src/research-challenges.js';
import { chooseOffspring, RETIRE_WINDOW } from '../src/development.js';
import { hedgehogLookLabel } from '../src/hedgehog-look.js';
import { uniqueWork, workerPerks } from '../src/perks.js';

function established() {
  let state = act({ ...newGame(1701), apples:100_000 },'unlock');
  state = act(state,'shopUpgrade',{id:'forestPlot'});
  state = act(state,'permit');
  state.trade.coins = 20_000;
  state = act(state,'unlockProduction');
  state = act(state,'placeMarket',{point:{x:1300,y:1340}});
  assert.equal(state.trade.stalls.length,1);
  state.trade.coins = 9_999;
  return state;
}
function withResearch() {
  let state = established();
  state.trade.coins = 31_000;
  state = advance(state,85);
  state = act(state,'acceptScientist',{stallId:state.trade.stalls[0].id});
  for (const [key,amount] of Object.entries(SCIENTIST_GOODS)) depositScientist(state,key,amount,state.trade.stalls[0]);
  return act(state,'completeScientist');
}
const roundtrip = state => importGame(JSON.stringify(state));

test('three recipe projects cover every crop and required recipes are reachable', () => {
  const recipes = Object.entries(RECIPES);
  const groups = Object.groupBy(recipes.filter(([,recipe]) => recipe.research), ([,recipe]) => recipe.research);
  assert.equal(Object.keys(groups).length,3);
  assert.ok(Object.values(groups).every(items => items.length >= 6));
  for (const crop of ['apples','berries','wheat',...Object.values(EXPEDITION_CROPS).map(item => item.good)]) {
    const dishes = recipes.filter(([,recipe]) => recipe.crop === crop);
    assert.ok(dishes.length >= 5,crop);
    assert.ok(dishes.every(([key,recipe]) => GOODS[key].value && recipe.needs[crop] > 0),crop);
  }
  const dependencies = id => PROJECTS[id][3].flatMap(key => [key,...dependencies(key)]);
  for (const id of Object.keys(PROJECTS)) {
    const required = new Set(dependencies(id));
    for (const key of Object.keys(researchQuote(id).materials)) {
      assert.ok(GOODS[key],key);
      if (RECIPES[key]?.research) assert.ok(required.has(RECIPES[key].research),`${id} requires ${key}`);
    }
  }
  assert.equal(recipeUnlocked(established(),'appleLeather'),false);
  let state = withResearch();
  assert.equal(recipeUnlocked(state,'appleLeather'),true);
  assert.equal(recipeUnlocked(state,'appleTurnover'),false);
  state.research = { projects:['fieldKitchen'], sites:[] };
  assert.equal(recipeUnlocked(state,'appleTurnover'),true);
  assert.equal(recipeUnlocked(state,'appleButter'),false);
  state.research = { rp:0, projects:['fungiculture'], sites:[] };
  state = roundtrip(state);
  assert.ok(state);
  assert.ok(recipeUnlocked(state,'mushroomPie'));
  assert.equal(recipeUnlocked(state,'mushroomSoup'),false);
});

test('mines and river supply researched minerals after the expedition sample is turned in', () => {
  let state = withResearch();
  state.trade.coins = 24_000;
  state = act(state,'buildIndustry',{kind:'mine',point:COAL_SITES[1]});
  const {id} = state.industry.mines[0];
  const mine = state => advance(act(state,'mineCoal',{id}),INDUSTRY_BALANCE.mine.timeMs);
  assert.equal(act(state,'digRiverClay'),state);
  state = mine(state);
  assert.equal(state.industry.mines[0].copper,undefined);
  assert.equal(state.industry.mines[0].quartz,undefined);
  state.research = { projects:['electricity','irrigation'], sites:[] };
  for (const [key,site] of [['copper','mill'],['clay','mill'],['quartz','pass']]) {
    const project = MINERAL_SUPPLY[key].project;
    state = act(state,'selectResearchProject',{key:project});
    const { points, time, materials } = researchQuote(project);
    state.research.progress[project] = { points,time };
    assert.equal(act(state,'buyResearch',{key:project}),state);
    assert.ok(LANDMARKS[site].supplies[key] >= materials[key]);
    for (const [item,amount] of Object.entries(materials)) adjustStock(state,item,amount);
    state = act(state,'buyResearch',{key:project});
    assert.ok(state.research.projects.includes(project));
    assert.equal(stockCount(state,key),0);
  }
  state.mineralRandom = 2000;
  state = mine(state);
  assert.equal(state.industry.mines[0].copper,MINERAL_SUPPLY.copper.amount);
  assert.equal(state.industry.mines[0].quartz,MINERAL_SUPPLY.quartz.amount);
  state = act(state,'takeIndustryStock',{id});
  assert.equal(stockCount(state,'copper'),MINERAL_SUPPLY.copper.amount);
  assert.equal(stockCount(state,'quartz'),MINERAL_SUPPLY.quartz.amount);
  state = act(state,'digRiverClay');
  assert.equal(stockCount(state,'clay'),MINERAL_SUPPLY.clay.amount);
  assert.equal(act(state,'digRiverClay'),state);
  state = roundtrip(state);
  assert.equal(act(state,'digRiverClay'),state);
  state = advance(state,MINERAL_SUPPLY.clay.cooldownMs);
  state = act(state,'digRiverClay');
  assert.equal(stockCount(state,'clay'),2 * MINERAL_SUPPLY.clay.amount);
});

test('a riverbank worker digs and delivers clay using the same cooldown as manual gathering', () => {
  let state = withResearch();
  const [worker] = state.workers;
  const assignment = { id:worker.id, place:CLAY_WORKPLACE };
  const { amount, cooldownMs, project } = MINERAL_SUPPLY.clay;
  const reach = (garden, check) => {
    for (let step = 0; step < 700 && !check(garden); step++) garden = advance(garden,100);
    assert.ok(check(garden));
    return garden;
  };
  const clayJob = garden => garden.jobs.find(job => job.kind === 'digClay');

  assert.equal(act(state,'assignWorkplace',assignment),state);
  state.research = { projects:[project], sites:[] };
  state = act(state,'assignWorkplace',assignment);
  assert.equal(workerWorkplace(state.workers[0]),CLAY_WORKPLACE);
  state = advance(state,100);
  assert.equal(clayJob(state)?.phase,'toBank');
  state = act(state,'digRiverClay');
  state = advance(state,100);
  assert.equal(stockCount(state,'clay'),amount);
  assert.equal(clayJob(state),undefined);

  state.exploration ??= { active:[], reports:{}, discoveries:{}, seedStock:{}, orders:{}, sighting:null, nextSighting:null, seen:[] };
  state.exploration.sighting = { id:'dryRiver', until:state.time + cooldownMs + 1000 };
  state = advance(state,cooldownMs);
  assert.equal(clayJob(state),undefined);
  assert.equal(act(state,'digRiverClay'),state);
  state = reach(state,garden => clayJob(garden)?.phase === 'return');
  assert.equal(stockCount(state,'clay'),amount);
  assert.equal(act(state,'digRiverClay'),state);
  state = roundtrip(state);
  assert.ok(state);
  state = reach(state,garden => stockCount(garden,'clay') === amount * 2);
  assert.ok(state.industry.producedGoods.includes('clay'));
  state = reach(state,garden => stockCount(garden,'clay') === amount * 3);
  assert.equal(workerWorkplace(state.workers[0]),CLAY_WORKPLACE);
});

test('scientist intake has a fixed deadline at a busy stall and reports actual delivery stages', () => {
  const state = established();
  const stall = scientistStall(state);
  state.scientist = {stage:'accepted',bank:{},intake:{},intakeUntil:0};
  stall.customers = [{phase:'queue'}];
  depositScientist(state,'apples',20,stall);
  state.time += 1000;
  depositScientist(state,'apples',30,stall);
  const shipment = {amount:8,item:'apples',to:SCIENTIST_TARGET};
  state.industry.tractors.push({trip:{...shipment,loaded:true},fuelWaitAt:state.time});
  state.workers[0].freight = {...shipment,loaded:false};
  assert.deepEqual(scientistDeliveryStatus(state,'apples'),{receiving:50,traveling:0,pickup:8,fuel:8});
  state.time += 500;
  advanceScientist(state);
  assert.equal(state.scientist.bank.apples,50);
  assert.equal(stall.customers.length,1);
  assert.equal(scientistDeliveryStatus(state,'apples').receiving,0);
});

test('the oldest stall hosts a remote commission and only final payment unlocks research', () => {
  let state = established();
  assert.equal(advance(state,85).scientist,undefined);
  state.trade.coins += 1;
  state = advance(state,85);
  assert.equal(state.scientist.stage,'offered');
  const stall = scientistStall(state);
  assert.ok(stall);
  assert.equal(act(state,'acceptScientist',{stallId:stall.id + 1}),state);
  assert.equal(act(state,'startChallenge',{type:'math',difficulty:1}),state);
  state = act(state,'acceptScientist',{stallId:stall.id});
  state = act(state,'supplyScientist',{key:'apples'});
  assert.equal(state.scientist.bank.apples,250);
  assert.equal(researchUnlocked(state),false);
  let sharedStall = scientistStall(state);
  sharedStall.customers = [{phase:'queue'}];
  depositScientist(state,'berries',120,sharedStall);
  assert.equal(state.scientist.bank.berries,undefined);
  assert.equal(state.scientist.intake.berries,120);
  advanceScientist(state,sharedStall.id);
  assert.equal(state.scientist.bank.berries,120);
  sharedStall.customers = [];
  for (const [key,amount] of Object.entries(SCIENTIST_GOODS)) depositScientist(state,key,amount - (state.scientist.bank[key] ?? 0),sharedStall);
  assert.equal(Object.values(state.scientist.bank).reduce((a,b) => a+b),65_500);
  assert.ok(scientistReady(state));
  assert.equal(act(state,'completeScientist'),state);
  state = roundtrip(state);
  assert.ok(state);
  state.trade.coins = SCIENTIST_PRICE;
  state = act(state,'completeScientist');
  assert.equal(state.trade.coins,0);
  assert.equal(act(state,'completeScientist'),state);
  assert.equal(researchUnlocked(state),true);
});

function solve(state, guess = state.research.challenge.answer) {
  return act(state,'solveChallenge',{guess,serial:state.research.challenge.serial});
}

test('starter projects need their own points, active time and supplies and can be researched without a grid', () => {
  for (const key of ['irrigation','electricity']) {
    let state = withResearch();
    assert.equal(act(state,'startChallenge',{type:'math',difficulty:3}),state);
    state = act(state,'selectResearchProject',{key});
    const { points, time, coins, materials } = researchQuote(key);
    for (const [item,amount] of Object.entries(materials)) adjustStock(state,item,amount);

    for (const type of ['math','logic','quiz']) {
      if (researchCooldown(state)) state = advance(state,researchCooldown(state));
      const started = act(state,'startChallenge',{type,difficulty:3});
      assert.notEqual(started,state);
      state = solve(started);
      assert.equal(act(state,'startChallenge',{type,difficulty:3}),state);
    }
    const other = key === 'electricity' ? 'irrigation' : 'electricity';
    assert.deepEqual(researchProgress(state,key),{points,time});
    assert.deepEqual(researchProgress(state,other),{points:0,time:0});
    assert.equal(state.trade.coins,6_000);
    state.research.progress[key].time--;
    assert.equal(act(state,'buyResearch',{key}),state);
    state = advance(state,1);
    state = act(state,'buyResearch',{key});
    assert.equal(state.trade.coins,6_000-coins);
    assert.deepEqual(state.research.projects,[key]);
    assert.equal(state.research.active,undefined);
    for (const item of Object.keys(materials)) assert.equal(stockCount(state,item),0);
    assert.equal(act(state,'buyResearch',{key}),state);
  }
});

test('project switching keeps earned progress, rejects stale answers and preserves the cooldown on reload', () => {
  let state = act(withResearch(),'selectResearchProject',{key:'electricity'});
  state = act(state,'startChallenge',{type:'math',difficulty:1});
  state = solve(state);
  state = advance(state,RESEARCH_REWARDS.manualCooldownMs);
  state = act(state,'startChallenge',{type:'math',difficulty:1});
  const old = state.research.challenge;
  state = roundtrip(act(state,'selectResearchProject',{key:'irrigation'}));
  assert.equal(researchCooldown(state),RESEARCH_REWARDS.manualCooldownMs);
  assert.equal(researchProgress(state,'electricity').points,1);
  assert.equal(researchProgress(state,'irrigation').points,0);
  state = advance(state,RESEARCH_REWARDS.manualCooldownMs);
  state = act(state,'startChallenge',{type:'math',difficulty:1});
  assert.equal(act(state,'solveChallenge',{guess:old.answer,serial:old.serial}),state);
  for (let i=0; i<RESEARCH_REWARDS.manualAttempts; i++) state = solve(state,'неверно');
  assert.equal(state.research.challenge,null);
  assert.equal(state.research.challengeResult.kind,'failed');
  assert.equal(researchCooldown(state),RESEARCH_REWARDS.manualCooldownMs);
  assert.equal(researchProgress(state,'irrigation').points,0);
});

test('old saves keep researched projects and receive a limited head start on one project', () => {
  let state = withResearch();
  state.research = {rp:400,projects:['electricity'],sites:[],assistantCredit:{irrigation:3}};
  state = roundtrip(state);
  assert.deepEqual(state.research.projects,['electricity']);
  assert.equal(researchProgress(state,'irrigation').points,3);
  state = act(state,'selectResearchProject',{key:'irrigation'});
  assert.equal(researchProgress(state,'irrigation').points,5);
  state = act(state,'selectResearchProject',{key:'metering'});
  assert.equal(researchProgress(state,'metering').points,0);
});

test('hard math generates signed 3×3 determinants and tangent angle problems', () => {
  const values = [8,5,9,7,10,2,3,9,8];
  const determinant = makeResearchChallenge('math',3,() => values.shift());
  assert.deepEqual(determinant.matrix,[[2,-1,3],[1,4,-4],[-3,3,2]]);
  assert.equal(determinant.answer,75);
  const tangent = makeResearchChallenge('logic',3,() => 0);
  assert.match(tangent.formula,/− \(4 \+ √3\)x/);
  assert.equal(tangent.answer,120);
});

test('powered watering uses the expanded radius and widens again when researched', () => {
  const state = withResearch();
  state.research = {rp:0,projects:['electricity','irrigation'],sites:[
    {id:'gen',kind:'generator',x:0,y:0,fuel:'coal',stock:{coal:4},charge:0},
    {id:'pump',kind:'pump',x:30,y:0},
  ]};
  const offsets = [POWER_BALANCE.pumpRadius-5,POWER_BALANCE.pumpRadius+5,POWER_BALANCE.widePumpRadius+5];
  state.trees = offsets.map((x,id) => ({ id,x:x+30,y:0,variety:'wheat',fruit:0,readyAt:null }));
  const watered = [];
  advanceResearch(state,4,null,tree => watered.push(tree.id));
  assert.deepEqual(watered,[0]);
  state.research.projects.push('wideSpray');
  watered.length = 0;
  advanceResearch(state,4,null,tree => watered.push(tree.id));
  assert.deepEqual(watered,[0,1]);
});

test('the retrofit project unlocks batches powered by the grid instead of local fuel', () => {
  let state = withResearch();
  state.research = {projects:['electricity'],sites:[]};
  const projectVisible = state => visibleResearchProjects(state).some(([id]) => id === 'retrofit');
  assert.equal(projectVisible(state),false);
  const shop = {id:'workshop:400',kind:'workshop',number:1,level:3,x:1160,y:1250,recipe:'slices',
    inputs:{apples:12},output:{},improvements:{}};
  state.industry.workshops.push(shop);
  assert.equal(projectVisible(state),false);
  assert.equal(act(state,'retrofitFactory',{id:shop.id}),state);

  state.research.projects.push('factoryEfficiency','irrigation','fieldKitchen','rootPreserves');
  assert.equal(projectVisible(state),true);
  state.research.projects.push('retrofit');
  state = act(state,'retrofitFactory',{id:shop.id});
  assert.equal(state.industry.workshops[0].electric,true);
  state = advance(state,85);
  assert.equal(state.industry.workshops[0].batch ?? null,null);

  state.research.sites.push({id:'research:400',kind:'wheel',x:1200,y:1250});
  state = advance(state,85);
  const starting = state.industry.workshops[0].batch.until;
  assert.equal(state.industry.workshops[0].power,7 / POWER_BALANCE.electricFactoryDemand);
  state = advance(state,1000);
  assert.ok(state.industry.workshops[0].batch.until > starting);
  state = advance(state,8_000);
  assert.equal(state.industry.workshops[0].output.slices,RECIPES.slices.amount);
  assert.equal(state.industry.workshops[0].inputs.fuel ?? 0,0);
});

test('idle generators keep fuel, loaded networks distribute shortages equally, and networks stay independent', () => {
  const state = withResearch();
  state.research = {rp:0,projects:['irrigation','electricity'],sites:[
    {id:'research:1',kind:'generator',x:100,y:100,fuel:'coal',stock:{coal:2},charge:0,wear:0},
    {id:'research:2',kind:'pump',x:120,y:100},
    {id:'research:3',kind:'pump',x:140,y:100},
    {id:'research:4',kind:'pump',x:160,y:100},
    {id:'research:5',kind:'pump',x:180,y:100},
    {id:'research:6',kind:'pump',x:930,y:100},
    {id:'research:7',kind:'pole',x:940,y:120},
  ]};
  const [generator,...sites] = state.research.sites;
  const dry = () => {};
  advanceResearch(state,1,null,dry);
  assert.equal(powerNetworks(state).length,2);
  assert.deepEqual(sites.slice(0,4).map(site => site.power),[.75,.75,.75,.75]);
  assert.equal(sites[4].power,0);
  assert.equal(generator.stock.coal,1);
  assert.equal(generator.residual.coal,21);
  state.research.sites = [generator];
  advanceResearch(state,7,null,dry);
  assert.equal(generator.residual.coal,21);
  assert.equal(generator.wear,1);
  assert.ok(roundtrip(state));
});

test('generator repairs consume materials and fuel switches preserve a partially used load', () => {
  let state = withResearch();
  state.research = {rp:0,projects:['electricity'],sites:[{id:'research:1',kind:'generator',x:100,y:100,fuel:'coal',stock:{},charge:0,wear:280,broken:true,residual:{coal:4}}]};
  assert.equal(act(state,'repairGenerator',{id:'research:1'}),state);
  adjustStock(state,'coal',8);
  state = act(state,'repairGenerator',{id:'research:1'});
  assert.equal(stockCount(state,'coal'),0);
  assert.equal(state.research.sites[0].broken,false);
  state = act(state,'selectFuel',{id:'research:1',key:'fuel'});
  state = act(state,'selectFuel',{id:'research:1',key:'coal'});
  assert.equal(state.research.sites[0].residual.coal,4);
});

test('rerolls cost apples, accumulate across reloads, and clear after recruitment', () => {
  let state = established();
  state = act(state,'previewRecruit');
  const first = state.recruitOffer.id;
  const charge = rerollPrice(state);
  const apples = state.apples;
  state = act(state,'rerollRecruit');
  assert.equal(state.apples,apples-charge);
  assert.notEqual(state.recruitOffer.id,first);
  const next = rerollPrice(state);
  assert.ok(next > charge);
  state = roundtrip(state);
  assert.equal(rerollPrice(state),next);
  state = act(state,'recruit');
  assert.equal(state.recruitRerollSpend,undefined);
  assert.equal(state.workers.length,2);
});

test('a trained worker keeps original stats and their assignment can be restored from a favorite preset', () => {
  let state = withResearch();
  const point = {x:1160,y:1250};
  const worker = state.workers[0];
  const id = worker.id;
  const place = workerWorkplace(worker);
  worker.x = point.x; worker.y = point.y;
  worker.stats.speed = 19;
  state.research = {rp:0,projects:['irrigation','training','advancedCourses'],sites:[{id:'research:1',kind:'trainer',...point}]};
  state = act(state,'favorite',{id});
  state = act(state,'saveCrew',{name:'До тренировок'});
  adjustStock(state,'provisions',40);
  state = act(state,'startTraining',{id,siteId:'research:1',stat:'speed'});
  assert.ok(state.workers[0].train);
  state = advance(state,85);
  state = roundtrip(state);
  state = advance(state,state.workers[0].train.duration + 100);
  assert.equal(state.workers[0].originalStats.speed,19);
  assert.equal(state.workers[0].stats.speed,20);
  assert.equal(state.workers[0].stayAt,'research:1');
  assert.equal(act(state,'startTraining',{id,siteId:'research:1',stat:'speed'}),state);
  state = act(state,'favorite',{id});
  state = act(state,'assignCrew',{name:'До тренировок'});
  assert.equal(state.workers[0].stayAt,undefined);
  assert.equal(workerWorkplace(state.workers[0]),place);
  assert.deepEqual(state.favorites,[id]);
});

test('retirement preserves a reclaim deadline across saves and expired workers leave a recorded name', () => {
  let state = withResearch();
  const { id,name } = state.workers[0];
  const now = Date.now();
  state = act(state,'retireWorker',{id,now});
  assert.equal(state.workers.length,0);
  state = roundtrip(state);
  assert.equal(state.lodge.waiting[0].until,now+RETIRE_WINDOW);
  state = act(state,'retrieveWorker',{id,now:now + RETIRE_WINDOW-1});
  assert.equal(state.workers.length,1);
  state = act(state,'retireWorker',{id,now:now - RETIRE_WINDOW-1000});
  state = roundtrip(state);
  assert.deepEqual(state.lodge.names,[name]);
  assert.equal(act(state,'retrieveWorker',{id,now}),state);
});

test('an operating lab and manual puzzle earn independently during an 80% brownout', () => {
  let state = withResearch();
  state = act(state,'recruit');
  state = act(state,'recruit');
  const generator = {id:'research:1',kind:'generator',x:1150,y:1250,fuel:'coal',stock:{coal:6},charge:0,wear:0};
  const labs = state.workers.map((worker,index) => ({id:`research:${index+2}`,kind:'lab',x:1220 + 40*index,y:1250}));
  state.research = {rp:0,projects:['electricity'],sites:[generator,...labs]};
  labs.forEach((lab,index) => {
    const id = state.workers[index].id;
    state = act(state,'assignWorkplace',{id,place:lab.id});
    Object.assign(state.workers[index],{x:lab.x,y:lab.y});
  });
  state = act(state,'selectResearchProject',{key:'irrigation'});
  state = act(state,'startChallenge',{type:'logic',difficulty:1});
  state = advance(state,15_001);
  assert.deepEqual(state.research.sites.slice(1).map(lab => lab.power),[.8,.8,.8]);
  const earned = researchProgress(state,'irrigation').points;
  assert.ok(earned > 0);
  state = solve(state);
  assert.equal(researchProgress(state,'irrigation').points,earned+1);
});

test('two labs advance points while the project still tracks time and supplies separately', () => {
  let state = act(withResearch(),'recruit');
  const key = 'irrigation';
  const quote = researchQuote(key);
  const generator = {id:'research:1',kind:'generator',x:1150,y:1250,fuel:'coal',stock:{coal:30}};
  const labs = state.workers.map((worker,index) => ({id:`research:${index+2}`,kind:'lab',x:1220 + 40*index,y:1250}));
  state.research = {projects:['electricity'],sites:[generator,...labs]};
  labs.forEach((lab,index) => {
    state = act(state,'assignWorkplace',{id:state.workers[index].id,place:lab.id});
    Object.assign(state.workers[index],{x:lab.x,y:lab.y,perks:[]});
  });
  state = act(state,'selectResearchProject',{key});
  state = advance(state,quote.time - 1000);
  assert.deepEqual(state.research.sites.slice(1).map(lab => lab.power),[1,1]);
  assert.equal(researchRemaining(state,key).time,1000);
  assert.ok(researchProgress(state,key).points > 0);

  state = advance(state,1000);
  assert.equal(researchRemaining(state,key).time,0);
  assert.ok(researchRemaining(state,key).points > 0);
  assert.equal(researchBlocked(state,key),true);

  state.research.progress[key].points = quote.points;
  assert.equal(researchRemaining(state,key).materials,true);
  assert.equal(researchBlocked(state,key),true);
  for (const [item,qty] of Object.entries(quote.materials)) adjustStock(state,item,qty);
  assert.deepEqual(researchRemaining(state,key),{points:0,time:0,coins:false,materials:false});
  assert.equal(researchBlocked(state,key),false);
});

test('offspring are rolled once, reserve housing, and retain valid stats and perks after a reload', () => {
  let state = act(withResearch(),'recruit');
  const site = {id:'research:1',kind:'mating',x:1160,y:1250};
  state.research = {rp:0,projects:['irrigation','training','mating'],sites:[site]};
  for (const worker of state.workers) Object.assign(worker,{x:site.x,y:site.y});
  adjustStock(state,'provisions',10);
  const [first,second] = state.workers.map(worker => worker.id);
  state.workers.forEach(worker => { worker.sex = 'male'; });
  assert.equal(act(state,'startPairing',{siteId:site.id,first,second}),state);
  assert.equal(stockCount(state,'provisions'),10);
  state.workers[1].sex = 'female';
  Object.assign(state.workers[0],{quills:'albino',skin:'albino'});
  Object.assign(state.workers[1],{quills:'aurora',skin:'aurora',quillTips:'starfall'});
  state = act(state,'startPairing',{siteId:site.id,first,second});
  assert.equal(state.pairingJobs.length,1);
  const expected = state.pairingJobs[0].result;
  state = roundtrip(advance(state,85));
  state = advance(state,90_001);
  const child = state.workers.find(worker => ![first,second].includes(worker.id));
  assert.ok(child);
  assert.deepEqual(child.stats,expected.stats);
  assert.deepEqual(workerPerks(child),expected.perks);
  assert.ok(['male','female'].includes(expected.sex));
  assert.equal(child.sex,expected.sex);
  assert.equal(child.quills,expected.quills);
  assert.equal(child.skin,expected.skin);
  assert.equal(child.quillTips,expected.quillTips);
  assert.ok(Object.values(child.stats).every(value => value >= 1 && value <= 20));
  assert.deepEqual(child.parents,state.workers.slice(0,2).map(({id,name,sex}) => ({id,name,sex})));
  state = roundtrip(act(state,'renameWorker',{id:first,name:'Па́па'}));
  assert.equal(state.workers.find(worker => worker.id === child.id).parents[0].name,state.workers[0].name);
});

test('offspring can inherit the coat, face and tip colors from different parents', () => {
  const { workers:[worker] } = withResearch();
  const first = { ...worker, quills:'aurora', skin:'aurora', quillTips:'starfall' };
  const second = { ...worker, quills:'albino', skin:'albino' };
  const children = Array.from({length:48},(_,index) =>
    chooseOffspring({random:Math.imul(index,2654435761) >>> 0},first,second));
  const mixed = children.find(child => child.quills === 'aurora' && child.skin === 'albino' && child.quillTips === 'starfall');
  assert.ok(mixed);
  assert.equal(hedgehogLookLabel(mixed),'Смешанный окрас');
  assert.ok(children.some(child => hedgehogLookLabel(child) === 'Альбинос'));
});

test('a wardrobe preview can apply a named color to a mixed-coat worker after reload', () => {
  let state = withResearch();
  state.research = {projects:['wardrobe'],progress:{},sites:[{id:'research:90',kind:'wardrobe',x:1160,y:1250}]};
  const worker = state.workers[0];
  Object.assign(worker,{quills:'aurora',skin:'albino',quillTips:'starfall'});
  state.random = 2835;
  state = act(state,'previewWardrobe',{id:worker.id,siteId:'research:90'});
  const chosen = state.workers[0].wardrobe.findIndex(look => hedgehogLookLabel(look));
  assert.ok(chosen >= 0);
  const expected = state.workers[0].wardrobe[chosen];
  state = roundtrip(state);
  assert.ok(state);
  state = act(state,'applyWardrobe',{id:worker.id,index:chosen});
  assert.equal(hedgehogLookLabel(state.workers[0]),hedgehogLookLabel(expected));
  assert.equal(state.workers[0].quillTips,undefined);
  assert.equal(state.workers[0].wardrobe,undefined);
});

test('legacy hedgehogs keep a stable sex after migrating, and old bookings still finish', () => {
  let state = act(withResearch(),'recruit');
  const site = {id:'research:1',kind:'mating',x:1160,y:1250};
  state.research = {rp:0,projects:['irrigation','training','mating'],sites:[site]};
  Object.assign(state.workers[0],{x:site.x,y:site.y,sex:'male'});
  Object.assign(state.workers[1],{x:site.x,y:site.y,sex:'female'});
  adjustStock(state,'provisions',10);
  const [first,second] = state.workers.map(worker => worker.id);
  state = advance(act(state,'startPairing',{siteId:site.id,first,second}),85);
  for (const worker of state.workers) delete worker.sex;
  delete state.pairingJobs[0].result.sex;
  const reloaded = roundtrip(state);
  assert.deepEqual(reloaded.workers.map(worker => worker.sex),roundtrip(reloaded).workers.map(worker => worker.sex));
  assert.equal(reloaded.random,state.random);
  assert.equal(advance(reloaded,90_001).workers.length,3);
});

test('a fourth earned Unique can replace an existing perk and is not awarded again', () => {
  let state = withResearch();
  const worker = state.workers[0];
  worker.perks = ['lightning','mountain','star'];
  state.perkRandom = 634785765;
  uniqueWork(state,worker,'researcher');
  assert.deepEqual(worker.pendingPerks,['brightSpark']);
  assert.equal(state.perkReveals.length,1);
  state = act(state,'replacePerk',{id:worker.id,earn:'brightSpark',replace:'mountain'});
  assert.deepEqual(workerPerks(state.workers[0]),['lightning','brightSpark','star']);
  uniqueWork(state,state.workers[0],'researcher');
  assert.equal(state.perkReveals.length,1);
});

test('a loaded commission tractor survives stall removal and returns cargo once when no stall remains', () => {
  let state = established();
  state.trade.coins = 31_000;
  state = advance(state,85);
  const stall = scientistStall(state);
  state = act(state,'acceptScientist',{stallId:stall.id});
  state = act(state,'buildIndustry',{kind:'tractor',point:{x:1500,y:1380}});
  const vehicle = state.industry.tractors[0];
  assert.ok(vehicle);
  state = act(state,'assignWorkplace',{id:state.workers[0].id,place:vehicle.id});
  state.industry.tractors[0].tank = 10;
  const start = stockCount(state,'apples');
  for (let tick = 0; tick < 220 && !state.industry.tractors[0].trip?.loaded; tick++) state = advance(state,100);
  assert.ok(state.industry.tractors[0].trip?.loaded);
  assert.ok(stockCount(state,'apples') < start);
  state = roundtrip(state);
  assert.ok(state?.industry.tractors[0].trip.loaded);
  state = act(state,'removeMarket',{stallId:stall.id});
  for (let tick = 0; tick < 220 && state.industry.tractors[0].trip; tick++) state = advance(state,100);
  assert.equal(stockCount(state,'apples'),start);
  assert.deepEqual(state.scientist.bank,{});
});

test('late infrastructure supports an 18-hedgehog preset and a simulated power cycle at six steps per tick', () => {
  let state = withResearch();
  state.trade.coins = 100_000;
  const locations = [{x:1370,y:1110},{x:1175,y:925}];
  for (const point of locations) state = act(state,'buildIndustry',{kind:'house',point});
  state.apples = 1_000_000;
  for (let index = state.workers.length; index < 18; index++) state = act(state,'recruit');
  assert.equal(state.workers.length,18);
  assert.ok(researchBuildSite(state,'lab',{x:1160,y:1250}));
  state = act(state,'buildResearch',{kind:'lab',point:{x:1160,y:1250}});
  state = act(state,'saveCrew',{name:'Большой сад'});
  state.research.projects.push('electricity');
  state = act(state,'buildResearch',{kind:'generator',point:{x:1200,y:1150}});
  const [lab,generator] = state.research.sites;
  const id = state.workers[0].id;
  state = act(state,'assignWorkplace',{id,place:lab.id});
  Object.assign(state.workers[0],{x:lab.x,y:lab.y});
  adjustStock(state,'coal',12);
  state = act(state,'carryFuel',{id:generator.id});
  state = act(state,'selectResearchProject',{key:'irrigation'});
  for (let cycle = 0; cycle < 45; cycle++) for (let step = 0; step < 6; step++) state = advance(state,85);
  assert.ok(researchProgress(state,'irrigation').points >= 1);
  state = roundtrip(state);
  state = act(state,'assignCrew',{name:'Большой сад'});
  assert.equal(state.workers.length,18);
  assert.equal(workerWorkplace(state.workers[0]),state.orchards[0].id);
});

test('Ровный Ток powers an occupied lab while the generator is broken and protects it after repairs', () => {
  let state = withResearch();
  state = act(state,'recruit');
  const [operator,researcher] = state.workers;
  const generator = {id:'research:201',kind:'generator',x:1150,y:1250,fuel:'coal',stock:{coal:12},charge:0,wear:0,broken:true};
  const lab = {id:'research:202',kind:'lab',x:1220,y:1250};
  state.research = {rp:0,projects:['electricity'],sites:[generator,lab]};
  Object.assign(operator,{x:generator.x,y:generator.y,siteId:generator.id,workRole:'operator',perks:['steadyCurrent']});
  Object.assign(researcher,{x:lab.x,y:lab.y,siteId:lab.id,workRole:'researcher',perks:['glean']});
  adjustStock(state,'coal',8);
  assert.equal(researchActions.selectResearchProject(state,{key:'irrigation'}),true);
  advanceResearch(state,7,null,()=>{});
  assert.equal(generator.broken,true);
  assert.equal(lab.power,1);
  advanceResearch(state,3,null,()=>{});
  assert.equal(generator.broken,false);
  assert.equal(stockCount(state,'coal'),0);
  const before = researchProgress(state,'irrigation').points;
  assert.ok(before > 0 && before < 1);
  generator.wear = 269.9;
  advanceResearch(state,11,null,()=>{});
  assert.ok(researchProgress(state,'irrigation').points > before);
  assert.equal(generator.broken,false);
});
