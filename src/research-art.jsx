import { memo } from 'react';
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

function DataCenter({active}) {
  return <>
    <path fill={ink} d="M3 32h3V13h4V9h15v3h9v-1h6v3h4v19h-2v3H6v-2H3z"/>
    <path fill="#667d82" d="M7 16h30v17H7zM11 11h13v3H11zm15 3h7v2h-7z"/>
    <path fill="#354a5b" d="M37 16h5v17h-5zM8 31h29v2H8z"/>
    <path fill="#a5c2bc" d="M8 16h28v2H8zM10 19h11v2H10zm13 0h11v2H23z"/>
    <path fill="#203841" d="M10 21h11v8H10zm13 0h11v8H23zm15-2h3v11h-3z"/>
    <path fill={active ? '#8be8c7' : '#4e716f'} d="M11 22h9v2h-9zm0 3h9v1h-9zm13-3h9v2h-9zm0 3h9v1h-9zm15-5h1v3h-1zm0 5h1v3h-1zM14 12h3v1h-3z"/>
    <path fill="#3c8582" d="M6 26h2v4h2v2H7v-1H5v-6h1z"/>
  </>;
}

function RobotCharger({active}) {
  return <>
    <path fill={ink} d="M6 31h4v-4h5V11h4V8h12v3h4v16h5v4h3v4H6z"/>
    <path fill="#62797e" d="M17 13h16v16H17zm-6 17h27v3H11z"/>
    <path fill="#adc4bd" d="M19 11h12v2H19zm-1 3h14v1H18zM12 30h25v1H12z"/>
    <path fill="#293e49" d="M20 17h10v9H20z"/>
    <path fill={active ? '#8be8c7' : '#4e716f'} d="M24 18h3v3h-2v3h-3v-4h2zm-9 12h3v1h-3zm16 0h3v1h-3z"/>
  </>;
}

function WaterTower({active}) {
  return <><path fill={ink} d="M12 8h4V4h16v3h5v15h-5v10h6v4H11v-4h5V22h-4z"/>
    <path fill={steel} d="M15 10h19v10H15zm4 11h3v11h-3zm9 0h3v11h-3zm-9-15h11v3H19z"/>
    <path fill={active ? '#66bed6' : '#7395a1'} d="M16 13h17v6H16z"/><path fill={pale} d="M17 11h14v2H17zm1 22h15v2H18z"/>
    <path fill="#425b67" d="M22 24h6v2h-6zm0 5h6v2h-6z"/></>;
}

const buildings = { tower:WaterTower, battery:Battery, statue:Statue, dataCenter:DataCenter, robotCharger:RobotCharger };
const bitmaps = import.meta.glob('./research-sprites/*.{png,webp}', { eager:true, query:'?inline', import:'default' });

export const ResearchStationArt = memo(function ResearchStationArt({ kind, active = false, icon = false, pairing = false, student }) {
  const className = icon ? 'project-sprite' : 'research-building-art';
  const sprite = bitmaps[`./research-sprites/${kind === 'fieldLab' ? 'lab' : kind === 'roadShelter' ? 'shelter' : kind}.png`];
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
});

const projectIcons = {
  strongRootstock:['graft',1,'tree'], greenhouseModern:['seed',1,'plotWide'], plantingRows:['soil',1,'plus'],
  seedNursery:['seed',1], loadingYard:['fastBasket',1,'storage'], waterTower:['tower'],
  overloadProtection:['generator',0,'check'], quickFixture:['work',1,'speed'], freightTerminals:['crate',1,'track'],
  mentoring:['hedge',1,'plus'], trainingSchedule:['trainer',0,'flowerClock'], masterSchool:['trainer',0,'arrowUp'],
  fieldLab:['fieldLab'], canteen:['bread',1,'heart'], roadsideShelter:['roadShelter'], exhibition:['flowers',0,'market'],
  estateFair:['square',0,'coin'], outageForecast:['flask',1,'check'], transferNetwork:['crate',1,'speed'],
  robotics:['dataCenter'], robotPlanning:['robotCharger'], robotNetwork:['dataCenter',0,'speed'], estateModel:['dataCenter',0,'group'],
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
