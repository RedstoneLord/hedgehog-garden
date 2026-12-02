import { importGame, readStoredGame, SAVE_KEY } from './game.js';
import { encodeSave } from './save-format.js';

export const SAVE_SLOTS = [0,1,2,3];
const activeKey = `${SAVE_KEY}-active-slot`;
const slotKey = slot => slot === 0 ? SAVE_KEY : `${SAVE_KEY}-slot-${slot}`;

export function createSaveSlots(storage, native) {
  const nativeSlots = typeof native?.readSlot === 'function';
  return {
    active() {
      try {
        const selected = nativeSlots ? native.activeSlot() : Number(storage?.getItem(activeKey));
        if (SAVE_SLOTS.includes(selected)) return selected;
      } catch { /* Start on the primary garden when the selection is unavailable. */ }
      return 0;
    },
    select(slot) {
      if (!SAVE_SLOTS.includes(slot)) return false;
      try {
        if (nativeSlots) return native.selectSlot(slot);
        if (!storage) return false;
        storage.setItem(activeKey,String(slot));
        return true;
      } catch { return false; }
    },
    read(slot) {
      if (!SAVE_SLOTS.includes(slot)) return { game:null, damaged:true };
      try {
        const nativeSave = nativeSlots ? native.readSlot(slot) : slot === 0 ? native?.readSave?.() : null;
        if (nativeSave != null) {
          const game = importGame(nativeSave);
          return { game, damaged:!game };
        }
        if (slot === 0) return readStoredGame(storage);
        const raw = storage?.getItem(slotKey(slot)) ?? null;
        const game = raw === null ? null : importGame(raw);
        return { game, damaged:raw !== null && !game };
      } catch { return { game:null, damaged:true }; }
    },
    write(slot, game) {
      if (!SAVE_SLOTS.includes(slot)) return false;
      try {
        const save = encodeSave({ ...game, savedAt:Date.now() });
        if (nativeSlots) return native.writeSlot(slot,save);
        if (slot === 0 && native?.writeSave?.(save)) return true;
        if (!storage) return false;
        storage.setItem(slotKey(slot),save);
        return true;
      } catch { return false; }
    },
  };
}
