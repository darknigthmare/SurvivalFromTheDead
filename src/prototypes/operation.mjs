import {createFlight,advanceFlight} from '../aircraft.mjs';
import {createDescent,descend} from './parachute.mjs';
import {createBag,addItem,settleBag} from './inventory.mjs';
import {createExit,tickExit} from './extraction.mjs';
import {advanceInfection} from '../infection.mjs';
import {stepHorde} from './horde.mjs';
import {director} from './director.mjs';
export function createOperation(stash=[]){return {phase:'aircraft',flight:createFlight(),descent:null,bag:createBag(),stash,exit:createExit({id:'evac',opens:10,closes:180,capacity:1,hold:4}),clock:0,hordeClock:0,cells:{edge:100,street:0,evac:0},infection:0,hp:100,sector:'street'}}
export function jumpOperation(o){if(o.phase!=='aircraft')return false;o.phase='descent';o.descent=createDescent();return true}
export function finish(o,outcome){if(!['ground','aircraft','descent'].includes(o.phase)||!['dead','extracted'].includes(outcome))return false;if(outcome==='extracted'&&o.phase!=='ground')return false;settleBag(o.bag,o.stash,outcome);o.phase=outcome;return true}
export function collect(o,item){return o.phase==='ground'&&addItem(o.bag,item)}
export function tickOperation(o,dt,input={}){if(!Number.isFinite(dt)||dt<=0||dt>1)throw Error('invalid timestep');
if(o.phase==='aircraft'){o.flight=advanceFlight(o.flight,dt);if(o.flight.crashed)finish(o,'dead');return o}
if(o.phase==='descent'){o.descent=descend(o.descent,dt,input);if(o.descent.landed){o.hp-=o.descent.injury;if(o.hp<=0)finish(o,'dead');else o.phase='ground'}return o}
if(o.phase!=='ground')return o;
o.clock+=dt;o.hordeClock+=dt;if(Object.hasOwn(o.cells,input.sector))o.sector=input.sector;
while(o.hordeClock>=1){o.hordeClock-=1;const d=director({elapsed:o.clock,players:1,horde:Object.values(o.cells).reduce((a,b)=>a+b,0)});o.cells.edge+=d.spawnBudget;o.cells=stepHorde(o.cells,{edge:['street'],street:['evac','edge'],evac:['street']},{noise:{[o.sector]:10}})}
const threat=o.cells[o.sector];o.hp=Math.max(0,o.hp-Math.max(0,threat-15)*.025*dt);o.infection=advanceInfection(o.infection,{seconds:dt,exposure:Math.max(0,threat-20)*.01*dt});
if(o.hp===0||o.infection>=100){finish(o,'dead');return o}
if(tickExit(o.exit,{player:'local',time:o.clock,present:o.sector==='evac'&&!!input.extract,threat:o.cells.evac>25})==='extracted')finish(o,'extracted');
return o}
