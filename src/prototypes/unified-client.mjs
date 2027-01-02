import {createOperation,jumpOperation,tickOperation,collect} from './operation.mjs';
const $=id=>document.getElementById(id),ctx=$('world').getContext('2d');let stash=[];try{const v=JSON.parse(localStorage.getItem('sftd-unified-stash')||'[]');if(Array.isArray(v))stash=v}catch{}
let o=createOperation(stash),deploy=false,extract=false,sector='street',last=0,acc=0,run=0,looted=new Set();
function reset(){o=createOperation(stash);deploy=false;extract=false;sector='street';looted=new Set();run++;acc=0}
$('start').onclick=reset;$('jump').onclick=()=>jumpOperation(o);$('deploy').onclick=()=>{deploy=true};
for(const id of ['edge','street','evac'])$(id).onclick=()=>{sector=id;extract=false};
$('extract').onclick=()=>{extract=!extract};
$('loot').onclick=()=>{if(o.phase!=='ground'||looted.has(sector))return;if(collect(o,{id:crypto.randomUUID(),weight:2,name:sector+' supplies'}))looted.add(sector)};
function draw(){ctx.fillStyle='#19251e';ctx.fillRect(0,0,960,540);ctx.font='20px monospace';ctx.fillStyle='#e3e7df';ctx.fillText('OPERATION '+run+' / '+o.phase.toUpperCase(),30,40);
if(o.phase==='aircraft'){o.flight.sections.forEach((s,i)=>{ctx.fillStyle=o.flight.infected.includes(s)?'#803d35':'#405a47';ctx.fillRect(50+i*300,180,270,120);ctx.fillStyle='#fff';ctx.fillText(s,70+i*300,245)});ctx.fillText('CRASH '+Math.ceil(o.flight.duration-o.flight.elapsed)+'s',30,90)}
else if(o.phase==='descent'){ctx.fillText('ALTITUDE '+Math.round(o.descent.altitude)+' m',30,90);ctx.fillText('PARACHUTE '+(o.descent.open?'OUVERT':'FERMÉ'),30,130);ctx.fillStyle='#899c83';ctx.fillRect(470,80,20,400);ctx.fillStyle='#e3e7df';ctx.fillRect(450,480-Math.min(400,o.descent.altitude/900*400),60,8)}
else if(o.phase==='ground'){Object.entries(o.cells).forEach(([id,count],i)=>{const x=40+i*300;ctx.fillStyle='#34463a';ctx.fillRect(x,120,280,300);ctx.fillStyle='#e3e7df';ctx.fillText(id.toUpperCase()+' '+count,x+12,150);for(let j=0;j<Math.min(count,200);j++){ctx.fillStyle='#b85749';ctx.fillRect(x+12+(j*31)%250,170+(j*17)%230,4,4)}if(o.sector===id){ctx.fillStyle='#9bdab3';ctx.fillRect(x+130,280,12,12)}})}
else ctx.fillText(o.phase==='extracted'?'EXTRACTION RÉUSSIE':'OPÉRATION ÉCHOUÉE',300,270);
$('status').textContent='VIE '+Math.ceil(o.hp)+' | INFECTION '+Math.floor(o.infection)+'% | BUTIN '+o.bag.items.length+' | RÉSERVE '+stash.length+' | TEMPS '+Math.floor(o.clock)+'s';
$('jump').disabled=o.phase!=='aircraft';$('deploy').disabled=o.phase!=='descent'||deploy;for(const id of ['edge','street','evac','loot','extract'])$(id).disabled=o.phase!=='ground';$('loot').disabled||=looted.has(sector);$('extract').textContent=extract?'Annuler extraction':'Demander extraction'}
function frame(t){acc+=Math.min(.25,(t-last)/1000||0);last=t;while(acc>=.1){const before=o.phase;tickOperation(o,.1,{deploy,sector,extract});if(before!==o.phase&&o.phase==='extracted'){try{localStorage.setItem('sftd-unified-stash',JSON.stringify(stash))}catch{}}acc-=.1}draw();requestAnimationFrame(frame)}requestAnimationFrame(frame);
