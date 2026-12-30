export function advanceInfection(value,{seconds=0,exposure=0,treatment=0}={}){
 if(![value,seconds,exposure,treatment].every(Number.isFinite)||value<0||value>100||seconds<0||exposure<0||treatment<0)throw Error('invalid infection');
 if(value===100)return 100;
 const seeded=Math.min(100,value+exposure);
 return Math.max(0,Math.min(100,seeded+(seeded>0?seconds*.05:0)-treatment));
}
export function infectionStage(value){return value>=100?'turned':value>=75?'critical':value>=45?'advanced':value>0?'infected':'healthy'}
