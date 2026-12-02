import test from 'node:test';
import assert from 'node:assert/strict';
import { LANDMARKS, SCIENTIST_GOODS } from '../src/config.js';
import { expeditionsDiscovered, ingredientSources, statDescription, upgradeDescription, visibleResearchProjects, workMetricVisible } from '../src/discovery-copy.js';
import { newGame, workplaces } from '../src/game.js';
import { perkDescription } from '../src/perks.js';

const jobsAt = state => new Set(workplaces(state).flatMap(place => place.roles));

test('job-related descriptions and work metrics follow installed facilities', () => {
  const state = newGame(42);
  assert.equal(statDescription('handling', jobsAt(state)), 'Скорость погрузки.');
  assert.doesNotMatch(perkDescription('steadyCurrent', jobsAt(state), true), /генератор/);
  assert.equal(workMetricVisible(state, 'served'), false);
  assert.equal(workMetricVisible(state, 'crafted'), false);
  assert.equal(workMetricVisible(state, 'research'), false);

  state.trade.permit = true;
  state.trade.stalls.push({ id:1 });
  assert.match(statDescription('handling', jobsAt(state)), /покупателей/);
  assert.doesNotMatch(statDescription('handling', jobsAt(state)), /генератор/);

  state.scientist = { stage:'complete', bank:{ ...SCIENTIST_GOODS } };
  state.research = { projects:['electricity'], sites:[{ id:'generator:2', kind:'generator' }] };
  assert.match(statDescription('handling', jobsAt(state)), /генераторов/);
  assert.match(perkDescription('steadyCurrent', jobsAt(state), true), /генераторы/);
  assert.equal(workMetricVisible(state, 'research'), true);
  assert.equal(workMetricVisible(state, 'repairs'), true);
});

test('research projects reveal after the commission, prerequisites and expedition discoveries', () => {
  const state = newGame(42);
  state.industry.unlocked = true;
  state.scientist = { stage:'accepted', bank:{ ...SCIENTIST_GOODS } };
  assert.deepEqual(visibleResearchProjects(state), []);

  state.scientist.stage = 'complete';
  assert.deepEqual(visibleResearchProjects(state).map(([id]) => id), ['irrigation', 'electricity']);
  state.research = { projects:['irrigation', 'rootBeds', 'fieldKitchen'], sites:[] };
  assert.ok(!visibleResearchProjects(state).some(([id]) => id === 'farmGlass'));
  state.exploration = { discoveries:{ greenhouse:true } };
  assert.ok(visibleResearchProjects(state).some(([id]) => id === 'farmGlass'));
});

test('ingredient sources point to expeditions and add renewable sites when researched', () => {
  const state = newGame(42);
  state.scientist = { stage:'complete' };
  assert.deepEqual(ingredientSources(state,'copper')[0].point, LANDMARKS.mill);
  assert.deepEqual(ingredientSources(state,'quartz')[0].point, LANDMARKS.pass);
  assert.equal(ingredientSources(state,'marshBerries')[0].point, undefined);
  assert.deepEqual(ingredientSources(state,'copperWire')[0].ingredients, [['copper',3],['fuel',1]]);
  state.research = { projects:['copperSurvey','riverClay','quartzSurvey'], sites:[] };
  assert.match(ingredientSources(state,'copper')[0].text, /Иногда/);
  assert.match(ingredientSources(state,'quartz')[0].text, /с каждой партией/);
  assert.ok(ingredientSources(state,'clay')[0].point);
});

test('farm upgrade copy waits for wheat and landmarks become interactive when expeditions are discovered', () => {
  const state = newGame(42);
  assert.doesNotMatch(upgradeDescription(state,'farmHarvest'), /Пшеница/);
  assert.equal(expeditionsDiscovered(state), false);
  state.industry.unlocked = true;
  state.industry.producedGoods.push('apples');
  assert.match(upgradeDescription(state,'farmHarvest'), /Пшеница/);
  assert.equal(expeditionsDiscovered(state), true);
});
