import {catalog, createBag, add, transfer, weight, value} from './scavenger-inventory.mjs';

export const STASH_KEY = 'sftd-3d-stash-v2';
export const LEGACY_KEY = 'sftd-3d-stash';
export const labels = Object.freeze({ammo:'Munitions', medkit:'Soins', water:'Eau', food:'Rations', armor:'Protection', parts:'Pièces', bandage:'Bandages', cloth:'Tissu', tape:'Ruban', wood:'Bois', alcohol:'Alcool', flare:'Fusées'});
const ids = Object.keys(catalog);
const recipes = [
  {ammo:24, medkit:1, tape:1}, {water:2, food:2, cloth:1}, {parts:5, tape:1, wood:1},
  {ammo:40, flare:1}, {armor:1, parts:2}, {medkit:2, food:1, bandage:2, alcohol:1}
];
const colors = [0xa29d68,0x557c95,0xb18a50,0x818e62,0x737b87,0x9b655c];
const MAX_COUNT = 1_000_000;
const count = n => Number.isSafeInteger(n) && n >= 0 && n <= MAX_COUNT ? n : 0;
export function createRaid(capacity=15) { return {bag:createBag(capacity), settled:false}; }
export function makeCrate(index) {
  const recipe = ((index % recipes.length) + recipes.length) % recipes.length;
  const bag = createBag(50);
  for (const [id,n] of Object.entries(recipes[recipe])) add(bag,id,n);
  return {bag, color:colors[recipe]};
}
export function empty(bag) { return !Object.keys(bag.items).length; }
export function describe(bag) { return ids.filter(id=>bag.items[id]>0).map(id=>labels[id]+' ×'+bag.items[id]).join(' · ') || 'Vide'; }
export function takeLoot(source, destination) {
  const moved = {};
  if(source===destination) return moved;
  for (const id of ids) {
    // Partial stacks remain in the world when the backpack is nearly full.
    const available = source.items[id] ?? 0;
    const fits = Math.max(0,Math.floor((destination.capacity-weight(destination)+1e-9)/catalog[id].mass));
    const n = Math.min(available,fits);
    if(n>0 && transfer(source,destination,id,n)) moved[id]=n;
  }
  return moved;
}
export function consume(bag,id,n=1) {
  if(!Object.hasOwn(catalog,id)||!Number.isSafeInteger(n)||n<=0||(bag.items[id]??0)<n) return false;
  bag.items[id]-=n;
  if(!bag.items[id]) delete bag.items[id];
  return true;
}
export function supplyAmmo(bag,weapon,targetReserve=weapon.capacity*3) {
  const n=Math.min(bag.items.ammo??0,Math.max(0,targetReserve-weapon.reserve));
  if(n>0 && consume(bag,'ammo',n)) { weapon.reserve+=n; return n; }
  return 0;
}
export function heal(bag,hp) {
  if(hp<=0||hp>=100||!consume(bag,'medkit')) return hp;
  return Math.min(100,hp+25);
}
export function recoverCorpse(bag,weapon) {
  const cache=createBag(100);
  takeLoot(bag,cache);
  // Only rounds still in the weapon or reserve can be recovered.
  const rounds=weapon.ammo+weapon.reserve;
  if(rounds>0 && add(cache,'ammo',rounds)) {weapon.ammo=0;weapon.reserve=0;}
  return cache;
}
export function newStash() { return {version:2,legacy:0,items:{}}; }
export function normalizeStash(raw) {
  const stash=newStash();
  if(raw?.version!==2) return stash;
  stash.legacy=count(raw.legacy);
  for(const id of ids) {const n=count(raw.items?.[id]);if(n) stash.items[id]=n;}
  return stash;
}
export function loadStash(storage) {
  try {
    const raw=storage.getItem(STASH_KEY);
    if(raw!==null) return normalizeStash(JSON.parse(raw));
    const stash=newStash();
    stash.legacy=count(Number(storage.getItem(LEGACY_KEY)));
    return stash;
  } catch {return newStash();}
}
export function saveStash(storage,stash) {
  try {storage.setItem(STASH_KEY,JSON.stringify(stash));return true;} catch {return false;}
}
export function stashValue(stash) { return stash.legacy+value(stash); }
export function settleRaid(raid,stash,outcome) {
  if(raid.settled||!['dead','victory','extracted'].includes(outcome))return null;
  const next=normalizeStash(stash);
  if(outcome!=='dead') {
    for(const id of ids) {
      const n=(next.items[id]??0)+(raid.bag.items[id]??0);
      if(!Number.isSafeInteger(n)||n>MAX_COUNT)return null;
      if(n)next.items[id]=n;
    }
  }
  raid.settled=true;
  raid.bag.items={};
  return next;
}
// Deployment preview: no mutation until the caller has persisted the withdrawal.
export function prepareLoadout(stash) {
  const next=normalizeStash(stash), raid=createRaid();
  const limits={ammo:30,medkit:2,water:1,food:1,armor:1,parts:2,bandage:2,flare:1};
  for(const id of ids) {
    const n=Math.min(next.items[id]??0,limits[id]??0);
    if(n&&add(raid.bag,id,n)) {
      next.items[id]-=n;
      if(!next.items[id])delete next.items[id];
    }
  }
  return {stash:next,raid};
}
