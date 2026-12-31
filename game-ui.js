/* Playable-table controller. Normal rendering reads only the public view. */
'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const E = window.OnzeEngine;
  let session = null, queued = false, thinking = false, contractOffset = 0;
  const symbols = {C:'♣',D:'♦',H:'♥',S:'♠'};
  const nice = c => c === 'JOKER' ? 'Joker' : `${c.slice(0,-1)}${symbols[c.slice(-1)] || ''}`;
  const longName = c => c === 'JOKER' ? 'Joker' : `${c.slice(0,-1)} of ${{C:'clubs',D:'diamonds',H:'hearts',S:'spades'}[c.slice(-1)] || ''}`;
  const cards = xs => (xs || []).map(nice).join(' · ') || 'none';
  const assignmentText = a => a ? `; run slots: ${a.map(nice).join(' · ')}` : '';
  function el(tag, text, cls) { const x = document.createElement(tag); if (text !== undefined) x.textContent = text; if (cls) x.className = cls; return x; }
  function button(text, action, cls='button secondary') { const b=el('button',text,cls); b.type='button'; b.addEventListener('click',action); return b; }
  function settings() { return {decks:+$('deck-count').value,jokersPerDeck:+$('joker-count').value,minSet:+$('min-set').value,minRun:+$('min-run').value,aceHigh:$('ace-high').checked,wildRedAces:$('red-ace-wild').checked,wildJokers:$('joker-wild').checked,requireNatural:$('require-natural').checked,layoffOthersOnDown:$('game-layoff-others').checked,buying:$('game-buying').checked,replaceJokers:$('game-replace-jokers').checked,recycleStock:$('game-recycle-stock').checked}; }
  // Track only cards made public by discard pickups and not subsequently played.
  // For duplicate faces, remove a known copy conservatively when a matching face leaves.
  function knownOpponentCards(v) {
    const known=v.players.map(()=>[]);
    const remove=(player,card)=>{const i=known[player].indexOf(card);if(i!==-1)known[player].splice(i,1);};
    v.history.forEach(h=>{
      if(h.action==='deal'){known.forEach(a=>a.splice(0));return;}
      if(h.player===0)return;
      if(h.action==='drawDiscard'||h.action==='buy') known[h.player].push(h.card);
      else if(h.action==='discard'||h.action==='layoff'||h.action==='replaceJoker') remove(h.player,h.card);
      else if(h.action==='down') (h.melds||[]).forEach(m=>m.cards.forEach(c=>remove(h.player,c)));
    });
    return known;
  }
  function run(action) {
    if (!session || queued || thinking) return;
    try { $('game-error').textContent=''; session.act(action); contractOffset=0; render(); $('game-status').focus(); scheduleBots(); }
    catch(e) { $('game-error').textContent=e.message; render(); }
  }
  function scheduleBots() {
    if (!session || queued) return;
    const v=session.view();
    if (v.current===0 || v.phase==='roundEnd') return;
    queued=true;
    setTimeout(() => {
      queued=false;
      try { session.stepBot(); render(); scheduleBots(); }
      catch(e) { $('game-error').textContent=`Computer turn stopped: ${e.message}`; }
    },100);
  }
  function addCardList(host, list) {
    const row=el('div',undefined,'game-card-list');
    if (!list.length) row.append(el('span','No cards.','small'));
    list.forEach((c,i) => { const chip=el('span',`${i+1}. ${nice(c)}`,'game-card'+(/[DH]$/.test(c)?' red':'')); chip.setAttribute('aria-label',`Card ${i+1}: ${longName(c)}`); row.append(chip); }); host.append(row);
  }
  function selectOption(select, text, value) { const o=el('option',text); o.value=String(value); select.append(o); }
  function render() {
    if (!session) return;
    const v=session.view(); // Always public, even when training reveal is enabled.
    const reveal=$('game-reveal').checked ? session.trainingView() : null;
    $('game-table').hidden=false;
    const state = v.phase==='roundEnd' ? (v.gameOver?'Game finished.':'Round finished.') : v.phase==='buy' ? (v.current===0 ? `Your opportunity to buy ${nice(v.discard[v.discard.length-1])}; ${v.players[v.buyActive].name} drew stock.` : `${v.players[v.current].name} is deciding whether to buy…`) : v.current===0 ? (v.phase==='draw'?'Your turn: draw a card.':'Your turn: optionally go down, lay off or replace a joker, then discard.') : `${v.players[v.current].name} is playing…`;
    $('game-status').textContent=`Round ${v.round} of 7 · ${state}`;
    const summary=$('game-summary'); summary.replaceChildren();
    const specs=['Two sets','One set + one run','Two runs','Three sets','Two sets + one run','Two runs + one set','Three runs'];
    summary.append(el('p',`Contract: ${specs[v.round-1]}. Computer preset: ${v.difficulty}. Stock: ${v.stockCount} cards · Discard top: ${nice(v.discard[v.discard.length-1] || '') || 'none'}.`));
    const players=$('game-players-view'); players.replaceChildren();
    const publiclyKnown=knownOpponentCards(v);
    v.players.forEach((p,i) => { const box=el('div',undefined,`game-player${v.current===i&&v.phase!=='roundEnd'?' current':''}`); box.append(el('strong',p.name),el('span',`${p.count} cards · ${p.down?'down':'not down'} · ${p.score} points`)); if(i && publiclyKnown[i].length && v.phase!=='roundEnd') box.append(el('p',`Known from public play: ${cards(publiclyKnown[i])}`)); if(i && reveal && v.phase!=='roundEnd') box.append(el('p',`TRAINING REVEAL: ${cards(reveal.players[i].hand)}`)); players.append(box); });
    const publicBox=$('game-public'); publicBox.replaceChildren();
    const piles=el('div',undefined,'game-piles');
    const stockPile=el('div',undefined,'game-pile'); stockPile.append(el('h4','Stock'),el('div','✳','game-deck-back'),el('span',`${v.stockCount} face-down cards`));
    const discardPile=el('div',undefined,'game-pile');discardPile.append(el('h4','Top discard'));const top=v.discard[v.discard.length-1];const topCard=el('div',top ? nice(top) : 'Empty','game-top-card'+(!top?' empty':(/[DH]$/.test(top)?' red':'')));topCard.setAttribute('aria-label',top?`Top discard: ${longName(top)}`:'Discard pile empty');discardPile.append(topCard);
    const discarded=el('details',undefined,'game-discards'); discarded.append(el('summary',`See discard pile · ${v.discard.length} cards`),el('p',cards(v.discard)));discardPile.append(discarded);piles.append(stockPile,discardPile);publicBox.append(piles);
    const table=el('div',undefined,'game-zone'); table.append(el('h4','Melds on the table'));
    if (!v.table.length) table.append(el('p','No melds on the table yet.'));
    v.table.forEach((m,i)=>table.append(el('p',`${i+1}. ${v.players[m.owner].name}: ${m.label} — ${cards(m.cards)}`))); publicBox.append(table);
    const hand=$('game-hand'); hand.replaceChildren(); hand.className='game-zone'; hand.append(el('h4',`Your hand · ${v.hand.length} cards`)); addCardList(hand,v.hand);
    const actions=$('game-actions'); actions.replaceChildren();
    const legal=session.legal({contractOffset});
    if(legal.analysisUnavailable) actions.append(el('p','Meld analysis is unavailable for this position because the hand or a table meld exceeds the supported size. Some legal contracts, layoffs or joker replacements may be missing; an empty list does not mean none exist.','feedback error'));
    if(v.phase==='roundEnd') {
      const r=v.roundResult, box=el('div',undefined,'game-zone'); box.append(el('h4',v.gameOver?'Final score':'Round review'),el('p',r.winner===null?`Round ended: ${r.reason}.`:`${v.players[r.winner].name} ${r.reason}.`));
      r.points.forEach((p,i)=>box.append(el('p',`${v.players[i].name}: +${p} points · total ${r.scores[i]}. Remaining cards: ${cards(r.hands[i])}`)));
      if(v.gameOver){const low=Math.min(...r.scores);box.append(el('p',`Lowest total: ${r.scores.map((s,i)=>s===low?v.players[i].name:null).filter(Boolean).join(', ')} (${low} points).`));}
      else box.append(button('Deal the next round →',()=>run({type:'nextRound'}),'button primary'));
      actions.append(box);
    } else if(v.current===0) {
      if(v.phase==='buy') {
        const box=el('div',undefined,'game-zone'); box.append(el('h4','Buy the rejected discard?'),el('p',`You may take ${nice(v.discard[v.discard.length-1])} plus one face-down penalty card. Passing gives the next player in priority order the choice; the active player then resumes.`));
        if(legal.buy)box.append(button('Buy discard + penalty card',()=>run({type:'buy'}),'button primary'));
        if(legal.pass)box.append(button('Pass',()=>run({type:'pass'})));
        actions.append(box);
      } else if(v.phase==='draw') {
        const box=el('div',undefined,'game-zone'); box.append(el('h4','1 · Draw one card'));
        if(legal.drawStock)box.append(button('Draw from stock',()=>run({type:'draw',source:'stock'}),'button primary'));
        if(legal.drawDiscard)box.append(button(`Take top discard (${nice(v.discard[v.discard.length-1])})`,()=>run({type:'draw',source:'discard'})));
        actions.append(box);
      } else {
        if(legal.contracts.length) {
          const box=el('div',undefined,'game-action'); box.append(el('h4','Go down · choose a contract'));
          const pageInfo=el('p',`Showing arrangements ${contractOffset+1}–${contractOffset+legal.contracts.length}${legal.contractsHasMore?' · more available':''}.`,'contract-page-info');pageInfo.setAttribute('aria-live','polite');pageInfo.setAttribute('tabindex','-1');box.append(pageInfo);
          const label=el('label','Choose a complete, non-overlapping contract'); const select=el('select');select.setAttribute('aria-label','Choose contract arrangement');
          legal.contracts.forEach((s,i)=>selectOption(select,`${i+1}. ${s.melds.map(m=>`${m.label} [${cards(m.cards)}]`).join(' + ')}; keep ${cards(s.unused.map(j=>v.hand[j]))}`,i));label.append(select);box.append(label,button('Lay down selected contract',()=>run({type:'down',choice:+select.value,contractOffset}),'button primary'));
          const pageControls=el('div',undefined,'contract-pagination');
          const turnPage=offset=>{contractOffset=offset;render();const info=document.querySelector('.contract-page-info');if(info)info.focus();};
          if(contractOffset>0)pageControls.append(button('← Previous arrangements',()=>turnPage(Math.max(0,contractOffset-50))));
          if(legal.contractsHasMore)pageControls.append(button('More arrangements →',()=>turnPage(contractOffset+50)));
          if(pageControls.children.length)box.append(pageControls);actions.append(box);
        }
        if(legal.layoffs.length) {
          const box=el('div',undefined,'game-action'); box.append(el('h4','Lay off onto a table meld'));
          const select=el('select');select.setAttribute('aria-label','Choose a legal layoff');legal.layoffs.forEach((a,i)=>selectOption(select,`${nice(v.hand[a.cardIndex])} → ${v.players[v.table[a.meldIndex].owner].name}: ${v.table[a.meldIndex].label}${assignmentText(a.assignment)}`,i));
          box.append(select,button('Lay off selected card',()=>run({type:'layoff',...legal.layoffs[+select.value]}))); actions.append(box);
        }
        if(legal.replacements && legal.replacements.length) {
          const box=el('div',undefined,'game-action'); box.append(el('h4','Replace and immediately reuse a joker'),el('p','Choose a natural replacement and a different existing meld for the joker. The joker never enters your hand.'));
          const select=el('select');select.setAttribute('aria-label','Choose a joker replacement and destination');legal.replacements.forEach((a,i)=>selectOption(select,`${nice(v.hand[a.cardIndex])} replaces joker in ${v.players[v.table[a.meldIndex].owner].name}: ${v.table[a.meldIndex].label}; joker → ${v.players[v.table[a.destinationIndex].owner].name}: ${v.table[a.destinationIndex].label}${assignmentText(a.assignment)}`,i));
          box.append(select,button('Replace and reuse joker',()=>run({type:'replaceJoker',...legal.replacements[+select.value]})));actions.append(box);
        }
        const box=el('div',undefined,'game-action');box.append(el('h4','Finish your turn with a discard'));
        const select=el('select');select.setAttribute('aria-label','Choose a card to discard');legal.discards.forEach(i=>selectOption(select,`${i+1}. ${nice(v.hand[i])}`,i));box.append(select);
        const discard=button('Discard selected card',()=>run({type:'discard',cardIndex:+select.value}),'button primary');discard.disabled=!legal.discards.length;box.append(discard);actions.append(box);
        if($('game-explain').checked && !v.players[0].down && v.hand.length<=14 && v.hand.length>0) {
          const explain=button('Compare sampled discards',()=>estimate(v),'button secondary');actions.append(explain);
          if(window.OnzeRollout && !legal.contracts.length && !legal.layoffs.length && !legal.replacements.length)
            actions.append(button('Compare one-orbit rollouts',()=>rollout(v),'button secondary'));
        }
      }
    }
    // Duplicate the immediate legal controls in a narrow-screen sticky strip.
    // The original controls remain in reading order; both call the same actions.
    const quick=$('game-quick');quick.replaceChildren();quick.hidden=true;
    if(v.current===0 && v.phase==='draw') {
      quick.hidden=false;quick.append(el('strong','Your turn · draw one'));
      const controls=el('div',undefined,'game-quick-controls');
      if(legal.drawStock)controls.append(button('Draw stock',()=>run({type:'draw',source:'stock'}),'button primary'));
      if(legal.drawDiscard)controls.append(button(`Take ${nice(v.discard[v.discard.length-1])}`,()=>run({type:'draw',source:'discard'})));
      quick.append(controls);
    } else if(v.current===0 && v.phase==='play' && legal.discards.length) {
      quick.hidden=false;quick.append(el('strong','Finish turn · choose a discard'));
      const controls=el('div',undefined,'game-quick-controls');const select=el('select');
      select.setAttribute('aria-label','Quick action: choose a card to discard');
      legal.discards.forEach(i=>selectOption(select,`${i+1}. ${nice(v.hand[i])}`,i));
      controls.append(select,button('Discard',()=>run({type:'discard',cardIndex:+select.value}),'button primary'));quick.append(controls);
    } else if(v.current===0 && v.phase==='buy') {
      quick.hidden=false;quick.append(el('strong',`Buy ${nice(v.discard[v.discard.length-1])} + penalty?`));
      const controls=el('div',undefined,'game-quick-controls');
      if(legal.buy)controls.append(button('Buy',()=>run({type:'buy'}),'button primary'));
      if(legal.pass)controls.append(button('Pass',()=>run({type:'pass'})));quick.append(controls);
    }
    const advice=$('game-advice');advice.replaceChildren();
    if($('game-explain').checked) {
      advice.append(el('p','The game enforces draw → optional contract/layoffs → discard. A contract must leave a final discard. Each laid-down run retains its chosen wild assignments; the selected rule controls laying off on other players in the same turn. Optional buying opens a priority window after a stock draw; the buyer takes the rejected discard and a penalty card. Optional joker replacement moves a run joker directly to a different existing meld. The separate recycling option is an explicit trainer house rule; otherwise an empty stock ends the round after the discard.'));
      advice.append(el('p','The two-draw estimate compares discards after drawing, before going down. It asks whether the hand contains the contract, without requiring a final discard; it does not model opponent actions. The separate one-orbit rollout is available only when no contract, layoff, or joker replacement is available. Neither estimate proves an optimal move.'));
    } else advice.append(el('p','Move explanations are off.'));
    const review=$('game-review');review.replaceChildren();const details=el('details');const sum=el('summary',`Turn history · ${v.history.length} events`);details.append(sum);const list=el('ol',undefined,'game-history');
    v.history.forEach(h=>{let who=v.players[h.player]?.name || 'Table';let detail=h.action==='drawStock'?'drew from stock':h.action==='drawDiscard'?`took ${nice(h.card)}`:h.action==='buy'?`bought ${nice(h.card)} plus a hidden penalty card`:h.action==='passBuy'?'passed on buying':h.action==='replaceJoker'?`replaced a run joker with ${nice(h.card)} and immediately reused the joker`:h.action==='recycleStock'?`recycled ${h.count} discarded cards into the stock`:h.action==='discard'?`discarded ${nice(h.card)}`:h.action==='layoff'?`laid off ${nice(h.card)}`:h.action==='down'?'went down':h.action==='deal'?'started the round':h.action==='roundEnd'?`round ended: ${h.reason}`:h.action;list.append(el('li',`Round ${h.round}, turn ${h.turn}: ${who} ${detail}. Hand sizes: ${h.counts.join(' / ')}.`));});details.append(list);review.append(details);
  }
  function rollout(v) {
    const requestedSession=session, current=session.view(), known=knownOpponentCards(current);
    thinking=true; $('game-advice').textContent='Sampling hypothetical hands and playing one orbit…';
    setTimeout(()=>{try{
      const result=window.OnzeRollout.assess(current,known,{samples:12,seed:2027});
      if(session!==requestedSession||session.view().history.length!==current.history.length||!$('game-explain').checked)return;
      const host=$('game-advice'), pc=x=>(100*x).toFixed(1)+'%';host.replaceChildren();
      host.append(el('h4',`One-orbit sample: discard ${nice(result.rows[0].discard)} has the highest observed rate`),
        el('p',`Objective: a legal contract is available after your next draw before the round ends. ${result.samples} sampled deals per candidate, seed ${result.seed}. Intervals reflect sampling uncertainty and are often wide; ties and overlap do not establish a best move.`),
        el('p','Unknown cards are uniformly assigned to opponent hands and stock after reserving publicly known pickups. Opponents use a rank/suit heuristic, buy opportunities are passed, and you use that heuristic for the next draw. Real opponents and histories may differ; no hidden or training-revealed cards are read. This is not a win probability or globally optimal strategy.'),
        el('p','Intervals are for individual candidates and are not adjusted for selecting the highest of many estimates. With only 12 samples, the apparent leader can be especially overstated.'),
        el('p','In a small independent 17-position check under simpler rules, the rollout selection did not outperform the proximity baseline. The sample does not establish their relative strength.'));
      const list=el('ul');result.rows.forEach(r=>list.append(el('li',`${nice(r.discard)}: ${r.successes}/${r.samples} (${pc(r.probability)}), 95% Wilson interval ${pc(r.interval95[0])}–${pc(r.interval95[1])}${r.index===result.baselineIndex?' · existing proximity baseline':''}`)));host.append(list);
    }catch(e){$('game-error').textContent=`One-orbit estimate unavailable: ${e.message}`;}finally{thinking=false;}},20);
  }
  function estimate(v) {
    if(!window.OnzeCoach) {$('game-error').textContent='The estimate model is unavailable.';return;}
    const requestedSession=session;
    const current=session.view(), pool=E.validate({hand:current.hand,discards:current.discard,exposed:current.table.flatMap(m=>m.cards),knownOpponents:knownOpponentCards(current).flat()},current.rules);
    if(!pool.ok){$('game-error').textContent=pool.errors.join(' ');return;}
    thinking=true; $('game-advice').textContent='Calculating a sampled two-draw estimate…';
    setTimeout(()=>{try{
      const rows=window.OnzeCoach.assess(current.hand,current.round,pool.unseen,current.rules,{samples:24,seed:1});
      if (session !== requestedSession || session.view().history.length !== current.history.length || !$('game-explain').checked) return;
      const host=$('game-advice');host.replaceChildren();
      if(!rows.length){host.append(el('p','No discard estimate available.'));return;}
      const best=rows[0],pc=x=>(100*x).toFixed(1)+'%';
      host.append(el('h4',`Highest sampled estimate: discard ${nice(best.discard)}`),el('p',`Estimated chance the hand contains a contract within two personal draws (a final discard is not required by this model): ${best.successes}/${best.samples} simulations (${pc(best.probability)}; 95% Wilson interval ${pc(best.interval95[0])}–${pc(best.interval95[1])}).`),el('p','Assumes uniformly sampled unseen cards, a greedy intermediate discard, and no opponent actions. Publicly tracked opponent pickups are excluded from the unseen pool; hidden hands and training reveals are never used. It does not model going out or guarantee a best move against real opponents.'));
      host.append(el('p','Intervals are for individual candidates and are not adjusted for selecting the highest of many estimates; the apparent leader can be overstated.'));
      const list=el('ul');rows.forEach(r=>list.append(el('li',`${nice(r.discard)}: ${r.successes}/${r.samples} (${pc(r.probability)}), interval ${pc(r.interval95[0])}–${pc(r.interval95[1])}`)));host.append(list);
    }catch(e){$('game-error').textContent=`Estimate unavailable: ${e.message}`;}finally{thinking=false;}},20);
  }
  $('game-start').addEventListener('click',()=>{try{contractOffset=0;session=window.OnzeGame.create({players:+$('game-players').value,difficulty:$('game-difficulty').value,rules:settings()});$('game-error').textContent='';render();$('game-status').focus();scheduleBots();}catch(e){$('game-status').textContent=`Cannot start: ${e.message}`;}});
  $('game-reveal').addEventListener('change',render);$('game-explain').addEventListener('change',render);
})();
