import { EXPEDITION_BALANCE } from './config.js';
import { useEffect, useRef, useState } from 'react';
import { AppleTree, BasketArt, Glyph, HedgeSprite, HouseArt } from './art.jsx';
import { DISCOVERY_USE, expeditionAvailable, expeditionRequirements, expeditionUnlocked, expeditionWalkProgress, fieldSampleOptions, hasDiscovery, LANDMARKS } from './expeditions.js';
import { discoveredGoods, GOODS, stockCount } from './industry.js';
import { EXPEDITION_CROPS } from './orchard.js';
import { researchUnlocked } from './commission.js';
import { hasResearch } from './research.js';
import { GameSelect } from './game-select.jsx';
import { IndustryArt } from './industry-art.jsx';
import { CustomerSprite } from './trade-art.jsx';
import { RIVER_BRIDGE, RIVER_CHANNEL, WORLD } from './terrain.js';
import './expeditions.css';

import { ExpeditionBackdrop, LandmarkArt } from './expedition-art.jsx';
export { LandmarkArt };

export function DryRiverBed() {
  const river = RIVER_CHANNEL.map(point => point.join(',')).join(' ');
  const {x,y,length,width,angle} = RIVER_BRIDGE;
  return <g mask="url(#dry-bridge-mask)">
    <defs>
      <mask id="dry-bridge-mask" maskUnits="userSpaceOnUse" x={WORLD.x} y={WORLD.y} width={WORLD.width} height={WORLD.height}>
        <rect x={WORLD.x} y={WORLD.y} width={WORLD.width} height={WORLD.height} fill="#fff"/>
        <rect x={x-length-4} y={y-width-3} width={length*2+8} height={width*2+6} fill="#000" transform={`rotate(${angle} ${x} ${y})`}/>
      </mask>
      <pattern id="river-silt" width="87" height="66" patternUnits="userSpaceOnUse">
        <path fill="#a78d64" d="M5 5h16v5H5zM58 40h27v4H58zM44 19h7v7h-7zM24 52h12v3H24z"/>
        <path fill="#675b49" d="M11 42h13v3H11zM66 8h8v4h-8zM50 56h16v4H50z"/>
      </pattern>
    </defs>
    <polyline points={river} fill="none" stroke="#635744" strokeWidth="90" strokeLinejoin="round"/>
    <polyline points={river} fill="none" stroke="#8d7655" strokeWidth="72" strokeLinejoin="round"/>
    <polyline points={river} fill="none" stroke="url(#river-silt)" strokeWidth="77" strokeLinejoin="round"/>
  </g>;
}

function eventJourney(event, travel = 150) {
  const progress = Math.max(0,Math.min(1,event.age / (event.until-event.start || 1)));
  return { '--travel':`${(progress-.5)*travel}px`, '--visibility':Math.min(1,progress*16,(1-progress)*12) };
}

export function SightingArt({ event, worker }) {
  if (event.id === 'basket') return <span className="stray-basket-track">
    <svg viewBox="0 0 140 100" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="#716b49" fillRule="evenodd" d="M43 2h54v8h16v8h13v13h8v40h-8v11h-13v9H96v7H42v-7H24v-9H13V71H5V31h8V18h11v-8h19zm10 22v7H39v11h-9v16h9v11h14v7h34v-7h14V58h9V42h-9V31H87v-7z"/>
      <path fill="#af9466" fillRule="evenodd" d="M45 6h50v9h15v8h12v12h7v33h-7v10h-12v9H95v7H44v-7H27v-9H17V68H9V35h8V23h10v-8h18zm4 14v7H35v11h-9v24h9v11h14v7h42v-7h14V62h9V38h-9V27H91v-7z"/>
      <path fill="#d7b883" d="M51 10h20v4H51zM19 43h4v15h-4zM112 26h6v7h-6zM89 83h15v4H89zM49 85h11v4H49z"/>
    </svg>
    <span className="stray-basket" style={{offsetDistance:`${event.age % 4800 / 48}%`}}><BasketArt/></span>
  </span>;
  if (event.id === 'giant') return <span className="sleeping-giant"><HedgeSprite hedge={{ quills:2, skin:0, hat:null, left:true }} sleeping/><i>zZ</i></span>;
  if (event.id === 'sinkhole') return <svg className="sinkhole-art" viewBox="0 0 65 30" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="#665345" d="M1 12h5V8h10V3h27v4h12v4h7v12h-9v4H17v-3H7v-4H1z"/>
    <path fill="#372d32" d="M7 12h11V7h26v4h12v9H44v4H19v-3H9z"/>
    <path fill="#231f2a" d="M14 15h11v-4h18v3h8v5H40v3H24v-3H14z"/>
  </svg>;
  if (event.id === 'arrows' || event.id === 'lanterns') return <span className={`sighting-trail ${event.id}`}>
    {[0,1,2].map(index => <i key={index} style={{'--index':index}}>{event.mark}</i>)}
  </span>;
  if (event.id === 'shadow' && worker) return <span className="sighting-shadow"><HedgeSprite hedge={{...worker,left:event.left}} walking={event.walking}/></span>;
  if (event.id === 'snails') return <span className="numbered-snails event-journey" style={eventJourney(event,84)}>
    {Array.from({length:tournament.terms},(_,index) => index).map(index => <span key={index} className="numbered-snail" style={{'--index':index}}>
      <i>{(event.roll * (index+3) + index*17) % 100}</i>
      <svg viewBox="0 0 22 14" shapeRendering="crispEdges"><path fill="#455746" d="M1 10h2V6h2V3h3V1h8v2h3v5h2v5H1z"/>
        <path fill="#a1895f" d="M6 9V4h9v2h2v4H6z"/><path fill="#dab17d" d="M9 4h4v2h-3v2H8V6h1z"/></svg>
    </span>)}
  </span>;
  if (event.id === 'walkingApples') return <span className="walking-apples event-journey" style={eventJourney(event,250)}>
    {[0,1,2,3,4].map(index => <span key={index} style={{'--index':index}}><Glyph name="apple"/></span>)}
  </span>;
  if (event.id === 'footprints') return <span className="phantom-prints">
    {[0,1,2,3,4,5].map(index => <i style={{'--index':index}} key={index}/>)}
  </span>;
  if (event.id === 'birdShadow') return <svg className="bird-shadow event-journey" style={eventJourney(event,640)} viewBox="0 0 46 22" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="#233235a1" d="M0 10h7V7h13V4h3V1h3v3h4v3h10v3h6v4H33v2h-5v5h-5v-5h-7v-2H0z"/>
  </svg>;
  if (event.id === 'thieves') return <span className="apple-thieves event-journey" style={eventJourney(event,180)}>
    {['traveler','porter','trader'].map((look,index) => <span key={look} style={{'--index':index}}><CustomerSprite look={look} walking/><Glyph name="apple"/></span>)}
  </span>;
  if (event.id === 'tournament') return <LandmarkArt kind="camp"/>;
  if (event.id === 'circle') return <span className="forest-circle">{event.collected ? null : [0,1,2,3,4].map(index =>
    <span key={index} style={{'--index':index}}><HedgeSprite hedge={{quills:1,skin:0,hat:'leaf'}}/></span>)}</span>;
  if (event.id === 'walker') return <span className="wandering-tree event-journey" style={eventJourney(event,280)}><AppleTree fruit={1} point={event}/><i/><i/></span>;
  if (event.id === 'parade') return <span className="hedge-parade event-journey" style={eventJourney(event,550)}>{Array.from({length:13},(_,index) =>
    <span key={index} style={{'--index':index}}><HedgeSprite hedge={{quills:index%5,skin:index%4,left:false}} walking/></span>)}</span>;
  if (event.id === 'riderless') return <span className="riderless-tractor event-journey" style={eventJourney(event,420)}><IndustryArt site={{kind:'tractor',left:false}}/></span>;
  if (event.id === 'scarecrow') return <svg className="sighting-scarecrow" viewBox="0 0 25 43" shapeRendering="crispEdges">
    <path fill="#58413b" d="M11 11h3v32h-3zM1 19h24v3H1z"/>
    <path fill="#8f5658" d="M5 18h15v11h-4v6H8v-6H5z"/>
    <path fill="#e1b26a" d="M8 10h10v8H8zM5 8h16v3H5zm5-5h7v6h-7z"/>
  </svg>;
  if (event.id === 'picnicBasket') return event.collected ? <span className="sighting-keepsake" aria-label="Портрет Картошки"><HedgeSprite hedge={{quills:0,skin:0,hat:'leaf'}}/></span> : <BasketArt/>;
  if (event.id === 'train') return event.collected ? null : event.age < 8500 ? <span className="meadow-train event-journey" style={eventJourney({...event,until:event.start+8500},460)}><i/><i/><i/><i/></span>
    : <span className="sighting-keepsake"><Glyph name="gold"/></span>;
  if (event.id === 'cottage') return <span className="spare-cottage"><HouseArt/><span className="cottage-window"><AppleTree fruit={2} point={event}/><HedgeSprite hedge={{quills:1,skin:0}}/></span></span>;
  if (event.id === 'reverseRain') return <span className="reverse-rain">{[0,1,2,3,4,5].map(index =>
    <i key={index} style={{'--index':index}}/>)}</span>;
  return null;
}

const { tournament } = EXPEDITION_BALANCE;

export function SightingScreen({ event, dispatch, onClose }) {
  const dialog = useRef(null);
  const start = tournament.startBase + (event?.roll ?? 0) % tournament.startVariants;
  const delta = tournament.stepBase + (event?.roll ?? 0) % tournament.stepVariants;
  useEffect(() => { const node = dialog.current; node.showModal(); return () => node.close(); },[]);
  return <dialog ref={dialog} className="expedition-dialog pixel-window" aria-label="Странствующий турнир"
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <header className="expedition-heading"><LandmarkArt kind="camp"/><h2>Странствующий турнир</h2>
      <button type="button" className="pixel-button mini" aria-label="Закрыть турнир" onClick={onClose}><Glyph name="close"/></button>
    </header>
    <div className="expedition-body">{event?.id !== 'tournament' ? <p>Участники уже свернули палатки.</p> : event.won
      ? <p>Победа! Награда — {tournament.coins} монет и {tournament.apples} яблок.</p> : <>
        <p>Продолжи последовательность.</p>
        <p>{Array.from({length:tournament.terms},(_,index) => index).map(index => start+index*delta).join(' · ')} · ?</p>
        <div className="expedition-supplies">{(event.roll % 2 ? [0,1,2] : [-2,-1,0]).map(offset => tournament.terms + offset).map(index => <button key={index} type="button" className="pixel-button"
          onClick={() => dispatch('playTournament',{guess:start+index*delta})}>{start+index*delta}</button>)}</div>
        {event.failedGuess && <p>Судья качает головой. Попробуй ещё раз.</p>}
      </>}</div>
  </dialog>;
}

const phases = { waiting:'Сбор отряда', outbound:'К месту вылазки', inside:'Идёт разведка', return:'Дорога домой' };
const clock = duration => {
  const seconds = Math.max(0,Math.ceil(duration/1000));
  return `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
};
const chapter = (site,report) => report.lost ? 'Вылазка прервалась' : site.story;

function Loot({ value, site, mystery }) {
  if (!value || value.lost) return null;
  return <ul className="expedition-loot" aria-label="Находки">
    <li><Glyph name="coin"/> Монеты +{value.coins}</li>
    {Object.entries(value.supplies).map(([key,count]) => <li key={key}><Glyph name={GOODS[key].icon}/> {GOODS[key].label} +{count}</li>)}
    {value.seed && <li><Glyph name="seed"/> {EXPEDITION_CROPS[value.seed].seed} +{EXPEDITION_BALANCE.seedReward}</li>}
    {value.found && <li className="rare-find"><Glyph name="gold"/> {mystery ? 'Неизвестная находка' : site.find}</li>}
  </ul>;
}

function ExpeditionLog({ entries = [], start }) {
  if (!entries.length) return null;
  return <ol className="expedition-log">{entries.map(({text,at,kind},index) => <li key={index} data-kind={kind}>
    <time>{clock(at-start)}</time><p>{text}</p>
  </li>)}</ol>;
}

export function ExpeditionScreen({ state, id, dispatch, onClose }) {
  const dialog = useRef(null);
  const [party,setParty] = useState([]);
  const [sample,setSample] = useState('');
  const [hours,setHours] = useState(EXPEDITION_BALANCE.routineHours[1] ?? EXPEDITION_BALANCE.routineHours[0]);
  const [reserve,setReserve] = useState(0);
  const site = LANDMARKS[id];
  const data = state.exploration;
  const trip = data?.active.find(item => item.site === id);
  const report = data?.reports[id];
  const history = data?.history?.[id] ?? (report ? [report] : []);
  const order = data?.orders[id];
  const open = expeditionUnlocked(state,site);
  const missing = site.event ? [] : expeditionRequirements(state,site);
  const mystery = site.specimen && !researchUnlocked(state) || ['ruin','mill','cache','pass','survey'].includes(id) && !state.industry.unlocked;
  const known = new Set(discoveredGoods(state));
  const supplies = Object.entries(site.provisions);
  const samples = fieldSampleOptions(state,id);
  const objective = samples.some(([key]) => key === sample) ? sample : '';
  const workers = (trip?.ids ?? party).map(id => state.workers.find(worker => worker.id === id));
  const ready = open && party.length === site.crew && workers.every(expeditionAvailable)
    && supplies.every(([item,amount]) => stockCount(state,item) >= amount);
  const inside = trip?.phase === 'inside';
  const progress = inside ? Math.min(1,(state.time-trip.start)/(trip.until-trip.start)) : 0;
  const walk = expeditionWalkProgress(trip,workers);
  const sceneProgress = inside ? progress : trip?.phase === 'return' ? 1-walk : walk;
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => { if (node.open) node.close(); };
  },[]);
  return <dialog ref={dialog} className="game-screen expedition-screen" aria-labelledby="expedition-title"
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <header className="screen-header expedition-header">
      <h2 id="expedition-title">{site.name}</h2>
      <button type="button" className="pixel-button" onClick={onClose}><Glyph name="back"/> Карта</button>
    </header>
    <ExpeditionBackdrop kind={site.kind} interior={inside}/>
    <div className="expedition-layout">
      <section className="expedition-view" aria-label={inside ? 'Путь отряда внутри' : 'Вход'}>
        <div className="expedition-scene-label">
          {trip ? <><span>{phases[trip.phase]}</span>{inside && <span>{clock(trip.until-state.time)}</span>}</>
            : <span>{site.event ? 'Временный маршрут' : 'Места для вылазки'}</span>}
        </div>
        <div className="expedition-cast" data-phase={trip?.phase} style={{'--progress':sceneProgress}}>
          {workers.filter(Boolean).map(worker => <HedgeSprite key={worker.id} hedge={{...worker,left:trip?.phase === 'return'}} walking={!!trip && trip.phase !== 'waiting'}/>)}
        </div>
        {inside && <progress className="expedition-progress" value={progress} aria-label="Разведка" max="1"/>}
      </section>
      <aside className="expedition-overlay">
        {trip ? <section className="expedition-panel pixel-window expedition-journal">
          <h3>Полевой журнал</h3>
          <p className="expedition-names">{workers.map(worker => worker.name).join(' · ')}</p>
          <ExpeditionLog entries={trip.log} start={trip.log?.[0]?.at ?? trip.start}/>
          {trip.loot && !trip.failed && <><h4>Груз в пути домой</h4><Loot value={trip.loot} site={site} mystery={mystery}/></>}
        </section> : <section className="expedition-panel pixel-window">
          <h3>Снаряжение</h3>
          <p>{site.clue}</p>
          <p className="expedition-info"><span><Glyph name="flowerClock"/> {site.minutes} мин внутри</span><span><Glyph name="hedgePair"/> {site.crew} в отряде</span></p>
          {site.event && open && <p className="sighting-window">След виден ещё {clock(data.sighting.until-state.time)}. Чем раньше выход, тем выше шанс найти редкость.</p>}
          {!open && <p className="expedition-locked"><Glyph name="lock"/> {site.event ? 'След остыл. Место может появиться снова.'
            : 'Собери или произведи каждый отмеченный припас, чтобы открыть вылазку.'}</p>}
          {(!site.event || open) && <ul className="expedition-loadout">{supplies.map(([key,count]) =>
            <li key={key} className={stockCount(state,key) < count ? 'shortage' : ''}><Glyph name={known.has(key) ? GOODS[key].icon : 'lock'}/><span>{known.has(key) ? GOODS[key].label : 'Неизвестный припас'}
              {missing.includes(key) && <small>Ещё не получено из хозяйства</small>}</span><strong>{stockCount(state,key)}/{count}</strong></li>)}</ul>}
          {open && <>
            {!!samples.length && <GameSelect label="Задание полевой лаборатории" value={objective} onChange={setSample}
              options={[{value:'',label:'Обычная вылазка'},...samples.map(([key,item]) => ({
                value:key,label:`${item.label} · скидка ${item.discount} монет`,
              }))]}/>}
            <fieldset className="expedition-party"><legend>Кто пойдёт · {party.length}/{site.crew}</legend>{state.workers.map(worker => {
              const checked = party.includes(worker.id);
              return <label key={worker.id}><input type="checkbox" checked={checked}
                disabled={!checked && (!expeditionAvailable(worker) || party.length >= site.crew)}
                onChange={() => setParty(checked ? party.filter(value => value !== worker.id) : [...party,worker.id])}/>
                <HedgeSprite hedge={worker}/><span>{worker.name}</span></label>;
            })}</fieldset>
            <button type="button" className="pixel-button expedition-send" disabled={!ready}
              onClick={() => dispatch('sendExpedition',{site:id,ids:party,sample:objective || undefined})}>
              <Glyph name="track"/> Отправить экспедицию</button>
          </>}
        </section>}
        {history.length > 0 && <section className="expedition-panel pixel-window expedition-archive">
          <h3>Прошлые вылазки</h3>
          {[...history].reverse().map((entry,index) => <details key={`${entry.time}-${index}`} open={index === 0 && !trip || undefined}>
            <summary>{entry.lost ? 'Без находок' : 'Отряд вернулся'} · {entry.workers.join(', ')}</summary>
            {entry.log?.length ? <ExpeditionLog entries={entry.log} start={entry.log[0].at}/> : <p>{chapter(site,entry)}</p>}
            <Loot value={entry} site={site} mystery={mystery}/>
          </details>)}
          {hasDiscovery(state,id) && <p className="expedition-find"><Glyph name="gold"/> {mystery ? 'Отряд бережно хранит неизвестную находку.' : DISCOVERY_USE[id]}</p>}
        </section>}
        {hasResearch(state,'routineTrips') && !site.event && report && <section className="expedition-panel pixel-window">
          <h3>Повторные вылазки</h3>
          {order ? <><p>Группа выходит по расписанию, когда хватает припасов.</p>
            <button className="pixel-button mini" type="button" onClick={() => dispatch('setExpeditionOrder',{site:id,enabled:false})}>Остановить</button></>
            : <div className="expedition-supplies">
              <GameSelect label="Период" value={hours} onChange={setHours}
                options={EXPEDITION_BALANCE.routineHours.map(value => ({value,label:value < 1 ? `${value * 60} мин` : `${value} ч`}))}/>
              <GameSelect label="Оставлять на складе" value={reserve} onChange={setReserve}
                options={EXPEDITION_BALANCE.routineReserves.map(value => ({value,label:String(value)}))}/>
              <button className="pixel-button mini" type="button" disabled={party.length !== site.crew}
                onClick={() => dispatch('setExpeditionOrder',{site:id,ids:party,hours,reserve,enabled:true})}>Повторять с выбранной группой</button>
            </div>}
        </section>}
      </aside>
    </div>
  </dialog>;
}
