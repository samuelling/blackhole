// gamepad.js: a controller in the hand (PS5 DualSense, Xbox, anything the browser gives the standard layout).
// The left stick walks, and how far you push it is how fast: a lean is a stroll, half way is the ordinary walk, all the way is a run.
// The right stick looks. Everything else is a button doing what a key or the mouse already does: a button press is sent on as that
// key (or as the click), and what the keys mean is decided where it always was. MAP below is the whole of it, and the controls sheet
// (help.js) prints its rows from the same table.
//
// The layout is one idea per part of the controller, the same whatever you are doing:
//   the triggers   what is in your hands: R2 uses it (the click, the gun's trigger, the sight), L2 is its second (a void, the aim, finer)
//   ✕ ○            your legs: jump, crouch. (With a list or a piece of work open, ○ is "back": it closes it or puts it away.)
//   □ △            the thing in hand's own two: reload and put down, work the fix, dig up and the list, hearting and more stone
//                  (with nothing in hand, △ is Brodie: his lessons, or yes to what he is offering; □ is the pointer, for what was made for a mouse)
//   the d-pad      the tool belt: ↑ gun, → sextant, ↓ trowel, ← build. The one in your hands, pressed again, goes away; another takes its
//                  place. (With a stone held the d-pad is the stone's: farther, nearer, tip, roll. ○ puts the work away first.)
//   L1             held, on foot: the d-pad and the four buttons are gestures, R3 sees yourself, Create is night. (With a stone held, L1 and R1 turn it.)
//   R1             held, on foot: talk, in a room
//   the sticks     pressed: R3 vaporizes the junk you look at. L3 is left alone on foot, since half of us press it to run.
//   Create         the space view, everywhere.   Options   the control map (padmap.js; held: full screen).   The touch pad's click: see yourself.
// Nothing that matters is on the PS / Guide button: the computer usually keeps that one for itself.
//
// Standard layout: 0 cross/A  1 circle/B  2 square/X  3 triangle/Y  4 L1  5 R1  6 L2  7 R2  8 create/view  9 options/menu
//                  10 L3  11 R3  12-15 d-pad up down left right  16 PS/guide  17 touchpad
const NAMES = { ps: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options', 'L3', 'R3', 'D-pad ↑', 'D-pad ↓', 'D-pad ←', 'D-pad →', 'PS', 'Touchpad'],
  xb: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS', 'D-pad ↑', 'D-pad ↓', 'D-pad ←', 'D-pad →', 'Guide', 'Share'] };
// each: [button, what it sends, what to call it]. 'click' is the mouse's click; 'help' the controls sheet; 'tool:x' the tool belt (main.js: belt);
// a code is that key (held while the button is). '+' after a code: it repeats while held. A button written 'L2+n' is button n with L2 held.
// In a build, L2 held is otherwise Shift for whatever else is pressed (finer turns).
const LEGS = [[0, 'Space', 'jump · stand up'], [1, 'KeyC', 'crouch · hold: lie down and crawl']];
const BELT = (gun, sextant, trowel) => [[12, 'tool:gun', gun || 'a gun: pick up the one you look at · draw yours'], [15, 'tool:sextant', sextant || 'the sextant: pick it up · take it out'],
  [13, 'tool:trowel', trowel || 'the trowel: the plant list'], [14, 'tool:build', 'build: a stint of wall, or a free build where you stand']];
const FOOT = [[5, 'Backquote', 'hold: talk (in a room)'], [17, 'Shift+KeyV', 'see yourself from outside']];
const STONE = [[4, 'KeyQ', 'turn it left, an eighth'], [5, 'KeyE', 'turn it right, an eighth'], [6, 'shift', 'hold: finer turns'], [12, 'Equal+', 'farther'], [13, 'Minus+', 'nearer'], [14, 'KeyR', 'tip it'], [15, 'KeyV', 'roll it']];
export const MAP = {
  any: [[9, 'help', 'the control map · held: full screen'], [8, 'KeyZ', 'the space view'], [16, 'Shift+KeyG', 'the room panel (if the computer lets the button through)']],
  walk: [[7, 'click', 'evaporate the void you look at · lift a loose stone'], [6, 'KeyE', 'open a void ahead of you'], ...LEGS, [11, 'KeyX', 'vaporize the junk you look at'], [3, 'brodie', 'Brodie: what he can teach · “yes” to what he is offering'], [2, 'ptr:open', 'the pointer: Settings, the room, anything on screen made for a mouse'], ...BELT(), ...FOOT],
  armed: [[7, 'KeyK', 'fire (hold, for the automatics)'], [6, 'KeyL', 'hold: aim'], [2, 'KeyR', 'reload'], [3, 'Shift+KeyQ', 'put the gun down'], ...LEGS, [11, 'KeyX', 'vaporize the junk you look at'],
    ...BELT('put the gun away · swap it for the one you look at'), ...FOOT],
  sextant: [[7, 'KeyK', 'take the sight'], [6, 'KeyL', 'hold: put it to your eye'], [2, 'KeyR', 'work the fix'], [0, 'Space', 'jump · let go of the tree'], LEGS[1], ...BELT('', 'put the sextant away'), ...FOOT],
  plant: [[7, 'click', 'plant where the ring is'], [2, 'KeyX', 'dig up the plant you look at'], [3, 'KeyP', 'the plant list: choose another'], ...LEGS, ...BELT('', '', 'trowel down'), ...FOOT],
  list: [[12, 'ArrowUp+', 'up the list'], [13, 'ArrowDown+', 'down the list'], [14, 'ArrowLeft', 'the kind before'], [15, 'ArrowRight', 'the next kind'], [0, 'Enter', 'take that one: the trowel is in your hand'], [1, 'KeyP', 'close the list']],
  build: [[7, 'click', 'lift the stone you look at (it hangs where you look) · set it down'], ...STONE, [0, 'Space', 'hold: bear down on it'], [1, 'KeyP', 'put the work away, as it stands'], ['L2+1', 'Enter', 'twice: finish the stint'],
    [2, 'KeyH', 'hearting'], [3, 'KeyN', 'more stone'], ['L2+3', 'Backspace', 'take back the last stone'], [10, 'KeyG', 'hold: pass through the other stones'], [11, 'KeyT', 'length into the wall'], ['L2+11', 'KeyC', 'on edge']],
  free: [[7, 'click', 'lift the piece you look at · let it go'], ...STONE, [2, 'KeyJ', 'stick it where the green line shows'], ['L2+2', 'Shift+KeyJ', 'unglue it'], [1, 'KeyP', 'put the work away'],
    [3, 'KeyN', 'more stone'], ['L2+3', 'Backspace', 'take back the last piece'], [10, 'KeyG', 'hold: pass through the other pieces']],
  space: [[1, 'KeyZ', 'back inside']],
  down: [[0, 'KeyE', 'get up, here'], [1, 'KeyG', 'get up, at the gate']],   // shot down, in a room: you choose when
  sheet: [[1, 'close', 'close the sheet']],
  map: [[4, 'map:prev', 'the thing before'], [5, 'map:next', 'the next thing'], [14, 'map:prev', 'the thing before'], [15, 'map:next', 'the next thing'], [1, 'map:close', 'close the map'], [3, 'map:sheet', 'every control, written out'], [2, 'map:pointer', 'the pointer: Settings and the rest']],   // the control map (padmap.js)
  // the pointer out (padcursor.js): the left stick moves it, the right stick scrolls what is under it
  pointer: [[0, 'ptr:click', 'press what the pointer is on'], [7, 'ptr:click', 'press what the pointer is on'], [1, 'ptr:close', 'put the pointer away, and close what was open'], [14, 'ptr:less+', 'a slider under it: down a little'], [15, 'ptr:more+', 'a slider under it: up a little']],
  brodie: [[14, 'ArrowLeft', 'along his buttons'], [15, 'ArrowRight', 'along his buttons'], [12, 'ArrowUp', 'along his buttons'], [13, 'ArrowDown', 'along his buttons'], [0, 'Enter', 'press the one lit'], [1, 'brodie', 'close him'], [3, 'brodie', 'close him']],
  // L1 held, on foot: gestures, and three small things (seeing yourself is here as well as on the touch pad, for the controllers without one)
  L1: [[12, 'Digit1', 'wave'], [13, 'Digit2', 'bow'], [15, 'Digit3', 'beckon'], [14, 'Digit4', 'this way'], [0, 'Digit5', 'nod'], [3, 'Digit6', 'arms up'], [2, 'Digit7', 'laugh'], [1, 'Digit8', 'dance'],
    [11, 'Shift+KeyV', 'see yourself from outside'], [8, 'KeyT', 'night / live time'], [10, 'KeyH', 'hide your name tag from the others, or show it (in a room)']],
};
const ONFOOT = { walk: 1, armed: 1, sextant: 1, plant: 1 };

/** o: { context(): a key of MAP ('walk', 'armed', 'sextant', 'plant', 'list', 'build', 'free', 'space', 'down', 'sheet', 'map', 'pointer', 'brodie'), key(code, down, shift, repeat), click(), help(), tool(name): the tool belt, brodie(), map(what), ptr(what): the pointer,
 *       start(), started(): bool, hint(text), full(), triggerAt(): how far R2 is pulled to count (0..1) } */
export function createGamepad(o) {
  const was = [], rep = {}, sent = {}; let optAt = 0, index = -1, kind = 'ps', seen = false, used = false;
  const st = { mx: 0, mz: 0, mag: 0, lx: 0, ly: 0, zoom: 0, on: false };
  addEventListener('gamepadconnected', e => { index = e.gamepad.index; kind = /xbox|xinput|microsoft/i.test(e.gamepad.id) ? 'xb' : 'ps'; if (!seen) { seen = true; o.hint && o.hint(`controller connected · ${NAMES[kind][9]}: the map of its controls`); } });
  addEventListener('gamepaddisconnected', e => { if (e.gamepad.index === index) { index = -1; release(); } });
  function release() { for (const k of Object.keys(sent)) { const s = sent[k]; delete sent[k]; if (s.code) o.key(s.code, false, s.shift, false); } was.length = 0; }
  const dead = (x, y, d) => { const m = Math.hypot(x, y); if (m < d) return [0, 0, 0]; const k = Math.min(1, (m - d) / (1 - d)); return [x / m * k, y / m * k, k]; };
  /** Read the controller. Returns the sticks: mx, mz (which way to walk, unit) and mag (how hard, 0..1); lx, ly (look, already curved); zoom (-1..1). */
  function poll(dt, t) {
    st.mx = st.mz = st.mag = st.lx = st.ly = st.zoom = 0; st.on = false;
    const pads = navigator.getGamepads ? navigator.getGamepads() : []; let gp = index >= 0 ? pads[index] : null;
    if (!gp) { for (const p of pads) if (p && p.connected && p.buttons.length >= 10) { gp = p; index = p.index; break; } }
    if (!gp) return st;
    // the triggers count as pulled where a real one breaks (R2 at the gun's break, set by the trigger effect: haptics.js), and let go a little short of it
    const at = o.triggerAt ? o.triggerAt() : 0.5;
    const b = i => { const q = gp.buttons[i]; if (!q) return false; if ((i === 6 || i === 7) && q.value > 0) { const th = i === 7 ? at : 0.5; return q.value > (was[i] ? th - 0.08 : th); } return q.pressed || q.value > 0.5; }, ax = gp.axes;
    const [x, y, m] = dead(ax[0] || 0, ax[1] || 0, 0.16), [rx, ry] = dead(ax[2] || 0, ax[3] || 0, 0.14);
    if (m > 0) { st.mx = x / m; st.mz = -y / m; st.mag = m; used = true; }
    const curve = v => v * (0.35 + 0.65 * Math.abs(v)); st.lx = curve(rx); st.ly = curve(ry); if (rx || ry) used = true;
    st.on = used;
    if (!o.started()) { if (gp.buttons.some((q, i) => i < 4 && q.pressed) && !was.some(Boolean)) o.start(); for (let i = 0; i < gp.buttons.length; i++) was[i] = b(i); return st; }
    const ctx = o.context(), map = (MAP[ctx] || []).concat(ctx === 'sheet' || ctx === 'map' || ctx === 'pointer' ? MAP.any.slice(0, 1) : MAP.any), l2 = b(6), l1 = b(4) && ONFOOT[ctx], shift = l2 && (ctx === 'build' || ctx === 'free');
    if (ctx === 'space') st.zoom = (gp.buttons[7] ? gp.buttons[7].value : 0) - (gp.buttons[6] ? gp.buttons[6].value : 0);
    if (optAt && t - optAt >= 0.5 && b(9)) { optAt = 0; if (o.full) o.full(); }   // Options held half a second: full screen
    for (let i = 0; i < gp.buttons.length; i++) {
      const down = b(i), w = !!was[i]; was[i] = down;
      if (down === w && !(down && rep[i])) continue;
      // which row: with L1 held on foot, the gesture layer's; with L2 held, a chord's ('L2+n') if this place has one; else the button's own
      const lay = l1 && i !== 4 ? MAP.L1.find(r => r[0] === i) : null, chord = !lay && l2 ? map.find(r => r[0] === 'L2+' + i) : null, row = lay || chord || map.find(r => r[0] === i);
      if (!down) { const s = sent[i]; delete sent[i]; delete rep[i]; if (s && s.code) o.key(s.code, false, s.shift, false);
        if (i === 9 && optAt) { if (t - optAt < 0.5) o.help(); optAt = 0; }   // Options let go quickly: the sheet (held, it was full screen)
        continue; }   // what went down comes up, whatever you are doing by now
      if (!row) continue; used = true;
      let act = row[1], sh = shift && !chord; const again = act.endsWith('+'); if (again) act = act.slice(0, -1);
      if (act.startsWith('Shift+')) { act = act.slice(6); sh = true; }
      if (w) { if (t < rep[i]) continue; rep[i] = t + 0.13; if (act.startsWith('ptr:')) { if (o.ptr) o.ptr(act.slice(4)); } else o.key(act, true, sh, true); continue; }       // held: a repeat
      if (act === 'click') o.click(); else if (act === 'help') optAt = t; else if (act === 'close') o.help(); else if (act === 'brodie') { if (o.brodie) o.brodie(); } else if (act.startsWith('map:')) { if (o.map) o.map(act.slice(4)); } else if (act.startsWith('ptr:')) { if (o.ptr) o.ptr(act.slice(4)); if (again) rep[i] = t + 0.4; } else if (act.startsWith('tool:')) { if (o.tool) o.tool(act.slice(5)); } else if (act !== 'shift') { o.key(act, true, sh, false); sent[i] = { code: act, shift: sh }; if (again) rep[i] = t + 0.32; }
    }
    return st;
  }
  return { poll, get connected() { return index >= 0; }, get pad() { const p = index >= 0 && navigator.getGamepads ? navigator.getGamepads()[index] : null; return p || null; }, get used() { return used; }, get kind() { return kind; }, names: () => NAMES[kind], MAP,
    /** A row's button, by name: 'L2 + △' for a chord. with: a layer's button to put in front (4 for the L1 layer). */
    label(id, wth) { const N = NAMES[kind]; if (typeof id === 'string') { const m = /^L2\+(\d+)$/.exec(id); return m ? `${N[6]} + ${N[+m[1]] || 'button ' + m[1]}` : id; } return (wth != null ? N[wth] + ' + ' : '') + (N[id] || 'button ' + id); } };
}
