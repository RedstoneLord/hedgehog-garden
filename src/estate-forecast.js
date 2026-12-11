import { CONTRACT_OFFERS, ESTATE_MODEL, GOODS, RECIPES, VARIETIES } from './config.js';
import { advanceMutable } from './game.js';
import { mineOutput, workshopInputs, stationCapacity } from './industry.js';
import { researchSites, researchQuote } from './research.js';
import { centerStatus, robotCenters } from './robotics.js';
import { riverDry } from './expeditions.js';
import { canServe, frontCustomer } from './trade.js';
import { fruitValue, spaceForFruit, isFieldCrop } from './orchard.js';
import { beginForecast } from './forecast-telemetry.js';

export const researchNeedsWorkers=state=>Boolean(state.research?.active
  && (state.research.progress?.[state.research.active]?.points??0)<researchQuote(state.research.active).points);

export function estateStock(state) {
  // Root stock already includes all houses and warehouses. Count each other
  // stock owner and each physical cargo exactly once, including split loads.
  const total = { ...state.industry.stock, apples:state.apples, berries:state.trade.berries };
  const add = (item,quantity) => {
    if (Object.hasOwn(GOODS,item) && quantity > 0) total[item] = (total[item] ?? 0) + quantity;
  };
  const addStore = store => {
    for (const [item,quantity] of Object.entries(store ?? {})) add(item,quantity);
  };
  const addBasket = basket => {
    if (!basket) return;
    add('apples',fruitValue(basket));
    add('berries',basket.berry);
    add('wheat',basket.wheat);
    for (const [variety,amount] of Object.entries(basket)) if (VARIETIES[variety]?.good) add(VARIETIES[variety].good,amount);
  };
  const addCargo = cargo => {
    if (!cargo) return;
    if (cargo.baskets) cargo.baskets.forEach(addBasket);
    else add(cargo.item ?? cargo.key,cargo.amount);
    for (const part of cargo.more ?? []) addCargo(part);
  };
  for (const orchard of state.orchards) {
    addBasket(orchard.fill);
    orchard.ready.forEach(addBasket);
  }
  for (const job of state.jobs) {
    if (job.kind==='pick' && job.load>0) {
      const extras=job.extraCargo ?? {};
      // Only count known crop quantities; primary load includes all extras.
      let remainder=job.load;
      for (const [variety,amount] of Object.entries(extras)) {
        if (!VARIETIES[variety] || !(amount>0)) continue;
        addBasket({[variety]:amount});
        remainder-=amount;
      }
      if (remainder>0 && VARIETIES[job.variety]) addBasket({[job.variety]:remainder});
    } else if (['manual','delivery'].includes(job.kind)) addBasket(job.cargo);
    else if (job.kind==='restock') addCargo(job.cargo);
    else if (job.phase==='return' && job.kind==='forage') add('berries',job.amount);
    else if (job.phase==='return' && job.kind==='digClay') add('clay',job.amount);
  }
  for (const shop of state.industry.workshops) {addStore(shop.inputs);addStore(shop.output);}
  for (const mine of state.industry.mines) addStore(mineOutput(mine));
  for (const stall of state.trade.stalls) addStore(stall.stock);
  for (const site of researchSites(state)) addStore(site.stock);
  for (const contract of Object.values(state.contracts?.active ?? {})) {addStore(contract.stock);addStore(contract.relay?.stock);}
  for (const worker of state.workers) {
    addCargo(worker.industryCargo);
    if (worker.freight?.loaded) addCargo(worker.freight);
    if (worker.powerCargo) add(worker.powerCargo.key,worker.powerCargo.amount);
    add('fuel',worker.fuelCan);
  }
  for (const tractor of state.industry.tractors) {
    if (tractor.trip?.loaded) addCargo(tractor.trip);
    add('fuel',tractor.tank);
  }
  for (const robot of state.robotics?.units ?? []) if (robot.task?.loaded) addCargo(robot.task);
  return total;
}

export function estateForecastContext(state) {
  const reserve = {};
  const require = (item,quantity) => { reserve[item] = (reserve[item] ?? 0) + quantity; };
  for (const shop of state.industry.workshops) if (shop.automatic !== false && !state.industry.paused[shop.id] && RECIPES[shop.recipe]) {
    for (const [item,quantity] of Object.entries(workshopInputs(shop))) require(item,quantity * ESTATE_MODEL.reserveBatches);
  }
  for (const site of researchSites(state)) if (site.kind === 'generator') require(site.fuel,ESTATE_MODEL.reserveBatches * 8);
  for (const tractor of state.industry.tractors) if (!state.industry.paused[tractor.id]) require('fuel',12);
  for (const contract of Object.values(state.contracts?.active ?? {})) {
    for (const [item,quantity] of Object.entries(CONTRACT_OFFERS[contract.offer]?.needs ?? {})) require(item,quantity);
  }
  return {
    reserve,initialStock:estateStock(state),coins:state.trade.coins,sales:state.trade.sales,workers:state.workers.length,
    deliveries:state.industry.deliveries,project:state.research?.active,
    points:state.research?.progress?.[state.research?.active]?.points??0,
    workerRecords:Object.fromEntries(state.workers.map(w=>[w.id,{...(w.records?.lifetime??{})}])),
  };
}

function observeStations(state, stations, plots) {
  const count = (id,active,missing,blocked=false) => {
    const station = stations[id] ??= { working:0, observed:0, missing:{}, blocked:0 };
    station.observed++;
    station.working += Number(Boolean(active));
    station.blocked += Number(Boolean(blocked));
    if (!active && missing) station.missing[missing] = (station.missing[missing] ?? 0) + 1;
  };
  for (const shop of state.industry.workshops) if (shop.automatic !== false && !state.industry.paused[shop.id] && RECIPES[shop.recipe]) {
    const working = shop.batch && (!shop.electric || shop.batch.method !== 'factory' || shop.power > 0);
    const missing = !working && Object.entries(workshopInputs(shop)).find(([item,quantity]) => (shop.inputs[item] ?? 0) < quantity)?.[0];
    count(shop.id,working,missing,Object.values(shop.output).reduce((a,b)=>a+b,0)>=stationCapacity(shop,state)*.8);
  }
  for (const mine of state.industry.mines) if (!state.industry.paused[mine.id]) count(mine.id,mine.mineAt,undefined,mine.coal>=stationCapacity(mine,state)*.8);
  for (const tractor of state.industry.tractors) if (!state.industry.paused[tractor.id]) count(tractor.id,tractor.trip,tractor.tank<=0?'fuel':undefined);
  for (const site of researchSites(state)) {
    if (site.kind === 'generator') count(site.id,!site.broken && ((site.stock?.[site.fuel] ?? 0) > 0 || site.charge > 0),site.stock?.[site.fuel]>0?undefined:site.fuel);
    if (site.kind === 'pump') count(site.id,site.power > 0 && !riverDry(state));
    if (['lab','fieldLab'].includes(site.kind) && researchNeedsWorkers(state)) count(site.id,site.power > 0 && (state.workers.some(w=>w.siteId===site.id && w.workRole==='researcher' && w.sleepUntil===null) || state.robotics?.units.some(r=>r.task?.kind==='research' && r.task.to===site.id && r.task.working)));
  }
  for (const site of robotCenters(state)) count(site.id,centerStatus(state,site) === 'online');
  for (const stall of state.trade.stalls) if (stall.open) {
    const customer = frontCustomer(stall);
    if (customer) count(`stall:${stall.id}`,canServe(stall,customer.order),Object.entries(customer.order).find(([key,amount])=>Object.hasOwn(GOODS,key)&&amount>(stall.stock[key]??0))?.[0]);
  }
  const crops=new Map();
  for (const tree of state.trees) {
    const row=crops.get(tree.orchardId)??{count:0,ripe:0,dry:0};
    row.count++;row.ripe+=Number(tree.fruit>0);row.dry+=Number(isFieldCrop(tree.variety)&&!tree.fruit&&tree.readyAt===null);
    crops.set(tree.orchardId,row);
  }
  for (const orchard of state.orchards) {
    const row=plots[orchard.id]??={samples:0,ripe:0,dry:0,blocked:0};
    const crop=crops.get(orchard.id);if(!crop)continue;
    row.samples++;row.ripe+=crop.ripe/crop.count;row.dry+=crop.dry/crop.count;
    row.blocked+=Number(spaceForFruit(orchard)<=0);
  }
}

export function createEstateSimulation(state, context, now, step=ESTATE_MODEL.stepMs) {
  const forecast=structuredClone(state);
  const telemetry=beginForecast(forecast);
  // Old history and cosmetic telemetry do not affect decisions. Keep totals
  // and today's newest bucket for perk/meal logic, not thousands of old buckets.
  for (const w of forecast.workers) if(w.records?.recent) w.records.recent=w.records.recent.slice(-1);
  let samples=0, coverage=0,elapsed=0;
  const stations={}, shortages={}, plots={};
  const reserveItems=Object.entries(context.reserve);
  function run(horizon) {
  if(horizon<elapsed)throw new Error('Forecast cannot go backwards');
  for (;elapsed<horizon;) {
    const dt=Math.min(step,horizon-elapsed);elapsed+=dt;
    advanceMutable(forecast,dt,now+elapsed);
    if (elapsed%ESTATE_MODEL.sampleMs && elapsed!==horizon) continue;
    samples++;
    const stock=estateStock(forecast);
    for (const [item,minimum] of reserveItems) {
      if (!minimum) continue;
      const ratio=Math.min(1,(stock[item]??0)/minimum);
      coverage+=ratio;
      if(ratio<1) shortages[item]=(shortages[item]??0)+1;
    }
    observeStations(forecast,stations,plots);
  }
  const stock=estateStock(forecast),changes={};
  let stockGrowth=0;
  for (const item of new Set([...Object.keys(stock),...Object.keys(context.initialStock)])) {
    const start=context.initialStock[item]??0,change=(stock[item]??0)-start;
    if(!change)continue;
    changes[item]=change;
    const scale=Math.max(12,context.reserve[item]??0,start*.15);
    stockGrowth+=Math.asinh(change/scale);
  }
  const active=Object.values(stations);
  const productionStations=[...forecast.industry.workshops,...forecast.industry.mines]
    .map(site=>stations[site.id]).filter(Boolean);
  const workers={};
  for(const w of forecast.workers) {
    const past=context.workerRecords[w.id]??{},current=w.records?.lifetime??{};
    workers[w.id]=Object.fromEntries(Object.keys(current).map(metric=>[metric,Math.max(0,current[metric]-(past[metric]??0))]));
  }
  return {
    coins:forecast.trade.coins-context.coins,sales:forecast.trade.sales-context.sales,
    deliveries:forecast.industry.deliveries-context.deliveries,
    points:(forecast.research?.progress?.[context.project]?.points??0)-context.points,
    work:active.length?active.reduce((sum,row)=>sum+row.working/row.observed,0)/active.length:1,
    productionWork:productionStations.length?productionStations.reduce((sum,row)=>sum+row.working/row.observed,0)/productionStations.length:1,
    reserve:reserveItems.length&&samples?coverage/(reserveItems.length*samples):1,
    changes,stockGrowth,workers,...telemetry,production:{...telemetry.production},stationOutput:{...telemetry.stationOutput},
    shortages:Object.fromEntries(Object.entries(shortages).map(([item,count])=>[item,count/samples])),
    stations:Object.fromEntries(Object.entries(stations).map(([id,row])=>[id,row.working/row.observed])),
    stationBlocked:Object.fromEntries(Object.entries(stations).map(([id,row])=>[id,row.blocked/row.observed])),
    stationShortages:Object.fromEntries(Object.entries(stations).flatMap(([id,row])=>{
      const most=Object.entries(row.missing).sort((a,b)=>b[1]-a[1])[0];return most?[[id,most[0]]]:[];
    })),
    plots:Object.fromEntries(Object.entries(plots).filter(([,row])=>row.samples).map(([id,row])=>[id,{ripe:row.ripe/row.samples,dry:row.dry/row.samples,blocked:row.blocked/row.samples}])),
  };
  }
  return {run};
}

export function forecastEstate(state,context,horizon,now,step=ESTATE_MODEL.stepMs) {
  return createEstateSimulation(state,context,now,step).run(horizon);
}

const change=(value,base,floor=1)=>Math.max(-2,Math.min(2,(value-base)/Math.max(floor,Math.abs(base))));
export const ESTATE_GOALS={balanced:'Сбалансированное хозяйство',income:'Доход от торговли',production:'Производство и запасы',research:'Научные исследования'};
export function scoreForecast(metrics,base,goal='balanced',moves=0) {
  const weights={
    balanced:[38,12,36,10,12,10,7,5],income:[78,14,8,4,4,4,2,2],
    production:[12,5,52,17,20,14,4,8],research:[22,4,12,6,10,6,60,3],
  }[goal]??[38,12,36,10,12,10,7,5];
  const factors=[
    change(metrics.coins,base.coins,100),change(metrics.sales,base.sales,2),
    change(metrics.crafted,base.crafted,12),
    change(metrics.harvested+metrics.mined,base.harvested+base.mined,15),
    (metrics.productionWork-base.productionWork)*2,(metrics.reserve-base.reserve)*2,
    change(metrics.points,base.points,2),
    change(metrics.freight,base.freight,20),
  ];
  const inventory=change(metrics.stockGrowth,base.stockGrowth,3);
  return 100+weights.reduce((sum,w,i)=>sum+w*factors[i],0)+inventory*2-moves*.12;
}
