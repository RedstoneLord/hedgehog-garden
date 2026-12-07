import { ESTATE_MODERN, PLOT_RETROFITS, ROBOTICS, EXPEDITION_BALANCE, FARM_BALANCE, GRID_COVERAGE, INDUSTRY_BALANCE, MARKET_BALANCE, MARKET_REACH,
  POWER_BALANCE, SPRINKLER_RADIUS, UNIQUE_EFFECTS, WORKER_BALANCE } from './config.js';
import { useMapMotion } from './map-motion.jsx';
import { workerPerks } from './perks.js';
import { hasResearch, wireRange } from './research.js';

const gridNodes = ['generator','pole','battery','wheel','turbine'];

export function effectAreas(state, item) {
  const areas = [];
  const add = (radius, label, color, point = item) => areas.push({ radius, label, color, point });
  if (!item) return areas;
  switch (item.kind) {
    case 'sprinkler':
      add(SPRINKLER_RADIUS,'Полив','water');
      break;
    case 'research-site': {
      const { kind } = item.site;
      if (gridNodes.includes(kind)) {
        add(wireRange(state),'Связь с узлами сети','wire');
        add(GRID_COVERAGE,'Питание построек','power');
      }
      if (['lab','fieldLab','dataCenter','robotCharger'].includes(kind) && item.preview) add(GRID_COVERAGE,'Подключение лаборатории','power');
      if (kind === 'tower') add(PLOT_RETROFITS.tower.radius,'Полив из бака','water');
      if (kind === 'roadShelter') add(ESTATE_MODERN.roadsideRange,'Скорость пеших доставок','work');
      if (kind === 'dataCenter') add(ROBOTICS.intakeReach,'Забор воды','water');
      if (kind === 'pump') add(hasResearch(state,'wideSpray') ? POWER_BALANCE.widePumpRadius : POWER_BALANCE.pumpRadius,'Полив насосом','water');
      if (['sign','square','lamp'].includes(kind)) add(POWER_BALANCE.decorRadius,'Привлечение гостей','trade');
      if (kind === 'shelter') add(POWER_BALANCE.shelterRadius,'Скорость работы под навесом','work');
      if (kind === 'lounge') add(POWER_BALANCE.loungeRadius,'Быстрый отдых','work');
      break;
    }
    case 'stall':
      add(MARKET_REACH,'Конкуренция лавок','trade');
      break;
    case 'house':
      if (hasResearch(state,'canteen')) add(ESTATE_MODERN.mealReach,'Обед при доме','work');
      if (state.trade.permit) add(MARKET_BALANCE.houseDemandRadius,'Снижение спроса у дома','trade');
      break;
    case 'industry':
      if (item.site.kind === 'house' && state.trade.permit) add(MARKET_BALANCE.houseDemandRadius,'Снижение спроса у дома','trade');
      if (item.site?.kind === 'house' && hasResearch(state,'canteen')) add(ESTATE_MODERN.mealReach,'Обед при доме','work');
      if (item.site.extras?.loadingBay) add(INDUSTRY_BALANCE.warehouse.bayRadius,'Ускорение грузчиков','work');
      break;
    case 'relic':
      add(EXPEDITION_BALANCE.relic.radius,'Быстрый сон у статуи','work');
      break;
    case 'worker': {
      const perks = workerPerks(item);
      if (perks.includes('rainmaker')) add(FARM_BALANCE.waterRadius,'Дождевик','water');
      if (perks.includes('bridgekeeper')) add(WORKER_BALANCE.basketAuraRadius,'Мастер корзинки','work');
      if (perks.includes('crewChief')) add(WORKER_BALANCE.basketAuraRadius,'Бригадир сбора','work');
      if (perks.includes('steadyCurrent')) add(POWER_BALANCE.currentProtectionRadius,'Ровный Ток','power');
      if (perks.includes('orchardEye')) {
        const job = state.jobs.find(job => job.kind === 'pick' && job.workers.includes(item.id));
        const tree = job && state.trees.find(tree => tree.id === job.tree);
        add(UNIQUE_EFFECTS.orchardEyeRange,'Зоркий садовник','work',tree ?? item);
      }
      break;
    }
  }
  return areas;
}

export function MapEffectRing({ area, invalid }) {
  const actor = useMapMotion(area.point);
  return <circle ref={actor} className="map-effect-range" data-effect={area.color} data-invalid={invalid || undefined}
    cx={area.point.x} cy={area.point.y} r={area.radius}><title>{area.label} · {area.radius} шагов</title></circle>;
}
