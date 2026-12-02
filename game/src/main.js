// Boot and the one loop: input goes to the world, the renderer paints what
// is there. The game moves between four screens: title, play, mountain done
// and final. ?seed=N fixes the decorative snow; ?shot=start|play|climb|end
// (with &seed=N) stages that scene instead of starting fresh, paints it
// and sets window.__shotReady for a screenshot.
import { MOUNTAINS } from './config.js';
import { createRandom } from './random.js';
import {
  GUESS_FROZEN,
  GUESS_NOT_WORD,
  GUESS_NO_CHANGE,
  GUESS_OK,
  GUESS_REPEAT,
  GUESS_TOO_MANY_CHANGES,
  GUESS_WRONG_LENGTH,
  createGame,
} from './world.js';
import {
  ACTION_BACKSPACE,
  ACTION_CONFIRM,
  ACTION_GRAPPLE,
  ACTION_HINT,
  ACTION_NEXT,
  ACTION_RESTART,
  ACTION_START,
  createInput,
} from './input.js';
import {
  SCREEN_FINAL,
  SCREEN_MOUNTAIN,
  SCREEN_PLAY,
  SCREEN_TITLE,
  createRenderer,
} from './render.js';
import { stageShot } from './shots.js';

const BEST_KEY = 'letter-ascent-best';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const random = createRandom(seed);

const app = document.getElementById('app');
const status = document.getElementById('status');
const renderer = createRenderer(app, status);

let game = createGame();
const ui = {
  screen: SCREEN_TITLE,
  typed: '',
  feedback: '',
  feedbackKind: '',
  hintWord: '',
  best: readBest(),
};

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

// A little seeded snow on the title screen, so it never looks flat.
function snow() {
  const flakes = [];
  for (let i = 0; i < 24; i += 1) {
    flakes.push(`<span class="flake-bg" style="left:${(random() * 100).toFixed(1)}%;top:${(random() * 100).toFixed(1)}%;font-size:${(10 + random() * 14).toFixed(0)}px">❄</span>`);
  }
  return flakes.join('');
}

ui.snow = snow();

function paint() {
  renderer.render(game, ui);
}

function say(text, kind = '') {
  ui.feedback = text;
  ui.feedbackKind = kind;
}

function startGame() {
  game = createGame();
  ui.screen = SCREEN_PLAY;
  ui.typed = '';
  ui.hintWord = '';
  say('Type a word one letter away from COLD.');
}

function onLetter(letter) {
  if (ui.screen !== SCREEN_PLAY) return;
  if (ui.typed.length >= game.state.current.length) return;
  ui.typed += letter;
  paint();
}

function onGuess() {
  if (ui.typed.length === 0) {
    say('Type a word first — one letter away from the one above.');
    paint();
    return;
  }
  const word = ui.typed;
  const result = game.guess(word);
  ui.typed = '';
  ui.hintWord = '';
  const m = game.mountain();
  if (result.result === GUESS_OK) {
    if (result.reached) {
      ui.screen = SCREEN_MOUNTAIN;
      say('');
      if (game.state.mountainIndex + 1 >= MOUNTAINS.length) saveBest(Math.max(ui.best, game.state.score));
    } else {
      const left = m.par - game.state.steps;
      say(
        `Nice climb! ${result.guess} (+10) — ${left > 0 ? `${left} step${left === 1 ? '' : 's'} left to par.` : 'par beaten!'}`,
        'good',
      );
    }
  } else if (result.result === GUESS_NOT_WORD) {
    say(`"${result.guess}" isn't in the dictionary. Try another word.`, 'bad');
  } else if (result.result === GUESS_WRONG_LENGTH) {
    say(`That word has ${word.length} letters — this mountain uses ${game.state.current.length}.`, 'bad');
  } else if (result.result === GUESS_NO_CHANGE) {
    say(`That's the word you're standing on. Change a letter!`, 'bad');
  } else if (result.result === GUESS_TOO_MANY_CHANGES) {
    say(`Change exactly one letter (or two with the grapple). You changed ${result.changes}.`, 'bad');
  } else if (result.result === GUESS_FROZEN) {
    say(`❄ That letter is frozen — position ${result.pos + 1} never thaws on this mountain.`, 'bad');
  } else if (result.result === GUESS_REPEAT) {
    say(`${result.guess} is already on your trail.`, 'bad');
  }
  paint();
}

function onHint() {
  if (ui.screen !== SCREEN_PLAY) return;
  const word = game.hint();
  if (!word) {
    say('No hint — you are already on the summit path.');
    paint();
    return;
  }
  ui.hintWord = word;
  say(`💡 Hint: the shortest path continues with ${word} (−25 pts).`);
  paint();
}

function onGrapple() {
  if (ui.screen !== SCREEN_PLAY) return;
  if (game.state.grappleUsed) {
    say('Grapple already used on this mountain.');
  } else if (game.armGrapple()) {
    say('🪝 Grapple armed — your next guess may change two letters.');
  }
  paint();
}

function onRestart() {
  if (ui.screen !== SCREEN_PLAY) return;
  game.restartMountain();
  ui.typed = '';
  ui.hintWord = '';
  say('Mountain restarted. Back at the foot word.');
  paint();
}

function onNext() {
  if (ui.screen !== SCREEN_MOUNTAIN) return;
  const last = game.state.mountainIndex + 1 >= MOUNTAINS.length;
  game.nextMountain();
  ui.typed = '';
  ui.hintWord = '';
  if (last || game.state.finished) {
    ui.screen = SCREEN_FINAL;
    ui.best = Math.max(ui.best, game.state.score);
    saveBest(ui.best);
  } else {
    ui.screen = SCREEN_PLAY;
    say(`Mountain ${game.state.mountainIndex + 1}: ${game.mountain().foot} → ${game.mountain().summit}.`);
  }
  paint();
}

function onAction(action) {
  if (action === ACTION_START) {
    if (ui.screen === SCREEN_TITLE || ui.screen === SCREEN_FINAL) startGame();
    else if (ui.screen === SCREEN_MOUNTAIN) onNext();
  } else if (action === ACTION_NEXT) onNext();
  else if (action === ACTION_CONFIRM) {
    if (ui.screen === SCREEN_PLAY) onGuess();
    else if (ui.screen === SCREEN_MOUNTAIN) onNext();
    else if (ui.screen === SCREEN_TITLE || ui.screen === SCREEN_FINAL) startGame();
  } else if (action === ACTION_BACKSPACE) {
    if (ui.screen === SCREEN_PLAY) {
      ui.typed = ui.typed.slice(0, -1);
      paint();
    }
  } else if (action === ACTION_HINT) onHint();
  else if (action === ACTION_GRAPPLE) onGrapple();
  else if (action === ACTION_RESTART) onRestart();
  else paint();
}

const input = createInput({
  letter: onLetter,
  action: onAction,
});
input.attach();
app.addEventListener('click', input.onClick);

if (shot) {
  try {
    stageShot(game, ui, shot);
  } catch (err) {
    ui.screen = SCREEN_TITLE;
    say(`Staging failed: ${err.message}`, 'bad');
  }
}
paint();
if (shot) {
  paint();
  window.__shotReady = true;
}
