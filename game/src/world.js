// The game's rules and state, with no drawing and no browser in it. A game
// is five mountains; on each, the player climbs from the foot word to the
// summit word by changing exactly one letter per step. `guess()` checks a
// word and answers with what happened, so the caller can show feedback
// without the world knowing about screens.
import { HINT_COST, MOUNTAINS, MOUNTAIN_BASE, MOUNTAIN_MIN, PAR_BONUS, STEP_POINTS, starsFor } from './config.js';
import { WORDS, isWord } from './words.js';

export const GUESS_OK = 'ok';
export const GUESS_NOT_WORD = 'not_word';
export const GUESS_WRONG_LENGTH = 'wrong_length';
export const GUESS_TOO_MANY_CHANGES = 'too_many_changes';
export const GUESS_NO_CHANGE = 'no_change';
export const GUESS_FROZEN = 'frozen';
export const GUESS_REPEAT = 'repeat';

// Words of one length, for the hint search.
const byLength = new Map();
for (const word of WORDS) {
  const list = byLength.get(word.length) ?? [];
  list.push(word);
  byLength.set(word.length, list);
}

// How many positions differ between two same-length words.
export function letterDiff(a, b) {
  let count = 0;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) count += 1;
  }
  return count;
}

// The shortest ladder from `from` to `to`, breadth-first over the word list.
// Answers the words after `from`, in order, or null when no ladder exists.
export function shortestPath(from, to) {
  if (from === to) return [];
  const pool = byLength.get(from.length) ?? [];
  const seen = new Set([from]);
  const queue = [[from]];
  while (queue.length > 0) {
    const path = queue.shift();
    const last = path[path.length - 1];
    for (const word of pool) {
      if (seen.has(word) || letterDiff(last, word) !== 1) continue;
      const next = [...path, word];
      if (word === to) return next.slice(1);
      seen.add(word);
      queue.push(next);
    }
  }
  return null;
}

export function createGame() {
  const state = {
    mountainIndex: 0,
    current: MOUNTAINS[0].foot,
    trail: [MOUNTAINS[0].foot],
    steps: 0,
    hintsUsed: 0,
    grappleUsed: false,
    grappleArmed: false,
    score: 0,
    mountainScores: [],
    mountainStars: [],
    finished: false,
    bestStreak: 0,
    streak: 0,
  };

  function mountain() {
    return MOUNTAINS[state.mountainIndex];
  }

  function checkGuess(raw) {
    const guess = raw.toUpperCase().trim();
    const m = mountain();
    if (guess.length !== state.current.length) return { result: GUESS_WRONG_LENGTH, guess };
    if (!isWord(guess)) return { result: GUESS_NOT_WORD, guess };
    if (guess === state.current) return { result: GUESS_NO_CHANGE, guess };
    const changes = letterDiff(guess, state.current);
    const allowed = state.grappleArmed ? 2 : 1;
    if (changes > allowed) return { result: GUESS_TOO_MANY_CHANGES, guess, changes };
    for (const pos of m.frozen) {
      if (guess[pos] !== state.current[pos]) return { result: GUESS_FROZEN, guess, pos };
    }
    if (state.trail.includes(guess)) return { result: GUESS_REPEAT, guess };
    return { result: GUESS_OK, guess, changes };
  }

  // One guess. Answers { result, ... } and moves the game on a good one.
  function guess(raw) {
    if (state.finished) return { result: GUESS_OK, guess: state.current, done: true };
    const checked = checkGuess(raw);
    if (checked.result !== GUESS_OK) {
      state.streak = 0;
      return checked;
    }
    const wasGrapple = state.grappleArmed && checked.changes === 2;
    if (wasGrapple) {
      state.grappleArmed = false;
      state.grappleUsed = true;
    }
    state.current = checked.guess;
    state.trail.push(checked.guess);
    state.steps += 1;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    state.score += STEP_POINTS;
    const reached = checked.guess === mountain().summit;
    if (reached) {
      const m = mountain();
      // Step points were already added to the running score one by one, so
      // the mountain's extra is base + par bonus - hint cost.
      const extra = MOUNTAIN_BASE + Math.max(0, m.par - state.steps) * PAR_BONUS
        - state.hintsUsed * HINT_COST;
      state.score += extra;
      const mountainScore = Math.max(
        MOUNTAIN_MIN,
        STEP_POINTS * state.steps + extra,
      );
      state.mountainScores.push(mountainScore);
      state.mountainStars.push(starsFor(state.steps, m.par));
    }
    return { ...checked, grapple: wasGrapple, reached, steps: state.steps };
  }

  // Reveal the next rung of the shortest ladder from here to the summit.
  function hint() {
    if (state.finished) return null;
    const path = shortestPath(state.current, mountain().summit);
    if (!path || path.length === 0) return null;
    state.hintsUsed += 1;
    return path[0];
  }

  function armGrapple() {
    if (state.grappleUsed || state.grappleArmed || state.finished) return false;
    state.grappleArmed = true;
    return true;
  }

  function nextMountain() {
    if (state.mountainIndex + 1 >= MOUNTAINS.length) {
      state.finished = true;
      return false;
    }
    state.mountainIndex += 1;
    const m = mountain();
    state.current = m.foot;
    state.trail = [m.foot];
    state.steps = 0;
    state.hintsUsed = 0;
    state.grappleUsed = false;
    state.grappleArmed = false;
    state.streak = 0;
    return true;
  }

  function restartMountain() {
    const m = mountain();
    state.current = m.foot;
    state.trail = [m.foot];
    state.steps = 0;
    state.hintsUsed = 0;
    state.grappleUsed = false;
    state.grappleArmed = false;
    state.streak = 0;
  }

  function totalStars() {
    return state.mountainStars.reduce((sum, s) => sum + s, 0);
  }

  return {
    state,
    mountain,
    checkGuess,
    guess,
    hint,
    armGrapple,
    nextMountain,
    restartMountain,
    totalStars,
  };
}
