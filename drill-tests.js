'use strict';
const assert=require('assert'), D=require('./drill.js');
assert.match(D.prompt('9'),/9s/);assert.doesNotMatch(D.prompt('9'),/aces/i);
assert.match(D.prompt('A'),/red aces too, even if they are wild/i);
assert.match(D.prompt('A'),/all four suits/i);
console.log('Drill wording tests passed for nines and aces, including wild red aces.');
