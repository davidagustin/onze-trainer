/* Small out-of-sample position benchmark, not a complete-game tournament. */
'use strict';
const G=require('./game.js'),R=require('./rollout.js');
let positions=0,rolloutSuccess=0,baselineSuccess=0,trials=0,skipped=0;
for(let seed=100;seed<130;seed++){
 const g=G.create({seed,players:3,simulation:true,rules:{buying:false}});g.actCurrent({type:'draw',source:'stock'});const v=g.view(),l=g.legalCurrent();
 if(l.contracts.length||l.layoffs.length||l.replacements.length){skipped++;continue;}
 const known=[[],[],[]],selected=R.assess(v,known,{samples:12,seed:10000+seed}),heldout=R.assess(v,known,{samples:24,seed:90000+seed});
 const chosen=heldout.rows.find(x=>x.index===selected.rows[0].index),base=heldout.rows.find(x=>x.index===selected.baselineIndex);
 positions++;rolloutSuccess+=chosen.successes;baselineSuccess+=base.successes;trials+=24;
}
console.log(JSON.stringify({positions,skipped,heldOutDealsPerPosition:24,selectionDealsPerPosition:12,totalHeldOutTrials:trials,rolloutSuccess,baselineSuccess,rolloutRate:rolloutSuccess/trials,baselineRate:baselineSuccess/trials,profile:'Round 1, three players, default provisional rules except buying off; unseen uniformly allocated; one orbit; fixed heuristic opponents; held-out seeds independent from selection; common random deals across discards.',warning:'Position-level samples are clustered; rates are descriptive, not independent-game confidence intervals or proof of superior win rate.'},null,2));
