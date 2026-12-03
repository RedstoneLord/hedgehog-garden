import { hasResearch } from './research.js';
import { ESTATE_MODERN } from './config.js';
import { useState } from 'react';
import { availableForDevelopment, trainingCost } from './development.js';
import { GameSelect } from './game-select.jsx';
import { stockCount } from './industry.js';
import { STAT_INFO } from './orchard.js';
import { TRAINING_EXERCISES } from './training-art.jsx';

export function TrainingCourse({ state, worker, site, dispatch }) {
  const [picked, setPicked] = useState(null);
  const [repeat,setRepeat] = useState(1);
  const [perk,setPerk] = useState(false);
  const schedule = hasResearch(state,'trainingSchedule');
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
    {schedule && <>
      <GameSelect label="Курсов подряд" value={repeat} onChange={setRepeat}
        options={Array.from({length:ESTATE_MODERN.scheduleMax},(_,index) => ({value:index+1,label:String(index+1)}))}/>
    </>}
    <label><input type="checkbox" checked={perk} onChange={event => setPerk(event.currentTarget.checked)}/> Пробовать освоить перк каждые {ESTATE_MODERN.trainingPerkStep} уровней</label>
    {!ready && <p>Ёжик сейчас занят.</p>}
    {!enoughProvisions && <p>Не хватает пайков.</p>}
    <button type="button" className="pixel-button mini" disabled={!ready || !enoughProvisions}
      onClick={() => dispatch('startTraining',{id:worker.id,siteId:site.id,stat:course.value,repeat:schedule ? repeat : 1,perk})}>Отправить на тренировку</button>
  </>;
}

export function TrainingStatus({ state, worker }) {
  const { stat, until } = worker.train;
  return <p role="status">{STAT_INFO[stat].label} · {until
    ? `${TRAINING_EXERCISES[stat]} · осталось ${Math.max(0,Math.ceil((until - state.time)/1000))} сек.`
    : 'В пути на учебную площадку'}{worker.train.repeat > 1 && ` · ещё ${worker.train.repeat - 1} курса`}</p>;
}
