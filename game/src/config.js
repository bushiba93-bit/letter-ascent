// The five mountains of Letter Ascent. Each mountain is a word ladder: start
// at the foot word, change exactly one letter per step, and reach the summit
// word. `par` is the shortest possible number of steps (checked by
// breadth-first search over the word list). `frozen` names the letter
// positions (0-based) that are iced over for the whole mountain: a guess may
// not change them. Every shortest path below respects its freeze.
export const MOUNTAINS = [
  {
    name: 'First Steps',
    tag: 'Learn the ropes',
    foot: 'COLD',
    summit: 'WARM',
    par: 4,
    frozen: [],
    path: ['COLD', 'CORD', 'CARD', 'WARD', 'WARM'],
    blurb: 'Cold hands, warm heart. Four steps to the top.',
  },
  {
    name: 'Heartbreak Hill',
    tag: 'The E is frozen',
    foot: 'LOVE',
    summit: 'HATE',
    par: 4,
    frozen: [3],
    path: ['LOVE', 'LONE', 'LANE', 'LATE', 'HATE'],
    blurb: 'Love turns, one letter at a time. The final E never thaws.',
  },
  {
    name: 'Encore',
    tag: 'The N is frozen',
    foot: 'SONG',
    summit: 'TUNE',
    par: 4,
    frozen: [2],
    path: ['SONG', 'LONG', 'LONE', 'TONE', 'TUNE'],
    blurb: 'From a song to a tune. The N holds the melody together.',
  },
  {
    name: 'Pet Peak',
    tag: 'The S is frozen',
    foot: 'CATS',
    summit: 'DOGS',
    par: 3,
    frozen: [3],
    path: ['CATS', 'COTS', 'DOTS', 'DOGS'],
    blurb: 'Short and steep. Cats become dogs in three steps.',
  },
  {
    name: 'Everest',
    tag: 'The I is frozen',
    foot: 'FISH',
    summit: 'BIRD',
    par: 6,
    frozen: [1],
    path: ['FISH', 'FIST', 'MIST', 'MINT', 'MIND', 'BIND', 'BIRD'],
    blurb: 'Six steps from sea to sky. Save your grapple for this one.',
  },
];

export const STEP_POINTS = 10; // points per valid step
export const MOUNTAIN_BASE = 100; // points for reaching a summit
export const PAR_BONUS = 25; // per step under par
export const HINT_COST = 25; // points per hint
export const MOUNTAIN_MIN = 50; // a finished mountain never scores below this

// Stars for a mountain: 3 at par or better, 2 within par + 2, else 1.
export function starsFor(steps, par) {
  if (steps <= par) return 3;
  if (steps <= par + 2) return 2;
  return 1;
}
