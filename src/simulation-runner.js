import {advance} from './game.js';
import {restoreMotion} from './simulation-motion.js';
import {restoreHistories} from './simulation-snapshot.js';

// The worker owns its evolving state. Main-thread actions stay synchronous;
// if they change the input while a tick is pending, the caller discards that
// reply and the next request starts from the new authoritative snapshot.
export function createSimulationRunner(createWorker, timeoutMs=10_000) {
  let worker, workerState, pending, watchdog, serial=0, stopped=false;
  const fallback = request => {
    let game=request.game;
    for (let i=0;i<request.steps;i++) game=advance(game,request.elapsed,request.now);
    request.complete(game);
  };
  function fail() {
    clearTimeout(watchdog);
    worker?.terminate();
    worker=undefined;
    workerState=undefined;
    const request=pending;
    pending=undefined;
    if (request && !stopped) fallback(request);
  }
  try {
    worker=createWorker();
    worker.onmessage=({data}) => {
      if (stopped || !pending || data.id!==pending.id) return;
      if (data.failed || !data.game) {fail();return;}
      const request=pending;
      clearTimeout(watchdog);
      pending=undefined;
      restoreHistories(data.game,data.histories,request.game);
      workerState=data.game;
      restoreMotion(data.game,data.motion ?? []);
      request.complete(data.game);
    };
    worker.onerror=fail;
    worker.onmessageerror=fail;
  } catch {
    worker=undefined;
  }
  return {
    get busy() {return Boolean(pending);},
    step(game,elapsed,steps,complete,now=Date.now()) {
      if (pending || stopped) return false;
      const request={id:++serial,game,elapsed,steps,complete,now};
      if (!worker) fallback(request);
      else {
        pending=request;
        try {
          // Some old WebViews can start a worker but never deliver its reply.
          // Recover from the original snapshot without replaying a committed tick.
          watchdog=setTimeout(fail,timeoutMs);
          worker.postMessage({id:request.id,game:workerState===game ? undefined : game,elapsed,steps,now});
        } catch {fail();}
      }
      return true;
    },
    dispose() {
      stopped=true;
      clearTimeout(watchdog);
      pending=undefined;
      worker?.terminate();
      worker=undefined;
      workerState=undefined;
    },
  };
}
