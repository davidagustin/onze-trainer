/* Local, optional practice tracker. No analytics or network requests. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.OnzeProgress=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const objectives=[
 {id:'contracts',title:'Recognize contracts',items:[
  {id:'c1',question:'Which contract is required in round 5?',choices:['Two sets and one run','Two runs and one set','Three runs'],answer:0,explain:'Round 5 requires two sets and one run. Round 6 requires two runs and a set.'},
  {id:'c2',question:'Which contract is required in round 7?',choices:['Three sets','Three runs','Two sets'],answer:1,explain:'Round 7 requires three runs; Game Night Kit deals 13 cards in that round.'},
  {id:'c3',question:'What is the round 1 contract?',choices:['Two sets','Two runs','One set and one run'],answer:0,explain:'Round 1 requires two sets.'},
  {id:'c4',question:'What is the round 3 contract?',choices:['Three sets','Two runs','One set and one run'],answer:1,explain:'Round 3 requires two runs.'}]},
 {id:'melds',title:'Build legal melds',items:[
  {id:'m1',question:'Can the same physical card count in two required melds?',choices:['Yes, if both need it','No, each physical card is used once','Only if it is a joker'],answer:1,explain:'One physical card can belong to only one meld, even when another deck has an identical face.'},
  {id:'m2',question:'In the default trainer profile, which cards are wild?',choices:['Black aces only','Red aces and jokers','All aces'],answer:1,explain:'The provisional default makes red aces and jokers wild; black aces are low. Your house options may differ.'},
  {id:'m3',question:'Which four cards form a natural run in the provisional profile?',choices:['4♥ 5♥ 6♥ 7♥','4♥ 5♥ 6♣ 7♥','4♥ 5♥ 7♥ 8♥'],answer:0,explain:'A run requires consecutive ranks of the same suit; the first choice is a four-card hearts run.'}]},
 {id:'count',title:'Count the unseen',items:[
  {id:'u1',question:'Two decks contain eight nines. You know three physical nines. How many are unseen?',choices:['Five','Three','Eight'],answer:0,explain:'Eight total minus three known is five unseen. Those five are not necessarily all in the stock.'},
  {id:'u2',question:'A known discard moves into your hand. How many known copies should it count as?',choices:['Two: once in each zone','One: only in its current zone','Zero: it was discarded'],answer:1,explain:'Move the same physical card between zones; subtract it once from the full shoe.'},
  {id:'u3',question:'Three decks contain twelve nines. Five are known. How many nines are unseen?',choices:['Seven','Eight','Five'],answer:0,explain:'Three decks have 12 nines; 12 minus 5 known equals 7 unseen.'},
  {id:'u4',question:'With two decks and two jokers per deck, red aces and jokers wild, how many wild cards are in the complete shoe?',choices:['Four','Six','Eight'],answer:2,explain:'There are four red aces and four jokers, for eight wild cards.'}]},
 {id:'turns',title:'Follow turns and score',items:[
  {id:'t1',question:'A player rejects a face-up discard and draws stock. If buying is enabled, who has priority?',choices:['The player whose turn is soonest','The player farthest away','The active player again'],answer:0,explain:'Under Game Night Kit, players whose turn is coming soonest have priority; a purchase also requires a penalty draw.'},
  {id:'t2',question:'Under the provisional scoring profile, how many points is a red ace left in hand?',choices:['10','20','30'],answer:2,explain:'Red aces and jokers score 30 points, black aces 20, and face cards 10.'},
  {id:'t3',question:'Your turn is in the draw phase. Which action comes first under this trainer’s turn flow?',choices:['Discard a card','Draw from stock or take the top discard','Play a card on a meld'],answer:1,explain:'The active player draws once before melding, laying off, or discarding.'}]}
];
const all=objectives.flatMap(o=>o.items.map(i=>({...i,objective:o.id})));
const blank=()=>({attempts:[],review:[]});
const dayOf=date=>date.toISOString().slice(0,10);
const nextDay=date=>dayOf(new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate()+1)));
function selectSeeded(items,n,seed=12345){const cycle=Math.floor(n/items.length);let v=(seed^Math.imul(cycle+1,2654435761))>>>0,order=items.slice();for(let i=order.length-1;i>0;i--){v=(Math.imul(v,1664525)+1013904223)>>>0;const j=v%(i+1);[order[i],order[j]]=[order[j],order[i]];}return order[n%items.length];}
function normalize(data){return data&&Array.isArray(data.attempts)&&Array.isArray(data.review)?{attempts:data.attempts.filter(a=>a&&all.some(q=>q.id===a.id)&&typeof a.ok==='boolean'&&/^\d{4}-\d\d-\d\d$/.test(a.day)).slice(-500),review:data.review.filter(r=>r&&all.some(q=>q.id===r.id)&&/^\d{4}-\d\d-\d\d$/.test(r.due)).filter((r,i,a)=>a.findIndex(x=>x.id===r.id)===i)}:blank();}
function record(state,id,answer,date=new Date(),reviewMode=false){const q=all.find(x=>x.id===id);if(!q||!Number.isInteger(answer)||answer<0||answer>=q.choices.length)throw Error('Choose an answer.');let next=normalize(state),ok=answer===q.answer,existing=next.review.find(x=>x.id===id);if(!reviewMode&&!existing)next.attempts.push({id,ok,day:dayOf(date)});if(reviewMode&&existing&&existing.due<=dayOf(date)){next.review=next.review.filter(x=>x.id!==id);if(!ok)next.review.push({id,due:nextDay(date)});}else if(!ok&&!existing)next.review.push({id,due:nextDay(date)});return {state:next,ok,explain:q.explain};}
function status(state,id){const obj=objectives.find(x=>x.id===id);if(!obj&&id!=='mixed')throw Error('Unknown objective');const s=normalize(state),matches=q=>id==='mixed'||obj.items.some(x=>x.id===q.id);const rows=s.attempts.filter(x=>matches(x));const last=rows.slice(-3);const done=last.length===3&&last.every(x=>x.ok)&&new Set(last.map(x=>x.day)).size>=2&&new Set(last.map(x=>x.id)).size>=2&&!s.review.some(matches);return {attempts:rows.length,correct:rows.filter(x=>x.ok).length,review:s.review.filter(matches).length,targetMet:done};}

function nextQuestion(state,objective,reviewOnly=false,date=new Date(),seed=12345){const s=normalize(state),o=objectives.find(x=>x.id===objective),pool=objective==='mixed'?all:all.filter(q=>o&&q.objective===o.id);if(!pool.length)return null;if(reviewOnly){const r=s.review.find(r=>r.due<=dayOf(date)&&pool.some(q=>q.id===r.id));return r?pool.find(q=>q.id===r.id):null;}const eligible=pool.filter(q=>!s.review.some(r=>r.id===q.id));if(!eligible.length)return null;return selectSeeded(eligible,s.attempts.length,seed);}

return {objectives,all,blank,normalize,record,status,nextQuestion};
});
