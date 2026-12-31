# Policy experiment and reproducibility

This local experiment is not a proof of global optimality. It uses a provisional three-player, seven-round game: two decks, two jokers per deck, sets of three, runs of four, red aces and jokers wild, black aces low, at least one natural per meld, no layoff to another player on the turn of going down, and scoring when a player goes out or stock is exhausted. It does not model buying or replacing a table joker. Those assumptions differ from some published Onze variants.

The simulator supplies a policy only the acting player's own hand, the visible discard and melds, public hand counts, round and rules. It never supplies stock order or opponents' hands to the policy. To prevent legal discard-recycling loops during the experiment, **every policy draws from stock on every third personal draw** when stock is available. That is an experimental policy restriction, not a rule of Onze. Every recorded game is a complete seven-round game; a game that hits the action cap is marked aborted, not counted as complete. Seats rotate, and comparisons use the same evaluation seeds for each policy.

The trained model is a small linear card-retention policy. Its inputs are same-rank count, number of nearby same-suit cards, card score, and whether it is wild, plus a discard-pickup threshold. A seeded random-search procedure generates 30 sets of weights and selects the one with the highest tied-win share (then lowest score as tie-break) over ten games per candidate. This is actual parameter training, but only 300 training games, a small feature set and a narrow fixed opponent pool; it is not deep reinforcement learning. Training uses seeds 1000000–1000009; held-out evaluation uses seeds starting at 2000000. The training and evaluation seeds do not overlap. Evaluation compares the selected policy with three fixed linear baselines, each against a mix of baseline opponents. Winning ties are split fractionally. Mean win share and its approximate normal 95% interval are reported separately from average points (lower is better).

`engine-fast.js` and `game-fast.js` are local simulation-only accelerated copies, not public browser assets. Their legal operations are intended to match `engine.js` and `game.js`; `simulation-differential.js` compares meld lists on 1,000 seeded hands under varied rules and runs 100 complete paired game trajectories. Game difficulty presets are not used by this experiment: all strategies are supplied through the current-player-only legal-action API. Re-run this check whenever production legality changes. The policies' use of current-hand arrays follows the game's representation of duplicate physical cards.

With Node already installed, run:

```
node simulation-differential.js
node training.js 300 2500 training-long-checkpoint.json
node training-report.js training-long-checkpoint.json
```

The second command targets 300 completed training games plus 2,500 held-out games per policy, 10,300 in total. It saves an atomic checkpoint after each game and resumes an existing checkpoint with the same targets. It reports failed/aborted attempts separately. A superseded preliminary run had three aborted long loops; it was stopped and is not included in the long run. The final checkpoint and report output, not this target, establish how much actually completed. This may take several minutes or longer. A small training set and these specific opponents cannot establish superior performance against unknown people, different rules, or longer-horizon strategic policies.
