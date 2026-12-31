'use strict';
/* Independent brute-force subset reference compared to production generation. */
const assert=require('assert');
const reference=require('./validation-reference/engine.js');
const current=require('./engine.js');
let seed=0x34ad7821;
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
function normalized(m){return Object.fromEntries(['sets','runs'].map(k=>[k,m[k].map(x=>x.indices.slice().sort((a,b)=>a-b).join(',')).sort()]));}
function check(hand,opts){const a=normalized(reference.melds(hand,opts)),b=normalized(current.melds(hand,opts));assert.deepStrictEqual(b,a,JSON.stringify({hand,opts}));}
let n=0;
for(let i=0;i<80;i++){
 const opts={...reference.defaults,aceHigh:!!(i&1),requireNatural:!!(i&2),wildRedAces:!!(i&4),wildJokers:true};
 let deck=reference.deck(opts); for(let j=deck.length-1;j>0;j--){const k=Math.floor(rnd()*(j+1));[deck[j],deck[k]]=[deck[k],deck[j]];}
 check(deck.slice(0,8+i%5),opts);n++;
}
// Explicit duplicate physical faces and alternative wild/run assignments.
for(const h of [['2H','2H','3H','4H','5H','JOKER','AH','5C','5S'],['AC','2C','3C','4C','10C','JC','QC','KC','JOKER'],['7C','7C','7D','7H','7S','JOKER','AD','AH'],['2S','3S','5S','6S','JOKER','JOKER','AD']]){
 for(const aceHigh of [false,true]){check(h,{...reference.defaults,aceHigh});n++;}
}
// Reference has its artificial 20-card guard removed, but otherwise remains the original subset scanner.
const h21=['2C','4C','6C','8C','10C','QC','AC','3D','5D','7D','9D','JD','KD','2H','4H','6H','8H','10H','QH','3S','5S'];
check(h21,{...reference.defaults});n++;
console.log(`Independent exhaustive physical-meld differential passed: ${n} hands, including 21 cards, duplicate faces, wilds and ace variants.`);
