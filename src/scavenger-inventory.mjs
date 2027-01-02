export const catalog=Object.freeze({ammo:{mass:.02,value:2},medkit:{mass:.6,value:80},water:{mass:1,value:15},food:{mass:.4,value:20},armor:{mass:5,value:200},parts:{mass:.3,value:30},bandage:{mass:.05,value:12},cloth:{mass:.1,value:3},tape:{mass:.15,value:6},wood:{mass:.8,value:4},alcohol:{mass:.5,value:12},flare:{mass:.25,value:18}});
export function createBag(capacity=15){if(!Number.isFinite(capacity)||capacity<=0)throw Error('invalid capacity');return {capacity,items:{}}}
export function weight(bag){return Object.entries(bag.items).reduce((sum,[id,n])=>sum+catalog[id].mass*n,0)}
export function add(bag,id,n=1){if(!Object.hasOwn(catalog,id)||!Number.isSafeInteger(n)||n<=0||weight(bag)+catalog[id].mass*n>bag.capacity+1e-9)return false;bag.items[id]=(bag.items[id]??0)+n;return true}
export function transfer(from,to,id,n=1){if(from===to||!Number.isSafeInteger(n)||n<=0||(from.items[id]??0)<n||!add(to,id,n))return false;from.items[id]-=n;if(!from.items[id])delete from.items[id];return true}
export function value(bag){return Object.entries(bag.items).reduce((sum,[id,n])=>sum+catalog[id].value*n,0)}
