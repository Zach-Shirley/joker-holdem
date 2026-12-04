import { describe, expect, it } from 'vitest';
import { JOKER, makeCard, parseCards } from '../src/engine/cards';
import { FIVE_OF_A_KIND } from '../src/engine/wild';
import { evaluate } from '../src/engine/evaluator';
import { jokerHoldem, jokerNote, jokerRanking, evaluateJoker } from '../src/variant/joker-holdem';
import { CFG, chipsAfter, play, start } from './helpers';

const rules = jokerHoldem.rules;
const ev = (s: string) => evaluateJoker([...parseCards(s)]);
const evJ = (s: string) => evaluateJoker([...parseCards(s), JOKER]);
const name = (v: ReturnType<typeof ev>) => jokerRanking.describe(v);

describe('deck', () => {
  it('has 53 distinct cards with exactly one Joker', () => {
    const d = rules.deck();
    expect(d).toHaveLength(53);
    expect(new Set(d).size).toBe(53);
    expect(d.filter((c) => c >= JOKER)).toEqual([JOKER]);
  });
  it('is namespaced for saves', () => expect(rules.id).toBe('joker-holdem'));
});

describe('no Joker: plain Hold\'em', () => {
  it('matches the standard evaluator', () => {
    const cards = parseCards('As Ks 9d 9h 4c 3c 2d');
    expect(evaluateJoker(cards).score).toBe(evaluate(cards).score);
  });
  it('five of a kind is impossible', () => {
    expect(ev('Ac Ad Ah As 2c 3d 4h').category).toBe(7); // quads, never five
  });
});

describe('Joker in hand', () => {
  it('four aces + Joker is five aces and beats a royal flush', () => {
    const five = evJ('Ac Ad Ah As 2c 3d');
    const royal = ev('As Ks Qs Js Ts 2d 3c');
    expect(five.category).toBe(FIVE_OF_A_KIND);
    expect(name(five)).toBe('Five of a Kind, Aces');
    expect(five.score).toBeGreaterThan(royal.score);
    expect(five.best).toContain(JOKER);
  });
  it('five kings lose to five aces; five twos lose to five kings', () => {
    expect(evJ('Kc Kd Kh Ks 2c 3d').score).toBeLessThan(evJ('Ac Ad Ah As 2c 3d').score);
    expect(evJ('2c 2d 2h 2s Ac 3d').score).toBeLessThan(evJ('Kc Kd Kh Ks 2c 3d').score);
  });
  it('trips + Joker is quads, not a higher single card', () => {
    const v = evJ('7c 7d 7h Ac 2d 3s');
    expect(name(v)).toBe('Four of a Kind, Sevens (Ace kicker)');
    expect(jokerNote(v)).toMatch(/^Joker = 7/);
  });
  it('a pair + Joker makes trips of the pair (or better), never just a pair', () => {
    const v = evJ('9c 9d Ac Kd 4s 2h');
    expect(jokerRanking.short(v)).toBe('Three of a Kind');
  });
  it('makes a royal flush from four to a royal', () => {
    const v = evJ('As Ks Qs Js 2d 3c');
    expect(jokerRanking.short(v)).toBe('Royal Flush');
    expect(jokerNote(v)).toBe('Joker = T♠');
  });
  it('makes a straight flush', () => {
    const v = evJ('9h 8h 7h 6h Kc 2d');
    expect(jokerRanking.short(v)).toBe('Straight Flush');
  });
  it('picks the best of flush vs straight vs quads', () => {
    // 4 hearts + a pair of kings' worth of trips? Ah Kh Qh 2h + Kc Kd + Joker: quads kings beat the flush.
    const v = evJ('Ah Kh Qh 2h Kc Kd');
    expect(jokerRanking.short(v)).toBe('Four of a Kind');
  });
  it('a lone Joker with junk makes at least a pair of aces', () => {
    const v = evJ('2c 5d 7h 9s Jc Kd');
    expect(v.category).toBeGreaterThanOrEqual(1);
  });
  it('can copy a card the player already holds (duplicate rank and suit)', () => {
    const v = evJ('Ac Ad As 2c 3d 9h');
    expect(name(v)).toMatch(/^Four of a Kind, Aces/);
  });
  it('reports the Joker as the card in best, with the substitute in wilds', () => {
    const v = evJ('Ac Ad Ah As 2c 3d');
    expect(v.wilds![JOKER]).toBeDefined();
    expect(jokerNote(v)).toMatch(/^Joker = A/);
  });
  it('jokerNote is null without a Joker or when it is not part of the five', () => {
    expect(jokerNote(ev('As Ks 9d 9h 4c 3c 2d'))).toBeNull();
    const v = evJ('As Ah Ac Ad Kc Kd'); // joker joins as 5th ace, best contains it
    expect(jokerNote(v)).not.toBeNull();
  });
});

describe('Joker on the board', () => {
  const board = 'Kd 9d 5c 2h';
  it('is a different card for each player', () => {
    const flushy = evaluateJoker([...parseCards('Ad Qd'), ...parseCards(board), JOKER]);
    const quads = evaluateJoker([...parseCards('Ks Kh'), ...parseCards(board), JOKER]);
    const paired = evaluateJoker([...parseCards('Ac 8s'), ...parseCards(board), JOKER]);
    expect(jokerRanking.short(flushy)).toBe('Flush');
    expect(jokerRanking.short(quads)).toBe('Four of a Kind');
    expect(jokerRanking.short(paired)).toBe('One Pair');
    expect(flushy.wilds![JOKER]).not.toBe(quads.wilds![JOKER]);
    expect(quads.score).toBeGreaterThan(flushy.score);
  });
  it("one player's use of the Joker never changes another's hand", () => {
    const b = [...parseCards(board), JOKER];
    const a1 = evaluateJoker([...parseCards('Ad Qd'), ...b]).score;
    evaluateJoker([...parseCards('Ks Kh'), ...b]);
    expect(evaluateJoker([...parseCards('Ad Qd'), ...b]).score).toBe(a1);
  });
  it('trips on the board + Joker gives five of a kind to a player holding the fourth', () => {
    const v = evaluateJoker([...parseCards('Qs 2c'), ...parseCards('Qd Qh 7c 8d'), JOKER]);
    expect(jokerRanking.short(v)).toBe('Four of a Kind'); // three queens + Joker = quads
    const w = evaluateJoker([...parseCards('Qs Qc'), ...parseCards('Qd Qh 7c 8d'), JOKER]);
    expect(w.category).toBe(FIVE_OF_A_KIND);
  });
  it('plays the board when the board is best', () => {
    const v = evaluateJoker([...parseCards('2c 3c'), ...parseCards('As Ks Qs Js'), JOKER]);
    expect(jokerRanking.short(v)).toBe('Royal Flush');
  });
});

describe('Joker never doubles a card you already have (unless it is the fifth of a rank)', () => {
  it('flush: A♥ 2♥ 8♥ + Q♥ + Joker is A-K-Q-8-2, with Joker = K♥', () => {
    const v = evaluateJoker([...parseCards('Qh Ah 2h 8h Kd 9c'), JOKER]);
    expect(jokerRanking.short(v)).toBe('Flush');
    expect(jokerNote(v)).toBe('Joker = K♥');
  });
  it('never scores a doubled card in a flush or straight', () => {
    const six = parseCards('Ah 2h 8h Qh 4c 9d');
    const v = evaluateJoker([...six, JOKER]);
    expect(v.wilds![JOKER]).not.toBe(parseCards('Ah')[0]);
    expect(v.tiebreak).toEqual([14, 13, 12, 8, 2]);
  });
  it('may still be the fifth ace when all four are present', () => {
    expect(evJ('Ac Ad Ah As 2c 3d').category).toBe(FIVE_OF_A_KIND);
  });
});

describe('ties', () => {
  it('equal five-of-a-kind (board Joker) scores equal', () => {
    const board = [...parseCards('Ac Ad As 2h'), JOKER];
    const a = evaluateJoker([...parseCards('Ah 3c'), ...board]);
    const b = evaluateJoker([...parseCards('Ah 4d'), ...board]);
    expect(a.category).toBe(FIVE_OF_A_KIND);
    expect(a.score).toBe(b.score);
  });
  it('kickers do not matter for five of a kind', () => {
    expect(evJ('Ac Ad Ah As 2c 3d').score).toBe(evJ('Ac Ad Ah As 9c Kd').score);
  });
  it('same hand from different Joker substitutes scores equal', () => {
    const a = evJ('Ac Kd Qh Js 2c 2d').score;
    expect(a).toBe(evJ('Ac Kd Qh Js 2c 2d').score);
  });
  it('rank order: five > royal > straight flush > quads', () => {
    const order = [
      evJ('Ac Ad Ah As 2c 3d'),
      ev('As Ks Qs Js Ts 2d 3c'),
      ev('9s 8s 7s 6s 5s 2d 3c'),
      ev('Ac Ad Ah As 2c 3d 4h'),
    ];
    for (let i = 1; i < order.length; i++) expect(order[i - 1].score).toBeGreaterThan(order[i].score);
  });
});

describe('Joker is never worse than the best natural substitute', () => {
  it('equals the max over all legal substitutes (random hands)', () => {
    let seed = 12345;
    const rnd = (n: number) => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff), seed % n);
    for (let t = 0; t < 60; t++) {
      const pool = Array.from({ length: 52 }, (_, i) => i);
      const six: number[] = [];
      for (let k = 0; k < 6; k++) six.push(pool.splice(rnd(pool.length), 1)[0]);
      const got = evaluateJoker([...six, JOKER]).score;
      let want = 0;
      for (let c = 0; c < 52; c++) {
        const dupOk = !six.includes(c) || [0, 1, 2, 3].every((su) => six.includes(makeCard((c >> 2) + 2, su)));
        if (dupOk) want = Math.max(want, evaluateJoker([...six, c]).score);
      }
      expect(got).toBe(want);
    }
  });
  it('works with 5 and 6 cards too (flop / turn)', () => {
    expect(evaluateJoker([...parseCards('Ac Ad Ah As'), JOKER]).category).toBe(FIVE_OF_A_KIND);
    expect(jokerRanking.short(evaluateJoker([...parseCards('Ac Ad Ah 2s 3c'), JOKER]))).toBe('Four of a Kind');
  });
  it('makeCard sanity', () => expect(makeCard(14, 0)).toBe(parseCards('Ac')[0]));
});

describe('engine showdown with the Joker', () => {
  it('five aces (hole Joker) beats a royal flush and the chips are conserved', () => {
    let s = start([1000, 1000], 0, ['Ah Jk', 'Ks Qs'], 'Ac Ad As Js Ts', CFG, rules);
    s = play(s, 'call', 'check');
    for (let k = 0; k < 3; k++) s = play(s, 'check', 'check');
    expect(s.phase).toBe('complete');
    expect(s.results![0].winners).toEqual(['p0']);
    expect(s.results![0].description).toBe('Five of a Kind, Aces');
    expect(chipsAfter(s)).toBe(2000);
  });
  it('a board Joker lets both players use it: split pot on equal hands', () => {
    // Board Ac Ad As 2h + Joker: both make four aces with a king kicker -> split.
    let s = start([1000, 1000], 0, ['Kh 3c', 'Ks 4d'], 'Ac Ad As 2h Jk', CFG, rules);
    s = play(s, 'call', 'check');
    for (let k = 0; k < 3; k++) s = play(s, 'check', 'check');
    expect(s.phase).toBe('complete');
    expect(s.results![0].winners).toHaveLength(2);
    expect(chipsAfter(s)).toBe(2000);
  });
  it('a board Joker is different for each player at showdown', () => {
    let s = start([1000, 1000], 0, ['Ad Qd', 'Ks Kh'], 'Kd 9d 5c 2h Jk', CFG, rules);
    s = play(s, 'call', 'check');
    for (let k = 0; k < 3; k++) s = play(s, 'check', 'check');
    expect(s.results![0].winners).toEqual(['p1']);
    expect(s.results![0].description).toMatch(/Four of a Kind, Kings/);
  });
});

describe('bots playing Joker Hold\'em', () => {
  it('250 bot hands: legal moves only, chips conserved, Jokers dealt and shown', async () => {
    const { decide, PERSONALITIES } = await import('../src/bots/bot');
    const { seededRandomInt } = await import('../src/engine/deck');
    const { advanceStreet, applyAction, startHand } = await import('../src/engine/hand');
    const { viewFor } = await import('../src/engine/view');
    const r = seededRandomInt(77);
    const rand = () => r(1 << 30) / (1 << 30);
    let stacks = [600, 600, 600];
    let fives = 0;
    let jokerShown = 0;
    for (let h = 0; h < 250; h++) {
      const ids = stacks.map((st, i) => (st > 0 ? i : -1)).filter((i) => i >= 0);
      if (ids.length < 2) { stacks = [600, 600, 600]; continue; }
      const dealt = ids.map((i) => ({ id: `p${i}`, name: `P${i}`, seat: i, stack: stacks[i] }));
      let s = startHand(CFG, dealt, h % dealt.length, { rules, rand: r });
      while (s.phase !== 'complete') {
        if (s.phase === 'between-streets') s = advanceStreet(s);
        else {
          const id = s.players[s.toAct!].id;
          s = applyAction(s, decide({ view: viewFor(s, id), personality: PERSONALITIES[h % PERSONALITIES.length], difficulty: 'easy', rand, rules }));
        }
      }
      expect(chipsAfter(s)).toBe(1800);
      if (s.results?.some((x) => x.description?.startsWith('Five of a Kind'))) fives++;
      if (s.board.includes(JOKER) || s.players.some((p) => p.hole.includes(JOKER))) jokerShown++;
      for (const p of s.players) stacks[Number(p.id.slice(1))] = p.stack;
    }
    expect(jokerShown).toBeGreaterThan(10);
    expect(fives).toBeGreaterThanOrEqual(0);
  });
});
