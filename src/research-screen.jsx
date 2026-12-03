import { PLOT_RETROFITS } from './config.js';
import { BATTERY_CAPACITIES, POWER_BALANCE, POWER_OUTPUT, RESEARCH_REWARDS, SCIENTIST_DELIVERY,
  WORKER_DEVELOPMENT } from './config.js';
import { ingredientSources, visibleResearchProjects } from './discovery-copy.js';
import { PerkIcon } from './perk-art.jsx';
import { useEffect, useRef, useState } from 'react';
import { Glyph, HedgeSprite } from './art.jsx';
import { CustomerPortrait } from './trade-art.jsx';
import { GameSelect } from './game-select.jsx';
import { ResourceReceipts } from './resource-receipts.jsx';
import { Tooltip } from './tooltip.jsx';
import { SCIENTIST_GOODS, SCIENTIST_PRICE, researchUnlocked, scientistDeliveryStatus, scientistDemand, scientistReady } from './commission.js';
import { availableForDevelopment, pairingAt, pairingInProgress, reservedHousing, trainerCapacity, trainerStudent, trainerStudents } from './development.js';
import { workerSex } from './hedgehog-sex.js';
import { HedgehogSexIcon } from './hedgehog-sex-icon.jsx';
import { hedgehogLookLabel } from './hedgehog-look.js';
import { discoveredGoods, GOODS, RECIPES, stockCount, housingCapacity } from './industry.js';
import { TrainingCourse, TrainingStatus } from './training-course.jsx';
import { chargeCapacity, fuelCapacity, FUELS, hasResearch, powerNetworks, PROJECTS, RESEARCH_BRANCHES, RESEARCH_BUILDINGS, researchAvailable, researchBlocked, researchCooldown, researchProgress, researchQuote, researchRemaining, researchSite, researchSites, stationLabel } from './research.js';
import { perkDescription, PERKS, workerPerks } from './perks.js';
import { availablePerkJobs } from './job-advice.jsx';
import { workplaces } from './game.js';
import { correctResearchAnswer } from './research-challenges.js';
import { ProjectIcon, ResearchStationArt } from './research-art.jsx';
import './research.css';

export { ResearchStationArt };

const format = new Intl.NumberFormat('ru').format;
const options = entries => entries.map(([value,label]) => ({ value,label }));

export function ScientistPanel({ state, stall, dispatch }) {
  const commission = state.scientist;
  if (!commission || commission.stage === 'complete') return null;
  const offered = commission.stage === 'offered';
  const ready = scientistReady(state);
  const known = new Set(discoveredGoods(state));
  return <section className="pixel-window research-card scientist-card" aria-label="Заказ учёного">
    <header><div className="scientist-portrait"><CustomerPortrait look="scientist"/></div><div>
      <h3>{offered || ready ? 'Учёный' : 'Заказ учёного'}</h3>
      <p>{offered ? `Мне нужны образцы со всего хозяйства. Когда соберёшь их, возвращайся сюда. Последняя часть заказа — ${format(SCIENTIST_PRICE)} монет.`
        : ready ? 'Все образцы на месте. Осталось завершить заказ.'
          : 'Образцы принимают в этой лавке. У доставленных ящиков есть отдельное место для приёмки.'}</p>
    </div></header>
    <details open={!offered}><summary>Список образцов</summary>
      <ul className="scientist-goods">{Object.entries(SCIENTIST_GOODS).map(([key, target]) => {
        const {receiving,traveling,pickup,fuel} = scientistDeliveryStatus(state,key);
        return <li key={key}>
        <Glyph name={known.has(key) ? GOODS[key].icon : 'lock'}/><span>{known.has(key) ? GOODS[key].label : 'Образец пока неизвестен'}</span>
        <span>{format(commission.bank[key] ?? 0)} / {format(target)}
          {[[traveling,'в пути'],[pickup,'ждёт погрузки'],[fuel,'ждёт топлива'],[receiving,'на приёмке']].map(([amount,label]) =>
            amount > 0 && <small key={label}>+{format(amount)} {label}</small>)}
        </span>
        <small className="scientist-stock">На складе {format(stockCount(state,key))}</small>
        {!offered && scientistDemand(state,key) > 0 && stockCount(state,key) > 0 && <button type="button" className="pixel-button mini" onClick={() => dispatch('supplyScientist',{key})}
          aria-label={`Сдать со склада: ${GOODS[key].label}`}>Сдать {Math.min(SCIENTIST_DELIVERY.manualCargoLimit,scientistDemand(state,key),stockCount(state,key))}</button>}
      </li>;})}</ul>
    </details>
    {offered && <button className="pixel-button" type="button" onClick={() => dispatch('acceptScientist',{stallId:stall.id})}>Принять заказ</button>}
    {ready && <button className="pixel-button" type="button" disabled={state.trade.coins < SCIENTIST_PRICE}
      onClick={() => dispatch('completeScientist')}>Завершить · {format(SCIENTIST_PRICE)} монет</button>}
  </section>;
}

const formatDuration = ms => {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2,'0')}`;
};

function ProjectProgress({ state, project }) {
  const quote = researchQuote(project);
  const progress = researchProgress(state,project);
  const remaining = researchRemaining(state,project);
  const missing = [remaining.coins && 'монеты',remaining.materials && 'материалы'].filter(Boolean).join(' и ');
  const status = remaining.points > 0 ? `Осталось набрать ${format(Math.ceil(remaining.points))} ОИ.`
    : missing ? `Нужны ${missing}.` : researchAvailable(state,project) && 'Можно завершить проект.';
  return <div className="project-progress">
    <div><span>Работа над проектом</span><strong>{format(Math.floor(progress.points))} / {format(quote.points)} ОИ</strong></div>
    <progress aria-label="Очки проекта" value={progress.points} max={quote.points}/>
    <div><span>Минимальное время</span><strong>{remaining.time ? `Ещё ${formatDuration(remaining.time)}` : 'Прошло'}</strong></div>
    <progress className="research-time-progress" aria-label="Минимальное время" value={progress.time} max={quote.time}/>
    {!remaining.time && status && <p>{status}</p>}
  </div>;
}

function ResearchCatalog({ state, projects, selected, select, inspect }) {
  const branch = PROJECTS[selected][1];
  const rows = projects.filter(([,data]) => data[1] === branch);
  const tiers = [...new Set(rows.map(([,data]) => data[2]))].sort((a,b) => a-b);
  const branches = Object.entries(RESEARCH_BRANCHES).filter(([id]) => projects.some(([,data]) => data[1] === id));
  function chooseBranch(id) {
    if (branch === id) return;
    const items = projects.filter(([,data]) => data[1] === id);
    select(items.find(([key]) => !hasResearch(state,key))?.[0] ?? items[0][0]);
  }
  return <section className="research-catalog" aria-label="Ветви исследований">
    <div className="research-branch-picker"><GameSelect label="Ветвь исследований" value={branch}
      options={options(branches)} onChange={chooseBranch}/></div>
    <div className="research-branches">
      {branches.map(([id,title]) => <button key={id} type="button" className="pixel-button"
        data-branch={id} aria-pressed={id === branch} onClick={() => chooseBranch(id)}>{title}</button>)}
    </div>
    {tiers.map(tier => <div className="research-tier" key={tier}>
      <h3>Этап {tier}</h3>
      <div className="research-project-list">
        {rows.filter(([,data]) => data[2] === tier).map(([id,data]) => {
          const done = hasResearch(state,id);
          const active = state.research?.active === id;
          const progress = researchProgress(state,id);
          return <button type="button" key={id} className="research-project" data-branch={branch} data-active={active}
            aria-pressed={selected === id} onClick={() => inspect(id)}>
            <ProjectIcon project={id}/><span><strong>{data[0]}</strong>
              <small>{done ? 'Изучено' : active ? 'В работе' : progress.points > 0 || progress.time > 0 ? 'Приостановлено'
                : researchAvailable(state,id) ? 'Доступно' : 'Требует подготовки'}</small>
            </span>{done && <Glyph name="check"/>}
          </button>;
        })}
      </div>
    </div>)}
  </section>;
}

function ProjectDetails({ state, projects, selected, select, dispatch, onManual, onFocus }) {
  const [source, setSource] = useState(null);
  const [detail, setDetail] = useState(null);
  const [name,,,requires,,,,description] = PROJECTS[selected];
  const { coins, materials } = researchQuote(selected);
  const done = hasResearch(state,selected);
  const active = state.research?.active === selected;
  const available = researchAvailable(state,selected);
  const next = projects.filter(([,data]) => data[3].includes(selected));
  const recipes = Object.keys(RECIPES).filter(key => RECIPES[key].research === selected);
  return <section className="pixel-window research-card research-project-detail" aria-labelledby="selected-project">
    <h3 id="selected-project"><ProjectIcon project={selected}/> {name}</h3>
    <p>{description}</p>
    {requires.length > 0 && <div className="project-requirements">
      <strong>Требует</strong>
      <div>{requires.map(key => <button key={key} type="button" className="pixel-button mini" disabled={!projects.some(([id]) => id === key)}
        onClick={() => select(key)}><Glyph name={hasResearch(state,key) ? 'check' : 'lock'}/>{PROJECTS[key][0]}</button>)}</div>
    </div>}
    {done ? <p className="project-complete"><Glyph name="check"/> Изучено</p> : <>
      <ProjectProgress state={state} project={selected}/>
      <h4>Материалы и оплата при завершении</h4>
      <ul className="research-tags" aria-label="Стоимость проекта">
        <li data-enough={state.trade.coins >= coins}><Glyph name="coin"/>{format(coins)}</li>
        {Object.entries(materials).map(([key, qty]) => <li key={key} data-enough={stockCount(state,key) >= qty}>
          <Glyph name={GOODS[key].icon}/>{GOODS[key].label} {format(stockCount(state,key))} / {format(qty)}
          <button type="button" className="pixel-button mini" aria-label={`Где найти: ${GOODS[key].label}`}
            aria-expanded={source === key} onClick={() => { setSource(source === key ? null : key); setDetail(null); }}>Где найти?</button>
        </li>)}
      </ul>
      {source && <div className="project-requirements">
        <strong>{GOODS[detail ?? source].label}</strong>
        {detail && <button type="button" className="pixel-button mini" onClick={() => setDetail(null)}>К материалу проекта</button>}
        <ul className="ingredient-sources">{ingredientSources(state,detail ?? source).map(({text,point,ingredients}) => <li key={text}>
          <span>{text}</span>
          {ingredients?.map(([key,amount]) => <button key={key} type="button"
            className="pixel-button mini" onClick={() => setDetail(key)}>{GOODS[key].label} ×{amount}</button>)}
          {point && <button type="button" className="pixel-button mini" onClick={() => onFocus(point)}>
            <Glyph name="map"/> На карте
          </button>}
        </li>)}</ul>
      </div>}
      <div className="research-actions">
        {available && !active && <button type="button" className="pixel-button" onClick={() => dispatch('selectResearchProject',{key:selected})}>
          {state.research?.progress?.[selected] ? 'Продолжить исследование' : 'Начать исследование'}
        </button>}
        {active && <button type="button" className="pixel-button mini" onClick={onManual}>Ручная работа</button>}
        <button type="button" disabled={researchBlocked(state,selected)} className="pixel-button"
          onClick={() => dispatch('buyResearch',{key:selected})}>Завершить</button>
      </div>
      {!available && selected === 'biofuel' && <p>Для проекта нужна мастерская.</p>}
    </>}
    <div className="project-unlocks">
      {Object.entries(RESEARCH_BUILDINGS).filter(([,build]) => build[3] === selected).map(([key,[label,,price]]) =>
        <p key={key}><ProjectIcon kind={key}/> {label} · {format(price)} монет</p>)}
    </div>
    {recipes.length > 0 && <div className="project-requirements">
      <strong>Рецепты · {recipes.length}</strong>
      <ul className="research-tags">{recipes.map(key => <li key={key}><Glyph name={GOODS[key].icon}/>{GOODS[key].label}</li>)}</ul>
    </div>}
    {next.length > 0 && <div className="project-requirements"><strong>Открывает путь к</strong>
      <div>{next.map(([key,data]) => <button className="pixel-button mini" type="button" key={key}
        onClick={() => select(key)}>{data[0]}</button>)}</div>
    </div>}
  </section>;
}

function LabWorkbench({ state, selected }) {
  const completed = state.research?.projects.length ?? 0;
  const assistant = selected === state.research?.active && state.workers.some(worker => worker.workRole === 'researcher'
    && workerPerks(worker).includes('brightSpark') && researchSite(state,worker.siteId)?.power > 0);
  const material = Object.keys(PROJECTS[selected][6])[0];
  return <div className="lab-workbench pixel-window">
    <svg viewBox="0 0 144 60" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="#30394b" d="M0 0h144v60H0z"/>
      <path fill="#465463" d="M3 6h138v22H3zM0 44h144v16H0z"/>
      <path fill="#283343" d="M13 11h37v18H13zm81 0h35v18H94z"/>
      <path fill="#728798" d="M17 15h29v11H17zm81 0h27v11H98z"/>
      <path fill="#536775" d="M26 13h3v15h-3zM109 13h3v15h-3z"/>
      <path fill="#57404a" d="M5 39h134v7H5zm9 6h5v13h-5zm110 0h5v13h-5z"/>
      <path fill="#bf936c" d="M8 36h128v6H8z"/>
      <path fill="#d9b692" d="M10 36h124v2H10z"/>
      <path fill="#d7c79a" d="M57 26h29v9H57zM62 22h21v4H62z"/>
      <path fill="#776987" d="M62 28h16v1H62zm0 3h18v1H62z"/>
      {completed >= 2 && <path fill="#a5c9b0" d="M18 31h3v-6h5v6h3v5H18zm11 0h3v-8h5v8h3v5H29z"/>}
      {completed >= 5 && <path fill="#dda87a" d="M105 24h2v-8h4v8h4v10h-10zm10 7h11v5h-11z"/>}
      {completed >= 9 && <path fill="#d9ca7a" d="M70 1h3v6h8v4H62V7h8zM68 12h7v3h-7z"/>}
      {completed >= 9 && <path fill="#fff2b0" opacity=".3" d="M62 12h19v5h2v5h3v5h2v5h3v5H51v-5h3v-5h2v-5h3v-5h3z"/>}
    </svg>
    {material && <span className="lab-specimen" aria-label={GOODS[material].label}><Glyph name={GOODS[material].icon}/></span>}
    {assistant && <div className="lab-assistant"><HedgeSprite hedge={{quills:0,skin:0,left:true}}/><span>Копия помогает с этим проектом</span></div>}
  </div>;
}

function ChallengeDesk({ state, dispatch, stationId, onProjects }) {
  const [difficulty, setDifficulty] = useState(1);
  const [type, setType] = useState('math');
  const [guess, setGuess] = useState('');
  const [feedback, setFeedback] = useState('');
  const [hidden, hide] = useState(false);
  const running = state.research?.challenge;
  const challenge = running?.stationId === stationId ? running : null;
  const result = state.research?.challengeResult;
  const project = state.research?.active;
  const cooldown = !stationId && researchCooldown(state);
  const complete = !stationId && project && researchProgress(state,project).points >= researchQuote(project).points;
  useEffect(() => {
    hide(false);
    if (!challenge?.memory) return;
    const timer = setTimeout(() => hide(true),1300 + (3-challenge.difficulty) * 600);
    return () => clearTimeout(timer);
  },[challenge?.serial]);
  function submit(answer) {
    if (!String(answer).trim()) return;
    if (stationId && !correctResearchAnswer(challenge,answer)) { setFeedback('Попробуй ещё раз.'); return; }
    dispatch('solveChallenge',{guess:answer, serial:challenge.serial});
    setGuess('');
    setFeedback('');
  }
  const variants = [
    ['math',!stationId && difficulty === 3 ? 'Определитель 3×3' : 'Математика'],
    ['logic',stationId ? 'Последовательность' : difficulty === 3 ? 'Угол касательной' : 'Логика'],
    ['quiz','Эрудиция'],
  ];
  if (stationId && hasResearch(state,'games')) variants.push(['memory','Память']);
  return <section className="pixel-window research-card challenge-desk">
    <h3 className="receipt-anchor">{stationId ? 'Игровой стол' : 'Ручное исследование'}
      {!stationId && <ResourceReceipts receipts={state.resourceReceipts?.filter(receipt => receipt.anchor === 'manual-research')} className="panel-receipts"/>}
    </h3>
    {!stationId && (project ? <><h4><ProjectIcon project={project}/>{PROJECTS[project][0]}</h4><ProjectProgress state={state} project={project}/></>
      : <><p>Выбери проект, чтобы начать ручную работу.</p><button type="button" className="pixel-button" onClick={onProjects}>К проектам</button></>)}
    {challenge ? <>
      <div className="challenge-question">
        <p>{challenge.memory && hidden ? 'Введи запомненные цифры' : challenge.text}</p>
        {challenge.matrix && <table className="challenge-matrix" aria-label="Матрица три на три"><tbody>
          {challenge.matrix.map((row,index) => <tr key={index}>{row.map((value,column) => <td key={column}>{value}</td>)}</tr>)}
        </tbody></table>}
        {challenge.formula && <div className="challenge-formula">{challenge.formula}</div>}
        {challenge.hint && <small>{challenge.hint}</small>}
      </div>
      {challenge.values ? <div className="research-actions challenge-answers">{challenge.values.map(value => <button type="button" key={value} className="pixel-button" onClick={() => submit(value)}>{value}</button>)}</div>
        : <form className="research-actions" onSubmit={event => { event.preventDefault(); submit(guess); }}>
          <input disabled={challenge.memory && !hidden} aria-label="Ответ" autoComplete="off" value={guess} onChange={event => setGuess(event.target.value)}/>
          <button className="pixel-button" type="submit" disabled={challenge.memory && !hidden || !guess.trim()}>Ответить</button>
        </form>}
      {challenge.attempts > 0 && <p role="status">Неверно. Осталось попыток: {RESEARCH_REWARDS.manualAttempts - challenge.attempts}.</p>}
      <button className="pixel-button mini" type="button" onClick={() => { dispatch('abandonChallenge'); setFeedback(''); setGuess(''); }}>Оставить задачу</button>
    </> : (stationId || project) && <>
      {complete ? <><p>Очки собраны. Осталось проверить время и запасы.</p><button className="pixel-button" type="button" onClick={onProjects}>К проекту</button></> : <>
        <GameSelect label="Сложность" value={difficulty} options={options(['Лёгкая','Средняя','Высокая'].map((label,index) => {
          const value = index + 1;
          return [value,`${label} · ${stationId ? `${RESEARCH_REWARDS.leisureCoins[value]} монет` : `${RESEARCH_REWARDS.manualRP[value]} ОИ`}`];
        }))} onChange={setDifficulty}/>
        <GameSelect label="Задание" value={type} options={options(variants)} onChange={setType}/>
        <button className="pixel-button" type="button" disabled={Boolean(cooldown || running)}
          onClick={() => { setFeedback(''); dispatch('startChallenge',{type,difficulty,stationId}); }}>Начать</button>
        {cooldown > 0 && <p>Следующая задача через {formatDuration(cooldown)}.</p>}
        {running && <p>Сначала закончи открытую задачу.</p>}
      </>}
    </>}
    {feedback && <p role="status">{feedback}</p>}
    {!challenge && result && result.stationId === stationId && result.project === (stationId ? undefined : project) && result.kind !== 'abandoned'
      && <p role="status">{result.kind === 'correct' ? `Верно! +${format(result.amount)} ${stationId ? 'монет' : 'ОИ'}` : 'Попытки закончились.'}</p>}
  </section>;
}

export function LodgePanel({ state, dispatch, guided }) {
  if (!researchUnlocked(state) || !state.lodge) return null;
  return <details className="crew-manager"><summary data-tutorial-highlight={guided || undefined}>Домик отдыха · {state.lodge.names.length + state.lodge.waiting.length}</summary>
    {state.lodge.waiting.map(({worker,until}) => <div className="lodge-row" key={worker.id}>
      <span>{worker.name} · {Math.max(0,Math.ceil((until - Date.now())/60000))} мин</span>
      <button type="button" className="pixel-button mini" disabled={state.workers.length >= housingCapacity(state) || until <= Date.now()}
        onClick={() => dispatch('retrieveWorker',{id:worker.id})}>Вернуть</button>
    </div>)}
    {state.lodge.names.length > 0 && <p>На отдыхе · {state.lodge.names.join(', ')}</p>}
  </details>;
}

function PairSlot({ sex, worker, options, onChange }) {
  const badge = <HedgehogSexIcon sex={sex}/>;
  const portrait = worker ? <HedgeSprite hedge={{...worker,left:sex === 'female'}}/> : <Glyph name="plus"/>;
  return <div className="mating-slot" data-sex={sex}>
    {options ? <GameSelect label={badge} value={worker?.id} options={options} disabled={!options.some(item => !item.disabled)}
      onChange={onChange} preview={portrait}/>
      : <div className="mating-occupant">{badge}{portrait}<span>{worker?.name}</span></div>}
  </div>;
}

function PairingStation({ state, site, dispatch }) {
  const [maleId, setMale] = useState(null);
  const [femaleId, setFemale] = useState(null);
  const pairing = pairingAt(state,site.id);
  let male = state.workers.find(worker => worker.id === (pairing?.first ?? maleId));
  let female = state.workers.find(worker => worker.id === (pairing?.second ?? femaleId));
  if (pairing && male && female && workerSex(male) === 'female' && workerSex(female) === 'male') [male,female] = [female,male];
  const choices = state.workers.map(worker => ({value:worker.id,label:worker.name,sex:workerSex(worker),disabled:!availableForDevelopment(state,worker)}));
  const males = choices.filter(item => item.sex === 'male');
  const females = choices.filter(item => item.sex === 'female');
  const eligible = rows => rows.some(item => !item.disabled);
  const provisions = WORKER_DEVELOPMENT.pairingProvisions;
  return <>
    <div className="mating-lineup" role="group" aria-label="Пара в семейном отеле">
      <PairSlot sex="male" worker={male} options={pairing ? null : males} onChange={setMale}/>
      <Glyph name="heart" className="mating-heart"/>
      <PairSlot sex="female" worker={female} options={pairing ? null : females} onChange={setFemale}/>
    </div>
    {pairing ? <p role="status">{pairing.until ? `Осталось ${formatDuration(Math.max(0,pairing.until - state.time))}` : 'Родители ещё в пути.'}</p> : <>
      {(!eligible(males) || !eligible(females)) && <p>Для пары нужны два свободных ёжика разного пола.</p>}
      <button type="button" className="pixel-button"
        disabled={!availableForDevelopment(state,male) || !availableForDevelopment(state,female)
          || state.workers.length + reservedHousing(state) >= housingCapacity(state) || stockCount(state,'provisions') < provisions}
        onClick={() => dispatch('startPairing',{siteId:site.id,first:maleId,second:femaleId})}>Заселить пару · {provisions} пайков</button>
    </>}
  </>;
}

function StationActions({ state, site, dispatch }) {
  const [workerId, setWorker] = useState(null);
  const worker = state.workers.find(worker => worker.id === workerId);
  const send = (action, fields = {}) => dispatch(action,{id:site.id, ...fields});
  if (site.kind === 'tower') return <><p>Запас воды · {site.tank ?? 0}/{site.largeTank ? PLOT_RETROFITS.tower.largeCap : PLOT_RETROFITS.tower.cap}</p>
    {!site.largeTank && <button className="pixel-button" type="button" disabled={state.trade.coins < PLOT_RETROFITS.tower.upgradeCoins}
      onClick={() => send('upgradeWaterTower')}>Увеличить бак · {PLOT_RETROFITS.tower.upgradeCoins} монет</button>}</>;
  if (site.kind === 'mating') return <PairingStation state={state} site={site} dispatch={dispatch}/>;
  if (site.kind === 'puzzle') return <ChallengeDesk state={state} dispatch={dispatch} stationId={site.id}/>;
  if (site.kind === 'generator') return <>
    <GameSelect label="Топливо" value={site.fuel} options={options(Object.keys(FUELS).filter(key => key !== 'biofuel' || hasResearch(state,key)).map(key => [key,GOODS[key].label]))}
      onChange={key => send('selectFuel',{key})}/>
    <p>{site.broken ? 'Требуется ремонт' : site.output ? `Выдаёт ${site.output.toFixed(1)} ед.` : site.stock[site.fuel] || site.residual?.[site.fuel] ? 'Ожидает нагрузки' : 'Нет топлива'} · В буфере {site.stock[site.fuel] ?? 0}</p>
    <div className="research-actions"><button className="pixel-button" type="button" disabled={!stockCount(state,site.fuel) || (site.stock[site.fuel] ?? 0) >= fuelCapacity(state)}
      onClick={() => send('carryFuel')}>Принести топливо</button>
      {site.broken && <button className="pixel-button" type="button" disabled={stockCount(state,'coal') < (hasResearch(state,'controls') ? POWER_BALANCE.controlsCoalRepair : POWER_BALANCE.coalRepair)}
        onClick={() => send('repairGenerator')}>Ремонт · {hasResearch(state,'controls') ? POWER_BALANCE.controlsCoalRepair : POWER_BALANCE.coalRepair} угля</button>}
    </div>
  </>;
  if (site.kind === 'chance') {
    const outcome = state.research?.chance;
    return <><p>Шанс выигрыша {RESEARCH_REWARDS.chanceWinPercent}%. При выигрыше получишь свою ставку и столько же сверху.</p><div className="research-actions">{RESEARCH_REWARDS.stakes.map(stake => <button className="pixel-button" type="button" key={stake}
      disabled={state.trade.coins < stake} onClick={() => send('playChance',{stake})}><Glyph name="coin"/>{stake}</button>)}</div>
      {outcome?.id === site.id && <p role="status">{outcome.won ? 'Выигрыш +' : 'Проигрыш −'}{outcome.stake}</p>}</>;
  }
  if (!['trainer','wardrobe'].includes(site.kind)) return null;
  const training = site.kind === 'trainer' ? trainerStudents(state,site.id) : [];
  const courses = training.map(student => <section key={student.id}><b>{student.name}</b><TrainingStatus state={state} worker={student}/></section>);
  if (training.length >= trainerCapacity(state)) return courses;
  const workers = state.workers.map(candidate => ({value:candidate.id,label:candidate.name,
    disabled:site.kind === 'trainer' && !availableForDevelopment(state,candidate)}));
  return <>
    {courses}
    <GameSelect label="Ёжик" value={workerId} options={workers} onChange={setWorker}/>
    {site.kind === 'trainer' && <TrainingCourse key={workerId} state={state} worker={worker} site={site} dispatch={dispatch}/>}
    {site.kind === 'wardrobe' && (worker?.wardrobe ? <div className="research-actions wardrobe-choices">
      {worker.wardrobe.map((look,index) => {
        const label = hedgehogLookLabel(look);
        return <button key={index} className="pixel-button wardrobe-look" type="button"
          aria-label={label ? `Выбрать образ ${index+1} · ${label}` : `Выбрать образ ${index+1}`}
          onClick={() => dispatch('applyWardrobe',{id:workerId,index})}>
          <HedgeSprite hedge={{...worker,...look,quillTips:undefined}}/>{label && <small>{label}</small>}
        </button>;
      })}
      <button className="pixel-button" type="button" onClick={() => dispatch('applyWardrobe',{id:workerId,index:-1})}>Оставить прежний образ</button>
    </div> : <button className="pixel-button" type="button" disabled={!worker || state.trade.coins < WORKER_DEVELOPMENT.wardrobePrice}
      onClick={() => dispatch('previewWardrobe',{id:workerId,siteId:site.id})}>Новые образы ({WORKER_DEVELOPMENT.wardrobePreviews}) · {WORKER_DEVELOPMENT.wardrobePrice} монет</button>)}
  </>;
}

export function PerkReveal({ state, event, dispatch }) {
  const worker = state.workers.find(item => item.id === event.workerId);
  const perk = PERKS[event.perk];
  if (!perk) return null;
  return <section className="perk-reveal" role="dialog" aria-modal="true" aria-label="Уникальный перк">
    <div className="perk-confetti" aria-hidden="true">{Array.from({length:18},(_,index) => <i key={index} style={{'--ray':index * 20 + 'deg','--wait':index % 5 * 68 + 'ms'}}/>)}</div>
    <div className="perk-award-hedge">{worker && <HedgeSprite hedge={worker}/>}</div>
    <h2>{event.name ?? worker?.name} ЗАРАБОТАЛ ПЕРК «{perk.name.toUpperCase()}»!</h2>
    <PerkIcon perk={event.perk} className="perk-award-icon"/>
    <p>{perkDescription(event.perk,availablePerkJobs(state,workplaces(state)),true)}</p>
    {worker?.pendingPerks?.includes(event.perk) && <div className="research-actions">
      {workerPerks(worker).map(key => <button key={key} type="button" className="pixel-button"
        onClick={() => dispatch('replacePerk',{id:worker.id,earn:event.perk,replace:key})}><PerkIcon perk={key}/> Заменить «{PERKS[key].name}»</button>)}
    </div>}
    <button type="button" className="pixel-button" onClick={() => dispatch('dismissPerkReveal',{id:event.id})}>Продолжить</button>
  </section>;
}

const buildingDescriptions = {
  tower:'Накапливает воду из работающего насоса. Поливает посевы при перебоях.',
  fieldLab:'Ускоряет исследование и показывает, чем занят полевой работник.',
  roadShelter:'Ускоряет пешую доставку поблизости.',
  dataCenter:'Собирает роботов и хранит общую память сети. Для охлаждения нужны река поблизости или работающий насос.',
  robotCharger:'Заряжает роботов вдали от дата-центра.',
  lab:'Ручные задачи доступны сразу. Ёжику-исследователю нужно питание.',
  generator:state => `Мощность ${POWER_OUTPUT.generator}. Работает на угле и топливе${hasResearch(state,'biofuel') ? ', а также на биотопливе' : ''}.`,
  pole:'Соединяет сеть и подключает постройки рядом.',
  battery:`Запасает до ${BATTERY_CAPACITIES.battery} единиц энергии.`,
  wheel:`Мощность ${POWER_OUTPUT.wheel}. Ставится на берегу реки.`,
  turbine:`Мощность ${POWER_OUTPUT.turbine}. Для установки нужно открытое место за пределами леса.`,
  pump:state => `Поливает посевы в радиусе ${hasResearch(state,'wideSpray') ? POWER_BALANCE.widePumpRadius : POWER_BALANCE.pumpRadius} шагов.`,
  trainer:'Учит ёжиков по одному показателю за курс.',
  mating:'Засели пару ёжиков разного пола. Для малыша нужно свободное место в жилье.',
  wardrobe:'Предлагает три новых образа.',
  puzzle:'За решённые задачи выдаёт монеты.',
  chance:`Ставки в игровых монетах. Шанс выигрыша ${RESEARCH_REWARDS.chanceWinPercent}%.`,
  bench:'Украшение для сада.', gardenPath:'Декоративное покрытие.', gardenFence:'Короткая декоративная секция ограды.', flowers:'Украшение для сада.',
  sign:'Привлекает покупателей в ближайшие лавки.',
  shelter:'Ускоряет работу ёжиков поблизости.',
  statue:'Украшение для сада.', lounge:'Ускоряет отдых поблизости.',
  lamp:'Привлекает покупателей, когда подключён к сети.',
  square:'Привлекает посетителей в ближайшие лавки.',
  playset:'Украшение для зоны отдыха.',
};

const buildingGroups = [
  ['lab','Лаборатории',['lab','fieldLab']],
  ['grid','Электросеть',['generator','pole','battery','wheel','turbine']],
  ['irrigation','Полив',['pump','tower']],
  ['robotics','Роботы',['dataCenter','robotCharger']],
  ['workforce','Ёжики',['trainer','mating','wardrobe']],
  ['leisure','Досуг',['puzzle','chance','playset']],
  ['decoration','Украшения',['bench','gardenPath','gardenFence','flowers','sign','shelter','statue','lounge','lamp','square','roadShelter']],
];
const buildingCategory = kind => buildingGroups.find(([, , kinds]) => kinds.includes(kind))?.[0];
const availableGroups = kinds => buildingGroups.filter(([, , members]) => members.some(kind => kinds.includes(kind)));

export function ResearchScreen({ state, dispatch, initialSite, onClose, onBuild, onFocus, onRobots }) {
  const dialog = useRef(null);
  const details = useRef(null);
  const [tab, setTab] = useState(initialSite ? 'stations' : 'tree');
  const [projectId, setSelected] = useState(state.research?.active ?? 'electricity');
  const [siteId, setSite] = useState(initialSite);
  const [buildGroup, setBuildGroup] = useState('lab');
  const [stationGroup, setStationGroup] = useState(() => buildingCategory(researchSite(state,initialSite)?.kind) ?? 'lab');
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => { if (element.open) element.close(); };
  },[]);
  const sites = researchSites(state);
  const active = state.research?.active;
  const electricity = hasResearch(state,'electricity');
  const projects = visibleResearchProjects(state);
  const selected = projects.some(([id]) => id === projectId) ? projectId : projects[0]?.[0];
  const buildings = Object.entries(RESEARCH_BUILDINGS).filter(([,data]) => !data[3] || hasResearch(state,data[3]));
  const groups = availableGroups(buildings.map(([kind]) => kind));
  const stationGroups = availableGroups(sites.map(site => site.kind));
  const currentStationGroup = stationGroups.some(([group]) => stationGroup === group) ? stationGroup : stationGroups[0]?.[0];
  const stations = sites.filter(site => buildingCategory(site.kind) === currentStationGroup);
  const station = stations.find(site => site.id === siteId) ?? stations[0];
  const showPicker = stationGroups.length > 1 || stations.length > 1;
  const categoryOptions = groups => options(groups.map(([group,label]) => [group,label]));
  const net = station && powerNetworks(state).find(net => net.nodes.includes(station) || net.consumers.includes(station));
  function inspectProject(key) {
    setSelected(key);
    if (matchMedia('(max-width:700px)').matches) requestAnimationFrame(() =>
      details.current?.scrollIntoView({ block:'start' }));
  }
  function projectTab() {
    if (active) setSelected(active);
    setTab('tree');
  }
  return <dialog ref={dialog} className="game-screen research-screen" aria-labelledby="research-title" onCancel={event => {event.preventDefault(); onClose();}}>
    <header className="screen-header research-header">
      <h2 id="research-title"><span className="research-emblem"><Glyph name="flask"/></span> Исследования</h2>
      <p>{active && <button type="button" className="pixel-button mini research-active" onClick={projectTab}>
        <ProjectIcon project={active}/> {PROJECTS[active][0]} · {Math.floor(researchProgress(state,active).points)}/{researchQuote(active).points} ОИ</button>}
        <span><Glyph name="coin"/> {format(state.trade.coins)}</span></p>
      <button type="button" className="pixel-button" onClick={onClose}><Glyph name="back"/> Карта</button>
    </header>
    <div className="research-body">
      <nav className="research-tabs" aria-label="Разделы исследований">
        {[['tree','Проекты','tree'],['manual','Ручная работа','flask'],['build','Строительство','work'],
          ...(sites.length ? [['stations','Постройки','house']] : [])].map(([key,label,icon]) =>
          <button className="pixel-button" type="button" key={key} aria-pressed={tab === key} onClick={() => key === 'tree' ? projectTab() : setTab(key)}><Glyph name={icon}/>{label}</button>)}
      </nav>
      {tab === 'tree' && (selected ? <div className="research-layout research-projects">
        <ResearchCatalog state={state} projects={projects} selected={selected} select={setSelected} inspect={inspectProject}/>
        <div className="research-project-side" ref={details}>
          <ProjectDetails key={selected} state={state} projects={projects} selected={selected} select={setSelected}
            dispatch={dispatch} onManual={() => setTab('manual')} onFocus={onFocus}/>
          <LabWorkbench state={state} selected={selected}/>
        </div>
      </div> : <p>Нет доступных проектов.</p>)}
      {tab === 'manual' && <ChallengeDesk state={state} dispatch={dispatch} onProjects={projectTab}/>}
      {tab === 'build' && <>
        {groups.length > 1 && <GameSelect label="Категория построек" value={buildGroup} onChange={setBuildGroup} options={categoryOptions(groups)}/>}
        <div className="industry-grid research-build-list">{buildings.filter(([kind]) => buildingCategory(kind) === buildGroup).map(([key,[name,,price]]) =>
          <section key={key} className="pixel-window research-card research-build-card"><ResearchStationArt kind={key}/><h3>{name}</h3>
            <p>{typeof buildingDescriptions[key] === 'function' ? buildingDescriptions[key](state) : buildingDescriptions[key]}</p>

            <button type="button" className="pixel-button" disabled={state.trade.coins < price} onClick={() => onBuild(key)}>Поставить · {format(price)} монет</button>
          </section>)}</div>
      </>}
      {tab === 'stations' && <div className="research-layout research-stations" data-picker={showPicker}>
        {showPicker && <section className="pixel-window research-card research-station-picker">
          {stationGroups.length > 1 && <GameSelect label="Категория построек" value={currentStationGroup} options={categoryOptions(stationGroups)}
            onChange={group => { setStationGroup(group); setSite(null); }}/>}
          {stations.length > 1 && <GameSelect label="Постройка" value={station?.id} onChange={setSite}
            options={stations.map((site,index) => ({value:site.id,label:`${stationLabel(site)} · ${index + 1}`}))}/>}
        </section>}
        {station && <section className="pixel-window research-card" key={station.id}>
          <ResearchStationArt kind={station.kind} active={station.power > 0 || station.output > 0 || station.charge > 0}
            pairing={station.kind === 'mating' && pairingInProgress(state,station.id)} student={station.kind === 'trainer' ? trainerStudent(state,station.id) : undefined}/>
          <h3 className="receipt-anchor">{stationLabel(station)}
            <ResourceReceipts receipts={state.resourceReceipts?.filter(receipt => receipt.anchor === station.id)} className="panel-receipts"/>
          </h3>
          {electricity && ['lab','fieldLab','pump','lamp','dataCenter','robotCharger'].includes(station.kind) && <p>{net ? `Питание · ${Math.round((station.power ?? 0) * 100)}%` : 'Вне зоны сети'}</p>}
          {chargeCapacity(station) > 0 && <p>Заряд · {Math.floor(station.charge ?? 0)} / {chargeCapacity(station)}</p>}
          {hasResearch(state,'metering') && net && <p>Сеть · {net.nodes.length} узл. · Запрос {net.nodes[0].grid?.demand ?? 0} ед. · Доступно {Math.round(net.nodes[0].grid?.supply ?? 0)} ед.</p>}
          {station.kind === 'lab' && <p>{electricity && 'Подключи лабораторию к сети и назначь исследователя. Он будет работать над выбранным проектом. '}
            У материалов в карточках проектов есть подсказки «Где найти?». Часть образцов привозят из экспедиций.</p>}
          <div className="research-actions"><button type="button" className="pixel-button mini" onClick={() => onFocus(station)}>Показать на карте</button></div>
          {['dataCenter','robotCharger'].includes(station.kind) &&
            <button type="button" className="pixel-button" onClick={() => onRobots(station.id)}>Открыть сеть роботов</button>}
          <StationActions state={state} site={station} dispatch={dispatch}/>
        </section>}
      </div>}
    </div>
  </dialog>;
}
