import { perkEffect } from './perks.js';
import { PLOT_RETROFITS as rules, LATE_UPGRADE_BALANCE } from './config.js';
import { adjustStock, stockCount } from './industry.js';
import { isBerryOrchard, orchardById, packBasket, basketLimit, fruitCount } from './orchard.js';
import { hasResearch } from './research.js';
import { distance } from './routes.js';
import { terrainKind } from './terrain.js';
import { retrofitSampleDiscount, spendRetrofitSample } from './expeditions.js';

export const retrofitOptions = {
  rootstock:{ name:'Сильные подвои',icon:'graft',project:'strongRootstock' },
  rows:{ name:'Посадка рядами',icon:'soil',project:'plantingRows' },
  yard:{ name:'Сборочный двор',icon:'fastBasket',project:'loadingYard' },
};

export function rowSlots(orchard,plot,layout = orchard.rows ?? 0) {
  const offset = rules.rowMargin;
  const slots = [];
  const step = rules.rowStep;
  for (let y = plot.y + offset + (layout === 1 ? step/2 : 0); y <= plot.y + plot.height - offset; y += step) {
    for (let x = plot.x + offset + (layout === 0 ? 0 : step/2); x <= plot.x + plot.width - offset; x += step) {
      const point = {x,y};
      if (terrainKind(point) === 'ground' && distance(point,orchard.basket) >= rules.basketGap
        && orchard.sprinklers.every(sprinkler => distance(sprinkler,point) >= rules.sprinklerGap)) slots.push(point);
    }
  }
  return slots;
}

export function previewRows(state,orchard,plot,layout) {
  const slots = rowSlots(orchard,plot,layout);
  const plants = state.trees.filter(tree => tree.orchardId === orchard.id);
  if (plants.length > slots.length) return {slots,plants,placements:null};
  const available = [...slots];
  const placements = plants.map(tree => {
    available.sort((a,b) => distance(a,tree) - distance(b,tree));
    return {tree,slot:available.shift()};
  });
  return {slots,plants,placements};
}

export function resolvedPlantPoint(state,orchard,plot,point) {
  if (orchard?.rows === undefined) return point;
  return rowSlots(orchard,plot).find(slot => distance(slot,point) <= rules.rowSnap + (state.upgrades.includes('rowMarkers') ? 9 : 0)) ?? point;
}

function applyRows(state,orchard,plan,layout) {
  for (const {tree,slot} of plan.placements) {
    const expert = state.workers.find(worker => worker.orchardId === orchard.id && worker.sleepUntil === null
      && distance(worker,slot) <= 165 && perkEffect(worker,'replant',1) < 1);
    if (expert && tree.readyAt > state.time && distance(tree,slot) > 1) {
      tree.readyAt = state.time + (tree.readyAt - state.time)*perkEffect(expert,'replant',1);
      expert.perkCue = 'transplantMaster';
      expert.perkCueUntil = state.time + 1200;
    }
    Object.assign(tree,slot);
  }
  orchard.rows = layout;
  // Gatherers holding fruit still keep their load and its destination.
  for (const job of state.jobs) if (job.orchardId === orchard.id && job.kind === 'pick' && job.phase !== 'basket') {
    job.phase = 'seek';
    job.routes = {};
  }
}

export function retrofitQuote(state,orchard,key) {
  const switching = orchard[key] !== undefined && key === 'rows';
  const discount = switching ? 0 : retrofitSampleDiscount(state,key);
  return {...rules[key],coins:switching ? rules.rows.changeCoins : rules[key].coins - discount,discount};
}

export const retrofitActions = {
  retrofitPlot(state,{id,key,layout = 0},{gardenBounds}) {
    const orchard = orchardById(state,id);
    if (!orchard || !Object.hasOwn(retrofitOptions,key) || !hasResearch(state,retrofitOptions[key].project)
      || key === 'rootstock' && isBerryOrchard(id) || key !== 'rows' && orchard[key]
      || key === 'rows' && (![0,1].includes(layout) || orchard.rows === layout)) return false;
    const plan = key === 'rows' && previewRows(state,orchard,gardenBounds(id),layout);
    if (plan && !plan.placements) return false;
    const {coins,goods,discount} = retrofitQuote(state,orchard,key);
    if (state.trade.coins < coins || Object.entries(goods).some(([item,amount]) => stockCount(state,item) < amount)) return false;
    state.trade.coins -= coins;
    if (discount) spendRetrofitSample(state,key);
    for (const [item,amount] of Object.entries(goods)) adjustStock(state,item,-amount);
    if (key === 'rows') applyRows(state,orchard,plan,layout);
    else {
      orchard[key] = 1;
      if (key === 'rootstock') for (const tree of state.trees) if (tree.orchardId === id && tree.readyAt > state.time) {
        tree.readyAt = state.time + (tree.readyAt - state.time) * rules.rootstock.regrow;
      }
    }
    return true;
  },
  swapPlantSlot(state,{id,treeId,point},{gardenBounds}) {
    const orchard = orchardById(state,id);
    if (orchard?.rows === undefined) return false;
    const tree = state.trees.find(tree => tree.id === treeId && tree.orchardId === id);
    const slot = rowSlots(orchard,gardenBounds(id)).find(slot => slot.x === point.x && slot.y === point.y);
    if (!tree || !slot || distance(tree,slot) < 1) return false;
    const other = state.trees.find(tree => tree.orchardId === id && distance(tree,slot) < 1);
    applyRows(state,orchard,{placements:[...(other ? [{tree:other,slot:{x:tree.x,y:tree.y}}] : []),{tree,slot}]},orchard.rows);
    return true;
  },
  expandYard(state,{id}) {
    const orchard = orchardById(state,id);
    if (orchard?.yard !== 1 || state.trade.coins < rules.yard.upgradeCoins || stockCount(state,'bushings') < rules.yard.upgradeParts) return false;
    state.trade.coins -= rules.yard.upgradeCoins;
    adjustStock(state,'bushings',-rules.yard.upgradeParts);
    orchard.yard++;
    return true;
  },
  duplicateSeed(state,{variety}) {
    if (!hasResearch(state,'seedNursery') || !state.trees.some(tree => tree.variety === variety) || state.trade.coins < rules.nurseryCoins
      || stockCount(state,'provisions') < rules.nurseryProvisions) return false;
    const inventory = variety === 'wheat' ? state.industry : variety === 'berry' ? state.trade : state;
    const key = {red:'seeds',gold:'goldSeeds',forest:'forestSeeds',berry:'berrySeeds',wheat:'wheatSeeds'}[variety];
    if (key) inventory[key]++;
    else if (state.exploration?.seeds) state.exploration.seeds[variety] = (state.exploration.seeds[variety] ?? 0) + 1;
    else return false;
    state.trade.coins -= rules.nurseryCoins;
    adjustStock(state,'provisions',-rules.nurseryProvisions);
    return true;
  },
};

export function updateLoadingYards(state, powered) {
  for (const orchard of state.orchards) {
    if (!orchard.yard) continue;
    const stage = orchard.yard + Number(state.upgrades.includes('reinforcedPallets')) + (state.upgrades.includes('yardExtension') ? LATE_UPGRADE_BALANCE.yardSlots : 0);
    orchard.readyStaged = Math.min(orchard.readyStaged ?? 0,orchard.ready.length);
    if (powered(state,orchard.basket,orchard) && orchard.ready.length > orchard.readyStaged && orchard.readyStaged < stage) {
      const readyAt = state.time + rules.yard.transferMs;
      orchard.yardReadyAt = Math.min(orchard.yardReadyAt ?? readyAt, readyAt);
      if (state.time >= orchard.yardReadyAt) {
        orchard.readyStaged++;
        orchard.yardTransfers = (orchard.yardTransfers ?? 0) + 1;
        orchard.lastYardAt = state.time;
        const packed = orchard.readyTimes?.[orchard.readyStaged-1];
        if (Number.isFinite(packed)) orchard.yardLastWait = state.time - packed;
        delete orchard.yardReadyAt;
      }
    } else delete orchard.yardReadyAt;
    orchard.readyLimit = 1 + orchard.readyStaged;
    if (orchard.ready.length < orchard.readyLimit && fruitCount(orchard.fill) >= basketLimit(orchard)) packBasket(orchard,state.time);
  }
}
