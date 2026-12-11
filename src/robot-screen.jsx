import { CONTRACT_OFFERS, ROBOTICS } from './config.js';
import { terminalSides } from './contracts.js';
import { incomingGoods } from './industry.js';
import { useEffect, useRef, useState } from 'react';
import { VARIETIES } from './orchard.js';
import { Glyph, HedgeSprite } from './art.jsx';
import { GameSelect } from './game-select.jsx';
import { GOODS, RECIPES, industryStationName, stockCount, storageLabel } from './industry.js';
import { hasResearch, stationLabel } from './research.js';
import { ResearchStationArt } from './research-art.jsx';
import { EstatePlanPanel } from './estate-plan-panel.jsx';
import { learningWeight } from './robot-memory.js';
import {
  centerStatus, learnedRoutes, robotBuildProblem, robotCenters, robotGeneration, robotLimit, robotMaterials, robotModels,
  robotPoint, robotPrice, workshopForecast, robotName,
} from './robotics.js';
import './robot.css';

const tabs = [
  ['fleet','Сеть и роботы'],
  ['forecast','Прогноз'],
  ['memory','Память'],
  ['log','Журнал'],
];
const motion = {idle:'Ожидает работу',offline:'Сеть недоступна',charging:'Зарядка',recovering:'Возвращается на аварийном резерве',approach:'Идёт к станции',
  loading:'Загружает груз',working:'Работает',hauling:'Везёт груз'};
const condition = {online:'В сети',water:'Нет охлаждения',power:'Нет питания'};
const activity = {freight:'Доставка',craft:'Партия',mine:'Добыча угля',water:'Полив',serve:'Продажа',repair:'Ремонт',research:'Исследование',loading:'Погрузка',harvest:'Сбор урожая',drive:'Рейс на тракторе',forage:'Сбор диких ягод',digClay:'Добыча глины',scout:'Поиск цветов'};
const eventNames = {decision:'Выбор задачи',loaded:'Груз забран',delivered:'Груз доставлен',worked:'Работа завершена',
  cancel:'Задача снята',recover:'Возврат груза',charge:'Зарядка',network:'Состояние сети',build:'Робот собран',learned:'Новый замер'};
const pretty = number => Math.floor(number).toLocaleString('ru-RU');
const product = item => item === 'basket' ? 'Корзина' : GOODS[item]?.label ?? VARIETIES[item]?.label ?? activity[item] ?? '';
const seconds = ms => Math.ceil(Math.max(0,ms) / 1000);
const duration = ms => seconds(ms) < 60 ? `${seconds(ms)} с` : `${Math.floor(seconds(ms) / 60)} мин ${seconds(ms) % 60} с`;
const clock = ms => [Math.floor(ms / 3600000),Math.floor(ms / 60000) % 60,Math.floor(ms / 1000) % 60]
  .map(part => String(part).padStart(2,'0')).join(':');
export {robotName};
export const robotLook = (robot,generation) => ({ robotModel:generation, skin:0, quills:0,
  left:robot.left, robotLight:robot.status !== 'offline', robotState:robot.status, robotLow:robot.battery < ROBOTICS.safeCharge * 2 });

function label(state,id) {
  if (id==='clay-bank') return 'Берег реки';
  if (id?.startsWith('wild:')) return 'Дикий куст';
  if (id?.startsWith('flower:')) return 'Цветок бодрости';
  const site = robotPoint(state,id);
  if (!site) return 'Бывшая станция';
  if (id === 'house' || ['house','warehouse'].includes(site.kind)) return storageLabel(site);
  if (id.startsWith('research:')) return stationLabel(site);
  if (id.startsWith('stall:')) return `Лавка ${state.trade.stalls.indexOf(site) + 1}`;
  if (id.startsWith('plant:')) return 'Грядка';
  if (site.kind) return `${industryStationName(site)} ${site.number ?? ''}`.trim();
  const index = state.orchards.findIndex(orchard => orchard.id === id);
  return index < 0 ? 'Пункт назначения' : `Корзина · участок ${index + 1}`;
}

function SiteLink({ state, id, onFocus }) {
  const point = robotPoint(state,id);
  if (!point) return <span>{label(state,id)}</span>;
  return <button type="button" className="robot-link" onClick={() => onFocus({...point,id})}>{label(state,id)}</button>;
}

function Fleet({ state, units, generation, centers, initialSite, dispatch, onFocus }) {
  return <>
    <div className="robot-card-grid">
      {centers.map((site,index) => {
        const status = centerStatus(state,site);
        const problem = robotBuildProblem(state,site);
        const queue = units.filter(robot => robot.charge?.id === site.id).length;
        return <section className="robot-card robot-center" key={site.id} data-selected={initialSite === site.id}>
          <div className="robot-card-heading"><ResearchStationArt kind="dataCenter" active={status === 'online'}/>
            <div><h3>Дата-центр {index + 1}</h3><span data-online={status === 'online'}>{condition[status]}</span></div></div>
          <div className="robot-bill">
            <span><Glyph name="coin"/> {pretty(robotPrice(state))}</span>
            {Object.entries(robotMaterials).map(([item,amount]) => <span key={item} title={GOODS[item].label} data-short={stockCount(state,item) < amount}>
              <Glyph name={GOODS[item].icon}/> {amount}
            </span>)}
          </div>
          <button type="button" className="pixel-button" disabled={Boolean(problem)} onClick={() => dispatch('buildRobot',{id:site.id})}>Собрать робота</button>
          {problem && <p className="robot-caption">{problem}</p>}
          <p className="robot-caption">Зарядных мест: {site.extraDock ? 2 : 1}{queue ? ` · направляется на зарядку: ${queue}` : ''}</p>
          {generation >= 2 && !site.extraDock && <button className="pixel-button mini" type="button"
            disabled={state.trade.coins < ROBOTICS.dockCoins || stockCount(state,'terminals') < ROBOTICS.dockParts}
            onClick={() => dispatch('expandRobotDock',{id:site.id})}>Второе зарядное место · {pretty(ROBOTICS.dockCoins)} · {ROBOTICS.dockParts} блоков</button>}
        </section>;
      })}
    </div>
    <div className="robot-card-grid">
      {units.map(robot => <section key={robot.id} className="robot-card robot-unit" data-selected={initialSite === robot.id}>
        <div className="robot-card-heading"><HedgeSprite hedge={robotLook(robot,generation)}/>
          <div><h3>{robotName(robot)} · {robotModels[generation]}</h3><span>{motion[robot.status]}</span></div></div>
        <div className="robot-charge"><meter min="0" max="100" low="25" optimum="100" value={robot.battery}
          aria-label={`Заряд робота ${robot.number}`}/><span>{Math.floor(robot.battery)}%</span></div>
        {robot.task && <div className="robot-assignment">
          <strong>{activity[robot.task.kind]}{robot.task.item && ` · ${product(robot.task.item)} × ${robot.task.amount}`}</strong>
          <div>{robot.task.source && <><SiteLink state={state} id={robot.task.source} onFocus={onFocus}/> → </>}
            <SiteLink state={state} id={robot.task.to} onFocus={onFocus}/></div>
          <p>{robot.task.reason}</p>
          <small>Оценка при выборе · {duration(robot.task.eta)}
            {robot.task.returnTo && <><br/>Запасной заряд · <SiteLink state={state} id={robot.task.returnTo} onFocus={onFocus}/></>}
          </small>
        </div>}
        {robot.charge?.id && <p><SiteLink state={state} id={robot.charge.id} onFocus={onFocus}/></p>}
        <div className="robot-unit-footer"><span>{pretty(robot.deliveries)} рейсов · {pretty(robot.jobs)} работ</span>
          <button type="button" className="robot-link" onClick={() => onFocus(robot)}>На карте</button></div>
      </section>)}
    </div>
  </>;
}

function Forecast({ state,generation,onFocus }) {
  const workshops = state.industry.workshops.filter(shop => shop.automatic !== false && RECIPES[shop.recipe]);
  const rows = workshops.map(shop => ({shop,...workshopForecast(state,shop)}))
    .sort((a,b) => (a.inputs[0]?.horizon ?? Infinity) - (b.inputs[0]?.horizon ?? Infinity));
  if (generation < 2) return <p className="robot-empty">Для прогнозов производства изучи «Прогноз производства».</p>;
  const departures = terminalSides(state).filter(site => state.contracts?.active[site.id]);
  if (!rows.length && !departures.length) return <p className="robot-empty">Когда в хозяйстве заработает мастерская, здесь появятся её запасы и расход.</p>;
  return <div className="robot-card-grid">
    {departures.map(site => {
      const manifest = state.contracts.active[site.id];
      const offer = CONTRACT_OFFERS[manifest.offer];
      const missing = Object.entries(offer.needs).filter(([item,amount]) =>
        (manifest.stock[item] ?? 0) + (manifest.relay?.stock[item] ?? 0) + incomingGoods(state,site.id,item) < amount).length;
      return <section className="robot-card" key={site.id}><h3><SiteLink state={state} id={site.id} onFocus={onFocus}/></h3>
        <p>{offer.label} · отправление через {duration(manifest.departAt - state.time)}</p>
        <p>{missing ? `Не хватает груза по ${missing} позициям` : 'Все позиции на станции или в пути'}</p>
      </section>;
    })}
    {rows.map(({shop,inputs,sample}) => <section className="robot-card" key={shop.id}>
      <h3><SiteLink state={state} id={shop.id} onFocus={onFocus}/></h3>
      <p className="robot-caption">{product(shop.recipe)} · {sample?.cadence ? `партия примерно каждые ${duration(sample.cadence)}`
        : 'Наблюдает за партиями'}</p>
      <ul className="robot-inputs">
        {inputs.map(({item,stock,incoming,perBatch,horizon}) => <li key={item}>
          <span><Glyph name={GOODS[item].icon}/> {product(item)}</span>
          <span>{pretty(stock)} <small>в запасе</small>{incoming > 0 && ` · +${incoming} в пути`}</span>
          <small data-short={stock < perBatch}>{horizon === null ? `На ${Math.floor(stock/perBatch)} партий`
            : !horizon ? 'Нужна поставка' : `Запас примерно на ${duration(horizon)}`}</small>
        </li>)}
      </ul>
    </section>)}
  </div>;
}

function Memory({ state,onFocus }) {
  const routes = learnedRoutes(state);
  const samples = Object.values(state.robotics?.operations ?? {}).sort((a,b) => b.last - a.last);
  const demands = Object.entries(state.robotics?.demand ?? {}).sort(([,a],[,b]) => b.last - a.last);
  return <div className="robot-memory">
    <section className="robot-card"><h3>Измеренные маршруты</h3>
      {routes.length ? <ul className="robot-rows">{routes.map(route => <li key={`${route.source}:${route.to}`}>
        <span><SiteLink state={state} id={route.source} onFocus={onFocus}/> → <SiteLink state={state} id={route.to} onFocus={onFocus}/></span>
        <span>{duration(route.ms)} · замеров: {route.samples}
          {route.samples > 1 && route.spread >= 1000 && ` · разброс ≈ ${duration(route.spread)}`}
          <small> · {duration(state.time - route.last)} назад</small></span>
        {route.usable && route.samples === 1 && <small>Пока один замер</small>}
        {!route.usable && <small>Нужен новый замер</small>}
      </li>)}</ul> : <p className="robot-caption">Первый доставленный груз добавит маршрут в память сети.</p>}
    </section>
    <section className="robot-card"><h3>Погрузка и работа станций</h3>
      {samples.length ? <ul className="robot-rows">{samples.map(({kind,to,item,ms,samples}) =>
        <li key={`${kind}:${to}:${item ?? ''}`}><span><SiteLink state={state} id={to} onFocus={onFocus}/> · {activity[kind]}
          {item && ` · ${product(item)}`}</span><small>{duration(ms)} · замеров: {samples}</small></li>)}</ul>
        : <p className="robot-caption">Сеть замерит погрузку при первом рейсе.</p>}
    </section>
    <section className="robot-card"><h3>Наблюдения за запасами</h3>
      {demands.length ? <ul className="robot-rows">{demands.map(([key,entry]) => {
        const [to,item] = key.split('|');
        return <li key={key}><span><SiteLink state={state} id={to} onFocus={onFocus}/> · {product(item)}</span>
          <span>Запрос {entry.amount} · {entry.trend >= 1 ? 'растёт' : entry.trend <= -1 ? 'снижается' : 'стабилен'}
            <small> · {duration(state.time - entry.last)} назад</small></span></li>;
      })}</ul> : <p className="robot-caption">Подключённый дата-центр следит за потребностями станций.</p>}
    </section>
  </div>;
}

function Log({ state, units, initialSite, onFocus }) {
  const [unit,setUnit] = useState(initialSite?.startsWith('robot:') ? initialSite : 'all');
  const [filter,setFilter] = useState('all');
  const [site,setSite] = useState('all');
  const all = state.robotics?.logs ?? [];
  const locations = [...new Set(all.flatMap(event => [event.from,event.to]).filter(Boolean))];
  const events = all.filter(event => (unit === 'all' || event.robot === unit)
    && (site === 'all' || event.from === site || event.to === site)
    && (filter === 'all' || (filter === 'decisions' ? ['decision','cancel','recover'].includes(event.type)
      : filter === 'results' ? ['loaded','delivered','worked'].includes(event.type)
        : filter === 'learning' ? event.type === 'learned'
        : ['network','charge','build'].includes(event.type)))).reverse();
  return <section className="robot-card">
    <div className="robot-filters">
      <GameSelect label="Робот" options={[{value:'all',label:'Вся сеть'},...units.map(robot => ({value:robot.id,label:robotName(robot)}))]} value={unit} onChange={setUnit}/>
      <GameSelect label="Записи" options={[['all','Все записи'],['decisions','Решения'],['results','Результаты'],['learning','Замеры'],['power','Сеть и зарядка']]
        .map(([value,label]) => ({value,label}))} value={filter} onChange={setFilter}/>
      <GameSelect label="Станция" options={[{value:'all',label:'Все станции'},
        ...locations.map(id => ({value:id,label:label(state,id)}))]} value={site} onChange={setSite}/>
    </div>
    {!events.length && <p className="robot-caption">В этом разделе пока нет записей.</p>}
    <ol className="robot-log">{events.map(event => {
      const robot = units.find(robot => robot.id === event.robot);
      return <li key={`${event.at}:${event.type}:${event.robot ?? ''}:${event.to ?? ''}`}>
        <time>{clock(event.at)}</time>
        <div><strong>{robot && `${robotName(robot)} · `}{eventNames[event.type]}</strong>
          <div className="robot-log-details">
            {event.from && <><SiteLink state={state} id={event.from} onFocus={onFocus}/> → </>}
            {event.to && <SiteLink state={state} id={event.to} onFocus={onFocus}/>}
            {event.item && ` · ${product(event.item)} × ${event.amount}`}
            {event.eta !== undefined && ` · оценка ${duration(event.eta)}`}
            {event.spent !== undefined && ` · ${duration(event.spent)}`}
            {event.online !== undefined && ` · дата-центров в сети: ${event.online}`}
          </div>
          {event.why && <p>{event.why}</p>}
        </div>
      </li>;
    })}</ol>
  </section>;
}

export function RobotScreen({state,dispatch,initialSite,onClose,onFocus}) {
  const dialog = useRef(null);
  const [tab,setTab] = useState('fleet');
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => { if (element.open) element.close(); };
  },[]);
  const centers = robotCenters(state);
  const units = state.robotics?.units ?? [];
  const online = centers.filter(site => centerStatus(state,site) === 'online').length;
  const generation = robotGeneration(state);
  const totals = state.robotics?.totals;
  return <dialog ref={dialog} className="game-screen robot-screen" aria-labelledby="robot-title"
    onCancel={event => {event.preventDefault(); onClose();}}>
    <header className="screen-header robot-header">
      <div className="robot-card-heading"><HedgeSprite hedge={robotLook({status:'idle'},generation)}/>
        <div><h2 id="robot-title">Интеллект хозяйства</h2><p>{robotModels[generation]} · поколение {generation}</p></div></div>
      <button type="button" className="pixel-button" onClick={onClose}><Glyph name="back"/> Карта</button>
    </header>
    <div className="robot-body">
      <div className="robot-summary">
        <span><strong>{online}/{centers.length}</strong><small>Дата-центров в сети</small></span>
        <span><strong>{units.length}/{robotLimit(state)}</strong><small>Роботов</small></span>
        <span><strong>{pretty(totals?.deliveries ?? 0)}</strong><small>Рейсов</small></span>
        <span><strong>{pretty(totals?.jobs ?? 0)}</strong><small>Работ на станциях</small></span>
      </div>
      <p className="robot-caption">Общая память обновляется по новым замерам. Вес нового наблюдения: {Math.round(learningWeight(online,state.upgrades)*100)}%</p>
      <nav className="robot-tabs"  aria-label="Разделы сети роботов">
        {[...tabs,...(hasResearch(state,'estateModel') ? [['plan','Назначения']] : [])].map(([id,text]) => <button key={id} type="button" className="pixel-button" aria-pressed={tab === id}
          onClick={() => setTab(id)}>{text}</button>)}
      </nav>
      {tab === 'fleet' && <Fleet state={state} units={units} generation={generation} centers={centers}
        initialSite={initialSite} dispatch={dispatch} onFocus={onFocus}/>}
      {tab === 'forecast' && <Forecast state={state} generation={generation} onFocus={onFocus}/>}
      {tab === 'memory' && <Memory state={state} onFocus={onFocus}/>}
      {tab === 'log' && <Log state={state} units={units} initialSite={initialSite} onFocus={onFocus}/>}
      {tab === 'plan' && <EstatePlanPanel state={state} dispatch={dispatch}/>}
    </div>
  </dialog>;
}
