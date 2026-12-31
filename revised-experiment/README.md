# Revised-profile experiments

These results use the separate revised engine in this directory, not the simplified preview or its 10,000-game experiment. The app and rules are provisional. They include buying with a penalty draw and fixed-assignment run-joker replacement with immediate reuse onto another existing meld. Stock recycling is disabled in these experiments. A replaced joker cannot yet be used to form a new meld directly from the hand.

The copied engine and game files freeze the implementation evaluated here. Their SHA-256 hashes are:

- `engine.js`: `428004284229b3726f688237392d3e6f9bffab9063764b39130071eaddc7b97b`
- `game.js`: `753d246fc28d307750174a20511133ab80831baa7f4d23bbf7306ee7075ab7aa`

Each game has three players, two standard decks with two jokers per deck, three-card minimum sets, four-card minimum runs, red aces and jokers wild, black aces low, natural card required, no layoff on others on the turn of going down, buying and joker replacement enabled, and recycling disabled. Each candidate competes against two standard weighted heuristic opponents. Policies see the acting player's hand and public information only. To limit cycling and computational cost, a policy declines buying when its hand has at least 13 cards and forces every third personal draw from stock; these are policy assumptions, not game rules. When going down, each policy considers the first page of 50 legal contract arrangements. This does not restrict moves available to a human player.

## Held-out comparison

`revised-heldout-results.json` records 240 complete seven-round games, zero aborts: 60 distinct seeds (`3100000`–`3100059`) per policy, with seats rotated. The same seed is used across policy comparisons, although game randomness can diverge after their actions differ. These seeds differ from the simplified model's training and evaluation seeds.

| Policy | Mean win share | Approx. 95% interval | Mean penalty score |
| --- | ---: | ---: | ---: |
| Simplified-profile trained policy | 10.0% | 2.3–17.7% | 558.7 |
| Standard heuristic | 25.0% | 14.0–36.0% | 495.6 |
| Loose heuristic | 47.5% | 34.9–60.1% | 408.1 |
| Conservative heuristic | 51.7% | 38.9–64.4% | 398.3 |

Win share splits a tied minimum score among the tied players. Lower score is better. Intervals are normal approximations to the standard error of the observed game-level win shares. The sample is modest, leading intervals overlap, and outcomes against these specific opponents do not establish a generally strongest policy.

## Revised-profile random search

`revised-training-checkpoint.json` is the complete reproducibility record. It contains 72 training games (eight weight candidates on nine common seeds `4100000`–`4100008`, with seat rotation), followed by 90 held-out games (30 seeds `4200000`–`4200029` for each of the selected candidate, conservative baseline and loose baseline). There were zero aborted games. Candidates were selected by summed training win share, breaking ties by lower total score. Six perturbed candidates and two baseline vectors were compared; this small search is not exhaustive.

The selected vector was `[0.19512021262198687, 6.4161865040659904, -0.095564287470188, 100, 1.7961776251904666]`: rank-match weight, nearby-suit weight, point-value weight, wild retention weight, and face-up-card acceptance threshold. The held-out win shares were 66.7% (approximate 95% interval 49.5–83.8%) for the trained candidate, 50.0% (31.8–68.2%) conservative, and 73.3% (57.2–89.4%) loose. The respective mean scores were 334.7, 411.2 and 343.8. Each estimate has 30 games and wide, overlapping intervals; the loose baseline's higher observed win share is not proof of a durable advantage. No model is claimed globally optimal or installed as the new default based on this sample.

## Reproduce

Node.js is needed only to run scripts; no packages are required. From this directory:

```sh
node revised-evaluation.js 60 new-heldout-results.json
node revised-training.js new-training-checkpoint.json
```

The training command saves an atomic checkpoint after each game and resumes that checkpoint when rerun with the same filename. The evaluation script writes its progress to the named output but starts a fresh run if invoked again. Use new filenames to retain the included snapshots. The underlying game may still take substantial time on unusually large or wild-heavy hands, and very large numbers of possible contract arrangements remain inherently expensive to browse.
