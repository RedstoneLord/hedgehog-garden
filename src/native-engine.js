// The native kernels have no host imports, so the same engine can run in a
// browser, the offline Android WebView, a planner worker or Node.
import encoded, {engineConfiguration} from './native-engine.generated.js';
import {PATH_BALANCE,RIVER_CHANNEL,TRADE_ROADS,WORLD} from './config.js';

const configuration = JSON.stringify({WORLD,roadSpeed:PATH_BALANCE.roadSpeed,pavedSpeed:PATH_BALANCE.pavedSpeed,RIVER_CHANNEL,TRADE_ROADS});

let instance = null;
try {
  if (typeof WebAssembly !== 'undefined' && configuration === engineConfiguration) {
    const bytes = Uint8Array.from(atob(encoded), character => character.charCodeAt(0));
    instance = new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;
  }
} catch {
  // Engines that prohibit WebAssembly (e.g. older WebViews) retain the
  // reference implementation. No game state is stored in native memory.
}
export const nativeEngine = instance;
export const nativePoint = point => Number.isFinite(point?.x) && Number.isFinite(point?.y)
  && Math.abs(point.x) < 1e7 && Math.abs(point.y) < 1e7;

function readRoute(count) {
  if (count < 0) return undefined;
  if (!count) return null;
  const coordinates = new Float64Array(instance.memory.buffer,instance.route_points(),count*2);
  const points = Array.from({length:count},(_,i) => ({x:coordinates[i*2],y:coordinates[i*2+1]}));
  return {points,cost:instance.route_cost()};
}
export function nativeGridRoute(from,to,direct) {
  if (!instance || !nativePoint(from) || !nativePoint(to)) return undefined;
  return readRoute(instance.grid_route(from.x,from.y,to.x,to.y,direct));
}

let packedFences;
export function nativeGardenRoute(nodes,fences) {
  if (!instance || nodes.length > instance.garden_nodes_limit() || fences.length > instance.garden_fences_limit()
    || !nodes.every(nativePoint)) return undefined;
  if (packedFences !== fences) {
    const data = new Float64Array(instance.memory.buffer,instance.garden_fences_buffer(),fences.length*4);
    fences.forEach(({vertical,boundary,low,high},i) => {
      const offset = i*4;
      data[offset] = Number(vertical); data[offset+1] = boundary;
      data[offset+2] = low; data[offset+3] = high;
    });
    packedFences = fences;
  }
  const data = new Float64Array(instance.memory.buffer,instance.garden_nodes_buffer(),nodes.length*2);
  nodes.forEach(({x,y},i) => {data[i*2]=x;data[i*2+1]=y;});
  return readRoute(instance.garden_route(nodes.length,fences.length));
}

export function nativeShipmentIndex(shipments,contractActive) {
  if (!instance || shipments.length > instance.shipment_limit()) return undefined;
  const sites = new Map(), goods = new Map();
  const intern = (map,key) => {
    if (key === undefined || key === null) return -1;
    if (!map.has(key)) map.set(key,map.size);
    return map.get(key);
  };
  const data = new Float64Array(instance.memory.buffer,instance.shipment_buffer(),shipments.length*8);
  for (const [i,{trip,loaded}] of shipments.entries()) {
    const offset=i*8;
    data[offset]=intern(sites,trip.source);
    data[offset+1]=intern(sites,trip.to);
    data[offset+2]=intern(sites,trip.nextDrop?.to);
    data[offset+3]=intern(goods,trip.item);
    data[offset+4]=trip.amount;
    data[offset+5]=trip.nextDrop?.amount ?? 0;
    data[offset+6]=Number(Boolean(loaded));
    data[offset+7]=Number(contractActive(trip));
  }
  if (!goods.size) return {reserved:()=>0,incoming:()=>0};
  if (!instance.index_shipments(shipments.length,sites.size,goods.size)) return undefined;
  const size=sites.size*goods.size;
  // Each index owns its results, even when another call reuses native memory.
  const reserved = new Float64Array(instance.memory.buffer,instance.reservation_buffer(),size).slice();
  const incoming = new Float64Array(instance.memory.buffer,instance.incoming_buffer(),size).slice();
  const lookup = (array,site,good) => array[sites.get(site)*goods.size+goods.get(good)] ?? 0;
  return {reserved:(site,good)=>lookup(reserved,site,good),incoming:(site,good)=>lookup(incoming,site,good)};
}

export function nativePowerNetworks(anchors,consumers,range,coverage) {
  if (!instance || anchors.length > instance.power_limit() || consumers.length > instance.power_limit()
    || !anchors.every(nativePoint) || !consumers.every(nativePoint)
    || new Set(anchors.map(anchor=>anchor.id)).size !== anchors.length) return undefined;
  const pack = (points,pointer) => {
    const data = new Float64Array(instance.memory.buffer,pointer,points.length*2);
    points.forEach(({x,y},i) => {data[i*2]=x;data[i*2+1]=y;});
  };
  pack(anchors,instance.power_anchors_buffer());
  pack(consumers,instance.power_consumers_buffer());
  const count=instance.power_networks(anchors.length,consumers.length,range,coverage);
  if (count<0) return undefined;
  const result = Array.from({length:count},()=>({nodes:[],links:[],consumers:[],supply:0,demand:0,fraction:0}));
  const order = new Int32Array(instance.memory.buffer,instance.power_order_buffer(),anchors.length);
  const parents = new Int32Array(instance.memory.buffer,instance.power_parents_buffer(),anchors.length);
  const components = new Int32Array(instance.memory.buffer,instance.power_components_buffer(),anchors.length);
  for (const index of order) {
    const network=result[components[index]];
    network.nodes.push(anchors[index]);
    if (parents[index]>=0) network.links.push([anchors[parents[index]],anchors[index]]);
  }
  const assignments = new Int32Array(instance.memory.buffer,instance.power_assignments_buffer(),consumers.length);
  consumers.forEach((consumer,index)=>result[assignments[index]]?.consumers.push(consumer));
  return result;
}

let packedRoads;
export function nativeRoadLevel(actor,roads,width) {
  if (!roads.length) return 0;
  if (!instance || !nativePoint(actor) || roads.length>instance.custom_roads_limit()) return undefined;
  if (packedRoads!==roads) {
    if (!roads.every(road=>nativePoint(road.from) && nativePoint(road.to) && [1,2].includes(road.level))) return undefined;
    const data=new Float64Array(instance.memory.buffer,instance.custom_roads_buffer(),roads.length*5);
    roads.forEach(({from,to,level},i)=>{
      const offset=i*5;
      data[offset]=from.x; data[offset+1]=from.y;
      data[offset+2]=to.x; data[offset+3]=to.y; data[offset+4]=level;
    });
    packedRoads=roads;
  }
  return instance.custom_road_level(actor.x,actor.y,roads.length,width);
}

export function nativePowerDispatch(consumers,generators,banks,renewable,seconds,chargeRate,drawRate,protection) {
  if (!instance || [consumers,generators,banks].some(list=>list.length>instance.power_limit())) return undefined;
  const data=new Float64Array(instance.memory.buffer,instance.power_demands_buffer(),consumers.length*3);
  const thermal=new Float64Array(instance.memory.buffer,instance.power_thermal_buffer(),generators.length*2);
  const storage=new Float64Array(instance.memory.buffer,instance.power_banks_buffer(),banks.length*3);
  consumers.forEach(({demand,interruptible},i)=>{data[i*3]=demand;data[i*3+1]=Number(interruptible);});
  generators.forEach((capacity,i)=>thermal[i*2]=capacity);
  banks.forEach(({capacity,charge},i)=>{storage[i*3]=capacity;storage[i*3+1]=charge;});
  if (!instance.dispatch_power(consumers.length,generators.length,banks.length,renewable,seconds,chargeRate,drawRate,Number(protection))) return undefined;
  const [supply,demand,fraction]=new Float64Array(instance.memory.buffer,instance.power_dispatch_result(),3);
  return {supply,demand,fraction,
    suspended:consumers.map((_,i)=>Boolean(data[i*3+2])),
    spent:generators.map((_,i)=>thermal[i*2+1]),
    charges:banks.map((_,i)=>storage[i*3+2] ? storage[i*3+1] : undefined)};
}
