import { memo } from 'react';

const colors = {
  ruin:['#6b8191','#b9a988','#4b6854','#5e7653','#af8e64'],
  mill:['#7596a1','#dfbd8d','#697d66','#86935d','#c7ab78'],
  pass:['#617a9c','#e4c4a9','#758595','#8c98a0','#b4b0a5'],
  monolith:['#25273e','#6b657d','#334a4b','#394e41','#7c6b62'],
  greenhouse:['#77958d','#d8cda3','#617e62','#778a53','#ac985f'],
  cache:['#46617a','#b4a6a0','#546679','#6b7d86','#9e998d'],
  trail:['#343954','#9f8185','#395963','#4a7169','#b39c72'],
  camp:['#776c88','#e3a981','#6a676d','#807a54','#be9c70'],
};

function Landmark({ kind }) {
  if (kind === 'mill') return <>
    <path fill="#463e46" d="M34 100V86h2V65h2V52h3V38h5V27h25v6h6v8h5v14h2v16h3v15h2v14z"/>
    <path fill="#b7a083" d="M41 97V85h2V69h2V53h3V41h26v14h3v16h3v15h2v11z"/>
    <path fill="#8f7768" d="M69 41h5v14h3v16h3v15h2v11H65V82h2V61h2zM43 88h36v3H43z"/>
    <path fill="#e1c699" d="M46 53h7v3h-7zm-2 14h9v3h-9zm-1 12h9v3h-9zm26-19h8v3h-8z"/>
    <path fill="#734b49" d="M37 40h6v-7h6v-5h8v-7h9v7h9v6h6v6h5v5H37z"/>
    <path fill="#a96350" d="M43 38h7v-6h7v-6h8v4h6v4H60v5H43z"/>
    <path fill="#43343e" d="M52 97V82h4v-4h11v4h4v15z"/>
    <path fill="#806050" d="M57 85h9v12h-9z"/>
    <g transform="translate(60 48)"><g className="expedition-mill-sails">
      {[0,90,180,270].map(angle => <g key={angle} transform={`rotate(${angle})`}>
        <path fill="#493741" d="M-2 4v-39h-4v-15h17v39H2V4z"/>
        <path fill="#e2c998" d="M-3-47H8v31H1v-18h-4z"/>
        <path fill="#aa8261" d="M0-43h2v24H0zm5-4h2v29H5zm-8 8H8v2H-3zm0 6H8v2H-3z"/>
      </g>)}
      <path fill="#684c50" d="M-5-4H5V5H-5z"/><path fill="#e9bc77" d="M-2-2h4v4h-4z"/>
    </g></g>
  </>;
  if (kind === 'ruin') return <>
    <path fill="#413942" d="M13 98V56h10V45h12V33h12V21h18v12h10v13h12v10h12v42z"/>
    <path fill="#97755b" d="M20 96V57h67v39z"/><path fill="#705448" d="M58 57h29v39H58z"/>
    <path fill="#704643" d="M8 59h10V48h12V37h12V26h11V17h10v8h9v11h10v13h13v9h9v7H8z"/>
    <path fill="#ab6d57" d="M14 56h12v-9h11v-8h10V28h13v7H53v10H43v8H32v9H14zm48-21h9v8h9v8H68v-8h-6z"/>
    <path fill="#33323b" d="M43 96V70h18v26zm26-14V63h14v19z"/>
    <path fill="#e3b163" d="M72 80V66h8v14z"/><path fill="#745348" d="M75 66h2v14h-2zm-3 5h8v2h-8z"/>
    <path fill="#869254" d="M16 93h4v-7h5v4h4v6H15zm68-1h4v-5h6v-6h4v15H84z"/>
    <path fill="#c2ad85" d="M20 87h20v2H20zm42 4h15v2H62z"/>
  </>;
  if (kind === 'greenhouse') return <>
    <path fill="#3d594b" d="M6 96V52h9V43h13V31h13V19h32v12h12v12h12v9h9v44z"/>
    <path fill="#79aaa1" d="M10 92V55h10V43h13V31h12V23h24v12h12v11h12v9h9v37z"/>
    <path fill="#527f77" d="M64 23h5v12h12v11h12v9h9v37H64z"/>
    <path fill="#c4d9b3" d="M29 47h5V35h12v4h-8v12h-9zm20-19h14v4H49zm-33 31h21v4H16zm56-17h8v6h8v5H74v-5h-2z"/>
    <path fill="#584f43" d="M8 55h96v4H8zm16-12h4v49h-4zm17-15h4v64h-4zm27-4h4v69h-4zm20 21h4v47h-4z"/>
    <path fill="#31493e" d="M48 93V56h17v37z"/><path fill="#78a167" d="M12 90v-9h5v-7h7v11h8v-8h8v15H12zm62 1v-11h5v-11h6v8h7v8h9v7H74z"/>
    <path fill="#e7bd78" d="M16 79h4v4h-4zm18 1h4v4h-4zm61 6h4v4h-4z"/>
  </>;
  if (kind === 'pass') return <>
    <path fill="#455669" d="M0 100V72h8V60h8V47h7V31h9V15h9V2h11v16h7v16h8v20h7v7h8V47h7V34h10v-9h13v75z"/>
    <path fill="#6f7b88" d="M6 98V74h9V59h9V41h9V25h11V12h9v13h-6v19h-7v21h-9v33zM83 99V66h8V49h8V37h13v62z"/>
    <path fill="#dce6de" d="M33 25h11V12h9v13h-6v16h-8v-5h-6zm60 23h6V37h13v12h-9v7h-8z"/>
    <path fill="#b09c84" d="M45 98v-5h6v-6h7v-6h6v-6h6v-6h5v-5h8v4h3v7h-5v6h-5v6h-5v6h-5v5z"/>
    <path fill="#d1baa0" d="M54 95v-4h5v-6h6v-6h6v-5h5v-5h6v5h-4v5h-5v6h-6v6h-7v4z"/>
    <path fill="#4c4148" d="M54 89V49h3v40zm21-19V43h3v27z"/><path fill="#ae604f" d="M57 49h12v5h-4v3h-8zm21-6h10v5H78z"/>
    <path fill="#dce6de" d="M4 91h17v4H4zm18-17h10v3H22zm64 20h17v4H86z"/>
  </>;
  if (kind === 'cache') return <>
    <path fill="#414452" d="M4 97V76h8V61h9V43h11V31h12V21h30v9h14v15h10v16h9v36z"/>
    <path fill="#707881" d="M11 95V77h9V63h8V44h13V31h12V26h19v8h13v16h10v18h8v27z"/>
    <path fill="#b9c5c8" d="M22 62h9V45h12V32h12v-6h17v8h13v9H70v-5H54v6H42v11h-9v15H22z"/>
    <path fill="#453643" d="M24 95V68h7V55h10V44h31v9h10v14h7v28z"/>
    <path fill="#a48065" d="M35 95V68h7V55h25v8h8v12h5v20z"/>
    <path fill="#73574f" d="M43 57h4v38h-4zm12 0h4v38h-4zm10 8h4v30h-4z"/><path fill="#543e40" d="M33 72h45v6H33zm1 14h45v4H34z"/>
    <path fill="#ecbf81" d="M58 78h5v6h-5z"/><path fill="#d5ded7" d="M1 96h28v-4h9v8H1zm76 4v-7h12v-6h11v5h12v8z"/>
  </>;
  if (kind === 'monolith') return <>
    <path fill="#263139" d="M4 98V88h14v-8h9V23h8V12h8V4h36v11h6v61h10v10h12v12z"/>
    <path fill="#626476" d="M12 96v-6h12v-9h11V27h6V16h7V8h26v12h6v61h11v8h10v7z"/>
    <path fill="#464658" d="M69 13h5v8h6v60H66V29h3zm-35 66h33v10H24v-4h10z"/>
    <path fill="#91a184" d="M38 26h7V15h9v-5h13v4H54v6h-7v8h-9zm-5 53h7v-6h8v7h-6v5h-9zm40-18h5v17h-9v-5h4z"/>
    <path className="expedition-glimmer" fill="#e8b4ed" d="M56 31h3v9h8v3h-8v11h-3V43h-8v-3h8zm-7 22h3v5h-3zm13 1h4v4h-4z"/>
    <path fill="#4c535e" d="M47 76h16v9H47z"/><path fill="#a7a077" d="M17 90h9v3h-9zm67-1h13v4H84z"/>
  </>;
  if (kind === 'trail') return <>
    <path fill="#42646a" d="M0 78h19v-7h19v7h31v-9h17v6h26v24H0z"/>
    <path fill="#537d7f" d="M0 86h101v4H0zm13 8h32v3H13zm65 0h32v3H78z"/>
    <path fill="#493e43" d="M9 98v-7h7v-7h7v-7h7v-7h7v-7h7v-7h7v-7h25v7h-5v8h-5v8h-5v8h-5v9h-6v9z"/>
    <path fill="#b39a71" d="M12 96v-4h7v-7h7v-7h7v-7h7v-7h7v-7h7v-6h18v6h-5v7h-5v8h-5v8h-5v9h-6v7z"/>
    <path fill="#716051" d="M16 90h34v3H16zm8-9h33v2H24zm10-9h27v2H34zm8-8h23v2H42z"/>
    {[[18,53],[70,39],[89,55]].map(([x,y]) => <g key={x} transform={`translate(${x} ${y})`}>
      <path fill="#393b44" d="M0 29V-6h11V8H8V-3H3v32z"/>
      <path className="expedition-glimmer" fill="#f1cb84" d="M5 5h9v10H5z"/><path fill="#fff1b1" d="M8 8h3v4H8z"/>
    </g>)}
    <path fill="#71876a" d="M5 87V64h3v10h4v-8h2v22zm88 5V71h3v8h5V67h3v25z"/>
  </>;
  if (kind === 'camp') return <>
    <path fill="#514047" d="M5 97V80h7V68h9V55h10V43h10V33h15v10h10v12h10v13h10v12h8v17z"/>
    <path fill="#ad6953" d="M10 94v-12h9V69h8V56h10V44h12v-7h5v8h10v12h10v13h9v11h9v13z"/>
    <path fill="#d99b6d" d="M21 69h8V56h10V44h10v-7h5v10h-9v14H34v14h-9v11H12v-4h9z"/>
    <path fill="#604349" d="M36 94V79h7V64h6V53h6v11h6v14h8v16z"/>
    <path fill="#4e3d43" d="M83 95V48h3v47zm15 2V30h3v67z"/><path fill="#bf5551" d="M86 50h16v8H86zm15-19h11v7h-11z"/>
    <path fill="#aa8f66" d="M73 87h17v9H73zm19-6h15v15H92z"/><path fill="#54474a" d="M73 91h17v2H73zm23-6h2v10h-2z"/>
  </>;
  return <path fill="#bca67d" d="M38 95v-8h7V70h5v-8h7v-8h16v8h9v10h9v13h7v10z"/>;
}

export function LandmarkArt({ kind }) {
  return <svg className="landmark-art" viewBox="0 0 112 104" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="#263e38" opacity=".45" d="M6 91h95v5h8v4H3v-5h3z"/><Landmark kind={kind}/>
  </svg>;
}

function Tree({ x,y,tone,small }) {
  return <g transform={`translate(${x} ${y}) scale(${small ? .7 : 1})`}>
    <path fill="#413c3f" d="M-4 0v-33h8V0z"/>
    <path fill={tone} d="M-24-8v-7h7v-6h5v-8h4v-7h4v-9h8v9h4v7h4v8h5v6h7v7z"/>
    <path fill="#bac1a0" opacity=".22" d="M-14-15v-6h5v-8h4v-7h4v-7h4v14h-5v8h-5v6z"/>
  </g>;
}

function Interior({ kind }) {
  if (kind === 'ruin') return <>
    <path fill="#54404a" d="M0 0h320v119H0z"/><path fill="#755450" d="M0 33h320v4H0zm0 28h320v3H0zm0 27h320v4H0z"/>
    <path fill="#332c3b" d="M20 17h8v106h-8zm269 0h8v106h-8zM80 126h63v-8h-9v-10h-8v-10h-8v-11h-7v-12h-9v-9h-9v-9H80z"/>
    <path fill="#3a313d" d="M219 28h54v62h-54z"/><path fill="#d6a975" d="M224 34h43v50h-43z"/>
    <path fill="#7b584a" d="M244 35h3v48h-3zm-20 22h43v3h-43z"/><path fill="#dd9e65" opacity=".35" d="M225 86h43v12h-3v12h-3v12h-3v12h-65v-12h8v-12h8V98h8V86z"/>
    <path fill="#ac7e5f" d="M36 66h15v3H36zm0 13h21v3H36zm0 12h10v3H36z"/>
  </>;
  if (kind === 'mill') return <>
    <path fill="#50464b" d="M0 0h320v120H0z"/><path fill="#796450" d="M0 20h320v10H0zm39 0h9v100h-9zm231 0h9v100h-9z"/>
    <path fill="#9d856a" d="M23 106h274v8H23z"/><path fill="#392f3a" d="M143 22h15v70h-15z"/>
    <path fill="#8d7563" d="M109 84h11v-7h55v7h16v22h-87V91h5z"/><path fill="#bd9e7f" d="M112 84h68v6h-68z"/>
    <path fill="#c8aa85" d="M214 100V87h7v-8h12v8h6v13zm27 2V91h5v-5h14v6h5v10z"/>
    <path fill="#b49c76" d="M71 47h22v21H71z"/><path fill="#6b594a" d="M76 52h9v2h-9zm2 4h9v2h-9zm-3 6h12v2H75z"/>
  </>;
  if (kind === 'greenhouse') return <>
    <path fill="#455e57" d="M0 31h49V17H88V9h147v8h39v14h46v87H0z"/>
    <path fill="#8fae94" d="M9 36h48V23h37V14h133v9h39v13h46v64H9z"/>
    <path fill="#535950" d="M21 51h278v4H21zm38-27h6v81h-6zm47-9h5v78h-5zm55 0h4v87h-4zm54 0h4v78h-4zm48 9h6v81h-6z"/>
    {[20,72,223,267].map((x,i) => <g key={x} transform={`translate(${x} ${i%2 ? '96' : '111'})`}>
      <path fill="#3c6548" d="M0 8V0h6v-11h6v6h7v-9h9v11h6V8z"/><path fill="#9c6953" d="M2 8h28v12H2z"/>
      <path fill="#ebc67a" d="M6-5h4v4H6zm12-8h4v4h-4z"/>
    </g>)}
  </>;
  if (kind === 'camp') return <>
    <path fill="#854e4b" d="M0 0h320v91h-20V81h-20V71h-20V61h-20V51h-20V41h-20V31h-20V21h-20V11h-8v10h-20v10h-20v10H92v10H72v10H52v10H32v10H12v10H0z"/>
    <path fill="#c4815d" d="M0 0h320v10H140v8h-20v9h-20v9H80v9H60v9H40v9H20v9H0zm161 11h4v108h-4z"/>
    <path fill="#54424d" d="M21 107h62v17H21zm216-2h51v19h-51z"/>
    <path fill="#937154" d="M97 77h113v10H97zm8 10h7v39h-7zm92 0h7v39h-7z"/>
    <path fill="#d7b78b" d="M106 73h40v8h-40zm49-2h41v10h-41z"/>
    <path fill="#a45d53" d="M123 75h12v2h-12zm37 0h11v3h-11zm13-2h14v2h-14z"/>
  </>;
  return <>
    <path fill={kind === 'trail' ? '#50848a' : '#323140'} d="M0 101h29v-9h22v-9h47v9h78v-9h25v9h49v9h70v25H0z"/>
    {kind === 'cache' ? <>
      <path fill="#b1c4c9" d="M29 42h8v64h-8zm248-9h8v73h-8zM91 19h5v29h-5zm134 8h5v26h-5z"/>
      <path fill="#6d514d" d="M47 64h73v5H47zm0 19h73v6H47zm153-19h73v5h-73zm0 25h73v6h-73z"/>
      <path fill="#c29771" d="M52 72h26v11H52zm33 0h27v11H85zm126 5h22v12h-22zm28 0h27v12h-27z"/>
    </> : kind === 'monolith' ? <>
      <path fill="#74708b" d="M74 106V68h9V50h12v43h13v13zm138 0V72h7V49h11v43h15v14z"/>
      <path fill="#4f4b69" d="M126 110V82h8V66h48v15h10v29z"/>
      <path className="expedition-glimmer" fill="#ebaded" d="M151 70h4v9h11v4h-11v9h-4v-9h-11v-4h11z"/>
    </> : kind === 'trail' ? <>
      <path fill="#b49870" d="M143 77h33v5h-33zm-5 9h43v5h-43zm-10 13h62v5h-62z"/>
      <path className="expedition-glimmer" fill="#f3ce8b" d="M129 65h6v9h-6zm47-7h6v8h-6zm-16-21h5v7h-5z"/>
      <path fill="#598072" d="M25 100V72h3v15h7V66h4v19h5v15zm232 7V76h4v15h5V67h4v21h4v19z"/>
    </> : <path fill="#d1dcdb" d="M6 78h31v-9h16v11H40v8H6zm231-11h23v-9h19V46h13v12h-8v17h-23v5h-24z"/>}
  </>;
}

export const ExpeditionBackdrop = memo(function ExpeditionBackdrop({ kind, interior }) {
  const [sky,light,ridge,grass,path] = colors[kind];
  const snow = kind === 'cache' || kind === 'pass';
  return <svg className="expedition-backdrop" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges" aria-hidden="true">
    <path fill={sky} d="M0 0h320v180H0z"/>
    {interior ? <>
      <path fill={ridge} d={kind === 'trail' || kind === 'pass' ? 'M0 78h29V62h24V49h22V31h28v16h25v24h32v-8h37V31h27V17h30v32h29v18h37v113H0z'
        : 'M0 0h320v180H0z'}/>
      <path fill={grass} d="M0 123h320v57H0z"/>
      <path fill={sky} opacity=".45" d="M0 0h320v23H0zm0 47h320v4H0zm0 37h320v4H0zm0 55h320v4H0zm0 22h320v3H0z"/>
      <path fill={light} opacity=".26" d="M112 24h96v24h6v24h7v24h6v24h7v24H86v-24h6V96h7V72h6V48h7z"/>
      <Interior kind={kind}/>
      <path fill={path} d="M125 115h53v9h11v9h10v9h10v9h11v9h11v10h12v10H62v-10h11v-10h11v-9h11v-9h10v-9h10v-9h10z"/><path fill={light} opacity=".3" d="M117 131h72v3h-72zm-12 16h100v4H105zm-28 19h152v4H77z"/>
    </> : <>
      <path fill={light} opacity=".8" d="M204 19h18v3h5v5h4v17h-4v6h-6v4h-17v-4h-6v-6h-3V28h4v-6h5z"/>
      <path fill={light} opacity=".27" d="M20 40h42v4H20zm14-9h54v5H34zm200 17h55v4h-55zm20-8h35v4h-35z"/>
      <path fill={ridge} d="M0 104V64h29V52h16V41h24v12h26v12h17v-6h20V46h24V34h18v15h16v14h24v-8h30V40h27v12h19v11h30v41z"/>
      {snow && <path fill="#e5e3d1" d="M46 51V41h23v12h21v5H65v-5H53v4h-7zm110-5V34h18v15h16v6h-21v-8h-8v7h-14v-8zm88 9V40h27v12h19v8h-23v-7h-11v5h-12z"/>}
      <path fill={grass} d="M0 96h41v-9h40v-5h59v9h44v-5h52v5h84v89H0z"/>
      {[12,42,74,99,233,251,277,312].map((x,i) => <Tree key={x} x={x} y={106+i%4*4} small={i%3 === 1} tone={i%2 ? ridge : '#43584d'}/>)}
      <path fill={path} d="M121 113h62v7h24v8h17v11h-29v6h-9v6h-8v7h-13v7h-13v15H65v-11h21v-10h24v-14h21v-13h19v-9h-29z"/>
      <g transform="translate(110 37) scale(.86)"><Landmark kind={kind}/></g>
    </>}
    {Array.from({length:55},(_,i) => <path key={i} fill={i%3 ? light : ridge} opacity={i%3 ? '.28' : '.55'}
      d={`M${(i*71+17)%319} ${111+(i*23)%68}h${2+i%8}v${1+i%2}h-${2+i%8}z`}/>)}
    <path fill={ridge} opacity=".82" d="M0 143h12v-9h8v9h9v15h13v22H0zm320-4h-13v-11h-8v18h-10v11h-14v23h45z"/>
  </svg>;
});
