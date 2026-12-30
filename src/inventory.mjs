export function createBag(limit=25){return {limit,items:[]}}
export function addItem(bag,item){if(!item.id||!Number.isFinite(item.weight)||item.weight<=0||bag.items.some(x=>x.id===item.id))return false;if(bag.items.reduce((s,x)=>s+x.weight,0)+item.weight>bag.limit)return false;bag.items.push({...item});return true}
export function removeItem(bag,id){const i=bag.items.findIndex(x=>x.id===id);return i<0?null:bag.items.splice(i,1)[0]}
export function settleBag(bag,stash,outcome){if(!['extracted','dead'].includes(outcome))throw Error('invalid outcome');if(outcome==='extracted')for(const item of bag.items)if(!stash.some(x=>x.id===item.id))stash.push({...item});bag.items.length=0}
