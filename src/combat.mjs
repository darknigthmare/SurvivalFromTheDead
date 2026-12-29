export function createWeapon({capacity=30,reserve=90,interval=.12,reloadTime=2,damage=25}={}){return {capacity,ammo:capacity,reserve,interval,reloadTime,damage,nextShot:0,reloadUntil:null}}
export function updateWeapon(w,time){if(w.reloadUntil!==null&&time>=w.reloadUntil){const n=Math.min(w.capacity-w.ammo,w.reserve);w.ammo+=n;w.reserve-=n;w.reloadUntil=null}}
export function reload(w,time){updateWeapon(w,time);if(w.reloadUntil!==null||w.ammo===w.capacity||w.reserve===0)return false;w.reloadUntil=time+w.reloadTime;return true}
export function fire(w,time){updateWeapon(w,time);if(w.reloadUntil!==null||w.ammo<=0||time<w.nextShot)return 0;w.ammo--;w.nextShot=time+w.interval;return w.damage}
