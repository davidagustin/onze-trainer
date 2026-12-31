'use strict';
const assert=require('assert'),G=require('./game.js'),R=require('./rollout.js');
const g=G.create({seed:123,players:3,simulation:true,rules:{buying:false}});g.actCurrent({type:'draw',source:'stock'});
const publicView=g.view(),known=[[],[],[]],a=R.assess(publicView,known,{samples:8,seed:33});
assert.strictEqual(a.rows.length,publicView.hand.length);assert.deepStrictEqual(a,R.assess(publicView,known,{samples:8,seed:33}));
const polluted=JSON.parse(JSON.stringify(publicView));polluted.players[1].hand=['JOKER','JOKER'];polluted.stock=['JOKER'];
assert.deepStrictEqual(a,R.assess(polluted,known,{samples:8,seed:33}),'actual hidden cards must not affect results');
for(const r of a.rows){assert(r.interval95[0]<=r.probability&&r.probability<=r.interval95[1]);assert(r.successes>=0&&r.successes<=8);}
assert.throws(()=>R.assess({...publicView,phase:'draw'},known,{samples:1}));
assert.throws(()=>R.assess(publicView,[[],['JOKER','JOKER','JOKER','JOKER','JOKER'],[]],{samples:1}));
assert.throws(()=>R.assess({...publicView,stockCount:publicView.stockCount+1},known,{samples:1}));
const bought=G.create({seed:123,players:3,simulation:true});bought.actCurrent({type:'draw',source:'stock'});while(bought.simulationView().phase==='buy')bought.actCurrent({type:'pass'});const b=R.assess(bought.view(),known,{samples:2,seed:9});assert.equal(b.rows.length,bought.view().hand.length,'enabled buying remains supported with explicit pass policy');
console.log('Rollout tests passed: reproducible sampling, hidden-state exclusion, confidence intervals, supported phase and impossible public counts.');
