import assert from 'node:assert/strict';
import { test } from 'node:test';
import { act, advance, importGame, newGame, hirePrice } from '../src/game.js';
import { advanceExpeditions, expeditionSites, LANDMARKS, sightingInfo } from '../src/expeditions.js';
import { buildingPrice, resumeOfflineIndustry } from '../src/industry.js';
import { routeTo } from '../src/routes.js';
import { encodeSave } from '../src/save-format.js';

function garden() {
  return act({ ...newGame(42), apples:6000 },'unlock');
}

test('landmark expeditions unlock at 15 sales, pause regular work, and preserve their party on reload', () => {
  let state = garden();
  const [worker] = state.workers;
  state.trade.sales = 14;
  assert.equal(expeditionSites(state).length,0);
  assert.equal(act(state,'sendExpedition',{site:'ruin',ids:[worker.id]}),state);
  state.trade.sales = 15;
  assert.equal(expeditionSites(state).length,5);
  const apples = state.apples;
  state = act(state,'sendExpedition',{site:'ruin',ids:[worker.id]});
  assert.equal(state.apples,apples-LANDMARKS.ruin.provisions.apples);
  assert.equal(act(state,'sendExpedition',{site:'mill',ids:[worker.id]}),state);
  state = advance(state,85);
  assert.equal(state.exploration.active[0].phase,'outbound');
  state = importGame(encodeSave(state));
  assert.equal(state.exploration.active[0].ids[0],worker.id);
  assert.equal(state.jobs.some(job => job.workers.includes(worker.id)),false);
  state.time = state.exploration.active[0].until;
  advanceExpeditions(state,routeTo,()=>.9);
  assert.equal(state.exploration.active[0].phase,'return');
  state.time = state.exploration.active[0].until;
  advanceExpeditions(state,routeTo,()=>.9);
  assert.equal(state.workers[0].expeditionId,undefined);
  assert.equal(state.workers[0].workRole,worker.workRole);
  assert.equal(state.exploration.seedStock.carrot,2);
  assert.equal(state.apples,apples-LANDMARKS.ruin.provisions.apples+LANDMARKS.ruin.supplies.apples);
});

test('a failed expedition keeps its supply cost and sends its hedgehogs to recover', () => {
  let state = garden();
  state.trade.sales = 15;
  state = act(state,'sendExpedition',{site:'ruin',ids:[state.workers[0].id]});
  const spent = state.apples;
  advanceExpeditions(state,routeTo,()=>0);
  state.time = state.exploration.active[0].until;
  advanceExpeditions(state,routeTo,()=>0);
  state.time = state.exploration.active[0].until;
  advanceExpeditions(state,routeTo,()=>0);
  assert.ok(state.workers[0].sleepUntil > state.time);
  assert.equal(state.exploration.reports.ruin.lost,true);
  assert.equal(state.apples,spent);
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
  state.industry.workshops = Array(4).fill(null);
  assert.ok(Math.abs(buildingPrice(state,'workshop') - 12_500) < 100);
});
