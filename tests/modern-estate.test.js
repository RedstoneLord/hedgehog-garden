import assert from 'node:assert/strict';
import { test } from 'node:test';
import { act, advance, importGame, newGame, plotBounds } from '../src/game.js';
import { CONTRACT_OFFERS, PLOT_RETROFITS } from '../src/config.js';
import { SCIENTIST_GOODS } from '../src/commission.js';
import { advanceContracts, contractSlot } from '../src/contracts.js';
import { adjustStock, deliveryOffers, incomingGoods, loadFreight, stockCount, unloadFreight } from '../src/industry.js';
import { basketLimit, spaceForFruit, stageFruit } from '../src/orchard.js';
import { previewRows, updateLoadingYards } from '../src/plot-retrofits.js';

function estate() {
  let state = act({...newGame(913), apples:1_000_000},'unlock');
  state.trade.permit = true;
  state.trade.coins = 400_000;
  state.industry.unlocked = true;
  return state;
}
function withResearch(state,...projects) {
  state.scientist = {stage:'complete',bank:{...SCIENTIST_GOODS},intake:{},intakeUntil:0};
  state.research = { projects, sites:[], progress:{} };
  return state;
}
function truck(state) {
  return act(state,'buildIndustry',{kind:'truckStop',point:{x:1550,y:1340}});
}

test('a truck contract retains its stock when a departure is missed and pays once when complete', () => {
  let state = truck(estate());
  const id = state.industry.truckStops[0].id;
  state = act(state,'acceptContract',{id,key:'pantry'});
  const accepted = state.trade.coins;
  const manifest = contractSlot(state,state.industry.truckStops[0]);
  state.time = manifest.departAt;
  advanceContracts(state,false);
  assert.equal(manifest.missed,1);
  assert.equal(state.trade.coins,accepted);
  const { needs,coins } = CONTRACT_OFFERS.pantry;
  for (const [item,amount] of Object.entries(needs)) {
    adjustStock(state,item,amount);
    while (stockCount(state,item) >= 1 && (state.contracts.active[id].stock[item] ?? 0) < amount) {
      const current = state;
      state = act(state,'supplyContract',{id,item});
      assert.notEqual(state,current);
    }
    assert.equal(state.contracts.active[id].stock[item],amount);
  }
  state = importGame(JSON.stringify(state));
  state.time = state.contracts.active[id].departAt;
  advanceContracts(state,false);
  advanceContracts(state,false);
  assert.equal(state.trade.coins,accepted+coins);
  assert.equal(state.contracts.completed,1);
  assert.equal(state.contracts.active[id],undefined);
});

test('a load in transit for a cancelled contract is returned and never charged against the replacement order', () => {
  let state = truck(estate());
  const id = state.industry.truckStops[0].id;
  state = act(state,'acceptContract',{id,key:'pantry'});
  const original = state.apples;
  const trip = deliveryOffers(state,35).find(offer => offer.item === 'apples' && offer.to === id);
  assert.ok(trip);
  assert.ok(loadFreight(state,trip));
  assert.equal(state.apples,original-trip.amount);
  state = act(state,'cancelContract',{id});
  state = act(state,'acceptContract',{id,key:'pantry'});
  assert.equal(incomingGoods(state,id,'apples'),0);
  unloadFreight(state,trip);
  assert.equal(state.apples,original);
  assert.deepEqual(state.contracts.active[id].stock,{});
});

test('a dry river reroutes a compatible order and its freight without duplicating cargo', () => {
  let state = withResearch(estate(),'transferNetwork');
  state = act(state,'buildIndustry',{kind:'truckStop',point:{x:3075,y:1375}});
  state = act(state,'buildIndustry',{kind:'riverPort',point:{x:2925,y:1300}});
  const [truck] = state.industry.truckStops;
  const [port] = state.industry.riverPorts;
  state = act(state,'acceptContract',{id:port.id,key:'pantry'});
  state = act(state,'supplyContract',{id:port.id,item:'apples'});
  const manifest = state.contracts.active[port.id];
  const trip = deliveryOffers(state,35).find(offer => offer.item === 'apples' && offer.to === port.id);
  assert.ok(loadFreight(state,trip));
  state.workers[0].freight = {...trip,loaded:true,more:[]};
  state.time = manifest.departAt;
  advanceContracts(state,true);
  assert.equal(state.contracts.active[port.id],undefined);
  assert.equal(state.contracts.active[truck.id].serial,manifest.serial);
  assert.equal(state.workers[0].freight.to,truck.id);
  state = importGame(JSON.stringify(state));
  assert.ok(state);
  const relay = state.contracts.active[truck.id].relay;
  state.time = relay.until;
  advanceContracts(state,true);
  unloadFreight(state,state.workers[0].freight);
  assert.equal(state.contracts.active[truck.id].stock.apples,80+trip.amount);
});

test('rebuilding and swapping fixed rows preserves each plant after saving', () => {
  let state = withResearch(estate(),'plantingRows');
  const orchard = state.orchards[0];
  const plot = plotBounds(state,orchard.id);
  const before = previewRows(state,orchard,plot,0).slots.slice(0,2);
  assert.equal(before.length,2);
  const ids = before.map((slot,index) => {
    const id = state.nextId++;
    state.trees.push({id,...slot,orchardId:orchard.id,variety:'red',fruit:index ? 0 : 6,readyAt:index ? 55_000 : 0});
    return id;
  });
  adjustStock(state,'bushings',80);
  state = act(state,'retrofitPlot',{id:orchard.id,key:'rows',layout:1});
  assert.equal(state.orchards[0].rows,1);
  const targets = state.trees.map(({x,y}) => ({x,y}));
  state = act(state,'swapPlantSlot',{id:orchard.id,treeId:ids[0],point:targets[1]});
  state = importGame(JSON.stringify(state));
  assert.ok(state);
  assert.deepEqual(state.trees.map(({id,x,y,fruit,readyAt}) => ({id,x,y,fruit,readyAt})),[
    {id:ids[0],...targets[1],fruit:6,readyAt:0},
    {id:ids[1],...targets[0],fruit:0,readyAt:55_000},
  ]);
});

test('a powered yard frees the work basket after its transfer delay and stops when the rack is full', () => {
  const state = estate();
  const orchard = state.orchards[0];
  orchard.yard = 1;
  const capacity = basketLimit(orchard);
  assert.equal(stageFruit(orchard,'red',capacity,state.time),capacity);
  // An in-flight transfer from an older save still has the old deadline.
  orchard.yardReadyAt = state.time + 1900;
  updateLoadingYards(state,() => true);
  assert.equal(spaceForFruit(orchard),0);
  assert.equal(orchard.yardReadyAt,state.time + PLOT_RETROFITS.yard.transferMs);
  state.time += 149;
  updateLoadingYards(state,() => true);
  assert.equal(spaceForFruit(orchard),0);
  state.time++;
  updateLoadingYards(state,() => true);
  assert.equal(orchard.yardTransfers,1);
  assert.equal(spaceForFruit(orchard),capacity);
  assert.equal(stageFruit(orchard,'red',capacity,state.time),capacity);
  state.time += PLOT_RETROFITS.yard.transferMs;
  updateLoadingYards(state,() => true);
  assert.equal(spaceForFruit(orchard),0);
  assert.equal(orchard.ready.length,2);
});

test('a connected loading yard draws power and cuts median wait in an otherwise identical orchard', () => {
  let state = withResearch(estate(),'electricity','poweredLoading','loadingYard');
  const {x,y} = state.orchards[0].basket;
  state = act(state,'buildResearch',{kind:'generator',point:{x:x-130,y:y+60}});
  state.research.sites[0].stock.coal = 500;
  state = act(state,'assignRole',{id:state.workers[0].id,role:'haul'});
  state = advance(state,100);
  const medianWait = yard => {
    let copy = structuredClone(state);
    if (yard) copy.orchards[0].yard = 1;
    const waits = [];
    for (let wave = 0; wave < 12; wave++) {
      const start = copy.time;
      const capacity = basketLimit(copy.orchards[0]);
      assert.equal(stageFruit(copy.orchards[0],'red',capacity,start),capacity);
      for (let tick = 0; tick < 500 && !spaceForFruit(copy.orchards[0]); tick++) copy = advance(copy,100);
      waits.push(copy.time-start);
      for (let tick = 0; tick < 500 && copy.apples < state.apples+(wave+1)*capacity; tick++) copy = advance(copy,100);
      assert.equal(copy.apples,state.apples+(wave+1)*capacity);
    }
    return waits.sort((a,b) => a-b)[6];
  };
  assert.ok(medianWait(true) <= medianWait(false)/2);
});

test('the electricity network can be brought back by an autonomous generator repair', () => {
  let state = withResearch(estate(),'electricity','robotics','robotPlanning','robotNetwork');
  state = act(state,'buildResearch',{kind:'dataCenter',point:{x:2915,y:1383}});
  state = act(state,'buildResearch',{kind:'generator',point:{x:2885,y:1473}});
  for (const item of ['copperWire','bushings','terminals','coal']) adjustStock(state,item,100);
  const generator = state.research.sites[1];
  generator.stock.coal = 24;
  state = advance(state,100);
  state = act(state,'buildRobot',{id:state.research.sites[0].id});
  state.research.sites[1].broken = true;
  state.research.sites[1].charge = 0;
  for (let i=0;i<140;i++) state = advance(state,100);
  assert.equal(state.research.sites[1].broken,false);
  assert.equal(state.robotics.online,1);
  assert.ok(state.robotics.logs.some(entry => entry.type === 'worked' && entry.kind === 'repair'));
});
