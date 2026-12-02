// The renderer: every pixel the player sees, as DOM. No game rules here —
// it reads the world's state and the small UI state main.js keeps (the
// typed letters, the feedback line, which screen is up) and paints them.
import { MOUNTAINS } from './config.js';
import {
  ACTION_BACKSPACE,
  ACTION_CONFIRM,
  ACTION_GRAPPLE,
  ACTION_HINT,
  ACTION_NEXT,
  ACTION_RESTART,
  ACTION_START,
} from './input.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_MOUNTAIN = 'mountain';
export const SCREEN_FINAL = 'final';

const KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

function esc(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function starRow(stars, total = 3) {
  let out = '';
  for (let i = 0; i < total; i += 1) out += i < stars ? '★' : '☆';
  return out;
}

// One letter tile. `frozen` marks an iced-over position, `filled` a typed
// letter, `dim` a letter that is only a placeholder.
function tile(letter, { frozen = false, filled = false, dim = false } = {}) {
  const cls = ['tile'];
  if (frozen) cls.push('frozen');
  if (filled) cls.push('filled');
  if (dim) cls.push('dim');
  const mark = frozen ? '<span class="flake">❄</span>' : '';
  return `<span class="${cls.join(' ')}">${mark}${esc(letter || '')}</span>`;
}

function wordTiles(word, frozenPositions) {
  return `<div class="tiles" role="text" aria-label="${esc(word)}">${[...word]
    .map((letter, i) => tile(letter, { frozen: frozenPositions.includes(i), filled: true }))
    .join('')}</div>`;
}

function typedTiles(typed, length, frozenPositions) {
  const letters = [...typed.padEnd(length, ' ')];
  return `<div class="tiles typed">${letters
    .map((letter, i) => tile(letter.trim(), {
      frozen: frozenPositions.includes(i),
      filled: letter !== ' ',
      dim: letter === ' ',
    }))
    .join('')}</div>`;
}

function keyboard() {
  const rows = KEY_ROWS.map(
    (row) => `<div class="keyrow">${[...row]
      .map((letter) => `<button type="button" class="key" data-letter="${letter}">${letter}</button>`)
      .join('')}</div>`,
  ).join('');
  return `<div class="keyboard">${rows}<div class="keyrow">
    <button type="button" class="key wide" data-action="${ACTION_BACKSPACE}">⌫ Delete</button>
    <button type="button" class="key wide enter" data-action="${ACTION_CONFIRM}">⏎ Guess</button>
  </div></div>`;
}

function trailList(game) {
  const m = game.mountain();
  const steps = game.state.trail.map((word, i) => {
    const isCurrent = i === game.state.trail.length - 1;
    return `<li class="${isCurrent ? 'current' : ''}">${i === 0 ? '⛺' : '·'} ${esc(word)}</li>`;
  }).join('');
  const parNote = game.state.steps <= m.par
    ? `${m.par - game.state.steps} step${m.par - game.state.steps === 1 ? '' : 's'} to spare`
    : `${game.state.steps - m.par} over par`;
  return `<section class="panel trail" aria-label="Trail">
    <h2>${esc(m.name)} <span class="tag">${esc(m.tag)}</span></h2>
    <p class="blurb">${esc(m.blurb)}</p>
    <ol class="trail-list">${steps}</ol>
    <p class="summit-line">▲ Summit: <strong>${esc(m.summit)}</strong> · par ${m.par} · ${parNote}</p>
  </section>`;
}

function sidePanel(game, ui) {
  const m = game.mountain();
  const stars = game.state.mountainStars.map((s) => starRow(s)).join(' ');
  return `<section class="panel side" aria-label="Score">
    <div class="score-big">${game.state.score}<span> pts</span></div>
    <p>Mountain ${game.state.mountainIndex + 1} of ${MOUNTAINS.length}</p>
    <p>Steps: <strong>${game.state.steps}</strong> · Par: <strong>${m.par}</strong></p>
    <p>Best streak: <strong>${game.state.bestStreak}</strong></p>
    <p class="stars-line">${stars || 'No summits yet'}</p>
    <div class="actions">
      <button type="button" data-action="${ACTION_HINT}">💡 Hint (−25)</button>
      <button type="button" data-action="${ACTION_GRAPPLE}" ${game.state.grappleUsed || game.state.grappleArmed ? 'disabled' : ''}>${game.state.grappleArmed ? '🪝 Grapple armed!' : '🪝 Grapple (change 2)'}</button>
      <button type="button" data-action="${ACTION_RESTART}">↺ Restart mountain</button>
    </div>
    <p class="keys-help">Type letters · Enter to guess · H hint · G grapple · Esc restart</p>
  </section>`;
}

function feedbackLine(ui) {
  const kind = ui.feedbackKind || '';
  return `<p class="feedback ${kind}" role="status">${esc(ui.feedback || 'Type a word one letter away from the one above.')}</p>`;
}

function titleScreen(game, ui) {
  const rows = MOUNTAINS.map((m, i) => `<li>
      <span class="m-num">${i + 1}</span>
      <span class="m-name">${esc(m.name)}</span>
      <span class="m-route">${esc(m.foot)} → ${esc(m.summit)}</span>
      <span class="m-par">par ${m.par}</span>
      <span class="m-tag">${esc(m.tag)}</span>
    </li>`).join('');
  return `<main class="screen title-screen">
    <header class="hero">
      ${ui.snow || ''}
      <h1>LETTER ASCENT</h1>
      <p class="subtitle">Climb five word mountains. Change one letter per step. Reach the summit.</p>
    </header>
    <section class="howto panel">
      <h2>How to play</h2>
      <ol>
        <li><strong>Start at the foot word</strong> — e.g. COLD, at the bottom of the mountain.</li>
        <li><strong>Guess a real word one letter away</strong> — COLD → CORD → CARD → WARD → WARM.</li>
        <li><strong>❄ Frozen letters can't change.</strong> The iced tile stays put all mountain.</li>
        <li><strong>🪝 Grapple</strong>, once per mountain, lets one step change two letters.</li>
        <li><strong>💡 Hint</strong> reveals the next rung of the shortest path (−25 pts).</li>
        <li>Reach the summit in par steps for <strong>★★★</strong>. Five summits, one final score.</li>
      </ol>
    </section>
    <section class="panel mountains">
      <h2>The five mountains</h2>
      <ol class="mountain-list">${rows}</ol>
    </section>
    <button type="button" class="big-start" data-action="${ACTION_START}">▶ Start climbing</button>
    <p class="foot-note">Keyboard and mouse · No install · No network · Best score ${ui.best}</p>
  </main>`;
}

function playScreen(game, ui) {
  const m = game.mountain();
  return `<main class="screen play-screen">
    <header class="topbar">
      <div class="brand">▲ LETTER ASCENT</div>
      <div class="mountain-title">${esc(m.name)} <span>· ${esc(m.foot)} → ${esc(m.summit)}</span></div>
      <div class="score-chip">${game.state.score} pts</div>
    </header>
    <div class="layout">
      ${trailList(game)}
      <section class="panel center">
        <p class="label">You are here</p>
        ${wordTiles(game.state.current, m.frozen)}
        <p class="label">Your next step</p>
        ${typedTiles(ui.typed, game.state.current.length, m.frozen)}
        ${feedbackLine(ui)}
        ${keyboard()}
        ${game.state.grappleArmed ? '<p class="grapple-note">🪝 Grapple armed — your next guess may change two letters.</p>' : ''}
        ${ui.hintWord ? `<p class="hint-note">💡 The shortest path continues: <strong>${esc(ui.hintWord)}</strong></p>` : ''}
      </section>
      ${sidePanel(game, ui)}
    </div>
  </main>`;
}

function mountainScreen(game, ui) {
  const m = game.mountain();
  const stars = game.state.mountainStars[game.state.mountainIndex];
  const score = game.state.mountainScores[game.state.mountainIndex];
  const last = game.state.mountainIndex + 1 >= MOUNTAINS.length;
  return `<main class="screen overlay-screen">
    <section class="panel overlay">
      <p class="summit-flag">▲ 🏁 SUMMIT!</p>
      <h1>${esc(m.summit)}</h1>
      <p class="stars-big">${starRow(stars)}</p>
      <p>${esc(m.name)} climbed in <strong>${game.state.steps}</strong> steps (par ${m.par}) — <strong>${score} pts</strong></p>
      <p>Total score: <strong>${game.state.score} pts</strong> · ${game.totalStars()} ★ of ${MOUNTAINS.length * 3}</p>
      <button type="button" class="big-start" data-action="${ACTION_NEXT}">${last ? '🏆 See your final score' : `▶ Next mountain: ${esc(MOUNTAINS[game.state.mountainIndex + 1].name)}`}</button>
    </section>
  </main>`;
}

function finalScreen(game, ui) {
  const rows = MOUNTAINS.map((m, i) => `<li>
      <span class="m-num">${i + 1}</span>
      <span class="m-name">${esc(m.name)}</span>
      <span class="m-route">${esc(m.foot)} → ${esc(m.summit)}</span>
      <span class="m-stars">${starRow(game.state.mountainStars[i] ?? 0)}</span>
      <span class="m-score">${game.state.mountainScores[i] ?? 0} pts</span>
    </li>`).join('');
  const best = Math.max(ui.best, game.state.score);
  return `<main class="screen overlay-screen">
    <section class="panel overlay">
      <p class="summit-flag">🏆 ALL FIVE SUMMITS!</p>
      <h1>${game.state.score} pts</h1>
      <p class="stars-big">${starRow(game.totalStars(), MOUNTAINS.length * 3)}</p>
      <p>${game.totalStars()} stars of ${MOUNTAINS.length * 3} · Best streak ${game.state.bestStreak} · Best score ${best}</p>
      <ol class="mountain-list">${rows}</ol>
      <button type="button" class="big-start" data-action="${ACTION_START}">↺ Climb again</button>
      <p class="foot-note">Letter Ascent — five word mountains, one letter at a time.</p>
    </section>
  </main>`;
}

export function createRenderer(root, statusEl) {
  function render(game, ui) {
    let html;
    if (ui.screen === SCREEN_TITLE) html = titleScreen(game, ui);
    else if (ui.screen === SCREEN_MOUNTAIN) html = mountainScreen(game, ui);
    else if (ui.screen === SCREEN_FINAL) html = finalScreen(game, ui);
    else html = playScreen(game, ui);
    root.innerHTML = html;
    if (statusEl) statusEl.textContent = ui.feedback || '';
  }

  return { render };
}

