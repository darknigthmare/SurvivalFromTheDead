export const MAP=['111111111111','100000000001','101110011101','100010010001','100000000001','101100110001','100000010001','100110000001','100000000001','111111111111'];
export function solid(map,x,y){return map[Math.floor(y)]?.[Math.floor(x)]!=='0'}
export function cast(map,x,y,angle,max=24){const dx=Math.cos(angle),dy=Math.sin(angle);for(let d=.025;d<=max;d+=.025){if(solid(map,x+dx*d,y+dy*d))return d}return max}
export function move(map,p,dx,dy,r=.18){const clear=(x,y)=>[-r,r].every(a=>[-r,r].every(b=>!solid(map,x+a,y+b)));let x=p.x,y=p.y;if(clear(x+dx,y))x+=dx;if(clear(x,y+dy))y+=dy;return {...p,x,y}}
