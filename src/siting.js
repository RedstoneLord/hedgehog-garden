import { ORCHARD_BALANCE, MARKET_BALANCE as market, SOIL_SPACING, MARKET_REACH } from './config.js';
import { HOUSE } from './orchard.js';
import { distance } from './routes.js';

export function plotGap(a, b) {
  return Math.hypot(
    Math.max(0, a.x - b.x - b.width, b.x - a.x - a.width),
    Math.max(0, a.y - b.y - b.height, b.y - a.y - a.height),
  );
}

export function soilRate(plot, others) {
  const gap = others.reduce((nearest, other) => other === plot ? nearest : Math.min(nearest, plotGap(plot, other)), SOIL_SPACING);
  return ORCHARD_BALANCE.minimumSoilRate + (1 - ORCHARD_BALANCE.minimumSoilRate) * gap / SOIL_SPACING;
}


export function marketDemand(state, point, road, id) {
  const homes = [HOUSE, ...(state.industry?.houses ?? [])];
  const base = homes.some(home => distance(home, point) < market.houseDemandRadius) ? market.nearHouseDemand : market.roadDemand[road] ?? 0;
  const rivals = state.trade.stalls.filter(stall => stall.id !== id && distance(stall, point) < MARKET_REACH);
  const pressure = rivals.reduce((sum, stall) => sum + market.rivalPressure * (1 - distance(stall, point) / MARKET_REACH), 0);
  const competition = Math.max(market.competitionFloor, 1 / (1 + pressure));
  return { base, rivals, competition, score: base * competition };
}
export const demandScore = (state, point, road, id) => marketDemand(state, point, road, id).score;
export const trafficLevel = score => score >= market.highDemand ? 'high' : score >= market.mediumDemand ? 'medium' : 'low';

export { SOIL_SPACING, MARKET_REACH };
