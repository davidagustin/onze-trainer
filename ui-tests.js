/* Deterministic controller-level smoke test; not a visual browser audit. */
'use strict';
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
class Element {
  constructor(tag='div') { this.tag=tag; this.children=[]; this.events={}; this.value=''; this.checked=false; this.hidden=false; this.textContent=''; this.attributes={}; this.className=''; }
  append(...items) { this.children.push(...items); }
  replaceChildren(...items) { this.children=[...items]; }
  setAttribute(key,value) { this.attributes[key]=value; }
  addEventListener(key,callback) { this.events[key]=callback; }
  focus() { this.focused=true; }
  click() { if(this.events.click) this.events.click({}); }
}
const nodes={};
const get=id=>nodes[id]||(nodes[id]=new Element());
Object.entries({'game-players':'3','game-difficulty':'standard','deck-count':'2','joker-count':'2','min-set':'3','min-run':'4'}).forEach(([id,value])=>get(id).value=value);
['red-ace-wild','joker-wild','require-natural','game-explain'].forEach(id=>get(id).checked=true);
const Game=require('./game.js');
const sandbox={document:{getElementById:get,createElement:tag=>new Element(tag)},window:{OnzeEngine:require('./engine.js'),OnzeGame:{create:config=>Game.create({...config,seed:123})},OnzeCoach:require('./coach.js')},setTimeout:()=>0,console};
vm.runInNewContext(fs.readFileSync(require.resolve('./game-ui.js'),'utf8'),sandbox);
get('game-start').click();
assert.match(get('game-status').textContent,/Your turn: draw/);
assert.strictEqual(get('game-table').hidden,false);
const text=node=>node.textContent+' '+node.children.map(text).join(' ');
assert(!text(get('game-players-view')).includes('TRAINING REVEAL'));
get('game-reveal').checked=true; get('game-reveal').events.change();
assert(text(get('game-players-view')).includes('TRAINING REVEAL'));
get('game-reveal').checked=false; get('game-reveal').events.change();
assert(!text(get('game-players-view')).includes('TRAINING REVEAL'));
function find(node,label) { if(node.textContent===label&&node.tag==='button') return node; for(const child of node.children) {const result=find(child,label); if(result)return result;} return null; }
const draw=find(get('game-actions'),'Draw from stock');
assert(draw,'stock draw is offered');
assert(find(get('game-quick'),'Draw stock'),'compact draw is offered');
find(get('game-quick'),'Draw stock').click();
assert.match(get('game-status').textContent,/optionally go down/);
assert(find(get('game-actions'),'Discard selected card'),'discard is offered after drawing');
assert(get('game-status').focused,'current-turn status receives focus');
assert(find(get('game-quick'),'Discard'),'compact discard is offered');
console.log('UI controller smoke test passed: start, hidden default, reveal on/off, draw, discard control and status focus.');
// Exercise the buy-window controls and verify their settings are passed to a new game.
const buyNodes={};
const getBuy=id=>buyNodes[id]||(buyNodes[id]=new Element());
Object.entries({'game-players':'3','game-difficulty':'standard','deck-count':'2','joker-count':'2','min-set':'3','min-run':'4'}).forEach(([id,value])=>getBuy(id).value=value);
['red-ace-wild','joker-wild','require-natural','game-buying','game-replace-jokers'].forEach(id=>getBuy(id).checked=true);
let received, acted;
const buyView={round:1,phase:'buy',current:0,buyActive:1,hand:['2C'],players:[{name:'You',count:1,down:false,score:0},{name:'Computer 1',count:12,down:false,score:0},{name:'Computer 2',count:11,down:false,score:0}],stockCount:70,discard:['3C'],table:[],history:[],gameOver:false,difficulty:'standard'};
const buyGame={view:()=>buyView,trainingView:()=>buyView,legal:()=>({buy:true,pass:true,contracts:[],layoffs:[],replacements:[],discards:[]}),act:a=>{acted=a;},stepBot:()=>false};
const buySandbox={document:{getElementById:getBuy,createElement:tag=>new Element(tag)},window:{OnzeEngine:require('./engine.js'),OnzeGame:{create:config=>{received=config;return buyGame;}},OnzeCoach:require('./coach.js')},setTimeout:()=>0,console};
vm.runInNewContext(fs.readFileSync(require.resolve('./game-ui.js'),'utf8'),buySandbox);
getBuy('game-start').click();
assert.strictEqual(received.rules.buying,true);assert.strictEqual(received.rules.replaceJokers,true);assert.strictEqual(received.rules.recycleStock,false);
assert.match(getBuy('game-status').textContent,/opportunity to buy/);
assert(find(getBuy('game-quick'),'Buy'));assert(find(getBuy('game-quick'),'Pass'));
const buyButton=find(getBuy('game-actions'),'Buy discard + penalty card');assert(buyButton);assert(find(getBuy('game-actions'),'Pass'));
buyButton.click();assert.strictEqual(acted.type,'buy');
// An empty discard remains labeled accessibly and gets the compact text style.
buyView.discard=[];buyView.phase='play';buyGame.legal=()=>({buy:false,pass:false,contracts:[],layoffs:[],replacements:[],discards:[0]});getBuy('game-reveal').events.change();
function findText(node,label){if(node.textContent===label)return node;for(const child of node.children){const found=findText(child,label);if(found)return found;}return null;}
const emptyDiscard=findText(getBuy('game-public'),'Empty');assert(emptyDiscard);assert.match(emptyDiscard.className,/\bempty\b/);assert.strictEqual(emptyDiscard.attributes['aria-label'],'Discard pile empty');
buyView.phase='buy';buyView.discard=['3C'];buyGame.legal=()=>({analysisUnavailable:true,buy:true,pass:true,contracts:[],layoffs:[],replacements:[],discards:[]});getBuy('game-reveal').events.change();assert.match(text(getBuy('game-actions')),/Some legal contracts/);
console.log('Revised UI smoke test passed: rule settings, buy/pass controls and analysis limit warning.');
// Paging accesses later contract choices without changing the game state.
const pageNodes={};const getPage=id=>pageNodes[id]||(pageNodes[id]=new Element());
Object.entries({'game-players':'3','game-difficulty':'standard','deck-count':'2','joker-count':'2','min-set':'3','min-run':'4'}).forEach(([id,value])=>getPage(id).value=value);
const pageView={round:1,phase:'play',current:0,hand:['2C','2D','2H','3C'],players:[{name:'You',count:4,down:false,score:0},{name:'Computer 1',count:11,down:false,score:0},{name:'Computer 2',count:11,down:false,score:0}],stockCount:70,discard:['3D'],table:[],history:[],gameOver:false,difficulty:'standard'};
let requestedOffsets=[],pageAction;
const arrangement={melds:[{label:'set of 2',cards:['2C','2D','2H']}],unused:[3]};
const pageGame={view:()=>pageView,trainingView:()=>pageView,legal:({contractOffset=0}={})=>{requestedOffsets.push(contractOffset);return {contracts:[arrangement],contractsHasMore:contractOffset===0,layoffs:[],replacements:[],discards:[3]};},act:a=>{pageAction=a;},stepBot:()=>false};
const pageSandbox={document:{getElementById:getPage,createElement:tag=>new Element(tag),querySelector:()=>null},window:{OnzeEngine:require('./engine.js'),OnzeGame:{create:()=>pageGame},OnzeCoach:require('./coach.js')},setTimeout:()=>0,console};
vm.runInNewContext(fs.readFileSync(require.resolve('./game-ui.js'),'utf8'),pageSandbox);
getPage('game-start').click();assert(find(getPage('game-actions'),'More arrangements →'));
find(getPage('game-actions'),'More arrangements →').click();assert.strictEqual(requestedOffsets.at(-1),50);assert(find(getPage('game-actions'),'← Previous arrangements'));
find(getPage('game-actions'),'Lay down selected contract').click();assert.strictEqual(pageAction.type,'down');assert.strictEqual(pageAction.contractOffset,50);
console.log('Contract pagination smoke test passed: next page, previous control, and offset-bound action.');
