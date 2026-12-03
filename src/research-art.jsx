import { Glyph } from './art.jsx';
import { TrainingScene } from './training-art.jsx';

const ink = '#262b3d';
const steel = '#57627a';
const pale = '#b8cbd1';

function Battery({ active }) {
  return <>
    <path fill={ink} d="M9 16h4v-5h7v5h8v-5h7v5h4v18H9z"/>
    <path fill={steel} d="M11 18h26v14H11zm4-6h3v4h-3zm15 0h3v4h-3z"/>
    <path fill="#528d8b" d="M13 20h22v9H13z"/><path fill="#a6d5c0" d="M14 21h20v2H14z"/>
    <path fill={ink} d="M16 24h15v3H16z"/><path fill={active ? '#b9ed8a' : '#6f936f'} d="M17 24h9v3h-9z"/>
    <path fill="#a6d5c0" d="M15 17h2v2h-2zm14 0h3v2h-3z"/>
  </>;
}

function Statue() {
  return <>
    <path fill={ink} d="M11 32h4v-6h4v-3h-5v-6h3v-5h4V8h4v3h4v4h4v5h-3v6h6v6h3v5H11z"/>
    <path fill={steel} d="M13 33h24v2H13zm4-6h17v5H17zm-1-9h3v-5h4v-3h2v4h5v5h-3v6h-8v-4h-3z"/>
    <path fill={pale} d="M17 27h17v2H17zm2-10h2v-3h3v3h4v3h-8v2h-2zm-6 16h23v1H13z"/>
    <path fill={ink} d="M25 17h2v2h-2z"/>
    <path fill="#66805d" d="M15 34h5v1h-5zm13-5h4v1h-4z"/>
  </>;
}

const buildings = { battery:Battery, statue:Statue };
const bitmaps = import.meta.glob('./research-sprites/*.{png,webp}', { eager:true, query:'?inline', import:'default' });

export function ResearchStationArt({ kind, active = false, icon = false, pairing = false, student }) {
  const className = icon ? 'project-sprite' : 'research-building-art';
  const sprite = bitmaps[`./research-sprites/${kind}.png`];
  if (sprite) {
    if (kind === 'trainer' && student?.train?.until && !icon) return <TrainingScene student={student} sprite={sprite}/>;
    const powered = active && bitmaps[`./research-sprites/${kind}-on.png`];
    const animated = active && !icon && bitmaps[`./research-sprites/${kind}-on.webp`];
    const picture = <picture className={pairing ? 'pairing-building' : className} data-kind={kind} data-active={active} aria-hidden="true">
      {animated && <source media="(prefers-reduced-motion: no-preference)" type="image/webp" srcSet={animated}/>}
      <img src={powered || sprite} alt="" width="48" height="39" draggable={false}/>
    </picture>;
    if (!pairing) return picture;
    return <span className={`${className} pairing-scene`} data-kind={kind} aria-hidden="true">{picture}
      <span className="picnic-hearts pairing-hearts"><i/><i/><i/></span>
    </span>;
  }

  const Building = buildings[kind];
  if (!Building) return null;
  return <svg aria-hidden="true" viewBox="0 0 48 39" shapeRendering="crispEdges"
    className={className} data-kind={kind} data-active={active}>
    {!icon && <path fill="#252e36" opacity=".32" d="M8 31h29v1h6v2h3v2h-6v2H10v-1H5v-2H2v-2h6z"/>}
    <Building active={active}/>
  </svg>;
}

const projectIcons = {
  irrigation:['pump'], wideSpray:['water',1], orchardCare:['graft',1], fieldTrials:['wheat',1], electricity:['generator'],
  metering:['table',1], battery:['battery'], waterwheel:['wheel'], wind:['turbine'], bearings:['handling',1],
  factoryEfficiency:['work',1], retrofit:['speed',1], modular:['storage',1], freight:['fastBasket',1], labExpansion:['lab'],
  training:['trainer'], advancedCourses:['arrowUp',1], mating:['mating'], recovery:['endurance',1],
  decoration:['bench'], frontage:['sign'], comfort:['shelter'], landscape:['flowers'], wardrobe:['wardrobe'],
  puzzle:['puzzle'], games:['play',1], chance:['chance'], recreation:['playset'],
  efficientPumps:['pump',0,'speed'], biofuel:['biofuel',1], poweredLoading:['basket',1,'speed'], lounge:['lounge'],
  lamps:['lamp'], festival:['square'], controls:['pole',0,'work'], fungiculture:['mushroom',1],
  rootBeds:['soil',1], fieldKitchen:['carrot',1], rootPreserves:['jam',1], orchardDrinks:['compote',1],
  copperSurvey:['copper',1], riverClay:['clay',1], quartzSurvey:['quartz',1],
  wetlandCrops:['marshBerry',1], farmGlass:['seed',1,'plotWide'], expandedBeds:['bed',1], rowHousing:['house',1,'plus'],
  routineTrips:['map',1], offlineShop:['flowerClock',1], offlineShop2:['shelves',1,'flowerClock'],
};

export function ProjectIcon({ project, kind }) {
  const [name, glyph, badge] = kind ? [kind] : projectIcons[project] ?? ['flask',1];
  return <span aria-hidden="true" className="project-icon">
    {glyph ? <Glyph name={name}/> : <ResearchStationArt kind={name} icon active/>}
    {badge && <Glyph name={badge} className="project-badge"/>}
  </span>;
}
