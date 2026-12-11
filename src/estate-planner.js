import { ESTATE_MODEL, RECIPES, VARIETIES } from './config.js';
import { act, estateModelOnline, estatePlanKey, estateWorkerMovable, workerWorkplace, workplaces } from './game.js';
import { estateForecastContext, createEstateSimulation, scoreForecast, ESTATE_GOALS, researchNeedsWorkers } from './estate-forecast.js';
import { deliveryOffers, workshopInputs } from './industry.js';
import { perkEffect, workerPerks, canImproveFactoryBatch, freightPerkBonus } from './perks.js';
import { researchSites } from './research.js';
import { distance } from './routes.js';
import { clayBank, wildBerryPatch, frontCustomer } from './trade.js';
import { isFieldCrop } from './orchard.js';

const singleWorker = kind => ['tractor','lab','fieldLab','generator'].includes(kind);
const assignmentKey = ({place,role}) => `${place}/${role}`;
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const currentAssignments=state=>state.workers.map(worker=>({id:worker.id,place:workerWorkplace(worker),role:worker.workRole}));
const changedAssignments=(current,plan)=>plan.filter((member,index)=>assignmentKey(member)!==assignmentKey(current[index]));
const groupFor=role=>['vendor','restock'].includes(role)?'trade':['maker','miner','porter','driver','courier'].includes(role)?'production':role==='researcher'?'research':'garden';
const goalWeight=(goal,role)=>({income:{trade:1.55,production:1.08,garden:1.04,research:.55},
  production:{trade:.88,production:1.35,garden:1.2,research:.65},
  research:{trade:.9,production:1.0,garden:.85,research:2.4}}[goal]?.[groupFor(role)]??1);

function jobPosts(state,base,context,goal) {
  const orchards=new Map(state.orchards.map(o=>[o.id,o]));
  const sites=new Map(researchSites(state).map(site=>[site.id,site]));
  const plants=new Map();
  for(const tree of state.trees) {
    if(!plants.has(tree.orchardId))plants.set(tree.orchardId,[]);
    plants.get(tree.orchardId).push(tree);
  }
  const activeRecipes=state.industry.workshops.filter(shop=>shop.automatic!==false&&!state.industry.paused[shop.id]&&RECIPES[shop.recipe]);
  const needed={};
  for(const shop of activeRecipes) for(const [item,amount] of Object.entries(workshopInputs(shop))) needed[item]=(needed[item]??0)+amount;
  const shortages=Object.values(base.stationShortages);
  const pressure=item=>clamp((base.shortages[item]??0)*3+shortages.filter(key=>key===item).length*.7+(needed[item]?1:0),0,5);
  const available=item=>(context.initialStock[item]??0)>0;
  const offers=deliveryOffers(state,40,1);
  const destinations=new Set(offers.map(offer=>offer.to));
  const openStalls=state.trade.stalls.filter(stall=>stall.open).length;
  const courierCapacity=clamp(Math.ceil(destinations.size/3+activeRecipes.length/4+openStalls/2),1,Math.max(2,Math.ceil(state.workers.length*.24)));
  return workplaces(state).flatMap(place=>{
    if(state.industry.paused[place.id])return [];
    const orchard=orchards.get(place.orchardId),crops=plants.get(place.orchardId)??[];
    const observed=base.plots[place.id]??{ripe:0,dry:0,blocked:0};
    const stall=state.trade.stalls.find(s=>s.id===place.stallId);
    const point=orchard?.basket??stall??sites.get(place.id)??(Number.isFinite(place.x)?place:null);
    const n=crops.length;
    const plotDemand=n?3+Math.min(4,n/9)+observed.ripe*6:0;
    const blocked=observed.blocked;
    const stationWork=base.stations[place.id]??0;
    const stationBlocked=base.stationBlocked[place.id]??0;
    const missing=base.stationShortages[place.id];
    const productNeeded=pressure(place.recipe);
    const inputAvailable=place.kind==='workshop'&&RECIPES[place.recipe]
      ? Object.entries(workshopInputs(place)).every(([item,amount])=>(place.inputs[item]??0)>=amount||available(item)||activeRecipes.some(s=>s.recipe===item)):true;
    const makerPriority=place.automatic===false||!RECIPES[place.recipe]?0:
      (place.level===3?2.2:8.5)+productNeeded+stationWork*2+(inputAvailable?1:-3)-stationBlocked*4;
    const stallDemand=stall&&frontCustomer(stall);
    const marketMissing=base.stationShortages[place.id];
    const fuelNeeded=pressure('fuel')+pressure('coal');
    const roleInfo={
      auto:[n?Math.max(2,plotDemand+blocked*2):0,Math.max(1,Math.ceil(n/5)),'Сбор и доставка на участке'],
      collect:[n?Math.max(1,plotDemand-blocked*5):0,Math.max(1,Math.ceil(n/6)),observed.ripe>.25?'Урожай долго остаётся несобранным':'Сбор урожая'],
      haul:[n&&(n>=4||orchard?.ready.length)?4+n/18+blocked*11:0,Math.max(1,Math.ceil(n/20)),blocked>.15?'Полные корзины задерживают сборщиков':'Доставка урожая'],
      water:[n&&crops.some(t=>isFieldCrop(t.variety))?Math.max(1.2,2+observed.dry*13+Number(crops.some(t=>t.readyAt===null))*2):0,Math.max(1,Math.ceil(n/25)),observed.dry>.15?'Растения ждут полива':'Полив полевых культур'],
      scout:[state.flowers.length?4:1.5,1,'Цветы бодрости'],
      forage:[wildBerryPatch(state)?2+pressure('berries')*1.4:0,2,'Пополнение запаса ягод',wildBerryPatch(state)],
      digClay:[2+pressure('clay')*1.6,1,'Пополнение запаса глины',place.roles.includes('digClay')?clayBank():null],
      vendor:[stall?.open?8+(stallDemand?2:0):0,1,'Обслуживание покупателей'],
      restock:[stall?.open?5+(marketMissing&&available(marketMissing)?4:0):0,1,marketMissing?'На полках не хватает товаров':'Снабжение лавки'],
      maker:[Math.max(0,makerPriority),1,missing?'Партии зависят от снабжения':'Изготовление востребованных товаров'],
      porter:[place.kind==='mine'?3+stationBlocked*7:place.automatic===false?2:4+stationBlocked*4+(missing&&available(missing)?5:0),1,missing?'Подвоз недостающего сырья':stationBlocked>.25?'Вывоз заполненного склада':'Снабжение и вывоз'],
      miner:[3+Math.min(5,fuelNeeded)+stationWork*2-stationBlocked*5,1,'Уголь и сопутствующие минералы'],
      courier:[destinations.size?7+Math.min(4,destinations.size/8):2,courierCapacity,'Доставка между станциями с реальным спросом'],
      driver:[destinations.size&&(place.tank>0||available('fuel'))?6+stationWork*3:1,1,'Перевозка грузов трактором'],
      researcher:[researchNeedsWorkers(state)?7:0,1,'Очки текущего исследования'],
      operator:[4+(missing==='fuel'?4:0)+(place.broken?6:0),1,'Работа генератора и надёжность сети'],
    };
    return place.roles.flatMap(role=>{
      const [priority,capacity,reason,target]=roleInfo[role]??[0,0];
      if(!(priority>0))return [];
      const importance=state.industry.priority[place.id]??1;
      return [{place:place.id,role,priority:priority*goalWeight(goal,role)*clamp(importance,.5,2),capacity,reason,point:target??point,
        single:singleWorker(place.kind),factory:place.level===3&&role==='maker'}];
    });
  });
}

// Relative suitability includes the actual exceptional job perks. In-game
// travel, stamina, and perk effects are still validated by the simulation.
export function assignmentFit(worker,post) {
  const {speed,strength,endurance,dexterity,handling,foraging}=worker.stats;
  const perks=workerPerks(worker);
  const carrying=(speed*.35+strength*.45+endurance*.2)/10+freightPerkBonus(worker)/35;
  const unique=id=>Number(perks.includes(id));
  const rates={
    auto:(speed*.25+strength*.25+dexterity*.35+endurance*.15)/10+unique('orchardEye')*.5+unique('gardenHeart')*.6,
    collect:(dexterity*.6+strength*.25+speed*.15)/10+unique('orchardEye')*.8+perkEffect(worker,'glean')+.08*perkEffect(worker,'crew'),
    haul:(speed*.4+strength*.35+handling*.25)/10+unique('bridgekeeper')*.8+unique('instantBasket')*.6+perkEffect(worker,'doubleBasket')*.45,
    water:(speed*.6+endurance*.4)/10+unique('rainmaker')*1.6+perkEffect(worker,'extraWater')*.15,
    scout:(foraging*.7+speed*.3)/10+unique('woodlandSense')*.8,
    forage:(foraging*.75+speed*.25)/10+unique('berryWhisperer')*.8+perkEffect(worker,'extraBerries')*.07,
    digClay:(speed*.65+endurance*.35)/10,
    vendor:(handling*.8+speed*.2)/10+unique('silverTongue')*1.3+(1-perkEffect(worker,'service',1))+perkEffect(worker,'sale')*1.5,
    restock:carrying,porter:carrying,courier:carrying+unique('longHauler')*1.2,
    maker:(dexterity*.75+endurance*.25)/10+unique('batchMaster')*.8+perkEffect(worker,'parallelBatch')*.55+perkEffect(worker,'fallbackBatch')*.2
      +(1-perkEffect(worker,'craft',1))+perkEffect(worker,'batch')*.12,
    miner:(strength*.65+endurance*.35)/10+unique('stoneListener')*.85+perkEffect(worker,'coal')*.2,
    driver:(speed*.6+endurance*.4)/10+unique('roadCaptain')*1.6+perkEffect(worker,'refuel')*.07,
    researcher:foraging/10+unique('brightSpark')*1.1+(perkEffect(worker,'research',1)-1)*2,
    operator:handling/10+unique('steadyCurrent')*1.4+perkEffect(worker,'preventive')*.6+unique('reserveShift')*.6,
  };
  const skill=rates[post.role]??.5;
  if(post.factory&&!canImproveFactoryBatch(worker))return .2;
  return clamp(.6+skill*.7,.3,3.5);
}

// Rectangular maximum-weight assignment (Hungarian algorithm). Each row is
// one worker and each column is a particular staffing slot. Dedicated
// fallback columns guarantee that staying put is always feasible.
export function maximumAssignment(weights) {
  const n=weights.length;if(!n)return [];
  const m=weights[0].length;
  if(m<n)throw new Error('Not enough assignment slots');
  const u=new Float64Array(n+1),v=new Float64Array(m+1);
  const p=new Int32Array(m+1),way=new Int32Array(m+1);
  for(let i=1;i<=n;i++) {
    p[0]=i;let j0=0;
    const min=new Float64Array(m+1).fill(Infinity),used=new Uint8Array(m+1);
    do {
      used[j0]=1;const i0=p[j0];let delta=Infinity,j1=0;
      for(let j=1;j<=m;j++)if(!used[j]) {
        const cost=-weights[i0-1][j-1]-u[i0]-v[j];
        if(cost<min[j]){min[j]=cost;way[j]=j0;}
        if(min[j]<delta){delta=min[j];j1=j;}
      }
      for(let j=0;j<=m;j++)if(used[j]){u[p[j]]+=delta;v[j]-=delta;}else min[j]-=delta;
      j0=j1;
    }while(p[j0]);
    do {const j1=way[j0];p[j0]=p[j1];j0=j1;}while(j0);
  }
  const result=new Array(n);
  for(let j=1;j<=m;j++)if(p[j])result[p[j]-1]=j-1;
  return result;
}

export function planEstate(state,onProgress=()=>{},now=Date.now(),goal='balanced') {
  if(!estateModelOnline(state))throw new Error('Для расчёта нужен работающий дата-центр.');
  if(!Object.hasOwn(ESTATE_GOALS,goal)||goal==='research'&&!researchNeedsWorkers(state))goal='balanced';
  const at=state.time,key=estatePlanKey(state),current=currentAssignments(state),context=estateForecastContext(state);
  const movable=state.workers.map((worker,i)=>estateWorkerMovable(worker)?i:-1).filter(i=>i>=0);
  const workload=state.workers.length+state.trees.length/5+workplaces(state).length;
  const maxTrials=Math.max(ESTATE_MODEL.minTrials,ESTATE_MODEL.maxTrials-Math.floor(workload/30));
  const total=movable.length?maxTrials+ESTATE_MODEL.finalists+ESTATE_MODEL.deepFinalists+3:1;
  let completed=0;
  const progress=stage=>onProgress({completed,total,stage});
  progress('baseline');
  const baseSimulation=createEstateSimulation(state,context,now);
  const baselineScreen=movable.length?baseSimulation.run(ESTATE_MODEL.trialMs):null;
  if(baselineScreen){completed++;progress('search');}
  const posts=jobPosts(state,baselineScreen??{plots:{},stations:{},stationBlocked:{},stationShortages:{},shortages:{}},context,goal);
  const posting=new Map(posts.map(post=>[assignmentKey(post),post]));
  const owners=new Map();
  for(const w of state.workers) {
    if(w.siteId)owners.set(w.siteId,w.id);
    if(w.pendingAssignment)owners.set(w.pendingAssignment.place,w.id);
  }
  const available=(i,post)=>!post.single||!owners.has(post.place)||owners.get(post.place)===current[i].id;
  const options=state.workers.map((worker,i)=>movable.includes(i)?posts.filter(p=>available(i,p)).map(p=>({...p,fit:assignmentFit(worker,p)})):[]);
  const frozen=new Set(state.workers.map((_,i)=>i).filter(i=>!movable.includes(i)));
  const frozenCounts=new Map();
  for(const i of frozen)frozenCounts.set(assignmentKey(current[i]),(frozenCounts.get(assignmentKey(current[i]))??0)+1);
  const marginal=(post,count)=>post.priority/(1+count*.72);
  const utility=(i,post,slot,stability=0)=>{
    const w=state.workers[i],same=assignmentKey(current[i])===assignmentKey(post);
    const travel=post.point?Math.min(2.5,distance(w,post.point)/1100):0;
    return marginal(post,slot)*assignmentFit(w,post)-travel*(same?.15:1)+(same?stability:0);
  };
  function staffed(stability,weight=1) {
    const slots=[];
    for(const post of posts) {
      const frozen=frozenCounts.get(assignmentKey(post))??0;
      for(let slot=frozen;slot<post.capacity;slot++)slots.push({post,slot});
    }
    for(const i of movable)slots.push({stay:i});
    const weights=movable.map(i=>slots.map(({post,slot,stay})=>{
      if(stay!==undefined)return stay===i?(posting.has(assignmentKey(current[i]))?.4*utility(i,posting.get(assignmentKey(current[i])),0,stability):stability):-1e6;
      return available(i,post)?utility(i,post,slot,stability)+(weight-1)*post.priority:-1e6;
    }));
    const match=maximumAssignment(weights),plan=[...current];
    movable.forEach((i,j)=>{
      const post=slots[match[j]]?.post;
      if(post)plan[i]={id:current[i].id,place:post.place,role:post.role};
    });
    return plan;
  }

  // Improve the strongest concrete bottlenecks without wholesale disruption.
  // The marginal removal value protects productive workers and uses baseline
  // work statistics to prefer genuinely idle or poorly matched workers.
  function targeted(parent,limit,aggressive=false) {
    const plan=parent.slice(),moved=new Set();
    for(let turn=0;turn<limit;turn++) {
      const counts=new Map();
      for(const m of plan)counts.set(assignmentKey(m),(counts.get(assignmentKey(m))??0)+1);
      let best;
      for(const i of movable) {
        if(moved.has(i))continue;
        const oldKey=assignmentKey(plan[i]),old=posting.get(oldKey),oldCount=counts.get(oldKey)??1;
        const history=baselineScreen?.workers[state.workers[i].id]??{};
        const productive=Object.entries(history).some(([k,v])=>!['stamina','meals'].includes(k)&&v>0);
        const removal=old?utility(i,old,Math.max(0,oldCount-1))*(productive?1:.65):0;
        for(const post of options[i]) {
          const dest=assignmentKey(post),count=counts.get(dest)??0;
          if(dest===oldKey||post.single&&plan.some((m,j)=>j!==i&&m.place===post.place)||count>=post.capacity)continue;
          const gain=utility(i,post,count)-removal-(aggressive?.1:.85);
          if(!best||gain>best.gain)best={i,post,gain};
        }
      }
      if(!best||best.gain<=0)break;
      plan[best.i]={id:current[best.i].id,place:best.post.place,role:best.post.role};moved.add(best.i);
    }
    return plan;
  }
  // Swap complementary specialists even if both workplaces are already filled.
  function specialize(parent) {
    const plan=parent.slice(),used=new Set();
    for(let turn=0;turn<Math.min(8,movable.length/2);turn++) {
      let best;
      for(const i of movable)for(const j of movable) {
        if(i>=j||used.has(i)||used.has(j))continue;
        const a=posting.get(assignmentKey(plan[i])),b=posting.get(assignmentKey(plan[j]));
        if(!a||!b||a.single||b.single||assignmentKey(a)===assignmentKey(b))continue;
        const gain=utility(i,b,0)+utility(j,a,0)-utility(i,a,0)-utility(j,b,0);
        if(gain>1.25&&(!best||gain>best.gain))best={i,j,a,b,gain};
      }
      if(!best)break;
      const {i,j,a,b}=best;
      plan[i]={id:current[i].id,place:b.place,role:b.role};plan[j]={id:current[j].id,place:a.place,role:a.role};
      used.add(i);used.add(j);
    }
    return plan;
  }

  // A large estate often has several researchers between projects or
  // staff at paused stations. Try useful redeployments independently of
  // the global matching so we do not disrupt dozens of productive jobs.
  const idle=movable.filter(i=>{
    const worker=state.workers[i],role=worker.workRole;
    if (role==='researcher'&&!researchNeedsWorkers(state)) return true;
    if (state.industry.paused[workerWorkplace(worker)]) return true;
    const work=baselineScreen?.workers[worker.id]??{};
    return !posting.has(assignmentKey(current[i])) && !['operator','driver','vendor','scout'].includes(role)
      && !Object.entries(work).some(([key,value])=>!['stamina','meals'].includes(key)&&value>0);
  });
  function redeployIdle(filter,limit=idle.length) {
    const plan=current.slice(),used=new Set();
    for(let turn=0;turn<limit;turn++) {
      const counts=new Map(),plotCounts=new Map();
      for(const member of plan) {
        const key=assignmentKey(member);
        counts.set(key,(counts.get(key)??0)+1);
        if(['auto','collect','haul'].includes(member.role))plotCounts.set(member.place,(plotCounts.get(member.place)??0)+1);
      }
      let best;
      for(const i of idle)if(!used.has(i))for(const post of options[i]) {
        if(!filter(post)||assignmentKey(post)===assignmentKey(plan[i]))continue;
        const count=counts.get(assignmentKey(post))??0;
        if(count>=post.capacity||post.single&&plan.some((m,j)=>j!==i&&m.place===post.place))continue;
        const plot=baselineScreen?.plots[post.place];
        // Underharvested plots with very few hands get the first extra
        // worker rather than putting everyone at the nearest basket.
        const gap=['auto','collect','haul'].includes(post.role)&&plot
          ? (plot.ripe*5+plot.blocked*3)/(1+(plotCounts.get(post.place)??0)*.6) : 0;
        const score=utility(i,post,count)+gap;
        if(!best||score>best.score)best={i,post,score};
      }
      if(!best)break;
      plan[best.i]={id:current[best.i].id,place:best.post.place,role:best.post.role};used.add(best.i);
    }
    return plan;
  }

  // If the estate has far more raw produce than its recipe chains consume,
  // do not assume unpicked fruit is the only important bottleneck. Free
  // surplus labour for the supply routes that are actually starving factories.
  const cropGood=tree=>VARIETIES[tree.variety]?.good??({berry:'berries',wheat:'wheat'}[tree.variety]??'apples');
  const farmDemand={};
  for(const shop of state.industry.workshops)if(shop.automatic!==false&&!state.industry.paused[shop.id]&&RECIPES[shop.recipe]) {
    for(const [item,amount] of Object.entries(workshopInputs(shop))) {
      farmDemand[item]=(farmDemand[item]??0)+amount*ESTATE_MODEL.forecastMs/Math.max(1000,RECIPES[shop.recipe].ms)*2;
    }
  }
  const surplusPlots=new Set(state.orchards.filter(orchard=>{
    const crops=state.trees.filter(tree=>tree.orchardId===orchard.id);
    return crops.length&&crops.every(tree=>{
      const item=cropGood(tree);
      return (context.initialStock[item]??0)>Math.max(200,(farmDemand[item]??0)*2,(context.reserve[item]??0)*6);
    });
  }).map(o=>o.id));
  function relieveSupply(parent,limit) {
    const plan=parent.slice(),used=new Set();
    for(let turn=0;turn<limit;turn++){
      const counts=new Map(),plotCounts=new Map();
      for(const member of plan){
        counts.set(assignmentKey(member),(counts.get(assignmentKey(member))??0)+1);
        if(['auto','collect','haul'].includes(member.role))plotCounts.set(member.place,(plotCounts.get(member.place)??0)+1);
      }
      let best;
      for(const i of movable) {
        if(used.has(i))continue;
        const member=plan[i],w=state.workers[i];
        if(!surplusPlots.has(member.place)||!['auto','collect','haul'].includes(member.role)
          ||(plotCounts.get(member.place)??0)<=3)continue;
        // Preserve specialist harvesters and a plot's last delivery hand.
        if(workerPerks(w).some(id=>['orchardEye','gardenHeart','bridgekeeper','rainmaker'].includes(id)))continue;
        if(member.role!=='collect'&&!plan.some((m,j)=>j!==i&&m.place===member.place&&['auto','haul'].includes(m.role)))continue;
        const work=baselineScreen.workers[w.id]??{};
        const removal=(work.picked??0)*.008+(work.delivered??0)*.005;
        for(const post of options[i]) {
          if(!['courier','porter','maker','restock'].includes(post.role))continue;
          const count=counts.get(assignmentKey(post))??0;if(count>=post.capacity)continue;
          if(post.role==='maker'&&!post.factory)continue;
          const shortage=baselineScreen.stationShortages[post.place];
          if(post.role==='porter'&&!(shortage&&(context.initialStock[shortage]??0)>0)
            &&(baselineScreen.stationBlocked[post.place]??0)<.2)continue;
          const score=utility(i,post,count)-removal+(post.role==='courier'?1.5:0);
          if(!best||score>best.score)best={i,post,score};
        }
      }
      if(!best||best.score<=0)break;
      plan[best.i]={id:current[best.i].id,place:best.post.place,role:best.post.role};used.add(best.i);
    }
    return plan;
  }

  const seen=new Set([current.map(assignmentKey).join('|')]),ranked=[];
  function evaluate(plan,horizon,reference,stage) {
    const members=changedAssignments(current,plan);
    const scenario=members.length?act(state,'applyEstatePlan',{key,at,members}):state;
    if(members.length&&scenario===state)return null;
    const simulation=createEstateSimulation(scenario,context,now);
    const metrics=simulation.run(horizon);
    metrics.score=scoreForecast(metrics,reference??metrics,goal,members.length);
    completed++;progress(stage);
    return {plan,members,metrics};
  }
  if(movable.length) {
    const idleFreight=redeployIdle(p=>p.role==='courier');
    const idlePorters=redeployIdle(p=>p.role==='porter'&&Boolean(baselineScreen.stationShortages[p.place]));
    const candidates=[
      idleFreight,
      idlePorters,
      relieveSupply(idleFreight,3),
      relieveSupply(idleFreight,6),
      redeployIdle(p=>['auto','collect','haul'].includes(p.role)),
      redeployIdle(p=>p.factory),
      redeployIdle(()=>true),
      targeted(current,4),staffed(3),targeted(current,1),specialize(current),
      targeted(current,Math.min(12,movable.length),true),staffed(.7,1.1),staffed(6),
    ];
    for(let attempt=0;attempt<maxTrials*3&&ranked.length<maxTrials;attempt++) {
      const parent=ranked[0]?.plan??current;
      const plan=candidates.shift()??(attempt%3===0?specialize(parent):targeted(parent,attempt%3===1?2:6,true));
      const signature=plan.map(assignmentKey).join('|');
      if(seen.has(signature))continue;
      seen.add(signature);
      const result=evaluate(plan,ESTATE_MODEL.trialMs,baselineScreen,'search');
      if(!result)continue;
      ranked.push(result);ranked.sort((a,b)=>b.metrics.score-a.metrics.score||a.members.length-b.members.length);
    }
  }
  // Fast screening is deliberately approximate. Before recommending any
  // move, start fresh and validate with a 100 ms step close to live play.
  // Continue the strongest precise checkpoints rather than replaying them.
  const preciseBase=createEstateSimulation(state,context,now,ESTATE_MODEL.validationStepMs);
  const confirmation=ranked.length?preciseBase.run(ESTATE_MODEL.confirmationMs):null;
  if(confirmation){completed++;progress('validation');}
  const confirmed=[];
  for(const candidate of ranked.slice(0,ESTATE_MODEL.finalists)) {
    const scenario=act(state,'applyEstatePlan',{key,at,members:candidate.members});
    if(scenario===state)continue;
    const simulation=createEstateSimulation(scenario,context,now,ESTATE_MODEL.validationStepMs);
    const metrics=simulation.run(ESTATE_MODEL.confirmationMs);
    metrics.score=scoreForecast(metrics, confirmation,goal,candidate.members.length);
    confirmed.push({...candidate,metrics,simulation});
    completed++;progress('validation');
  }
  confirmed.sort((a,b)=>b.metrics.score-a.metrics.score||a.members.length-b.members.length);
  const baseline=preciseBase.run(ESTATE_MODEL.forecastMs);baseline.score=100;completed++;progress('validation');
  let best={plan:current,members:[],metrics:baseline};
  const validated=[];
  for(const candidate of confirmed.slice(0,ESTATE_MODEL.deepFinalists)) {
    const metrics=candidate.simulation.run(ESTATE_MODEL.forecastMs);
    metrics.score=scoreForecast(metrics,baseline,goal,candidate.members.length);
    const result={...candidate,metrics};completed++;progress('validation');
    validated.push({members:result.members.length,changes:result.members,score:result.metrics.score,coins:result.metrics.coins,crafted:result.metrics.crafted,harvested:result.metrics.harvested});
    // Income mode never recommends reduced income. Balanced mode rejects a
    // material income regression unless production really benefits.
    const profitable=goal!=='income'||result.metrics.coins>baseline.coins;
    const balanced=goal!=='balanced'||result.metrics.coins>=baseline.coins-Math.max(50,Math.abs(baseline.coins)*.05)
      ||result.metrics.crafted>baseline.crafted*1.2+12;
    if(profitable&&balanced&&result.metrics.score>best.metrics.score+ESTATE_MODEL.minimumGain)best=result;
  }
  const explanations=Object.fromEntries(best.members.map(member=>{
    const post=posting.get(assignmentKey(member));
    return [member.id,post?.reason??'Более подходящая работа'];
  }));
  onProgress({completed,total:completed,stage:'done'});
  return {key,at,goal,compared:ranked.length+1,confirmed:confirmed.length+1,validated:validated.length+1,
    baseline,forecast:best.metrics,members:best.members,plan:best.plan,current,explanations,
    candidates:ranked.map(r=>({members:r.members.length,changes:r.members,score:r.metrics.score,coins:r.metrics.coins,crafted:r.metrics.crafted,harvested:r.metrics.harvested})),
    confirmation:confirmed.map(r=>({members:r.members.length,score:r.metrics.score,coins:r.metrics.coins,crafted:r.metrics.crafted})),validation:validated};
}
