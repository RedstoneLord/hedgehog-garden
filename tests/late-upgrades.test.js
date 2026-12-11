import assert from 'node:assert/strict';
import {test} from 'node:test';
import {act,newGame,importGame,upgradeStatus} from '../src/game.js';
import {LATE_UPGRADE_BALANCE,UPGRADES,PLOT_RETROFITS} from '../src/config.js';
import {SCIENTIST_GOODS} from '../src/commission.js';
import {tractorFuelSeconds,freightIndex,incomingGoods} from '../src/industry.js';
import {updateLoadingYards} from '../src/plot-retrofits.js';
import {basketLimit,stageFruit,spaceForFruit} from '../src/orchard.js';

function estate(...projects) {
  let state=act({...newGame(42),apples:1000},'unlock');
  state.trade.permit=true;state.industry.unlocked=true;state.trade.coins=100000;
  state.scientist={stage:'complete',bank:{...SCIENTIST_GOODS},intake:{},intakeUntil:0};
  state.research={projects,sites:[],progress:{}};state.xp=10000;
  return state;
}
function unlockParents(state,key) {
  let parent=UPGRADES[key].requires;
  while(parent) {if(!state.upgrades.includes(parent))state.upgrades.push(parent);parent=UPGRADES[parent]?.requires;}
}

test('all ten late upgrades have real prerequisites, gated purchases and portable save IDs',()=>{
  const keys=['canopyCare','irrigationRows','yardExtension','freightBags','efficientEngines','assemblyCalibration',
    'robotEfficientCells','robotCargoRacks','robotChargeCoils','networkLearning'];
  let state=estate(...keys.map(key=>UPGRADES[key].gate));
  for(const key of keys) {
    assert.ok(UPGRADES[key].requires);
    unlockParents(state,key);
    const before=state.xp;
    assert.equal(upgradeStatus(state,key),'ready');
    state=act(state,'upgrade',{id:key});
    assert.equal(state.xp,before-UPGRADES[key].cost);
    assert.equal(upgradeStatus(state,key),'done');
  }
  const saved=importGame(JSON.stringify(state));
  assert.ok(saved);
  assert.ok(keys.every(key=>saved.upgrades.includes(key)));
});

test('canopy care rescales an existing growing tree and future harvest growth',()=>{
  let state=estate('strongRootstock');
  state=act(state,'plant',{point:{x:2211.75,y:1558.625}});
  const tree=state.trees[0];
  tree.fruit=0;tree.readyAt=state.time+10000;
  unlockParents(state,'canopyCare');
  const upgraded=act(state,'upgrade',{id:'canopyCare'});
  assert.equal(upgraded.trees[0].readyAt,upgraded.time+10000*LATE_UPGRADE_BALANCE.canopyTime);
});

test('double rack upgrade provides another staging slot without losing packed harvest',()=>{
  let state=estate('loadingYard');
  state.upgrades.push('reinforcedPallets','yardExtension');
  const orchard=state.orchards[0];orchard.yard=1;
  const limit=basketLimit(orchard);
  for(let i=0;i<3;i++){
    assert.equal(stageFruit(orchard,'red',limit,state.time),limit);
    updateLoadingYards(state,()=>true);
    state.time+=PLOT_RETROFITS.yard.transferMs;
    updateLoadingYards(state,()=>true);
  }
  assert.equal(orchard.readyStaged,3);
  assert.equal(orchard.ready.length,3);
  assert.equal(spaceForFruit(orchard),limit);
  assert.equal(stageFruit(orchard,'red',limit,state.time),limit);
  assert.equal(spaceForFruit(orchard),0);
});

test('calibration increases real crafting speed and efficient engines reduce fuel consumption',()=>{
  let state=estate('factoryEfficiency');
  state=act(state,'buildIndustry',{kind:'workshop',point:{x:1160,y:1250}});
  const id=state.industry.workshops[0].id;
  const regular=act(state,'craft',{id,key:'slices'});
  unlockParents(state,'assemblyCalibration');
  // Compare the same pre-existing upgrades, differing only in calibration.
  const before=act(state,'craft',{id,key:'slices'});
  const upgraded=act(state,'upgrade',{id:'assemblyCalibration'});
  const after=act(upgraded,'craft',{id,key:'slices'});
  assert.ok(regular.industry.workshops[0].batch);
  assert.ok(Math.abs((after.industry.workshops[0].batch.until-after.time)*LATE_UPGRADE_BALANCE.craftSpeed
    -(before.industry.workshops[0].batch.until-before.time))<1e-8);
  const base=tractorFuelSeconds(state);
  unlockParents(state,'efficientEngines');
  const efficient=act(state,'upgrade',{id:'efficientEngines'});
  assert.equal(tractorFuelSeconds(efficient),base/.75);
});

test('indexed freight queries preserve reservations for split cargo and expired contracts',()=>{
  const state=estate();
  state.industry.tractors.push({trip:{source:'house',to:'station-a',item:'apples',amount:12,nextDrop:{to:'station-b',amount:4},loaded:false}});
  state.industry.tractors.push({trip:{source:'house',to:'station-a',item:'apples',amount:3,contract:99,loaded:false}});
  state.workers[0].freight={source:'house',to:'station-a',item:'apples',amount:5,loaded:true,more:[
    {source:'house',to:'station-c',item:'berries',amount:7}
  ]};
  const index=freightIndex(state);
  for(const id of ['station-a','station-b','station-c','other'])for(const item of ['apples','berries']) {
    assert.equal(index.incoming(id,item),incomingGoods(state,id,item));
  }
  assert.equal(index.reserved('house','apples'),15);
  assert.equal(index.reserved('house','berries'),0);
});
