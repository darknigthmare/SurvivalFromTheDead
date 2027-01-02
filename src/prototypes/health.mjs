export function createHealth(){return {head:100,torso:100,arms:100,legs:100,bleeding:0}}
export function wound(h,region,damage){if(!['head','torso','arms','legs'].includes(region)||!Number.isFinite(damage)||damage<0)throw Error('invalid wound');return {...h,[region]:Math.max(0,h[region]-damage),bleeding:Math.min(10,h.bleeding+damage*.03)}}
export function tickHealth(h,dt){if(!Number.isFinite(dt)||dt<0)throw Error('invalid time');return {...h,torso:Math.max(0,h.torso-h.bleeding*dt)}}
export function bandage(h){return {...h,bleeding:Math.max(0,h.bleeding-3)}}
export function alive(h){return h.head>0&&h.torso>0}
