export function workerSex(worker) {
  if (worker.sex === 'male' || worker.sex === 'female') return worker.sex;
  // Old saves derive this once from the ID, without advancing the simulation RNG.
  let hash = 0;
  for (const letter of String(worker.id)) hash = Math.imul(hash,31) + letter.charCodeAt(0);
  return hash & 1 ? 'male' : 'female';
}

