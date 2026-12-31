'use strict';
const assert=require('assert'), rawG=require('./game.js'), E=require('./engine.js');
const G={create:c=>rawG.create({...c,rules:{buying:false,replaceJokers:false,...(c.rules||{})}})};
function advance(game){while(game.view().current!==0&&game.view().phase!=='roundEnd')assert(game.stepBot());}
let g=G.create({seed:Number(process.env.ONZE_TEST_SEED||123),players:3});let v=g.view();assert.strictEqual(v.hand.length,11);assert.strictEqual(v.players.length,3);assert(v.players.every(p=>p.count===11&&!('hand' in p)));assert(!('stock' in v));assert(g.trainingView().players.every(p=>p.hand.length===11));assert.throws(()=>g.act({type:'discard',cardIndex:0}));assert.deepStrictEqual(g.view(),v);
g.act({type:'draw',source:'stock'});v=g.view();assert.equal(v.hand.length,12);assert.equal(v.phase,'play');assert.throws(()=>g.act({type:'draw',source:'stock'}));assert(!('privateCard' in v.history[v.history.length-1]));assert(g.trainingView().history[v.history.length-1].privateCard);g.act({type:'discard',cardIndex:0});assert.equal(g.view().players[0].count,11);assert.equal(g.view().current,1);assert.throws(()=>g.act({type:'draw',source:'stock'}));advance(g);
let rounds=0,steps=0;while(!g.view().gameOver&&steps++<10000){let w=g.view();if(w.phase==='roundEnd'){rounds++;assert.deepStrictEqual(w.roundResult.points,w.roundResult.hands.map(h=>E.score(h,w.rules)));g.act({type:'nextRound'});continue;}if(w.current!==0){g.stepBot();continue;}let l=g.legal();if(w.phase==='draw')g.act({type:'draw',source:l.drawDiscard?'discard':'stock'});else if(l.contracts.length)g.act({type:'down',choice:0});else if(l.layoffs.length)g.act({...l.layoffs[0],type:'layoff'});else g.act({type:'discard',cardIndex:0});}
assert(g.view().gameOver,'complete seven-round game');assert.equal(g.view().round,7);assert.equal(rounds,6);assert(g.view().history.some(h=>h.action==='roundEnd'));console.log('Game tests passed: private views, enforced phases, turn counts, scoring and a complete seven-round game.',steps,'actions');

// Replay a complete seeded simulation and inspect each action's recorded hand counts.
// The observation belongs to the acting player; no stock order or other hands are exposed.
{
 const s=G.create({seed:123,players:3,simulation:true});let actions=0,down=0,laid=0,restricted=0;
 function check(action){
   const before=s.simulationView(), actor=before.current, old=before.players.map(p=>p.count), n=before.history.length;
   s.actCurrent(action);const after=s.simulationView();
   assert.equal(after.history.length,n+1+(after.phase==='roundEnd'&&action.type==='discard'?1:0),'one event per action plus round end');
   const event=after.history[n];
   assert.deepStrictEqual(event.counts,after.players.map(p=>p.count),'event captures hand sizes after action');
   const delta=event.counts[actor]-old[actor];
   if(action.type==='draw')assert.equal(delta,1);
   if(action.type==='discard'||action.type==='layoff')assert.equal(delta,-1);
   if(action.type==='down')assert(delta<=-6,'complete contract removes cards');
   for(let i=0;i<old.length;i++)if(i!==actor)assert.equal(event.counts[i],old[i]);
 }
 while(!s.simulationView().gameOver&&actions++<10000){
   const v=s.simulationView();if(v.phase==='roundEnd'){s.actCurrent({type:'nextRound'});continue;}
   const l=s.legalCurrent();
   if(v.phase==='draw'){check({type:'draw',source:l.drawStock?'stock':'discard'});continue;}
   if(l.contracts.length){
     check({type:'down',choice:0});down++;
     const now=s.simulationView(),legal=s.legalCurrent();
     // An illegal cross-player layoff after going down must be rejected when
     // there is a physically valid extension and the house option forbids it.
     for(let i=0;i<now.hand.length;i++)for(let j=0;j<now.table.length;j++){
       const m=now.table[j];if(m.owner===now.current||now.hand.length<=1)continue;
       const combined=m.cards.concat(now.hand[i]);const ms=E.melds(combined,now.rules);
       const valid=(m.type==='set'?ms.sets:ms.runs).some(x=>x.indices.length===combined.length);
       if(valid){restricted++;assert(!legal.layoffs.some(x=>x.cardIndex===i&&x.meldIndex===j));assert.throws(()=>s.actCurrent({type:'layoff',cardIndex:i,meldIndex:j}));assert.deepStrictEqual(s.simulationView(),now);}
     }
     continue;
   }
   if(l.layoffs.length){const x=l.layoffs[0];const before=s.simulationView(),card=before.hand[x.cardIndex], meld=before.table[x.meldIndex];check({type:'layoff',...x});const after=s.simulationView(),changed=after.table[x.meldIndex];assert.equal(changed.cards.length,meld.cards.length+1);assert.equal(changed.cards[changed.cards.length-1],card);const ms=E.melds(changed.cards,after.rules);assert((changed.type==='set'?ms.sets:ms.runs).some(m=>m.indices.length===changed.cards.length));laid++;continue;}
   assert.throws(()=>s.actCurrent({type:'layoff',cardIndex:-1,meldIndex:-1}));check({type:'discard',cardIndex:l.discards[0]});
 }
 assert(s.simulationView().gameOver);assert(down>0,'simulation goes down');assert(laid>0,'simulation exercises layoffs');
 console.log('Replay checks passed:',actions,'actions,',down,'contracts,',laid,'legal layoffs,',restricted,'forbidden same-turn opponent layoffs encountered.');
}
for(const difficulty of ['beginner','standard','advanced']){const make=()=>G.create({seed:77,players:3,seatOffset:1,difficulty});let a=make(),b=make();for(let i=0;i<4;i++){assert.strictEqual(a.stepBot(),b.stepBot());assert.deepStrictEqual(a.view(),b.view());}assert.equal(a.view().difficulty,difficulty);}
assert.throws(()=>G.create({difficulty:'unknown'}));assert.throws(()=>G.create({rules:{minRun:1}}));console.log('Difficulty and invalid rule settings checks passed.');

// Explicit revised-profile fixtures: physically bounded test states are simulation-only.
{
 const t=rawG.create({seed:8,players:3,simulation:true,rules:{buying:true}});
 t.testLoad({hands:[['2H','3H'],['4C'],['6C']],stock:['7S','8S','9S'],discard:['5S'],phase:'draw'});
 t.actCurrent({type:'draw',source:'stock'});let v=t.simulationView();assert.equal(v.phase,'buy');assert.equal(v.current,1);assert.equal(v.buyActive,0);
 assert.throws(()=>t.actCurrent({type:'draw',source:'stock'}));t.actCurrent({type:'pass'});assert.equal(t.simulationView().current,2);
 t.actCurrent({type:'buy'});v=t.simulationView();assert.equal(v.current,0);assert.equal(v.phase,'play');assert.equal(v.players[2].count,3);assert.equal(v.discard.length,0);assert(!('privateCard' in v.history.at(-1)));assert.equal(t.trainingView().history.at(-1).privateCard,'8S');assert.throws(()=>t.actCurrent({type:'buy'}));
 const later=rawG.create({seed:8,players:3,simulation:true,rules:{buying:true}});later.testLoad({hands:[['2H'],['4C'],['6C']],stock:['7S','8S','9S'],discard:['5S'],phase:'draw'});later.actCurrent({type:'draw',source:'stock'});later.actCurrent({type:'buy'});assert.equal(later.simulationView().phase,'play');assert.equal(later.simulationView().players[1].count,3);
}
{
 const t=rawG.create({seed:8,players:3,simulation:true,rules:{buying:false,replaceJokers:true}});
 const table=[{owner:0,type:'run',cards:['2H','3H','JOKER','5H'],assignment:['2H','3H','4H','5H'],label:'2–5 hearts, joker = 4H'}, {owner:0,type:'set',cards:['8C','8D','8H'],assignment:null,label:'8s'}];
 t.testLoad({hands:[['4H','6H','10C'],['4C'],['6C']],stock:['7S'],discard:['5S'],table,down:[true,false,false],phase:'play'});
 let l=t.legalCurrent();assert(l.replacements.some(x=>x.cardIndex===0&&x.meldIndex===0&&x.jokerIndex===2&&x.destinationIndex===1));assert(!l.replacements.some(x=>x.cardIndex===1));
 assert.throws(()=>t.actCurrent({type:'replaceJoker',cardIndex:1,meldIndex:0,jokerIndex:2,destinationIndex:1,assignment:null}));let pick=l.replacements.find(x=>x.cardIndex===0&&x.destinationIndex===1);t.actCurrent({type:'replaceJoker',...pick});let v=t.simulationView();assert.equal(v.table[0].cards[2],'4H');assert.equal(v.table[1].cards.at(-1),'JOKER');assert(!v.hand.includes('JOKER'));assert.equal(v.hand.length,2);
}
{
 const t=rawG.create({seed:8,players:3,simulation:true,rules:{buying:false,recycleStock:true}});t.testLoad({hands:[['2H'],['4C'],['6C']],stock:[],discard:['2C','3C','4C'],phase:'draw'});assert(t.legalCurrent().drawStock);t.actCurrent({type:'draw',source:'stock'});let v=t.simulationView();assert.equal(v.discard.at(-1),'4C');assert.equal(v.stockCount,1);assert(v.history.some(h=>h.action==='recycleStock'));
}
console.log('Revised rules tests passed: buy priority and penalty, hidden penalty, fixed joker assignment and immediate use, optional recycle.');
// Physical identities above the 32-bit bitwise boundary and beyond the old hand cap.
{
 const h=E.deck(E.defaults).filter(c=>!E.isWild(c,E.defaults)).slice(0,33);
 const m=E.melds(h);assert(m.runs.some(x=>x.indices.includes(32)),'melds include physical index 32');
 const t=rawG.create({simulation:true,rules:{buying:false}});t.testLoad({hands:[h,[],[]],stock:[],discard:[],phase:'play'});assert.equal(t.legalCurrent().analysisUnavailable,false);assert.equal(t.simulationView().hand.length,33);
}
// Legal arrangements remain accessible past the former 200-result truncation.
{
 const h=['2C','2D','2H','2S','3C','3D','3H','3S','4C','4D','4H','4S','JOKER','AH'];
 const t=rawG.create({simulation:true,rules:{buying:false}});t.testLoad({hands:[h,[],[]],stock:[],discard:[],phase:'play'});
 const first=t.legalCurrent(),later=t.legalCurrent({contractOffset:200});assert.equal(first.contracts.length,50);assert(first.contractsHasMore);assert(later.contracts.length>0);assert.notDeepStrictEqual(first.contracts[0],later.contracts[0]);
 t.actCurrent({type:'down',choice:0,contractOffset:200});assert.equal(t.simulationView().table.length,2);
}
console.log('Large-hand and contract pagination tests passed.');
