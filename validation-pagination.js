'use strict';
const assert=require('assert'),E=require('./engine.js'),G=require('./game.js');
const hand=['2C','2D','2H','2S','2C','2D','3C','3D','3H','3S','3C','3D','KC'];
const rules={...E.defaults,buying:false,replaceJokers:true};
const g=G.create({players:3,seed:9,simulation:true,rules});g.testLoad({hands:[hand,['6H'],['8C']],phase:'play',stock:['4C'],discard:['9S']});
function sig(s){return s.melds.map(m=>m.type+':'+m.indices.join(',')).sort().join('|');}
const expected=[...E.solutionIterator(hand,1,rules,true)].map(sig).sort();
let results=[],offset=0,lastMore=true;while(lastMore){let l=g.legalCurrent({contractOffset:offset});results.push(...l.contracts.map(sig));lastMore=l.contractsHasMore;offset+=50;assert(offset<10000);}
assert(results.length>200);assert.deepStrictEqual(results.sort(),expected);assert.equal(new Set(results).size,results.length);
const target=g.legalCurrent({contractOffset:200});assert(target.contracts.length>0);const chosen=target.contracts[0];g.actCurrent({type:'down',choice:0,contractOffset:200});assert.equal(g.simulationView().hand.length,chosen.unused.length);
console.log(`Contract pagination passed: ${results.length} complete, unique arrangements over ${offset/50} pages; action from page five accepted.`);
// Round two: two wild identities in a run must expose both fixed assignments.
const h=['9C','9D','9H','2H','5H','JOKER','AD','KC'];
const q=G.create({players:3,seed:4,simulation:true,rules});
q.testLoad({hands:[['KC'],['6H'],['8C']],phase:'play',down:[true,false,false],stock:['4C'],discard:['3S']});q.actCurrent({type:'discard',cardIndex:0});q.actCurrent({type:'nextRound'});
q.testLoad({hands:[h,['6H'],['8C']],phase:'play',stock:['4C'],discard:['3S']});
const all=[];let off=0,more=true;while(more){const l=q.legalCurrent({contractOffset:off});all.push(...l.contracts);more=l.contractsHasMore;off+=50;}
const matching=all.flatMap(s=>s.melds.filter(m=>m.type==='run'&&m.indices.join(',')==='3,4,5,6'));
const assignments=new Set(matching.map(m=>m.assignment.join(',')));
assert(assignments.has('2H,5H,3H,4H'));assert(assignments.has('2H,5H,4H,3H'));
console.log('Both physical wild assignments exposed on contract pages.');
