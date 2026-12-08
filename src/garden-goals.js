import { centerStatus, robotCenters } from './robotics.js';
import { terminalSides } from './contracts.js';
import { FARM_BALANCE } from './config.js';
import { SCIENTIST_GOODS, SCIENTIST_PRICE, scientistStall } from './commission.js';
import { PRODUCTION_PRICE, stockCount } from './industry.js';
import { FOREST_ORCHARD, SHOP } from './orchard.js';
import { hasResearch, researchSites } from './research.js';
import { farmAvailable, landPrice, PERMIT_PRICE, wildBerryPatch } from './trade.js';

const format = new Intl.NumberFormat('ru-RU');
const counter = (amount, target, unit) => `${format.format(Math.min(amount, target))} / ${format.format(target)} ${unit}`;
const goal = (id, title, text, action, progress) => ({ id, title, text, action, progress });
const firstStall = state => state.trade.stalls[0];

function firstFarmGoals(state, market) {
  const { trade } = state;
  if (trade.berryFarm) return [];
  const price = landPrice(state,true);
  const progress = counter(trade.coins,price,'монет');
  if (farmAvailable(state) && trade.coins >= price) {
    return [goal('farm', 'Купи первую ягодную ферму',
      `Выбери свободную поляну, желательно недалеко от воды. При размещении спишется ${format.format(price)} монет, а в сумке появятся первые черенки.`,
      { kind:'placement', mode:'farm', label:'Выбрать место для фермы' },progress)];
  }

  const goals = [];
  const patch = trade.berryKnown && !trade.bonusSeed && !trade.berries && wildBerryPatch(state);
  if (patch) {
    goals.push(goal('gather-berries', 'Собери первые дикие ягоды',
      'Нажми на спелый куст в Диком лесу или назначь туда ёжика на сбор ягод. Когда ягоды появятся в запасах, гости смогут заказать их в лавке.',
      { kind:'wild-berries', label:'Показать дикие кусты' }));
  }
  if (farmAvailable(state)) {
    goals.push(goal('farm-coins', 'Накопи монеты на ягодную ферму',
      `Продавай яблоки и ягоды в лавке. Когда наберётся ${format.format(price)} монет, здесь появится кнопка выбора места для фермы.`,
      market && { kind:'market', id:market.id, label:'Торговая лавка' },progress));
  }
  return goals;
}

export function gardenGoals(state) {
  if (!state.workers.length) return [];
  const { trade, industry } = state;
  const market = firstStall(state);
  if (!trade.permit) {
    if (!state.orchards.some(orchard => orchard.id === FOREST_ORCHARD)) {
      return [goal('forest', 'Открой Лесной сад', 'Купи Лесной сад в «Магазине». Эти яблони дают крупный урожай.',
        { kind:'shop', label:'Магазин' }, counter(state.apples, SHOP.forestPlot.base, 'яблок'))];
    }
    return [goal('permit', 'Получи разрешение на торговлю', 'Разрешение в «Магазине» даёт место под первую торговую лавку. По дороге к ней будут приходить путники.',
      { kind:'shop', label:'Магазин' }, counter(state.apples, PERMIT_PRICE, 'яблок'))];
  }

  const goals = firstFarmGoals(state,market);
  if (!market) return [...goals, goal('stall', 'Поставь торговую лавку', 'В «Магазине» выбери место для торговой лавки. Зелёная обочина означает больший поток, а рядом с домами и другими лавками спрос ниже.',
    { kind:'placement', mode:'market', label:'Выбрать место' })];
  if (!industry.unlocked) {
    const berryRequest = !trade.berryKnown && trade.stalls.find(stall => stall.customers.some(customer => customer.phase === 'queue' && customer.order.berries > 0));
    if (trade.marketUpgrades < FARM_BALANCE.upgradesToBuy) goals.push(goal('market-upgrades', 'Купи улучшения лавки',
      'Открой торговую лавку и выбери нужные улучшения. Чтобы держать фрукты на прилавке даже между заказами, назначь ёжика снабженцем.',
      { kind:'market', id:market.id, label:'Торговая лавка' }, counter(trade.marketUpgrades, FARM_BALANCE.upgradesToBuy, 'улучшения')));
    else if (!trade.berryFarm && !farmAvailable(state)) {
      goals.push(goal('berry-order', berryRequest ? 'Прими заказ на ягоды' : 'Продолжай торговлю',
          berryRequest ? 'В лавке ждёт гость, который ищет ягоды. Прими его заказ, чтобы найти дикие кусты.'
            : 'Продавай яблоки. Вскоре Картошка расскажет о новой находке.',
          { kind:'market', id:(berryRequest ?? market).id, label:'Торговая лавка' }));
    }
    if (trade.coins >= PRODUCTION_PRICE) {
      const production = goal('production', 'Расширь хозяйство', `Открой «Хозяйство» → «Строительство» и используй накопленные ${format.format(PRODUCTION_PRICE)} монет.`,
        { kind:'build', label:'Строительство' }, counter(trade.coins, PRODUCTION_PRICE, 'монет'));
      if (goals[0]?.id === 'farm') goals.push(production);
      else goals.unshift(production);
    } else if (trade.marketUpgrades >= FARM_BALANCE.upgradesToBuy) {
      goals.push(goal('production-coins', `Накопи ${format.format(PRODUCTION_PRICE)} монет`, 'Продажи приносят монеты. Вывески привлекают гостей, репутация повышает оплату, а снабженцы и продавцы могут работать без тебя.',
        { kind:'market', id:market.id, label:'Торговая лавка' }, counter(trade.coins, PRODUCTION_PRICE, 'монет')));
    }
    return goals;
  }

  const workshop = industry.workshops[0];
  if (!workshop) goals.push(goal('workshop', 'Поставь мастерскую', 'В «Хозяйстве» можно поставить мастерскую рядом с дорогой или домом. Начни с яблочных долек: для этого рецепта нужны только яблоки.',
    { kind:'build', label:'Строительство' }));
  else if (!industry.firstManualBatch && !industry.knownProducts.length && !workshop.batch) {
    goals.push(goal('batch', 'Приготовь первую партию', 'Открой мастерскую, выбери рецепт и приготовь партию вручную. Ёжик-мастер может готовить сам, если ингредиенты доставлены на станцию.',
      { kind:'station', id:workshop.id, label:'Мастерская' }));
  } else if (!industry.firstWorkshopDelivery && !industry.knownProducts.some(key => stockCount(state,key) > 0)) {
    goals.push(goal('delivery', 'Отнеси готовую партию на склад', 'Когда партия готова, открой мастерскую и отнеси товар в ближайшее хранилище. Для следующих партий можно назначить грузчика.',
      { kind:'station', id:workshop.id, label:'Мастерская' }));
  }
  if (!(industry.warehouses?.length > 0)) goals.push(goal('warehouse', 'Поставь отдельный склад', 'Открой «Хозяйство» → «Строительство» и поставь склад рядом с мастерской или на маршруте доставки. Он принимает грузы и доступен снабженцам и грузчикам.',
    { kind:'build', label:'Строительство' }));
  if (workshop && !industry.mines.length) goals.push(goal('mine', 'Поставь угольную шахту', 'Открой «Хозяйство» → «Строительство» и выбери месторождение в северных горах. Из угля мастерская делает топливо.',
    { kind:'build', label:'Строительство' }));
  else if (industry.mines.length && !stockCount(state,'fuel') && !industry.knownGoods?.includes('fuel')) {
    goals.push(goal('fuel', 'Сделай первое топливо', 'Добудь уголь, доставь его в дом и запусти рецепт «Топливо» в мастерской. Готовое топливо можно отнести на склад.',
      { kind:'station', id:industry.mines[0].id, label:'Шахта' }));
  } else if (workshop && !industry.tractors.length) {
    goals.push(goal('tractor', 'Подготовь первый трактор', 'Поставь трактор рядом с дорогой, назначь водителя и приготовь запас топлива. Водитель сам заберёт груз для доступного рейса.',
      { kind:'build', label:'Строительство' }));
  }
  const science = state.scientist;
  const scientistMarket = scientistStall(state);
  if (science?.stage === 'offered' && scientistMarket) {
    goals.unshift(goal('scientist', 'Встреть учёного', 'У старейшей лавки ждёт необычный гость. Открой лавку и прочитай его предложение.',
      { kind:'market', id:scientistMarket.id, label:'К учёному' }));
  } else if (science?.stage === 'accepted') {
    const ready = Object.entries(SCIENTIST_GOODS).filter(([key, count]) => (science.bank[key] ?? 0) >= count).length;
    goals.unshift(goal('commission', 'Выполни заказ учёного', `Образцы можно отвезти вручную или поручить доставку ёжикам. Когда все товары зачислены, заверши заказ в лавке и заплати ${format.format(SCIENTIST_PRICE)} монет.`,
      scientistMarket ? { kind:'market', id:scientistMarket.id, label:'К заказу' } : { kind:'placement', mode:'market', label:'Поставить лавку' },
      ready === Object.keys(SCIENTIST_GOODS).length ? counter(trade.coins, SCIENTIST_PRICE, 'монет') : counter(ready, Object.keys(SCIENTIST_GOODS).length, 'позиций')));
  } else if (science?.stage === 'complete') {
    if (!hasResearch(state,'electricity') && !hasResearch(state,'irrigation')) {
      goals.unshift(goal('first-project', 'Изучи первый проект', 'Выбери полив или электричество и начни проект. Решай задачи в разделе «Ручная работа». Для завершения нужны время, очки проекта и припасы.',
        { kind:'research', label:'Исследования' }));
    } else if (hasResearch(state,'electricity') && !researchSites(state).some(site => site.kind === 'lab')) {
      goals.unshift(goal('lab', 'Запусти лабораторию', 'В исследованиях поставь генератор и лабораторию рядом или соедини их столбами. Заправь генератор и назначь ёжика-исследователя.',
        { kind:'research', label:'Исследования' }));
    } else if (hasResearch(state,'irrigation') && !researchSites(state).some(site => site.kind === 'pump')) {
      goals.unshift(goal('pump', 'Поставь насос для полива', hasResearch(state,'electricity') ? 'Подведи к насосу питание, чтобы поливать ближайшие посевы.' : 'Насос поливает ближайшие посевы.',
        { kind:'research', label:'Исследования' }));
    }
  }
  const terminal = terminalSides(state)[0];
  const center = robotCenters(state)[0];
  const plot = state.orchards[0];
  if (!industry.roads.length) goals.push(goal('connect-road','Соедини станцию с дорогой','В «Хозяйстве» открой дорожный инструмент. Проведи отрезок от дороги до входа в станцию.',
    {kind:'placement',mode:'build:road',label:'Дорожный инструмент'}));
  if (!state.contracts?.completed) goals.push(terminal ? goal('first-contract','Отправь первый груз','Выбери заказ на станции. Доставь продукты вручную или поручи доставку рабочим.',
    {kind:'station',id:terminal.id,label:'Грузовая станция'}) : goal('first-terminal','Поставь грузовую станцию','Долгие контракты доступны на станции у дороги или на причале у реки.',
    {kind:'build',label:'Строительство'}));
  if (hasResearch(state,'loadingYard') && !state.orchards.some(plot => plot.yardTransfers)) goals.push(goal('faster-basket','Освободи полную корзину','Подключённый сборочный двор складывает корзины на стойку, пока сборщики продолжают работу.',
    {kind:'plot',id:plot.id,label:'Улучшения участка'}));
  if (hasResearch(state,'plantingRows') && !state.orchards.some(plot => plot.rows !== undefined)) goals.push(goal('first-rows','Разметь постоянные ряды','Открой улучшения участка и посмотри схему. Все растения и оставшееся время созревания сохранятся.',
    {kind:'plot',id:plot.id,label:'Улучшения участка'}));
  if (hasResearch(state,'robotics') && !state.robotics?.units.length) goals.push(center
    ? goal('first-robot','Собери робота',centerStatus(state,center) === 'online' ? 'Подготовь детали и нажми «Собрать робота» в дата-центре.' : 'Дата-центру нужны электричество и вода из реки или насоса.',
      {kind:'robot',id:center.id,label:'Дата-центр'})
    : goal('first-center','Поставь дата-центр','В «Исследованиях» открой стройку и поставь дата-центр у воды.',
      {kind:'research',label:'Исследования'}));
  return goals;
}
