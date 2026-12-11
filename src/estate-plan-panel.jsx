import { useEffect, useRef, useState } from 'react';
import { ESTATE_MODEL, GOODS } from './config.js';
import { estateModelOnline, estatePlanKey, workerWorkplace, workplaces, workRoleLabel } from './game.js';
import { researchSites, stationLabel } from './research.js';
import EstatePlanWorker from './estate-plan-worker.js?worker&inline';
import { ESTATE_GOALS, researchNeedsWorkers } from './estate-forecast.js';
import { GameSelect } from './game-select.jsx';

const number = new Intl.NumberFormat('ru-RU');
const delta = new Intl.NumberFormat('ru-RU',{signDisplay:'exceptZero'});
const percent = new Intl.NumberFormat('ru-RU',{style:'percent'});

function ComparisonTable({rows}) {
  return <table className="robot-plan-table">
    <thead><tr><th scope="col">Показатель</th><th scope="col">Текущий состав</th><th scope="col">По плану</th></tr></thead>
    <tbody>{rows.map(([label,base,next]) =>
      <tr key={label}><th scope="row">{label}</th><td>{base}</td><td>{next}</td></tr>)}</tbody>
  </table>;
}

function ForecastComparison({state,report}) {
  const {baseline,forecast} = report;
  const summary = [
    ['Монеты с учётом расходов',delta.format(baseline.coins),delta.format(forecast.coins)],
    ['Продажи',number.format(baseline.sales),number.format(forecast.sales)],
    ['Изготовлено товаров',number.format(baseline.crafted),number.format(forecast.crafted)],
    ['Собрано плодов',number.format(baseline.harvested),number.format(forecast.harvested)],
    ['Добыто сырья',number.format(baseline.mined),number.format(forecast.mined)],
    ['Объём доставленных грузов',number.format(baseline.freight),number.format(forecast.freight)],
    ['Обеспеченность запасами',percent.format(baseline.reserve),percent.format(forecast.reserve)],
    ['Работа станций',percent.format(baseline.work),percent.format(forecast.work)],
    ['Загрузка производства',percent.format(baseline.productionWork),percent.format(forecast.productionWork)],
  ];
  if (state.research?.active) summary.push(['Очки исследования',delta.format(baseline.points),delta.format(forecast.points)]);
  const stationNames = new Map(workplaces(state).map(place => [place.id,place.label]));
  const counts = {};
  for (const site of researchSites(state)) {
    const index = counts[site.kind] = (counts[site.kind] ?? 0) + 1;
    stationNames.set(site.id,`${stationLabel(site)} ${index}`);
  }
  const stations = [...new Set([...Object.keys(baseline.stations),...Object.keys(forecast.stations)])]
    .sort((a,b) => (forecast.stations[a] ?? 1) - (forecast.stations[b] ?? 1));
  const activity = value => value === undefined ? '—' : percent.format(value);
  const stationActivity = (metrics,id) => {
    const shortage = GOODS[metrics.stationShortages[id]];
    return <>{activity(metrics.stations[id])}{shortage && <small>Не хватало: {shortage.label}</small>}</>;
  };
  const shortages = [...new Set([...Object.keys(baseline.shortages),...Object.keys(forecast.shortages)])]
    .sort((a,b) => (forecast.shortages[b] ?? 0) - (forecast.shortages[a] ?? 0));
  const goods = [...new Set([...Object.keys(baseline.changes),...Object.keys(forecast.changes)])]
    .sort((a,b) => Math.abs((forecast.changes[b] ?? 0) - (baseline.changes[b] ?? 0))
      - Math.abs((forecast.changes[a] ?? 0) - (baseline.changes[a] ?? 0)));
  return <section className="robot-card">
    <h3>Прогноз на {ESTATE_MODEL.forecastMs / 60_000} минут</h3>
    <p className="robot-caption">Цель: {ESTATE_GOALS[report.goal]}. Сценариев: {number.format(report.compared)} · точная проверка: {number.format(report.confirmed)} · полный прогноз: {number.format(report.validated)}.</p>
    {report.members.length > 0 && <p className="robot-plan-gain">
      Индекс выбранной цели: 100 → {forecast.score.toFixed(1)}
    </p>}
    <p className="robot-caption">Это прогноз, а не гарантия прибыли: учитываются готовые партии, очереди, запасы и время переходов. Текущие рецепты и настройки станций не меняются.</p>
    <ComparisonTable rows={summary}/>
    {stations.length > 0 && <details>
      <summary>Работа каждой станции</summary>
      <p className="robot-caption">Доля времени в работе. Для лавок учитываются только моменты, когда у прилавка есть покупатель.</p>
      <ComparisonTable rows={stations.map(id => [stationNames.get(id) ?? 'Станция',stationActivity(baseline,id),stationActivity(forecast,id)])}/>
    </details>}
    {shortages.length > 0 && <details>
      <summary>Каких материалов может не хватить</summary>
      <p className="robot-caption">Доля времени с запасом ниже потребности станций и активных контрактов.</p>
      <ComparisonTable rows={shortages.map(item => [GOODS[item].label,percent.format(baseline.shortages[item] ?? 0),
        percent.format(forecast.shortages[item] ?? 0)])}/>
    </details>}
    {goods.length > 0 && <details>
      <summary>Изменения запасов по товарам</summary>
      <ComparisonTable rows={goods.map(item => [GOODS[item].label,delta.format(baseline.changes[item] ?? 0),
        delta.format(forecast.changes[item] ?? 0)])}/>
    </details>}
  </section>;
}

function AssignmentList({state,report}) {
  const places = new Map(workplaces(state).map(place => [place.id,place]));
  const names = new Map(state.workers.map(worker => [worker.id,worker.name]));
  const changes = new Set(report.members.map(member => member.id));
  const description = member => {
    const place = places.get(member.place);
    return [place?.label ?? 'Прежнее место',workRoleLabel(member.place,member.role,place)].filter(Boolean).join(' · ');
  };
  const rows = members => <ul className="robot-rows">
    {members.map(member => <li key={member.id}>
      <strong>{names.get(member.id) ?? 'Ёжик'}</strong>
      <span>{description(member)}</span>
    {changes.has(member.id) && <>
      <small>Сейчас · {description(report.current.find(row => row.id === member.id))}</small>
      <small>{report.explanations?.[member.id]}</small>
    </>}
    </li>)}
  </ul>;
  return <section className="robot-card">
    <h3>Назначения ёжиков</h3>
    {report.members.length ? rows(report.members) : <p>Проверенные варианты не улучшили текущие назначения.</p>}
    {report.plan.length > report.members.length && <details>
      <summary>Остальные назначения</summary>
      {rows(report.plan.filter(member => !changes.has(member.id)))}
    </details>}
  </section>;
}

export function EstatePlanPanel({state,dispatch}) {
  const worker = useRef(null);
  const [progress,setProgress] = useState(null);
  const [report,setReport] = useState(null);
  const [failed,setFailed] = useState(false);
  const [goal,setGoal] = useState('balanced');
  const selectedGoal=goal==='research'&&!researchNeedsWorkers(state)?'balanced':goal;
  const online = estateModelOnline(state);
  useEffect(() => () => worker.current?.terminate(),[]);

  function stop() {
    worker.current?.terminate();
    worker.current = null;
    setProgress(null);
  }

  function start() {
    setFailed(false);
    setReport(null);
    setProgress({completed:0,total:1});
    try {
      const task = new EstatePlanWorker();
      worker.current = task;
      task.onerror = () => {
        if (worker.current !== task) return;
        stop();
        setFailed(true);
      };
      task.onmessage = ({data}) => {
        if (worker.current !== task) return;
        if (data.progress) { setProgress(data.progress); return; }
        stop();
        if (data.result) setReport(data.result);
        else setFailed(true);
      };
      task.postMessage({state,goal:selectedGoal});
    } catch {
      stop();
      setFailed(true);
    }
  }

  const applied = report?.members.length > 0 && report.members.every(member => {
    const assigned = state.workers.find(worker => worker.id === member.id);
    return assigned && (assigned.pendingAssignment?.place === member.place && assigned.pendingAssignment.role === member.role
      || workerWorkplace(assigned) === member.place && assigned.workRole === member.role);
  });
  const stale = report && (report.key !== estatePlanKey(state) || state.time - report.at > ESTATE_MODEL.planLifetimeMs);
  return <div className="robot-planner">
    <section className="robot-card">
      <h3>Модель хозяйства</h3>
      <p>Ищет узкие места, подбирает ёжиков по навыкам и перкам, проверяет варианты в модели хозяйства. Занятые ёжики сначала заканчивают свою работу.</p>
      <GameSelect label="Цель оптимизации" options={Object.entries(ESTATE_GOALS).filter(([key])=>key!=='research'||researchNeedsWorkers(state))
        .map(([value,label])=>({value,label}))} value={selectedGoal} disabled={Boolean(progress)} onChange={value=>{setGoal(value);setReport(null);}}/>
      <div className="robot-filters">
        <button type="button" className="pixel-button" disabled={!online || !state.workers.length || Boolean(progress)}
          onClick={start}>{report ? 'Пересчитать' : 'Рассчитать назначения'}</button>
        {progress && <button type="button" className="pixel-button mini" onClick={stop}>Отменить расчёт</button>}
      </div>
      {progress && <div className="robot-plan-progress" role="status">
        <progress value={progress.completed} max={progress.total} aria-label="Расчёт назначений"/>
        <span>{{baseline:'Изучает текущее хозяйство',search:'Подбирает и сравнивает назначения',validation:'Проверяет полный прогноз'}[progress.stage] ?? 'Подготовка расчёта'} · {number.format(progress.completed)}</span>
      </div>}
      {!online && <p className="robot-caption">Для расчёта и применения плана нужен дата-центр с питанием и охлаждением.</p>}
      {online && !state.workers.length && <p className="robot-caption">Найми ёжиков, чтобы рассчитать назначения.</p>}
      {failed && <p role="alert">Расчёт не завершился. Попробуй ещё раз.</p>}
    </section>
    {report && <>
      <ForecastComparison state={state} report={report}/>
      <AssignmentList state={state} report={report}/>
      {report.members.length > 0 && <section className="robot-card">
        {applied ? <p role="status">Назначения приняты. Занятые ёжики сначала закончат текущую работу.</p> : <>
          <button type="button" className="pixel-button" disabled={!online || stale}
            onClick={() => dispatch('applyEstatePlan',{key:report.key,at:report.at,members:report.members})}>Применить назначения</button>
          {stale && <p role="status">Хозяйство изменилось. Пересчитай план перед применением.</p>}
        </>}
      </section>}
    </>}
  </div>;
}
