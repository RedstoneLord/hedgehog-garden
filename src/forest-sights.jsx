import { Tooltip } from './tooltip.jsx';

export const FOREST_SIGHTS = [
  { id:'bell', x:1240, y:2520, name:'Лесной колокол', detail:'Тропу здесь когда-то отмечали звоном. Верёвку давно забрал мох.' },
  { id:'oak', x:2200, y:3680, name:'Старый дуб', detail:'Под корнями спрятались жёлуди. Кто-то аккуратно сложил их по три.' },
  { id:'bridge', x:3190, y:3300, name:'Мостик через сухой ручей', detail:'Под мостиком вместо воды растёт папоротник.' },
  { id:'blind', x:5140, y:3650, name:'Вышка наблюдателя', detail:'Через узкое окошко видно, как река поворачивает на юг.' },
  { id:'stones', x:6420, y:650, name:'Камни с метками', detail:'На каждом камне одна и та же отметка. Только одна повёрнута к реке.' },
  { id:'hollow', x:7200, y:980, name:'Пень с дверцей', detail:'На двери мелом написано «Стучать тихо».' },
];

export function ForestSight({ sight, style }) {
  return <Tooltip label={sight.name} detail={sight.detail} tap><button type="button" className="map-item forest-sight" style={style} aria-label={sight.name}>
    <svg viewBox="0 0 44 40" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="#30483b" opacity=".55" d="M4 34h35v3H4z"/>
      {sight.id === 'bell' ? <>
        <path fill="#4b403a" d="M9 35V9h6v26zm20 0V9h6v26zM6 8h32v5H6z"/>
        <path fill="#9f7852" d="M10 14h3v20h-3zm20 0h3v20h-3zM9 8h26v2H9z"/>
        <path fill="#856951" d="M20 12h4v4h4v7h3v3H14v-3h2v-7h4zm0 15h4v4h-4z"/>
        <path fill="#dab679" d="M19 17h4v3h-4zm-2 6h11v2H17z"/>
      </> : sight.id === 'oak' ? <>
        <path fill="#56473b" d="M15 36V21h5V12h7v12h-3v12h6v2H11v-2z"/>
        <path fill="#44614b" d="M4 15h4V8h6V4h13v3h9v5h5v9h-5v4H10v-4H4z"/>
        <path fill="#83975d" d="M8 13h4V8h8V5h7v4h-8v6H8zm20-2h6v5h-6z"/>
        <path fill="#d1a767" d="M6 31h3v3H6zm29 1h3v3h-3z"/>
      </> : sight.id === 'bridge' ? <>
        <path fill="#746b55" d="M13 40v-4h4v-6h5v-6h4v-5h5v-6h6v-6h7v10h-4v7h-6v6h-6v6h-5v4z"/>
        <path fill="#4c4341" d="M1 27h5v-5h7v-5h17v5h8v5h5v7H1z"/>
        <path fill="#a38259" d="M3 28h5v-5h8v-4h12v4h8v5h6v3H3z"/>
        <path fill="#d0a775" d="M3 28h37v2H3zm10-7h18v2H13z"/>
      </> : sight.id === 'blind' ? <>
        <path fill="#53453f" d="M7 36V15h5v21zm25 0V15h5v21zM10 30h5v-3h5v-2h5v-3h5v5h-5v3h-5v2h-5v3h-5z"/>
        <path fill="#997854" d="M6 6h32v17H6zM11 7h3v11h-3zm19 0h3v11h-3z"/>
        <path fill="#564346" d="M3 4h38v4H3zm14 9h11v5H17z"/>
        <path fill="#cfa572" d="M8 21h28v3H8zm24 4h2v10h-2z"/>
      </> : sight.id === 'stones' ? <>
        <path fill="#566762" d="M3 35V23h4v-7h8v6h4v13zm16 0V12h4V7h9v7h4v8h5v13z"/>
        <path fill="#858e76" d="M7 23h3v-6h4v6h-3v9H7zm15-9h4V9h5v6h-5v15h-4z"/>
        <path fill="#c1a575" d="M27 18h6v2h-4v4h-2zm-16 8h4v2h-3v3h-1z"/>
      </> : <>
        <path fill="#644b41" d="M5 36v-7h4V13h5V9h15v4h5v16h5v7z"/>
        <path fill="#a37a55" d="M13 16h5v11h-5zm14 0h5v13h-5z"/><path fill="#d2ab78" d="M17 12h11v3H17z"/>
        <path fill="#513e42" d="M17 35V23h3v-4h7v4h3v12z"/>
        <path fill="#b58357" d="M20 34V24h7v10z"/><path fill="#f1ce83" d="M24 29h2v2h-2z"/>
        <path fill="#7e965e" d="M7 27h7v3H7zm26 5h5v3h-5z"/>
      </>}
    </svg>
  </button></Tooltip>;
}
