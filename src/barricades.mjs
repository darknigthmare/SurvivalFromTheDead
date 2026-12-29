export function createBarrier({id,hp=100}={}){if(!id||!Number.isFinite(hp)||hp<=0)throw Error('invalid barrier');return {id,hp,maxHp:hp,open:false}}
export function damageBarrier(b,damage){if(!Number.isFinite(damage)||damage<0)throw Error('invalid damage');b.hp=Math.max(0,b.hp-damage);return b.hp===0}
export function blocks(b){return b.hp>0&&!b.open}
export function toggleBarrier(b){if(b.hp===0)return false;b.open=!b.open;return true}
