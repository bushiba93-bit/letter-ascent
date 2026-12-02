// Keyboard and mouse input: physical keys plus the on-screen keyboard the
// renderer builds. Calls the callbacks the main loop passes in; knows
// nothing about screens or scoring.
export const ACTION_CONFIRM = 'confirm';
export const ACTION_BACKSPACE = 'backspace';
export const ACTION_HINT = 'hint';
export const ACTION_GRAPPLE = 'grapple';
export const ACTION_RESTART = 'restart';
export const ACTION_NEXT = 'next';
export const ACTION_START = 'start';

export function createInput(callbacks) {
  function onKey(event) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (/^[a-zA-Z]$/.test(key)) {
      callbacks.letter(key.toUpperCase());
      return;
    }
    if (key === 'Enter') callbacks.action(ACTION_CONFIRM);
    else if (key === 'Backspace') callbacks.action(ACTION_BACKSPACE);
    else if (key === 'Escape') callbacks.action(ACTION_RESTART);
    else if (key === 'h' || key === 'H') callbacks.action(ACTION_HINT);
    else if (key === 'g' || key === 'G') callbacks.action(ACTION_GRAPPLE);
  }

  function attach() {
    window.addEventListener('keydown', onKey);
  }

  function detach() {
    window.removeEventListener('keydown', onKey);
  }

  // One delegated click handler for every button in the app: buttons carry
  // data-action, letter keys carry data-letter.
  function onClick(event) {
    const letterButton = event.target.closest('[data-letter]');
    if (letterButton) {
      callbacks.letter(letterButton.dataset.letter);
      return;
    }
    const actionButton = event.target.closest('[data-action]');
    if (actionButton) callbacks.action(actionButton.dataset.action);
  }

  return { attach, detach, onClick };
}
