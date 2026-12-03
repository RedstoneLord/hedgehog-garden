import { useState } from 'react';
import { availableForDevelopment, trainingCost } from './development.js';
import { GameSelect } from './game-select.jsx';
import { stockCount } from './industry.js';
import { STAT_INFO } from './orchard.js';
import { TRAINING_EXERCISES } from './training-art.jsx';

export function TrainingCourse({ state, worker, site, dispatch }) {
  const [picked, setPicked] = useState(null);
  const courses = Object.entries(STAT_INFO).map(([id, definition]) => ({
    value:id,
    label:worker ? `${definition.label} · ${worker.stats[id]} → ${worker.stats[id] + 1}` : definition.label,
    quote:worker && trainingCost(state,worker,id),
  }));
  const available = courses.filter(course => course.quote?.available);
  const course = available.find(item => item.value === picked) ?? available[0];
  if (!worker) return null;
  if (!course) return <p>Для этого ёжика пока нет доступных курсов.</p>;
  const { duration, materials } = course.quote;
  const enoughProvisions = stockCount(state,'provisions') >= materials;
  const ready = availableForDevelopment(state,worker);
  return <>
    <GameSelect label="Курс" value={course.value} options={available} onChange={setPicked}/>
    <p>{Math.ceil(duration/1000)} сек.{materials > 0 && ` · ${materials} пайков`}</p>
    {!ready && <p>Ёжик сейчас занят.</p>}
    {!enoughProvisions && <p>Не хватает пайков.</p>}
    <button type="button" className="pixel-button mini" disabled={!ready || !enoughProvisions}
      onClick={() => dispatch('startTraining',{id:worker.id,siteId:site.id,stat:course.value})}>Отправить на тренировку</button>
  </>;
}

export function TrainingStatus({ state, worker }) {
  const { stat, until } = worker.train;
  return <p role="status">{STAT_INFO[stat].label} · {until
    ? `${TRAINING_EXERCISES[stat]} · осталось ${Math.max(0,Math.ceil((until - state.time)/1000))} сек.`
    : 'В пути на учебную площадку'}</p>;
}
