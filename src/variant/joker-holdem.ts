import { SUIT_SYMBOLS, isJoker, rankOf, suitOf, type Card } from '../engine/cards';
import { deckWithJokers } from '../engine/deck';
import { describeHand, shortHandName, type HandValue } from '../engine/evaluator';
import { STANDARD_LADDER, STANDARD_RULES, type HandRanking } from '../engine/rules';
import { describeFiveOfAKind, evaluateWithWilds, FIVE_OF_A_KIND } from '../engine/wild';
import type { Variant } from './types';

/** A hand value that also says which card each Joker stood for (best card for that player). */
export type JokerHandValue = HandValue & { wilds?: Record<number, Card> };

/**
 * Best five cards from any number of cards that include at most one Joker.
 * The Joker is tried as each of the 52 cards and the highest-scoring hand is kept,
 * separately for every player, so a board Joker can be a different card for each of them.
 * Five of a kind (four natural cards of a rank plus the Joker) scores above a royal flush.
 */
export const evaluateJoker = (cards: readonly Card[]): JokerHandValue => evaluateWithWilds(cards);

const RANK_CHARS = '23456789TJQKA';
/** "A♠": the card a Joker stood for. */
export const wildLabel = (c: Card): string => RANK_CHARS[rankOf(c) - 2] + SUIT_SYMBOLS[suitOf(c)];

/** "Joker = A♠" for a hand value, or null when it holds no Joker or the Joker isn't used. */
export function jokerNote(v: HandValue): string | null {
  const w = (v as JokerHandValue).wilds;
  if (!w) return null;
  const j = Object.keys(w).map(Number).find((c) => isJoker(c) && v.best.includes(c));
  return j === undefined ? null : `Joker = ${wildLabel(w[j])}`;
}

export const jokerRanking: HandRanking = {
  evaluate: evaluateJoker,
  describe: (v) => (v.category === FIVE_OF_A_KIND ? describeFiveOfAKind(v) : describeHand(v)),
  short: (v) => (v.category === FIVE_OF_A_KIND ? 'Five of a Kind' : shortHandName(v)),
  ladder: [{ name: 'Five of a Kind', example: 'A A A A + Joker' }, ...STANDARD_LADDER],
};

export const jokerHoldem: Variant = {
  rules: { ...STANDARD_RULES, id: 'joker-holdem', deck: () => deckWithJokers(1), ranking: jokerRanking },
  name: "Joker Hold'em",
  tagline: 'One wild Joker in the deck. Five of a kind beats a royal flush.',
  howToPlay: [
    'The deck has 53 cards: the usual 52 plus one Joker.',
    'A Joker in your hand is wild for you: it counts as any card you need, picked automatically for your best hand.',
    'A Joker on the board is wild for everyone, and each player can use it as a different card.',
    'Four of a kind plus the Joker is five of a kind, the best hand in the game. It beats a royal flush; five aces beat five kings.',
    'At showdown each hand shows which card the Joker became.',
  ],
  feltLabel: "JOKER HOLD'EM",
  seats: { min: 2, max: 6 },
};
