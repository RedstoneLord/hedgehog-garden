import assert from 'node:assert/strict';
import test from 'node:test';
import { newGame, SAVE_KEY } from '../src/game.js';
import { encodeSave } from '../src/save-format.js';
import { createSaveSlots, SAVE_SLOTS } from '../src/save-slots.js';

function browserStorage() {
  const entries = new Map();
  return {
    getItem: key => entries.get(key) ?? null,
    setItem: (key,value) => entries.set(key,value),
  };
}

test('the existing browser save stays in the first slot and all four gardens persist independently', () => {
  const storage = browserStorage();
  const original = {...newGame(23),apples:432};
  storage.setItem(SAVE_KEY,JSON.stringify(original));

  const slots = createSaveSlots(storage);
  assert.equal(slots.active(),0);
  assert.deepEqual(slots.read(0),{game:original,damaged:false});
  for (const slot of SAVE_SLOTS.slice(1)) {
    assert.deepEqual(slots.read(slot),{game:null,damaged:false});
    assert.equal(slots.write(slot,{...newGame(slot),apples:slot * 100}),true);
  }
  assert.equal(slots.select(2),true);
  const reopened = createSaveSlots(storage);
  assert.equal(reopened.active(),2);
  assert.deepEqual(SAVE_SLOTS.map(slot => reopened.read(slot).game.apples),[432,100,200,300]);
  assert.equal(slots.write(2,newGame(35)),true);
  assert.deepEqual(SAVE_SLOTS.map(slot => reopened.read(slot).game.apples),[432,100,0,300]);
});

test('Android reads the old native save in slot one and stores each garden through the native bridge', () => {
  const storage = browserStorage();
  const original = encodeSave({...newGame(54),apples:87});
  const records = new Map([[0,original]]);
  let selected = 0;
  const native = {
    activeSlot: () => selected,
    selectSlot(slot) { selected = slot; return true; },
    readSlot: slot => records.get(slot) ?? null,
    writeSlot(slot,save) {
      if (slot === 2) return false;
      records.set(slot,save);
      return true;
    },
  };
  const slots = createSaveSlots(storage,native);
  assert.equal(slots.read(0).game.apples,87);
  assert.equal(slots.write(1,{...newGame(75),apples:104}),true);
  assert.equal(slots.write(2,newGame(76)),false);
  assert.equal(slots.select(1),true);
  const reopened = createSaveSlots(storage,native);
  assert.equal(reopened.active(),1);
  assert.equal(reopened.read(1).game.apples,104);
  assert.deepEqual(reopened.read(2),{game:null,damaged:false});
  assert.equal(records.get(0),original);
  assert.deepEqual(createSaveSlots(storage).read(1),{game:null,damaged:false});
});

test('an unreadable save is distinguishable from an empty slot', () => {
  const storage = browserStorage();
  storage.setItem(SAVE_KEY,'invalid data');
  const slots = createSaveSlots(storage);
  assert.deepEqual(slots.read(0),{game:null,damaged:true});
  assert.deepEqual(slots.read(1),{game:null,damaged:false});
  assert.equal(storage.getItem(SAVE_KEY),'invalid data');
  assert.equal(slots.select(4),false);
});
