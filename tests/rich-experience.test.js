import assert from 'node:assert/strict';
import { test } from 'node:test';
import { act, advance, importGame, newGame, hirePrice } from '../src/game.js';
import { advanceExpeditions, expeditionSites, LANDMARKS, sightingInfo } from '../src/expeditions.js';
import { adjustStock, advanceIndustry, buildingPrice, homeStock, RECIPES, resumeOfflineIndustry, roadPlan, roadUpgradePrice, stockCount } from '../src/industry.js';
import { SCIENTIST_GOODS } from '../src/commission.js';
import { PLOT_RETROFITS, RETROFIT_SAMPLES } from '../src/config.js';
import { BERRY_ORCHARD, HOUSE, makeOrchard } from '../src/orchard.js';
import { routeTo } from '../src/routes.js';
import { encodeSave } from '../src/save-format.js';
import { waterByPerk } from '../src/trade.js';

function garden() {
  return act({ ...newGame(42), apples:6000 },'unlock');
}

test('landmark expeditions unlock from production, walk at normal pace and log a timed site visit', () => {
  let state = garden();
  const [worker] = state.workers;
  const send = game => act(game,'sendExpedition',{site:'ruin',ids:[worker.id]});
  assert.equal(expeditionSites(state).find(site => site.id === 'ruin').locked,true);
  assert.equal(send(state),state);
  state.trees.push({id:100,...state.orchards[0].basket,variety:'red',orchardId:state.orchards[0].id,fruit:5,readyAt:0});
  state = act(state,'harvest',{id:100});
  assert.equal(expeditionSites(state).find(site => site.id === 'ruin').locked,false);
  assert.equal(expeditionSites(state).find(site => site.id === 'mill').locked,true);
  const apples = state.apples;
  state = send(state);
  assert.equal(state.apples,apples-LANDMARKS.ruin.provisions.apples);
  state = advance(state,85);
  assert.equal(state.exploration.active[0].phase,'outbound');
  assert.notEqual(state.workers[0].x,worker.x);
  for (let ticks = 0; state.exploration.active[0].phase === 'outbound' && ticks < 200; ticks++) state = advance(state,100);
  assert.equal(state.exploration.active[0].phase,'inside');
  assert.ok(state.time < 20_000);
  const atEntrance = {x:state.workers[0].x,y:state.workers[0].y};
  const timeAtEntrance = state.time;
  state = advance(state,140_000);
  assert.equal(state.exploration.active[0].log.length,5);
  assert.deepEqual({x:state.workers[0].x,y:state.workers[0].y},atEntrance);
  state = importGame(encodeSave(state));
  assert.equal(state.exploration.active[0].until,timeAtEntrance+LANDMARKS.ruin.minutes*60_000);
  assert.equal(state.exploration.active[0].ids[0],worker.id);
  assert.equal(state.jobs.some(job => job.workers.includes(worker.id)),false);
  state.time = state.exploration.active[0].until;
  advanceExpeditions(state,routeTo,()=>.9,undefined,.1);
  assert.equal(state.exploration.active[0].phase,'return');
  assert.equal(state.exploration.active[0].loot.seed,'carrot');
  assert.equal(state.apples,apples-LANDMARKS.ruin.provisions.apples);
  state = importGame(encodeSave(state));
  state.time += 30_000;
  advanceExpeditions(state,routeTo,()=>.9,undefined,30);
  assert.equal(state.workers[0].expeditionId,undefined);
  assert.equal(state.workers[0].workRole,worker.workRole);
  assert.equal(state.exploration.seedStock.carrot,2);
  assert.equal(state.apples,apples-LANDMARKS.ruin.provisions.apples+LANDMARKS.ruin.supplies.apples);
  assert.equal(state.exploration.history.ruin.length,1);
  assert.equal(state.exploration.reports.ruin.log.at(-1).kind,'arrival');
});

test('a failed expedition records dangers, gains no loot and sends its hedgehogs to recover', () => {
  let state = garden();
  state.industry.producedGoods.push('apples');
  state = act(state,'sendExpedition',{site:'ruin',ids:[state.workers[0].id]});
  const spent = state.apples;
  advanceExpeditions(state,routeTo,()=>0,undefined,60);
  state.time = state.exploration.active[0].until;
  advanceExpeditions(state,routeTo,()=>0,undefined,.1);
  state.time += 60_000;
  advanceExpeditions(state,routeTo,()=>0,undefined,60);
  assert.ok(state.workers[0].sleepUntil > state.time);
  assert.equal(state.exploration.reports.ruin.lost,true);
  assert.ok(state.exploration.reports.ruin.log.filter(entry => entry.kind === 'danger').length >= 2);
  assert.equal(state.apples,spent);
});

test('a field expedition saves its objective and its sample discounts one retrofit', () => {
  let state = garden();
  state.trade.permit = state.industry.unlocked = true;
  state.trade.coins = 100_000;
  state.scientist = {stage:'complete',bank:{...SCIENTIST_GOODS},intake:{},intakeUntil:0};
  state.research = {projects:['fieldLab','strongRootstock'],sites:[],progress:{}};
  state = act(state,'buildResearch',{kind:'fieldLab',point:{x:2885,y:1473}});
  const [worker] = state.workers;
  state.industry.producedGoods.push('apples');
  state = act(state,'sendExpedition',{site:'greenhouse',ids:[worker.id],sample:'rootstock'});
  state = importGame(encodeSave(state));
  assert.equal(state.exploration.active[0].sample,'rootstock');
  advanceExpeditions(state,routeTo,()=>.9,undefined,120);
  state.time = state.exploration.active[0].until;
  advanceExpeditions(state,routeTo,()=>.9,undefined,.1);
  state.time += 120_000;
  advanceExpeditions(state,routeTo,()=>.9,undefined,120);
  assert.equal(state.exploration.retrofitSamples.rootstock,true);
  for (const [item,amount] of Object.entries(PLOT_RETROFITS.rootstock.goods)) adjustStock(state,item,amount);
  const coins = state.trade.coins;
  state = act(state,'retrofitPlot',{id:state.orchards[0].id,key:'rootstock'});
  assert.equal(state.trade.coins,coins-PLOT_RETROFITS.rootstock.coins+RETROFIT_SAMPLES.rootstock.discount);
  assert.equal(state.exploration.retrofitSamples.rootstock,undefined);
});

test('live event provides temporary access and an active party and its log survive the event', () => {
  let state = garden();
  state = act(state,'recruit');
  state.trade.berries = 50;
  state.industry.stock.compote = 10;
  const send = game => act(game,'sendExpedition',{site:'monolith',ids:game.workers.map(worker => worker.id)});
  assert.equal(send(state),state);
  state.trade.sales = 15;
  advanceExpeditions(state,routeTo,()=>.5);
  state.exploration.sighting = {id:'monolith',roll:1,until:300,start:0};
  state = send(state);
  assert.equal(expeditionSites(state).find(site => site.id === 'monolith').active,true);
  state.time = 1000;
  advanceExpeditions(state,routeTo,()=>.9,undefined,100);
  assert.equal(state.exploration.active[0].phase,'inside');
  assert.equal(state.exploration.sighting,null);
  state.time = state.exploration.active[0].until;
  advanceExpeditions(state,routeTo,()=>.9,undefined,.1);
  state.time += 100_000;
  advanceExpeditions(state,routeTo,()=>.9,undefined,100);
  assert.equal(expeditionSites(state).find(site => site.id === 'monolith').archived,true);
  assert.equal(importGame(encodeSave(state)).exploration.history.monolith.length,1);
});

test('0.8.0 expedition saves resume the remaining route at normal walking speed', () => {
  const state = garden();
  const [worker] = state.workers;
  const site = LANDMARKS.ruin;
  worker.expeditionId = 99;
  delete state.industry.producedGoods;
  state.exploration = {active:[{id:99,site:'ruin',ids:[worker.id],phase:'outbound',start:0,until:300000,homes:['house'],
    legs:[{points:[{x:worker.x,y:worker.y},{x:site.x,y:site.y}],distances:[0,750]}]}],reports:{},discoveries:{},seedStock:{},orders:{},seen:[]};
  const restored = importGame(encodeSave(state));
  const [trip] = restored.exploration.active;
  assert.equal(trip.legs,undefined);
  assert.equal(trip.routes.length,1);
  assert.ok(restored.industry.producedGoods.includes('apples'));
  advanceExpeditions(restored,routeTo,()=>.9,undefined,30);
  assert.equal(trip.phase,'inside');
});

test('rare sightings use one active slot and a tournament pays its prize once', () => {
  const state = garden();
  state.trade.sales = 15;
  advanceExpeditions(state,routeTo,()=>.5);
  assert.equal(Object.keys(sightingInfo).length,23);
  assert.equal(state.exploration.nextSighting,17.5*60_000);
  state.exploration.sighting = {id:'tournament',roll:3,until:1000};
  state.exploration.nextSighting = 0;
  advanceExpeditions(state,routeTo,()=>0);
  assert.equal(state.exploration.sighting.id,'tournament');
  const won = act(state,'playTournament',{guess:25});
  assert.equal(won.trade.coins,state.trade.coins+125);
  assert.equal(act(won,'playTournament',{guess:25}),won);
});

test('portable saves detect changed payloads, keep legacy support, and reject infeasible stock', () => {
  const state = garden();
  state.workers[0].name = "Д'ёжик";
  const encoded = encodeSave(state);
  assert.deepEqual(importGame(encoded),state);
  assert.deepEqual(importGame(JSON.stringify(state)),state);
  const damaged = JSON.parse(encoded);
  damaged.body = `A${damaged.body.slice(1)}`;
  assert.equal(importGame(JSON.stringify(damaged)),null);
  assert.equal(importGame(JSON.stringify({ ...state,apples:1e13 })),null);
});

test('offline workshops account for a limited batch budget without advancing expedition timers', () => {
  const state = garden();
  state.industry.unlocked = true;
  state.research = { projects:['offlineShop'],sites:[] };
  const shop = {id:'workshop:200',kind:'workshop',level:1,recipe:'slices',inputs:{apples:90},output:{}};
  state.industry.workshops.push(shop);
  Object.assign(state.workers[0],{ siteId:shop.id,workRole:'maker' });
  resumeOfflineIndustry(state,1000,9_000_000);
  assert.equal(shop.output.slices,24);
  assert.equal(shop.inputs.apples,42);
  assert.equal(state.time,0);
});

test('hiring growth tapers after the twenty-fifth hedgehog and workshop prices match their targets', () => {
  const price = count => hirePrice({ workers:Array(count).fill(null) });
  assert.equal(price(24),Math.ceil(150 * 1.16 ** 23));
  assert.ok(price(27) / price(26) < 1.16);
  assert.ok(Math.abs(price(31) / price(30) - 1.12) < .0001);
  const state = newGame(42);
  assert.equal(buildingPrice(state,'workshop'),1500);
  state.industry.workshops = Array(9).fill(null);
  assert.equal(buildingPrice(state,'workshop'),20_000);
  state.industry.workshops = Array(10).fill(null);
  assert.equal(buildingPrice(state,'workshop'),23_482);
  state.industry.workshops = Array(13).fill(null);
  assert.equal(buildingPrice(state,'workshop'),38_000);
  state.industry.workshops = Array(14).fill(null);
  assert.ok(buildingPrice(state,'workshop') < 45_000);
});

function withFinds(...sites) {
  const state = garden();
  state.trade.sales = 15;
  state.trade.coins = 10_000;
  state.industry.unlocked = true;
  advanceExpeditions(state,routeTo,() => .5);
  for (const site of sites) state.exploration.discoveries[site] = true;
  return state;
}

test('warehouse upgrades require their expedition finds and keep an actual root stock with reservations', () => {
  let state = withFinds();
  const warehouse = {id:'warehouse:987',kind:'warehouse',number:1,x:1300,y:1380,stock:{potatoes:200}};
  const id = warehouse.id;
  state.industry.warehouses.push(warehouse);
  state.industry.stock.potatoes = 200;
  assert.equal(act(state,'upgradeWarehouse',{id,key:'rootCellar'}),state);
  Object.assign(state.exploration.discoveries,{ruin:true,cache:true,pass:true});
  for (const key of ['rootCellar','loadingBay','roadsideDepot']) {
    const upgraded = act(state,'upgradeWarehouse',{id,key});
    assert.notEqual(upgraded,state);
    assert.equal(act(upgraded,'upgradeWarehouse',{id,key}),upgraded);
    state = upgraded;
  }
  state = importGame(encodeSave(state));
  assert.ok(state);
  assert.equal(homeStock(state,state.industry.warehouses[0],'potatoes'),200);
  state.industry.stock.potatoes = 306;
  state.industry.reserves.house = 90;
  Object.assign(state.workers[0],HOUSE,{siteId:'freight-network',workRole:'courier'});
  for (let i = 0; i < 220; i++) state = advance(state,100);
  assert.equal(homeStock(state,state.industry.warehouses[0],'potatoes'),216);
  assert.equal(homeStock(state,HOUSE,'potatoes'),90);
  assert.equal(stockCount(state,'potatoes'),306);
});

test('river mill only takes wheat, runs without a maker and stays a mill on reload', () => {
  let state = withFinds('mill');
  const id = 'workshop:987';
  state.industry.workshops.push({id,kind:'workshop',number:1,x:3240,y:2165,level:1,recipe:'slices',automatic:true,
    inputs:{wheat:30,apples:30},output:{}});
  state = act(state,'convertRiverMill',{id});
  assert.equal(state.industry.workshops[0].riverMill,true);
  assert.equal(act(state,'craft',{id,key:'slices'}),state);
  assert.equal(act(state,'upgradeWorkshop',{id}),state);
  state = importGame(encodeSave(state));
  state = advance(state,100);
  assert.equal(state.industry.workshops[0].batch.key,'flour');
  assert.equal(state.industry.workshops[0].batch.workerId,undefined);
  state = advance(state,RECIPES.flour.ms);
  assert.equal(state.industry.workshops[0].output.flour,RECIPES.flour.amount);
});

test('road survey uses the charged price and does not build a partial paving project', () => {
  let state = withFinds();
  const from = {x:1300,y:1300};
  const to = {x:1660,y:1300};
  const draft = roadPlan(state,from,to);
  assert.equal(draft.problem,null);
  state = act(state,'buildRoad',{from,to});
  assert.equal(state.trade.coins,10_000-draft.cost);
  const road = state.industry.roads[0];
  const before = roadUpgradePrice(state,road);
  state.exploration.discoveries.survey = true;
  const after = roadUpgradePrice(state,road);
  assert.ok(after < before);
  state = act(state,'upgradeRoad',{id:road.id});
  assert.equal(state.trade.coins,10_000-draft.cost-after);
  state.trade.coins = 230;
  assert.equal(act(state,'paveRoad',{point:{x:1100,y:1465}}),state);
});

test('rainmaker waters nearby farm plants without changing assignment and observes a dry river', () => {
  const state = withFinds();
  const point = {x:4480,y:800};
  state.trade.berryFarm = {x:4300,y:730,width:350,height:300};
  state.orchards.push(makeOrchard(BERRY_ORCHARD,point));
  Object.assign(state.workers[0],point,{orchardId:BERRY_ORCHARD,workRole:'collect',perks:['rainmaker']});
  state.trees = [
    {id:90,x:4490,y:800,variety:'potato',orchardId:BERRY_ORCHARD,fruit:0,readyAt:null},
    {id:91,x:4710,y:880,variety:'beet',orchardId:BERRY_ORCHARD,fruit:0,readyAt:null},
  ];
  waterByPerk(state);
  assert.ok(state.trees[0].readyAt > state.time);
  assert.equal(state.trees[1].readyAt,null);
  state.exploration.sighting = {id:'dryRiver',until:8000};
  state.time += 6200;
  state.workers[0].x = 4710;
  waterByPerk(state);
  assert.equal(state.trees[1].readyAt,null);
  assert.equal(state.workers[0].workRole,'collect');
  assert.equal(state.workers[0].records.lifetime.watered,1);
  const resumed = advance(state,2500);
  assert.equal(resumed.trees[0].readyAt,state.trees[0].readyAt+1800);
  assert.ok(resumed.trees[1].readyAt > resumed.time);
});

test('shadow follows a saved, bounded trail and an abandoned basket can be claimed only once', () => {
  let state = withFinds();
  const worker = state.workers[0];
  state.exploration.sighting = {id:'shadow',workerId:worker.id,until:20000};
  advanceExpeditions(state,routeTo,() => .5);
  const initial = state.exploration.sighting.x;
  for (let tick = 0; tick < 20; tick++) {
    state.time += 200;
    worker.x += 7;
    advanceExpeditions(state,routeTo,() => .5);
  }
  assert.ok(state.exploration.sighting.x > initial && state.exploration.sighting.x < worker.x);
  assert.ok(state.exploration.sighting.trail.length <= 16);
  assert.ok(importGame(encodeSave(state)));
  state.exploration.sighting = {id:'basket',roll:0,until:state.time+1000};
  const claimed = act(state,'collectStrayBasket');
  assert.equal(claimed.apples,state.apples+18);
  assert.equal(act(claimed,'collectStrayBasket'),claimed);
});

test('tractors can refuel directly from a workshop while honoring its reserve', () => {
  const state = withFinds();
  const id = 'workshop:987';
  state.industry.workshops.push({...HOUSE,id,kind:'workshop',number:1,level:1,recipe:'fuel',automatic:false,inputs:{},output:{fuel:20}});
  state.industry.reserves[id] = 12;
  state.industry.tractors.push({...HOUSE,id:'tractor:988',kind:'tractor',number:1,tank:0,trip:null});
  Object.assign(state.workers[0],HOUSE,{siteId:'tractor:988',workRole:'driver',perks:[]});
  delete state.workers[0].perk;
  advanceIndustry(state,.1,()=>{});
  assert.equal(state.industry.tractors[0].tank,8);
  assert.equal(state.industry.workshops[0].output.fuel,12);
});
