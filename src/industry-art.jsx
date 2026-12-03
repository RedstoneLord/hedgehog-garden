import { tintFoliage } from './terrain.js';
import { HedgeSprite, HouseArt, StorageArt } from './art.jsx';

export function MountainArt({ mine }) {
  return <svg viewBox="0 0 96 56" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="#465747" d="M1 49h9v-9h7V29h8V19h8V8h10V3h14v7h9v10h8v11h8v8h8v10h5v6H1z"/>
    <path fill="#657365" d="M10 49h9V38h8V26h8V13h9V7h12v8h10v10h7v13h10v12H10z"/>
    <path fill="#889080" d="M24 37h6V23h8v-9h7V8h11v7h6v5H48v9H37v8zm37 2h9v9h12v5H63z"/>
    <path fill="#526349" d="M10 47h11v-6h9v7h10v6H10zm60-10h9v7h7v7H70z"/>
    <path fill="#839451" d="M18 44h8v-4h5v4h6v4H18zm24-31h6V8h8v5h7v5H42zM75 43h7v4h6v4H75z"/>
    <path fill="#404941" d="M33 23h11v3H33zm29 4h12v3H62zM25 36h8v3h-8zm45 2h11v3H70zM43 49h20v4H43z"/>
    {mine && <>
      <path fill="#31262b" d="M29 53V36h5V26h9v-4h14v4h9v10h4v17z"/>
      <path fill="#19191e" d="M37 52V34h25v18z"/>
      <path fill="#7b4f36" d="M33 30h33v5H33zM36 35h6v17h-6zM58 35h6v17h-6z"/>
      <path fill="#aa794b" d="M34 30h31v2H34zM38 35h2v15h-2zm22 0h2v15h-2z"/>
      <path fill="#a29a77" d="M43 47h2v9h-3v-5h1zm11 0h2v4h1v3h1v2h-3v-5h-1zM43 52h13v2H43z"/>
      <path fill="#e8b768" d="M29 37h4v5h-4zm39 0h4v5h-4z"/>
    </>}
  </svg>;
}

export function WheatArt({ ripe, dry, point }) {
  const palette = tintFoliage(ripe ? { stalk:'#af762e', ear:'#e6ac45' } : { stalk:'#66804c', ear:'#90a261' }, ['stalk','ear'], point);
  return <svg viewBox="0 0 32 30" shapeRendering="crispEdges" aria-hidden="true">
    <path fill={dry ? '#806b47' : '#5b583a'} d="M3 21h25v3h3v3H1v-3h2z"/>
    {[6, 13, 20, 26].map((x, i) => {
      const top = [4, 1, 5, 8][i] + (ripe ? 0 : 6);
      return <g key={x}>
        <path fill={palette.stalk} d={`M${x} ${top}h2v24h-2z`}/>
        <path fill={palette.ear} d={`M${x-2} ${top+2}h6v3h-1v3h-4v-2h-1z M${x-2} ${top+9}h6v3h-2v3h-2v-2h-2z`}/>
        {ripe && <path fill="#ffe086" d={`M${x} ${top+2}h3v2h-3z M${x-1} ${top+9}h3v2h-3z`}/>}
      </g>;
    })}
  </svg>;
}

export function IndustryArt({ site, driver, operator }) {
  if (site.kind === 'truckStop') return <svg viewBox="0 0 52 38" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="#342e38" d="M4 33V17h4V9h34v8h6v17H4z"/><path fill="#987056" d="M7 18h38v13H7z"/>
    <path fill="#c49b78" d="M10 10h29v4H10zm-4 5h40v4H6z"/><path fill="#513b36" d="M12 22h12v10H12zm16 0h12v10H28z"/>
    <path fill="#dbb571" d="M13 24h9v3h-9zm17 0h8v3h-8z"/><path fill="#c4a590" d="M4 32h45v4H4z"/>
  </svg>;
  if (site.kind === 'riverPort') return <svg viewBox="0 0 52 38" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="#404c55" d="M3 28h7v-8h14v-7h4v-7h8v6h6v19h8v5H3z"/>
    <path fill="#9c7b5c" d="M6 29h41v4H6zm6-8h12v7H12zm16-8h12v17H28z"/>
    <path fill="#c3a781" d="M8 28h40v2H8zm22-16h10v3H30z"/><path fill="#668ba0" d="M29 15h8v7h-8z"/>
    <path fill="#71aab5" d="M4 34h17v2H4zm24 0h20v2H28z"/>
  </svg>;
  if (site.kind === 'house') return <HouseArt/>;
  if (site.kind === 'warehouse') return <StorageArt/>;
  if (site.riverMill) return <svg viewBox="0 0 68 53" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="#384d42" opacity=".5" d="M3 44h60v6H3z"/>
    <path fill="#533f39" d="M4 46V17h5v-6h6V6h26v5h6v6h5v29z"/>
    <path fill="#c29a68" d="M9 21h37v24H9z"/>
    <path fill="#996644" d="M9 26h37v2H9zm0 7h37v2H9zm0 7h37v2H9z"/>
    <path fill="#715b58" d="M3 15h7V9h7V5h24v5h8v5h5v7H3z"/>
    <path fill="#a28372" d="M8 15h7V9h7V6h18v4H24v5h-9v4H8z"/>
    <path fill="#493b32" d="M13 25h10v9H13zm16 4h10v17H29z"/>
    <path fill="#a9c8bc" d="M15 27h6v5h-6z"/>
    <path fill="#7ea9aa" d="M39 47h27v3H39zm14 4h12v2H53z"/>
    <g className={site.batch ? 'mill-wheel turning' : 'mill-wheel'}>
      <path fill="#493832" d="M49 24h10v2h4v4h3v10h-3v4h-4v2H49v-2h-4v-4h-3V30h3v-4h4z"/>
      <path fill="#a97146" d="M50 27h8v2h4v4h1v4h-1v4h-4v2h-8v-2h-4v-4h-1v-4h1v-4h4z"/>
      <path fill="#503d37" d="M49 30h10v10H49z"/>
      <path fill="#d5a366" d="M52 27h4v16h-4zM46 33h16v4H46z"/>
      <path fill="#64544f" d="M52 33h4v4h-4z"/>
    </g>
  </svg>;
  if (site.kind === 'mine') return <div className={`mine-scene${site.mineAt ? ' mining' : ''}`}>
    <MountainArt mine/>
    {site.mineAt && operator && <HedgeSprite hedge={operator} className="mining-hedge"/>}
    {site.mineAt && <span className="coal-debris" aria-hidden="true"><i/><i/><i/></span>}
  </div>;
  if (site.kind === 'tractor') return <div className={`tractor-art${site.trip ? ' driving' : ''}${site.left === false ? ' mirror' : ''}`}>
    {driver && <div className="tractor-driver"><HedgeSprite hedge={{ ...driver, left: true }}/></div>}
    <svg viewBox="0 0 49 34" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="#302835" d="M2 29h42v4H2zM7 20h38v6H7zM8 4h4v14H8zm25 0h3v17h-3z"/>
      <path fill="#9f3938" d="M4 19h3v-6h5v-3h13v3h5v9h11v-8h5v12H4z"/>
      <path fill="#d55143" d="M7 14h21v7H5v-3h2zm28-2h10v3H34z"/>
      <path fill="#f77e5a" d="M10 13h15v2H10zM37 12h8v2h-8z"/>
      <path fill="#f7d584" d="M5 16h4v3H5z"/>
      <path fill="#514044" d="M14 17h2v4h-2zm4 0h2v4h-2zm4 0h2v4h-2z"/>
      {[[13, 26, 6], [36, 24, 9]].map(([x, y, size]) => <g className="tractor-wheel" style={{ transformOrigin: `${x}px ${y}px` }} key={x}>
        <path fill="#302835" d={`M${x-size+2} ${y-size}h${size*2-4}v2h2v${size*2-4}h-2v2h-${size*2-4}v-2h-2v-${size*2-4}h2z`}/>
        <rect x={x-size/2} y={y-size/2} width={size} height={size} fill="#918782"/>
        <rect x={x-size/3} y={y-size/3} width={size*.67} height={size*.67} fill="#63606b"/>
        <rect x={x} y={y-1} width="2" height="2" fill="#ceaf89"/>
      </g>)}
    </svg>
  </div>;
  return <div className={`workshop-scene${site.batch ? ' making' : ''}`}>
  <svg viewBox="0 0 68 53" shapeRendering="crispEdges" aria-hidden="true" className={site.batch ? 'working-shop' : ''}>
    <path fill="#354338" opacity=".35" d="M4 45h56v3h6v5H0v-4h4z"/>
    <path fill="#584142" d="M4 48V22h7v-7h9V9h9V6h22v6h9v7h5v29z"/>
    <path fill={site.level === 3 ? '#82837a' : '#c59964'} d="M10 24h48v23H10z"/>
    <path fill={site.level === 3 ? '#6e6e69' : '#9b674e'} d="M10 30h48v2H10zm0 7h48v2H10zm0 7h48v2H10z"/>
    <path fill={site.level === 3 ? '#374651' : '#934b43'} d="M3 21h7v-5h9v-6h9V7h24v6h8v6h7v7H3z"/>
    <path fill={site.level === 3 ? '#596c76' : '#c16c50'} d="M7 21h10v-5h7v-4h7V8h20v5H34v5H24v5H7z"/>
    <path fill="#503b39" d="M16 29h14v11H16zm22 0h13v19H38z"/>
    <path fill={site.batch ? '#f7bf66' : '#a2bb9e'} d="M18 31h10v7H18z"/>
    <path fill="#714d43" d="M22 31h2v7h-2zm18 1h9v16h-9z"/>
    <path fill="#d3af76" d="M39 47h12v2H39zM46 40h2v2h-2z"/>
    <path fill="#694843" d={site.level === 3 ? 'M45 2h10v18H45zM56 4h8v17h-8z' : 'M47 5h6v13h-6z'}/>
    <path className="workshop-smoke" fill="#d5c0ad" d="M47 1h5v2h-5zM52 0h7v2h-7z" />
    {site.level >= 2 && <path fill="#eab074" d="M11 26h7v2h-7zM54 26h6v2h-6z"/>}
  </svg>
    {site.batch && operator && <HedgeSprite hedge={operator} className="making-hedge"/>}
  </div>;
}

export function TerminalVehicle({ferry}) {
  return <svg viewBox="0 0 56 26" shapeRendering="crispEdges" aria-hidden="true">
    {ferry ? <><path fill="#34435a" d="M3 16h52v5h-5v4H8v-3H3z"/><path fill="#9ab2bc" d="M8 15h30V9h5V3h7v12h4v6H8z"/>
      <path fill="#709e9e" d="M18 10h14v7H18zm25-4h5v7h-5z"/><path fill="#ecd49c" d="M10 16h42v2H10z"/></>
      : <><path fill="#303038" d="M2 5h32v4h12v4h6v8H2zM9 19h8v6H9zm31 0h8v6h-8z"/>
      <path fill="#b87848" d="M3 6h30v13H3z"/><path fill="#933f4b" d="M34 10h10v4h6v5H34z"/><path fill="#9eb1c1" d="M38 11h6v4h-6z"/></>}
  </svg>;
}
