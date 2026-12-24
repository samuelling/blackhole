// touchui.js: the garden on an iPhone or an iPad. Fingers have no keys, so everything the keys do is on the screen here, and as little of
// it at a time as will do:
//  - the left thumb has a stick. It rests, faintly, at the bottom left, and comes to wherever on the left half of the screen the thumb lands.
//  - the right thumb drags anywhere on the right half to look. By its corner is one big button and two or three about it: what you can do in
//    what you are doing now, and only that. “⋯” holds the rest of it. A drag that starts on a button looks too, so you can fire and aim.
//  - an offer names itself above the buttons when there is something to do where you are (a crate, a stone, a length of wall) and goes when
//    you do.
//  - at the top right is the way back out of whatever you are in; at the top left the menu, which has everything else.
//  - a phone held upright is asked to turn on its side (no page can turn an iPhone itself), except over a panel you are reading or typing in.
// With a stone in hand there is a round pad to turn and tip it and a rocker for near and far; two fingers do the same (main.js).
//
// Like the controller (gamepad.js), a button sends the key or the click it stands for, so what a key means is still decided in one place.
// The rest of the game's panels are fitted to fingers and to a phone on its side at the foot of the stylesheet here.

const IC = {   // drawn on a 24-unit square, in lines
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', back: '<path d="M9 6l-5 5 5 5M4 11h10a6 6 0 0 1 6 6v1"/>', more: '<g fill="currentColor" stroke="none"><circle cx="5.5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="18.5" cy="12" r="1.8"/></g>',
  jump: '<path d="M12 16.5V4M7 9l5-5 5 5M6 20.5h12"/>', stand: '<circle cx="12" cy="4.6" r="2.1"/><path d="M12 8v7M8.3 11h7.4M12 15l-3 6M12 15l3 6"/>',
  crouch: '<circle cx="13.6" cy="5" r="2.1"/><path d="M12.4 8.4L9.4 13.8h6.2v6.4M9.4 13.8L8.2 18.7 3.8 20.2M11.8 9.8l4.6 1.5"/>', lie: '<circle cx="19" cy="13.8" r="2.1"/><path d="M16 15.3L3.5 18M12 16.1l-2.5-3.6M3.5 21h17"/>', letgo: '<path d="M7 3v18M11 4.5V15M11 15l-2.8-2.8M11 15l2.8-2.8M17 8.5v7"/>',
  void: '<circle cx="12" cy="12" r="3.5" fill="currentColor" stroke="none"/><ellipse cx="12" cy="12" rx="9.6" ry="3.9" transform="rotate(-20 12 12)"/>',
  lift: '<path d="M12 9V2.6M9.2 5.2L12 2.4l2.8 2.8"/><path d="M6 20.5l-1.8-3.9 2.9-3.5 6.2-.7 5 2.3 1.5 3.6-2.3 2.2z"/>', set: '<path d="M12 2.4v6.5M9.2 6.2L12 9l2.8-2.8"/><path d="M6 20.5l-1.8-3.9 2.9-3.5 6.2-.7 5 2.3 1.5 3.6-2.3 2.2z"/>',
  gun: '<path d="M2.8 7.5h18.4v4h-9.4l-1.1 3H7.3L5.9 19H2.9l1.4-6.2-1.5-1.5z"/>', fire: '<circle cx="12" cy="12" r="3.4" fill="currentColor" stroke="none"/><path d="M12 2.5v3.8M12 17.7v3.8M2.5 12h3.8M17.7 12h3.8"/>',
  aim: '<circle cx="12" cy="12" r="7.3"/><path d="M12 2.5v6.3M12 15.2v6.3M2.5 12h6.3M15.2 12h6.3"/>', reload: '<path d="M19.3 12.5a7.3 7.3 0 1 1-2.2-5.7M19.5 3.3v4.2h-4.2"/>',
  sextant: '<path d="M12 4L5.4 18.2a13 13 0 0 0 13.2 0zM12 4l1.7 16"/><circle cx="12" cy="3.7" r="1.2"/>', eye: '<path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.7"/>', lower: '<path d="M6 7l6 6 6-6M5 18.5h14"/>',
  star: '<path d="M12 2.8l2 7.2 7.2 2-7.2 2-2 7.2-2-7.2-7.2-2 7.2-2z"/>', fix: '<path d="M3 18.5L20.5 5M5 4l11 17M2.8 10.5l18.5 2.2"/><circle cx="11" cy="12" r="2.6"/>',
  plant: '<path d="M12 21v-9.5M12 12.5C12 8.3 9.2 5.5 4.3 5.3c0 4.4 2.9 7.2 7.7 7.2zM12 16c0-3.6 2.6-6 7.5-6.2 0 4-2.8 6.2-7.5 6.2z"/>', list: '<path d="M9 6h11M9 12h11M9 18h11"/><g fill="currentColor" stroke="none"><circle cx="4.8" cy="6" r="1.3"/><circle cx="4.8" cy="12" r="1.3"/><circle cx="4.8" cy="18" r="1.3"/></g>',
  dig: '<path d="M12 2.8V13M8.8 2.8h6.4M8 13h8v3.5c0 2.7-2.2 4.3-4 5-1.8-.7-4-2.3-4-5z"/>', build: '<path d="M2.8 5.5h8.7v4.6H2.8zM11.5 5.5h9.7v4.6h-9.7zM2.8 10.1h5.4v4.6H2.8zM8.2 10.1h7.4v4.6H8.2zM15.6 10.1h5.6v4.6h-5.6zM2.8 14.7h9.2v4.6H2.8zM12 14.7h9.2v4.6H12z"/>',
  space: '<circle cx="12" cy="12" r="9"/><path d="M3.7 13.6c3.2 1.3 13.4 1.3 16.6 0M9 13.9V11M9 11a1.9 1.9 0 1 0-.01 0M14.5 13.9v-2"/>', self: '<circle cx="12" cy="8" r="4"/><path d="M4.3 20.5c.8-4.2 3.9-6.3 7.7-6.3s6.9 2.1 7.7 6.3"/>',
  wave: '<path d="M8.2 12.5V6.3a1.5 1.5 0 0 1 3 0v4.9M11.2 10.8V4.6a1.5 1.5 0 0 1 3 0v6.4M14.2 11V6a1.5 1.5 0 0 1 3 0v8.3c0 4.2-2.3 7.1-6 7.1-3 0-4.6-1.4-6.2-4.1l-1.9-3.4a1.5 1.5 0 0 1 2.6-1.5l2.5 2.9"/>',
  brodie: '<circle cx="12" cy="12" r="9"/><path d="M9.2 9v2.6M14.8 9v2.6M5.2 16.2c3 1.5 10.6 1.5 13.6 0"/>', people: '<circle cx="9" cy="8.6" r="3.3"/><path d="M2.8 19.5c.6-3.9 3-5.9 6.2-5.9s5.6 2 6.2 5.9M15.3 5.5a3.3 3.3 0 0 1 .3 6.2M17.7 14c2 .8 3.2 2.7 3.5 5.5"/>',
  sound: '<path d="M4 9.3v5.4h3.4L12 18.6V5.4L7.4 9.3zM15.4 9a4.4 4.4 0 0 1 0 6M18 6.4a8 8 0 0 1 0 11.2"/>', mute: '<path d="M4 9.3v5.4h3.4L12 18.6V5.4L7.4 9.3zM15.8 9.7l4.7 4.7M20.5 9.7l-4.7 4.7"/>',
  settings: '<path d="M4 7.5h8.5M17 7.5h3M4 16.5h3M11.5 16.5H20"/><circle cx="14.8" cy="7.5" r="2.2"/><circle cx="9.2" cy="16.5" r="2.2"/>', help: '<circle cx="12" cy="12" r="9"/><path d="M9.4 9.5a2.7 2.7 0 1 1 3.9 2.4c-.9.5-1.3 1-1.3 2"/><circle cx="12" cy="16.9" r=".6" fill="currentColor"/>',
  full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.8 11.5a6.2 6.2 0 0 0 12.4 0M12 17.7V21"/>', micoff: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.8 11.5a6.2 6.2 0 0 0 12.4 0M12 17.7V21M4 3.5l16 17"/>',
  vapor: '<path d="M12.2 2.8c.4 3.7 4.7 5.3 4.7 10.1a4.9 4.9 0 0 1-9.8 0c0-1.9.9-3.2 1.9-4.3.2 1.4.9 2.1 1.8 2.3-.4-2.9.1-5.6 1.4-8.1z"/>', heart: '<circle cx="7.3" cy="16.4" r="2.5"/><circle cx="13" cy="17.7" r="2.3"/><circle cx="17.7" cy="15" r="2.1"/><circle cx="10.3" cy="11.6" r="2.1"/><circle cx="14.9" cy="10.3" r="1.9"/><circle cx="11.7" cy="6.7" r="1.7"/>',
  length: '<path d="M12 3v11M8 10.3l4 4 4-4M3.5 19.5h17"/>', edge: '<rect x="9.3" y="3.5" width="5.4" height="14.5" rx="1.2"/><path d="M4 21h16"/>', roll: '<path d="M19.6 12.6a7.7 7.7 0 1 1-2.3-6M19.8 3v4.3h-4.3"/><rect x="9.3" y="10" width="5" height="4.6" rx=".8"/>',
  press: '<path d="M12 3v9.5M8 8.8l4 4 4-4M4 16.5h16M7 20.5h10"/>', ghost: '<circle cx="12" cy="12" r="9" stroke-dasharray="3.2 3"/><path d="M6.5 12h10M13 8.3l3.7 3.7L13 15.7"/>', fine: '<path d="M3.5 14.5h17M6 11v3.5M9 9v5.5M12 6v8.5M15 9v5.5M18 11v3.5"/>',
  stone: '<path d="M5 19.5l-1.8-4.3 2.9-4.1 6.2-1 5.2 2.5 1.5 4-2.3 2.9z"/><path d="M18 3v6M15 6h6"/>', undo: '<path d="M8 4.5L3.8 8.7 8 12.9M4 8.7h10a5.6 5.6 0 0 1 0 11.3h-3"/>', done: '<path d="M4.5 12.8l5 5L19.7 6.7"/>',
  stick: '<path d="M2.8 7.5h7v9h-7zM14.2 7.5h7v9h-7z"/><circle cx="12" cy="12" r="1.9" fill="currentColor" stroke="none"/>', unstick: '<path d="M2.5 7.5h6v9h-6zM15.5 7.5h6v9h-6zM13 4.5l-2 5M13 14.5l-2 5"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/>', leaf: '<path d="M5 19c0-9 5-14 14.5-14C19.5 14.5 14 19 5 19zM5 19l8-8"/>',
};
const icon = (k, s = 24) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k] || ''}</svg>`;

// where the buttons by the right thumb go: how far their middles are in from the corner (right, up) and how wide they are, in points
const SLOT = { P: [39, 39, 78], S1: [118.5, 29, 58], S2: [95.6, 95.6, 58], S3: [29, 118.5, 58], O1: [185, 29, 58], M1: [29, 113, 50], M2: [101, 131, 46] };

const CSS = `
:root { --sl:env(safe-area-inset-left, 0px); --sr:env(safe-area-inset-right, 0px); --st:env(safe-area-inset-top, 0px); --sb:env(safe-area-inset-bottom, 0px); }   /* (named, so that a test can stand in for a notch) */
body.tui { --u:1; --el:max(14px, calc(var(--sl) + 4px)); --er:max(14px, calc(var(--sr) + 4px)); --et:max(10px, calc(var(--st) + 4px)); --eb:max(14px, calc(var(--sb) + 4px)); --tl:var(--el); -webkit-touch-callout:none; -webkit-tap-highlight-color:transparent; overscroll-behavior:none; }
body.tui.tipad.full { --tl:calc(max(22px, calc(var(--sl) + 8px)) + 62px); }   /* (an iPad in full screen keeps the corner for its own ×) */
body.tui.ttab { --u:1.14; --el:max(22px, calc(var(--sl) + 8px)); --er:max(22px, calc(var(--sr) + 8px)); --et:max(16px, calc(var(--st) + 6px)); --eb:max(24px, calc(var(--sb) + 8px)); }
#tui { position:fixed; inset:0; pointer-events:none; z-index:8; font-family:'IBM Plex Mono',ui-monospace,Menlo,monospace; color:#f1ece2; -webkit-user-select:none; user-select:none; transition:opacity .25s; }
#tui.away { opacity:0; } #tui.away * { pointer-events:none !important; }
#tui button, #tui .dpad, #tui .rock { pointer-events:auto; touch-action:none; -webkit-tap-highlight-color:transparent; font:inherit; color:inherit; cursor:pointer; margin:0; padding:0; background:rgba(11,14,19,.48); border:1px solid rgba(233,228,218,.26); box-shadow:0 1px 8px rgba(0,0,0,.22); }
#tui svg { display:block; filter:drop-shadow(0 0 2px rgba(0,0,0,.55)); }
/* the buttons by the thumb */
#tui .b { position:absolute; border-radius:50%; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:2px; opacity:0; visibility:hidden; transform:scale(.82); transition:opacity .16s, transform .16s, background .12s, visibility 0s .16s; }
#tui .b.in { opacity:1; visibility:visible; transform:none; transition:opacity .16s, transform .16s, background .12s; }
#tui .b span { font-size:9.5px; line-height:1.05; letter-spacing:.01em; text-align:center; max-width:88%; text-shadow:0 0 3px rgba(0,0,0,.8); }
#tui .b.P span { font-size:11px; } #tui .b.M1 span, #tui .b.M2 span { display:none; }
#tui .b.hot { background:rgba(70,170,195,.34); border-color:rgba(160,240,255,.62); } #tui .b.on { background:rgba(120,235,255,.38); border-color:rgba(190,246,255,.9); }
#tui .b.off { opacity:.42; } #tui .b.held, #tui .pill.held, #tui .round.held, #tui .tray button.held { background:rgba(255,255,255,.3); } #tui .b.held { transform:scale(.94); }
/* a stone in hand: the round pad turns and tips it, the rocker sends it farther and nearer */
#tui .dpad { position:absolute; right:calc(var(--er) + 90px * var(--u)); bottom:var(--eb); width:calc(116px * var(--u)); height:calc(116px * var(--u)); border-radius:50%; display:none; } #tui .dpad.in { display:block; }
#tui .dpad svg { position:absolute; inset:0; width:100%; height:100%; } #tui .dpad path { stroke:#f1ece2; } #tui .dpad text { fill:#f1ece2; opacity:.7; font:9.5px 'IBM Plex Mono',ui-monospace,monospace; text-anchor:middle; stroke:none; }
#tui .dpad.fine { border-color:rgba(160,240,255,.8); } #tui .dpad .lit { opacity:0; fill:rgba(160,240,255,.34); stroke:none; } #tui .dpad[data-d="l"] .l, #tui .dpad[data-d="r"] .r, #tui .dpad[data-d="u"] .u, #tui .dpad[data-d="d"] .d { opacity:1; }
#tui .rock { position:absolute; right:calc(var(--er) + 216px * var(--u)); bottom:var(--eb); width:calc(50px * var(--u)); height:calc(116px * var(--u)); border-radius:calc(25px * var(--u)); display:none; flex-direction:column; overflow:hidden; } #tui .rock.in { display:flex; }
#tui .rock i { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:1px; font-style:normal; font-size:9.5px; } #tui .rock i + i { border-top:1px solid rgba(233,228,218,.16); } #tui .rock i.lit { background:rgba(160,240,255,.3); }
/* the rest of what a piece of work can do, behind “⋯” */
#tui .tray { position:absolute; right:calc(var(--er) + 132px * var(--u)); bottom:calc(var(--eb) + 126px * var(--u)); display:none; grid-template-columns:repeat(2, auto); gap:7px; } #tui .tray.low { right:calc(var(--er) + 62px * var(--u)); bottom:calc(var(--eb) + 134px * var(--u)); }
#tui .tray.in { display:grid; } #tui .tray button { height:44px; padding:0 14px 0 11px; border-radius:22px; display:flex; align-items:center; gap:7px; font-size:11.5px; white-space:nowrap; background:rgba(11,14,19,.72); } #tui .tray button.on { background:rgba(70,170,195,.55); border-color:rgba(190,246,255,.8); }
/* what there is to do just here */
#tui .offers { position:absolute; right:var(--er); bottom:calc(var(--eb) + var(--of, 136px) * var(--u)); display:flex; flex-direction:column; align-items:flex-end; gap:8px; }
#tui .pill { height:44px; padding:0 17px 0 12px; border-radius:22px; display:flex; align-items:center; gap:8px; font-size:12.5px; white-space:nowrap; animation:tuiIn .22s ease-out; }
#tui .offers .pill { background:rgba(46,34,16,.62); border-color:rgba(255,214,150,.62); color:#ffeccb; } @keyframes tuiIn { from { opacity:0; transform:translateY(7px); } }
/* the way back, and the menu */
#tui .exits { position:absolute; right:var(--er); top:var(--et); display:flex; flex-direction:row-reverse; gap:8px; } #tui .exits .pill { height:42px; }
#tui .tl { position:absolute; left:var(--tl); top:var(--et); display:flex; gap:9px; } #tui .round { width:46px; height:46px; border-radius:50%; display:flex; align-items:center; justify-content:center; position:relative; }
#tui .round.mic.open { background:rgba(60,170,130,.55); border-color:rgba(150,250,215,.8); } #tui .round.mic.live { background:rgba(120,240,200,.92); color:#07110d; border-color:transparent; }
/* the walking stick */
#tui .stick { position:absolute; width:calc(116px * var(--u)); height:calc(116px * var(--u)); margin:calc(-58px * var(--u)) 0 0 calc(-58px * var(--u)); border-radius:50%; border:1.5px solid rgba(241,236,226,.5); background:rgba(0,0,0,.14); opacity:.45; transition:opacity .25s, border-color .15s; }
#tui .stick.rest { left:calc(var(--el) + 62px * var(--u)); top:calc(100% - var(--eb) - 60px * var(--u)); } #tui .stick b { position:absolute; left:50%; top:50%; width:calc(48px * var(--u)); height:calc(48px * var(--u)); margin:calc(-24px * var(--u)) 0 0 calc(-24px * var(--u)); border-radius:50%; background:rgba(241,236,226,.34); box-shadow:0 0 0 1px rgba(0,0,0,.18); }
#tui .stick.held { opacity:.95; } #tui .stick.run { border-color:rgba(255,214,150,.95); } #tui .stick.gone { opacity:0; }
/* the first time: which thumb does what */
#tui .coach { position:absolute; font-size:12.5px; letter-spacing:.03em; text-shadow:0 0 8px #000, 0 0 3px #000; opacity:0; transition:opacity .6s; text-align:center; } #tui .coach.in { opacity:1; }
#tui .coach.w { left:calc(var(--el) + 62px * var(--u)); bottom:calc(var(--eb) + 130px * var(--u)); transform:translateX(-50%); } #tui .coach.l { left:64%; top:24%; transform:translate(-50%, -50%); } #tui .coach.l i { display:block; font-style:normal; font-size:22px; line-height:1.2; animation:tuiSide 1.8s ease-in-out infinite; } @keyframes tuiSide { 0%, 100% { transform:translateX(-26px); } 50% { transform:translateX(26px); } }
/* gestures: a strip along the top, that stays till it is closed */
#tui .strip { position:absolute; left:calc(var(--tl) + 56px); right:calc(var(--er) + 150px); top:var(--et); display:none; gap:7px; overflow-x:auto; pointer-events:auto; touch-action:pan-x; scrollbar-width:none; -webkit-mask:linear-gradient(90deg, transparent 0, #000 14px, #000 calc(100% - 26px), transparent); mask:linear-gradient(90deg, transparent 0, #000 14px, #000 calc(100% - 26px), transparent); padding:0 24px 0 12px; } #tui .strip.in { display:flex; } #tui .strip::-webkit-scrollbar { display:none; }
#tui .strip button { flex:none; height:42px; padding:0 15px; border-radius:21px; font-size:12px; white-space:nowrap; touch-action:pan-x; background:rgba(11,14,19,.62); } #tui .strip button.x { padding:0 11px; }
/* the menu */
#tmenu { position:fixed; inset:0; z-index:24; display:none; font-family:'IBM Plex Mono',ui-monospace,Menlo,monospace; color:#f1ece2; -webkit-user-select:none; user-select:none; touch-action:manipulation; } #tmenu.in { display:block; }
#tmenu .shade { position:absolute; inset:0; background:rgba(4,6,9,.34); }
#tmenu .mcard { position:absolute; left:var(--el); top:var(--et); width:min(700px, calc(100% - var(--el) - var(--er))); max-height:calc(100% - var(--et) - max(10px, var(--sb))); overflow-y:auto; overscroll-behavior:contain; -webkit-overflow-scrolling:touch; box-sizing:border-box; display:grid; grid-template-columns:minmax(0, 1.1fr) minmax(0, 1fr); gap:14px 20px; padding:14px 16px 16px; background:rgba(9,12,16,.82); border:1px solid rgba(233,228,218,.2); border-radius:22px; -webkit-backdrop-filter:blur(14px) saturate(1.2); backdrop-filter:blur(14px) saturate(1.2); animation:tuiIn .18s ease-out; }
#tmenu .tiles { display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:8px; align-content:start; } #tmenu button { -webkit-tap-highlight-color:transparent; font:inherit; color:inherit; cursor:pointer; touch-action:manipulation; }
#tmenu .tile { height:66px; border-radius:15px; background:rgba(233,228,218,.055); border:1px solid rgba(233,228,218,.13); display:flex; flex-direction:column; align-items:center; justify-content:center; gap:5px; padding:0 2px; font-size:10.5px; } #tmenu .tile:active { background:rgba(233,228,218,.24); } #tmenu .tile.on { background:rgba(70,170,195,.3); border-color:rgba(160,240,255,.5); } #tmenu .tile.off { opacity:.35; }
#tmenu .dials { display:flex; flex-direction:column; gap:10px; min-width:0; } #tmenu .dial { border-radius:15px; background:rgba(233,228,218,.055); border:1px solid rgba(233,228,218,.13); padding:9px 13px 5px; }
#tmenu .dh { display:flex; align-items:center; gap:8px; font-size:12px; min-height:38px; } #tmenu .dh svg { flex:none; opacity:.8; } #tmenu .dh .g { flex:1; min-width:0; } #tmenu .dh button { height:36px; border-radius:18px; padding:0 13px; background:rgba(233,228,218,.08); border:1px solid rgba(233,228,218,.2); font-size:11px; white-space:nowrap; min-width:0; } #tmenu .dh button:active { background:rgba(233,228,218,.26); }
#tmenu #dLabel { font:inherit; color:inherit; letter-spacing:0; text-transform:none; min-width:58px; text-align:left; text-wrap:balance; line-height:1.3; }
#tmenu input[type=range] { -webkit-appearance:none; appearance:none; display:block; width:100%; height:40px; margin:0; background:linear-gradient(rgba(233,228,218,.3), rgba(233,228,218,.3)) center / 100% 3px no-repeat; outline:none; touch-action:pan-y; } #tmenu input[type=range]::-webkit-slider-thumb { -webkit-appearance:none; width:28px; height:28px; border-radius:50%; background:#f1ece2; border:0; box-shadow:0 1px 6px rgba(0,0,0,.5); }
/* while a dial is being turned the rest of the menu clears out of the way of the sky */
#tmenu.sliding .shade { opacity:0; } #tmenu .shade, #tmenu .mcard, #tmenu .tiles, #tmenu .dial { transition:opacity .2s, background .2s, border-color .2s; } #tmenu.sliding .mcard { background:transparent; border-color:transparent; -webkit-backdrop-filter:none; backdrop-filter:none; } #tmenu.sliding .tiles, #tmenu.sliding .dial:not(.now) { opacity:0; } #tmenu.sliding .dial.now { background:rgba(9,12,16,.62); }
@media (max-width:640px) { #tmenu .dh button { padding:0 10px; } #tmenu .dh svg { display:none; } } @media (max-width:560px) { #tmenu .mcard { grid-template-columns:minmax(0, 1fr); } }
@media (max-height:335px) { #tmenu .tile { height:58px; } #tmenu .mcard { padding:10px 12px; gap:10px 14px; } #tmenu .dial { padding:5px 12px 2px; } }
/* a phone held upright */
#tturn { position:fixed; inset:0; z-index:80; display:none; flex-direction:column; align-items:center; justify-content:center; text-align:center; padding:0 34px; box-sizing:border-box; color:#f1ece2; background:rgba(3,4,8,.88); -webkit-backdrop-filter:blur(9px); backdrop-filter:blur(9px); font:13px/1.6 'IBM Plex Mono',ui-monospace,Menlo,monospace; touch-action:none; } #tturn.in { display:flex; }
#tturn h2 { font:400 34px/1.1 'Cormorant Garamond',Georgia,serif; margin:30px 0 10px; } #tturn p { margin:0; max-width:300px; color:rgba(241,236,226,.72); } #tturn p.lock { margin-top:20px; font-size:11.5px; color:rgba(241,236,226,.56); opacity:0; transition:opacity 1s; } #tturn.wait p.lock { opacity:1; }
#tturn button { margin-top:26px; min-height:44px; padding:0 20px; background:none; border:1px solid rgba(233,228,218,.28); border-radius:22px; color:inherit; font:inherit; font-size:12px; display:none; } #tturn.title button { display:block; }
#tturn .ph { width:92px; height:168px; border-radius:17px; border:2px solid #f1ece2; position:relative; animation:tuiTurn 3.4s cubic-bezier(.6,0,.25,1) infinite; } #tturn .ph::before { content:''; position:absolute; left:50%; top:8px; width:22px; height:5px; margin-left:-11px; border-radius:3px; background:#f1ece2; opacity:.7; }
#tturn .ph svg { position:absolute; left:50%; top:50%; width:58px; height:58px; margin:-29px 0 0 -29px; animation:tuiUnturn 3.4s cubic-bezier(.6,0,.25,1) infinite; } @keyframes tuiTurn { 0%, 18% { transform:rotate(0); } 52%, 88% { transform:rotate(-90deg); } 100% { transform:rotate(-90deg); opacity:0; } } @keyframes tuiUnturn { 0%, 18% { transform:rotate(0) scale(1); } 52%, 100% { transform:rotate(90deg) scale(1.25); } }
@media (prefers-reduced-motion:reduce) { #tturn .ph { animation:none; transform:rotate(-90deg); } #tturn .ph svg { animation:none; transform:rotate(90deg) scale(1.25); } #tui .coach.l i { animation:none; } }

/* ---- the rest of the screen, for fingers: the bar along the foot has gone into the menu, and what is written keeps clear of both thumbs */
body.tui #btns { display:none; } body.tui #title { display:none; } body.tui.tfps #title { display:block; top:auto; bottom:4px; left:50%; transform:translateX(-50%); letter-spacing:.1em; white-space:nowrap; }
body.tui #dil { left:var(--tl); right:auto; top:calc(var(--et) + 50px); width:46px; text-align:center; line-height:1.35; font-size:10px; letter-spacing:0; color:rgba(241,236,226,.8); text-shadow:0 0 4px #000, 0 0 2px #000; }
body.tui #hint, body.tui.mpIn #hint { bottom:calc(var(--eb) + 4px); left:calc(var(--el) + 132px * var(--u)); right:calc(var(--er) + 8px + var(--cw, 156px) * var(--u)); transform:none; width:-webkit-fit-content; width:fit-content; max-width:430px; margin:0 auto; white-space:normal; text-wrap:balance; font-size:12px; line-height:1.5; letter-spacing:.02em; color:#f1ece2; background:rgba(8,10,14,.56); border-radius:15px; padding:7px 14px; box-sizing:border-box; } body.tui #hint:empty { visibility:hidden; }
body.tui.tnarrow #hint { left:var(--el); max-width:calc(50vw - var(--el) - 18px); margin-left:0; bottom:calc(var(--eb) + 128px * var(--u)); } body.tui.tquiet #hint, body.tui.tquiet #dil { opacity:0 !important; }   /* (on a narrow screen, over the stick) */
body.tui #aim.on { opacity:.55; } body.tui.twork #aim.on { width:16px; height:16px; margin:-8px 0 0 -8px; border:1.5px solid rgba(241,236,226,.9); opacity:1; }
body.tui #mpTalk { display:none; }   /* (a round button beside the menu's, here) */
body.tui #bShred { top:var(--et) !important; padding:15px 18px !important; font-size:12px !important; }
body.tui #gdTrowel { top:var(--et); bottom:auto; left:calc(var(--tl) + 58px); right:calc(var(--er) + 174px); transform:none; margin:0 auto; font-size:11.5px; line-height:1.5; white-space:normal; width:-webkit-fit-content; width:fit-content; max-width:470px; text-wrap:balance; background:rgba(8,10,14,.44); border-radius:14px; padding:4px 14px 7px; box-sizing:border-box; } body.tui.mpIn #gdTrowel { bottom:auto; left:calc(var(--tl) + 113px); } body.tui #gdTrowel b { font-size:19px; line-height:1.2; }
body.tui #navHud { bottom:auto; top:var(--et); left:calc(var(--tl) + 58px); right:calc(var(--er) + 136px); transform:none; margin:0 auto; width:-webkit-fit-content; width:fit-content; white-space:normal; font-size:11.5px; } body.tui #navScope .read { left:var(--el); right:auto; top:calc(var(--et) + 84px); width:calc(50vw - 40vmin - var(--el)); max-width:220px; text-align:left; font-size:12px; line-height:1.7; }
body.tui #armsHud { right:var(--er); top:calc(var(--et) + 50px); bottom:auto; font-size:11px; } body.tui #armsHud b { font-size:22px; } body.tui #armsHud .hp { width:96px; }
body.tui #armsDown { padding-bottom:calc(16px + var(--eb)); } body.tui #armsDown kbd { display:none; } body.tui #armsDown button { min-height:48px; border-radius:24px; padding:0 22px; }
body.tui #film .skip { min-height:44px; padding:0 18px; border-radius:22px; font-size:12px; right:var(--er); bottom:var(--eb); color:rgba(241,236,226,.85); background:rgba(0,0,0,.35); }
body.tui #gdDrawer, body.tui #mp, body.tui #gdPlants, body.tui #help, body.tui #pipPanel, body.tui #navLog, body.tui #home { touch-action:manipulation; }
body.tui input[type=text], body.tui #pipForm input, body.tui #gdDrawer .num { font-size:16px !important; }   /* (any smaller and Safari zooms the page to it) */
/* Brodie: what he says stands at the top left, out from under the thumbs */
body.tui #pipBub { left:calc(var(--tl) + 57px) !important; top:var(--et) !important; transform:none; max-width:min(400px, calc(57vw - var(--el) - 30px)); font-size:13px; border-radius:4px 14px 14px 14px; } body.tui.mpIn #pipBub { left:calc(var(--tl) + 112px) !important; } body.tui.tstrip #pipBub { top:calc(var(--et) + 53px) !important; } body.tui.ttray #pipBub { opacity:0 !important; } body.tui.ttray #pipBub button { pointer-events:none; } body.tui #pipBub button { min-height:40px; padding:0 14px; border-radius:20px; font-size:12px; margin:0 6px 4px 0; }
body.tui #pipPanel { left:var(--el); top:calc(var(--vvt, 0px) + var(--et)); bottom:auto; width:min(430px, calc(100vw - var(--el) - var(--er))); max-height:calc(var(--vvh, 100dvh) - var(--et) - max(10px, var(--sb))); } body.tui #pipPanel.open { display:flex; flex-direction:column; } body.tui #pipLog { flex:0 1 auto; min-height:22px; max-height:none; overscroll-behavior:contain; } body.tui #pipChips { flex:none; padding:7px 14px; } body.tui #pipChips button { min-height:40px; padding:0 14px; border-radius:20px; } body.tui #pipForm button { min-width:58px; min-height:42px; } body.tui #pipPanel header { padding:6px 6px 0 14px; } body.tui #pipPanel header button { width:44px; height:40px; font-size:22px; }
body.tui.ttype #pipChips { display:none; } body.tui.ttype #pipPanel header { display:none; }
/* together */
body.tui #mp { left:var(--el); top:calc(var(--vvt, 0px) + var(--et)); width:min(430px, calc(100vw - var(--el) - var(--er))); max-height:calc(var(--vvh, 100dvh) - var(--et) - max(10px, var(--sb))); box-sizing:border-box; font-size:12px; overscroll-behavior:contain; -webkit-overflow-scrolling:touch; } body.tui #mp .x { position:sticky; float:right; top:0; right:0; margin:-8px -8px 0 0; width:44px; height:44px; font-size:24px; z-index:1; } body.tui #mp .act { min-height:44px; font-size:11px; letter-spacing:.08em; } body.tui #mp .tops { gap:7px; } body.tui #mp .tops button { min-height:38px; padding:0 13px; font-size:11px; } body.tui #mp .sw { gap:9px; } body.tui #mp .sw button { width:36px; height:36px; } body.tui #mp .pre button { font-size:9.5px; padding:9px 2px 8px; } body.tui #mp label { min-height:40px; } body.tui #mp input[type=checkbox] { width:22px; height:22px; flex:none; } body.tui #mp .who button { width:44px; height:40px; font-size:17px; }
/* the plant list: its kinds in one row that slides, its plants two abreast */
body.tui #gdPlants { width:min(660px, 100vw); padding-left:var(--sl); } body.tui.ttab #gdPlants { width:min(520px, 100vw); } body.tui #gdPlants header { padding:8px 8px 2px 18px; align-items:center; } body.tui #gdPlants header button { width:48px; height:44px; font-size:26px; } body.tui #gdPlants .cats { flex-wrap:nowrap; overflow-x:auto; scrollbar-width:none; padding:4px 16px 10px; gap:7px; } body.tui.ttab #gdPlants .cats { flex-wrap:wrap; } body.tui #gdPlants .cats::-webkit-scrollbar { display:none; } body.tui #gdPlants .cats button { flex:none; min-height:38px; padding:0 14px; font-size:11px; letter-spacing:.04em; } body.tui #gdPlants .list { -webkit-overflow-scrolling:touch; padding-bottom:calc(14px + var(--sb)); } body.tui #gdPlants .mt { font-size:10.5px; }
@media (max-height:500px) { body.tui #gdPlants .list { display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); align-content:start; } body.tui #gdPlants .foot { display:none; } body.tui #gdPlants h2 { font-size:23px; } }
/* settings */
body.tui #gdDrawer { width:min(480px, 100vw); padding-right:var(--sr); box-sizing:border-box; font-size:12px; letter-spacing:.02em; } body.tui #gdDrawer header { padding:6px 8px 0 18px; } body.tui #gdDrawer .x { width:48px; height:44px; font-size:24px; } body.tui #gdDrawer nav { flex-wrap:nowrap; overflow-x:auto; scrollbar-width:none; padding:2px 12px 9px; } body.tui #gdDrawer nav::-webkit-scrollbar { display:none; } body.tui #gdDrawer nav button { min-height:40px; font-size:11px; letter-spacing:.06em; padding:0 14px; } body.tui #gdDrawer .pane { overscroll-behavior:contain; -webkit-overflow-scrolling:touch; padding-bottom:calc(28px + var(--sb)); } body.tui #gdDrawer .row { padding:9px 0; } body.tui #gdDrawer .row output, body.tui #gdDrawer .note, body.tui #gdDrawer .row output.infoText { font-size:11px; } body.tui #gdDrawer .tog, body.tui #gdDrawer .act, body.tui #gdDrawer .seg button { min-height:40px; min-width:52px; font-size:11px; letter-spacing:.05em; padding:0 14px; } body.tui #gdDrawer .seg { flex-wrap:wrap; }
body.tui #gdDrawer .row input[type=range] { height:38px; margin:0; background:linear-gradient(rgba(233,228,218,.28), rgba(233,228,218,.28)) center / 100% 2px no-repeat; touch-action:pan-y; } body.tui #gdDrawer .row input[type=range]::-webkit-slider-thumb { width:26px; height:26px; }
/* the controls, the star fix */
body.tui #help { padding:0 var(--sr) 0 var(--sl); } body.tui #help .sheet { width:min(920px, calc(100% - 20px)); max-height:calc(100% - 20px); font-size:12px; overscroll-behavior:contain; -webkit-overflow-scrolling:touch; padding:0 18px 16px; } body.tui #help .top { position:sticky; top:0; z-index:1; background:rgba(8,10,14,.97); padding:10px 0 8px; align-items:center; } body.tui #help .x { min-height:42px; padding:0 18px; } body.tui #help .note { font-size:11.5px; } body.tui #help kbd { font-size:11px; }
body.tui #navLog header button { width:48px; height:42px; } body.tui #navLog .row button { min-height:44px; padding:0 16px; }
@media (max-height:500px) { body.tui #navLog { width:min(720px, calc(100vw - var(--el) - var(--er))); } body.tui #navLog.open { display:grid; grid-template-columns:auto minmax(0, 1fr); column-gap:4px; align-items:start; } body.tui #navLog header { grid-column:1 / -1; padding:4px 6px 0 16px; } body.tui #navLog canvas { grid-row:2 / span 4; width:min(270px, calc(100vh - 84px)) !important; height:min(270px, calc(100vh - 84px)) !important; margin:4px 4px 12px 14px; } body.tui #navLog .row { padding-bottom:12px; } }
`;

const GESTURES = [['wave', '1'], ['bow', '2'], ['beckon', '3'], ['this way', '4'], ['nod', '5'], ['arms up', '6'], ['laugh', '7'], ['dance', '8'], ['chicken', '9'], ['stretch', '0']];

/**
 * What stands by the right thumb, from how things are (v: main.js touchView). Each: [slot, picture, word, what it does, how].
 * What it does: a key's code, 'click' (the tap where you are looking) or a function. How: '' (as you press), 'hold' (the key stays down
 * while your finger does), 'latch' (down till pressed again). hot: the one you came for. off: nothing for it to do just now.
 */
function buttons(v) {
  const m = v.mode, legs = slot => v.climbing ? [slot, 'letgo', 'let go', 'Space'] : v.stance ? [slot, 'stand', 'stand', 'Space'] : [slot, 'jump', 'jump', 'Space'];
  const low = slot => v.climbing ? null : v.stance === 1 ? [slot, 'lie', 'lie down', () => v.setStance(2)] : [slot, 'crouch', 'crouch', () => v.setStance(1)];
  if (m === 'walk') return [legs('P'), low('S1'), v.climbing ? null : ['S2', 'void', 'void', 'KeyE']];
  if (m === 'armed') return [['P', 'fire', 'fire', 'KeyK', 'hold', { hot: 1 }], ['S1', 'aim', 'aim', 'KeyL', 'latch', { on: v.aiming }], ['S2', 'reload', 'reload', 'KeyR', '', { off: v.reloading }], legs('S3'), low('O1')];
  if (m === 'sextant') return v.raised ? [['P', 'star', 'sight', 'KeyK', '', { hot: 1, off: !v.target }], ['S1', 'lower', 'lower', 'KeyL'], v.stars > 2 ? ['S2', 'fix', 'fix', 'KeyR'] : null]
    : [['P', 'eye', 'raise', 'KeyL', '', { hot: 1 }], v.stars > 2 ? ['S1', 'fix', 'fix', 'KeyR'] : null, legs('S3')];
  if (m === 'plant') return [['P', 'plant', 'plant', 'click', '', { hot: 1, off: !v.spot }], ['S1', 'list', 'list', 'KeyP'], v.dig ? ['S2', 'dig', 'dig up', 'KeyX'] : null];
  if (m === 'build' || m === 'free') {
    const wall = m === 'build';
    if (v.holding) return [['P', 'set', wall ? 'set down' : 'let go', 'click', '', { hot: 1 }], wall ? ['S3', 'length', 'length in', 'KeyT'] : ['S3', 'stick', 'stick', 'KeyJ', '', { hot: v.joins, off: !v.joins }], ['M2', 'more', 'more', 'more']];
    return [['P', 'lift', 'lift', 'click', '', { hot: 1, off: !v.hover }], wall ? ['S1', 'heart', 'hearting', 'KeyH'] : null, [wall ? 'S2' : 'S1', 'undo', 'undo', 'Backspace'], ['M1', 'more', 'more', 'more']];
  }
  return [];
}
/** Behind “⋯”: the rest of a piece of work. */
function rest(v) {
  if (v.mode === 'build') return v.holding ? [['edge', 'on edge', 'KeyC'], ['roll', 'roll', 'KeyV'], ['press', 'bear down', 'Space', 'hold'], ['ghost', 'pass through', 'KeyG', 'hold'], ['fine', 'fine turns', 'fine']] : [['stone', 'more stone', 'KeyN'], ['done', v.finishing ? 'finish: sure?' : 'finish', 'Enter']];
  if (v.mode === 'free') return v.holding ? [['roll', 'roll', 'KeyV'], ['ghost', 'pass through', 'KeyG', 'hold'], ['unstick', 'unglue', 'KeyJ', 'shift'], ['fine', 'fine turns', 'fine']] : [['stone', 'more stone', 'KeyN'], ['stick', 'glue', 'KeyJ'], ['unstick', 'unglue', 'KeyJ', 'shift']];
  return [];
}
const OFFER_AT = { walk: 136, armed: 158, sextant: 158, plant: 136 };   // how high the offers stand, over the buttons of each

/**
 * o: { view(): how things are now (see main.js touchView), key(code, down, shift, repeat), click(), look(dx, dy) (points), turn(kind, sign, fine), reach(factor),
 *      started(): bool, menu: the menu's tiles [{ id, icon, label(), go(), on(), show(), off() }], dials: { time: [...], season: [...] } (the
 *      bar's own sliders and buttons, which live in the menu here), mic(down), closePanels(): bool }
 */
export function createTouchUI(o) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = (tag, cls, html, into) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (into) into.appendChild(e); return e; };
  const root = el('div'); root.id = 'tui'; document.body.appendChild(root); document.body.classList.add('tui');
  const short = Math.min(screen.width, screen.height), phone = short < 600, tablet = short >= 700; document.body.classList.toggle('ttab', tablet); document.body.classList.toggle('tipad', tablet && (/iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)));
  const U = tablet ? 1.14 : 1, R = 58 * U;   // the stick's reach, in points: pushed this far, you run
  const buzz = () => { if (navigator.vibrate) try { navigator.vibrate(8); } catch (_) {} };

  // iOS: no pinch or double-tap zoom of the page, no loupe, no callouts, no rubber-banding. (The loupe on a double tap is stopped only by
  // refusing the touch itself, which the buttons' own events survive.)
  for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, e => e.preventDefault(), { passive: false });
  document.addEventListener('touchmove', e => { if (e.touches.length > 1 || e.target === document.body) e.preventDefault(); }, { passive: false });
  root.addEventListener('touchstart', e => { if (!(e.target.closest && e.target.closest('.strip'))) e.preventDefault(); }, { passive: false });
  root.addEventListener('contextmenu', e => e.preventDefault());
  // the keyboard: a panel being typed in keeps to what is left of the screen above it; the page is put straight again after
  const vv = window.visualViewport, typing = () => { const a = document.activeElement; return !!a && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && !/^(range|button|checkbox)$/.test(a.type))); };
  function fit() { const s = document.documentElement.style; if (vv && typing()) { s.setProperty('--vvh', vv.height + 'px'); s.setProperty('--vvt', vv.offsetTop + 'px'); } else { s.removeProperty('--vvh'); s.removeProperty('--vvt'); } document.body.classList.toggle('ttype', typing() && phone); }
  if (vv) for (const ev of ['resize', 'scroll']) vv.addEventListener(ev, fit);
  document.addEventListener('focusin', fit); document.addEventListener('focusout', () => setTimeout(() => { fit(); if (!typing()) window.scrollTo(0, 0); }, 80));

  // ---------------------------------------------------------------- a button: what a finger on it does
  let fine = false, v = { mode: 'none', offers: [], exits: [] };
  const press = (code, shift) => { o.key(code, true, !!shift, false); o.key(code, false, !!shift, false); };
  const latched = new Map();   // keys held down by a button that latches (aim): let up when it is pressed again, or its button goes
  /** b._s: { act, how } as it stands now; what was pressed is let go as it was pressed, whatever the button has become since. */
  function wire(b, now) {
    let down = null;
    b.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation(); const s = now(); if (!s || down) return; try { b.setPointerCapture(e.pointerId); } catch (_) {}
      down = { s, id: e.pointerId, x: e.clientX, y: e.clientY, look: false, t: performance.now() }; b.classList.add('held'); buzz();
      const { act, how } = s;
      if (how === 'up' || how === 'long') return;             // (these act when the finger lifts)
      if (typeof act === 'function') act(); else if (act === 'click') o.click();
      else if (act === 'more') openTray(!trayOpen); else if (act === 'fine') { fine = !fine; openTray(false); refresh(); }
      else if (how === 'hold') o.key(act, true, false, false);
      else if (how === 'latch') { if (latched.has(act)) { latched.delete(act); o.key(act, false, false, false); } else { latched.set(act, b); o.key(act, true, false, false); } }
      else { press(act, how === 'shift'); if (b._tray && !/^(KeyV|Enter)$/.test(act)) openTray(false); }   // (rolled more than once, as often as not; finishing asks twice)
      refresh();
    });
    b.addEventListener('pointermove', e => {   // a drag that starts on a button looks round as one anywhere else on that side does
      if (!down || e.pointerId !== down.id) return; const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (!down.look && Math.hypot(dx, dy) < 9) return; if (!down.look) { down.look = true; down.x = e.clientX; down.y = e.clientY; return; }
      down.x = e.clientX; down.y = e.clientY; if (b._look !== false) o.look(dx, dy);
    });
    const up = (e, off) => { if (!down || (e && e.pointerId !== down.id)) return; const d = down; down = null; b.classList.remove('held');
      if (d.s.how === 'hold') o.key(d.s.act, false, false, false);
      if (!off && !d.look) { if (d.s.how === 'up') d.s.act(); else if (d.s.how === 'long') (performance.now() - d.t > 600 && d.s.long ? d.s.long : d.s.act)(); }
      refresh(); };
    b.addEventListener('pointerup', e => up(e)); b.addEventListener('pointercancel', e => up(e, true)); b.addEventListener('lostpointercapture', e => up(e, true));
    b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); if (e.detail === 0) { const s = now(); if (s && typeof s.act === 'function') s.act(); else if (s && s.act === 'click') o.click(); else if (s && s.act === 'more') openTray(!trayOpen); else if (s && s.act !== 'fine') press(s.act, s.how === 'shift'); refresh(); } });   // (a click with no finger behind it: VoiceOver, or a key)
    b._drop = () => { if (down) up(null, true); };
  }

  // ---------------------------------------------------------------- by the right thumb
  const slots = {};
  for (const [id, [cx, cy, d]] of Object.entries(SLOT)) {
    const b = el('button', 'b ' + id, '', root), px = n => `calc(${n}px * var(--u))`; b.type = 'button'; slots[id] = b; b._key = '';
    Object.assign(b.style, { width: px(d), height: px(d), right: `calc(var(--er) + ${cx - d / 2}px * var(--u))`, bottom: `calc(var(--eb) + ${cy - d / 2}px * var(--u))` });
    wire(b, () => b._s);
  }
  const dpad = el('div', 'dpad', `<svg viewBox="0 0 116 116" fill="none" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
    <path class="lit l" d="M58 58L18 18A56.5 56.5 0 0 0 18 98z"/><path class="lit r" d="M58 58L98 18A56.5 56.5 0 0 1 98 98z"/><path class="lit u" d="M58 58L18 18A56.5 56.5 0 0 1 98 18z"/><path class="lit d" d="M58 58L18 98A56.5 56.5 0 0 0 98 98z"/>
    <path d="M29 68c-9-4-10-14-2-19 2-1.2 4-2 7-2.5M29 41l6 5-5.5 6"/><path d="M87 68c9-4 10-14 2-19-2-1.2-4-2-7-2.5M87 41l-6 5 5.5 6"/><path d="M50 22l8-8 8 8M50 94l8 8 8-8"/><text x="58" y="61.5">turn</text><text x="58" y="34">tip</text></svg>`, root); dpad.setAttribute('role', 'group'); dpad.setAttribute('aria-label', 'turn the stone: left and right turn it, up and down tip it');
  { let id = null, timer = 0, dir = '';
    const act = () => { if (dir) o.turn(dir === 'l' || dir === 'r' ? 'yaw' : 'tip', dir === 'l' || dir === 'd' ? 1 : -1, fine); };   // (the face nearest you goes the way you press)
    const to = e => { const r = dpad.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; return Math.hypot(x, y) < 9 ? dir : Math.abs(x) > Math.abs(y) ? (x < 0 ? 'l' : 'r') : y < 0 ? 'u' : 'd'; };
    const go = n => { if (n === dir) return; dir = n; dpad.dataset.d = dir; clearInterval(timer); clearTimeout(timer); if (!dir) return; act(); buzz(); timer = setTimeout(() => { timer = setInterval(act, 240); }, 420); };
    dpad.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (id != null) return; id = e.pointerId; try { dpad.setPointerCapture(id); } catch (_) {} go(to(e)); });
    dpad.addEventListener('pointermove', e => { if (e.pointerId === id) go(to(e)); });
    const up = e => { if (e && e.pointerId !== id) return; id = null; go(''); }; for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) dpad.addEventListener(ev, up); dpad._drop = () => up(); }
  const rock = el('div', 'rock', `<i>${icon('jump', 0)}<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 15l7-7 7 7"/></svg>far</i><i>near<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 9l7 7 7-7"/></svg></i>`, root); rock.firstChild.firstChild.remove(); rock.setAttribute('role', 'group'); rock.setAttribute('aria-label', 'the stone farther, or nearer');
  { let id = null, timer = 0, dir = 0; const [far, near] = rock.children;
    const go = n => { if (n === dir) return; dir = n; far.classList.toggle('lit', n > 0); near.classList.toggle('lit', n < 0); clearInterval(timer); if (!n) return; o.reach(Math.exp(n * 0.07)); buzz(); let t = performance.now(); timer = setInterval(() => { const q = performance.now(); o.reach(Math.exp(n * 0.9 * Math.min(0.1, (q - t) / 1000))); t = q; }, 33); };   // (a touch nudges it; held, it glides)
    const to = e => { const r = rock.getBoundingClientRect(); return e.clientY < r.top + r.height / 2 ? 1 : -1; };
    rock.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (id != null) return; id = e.pointerId; try { rock.setPointerCapture(id); } catch (_) {} go(to(e)); });
    rock.addEventListener('pointermove', e => { if (e.pointerId === id) go(to(e)); });
    const up = e => { if (e && e.pointerId !== id) return; id = null; go(0); }; for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) rock.addEventListener(ev, up); rock._drop = () => up(); }
  const tray = el('div', 'tray', '', root); let trayOpen = false, trayKey = '';
  function openTray(on) { trayOpen = on; }
  const offers = el('div', 'offers', '', root), exits = el('div', 'exits', '', root);
  /** A row of pills, kept as they are while they stay the same (a finger may be on one). */
  function pills(box, list, drag) {   // (they act as the finger lifts: an offer can come up under a thumb that only meant to look, and then the drag looks)
    const have = new Map([...box.children].map(b => [b._id, b]));
    for (const q of list) { let b = have.get(q.id);
      if (!b) { b = el('button', 'pill'); b.type = 'button'; b._id = q.id; b._look = drag; wire(b, () => b._s); box.appendChild(b); } have.delete(q.id);
      b._s = { act: q.go, how: q.long ? 'long' : 'up', long: q.long }; const h = icon(q.icon, 21) + q.label; if (b._h !== h) { b.innerHTML = b._h = h; b.setAttribute('aria-label', q.label); } }
    for (const b of have.values()) { b._drop(); b.remove(); }
  }

  // ---------------------------------------------------------------- at the top left: the menu; and in a room, your microphone
  const tl = el('div', 'tl', '', root), bMenu = el('button', 'round', icon('menu', 23), tl), bMic = el('button', 'round mic', icon('micoff', 22), tl); bMenu.type = bMic.type = 'button'; bMenu.setAttribute('aria-label', 'menu'); bMic.style.display = 'none'; bMenu._look = bMic._look = false;
  wire(bMenu, () => ({ act: () => openMenu(!menuOpen), how: 'up' }));
  { let id = null, t0 = 0; bMic.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); id = e.pointerId; t0 = performance.now(); try { bMic.setPointerCapture(id); } catch (_) {} o.mic('down'); buzz(); });   // tapped: on, or off. Held: on while you hold it
    const up = e => { if (e.pointerId !== id) return; id = null; o.mic(performance.now() - t0 < 350 ? 'tap' : 'up'); refresh(); }; for (const ev of ['pointerup', 'pointercancel']) bMic.addEventListener(ev, up); bMic.addEventListener('click', e => e.stopPropagation()); }
  const menu = el('div', '', '<div class="shade"></div><div class="mcard" role="dialog" aria-label="menu"><div class="tiles"></div><div class="dials"></div></div>', document.body); menu.id = 'tmenu'; let menuOpen = false;
  const tiles = o.menu.map(q => { const b = el('button', 'tile', '', menu.querySelector('.tiles')); b.type = 'button'; b.addEventListener('click', e => { e.stopPropagation(); if (q.off && q.off()) { if (q.why) q.why(); return; } if (!q.stay) openMenu(false); q.go(); refresh(); if (q.stay) drawMenu(); }); return [q, b]; });
  { const D = menu.querySelector('.dials'), mk = (ic, name, head, slider) => { const d = el('div', 'dial', `<div class="dh">${icon(ic, 20)}<span class="g"></span></div>`, D), h = d.firstChild, g = h.querySelector('.g'); if (typeof name === 'string') g.textContent = name; else { g.replaceWith(name); name.classList.add('g'); } for (const b of head) h.appendChild(b); d.appendChild(slider);
      const end = () => { clearTimeout(mk.t); mk.t = setTimeout(() => { menu.classList.remove('sliding'); d.classList.remove('now'); }, 700); };
      slider.addEventListener('input', () => { clearTimeout(mk.t); for (const x of D.children) x.classList.toggle('now', x === d); menu.classList.add('sliding'); end(); }); };
    mk('sun', 'time of day', o.dials.time.buttons, o.dials.time.slider); mk('leaf', o.dials.season.label, o.dials.season.buttons, o.dials.season.slider); }
  menu.querySelector('.shade').addEventListener('click', () => openMenu(false)); for (const ev of ['touchstart', 'pointerdown', 'mousedown', 'click', 'wheel']) menu.addEventListener(ev, e => e.stopPropagation(), { passive: true });
  function drawMenu() { for (const [q, b] of tiles) { b.style.display = !q.show || q.show() ? '' : 'none'; const l = typeof q.label === 'function' ? q.label() : q.label, h = icon(typeof q.icon === 'function' ? q.icon() : q.icon, 25) + `<span>${l}</span>`; if (b._h !== h) b.innerHTML = b._h = h; b.classList.toggle('on', !!(q.on && q.on())); b.classList.toggle('off', !!(q.off && q.off())); } }
  function openMenu(on) { if (on === menuOpen) return; menuOpen = on; if (on) { if (o.closePanels) o.closePanels(); strip.classList.remove('in'); drawMenu(); menu.querySelector('.mcard').scrollTop = 0; } menu.classList.toggle('in', on); menu.classList.remove('sliding'); refresh(); }

  const strip = el('div', 'strip', '', root);
  for (const [label, d] of GESTURES) { const b = el('button', '', label, strip); b.type = 'button'; b.addEventListener('click', e => { e.stopPropagation(); press('Digit' + d); }); }
  { const b = el('button', 'x', icon('close', 20), strip); b.type = 'button'; b.setAttribute('aria-label', 'put the gestures away'); b.addEventListener('click', e => { e.stopPropagation(); strip.classList.remove('in'); }); strip.prepend(b); }

  // ---------------------------------------------------------------- the stick, and, the first time, which thumb does what
  const stick = el('div', 'stick rest', '<b></b>', root), knob = stick.firstChild, coachW = el('div', 'coach w', 'walk', root), coachL = el('div', 'coach l', '<i>↔</i>drag to look', root);
  const told = { w: false, l: false, walked: 0, looked: 0 }; try { told.w = told.l = localStorage.getItem('gd.touch') === '1'; } catch (_) {}
  function learn(k, n) { if (told[k]) return; told[k === 'w' ? 'walked' : 'looked'] += n; if (told[k === 'w' ? 'walked' : 'looked'] > (k === 'w' ? 40 : 260)) { told[k] = true; if (told.w && told.l) try { localStorage.setItem('gd.touch', '1'); } catch (_) {} } }

  // ---------------------------------------------------------------- a phone held upright
  const turn = el('div', '', `<div class="ph"><svg viewBox="0 0 58 58" fill="none" stroke="#f1ece2" stroke-width="1.6" stroke-linecap="round"><circle cx="29" cy="29" r="25"/><path d="M5 33c9 4 39 4 48 0M19 34.5v-6M19 28.5a4.5 4.5 0 1 0-.01 0M37 34.5v-4M37 30.5a3 3 0 1 0-.01 0"/></svg></div><h2>Turn your phone sideways</h2><p>The garden wants a wide view, and a thumb on each side.</p><p class="lock">Nothing happening? The screen is locked upright: open Control Center and tap the rotation lock.</p><button type="button">not now</button>`, document.body);
  turn.id = 'tturn'; turn.setAttribute('role', 'dialog'); turn.setAttribute('aria-label', 'turn your phone sideways'); let waiting = null, turnAt = 0;
  if (!/iP(hone|od|ad)/.test(navigator.userAgent)) turn.querySelector('.lock').textContent = 'Nothing happening? Turn on auto-rotate in your phone’s quick settings.';
  const upright = () => Math.min(screen.width, screen.height) < 600 && innerHeight > innerWidth && !typing();   // (asked afresh each time: there are phones that unfold)
  turn.addEventListener('touchmove', e => e.preventDefault(), { passive: false }); turn.querySelector('button').addEventListener('click', e => { e.stopPropagation(); waiting = null; gate(); });
  function gate() {
    const show = upright() && (!!waiting || (o.started() && !v.film && !v.panel && !menuOpen));
    if (show !== turn.classList.contains('in')) { turn.classList.toggle('in', show); turn.classList.remove('wait'); turnAt = performance.now(); if (show) { for (const b of Object.values(slots)) b._drop(); endStick(); } }
    if (show) { turn.classList.toggle('title', !o.started()); if (performance.now() - turnAt > 5200) turn.classList.add('wait'); }
    if (waiting && !upright()) { const f = waiting; waiting = null; setTimeout(f, 420); }   // (turned: a moment for the page to settle to its new shape)
  }

  // ---------------------------------------------------------------- how things are, a few times a second
  let size = '';
  function refresh() {
    v = o.view(); const quiet = !o.started() || v.film || v.panel || v.pad || menuOpen || turn.classList.contains('in');
    root.classList.toggle('away', quiet); document.body.classList.toggle('tfps', !!v.fps); document.body.classList.toggle('twork', v.mode === 'build' || v.mode === 'free');
    const free = !quiet && !v.down, list = free ? buttons(v).filter(Boolean) : [], want = {}; for (const q of list) want[q[0]] = q;
    if (!(v.mode === 'build' || v.mode === 'free')) openTray(false);
    for (const [id, b] of Object.entries(slots)) {
      const q = want[id]; b.classList.toggle('in', !!q); if (!q) { if (b._s) { b._drop(); b._s = null; } continue; }
      const [, ic, word, act, how = '', x = {}] = q, key = ic + word; b._s = { act, how }; if (b._key !== key) { b._key = key; b.innerHTML = icon(ic, id === 'P' ? 31 : id[0] === 'M' ? 25 : 23) + `<span>${word}</span>`; b.setAttribute('aria-label', word); }
      b.classList.toggle('hot', !!x.hot && !x.off); b.classList.toggle('off', !!x.off); b.classList.toggle('on', !!x.on || (act === 'more' && trayOpen));
    }
    for (const [act, b] of latched) if (!b._s || b._s.act !== act) { latched.delete(act); o.key(act, false, false, false); }   // (its button has gone: the key comes up)
    const held = free && v.holding; if (!held) { dpad._drop(); rock._drop(); fine = false; } dpad.classList.toggle('fine', fine); if (dpad._f !== fine) { dpad._f = fine; dpad.querySelector('text').textContent = fine ? 'fine' : 'turn'; } dpad.classList.toggle('in', !!held); rock.classList.toggle('in', !!held);
    const cw = held ? 276 : v.mode === 'armed' ? 222 : v.mode === 'space' ? 132 : v.climbing ? 88 : 156; document.body.style.setProperty('--cw', cw + 'px'); document.body.classList.toggle('tnarrow', innerWidth - (cw + 200) * U < 210); document.body.classList.toggle('tquiet', !!quiet && o.started());
    const more = free && trayOpen ? rest(v) : [], k = more.map(q => q.join()).join('|') + (v.holding ? 'h' : ''); tray.classList.toggle('in', more.length > 0); document.body.classList.toggle('ttray', more.length > 0); tray.classList.toggle('low', !v.holding);
    if (k !== trayKey) { trayKey = k; for (const b of tray.children) b._drop(); tray.innerHTML = ''; for (const [ic, label, act, how] of more) { const b = el('button', '', icon(ic, 20) + label, tray); b.type = 'button'; b._f = act === 'fine'; b._tray = true; b._look = false; wire(b, () => ({ act, how })); } }
    for (const b of tray.children) if (b._f) b.classList.toggle('on', fine);
    pills(offers, free ? v.offers.slice(0, 2) : [], true); offers.style.setProperty('--of', (OFFER_AT[v.mode] || 136) + 'px'); pills(exits, quiet ? [] : v.exits, false);
    bMic.style.display = v.room ? '' : 'none'; if (v.room) { const live = v.mic === 'live', open = v.mic === 'open'; bMic.classList.toggle('live', live); bMic.classList.toggle('open', open); const h = icon(live || open ? 'mic' : 'micoff', 22); if (bMic._h !== h) { bMic.innerHTML = bMic._h = h; bMic.setAttribute('aria-label', live || open ? 'microphone on: tap to turn it off' : 'microphone off: tap to turn it on, or hold to talk'); } }
    stick.classList.toggle('gone', v.mode === 'space' || !!v.down); coachW.classList.toggle('in', free && !told.w && v.mode === 'walk' && !v.arriving); coachL.classList.toggle('in', free && !told.l && v.mode === 'walk' && !v.arriving);
    if (v.mode === 'space' || v.down) strip.classList.remove('in'); document.body.classList.toggle('tstrip', strip.classList.contains('in'));
    gate();
    const s = innerWidth + 'x' + innerHeight; if (s !== size && !typing()) { const first = !size; size = s; if (!first) dispatchEvent(new Event('resize')); }   // (iOS can tell of a turn before it knows its new size: look again)
  }
  setInterval(refresh, 110); addEventListener('resize', () => { size = innerWidth + 'x' + innerHeight; gate(); });
  function endStick() { stick.classList.add('rest'); stick.classList.remove('held', 'run'); stick.style.left = stick.style.top = ''; knob.style.transform = ''; }
  return {
    refresh, reach: R,
    /** The left thumb: t is down at (x0, y0) and now at (x, y); null when it lifts. Gives { x, y }, each -1 to 1 (up is +y). Pushed past its rim, the stick comes along, so turning back is at once. */
    stick(t) {
      if (!t) { endStick(); return null; }
      let dx = t.x - t.x0, dy = t.y - t.y0; const m = Math.hypot(dx, dy); if (m > R * 1.15) { const k = (m - R * 1.15) / m; t.x0 += dx * k; t.y0 += dy * k; dx = t.x - t.x0; dy = t.y - t.y0; }
      const d = Math.min(1, Math.hypot(dx, dy) / R), a = d < 0.12 ? 0 : (d - 0.12) / 0.88, n = Math.hypot(dx, dy) || 1, k = Math.min(1, 0.72 * R / n);
      stick.classList.remove('rest'); stick.classList.add('held'); stick.classList.toggle('run', a > 0.72); stick.style.left = t.x0 + 'px'; stick.style.top = t.y0 + 'px'; knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
      learn('w', a); return { x: dx / n * a, y: -dy / n * a };
    },
    looked: n => learn('l', n),
    gestures() { strip.classList.toggle('in'); strip.scrollLeft = 0; },
    /** A phone held upright is asked to turn before f() goes ahead (true: it is waiting). */
    needTurn(f) { if (!upright()) return false; waiting = f; gate(); return true; },
    get turning() { return turn.classList.contains('in'); }, get menuOpen() { return menuOpen; }, closeMenu() { openMenu(false); }, get typing() { return typing(); },
    _t: { slots, dpad, rock, menu, root, told },
  };
}
