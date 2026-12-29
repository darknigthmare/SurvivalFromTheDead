export function createMatch(){return {phase:'aircraft',players:[],stash:Object.create(null)}}
export function board(m,id){if(m.phase!=='aircraft'||m.players.some(p=>p.id===id))throw Error('invalid board');m.players.push({id,state:'aboard',loot:0})}
export function jump(m,id){const p=m.players.find(p=>p.id===id);if(!p||p.state!=='aboard'||m.phase!=='aircraft')throw Error('invalid jump');p.state='alive'}
export function begin(m){if(m.phase!=='aircraft')throw Error('invalid phase');for(const p of m.players)if(p.state==='aboard')p.state='alive';m.phase='ground'}
export function settle(m,id,outcome){const p=m.players.find(p=>p.id===id);if(m.phase!=='ground'||p?.state!=='alive'||!['dead','extracted'].includes(outcome))throw Error('invalid settlement');p.state=outcome;if(outcome==='extracted')m.stash[id]=(m.stash[id]??0)+p.loot;return p.state}
export function loot(m,id,count){const p=m.players.find(p=>p.id===id);if(m.phase!=='ground'||p?.state!=='alive'||!Number.isSafeInteger(count)||count<=0||!Number.isSafeInteger(p.loot+count))throw Error('invalid loot');p.loot+=count}
export function survivors(m){return m.players.filter(p=>p.state==='alive')}
