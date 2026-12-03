import { HedgeSprite } from './art.jsx';

const ink = '#292a3c';
const steel = '#677993';
const light = '#abc5cb';
const wood = '#956749';
const gold = '#e9b46b';

export const TRAINING_EXERCISES = {
  speed: 'Беговая дорожка',
  strength: 'Подъём гантели',
  endurance: 'Подъёмы на тумбу',
  dexterity: 'Жонглирование',
  handling: 'Укладка ящиков',
  foraging: 'Поиск по запаху',
};

function Crate({ x, y }) {
  return <g transform={`translate(${x} ${y})`}>
    <path fill={ink} d="M0 0h8v8H0z"/>
    <path fill={wood} d="M1 1h6v6H1z"/>
    <path fill={gold} d="M1 1h6v1H1zm1 4h4v1H2z"/>
    <path fill={ink} d="M3 3h2v1H3z"/>
  </g>;
}

function Pot({ x, sprout }) {
  return <g transform={`translate(${x} 23)`}>
    <path fill={ink} d="M0 4h8v4H7v4H1V8H0z"/>
    <path fill={wood} d="M1 5h6v3H6v3H2V8H1z"/>
    <path fill={gold} d="M1 5h6v1H1z"/>
    {sprout && <path fill="#94b878" d="M3 1h1v2h1V0h2v3H5v2H3V3H1V1z"/>}
  </g>;
}

const platforms = {
  speed: <>
    <path fill={ink} d="M8 28h26v-8h8v5h-3v10H8z"/>
    <path fill={steel} d="M9 29h29v5H9zm28-8h4v3h-4z"/>
    <path fill={light} d="M38 21h2v1h-2z"/>
    <path fill="#343d50" d="M10 29h25v3H10z"/>
    <path className="training-belt" fill={light} d="M11 30h2v1h-2zm7 0h2v1h-2zm7 0h2v1h-2zm7 0h2v1h-2z"/>
  </>,
  strength: <>
    <path fill={ink} d="M7 29h33v6H7z"/>
    <path fill="#7b5766" d="M8 30h31v4H8z"/>
    <path fill="#b77e81" d="M9 30h29v1H9z"/>
  </>,
  endurance: <>
    <path fill={ink} d="M9 30h12v-4h18v9H9z"/>
    <path fill={wood} d="M10 31h12v-4h16v7H10z"/>
    <path fill={gold} d="M11 31h10v1H11zm12-4h14v1H23z"/>
  </>,
  dexterity: <>
    <path fill={ink} d="M9 29h31v6H9z"/>
    <path fill="#527e77" d="M10 30h29v4H10z"/>
    <path fill="#99ba8a" d="M12 30h25v1H12zm0 2h2v2h-2zm22 0h2v2h-2z"/>
  </>,
  handling: <><Crate x={34} y={27}/><Crate x={27} y={27}/></>,
  foraging: <><Pot x={22}/><Pot x={30} sprout/><Pot x={38}/></>,
};

const movements = {
  strength: <g className="training-lift">
    <path fill={ink} d="M24 24h4v2h5v-2h4v7h-4v-2h-5v2h-4z"/>
    <path fill={steel} d="M25 25h2v5h-2zm9 0h2v5h-2z"/>
    <path fill={light} d="M28 27h5v1h-5z"/>
  </g>,
  dexterity: <>
    {['#ef8b67','#b9ce7a','#9cc9d7'].map((color,index) => <g key={color} className="training-ball" style={{'--ball-delay': `-${index*.5}s`}}>
      <path fill={ink} d="M27 21h4v4h-4z"/><path fill={color} d="M28 22h2v2h-2z"/>
    </g>)}
  </>,
  handling: <g className="training-box"><Crate x={24} y={25}/></g>,
  foraging: <path className="training-scent" fill="#e2df8d" d="M29 22h2v2h-2zm4-3h2v2h-2zm3-4h2v2h-2z"/>,
};

export function TrainingScene({ student, sprite }) {
  const stat = student.train.stat;
  return <span className="research-building-art training-scene" data-kind="trainer" data-training={stat} aria-hidden="true">
    <img src={sprite} alt="" width="48" height="39" draggable={false}/>
    <svg className="training-platform" viewBox="0 0 48 39" shapeRendering="crispEdges">{platforms[stat]}</svg>
    <span className="training-student"><HedgeSprite hedge={{...student,left:false}} walking={['speed','endurance','foraging'].includes(stat)}/></span>
    {movements[stat] && <svg className="training-movement" viewBox="0 0 48 39" shapeRendering="crispEdges">{movements[stat]}</svg>}
  </span>;
}
