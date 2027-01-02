export function simulationTier(distance,previous='far'){if(!Number.isFinite(distance)||distance<0)throw Error('invalid distance');if(previous==='near'&&distance<38)return 'near';if(previous==='far'&&distance>95)return 'far';if(distance<30)return 'near';if(distance>110)return 'far';return 'mid'}
export const tierInterval={near:1/30,mid:1/5,far:1};
export function dueAgents(agents,now){return agents.filter(a=>now-(a.lastUpdate??-Infinity)>=tierInterval[a.tier??'far'])}
