# Joker Hold'em

No-Limit Texas Hold'em with one wild Joker in the deck. A Joker in your hand is any card you need; a Joker on the board is wild for everyone, and each player can use it as a different card. Five of a kind exists and beats a royal flush. For 2 to 6 seats, against bots or friends passing one screen.

**Play:** https://joker-holdem.vercel.app

![A Joker hand at showdown: the board Joker is a different card for each player](docs/table.jpg)

**Status:** Playable and play-tested (December 2026). Phone layout, a Joker sparkle sound and a five-of-a-kind celebration were added in a polish pass. Installs as an app and plays offline. Desktop browser is the target; phones work but aren't polished.

## How to play

1. **Sit down.** Pick "Vs bots" (you plus up to five bots, three skill levels) or "Hot-seat" (friends share one screen, cards hide between turns). Everyone starts with 1,000 chips and blinds of 5/10 that go up every 10 hands.
2. **Bet like Hold'em.** You get two cards, then the flop, turn and river, with a betting round each time. Fold, check/call, or raise. Last player with chips wins.
3. **Watch for the Joker.** It is wild, glows gold and plays a sparkle sound when it turns up. Showdown tells you what it became.

The rules in detail:

- The deck has 53 cards: 52 plus one Joker. Everything else is ordinary No-Limit Hold'em (blinds, four betting rounds, side pots).
- **Joker in your hand:** wild for you. It counts as any rank and suit, picked automatically to make your best hand. You never choose, so there are no misclicks.
- **Joker on the board:** wild for everyone. The same Joker can be a flush card for one player and a fourth king for another.
- **Five of a kind** (four natural cards of a rank plus the Joker) is the top hand. Five aces beat five kings, and any five of a kind beats a royal flush. Two equal five-of-a-kinds split the pot.
- At showdown each hand shows which card the Joker became ("Joker = T♠").
- The Joker can be burned like any card, so some hands never see it.

Hand ranking, best first: five of a kind, royal flush, straight flush, four of a kind, full house, flush, straight, three of a kind, two pair, one pair, high card.

On a phone the table shrinks to fit, the action bar sticks to the bottom and the buttons are thumb-sized. ![Phone layout](docs/mobile.jpg)

Keys: F fold, C/K/Space check or call, R/B/Enter bet or raise, A all-in, 1/2/3 size to half/two-thirds/pot, N or Enter next hand.

## How it works

The Joker is evaluated per player: the evaluator tries it as each of the 52 cards and keeps the highest-scoring hand (`src/variant/joker-holdem.ts`, on top of `src/engine/wild.ts`). Bots use Monte Carlo equity drawn from the 53-card deck with the same evaluator. The game is a variant of [Poker Starter](https://github.com/Zach-Shirley/poker-starter): `src/variant/index.ts` plugs in the deck and ranking, and the engine, bots, table and offline install come from the starter.

```powershell
npm ci
npm run dev        # http://127.0.0.1:5392
npm test
npm run build
```

## Verification

- **Automated tests** (`npm test`): the Joker evaluator (Joker in hand, Joker on the board, five of a kind by rank, trips and pairs upgraded by the Joker, straight flushes and royals, equal five-of-a-kind ties, and agreement with a brute-force maximum over all 52 substitutes on random hands), the 53-card deck, engine showdowns with exact stacked decks (five aces beating a royal flush, a board Joker playing differently for two players, a board-Joker split pot), 250 bot hands with chip conservation, plus the starter's engine, deck, bot and host tests.
- **Browser play-test:** a Sonnet agent drove the live site in headless Chromium (2026-12-03): 110 hands over 30 games against 5 bots, the sum of all stacks checked after every hand (it never changed), no console errors, 23 hands with a Joker of which 22 showed "Joker = X" at showdown, and a board Joker shown as different cards for different players in the same hand. Resume after reload works. It also caught a real bug: the Joker could copy a card already on the table and fake a flush (A-A-Q-8-2 beating A-K-Q-8-2). That is fixed (the Joker may only repeat a card when it is the fifth of a rank) and has regression tests; the fix was verified by the unit tests, and a short re-check on the live site (24 hands, 6 Joker showdowns, none copying a card the player already had, stacks constant, no console errors; a small sample). No five of a kind came up in those hands, so it is covered by tests and engine showdowns only.
- **Not tested:** real phones and tablets, iOS install, screen readers, real people playing hot-seat.

## Known limitations

- No online multiplayer; hot-seat only.
- Bots are heuristic and the three levels play differently. **Easy** plays too many hands, mostly calls, bets small and rarely bluffs. **Medium** raises its good hands and eases off against big bets. **Hard** raises or folds before the flop, bets its strong hands and draws, and takes big bets more seriously. None of them model your tendencies, so a patient player can still beat them. A Joker in hand counts as the best possible start, and bots don't bluff into a Joker on the board. Measured bot against bot by simulation (2026-12-11, heads-up, same deals played from both sides, postflop equity at a fifth of the in-game sample count to keep it fast): over 1,600 hands Hard won 275 ±72 big blinds per 100 from Easy and Medium won 96 ±42 from Easy; Hard's edge over Medium (29 ±60) is too small to separate from luck in that test. Over 200 Ladder-format matches each, Hard beat Easy 72% of the time, Medium beat Easy 62% and Hard beat Medium 56%.
- Betting structure (No-Limit with blinds) is my choice; the source video only showed an all-in and a call.
- No rebuys; busted players are out. Reloading the page during the first hand of a game starts over (there is nothing saved yet); after that, the next hand's shuffled deck is saved, so a reload cannot re-deal a better hand.

## Story

Zach builds lots of small games under Foundry and saw a short video of Joker Hold'em (one wild Joker, five of a kind above a royal flush) and wanted to play it. This repo is a plain copy of his Poker Starter with the Joker rules plugged in.

The starter reuses the engine of Zach's [Poker Simulator](https://github.com/Zach-Shirley/poker-simulator) (the pure hand engine, evaluator, deck, bots, chip and card UI), without that project's coaching layer, and adds variant hooks, hot-seat play and offline install.

## AI assistance and Zach's role

Built with heavy AI assistance: Claude (Anthropic) wrote the code, tests and docs in a Claude Code session, reusing code from the Poker Simulator, which was also AI-built. Zach chose the game and its rules, and set the requirements (publication standard, Arcade hosting, offline install). AI agents ran the browser play-test.

## Attribution

- Fonts: [Inter](https://rsms.me/inter/) and [Unbounded](https://github.com/googlefonts/unbounded), both SIL Open Font License 1.1, bundled via Fontsource.
- Card faces, chips, icon and sounds are drawn or synthesized in code; no third-party art or audio.

## License

No license. All rights reserved; source is public to read.
