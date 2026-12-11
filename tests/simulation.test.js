import assert from 'node:assert/strict';
import { test } from 'node:test';
import { act, advance, advanceMutable, newGame } from '../src/game.js';
import { captureMotion, restoreMotion } from '../src/simulation-motion.js';
import { createSimulationRunner } from '../src/simulation-runner.js';
import { historyCursor, restoreHistories, simulationSnapshot } from '../src/simulation-snapshot.js';
import { followRoute, renderPath } from '../src/routes.js';
import { recordWork } from '../src/worker-records.js';

const clock=1733500000000;
function garden() {
  let state=act({...newGame(123),apples:1000},'unlock');
  state=act(state,'plant',{point:{x:2211.75,y:1558.625}});
  state=act(state,'recruit');
  return state;
}

// Real worker messages are cloned in both directions. Simulate that boundary
// while keeping control over delivery order and error events.
function fakeWorker() {
  let owned;
  const worker={
    messages:[],terminated:false,
    postMessage(message) {this.messages.push(structuredClone(message));},
    terminate() {this.terminated=true;},
    reply() {
      const request=this.messages.shift();
      if (request.game) owned=request.game;
      const cursor=historyCursor(owned);
      for (let i=0;i<request.steps;i++) advanceMutable(owned,request.elapsed,request.now);
      const snapshot=simulationSnapshot(owned,cursor);
      this.onmessage({data:structuredClone({id:request.id,...snapshot,motion:captureMotion(owned)})});
    },
  };
  return worker;
}

test('mutable ticks and immutable public ticks produce identical state over many harvest cycles', () => {
  let ordinary=garden(), owned=structuredClone(ordinary);
  for(let i=0;i<400;i++) {
    ordinary=advance(ordinary,85,clock+i*85);
    assert.equal(advanceMutable(owned,85,clock+i*85),owned);
    assert.deepEqual(owned,ordinary);
  }
});

test('worker history snapshots preserve totals, changed buckets, trimmed buckets and animation paths', () => {
  const state=garden(), worker=state.workers[0];
  recordWork(state,worker,'picked',2);
  state.time=15_000;
  recordWork(state,worker,'picked',3);
  state.time=3_600_000;
  recordWork(state,worker,'picked',4);
  const previous=structuredClone(state),cursor=historyCursor(state);
  recordWork(state,worker,'picked',5); // update the previous last bucket
  state.time+=15_000;
  recordWork(state,worker,'picked',6); // expire one earlier bucket
  followRoute(worker,{points:[{x:worker.x+2,y:worker.y}],index:0},100,.1);
  const snapshot=structuredClone(simulationSnapshot(state,cursor));
  assert.equal(snapshot.game.workers[0].records,undefined);
  assert.deepEqual(snapshot.histories[0].suffix.map(bucket=>bucket.values.picked),[9,6]);
  restoreHistories(snapshot.game,snapshot.histories,previous);
  restoreMotion(snapshot.game,structuredClone(captureMotion(state)));
  assert.deepEqual(snapshot.game,state);
  assert.deepEqual(renderPath(snapshot.game.workers[0]),renderPath(worker));
  assert.notEqual(snapshot.game.workers[0].records,worker.records);
  assert.deepEqual(previous.workers[0].records.recent.map(bucket=>bucket.values.picked),[2,3,4]);
});

test('future-dated or out-of-order legacy record buckets use full history snapshots', () => {
  const state=garden(), worker=state.workers[0];
  state.time=30_000;
  recordWork(state,worker,'watered',1);
  state.time=0; // legacy history may not be ordered with the current clock
  const previous=structuredClone(state), cursor=historyCursor(state);
  recordWork(state,worker,'watered',2);
  const {game,histories}=structuredClone(simulationSnapshot(state,cursor));
  restoreHistories(game,histories,previous);
  assert.deepEqual(game,state);
});

test('worker runner reuses owned state but resynchronizes after an accepted player action', () => {
  const worker=fakeWorker(),runner=createSimulationRunner(()=>worker);
  try {
    let state=garden();
    const initial=structuredClone(state);
    const first=advance(initial,85,clock);
    assert.ok(runner.step(state,85,1,next=>{state=next;},clock));
    assert.ok(runner.busy);
    assert.equal(runner.step(state,85,1,()=>{},clock),false);
    worker.reply();
    assert.deepEqual(state,first);
    assert.ok(!runner.busy);

    // With no intervening action the worker already owns this state.
    runner.step(state,85,1,next=>{state=next;},clock);
    assert.equal(worker.messages[0].game,undefined);
    worker.reply();
    assert.deepEqual(state,advance(first,85,clock));

    // Mimic the UI discarding an in-flight reply after the user renames a worker.
    const beforeAction=state;
    runner.step(state,85,1,next=>{if(state===beforeAction)state=next;},clock);
    state=act(state,'renameWorker',{id:state.workers[0].id,name:'Тест'});
    worker.reply();
    assert.equal(state.workers[0].name,'Тест');
    const expected=advance(state,85,clock);
    runner.step(state,85,1,next=>{state=next;},clock);
    assert.ok(worker.messages[0].game);
    worker.reply();
    assert.deepEqual(state,expected);
  } finally {runner.dispose();}
  assert.ok(worker.terminated);
});

test('worker errors and unresponsive workers fall back exactly once', async () => {
  for (const mode of ['error','timeout','unsupported']) {
    const worker=fakeWorker();
    const runner=createSimulationRunner(()=>{
      if(mode==='unsupported')throw Error('Workers not available');
      return worker;
    },1);
    try {
      const state=garden();
      let completed=0;
      const result=await new Promise(resolve=>{
        runner.step(state,85,2,next=>{completed++;resolve(next);},clock);
        if(mode==='error')worker.onerror();
      });
      assert.deepEqual(result,advance(advance(state,85,clock),85,clock));
      assert.equal(completed,1);
      assert.ok(!runner.busy);
      if(mode!=='unsupported') {
        // A reply that arrives after fallback must not commit a second time.
        worker.reply();
        assert.ok(worker.terminated);
      }
      assert.equal(completed,1);
    } finally {runner.dispose();}
  }
});

test('disposing the runner rejects an already in-flight response', () => {
  const worker=fakeWorker(),runner=createSimulationRunner(()=>worker);
  runner.step(garden(),85,1,()=>assert.fail('disposed worker committed a tick'),clock);
  runner.dispose();
  worker.reply();
  assert.equal(runner.step(garden(),85,1,()=>{},clock),false);
});
