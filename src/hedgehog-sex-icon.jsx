import { workerSex } from './hedgehog-sex.js';

const ring = 'M3 3h4v1h1v4H7v1H3V8H2V4h1zm1 2v2h2V5z';

export function HedgehogSexIcon({ worker, sex = workerSex(worker) }) {
  const female = sex === 'female';
  return <svg className="glyph hedgehog-sex-icon" data-sex={sex} viewBox="0 0 12 13"
    shapeRendering="crispEdges" role="img" aria-label={female ? 'Женский пол' : 'Мужской пол'}>
    {female ? <g fill="#ffa1ce" transform="translate(1 -2)">
      <path d={ring} fillRule="evenodd"/>
      <path d="M4 8h2v6H4zm-2 2h6v2H2z"/>
    </g> : <g fill="#86cafa" transform="translate(0 2)">
      <path d={ring} fillRule="evenodd"/>
      <path d="M6 3h2V1h2v2H9v2H6zM7-1h5v5h-2V1H7z"/>
    </g>}
  </svg>;
}
