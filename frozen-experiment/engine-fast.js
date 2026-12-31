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
function melds(cards,o){
 o=opts(o);const n=cards.length;if(n>20)throw Error('At most 20 cards can be analyzed at once.');
 let sets=[],runs=[];const total=1<<n,size=new Uint8Array(total),nat=new Uint8Array(total),sameRank=new Int8Array(total),sameSuit=new Int8Array(total),ranks=new Uint16Array(total),repeat=new Uint8Array(total),bad=new Uint8Array(total);sameRank[0]=-1;sameSuit[0]=-1;
 const info=cards.map(c=>({wild:isWild(c,o),bad:c==='JOKER'&&!isWild(c,o),rank:RANKS.indexOf(rank(c)),suit:SUITS.indexOf(c.slice(-1))}));
 for(let mask=1;mask<total;mask++){
  let bit=mask&-mask,i=31-Math.clz32(bit),prev=mask^bit,c=info[i];size[mask]=size[prev]+1;nat[mask]=nat[prev]+(!c.wild);sameRank[mask]=sameRank[prev];sameSuit[mask]=sameSuit[prev];ranks[mask]=ranks[prev];repeat[mask]=repeat[prev];bad[mask]=bad[prev]||c.bad;
  if(!c.wild&&!c.bad){if(!nat[prev]){sameRank[mask]=c.rank;sameSuit[mask]=c.suit;}else{if(sameRank[prev]!==c.rank)sameRank[mask]=-2;if(sameSuit[prev]!==c.suit)sameSuit[mask]=-2;}let rb=1<<c.rank;if(ranks[prev]&rb)repeat[mask]=1;ranks[mask]|=rb;}
  if((o.requireNatural&&!nat[mask])||bad[mask])continue;
  let setok=size[mask]>=o.minSet&&sameRank[mask]!==-2;
  let runok=size[mask]>=o.minRun&&size[mask]<=13&&sameSuit[mask]!==-2&&!repeat[mask];
  if(!setok&&!runok)continue;
  let indices=[];for(let j=0;j<n;j++)if(mask&(1<<j))indices.push(j);let cs=indices.map(j=>cards[j]),natural=cs.filter(c=>!isWild(c,o)),wild=cs.length-natural.length;
  if(setok){let target=natural.length?rank(natural[0]):'any rank';sets.push({type:'set',indices,cards:cs,label:`Set of ${target}s${wild?` (${wild} wild)`:''}`,mask});}
  if(runok){let found=[];for(const suit of SUITS){if(natural.some(c=>c.slice(-1)!==suit))continue;for(let start=1;start+cs.length-1<=(o.aceHigh?14:13);start++){let seq=Array.from({length:cs.length},(_,i)=>start+i),vals=natural.map(c=>rank(c)==='A'?(start>1&&o.aceHigh?14:1):RANKS.indexOf(rank(c))+1);if(vals.some(v=>!seq.includes(v))||new Set(vals).size!==vals.length)continue;let assignment=seq.filter(v=>!vals.includes(v)).map(v=>v===14?'A':RANKS[v-1]);found.push(`${seq[0]===14?'A':RANKS[seq[0]-1]}–${seq[seq.length-1]===14?'A':RANKS[seq[seq.length-1]-1]} ${suit}${assignment.length?` (wild: ${assignment.join(', ')})`:''}`);}}if(found.length)runs.push({type:'run',indices,cards:cs,label:`Run ${found.join(' / ')}`,mask});}
 }
 return {sets,runs};
}
function solutions(cards,round,o,limit=200){if(!Number.isInteger(round)||round<1||round>7)throw Error('Round must be 1–7.');let ms=melds(cards,o), spec=CONTRACTS[round-1], result=[];function walk(k,used,chosen,prev){if(result.length>=limit)return;if(k===spec.length){result.push({melds:chosen.slice(),used:cards.map((_,i)=>i).filter(i=>used&(2**i)),unused:cards.map((_,i)=>i).filter(i=>!(used&(2**i)))});return;}let candidates=spec[k]==='set'?ms.sets:ms.runs;for(let i=0;i<candidates.length;i++){if(k&&spec[k]===spec[k-1]&&i<=prev)continue;let m=candidates[i];if(!(used&m.mask))walk(k+1,used|m.mask,chosen.concat(m),i);if(result.length>=limit)return;}}walk(0,0,[],-1);return result;}
function probability(outs,total,draws=1){if(!Number.isInteger(outs)||!Number.isInteger(total)||!Number.isInteger(draws)||outs<0||total<0||outs>total||draws<0||draws>total)throw Error('Invalid probability inputs.');let miss=1;for(let i=0;i<draws;i++)miss*=Math.max(0,total-outs-i)/(total-i);return 1-miss;}
function analyze(hand,round,unseen,o){if(hand.length<1)return [];if(!Number.isInteger(round)||round<1||round>7)throw Error('Round must be 1–7.');let totals={};for(const c of unseen)totals[c]=(totals[c]||0)+1;let result=hand.map((c,i)=>({discard:c,index:i,outs:[],outCount:0,total:unseen.length,probability:0,readyNow:false}));const spec=CONTRACTS[round-1];function possible(ms,banned){function walk(k,used,prev){if(k===spec.length)return true;let list=spec[k]==='set'?ms.sets:ms.runs;for(let i=0;i<list.length;i++){if(k&&spec[k]===spec[k-1]&&i<=prev)continue;let mask=list[i].mask;if(!(mask&(used|banned))&&walk(k+1,used|mask,i))return true;}return false;}return walk(0,0,-1);}let base=melds(hand,o);for(let i=0;i<hand.length;i++)result[i].readyNow=possible(base,2**i);for(const [c,count] of Object.entries(totals)){let ms=melds(hand.concat(c),o);for(let i=0;i<hand.length;i++)if(possible(ms,2**i)){result[i].outs.push({card:c,count});result[i].outCount+=count;}}for(const r of result)r.probability=unseen.length?r.outCount/unseen.length:0;return result.sort((a,b)=>b.outCount-a.outCount||a.index-b.index);}

function score(cards,o){o=opts(o);return cards.reduce((sum,c)=>sum+((c==='AH'||c==='AD'||c==='JOKER')?30:rank(c)==='A'?20:['J','Q','K'].includes(rank(c))?10:Number(rank(c))),0);}
return {CONTRACTS,RANKS,SUITS,defaults,deck,validate,melds,solutions,probability,analyze,score,isWild};
});
