const validTime = value => Number.isFinite(value) && value >= 0;

export function gardenPlaytime(state) {
  if (validTime(state.playtimeMs)) return state.playtimeMs;
  return validTime(state.time) ? state.time : 0;
}

export function createPlaytimeClock(initial, now = () => performance.now()) {
  let total = initial;
  let started = null;
  const read = () => total + (started === null ? 0 : now() - started);
  return {
    read,
    resume() { started ??= now(); },
    pause() {
      total = read();
      started = null;
    },
    reset(value) {
      total = value;
      if (started !== null) started = now();
    },
  };
}

const number = new Intl.NumberFormat('ru-RU');

export function formatPlaytime(ms) {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  if (hours) return `${number.format(hours)} ч ${minutes % 60} мин`;
  if (minutes) return `${minutes} мин ${seconds % 60} с`;
  return `${seconds} с`;
}
