import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { nativeEngine, nativePowerDispatch, nativePowerNetworks, nativeRoadLevel, nativeShipmentIndex } from '../src/native-engine.js';
import { findGardenRoute, findRoute, roadGap } from '../src/routes.js';
import { terrainKind, riverDistance, roadDistance } from '../src/terrain.js';

const native = {skip:typeof WebAssembly === 'undefined'};

test('the embedded C++ engine matches its configuration and needs no host imports',native,()=>{
  assert.ok(nativeEngine,'The native build should be usable with the checked-in configuration');
  assert.ok(nativeEngine.memory.buffer.byteLength>0);
});

test('native terrain and route kernels match the JavaScript fallback for local paths, rivers, and fences',native,()=>{
  const points=[{x:2211.75,y:1558.625},{x:2600.25,y:1353.375},{x:2707,y:1479},
    {x:2630,y:1510},{x:3120,y:1370},{x:3510,y:1470},{x:4000,y:1425},{x:-3001,y:10}];
  const plot={x:2200,y:1500,width:180,height:200};
  const paths=[
    {from:points[0],to:points[1],plots:[]},
    {from:points[4],to:points[5],plots:[]},
    {from:points[5],to:points[6],plots:[]},
    {from:{x:2180,y:1530},to:{x:2225,y:1530},plots:[plot]},
    {from:points[3],to:points[2],plots:[]},
  ];
  const evaluate=(points,paths)=>({
    terrain:points.map(p=>[terrainKind(p),riverDistance(p),roadDistance(p)]),
    routes:paths.map(({from,to,plots})=>plots.length?findGardenRoute(from,to,[],plots):findRoute(from,to)),
  });
  const current=evaluate(points,paths);
  const script=`
    globalThis.WebAssembly=undefined;
    const {terrainKind,riverDistance,roadDistance}=await import(${JSON.stringify(new URL('../src/terrain.js',import.meta.url).href)});
    const {findGardenRoute,findRoute}=await import(${JSON.stringify(new URL('../src/routes.js',import.meta.url).href)});
    console.log(JSON.stringify((${evaluate.toString()})(${JSON.stringify(points)},${JSON.stringify(paths)})));
  `;
  const result=spawnSync(process.execPath,['--input-type=module','-e',script],{encoding:'utf8',timeout:30_000});
  assert.equal(result.status,0,result.stderr);
  const reference=JSON.parse(result.stdout);
  assert.deepEqual(current.terrain,reference.terrain);
  current.routes.forEach((route,i)=>{
    if(!route || !reference.routes[i]) assert.equal(route,reference.routes[i]);
    else {
      assert.ok(Math.abs(route.cost-reference.routes[i].cost)<1e-8);
      assert.deepEqual(route.points,reference.routes[i].points);
    }
  });
});

test('native custom road speed matches the JavaScript distance test',native,()=>{
  const roads=[
    {from:{x:10,y:10},to:{x:100,y:10},level:1},
    {from:{x:25,y:10},to:{x:100,y:100},level:2},
    {from:{x:1,y:1},to:{x:1,y:1},level:2},
  ];
  for(const point of [{x:12,y:20},{x:40,y:14},{x:80,y:70},{x:90,y:500}]) {
    assert.equal(nativeRoadLevel(point,roads,12),roads.reduce((level,road)=>roadGap(road,point)<12?Math.max(level,road.level):level,0));
  }
});

test('native freight index separates pickups, split deliveries and expired contracts',native,()=>{
  const shipments=[
    {trip:{source:'house',to:'shop',item:'apples',amount:10,nextDrop:{to:'stall',amount:3}},loaded:false},
    {trip:{source:'house',to:'shop',item:'apples',amount:2},loaded:true},
    {trip:{source:'house',to:'terminal',item:'apples',amount:5,contract:9},loaded:false},
    {trip:{source:'house',to:'terminal',item:'berries',amount:4,contract:10},loaded:true},
  ];
  const index=nativeShipmentIndex(shipments,trip=>trip.contract!==9);
  assert.equal(index.reserved('house','apples'),15);
  assert.equal(index.reserved('house','berries'),0);
  assert.equal(index.incoming('shop','apples'),9);
  assert.equal(index.incoming('stall','apples'),3);
  assert.equal(index.incoming('terminal','apples'),0);
  assert.equal(index.incoming('terminal','berries'),4);
  assert.equal(index.incoming('missing','apples'),0);
  // Subsequent calls reuse native buffers without altering a previous index.
  nativeShipmentIndex([],()=>true);
  assert.equal(index.incoming('shop','apples'),9);
});

test('native power network preserves breadth-first links and consumer tie-breaking',native,()=>{
  const anchors=[{id:'a',x:0,y:0},{id:'b',x:100,y:0},{id:'c',x:200,y:0},{id:'d',x:400,y:0}];
  const consumers=[{id:'connected',x:30,y:0},{id:'tie',x:300,y:0},{id:'distant',x:1000,y:0}];
  const networks=nativePowerNetworks(anchors,consumers,100,100);
  assert.deepEqual(networks.map(net=>net.nodes.map(site=>site.id)),[['a','b','c'],['d']]);
  assert.deepEqual(networks[0].links,[[anchors[0],anchors[1]],[anchors[1],anchors[2]]]);
  assert.deepEqual(networks.map(net=>net.consumers),[[consumers[0]],[consumers[1]]]);
});

test('native power dispatch sheds interruptible loads and accounts for battery draw/charge',native,()=>{
  const brownout=nativePowerDispatch([{demand:9,interruptible:false},{demand:3,interruptible:true}],[2],
    [{capacity:30,charge:7}],4,2,4,1,true);
  assert.deepEqual(brownout,{supply:6,demand:9,fraction:7/9,suspended:[false,true],spent:[2],charges:[5]});
  const surplus=nativePowerDispatch([{demand:2,interruptible:false}],[10],[{capacity:10,charge:2}],3,2,4,1,false);
  assert.deepEqual(surplus,{supply:13,demand:2,fraction:1,suspended:[false],spent:[3],charges:[10]});
});
