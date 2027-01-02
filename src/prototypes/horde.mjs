// Deterministic grid-based aggregate horde simulation; no artificial damage ring.
export function stepHorde(cells,neighbors,{rate=.2,noise={},blocked=[]}={}){
 if(!Number.isFinite(rate)||rate<0||rate>1)throw Error('invalid rate');
 const next={...cells},walls=new Set(blocked);
 for(const [id,count] of Object.entries(cells)){
  if(!Number.isSafeInteger(count)||count<0)throw Error('invalid population');
  const targets=[...new Set(neighbors[id]??[])].filter(x=>x!==id&&Object.hasOwn(cells,x)&&!walls.has(x)).sort((a,b)=>(noise[b]??0)-(noise[a]??0)||a.localeCompare(b));
  if(!targets.length||walls.has(id))continue;
  const moving=Math.floor(count*rate);next[id]-=moving;next[targets[0]]+=moving;
 }
 return next;
}
export function pressure(cells,id){return cells[id]??0}
