// Private instrumentation for owned forecast simulations. Live saves never
// contain these counters, and ordinary ticks only perform a WeakMap lookup.
const forecasts=new WeakMap();
export const isForecast=state=>forecasts.has(state);
export function beginForecast(state) {
  const metrics={crafted:0,harvested:0,mined:0,freight:0,production:{},stationOutput:{}};
  forecasts.set(state,metrics);
  return metrics;
}
export function trackForecast(state,kind,amount,item,site) {
  const metrics=forecasts.get(state);
  if (!metrics || !(amount>0)) return;
  metrics[kind]+=amount;
  if (kind!=='freight' && item) metrics.production[item]=(metrics.production[item]??0)+amount;
  if (site && kind!=='freight') metrics.stationOutput[site]=(metrics.stationOutput[site]??0)+amount;
}
