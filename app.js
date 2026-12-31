'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const E = window.OnzeEngine;
  const zones = {hand: [], discards: [], exposed: []};
  const suitNames = {C:'clubs', D:'diamonds', H:'hearts', S:'spades'};
  const suitSymbols = {C:'♣', D:'♦', H:'♥', S:'♠'};
  const rankNames = {A:'Ace', J:'Jack', Q:'Queen', K:'King'};
  const nice = c => c === 'JOKER' ? 'Joker' : `${rankNames[c.slice(0,-1)] || c.slice(0,-1)} ${suitSymbols[c.slice(-1)]}`;
  const longName = c => c === 'JOKER' ? 'joker' : `${rankNames[c.slice(0,-1)] || c.slice(0,-1)} of ${suitNames[c.slice(-1)]}`;
  const escapeHTML = text => String(text).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const lessons = [
    ['Welcome to Onze','Onze is a contract-rummy game. Each round has a different combination of sets and runs to lay down. This trainer uses a provisional profile: agree on the options with your table before playing.'],
    ['Seven contracts','The contracts are: 1. two sets; 2. one set and one run; 3. two runs; 4. three sets; 5. two sets and one run; 6. two runs and one set; 7. three runs. The cited Game Night Kit profile specifies 13 cards in the last round.'],
    ['Sets, runs and wilds','A set groups cards of the same rank; a run uses consecutive ranks of one suit. Red aces and jokers are wild in the provisional profile. Black aces are low unless your table selects the ace-high option. A physical card can belong to only one meld, even when two decks contain identical faces.'],
    ['Counting the unseen','Start with the complete shoe and subtract your hand, the visible discard pile and other known exposed cards exactly once. The remainder is unseen—not necessarily stock. Some unseen cards may already be in opponents’ hands. If a known card changes zones, move it rather than counting it twice.'],
    ['Counting useful cards','An out is an unseen card that meets a stated goal. For one uniformly random unseen card, the chance is outs ÷ unseen cards. For multiple draws without replacement, it is 1 minus the chance of missing every time. In an actual game, opponents’ hidden cards, purchases and their choices can change the result.'],
    ['Discard choices','After a draw, compare legal discards by the next-draw chance of completing your contract. This is a short-horizon exercise, not a proof of the best game strategy. A useful card may also help an opponent; their hidden cards and behavior are unknown.'],
    ['Buying and scoring','When enabled, a rejected discard may be bought with a penalty draw, in priority order. The coach does not infer opponents’ hidden hands. Face cards score 10, black aces 20, and red aces and jokers 30 in that source. Other scoring and timing details should be agreed locally.']
  ];
  let lessonIndex = 0;
  function renderLesson() {
    const [title, body] = lessons[lessonIndex];
    $('lesson-content').innerHTML = `<h3>${escapeHTML(title)}</h3><p>${escapeHTML(body)}</p>`;
    $('lesson-position').textContent = `${lessonIndex + 1} / ${lessons.length}`;
    $('lesson-prev').disabled = lessonIndex === 0;
    $('lesson-next').disabled = lessonIndex === lessons.length - 1;
  }
  document.querySelectorAll('[data-tab]').forEach(button => button.addEventListener('click', () => {
    document.querySelectorAll('nav [data-tab]').forEach(b => { const active = b.dataset.tab === button.dataset.tab; b.setAttribute('aria-selected', String(active)); b.classList.toggle('active', active); b.tabIndex = active ? 0 : -1; });
    document.querySelectorAll('[data-panel]').forEach(panel => { panel.hidden = panel.dataset.panel !== button.dataset.tab; });
  }));
  const tabButtons = Array.from(document.querySelectorAll('nav [data-tab]'));
  tabButtons.forEach(button => { button.tabIndex = button.getAttribute('aria-selected') === 'true' ? 0 : -1; });
  tabButtons.forEach((button, index) => button.addEventListener('keydown', event => {
    let next;
    if (event.key === 'ArrowRight') next=(index+1)%tabButtons.length;
    else if (event.key === 'ArrowLeft') next=(index+tabButtons.length-1)%tabButtons.length;
    else if (event.key === 'Home') next=0;
    else if (event.key === 'End') next=tabButtons.length-1;
    else return;
    event.preventDefault(); tabButtons[next].click(); tabButtons[next].focus();
  }));
  $('lesson-prev').addEventListener('click', () => { lessonIndex--; renderLesson(); });
  $('lesson-next').addEventListener('click', () => { lessonIndex++; renderLesson(); });
  renderLesson();

  function updatePhaseHelp() {
    const messages = {
      'before-draw': 'Choose an allowed draw from the stock or, if your table permits, the top discard. Purchase priority and penalty draws depend on your table.',
      'after-draw': 'Add your stock draw to your hand, or move the top discard into your hand. Then consider any permitted meld and discard.',
      'after-meld': 'Move laid-down cards to other exposed. Check your table’s restrictions on laying off and on the final discard.'
    };
    $('phase-help').textContent = messages[$('phase').value] || '';
  }
  $('phase').addEventListener('change', updatePhaseHelp);
  updatePhaseHelp();

  function settings() {
    return { decks: Number($('deck-count').value), jokersPerDeck: Number($('joker-count').value), minSet: Number($('min-set').value), minRun: Number($('min-run').value), aceHigh: $('ace-high').checked, wildRedAces: $('red-ace-wild').checked, wildJokers: $('joker-wild').checked, requireNatural: $('require-natural').checked };
  }
  function shuffle(array) {
    const copy = array.slice();
    for (let i = copy.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; }
    return copy;
  }
  let drill = null, answered = 0, correct = 0;
  $('drill-start').addEventListener('click', () => {
    const shoe = shuffle(E.deck({decks:2,jokersPerDeck:2}));
    const seen = shoe.slice(0, 20);
    const choices = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
    const rank = choices[Math.floor(Math.random()*choices.length)];
    const count = seen.filter(c => c !== 'JOKER' && c.slice(0,-1) === rank).length;
    drill = {rank, seen, count, answer:8-count};
    $('drill-card').textContent = seen.map(nice).join('  ·  ');
    $('drill-prompt').textContent = window.OnzeDrill.prompt(rank);
    $('drill-answer').value = ''; $('drill-answer').disabled = false; $('drill-submit').disabled = false;
    $('drill-feedback').textContent = ''; $('drill-answer').focus();
  });
  function checkDrill() {
    if (!drill) return;
    const raw = $('drill-answer').value.trim();
    if (!/^\d+$/.test(raw)) { $('drill-feedback').textContent = 'Enter a whole number before checking.'; return; }
    const ok = Number(raw) === drill.answer; answered++; if (ok) correct++;
    $('drill-feedback').textContent = `${ok ? 'Correct.' : 'Not quite.'} There are 8 ${rankNames[drill.rank] || drill.rank}s in two decks; ${drill.count} are visible, so ${drill.answer} remain unseen.`;
    $('drill-score').textContent = `${correct} correct of ${answered} checked`;
    $('drill-submit').disabled = true; drill = null;
  }
  $('drill-submit').addEventListener('click', checkDrill);
  $('drill-answer').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); checkDrill(); } });

  let revision = 0;
  function invalidateResults() { revision++; $('coach-errors').textContent = ''; $('coach-results').innerHTML = ''; $('pool-results').innerHTML = ''; }
  function renderZones() {
    for (const [zone, id] of [['hand','hand-cards'], ['discards','discard-cards'], ['exposed','known-cards']]) {
      const host = $(id); host.innerHTML = '';
      if (!zones[zone].length) { host.textContent = 'No cards added.'; continue; }
      zones[zone].forEach((card, index) => {
        const chip = document.createElement('span'); chip.className = 'card-chip';
        const label = document.createElement('span'); label.textContent = nice(card); if (card.endsWith('H') || card.endsWith('D')) label.className = 'red-card'; chip.appendChild(label);
        const remove = document.createElement('button'); remove.type = 'button'; remove.textContent = '×'; remove.setAttribute('aria-label', `Remove ${longName(card)} from ${zone}`);
        remove.addEventListener('click', () => { zones[zone].splice(index,1); renderZones(); invalidateResults(); }); chip.appendChild(remove);
        const select = document.createElement('select'); select.setAttribute('aria-label', `Move ${longName(card)} from ${zone}`);
        [['','Move…'],['hand','Hand'],['discards','Discard pile'],['exposed','Other exposed']].forEach(([value,text]) => { if (value === zone) return; const option = document.createElement('option'); option.value = value; option.textContent = text; select.appendChild(option); });
        select.addEventListener('change', () => { if (!select.value) return; const moved = zones[zone].splice(index,1)[0]; zones[select.value].push(moved); renderZones(); invalidateResults(); });
        chip.appendChild(select); host.appendChild(chip);
      });
    }
  }
  function selectedCard() { const rank = $('card-rank').value; return rank === 'JOKER' ? 'JOKER' : rank + $('card-suit').value; }
  [['add-hand','hand'],['add-discard','discards'],['add-known','exposed']].forEach(([id,zone]) => $(id).addEventListener('click', () => { zones[zone].push(selectedCard()); renderZones(); invalidateResults(); }));
  ['round','phase','deck-count','joker-count','min-set','min-run','ace-high','red-ace-wild','joker-wild','require-natural'].forEach(id => $(id).addEventListener('change', invalidateResults));
  $('coach-reset').addEventListener('click', () => { Object.keys(zones).forEach(k => { zones[k] = []; }); renderZones(); invalidateResults(); });
  $('coach-example').addEventListener('click', () => {
    zones.hand = ['3C','3D','3H','7S','7C','7D','4H','5H','6H','8H']; zones.discards = ['KD','2C']; zones.exposed = ['AS'];
    $('round').value = '1'; $('phase').value = 'after-draw'; updatePhaseHelp(); renderZones(); invalidateResults();
  });
  function poolHTML(unseen, options) {
    const counts = Object.create(null); unseen.forEach(c => { counts[c] = (counts[c] || 0) + 1; });
    const ranks = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
    let html = `<h3>Unseen pool <span class="muted">${unseen.length} cards</span></h3><p>Unseen includes unknown opponent hands as well as stock. These are not guaranteed stock cards.</p><div class="table-wrap"><table><caption>Remaining unseen cards by rank and suit</caption><thead><tr><th scope="col">Rank</th><th scope="col">♣</th><th scope="col">♦</th><th scope="col">♥</th><th scope="col">♠</th><th scope="col">Total</th></tr></thead><tbody>`;
    for (const rank of ranks) { const values = ['C','D','H','S'].map(s => counts[rank+s] || 0); html += `<tr><th scope="row">${rank}</th>${values.map(n => `<td>${n}</td>`).join('')}<td>${values.reduce((a,b)=>a+b,0)}</td></tr>`; }
    const wilds = (options.wildJokers ? (counts.JOKER || 0) : 0) + (options.wildRedAces ? (counts.AD || 0) + (counts.AH || 0) : 0);
    return html + `</tbody></table></div><p>Jokers: <strong>${counts.JOKER || 0}</strong> · Wild cards under this profile: <strong>${wilds}</strong> (red aces remain included in the ace row).</p>`;
  }
  function cardList(cards) { return cards.map(c => escapeHTML(nice(c))).join(', '); }
  function renderCoach() {
    invalidateResults();
    const options = settings(), round = Number($('round').value), phase = $('phase').value;
    if (!Number.isInteger(options.minSet) || options.minSet < 3 || options.minSet > 8 || !Number.isInteger(options.minRun) || options.minRun < 3 || options.minRun > 13) { $('coach-errors').textContent = 'Enter a set minimum from 3 to 8 and a run minimum from 3 to 13.'; return; }
    if (zones.hand.length > 16) { $('coach-errors').textContent = 'For a responsive calculation, analyze at most 16 cards in hand.'; return; }
    const result = E.validate(zones, options);
    if (!result.ok) { $('coach-errors').textContent = result.errors.join(' '); return; }
    $('pool-results').innerHTML = poolHTML(result.unseen, options);
    // Enumerate standalone subsets independently from complete contract arrangements.
    if (zones.hand.length && zones.hand.length <= 16) {
      const groups = E.melds(zones.hand, options);
      const meldBox = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = `Standalone legal melds: ${groups.sets.length} sets and ${groups.runs.length} runs`;
      meldBox.appendChild(summary);
      const intro = document.createElement('p');
      intro.textContent = 'These are individual valid melds; overlapping entries cannot all be played together. A complete contract must use disjoint physical cards. Showing at most 100 of each type.';
      meldBox.appendChild(intro);
      for (const [label, list] of [['Sets', groups.sets], ['Runs', groups.runs]]) {
        const heading = document.createElement('h4'); heading.textContent = label; meldBox.appendChild(heading);
        const items = document.createElement('ol');
        list.slice(0,100).forEach(m => {const item = document.createElement('li'); item.textContent = `${m.label}: ${m.cards.map(nice).join(', ')}`; items.appendChild(item);});
        if (!list.length) { const item=document.createElement('li'); item.textContent='None'; items.appendChild(item); }
        meldBox.appendChild(items);
      }
      $('pool-results').appendChild(meldBox);
    }
    if (!zones.hand.length) { $('coach-errors').textContent = 'Add your hand to get coaching.'; return; }
    if (phase === 'after-meld') {
      $('coach-results').innerHTML = `<h3>After laying down</h3><p>Candidate discards from your remaining hand: ${cardList(zones.hand)}. Whether each discard is legal depends on your table’s rules and the full table state; these candidates are not verified legal actions. The trainer cannot validate layoffs or going out because table melds and their history are not entered here. Move laid-down cards to other exposed so they are counted once.</p>`;
      return;
    }
    if (phase === 'before-draw') {
      $('coach-results').innerHTML = '<h3>Before drawing</h3><p>Your next step is to draw. Depending on the table rules, the top discard may be available; the last card listed in the discard pile is treated as the top. Buying a rejected discard has its own priority and penalty rules, which this trainer does not decide. Select “After draw” and add the drawn card before comparing discards.</p>';
      return;
    }
    $('coach-results').innerHTML = '<p>Calculating exact one-draw contract-presence odds…</p>';
    const calculationRevision = revision;
    setTimeout(() => {
      if (calculationRevision !== revision) return;
      try {
        const rows = E.analyze(zones.hand, round, result.unseen, options);
        const current = E.solutions(zones.hand, round, options);
        let html = '<h3>After drawing: choose a discard</h3><p>Objective: maximize the chance that the hand contains the selected contract after this discard and one uniformly sampled unseen card. The model does not require a final discard. Exact for that limited model; not a global optimum. Unknown opponent hands, purchases, future choices and discard risk are not modeled. Hand size, lay-down eligibility and whether a final discard is required vary by table and cannot be verified from this entry.</p>';
        html += `<p>Illustrative hand score under this profile: <strong>${E.score(zones.hand, options)} points</strong>. Numeric cards are counted at face value; confirm the scoring and when penalties apply with your table.</p>`;
        if (current.length) html += `<p><strong>Contract available now:</strong> ${current.length === 200 ? 'At least 200' : current.length} legal meld arrangement${current.length === 1 ? '' : 's'} found. Check your table’s lay-down and discard timing before acting.</p>`;
        if (!rows.length) html += '<p>No discard candidates were found for this state.</p>';
        else {
          const best = rows[0].outCount;
          html += `<p><strong>Best under this objective:</strong> ${cardList(rows.filter(r => r.outCount === best).map(r => r.discard))}. Ties are equivalent only for the modeled next draw.</p>`;
          html += '<div class="table-wrap"><table><caption>Discard alternatives and one-draw hand containing the contract</caption><thead><tr><th scope="col">Discard</th><th scope="col">Useful unseen cards</th><th scope="col">Chance</th></tr></thead><tbody>';
          for (const row of rows) {
            const outs = row.outs.map(o => `${nice(o.card)} ×${o.count}`).join(', ') || 'None';
            html += `<tr><th scope="row">${escapeHTML(nice(row.discard))}</th><td><details><summary>${row.outCount}/${row.total} useful cards · show ranks</summary><p>${escapeHTML(outs)}</p></details></td><td>${(row.probability * 100).toFixed(1)}%</td></tr>`;
          }
          html += '</tbody></table></div>';
        }
        if (current.length) {
          html += '<details><summary>Show legal contract arrangements</summary><ol>';
          for (const solution of current.slice(0,100)) html += `<li>${solution.melds.map(m => escapeHTML(m.label) + ' [' + cardList(m.cards) + ']').join(' + ')}; remaining: ${cardList(solution.unused.map(i => zones.hand[i])) || 'none'}</li>`;
          html += `</ol>${current.length > 100 ? '<p>Showing the first 100 arrangements.</p>' : ''}</details>`;
        }
        $('coach-results').innerHTML = html;
      } catch (err) { $('coach-errors').textContent = `Unable to calculate this position: ${err.message}`; $('coach-results').innerHTML = ''; }
    }, 20);
  }
  $('coach-run').addEventListener('click', renderCoach);
  renderZones();
})();
