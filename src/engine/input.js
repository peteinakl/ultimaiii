// Keyboard input: normalizes keys and forwards them to the active mode.
const KEYMAP = {
  ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT',
  ' ': 'SPACE', Enter: 'ENTER', Escape: 'ESC', Backspace: 'BACK',
};

export function initInput(handler) {
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    let key = KEYMAP[e.key];
    if (!key) {
      if (e.key.length === 1) key = e.key.toUpperCase();
      else return;
    }
    e.preventDefault();
    handler(key, e.key);
  });
}
