// Staging for screenshots: ?shot=start|play|climb|end (with &seed=N) puts a
// real game into that scene instead of starting fresh, paints it, and sets
// window.__shotReady so a screenshot tool knows the scene is settled.
// Every scene is reached by really playing the game, never by faking state.
import { MOUNTAINS } from './config.js';
import { SCREEN_FINAL, SCREEN_MOUNTAIN, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

// Play a mountain's designed path from its foot to its summit.
function climbPath(game, mountain) {
  for (let i = 1; i < mountain.path.length; i += 1) {
    const result = game.guess(mountain.path[i]);
    if (result.result !== 'ok') throw new Error(`shot staging failed on ${mountain.path[i]}: ${result.result}`);
  }
}

export function stageShot(game, ui, shot) {
  if (shot === 'start') {
    ui.screen = SCREEN_TITLE;
    ui.feedback = '';
    ui.feedbackKind = '';
    return;
  }
  if (shot === 'play') {
    // Mountain 1, one step climbed, the next guess half typed.
    game.guess('CORD');
    ui.screen = SCREEN_PLAY;
    ui.typed = 'WOR';
    ui.feedback = 'Nice climb! CORD — three steps left to WARM.';
    ui.feedbackKind = 'good';
    return;
  }
  if (shot === 'climb') {
    // Mountain 2, two steps climbed, grapple armed, frozen E on show.
    game.nextMountain();
    game.guess('LONE');
    game.guess('LANE');
    game.armGrapple();
    ui.screen = SCREEN_PLAY;
    ui.typed = 'LATE';
    ui.feedback = '🪝 Grapple armed — your next guess may change two letters.';
    ui.feedbackKind = '';
    return;
  }
  if (shot === 'end') {
    // The whole game, climbed mountain by mountain, then the final screen.
    for (let i = 0; i < MOUNTAINS.length; i += 1) {
      climbPath(game, MOUNTAINS[i]);
      game.nextMountain();
    }
    ui.screen = SCREEN_FINAL;
    ui.feedback = '';
    ui.feedbackKind = '';
    return;
  }
  // Unknown shot: just show the title.
  ui.screen = SCREEN_TITLE;
}
