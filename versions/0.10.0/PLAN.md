# Ёжиковый сад 0.10.0 — Roots & Routes

The update modernizes the first orchard and farm along with the rest of the estate. Improved plots create more harvest. Better pickup and freight move it. Contracts pay for the next round of upgrades. Robot hedgehogs keep that flow moving when the estate develops a shortage or interruption.

## Robot generations

| Generation | Approved design | Operational milestone |
|---|---|---|
| I | **2 · Mint Enamel.** Cream muzzle, silver quills, mint panels, green status light. | Builds at a data center. Relieves immediate shelf, ingredient, and basket shortages. Learns actual trip and loading times. |
| II | **3 · Red Workshop.** Tractor-red plates, gray muzzle, amber status light. | Predicts ingredient shortages and plans terminal deliveries around departures. Can help with fieldwork and production when a living worker is unavailable. |
| III | **4 · Night Circuit.** Indigo plates, cyan traces and eye, slate muzzle. | Looks across linked production chains, adapts to disruptions, and can cover ordinary operational jobs throughout the estate. |

Use the approved concept sheet from this conversation as the art reference. Implement the robots on the same stepped pixel grid as the current hedgehog sprite and compare all three against the sheet at map scale. Battery, working, charging, and interrupted states should read from the sprite as well as the UI.

### Construction, power, and water

- The first **Дата-центр** establishes a single estate-wide robot network. Every center is bought and placed once. Additional online centers accelerate learning for the shared memory. Start playtesting with diminishing returns.
- Centers use electricity and cooling water. A river intake or a connected water supply lets the player choose the site. Robots recharge at operating centers and later at charging stands.
- Robots are built at connected centers with coins and existing workshop parts. Early robots pay for themselves by preventing idle shifts. Later robots add new capabilities and planning horizons. Housing serves living hedgehogs.
- Keep pole placement active as a map tool. Place another pole without reopening construction. Preview the cost and coverage, including which buildings gain a connection.

### Autonomous work and learning

1. Observe ready baskets, active recipes, facility input and output stock, deliveries already on the way, power, water, and upcoming contract departures.
2. Build feasible jobs from real available stock or an unclaimed task at a facility. Reserve exact cargo or work capacity when a robot commits. Share reservations with the existing freight and work systems.
3. Rank jobs by how much work resumes or how much time a deadline loses. Compare the travel, work, energy, and waiting cost. Break equal scores consistently. Finish a committed leg before reconsidering under ordinary conditions.
4. Record what actually happened. Keep a rolling estimate and observation count for routes, loading and service times, consumption between deliveries, and repeated shortages. Let later observations matter more after the player changes roads, recipes, or building positions. Refresh current conditions from the live simulation.
5. Reserve enough charge for a return to a charger or a safe handoff. Preserve loaded cargo across a save, an outage, or a redirect. Release unused reservations on cancellation so another worker can pick up the task.

Robots choose their own jobs. Living hedgehogs keep control of their appointments and current work. A robot can take over eligible unattended work and hand the station back at a batch or task boundary. A living hedgehog’s assignment, preset, reserved stock, and progress stay attached to that hedgehog. Family relationships, trained stats, and perk progression belong to living hedgehogs.

### Robot dashboard and logs

Open the dashboard from the data center or its estate card. On mobile, use a single column with a summary visible before the logs.

| View | Information |
|---|---|
| **Сеть** | Online centers, electricity, cooling water, charging demand, current generation, and learning speed. |
| **Что знает сеть** | Frequent shortages, observed route times, dispatch windows, and repeating production patterns. Show the observation count, freshness, and a short explanation of confidence. |
| **Прогноз** | Facilities likely to run short, what supply is already coming, and how the robot expects to help. Link known facilities to the map. |
| **Роботы** | Current task and reason, next stop, cargo, battery, return plan, and nearby work already claimed. |
| **Журнал** | Timestamped dispatch, reservation, pickup, delivery, charging, failed route, and learning events. Filter by robot or building. Persist a bounded history across saves. |

Example entry: «10:42 · Мята-02 → Мастерская 3 · мука ×24. Остатка хватало на одну партию. После доставки запущено ещё две».

## Faster harvest pickup

Measure elapsed time from sealing a basket to freeing the plot for the next harvest. Separate **waiting for a courier**, **time to load**, and **travel** on the plot card.

- **Быстрый съём корзин** is an estate XP upgrade available once basket hauling is established. It shortens the physical pickup for hedgehogs and improves dispatch response for freshly sealed baskets.
- **Сборочный двор** is a powered local retrofit built after production research. Its transfer arm moves full baskets to a small visible staging rack, freeing the working basket in seconds. A tractor or robot collects several already-packed baskets in one stop. A full rack makes gatherers fall back to waiting with their crop.
- Use a time-limited claim on each ready pickup. Preserve simultaneous routes for different baskets. A second courier can service a second load while the first is already travelling.
- Track time saved against the same orchard and route. Playtest for roughly half the median blocked time at a busy mature plot with the loading yard installed.

## Orchard and farm modernization

| Retrofit | Player-facing result |
|---|---|
| **Сильные подвои** | Upgrade an apple orchard in place. Keep its trees, fruit, and planting history. Show sturdier trunks and materially shorter regrowth. |
| **Ферма под стеклом** | Extend the existing greenhouse to increase growth speed and yield. Start balancing around 25–30% shorter cycles and 25–35% more crop per plant where water is available. |
| **Посадка рядами** | Rebuild one plot into a preset of fixed planting slots. Planting chooses a slot. The preset fits roughly 40–50% more plants inside the same footprint during initial playtests. |
| **Водонапорная башня** | Store water from existing pumps to keep covered crops supplied through a finite interruption. Show the tank, fill level, and covered area. |

Preview a preset with the full farm footprint, every existing crop, the new slots, the basket entrance, and irrigation coverage. Confirm the price after verifying every plant fits. Move the plants in one transaction and preserve their identity, ripe yield, and time to next growth. Let players rearrange crops among the fixed slots and preview another layout before switching. Separate farms and orchards still need spacing between their outer boundaries.

## Research and estate upgrades

| Branch | Next tier | Earlier work |
|---|---|---|
| Agriculture | **V** · Сильные подвои, Ферма под стеклом, Посадка рядами | **III** · Сортовой питомник propagates crops already discovered. |
| Electricity | **V** · Защита от перегрузки, Зарядные стойки | The pole tool arrives with Электричество. |
| Production | **V** · Дата-центр, Сборочный двор, Грузовые терминалы | **III** · Быстросменная оснастка shortens real recipe changeover time. |
| Hedgehogs | **V** · Учебное расписание, Школа мастеров, Полевая лаборатория | **III** · Наставничество lets an experienced hedgehog assist a student. |
| Comfort | **IV** · Столовая при доме, Дорожный приют | Existing shelter and recovery projects lead into these. |
| Leisure | **IV** · Садовая выставка, Большая ярмарка | Add the market-event game table connection if the fair needs another preparation step. |
| Shared | **VI** · Предупреждение простоев, Умная пересадка грузов | **IV** · Водонапорная башня joins irrigation and electricity. |

First research opens soon after the scientist’s commission. Starting tuning is roughly 2–3× the present prices for foundational projects and 3–5× for developed-estate projects. Put most of the increase into coins and quantities of useful existing goods. Reserve longer time requirements for major projects. Put all balance tables in the gameplay config and verify each project’s materials can be produced before that project is completed.

Aim for 12–15 global XP upgrades. Candidates include Быстрый съём корзин, Разметка рядов, Усиленные поддоны, Грузовой подъезд, Укреплённая обочина, Сетевой обход, Долговечные муфты, Сменные инструменты, Быстрый пересчёт маршрута, Общий журнал, Подготовка к курсу, and Полевые наблюдения. Late upgrades should be large enough to notice, with increasing prices. Players can buy the full tree over time. Local plot specializations remain reversible.

Coin upgrades go into visible hardware, including a larger water tank, additional charging stalls, a stronger loading arm, a second terminal bay, and the per-plot retrofits. Let players inspect the time or capacity change before spending.

## Roads, terminals, and contracts

- Use one snap-to-map tool to build and upgrade roads. Start at an entrance or junction, preview the route, and show cost, access, and estimated travel-time savings. Keep the existing pixel-road aesthetic.
- Contracts open after production. Truck stops and river ports prepare departures. Trucks and ferries arrive on schedule and take the contract goods. Local hedgehogs, tractors, and robots supply the terminals.
- Give contracts long deadlines measured in active game time. Start testing at 60–120 minutes for ordinary contracts and several hours for major ones. Ordinary contracts pay coins. Major contracts grant a construction option or permanently improve a selected existing facility.
- Make the loading screen show confirmed goods, incoming loads, remaining requirements, and the next departure. Preserve local storage ownership and cargo in transit, including missed connections.

## More uses for goods

Use apples, berries, grains, and prepared foods in contracts and household meals. Introduce a meal at an existing stop during normal rest, consumed only when it grants a meaningful effect. Bread or baked potatoes can shorten the return to work. A cooked meal can provide enough endurance for an extra productive stretch. Show the actual result in the worker’s activity history. Use contact blocks, wire, bushings, and filters in installations. Let field labs and major retrofits use samples from existing expedition sites. Kartoshka should offer short optional first-time goals for a full basket pickup, a road connection, a contract, a retrofit, and a working robot center. Reveal each when the corresponding feature becomes available.

## Three new perks per rarity

Initial triggers and amounts are playtest specifications. Standard perks come from recruitment or an optional chance after a meaningful training milestone. Weight the offer toward the completed course. Let the player decline it or replace one of their three perks. Completing the relevant job can award a Unique through its rare work roll and existing reveal sequence.

| Rarity | Perk | Effect |
|---|---|---|
| Common | **Ровный темп** | Spends a little less stamina during active harvest work. |
| Common | **Податливая сцепка** | Takes a little less time to connect a basket at pickup. |
| Common | **Чистый стол** | Shortens workstation setup for a freshly selected recipe. |
| Uncommon | **Подхват** | Takes an eligible crate from a nearby worker already heading to their destination and completes the handoff. |
| Uncommon | **Плотная укладка** | Fits a noticeable extra amount of goods on short delivery runs. |
| Uncommon | **Хороший завтрак** | Gets an extra stretch of productive work from a meal already available at home. |
| Rare | **Чистый замес** | Sometimes recovers one jar after making a jarred product. |
| Rare | **Лёгкая сцепка** | Can take a second ready basket on a short walking pickup when both are available. |
| Rare | **Точный причал** | Gets a strong loading burst just before a scheduled departure. |
| Epic | **Сменщик** | Covers an unattended nearby workstation during a break and hands it back after the batch. |
| Epic | **Тихий механик** | Uses downtime to service worn nearby equipment before it fails. |
| Epic | **Напарник на дистанции** | Completes a two-person harvest or courier handoff with another nearby eligible worker, freeing the original worker for the next step. |
| Legendary | **Бригадир сбора** | Organizes nearby gatherers into a visible handoff line during a heavy harvest. The group moves the same crop in fewer trips. |
| Legendary | **Хозяин смены** | Keeps an estate workshop productive during a real ingredient shortage by preparing and running an eligible backup batch from available goods. |
| Legendary | **Мастер пересадки** | Reworks an established row while preserving mature crops and bringing forward its first harvest after rearrangement. |
| Godly | **Сердце сада** | Keeps one developed plot watered, harvested, and cleared to its loading yard as a continuous job. |
| Godly | **Цех в одиночку** | Runs two linked recipes in one staffed workshop, using real local ingredients and intermediate goods. |
| Godly | **Школа одного ёжика** | Teaches a small group in parallel at a training ground using each student’s scheduled course and materials. |
| Unique | **Быстрая смена корзин** | Earned on basket hauling. Slots the next empty basket into place as the full one is hooked, avoiding the dead time at pickup. |
| Unique | **Хранитель переправы** | Earned on terminal work. Carries the manifest forward to the next valid departure when a transfer is missed. |
| Unique | **Резервная смена** | Earned operating generators. Switches to available compatible fuel before the current supply runs out. |

Use small cues for common perks, recognizable prop animations for rare and epic perks, and distinctive local effects for legendary and godly abilities. Show range hints for actual area effects and keep the spotlight for a newly earned Unique. Use the existing reduced-motion preference.

## Build order and release checks

1. Build the robot network state, learning model, task commitments, status, and bounded journal. Render the three approved prototypes in the normal map and dashboard.
2. Connect real freight and facilities. Verify that learning changes a decision under repeated conditions and adapts after the player alters the estate.
3. Add pole and road tools, faster basket takeoff, loading yards, fixed farm slots, and plot retrofits.
4. Add terminals, recurring contracts and major rewards, the research and XP changes, new perks and their animations, meals, and in-game goals.
5. Run long accelerated and normal-speed saves. Check overlapping freight, shared memory after reload, stale observations after a road change, brownouts and dry rivers, simultaneous basket pickups, exact crop preservation on preset conversion, cancellation, and a return to living-worker control. Review desktop and mobile layouts, then produce the standalone HTML and signed APK.
