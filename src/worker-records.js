export const WORK_METRICS = {
  picked:'Собрано плодов', delivered:'Доставлено товаров', served:'Обслужено заказов',
  crafted:'Изготовлено товаров', mined:'Добыто угля', research:'Заработано ОИ', expedition:'Экспедиций', stamina:'Потрачено сил',
  meals:'Подано обедов',watered:'Полито растений', flowers:'Найдено цветов', repairs:'Починено генераторов',
};
const bucketTime = 15_000;
const hour = 3_600_000;
export const mealWorkMetrics = ['picked','delivered','crafted','served','mined','watered','research','repairs'];

// Older buckets are read-only. Only the lifetime totals and the newest
// bucket are ever updated by recordWork, so snapshots can share older data.
export function copyWorkerRecords(history) {
  if (!history || !Array.isArray(history.recent)) return history;
  const recent = history.recent.slice();
  const last = recent.at(-1);
  if (last) recent[recent.length - 1] = { ...last, values:{...last.values} };
  return { ...history, lifetime:{...history.lifetime}, recent };
}

export function recordWork(state, worker, metric, amount) {
  if (!worker || !(amount > 0)) return;
  if (worker.mealWork && worker.sleepUntil === null && worker.mealUntil > state.time && mealWorkMetrics.includes(metric)) {
    worker.mealWork[metric] = (worker.mealWork[metric] ?? 0) + amount;
  }
  const history = worker.records ??= { lifetime:{}, recent:[] };
  history.lifetime[metric] = (history.lifetime[metric] ?? 0) + amount;
  const now = Math.floor(state.time / bucketTime) * bucketTime;
  let bucket = history.recent.at(-1);
  if (bucket?.at !== now) {
    bucket = { at:now, values:{} };
    history.recent.push(bucket);
    const expired = history.recent.findIndex(entry => entry.at + bucketTime > now - hour);
    if (expired > 0) history.recent.splice(0,expired);
  }
  bucket.values[metric] = (bucket.values[metric] ?? 0) + amount;
}

export function workTotal(worker, metric, now, window) {
  if (!window) return worker.records?.lifetime[metric] ?? 0;
  const cutoff = now - window;
  return (worker.records?.recent ?? []).reduce((sum,bucket) => {
    const end = Math.min(now,bucket.at + bucketTime);
    if (end <= cutoff) return sum;
    const share = Math.min(1,(end - cutoff) / Math.max(1,end - bucket.at));
    return sum + (bucket.values[metric] ?? 0) * share;
  },0);
}
