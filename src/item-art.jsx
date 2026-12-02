const shapes = {
  copper: [
    ['#50303a','M2 7h3V4h5v2h4v3h1v4H2v-2H1V8h1z'],
    ['#b56341','M3 8h3V5h3v2h4v3h1v2H3z'],
    ['#f4af72','M6 5h3v2H6zM3 8h6v1H3zM10 8h3v2h-3z'],
  ],
  clay: [
    ['#582f39','M3 6h3V4h5v2h2v2h2v6H2v-3H1V8h2z'],
    ['#ad654e','M3 8h3V5h5v2h2v2h1v4H3v-2H2V9h1z'],
    ['#d99571','M4 8h2V6h4v2h2v2H4zM5 11h5v1H5z'],
  ],
  quartz: [
    ['#3b4366','M7 1h3v1h2v2h1v6h2v4H2v-3H1V8h1V7h1V6h1V5h3z'],
    ['#8186ae','M8 2h2v1h1v1h1v7h2v2H3v-2H2V8h1V7h1V6h4z'],
    ['#e1e6fa','M9 2h1v2h1v6H8V4h1zM3 8h1V7h1V6h1v4H3z'],
    ['#b7b9d8','M7 7h1v4h3v2H6v-2h1z'],
  ],
  copperWire: [
    ['#502e3a','M4 2h8v2h2v8h-3v2H3v-2H1V9h2V4h1z'],
    ['#bc6643','M4 4h8v7h-2v2H4v-2H2v-1h2z'],
    ['#fac784','M6 5h4v1H6zm-1 2h6v1H5zm0 2h6v1H5zm0 2h4v1H5z'],
  ],
  bushings: [
    ['#573d46','M4 3h7v3h2v2h2v5H7v1H2v-2H1V8h2V5h1z'],
    ['#d39b7c','M5 4h5v6H8v2H3V8h1V6h1zM10 8h3v1h1v3h-4z'],
    ['#f5d6a5','M5 5h5v2H5zM4 8h4v1H4zM11 9h3v1h-3z'],
    ['#714753','M6 5h2v1H6zM11 9h1v1h-1z'],
  ],
  tubes: [
    ['#394355','M2 1h6v2H7v8H6v2H2v-2H1V3h1zM9 3h6v2h-1v9h-1v1H9v-2H8V5h1z'],
    ['#bae6db','M2 2h5v1H6v8H5v1H3v-1H2zM9 4h5v1h-1v9h-3v-1H9z'],
    ['#639792','M3 7h2v4H3zm7 2h2v4h-2z'],
    ['#f6fff1','M3 4h1v5H3zm7 2h1v5h-1z'],
  ],
  terminals: [
    ['#40414b','M1 6h2V3h10v3h2v7H1z'],
    ['#827c74','M2 7h12v5H2z'],
    ['#bc9c66','M4 4h3v5H4zm5 0h3v5H9z'],
    ['#f5da99','M4 4h3v2H4zm5 0h3v2H9z'],
    ['#594b49','M4 10h3v1H4zm5 0h3v1H9z'],
  ],
  waterFilter: [
    ['#263e4d','M3 2h10v2h2v3h-2v4h-2v3H5v-3H3V7H1V4h2z'],
    ['#79b6b0','M4 3h8v2h2v1h-2v4h-2v3H6v-3H4V6H2V5h2z'],
    ['#385f71','M5 6h6v2H5zm1 3h4v2H6z'],
    ['#c5eadd','M5 4h6v1H5zm1 8h3v1H6z'],
  ],
  potato: [
    ['#503630','M2 7h2V5h3V3h5v2h3v4h1v3h-3v2H5v-1H1V8h1z'],
    ['#bb8656','M3 8h3V5h6v2h2v5h-4v1H5v-1H2V9h1z'],
    ['#e3b576','M5 7h2V5h4v2H8v2H5zM11 8h2v1h-2z'],
  ],
  beet: [
    ['#324c40','M3 1h3v2h2v3h1V3h2V1h3v4h-3v3H5V5H3z'],
    ['#52263c','M4 6h8v2h3v5h-4v2H8v1H7v-2H4v-2H2V8h2z'],
    ['#9d4663','M5 7h6v2h2v3H6v-1H4V9h1z'],
    ['#d87581','M6 8h4v1H6zm-1 2h2v1H5z'],
  ],
  carrot: [
    ['#365745','M5 1h2v2h2v1h2V2h2V1h2v4h-3v2H8V5H5z'],
    ['#a34f35','M8 5h5v2h2v3h-3v2h-3v2H6v1H2v-3h2v-2h2V7h2z'],
    ['#e69447','M9 6h3v2h1v1h-3v2H7v2H4v-1h2v-2h2V8h1z'],
    ['#ffcb65','M9 6h3v2H9zM6 10h3v1H6z'],
  ],
  mushroom: [
    ['#422d3b','M5 2h7v2h2v2h2v4h-5v4h2v2H4v-2h2v-4H1V6h2V4h2z'],
    ['#e6bd8e','M7 9h3v5h1v1H6v-1h1z'],
    ['#aa6050','M5 4h7v2h2v3H2V7h2V5h1z'],
    ['#e29170','M6 4h5v2H8v1H4V6h2zM11 7h2v1h-2z'],
  ],
  pear: [
    ['#43523a','M8 0h3v3h3v2h-4v3h2v2h2v4h-2v2H4v-1H2v-5h2V8h2V4h2z'],
    ['#a9b757','M8 5h2v4h2v2h1v3h-2v1H5v-1H3v-3h2V9h2V6h1z'],
    ['#e0d779','M8 6h1v4H7v3H5v-2h1V9h2zM10 12h2v1h-2z'],
  ],
  marshBerry: [
    ['#2a4846','M5 2h2v2h2V2h3v3h3v2h-2v2H4V7H1V5h4z'],
    ['#303849','M5 6h7v2h3v5h-3v2H6v-1H3v-2H1V9h2V7h2z'],
    ['#655684','M5 7h6v2h2v3h-3v2H6v-1H3V9h2z'],
    ['#a885a9','M5 8h4v2H5zm5 3h2v1h-2z'],
  ],
  flour: [
    ['#412a38','M3 4h2V2h7v2h2v3h-2v1h2v3h1v3h-2v1H3v-1H1v-3h1V8h2V7H2V4z'],
    ['#a66d50','M4 6h8v2h1v3h1v3H2v-3h1V8h1z'],
    ['#c99061','M4 8h6v1h2v4H3v-3h1z'],
    ['#e6b979','M3 4h2V3h7v1h1v2h-2v1H5V6H3z'],
    ['#fff4d9','M5 4h7v1h-1v1H5zm1 6h4v1h1v2H5v-2h1z'],
    ['#e7d2b2','M7 9h2v1H7zm-2 3h5v1H5z'],
  ],
  coal: [
    ['#1c1b2b','M6 2h4v1h2v1h1v2h1v3h1v2h1v3h-2v1H2v-1H0v-3h1V9h2V5h1V4h2z'],
    ['#42465c','M6 3h4v1h2v2h1v3h1v2h1v2h-3v-2h-1v-1H8V9H6V8H4V6h1V5h1zM3 10h3v1h1v1h1v1h1v1H2v-1H1v-2h2z'],
    ['#737c8f','M6 3h4v1h1v1H9v1H8v1H5V6h1zm-3 7h2v1H2v-1zm8 1h2v1h1v1h-2v-1h-1z'],
    ['#b8babb','M6 4h3v1H6zm3 4h2v1H9z'],
  ],
  fuel: [
    ['#3d2031','M4 1h8v1h2v12h-2v1H4v-1H2V2h2z'],
    ['#ab3c32','M3 3h10v10H3z'],
    ['#ec7351','M4 3h2v10H4zM5 2h7v1H5z'],
    ['#74263a','M11 3h2v10h-2z'],
    ['#ada497','M2 4h12v2H2zm0 6h12v2H2z'],
    ['#fbe7a2','M8 6h1v1h1v2H7V8h1z'],
  ],
  biofuel: [
    ['#192d31','M5 1h7v2h2v2h1v9h-1v1H2v-1H1V6h1V4h3zm2 1v2h4V2z'],
    ['#4d8056','M5 4h6v1h2v2h1v7H2V6h1V5h2z'],
    ['#87af5f','M3 6h2v6H3zm3-4h1v2H6zm6 1h2v2h-2z'],
    ['#28574d','M12 7h2v7H4v-1h8z'],
    ['#cce688','M11 6v3h-1v2H8v1H6v-2h1V8h2V7h1V6z'],
    ['#fcf3a5','M7 10h1V9h1V8h1v1H9v1H8v1H7z'],
  ],
  slices: [
    ['#792d38','M7 2h6v1h2v2h1v3h-1v2h-2v1H7V9h1V7H7V6H6V3zm-4 7h4v1h3v1h3v2h-2v1H4v-1H1v-1H0v-2h3z'],
    ['#ec7657','M8 3h4v1h2v2h1v2h-2v2H8V9h1V6H8zM1 11h3v1h6v1H4v-1H1z'],
    ['#fff0bd','M8 3h4v1h2v2h1v1h-2v2H9V7h1V5H8zM2 10h4v1h3v1H4v-1H2z'],
    ['#cba673','M11 6h1v1h-1zM5 11h1v1H5z'],
  ],
  puree: [
    ['#362235','M13 1h2v2h-1v2h-1v1h2v4h-1v3h-2v1H4v-1H2v-3H1V6h2V5h8V3h1V2h1z'],
    ['#eee3d7','M13 2h1v1h-1v2h-1v2h-2V6h1V4h1V3h1z'],
    ['#9a86b9','M2 8h12v2h-1v2h-2v1H5v-1H3v-2H2z'],
    ['#d5bfda','M2 8h12v1H2zm2 2h2v2H4z'],
    ['#b84d83','M3 6h6V5h2v1h2v1h1v1H2V7h1z'],
    ['#e381a3','M4 6h2v1H4zm3 1h3v1H7zm4 0h1v1h-1z'],
  ],
  pie: [
    ['#522c32','M6 2h6v1h2v1h1v2h1v5h-1v2h-2v1H3v-1H1v-2H0V8h1V5h2V3h3z'],
    ['#ab573b','M1 8h14v3h-1v1h-2v1H4v-1H2v-1H1z'],
    ['#df8d4d','M2 6h1V4h3V3h6v1h2v2h1v3h-2v1H3V9H1V7h1z'],
    ['#824338','M4 5h2v2H4zm4-1h2v2H8zm4 1h1v2h-1zM6 7h2v2H6zm4 0h2v2h-2z'],
    ['#ffc880','M5 4h1v1H5zm1 1h1v1H6zm1 1h1v1H7zm1 1h1v1H8zm1 1h2v1H9zm0-4h1v1H9zm1 1h1v1h-1zm1 1h1v1h-1zm1 1h1v1h-1zM2 9h2v1H2zm2 1h8v1H4zm8-1h2v1h-2z'],
  ],
  boot: [
    ['#263246','M6 1h7v2h1v7h-1v4H2v-1H0v-3h1V8h2V7h3z'],
    ['#8c523d','M7 2h5v2h1v6h-1v2H2v-1H1v-1h1V9h2V8h3z'],
    ['#edaa65','M7 2h5v2H7zm0 4h5v1H7zM4 9h4v1H4zm-2 2h10v1H2z'],
    ['#79e4da','M1 3h4v1H1zm0 2h3v1H1zM1 14h12v1H1z'],
  ],
  arrowUp: [
    ['#294436','M7 1h2v1h1v1h1v1h1v1h1v1h1v3h-4v6H6V9H2V6h1V5h1V4h1V3h1V2h1z'],
    ['#78c76c','M7 2h2v1h1v1h1v1h1v1h1v2H9v6H7V8H3V6h1V5h1V4h1V3h1z'],
    ['#f3f7b0','M7 2h2v1h1v1h1v1h1v1h-2V5H9V4H7v1H6v1H4V5h1V4h1V3h1zM7 7h1v7H7z'],
  ],
  hedgePair: [
    ['#3f2830','M2 7h1V5h1V4h4v1h1V4h1V3h4v1h1v1h1v5h-1v1h-2v2H2v-1H0V9h1V7z'],
    ['#98644e','M10 4h4v1h1v3h-1v2h-4V9H8V7h1V5h1zM3 6h2V5h3v1h2v3H9v2H7v1H3v-1H2V8h1z'],
    ['#f7c18b','M13 7h1v1h2v1h-1v1h-3V8h1zM8 9h1v1h2v1H9v1H6v-2h2z'],
    ['#34242c','M13 8h1v1h-1zM8 10h1v1H8z'],
    ['#c48961','M10 5h3v1h-3zm-6 2h3v1H4z'],
  ],
  flask: [
    ['#183447','M5 1h6v2h-1v4h1v1h1v2h1v3h-1v2H4v-2H3v-3h1V8h1V7h1V3H5z'],
    ['#b7f0e2','M6 2h4v1H9v5h1v1h1v2h1v2h-1v1H5v-1H4v-2h1V9h1V8h1V3H6z'],
    ['#65cbc5','M6 9h4v1h1v3H5v-3h1z'],
    ['#28798f','M6 12h4v1H6zm3-2h1v1H9z'],
    ['#f4ffd9','M6 10h1v2H6z'],
  ],
};

export function CropArt({ variety, ripe, dry }) {
  const paths = shapes[variety];
  return <svg className="crop-art" viewBox="0 0 48 35" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="#554538" opacity=".68" d="M2 27h44v5h-6v3H7v-2H2z"/>
    {variety === 'pear' && <path fill="#6a4f43" d="M21 33V15h5v18z"/>}
    {(variety === 'pear' || variety === 'marshBerry') &&
      <path fill={dry ? '#736443' : '#597947'} d="M4 26v-7h5v-8h5V6h7V2h9v5h6v6h7v6h3v9H5z"/>}
    {[[4,13],[16,8],[28,15]].map(([x,y]) => ripe ? <g key={x} transform={`translate(${x} ${y})`}>
      {paths.map(([fill,d],index) => <path key={index} fill={fill} d={d}/>)}
    </g> : <path key={x} fill={dry ? '#9c8559' : '#8ead5a'} d={`M${x+5} 30v-6h-3v-3h3v2h2v-4h3v5H${x+8}v6z`}/>)}
  </svg>;
}

export function ItemGlyph({ name, className }) {
  return <svg className={className} viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges">
    {shapes[name].map(([fill, d]) => <path key={d} d={d} fill={fill}/>)}
  </svg>;
}

export const hasItemGlyph = name => Object.hasOwn(shapes, name);
