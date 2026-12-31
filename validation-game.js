'use strict';
const assert=require('assert'),A=require('./validation-reference/game.js'),B=require('./game.js');
function pair(rule,state){const cfg={seed:8,players:3,simulation:true,rules:rule},a=A.create(cfg),b=B.create(cfg);a.testLoad(state);b.testLoad(state);return [a,b];}
function clean(v){return JSON.parse(JSON.stringify(v,(k,x)=>k==='label'?undefined:x));}
function check(a,b){assert.deepStrictEqual(clean(a.simulationView()),clean(b.simulationView()));let x=a.legalCurrent(),y=b.legalCurrent();for(const k of ['drawStock','drawDiscard','buy','pass','layoffs','replacements','discards'])assert.deepStrictEqual(y[k],x[k],k);}
function move(a,b,action){a.actCurrent(action);b.actCurrent(action);check(a,b);}
{
 let [a,b]=pair({buying:true},{hands:[['2H','3H'],['4C'],['6C']],stock:['7S','8S','9S'],discard:['5S'],phase:'draw'});
 check(a,b);move(a,b,{type:'draw',source:'stock'});move(a,b,{type:'pass'});move(a,b,{type:'buy'});
}
{
 let [a,b]=pair({buying:false,replaceJokers:true},{hands:[['4H','6H','10C'],['4C'],['6C']],stock:['7S'],discard:['5S'],table:[{owner:0,type:'run',cards:['2H','3H','JOKER','5H'],assignment:['2H','3H','4H','5H'],label:'run'}, {owner:0,type:'set',cards:['8C','8D','8H'],assignment:null,label:'set'}],down:[true,false,false],phase:'play'});
 check(a,b);const x=a.legalCurrent().replacements.find(x=>x.cardIndex===0&&x.destinationIndex===1);assert(x);move(a,b,{type:'replaceJoker',...x});
}
{
 let [a,b]=pair({buying:false,recycleStock:true},{hands:[['2H'],['4C'],['6C']],stock:[],discard:['2C','3C','4C'],phase:'draw'});check(a,b);move(a,b,{type:'draw',source:'stock'});
}
console.log('Independent game-state/action differential passed for purchase priority/penalty, assigned joker replacement, and stock recycling.');
