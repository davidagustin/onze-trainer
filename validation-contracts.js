'use strict';
const assert=require('assert'), old=require('./validation-reference/engine.js'), now=require('./engine.js');
function norm(s){return s.map(x=>x.melds.map(m=>m.type+':'+m.indices.join(',')).sort().join('|')).sort();}
function cmp(h,r,o){const a=norm(old.solutions(h,r,o,Infinity)), b=norm([...now.solutionIterator(h,r,o)]);assert.deepStrictEqual(b,a,JSON.stringify({h,r,o}));}
let cases=0;
const fixtures=[['2C','2D','2H','5C','5D','5S','9H'],['2C','2D','JOKER','3S','4S','5S','6S','9C'],['2H','3H','4H','5H','9C','10C','JC','QC','KD'],['2H','2D','2S','3H','3D','3S','4H','4D','4S','KC'],['2C','3C','4C','5C','7C','8C','9C','10C','JOKER','KC']];
for(const h of fixtures)for(let r=1;r<=7;r++)for(const aceHigh of [false,true]){cmp(h,r,{...old.defaults,aceHigh});cases++;}
console.log(`Contract differential passed: ${cases} reference comparisons across seven rounds and ace options.`);
