export function createFlight({sections=['cockpit','cabin','cargo'],duration=90,seed='cargo'}={}){
 if(!sections.includes(seed)||duration<=0)throw Error('invalid flight');
 return {sections:[...sections],duration,elapsed:0,infected:[seed],crashed:false};
}
export function advanceFlight(flight,seconds){
 if(!Number.isFinite(seconds)||seconds<0)throw Error('invalid time');
 const elapsed=Math.min(flight.duration,flight.elapsed+seconds),infected=new Set(flight.infected);
 for(let i=Math.floor(flight.elapsed/15);i<Math.floor(elapsed/15);i++){
  const prior=[...infected];for(const s of prior){const j=flight.sections.indexOf(s);for(const k of [j-1,j+1])if(flight.sections[k])infected.add(flight.sections[k])}
 }
 return {...flight,elapsed,infected:[...infected],crashed:elapsed>=flight.duration};
}
