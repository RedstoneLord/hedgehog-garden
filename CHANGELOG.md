# Changelog

## 1.0.0 — Living Estate

- Симуляция работает в отдельном потоке, а расчёты маршрутов, логистики и электросетей ускорены с помощью WebAssembly. Оптимизированы отрисовка сада, обмен данными и сохранения; предусмотрен запасной режим без WebAssembly.
- Роботы получают математические имена. «Контур» умеет собирать дикие ягоды, цветы и речную глину, заправлять тракторы и возвращаться к зарядной станции на аварийном резерве, сохраняя груз.
- «Модель хозяйства» предлагает назначения ёжиков под выбранную цель. Прогнозы сравниваются с текущими назначениями на одинаковом интервале; лучшие варианты проходят детальную проверку до шести минут игрового времени. Изменения применяются только с согласия игрока.
- Десять новых общих улучшений за опыт развивают выращивание, склады, перевозки, производство, зарядку и обучение роботов. Действие существующих перков не изменилось.
- Android: при сбое обновления видна причина (связь, DNS, лимит GitHub, проверка APK и другие ошибки). Добавлены ожидание после ограничений GitHub, более длинные тайм-ауты и переход к официальной странице выпуска через браузер.
- Сохранена совместимость с прежними садами и обычными действиями на компьютере и телефоне.

См. [заметки к выпуску 1.0.0](versions/1.0.0/RELEASE.md).

## 0.10.1.1 — Roots & Routes

- Картошка показывает, где собрать первые дикие ягоды. В «Целях сада» видно, сколько монет осталось накопить на первую ягодную ферму.
- После двух улучшений лавки и накопления 1 000 монет Картошка предлагает выбрать место для фермы. После покупки она выдаёт черенки и объясняет, как посадить и полить кусты.
- После исследования «Речная глина» ёжик может сам добывать глину на берегу и относить её на хранение.
- После десятой мастерской цены растут медленнее. Четырнадцатая стоит 38 000 монет.

## 0.10.1 — Roots & Routes

- Гости просят товары из свободных запасов и уточняют количество у прилавка. Картошка показывает дикие ягоды до появления первого заказа на них.
- «Контур» подменяет отдыхающих ёжиков, помогает на фабриках и мельницах, работает в полевых лабораториях и ведёт заправленные тракторы. В журнале сети видны новые замеры и результаты поставок.
- При срыве рейса «Умная пересадка грузов» может перенести заказ на подходящую станцию. Награда за большой контракт улучшает выбранную станцию.
- У лавок можно устроить выставку с кубком и открыть ярмарку. Экспедиции по заданию полевой лаборатории привозят образцы, которые удешевляют модернизацию участка.
- Сборочный двор потребляет энергию от сети при переносе корзин. Бригадир организует передачу урожая, «Точный причал» ускоряет выгрузку, а профиль показывает результаты смены после обеда.

## 0.10.0 — Roots & Routes

- Добавлены три поколения автономных ёжиков-роботов. Они делят память о маршрутах, загрузке, расходе материалов и работе станций. Дата-центрам нужны питание и вода. В меню сети видны прогнозы, причина выбора задачи и журнал работы.
- Грузовые станции и речные причалы принимают долгие контракты. Ёжики, тракторы и роботы доставляют товары, а грузовики и паромы забирают их по расписанию. Большие заказы дают постоянные улучшения.
- Сады получили сильные подвои, постоянные ряды и сборочные дворы. Теплицы увеличивают урожай, башни хранят воду, а покупка новой разбивки сохраняет растения.
- Дороги прокладываются и укрепляются одним инструментом. Столбы можно ставить подряд.
- Добавлены 21 перк, новые ветки исследований и 12 общих улучшений. Продвинутые курсы позволяют пробовать осваивать перки. Обеды у дома помогают ёжикам восстановиться и дольше работать.


## 0.9.2.4 — Bright Ideas

- Training grounds animate the hedgehog and its equipment for each of the six courses.
- Gatherers can harvest while their basket is full and wait with the crop until it can be unloaded.
- The family hotel shows two square portraits with a heart between them. The profiles of new offspring record both parents.

See the [0.9.2.4 release notes](versions/0.9.2.4/RELEASE.md).

## 0.9.2.3 — Bright Ideas

- Updated the Android launcher icon, web home-screen icons, and favicon to use the current pixel hedgehog.
- Main menu statistics show the garden's total playtime. The timer runs while the game is in the foreground and saves separately for each garden.

See the [0.9.2.3 release notes](versions/0.9.2.3/RELEASE.md).

## 0.9.2.2 — Bright Ideas

- Fixed overlapping resource counters and action buttons on phones and desktops. The counter positions stay fixed as totals change and the menu opens.
- Electric factories show their connection and power status. Find «Электропривод» in the research tree.
- Hover, tap or focus an object to see a faint outline of its effect range. Placement previews use the same outlines.
- Added ten named hedgehog coats, including albino, Northern Lights, and Starfall. Offspring can inherit different colors for their quills, quill tips, and face.

See the [0.9.2.2 release notes](versions/0.9.2.2/RELEASE.md).

## 0.9.2.1 — Bright Ideas

- Retraced both hedgehog sprites from design panel 8, restoring the jagged quill silhouette, distinct patches of gold and dark brown, and the original face proportions.
- Parents stay out of sight on the map once they're both inside the family hotel. Training can be started from a hedgehog's profile, with the closest free training ground selected automatically.

See the [0.9.2.1 release notes](versions/0.9.2.1/RELEASE.md).

## 0.9.2 — Bright Ideas

- Adopted hedgehog design 8, with stepped quills, gold highlights, and distinct male and female silhouettes. The sprites carry existing hedgehogs' colors and hats across the map, profiles, and menus.

See the [0.9.2 release notes](versions/0.9.2/RELEASE.md).

## 0.9.1.1 — Bright Ideas

- Research shows the minimum time separately and reports any missing research points, coins, or materials before offering to finish the project.
- Hedgehog profiles, recruit previews, and the family hotel use blue ♂ and pink ♀ pixel icons. New families require one of each. The hotel bounces and releases hearts once both have arrived.
- Mobile map controls use one bottom navigation row and a top actions menu. Research construction and built stations group laboratories, power equipment, irrigation, and other buildings separately.
- The mobile estate menu has pinned tabs, compact build cards, and grouped map and freight controls. The hedgehog overview shows perks as small square icons alongside each portrait.

See the [0.9.1.1 release notes](versions/0.9.1.1/RELEASE.md).

## 0.9.1 — Bright Ideas

- Added three independent save slots beside the original garden. Choose a garden in the main menu. Each slot autosaves separately, and the game remembers the selected garden.
- Redrew the water wheel, pump, utility pole, street lamp, and flower bed as native-resolution pixel sprites. The powered lamp lights up and the pump sprays animated droplets.

See the [0.9.1 release notes](versions/0.9.1/RELEASE.md).

## 0.9.0 — Bright Ideas

- Research follows one active project. Progress stays with each project when switching, and completion requires points, work time, coins, and materials.
- Manual research has a 30-second cooldown and capped attempts. Hard problems include determinants, tangent angles, and science trivia.
- Research branches show stages, named prerequisites and distinct project icons.
- Redrew the research facilities, including the laboratory and tall street lamps, and widened farm sprinklers.
- Redrew research buildings and decorations with stepped pixel edges and matched expedition scenery and mineral icons to the same style.
- Added 45 foods across nine crops, plus workshop parts. Completing the scientist's commission opens the first recipes, with three research projects unlocking 13, 12, and 10 recipes.
- Replaced the workshop's recipe dropdown with a searchable, ingredient-filtered recipe book. The production panel shows the selected recipe, active batch, ingredients, and output stock.
- Research uses expedition materials, workshop parts, and prepared foods. The first expedition has a guided introduction, and material source links lead from research to the workshop ingredients or the relevant map location.
- Bring back samples to unlock rare copper and steady quartz from coal mines, and repeatable clay collection from the riverbank.

See the [0.9.0 release notes](versions/0.9.0/RELEASE.md).

## 0.8.1.2 — Rich Experience

- Hedgehog profiles name the crop being harvested or carried. Group harvest chatter also fits the crop.
- Clarified the «Дальний рейс» perk for estate-wide couriers. They can collect different goods from one pickup and deliver them to multiple destinations faster.
- Moved gameplay balance and reward tables into `src/config.js`.
- Tooltips, goals, and menus reveal research, production, and other features as players discover them.

See the [0.8.1.2 release notes](versions/0.8.1.2/RELEASE.md).

## 0.8.1.1 — Rich Experience

- Scientist deliveries finish intake even when the counter is busy. The commission separates cargo awaiting pickup, moving, awaiting fuel, and being received.
- Freight reserves only the stock a shipment booked. Empty production lines get first call on missing inputs, and workshop porters can pack several ingredients from the same store.
- Visitors enter and leave at the actual road ends. The tenth workshop costs 20,000 coins.
- Added six forest sights, more wild berry patches, and three coal deposits.
- Expedition workers show an assignment lock in their profile. Tutorial messages wait for other screens to close, the upgrade tree shows the hedgehog silhouette before it unlocks, and the mobile estate map uses its full frame.

See the [0.8.1.1 release notes](versions/0.8.1.1/RELEASE.md).

## 0.8.1 — Rich Experience

- Rebuilt all eight expedition landmarks and gave each a full-screen illustrated scene. Permanent expeditions unlock as the estate produces their supplies. Temporary expeditions open during their map events.
- Expedition parties walk to the entrance at normal speed, explore off-map for the listed duration, and bring their finds home. Each site keeps a journal of the last five trips, including hazards and failed outings.
- Map actors now follow route corners when drawn, and moving event scenes continue from their current position when revisited.
- Each market product has its own shelf, capacity, and incoming delivery reservations.

See the [0.8.1 release notes](versions/0.8.1/RELEASE.md).

## 0.8.0.1 — Rich Experience

- Removed the dedicated jar-buying job. Staffed workshops and automated factories order jars for their selected recipes. Existing buyers and saved assignments become workshop transport jobs.
- Fixed invalid bonus values in unique perk descriptions.

See the [0.8.0.1 release notes](versions/0.8.0.1/RELEASE.md).

## 0.8.0 — Rich Experience

- Added landmark expeditions after 15 sales, with an extended river and colder mountain terrain.
- Added six expedition crops, new recipes and research projects, a lab workbench, and limited researched offline production.
- Added warehouse loading bays, root cellars and roadside depots, a water-powered mill, greenhouse upgrades, and road surveying.
- Added estate-wide courier priorities, larger tractor loads, driving-time fuel use, refuelling from workshops, concurrent basket trips, and a sortable worker activity board.
- Reworked unique perks, market stocking and service, farm and workshop prices, and experienced estates' recruitment curve. Portable saves now detect accidental changes and still accept prior versions.
- Added Эндрю Джеффри Фредерикс, new hedgehog names, and a rotation of 23 rare map events.

See the [0.8.0 release notes](versions/0.8.0/RELEASE.md).

## 0.7.2.4

- Moved Картошка’s goals to the bottom-right corner. Removed the main map’s stall shortcut, audio toggles, and camera buttons.
- Replaced resource gain messages with compact amounts and icons on the map and in facility panels.
- Updated house descriptions to explain that each house has its own storage.

See the [0.7.2.4 release notes](versions/0.7.2.4/RELEASE.md).

## 0.7.2.3

- Supply hedgehogs keep market stalls stocked between orders, with separate storage for apples, berries, and prepared goods.
- Nearby stalls share visitor demand. A smooth placement heatmap shows nearby competition, market demand, and soil quality.
- Added an optional goal list for trade, farming, production, warehouses, and research.
- Added placeable warehouses and redesigned group assignments and saved teams for desktop and mobile.
- Translated the unique perk award into Russian, redrew perk icons for clarity, and made Зоркий садовник five times rarer.
- Increased the influence of hedgehog stats on their jobs.

See the [0.7.2.3 release notes](versions/0.7.2.3/RELEASE.md).

## 0.7.2.2

- The estate map and warehouse reveal layers, stations, and goods as players discover them. The map shows routes hedgehogs have walked between facilities.
- Research has its own screen and menu entry after the scientist’s commission is complete.
- Redesigned resource and upgrade icons, and added individual 32×32 pixel-art perk tiles.
- Foliage takes on the color of the surrounding terrain.

See the [0.7.2.2 release notes](versions/0.7.2.2/RELEASE.md).

## 0.7.2.1

- Added a hidden, animated picnic scene on the map at half its original size.
- Added a guided opening for gardens without a hedgehog, with highlighted targets, basket and apple counters, and a reveal at the first unlock.
- Картошка’s tutorial messages now dim the game until acknowledged.
- Hedgehogs have more solo, friendly, and work-related lines. Their shared chat cooldown is 31 seconds.

See the [0.7.2.1 release notes](versions/0.7.2.1/RELEASE.md).

## 0.7.2

- Recruit previews and hedgehog profiles suggest jobs based on the worker’s stats and perks and the workplaces available in the current garden.
- Extended perks to market work, freight, tractor operation, workshops and factories, mining, power, research, and training. Factories can have an optional hedgehog assigned to improve batches.

See the [0.7.2 release notes](versions/0.7.2/RELEASE.md).

## 0.7.1.1

- Removed undiscovered feature names from the bulk job assignment preview.
- Fixed the global upgrade tree viewport and keyboard focus when zoomed in.
- Android checks for new releases while the game is open, retries temporary failures, and offers a manual check in Settings.
- Removed the main-menu animation button. The background respects the device’s reduced-motion setting.

See the [0.7.1.1 release notes](versions/0.7.1.1/RELEASE.md).

## 0.7.1

- Redesigned the main menu with an animated orchard and an original pixel-art logo for «Ёжиковый сад». Background motion can be paused and follows the device’s reduced-motion setting.
- Added a browser favicon and mobile home-screen icons. The Android launcher icon adapts to the device’s icon shape.

See the [0.7.1 release notes](versions/0.7.1/RELEASE.md).

## 0.7.0

- The scientist’s 14-good commission and final 25,000-coin payment unlock research. Start with Electricity or Irrigation and earn research points from puzzles or a powered lab.
- Added local power grids, three generator fuels, batteries, renewable generation, automated irrigation, and factory retrofits.
- Added paid recruit rerolls, training, inheritance, wardrobe previews, retirement, job-specific Unique perks, and full workforce presets.
- Added 16 general upgrades, 12 visitors including the scientist, product-specific lines, decorations, and minigames.
- Reworked «Хозяйство» with a live estate map, power overview, and warehouse filters. Added main-menu reset and export, removed «Рейс» from basket badges, and adjusted the music and ambience mix.

See the [0.7.0 release notes](versions/0.7.0/RELEASE.md).

## 0.6.0

- Houses have separate inventories. The household screen shows each location and the total across houses. Existing shared stock migrates into the original house.
- Cargo moves between locations. Dedicated porters can supply workshops and clear their outputs. Tractors pick up fuel from homes, follow connected roads with short approaches, and can serve two nearby stops with one load. Destinations can have different freight priorities or be paused.
- Mines extract raw coal. Workshops turn it into fuel. Workshops, factories, and mines have individual upgrades. Workshop speed, batch size, and storage upgrades are required before factory conversion.
- Added a first-production walkthrough and provisions made from apples and berries. Added six upgrade-tree branches, including bonuses specific to the first orchard and first farm.
- Recruiting costs rise by 16% per hire. Added recruit previews, selection and assignment of multiple hedgehogs, saved crews, and 30 rollable perks across six rarities.
- Fences have visible gates used by worker routing. Built roads have pixel texture, and stations show working animations. Added customer dialogue and a quiet looped piano track.

See the [0.6.0 release notes](versions/0.6.0/RELEASE.md) for save and update details.

## 0.5.2.2

- Made the first hedgehog goal visible, restored manual basket delivery after hiring, and improved placement and assignment feedback.
- Added recent sales and a wild berry shortcut. Fixed several production interruptions and reduced growth in late improvement-point rewards.

See the [0.5.2.2 release notes](versions/0.5.2.2/RELEASE.md).
