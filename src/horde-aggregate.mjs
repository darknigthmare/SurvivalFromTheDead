export function createPopulation(count){if(!Number.isSafeInteger(count)||count<0)throw Error('invalid population');return {reserve:count,active:0,eliminated:0}}
export function activate(p,count){if(!Number.isSafeInteger(count)||count<0)throw Error('invalid count');const n=Math.min(count,p.reserve);p.reserve-=n;p.active+=n;return n}
export function deactivate(p,count){if(!Number.isSafeInteger(count)||count<0||count>p.active)throw Error('invalid count');p.active-=count;p.reserve+=count}
export function eliminate(p,count){if(!Number.isSafeInteger(count)||count<0||count>p.active)throw Error('invalid count');p.active-=count;p.eliminated+=count}
export function total(p){return p.reserve+p.active+p.eliminated}
