import { HEDGEHOG_VARIANTS } from './config.js';

const variants = Object.entries(HEDGEHOG_VARIANTS);
const totalWeight = variants.reduce((sum, [,variant]) => sum + variant.weight, 0);

export function rollHedgehogVariant(roll, chance) {
  if (roll >= chance) return undefined;
  let weight = roll / chance * totalWeight;
  return variants.find(([, variant]) => (weight -= variant.weight) < 0)?.[0];
}

export function hedgehogVariant(id) {
  return Object.hasOwn(HEDGEHOG_VARIANTS,id) ? HEDGEHOG_VARIANTS[id] : undefined;
}

export function hedgehogLookLabel({ quills, skin, quillTips = quills }) {
  if (quills === skin && quills === quillTips) return hedgehogVariant(quills)?.label;
  if ([quills, skin, quillTips].some(hedgehogVariant)) return 'Смешанный окрас';
}
