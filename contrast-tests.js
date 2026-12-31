'use strict';
// Static CSS/markup regression. This does not replace a rendered-browser audit.
const assert = require('assert');
const fs = require('fs');
const css = fs.readFileSync('style.css', 'utf8');
const ui = fs.readFileSync('game-ui.js', 'utf8');
const html = fs.readFileSync('index.html', 'utf8');
function block(selector) {
  const at = css.lastIndexOf(selector + '{');
  assert(at >= 0, `Missing CSS selector: ${selector}`);
  return css.slice(at + selector.length + 1, css.indexOf('}', at));
}
function value(declarations, name) {
  const m = declarations.match(new RegExp(`(?:^|;)\\s*${name}\\s*:\\s*([^;]+)`));
  assert(m, `Missing ${name} in ${declarations}`);
  return m[1].trim();
}
function luminance(hex) {
  assert(/^#[0-9a-f]{6}$/i.test(hex), `Expected opaque hex color: ${hex}`);
  const c = [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255).map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4);
  return .2126*c[0]+.7152*c[1]+.0722*c[2];
}
function ratio(a,b) { const x=luminance(a),y=luminance(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05); }
const states = [
  '#panel-play .button', '#panel-play .button.primary',
  '#panel-play .button:not(:disabled):hover',
  '#panel-play .button.primary:not(:disabled):hover', '#panel-play .button:disabled',
  '#panel-play select', '#panel-play select:not(:disabled):hover', '#panel-play select:disabled'
];
for (const selector of states) {
  const d=block(selector), foreground=value(d,'color'), background=value(d,'background');
  assert(ratio(foreground,background)>=4.5, `${selector} text contrast ${ratio(foreground,background).toFixed(2)}:1`);
}
assert.equal(value(block('#panel-play .button:disabled'),'opacity'),'1');
assert(css.includes('#panel-play .button:focus-visible,#panel-play select:focus-visible,#panel-play input:focus-visible,#panel-play summary:focus-visible{outline:3px solid #ffde80;outline-offset:2px;box-shadow:0 0 0 5px #102f29}'));
assert(ratio('#ffde80','#102f29')>=3,'Focus rings should be distinguishable from each other');
assert(ui.includes("button('Compare sampled discards',()=>estimate(v),'button secondary')"));
assert(ui.includes("button('Compare one-orbit rollouts',()=>rollout(v),'button secondary')"));
assert(html.includes('id="panel-play"') && html.includes('class="game-main"'));
assert(ui.includes("(!top?' empty':"));
const empty=block('.game-top-card.empty');
assert(empty.includes('.9rem/1.2') && empty.includes('overflow-wrap:anywhere') && empty.includes('text-align:center'));
console.log('Table control CSS contrast and empty discard styling regression passed (static check).');
