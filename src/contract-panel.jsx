import { Glyph } from './art.jsx';
import { CONTRACT_BALANCE, CONTRACT_OFFERS, GOODS } from './config.js';
import { contractSlot, remainingContract, terminalOffers } from './contracts.js';
import { incomingGoods, stockCount } from './industry.js';

const period = ms => {
  const secs = Math.max(0,Math.ceil(ms/1000));
  return secs < 60 ? `${secs} с` : `${Math.floor(secs/60)} мин ${secs % 60} с`;
};
const fmt = value => value.toLocaleString('ru-RU');

export function ContractPanel({ state,site,send }) {
  const manifest = contractSlot(state,site);
  const recent = state.contracts?.recent.find(entry => entry.id === site.id);
  if (!manifest) return <div className="contracts-panel">
    <h3>Контракты</h3>
    <p>{site.kind === 'riverPort' ? 'Пароход заберёт груз с причала.' : 'Грузовик заберёт груз со станции.'} Доставь товары до отправления.</p>
    {recent && <p role="status">{recent.expired ? 'Срок последнего заказа истёк. Остатки вернули на склад.'
      : `${CONTRACT_OFFERS[recent.offer].label} выполнен · +${fmt(recent.coins)} монет`}</p>}
    <div className="industry-grid">{terminalOffers(state,site).map(([id,offer]) => <section key={id} className="pixel-window industry-panel">
      <h4>{offer.label}</h4>
      <p>{offer.minutes} мин · {fmt(offer.coins)} монет</p>
      <ul>{Object.entries(offer.needs).map(([key,amount]) => <li key={key}><Glyph name={GOODS[key].icon}/> {GOODS[key].label} × {fmt(amount)}</li>)}</ul>
      {offer.major && <p>{offer.award}</p>}
      <button type="button" className="pixel-button mini" onClick={() => send('acceptContract',{key:id})}>Принять заказ</button>
    </section>)}</div>
  </div>;
  const offer = CONTRACT_OFFERS[manifest.offer];
  return <section className="contracts-panel">
    <h3>{offer.label}</h3>
    <p>Следующее отправление через {period(manifest.departAt - state.time)} · Срок заказа {period(manifest.deadline - state.time)}</p>
    {!!manifest.missed && <p>Пропущено отправлений: {manifest.missed}. {manifest.redirected ? 'Заказ перенаправлен на эту станцию.' : 'Груз ждёт следующего рейса.'}</p>}
    {manifest.relay && <p>Перевозка со старой станции · {period(manifest.relay.until - state.time)}</p>}
    <div className="robot-card-grid">{Object.entries(offer.needs).map(([item,amount]) => {
      const queued = incomingGoods(state,site.id,item) + (manifest.relay?.stock[item] ?? 0);
      const quota = remainingContract(state,site.id,item);
      return <div key={item} className="pixel-window industry-panel">
        <h4><Glyph name={GOODS[item].icon}/> {GOODS[item].label}</h4>
        <p>{manifest.stock[item] ?? 0}/{amount} на станции{queued > 0 && ` · ${queued} в пути`}</p>
        <button type="button" className="pixel-button mini" disabled={!quota || !stockCount(state,item)}
          onClick={() => send('supplyContract',{item})}>Отнести {Math.min(quota,stockCount(state,item),CONTRACT_BALANCE.manualCargo)}</button>
      </div>;
    })}</div>
    <details><summary>Отказаться от заказа</summary><p>Загруженные товары вернутся на ближайший склад.</p>
      <button type="button" className="pixel-button mini" onClick={() => send('cancelContract')}>Отменить заказ</button></details>
  </section>;
}
