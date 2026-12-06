import assert from 'node:assert/strict';
import {historicalAnalysis,analyticsView} from '../ShiftAnalytics.js';
const shifts=[{code:'M',name:'Manhã',start:'08:00',end:'16:00'},{code:'N',name:'Noite',start:'20:00',end:'08:00'}];
const state={shifts,entries:{'2026-12-01':{code:'M'},'2026-12-20':{code:'N'},'2026-11-01':{code:'N'},'2026-11-20':{code:'M'},'2026-10-01':{code:'M'}},analyticsWindow:3,analyticsComplete:{'2026-11':true}};
const date=new Date(2026,11,1),now=new Date(2026,11,6);
let h=historicalAnalysis(state,date,now);
assert.equal(h.cutoff,6);assert.equal(h.sample.hours,8);assert.equal(h.averageHours,12);assert.equal(h.reference.length,1);
assert.equal(h.nightShare,100);assert.equal(h.history.length,3);assert.equal(h.history[0].key,'2026-09');
state.analyticsComplete['2026-12']=true;
h=historicalAnalysis(state,date,now);assert.equal(h.sample.hours,20);assert.equal(h.averageHours,20);assert.equal(h.percent,0);
// Partial October and absent September must not dilute the average.
assert.equal(h.reference.length,1);
state.analyticsComplete['2026-09']=true;
h=historicalAnalysis(state,date,now);assert.equal(h.averageHours,10);assert.equal(h.percent,100);
state.analyticsComplete['2026-11']=false;
h=historicalAnalysis(state,date,now);assert.equal(h.averageHours,0);assert.equal(h.percent,null);
state.analyticsWindow=12;
h=historicalAnalysis(state,new Date(2027,0,1),now);assert.equal(h.history[0].key,'2026-01');assert.equal(h.history.at(-1).key,'2026-12');
const restored=JSON.parse(JSON.stringify(state));assert.deepEqual(historicalAnalysis(restored,date,now),historicalAnalysis(state,date,now));
const empty={entries:{},shifts};h=historicalAnalysis(empty,date,now);assert.equal(h.averageHours,null);assert.equal(h.reference.length,0);
assert.doesNotMatch(analyticsView(empty,date,{esc:String}),/NaN|Infinity/);
// For an older partial month compare through its last recorded day.
assert.equal(historicalAnalysis({...state,analyticsComplete:{}},new Date(2026,10,1),now).cutoff,20);
console.log('PASS historique: fenêtres, mois partiels/vides/complets, limites de dates, pourcentages et sauvegarde.');
