export function createExit({id,opens,closes,capacity,hold=10}){
 if(!id||![opens,closes,capacity,hold].every(Number.isFinite)||opens<0||closes<=opens||!Number.isSafeInteger(capacity)||capacity<1||hold<=0)throw Error('invalid exit');
 return {id,opens,closes,capacity,hold,waiting:{},completed:[]};
}
export function tickExit(exit,{player,time,present,threat,alive=true}){
 if(!Number.isFinite(time)||!player)throw Error('invalid input');
 if(exit.completed.includes(player))return 'extracted';
 if(!alive||!present||threat||time<exit.opens||time>=exit.closes||exit.completed.length>=exit.capacity){delete exit.waiting[player];return 'unavailable'}
 const start=exit.waiting[player]??time;exit.waiting[player]=start;
 if(time-start<exit.hold)return 'waiting';
 delete exit.waiting[player];exit.completed.push(player);return 'extracted';
}
