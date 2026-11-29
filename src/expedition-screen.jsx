import { useEffect, useRef, useState } from 'react';
import { AppleTree, BasketArt, Glyph, HedgeSprite } from './art.jsx';
import { expeditionAvailable, hasDiscovery, LANDMARKS } from './expeditions.js';
import { GOODS, stockCount } from './industry.js';
import { EXPEDITION_CROPS } from './orchard.js';
import { researchUnlocked } from './commission.js';
import { hasResearch } from './research.js';
import { GameSelect } from './game-select.jsx';
import { IndustryArt } from './industry-art.jsx';
import './expeditions.css';

const stone = '#666975', edge = '#3a3b48', timber = '#674e49', glow = '#f2c783';
export function LandmarkArt({ kind }) {
  return <svg className="landmark-art" viewBox="0 0 44 39" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="#243d34" opacity=".5" d="M1 33h41v4H1z"/>
    {kind === 'greenhouse' ? <>
      <path fill="#304a48" d="M3 35V17h5v-5h6V7h16v5h6v5h5v18z"/>
      <path fill="#74a196" d="M6 34V18h6v-5h5V9h10v4h6v5h5v16z"/>
      <path fill="#b3cfd0" d="M8 19h6v-5h5v4h-3v8H8zm13-8h5v4h5v3H21z"/>
      <path fill={timber} d="M5 22h35v2H5zm9-7h2v20h-2zm13-3h2v23h-2zm7 5h2v18h-2z"/>
      <path fill="#416639" d="M7 32h5v-3h4v5H7zm15-5h3v7h-5v-4h2zm12 2h4v5h-6v-3h2z"/>
    </> : kind === 'ruin' || kind === 'mill' ? <>
      <path fill={edge} d="M4 35V22h4v-5h4v-4h6V9h7v4h7v4h5v6h3v12z"/>
      <path fill={timber} d="M7 34V23h30v11z"/>
      <path fill={kind === 'mill' ? '#8a7777' : '#95594e'} d="M6 21h5v-4h6v-4h8v4h6v4h7v3H6z"/>
      <path fill="#c58768" d="M12 18h8v-3h3v2h-3v3h-8zm-4 6h26v2H8z"/>
      <path fill="#2e2a32" d="M15 27h7v8h-7zm13 0h6v4h-6z"/>
      <path fill={glow} d="M30 28h3v2h-3z"/>
      {kind === 'mill' && <path fill="#e4c394" d="M24 2h2v7h8v2h-8v8h-2v-8h-8V9h8z"/>}
    </> : kind === 'camp' || kind === 'trail' ? <>
      <path fill={edge} d="M4 34V29h4v-6h5v-6h4v-6h6v6h5v5h5v5h6v7z"/>
      <path fill={kind === 'trail' ? '#609182' : '#ab5d52'} d="M6 33v-3h5v-6h5v-6h5v-5h1v6h5v6h5v5h4v3z"/>
      <path fill={edge} d="M17 33v-7h4v-6h2v7h4v6z"/>
      <path fill={glow} d="M34 15h3v5h-3zm-28 7h3v4H6z"/>
    </> : <>
      <path fill={edge} d="M4 34v-7h6v-7h6v-6h3V5h11v9h4v9h6v11z"/>
      <path fill={stone} d="M7 33v-5h5v-6h7v-7h2V7h7v9h4v8h6v9z"/>
      <path fill="#9e9a9e" d="M21 8h5v3h-3v8h-3v-4h1zm-7 16h6v2h-6zm17 2h5v2h-5z"/>
      {kind === 'stone' && <path fill="#b48ecc" d="M24 14h2v4h2v2h-2v3h-2v-3h-2v-2h2z"/>}
      {kind === 'relic' && <path fill="#d8bd86" d="M17 20h2v-3h3v-3h6v3h4v4h4v3h-5v4H18v-2h-3v-4h2z"/>}
    </>}
  </svg>;
}

export function SightingArt({ event, worker }) {
  if (event.id === 'basket') return <span className="stray-basket-track"><span className="stray-basket"><BasketArt/></span></span>;
  if (event.id === 'giant') return <span className="sleeping-giant"><HedgeSprite hedge={{ quills:2, skin:0, hat:null, left:true }} sleeping/><i>zZ</i></span>;
  if (event.id === 'sinkhole') return <svg className="sinkhole-art" viewBox="0 0 65 30" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="#665345" d="M1 12h5V8h10V3h27v4h12v4h7v12h-9v4H17v-3H7v-4H1z"/>
    <path fill="#372d32" d="M7 12h11V7h26v4h12v9H44v4H19v-3H9z"/>
    <path fill="#231f2a" d="M14 15h11v-4h18v3h8v5H40v3H24v-3H14z"/>
  </svg>;
  if (event.id === 'arrows' || event.id === 'lanterns') return <span className={`sighting-trail ${event.id}`}>
    {[0,1,2].map(index => <i key={index} style={{'--index':index}}>{event.mark}</i>)}
  </span>;
  if (event.id === 'shadow' && worker) return <span className="sighting-shadow"><HedgeSprite hedge={worker} walking/></span>;
  if (event.id === 'snails') return <span className="numbered-snails">
    {[0,1,2,3].map(index => <span key={index} className="numbered-snail" style={{'--index':index}}>
      <i>{(event.roll * (index+3) + index*17) % 100}</i>
      <svg viewBox="0 0 22 14" shapeRendering="crispEdges"><path fill="#455746" d="M1 10h2V6h2V3h3V1h8v2h3v5h2v5H1z"/>
        <path fill="#a1895f" d="M6 9V4h9v2h2v4H6z"/><path fill="#dab17d" d="M9 4h4v2h-3v2H8V6h1z"/></svg>
    </span>)}
  </span>;
  if (event.id === 'walkingApples') return <span className="walking-apples">
    {[0,1,2,3,4].map(index => <span key={index} style={{'--index':index}}><Glyph name="apple"/></span>)}
  </span>;
  if (event.id === 'footprints') return <span className="phantom-prints">
    {[0,1,2,3,4,5].map(index => <i style={{'--index':index}} key={index}/>)}
  </span>;
  if (event.id === 'birdShadow') return <svg className="bird-shadow" viewBox="0 0 46 22" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="#233235a1" d="M0 10h7V7h13V4h3V1h3v3h4v3h10v3h6v4H33v2h-5v5h-5v-5h-7v-2H0z"/>
  </svg>;
  if (event.id === 'thieves') return <span className="apple-thieves">
    {[0,1,2].map(index => <span key={index} style={{'--index':index}}><HedgeSprite hedge={{ quills:index,skin:0,hat:'leaf' }} walking/><Glyph name="apple"/></span>)}
  </span>;
  if (event.id === 'dryRiver') return <span className="dry-river-art"/>;
  if (event.id === 'tournament') return <LandmarkArt kind="camp"/>;
  if (event.id === 'circle') return <span className="forest-circle">{[0,1,2,3,4].map(index =>
    <span key={index} style={{'--index':index}}><HedgeSprite hedge={{quills:1,skin:0,hat:'leaf'}}/></span>)}</span>;
  if (event.id === 'walker') return <span className="wandering-tree"><AppleTree fruit={1} point={event}/><i/><i/></span>;
  if (event.id === 'parade') return <span className="hedge-parade">{Array.from({length:13},(_,index) =>
    <span key={index} style={{'--index':index}}><HedgeSprite hedge={{quills:index%5,skin:index%4,left:false}} walking/></span>)}</span>;
  if (event.id === 'riderless') return <span className="riderless-tractor"><IndustryArt site={{kind:'tractor',left:false}}/></span>;
  if (event.id === 'scarecrow') return <svg className="sighting-scarecrow" viewBox="0 0 25 43" shapeRendering="crispEdges">
    <path fill="#58413b" d="M11 11h3v32h-3zM1 19h24v3H1z"/>
    <path fill="#8f5658" d="M5 18h15v11h-4v6H8v-6H5z"/>
    <path fill="#e1b26a" d="M8 10h10v8H8zM5 8h16v3H5zm5-5h7v6h-7z"/>
  </svg>;
  if (event.id === 'picnicBasket') return event.collected ? <HedgeSprite hedge={{quills:0,skin:0}}/> : <BasketArt/>;
  if (event.id === 'train') return event.collected ? null : <span className="meadow-train"><i/><i/><i/><i/></span>;
  if (event.id === 'cottage') return <span className="spare-cottage"><LandmarkArt kind="ruin"/></span>;
  if (event.id === 'reverseRain') return <span className="reverse-rain">{[0,1,2,3,4,5].map(index =>
    <i key={index} style={{'--index':index}}/>)}</span>;
  return null;
}

export function SightingScreen({ event, dispatch, onClose }) {
  const dialog = useRef(null);
  const start = 2 + (event?.roll ?? 0) % 7;
  const delta = 2 + (event?.roll ?? 0) % 4;
  useEffect(() => { const node = dialog.current; node.showModal(); return () => node.close(); },[]);
  return <dialog ref={dialog} className="expedition-dialog pixel-window" aria-label="Странствующий турнир"
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <header className="expedition-heading"><LandmarkArt kind="camp"/><h2>Странствующий турнир</h2>
      <button type="button" className="pixel-button mini" aria-label="Закрыть турнир" onClick={onClose}><Glyph name="close"/></button>
    </header>
    <div className="expedition-body">{event?.id !== 'tournament' ? <p>Участники уже свернули палатки.</p> : event.won
      ? <p>Победа! Награда — 125 монет и 28 яблок.</p> : <>
        <p>Продолжи последовательность.</p>
        <p>{[0,1,2,3].map(index => start+index*delta).join(' · ')} · ?</p>
        <div className="expedition-supplies">{(event.roll % 2 ? [4,5,6] : [2,3,4]).map(index => <button key={index} type="button" className="pixel-button"
          onClick={() => dispatch('playTournament',{guess:start+index*delta})}>{start+index*delta}</button>)}</div>
        {event.failedGuess && <p>Судья качает головой. Попробуй ещё раз.</p>}
      </>}</div>
  </dialog>;
}

export function ExpeditionScreen({ state, id, dispatch, onClose }) {
  const dialog = useRef(null);
  const [party, setParty] = useState([]);
  const [hours, setHours] = useState(1);
  const [reserve, setReserve] = useState(0);
  const site = LANDMARKS[id];
  const data = state.exploration;
  const trip = data?.active.find(item => item.site === id);
  const report = data?.reports[id];
  const order = data?.orders[id];
  const elapsed = trip?.until ? Math.max(0,Math.ceil((trip.until - state.time) / 1000)) : 0;
  const open = !site.event || data?.sighting?.id === site.event;
  const supplies = Object.entries(site.provisions);
  const ready = party.length === site.crew && party.every(workerId => expeditionAvailable(state.workers.find(worker => worker.id === workerId)))
    && supplies.every(([item, amount]) => stockCount(state,item) >= amount);
  useEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => { if (node.open) node.close(); };
  }, []);
  return <dialog ref={dialog} className="expedition-dialog pixel-window" aria-labelledby="expedition-title"
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <header className="expedition-heading"><LandmarkArt kind={site.kind}/>
      <div><h2 id="expedition-title">{site.name}</h2><p>{site.clue}</p></div>
      <button type="button" className="pixel-button mini" aria-label="Закрыть экспедицию" onClick={onClose}><Glyph name="close"/></button>
    </header>
    <div className="expedition-body">
      {trip && <div role="status" className="expedition-report"><strong>{trip.phase === 'waiting' ? 'Ёжики заканчивают текущую работу' :
        trip.phase === 'outbound' ? 'Ёжики в пути' : 'Ёжики возвращаются'}</strong>
        {trip.until && <span>{Math.floor(elapsed/60)}:{String(elapsed%60).padStart(2,'0')}</span>}
        <p>{trip.ids.map(workerId => state.workers.find(worker => worker.id === workerId)?.name).join(', ')}</p>
      </div>}
      {!trip && open && <>
        <p>{site.minutes} мин в одну сторону · Ёжиков в отряде {site.crew}</p>
        <div className="expedition-supplies">{supplies.map(([item, amount]) =>
          <span className={stockCount(state,item) < amount ? 'shortage' : ''} key={item}><Glyph name={GOODS[item].icon}/>{GOODS[item].label} {stockCount(state,item)}/{amount}</span>)}</div>
        <fieldset className="expedition-party"><legend>Кто пойдёт</legend>{state.workers.map(worker => {
          const checked = party.includes(worker.id);
          return <label key={worker.id}><input type="checkbox" checked={checked}
            disabled={!checked && (!expeditionAvailable(worker) || party.length >= site.crew)}
            onChange={() => setParty(checked ? party.filter(value => value !== worker.id) : [...party,worker.id])}/>
            <HedgeSprite hedge={worker}/><span>{worker.name}</span></label>;
        })}</fieldset>
        {party.length > 0 && <p>Выбранные ёжики закончат свои дела перед выходом и вернутся к прежней работе.</p>}
        <button type="button" className="pixel-button" disabled={!ready} onClick={() => dispatch('sendExpedition',{ site:id,ids:party })}>Отправить экспедицию</button>
      </>}
      {!open && !trip && <p>След остыл. Место ещё может появиться.</p>}
      {report && <div className="expedition-report">
        <strong>{report.lost ? 'Отряд вернулся без находок' : 'Последняя вылазка'}</strong>
        <p>{report.workers.join(', ')}. {report.lost ? 'Припасы потеряны. Ёжики отсыпаются.' : site.story}</p>
        {!report.lost && <div className="expedition-supplies">
          <span><Glyph name="coin"/>+{report.coins}</span>
          {Object.entries(report.supplies).map(([key,value]) => <span key={key}><Glyph name={GOODS[key].icon}/>{GOODS[key].label} +{value}</span>)}
          {report.seed && <span><Glyph name="seed"/>{EXPEDITION_CROPS[report.seed].seed} +2</span>}
        </div>}
      </div>}
      {hasDiscovery(state,id) && <p className="expedition-discovery"><Glyph name="gold"/>
        {site.specimen && !researchUnlocked(state) ? 'Неизвестная находка' : site.find}
      </p>}
      {hasResearch(state,'routineTrips') && !site.event && report && <div className="expedition-report">
        <strong>Повторные вылазки</strong>
        {order ? <><p>Группа выходит по расписанию, когда хватает припасов.</p>
          <button className="pixel-button mini" type="button" onClick={() => dispatch('setExpeditionOrder',{site:id,enabled:false})}>Остановить</button>
        </> : <div className="expedition-supplies">
          <GameSelect label="Период" value={hours} onChange={setHours}
            options={[{value:.5,label:'30 мин'},{value:1,label:'1 ч'},{value:2,label:'2 ч'}]}/>
          <GameSelect label="Оставлять на складе" value={reserve} onChange={setReserve}
            options={[0,10,25,50].map(value => ({value,label:String(value)}))}/>
          <button className="pixel-button mini" type="button" disabled={party.length !== site.crew}
            onClick={() => dispatch('setExpeditionOrder',{site:id,ids:party,hours,reserve,enabled:true})}>Повторять с выбранной группой</button>
        </div>}
      </div>}
    </div>
  </dialog>;
}
