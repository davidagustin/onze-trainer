/* Counting-drill wording: count physical faces, independent of wild status. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.OnzeDrill=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
function prompt(rank){const names={A:'Ace',J:'Jack',Q:'Queen',K:'King'};const name=names[rank]||rank;return `Two decks: how many ${name}s remain unseen? Count all four suits.${rank==='A'?' Count red aces too, even if they are wild.':''}`;}
return {prompt};
});
