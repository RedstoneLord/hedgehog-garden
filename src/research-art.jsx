import { Glyph } from './art.jsx';

const ink = '#262b3d';
const steel = '#57627a';
const pale = '#b8cbd1';
const rust = '#a65c52';
const wood = '#925934';
const amber = '#ffd371';
const teal = '#68b9bb';

function BuildingLab({ active }) {
  return <>
    <path fill={ink} d="M4 14 14 9h6V7h9v2l14 5v17l-12 6H4zM23 1h2v6h-2zM26 3h5v2h-5z"/>
    <path fill="#4b526b" d="m8 14 14-5h9l10 5-11 4H7z"/>
    <path fill="#7394ae" d="m11 13 14-4h6l8 3-11 4H9z"/>
    <path fill="#3b607a" d="M25 10h5l7 3-12 3h-6z"/>
    <path fill="#b4c9cb" d="M6 17h24v17H6z"/>
    <path fill="#688496" d="m30 17 11-4v17l-11 5z"/>
    <path fill={rust} d="M6 19h24v2H6zm24 0 11-4v2l-11 4zM6 30h24v2H6zm24 0 11-4v2l-11 4z"/>
    <path fill="#2a4559" d="M9 22h10v7H9zm13 0h5v12h-5zm10-2 6-2v7l-6 2z"/>
    <path fill={active ? '#eddd95' : '#7ec7ca'} d="M10 23h8v5h-8zm23-2 4-2v5l-4 2z"/>
    <path fill="#3d708c" d="M13 22h1v7h-1zm11 3h2v4h-2z"/>
    <path fill="#e3d0aa" d="M20 33h9v2h-9zM23 2h2v3h-2z"/>
    <path fill="#35424c" d="M15 12h2v2h-2zm15 11h1v7h-1z"/>
    {active && <path fill={amber} d="M28 2h2v2h-2zM17 26h1v1h-1z"/>}
  </>;
}

function Lantern({ active }) {
  return <>
    <path fill={ink} d="M22 1h4v4h3v3h4v3h2v12h-3v3h-4v9h5v3H15v-3h5v-9h-4v-3h-3V11h2V8h4V5h3z"/>
    <path fill={steel} d="M21 25h6v11h-6zm-4 11h14v1H17zM17 10l5-5h4l5 5z"/>
    <path fill={pale} d="M22 27h2v8h-2zm-3 8h9v1h-9z"/>
    <path fill={rust} d="M15 9h18v2H15zM23 2h2v3h-2z"/>
    <path fill={active ? '#ffad4d' : '#766449'} d="M16 12h4v10h-4zm6 0h10v10H22z"/>
    <path fill={active ? amber : '#a38356'} d="M24 13h6v8h-6z"/>
    {active && <path fill="#fff2a8" d="M27 17h2v4h-2zM15 14h1v5h-1z"/>}
  </>;
}

function Generator({ active }) {
  return <>
    <path fill={ink} d="M5 16h5v-4h8V7h5v5h16l4 6v16H5z"/>
    <path fill={steel} d="M7 19h8v12H7zM38 15l3 5v11h-8V18zM19 8h3v9h-3z"/>
    <path fill={rust} d="M10 15h27l-4 5H9zm7 6h15v10H17z"/>
    <path fill="#dfa072" d="M13 16h21v1H13zm5 6h10v2H18z"/>
    <path fill={ink} d="M20 25h11v2H20zm0 3h11v2H20zM8 24h6v5H8zM9 33h5v2H9zm25 0h5v2h-5z"/>
    <path fill={active ? amber : '#8b765b'} d="M9 25h4v2H9zm25-4h4v2h-4z"/>
  </>;
}

function Pump({ active }) {
  return <>
    <path fill={ink} d="M6 25h8v-6h5v-6h6V8h10v6h-6v7h7v11H6z"/>
    <path fill={steel} d="M7 27h28v4H7zm8-6h11v6H15zm6-7h6v8h-6zM26 9h8v4h-8z"/>
    <path fill={teal} d="M16 22h7v4h-7zm6-7h3v5h-3zm5-5h6v1h-6z"/>
    <path fill="#99bfcf" d="M7 27h26v1H7z"/>
    {active && <path fill="#9bdeed" className="pump-droplets"
      d="M34 12h3v1h-3zm4 1h3v1h-3zm4 2h2v2h-2zm-5 2h2v2h-2zm2 4h2v2h-2zm5-2h2v1h-2z"/>}
  </>;
}

function Wheel() {
  return <>
    <path fill="#54878e" d="M4 28h37v7H4z"/><path fill="#78afae" d="M4 29h8v1H4zm28 3h8v1h-8zm-18 2h10v1H14z"/>
    <path fill={ink} d="M16 7h16v4h5v5h4v11h-4v5h-5v4H16v-4h-5v-5H7V16h4v-5h5z"/>
    <path fill={wood} d="M17 10h14v3h4v4h3v9h-3v4h-4v3H17v-3h-4v-4h-3v-9h3v-4h4z"/>
    <path fill={ink} d="M17 15h14v3h3v7h-3v3H17v-3h-3v-7h3z"/>
    <path fill="#c58d5d" d="M22 10h4v23h-4zM10 20h28v4H10zM14 14h4v4h-4zm16 0h4v4h-4zm-16 12h4v4h-4zm16 0h4v4h-4z"/>
    <path fill={pale} d="M23 21h2v2h-2z"/>
  </>;
}

function Turbine({ active }) {
  return <>
    <path fill={ink} d="M20 14h7l2 19h6v4H13v-4h5z"/>
    <path fill={steel} d="M21 16h4l2 18h-8z"/><path fill={pale} d="M22 18h2v15h-3zM16 34h16v2H16z"/>
    <g className={active ? 'turbine-rotor' : undefined}>
      <path fill={ink} d="M21 13V3l3-2h4v5l-2 8 11 4 3 5-5 1-11-7-7 10-5 2-1-4 9-12z"/>
      <path fill="#9fb7c1" d="M22 13V4l4-2-1 4-1 8 12 5 2 3-3 1-12-7-7 10-3 1v-2l8-11z"/>
      <path fill={steel} d="M21 12h5v5h-5z"/><path fill="#d1e2db" d="M22 13h3v3h-3z"/>
    </g>
  </>;
}

function Pole() {
  return <>
    <path fill={ink} d="M21 4h6v7h10v5H27v19h5v2H16v-2h5V16H11v-5h10z"/>
    <path fill={wood} d="M22 5h4v30h-4zm-10 7h24v3H12z"/>
    <path fill="#c18660" d="M22 6h2v29h-2zm-9 7h22v1H13z"/>
    <path fill={pale} d="M12 8h4v4h-4zm19 0h4v4h-4zm-9 0h4v3h-4z"/>
    <path fill={steel} d="M17 35h14v2H17z"/>
  </>;
}

function Battery({ active }) {
  return <>
    <path fill={ink} d="M9 16h4v-5h7v5h8v-5h7v5h4v18H9z"/>
    <path fill={steel} d="M11 18h26v14H11zm4-6h3v4h-3zm15 0h3v4h-3z"/>
    <path fill="#528d8b" d="M13 20h22v9H13z"/><path fill="#a6d5c0" d="M14 21h20v2H14z"/>
    <path fill={ink} d="M16 24h15v3H16z"/><path fill={active ? '#b9ed8a' : '#6f936f'} d="M17 24h9v3h-9z"/>
    <path fill="#a6d5c0" d="M15 17h2v2h-2zm14 0h3v2h-3z"/>
  </>;
}

function Bench({ lounge = false }) {
  return <>
    <path fill={ink} d="m6 16 27-6 6 2v9l3 4-3 7-4 1v-5l-21 5v4h-4v-7l-4-2z"/>
    <path fill={wood} d="m8 17 25-6 4 2v7l-25 6-4-2zm4 10 25-6 3 3-25 7z"/>
    <path fill="#c58c59" d="m9 18 26-6 1 2-26 6zm1 4 26-6v2l-26 6zm5 6 23-6 1 2-23 6z"/>
    <path fill={steel} d="M6 21h3v7h4v8h-2v-7H8v-3H6zm31-4h2v6h3v3h-4v5h-2v-6h3v-2h-2z"/>
    {lounge && <path fill="#b06780" d="m13 23 8-2 5 3-7 2zM23 21l10-2 4 3-10 2z"/>}
  </>;
}

function Flowers({ square = false }) {
  return <>
    <path fill="#4e433e" d={square ? 'm3 26 19-10 23 9-22 11z' : 'M8 26h5l3-4h16l3 4h5v6H8z'}/>
    <path fill="#728455" d="m11 27 9-6h11l6 7-8 4H17z"/>
    <path fill="#3d6248" d="M14 21h2v8h-2zm10-6h2v13h-2zm9 6h2v9h-2zm-13 4h2v4h-2z"/>
    <path fill="#e092b1" d="M12 16h6v6h-6zm17 2h7v5h-7z"/>
    <path fill={amber} d="M21 12h7v7h-7zm-8 6h3v2h-3zm19 2h2v2h-2z"/>
    <path fill="#c2abde" d="M17 23h5v4h-5zm16-9h5v5h-5z"/>
    {square && <path fill="#d4b58d" d="m2 26 10-5 1 2-7 4 15 7 19-9-5-2 1-2 8 4-23 12z"/>}
  </>;
}

function GardenPath() {
  return <>
    <path fill="#6e6559" d="m3 29 31-13 11 5-30 15z"/>
    <path fill="#b7a07f" d="m6 29 9-4 7 3-9 5zm11-5 8-3 7 3-8 4zm10-4 7-3 8 4-8 3z"/>
    <path fill="#d0b39a" d="m7 29 8-3 3 1-9 4zm12-5 6-3 3 2-8 3zm10-4 6-2 3 1-7 3z"/>
  </>;
}

function GardenFence() {
  return <>
    <path fill="#50362f" d="m5 24 38-10v4L5 29zm0 7 38-10v3L5 35z"/>
    <path fill={wood} d="m6 24 36-9v2L6 27zm0 7 36-10v2L6 33z"/>
    {[5,16,27,38].map((x,index) => <path key={x} fill="#b88961" d={`M${x} ${20-index*3}l2-3 2 2v15l-4 1z`}/>)}
  </>;
}

function Trainer() {
  return <>
    <path fill="#705344" d="m3 25 20-8 22 8-20 12z"/><path fill="#c29c6e" d="m5 25 18-7 19 7-17 9z"/>
    <path fill={ink} d="M9 11h4v17H9zm17-5h4v16h-4zm-16 7 18-6v3l-18 6zM23 27h9v5h-9zM35 23h5v6h-5z"/>
    <path fill={pale} d="M10 12h2v15h-2zm17-5h2v14h-2zm-15 7 15-5v1l-15 5z"/>
    <path fill={rust} d="M24 27h7v3h-7zm12-3h3v4h-3z"/>
  </>;
}

function FamilyHouse() {
  return <>
    <path fill={ink} d="M6 20 19 9l11 3 13 9v11l-14 5H6z"/>
    <path fill="#8b6566" d="M7 22h22v13H7zm22 0 12-3v12l-12 4z"/>
    <path fill="#a65358" d="M5 20 19 10l11 3 12 7-13 5z"/>
    <path fill="#d47b70" d="M8 19 19 11l7 2-11 8z"/>
    <path fill="#e7be83" d="M9 24h6v5H9zm12 0h6v10h-6zm12 0 4-1v4l-4 1z"/>
    <path fill="#63504d" d="M22 27h4v7h-4zM11 24h1v5h-1z"/>
  </>;
}

function Wardrobe() {
  return <>
    <path fill={ink} d="M10 14 19 8h16l5 5v20l-7 4H10z"/>
    <path fill="#986c71" d="M12 14h21v21H12zm21 0 5-3v20l-5 3z"/>
    <path fill="#c28d83" d="m12 14 8-5h15l3 2-6 4z"/>
    <path fill="#5c4a64" d="M14 16h7v15h-7zm9 0h8v15h-8z"/>
    <path fill={pale} d="M15 17h5v13h-5z"/>
    <path fill="#c3afca" d="M16 17h3l-3 4zm8 3h6v2h-6zm0 5h6v2h-6z"/>
    <path fill={amber} d="M21 22h2v4h-2z"/>
  </>;
}

function Table({ mode }) {
  return <>
    <path fill={ink} d="m7 20 20-8 15 7v9l-4 1v7h-4v-8l-15 5v4h-4v-6l-8-4z"/>
    <path fill={wood} d="m8 20 19-7 14 6-21 9z"/>
    <path fill="#cf9462" d="m9 20 18-6 12 5-19 7z"/>
    <path fill="#6d5149" d="m8 22 12 6 21-8v5l-21 7-12-5zM16 31h2v5h-2zm19-4h2v8h-2z"/>
    {mode === 'chance' ? <>
      <path fill={amber} d="M23 16h5v4h-5zm-8 4h5v3h-5zm12 0h4v2h-4z"/>
      <path fill={rust} d="M24 17h2v1h-2zm-7 4h2v1h-2z"/>
    </> : <path fill={mode === 'playset' ? '#d4a1bb' : '#96c2b9'} d="m14 20 11-4 8 3-11 5z"/>}
    {mode !== 'chance' && <path fill={ink} d="M20 19h2v2h-2zm5-1h2v2h-2zm-1 3h2v2h-2z"/>}
  </>;
}

function Sign() {
  return <>
    <path fill={ink} d="M21 6h6v7h10l5 7-5 7H27v10h-6V27H9V13h12z"/>
    <path fill={wood} d="M22 7h4v29h-4zM11 15h25l4 5-4 5H11z"/>
    <path fill="#daaf72" d="M12 16h23l3 4-3 4H12z"/>
    <path fill="#915555" d="M16 19h13v-2l5 3-5 3v-2H16z"/>
  </>;
}

function Shelter() {
  return <>
    <path fill={ink} d="M4 17 29 8l14 7v8l-4 1v12h-4V24l-20 6v7h-4V29l-7-4z"/>
    <path fill="#497c74" d="m6 18 23-9 13 6-21 11-15-4z"/>
    <path fill="#77ae90" d="m9 17 7-2 11 7-7 3zm10-3 7-3 10 7-7 3z"/>
    <path fill={pale} d="m29 10 10 5-3 2-10-6zM12 26h2v10h-2zm24-4h2v13h-2z"/>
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

const buildings = {
  lab:BuildingLab, lamp:Lantern, generator:Generator, pump:Pump, pole:Pole, battery:Battery, wheel:Wheel,
  turbine:Turbine, bench:Bench, lounge:() => <Bench lounge/>, flowers:Flowers, square:() => <Flowers square/>,
  gardenPath:GardenPath, gardenFence:GardenFence, trainer:Trainer, mating:FamilyHouse, wardrobe:Wardrobe,
  puzzle:() => <Table mode="puzzle"/>, chance:() => <Table mode="chance"/>, playset:() => <Table mode="playset"/>,
  shelter:Shelter, sign:Sign, statue:Statue,
};

export function ResearchStationArt({ kind, active = false, icon = false }) {
  const Building = buildings[kind];
  if (!Building) return null;
  return <svg aria-hidden="true" viewBox="0 0 48 39" shapeRendering="crispEdges"
    className={icon ? 'project-sprite' : 'research-building-art'} data-kind={kind} data-active={active}>
    {!icon && <path fill="#252e36" opacity=".32" d="m2 33 20-7 24 6-9 6H10z"/>}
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
