export function createVehicle({fuel=40,hp=100}={}){return {fuel,hp,speed:0}}
export function drive(v,dt,throttle){if(![dt,throttle].every(Number.isFinite)||dt<0||dt>1)throw Error('invalid input');throttle=Math.max(0,Math.min(1,throttle));const active=v.fuel>0&&v.hp>0;const burn=active?Math.min(v.fuel,throttle*dt*.04):0;return {...v,fuel:v.fuel-burn,speed:Math.max(0,Math.min(30,v.speed+(active?throttle*5-1:-5)*dt))}}
export function impact(v,damage){if(!Number.isFinite(damage)||damage<0)throw Error('invalid damage');return {...v,hp:Math.max(0,v.hp-damage)}}
