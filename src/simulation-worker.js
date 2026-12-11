import {nativeEngine} from './native-engine.js';
import {advanceMutable} from './game.js';
import {captureMotion} from './simulation-motion.js';
import {historyCursor,simulationSnapshot} from './simulation-snapshot.js';

let game;
self.onmessage = ({data}) => {
  try {
    if (data.game) game=data.game;
    if (!game) throw new Error('Simulation worker has no state');
    const cursor=historyCursor(game);
    for (let step=0;step<data.steps;step++) game=advanceMutable(game,data.elapsed,data.now);
    self.postMessage({id:data.id,native:Boolean(nativeEngine),...simulationSnapshot(game,cursor),motion:captureMotion(game)});
  } catch (error) {
    console.error(error);
    self.postMessage({id:data.id,failed:true});
  }
};
