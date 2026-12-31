/* Onze Trainer: independent physical copies are represented by array positions. */
(function(root,factory){const api=factory(); if(typeof module==='object'&&module.exports)module.exports=api; else root.OnzeEngine=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const CONTRACTS=[['set','set'],['set','run'],['run','run'],['set','set','set'],['set','set','run'],['run','run','set'],['run','run','run']];
const RANKS=['A','2','3','4','5','6','7','8','9','10','J','Q','K'], SUITS=['C','D','H','S'];
const defaults={decks:2,jokersPerDeck:2,minRun:4,minSet:3,aceHigh:false,wildRedAces:true,wildJokers:true,requireNatural:true};
function opts(o){return Object.assign({},defaults,o||{});}
function deck(o){o=opts(o);let a=[];for(let d=0;d<o.decks;d++){for(const s of SUITS)for(const r of RANKS)a.push(r+s);for(let j=0;j<o.jokersPerDeck;j++)a.push('JOKER');}return a;}
function isWild(c,o){return (c==='JOKER'&&o.wildJokers)||((c==='AH'||c==='AD')&&o.wildRedAces);}
function rank(c){return c.slice(0,-1)}
function validate(zones,o){o=opts(o);let errors=[];if(!Number.isInteger(o.decks)||o.decks<1||o.decks>4||!Number.isInteger(o.jokersPerDeck)||o.jokersPerDeck<0||o.jokersPerDeck>4) return {ok:false,errors:['Deck and joker counts must be whole numbers from the supported ranges.'],unseen:[],total:0};let pool=deck(o), counts={};for(const c of pool)counts[c]=(counts[c]||0)+1;for(const [name,cards] of Object.entries(zones||{})){if(!Array.isArray(cards)){errors.push(`${name} must be a card list.`);continue;}for(const c of cards){if(!counts[c])errors.push(`Too many or unknown ${c} in ${name}. Move cards between zones instead of counting them twice.`);else counts[c]--;}}let unseen=[];for(const c of Object.keys(counts))for(let i=0;i<counts[c];i++)unseen.push(c);return {ok:!errors.length,errors,unseen,total:unseen.length};}
// Candidate generation follows rank groups and suit sequences rather than all 2^n subsets.
// Indices, not bitwise masks, identify physical copies; this works beyond 31 cards.
function melds(cards,o){o=opts(o);const sets=[], runMap=new Map(), n=cards.length;
 const wild=[], groups={};for(let i=0;i<n;i++){let c=cards[i];if(isWild(c,o))wild.push(i);else if(c!=='JOKER')(groups[rank(c)]??=[]).push(i);}
 function subsets(ids,visit){function rec(k,a){if(k===ids.length){visit(a.slice());return;}rec(k+1,a);a.push(ids[k]);rec(k+1,a);a.pop();}rec(0,[]);}
 function emitSet(ids){ids.sort((a,b)=>a-b);if(ids.length<o.minSet)return;let cs=ids.map(i=>cards[i]),nat=cs.filter(c=>!isWild(c,o));if(o.requireNatural&&!nat.length)return;let w=cs.length-nat.length;sets.push({type:'set',indices:ids,cards:cs,label:`Set of ${nat.length?rank(nat[0]):'any rank'}s${w?` (${w} wild)`:''}`,mask:n<=30?ids.reduce((a,i)=>a+2**i,0):null});}
 for(const ids of Object.values(groups))subsets(ids,ns=>{if(!ns.length)return;subsets(wild,ws=>emitSet(ns.concat(ws)));});if(!o.requireNatural)subsets(wild,ws=>emitSet(ws));
 const max=o.aceHigh?14:13;
 for(const suit of SUITS)for(let len=o.minRun;len<=13;len++)for(let start=1;start+len-1<=max;start++){
  const slots=Array.from({length:len},(_,j)=>start+j),usedWild=new Set(), chosen=[];
  function walk(k,naturals,lastWild){if(k===len){if(o.requireNatural&&!naturals)return;const ids=chosen.slice().sort((a,b)=>a-b),key=ids.join(',');if(!runMap.has(key))runMap.set(key,ids);return;}
   let v=slots[k],r=v===14?'A':RANKS[v-1];for(let i=0;i<n;i++)if(!isWild(cards[i],o)&&cards[i]===r+suit){chosen.push(i);walk(k+1,naturals+1,lastWild);chosen.pop();}
   // Wild identities are a combination, not permutations of the same physical subset.
   for(const i of wild)if(i>lastWild&&!usedWild.has(i)){usedWild.add(i);chosen.push(i);walk(k+1,naturals,i);chosen.pop();usedWild.delete(i);}
  }walk(0,0,-1);
 }
 const runs=[];for(const ids of runMap.values()){let cs=ids.map(i=>cards[i]),natural=cs.filter(c=>!isWild(c,o)),found=[];for(const suit of SUITS){if(natural.some(c=>c.slice(-1)!==suit))continue;for(let start=1;start+cs.length-1<=max;start++){let seq=Array.from({length:cs.length},(_,i)=>start+i),vals=natural.map(c=>rank(c)==='A'?(start>1&&o.aceHigh?14:1):RANKS.indexOf(rank(c))+1);if(vals.some(v=>!seq.includes(v))||new Set(vals).size!==vals.length)continue;let assignment=seq.filter(v=>!vals.includes(v)).map(v=>v===14?'A':RANKS[v-1]);found.push(`${seq[0]===14?'A':RANKS[seq[0]-1]}–${seq[seq.length-1]===14?'A':RANKS[seq[seq.length-1]-1]} ${suit}${assignment.length?` (wild: ${assignment.join(', ')})`:''}`);}}if(found.length)runs.push({type:'run',indices:ids,cards:cs,label:`Run ${found.join(' / ')}`,mask:n<=30?ids.reduce((a,i)=>a+2**i,0):null});}
 const cmp=(a,b)=>{for(let i=n-1;i>=0;i--){let x=a.indices.includes(i),y=b.indices.includes(i);if(x!==y)return x?1:-1;}return 0;};sets.sort(cmp);runs.sort(cmp);return {sets,runs};}
function* solutionIterator(cards,round,o,requireDiscard=false){if(!Number.isInteger(round)||round<1||round>7)throw Error('Round must be 1–7.');let ms=melds(cards,o),spec=CONTRACTS[round-1],used=new Set();function* walk(k,chosen,prev){if(k===spec.length){if(requireDiscard&&used.size===cards.length)return;yield {melds:chosen.slice(),used:Array.from(used).sort((a,b)=>a-b),unused:cards.map((_,i)=>i).filter(i=>!used.has(i))};return;}let list=spec[k]==='set'?ms.sets:ms.runs;for(let i=0;i<list.length;i++){if(k&&spec[k]===spec[k-1]&&i<=prev)continue;let m=list[i];if(m.indices.some(j=>used.has(j)))continue;for(const j of m.indices)used.add(j);yield* walk(k+1,chosen.concat(m),i);for(const j of m.indices)used.delete(j);}}yield* walk(0,[],-1);}
function solutions(cards,round,o,limit=200){let out=[];for(const s of solutionIterator(cards,round,o)){out.push(s);if(out.length>=limit)break;}return out;}
function probability(outs,total,draws=1){if(!Number.isInteger(outs)||!Number.isInteger(total)||!Number.isInteger(draws)||outs<0||total<0||outs>total||draws<0||draws>total)throw Error('Invalid probability inputs.');let miss=1;for(let i=0;i<draws;i++)miss*=Math.max(0,total-outs-i)/(total-i);return 1-miss;}
function analyze(hand,round,unseen,o){if(!hand.length)return [];let totals={};for(const c of unseen)totals[c]=(totals[c]||0)+1;return hand.map((c,i)=>{let h=hand.slice();h.splice(i,1);let r={discard:c,index:i,outs:[],outCount:0,total:unseen.length,probability:0,readyNow:solutions(h,round,o,1).length>0};for(const [card,count] of Object.entries(totals))if(solutions(h.concat(card),round,o,1).length){r.outs.push({card,count});r.outCount+=count;}r.probability=unseen.length?r.outCount/unseen.length:0;return r;}).sort((a,b)=>b.outCount-a.outCount||a.index-b.index);}

function score(cards,o){o=opts(o);return cards.reduce((sum,c)=>sum+((c==='AH'||c==='AD'||c==='JOKER')?30:rank(c)==='A'?20:['J','Q','K'].includes(rank(c))?10:Number(rank(c))),0);}
return {CONTRACTS,RANKS,SUITS,defaults,deck,validate,melds,solutions,solutionIterator,probability,analyze,score,isWild};
});
