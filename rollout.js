/* Player-information-only, one-orbit rollout. No actual game object is accepted. */
(function(root,factory){const E=typeof module==='object'&&module.exports?require('./engine.js'):root.OnzeEngine;const G=typeof module==='object'&&module.exports?require('./game.js'):root.OnzeGame;const C=typeof module==='object'&&module.exports?require('./coach.js'):root.OnzeCoach;const api=factory(E,G,C);if(typeof module==='object'&&module.exports)module.exports=api;else root.OnzeRollout=api;})(typeof globalThis!=='undefined'?globalThis:this,function(E,G,C){
'use strict';
function rng(seed){let s=seed>>>0;return()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);}
function shuffled(xs,random){const a=xs.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function scoreCard(c,hand,rules){if(E.isWild(c,rules))return 100;let v=-0.05*E.score([c],rules),rank=c.slice(0,-1),suit=c.slice(-1),n=E.RANKS.indexOf(rank);for(const x of hand){if(x===c)continue;if(x.slice(0,-1)===rank)v+=2;if(x.slice(-1)===suit&&Math.abs(E.RANKS.indexOf(x.slice(0,-1))-n)<=2)v+=5;}return v;}
function policy(v,l){if(v.phase==='buy')return {type:'pass'};if(v.phase==='draw'){const top=v.discard[v.discard.length-1];return {type:'draw',source:l.drawDiscard&&top&&scoreCard(top,v.hand,v.rules)>2?'discard':l.drawStock?'stock':'discard'};}if(l.contracts.length)return {type:'down',choice:0};if(l.replacements.length)return {type:'replaceJoker',...l.replacements[0]};if(l.layoffs.length)return {type:'layoff',...l.layoffs[0]};let best=l.discards[0];for(const i of l.discards)if(scoreCard(v.hand[i],v.hand,v.rules)<scoreCard(v.hand[best],v.hand,v.rules))best=i;return {type:'discard',cardIndex:best};}
/** publicView must be the normal view, not trainingView; known is public pickups per seat.
 * Estimates probability of a legal down on the next own draw before the round ends.
 *  Opponents follow a simple visible-card heuristic; all buys are passed. */
function assess(publicView,known,settings={}){
 const v=publicView, samples=settings.samples===undefined?8:settings.samples, seed=settings.seed===undefined?1:settings.seed;
 if(!v||v.current!==0||v.phase!=='play'||v.players[0].down)throw Error('Rollouts support your post-draw, pre-down discard decision only.');
 if(!Number.isInteger(samples)||samples<1||samples>30||!Number.isInteger(seed))throw Error('Invalid sample count or seed.');
 if(v.hand.length<1||v.hand.length>14)throw Error('Rollouts support hands of 1–14 cards.');
 if(!Array.isArray(known)||known.length!==v.players.length||known[0].length)throw Error('Public pickup information is invalid.');
 const check=E.validate({hand:v.hand,discards:v.discard,exposed:v.table.flatMap(m=>m.cards),knownOpponents:known.flat()},v.rules);if(!check.ok)throw Error(check.errors.join(' '));
 const needed=v.players.reduce((n,p,i)=>n+(i?p.count-known[i].length:0),0);if(needed<0||known.some((a,i)=>i&&a.length>v.players[i].count)||check.unseen.length!==needed+v.stockCount)throw Error('Public card counts cannot reconstruct this position.');
 const random=rng(seed),deals=[];for(let k=0;k<samples;k++){const deck=shuffled(check.unseen,random),hands=[v.hand.slice()];for(let i=1;i<v.players.length;i++)hands.push(known[i].concat(deck.splice(0,v.players[i].count-known[i].length)));deals.push({hands,stock:deck});}
 const rows=[];for(let idx=0;idx<v.hand.length;idx++){let successes=0,roundEnded=0;for(let k=0;k<samples;k++){
  const d=deals[k],g=G.create({players:v.players.length,rules:v.rules,seed:seed+k+1,simulation:true});g.testLoad({round:v.round,hands:d.hands,stock:d.stock,discard:v.discard,table:v.table,down:v.players.map(p=>p.down),phase:'play',current:0});const initial=g.legalCurrent();
  if(initial.contracts.length||initial.layoffs.length||initial.replacements.length||!initial.discards.includes(idx))throw Error('This model only compares discard when no contract, layoff or joker replacement is available.');
  g.actCurrent({type:'discard',cardIndex:idx});let done=false;
  for(let step=0;step<300;step++){const q=g.simulationView();if(q.phase==='roundEnd'||q.gameOver){roundEnded++;done=true;break;}const l=g.legalCurrent();if(q.current===0&&q.phase==='play'){if(l.contracts.length)successes++;done=true;break;}g.actCurrent(policy(q,l));}
  if(!done)throw Error('Rollout exceeded its bounded action limit; no estimate was returned.');
 }rows.push({index:idx,discard:v.hand[idx],successes,roundEnded,samples,probability:successes/samples,interval95:C.interval(successes,samples)});}
 rows.sort((a,b)=>b.probability-a.probability||a.index-b.index);return {rows,baselineIndex:C.intermediateDiscard(v.hand,v.rules),samples,seed};
}
return {assess};
});
