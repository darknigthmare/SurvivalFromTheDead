import test from 'node:test';
import assert from 'node:assert/strict';
import {createBag,add,transfer,weight} from '../src/scavenger-inventory.mjs';
import {createRaid,makeCrate,takeLoot,empty,consume,supplyAmmo,heal,recoverCorpse,newStash,loadStash,saveStash,settleRaid,prepareLoadout,stashValue,STASH_KEY,LEGACY_KEY} from '../src/scavenger-raid.mjs';

function storage(){const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};}
test('crate stacks remain when capacity is reached; no duplicated units',()=>{
  const crate=makeCrate(0).bag, bag=createBag(.2);
  assert.deepEqual(takeLoot(crate,bag),{ammo:10});
  assert.equal(crate.items.ammo,14);assert.equal(crate.items.medkit,1);
  assert.equal(weight(bag),.2);assert.deepEqual(takeLoot(crate,bag),{});
  assert.equal(transfer(crate,bag,'medkit'),false);
});
test('all crate types have valid nonempty loot',()=>{
  for(let i=0;i<12;i++){const {bag}=makeCrate(i);assert.equal(empty(bag),false);assert.ok(weight(bag)<=bag.capacity);}
});
test('ammo and medkits leave the physical bag when used',()=>{
  const {bag}=createRaid();add(bag,'ammo',20);add(bag,'medkit',2);
  const weapon={capacity:10,reserve:24};
  assert.equal(supplyAmmo(bag,weapon),6);assert.equal(weapon.reserve,30);assert.equal(bag.items.ammo,14);
  assert.equal(heal(bag,80),100);assert.equal(heal(bag,100),100);assert.equal(bag.items.medkit,1);
  assert.equal(heal(bag,0),0);assert.equal(consume(bag,'__proto__'),false);
});
test('dead survivor cache contains remaining equipment and rounds, cannot duplicate',()=>{
  const {bag}=createRaid();add(bag,'medkit',1);add(bag,'ammo',4);
  const weapon={ammo:3,reserve:8};const corpse=recoverCorpse(bag,weapon);
  assert.deepEqual(corpse.items,{ammo:15,medkit:1});
  assert.ok(empty(bag));assert.ok(empty(recoverCorpse(bag,weapon)));
});
test('extraction and BR victory bank typed loot once, death loses raid only',()=>{
  let stash=newStash();const first=createRaid();add(first.bag,'parts',4);
  stash=settleRaid(first,stash,'extracted');assert.equal(stash.items.parts,4);
  assert.equal(settleRaid(first,stash,'victory'),null);assert.ok(empty(first.bag));
  const second=createRaid();add(second.bag,'water',2);stash=settleRaid(second,stash,'victory');
  const third=createRaid();add(third.bag,'armor');stash=settleRaid(third,stash,'dead');
  assert.deepEqual(stash.items,{water:2,parts:4});
});
test('legacy stash migrates once and persists real material',()=>{
  const s=storage();s.setItem(LEGACY_KEY,'12');let stash=loadStash(s);assert.equal(stash.legacy,12);
  const raid=createRaid();add(raid.bag,'medkit',2);stash=settleRaid(raid,stash,'victory');
  assert.ok(saveStash(s,stash));assert.deepEqual(loadStash(s),stash);assert.equal(stashValue(stash),172);
  s.setItem(STASH_KEY,'{broken');assert.deepEqual(loadStash(s),newStash());
});
test('deployment preview does not spend stash until confirmed; withdrawal then settlement conserves items',()=>{
  const stash={version:2,legacy:12,items:{ammo:40,medkit:3,armor:1,parts:4}};
  const next=prepareLoadout(stash);
  assert.equal(stash.items.ammo,40);assert.deepEqual(next.raid.bag.items,{ammo:30,medkit:2,armor:1,parts:2});
  assert.deepEqual(next.stash.items,{ammo:10,medkit:1,parts:2});
  assert.deepEqual(settleRaid(next.raid,next.stash,'extracted'),stash);
});
test('storage failure reported without altering state; invalid saved counts ignored',()=>{
  const s=storage();s.setItem(STASH_KEY,JSON.stringify({version:2,legacy:-5,items:{ammo:3.5,food:4,parts:1e9,garbage:12}}));
  assert.deepEqual(loadStash(s),{version:2,legacy:0,items:{food:4}});
  assert.equal(saveStash({setItem(){throw Error('quota')}},newStash()),false);
});
