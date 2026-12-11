import { planEstate } from './estate-planner.js';

self.onmessage = ({data}) => {
  try {
    const result = planEstate(data.state ?? data,progress => self.postMessage({progress}),Date.now(),data.goal);
    self.postMessage({result});
  } catch (error) {
    console.error(error);
    self.postMessage({failed:true});
  }
};
