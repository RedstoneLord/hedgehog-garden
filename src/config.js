// Game balance and world data. Edit the settings and tables below to tune the simulation.
// Runtime rules live in the modules that consume these values. Times use milliseconds unless
// the name or section specifies seconds or minutes. Chances and modifiers use decimal fractions.

// World layout. Distances and coordinates are in world pixels.

export const WORLD = { x: -3000, y: -2568, width: 10800, height: 7776 };

export const OLD_MAP_OFFSET = { x: 1200, y: 750 };

const mainRoad = [
  [-3080, 2200], [-2550, 2040], [-1920, 2120], [-1240, 1950], [-620, 1840], [-60, 1810], [260, 1790], [580, 1630], [850, 1520], [1220, 1460], [1550, 1430],
  [1840, 1460], [2075, 1514], [2270, 1529], [2470, 1516], [2650, 1494], [2830, 1445],
  [3040, 1440], [3290, 1510], [3650, 1630], [3950, 1700], [4290, 1670], [4580, 1570], [4870, 1520], [5460, 1460], [6040, 1620], [6670, 1820], [7300, 1770], [7870, 1880],
];

const sideRoad = [[690, 3960], [800, 3520], [940, 3070], [1050, 2630], [1310, 2310], [1540, 2130], [1710, 2030], [1810, 1850], [1900, 1720], [2075, 1514]];

const northRoad = [[2470, 1516], [2410, 1330], [2330, 1190], [2210, 1020], [2180, 830], [2290, 620], [2520, 390], [2500, -70], [2400, -460], [2260, -940], [2180, -1312],
  [2090, -1590], [2170, -1860], [1980, -2190], [1660, -2350], [1530, -2600]];

const ridgeRoad = [[4290, 1670], [4590, 1410], [4820, 1120], [5160, 810], [5470, 590], [6040, 410]];

const riversideRoad = [
  [4290, 1670], [4170, 1830], [3970, 1980], [3750, 2200], [3770, 2440], [3920, 2610],
  [4050, 2860], [4120, 3120], [4230, 3410], [4380, 3660], [4530, 3960], [4690, 4310], [4780, 4610], [5140, 4900], [5310, 5260],
];

export const RIVER_CHANNEL = [
  [4030, -2630], [3730, -2240], [3800, -1880], [3620, -1320], [3520, -940], [3370, -470], [3260, -80], [3150, 230], [3210, 430], [3280, 620], [3200, 860], [3020, 1060],
  [2835, 1210], [2745, 1380], [2675, 1560], [2740, 1740], [2960, 1870],
  [3140, 2090], [3165, 2290], [3375, 2450], [3660, 2630], [3800, 3030], [3900, 3430], [4120, 3990],
  [4370, 4250], [4280, 4580], [4490, 4780], [4850, 4970], [5010, 5310],
];

export const TRADE_ROADS = [mainRoad, sideRoad, northRoad, ridgeRoad, riversideRoad];

export const TRADE_ENTRANCES = [[0,false],[0,true],[1,false],[2,true],[3,true],[4,true]];

export const FOREST_CLEARING = { x: 2220, y: 2980, width: 774, height: 520 };

export const START_ORCHARD = 'west';
export const EAST_ORCHARD = 'east';
export const FOREST_ORCHARD = 'forest';
export const BERRY_ORCHARD = 'berry';

export const HOUSE = { x: 2945, y: 1443 };

export const STOREHOUSE = { x: 3035, y: 1400 };

export const FOREST_BASKET = { x: FOREST_CLEARING.x + 130, y: FOREST_CLEARING.y + 410 };

export const EAST_PLOT = { x: 3055, y: 1510, width: 610, height: 420 };

export const EAST_BASKET = { x: 3110, y: 1568 };

export const moveToNewMap = ({ x, y, ...item }) => ({ ...item, x: x + OLD_MAP_OFFSET.x, y: y + OLD_MAP_OFFSET.y });

export const PLOTS = [
  { x: 870, y: 563, width: 595, height: 360 },
  { x: 807, y: 514, width: 742, height: 454 },
  { x: 739, y: 458, width: 888, height: 558 },
].map(moveToNewMap);

export const START_BASKET = moveToNewMap({ x: 938, y: 865 });

export const WILD_BERRY_SITES = [[4760,470],[4950,550],[5220,470],[5480,315],[5730,625],[5280,1530],[5850,1050]];

export const ADDITIONAL_WILD_BERRY_SITES = [[1530,2980],[1840,3170],[2030,3470],[3960,3120],[5050,4390],[6360,945],[6620,1150]];

export const LAND_FOOTPRINT = { width: 480, height: 336 };
export const LAND_PLACEMENT = { edge:260, clearance:54, wildClearance:24, groundCheckStep:24, basketX:68, basketY:62 };

export const PATH_BALANCE = { roadSpeed:1.42, pavedSpeed:1.85, roadSearchRange:540, shortcutCost:1.18,
  directRange:72, roadTripRange:144, customRoadSearchRange:600, customRoadHalfWidth:16, freightDriveway:230 };

export const BRANCH_GATES = [[2, 0], [3, 0], [4, 1], [5, 1]];

export const COAL_SITES = [
  { x: 1710, y: -812 }, { x: 2700, y: -1000 }, { x: 3990, y: -968 }, { x: 4890, y: -770 },
  { x: 1610, y: -2160 }, { x: 2020, y: -1810 }, { x: 4410, y: 3820 },
];


// Orchards, crops, basket equipment and shop upgrade prices.

export const EXPEDITION_CROPS = {
  potato: { label:'Картофель', seed:'Семенной картофель', yield:9, regrowth:14500, value:0, good:'potatoes', icon:'potato', field:true },
  beet: { label:'Свёкла', seed:'Семена свёклы', yield:8, regrowth:18000, value:0, good:'beets', icon:'beet', field:true },
  carrot: { label:'Морковь', seed:'Семена моркови', yield:10, regrowth:15500, value:0, good:'carrots', icon:'carrot', field:true },
  mushroom: { label:'Грибы', seed:'Грибница', yield:6, regrowth:21000, value:0, good:'mushrooms', icon:'mushroom', field:true, research:'fungiculture' },
  pear: { label:'Груша', seed:'Грушевый саженец', yield:7, regrowth:11000, value:0, good:'pears', icon:'pear', field:false },
  marshBerry: { label:'Болотный куст', seed:'Черенок болотных ягод', yield:9, regrowth:19500, value:0, good:'marshBerries', icon:'marshBerry', field:true },
};

export const VARIETIES = {
  red: { label: 'Обычная яблоня', seed: 'Саженец', yield: 5, regrowth: 5500, value: 1 },
  gold: { label: 'Янтарная яблоня', seed: 'Янтарный саженец', yield: 4, regrowth: 8500, value: 2 },
  forest: { label: 'Лесная яблоня', seed: 'Лесной саженец', yield: 9, regrowth: 10500, value: 3 },
  wheat: { label: 'Пшеница', seed: 'Семена пшеницы', yield: 7, regrowth: 16000, value: 0 },
  berry: { label: 'Ягодный куст', seed: 'Ягодный саженец', yield: 8, regrowth: 18000, value: 0 },
  ...EXPEDITION_CROPS,
};

export const SHOP = {
  secondPlot: { label: 'Восточный сад', desc: 'Открывает второй участок.', icon: 'map', base: 220, growth: 1, max: 1, unlock: EAST_ORCHARD },
  forestPlot: { label: 'Лесной сад', desc: 'Плодородная земля, лесные яблони и вместительные корзины.', icon: 'seed', base: 1750, growth: 1, max: 1, unlock: FOREST_ORCHARD },
  shelves: { label: 'Полки у дома', desc: 'Ускоряют разгрузку корзин из всех садов на 16% за уровень.', icon: 'shelves', base: 130, growth: 1.8, max: 3, field: 'shelvesLevel', general: true },
  sprinkler: { label: 'Система полива', desc: 'В зоне полива яблоки созревают на 9% быстрее за уровень.', icon: 'water', base: 45, growth: 1.75, max: 3, field: 'irrigationLevel' },
  basket: { label: 'Большая корзина', desc: 'Вмещает на 4 яблока больше за уровень.', icon: 'basket', base: 65, growth: 1.7, max: 3, field: 'basketLevel' },
  compost: { label: 'Компост', desc: 'Каждая яблоня даёт на одно яблоко больше за уровень.', icon: 'soil', base: 95, growth: 1.8, max: 2, field: 'compostLevel' },
  loading: { label: 'Стол для корзин', desc: 'Ускоряет погрузку на 14% за уровень.', icon: 'table', base: 75, growth: 1.65, max: 3, field: 'loadingLevel' },
  trail: { label: 'Удобный выход', desc: 'Ускоряет ходьбу с полной корзиной на 8% за уровень.', icon: 'track', base: 105, growth: 1.7, max: 3, field: 'trailLevel' },
  rootstock: { label: 'Садовые подвои', desc: 'Обычные яблони у моста дают ещё 2 яблока за урожай.', icon: 'apple', base: 170, growth: 1, max: 1, field: 'specialtyLevel', orchardId: START_ORCHARD },
  amberGrove: { label: 'Янтарная роща', desc: 'Янтарные яблоки в Восточном саду созревают на 20% быстрее.', icon: 'gold', base: 170, growth: 1, max: 1, field: 'specialtyLevel', orchardId: EAST_ORCHARD },
  forestHarness: { label: 'Лесная упряжь', desc: 'Ёжики несут полную корзину из Лесного сада на 18% быстрее.', icon: 'fastBasket', base: 360, growth: 1, max: 1, field: 'specialtyLevel', orchardId: FOREST_ORCHARD },
};

export const SPRINKLER_RADIUS = 175;

export const SPRINKLER_LIMIT = 4;

export const ORCHARD_BALANCE = {
  minimumSoilRate:.21,
  expansion: { terrainMargin:18, plotInset:15, siteHalfWidth:74, siteHalfHeight:59, growthStep:18, growthPerLevel:54, checkStep:20 },
  placement: { treeMargin:24, equipmentMargin:20, treeSpacing:65, treeBasketSpacing:53, treeSprinklerSpacing:36, basketSprinklerSpacing:43, sprinklerSpacing:45 },
  basket: { base:10, perLevel:4, forestBase:18, forestPerLevel:8 },
  sprinkler: { base:45, growth:1.4 },
  forestSeedPrice:85, forestStarterSeeds:3, exchangeAmber:2, exchangeOrdinary:3,
  yieldBonus: { richBerries:4, berryBaskets:2, farmHarvestBerry:2, farmHarvestWheat:3, fieldTrials:2,
    firstFarm:4, rootBeds:2, heritageOrchard:3, orchardStewards:2, crop:2, redRootstock:2,
    bridgeOrchard:1, grafting:1, compostPerLevel:1 },
  timeMultiplier: { fenced:.75, mulchRate:1.22, fruitSorting:.9, picking:.75, gardenCrew:.8, pantry:.65,
    quickPacking:.8, basketHooks:.9, poweredLoading:.8, basketTakeoff:.5 },
  baseHarvestMs:2200, harvestDexterity:.11, baseLoadingMs:1800, loadingHandling:.087,
  depotLoadingRate:.35, forestHarness:1.18, basketPaving:1.22,
  amberSeedChance:.012, amberSeedChancePerForaging:.007,
  postPermitXpRate:.72,
};

export const GARDEN_RATES = { water: .09, amber: .2, loading: .14, hauling: .08, shelves: .16 };


// Starting economy, recruit rolls, and upgrade tree costs. The original prices are used to migrate early saves.

export const FLOWER_SPEED = 1.55;

export const BALANCE = {
  mystery: 100, seed: 5, seedGrowth: 1.36, firstHire: 150, hireGrowth: 1.16, firstLevelXp: 16, levelXpGrowth: 1.8, perkChance: .06,
  crop: VARIETIES.red.yield, regrowth: VARIETIES.red.regrowth,
  stride: 106, favoriteBoost: 1.18, flowerBoost: FLOWER_SPEED, flowerDuration: 16000,
  talkCooldown: 31000, coOpDistance: 278, flowerCooldown: 90000, flowerJitter: 60000, productionWindow: 20000,
};

export const STARTING_RESOURCES = { apples:0, seeds:1, xp:0, level:1, xpProgress:0, goldSeeds:0, forestSeeds:0 };
export const STARTING_TRADE = { coins:0, berries:0 };
export const RECRUITMENT = {
  // The starter and first hire are outside the growth-step count. The taper starts with hedgehog 26.
  hireTaperStart:23, hireTaperSteps:5, hireTaperReduction:.04, rerollPriceRate:.1, rerollSpendRate:.5, seedSatchelRate:.8,
  rareNameChance:.06, rareQuillChance:.05, rareSkinChance:.045, hatChance:.045,
  coatVariantChance:.20,
  ordinaryColors:5, rareColors:3, poses:3, hats:['berry','leaf','acorn'], statBase:1, statRollSize:5, defaultStat:5,
};

// Named coats use stable keys in saves. Each palette lists the outline, five
// quill tones and the brightest tip, followed by a separate face palette.
export const HEDGEHOG_VARIANTS = {
  honey: { label:'Медовый', weight:22,
    quills:['#432922','#674023','#8e5a29','#b37430','#ce9541','#f2bf57','#ffe18b'],
    skin:['#f3d09a','#ffe5b8','#e3b67c','#bc8858','#e89271'] },
  birch: { label:'Берёзовый', weight:19,
    quills:['#34313b','#4a454e','#6d6770','#8c8790','#aca6a5','#d5cbc0','#f4e3cd'],
    skin:['#ded0bc','#f4e5cf','#c7ac99','#aa8a80','#c68784'] },
  rowan: { label:'Рябиновый', weight:17,
    quills:['#411d25','#66252f','#88313a','#ae4143','#c65540','#ed7450','#ffa96a'],
    skin:['#e6b396','#ffd1af','#d3987a','#ad6d60','#ee8371'] },
  smoke: { label:'Дымчатый', weight:14,
    quills:['#1e202b','#30313d','#454452','#615f6a','#777681','#9997a0','#b9b8c5'],
    skin:['#b8a49a','#d3c4b8','#987d79','#755d66','#bf817a'] },
  moss: { label:'Мшистый', weight:10,
    quills:['#21392f','#2a4d39','#39664a','#558153','#779747','#aac961','#d2e985'],
    skin:['#cee0a6','#ecedba','#aac58e','#7c9f75','#d5a495'] },
  plumFrost: { label:'Сливовый иней', weight:6,
    quills:['#34203d','#4f2e52','#66365e','#855179','#a272a1','#c4a8d7','#f1e2fb'],
    skin:['#e6c6d9','#f9dfef','#c89fbd','#a4749a','#e594aa'] },
  albino: { label:'Альбинос', weight:5,
    quills:['#805f70','#ae9099','#c9adb3','#dec4c6','#eedbda','#fff0e8','#fffdf4'],
    skin:['#f8d9d4','#fff0e7','#edb8bc','#d294a1','#ed8da3'], eye:'#a63e59' },
  aurora: { label:'Северное сияние', weight:3,
    quills:['#1d2240','#303458','#4d3d73','#475b85','#4a839b','#68d8bb','#d8ffd9'],
    skin:['#a4ced0','#c9f3ea','#81a8ba','#5a829c','#d2a2db'] },
  starfall: { label:'Звездопад', weight:2,
    quills:['#1b192d','#24203c','#332d55','#4a3e68','#675275','#d49158','#ffe49a'],
    skin:['#827995','#aaa0b5','#695d84','#4c4365','#dc9a9f'], eye:'#fff0af' },
  mosaic: { label:'Мозаика', weight:2,
    quills:['#382527','#673b2a','#9a6849','#e3c39b','#815f53','#c09276','#fff0cf'],
    skin:['#ecc7a2','#f8dec0','#d3a789','#9b6b5b','#dc967f'] },
};
export const WORKER_BALANCE = {
  paceUpgrade:1.18, speedPerStat:.052, baseCarry:1, strengthPerCarry:3,
  minimumStamina:12, baseStamina:23, staminaPerEndurance:9, longShiftStamina:14,
  sleepMs:8000, napMs:5200, shiftPlanningSleep:.8, teamSleep:.85, recoverySleep:.9, loungeSleep:.8,
  basketAuraRadius:115, basketAuraSpeed:1.3, basketSpeedMax:.98, basketSpeedBase:.645, basketStrength:.032,
  flowerDetectionBase:70, flowerDetectionStat:20, keenScentDistance:45, scoutSector:480, scoutSpeed:1.13,
  coOpFruitMinimum:4, coOpSize:2, coOpCarryBonus:1, pickerCandidateLimit:6, flowerPickRange:18,
  bedSeparation:15, carryUpgrade:1, manualCourierSpeed:185, bonusBasketSpeed:75,
};
export const XP_REWARDS = { largerRewardLevel:9, base:1, laterBase:2, laterStep:8 };
export const FLOWER_BALANCE = {
  upgradeDurationMs:10_000, woodlandDurationMs:60_000, upgradeBoost:.15,
  spawnAttempts:50, spawnMarginX:190, spawnYInset:225, spawnYSpanInset:410, variants:3,
};
export const UNIQUE_EFFECTS = {
  maxPerks:3, freightPerCarry:2, orchardEyeRange:185, orchardEyeExtraPlants:2,
  bonusBasketCount:3, bonusBasketShare:6, doubleOrders:2, vendorPay:1.3, vendorGoods:.7,
};

export const ORIGINAL_UPGRADES = {
  plot1: { name: 'Шире сад', desc: 'Расширяет все яблоневые сады там, где есть свободное место.', cost: 10, icon: 'plotWide' },
  plot2: { name: 'Большая поляна', desc: 'Ещё раз расширяет все яблоневые сады.', cost: 30, icon: 'plotLarge', requires: 'plot1' },
  roots: { name: 'Защитная ограда', desc: 'Вокруг садов появляется ограда. Яблоки созревают за время на 25% меньше.', cost: 16, icon: 'fence', requires: 'plot1' },
  crop: { name: 'Плодородная почва', desc: 'Под яблонями появляются грядки. Каждое дерево даёт на два яблока больше за урожай.', cost: 24, icon: 'soil', requires: 'roots' },
  clearing: { name: 'Расчистка сада', desc: 'В магазине появится топор. С ним можно срубить яблоню и освободить место для посадки.', cost: 9, icon: 'axe', requires: 'plot1' },
  group1: { name: 'Дружная кучка', desc: 'Второй слот для помощника.', cost: 14, icon: 'hedgePair' },
  group2: { name: 'Свои ёжики', desc: 'Третий слот для помощника.', cost: 32, icon: 'groupThree', requires: 'group1' },
  pace: { name: 'Лёгкий шаг', desc: 'Все помощники ходят на 18% быстрее.', cost: 15, icon: 'boot' },
  carry: { name: 'Ловкие лапки', desc: 'Все помощники берут на одно яблоко больше за поход.', cost: 25, icon: 'basket', requires: 'pace' },
  flower: { name: 'Долгая бодрость', desc: 'Цветок ускоряет ёжиков на десять секунд дольше.', cost: 12, icon: 'flowerClock' },
  paving: { name: 'Скорый рейс', desc: 'Ходьба с полной корзиной становится на 22% быстрее.', cost: 17, icon: 'fastBasket', requires: 'pace' },
  picking: { name: 'Спелые плоды', desc: 'Ёжики тратят на сбор яблок на 25% меньше времени.', cost: 14, icon: 'pickApple', requires: 'roots' },
  naps: { name: 'Мягкая подстилка', desc: 'У корзин появляются лежанки. Сон ёжиков становится на 35% короче.', cost: 13, icon: 'bed', requires: 'group1' },
  pantry: { name: 'Удобный склад', desc: 'Рядом с домом появляется склад. Разгрузка занимает на 35% меньше времени.', cost: 20, icon: 'storage', requires: 'carry' },
  grafting: { name: 'Садовая прививка', desc: 'Янтарные и лесные яблони дают по одному дополнительному плоду. На стволах появляются прививки.', cost: 28, icon: 'graft', requires: 'crop' },
  seedSatchel: { name: 'Мешочек семян', desc: 'Обычные саженцы стоят на 20% дешевле.', cost: 19, icon: 'seedSatchel', requires: 'clearing' },
  quickPacking: { name: 'Быстрые узлы', desc: 'Погрузка полных корзин в любом саду занимает на 20% меньше времени.', cost: 30, icon: 'table', requires: 'pantry' },
  tradeCrates: { name: 'Ящики для лавок', desc: 'Ёжик приносит в лавку до 12 дополнительных яблок или ягод за рейс.', cost: 34, icon: 'crate', requires: 'pantry', gate: 'market' },
  longShift: { name: 'Долгая смена', desc: 'У всех ёжиков на 14 больше запаса сил.', cost: 26, icon: 'endurance', requires: 'naps' },
  group3: { name: 'Большая кучка', desc: 'Открывает четвёртое место в избранной кучке.', cost: 38, icon: 'groupFour', requires: 'group2' },
  keenScent: { name: 'Острый нюх', desc: 'Искатели замечают цветы на 45 шагов дальше.', cost: 18, icon: 'foraging', requires: 'flower' },
  berryBaskets: { name: 'Ягодное лукошко', desc: 'Каждый куст приносит на две ягоды больше.', cost: 44, icon: 'berry', requires: 'grafting', gate: 'berries' },
  farmWater: { name: 'Капельный полив', desc: 'Политые культуры созревают на 20% быстрее.', cost: 58, icon: 'water', requires: 'berryBaskets', gate: 'farm' },
  batchCraft: { name: 'Удобные формы', desc: 'Все рецепты готовятся на 25% быстрее.', cost: 65, icon: 'table', requires: 'quickPacking', gate: 'production' },
  largerBatches: { name: 'Полный противень', desc: 'Каждая партия даёт одну дополнительную порцию.', cost: 95, icon: 'pie', requires: 'batchCraft', gate: 'production' },
  efficientFuel: { name: 'Угольные брикеты', desc: 'Рецепт топлива даёт ещё одну единицу за партию.', cost: 72, icon: 'fuel', requires: 'pantry', gate: 'production' },
  tractorGears: { name: 'Тяговая передача', desc: 'Тракторы ездят на 24% быстрее.', cost: 108, icon: 'fastBasket', requires: 'efficientFuel', gate: 'production' },
  shiftPlanning: { name: 'Тёплый очаг', desc: 'Восстановление сил всех ёжиков занимает на 20% меньше времени.', cost: 62, icon: 'bed', requires: 'longShift' },
  marketLedger: { name: 'Книга заказов', desc: 'Все заказы приносят на 8% больше монет.', cost: 80, icon: 'coin', requires: 'tradeCrates', gate: 'market' },
  flowerPower: { name: 'Душистый нектар', desc: 'Цветок даёт ещё 15 процентных пунктов к бонусу скорости.', cost: 24, icon: 'nectar', requires: 'keenScent' },
};

export const REVISED_UPGRADE_PRICES = {
  plot2: 48, roots: 22, crop: 42, clearing: 14, group2: 54, carry: 40, paving: 31, picking: 32,
  naps: 24, pantry: 38, grafting: 66, seedSatchel: 35, quickPacking: 72, tradeCrates: 82,
  longShift: 51, group3: 110, keenScent: 30, flowerPower: 53, berryBaskets: 96, farmWater: 145,
  batchCraft: 152, largerBatches: 218, efficientFuel: 168, tractorGears: 242, shiftPlanning: 114, marketLedger: 170,
};

export const UPGRADES = {
  ...Object.fromEntries(Object.entries(ORIGINAL_UPGRADES).map(([id, upgrade]) =>
    [id, { ...upgrade, cost: REVISED_UPGRADE_PRICES[id] ?? upgrade.cost }])),
  orchardStewards: { name: 'Сильные ветви', desc: 'Каждая яблоня даёт на два плода больше за урожай.', cost: 130, icon: 'apple', requires: 'grafting' },
  gardenCrew: { name: 'Проворные сборщики', desc: 'Ёжики собирают урожай на 20% быстрее.', cost: 98, icon: 'arrowUp', requires: 'picking' },
  farmHarvest: { name: 'Щедрые грядки', desc: 'Кусты дают ещё две ягоды, а пшеница даёт ещё три зерна за урожай.', cost: 208, icon: 'wheat', requires: 'farmWater', gate: 'farm' },
  trailSatchels: { name: 'Дорожные сумы', desc: 'Снабженцы несут на 16 товаров больше за рейс.', cost: 148, icon: 'crate', requires: 'tradeCrates', gate: 'market' },
  packingLine: { name: 'Поточная линия', desc: 'Все рецепты готовятся на 25% быстрее.', cost: 310, icon: 'table', requires: 'largerBatches', gate: 'production' },
  coalKiln: { name: 'Горячая печь', desc: 'Переработка угля в топливо занимает на треть меньше времени.', cost: 275, icon: 'fuel', requires: 'efficientFuel', gate: 'production' },
  roadFreight: { name: 'Вместительный прицеп', desc: 'Базовая вместимость трактора вырастает до 132 товаров или пяти корзин за рейс.', cost: 350, icon: 'fastBasket', requires: 'tractorGears', gate: 'production' },
  heritageOrchard: { name: 'Сад у моста', desc: 'Деревья первого сада дают ещё три яблока.', cost: 185, icon: 'apple', requires: 'orchardStewards' },
  firstFarm: { name: 'Первые грядки', desc: 'Первый ягодник даёт ещё четыре ягоды с куста.', cost: 285, icon: 'berry', requires: 'farmHarvest', gate: 'farm' },
  freightHub: { name: 'Грузовой двор', desc: 'Трактор перевозит ещё 24 единицы товара за рейс.', cost: 475, icon: 'crate', requires: 'roadFreight', gate: 'production' },
  trustedStall: { name: 'Лавка с именем', desc: 'Заказы приносят ещё на 6% больше монет.', cost: 315, icon: 'market', requires: 'marketLedger', gate: 'market' },
  orchardTeams: { name: 'Отлаженная смена', desc: 'Ёжики восстанавливаются ещё на 15% быстрее.', cost: 265, icon: 'bed', requires: 'shiftPlanning' },
  furnaceCrew: { name: 'Бригада у печи', desc: 'Партии на производстве готовятся на 15% быстрее.', cost: 430, icon: 'fuel', requires: 'packingLine', gate: 'production' },
  forestPockets: { name: 'Лесные запасы', desc: 'Искатель приносит на четыре дикие ягоды больше.', cost: 104, icon: 'berry', requires: 'keenScent', gate: 'berries' },
  bridgeOrchardCare: { name: 'Садовая опека', desc: 'Первый сад даёт ещё одно яблоко с дерева.', cost: 285, icon: 'apple', requires: 'heritageOrchard' },
  seedExchange: { name: 'Обмен саженцами', desc: 'Обменивай два янтарных саженца на три обычных.', cost: 95, icon: 'seedSatchel', requires: 'seedSatchel', gate: 'amber' },
  basketHooks: { name: 'Крюки для корзин', desc: 'Погрузка корзин на 10% быстрее.', cost: 134, icon: 'table', requires: 'quickPacking' },
  forestLining: { name: 'Подкладка лукошка', desc: 'Искатели приносят ещё две дикие ягоды.', cost: 168, icon: 'berry', requires: 'forestPockets', gate: 'berries' },
  wateringTote: { name: 'Ковш с носиком', desc: 'Ручной полив охватывает ещё одно растение.', cost: 184, icon: 'water', requires: 'farmWater', gate: 'farm' },
  fruitSorting: { name: 'Корзины для сортировки', desc: 'Ёжики собирают яблоки на 10% быстрее.', cost: 154, icon: 'pickApple', requires: 'gardenCrew' },
  houseDispatch: { name: 'Диспетчерская', desc: 'Грузчики несут ещё четыре товара за рейс.', cost: 258, icon: 'crate', requires: 'trailSatchels', gate: 'production' },
  queueSteward: { name: 'Распорядитель очереди', desc: 'В каждой лавке появляется ещё одно место в очереди.', cost: 240, icon: 'market', requires: 'marketLedger', gate: 'market' },
  returningGuests: { name: 'Постоянные гости', desc: 'К лавкам с продавцом гости приходят на 5% чаще.', cost: 358, icon: 'coin', requires: 'queueSteward', gate: 'market' },
  fuelCrates: { name: 'Топливные ящики', desc: 'Трактор берёт до четырёх дополнительных единиц топлива за рейс.', cost: 420, icon: 'fuel', requires: 'furnaceCrew', gate: 'production' },
  apprenticeship: { name: 'Ученические смены', desc: 'Курсы до десятого уровня занимают на 10% меньше времени.', cost: 178, icon: 'hedge', requires: 'longShift', gate: 'training' },
  instructorBench: { name: 'Скамья инструктора', desc: 'Поздние курсы требуют на 10% меньше пайков с округлением вверх.', cost: 284, icon: 'bed', requires: 'apprenticeship', gate: 'advancedCourses' },
  fieldNotes: { name: 'Полевой журнал', desc: 'Исследователь в лаборатории приносит на 5% больше ОИ.', cost: 160, icon: 'table', requires: 'gardenCrew', gate: 'eitherTutorial' },
  insulatedPoles: { name: 'Изолированные провода', desc: 'Столбы соединяются на 10% дальше.', cost: 258, icon: 'track', requires: 'fieldNotes', gate: 'metering' },
  maintainerKit: { name: 'Ремонтный набор', desc: 'Ёжик ремонтирует генератор на 10% быстрее.', cost: 350, icon: 'fuel', requires: 'insulatedPoles', gate: 'bearings' },
  marketBeautification: { name: 'Красивый прилавок', desc: 'Украшения привлекают на 10% больше посетителей.', cost: 373, icon: 'flower', requires: 'returningGuests', gate: 'frontage' },
  basketTakeoff: { name: 'Быстрый съём корзин', desc: 'Сокращает погрузку полной корзины вдвое. Свободный ёжик сначала освобождает корзину, если сборщики ждут.', cost: 185, icon: 'fastBasket', requires: 'basketHooks', gate: 'production' },
  rowMarkers: { name:'Разметка рядов',desc:'Увеличивает зону наведения при выборе готового места посадки.',cost:225,icon:'soil',requires:'basketTakeoff',gate:'plantingRows' },
  reinforcedPallets: { name:'Усиленные поддоны',desc:'Сборочный двор хранит на одну корзину больше.',cost:280,icon:'basket',requires:'basketTakeoff',gate:'loadingYard' },
  loadingAccess: { name:'Грузовой подъезд',desc:'Быстрее везти полную корзину по садовой тропе.',cost:235,icon:'fastBasket',requires:'basketTakeoff',gate:'production' },
  gravelShoulder: { name:'Укреплённая обочина',desc:'Укрепление дороги обходится дешевле.',cost:340,icon:'map',requires:'loadingAccess',gate:'production' },
  fleetDispatch: { name:'Быстрый пересчёт маршрута',desc:'Свободные роботы раньше ищут следующую задачу.',cost:430,icon:'speed',requires:'gravelShoulder',gate:'robotics' },
  sharedLog: { name:'Общий журнал',desc:'Сеть роботов дольше помнит производственные наблюдения.',cost:520,icon:'table',requires:'fleetDispatch',gate:'robotPlanning' },
  powerPatrol: { name:'Сетевой обход',desc:'Генераторы и обслуженные насосы дольше работают без перерыва.',cost:360,icon:'work',requires:'insulatedPoles',gate:'overloadProtection' },
  longCouplings: { name:'Долговечные муфты',desc:'Заправленный генератор медленнее изнашивается.',cost:420,icon:'fuel',requires:'powerPatrol',gate:'overloadProtection' },
  toolRoll: { name:'Сменные инструменты',desc:'Ускоряет переналадку рецептов.',cost:265,icon:'work',requires:'basketTakeoff',gate:'production' },
  coursePrep: { name:'Подготовка к курсу',desc:'Курс занимает меньше времени.',cost:360,icon:'arrowUp',requires:'toolRoll',gate:'training' },
  fieldObservations: { name:'Полевые наблюдения',desc:'Ускоряет работу ёжика в лаборатории.',cost:495,icon:'flask',requires:'coursePrep',gate:'fieldLab' },
  freightReputation: { name:'Репутация поставщика',desc:'Контракты приносят больше монет.',cost:410,icon:'coin',requires:'gravelShoulder',gate:'production' },
  canopyCare: {name:'Уход за кронами',desc:'Все плодовые деревья созревают на 15% быстрее по времени.',cost:465,icon:'tree',requires:'orchardStewards',gate:'strongRootstock'},
  irrigationRows: {name:'Капельные линии',desc:'Все политые полевые культуры созревают на 15% быстрее по времени.',cost:395,icon:'water',requires:'rowMarkers',gate:'greenhouseModern'},
  yardExtension: {name:'Двойные стеллажи',desc:'Каждый сборочный двор хранит ещё одну полную корзину.',cost:460,icon:'basket',requires:'reinforcedPallets',gate:'loadingYard'},
  freightBags: {name:'Грузовые ранцы',desc:'Грузчики и пешие курьеры несут ещё 12 товаров за рейс.',cost:420,icon:'crate',requires:'houseDispatch',gate:'freight'},
  efficientEngines: {name:'Экономичный двигатель',desc:'Тракторы расходуют на 25% меньше топлива в пути.',cost:645,icon:'fuel',requires:'freightHub',gate:'factoryEfficiency'},
  assemblyCalibration: {name:'Точная калибровка',desc:'Все мастерские, мельницы и фабрики готовят на 18% быстрее.',cost:560,icon:'work',requires:'furnaceCrew',gate:'factoryEfficiency'},
  robotEfficientCells: {name:'Энергоэффективные ячейки',desc:'Роботы расходуют на 20% меньше заряда в пути и на работе.',cost:615,icon:'speed',requires:'fleetDispatch',gate:'robotPlanning'},
  robotCargoRacks: {name:'Модульный захват',desc:'Роботы перевозят ещё 20 товаров или одну дополнительную корзину за рейс.',cost:740,icon:'crate',requires:'robotEfficientCells',gate:'robotNetwork'},
  robotChargeCoils: {name:'Импульсная зарядка',desc:'Роботы восстанавливают заряд на 35% быстрее.',cost:670,icon:'fuel',requires:'robotEfficientCells',gate:'robotNetwork'},
  networkLearning: {name:'Адаптивная модель',desc:'Новые наблюдения сети имеют на 25% больший вес, до предельной точности.',cost:850,icon:'flask',requires:'sharedLog',gate:'estateModel'},
};

export const LATE_UPGRADE_BALANCE = {
  canopyTime:.85, fieldTime:.85, yardSlots:1, freightCargo:12, tractorFuelFactor:.75,
  craftSpeed:1.18, robotDrain:.8, robotCargo:20, robotBaskets:1,
  robotChargeRate:1.35, robotLearning:1.25,
};

export const COMMON_HEDGEHOG_NAMES = ['Клён', 'Шишка', 'Мята', 'Плюш', 'Тиша', 'Иголка', 'Рыжик', 'Орешек', 'Слива', 'Крош', 'Крапинка', 'Зёрнышко', 'Брусника', 'Веточка', 'Мох', 'Осока', 'Туман', 'Печенька', 'Папоротник', 'Жёлудь', 'Морошка', 'Хвостик',
  'Профитролька', 'Бубенок', 'Колобок', 'Ведьмак', "Д'ёжик", 'Крендель', 'Горошек', 'Плюшка', 'Черныш', 'Чернильник', 'Трюфель', 'Чабрец'];

export const RARE_HEDGEHOG_NAMES = ['Луномох', 'Плюмберри', 'Ёжимир', 'Травосвет', 'Семёрка', 'Росинант', 'Пыльцебор', 'Снежегрив'];

export const HEDGE_NAME_LIMIT = 24;


// Perks. Each rarity table contains the stat modifiers. Unique job entries end with the chance per completed action.

export const PERK_TIERS = [
  { id: 'common', label: 'Обычный', weight: 50 },
  { id: 'uncommon', label: 'Необычный', weight: 27 },
  { id: 'rare', label: 'Редкий', weight: 14 },
  { id: 'epic', label: 'Эпический', weight: 6 },
  { id: 'legendary', label: 'Легендарный', weight: 2.7 },
  { id: 'godly', label: 'Божественный', weight: .3 },
];

export const PERK_WEIGHT_TOTAL = PERK_TIERS.reduce((total, tier) => total + tier.weight, 0);

export const PERKS_BY_TIER = [
  [
    ['steadyRhythm','Ровный темп','Тратит на 12% меньше сил на сбор.','apple',{harvestStamina:.88}],
    ['softHitch','Податливая сцепка','Быстрее подсоединяет корзину на погрузке.','fastBasket',{hitch:.85}],
    ['cleanTable','Чистый стол','Быстрее готовит мастерскую к смене рецепта.','table',{setup:.8}],
    ['pockets', 'Полные карманы', 'Берёт на один плод больше.', 'basket', { carry: 1 }],
    ['glean', 'Внимательный', '22% шанс найти дополнительный плод.', 'apple', { glean: .22, research: 1.12, wear: .9, training: .9 }],
    ['bloom', 'Любит цветы', 'Бодрость даёт ещё 15 процентных пунктов скорости.', 'flower', { bloom: .15 }],
    ['trail', 'Знает тропинки', 'Ходит на 8% быстрее.', 'speed', { speed: 1.08, drive: 1.06 }],
    ['hearty', 'Крепкое здоровье', '+8 к запасу сил.', 'endurance', { stamina: 8 }],
  ], [
    ['handoff','Подхват','Может подхватить урожай рядом с корзиной, если несущий ёжик устал.','crate',{handoff:1}],
    ['packedLoad','Плотная укладка','Берёт на 7 товаров больше в короткий рейс.','crate',{shortCargo:7}],
    ['goodBreakfast','Хороший завтрак','Горячая еда даёт больше сил на рабочую смену.','bread',{meal:.18}],
    ['satchel', 'Плотная сумка', 'Два дополнительных плода за поход.', 'basket', { carry: 2 }],
    ['sharp', 'Чуткий нос', 'Замечает цветы на 40 шагов дальше.', 'foraging', { detect: 40, extraBerries: 2 }],
    ['steady', 'Проворные лапки', 'На 15% меньше времени на сбор.', 'apple', { harvest: .85, craft: .92, service: .93 }],
    ['early', 'Ранний подъём', 'На 15% меньше времени на сон.', 'bed', { rest: .85 }],
    ['runner', 'Быстрый ход', 'Ходит на 17% быстрее.', 'speed', { speed: 1.17 }],
  ], [
    ['cleanMix','Чистый замес','Забирает назад банку после каждой третьей партии с банками.','jam',{jarRecycle:3}],
    ['lightHitch','Лёгкая сцепка','Если склад близко и готовы две корзины, отвозит обе сразу.','fastBasket',{doubleBasket:1}],
    ['preciseDock','Точный причал','Быстрее выгружает товар перед ближайшим отправлением.','track',{dockUrgency:1.55}],
    ['oak', 'Дубовая выносливость', '+24 к запасу сил.', 'endurance', { stamina: 24 }],
    ['picker', 'Знаток спелости', 'На 30% меньше времени на сбор.', 'apple', { harvest: .7 }],
    ['hauler', 'Грузчик', '+3 плода за поход. Ходит на 10% медленнее.', 'basket', { carry: 3, speed: .9 }],
    ['nimble', 'Подвижный', 'Ходит на 28% быстрее, но запас сил меньше на 12.', 'speed', { speed: 1.28, stamina: -12 }],
    ['dawn', 'Первые лучи', 'На 28% меньше времени на сон.', 'bed', { rest: .72 }],
  ], [
    ['reliefShift','Сменщик','Выпускает партию в ближайшей свободной мастерской, пока коллега отдыхает.','table',{relief:1}],
    ['quietMechanic','Тихий механик','Останавливает накопление износа у обслуженного генератора и ремонтирует его в паузах.','fuel',{preventive:1}],
    ['distantPartner','Напарник на дистанции','При совместном сборе ускоряет подход и переноску, помогает подхватить чужой урожай.','seed',{coopPace:1.36,handoff:1}],
    ['pollen', 'Следопыт', 'Замечает цветы на 100 шагов дальше. Бодрость даёт ещё 20 пунктов скорости.', 'flower', { detect: 100, bloom: .2, extraBerries: 3 }],
    ['sweep', 'Чистый сбор', '50% шанс найти дополнительный плод.', 'apple', { glean: .5, craft: .9 }],
    ['iron', 'Железный ёж', '+36 к запасу сил, ходит на 12% медленнее.', 'endurance', { stamina: 36, speed: .88, mine: .9 }],
    ['sprint', 'Спринтер', '+50% скорости, запас сил меньше на 24.', 'speed', { speed: 1.5, stamina: -24 }],
    ['laden', 'Плечистый', '+4 плода за поход, сон на 20% дольше.', 'basket', { carry: 4, rest: 1.2 }],
  ], [
    ['crewChief','Бригадир сбора','Помогает соседям собрать больше и передать урожай по цепочке к корзине.','hedge',{crew:3}],
    ['shiftOwner','Хозяин смены','При нехватке сырья производит запасной товар из доступных ингредиентов.','table',{fallbackBatch:1}],
    ['transplantMaster','Мастер пересадки','После пересадки ближайшие растения созревают раньше.','graft',{replant:.56}],
    ['moon', 'Лунный сон', 'Спит вдвое меньше. Запас сил меньше на 14.', 'bed', { rest: .5, stamina: -14 }],
    ['wind', 'Попутный ветер', '+70% скорости. Берёт на один плод меньше.', 'speed', { speed: 1.7, carry: -1 }],
    ['granary', 'Живая кладовая', '+6 плодов за поход. На сбор уходит на 30% больше времени.', 'basket', { carry: 6, harvest: 1.3 }],
    ['bees', 'Друг пчёл', 'Цветы видны на 160 шагов дальше. Бодрость даёт ещё 40 пунктов скорости.', 'flower', { detect: 160, bloom: .4, extraWater: 1 }],
    ['twilight', 'Сумеречный сбор', 'Собирает вдвое быстрее, но спит на 30% дольше.', 'apple', { harvest: .5, rest: 1.3 }],
  ], [
    ['gardenHeart','Сердце сада','Постоянно поливает, собирает и освобождает полные корзины своего сада.','water',{wholePlot:1}],
    ['soloWorks','Цех в одиночку','Параллельно готовит промежуточный продукт и использует его в основном рецепте.','work',{parallelBatch:1}],
    ['soloSchool','Школа одного ёжика','Опытный наставник позволяет учиться сразу нескольким ёжикам.','arrowUp',{school:2}],
    ['lightning', 'Молния', 'Двигается втрое быстрее. Запас сил вдвое меньше.', 'speed', { speed: 3, endurance: .5 }],
    ['mountain', 'Гора', '+70 к запасу сил, +5 плодов за поход. Скорость вдвое ниже.', 'strength', { stamina: 70, carry: 5, speed: .5, coal: 1 }],
    ['star', 'Путеводная звезда', 'Замечает цветы на 260 шагов дальше. Сон на 60% дольше.', 'flower', { detect: 260, rest: 1.6 }],
    ['marathon', 'Нескончаемая смена', 'Запас сил удвоен. Сон в полтора раза дольше.', 'endurance', { endurance: 2, rest: 1.5 }],
    ['handful', 'Щедрая земля', 'Сбор вдвое быстрее и всегда даёт лишний плод, если есть место. Скорость ходьбы ниже на 30%.', 'apple', { harvest: .5, glean: 1, speed: .7 }],
  ],
];

export const UNIQUE_JOB_PERKS = {
  basketSwap: ['instantBasket','Быстрая смена корзин','Снимает полную корзину почти мгновенно и сразу освобождает место для новой.','fastBasket',{hitch:.12},.00012],
  terminal: ['ferryKeeper','Хранитель переправы','При доставке к терминалу сохраняет ближайшее отправление для опаздывающего груза.','track',{holdFerry:1},.00018],
  backupFuel: ['reserveShift','Резервная смена','Переводит свой генератор на совместимое топливо, когда основное кончилось.','fuel',{switchFuel:1},.00014],
  harvest: ['orchardEye','Зоркий садовник','Собирает урожай сразу с трёх соседних растений, если в корзине хватает места.','apple',{},.000013],
  water: ['rainmaker','Дождевик','Сам поливает ближайшие сухие посадки.','water',{},.00010],
  forage: ['berryWhisperer','Ягодный след','Собирает вдвое больше диких ягод. Через две секунды созревает другой куст.','berry',{},.00013],
  scout: ['woodlandSense','Чутьё леса','Собранный цветок бодрости действует на минуту дольше.','flower',{},.00035],
  vendor: ['silverTongue','Нэпман','Обслуживает до двух заказов сразу. Требуется на 30% меньше товаров, оплата на 30% выше.','coin',{},.00017],
  haul: ['bridgekeeper','Мастер корзинки','Создаёт три медленные корзинки с бонусным грузом. Ускоряет себя и ближайших ёжиков с корзинками на 30%.','fastBasket',{haul:1.3},.00016],
  restock: ['longHauler','Дальний рейс','Берёт на 18 товаров больше за пеший рейс.','crate',{cargo:18},.00016],
  driver: ['roadCaptain','Капитан дороги','Трактор под его управлением ездит без топлива.','fastBasket',{},.00018],
  maker: ['batchMaster','Стахановец','Готовит в 2,5 раза больше за партию. Работа занимает в полтора раза больше времени.','table',{},.00017],
  miner: ['stoneListener','Майнкрафтер','Копает на 25% быстрее. В 5% циклов добывает впятеро больше угля.','soil',{mine:.8},.00018],
  researcher: ['brightSpark','Альберт и Эйнштейн','Приносит на 20% больше очков. Его копия помогает с выбранным проектом.','speed',{research:1.2},.00022],
  operator: ['steadyCurrent','Ровный Ток','Защищает генераторы в радиусе 50 метров. При работе в сети питает две малые машины.','fuel',{},.00036],
};


// Markets, land purchases and visitor orders. NPC offers contain apples, berries, pre-multiplier coins and dialogue.

export const PERMIT_PRICE = 2500;

export const FARM_PRICE = 1000;

export const ORCHARD_LAND_PRICE = 2000;

export const ORCHARD_LAND_GROWTH = 2.5;

export const FARM_LAND_GROWTH = 2;

export const MOVE_FARM_PRICE = 160;

export const BERRY_OFFER_DELAY = 7 * 60_000;

export const FIRST_VISITOR_DELAY = 14_000;

export const VISITOR_INTERVALS = { high: 30_000, medium: 42_000, low: 55_000 };

export const VISITOR_STRIDE = 145;

export const MARKET_UPGRADES = {
  shelves: { label: 'Полки', desc: '+100 мест в каждом отсеке', base: 70, max: 3 },
  queue: { label: 'Очередь', desc: '+2 места для покупателей', base: 85, max: 3 },
  sign: { label: 'Вывеска', desc: 'Покупатели приходят чаще', base: 95, max: 3 },
  value: { label: 'Репутация', desc: '+12% к оплате заказа', base: 110, max: 3 },
};

export const GLOBAL_UPGRADES = {
  boots: { label: 'Дорожные башмачки', desc: 'Все ёжики ходят на 4% быстрее за уровень.', icon: 'speed', base: 170, max: 3, bonus: .04 },
  tools: { label: 'Набор садовода', desc: 'Ёжики собирают яблоки на 8% быстрее за уровень во всех садах.', icon: 'pickApple', base: 155, max: 3, bonus: .08 },
  teahouse: { label: 'Чайная у дома', desc: 'Сон всех ёжиков короче на 8% за уровень.', icon: 'bed', base: 190, max: 3, bonus: .08 },
  harnesses: { label: 'Ремни для ящиков', desc: 'Ёжики берут на 8 плодов больше за рейс из дома в любую лавку.', icon: 'crate', base: 180, max: 3, bonus: 8 },
  guild: { label: 'Торговая гильдия', desc: 'Все лавки получают на 5% больше монет за заказ за уровень.', icon: 'coin', base: 235, max: 3, bonus: .05 },
  greenhouse: { label: 'Тёплые укрытия', desc: 'Политые ягоды созревают за время на 10% меньше за уровень.', icon: 'graft', base: 260, max: 2, bonus: .10, berryFarm: true },
};

export const SOIL_SPACING = 250;

export const MARKET_REACH = 700;

export const MARKET_BALANCE = {
  stallPriceStep:850, relocationPrice:80, initialReserve:100, firstStallCredits:1,
  shelvesCapacity:240, capacityPerShelf:100, stallUpgradeGrowth:1.8, globalUpgradeGrowth:1.65,
  openQueue:3, closedQueue:2, extraQueuePerUpgrade:2, queueStride:110,
  queueFirstOffset:28, queueAlongSpacing:12, queueSideSpacing:21,
  roadGapMin:46, roadGapMax:180, houseDemandRadius:450, nearHouseDemand:.28, roadDemand:[1,.56,.48,.78,.7],
  placement: { mapMargin:100, riverMargin:80, houseGap:116, plotGap:72, stationGap:130, stallGap:165,
    corners:[[-42,-32],[42,-32],[-42,26],[42,26]], openScale:2 },
  steadyQueue:2, bonusQueue:1, moveRefundRate:.5, rivalPressure:.85, competitionFloor:.28, highDemand:.85, mediumDemand:.6,
  staffedRadius:100, fruitStockThreshold:10, productStockThreshold:8,
  staffedTrafficFactor:.4, signTrafficBonus:.22, returningVisitorFactor:.95, extraApproachHandling:7,
  earlyVisitorLines: { machinist:'После обеда вернусь к работе. Есть яблоки?' },
  uniqueVisitorChance:.25, nearestEntranceChance:.72, uniqueAfterSales:1,
  firstOrdinaryVisitor:'bobby', featuredVisitors:['bobby','bobby'], berryVisitors:['agatha','lily'],
  rawPriceRate:.72, productOrderChance:.46, productOrderMin:3, productOrderVariants:5, productOrderBaseCoins:100,
  valuePerLevel:.12, ledgerBonus:.08, trustedStallBonus:.06,
  serviceMinimumMs:2500, serviceBaseMs:11900, serviceHandlingMs:800, serviceTimeFactor:.65,
  cargoBase:23, cargoPerStrength:9, tradeCrates:12, trailSatchels:16, recentSalesLimit:5,
};

export const FARM_BALANCE = {
  upgradesToBuy:2, berrySeedPrice:35, wheatSeedPrice:35, starterBerrySeeds:2, productionWheatSeeds:4,
  wateringCanPrice:260, normalCan:3, largeCan:5, maxRefillMs:18_000, refillMsPerStep:9,
  waterRadius:145, rainmakerPlants:6, rainmakerIntervalMs:6000, rainmakerRetryMs:500,
  glazedPrice:850, depotPrice:210, mulchPrice:90,
  regularBerryMs:14_000, richBerryMs:18_000, waterUpgradeFactor:.8, glassFactor:.78,
  wetlandRadius:420, wetlandFactor:.7,
  initialWildYield:12, initialWildSpread:3, initialWildYieldStep:3, wildRegrowthMs:145_000, wildRegrownYield:14,
  forageBase:5, foragePerStat:3, forestPockets:4, forestLining:2, berryWhisperYield:2, berryWhisperRegrowthMs:2000,
};

export const CUSTOMERS = {
  bobby: { name: 'Фермер Бобби', look: 'farmer', regular: true, offers: [
    [200, 0, 125, 'Моя лошадь Звёздочка сегодня заработала двести яблок. Спорить с ней бесполезно.'],
    [140, 0, 96, 'Звёздочка сама открыла ворота. Пока я их чиню, возьму ей гостинец.'],
    [180, 0, 115, 'На ферме тихо. Обычно это значит, что лошадь уже у яблонь.'],
    [100, 0, 75, 'Я поставил на весы корзину, а Звёздочка поставила на них копыто. Весы проиграли.'],
    [160, 0, 106, 'Спрятал яблоки в сарае. Теперь лошадь встречает меня прямо у сарая.'],
    [120, 0, 84, 'Звёздочка привезла меня к вам сама. Кажется, ей знаком этот поворот.'],
    [150, 0, 99, 'Сегодня праздник на ферме. Лошадь уже нарядилась, осталось купить угощение.'],
  ] },
  agatha: { name: 'Бабушка Агата', look: 'elder', regular: true, offers: [
    [0, 50, 175, 'Пятьдесят ягод на пирог. Внуки опять заявятся голодные, а кот первым займёт стул.'],
    [35, 40, 178, 'Яблоки с ягодами, как у моей мамы. Внуки рецепт выпрашивают, а тесто месить не хотят.'],
    [0, 45, 160, 'Записывай: ягоды осторожно, сахар щепоткой. Кота с кухни выставить, если получится.'],
    [0, 55, 192, 'У меня форма большая. В прошлый раз пирога хватило ровно на один семейный чай.'],
    [40, 35, 174, 'Кот спит на тетради с рецептами. Ну и ладно, начинку я помню.'],
    [0, 50, 175, 'Внуки спорят, кому корочка. Я им испеку два пирога, пусть считают сами.'],
    [30, 45, 184, 'Раньше пирог остывал на окне. Теперь внуки караулят там с тарелками.'],
  ] },
  lily: { name: 'Художница Лили', look: 'artist', regular: true, offers: [
    [0, 80, 268, 'Восемьдесят ягод, пожалуйста. Мне нужен фиолетовый, как небо в тени. Фартук уже в краске!'],
    [0, 65, 225, 'Смешала два оттенка, и оба оказались на рукаве. Попробую ещё раз.'],
    [0, 60, 210, 'Рисую реку на закате! Мне осталось подобрать цвет для самого края воды.'],
    [0, 75, 250, 'Только нашла нужный оттенок, как опрокинула баночку. Зато пол теперь красивый.'],
    [0, 70, 238, 'Приготовила чистый фартук! Берём ставки, сколько он продержится?'],
    [0, 85, 278, 'Холст в этот раз огромный. Если ягоды останутся, нарисую ими рамку.'],
    [0, 55, 194, 'Мне нужен цвет вечерней тени под кустом. Да, там точно есть фиолетовый!'],
  ] },
  traveler: { name: 'Путник', look: 'traveler', offers: [
    [45, 0, 35, 'Возьму немного яблок в дорогу. За мостом долго негде остановиться.'],
    [65, 0, 46, 'Дорога сегодня длинная. Лучше взять яблок с запасом.'],
    [40, 0, 32, 'Какие у вас яблоки! Дайте, пожалуйста, корзинку в дорогу.'],
  ] },
  baker: { name: 'Пекарь', look: 'baker', offers: [
    [90, 0, 66, 'Сегодня пеку яблочные булочки. У вас найдётся начинка на целый противень?'],
    [110, 0, 78, 'Тесто уже подходит. Теперь нужны яблоки для двух больших форм.'],
    [40, 20, 83, 'На один противень пойдут яблоки, на другой ягоды. Посмотрим, какие пирожки разберут первыми.'],
  ] },
  teacher: { name: 'Учительница', look: 'teacher', offers: [
    [55, 0, 43, 'Дети выиграли школьный забег. Куплю им яблоки к обеду.'],
    [80, 0, 59, 'На перемене все бегут в сад. Сегодня сад сам придёт к ним в корзинке.'],
  ] },
  fredericks: { name: 'Эндрю Джеффри Фредерикс', look: 'fredericks', unique: true, firstStall: true, offers: [
    [46, 0, 69, 'На уроке разбирали английские двусмысленности. Не притворяйтесь, что вы не поняли. А теперь мне яблок, please.'],
    [36, 0, 58, 'На вопрос «Как прошла ночь?» в учебнике отвечают скучно. В жизни всё интереснее. Дайте яблок к чаю.'],
    [26, 16, 94, 'Как будет «пикантный» по-английски? Расскажу за чаем. Яблоки и ягоды беру на себя.'],
  ] },
  porter: { name: 'Возчик', look: 'porter', offers: [
    [75, 0, 57, 'Возвращаюсь с пустой телегой. На яблоки место найдётся.'],
    [60, 0, 46, 'Взял короткую дорогу через лес. Теперь по пути домой нужен перекус.'],
  ] },
  postwoman: { name: 'Почтальонка', look: 'postwoman', offers: [
    [36, 0, 29, 'До последнего дома два холма. Возьму яблоки, пока сумка почти пуста.'],
    [52, 0, 39, 'Письма доставлены. Теперь можно отправить корзинку яблок на почту.'],
    [0, 15, 38, 'Хочу сварить ягодное варенье для соседки. Она всегда оставляет мне чай на крыльце.'],
  ] },
  beekeeper: { name: 'Пасечник', look: 'beekeeper', offers: [
    [72, 0, 55, 'Пчёлы сегодня заняты клевером. А я варю яблочный компот с мёдом.'],
    [48, 0, 37, 'Вечером чаепитие у ульев. Добавлю яблочные дольки к лепёшкам.'],
    [0, 16, 44, 'К свежему мёду в этом году попробую ягодный соус. С маленькой корзинки и начну.'],
  ] },
  mushroomer: { name: 'Грибница', look: 'mushroomer', offers: [
    [44, 0, 35, 'За лесом нашла столько грибов, что пришлось вернуться за корзиной. Возьму яблоки в дорогу.'],
    [28, 22, 93, 'Ягоды в этот раз оставила птицам. Для своего варенья наберу у вас.'],
  ] },
  tailor: { name: 'Портниха', look: 'tailor', offers: [
    [54, 0, 41, 'Всю неделю шью костюмы к ярмарке. Коллегам к чаю пригодятся яблоки.'],
    [32, 0, 26, 'Нашла ткань цвета зелёного яблока. Хочу сравнить с настоящим.'],
  ] },
  doctor: { name: 'Фельдшер', look: 'doctor', offers: [
    [68, 0, 49, 'В амбулатории сегодня длинная смена. Оставим яблоки на общем столе.'],
    [46, 0, 35, 'На обратном пути заеду к коллегам. Они просили что-нибудь к чаю.'],
  ] },
  librarian: { name: 'Библиотекарша', look: 'librarian', offers: [
    [61, 0, 44, 'Сегодня читаем сказки в саду. Яблок хватит и ребятам, и взрослым.'],
    [30, 20, 87, 'Принесу пирог на встречу книжного клуба. Яблоки и ягоды пойдут в начинку.'],
  ] },
  fisherman: { name: 'Рыбак', look: 'fisherman', offers: [
    [38, 0, 30, 'Рыба клюёт под старым мостом. Посижу там подольше, если будет чем перекусить.'],
    [58, 0, 43, 'Удочки уже уложены. Осталось поделить яблоки на всю компанию.'],
  ] },
  potter: { name: 'Гончар', look: 'potter', offers: [
    [64, 0, 47, 'Из печи вышла новая миска. Хочу поставить её на витрину с яблоками.'],
    [42, 18, 86, 'Для пробы новых кружек заварим фруктовый чай. Возьму яблоки и немного ягод.'],
  ] },
  cartographer: { name: 'Картограф', look: 'cartographer', offers: [
    [46, 0, 34, 'На старой карте этой тропинки нет. Обойду её целиком, захвачу яблок в дорогу.'],
    [74, 0, 54, 'Съёмка местности займёт весь день. Поделюсь яблоками с помощниками.'],
  ] },
  student: { name: 'Студентка', look: 'student', offers: [
    [35, 0, 28, 'Завтра занятия с утра. Соберу яблоки на всю нашу компанию.'],
    [50, 0, 38, 'Мы наконец сдали проект и решили устроить пикник у реки.'],
    [22, 12, 43, 'Для пикника хочу и яблоки, и ягоды. Каждый в нашей группе принёс по маленькой миске.'],
  ] },
  stankevich: { name: 'Станкевич', look: 'dean', unique: true, offers: [
    [64, 0, 115, 'Если студенты опять забудут про сложность, всех отчислю… с дегустации. А мне — ровно 64 яблока.'],
    [48, 0, 94, 'Сегодня разбираем деревья поиска. А для перерыва хватит и сорока восьми яблок.'],
  ] },
  mayatin: { name: 'Маятин', look: 'lecturer', unique: true, offers: [
    [32, 0, 102, 'Ха! Хотел купить множество яблок. В дискретной математике уточнили: ровно 32 элемента.'],
    [40, 0, 106, 'У корзинок сегодня лекция по комбинаторике. Возьму эту, с сорока яблоками.'],
  ] },
  vlad: { name: 'Влад Сергей', look: 'hoodie', unique: true, offers: [
    [48, 0, 109, 'На практике сегодня массивы. Я возьму 48 яблок, чтобы было на чём показать сортировку.'],
    [38, 0, 89, 'Массив почти отсортирован. Осталось отсортировать яблоки по корзинкам.'],
  ] },
  cookie: { name: 'Ёжик Куки', look: 'hedgehog', unique: true, offers: [
    [1, 0, 440, 'Одно яблоко, пожалуйста. Монеты я всё равно не ем, а яблоки вкусные.'],
    [1, 0, 440, 'Положите самое красное яблоко. Унесу его сам, даже корзинка не нужна.'],
  ] },
  mister: { name: 'Мистер П.', look: 'suit', unique: true, offers: [
    [70, 0, 132, 'Семьдесят яблок. Вопрос исключительно хозяйственный. Корзинку потом верну, как договорились.'],
    [52, 0, 112, 'Заеду за корзинкой до сумерек, пока дорога свободна. Пятьдесят два яблока.'],
  ] },
  freddie: { name: 'Фредди Меркьюри', look: 'singer', unique: true, offers: [
    [75, 0, 150, 'Дорогуша, яблок для всей группы! Успею к репетиции, если корзинка уже готова.'],
    [40, 0, 108, 'Устроим маленький пикник после репетиции. Дай нам яблок на всех.'],
  ] },
  tsoi: { name: 'Виктор Цой', look: 'tsoi', unique: true, offers: [
    [60, 0, 113, 'Ночью едем на репетицию. Положите яблок в дорогу для всех.'],
    [36, 0, 88, 'У нас ещё есть немного времени до репетиции. Возьму яблок и пойду к реке.'],
  ] },
  bomshtein: { name: 'Марк Бомштейн', look: 'bomshtein', unique: true, offers: [
    [48, 0, 103, 'Разбирали новую партитуру за роялем и засиделись. Возьму яблоки для музыкантов.'],
    [34, 0, 92, 'Когда весь вечер за клавишами, особенно хочется свежих яблок.'],
    [0, 18, 104, 'После репетиции заварим чай. Дайте немного ягод к нему, пожалуйста.'],
  ] },
  kharinov: { name: 'Вячеслав Харинов', look: 'kharinov', unique: true, offers: [
    [92, 0, 120, 'После службы соберёмся за общим столом. Положите, пожалуйста, яблок для прихожан.'],
    [54, 0, 100, 'Навестим соседей после службы. Возьму по яблоку на каждого.'],
  ] },
  butusov: { name: 'Вячеслав Бутусов', look: 'butusov', unique: true, offers: [
    [68, 0, 116, 'В зале уже проверяют звук. Возьму яблок для команды, пока есть время.'],
    [46, 0, 94, 'После концерта выезжаем рано. Оставьте яблоки музыкантам в дорогу.'],
    [35, 16, 116, 'В зале уже проверяют звук. Возьму яблок и ягод к чаю для команды.'],
  ] },
  voldemar: { name: 'Вольдемар', look: 'voldemar', unique: true, offers: [
    [36, 0, 68, 'Смену в Яндекс Доставке закончил, кассету перемотал. Теперь яблоки на вечернюю партию в D&D.'],
    [28, 12, 78, 'Возьму яблоки и ягоды к столу. Музыку для подземелья я уже записал на кассету.'],
    [24, 0, 67, 'Доставки на сегодня всё. У мастера уже разложены кубики, а я захвачу яблоки к столу.'],
    [0, 16, 64, 'После доставок спешу на D&D. Хотел взять к столу ягод и послушать кассету по дороге.'],
  ] },
  gardener: { name:'Садовница Зоя', look:'gardener', offers: [[60, 0, 58, 'Посажу семечки от самых румяных яблок.'], [0, 25, 84, 'Ягоды оставлю к полднику. В саду ещё полно работы.']] },
  miller: { name:'Мельник Фёдор', look:'miller', offers: [[70, 0, 57, 'Жернова сегодня крутятся с рассвета. Хоть яблоко съем на ходу.'], [80, 0, 62, 'К мешкам муки добавлю корзину яблок для пекаря.']] },
  confectioner: { name:'Кондитер Лада', look:'confectioner', offers: [[45, 0, 48, 'Возьму яблоки для карамели.'], [0, 36, 118, 'Ягоды нужны для глазури. Сегодня она будет розовой.'], [30, 20, 94, 'Попробую яблочную начинку с кислой ягодой.']] },
  honeykeeper: { name:'Пасечница Рада', look:'honeykeeper', offers: [[40, 0, 40, 'Пчёлы сегодня шумят. Куплю яблок и ещё раз проверю ульи.'], [0, 24, 85, 'Угощу соседку ягодами, у неё как раз есть свежий мёд.']] },
  dispatchRider: { name:'Курьер Лев', look:'dispatchRider', offers: [[55, 0, 48, 'До следующего адреса два поворота. Успею взять яблоки.'], [32, 18, 94, 'Замотаю ягоды в платок, чтобы не раздавить в сумке.']] },
  cook: { name:'Повар Мирон', look:'cook', offers: [[95, 0, 76, 'На кухне сегодня очередь. Яблоки пойдут на гарнир.'], [20, 35, 132, 'Кисло-сладкая начинка. И яблоки, и ягоды сюда, пожалуйста.']] },
  cafeOwner: { name:'Хозяйка кафе Инга', look:'cafeOwner', offers: [[52, 0, 49, 'Возьму яблоки на завтрак для кафе.'], [0, 32, 120, 'Ягодный сироп на витрине закончился к полудню.'], [41, 20, 100, 'Поставлю яблоки и ягоды на стол к завтраку.']] },
  parkRanger: { name:'Смотритель Рустам', look:'parkRanger', offers: [[55, 0, 52, 'Обошёл все тропы, пора устроить привал.'], [40, 21, 107, 'Разложим фрукты на привале у дальнего указателя.']] },
  flutist: { name:'Флейтистка Нина', look:'flutist', offers: [[30, 0, 39, 'Концерт только вечером. Есть время на яблоки.'], [0, 26, 98, 'Возьму ягод, разделим за кулисами.']] },
  machinist: { name:'Механик Данила', look:'machinist', offers: [[60, 0, 54, 'Проверю ремень трактора после обеда. Есть яблоки?'], [45, 20, 92, 'Яблоки мне, ягоды мастеру. Он пока в масле по локоть.']] },
  bridgeKeeper: { name:'Мостовщик Савва', look:'bridgeKeeper', offers: [[77, 0, 64, 'Обещал принести яблоки на дежурство у моста.'], [25, 25, 98, 'Фрукты унесу сторожам. Сегодня долго проверять перила.']] },
};


// Industry. Recipe input units, output per batch and time in milliseconds.

export const PRODUCTION_PRICE = 10_000;

export const JAR_PRICE = 14;

export const ROAD_PRICE = 350;

export const WAREHOUSE_UPGRADES = {
  loadingBay: { discovery:'ruin', name:'Грузовой крюк', cost:450, description:'Нагруженные ёжики идут на 30% быстрее в пределах 150 шагов от склада.' },
  rootCellar: { discovery:'cache', name:'Корнехранилище', cost:800, description:'Курьеры свозят сюда запас картофеля, свёклы и моркови: до 240 каждого вида.' },
  roadsideDepot: { discovery:'pass', name:'Перевалочный двор', cost:1100, description:'Трактор берёт на 48 товаров больше за рейс с этого склада или до него. Нужна дорога поблизости.' },
};

export const CELLAR_GOODS = ['potatoes','beets','carrots'];

const workshopPrices = { first:1500, tenth:20_000, fourteenth:38_000 };
export const BUILDINGS = {
  truckStop:{label:'Грузовая станция',icon:'crate',price:4200,growth:1.55},
  riverPort:{label:'Речной причал',icon:'water',price:6700,growth:1.55},
  workshop: {
    label: 'Мастерская', icon: 'table', price: workshopPrices.first,
    growth: (workshopPrices.tenth / workshopPrices.first) ** (1 / 9),
    taper: { startCount:9, steps:4, price:workshopPrices.tenth, target:workshopPrices.fourteenth },
  },
  mine: { label: 'Угольная шахта', icon: 'coal', price: 2900, growth: 1.65 },
  tractor: { label: 'Красный трактор', icon: 'fastBasket', price: 3600, growth: 1.7 },
  house: { label: 'Дом для ёжиков', icon: 'bed', price: 1800, growth: 1.45 },
  warehouse: { label: 'Склад', icon: 'storage', price: 1200, growth: 1.45 },
};

// Each row describes a recipe named for its main crop. The workshop uses the crop as a filter.
const cropRecipes = {
  apples: [
    ['appleLeather','Яблочная пастила','puree',{apples:12,berries:4}],
    ['bakedApples','Печёные яблоки','apple',{apples:10,flour:3}],
    ['appleTurnover','Слойка с яблоками','pie',{apples:12,flour:6},'fieldKitchen'],
    ['appleButter','Яблочное повидло','jam',{apples:14,jars:3},'rootPreserves'],
    ['appleDumplings','Яблочные клёцки','pie',{apples:10,flour:5,pears:4},'orchardDrinks'],
  ],
  berries: [
    ['berrySyrup','Ягодный сироп','compote',{berries:12,apples:4}],
    ['berryCrumble','Ягодный крамбл','pie',{berries:12,wheat:4,flour:3}],
    ['berryBuns','Ягодные булочки','bread',{berries:10,flour:6},'fieldKitchen'],
    ['berryJelly','Ягодное желе','jam',{berries:12,jars:3},'rootPreserves'],
    ['berryPearPie','Ягодно-грушевой пирог','pie',{berries:12,pears:6,flour:5},'orchardDrinks'],
  ],
  wheat: [
    ['wheatRusks','Пшеничные сухари','bread',{wheat:10,bread:4}],
    ['wheatPorridge','Пшеничная каша','wheat',{wheat:10,apples:4}],
    ['wheatNoodles','Пшеничная лапша','flour',{wheat:8,flour:6},'fieldKitchen'],
    ['grainMix','Сухая зерновая смесь','wheat',{wheat:14,carrots:5,jars:2},'rootPreserves'],
    ['wheatPretzel','Пшеничный крендель','bread',{wheat:10,flour:6},'orchardDrinks'],
  ],
  carrots: [
    ['carrotSoup','Морковно-свекольный суп','carrot',{carrots:9,beets:4,potatoes:4}],
    ['carrotMash','Морковное пюре','carrot',{carrots:10,apples:4}],
    ['carrotFritters','Морковные оладьи','pie',{carrots:10,flour:5},'fieldKitchen'],
    ['pickledCarrots','Маринованная морковь','jar',{carrots:12,jars:3},'rootPreserves'],
    ['carrotCake','Морковный кекс','pie',{carrots:10,flour:6,apples:6},'orchardDrinks'],
  ],
  beets: [
    ['roastBeets','Запечённая свёкла','beet',{beets:10,carrots:3}],
    ['beetSalad','Свекольный салат','beet',{beets:9,apples:4}],
    ['beetBread','Свекольный хлеб','bread',{beets:10,flour:6},'fieldKitchen'],
    ['rootMedley','Овощное ассорти','jar',{beets:10,carrots:6,jars:3},'rootPreserves'],
    ['beetDumplings','Свекольные вареники','pie',{beets:10,flour:6,potatoes:4},'orchardDrinks'],
  ],
  pears: [
    ['pearButter','Грушевое повидло','jam',{pears:10,apples:4,jars:3}],
    ['roastPears','Запечённые груши','pear',{pears:10,wheat:4}],
    ['pearRoll','Грушевый рулет','pie',{pears:9,flour:6},'fieldKitchen'],
    ['driedPears','Вяленые груши','pear',{pears:12,apples:3},'rootPreserves'],
    ['pearBerryDrink','Грушево-ягодный морс','compote',{pears:10,berries:5},'orchardDrinks'],
  ],
  mushrooms: [
    ['roastMushrooms','Запечённые грибы','mushroom',{mushrooms:8,potatoes:4}],
    ['mushroomBroth','Грибной бульон','mushroom',{mushrooms:8,carrots:4}],
    ['mushroomSoup','Грибная похлёбка','mushroom',{mushrooms:9,potatoes:5,carrots:4},'fieldKitchen'],
    ['pickledMushrooms','Маринованные грибы','jar',{mushrooms:10,jars:3},'rootPreserves'],
    ['mushroomTart','Грибной тарт','pie',{mushrooms:10,flour:6,beets:3},'orchardDrinks'],
  ],
  potatoes: [
    ['bakedPotatoes','Печёный картофель','potato',{potatoes:10,carrots:3}],
    ['potatoMash','Картофельное пюре','potato',{potatoes:10,flour:2}],
    ['potatoFlatbread','Картофельные лепёшки','bread',{potatoes:10,flour:5},'fieldKitchen'],
    ['driedPotatoes','Сушёный картофель','potato',{potatoes:12,carrots:4},'rootPreserves'],
    ['potatoGratin','Картофельная запеканка','pie',{potatoes:12,flour:5,mushrooms:4},'orchardDrinks'],
  ],
  marshBerries: [
    ['marshJuice','Сок из болотных ягод','compote',{marshBerries:8,apples:4}],
    ['marshCrumble','Крамбл с болотными ягодами','pie',{marshBerries:8,wheat:4}],
    ['marshBuns','Булочки с болотными ягодами','bread',{marshBerries:8,flour:5},'fieldKitchen'],
    ['marshLeather','Болотная пастила','marshBerry',{marshBerries:10,apples:6},'rootPreserves'],
    ['marshPearDessert','Болотные ягоды с грушей','compote',{marshBerries:10,pears:6},'orchardDrinks'],
  ],
};

const cropDishes = Object.entries(cropRecipes).flatMap(([crop, entries]) =>
  entries.map(([id,label,icon,needs,research]) => ({id,label,icon,needs,research,crop})));
const dishBalance = {
  starter:{amount:6,ms:7500,value:15}, fieldKitchen:{amount:5,ms:10_000,value:22},
  rootPreserves:{amount:5,ms:12_000,value:25}, orchardDrinks:{amount:4,ms:14_000,value:30},
};

export const MINERAL_SUPPLY = {
  copper:{project:'copperSurvey',chance:.08,amount:2}, quartz:{project:'quartzSurvey',amount:2},
  clay:{project:'riverClay',amount:16,cooldownMs:45_000,near:HOUSE},
};
export const LEGACY_RECIPE_RESEARCH = { mushroomPie:'fungiculture', marshJam:'wetlandCrops' };

export const GOODS = {
  apples: { label: 'Яблоки', icon: 'apple' }, berries: { label: 'Ягоды', icon: 'berry' },
  wheat: { label: 'Пшеница', icon: 'wheat' }, flour: { label: 'Мука', icon: 'flour' },
  biofuel: { label: 'Биотопливо', icon: 'biofuel' },
  coal: { label: 'Уголь', icon: 'coal' }, provisions: { label: 'Дорожный паёк', icon: 'bread' },
  jars: { label: 'Банки', icon: 'jar' }, fuel: { label: 'Топливо', icon: 'fuel' },
  slices: { label: 'Яблочные дольки', icon: 'slices', value: 7 },
  compote: { label: 'Яблочный компот', icon: 'compote', value: 9 },
  puree: { label: 'Ягодное пюре', icon: 'puree', value: 10 },
  bread: { label: 'Хлеб', icon: 'bread', value: 13 },
  pie: { label: 'Яблочный пирог', icon: 'pie', value: 19 },
  jam: { label: 'Ягодное варенье', icon: 'jam', value: 19 },
  mixedJam: { label: 'Яблочно-ягодное варенье', icon: 'mixedJam', value: 23 },
  berryCompote: { label: 'Ягодный компот', icon: 'compote', value: 11 },
  ...Object.fromEntries(Object.values(EXPEDITION_CROPS).map(crop => [crop.good,{label:crop.label,icon:crop.icon}])),
  marshBerries: { label:'Болотные ягоды', icon:'marshBerry' },
  potatoRations: { label:'Картофельные пайки', icon:'potato', value:16 },
  beetPreserves: { label:'Маринованная свёкла', icon:'jar', value:19 },
  carrotStew: { label:'Овощное рагу', icon:'carrot', value:22 },
  mushroomPie: { label:'Грибной пирог', icon:'pie', value:28 },
  pearCompote: { label:'Грушевый компот', icon:'compote', value:20 },
  marshJam: { label:'Варенье из болотных ягод', icon:'mixedJam', value:25 },
  copper:{label:'Медный лом',icon:'copper'}, clay:{label:'Глина',icon:'clay'}, quartz:{label:'Кварц',icon:'quartz'},
  copperWire:{label:'Медная проволока',icon:'copperWire'}, bushings:{label:'Керамические втулки',icon:'bushings'},
  tubes:{label:'Пробирки',icon:'tubes'}, terminals:{label:'Контактный блок',icon:'terminals'},
  waterFilter:{label:'Поливочный фильтр',icon:'waterFilter'},
  ...Object.fromEntries(cropDishes.map(({id,label,icon,research}) =>
    [id,{label,icon,value:dishBalance[research ?? 'starter'].value}])),
};

export const PRODUCED_GOODS = Object.keys(GOODS).filter(key => GOODS[key].value);

export const RECIPES = {
  biofuel: { needs:{ apples:16, berries:12 }, amount:6, ms:7200, level:1, commission:true },
  fuel: { needs: { coal: 3 }, amount: 4, ms: 4500, level: 1 },
  provisions: { needs: { apples: 8, berries: 6 }, amount: 3, ms: 5500, level: 1 },
  slices: { needs: { apples: 12 }, amount: 6, ms: 5500, level: 1 },
  compote: { needs: { apples: 16 }, amount: 6, ms: 8500, level: 1 },
  puree: { needs: { berries: 10 }, amount: 5, ms: 6500, level: 1 },
  berryCompote: { needs: { berries: 12 }, amount: 5, ms: 8000, level: 1 },
  flour: { needs: { wheat: 10 }, amount: 6, ms: 7000, level: 1 },
  bread: { needs: { flour: 5 }, amount: 5, ms: 10_000, level: 2 },
  pie: { needs: { apples: 12, flour: 5 }, amount: 4, ms: 13_000, level: 2 },
  jam: { needs: { berries: 14, jars: 4 }, amount: 4, ms: 12_000, level: 2 },
  mixedJam: { needs: { apples: 9, berries: 9, jars: 4 }, amount: 4, ms: 15_000, level: 2 },
  potatoRations: { needs:{potatoes:12,flour:4}, amount:6, ms:7500, level:1, research:'fieldKitchen' },
  beetPreserves: { needs:{beets:10,jars:4}, amount:4, ms:9500, level:2, research:'rootPreserves' },
  carrotStew: { needs:{carrots:8,potatoes:6,beets:3}, amount:5, ms:10000, level:2, research:'fieldKitchen' },
  mushroomPie: { needs:{mushrooms:10,flour:6}, amount:4, ms:13000, level:2, research:'fieldKitchen' },
  pearCompote: { needs:{pears:14}, amount:6, ms:8500, level:1, research:'orchardDrinks' },
  marshJam: { needs:{marshBerries:12,jars:4}, amount:4, ms:13000, level:2, research:'rootPreserves' },
  copperWire:{needs:{copper:3,fuel:1},amount:4,ms:6500,level:1,commission:true},
  bushings:{needs:{clay:5,fuel:1},amount:5,ms:7000,level:1,commission:true},
  tubes:{needs:{quartz:4,fuel:1},amount:4,ms:8000,level:1,commission:true},
  terminals:{needs:{copperWire:4,bushings:2},amount:4,ms:9500,level:2,research:'rootPreserves'},
  waterFilter:{needs:{bushings:4,coal:2},amount:3,ms:8500,level:2,research:'fieldKitchen'},
  ...Object.fromEntries(cropDishes.map(({id,needs,research,crop}) => {
    const {amount,ms} = dishBalance[research ?? 'starter'];
    return [id,{needs,amount,ms,level:research ? 2 : 1,commission:true,research,crop}];
  })),

};

export const STATION_UPGRADES = {
  speed: { label: 'Быстрая работа', cost: 750 },
  yield: { label: 'Крупная партия', cost: 1100 },
  buffer: { label: 'Большой склад', cost: 950 },
  efficiency: { label: 'Экономная топка', cost: 1800 },
};

export const INDUSTRY_BALANCE = {
  housing: { first:10, additional:5, expandedBeds:2, rowHousing:2 },
  station: { baseCapacity:48, normalImprovementMax:1, factoryImprovementMax:2, storageUpgrade:32, modularBonus:32, tier2Price:2300, factoryPrice:5100,
    manualTransfer:24, baseSpeedUpgrade:.25, baseYieldUpgrade:1, largerBatchBonus:1, efficientFuelBonus:1,
    minimumInputBatches:2, minimumExport:8 },
  placement: { mapMargin:70, houseGap:130, plotMargin:65, stationGap:120 },
  road: { priceLength:480, upgradeMultiplier:1.75, surveyMultiplier:.8, minLength:60, maxLength:800,
    overlapDistance:12, paveReach:40, paveHalfLength:125, tractorAccess:180 },
  warehouse: { bayRadius:150, baySpeed:1.3, roadsideReach:105, trailerBonus:48, rootCellarLimit:240 },
  crafting: { factorySpeed:2, workerSpeed:1.18, millSpeed:1.65, millRange:190, millPrice:680,
    efficientFactorySpeed:1.15, batchCraftSpeed:1.25, packingLineSpeed:1.25, furnaceCrewSpeed:1.15, coalKilnSpeed:1.5,
    stakhanovYield:2.5, stakhanovTime:1.5, dexterityRate:.018, factoryFuelBuffer:2, helperStaminaMs:2500,
    jarsPurchaseBatches:6, jarsReorderBatches:3, xpPerOutput:2 },
  mine: { selectRadius:175, baseYield:6, yieldUpgrade:2, timeMs:7500, strengthRate:.018, strikeChance:.05, strikeMultiplier:5, strain:6, exportFuelMinimum:3, exportCoalMinimum:6 },
  provisions: { tiredThreshold:35, restored:15, limit:45 },
  jarPurchaseSizes:[4,8,20], defaultJarPurchase:8, maxFreightReserve:5000,
  tractor: { cargo:96, trailer:132, freightHub:24, freightResearch:16, baskets:4, trailerBaskets:5,
    fuelCrates:4, speed:310, upgradedSpeed:385, speedPerStat:.016, topUpBelow:2.5, topUpMinimum:3,
    refuelAmount:12, tripBasketWeight:10, tripCargoBonus:8, tripStartDistance:180, emptyTank:.000001, retryMs:2000, abandonedPickupMs:8000, extraStopReach:650, driverStrain:5 },
  porter: { speed:115, speedPerStat:7, staminaDrain:.3, cargo:12, cargoPerStrength:2.25, dispatchBonus:4,
    longHaulSpeed:1.5, deliveredStrain:3, retryMs:4500, queueMaxBonus:20, waitBonusMs:60_000,
    loadedBonusMs:120_000, distanceScale:1500 },
  freightPriority: { scientist:6, generator:5, urgentMarket:5, stockedMarket:2, workshopStock:3,
    workshopDirect:4, export:2, basket:1, rootCellar:.65 },
  offline: { baseBatches:4, upgradedBatches:12, baseMs:300_000, upgradedMs:900_000, minimumMs:1000 },
};

export const TRACTOR_SECONDS_PER_FUEL = 12;


// Scientist, research and development. Research rows contain label, branch, tier, prerequisites, RP, coins, materials and description.

export const SCIENTIST_GOODS = {
  apples: 20000, berries: 10000, wheat: 10000, flour: 5000, coal: 1000, fuel: 500,
  slices: 5000, compote: 2000, puree: 5000, bread: 2000, pie: 500, jam: 2000, mixedJam: 500, berryCompote: 2000,
};

export const SCIENTIST_TRIGGER = 10000;

export const SCIENTIST_PRICE = 25000;

export const PROJECTS = {
  irrigation: ['Полив', 'agricultural', 1, [], 4, 250, {wheat:30, berries:40}, 'Открывает насос для посевов.'],
  wideSpray: ['Широкий полив', 'agricultural', 2, ['irrigation'], 12, 750, {wheat:80, flour:25, bushings:6}, 'Увеличивает радиус насоса.'],
  orchardCare: ['Уход за яблонями', 'agricultural', 3, ['wideSpray'], 22, 1450, {apples:150, appleLeather:25}, 'Полив ускоряет созревание яблонь.'],
  fieldTrials: ['Полевые опыты', 'agricultural', 3, ['wideSpray'], 21, 1550, {wheat:120, berries:70, tubes:6}, 'Добавляет по два плода или зерна за урожай.'],
  electricity: ['Электричество', 'electrical', 1, [], 4, 300, {coal:20, fuel:10}, 'Открывает генератор, столбы и работу исследователя.'],
  metering: ['Учёт нагрузки', 'electrical', 2, ['electricity'], 10, 650, {fuel:24, copperWire:6}, 'Открывает прогноз нагрузки и времени работы.'],
  battery: ['Аккумуляторы', 'electrical', 3, ['metering'], 18, 1350, {fuel:55, coal:80, bushings:10}, 'Открывает большие аккумуляторы.'],
  waterwheel: ['Водяное колесо', 'electrical', 3, ['metering'], 21, 1600, {coal:90, wheatRusks:24}, 'Открывает генерацию у реки.'],
  wind: ['Ветряная турбина', 'electrical', 4, ['battery'], 34, 2700, {fuel:95, copperWire:14, bushings:12}, 'Открывает генерацию на открытых участках.'],
  bearings: ['Надёжные подшипники', 'electrical', 3, ['metering'], 20, 1400, {coal:200, fuel:100}, 'Генератор дольше работает между поломками.'],
  factoryEfficiency: ['Экономная фабрика', 'industry', 2, ['electricity'], 14, 1050, {wheatRusks:30, fuel:45}, 'Фабрики делают партии на 15% быстрее.'],
  retrofit: ['Электропривод', 'industry', 3, ['factoryEfficiency','rootPreserves'], 23, 1750, {coal:90, terminals:8, fuel:55}, 'Позволяет перевести фабрику на питание от сети. Автоматические партии больше не расходуют топливо фабрики. При нехватке мощности производство замедляется.'],
  modular: ['Сборный склад', 'industry', 3, ['factoryEfficiency'], 19, 1350, {bread:100, flour:175}, 'Увеличивает рабочие запасы станций.'],
  freight: ['Служба доставки', 'industry', 2, ['electricity'], 14, 1000, {bread:100, fuel:85}, 'Увеличивает грузоподъёмность тракторов.'],
  labExpansion: ['Расширение лаборатории', 'industry', 4, ['retrofit'], 34, 2800, {appleButter:28, tubes:10, fuel:65}, 'Ускоряет работу исследователей над выбранным проектом.'],
  training: ['Учебная площадка', 'workforce', 2, ['irrigation'], 11, 850, {provisions:25, wheatRusks:14}, 'Открывает курсы для ёжиков.'],
  advancedCourses: ['Сложные курсы', 'workforce', 3, ['training'], 23, 1550, {provisions:60, berryCrumble:24}, 'Разрешает тренировать характеристики до 20.'],
  mating: ['Семейный отель', 'workforce', 3, ['training'], 21, 1700, {provisions:90, jam:65}, 'Открывает станцию для появления потомства.'],
  recovery: ['Восстановление', 'workforce', 3, ['training','fieldKitchen'], 18, 1350, {provisions:42, mushroomSoup:16}, 'Ёжики быстрее отдыхают.'],
  decoration: ['Садовая мастерская', 'comfort', 2, ['irrigation'], 9, 650, {apples:100, appleLeather:14}, 'Открывает скамьи и клумбы.'],
  frontage: ['Уютная витрина', 'comfort', 3, ['decoration'], 17, 1200, {compote:40, pearButter:18}, 'Открывает украшения, привлекающие покупателей.'],
  comfort: ['Уютное рабочее место', 'comfort', 3, ['decoration'], 18, 1250, {wheatRusks:25, provisions:32}, 'Открывает навесы для ускорения работы.'],
  landscape: ['Садовая коллекция', 'comfort', 3, ['decoration'], 18, 1300, {berries:90, berrySyrup:26}, 'Открывает статуи, дорожки и цветники.'],
  wardrobe: ['Гардероб', 'comfort', 3, ['decoration'], 17, 1250, {jam:65, wheat:200}, 'Открывает выбор из трёх новых образов.'],
  puzzle: ['Стол головоломок', 'leisure', 2, ['irrigation'], 10, 700, {apples:80, bakedApples:18, flour:25}, 'Открывает игры на логику за монеты.'],
  games: ['Садовые игры', 'leisure', 3, ['puzzle'], 17, 1300, {wheatRusks:30, appleLeather:24}, 'Добавляет игры на память и счёт.'],
  chance: ['Стол удачи', 'leisure', 3, ['puzzle'], 16, 1400, {pie:34, pearButter:18}, 'Открывает игры со ставками в монетах.'],
  recreation: ['Уголок отдыха', 'leisure', 3, ['games'], 19, 1450, {provisions:55, carrotSoup:24}, 'Открывает мебель для зоны досуга.'],
  efficientPumps: ['Экономный насос', 'shared', 3, ['irrigation','metering','fieldKitchen'], 16, 1250, {coal:65, waterFilter:7}, 'Снижает потребление насосов с 4 до 3.'],
  biofuel: ['Плодовое биотопливо', 'shared', 4, ['fieldTrials','electricity'], 24, 1650, {biofuel:24, apples:100, berries:90}, 'Разрешает заправлять генераторы биотопливом.'],
  poweredLoading: ['Электропогрузка', 'shared', 3, ['metering','freight'], 21, 1500, {fuel:100, flour:180}, 'Сокращает погрузку корзин возле сети.'],
  lounge: ['Комната отдыха', 'shared', 4, ['recovery','comfort'], 26, 2000, {provisions:55, mushroomSoup:18, wheatRusks:28}, 'Открывает место для быстрого отдыха.'],
  lamps: ['Светлая лавка', 'shared', 4, ['electricity','frontage','orchardDrinks'], 23, 1750, {pearBerryDrink:23, copperWire:12}, 'Освещённые украшения привлекают покупателей.'],
  festival: ['Праздничная поляна', 'shared', 4, ['landscape','games','orchardDrinks'], 26, 2200, {berryPearPie:24, carrotCake:20}, 'Открывает украшения для оживлённой площади.'],
  controls: ['Управление сетью', 'shared', 5, ['bearings','labExpansion'], 40, 3200, {fuel:110, terminals:16, tubes:14, coal:120}, 'Упрощает диагностику и снижает затраты на ремонт.'],
  fungiculture: ['Лесная грибница','agricultural',2,['irrigation'],12,650,{mushrooms:12,wheat:36},'Открывает выращивание грибов на ферме.'],
  rootBeds: ['Глубокие грядки','agricultural',3,['irrigation'],18,950,{potatoes:20,carrots:18,beets:18,clay:5},'Увеличивает урожай корнеплодов.'],
  fieldKitchen: ['Полевая кухня','industry',2,['irrigation'],12,725,{wheatRusks:15,appleLeather:14,flour:28},'Открывает рецепты горячих блюд, выпечки и поливочного фильтра.'],
  rootPreserves: ['Запасы на зиму','industry',3,['fieldKitchen'],19,1100,{beetSalad:14,jars:12,potatoFlatbread:12},'Открывает рецепты маринадов, сушёных продуктов и контактного блока.'],
  orchardDrinks: ['Гостевой стол','industry',3,['fieldKitchen'],16,950,{pearButter:16,berryBuns:15},'Открывает праздничную выпечку, напитки и блюда для гостей.'],
  wetlandCrops: ['Болотные культуры','agricultural',4,['rootBeds'],23,1550,{marshBerries:8,mushrooms:12},'Разрешает выращивать болотные ягоды. Болотные ягоды у реки растут на 30% быстрее по времени.'],
  farmGlass: ['Фермерская теплица','agricultural',4,['rootBeds','fieldKitchen'],24,1750,{beets:18,waterFilter:7,carrots:22},'По схеме из оранжереи открывает ускоряющую рост теплицу для фермы.'],
  expandedBeds: ['Спальные ниши','workforce',3,['training'],18,1200,{potatoes:28,provisions:45},'В каждом доме появляются два дополнительных места.'],
  rowHousing: ['Крепкие антресоли','workforce',4,['expandedBeds'],24,2200,{potatoMash:30,flour:95,carrots:40},'В дополнительных домах появляется ещё по два места.'],
  copperSurvey: ['Медная жила','industry',2,['electricity'],10,800,{copper:2,coal:25},'Даёт редкий шанс найти медный лом при добыче угля. Сначала привези образец.'],
  riverClay: ['Речная глина','agricultural',2,['irrigation'],10,750,{clay:2,flour:22},'Открывает сбор глины вручную и работу ёжика на берегу реки. Сначала привези образец.'],
  quartzSurvey: ['Кварцевые пласты','industry',2,['electricity'],11,850,{quartz:2,coal:25},'После изучения образца шахты стабильно добывают кварц вместе с углём.'],
  routineTrips: ['Походное расписание','workforce',4,['training','fieldKitchen'],20,1350,{wheatRusks:12,potatoFlatbread:9},'Позволяет повторять обследованные экспедиции по расписанию.'],
  offlineShop: ['Запасная смена','industry',3,['factoryEfficiency'],22,1450,{bakedPotatoes:20,coal:90},'Мастерские могут завершать до четырёх партий за первые пять минут вне игры.'],
  offlineShop2: ['Дежурная смена','industry',4,['offlineShop','rootPreserves'],32,2400,{rootMedley:20,pickledMushrooms:16,fuel:68},'Вне игры мастерские работают до двенадцати партий за первые пятнадцать минут.'],
  seedNursery: ['Сортовой питомник','agricultural',3,['fieldTrials'],28,1800,{wheat:310,puree:120,flour:160},'Размножает уже выращенные сорта за монеты и припасы.'],
  strongRootstock: ['Сильные подвои','agricultural',5,['orchardCare','seedNursery'],44,4000,{apples:1500,compote:280,copperWire:30},'Модернизирует существующие яблони. Ускоряет новое созревание.'],
  greenhouseModern: ['Ферма под стеклом','agricultural',5,['farmGlass','fieldTrials'],40,3600,{wheat:700,berries:1100,tubes:30},'Урожай под стеклом вырастает быстрее и становится больше.'],
  plantingRows: ['Посадка рядами','agricultural',5,['strongRootstock','fieldTrials'],41,3900,{flour:350,apples:1600,bushings:40},'Размечает постоянные густые ряды. Все выращенные растения сохраняются.'],
  loadingYard: ['Сборочный двор','industry',5,['poweredLoading','freight'],38,3600,{copperWire:35,bushings:36,coal:550},'Место для полных корзин вне рабочей корзины.'],
  waterTower: ['Водонапорная башня','shared',4,['wideSpray','electricity'],33,2600,{clay:90,bushings:32,tubes:22},'Запас воды для посевов на случай перебоев.'],
  overloadProtection: ['Защита от перегрузки','electrical',5,['controls'],43,3800,{copperWire:60,bushings:42,terminals:32},'Снижает износ генераторов и отключает необязательную нагрузку при дефиците мощности.'],
  quickFixture: ['Быстросменная оснастка','industry',3,['freight'],26,2200,{copperWire:26,bushings:23,flour:280},'Сокращает задержку при выборе нового рецепта в мастерской.'],
  mentoring: ['Наставничество','workforce',3,['training'],28,1800,{bread:220,appleLeather:120,bushings:16},'Опытные ёжики ускоряют курсы других учеников.'],
  trainingSchedule: ['Учебное расписание','workforce',5,['advancedCourses','mentoring'],42,4300,{provisions:185,bread:400,bushings:35},'Планирует повторные курсы. Открывает случайные предложения новых перков по выбранному навыку.'],
  masterSchool: ['Школа мастеров','workforce',5,['trainingSchedule'],48,4900,{provisions:220,pearButter:180,tubes:45},'Позволяет принимать второго ученика на ту же площадку.'],
  fieldLab: ['Полевая лаборатория','workforce',5,['labExpansion','seedNursery'],45,4500,{tubes:48,copperWire:50,mushrooms:90},'Открывает лабораторию и задания экспедиций на образцы для модернизации.'],
  canteen: ['Столовая при доме','comfort',4,['comfort','recovery'],34,3000,{bread:285,pie:95,bushings:24},'Даёт полезную еду из запасов дома перед сном и выходом на работу.'],
  roadsideShelter: ['Дорожный приют','comfort',4,['lounge','freight'],36,3400,{bread:280,coal:320,copperWire:26},'Курьеры быстрее работают у приютов и складских въездов.'],
  exhibition: ['Садовая выставка','leisure',4,['recreation','landscape'],39,3450,{apples:1500,berries:900,compote:280},'Четыре спелых сорта рядом с лавкой позволяют пригласить жюри и выиграть кубок.'],
  estateFair: ['Большая ярмарка','leisure',5,['exhibition','games','orchardDrinks'],46,4250,{pie:250,pearBerryDrink:110,berryCompote:190},'Ярмарка привлекает гостей и повышает оплату за готовые товары.'],
  outageForecast: ['Предупреждение простоев','shared',6,['robotNetwork','overloadProtection'],59,6400,{tubes:60,terminals:66,fuel:550},'Продлевает горизонт прогноза и повышает приоритет критической нехватки материалов.'],
  transferNetwork: ['Умная пересадка грузов','shared',6,['robotNetwork','freightTerminals'],58,6900,{terminals:64,copperWire:60,bushings:64},'Роботы учитывают отправления. После срыва рейса заказ может перейти на более быструю свободную станцию.'],
  freightTerminals: ['Грузовые терминалы','industry',5,['freight','rootPreserves'],36,3600,
    {bread:420,bushings:25,terminals:20},'Открывает большие контракты и дополнительные площадки отгрузки.'],
  robotics: ['Роботы-помощники','industry',5,['freight','metering','rootPreserves'],34,14_000,{copperWire:20,bushings:16,terminals:20},'Открывает дата-центр и мятных роботов. Они сами берутся за рейсы и запоминают маршруты.'],
  robotPlanning: ['Прогноз производства','industry',5,['robotics','factoryEfficiency'],42,23_000,{copperWire:32,terminals:25,tubes:18},'Красные роботы предсказывают нехватку материалов и помогают свободным мастерским.'],
  robotNetwork: ['Интеллект хозяйства','shared',6,['robotPlanning','controls'],55,39_000,{copperWire:48,terminals:35,tubes:32,bushings:24},'Синие роботы учитывают связи между станциями и берут на себя больше видов работы.'],
  estateModel: ['Модель хозяйства','shared',6,['robotNetwork'],66,48_000,{copperWire:54,terminals:48,tubes:45,bushings:30},'Дата-центр моделирует разные назначения ёжиков и сравнивает запасы, работу станций и доход.'],
};

export const RESEARCH_BUILDINGS = {
  lab: ['Лаборатория','table',650,null],
  generator: ['Генератор','fuel',900,'electricity'],
  pole: ['Столб','track',65,'electricity'],
  battery: ['Аккумулятор','fuel',550,'battery'],
  wheel: ['Водяное колесо','water',1350,'waterwheel'],
  turbine: ['Ветряная турбина','flower',1700,'wind'],
  pump: ['Насос','water',420,'irrigation'],
  fieldLab: ['Полевая лаборатория','flask',15_000,'fieldLab'],
  roadShelter: ['Дорожный приют','shelter',8500,'roadsideShelter'],
  tower: ['Водонапорная башня','water',8200,'waterTower'],
  dataCenter: ['Дата-центр','table',18_000,'robotics'],
  robotCharger: ['Зарядная стойка','fuel',3800,'robotPlanning'],
  trainer: ['Учебная площадка','strength',850,'training'],
  mating: ['Семейный отель','house',1100,'mating'],
  wardrobe: ['Гардероб','edit',600,'wardrobe'],
  puzzle: ['Стол головоломок','table',400,'puzzle'],
  chance: ['Стол удачи','coin',500,'chance'],
  bench: ['Скамья','bed',90,'decoration'],
  gardenPath: ['Садовая тропинка','track',55,'decoration'],
  gardenFence: ['Декоративная ограда','fence',95,'landscape'],
  flowers: ['Цветник','flower',140,'decoration'],
  sign: ['Вывеска','market',210,'frontage'],
  shelter: ['Навес','house',240,'comfort'],
  statue: ['Статуя','crown',380,'landscape'],
  lounge: ['Место отдыха','bed',400,'lounge'],
  lamp: ['Фонарь','gold',250,'lamps'],
  square: ['Праздничная клумба','flower',440,'festival'],
  playset: ['Игровой стол','table',350,'recreation'],
};

export const FUELS = { coal: 22, fuel: 60, biofuel: 46 };

export const WIRE_RANGE = 360;

export const GRID_COVERAGE = 290;

export const POWER_OUTPUT = { generator: 12, wheel: 7, turbine: 9 };

export const POWER_CONSUMPTION = { lab: 5, fieldLab:4, pump: 4, lamp: 1, dataCenter: 8, robotCharger: 4, loadingYard:2 };

export const BATTERY_CAPACITIES = { generator: 14, battery: 130 };

export const SCIENTIST_DELIVERY = { intakeMs:1500, manualCargoLimit:250 };
export const POWER_BALANCE = {
  placement: { mapMargin:24, bankRange:140, poleGap:28, buildingGap:57, treeGap:28 },
  insulation:1.1, electricFactoryDemand:8, efficientPumpDemand:3, fuelCapacity:24, controlsFuelCapacity:32,
  pickupRadius:12, manualFuel:8, operatorFuel:10, generatorReorder:5, operatorSpeed:115, operatorSpeedPerStat:6,
  currentPower:8, currentProtectionRadius:50, batteryChargeRate:2, batteryDrawRate:4,
  operatorWear:.32, baseBreakWear:270, bearingBreakWear:450, maintenanceInterval:40, repairRatePerHandling:.016,
  coalRepair:8, controlsCoalRepair:4, repairSeconds:10, kitRepairSeconds:9,
  labWorkPerRP:18, assistantWorkPerRP:28, labExpansionRate:1.6, fieldNotesRate:1.05, labForagingRate:.018,
  pumpCycle:4, pumpRadius:250, widePumpRadius:360, orchardPumpBonusMs:800,
  loungeRadius:230, shelterRadius:230, shelterBonus:.04, shelterLimit:.12, decorRadius:265, decorLimit:.28,
  decorBonus:.07, upgradedDecorBonus:.077,
};
export const RESEARCH_PROGRESS = {
  // Index by project tier. The first projects can be completed with manual work before there is a grid.
  pointScale:[0,2,1.75,2,2.2,2.5,3],
  coinScale:[0,4.5,5.75,7.5,9,10,3],
  materialScale:[0,2,2,2.25,2.5,3,3.25],
  minimumWorkMs:[0,45_000,120_000,240_000,420_000,600_000,780_000],
  legacyShare:.35,
};
export const RESEARCH_REWARDS = {
  manualRP:[0,1,2,3], manualCooldownMs:30_000, manualAttempts:3,
  leisureCoins:[0,12,21,30], stakes:[10,25,50], chanceWinPercent:46,
};
export const WORKER_DEVELOPMENT = {
  trainBaseMs:5500, trainGrowth:1.52, apprenticeLevel:10, apprenticeMultiplier:.9, advancedLevel:14,
  advancedMaterialLevel:14, provisionStartLevel:12, provisionsPerLevel:4, benchMultiplier:.9, minStat:1, maxStat:20,
  pairingProvisions:8, pairingMs:90_000,
  extremeStatChance:.0006, trainedStatShare:.5, statMutationChance:.28, statMutations:[-2,-1,1,2],
  rareUniqueInheritance:.0012, uniqueInheritance:.006, sharedPerkInheritance:.6, singlePerkInheritance:.28,
  newPerkChance:.085, colorMutationChance:.18, coatVariantMutationChance:.04, hatMutationChance:.12,
  wardrobePrice:40, wardrobePreviews:3, wardrobeVariantChance:.38, stride:100, arrivalRange:8,
};

export const ROBOTICS = {
  assistedBatchFactor:.7, inCabDrain:.15,
  buildCoins:6800, buildGrowth:1.28, materials:{copperWire:12,bushings:8,terminals:4},
  capacity:[0,34,52,80], baskets:[0,1,2,3], pickupMs:[0,750,500,330], speed:[0,135,170,200],
  battery:100, newCharge:82, waterTank:5, harvestCargo:12, forageCargo:24, tractorFuelTarget:12, tractorFuelBelow:4,
  names:['Кси','Тета','Бета','Гамма','Лямбда','Эпсилон','Альфа','Дельта','Сигма','Омега','Пи','Ро','Тау','Фи','Пси','Иота','Мю','Ню','Каппа','Дзета','Эта','Омикрон','Ипсилон','Хи','Интеграл','Вектор','Спектр','Фрактал','Синус','Косинус','Ньютон','Эйлер'],
  dockCoins:8900, dockParts:20, travelDrain:1.1, workDrain:.8, safeCharge:12, fullEnough:93, chargeRate:9, rescueSpeed:48,
  minPower:.25, intakeReach:165, pumpReach:240, perCenter:4, learningPerCenter:.5, learningAlpha:.25,
  planningMs:1250, idleRetryMs:3600, reservationMs:35_000, mineWorkMs:12_000, repairMs:8000, serviceMs:2200, labShiftMs:20_000, labRate:.85,
  followupWindowMs:25_000, forecastHorizonMs:120_000,
  memoryLimit:120, historyLimit:240, recentMs:360_000, routeCandidates:12,
  demandTrendMs:10_000, backlogWeight:2, failureDelayMs:25_000,
};

export const ESTATE_MODEL = {
  stepMs:1000, validationStepMs:100, sampleMs:6000, trialMs:90_000, confirmationMs:180_000,
  forecastMs:360_000, planLifetimeMs:600_000,
  minTrials:9, maxTrials:14, finalists:6, deepFinalists:3, reserveBatches:2, minimumGain:.5,
};

export const RETIRE_WINDOW = 15 * 60 * 1000;


// Expeditions and occasional sightings. Durations on landmarks are in minutes. Sighting durations are in milliseconds.

export const EXPEDITION_SALES = 15;

export const LANDMARKS = {
  ruin: {
    name:'Заброшенный дом', x:1740, y:2200, kind:'ruin', minutes:5, crew:1, provisions:{apples:32},
    clue:'В окне тепло. На крыльце давно никто не ступал.', story:'Под половицей нашёлся сухой ящик с запасами.',
    supplies:{apples:46, potatoes:10, carrots:8, beets:8}, seeds:['potato','beet','carrot'], coins:95, find:'Резной грузовой крюк', risk:.05, discovery:.28,
  },
  mill: {
    name:'Старая мельница', x:4600, y:4180, kind:'mill', minutes:15, crew:1, provisions:{apples:50, berries:15},
    clue:'В штиль слышно, как крутятся жернова.', story:'На нижнем этаже ещё цел механизм. Его обмерили и зарисовали.',
    supplies:{wheat:21, flour:10, copper:16, clay:32}, seeds:['carrot','beet'], coins:45, find:'Чертёж водяной мельницы', risk:.1, discovery:.24,
  },
  pass: {
    name:'Каменный перевал', x:2220, y:-2140, kind:'pass', minutes:20, crew:4, provisions:{bread:10, provisions:8},
    clue:'Вешки выстроены вдоль склона. Одна лежит поперёк тропы.', story:'За гребнем отыскалась площадка, где можно разгружаться.',
    supplies:{coal:45, mushrooms:12, quartz:26}, seeds:['potato'], coins:135, find:'План перевалочного склада', risk:.26, discovery:.32,
  },
  monolith: {
    name:'Лесной монолит', x:5170, y:720, kind:'monolith', minutes:12, crew:2, event:'monolith', provisions:{berries:28, compote:4},
    clue:'На камне свежие следы от ладоней. Все слишком маленькие.', story:'Под постаментом оказалась полка, на которой кто-то оставил лесные припасы.',
    supplies:{mushrooms:14, berries:44}, coins:72, find:'Статуя ёжичьего божества', risk:.12, discovery:.95,
  },
  greenhouse: {
    name:'Забытая оранжерея', x:6430, y:1530, kind:'greenhouse', minutes:10, crew:1, provisions:{apples:68},
    clue:'Среди осколков теплее, чем на дороге.', story:'В углу под стеклом уцелели свежие черенки.',
    supplies:{pears:22}, seeds:['pear','carrot'], coins:58, find:'Схема обогрева теплицы', specimen:true, risk:.12, discovery:.28,
  },
  cache: {
    name:'Северный тайник', x:2410, y:-1600, kind:'cache', minutes:15, crew:2, provisions:{apples:66, carrots:12},
    clue:'На двери виден свежий иней, хотя ветер тёплый.', story:'За второй дверью запасы хранились под слоем камней.',
    supplies:{beets:25, potatoes:25, mushrooms:12}, coins:105, find:'Устройство корнехранилища', risk:.19, discovery:.26,
  },
  marsh: {
    name:'Тропа над болотом', x:4570, y:4710, kind:'trail', minutes:15, crew:2, event:'lanterns', provisions:{bread:6, berryCompote:5},
    clue:'Тихие огни движутся вверх по течению.', story:'Под последним огоньком вырос куст с тёмными ягодами.',
    supplies:{marshBerries:30, mushrooms:15, clay:14}, seeds:['marshBerry'], coins:72, find:'Гербарий болотных культур', specimen:true, risk:.14, discovery:.91,
  },
  survey: {
    name:'Забытый лагерь землемеров', x:6870, y:2090, kind:'camp', minutes:20, crew:3, event:'arrows', provisions:{bread:8, compote:5, jars:6},
    clue:'Красная стрелка на земле появилась сразу за следующей стрелкой.', story:'Под тентом был ящик с инструментами и расчётами по дорогам.',
    supplies:{provisions:15, jars:12}, seeds:['beet'], coins:145, find:'Полевой набор землемера', risk:.18, discovery:.88,
  },
};

export const EXPEDITION_STORY_BEATS = [.14,.36,.61,.83];
export const RETROFIT_SAMPLES = {
  rootstock:{site:'greenhouse',label:'Черенок для сильного подвоя',discount:1800},
  glaze:{site:'greenhouse',label:'Образец стекла для теплицы',discount:300},
  rows:{site:'cache',label:'Разметка посадочных рядов',discount:2000},
  yard:{site:'mill',label:'Образец крепления сборочного двора',discount:1650},
};

export const EXPEDITION_HISTORY_LIMIT = 5;

export const EXPEDITION_BALANCE = {
  eventMinMinutes:15, eventJitterMinutes:5, eventRecentHistory:4,
  seedReward:2, temporaryDiscoveryBonus:.06, discoveryLimit:.99, unidentifiedDiscoveryRate:.17,
  minimumRisk:.01, riskPerSkill:.006, revisitRiskReduction:.025, recoveryMaxMinutes:8, recoveryTimeRate:.5,
  routineHours:[.5,1,2], routineReserves:[0,10,25,50],
  mushrooms: { x:1810,y:2305,cooldownMs:180_000, yield:7,seeds:1 },
  eventRollSize:32768,
  strayBasket: { goods:['apples','berries','wheat','potatoes','carrots'], base:18, spread:24 },
  tournament: { coins:125, apples:28, startBase:2, startVariants:7, stepBase:2, stepVariants:4, terms:4 },
  theft: { minimumStock:5, baseShare:.12, extraShare:.08 },
  reverseRain: { radius:155, maxCrops:6 },
  relic: { radius:235, sleepTimeFactor:.8 },
  shadow: { sampleMs:180, lagMs:1400, historyMs:2500, maxPoints:16, offsetY:12 },
};

export const RARE_SIGHTINGS = [
  { id:'arrows', title:'Красные стрелки', x:6870, y:2090, mark:'➜', duration:160_000, weight:3 },
  { id:'lanterns', title:'Фонари против ветра', x:4570, y:4710, mark:'◆', duration:125_000, weight:3 },
  { id:'monolith', title:'Лесной монолит', x:5170, y:720, mark:'▮', duration:105_000, weight:2 },
  { id:'sinkhole', title:'Провал', x:4630, y:530, mark:'●', duration:95_000, weight:2 },
  { id:'giant', title:'Спящий великан', x:5570, y:430, mark:'Z', duration:105_000, weight:1 },
  { id:'basket', title:'Корзина по кругу', x:5180, y:840, mark:'↻', duration:95_000, weight:3 },
  { id:'thieves', title:'Яблочные воришки', x:HOUSE.x, y:HOUSE.y, duration:70_000, weight:3 },
  { id:'dryRiver', title:'Река обмелела', x:4290, y:4570, duration:95_000, weight:3 },
  { id:'shadow', title:'Тёмный двойник', x:0, y:0, duration:100_000, weight:1 },
  { id:'snails', title:'Улитки с номерами', x:2240, y:1530, duration:95_000, weight:4 },
  { id:'walkingApples', title:'Буря ходячих яблок', x:4090, y:1810, duration:75_000, weight:1 },
  { id:'footprints', title:'Следы без путника', x:1580, y:1450, duration:105_000, weight:3 },
  { id:'birdShadow', title:'Тень большой птицы', x:2600, y:1410, duration:45_000, weight:2 },
  { id:'tournament', title:'Странствующий турнир', x:1470, y:1350, duration:150_000, weight:4 },
  { id:'circle', title:'Ночное собрание', x:4950, y:520, duration:72_000, weight:1 },
  { id:'walker', title:'Ходячее дерево', x:4880, y:1150, duration:88_000, weight:2 },
  { id:'parade', title:'Шествие ёжиков', x:1320, y:1435, duration:75_000, weight:3 },
  { id:'riderless', title:'Самоходный трактор', x:4250, y:3400, duration:70_000, weight:2 },
  { id:'scarecrow', title:'Пугало-переселенец', x:0, y:0, duration:100_000, weight:3 },
  { id:'picnicBasket', title:'Чья-то корзинка', x:4860, y:840, duration:115_000, weight:2 },
  { id:'train', title:'Поезд без рельсов', x:930, y:1670, duration:115_000, weight:1 },
  { id:'cottage', title:'Лишний дом', x:5450, y:950, duration:90_000, weight:1 },
  { id:'reverseRain', title:'Обратный дождь', x:4200, y:2050, duration:75_000, weight:2 },
];

export const CONTRACT_BALANCE = {
  relayStride:150,
  dockWorkMs:2500, dockRushMs:12_000,
  manualCargo:80, roadReach:90, bankReach:145, departureMs:{truckStop:180_000,riverPort:280_000},
  bayCoins:9700, bayBushings:35, baySpeed:1.65, approachMs:6500, heldDepartureMs:60_000, majorCargoBonus:15, historyLimit:16, reputationFactor:1.16,
};
export const CONTRACT_OFFERS = {
  pantry:{label:'Запасы для посёлка',via:['truckStop','riverPort'],minutes:75,coins:5100,
    needs:{apples:750,berries:300,slices:180,bread:85}},
  bakery:{label:'Поставка в пекарню',via:['truckStop'],minutes:100,coins:6900,
    needs:{wheat:440,flour:230,bread:140,pie:70}},
  ferry:{label:'Ящики для речной ярмарки',via:['riverPort'],minutes:105,coins:8500,
    needs:{berries:550,compote:120,jam:120,berryCompote:100}},
  gardenFleet:{label:'Большой заказ областного склада',via:['truckStop','riverPort'],gate:'freightTerminals',minutes:200,coins:22500,major:true,
    needs:{apples:1800,berries:1200,bread:400,pie:225,mixedJam:175},award:'Усиленная погрузка на этой станции. Тракторы и роботы берут больше груза.'},
  riverWorks:{label:'Снабжение речной верфи',via:['riverPort'],gate:'freightTerminals',minutes:220,coins:28000,major:true,
    needs:{fuel:350,clay:260,flour:450,berryCompote:260},award:'Речной договор. Этот причал отправляет паромы чаще.'},
};

export const PLOT_RETROFITS = {
  rowMargin:32, rowStep:54, rowSnap:24, basketGap:54, sprinklerGap:37,
  rootstock:{coins:8300,goods:{flour:220,bushings:12},regrow:.72},
  rows:{coins:9400,changeCoins:2100,goods:{bushings:20},},
  yard:{coins:7800,goods:{copperWire:20,bushings:16},upgradeCoins:5900,upgradeParts:22,transferMs:150},
  nurseryCoins:430,nurseryProvisions:3, glassBoost:1.32,
  tower:{radius:375,pumpReach:420,cap:35,largeCap:80,cycle:3,fillPerCycle:6,plantGraceMs:45_000,upgradeCoins:9500},
};

export const ESTATE_MODERN = {
  harvestRelayLimit:3,
  exhibitionDisplay:12, exhibitionVarieties:4, exhibitionPrize:1200,
  fairDurationMs:180_000, fairCost:400, fairTrafficFactor:.55,
  workshopSetupMs:3300, quickSetupFactor:.43, toolRollFactor:.75, roadPavingDiscount:.8, roadSnap:42, roadClick:12, previewStride:115,
  trayStride:1.16, fatigueStudyFactor:.87, fieldStudyRate:1.18, workshopBatteryRate:.9,
  spareRepairWear:.81, poolWear:.68, patrolWear:.9, fieldLabRate:1.32, labContinuationRadius:250,
  stoveCoins:5800, shortBasketReach:575, mealReach:260, mealDurationMs:95_000, heartRange:130, restFood:['bakedPotatoes','bread'], restFactor:.65, warmMealBoost:.21,
  restMentorLevel:11, mentorFactor:.8, trainingPerkChance:.11, trainingPerkStep:4, scheduleMax:5, schoolBonus:2,
  reliefRadius:135, handoffDistance:46, preventiveCoal:1, preventiveWear:60, preventiveThreshold:.56, roadsideRange:165, roadsideBoost:.22, fairPay:1.22, exhibitionRadius:380, exhibitionCrops:4, exhibitionBonus:.12, fairOrderMs:270_000,
};
