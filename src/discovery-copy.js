import { COAL_SITES, EXPEDITION_BALANCE, EXPEDITION_CROPS, LANDMARKS, MARKET_BALANCE, MINERAL_SUPPLY, ORCHARD_BALANCE, UPGRADES } from './config.js';
import { researchUnlocked } from './commission.js';
import { hasDiscovery, expeditionSites, EXPEDITION_SALES } from './expeditions.js';
import { RECIPES, recipeUnlocked } from './industry.js';
import { STAT_INFO } from './orchard.js';
import { hasResearch, PROJECTS, researchSites } from './research.js';
import { clayBank } from './trade.js';

const statNotes = {
  speed: [['driver', 'Ускоряет вождение трактора.']],
  strength: [['miner', 'Ускоряет добычу угля.']],
  dexterity: [['maker', 'Ускоряет работу в мастерской.']],
  handling: [['vendor', 'Ускоряет обслуживание покупателей.'], ['operator', 'Ускоряет ремонт генераторов.']],
  foraging: [['forage', 'Помогает находить дикие ягоды.'], ['researcher', 'Ускоряет работу исследователя.']],
};

export function statDescription(id, jobs) {
  return [STAT_INFO[id].desc, ...(statNotes[id] ?? []).flatMap(([role, note]) => jobs.has(role) ? [note] : [])].join(' ');
}

const projectFinds = { farmGlass:'greenhouse', wetlandCrops:'marsh' };
export function visibleResearchProjects(state) {
  if (!researchUnlocked(state)) return [];
  return Object.entries(PROJECTS).filter(([id, project]) => hasResearch(state,id) || (
    project[3].every(key => hasResearch(state,key))
    && (!projectFinds[id] || hasDiscovery(state,projectFinds[id]))
  ));
}

const basicSources = {
  apples:'Собери плоды в яблоневом саду.',
  berries:'Собери ягоды в лесу или на ферме.',
  wheat:'Посей и полей пшеницу на ферме.',
  jars:'Купи банки на складе. Ёжик в мастерской сам заказывает их для своего рецепта.',
  coal:'Добудь уголь в шахте.',
};

export function ingredientSources(state, key) {
  const recipe = RECIPES[key];
  if (recipe) {
    if (!recipeUnlocked(state,key) && recipe.research) return [{ text:`Рецепт открывает проект «${PROJECTS[recipe.research][0]}».` }];
    return [{ text:`Готовится в мастерской ${recipe.level}-го уровня. На партию:`, ingredients:Object.entries(recipe.needs) }];
  }
  const crop = Object.values(EXPEDITION_CROPS).find(item => item.good === key);
  const mineral = MINERAL_SUPPLY[key];
  const visibleSites = new Set(expeditionSites(state).map(site => site.id));
  const sources = Object.entries(LANDMARKS).flatMap(([id,site]) => {
    const supply = site.supplies[key];
    const seeds = site.seeds?.some(variety => EXPEDITION_CROPS[variety]?.good === key);
    if (!supply && !seeds) return [];
    const finds = [supply && `запас ×${supply}`, seeds && 'посадочный материал'].filter(Boolean).join(', ');
    return [{ text:`${site.name} · ${finds}${site.event ? ' · временная вылазка' : ''}`, point:visibleSites.has(id) ? site : undefined }];
  });
  if (basicSources[key]) sources.unshift({ text:basicSources[key] });
  if (key === 'mushrooms') sources.unshift({ text:'Собери грибы на лесной полянке.', point:EXPEDITION_BALANCE.mushrooms });
  if (crop) sources.push({ text:crop.research && !hasResearch(state,crop.research)
    ? `Выращивание открывает проект «${PROJECTS[crop.research][0]}».` : 'Выращивай из найденного посадочного материала.' });
  if (mineral && hasResearch(state,mineral.project)) {
    if (key === 'clay') sources.unshift({ text:'Забирай глину на отмеченном берегу или назначь ёжика на «Берег реки».', point:clayBank() });
    else sources.unshift({ text:key === 'copper' ? 'Иногда попадается при добыче угля.' : 'Добывается с каждой партией угля.',
      point:state.industry.mines[0] ?? COAL_SITES[0] });
  }
  return sources;
}

export function expeditionsDiscovered(state) {
  return state.trade.sales >= EXPEDITION_SALES || expeditionSites(state).some(site => !site.locked || site.active);
}

export function workMetricVisible(state, metric) {
  switch (metric) {
    case 'served': return state.trade.permit;
    case 'watered': return Boolean(state.trade.berryFarm);
    case 'crafted': return state.industry.unlocked;
    case 'mined': return state.industry.unlocked && state.industry.mines.length > 0;
    case 'research': return researchUnlocked(state);
    case 'expedition': return expeditionsDiscovered(state);
    case 'repairs': return researchUnlocked(state) && researchSites(state).some(site => site.kind === 'generator');
    default: return true;
  }
}

export function upgradeDescription(state, id) {
  switch (id) {
    case 'grafting': return 'Добавляет один плод за урожай сортовым яблоням. На стволах появляются прививки.';
    case 'tradeCrates': return `Ёжик приносит в лавку до ${MARKET_BALANCE.tradeCrates} дополнительных ${state.trade.berryKnown ? 'яблок или ягод' : 'яблок'} за рейс.`;
    case 'farmHarvest': return `Кусты дают ещё ${ORCHARD_BALANCE.yieldBonus.farmHarvestBerry} ягоды за урожай.${state.industry.unlocked ? ` Пшеница даёт ещё ${ORCHARD_BALANCE.yieldBonus.farmHarvestWheat} зерна.` : ''}`;
    default: return UPGRADES[id]?.desc;
  }
}

export function upgradeIcon(state, id) {
  return id === 'farmHarvest' && !state.industry.unlocked ? 'berry' : UPGRADES[id].icon;
}
