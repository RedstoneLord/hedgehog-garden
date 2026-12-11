import assert from 'node:assert/strict';
import { test } from 'node:test';
import { act, advance, estateModelOnline, estatePlanKey, importGame, newGame, workerWorkplace } from '../src/game.js';
import { ROBOTICS, MINERAL_SUPPLY, LATE_UPGRADE_BALANCE } from '../src/config.js';
import { HOUSE } from '../src/orchard.js';
import { SCIENTIST_GOODS } from '../src/commission.js';
import { planEstate, maximumAssignment } from '../src/estate-planner.js';
import { adjustStock, housingCapacity, incomingGoods, startRobotProduction } from '../src/industry.js';
import { researchAvailable, researchQuote } from '../src/research.js';
import { centerStatus, learnedRoutes, robotGeneration, robotLimit, robotName, robotDrain, robotChargeRate, robotCargoCapacity, robotBasketCapacity, workshopForecast } from '../src/robotics.js';

import { clayBank, CLAY_WORKPLACE } from '../src/trade.js';
import { learningWeight } from '../src/robot-memory.js';
import { estateStock, scoreForecast, createEstateSimulation, estateForecastContext, forecastEstate, researchNeedsWorkers } from '../src/estate-forecast.js';

const riverbank = { x:2915,y:1383 };
const generator = { x:2885,y:1473 };

function advanceUntil(state, predicate, limit = 500) {
  for (let tick = 0; tick < limit && !predicate(state); tick++) state = advance(state,100);
  assert.ok(predicate(state),'Expected garden state was not reached');
  return state;
}

function estate(...technologies) {
  let state = newGame(23);
  state.industry.unlocked = true;
  state.trade.permit = true;
  state.scientist = {stage:'complete',bank:{...SCIENTIST_GOODS},intake:{},intakeUntil:0};
  state.research = {projects:['electricity','robotics',...technologies],sites:[],progress:{}};
  state.trade.coins = 400_000;
  for (const [item,amount] of Object.entries(ROBOTICS.materials)) adjustStock(state,item,amount * 5);
  state = act(state,'buildResearch',{kind:'dataCenter',point:riverbank});
  state = act(state,'buildResearch',{kind:'generator',point:generator});
  state.research.sites[1].stock.coal = 500;
  return advance(state,100);
}

const build = state => act(state,'buildRobot',{id:state.research.sites[0].id});
const saveLoad = state => importGame(JSON.stringify(state));

test('a researched online data center forecasts a better assignment without advancing the live estate', () => {
  let state = estate('robotPlanning');
  assert.equal(researchAvailable(state,'estateModel'),false);
  state.research.projects.push('robotNetwork');
  assert.equal(researchAvailable(state,'estateModel'),true);
  assert.equal(estateModelOnline(state),false);
  assert.throws(() => planEstate(state),/дата-центр/);
  state = act(state,'selectResearchProject',{key:'estateModel'});
  const {points,time,materials} = researchQuote('estateModel');
  state.research.progress.estateModel = {points,time};
  for (const [item,amount] of Object.entries(materials)) adjustStock(state,item,amount);
  state = act(state,'buyResearch',{key:'estateModel'});
  assert.equal(estateModelOnline(state),true);

  state = act({...state,apples:1500},'unlock');
  state = act(state,'recruit');
  state = act(state,'buildIndustry',{kind:'workshop',point:{x:1160,y:1250}});
  const [shop] = state.industry.workshops;
  assert.equal(shop.inputs.apples ?? 0,0);
  const original = structuredClone(state);
  const report = planEstate(state,undefined,0);
  assert.deepEqual(state,original);
  assert.ok(report.compared > 1);
  assert.ok(report.members.some(member => member.place === shop.id && member.role === 'maker'));
  assert.ok(report.members.some(member => member.place === shop.id && member.role === 'porter' || member.role === 'courier'));
  assert.ok(report.forecast.stations[shop.id] > report.baseline.stations[shop.id]);
  assert.ok(report.forecast.changes.slices > 0);
  // The result comes from the fine simulation, not a coarse-screen estimate.
  const exact=forecastEstate(act(state,'applyEstatePlan',report),estateForecastContext(state),360_000,0,100);
  for(const key of ['coins','crafted','harvested','freight','productionWork'])assert.equal(report.forecast[key],exact[key]);

  const changed = structuredClone(state);
  changed.industry.workshops[0].recipe = 'fuel';
  assert.equal(act(changed,'applyEstatePlan',report),changed);
  const offline = structuredClone(state);
  offline.research.sites[0].power = 0;
  assert.equal(act(offline,'applyEstatePlan',report),offline);
  state = act(state,'applyEstatePlan',report);
  for (const member of report.members) {
    const worker = state.workers.find(worker => worker.id === member.id);
    assert.equal(workerWorkplace(worker),member.place);
    assert.equal(worker.workRole,member.role);
  }
});

test('applying an estate plan defers a busy hedgehog until its batch finishes', () => {
  let state = act({...estate('estateModel'),apples:1500},'unlock');
  state = act(state,'buildIndustry',{kind:'workshop',point:{x:1160,y:1250}});
  const [shop] = state.industry.workshops;
  const {id} = state.workers[0];
  shop.inputs.apples = 100;
  state = act(state,'assignWorkplace',{id,place:shop.id});
  state = advanceUntil(state,next => next.industry.workshops[0].batch?.workerId === id);
  const member = {id,place:state.research.sites[1].id,role:'operator'};
  const report = {key:estatePlanKey(state),at:state.time,members:[member]};
  const invalid = {...report,members:[member,member]};
  assert.equal(act(state,'applyEstatePlan',invalid),state);
  state = act(state,'applyEstatePlan',report);
  assert.deepEqual(state.workers[0].pendingAssignment,member);
  assert.equal(state.industry.workshops[0].batch.workerId,id);
  state = advanceUntil(saveLoad(state),next => next.workers[0].workRole === 'operator');
  assert.ok(state.industry.workshops[0].output.slices > 0);
});

test('robots are built at connected, cooled centers without using hedgehog housing', () => {
  let state = estate();
  const housing = housingCapacity(state);
  assert.equal(centerStatus(state,state.research.sites[0]),'online');
  assert.equal(robotLimit(state),ROBOTICS.perCenter);
  state = build(state);
  assert.equal(state.robotics.units.length,1);
  assert.equal(state.workers.length,0);
  assert.equal(housingCapacity(state),housing);
  for (const [item,amount] of Object.entries(ROBOTICS.materials)) assert.equal(state.industry.stock[item],amount * 4);
  state.exploration = {active:[],reports:{},history:{},seen:[],orders:{},sighting:{id:'dryRiver',until:state.time+10_000}};
  assert.equal(build(state),state);
  state = advance(state,100);
  assert.equal(state.robotics.online,0);
  assert.equal(state.robotics.units[0].status,'offline');
});

test('robot reservations prevent duplicate pickups and a loaded basket survives a save', () => {
  let state = build(build(estate()));
  state.orchards[0].ready.push({red:42,gold:0});
  state = advance(state,100);
  assert.equal(state.robotics.units.filter(robot => robot.task?.item === 'basket').length,1);
  state = advanceUntil(state,next => next.robotics.units.some(robot => robot.task?.loaded));
  assert.deepEqual(state.robotics.units.find(robot => robot.task?.loaded).task.baskets,[{red:42,gold:0}]);
  state = saveLoad(state);
  assert.ok(state);
  state = advanceUntil(state,next => next.robotics.totals.deliveries === 1);
  assert.equal(state.apples,42);
  assert.equal(state.robotics.routes['west→house'].samples,1);
  assert.ok(state.robotics.routes['west→house'].ms > 0);
  state.orchards[0].ready.push({red:23,gold:0});
  state = advanceUntil(state,next => next.robotics.totals.deliveries === 2);
  assert.equal(state.apples,65);
  state = saveLoad(state);
  assert.equal(state.robotics.routes['west→house'].samples,2);
  assert.equal(state.robotics.logs.filter(entry => entry.type === 'delivered').length,2);
});

test('red robots supply and operate an empty workshop, recording recipe cadence and in-flight reservations', () => {
  let state = build(estate('robotPlanning'));
  assert.equal(robotGeneration(state),2);
  state = act(state,'buildIndustry',{kind:'workshop',point:{x:1160,y:1250}});
  const shop = state.industry.workshops[0];
  assert.ok(shop);
  adjustStock(state,'apples',200);
  state = advanceUntil(state,next => incomingGoods(next,shop.id,'apples') > 0);
  assert.equal(workshopForecast(state,state.industry.workshops[0]).inputs[0].incoming, incomingGoods(state,shop.id,'apples'));
  state = advanceUntil(state,next => next.robotics.totals.jobs > 1,1200);
  assert.ok(state.robotics.stations[shop.id].samples >= 2);
  assert.ok(workshopForecast(state,state.industry.workshops[0]).sample.cadence > 0);
});

test('robots stop dispatching during a blackout and resume when cooling and power return', () => {
  let state = build(estate('robotPlanning','robotNetwork'));
  state.research.sites[1].broken = true;
  state.research.sites[1].charge = 0;
  state.orchards[0].ready.push({red:17,gold:0});
  state = advance(state,100);
  assert.equal(state.robotics.online,0);
  assert.equal(state.robotics.units[0].task,undefined);
  assert.equal(state.orchards[0].ready.length,1);
  state.research.sites[1].broken = false;
  state = advanceUntil(state,next => next.robotics.totals.deliveries > 0);
  assert.equal(state.apples,17);
});

test('a change to the estate layout invalidates learned travel estimates', () => {
  let state = build(estate());
  state.orchards[0].ready.push({red:42,gold:0});
  state = advanceUntil(state,next => next.robotics.totals.deliveries === 1);
  assert.equal(learnedRoutes(state)[0].usable,true);
  const oldStamp = learnedRoutes(state)[0].stamp;
  state.industry.roads.push({id:state.nextId++,level:2,from:{x:2210,y:1450},to:{x:2330,y:1490}});
  assert.equal(learnedRoutes(state)[0].usable,false);
  state.orchards[0].ready.push({red:42,gold:0});
  state = advanceUntil(state,next => next.robotics.totals.deliveries === 2);
  assert.equal(learnedRoutes(state)[0].usable,true);
  assert.notEqual(learnedRoutes(state)[0].stamp,oldStamp);
  assert.equal(learnedRoutes(state)[0].samples,1);
});

test('robot construction and charging remain separate from animal job assignments', () => {
  let state = build(estate('robotPlanning'));
  const center = state.research.sites[0];
  state = act({...state,apples:150},'unlock');
  assert.equal(state.workers.length,1);
  const baseline = state.workers.map(({id,workRole,orchardId,siteId}) => ({id,workRole,orchardId,siteId}));
  adjustStock(state,'terminals',ROBOTICS.dockParts);
  state = act(state,'expandRobotDock',{id:center.id});
  assert.equal(state.research.sites[0].extraDock,true);
  for (let i=0;i<320;i++) state = advance(state,85);
  assert.deepEqual(state.workers.map(({id,workRole,orchardId,siteId}) => ({id,workRole,orchardId,siteId})),baseline);
});

test('a late robot drives a fueled tractor through a saved contract delivery', () => {
  let state = build(estate('robotPlanning','robotNetwork'));
  state = act(state,'buildIndustry',{kind:'tractor',point:{x:2925,y:1300}});
  state = act(state,'buildIndustry',{kind:'truckStop',point:{x:3075,y:1375}});
  const [tractor] = state.industry.tractors;
  const [truck] = state.industry.truckStops;
  tractor.tank = 160;
  state = act(state,'acceptContract',{id:truck.id,key:'pantry'});
  adjustStock(state,'apples',1000);
  state = advanceUntil(state,next => next.industry.tractors[0].trip?.loaded);
  assert.equal(state.industry.tractors[0].trip.robotId,state.robotics.units[0].id);
  state = saveLoad(state);
  assert.ok(state);
  state = advanceUntil(state,next => next.robotics.logs.some(entry => entry.type === 'worked' && entry.kind === 'drive'));
  assert.equal(state.contracts.active[truck.id].stock.apples,96);
  assert.ok(state.robotics.logs.some(entry => entry.type === 'learned' && entry.robot === state.robotics.units[0].id));
});

test('a late robot assists a factory batch during the assigned maker’s rest', () => {
  let state = build(estate('robotPlanning','robotNetwork'));
  state = act(state,'buildIndustry',{kind:'workshop',point:{x:2925,y:1575}});
  const [site] = state.industry.workshops;
  const [robot] = state.robotics.units;
  site.level = 3;
  site.batch = {key:site.recipe,method:'factory',amount:3,until:state.time+10_000};
  const recruited = act({...state,apples:150},'unlock');
  const [maker] = recruited.workers;
  const [factory] = recruited.industry.workshops;
  Object.assign(maker,{siteId:factory.id,workRole:'maker'});
  assert.equal(startRobotProduction(recruited,factory,'craft',robot.id),false);
  maker.sleepUntil = recruited.time+30_000;
  assert.equal(startRobotProduction(recruited,factory,'craft',robot.id),true);
  assert.equal(factory.batch.until,recruited.time+10_000*ROBOTICS.assistedBatchFactor);
  assert.equal(factory.batch.amount,3);
  assert.equal(maker.siteId,factory.id);
});

test('mathematical robot names remain stable across legacy saves and generations', () => {
  let state=build(build(estate()));
  assert.equal(robotName(state.robotics.units[0]),'Кси');
  assert.equal(robotName(state.robotics.units[1]),'Тета');
  state=saveLoad(state);
  state.research.projects.push('robotPlanning','robotNetwork');
  assert.deepEqual(state.robotics.units.map(robotName),['Кси','Тета']);
  assert.equal(new Set(Array.from({length:100},(_,i)=>robotName({number:i+1}))).size,100);
});

test('late robots collect wild berries once and carry them through a save', () => {
  let state=build(build(estate('robotPlanning','robotNetwork')));
  state.trade.berryKnown=true;
  const patch={id:state.nextId++,x:riverbank.x,y:riverbank.y,fruit:17,readyAt:0};
  state.trade.wild=[patch];
  state=advanceUntil(state,next=>next.robotics.units.some(r=>r.task?.kind==='forage'&&r.task.loaded));
  assert.equal(state.trade.wild[0].fruit,0);
  assert.equal(state.robotics.units.filter(r=>r.task?.kind==='forage').length,1);
  assert.equal(state.trade.berries,0);
  state=saveLoad(state);
  assert.ok(state);
  state=advanceUntil(state,next=>next.trade.berries===17);
  assert.equal(state.robotics.logs.filter(l=>l.kind==='forage'&&l.type==='worked').length,1);
});

test('late robots dig clay, respect the shared cooldown and do not replace an active digger', () => {
  let state=build(build(estate('robotPlanning','robotNetwork','riverClay')));
  const bank=clayBank();
  // Put the robots at the river resource to isolate the collection behavior.
  for(const robot of state.robotics.units)Object.assign(robot,bank);
  state=advanceUntil(state,next=>next.robotics.units.some(r=>r.task?.kind==='digClay'&&r.task.loaded));
  assert.equal(state.robotics.units.filter(r=>r.task?.kind==='digClay').length,1);
  assert.ok(state.trade.clayReadyAt>state.time);
  assert.equal(act(state,'digRiverClay'),state);
  state=saveLoad(state);
  assert.ok(state);
  state=advanceUntil(state,next=>(next.industry.stock.clay??0)>0,1200);
  assert.equal(state.industry.stock.clay,MINERAL_SUPPLY.clay.amount);
  state=act({...state,apples:150},'unlock');
  state=act(state,'assignWorkplace',{id:state.workers[0].id,place:CLAY_WORKPLACE});
  assert.equal(state.workers[0].workRole,'digClay');
  state.trade.clayReadyAt=state.time;
  state=advance(state,100);
  assert.ok(!state.robotics.units.some(r=>r.task?.kind==='digClay'&&!r.task.loaded));
});

test('late robots search for flowers without taking a living scout’s assignment', () => {
  let state=build(estate('robotPlanning','robotNetwork'));
  state=act({...state,apples:150},'unlock');
  const robot=state.robotics.units[0];
  state.flowers=[{id:state.nextId++,x:robot.x,y:robot.y,variant:0}];
  state=advanceUntil(state,next=>next.robotics.logs.some(l=>l.type==='worked'&&l.kind==='scout'));
  assert.equal(state.flowers.length,0);
  assert.ok(state.boostUntil>state.time);
  assert.equal(state.workers[0].workRole,'auto');
});

test('late robots refuel parked tractors using real fuel and shared reservations', () => {
  let state=build(build(estate('robotPlanning','robotNetwork')));
  state=act(state,'buildIndustry',{kind:'tractor',point:{x:2925,y:1300}});
  const id=state.industry.tractors[0].id;
  adjustStock(state,'fuel',20);
  state=advanceUntil(state,next=>next.robotics.units.some(r=>r.task?.to===id&&r.task.loaded));
  assert.equal(state.robotics.units.filter(r=>r.task?.to===id).length,1);
  state=saveLoad(state);
  assert.ok(state);
  state=advanceUntil(state,next=>next.industry.tractors[0].tank>0);
  assert.equal(state.industry.tractors[0].tank+state.industry.stock.fuel,20);
  assert.equal(state.industry.tractors[0].tank,ROBOTICS.tractorFuelTarget);
});

test('a discharged robot returns on emergency reserve, preserves loaded cargo, and recharges after reload', () => {
  let state=build(estate());
  state.orchards[0].ready.push({red:25,gold:0});
  state=advanceUntil(state,next=>next.robotics.units[0].task?.loaded);
  const robot=state.robotics.units[0];
  robot.battery=0;
  const before={x:robot.x,y:robot.y};
  state=advance(state,100);
  assert.equal(state.robotics.units[0].status,'recovering');
  assert.notDeepEqual({x:state.robotics.units[0].x,y:state.robotics.units[0].y},before);
  assert.deepEqual(state.robotics.units[0].task.baskets,[{red:25,gold:0}]);
  state=saveLoad(state);
  assert.ok(state);
  state=advanceUntil(state,next=>next.apples===25,2000);
  assert.equal(state.apples,25);
  assert.ok(state.robotics.units[0].battery>0);
  assert.ok(state.robotics.logs.some(e=>e.type==='recover'&&e.why.includes('аварийном')));
});

test('new robot upgrades change the actual capacity, battery and learning formulas',()=>{
  const state=estate('robotPlanning','robotNetwork','estateModel');
  const base=robotCargoCapacity(state),baskets=robotBasketCapacity(state),rate=robotChargeRate(state),drain=robotDrain(state,ROBOTICS.travelDrain);
  const weight=learningWeight(2,state.upgrades);
  state.upgrades.push('robotEfficientCells','robotCargoRacks','robotChargeCoils','networkLearning');
  assert.equal(robotCargoCapacity(state),base+LATE_UPGRADE_BALANCE.robotCargo);
  assert.equal(robotBasketCapacity(state),baskets+1);
  assert.equal(robotChargeRate(state),rate*1.35);
  assert.equal(robotDrain(state,ROBOTICS.travelDrain),drain*.8);
  assert.equal(learningWeight(2,state.upgrades),weight*1.25);
});

test('assignment matching finds the global best combination instead of a greedy worker choice',()=>{
  assert.deepEqual(maximumAssignment([[10,9,0],[9,1,0]]),[1,0]);
  assert.deepEqual(maximumAssignment([[1,5,3],[9,2,8],[6,7,10]]),[1,0,2]);
});

test('forecast stock accounts for split freight, full baskets and fuel without double-counting',()=>{
  const state=estate('robotPlanning');
  state.apples=10;
  state.orchards[0].ready=[{red:2,gold:3}];
  state.industry.tractors.push({tank:4,trip:{loaded:true,item:'apples',amount:5,nextDrop:{amount:2}}});
  const stock=estateStock(state);
  assert.equal(stock.apples,23);
  assert.equal(stock.fuel,4);
});

test('observed route duration can change actual autonomous dispatch decisions',()=>{
  let state=build(estate());
  state=act({...state,apples:1000},'unlock');
  state=act(state,'shopUpgrade',{id:'secondPlot'});
  state.workers[0].stayAt={x:HOUSE.x,y:HOUSE.y};
  state.orchards[1].ready.push({red:42});
  state=advanceUntil(state,next=>next.robotics.totals.deliveries===1);
  assert.ok(state.robotics.routes['east→house'].samples>0);
  state.orchards.forEach(o=>o.ready.push({red:10}));
  const robot=state.robotics.units[0];
  Object.assign(robot,HOUSE,{battery:100,planAt:0});
  delete robot.refuel;delete robot.charge;delete robot.task;
  const learned=structuredClone(state);
  learned.robotics.routes['east→house'].ms=200000;
  const unlearned=structuredClone(state);
  unlearned.robotics.routes={};
  assert.equal(advance(unlearned,100).robotics.units[0].task.source,'east');
  assert.equal(advance(learned,100).robotics.units[0].task.source,'west');
});

test('a discharged robot waits safely during power failure and resumes recovery',()=>{
  let state=build(estate());
  const robot=state.robotics.units[0];
  robot.x+=100;robot.battery=0;robot.refuel=true;
  const before={x:robot.x,y:robot.y};
  state.research.sites[1].broken=true;
  state.research.sites[1].charge=0;
  state=advance(state,100);
  assert.equal(state.robotics.units[0].status,'offline');
  assert.deepEqual({x:state.robotics.units[0].x,y:state.robotics.units[0].y},before);
  state.research.sites[1].broken=false;
  state=advanceUntil(state,next=>next.robotics.units[0].battery>=ROBOTICS.fullEnough);
  assert.ok(state.robotics.units[0].battery>=ROBOTICS.fullEnough);
});

test('a flat battery releases a stalled factory without consuming its committed batch twice',()=>{
  let state=build(estate('robotPlanning','robotNetwork'));
  state=act(state,'buildIndustry',{kind:'workshop',point:{x:2925,y:1575}});
  const site=state.industry.workshops[0],robot=state.robotics.units[0];
  site.level=3;
  site.electric=true;
  site.batch={key:site.recipe,method:'factory',amount:3,until:state.time+10000,robotId:robot.id};
  robot.task={kind:'craft',to:site.id,working:true,amount:3,from:{x:site.x,y:site.y},toPoint:{x:site.x,y:site.y}};
  robot.battery=0;
  state=advance(state,100);
  assert.equal(state.robotics.units[0].task,undefined);
  assert.equal(state.robotics.units[0].refuel,true);
  assert.equal(state.industry.workshops[0].batch.amount,3);
  assert.equal(state.industry.workshops[0].batch.robotId,undefined);
});

test('forecast checkpoints continue the exact simulated scenario without replaying the prefix',()=>{
  let state=build(estate('robotPlanning','robotNetwork','estateModel'));
  state=act({...state,apples:1000},'unlock');
  state=act(state,'plant',{point:{x:2211.75,y:1558.625}});
  const save=structuredClone(state),context=estateForecastContext(state);
  const simulation=createEstateSimulation(state,context,0);
  const short=simulation.run(12_000);
  const longer=simulation.run(48_000);
  assert.deepEqual(longer,forecastEstate(state,context,48_000,0));
  assert.deepEqual(short,forecastEstate(state,context,12_000,0));
  assert.deepEqual(state,save);
});

test('finished research is not treated as productive work by the planner',()=>{
  const state=estate('robotPlanning','robotNetwork','estateModel');
  state.research.active='orchardCare';
  assert.equal(researchNeedsWorkers(state),true);
  state.research.progress.orchardCare={points:researchQuote('orchardCare').points,time:0};
  assert.equal(researchNeedsWorkers(state),false);
});

test('planner objectives distinguish production from income and score the unchanged plan at 100',()=>{
  const base={coins:1000,sales:10,crafted:100,harvested:100,mined:10,work:.6,productionWork:.5,reserve:.9,points:0,freight:80,stockGrowth:0};
  const production={...base,coins:950,crafted:160,productionWork:.6};
  const income={...base,coins:1400,crafted:100};
  assert.equal(scoreForecast(base,base),100);
  assert.ok(scoreForecast(production,base,'production')>scoreForecast(income,base,'production'));
  assert.ok(scoreForecast(income,base,'income')>scoreForecast(production,base,'income'));
});
