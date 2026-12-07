import assert from 'node:assert/strict';
import { test } from 'node:test';
import { act, advance, importGame, newGame } from '../src/game.js';
import { ROBOTICS } from '../src/config.js';
import { SCIENTIST_GOODS } from '../src/commission.js';
import { adjustStock, housingCapacity, incomingGoods, startRobotProduction } from '../src/industry.js';
import { centerStatus, learnedRoutes, robotGeneration, robotLimit, workshopForecast } from '../src/robotics.js';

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
