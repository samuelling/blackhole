// help.js: every control in the garden, on one sheet. ? (or / or F1, or the "controls" button) opens it; Esc or ? again closes it.
// It opens on what you are doing: the sections for where you are now (at the wall, a free build, planting, out in space, in a room)
// come first and are marked, and the rest follow. One list, kept here, so the sheet and the game cannot drift apart unnoticed:
// when a key changes in main.js, walling.js, planter.js or multi.js, change it here.

const K = (...k) => k;   // a row: [keys..., what it does]; a key written 'a|b' is drawn as two caps that do the same thing
const SECTIONS = [
  { id: 'walk', title: 'Walking and looking', rows: [
    K('W|A|S|D', 'arrows', 'walk'), K('Shift', 'run'), K('Space', 'jump (gravity here is a little under half the Earth’s) · stand up'), K('C', 'crouch, or stand · hold it: lie down and crawl (into long grass to hide)'), K('climb', 'walk into a tree trunk and keep going: W up, S down, A D round it, Space lets go'), K('mouse', 'look · click the garden first to take the pointer, Esc gives it back'),
    K('Shift+V', 'see yourself from outside'), K('Z', 'the space view: the whole bubble from outside'), K('F', 'full screen'),
    K('I', 'talk to Brodie, the little sphere at your shoulder: company, and lessons (“teach me…”)'), K('O', 'settings'), K('M', 'sound on / off'), K('Shift+F', 'frame rate'), K('?', 'this sheet') ] },
  { id: 'gesture', title: 'Gestures and bearing', rows: [
    K('1', 'wave'), K('2', 'bow'), K('3', 'beckon'), K('4', 'this way'), K('5', 'nod'), K('6', 'arms up'), K('7', 'laugh'), K('8', 'dance'), K('9', 'chicken dance'), K('0', 'stretch'),
    K('Shift+G', 'the room panel: more gestures, how you carry yourself, your suit and its colours') ] },
  { id: 'voids', title: 'Voids', rows: [
    K('E', 'open a void ahead of you'), K('click', 'on a void: evaporate it'), K('X', 'looking at a piece of junk: vaporize it for good') ] },
  { id: 'time', title: 'Time and seasons', rows: [
    K('T', 'night / live time of day'), K('Y', 'season speed: paused, then faster each press'), K('R', 'replant the garden (it fills in over about three years)'),
    K('sliders', 'the bar below: day of the year, and hour of the day') ] },
  { id: 'wall', title: 'Building the wall', note: 'A pegged-out stint of the dry stone wall. Stone comes in a pile; what you set stays. A length east of the gate stands already, stepping down to the footings: take it up there, or begin any stint. Standing wall is bedded in and comes down as it went up: a stone lifts when nothing rests on it, copes first. Stones are handled as with Ultrahand. Brodie will teach it a stone at a time: I, then “teach me”.', rows: [
    K('B', 'at a stint: begin it, take it up again, or join whoever is working it · at a finished one, twice: open it again, to take it down or mend it'),
    K('click', 'lift the stone you point at: it hangs where you look · click again and it is set down, straight below'),
    K('wheel', '-|=', 'nearer / farther'), K('Q|E', 'turn it an eighth · R tip · V roll · with Shift, a twenty-fourth'),
    K('T', 'turn its length into the wall'), K('C', 'stand it on edge (a cope)'),
    K('Space', 'hold: bear down on it'), K('G', 'hold: pass through the other stones'),
    K('H', 'hearting: pour small stone into the middle'), K('N', 'more stone'), K('Backspace', 'undo the last stone'),
    K('P', 'put the stint away, as it stands'), K('Enter', 'twice: finish the stint · what stands is fixed') ] },
  { id: 'guns', title: 'Guns', note: 'Betamax\'s guns come through the wormhole when the Shred Hole sends them (its Arsenal shelf): they land by the junk heap. For now there are crates of them too: the whole arsenal just inside the gate, a marksman\'s crate in the wood, a heavy crate in the east field, a close-quarters crate on the west lawn. Crouched you shoot steadier, lying down steadier still; up a tree, with a rifle, you sit on a branch.', rows: [
    K('Q', 'pick up the gun you look at (swapping for yours) · draw or put away your own'), K('Shift+Q', 'put it down'),
    K('click', 'fire (hold, for the automatics)'), K('right button', 'aim · the CSASS has a 12× scope (hold your breath: crouch, lie down, or sit in a tree)'), K('R', 'reload'),
    K('rounds', 'leave craters and holes and throw real debris; shoot through a plant and it\'s gone (Settings → Garden puts the garden\'s own back); cut through a tree you planted and it falls; lamps can be shot out'),
    K('in a room', 'others can be shot, and so can you: hits flinch you, hole your suit (it leaks) and crack your visor; down at nothing left, you choose when to get up: E here, G at the gate (Settings → Garden turns being shot off for you)') ] },
  { id: 'stars', title: 'Star navigation', note: 'The first step to getting the ship\'s nav back. The sky is the real one. The Shred Hole fabricates a bubble sextant (its Instruments shelf): it comes through the wormhole and lands by the junk heap.', rows: [
    K('N', 'pick up the sextant · take it out · put it away'), K('right button', 'or L: hold it to your eye (the navigator\'s stars are named)'),
    K('click', 'or K: take the sight, with the cross on a star and the bubble settled in its ring'), K('R', 'work the fix, once you have three different stars · well apart round the sky is best'),
    K('climb first', 'near the ground the stars swim in the haze (tens of miles of error); from 15 m up a tree, a few'),
    K('the chart', 'each star gives one line you must be on; where they cross is the ship\'s position') ] },
  { id: 'free', title: 'Free builds (Ultrahand)', note: 'Anywhere off the wall line: build with stone from the heaps and with the Shred Hole\'s junk, as with Ultrahand in Tears of the Kingdom.', rows: [
    K('B', 'away from the wall: start a free build where you stand, or take up the one that is there'),
    K('click', 'lift from the stone heaps, the junk heap, or the build · it hangs where you look · click lets it go'),
    K('wheel', '-|=', 'nearer / farther'), K('Q|E', 'turn it an eighth · R tip · V roll · with Shift, a twenty-fourth'),
    K('J', 'stick it where the green line shows: it is pulled in, welded, and you hold the lot'), K('shake', 'swing it side to side, fast: it comes apart'), K('Shift+J', 'unglue it'),
    K('G', 'hold: pass through the other pieces'), K('N', 'bring a pile of stone'), K('P', 'put the build away') ] },
  { id: 'plant', title: 'Planting', rows: [
    K('P', 'the plant list · choose one and the trowel is in your hand'), K('arrows', 'with the list open: up and down it, left and right through its kinds · Enter takes the one lit'), K('click', 'plant where the ring is (red: not there)'),
    K('X', 'trowel in hand: dig up the plant you are looking at · the garden\'s own plants too'), K('Q', 'trowel down') ] },
  { id: 'space', title: 'The space view', rows: [
    K('Z', 'go out, and come back inside'), K('drag', 'turn the view round the bubble'), K('wheel', 'nearer / farther') ] },
  { id: 'room', title: 'Together', note: 'Up to six of you in one garden: that of whoever was in the room first.', rows: [
    K('Shift+G', 'the room: name, suit, colours, who is here'), K('H', 'hide your name tag from the others (or not) · lying down hides it anyway'), K('`', 'hold to talk (or tick open mic in the room panel)'),
    K('B', 'at a place someone else is building: join them') ] },
];
const TOUCH = [   // by touch: the words are those on the screen's buttons (touchui.js), so change them together
  { id: 'walk', title: 'Walking and looking', rows: [K('left thumb', 'walk: anywhere on the left half · push further and you run'), K('right thumb', 'look: anywhere on the right half · a drag that starts on a button looks too'), K('jump', 'the big button'), K('crouch', 'and then “lie down” (crawl into long grass to hide) · “stand” gets you up'),
    K('climb', 'walk into a tree trunk and keep pushing: the stick goes up, down and round it · “let go” drops you'), K('☰', 'the menu, top left: plant, build, space view, see yourself, gestures, the time of day, the season, sound, settings'), K('top right', 'the way back out of whatever you are in'),
    K('Brodie', 'tap him to talk: company, and lessons (“teach me…”)')] },
  { id: 'voids', title: 'Voids', rows: [K('void', 'or a double tap on the right: a new one, ahead of you'), K('tap', 'on a void: evaporate it')] },
  { id: 'offers', title: 'Things you come across', note: 'When there is something to do where you stand, or with what the dot in the middle is on, a button says what: take the gun out of a crate, lift this stone, vaporize this piece of junk, carry on this wall. A stone can also simply be tapped.', rows: [] },
  { id: 'plant', title: 'Planting', rows: [K('☰|plant', 'the list: pick one, and the trowel is in your hand'), K('tap', 'the ground: plant it there · or look at the place, and “plant”'), K('dig up', 'the plant you look at · the garden’s own too'), K('done planting', 'top right')] },
  { id: 'wall', title: 'Building the wall', note: 'A length east of the gate stands already, stepping down to its footings: walk to its end to carry it on, or begin any length that is pegged out. A finished one opens again with ☰ “build”, twice: it comes down from the top, copes first.', rows: [
    K('tap', 'a stone: lift it (or put the ring on it, and “lift”) · tap again, or “set down”: the suit sets it straight below'), K('far|near', 'or spread and pinch two fingers'), K('round pad', 'left and right turn it an eighth, up and down tip it · or twist two fingers'), K('length in', 'its length into the wall, as a waller sets it'),
    K('hearting', 'pours small stone into the middle'), K('undo', 'takes back the last stone'), K('⋯', 'in hand: on edge (a cope), roll, bear down, pass through, fine turns · empty-handed: more stone, and finish (twice: what stands is fixed)'), K('put away', 'top right: leaves it as it stands')] },
  { id: 'free', title: 'Free builds (Ultrahand)', note: 'Anywhere off the wall line, with stone from the heaps and the Shred Hole’s junk.', rows: [K('☰|build', 'a free build where you stand, or the one that is there'), K('tap', 'a stone or a piece of junk: lift it · “let go” leaves it'), K('stick', 'where the green line shows: it is pulled in and welded, and you hold the lot'), K('shake', 'swing it side to side, fast: it comes apart'), K('⋯', 'roll, pass through, unglue, fine turns · empty-handed: more stone, glue')] },
  { id: 'guns', title: 'Guns', rows: [K('take', 'at a crate (one is just inside the gate), or at a gun on the ground'), K('fire', 'hold it, and slide your thumb to aim as you go'), K('aim', 'tap: to your eye · tap again: down'), K('reload', 'fills it'), K('put away', 'top right · a long press leaves it on the ground')] },
  { id: 'stars', title: 'Star navigation', note: 'The Shred Hole fabricates a bubble sextant; it lands by the junk heap. Climb a tree first: near the ground the stars swim in the haze.', rows: [K('☰|sextant', 'takes it out, on a clear night'), K('raise', 'to your eye · “lower” brings it down'), K('sight', 'with the cross on a named star and the bubble settled'), K('fix', 'once you have three different stars, well apart round the sky')] },
  { id: 'space', title: 'The space view', rows: [K('one finger', 'turns the view round the bubble'), K('two', 'spread to come nearer, pinch to go farther'), K('back inside', 'top right')] },
  { id: 'room', title: 'Together', note: 'Up to six of you in one garden: that of whoever was in the room first.', rows: [K('☰|together', 'a room, your name, your suit and its colours'), K('microphone', 'beside the menu, in a room: tap for on and off, or hold to talk')] },
  { id: 'phone', title: 'Your phone', rows: [K('full screen', 'in the menu · on an iPhone it shows how to put the garden on your Home Screen, where it opens with no Safari round it'), K('sideways', 'the garden is played with the phone on its side; the title page, and anything you type in, is as happy upright')] },
];

const CSS = `
#help { position:fixed; inset:0; z-index:30; display:none; align-items:center; justify-content:center; background:rgba(4,5,8,.45); pointer-events:auto; }
#help.on { display:flex; }
#help .sheet { width:min(920px, calc(100vw - 28px)); max-height:min(86vh, 820px); overflow:auto; box-sizing:border-box; font-family:'IBM Plex Mono',ui-monospace,Menlo,monospace; font-size:11px; line-height:1.5;
  letter-spacing:.04em; color:var(--ink,#e9e4da); background:rgba(8,10,14,.9); border:1px solid rgba(233,228,218,.18); border-radius:14px; padding:18px 20px 16px;
  backdrop-filter:blur(10px); -webkit-backdrop-filter:blur(10px); }
#help h2 { font:400 22px 'Cormorant Garamond',Georgia,serif; letter-spacing:.02em; margin:0; }
#help .top { display:flex; align-items:baseline; gap:12px; margin-bottom:6px; } #help .top span { color:var(--dim,#9a958c); font-size:10px; flex:1; }
#help .x { background:none; border:1px solid rgba(233,228,218,.2); color:var(--dim,#9a958c); border-radius:999px; font:inherit; padding:4px 10px; cursor:pointer; }
#help .cols { columns:2; column-gap:26px; } @media (max-width:700px) { #help .cols { columns:1; } }
#help section { break-inside:avoid; margin:12px 0 0; padding:10px 12px 8px; border:1px solid transparent; border-radius:10px; }
#help section.now { border-color:rgba(120,235,255,.4); background:rgba(120,235,255,.05); }
#help h3 { font-size:9px; letter-spacing:.22em; text-transform:uppercase; color:var(--dim,#9a958c); margin:0 0 6px; font-weight:400; }
#help section.now h3 { color:#bff6ff; } #help section.now h3::after { content:' · now'; }
#help .note { color:var(--dim,#9a958c); margin:0 0 6px; font-size:10px; }
#help .hr { display:flex; gap:10px; align-items:baseline; padding:2px 0; } #help .hk { flex:0 0 auto; min-width:92px; display:flex; flex-wrap:wrap; gap:3px; max-width:150px; }
#help kbd { font:inherit; font-size:10px; color:var(--ink,#e9e4da); padding:1px 6px; border:1px solid rgba(233,228,218,.3); border-bottom-width:2px; border-radius:5px; background:rgba(255,255,255,.05); white-space:nowrap; }
#help .hw { color:#cfcabf; flex:1; }
`;

/** o: { isTouch, context(): Set of section ids that are 'now', pad(): the connected controller (gamepad.js) or null, onToggle(open) } */
export function createHelp(o) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const el = document.createElement('div'); el.id = 'help'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'controls'); document.body.append(el);
  let isOpen = false;
  const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const caps = k => k.split('|').map(x => `<kbd>${esc(x)}</kbd>`).join('');
  function render() {
    const now = o.context ? o.context() : new Set(), pd = o.pad ? o.pad() : null; let list = (o.isTouch ? TOUCH : SECTIONS).slice();
    if (pd) {   // a controller is connected: its buttons, from the same table it is read by (gamepad.js)
      const N = pd.names(), M = pd.MAP, rows = (k, wth) => M[k].map(r => K(pd.label(r[0], wth), r[2]));
      const stone = ' A DualSense connected in Settings → Garden → Controller also gives the touch pad: a finger up and down sends the stone farther or nearer, across turns it, two fingers tip and roll it.';
      const pads = [{ id: 'pad', title: 'Controller', note: 'One idea for each part of it, whatever you are doing. The triggers are what is in your hands: R2 uses it, L2 is its second. ✕ and ○ are your legs (with a list or a piece of work open, ○ is “back”). □ and △ belong to the thing in hand. The d-pad is the tool belt: gun up, sextant right, trowel down, build left; the one you hold, pressed again, goes away. Hold L1 for gestures. Options shows all of this as a drawing of the controller. It rumbles (Settings → Garden → Controller), and a DualSense connected there also gets each gun’s trigger pull and your glow on its light bar.',
        rows: [K('left stick', 'walk · a lean strolls, half way is the ordinary walk, all the way runs'), K('right stick', 'look · with this sheet up: read down it'), ...rows('any')], now: true },
        { id: 'pad-walk', title: 'Controller: walking, hands empty', note: 'With Brodie’s panel open the d-pad goes along his buttons, ' + N[0] + ' presses the one lit, ' + N[1] + ' closes him. (Talking to him wants a keyboard.)', rows: rows('walk'), now: now.has('walk') && !now.has('stars') && !now.has('armed') },
        { id: 'pad-gest', title: 'Controller: gestures (hold ' + N[4] + ', on foot)', rows: rows('L1', 4), now: now.has('walk') || now.has('plant') },
        { id: 'pad-armed', title: 'Controller: with a gun', note: 'Shot down, in a room: ' + N[0] + ' gets you up where you lie, ' + N[1] + ' at the gate.', rows: rows('armed'), now: now.has('armed') },
        { id: 'pad-stars', title: 'Controller: with the sextant', rows: rows('sextant'), now: now.has('stars') },
        { id: 'pad-plant', title: 'Controller: planting', note: 'With the list open: the d-pad goes up and down it and across its kinds, ' + N[0] + ' takes the one lit, ' + N[1] + ' closes it.', rows: rows('plant'), now: now.has('plant') },
        { id: 'pad-build', title: 'Controller: building a wall', note: 'With a stone work open the d-pad and the bumpers are the stone’s.' + stone, rows: rows('build'), now: now.has('wall') },
        { id: 'pad-free', title: 'Controller: free builds (Ultrahand)', note: 'As at the wall, with glue.', rows: rows('free'), now: now.has('free') },
        { id: 'pad-ptr', title: 'Controller: the pointer', note: 'For what was made for a mouse: Settings, the room panel, the buttons along the bottom. ' + N[2] + ' with empty hands brings it out (or ' + N[9] + ', then ' + N[2] + ', from anywhere); it comes out by itself when Settings opens. The left stick moves it; the right stick scrolls what is under it.', rows: rows('pointer'), now: false },
        { id: 'pad-space', title: 'Controller: the space view', rows: [K('right stick', 'turn the view round the bubble'), K(N[6], N[7], 'farther / nearer'), ...rows('space')], now: now.has('space') }];
      for (const q of pads) if (q.now) now.add(q.id);
      list = pd.used ? pads.concat(list) : list.concat(pads);
    }
    list.sort((a, b) => (now.has(b.id) ? 1 : 0) - (now.has(a.id) ? 1 : 0));   // what you are doing first; the rest in their own order
    el.innerHTML = `<div class="sheet"><div class="top"><h2>Controls</h2><span>${o.isTouch ? 'touch' : pd ? 'keys, mouse and controller' : 'keys and mouse'} · what you are doing now comes first</span><button class="x" data-x>${o.isTouch ? 'close' : 'close · Esc'}</button></div><div class="cols">`
      + list.map(s => `<section class="${now.has(s.id) ? 'now' : ''}"><h3>${esc(s.title)}</h3>${s.note ? `<p class="note">${esc(s.note)}</p>` : ''}`
        + s.rows.map(r => `<div class="hr"><span class="hk">${r.slice(0, -1).map(caps).join('')}</span><span class="hw">${esc(r[r.length - 1])}</span></div>`).join('') + '</section>').join('')
      + '</div></div>';
  }
  function open() { if (isOpen) return; isOpen = true; render(); el.classList.add('on'); try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* no pointer to give back */ } o.onToggle && o.onToggle(true); }
  function close() { if (!isOpen) return; isOpen = false; el.classList.remove('on'); o.onToggle && o.onToggle(false); }
  el.addEventListener('mousedown', e => { e.stopPropagation(); if (e.target === el || e.target.closest('[data-x]')) close(); });
  el.addEventListener('click', e => e.stopPropagation()); el.addEventListener('wheel', e => e.stopPropagation(), { passive: true });
  for (const ev of ['touchstart', 'touchmove', 'touchend']) el.addEventListener(ev, e => { e.stopPropagation(); if (ev === 'touchend' && (e.target === el || e.target.closest('[data-x]'))) close(); }, { passive: true });
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; const t = e.target; if (t && (t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || (t.tagName === 'INPUT' && !/^(range|button|checkbox)$/.test(t.type)))) return;
    if (e.code === 'Slash' || e.code === 'F1') { if (o.ready && !o.ready()) return; e.preventDefault(); e.stopImmediatePropagation(); isOpen ? close() : open(); }
    else if (isOpen && e.code === 'Escape') { e.stopImmediatePropagation(); close(); }
    else if (isOpen && !/^(Shift|Control|Alt|Meta)/.test(e.code)) e.stopImmediatePropagation();   // with the sheet up, keys do nothing in the garden
  }, true);
  return { open, close, toggle() { isOpen ? close() : open(); }, get isOpen() { return isOpen; }, scroll(d) { const s = el.querySelector('.sheet'); if (s) s.scrollTop += d; }, sections: SECTIONS, touch: TOUCH };
}
