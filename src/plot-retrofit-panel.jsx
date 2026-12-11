import { Glyph } from './art.jsx';
import { GOODS, PLOT_RETROFITS, VARIETIES, LATE_UPGRADE_BALANCE } from './config.js';
import { plotBounds } from './game.js';
import { stockCount } from './industry.js';
import { isBerryOrchard } from './orchard.js';
import { previewRows, retrofitOptions, retrofitQuote } from './plot-retrofits.js';
import { hasResearch } from './research.js';

export function PlotRetrofits({state,orchard,dispatch,preview,setPreview,startSwap}) {
  const keys = Object.keys(retrofitOptions).filter(key => hasResearch(state,retrofitOptions[key].project)
    && (key !== 'rootstock' || !isBerryOrchard(orchard.id)));
  const seedlings = hasResearch(state,'seedNursery')
    ? [...new Set(state.trees.filter(tree => tree.orchardId === orchard.id).map(tree => tree.variety))] : [];
  const measurement = orchard.pickup?.at(-1);
  const duration = ms => (ms/1000).toFixed(1);
  return <>
    {measurement && (orchard.yard || state.upgrades.includes('basketTakeoff')) && <section className="shop-project">
      <h3>Последняя корзина</h3>
      <p>Ожидание {duration(measurement.wait)} с · погрузка {duration(measurement.load)} с{Number.isFinite(orchard.lastTravelMs)
        && ` · путь ${duration(orchard.lastTravelMs)} с`}</p>
      {Number.isFinite(orchard.yardLastWait) && <p>Стойка освободила корзину за {duration(orchard.yardLastWait)} с.</p>}
    </section>}
    {keys.map(key => {
      const current = preview?.id === orchard.id && Number.isInteger(preview.layout);
      const layout = current ? preview.layout : Number(orchard.rows === 0);
      const quote = retrofitQuote(state,orchard,key);
      const options = retrofitOptions[key];
      const plan = key === 'rows' && current ? previewRows(state,orchard,plotBounds(state,orchard.id),layout) : null;
      const built = key !== 'rows' && orchard[key];
      const enough = state.trade.coins >= quote.coins && Object.entries(quote.goods).every(([item,amount]) => stockCount(state,item) >= amount);
      return <section className="shop-project" key={key}>
        <div className="project-label"><Glyph name={options.icon}/> {options.name}</div>
        {key === 'rootstock' && <p>Созревание яблок на 28% быстрее.</p>}
        {key === 'yard' && <p>{built ? `Стойка: ${orchard.readyStaged ?? 0}/${orchard.yard+Number(state.upgrades.includes('reinforcedPallets'))+(state.upgrades.includes('yardExtension')?LATE_UPGRADE_BALANCE.yardSlots:0)} · В ожидании: ${orchard.ready.length} · Переложено: ${orchard.yardTransfers ?? 0}`
          : 'С питанием двор почти сразу освобождает рабочую корзину, пока на стойке есть место.'}</p>}
        {key === 'rows' && !current && <button type="button" className="pixel-button mini" onClick={() => setPreview({id:orchard.id,layout})}>Показать схему</button>}
        {key === 'rows' && current && <><p>{plan.plants.length}/{plan.slots.length} мест. {plan.placements ? 'Все растения сохранятся.' : 'Мест для всех растений недостаточно.'}</p>
          <div className="industry-buttons">
            <button type="button" className="pixel-button mini" onClick={() => setPreview({id:orchard.id,layout:1-layout})}>Другая схема</button>
            <button type="button" className="pixel-button mini" onClick={() => setPreview(null)}>Скрыть схему</button>
          </div></>}
        {key === 'rows' && orchard.rows !== undefined && <button type="button" className="pixel-button mini" onClick={startSwap}>Переставить растение</button>}
        {!built && (key !== 'rows' || current) && <>
          {!!quote.discount && <p>Полевой образец экономит {quote.discount} монет.</p>}
          <p><Glyph name="coin"/> {quote.coins.toLocaleString('ru-RU')} {Object.entries(quote.goods).map(([item,amount]) =>
            <span key={item} title={GOODS[item].label}> · <Glyph name={GOODS[item].icon}/> {amount}</span>)}</p>
          <button type="button" className="pixel-button mini" disabled={!enough || key === 'rows' && (!plan?.placements || orchard.rows === layout)}
            onClick={() => { dispatch('retrofitPlot',{id:orchard.id,key,layout}); setPreview(null); }}>Установить</button>
        </>}
        {key === 'yard' && orchard.yard === 1 && <button type="button" className="pixel-button mini"
          disabled={state.trade.coins < PLOT_RETROFITS.yard.upgradeCoins || stockCount(state,'bushings') < PLOT_RETROFITS.yard.upgradeParts}
          onClick={() => dispatch('expandYard',{id:orchard.id})}>Усилить стойку · {PLOT_RETROFITS.yard.upgradeCoins} монет и {PLOT_RETROFITS.yard.upgradeParts} втулки</button>}
      </section>;
    })}
    {seedlings.length > 0 && <section className="shop-project"><h3>Сортовой питомник</h3>
      <p>Саженец стоит {PLOT_RETROFITS.nurseryCoins} монет и {PLOT_RETROFITS.nurseryProvisions} пайка.</p>
      {seedlings.map(variety => <button key={variety} type="button" className="pixel-button mini"
        disabled={state.trade.coins < PLOT_RETROFITS.nurseryCoins || stockCount(state,'provisions') < PLOT_RETROFITS.nurseryProvisions}
        onClick={() => dispatch('duplicateSeed',{variety})}>{VARIETIES[variety].label}</button>)}
    </section>}
  </>;
}
