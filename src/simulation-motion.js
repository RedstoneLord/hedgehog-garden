import {renderPath,setRenderPath} from './routes.js';

// WeakMap paths are intentionally absent from the save format. Transfer the
// transient animation paths alongside snapshots, without altering saved data.
function* actors(state) {
  yield* state.workers;
  yield* state.industry.tractors;
  yield* state.robotics?.units ?? [];
  for (const stall of state.trade.stalls) yield* stall.customers;
  for (const job of state.jobs) if (job.kind==='manual') yield job.carrier;
}
export function captureMotion(state) {
  const paths=[];
  let index=0;
  for (const actor of actors(state)) {
    const path=renderPath(actor);
    if (path?.length) paths.push([index,path]);
    index++;
  }
  return paths;
}
export function restoreMotion(state,paths) {
  const entries = [...actors(state)];
  for (const [index,path] of paths) if (entries[index]) setRenderPath(entries[index],path);
}
