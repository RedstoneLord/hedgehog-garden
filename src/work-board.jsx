import { workMetricVisible } from './discovery-copy.js';
import { useEffect, useRef, useState } from 'react';
import { Glyph, HedgeSprite } from './art.jsx';
import { GameSelect } from './game-select.jsx';
import { WORK_METRICS, workTotal } from './worker-records.js';

const choices = [[0,'Всё время'],[3_600_000,'За час'],[1_800_000,'За 30 минут'],[300_000,'За 5 минут']];
const format = new Intl.NumberFormat('ru-RU',{maximumFractionDigits:1});

export function WorkBoard({ state, onClose }) {
  const dialog = useRef(null);
  const [period,setPeriod] = useState(0);
  const [sortMetric,setMetric] = useState('picked');
  const keys = Object.keys(WORK_METRICS).filter(key => workMetricVisible(state,key));
  const metrics = keys.map(value => ({value,label:WORK_METRICS[value]}));
  const metric = keys.includes(sortMetric) ? sortMetric : 'picked';
  const rows = state.workers.map(worker => ({
    worker, values:keys.map(key => workTotal(worker,key,state.time,period)),
  }));
  const index = keys.indexOf(metric);
  rows.sort((a,b) => b.values[index] - a.values[index] || a.worker.name.localeCompare(b.worker.name,'ru'));
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => { if (node.open) node.close(); };
  }, []);
  return <dialog ref={dialog} className="game-screen work-board" aria-labelledby="work-title"
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <header className="screen-header"><h2 id="work-title"><Glyph name="table"/> Работа ёжиков</h2>
      <button type="button" className="pixel-button" onClick={onClose}><Glyph name="back"/> Карта</button></header>
    <section className="pixel-window work-board-panel">
      <div className="work-board-controls">
        <GameSelect label="Период" value={period} options={choices.map(([value,label]) => ({value,label}))} onChange={setPeriod}/>
        <GameSelect label="Сортировка" value={metric} options={metrics} onChange={setMetric}/>
      </div>
      <div className="work-board-table" tabIndex={0} aria-label="Показатели ёжиков">
        <table><thead><tr><th scope="col">Ёжик</th>{metrics.map(({value,label}) =>
          <th key={value} scope="col" aria-sort={value === metric ? 'descending' : 'none'}>
            <button type="button" onClick={() => setMetric(value)}>{label}</button>
          </th>)}</tr></thead><tbody>{rows.map(({worker,values}) => <tr key={worker.id}><th scope="row"><span><HedgeSprite hedge={worker}/>{worker.name}</span></th>
            {values.map((amount,key) => <td key={key}>{format.format(amount)}</td>)}</tr>)}</tbody></table>
      </div>
    </section>
  </dialog>;
}
