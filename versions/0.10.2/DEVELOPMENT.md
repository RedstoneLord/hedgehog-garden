# 0.10.2 — Roots & Routes · pre-release playtest

Historical development handoff: this candidate is now being prepared as
[1.0.0 — Living Estate](../1.0.0/RELEASE.md) at the player's request.
No separate 0.10.2 release was made. The benchmarks and playtest focus below
remain relevant to 1.0.0.

## Robot fleet

- Stable mathematical names: Кси, Тета, Бета, Гамма, Лямбда, Эпсилон, and more.
  Older robot numbers map to the same names without changing identity or saves.
- Generation III collects wild berries, digs river clay, seeks flowers and
  supplies idle tractors with fuel. These jobs use the same resources, cooldowns
  and reservations as living workers. A returning worker takes priority before
  an unattended collection starts; committed cargo is delivered safely.
- A completely discharged robot can crawl back on a protected emergency
  reserve. This reserve cannot power normal work; it needs an actual powered
  charger to replenish the main battery. Loaded cargo, outage recovery, and
  already paid workshop batches survive cancellation and reload.
- A controlled dispatch test uses a recorded route, then changes its measured
  duration to verify that the network selects the other available pickup.

## Estate model

Research path: «Роботы-помощники» → «Прогноз производства» → «Интеллект
хозяйства» → «Модель хозяйства». The model requires an online cooled data center.
Open the network's «Назначения» tab.

The planner observes real bottlenecks and completed work. It matches workers to
staffing slots with maximum-weight assignment, considering stats, existing
perks, travel, supply, crop pressure and worker protection. It also explores
targeted moves (such as reassigning researchers whose project already has all
points), logistics relief and specialization. It does not modify recipes,
building priorities, or protected workers. The player selects the goal and
confirms any proposed assignments.

First screen scenarios at 1 s steps; then confirm the strongest options at
100 ms steps and continue the strongest precise simulations to six minutes.
Compare only like-for-like horizons and timesteps. Do not recommend a change
that fails the selected objective in detailed validation. Count actual output,
harvest, mining, sales, cargo, stock and station readiness, including split
cargo and baskets. Forecast telemetry is private and not written into saves.

### Same-save benchmark

On a copy of orchard-save_2.json (59 hedgehogs, 8 robots, 125 plants, 13
workshops, 51 roads), temporarily unlock the later robot projects for testing.
The original file's checksum remains unchanged. The old planner took about
134 s and suggested a coin-income regression; the new planner took 34.3 s,
with 11 preliminary scenarios, seven precise confirmations including baseline,
and four full forecasts including baseline. Its proposed four reassignments
were accepted by the regular simulation action. At the same 100 ms timestep:

| Six-minute metric | Current assignments | Proposed assignments |
| --- | ---: | ---: |
| Net coins | 28,469 | 31,391 |
| Orders served | 101 | 103 |
| Manufactured goods | 8,283 | 8,509 |
| Harvest | 12,755 | 12,692 |
| Mined units | 992 | 989 |
| Reserve coverage | 95.36% | 95.82% |

These are simulated forecasts, not guaranteed results on a running estate.
The recommended plan trades a few raw harvest units and trips for more sales
and finished goods; no working arrangement is changed without confirmation.

## Ten new global XP upgrades

| Upgrade | Effect |
| --- | --- |
| Уход за кронами | 15% shorter fruit-tree growth |
| Капельные линии | 15% shorter watered field-crop growth |
| Двойные стеллажи | One more staged basket per loading yard |
| Грузовые ранцы | 12 additional goods per walking freight load |
| Экономичный двигатель | 25% lower tractor fuel consumption |
| Точная калибровка | 18% greater crafting speed |
| Энергоэффективные ячейки | 20% lower robot battery consumption |
| Модульный захват | 20 extra goods or one additional basket |
| Импульсная зарядка | 35% faster robot charging |
| Адаптивная модель | 25% more weight for new shared observations, capped |

The tree expands its columns to preserve touchable spacing. Existing perks
and their effects are intentionally unchanged.

## Playtest focus

- Verify robot names in the dashboard, on the map and in the journal.
- Check the four new jobs with existing living workers awake and asleep.
- Test power loss, charging, and save/reload while robots carry goods.
- Use the estate model on a mature garden, choose different goals, and
  compare a few minutes of live results with its forecasts.
- Test the ten upgrades at realistic XP levels and inspect tree spacing on
  a phone. Leave release signing and physical-device update testing for the
  final release phase.
