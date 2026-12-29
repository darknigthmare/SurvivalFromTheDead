import test from 'node:test';import assert from 'node:assert/strict';import {createMatch,board,jump,begin,settle,loot,survivors} from '../src/match.mjs';
test('extraction keeps loot once, death loses loot',()=>{const m=createMatch();board(m,'a');board(m,'b');jump(m,'a');begin(m);loot(m,'a',5);loot(m,'b',8);settle(m,'a','extracted');assert.equal(m.stash.a,5);assert.throws(()=>settle(m,'a','extracted'));assert.equal(survivors(m).length,1);settle(m,'b','dead');assert.equal(m.stash.b,undefined)});
test('reject invalid transitions',()=>{const m=createMatch();board(m,'a');assert.throws(()=>board(m,'a'));assert.throws(()=>loot(m,'a',1));begin(m);assert.throws(()=>loot(m,'a',-1));assert.throws(()=>jump(m,'a'))});

test('player IDs that match object properties keep independent numeric loot', () => {
  const match = createMatch();
  const ids = ['constructor', 'toString', '__proto__'];
  for (const id of ids) board(match, id);
  begin(match);
  for (const [index, id] of ids.entries()) {
    loot(match, id, index + 1);
    settle(match, id, 'extracted');
    assert.equal(match.stash[id], index + 1);
  }
  assert.equal(Object.keys(match.stash).length, ids.length);
});

test('reject an unsafe total without changing previously collected loot', () => {
  const match = createMatch();
  board(match, 'a');
  begin(match);
  loot(match, 'a', Number.MAX_SAFE_INTEGER);
  assert.throws(() => loot(match, 'a', 1), /invalid loot/);
  settle(match, 'a', 'extracted');
  assert.equal(match.stash.a, Number.MAX_SAFE_INTEGER);
});
