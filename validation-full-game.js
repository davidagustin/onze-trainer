'use strict';
const assert=require('assert'),A=require('./validation-reference/game.js'), B=require('./game.js');
const cfg={seed:98431,players:3,simulation:true,rules:{decks:1,jokersPerDeck:0,buying:false,replaceJokers:false,recycleStock:false}},a=A.create(cfg),b=B.create(cfg);
function clean(v){return JSON.parse(JSON.stringify(v,(k,x)=>k==='label'?undefined:x));}
let actions=0;
while(actions++<3000){const v=a.simulationView(),w=b.simulationView();assert.deepStrictEqual(clean(w),clean(v));if(v.gameOver){assert.equal(v.history.filter(h=>h.action==='roundEnd').length,7);console.log(`Full seven-round state-transition differential passed: ${actions} actions, seed ${cfg.seed}, stock-draw/discard policy.`);process.exit(0);}
let move;if(v.phase==='roundEnd')move={type:'nextRound'};else if(v.phase==='draw')move={type:'draw',source:'stock'};else move={type:'discard',cardIndex:0};
a.actCurrent(move);b.actCurrent(move);
}
throw Error('Incomplete game');
