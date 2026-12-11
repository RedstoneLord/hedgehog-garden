// Old work-history buckets are immutable. Send a short suffix plus the trim
// boundary, rather than repeatedly copying every historical bucket across
// the worker boundary. Full saves still contain the entire history.
export function historyCursor(state) {
  return new Map(state.workers.map(worker=>{
    const recent=worker.records?.recent;
    // Unexpected legacy history ordering must never discard entries.
    const ordered=Array.isArray(recent) && recent.every((bucket,index)=>Number.isFinite(bucket?.at)
      && bucket.at<=state.time && (!index || bucket.at>recent[index-1].at));
    return [worker.id,ordered ? recent.at(-1)?.at : undefined];
  }));
}

export function simulationSnapshot(state,cursor) {
  const histories=[];
  const workers=state.workers.map(worker=>{
    if (!worker.records) return worker;
    const {records,...rest}=worker;
    const {recent,...summary}=records;
    if (!Array.isArray(recent)) return worker;
    const from=cursor.get(worker.id);
    // At most the previous last bucket can have changed. All following
    // buckets are new, and buckets before first are no longer retained.
    const suffix=from===undefined ? recent : recent.filter(bucket=>bucket.at>=from);
    histories.push({id:worker.id,summary,first:recent[0]?.at,from,suffix});
    return rest;
  });
  return {game:{...state,workers},histories};
}

export function restoreHistories(game,histories,previous) {
  if (!histories?.length) return game;
  const old=new Map(previous.workers.map(worker=>[worker.id,worker.records]));
  const details=new Map(histories.map(history=>[history.id,history]));
  for (const worker of game.workers) {
    const history=details.get(worker.id);
    if (!history) continue;
    const {summary,first,from,suffix}=history;
    const prefix=first===undefined || from===undefined ? [] : (old.get(worker.id)?.recent ?? [])
      .filter(bucket=>bucket.at>=first && bucket.at<from);
    worker.records={...summary,recent:[...prefix,...suffix]};
  }
  return game;
}
