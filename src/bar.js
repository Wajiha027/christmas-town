// The floating bar and its hints. The bar leaves when the mouse has been still for a moment and is back the instant it moves.
// A hint appears only when it helps: when something new can be done, and never again once it has been done.
const STILL = 2600;

export function createBar() {
  const page = document.documentElement, place = document.getElementById('place'), bar = document.querySelector('.bar'), key = { on: false };
  let until = 0, name = '', shown = '', mode = '', since = 0, idle = 0, x = -1, y = -1;
  const done = { look: false, walk: false, throw: false, ride: false };
  const wake = (ms = STILL) => { until = Math.max(until, performance.now() + ms); page.classList.remove('quiet'); };
  addEventListener('pointermove', (e) => { if (e.clientX === x && e.clientY === y) return; x = e.clientX; y = e.clientY; wake(); }); // browsers also send moves when only the page changed
  addEventListener('pointerdown', () => wake());
  bar.addEventListener('focusin', () => { key.on = !!bar.querySelector(':focus-visible'); wake(); });
  bar.addEventListener('focusout', () => { key.on = false; });

  let count = 0, walked = 0, seen = 0, was = 0; // seen: how long the present hint has been up
  function hint(s, now) {
    const { play } = s;
    if (play.looked || play.clicked || play.zoomed) done.look = true;
    if (play.threw) done.throw = true;
    if (play.mode !== mode) { mode = play.mode; since = now; walked = 0; play.looked = false; }
    if (s.tour || play.held) return '';
    if (mode === 'walk') { if (s.walked > 1) walked += count; if (walked > 1.5) done.walk = true; return done.walk || now - since < 1200 ? '' : 'Arrow keys or WASD to walk, Shift to run'; }
    if (mode === 'ride') { if (play.looked || now - since > 9000) done.ride = true; return done.ride || now - since < 2600 ? '' : 'Drag to look round'; }
    if (!s.still) { idle = now; return ''; }
    if (play.over && !done.throw) return 'Pick them up and throw them';
    return done.look || now - idle < 1800 ? '' : 'Drag to turn, click a house to visit';
  }
  return {
    wake, done,
    say(text) { name = text || ''; }, // the tour's place names
    step(s) {
      const now = performance.now(); count = Math.min(0.1, (now - was) / 1000); was = now;
      if (s.opening !== page.classList.contains('was')) { page.classList.toggle('was', s.opening); wake(s.opening ? 4000 : 6000); }
      page.classList.toggle('quiet', now > until && !key.on);
      let text = name || (s.opening ? '' : hint(s, now));
      if (!name && text && text === shown) { seen += count; if (seen > 9 && text.startsWith('Drag to turn')) done.look = true; } else if (text !== shown) seen = 0;
      if (text !== shown) { shown = text; if (text) place.textContent = text; place.classList.toggle('on', !!text); }
    },
  };
}
