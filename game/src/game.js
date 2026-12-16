// SPDX-License-Identifier: MIT
'use strict';
/* Mirrorwick — spot the difference.
   Six original scenes, each painted twice by the SAME painter function on a
   800x600 stage. The twin pass flips exactly ten planted differences, so the
   two pictures can never drift apart anywhere else. All art is canvas code:
   no images, no fonts, no network. Deterministic seeded detail (stars,
   grass, stones) is re-seeded identically for both twins. */

const W = 800, H = 600;
const $ = id => document.getElementById(id);

/* ---------- deterministic detail ---------- */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- painter helpers ---------- */
function sky(g, top, mid, bot, horizon) {
  const gr = g.createLinearGradient(0, 0, 0, horizon);
  gr.addColorStop(0, top); gr.addColorStop(0.62, mid); gr.addColorStop(1, bot);
  g.fillStyle = gr; g.fillRect(0, 0, W, horizon);
}
function rect(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
function circ(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
function ell(g, x, y, rx, ry, c, rot) {
  g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, 7); g.fill();
}
function poly(g, pts, c) {
  g.fillStyle = c; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath(); g.fill();
}
function line(g, x1, y1, x2, y2, c, w) {
  g.strokeStyle = c; g.lineWidth = w || 3; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
}
function cloud(g, x, y, s, c) {
  g.fillStyle = c;
  for (const [dx, dy, r] of [[0, 0, 26], [-30, 6, 19], [30, 6, 21], [-12, -10, 20], [14, -8, 17]]) {
    g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, 7); g.fill();
  }
  g.fillRect(x - 46 * s, y, 92 * s, 13 * s);
}
function pine(g, x, y, s, c, trunk) {
  rect(g, x - 3 * s, y - 16 * s, 6 * s, 18 * s, trunk || '#5a3d24');
  for (let i = 0; i < 3; i++) {
    const wdt = (30 - i * 7) * s, top = y - (78 - i * 20) * s;
    poly(g, [[x - wdt, top + 34 * s], [x + wdt, top + 34 * s], [x, top]], c);
  }
}
function roundTree(g, x, y, s, c, c2) {
  rect(g, x - 4 * s, y - 44 * s, 8 * s, 46 * s, '#6b4630');
  line(g, x, y - 40 * s, x - 20 * s, y - 62 * s, '#6b4630', 5 * s);
  line(g, x, y - 42 * s, x + 22 * s, y - 66 * s, '#6b4630', 5 * s);
  circ(g, x, y - 84 * s, 36 * s, c);
  circ(g, x - 30 * s, y - 62 * s, 25 * s, c2 || c);
  circ(g, x + 30 * s, y - 64 * s, 26 * s, c2 || c);
  circ(g, x - 10 * s, y - 96 * s, 18 * s, c2 || c);
}
function bird(g, x, y, s, c) {
  g.strokeStyle = c; g.lineWidth = 2.6 * s; g.lineCap = 'round';
  g.beginPath(); g.arc(x - 9 * s, y, 9 * s, Math.PI * 1.12, Math.PI * 1.92); g.stroke();
  g.beginPath(); g.arc(x + 9 * s, y, 9 * s, Math.PI * 1.08, Math.PI * 1.88); g.stroke();
}
function stars(g, seed, n, ymax, c) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * ymax, s = 0.8 + r() * 1.9;
    g.globalAlpha = 0.35 + r() * 0.65; circ(g, x, y, s, c || '#fff6dd');
  }
  g.globalAlpha = 1;
}
function grassTufts(g, seed, y0, y1, n, c) {
  const r = rng(seed);
  g.strokeStyle = c; g.lineWidth = 2; g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = y0 + r() * (y1 - y0), s = 5 + r() * 8;
    g.beginPath();
    g.moveTo(x, y); g.lineTo(x - 3, y - s);
    g.moveTo(x + 3, y); g.lineTo(x + 4, y - s - 2);
    g.moveTo(x + 6, y); g.lineTo(x + 10, y - s + 1);
    g.stroke();
  }
}
function flowers(g, seed, y0, y1, n, cols) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = 14 + r() * (W - 28), y = y0 + r() * (y1 - y0);
    circ(g, x, y, 3.4, cols[i % cols.length]);
    circ(g, x, y, 1.4, '#fff3c9');
  }
}
function windowPane(g, x, y, w, h, lit, frame) {
  rect(g, x - 3, y - 3, w + 6, h + 6, frame || '#4a3626');
  rect(g, x, y, w, h, lit ? '#ffd98a' : '#33505e');
  if (lit) { const gr = g.createRadialGradient(x + w / 2, y + h / 2, 2, x + w / 2, y + h / 2, w);
    gr.addColorStop(0, 'rgba(255,225,160,.85)'); gr.addColorStop(1, 'rgba(255,225,160,0)');
    g.fillStyle = gr; g.fillRect(x - w / 2, y - h / 2, w * 2, h * 2); }
  line(g, x + w / 2, y, x + w / 2, y + h, frame || '#4a3626', 3);
  line(g, x, y + h / 2, x + w, y + h / 2, frame || '#4a3626', 3);
}
function vignette(g, strength) {
  const gr = g.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  gr.addColorStop(0, 'rgba(20,12,4,0)'); gr.addColorStop(1, `rgba(20,12,4,${strength || 0.22})`);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
function flag(g, x, y, w, h, c, flip) {
  const d = flip ? -1 : 1;
  poly(g, [[x, y], [x + d * w, y + h * 0.32], [x, y + h]], c);
}

/* ================= Scene 1 — Harbor at First Light =================
   diffs: sun, cloud, bird, lamp, lighthouse stripe, sail, flag,
          buoy, cottage window, cat on the pier                        */
function paintHarbor(g, alt) {
  sky(g, '#2e5a74', '#7fb0bd', '#f6cf9a', 370);
  // sun (diff 1: high gold sun -> low pale sun)
  if (!alt) {
    const gr = g.createRadialGradient(645, 105, 8, 645, 105, 120);
    gr.addColorStop(0, 'rgba(255,224,150,.95)'); gr.addColorStop(1, 'rgba(255,224,150,0)');
    g.fillStyle = gr; g.fillRect(505, -20, 280, 260);
    circ(g, 645, 105, 38, '#ffd873'); circ(g, 645, 105, 31, '#ffe9a8');
  } else {
    circ(g, 645, 105, 27, '#f3e2c2'); circ(g, 645, 105, 21, '#f9efdb');
  }
  cloud(g, 430, 78, 0.9, 'rgba(255,240,220,.9)');
  cloud(g, 250, 150, 0.65, 'rgba(255,240,220,.75)');
  if (!alt) cloud(g, 140, 82, 1.05, 'rgba(255,244,226,.95)'); // diff 2: cloud gone
  bird(g, 470, 165, 1, '#33505e'); bird(g, 520, 140, 0.8, '#33505e');
  if (!alt) bird(g, 345, 118, 1.15, '#2b4654'); // diff 3: bird gone
  // distant headland + shore houses (right)
  poly(g, [[520, 370], [640, 300], [800, 330], [800, 370]], '#5d7d76');
  const houses = [[618, 316, '#e8dcc2', '#a8553f'], [672, 306, '#dfe6da', '#7a4a3a'], [728, 318, '#f0e3c8', '#5d7d8a']];
  houses.forEach(([x, y, wall, roof], i) => {
    rect(g, x, y, 44, 34, wall);
    poly(g, [[x - 5, y], [x + 49, y], [x + 22, y - 22]], roof);
    rect(g, x + 17, y + 15, 11, 19, '#5a4632');
    // diff 9: middle cottage window lit -> dark
    windowPane(g, x + 5, y + 8, 11, 12, i === 1 ? !alt : i === 0);
  });
  // sea
  const sea = g.createLinearGradient(0, 365, 0, 600);
  sea.addColorStop(0, '#e9bd84'); sea.addColorStop(0.16, '#7fa8ad'); sea.addColorStop(1, '#2f6373');
  g.fillStyle = sea; g.fillRect(0, 365, W, 235);
  const r = rng(41);
  g.strokeStyle = 'rgba(255,246,220,.5)'; g.lineWidth = 2.4; g.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const x = r() * W, y = 378 + r() * 200, len = 14 + r() * 42;
    g.globalAlpha = 0.16 + r() * 0.4;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y); g.stroke();
  }
  g.globalAlpha = 1;
  // sun glitter path
  const gr2 = g.createLinearGradient(0, 365, 0, 600);
  gr2.addColorStop(0, 'rgba(255,214,130,.55)'); gr2.addColorStop(1, 'rgba(255,214,130,0)');
  g.fillStyle = gr2; poly(g, [[612, 368], [682, 368], [720, 600], [560, 600]], 'rgba(255,214,130,.20)');
  // lighthouse on rocks (left)
  poly(g, [[28, 430], [88, 392], [168, 400], [196, 446], [150, 478], [40, 474]], '#5c5a55');
  poly(g, [[60, 430], [110, 402], [160, 424], [130, 462], [70, 458]], '#6f6c64');
  poly(g, [[84, 402], [140, 402], [130, 238], [94, 238]], '#f2ead8');
  // diff 4: middle stripe red -> teal
  poly(g, [[89, 352], [135, 352], [133, 314], [91, 314]], alt ? '#2f7d84' : '#c14f42');
  poly(g, [[93, 282], [131, 282], [130, 252], [94, 252]], '#c14f42');
  rect(g, 88, 228, 48, 12, '#3c4a52');
  rect(g, 96, 196, 32, 34, '#3c4a52');
  // diff 5: lamp lit -> dark
  if (!alt) {
    const lg = g.createRadialGradient(112, 213, 3, 112, 213, 74);
    lg.addColorStop(0, 'rgba(255,232,160,.95)'); lg.addColorStop(1, 'rgba(255,232,160,0)');
    g.fillStyle = lg; g.fillRect(30, 130, 170, 170);
    circ(g, 112, 213, 11, '#ffe9a8');
  } else circ(g, 112, 213, 11, '#24333c');
  poly(g, [[90, 196], [134, 196], [112, 168]], '#a8433a');
  circ(g, 112, 164, 5, '#3c4a52');
  windowPane(g, 104, 368, 15, 20, true);
  // sailboat centre (diff 6: white sail -> red-striped sail)
  ell(g, 438, 486, 66, 9, 'rgba(20,50,60,.35)');
  poly(g, [[382, 470], [496, 470], [472, 492], [404, 492]], '#7a4a32');
  rect(g, 382, 462, 114, 9, '#96603e');
  line(g, 440, 464, 440, 338, '#5a3d24', 5);
  if (!alt) {
    poly(g, [[448, 348], [448, 458], [506, 458]], '#f7f0dd');
    poly(g, [[432, 360], [432, 458], [388, 458]], '#e9dfc6');
  } else {
    poly(g, [[448, 348], [448, 458], [506, 458]], '#f7f0dd');
    g.save(); g.beginPath(); g.moveTo(448, 348); g.lineTo(448, 458); g.lineTo(506, 458); g.closePath(); g.clip();
    rect(g, 440, 378, 80, 17, '#c14f42'); rect(g, 440, 418, 80, 17, '#c14f42'); g.restore();
    poly(g, [[432, 360], [432, 458], [388, 458]], '#e9dfc6');
  }
  flag(g, 440, 336, 30, 15, '#c65d4e');
  // little fishing boat (diff 7: pennant flag missing)
  ell(g, 632, 528, 54, 8, 'rgba(20,50,60,.35)');
  poly(g, [[584, 512], [684, 512], [662, 534], [602, 534]], '#3f6d6a');
  rect(g, 584, 505, 100, 8, '#5d8a84');
  line(g, 634, 506, 634, 442, '#5a3d24', 4);
  if (!alt) flag(g, 634, 442, 34, 16, '#e8b84b');
  circ(g, 612, 496, 9, '#e8b84b'); circ(g, 652, 496, 9, '#c65d4e');
  // buoy (diff 8: red -> yellow)
  ell(g, 262, 522, 30, 6, 'rgba(20,50,60,.35)');
  poly(g, [[244, 520], [280, 520], [270, 492], [254, 492]], alt ? '#e8b84b' : '#c14f42');
  rect(g, 252, 482, 20, 11, alt ? '#c14f42' : '#f2ead8');
  circ(g, 262, 476, 6, '#3c4a52');
  // pier foreground + crates + cat (diff 10: cat gone)
  poly(g, [[0, 600], [0, 552], [330, 540], [430, 600]], '#6b4c30');
  const r2 = rng(7);
  g.strokeStyle = 'rgba(40,24,10,.45)'; g.lineWidth = 3;
  for (let i = 0; i < 9; i++) { const y = 552 + i * 6; g.beginPath(); g.moveTo(0, y); g.lineTo(330 - i * 4, y - 8); g.stroke(); }
  void r2;
  rect(g, 66, 500, 46, 40, '#96603e'); rect(g, 66, 500, 46, 8, '#7a4a32');
  line(g, 66, 500, 112, 540, '#7a4a32', 4); line(g, 112, 500, 66, 540, '#7a4a32', 4);
  rect(g, 120, 512, 38, 30, '#a9713f'); rect(g, 120, 512, 38, 7, '#7a4a32');
  if (!alt) {
    ell(g, 212, 530, 21, 12, '#2e2a33'); circ(g, 230, 518, 11, '#2e2a33');
    poly(g, [[222, 512], [226, 500], [231, 511]], '#2e2a33');
    poly(g, [[232, 511], [237, 500], [240, 512]], '#2e2a33');
    g.strokeStyle = '#2e2a33'; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(193, 532); g.quadraticCurveTo(172, 524, 176, 504); g.stroke();
    circ(g, 233, 517, 2, '#ffd98a');
  }
  vignette(g, 0.18);
}

/* ================= Scene 2 — Cabin Under the Pines =================
   diffs: moon phase, chimney smoke, owl, roof snow patch, door colour,
          window curtains, sled, snowman scarf, lantern, star cluster */
function paintCabin(g, alt) {
  sky(g, '#16283f', '#33506e', '#8fb0c4', 420);
  stars(g, 99, 130, 330);
  // moon (diff 1: full -> crescent)
  const mg = g.createRadialGradient(668, 96, 10, 668, 96, 110);
  mg.addColorStop(0, 'rgba(240,244,220,.5)'); mg.addColorStop(1, 'rgba(240,244,220,0)');
  g.fillStyle = mg; g.fillRect(540, -20, 260, 240);
  circ(g, 668, 96, 36, '#f2eed8');
  circ(g, 654, 84, 7, '#ddd8c2'); circ(g, 680, 110, 5, '#ddd8c2'); circ(g, 684, 82, 4, '#ddd8c2');
  if (alt) circ(g, 690, 86, 31, '#223d5c');
  // diff 10: bright star cluster top-left gone
  if (!alt) {
    for (const [x, y] of [[118, 74], [150, 52], [184, 78], [140, 104], [206, 48]]) {
      circ(g, x, y, 3.4, '#fff6dd');
      line(g, x - 9, y, x + 9, y, 'rgba(255,246,221,.75)', 2);
      line(g, x, y - 9, x, y + 9, 'rgba(255,246,221,.75)', 2);
    }
  }
  // mountains
  poly(g, [[-20, 420], [150, 190], [320, 420]], '#47617e');
  poly(g, [[110, 252], [150, 190], [196, 254], [168, 240], [150, 258], [132, 238]], '#e9f0f4');
  poly(g, [[240, 420], [470, 160], [700, 420]], '#3c5570');
  poly(g, [[416, 226], [470, 160], [528, 228], [494, 210], [470, 232], [446, 208]], '#f0f5f8');
  poly(g, [[560, 420], [720, 240], [830, 420]], '#47617e');
  poly(g, [[688, 282], [720, 240], [754, 284], [734, 272], [720, 288], [704, 270]], '#e9f0f4');
  // snowy ground
  const gr = g.createLinearGradient(0, 400, 0, 600);
  gr.addColorStop(0, '#dfe9ef'); gr.addColorStop(1, '#b9cdd9');
  g.fillStyle = gr; g.fillRect(0, 408, W, 192);
  ell(g, 180, 470, 300, 42, '#eef4f7'); ell(g, 660, 520, 320, 52, '#e6eff4');
  // back pines
  for (const [x, y, s] of [[52, 452, 1.25], [118, 438, 0.95], [700, 446, 1.15], [756, 462, 1.4], [640, 432, 0.8]])
    pine(g, x, y, s, '#2c4f43');
  // cabin
  rect(g, 268, 356, 264, 150, '#7a5233');
  g.strokeStyle = 'rgba(50,30,14,.5)'; g.lineWidth = 3;
  for (let y = 376; y < 506; y += 19) { g.beginPath(); g.moveTo(268, y); g.lineTo(532, y); g.stroke(); }
  // chimney + smoke (diff 2: smoke gone)
  rect(g, 466, 252, 34, 66, '#8a8d90'); rect(g, 460, 244, 46, 13, '#6f7276');
  if (!alt) {
    g.fillStyle = 'rgba(240,244,246,.85)';
    circ(g, 488, 224, 13, 'rgba(240,244,246,.85)'); circ(g, 506, 198, 18, 'rgba(240,244,246,.7)');
    circ(g, 532, 168, 24, 'rgba(240,244,246,.5)'); circ(g, 566, 140, 30, 'rgba(240,244,246,.32)');
  }
  // roof (diff 4: snow patch on roof gone)
  poly(g, [[238, 364], [400, 252], [562, 364]], '#5d3d26');
  poly(g, [[238, 364], [400, 252], [562, 364], [540, 364], [400, 272], [260, 364]], '#6f4a2e');
  if (!alt) poly(g, [[330, 310], [400, 258], [452, 296], [420, 306], [398, 288], [366, 312]], '#f2f7fa');
  else poly(g, [[386, 270], [400, 258], [416, 270], [400, 280]], '#f2f7fa');
  // door (diff 5: red -> green) + wreath
  rect(g, 378, 414, 48, 92, alt ? '#3f6d4e' : '#a8433a');
  rect(g, 378, 414, 48, 92, 'rgba(0,0,0,0)');
  g.strokeStyle = 'rgba(30,18,8,.55)'; g.lineWidth = 3; g.strokeRect(378, 414, 48, 92);
  circ(g, 402, 444, 13, '#2c5f43'); circ(g, 402, 444, 8, alt ? '#3f6d4e' : '#a8433a');
  circ(g, 394, 436, 3, '#d96a5a'); circ(g, 410, 438, 3, '#d96a5a'); circ(g, 402, 454, 3, '#e8b84b');
  circ(g, 418, 466, 4, '#e8c476');
  // windows (diff 6: left curtains open -> closed red)
  windowPane(g, 300, 396, 46, 52, true);
  if (!alt) { rect(g, 300, 396, 10, 52, '#c65d4e'); rect(g, 336, 396, 10, 52, '#c65d4e'); }
  else { rect(g, 300, 396, 46, 52, '#a8433a'); line(g, 323, 396, 323, 448, '#7e2f28', 4); }
  windowPane(g, 456, 396, 46, 52, true);
  rect(g, 456, 396, 9, 52, '#c65d4e'); rect(g, 493, 396, 9, 52, '#c65d4e');
  // porch lantern (diff 9: lit -> dark)
  line(g, 352, 384, 352, 402, '#3c2a1a', 3);
  rect(g, 342, 402, 20, 26, '#3c2a1a');
  if (!alt) {
    const lg = g.createRadialGradient(352, 415, 2, 352, 415, 52);
    lg.addColorStop(0, 'rgba(255,220,150,.9)'); lg.addColorStop(1, 'rgba(255,220,150,0)');
    g.fillStyle = lg; g.fillRect(292, 356, 120, 120);
    rect(g, 346, 406, 12, 18, '#ffd98a');
  } else rect(g, 346, 406, 12, 18, '#24333c');
  // path + footprints
  poly(g, [[384, 506], [424, 506], [470, 600], [330, 600]], '#cfdde6');
  const r = rng(5); g.fillStyle = 'rgba(120,150,170,.55)';
  for (let i = 0; i < 8; i++) ell(g, 396 + (i % 2) * 18 - 6 + r() * 5, 520 + i * 10, 5, 3, 'rgba(120,150,170,.55)');
  // snowman (diff 8: scarf red -> blue)
  ell(g, 150, 556, 52, 12, 'rgba(110,140,165,.4)');
  circ(g, 150, 522, 34, '#f4f8fa'); circ(g, 150, 474, 24, '#f8fbfc'); circ(g, 150, 438, 17, '#ffffff');
  circ(g, 144, 434, 2.6, '#22303a'); circ(g, 157, 434, 2.6, '#22303a');
  poly(g, [[150, 440], [172, 445], [150, 448]], '#e07b39');
  circ(g, 150, 470, 3.4, '#22303a'); circ(g, 150, 486, 3.4, '#22303a');
  line(g, 128, 476, 96, 452, '#6b4630', 5); line(g, 172, 476, 204, 458, '#6b4630', 5);
  rect(g, 131, 452, 38, 11, alt ? '#3a6ea8' : '#c14f42');
  rect(g, 158, 460, 11, 30, alt ? '#3a6ea8' : '#c14f42');
  // sled (diff 7: sled gone)
  if (!alt) {
    g.save(); g.translate(636, 528); g.rotate(-0.06);
    rect(g, -52, -14, 104, 10, '#a8433a');
    for (let i = -40; i <= 40; i += 20) rect(g, i - 4, -26, 8, 14, '#c65d4e');
    g.strokeStyle = '#8a8d90'; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-58, 8); g.lineTo(44, 8); g.quadraticCurveTo(66, 8, 64, -10); g.stroke();
    line(g, -34, -4, -34, 8, '#6f7276', 5); line(g, 30, -4, 30, 8, '#6f7276', 5);
    g.restore();
  }
  // owl on branch (diff 3: owl gone)
  pine(g, 86, 560, 1.9, '#24443a');
  line(g, 86, 452, 168, 438, '#4a3626', 7);
  if (!alt) {
    ell(g, 140, 416, 17, 23, '#8a6a4a'); circ(g, 140, 396, 14, '#9a7a56');
    circ(g, 134, 394, 6.5, '#f2ead8'); circ(g, 147, 394, 6.5, '#f2ead8');
    circ(g, 134, 394, 3, '#22303a'); circ(g, 147, 394, 3, '#22303a');
    poly(g, [[137, 400], [144, 400], [140, 406]], '#e8b84b');
    ell(g, 140, 420, 10, 14, '#c9b18c');
  }
  pine(g, 726, 574, 2.0, '#24443a');
  // falling snow specks (seeded, same both twins)
  const r2 = rng(31); g.fillStyle = 'rgba(255,255,255,.8)';
  for (let i = 0; i < 70; i++) circ(g, r2() * W, r2() * H, 1.2 + r2() * 2, 'rgba(255,255,255,.75)');
  vignette(g, 0.2);
}

/* ================= Scene 3 — Lantern Market =================
   diffs: clock hands, banner flag, awning stripes, hanging lantern,
          bread loaves, cat in window, bicycle wheel, flower pots,
          sign sun, pigeon                                             */
function paintMarket(g, alt) {
  sky(g, '#f2b879', '#f7d9a8', '#fdf0d2', 300);
  circ(g, 96, 82, 34, '#ffdf9e'); circ(g, 96, 82, 27, '#ffedb8');
  cloud(g, 330, 70, 0.8, 'rgba(255,250,238,.9)');
  cloud(g, 640, 56, 0.65, 'rgba(255,250,238,.85)');
  rect(g, 0, 296, W, 304, '#e2c298'); // street-level backdrop behind stalls
  // rooftops silhouette
  poly(g, [[0, 300], [0, 210], [90, 168], [180, 210], [180, 300]], '#c98a6a');
  poly(g, [[560, 300], [560, 196], [668, 150], [780, 196], [800, 188], [800, 300]], '#bd7f63');
  // clock tower centre (diff 1: hands 4:00 -> 7:25)
  rect(g, 362, 150, 76, 230, '#e6d3ae');
  poly(g, [[350, 152], [450, 152], [400, 92]], '#8a5a48');
  circ(g, 400, 86, 7, '#c99a3f');
  circ(g, 400, 196, 30, '#fdf6e2');
  g.strokeStyle = '#6b4c30'; g.lineWidth = 4; g.beginPath(); g.arc(400, 196, 30, 0, 7); g.stroke();
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    line(g, 400 + Math.sin(a) * 24, 196 - Math.cos(a) * 24, 400 + Math.sin(a) * 28, 196 - Math.cos(a) * 28, '#6b4c30', 2.4);
  }
  if (!alt) { line(g, 400, 196, 400, 176, '#3c2a1a', 5); line(g, 400, 196, 416, 206, '#3c2a1a', 5); }
  else { line(g, 400, 196, 386, 212, '#3c2a1a', 5); line(g, 400, 196, 400, 218, '#3c2a1a', 4); }
  circ(g, 400, 196, 4, '#3c2a1a');
  windowPane(g, 386, 262, 28, 42, false);
  // buildings left / right
  rect(g, 0, 268, 300, 212, '#e8c9a0');
  rect(g, 500, 268, 300, 212, '#dfb98f');
  rect(g, 0, 268, 300, 14, '#b97f56'); rect(g, 500, 268, 300, 14, '#a8734f');
  // upper windows; cat in one (diff 6)
  for (const [x, y] of [[36, 302], [118, 302], [200, 302], [548, 302], [636, 302], [716, 302]])
    windowPane(g, x, y, 44, 56, false, '#7a5638');
  if (!alt) {
    ell(g, 222, 344, 15, 10, '#3a3a44'); circ(g, 234, 334, 9, '#3a3a44');
    poly(g, [[228, 330], [230, 320], [235, 329]], '#3a3a44');
    poly(g, [[236, 329], [241, 320], [243, 330]], '#3a3a44');
    circ(g, 232, 333, 1.8, '#ffd98a'); circ(g, 238, 333, 1.8, '#ffd98a');
  }
  // flower boxes (diff 8: right box flowers pink -> gone/empty)
  for (const x of [36, 118, 548, 636]) {
    rect(g, x - 3, 360, 50, 12, '#8a5a3a');
    for (let i = 0; i < 5; i++) { circ(g, x + 5 + i * 10, 358, 5, i % 2 ? '#c65d4e' : '#e8b84b'); circ(g, x + 8 + i * 10, 354, 4, '#5d8a5a'); }
  }
  rect(g, 713, 360, 50, 12, '#8a5a3a');
  if (!alt) for (let i = 0; i < 5; i++) { circ(g, 721 + i * 10, 358, 5.5, '#d96a9a'); circ(g, 724 + i * 10, 353, 4, '#5d8a5a'); }
  // bunting across street (diff 2: one flag colour/order — centre flag teal->red handled below)
  const buntCols = ['#c65d4e', '#e8b84b', '#5d8a84', '#c65d4e', '#e8b84b', '#5d8a84', '#c65d4e', '#e8b84b'];
  g.strokeStyle = 'rgba(90,60,35,.8)'; g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(6, 238); g.quadraticCurveTo(400, 300, 794, 232); g.stroke();
  for (let i = 0; i < 8; i++) {
    const t = 0.07 + i * 0.123;
    const x = (1 - t) * (1 - t) * 6 + 2 * (1 - t) * t * 400 + t * t * 794;
    const y = (1 - t) * (1 - t) * 238 + 2 * (1 - t) * t * 300 + t * t * 232;
    // diff 2: 4th flag (near x~330,y~272) red -> purple
    const c = (i === 3 && alt) ? '#7a4a9a' : buntCols[i];
    poly(g, [[x - 13, y], [x + 13, y + 1], [x, y + 30]], c);
  }
  // hanging lanterns (diff 4: one lantern missing at right)
  for (const [x, y, c] of [[150, 404, '#e8b84b'], [262, 420, '#c65d4e'], [540, 420, '#5d8a84']]) {
    line(g, x, y - 34, x, y - 14, '#5a4632', 2.5);
    ell(g, x, y, 15, 19, c); ell(g, x, y, 8, 19, 'rgba(255,240,200,.55)');
    rect(g, x - 7, y - 21, 14, 5, '#5a4632'); rect(g, x - 7, y + 17, 14, 5, '#5a4632');
  }
  if (!alt) {
    line(g, 664, 370, 664, 390, '#5a4632', 2.5);
    ell(g, 664, 404, 15, 19, '#e8b84b'); ell(g, 664, 404, 8, 19, 'rgba(255,240,200,.55)');
    rect(g, 657, 383, 14, 5, '#5a4632'); rect(g, 657, 421, 14, 5, '#5a4632');
  }
  // left stall: awning (diff 3: stripes red/cream -> teal/cream) + bread (diff 5: 3 loaves -> 2)
  poly(g, [[28, 452], [272, 452], [246, 408], [54, 408]], alt ? '#3f7d7a' : '#b84a3e');
  g.save(); g.beginPath(); g.moveTo(28, 452); g.lineTo(272, 452); g.lineTo(246, 408); g.lineTo(54, 408); g.closePath(); g.clip();
  for (let x = 44; x < 280; x += 42) rect(g, x, 400, 21, 60, '#f6ecd9');
  g.restore();
  for (let x = 40; x < 268; x += 24) circ(g, x, 452, 12, alt ? '#3f7d7a' : '#b84a3e');
  rect(g, 48, 452, 204, 66, '#8a6238');
  rect(g, 40, 512, 220, 12, '#6f4a2e');
  const loaves = alt ? [[92, 494], [150, 494]] : [[86, 494], [140, 494], [194, 494]];
  for (const [x, y] of loaves) {
    ell(g, x, y, 24, 13, '#d99a4e'); ell(g, x, y - 4, 20, 10, '#e8b468');
    line(g, x - 10, y - 9, x - 4, y - 4, '#b97f3a', 2.5); line(g, x + 2, y - 10, x + 8, y - 5, '#b97f3a', 2.5);
  }
  for (let i = 0; i < 6; i++) circ(g, 74 + i * 30, 470, 8, i % 2 ? '#e07b39' : '#c94f42');
  // right stall: fruit + sign (diff 9: sun on sign -> moon)
  poly(g, [[528, 452], [772, 452], [746, 408], [554, 408]], '#5d7d4a');
  g.save(); g.beginPath(); g.moveTo(528, 452); g.lineTo(772, 452); g.lineTo(746, 408); g.lineTo(554, 408); g.closePath(); g.clip();
  for (let x = 544; x < 780; x += 42) rect(g, x, 400, 21, 60, '#f6ecd9');
  g.restore();
  for (let x = 540; x < 768; x += 24) circ(g, x, 452, 12, '#5d7d4a');
  rect(g, 548, 452, 204, 66, '#8a6238');
  rect(g, 540, 512, 220, 12, '#6f4a2e');
  const r = rng(17);
  for (let i = 0; i < 26; i++) circ(g, 566 + r() * 168, 466 + r() * 34, 8, ['#c94f42', '#e8b84b', '#7fae56', '#e07b39'][i % 4]);
  // hanging sign centre-right above stall
  line(g, 650, 452, 650, 470, '#5a4632', 3);
  rect(g, 616, 470, 68, 44, '#f6ecd9'); g.strokeStyle = '#8a6238'; g.lineWidth = 3; g.strokeRect(616, 470, 68, 44);
  if (!alt) {
    circ(g, 650, 492, 12, '#e8b84b');
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4;
      line(g, 650 + Math.cos(a) * 15, 492 + Math.sin(a) * 15, 650 + Math.cos(a) * 20, 492 + Math.sin(a) * 20, '#e8b84b', 3); }
  } else {
    circ(g, 650, 492, 13, '#33506e'); circ(g, 657, 487, 11, '#f6ecd9');
  }
  // cobbled street
  rect(g, 0, 524, W, 76, '#b99a76');
  const r2 = rng(23); g.strokeStyle = 'rgba(110,82,52,.5)'; g.lineWidth = 2;
  for (let i = 0; i < 60; i++) { g.beginPath(); g.ellipse(r2() * W, 532 + r2() * 62, 16 + r2() * 14, 6, 0, 0, 7); g.stroke(); }
  // bicycle leaning centre (diff 7: front wheel smaller / missing basket?) -> basket gone
  const bx = 368, by = 556;
  g.strokeStyle = '#33505e'; g.lineWidth = 4;
  g.beginPath(); g.arc(bx - 42, by, 26, 0, 7); g.stroke();
  g.beginPath(); g.arc(bx + 46, by, 26, 0, 7); g.stroke();
  line(g, bx - 42, by, bx - 2, by - 34, '#c14f42', 5);
  line(g, bx - 2, by - 34, bx + 34, by - 36, '#c14f42', 5);
  line(g, bx + 34, by - 36, bx + 46, by, '#c14f42', 5);
  line(g, bx - 2, by - 34, bx + 4, by, '#c14f42', 5);
  line(g, bx + 4, by, bx - 42, by, '#c14f42', 4);
  line(g, bx - 12, by - 42, bx + 6, by - 42, '#3c2a1a', 6);
  line(g, bx + 34, by - 36, bx + 30, by - 48, '#33505e', 4);
  line(g, bx + 20, by - 50, bx + 42, by - 48, '#33505e', 4);
  if (!alt) { // basket with flowers
    poly(g, [[bx + 36, by - 46], [bx + 66, by - 46], [bx + 60, by - 22], [bx + 42, by - 22]], '#a9713f');
    circ(g, bx + 44, by - 50, 7, '#d96a9a'); circ(g, bx + 56, by - 52, 7, '#e8b84b'); circ(g, bx + 50, by - 44, 6, '#c65d4e');
  }
  // pigeon (diff 10: pigeon gone)
  if (!alt) {
    ell(g, 258, 562, 17, 11, '#8a93a4'); circ(g, 272, 552, 8, '#6f7d94');
    poly(g, [[279, 552], [289, 555], [279, 558]], '#e8b84b');
    poly(g, [[243, 558], [226, 566], [244, 568]], '#6f7d94');
    circ(g, 274, 550, 2, '#22303a');
    line(g, 256, 572, 256, 580, '#c65d4e', 2.5); line(g, 264, 572, 264, 580, '#c65d4e', 2.5);
  }
  vignette(g, 0.16);
}

/* ================= Scene 4 — The Koi Pond Garden =================
   diffs: torii/bridge lantern, cherry blossom cluster, koi colour,
          lily flower, turtle, stone lantern flame, dragonfly,
          bamboo stalk count, waterfall ribbon, frog               */
function paintPond(g, alt) {
  sky(g, '#a8d4de', '#d8ecd9', '#f4f0d4', 260);
  circ(g, 706, 74, 30, '#fff3c9'); circ(g, 706, 74, 23, '#fff9e0');
  cloud(g, 210, 66, 0.85, 'rgba(255,255,250,.92)');
  cloud(g, 520, 96, 0.6, 'rgba(255,255,250,.8)');
  // far hills + bamboo grove right (diff 8: one tall stalk missing)
  poly(g, [[0, 280], [180, 190], [380, 280]], '#7fae8a');
  poly(g, [[300, 280], [540, 176], [800, 280]], '#6d9e7c');
  const stalks = alt ? [646, 682, 754, 786] : [646, 682, 718, 754, 786];
  for (const x of stalks) {
    rect(g, x, 96, 13, 210, '#5d9e6e');
    for (let y = 130; y < 300; y += 42) rect(g, x, y, 13, 5, '#487d56');
    for (let i = 0; i < 5; i++) ell(g, x + (i % 2 ? 26 : -16), 116 + i * 34, 24, 7, '#6fae7c', i % 2 ? 0.5 : -0.5);
  }
  // ground
  const gr = g.createLinearGradient(0, 270, 0, 600);
  gr.addColorStop(0, '#8fbf7e'); gr.addColorStop(1, '#5d9455');
  g.fillStyle = gr; g.fillRect(0, 272, W, 328);
  grassTufts(g, 61, 300, 590, 90, '#4d8148');
  // pond
  ell(g, 400, 452, 330, 128, '#3f7d8a');
  ell(g, 400, 446, 316, 118, '#57a0ac');
  ell(g, 330, 420, 190, 66, 'rgba(190,230,230,.35)');
  const r = rng(77); g.strokeStyle = 'rgba(240,252,252,.55)'; g.lineWidth = 2.4;
  for (let i = 0; i < 26; i++) {
    const x = 120 + r() * 560, y = 366 + r() * 168;
    g.globalAlpha = 0.2 + r() * 0.45;
    g.beginPath(); g.ellipse(x, y, 12 + r() * 26, 4.5, 0, 0.2, 2.6); g.stroke();
  }
  g.globalAlpha = 1;
  // waterfall left into pond (diff 9: ribbon narrower / second ribbon gone)
  poly(g, [[28, 330], [120, 306], [150, 400], [40, 430]], '#7d8a8a');
  poly(g, [[52, 340], [104, 324], [122, 396], [66, 414]], '#93a3a0');
  const ribbons = alt ? [[84, 330]] : [[72, 330], [98, 326]];
  for (const [x, y] of ribbons) {
    const wg = g.createLinearGradient(0, y, 0, 440);
    wg.addColorStop(0, 'rgba(230,248,252,.95)'); wg.addColorStop(1, 'rgba(190,228,238,.75)');
    g.fillStyle = wg;
    g.beginPath(); g.moveTo(x - 8, y); g.quadraticCurveTo(x + 4, 386, x - 2, 438);
    g.lineTo(x + 16, 438); g.quadraticCurveTo(x + 16, 386, x + 10, y); g.closePath(); g.fill();
  }
  ell(g, 92, 444, 44, 11, 'rgba(245,252,252,.8)');
  // arched bridge
  g.strokeStyle = '#a8433a'; g.lineWidth = 17; g.lineCap = 'round';
  g.beginPath(); g.moveTo(238, 428); g.quadraticCurveTo(400, 336, 562, 428); g.stroke();
  g.strokeStyle = '#c65d4e'; g.lineWidth = 7;
  g.beginPath(); g.moveTo(238, 406); g.quadraticCurveTo(400, 314, 562, 406); g.stroke();
  for (let i = 0; i <= 6; i++) {
    const t = i / 6, x = 238 + t * 324;
    const yTop = 406 - Math.sin(t * Math.PI) * 46, yBot = 428 - Math.sin(t * Math.PI) * 46;
    line(g, x, yTop, x, yBot, '#8a3a32', 6);
    circ(g, x, yTop - 3, 5, '#e8c476');
  }
  // bridge lantern (diff 1: hanging lantern under arch centre gone)
  if (!alt) {
    line(g, 400, 392, 400, 408, '#5a4632', 3);
    ell(g, 400, 424, 14, 17, '#e8b84b'); ell(g, 400, 424, 7, 17, 'rgba(255,244,205,.7)');
    rect(g, 393, 405, 14, 5, '#5a4632'); rect(g, 393, 439, 14, 5, '#5a4632');
  }
  // cherry tree left (diff 2: pink cluster -> green)
  rect(g, 150, 300, 15, 96, '#5d4030');
  line(g, 157, 316, 104, 262, '#5d4030', 9); line(g, 160, 306, 224, 252, '#5d4030', 9);
  line(g, 158, 300, 162, 238, '#5d4030', 8);
  circ(g, 104, 246, 44, '#f0b8c8'); circ(g, 224, 238, 46, '#f0b8c8');
  circ(g, 164, 212, 50, '#f6cbd8'); circ(g, 120, 282, 34, '#eaa4ba'); circ(g, 216, 280, 32, '#eaa4ba');
  circ(g, 164, 212, 50, 'rgba(0,0,0,0)');
  if (alt) { circ(g, 104, 246, 44, '#7fae6e'); circ(g, 96, 232, 26, '#8fbf7e'); }
  const r2 = rng(9);
  for (let i = 0; i < 26; i++) ell(g, 70 + r2() * 220, 300 + r2() * 130, 5, 3, 'rgba(246,203,216,.85)', r2() * 3);
  // stone lantern right shore (diff 6: flame lit -> dark)
  rect(g, 618, 486, 34, 12, '#8a8d90'); rect(g, 628, 446, 14, 42, '#9a9da0');
  rect(g, 612, 414, 46, 34, '#8a8d90');
  if (!alt) {
    const lg = g.createRadialGradient(635, 431, 2, 635, 431, 46);
    lg.addColorStop(0, 'rgba(255,222,150,.9)'); lg.addColorStop(1, 'rgba(255,222,150,0)');
    g.fillStyle = lg; g.fillRect(582, 380, 110, 110);
    rect(g, 624, 422, 22, 18, '#ffd98a');
  } else rect(g, 624, 422, 22, 18, '#33505e');
  poly(g, [[604, 416], [666, 416], [635, 390]], '#6f7276');
  circ(g, 635, 386, 6, '#8a8d90');
  // lily pads + flower (diff 4: pink lotus gone)
  for (const [x, y, s] of [[252, 500, 1], [540, 512, 1.15], [618, 470, 0.8], [330, 548, 0.9]]) {
    g.fillStyle = '#4d9455'; g.beginPath();
    g.moveTo(x, y); g.arc(x, y, 27 * s, 0.5, 5.9); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(30,80,40,.5)'; g.lineWidth = 2;
    g.beginPath(); g.arc(x, y, 17 * s, 0.6, 5.6); g.stroke();
  }
  if (!alt) {
    for (let i = -2; i <= 2; i++) ell(g, 252 + i * 10, 482 - (2 - Math.abs(i)) * 5, 8, 15, i % 2 ? '#f0a8c0' : '#f6c4d4', i * 0.42);
    circ(g, 252, 484, 6, '#e8b84b');
  }
  // koi (diff 3: big koi orange -> white)
  function koi(x, y, ang, body, patch) {
    g.save(); g.translate(x, y); g.rotate(ang);
    ell(g, 0, 0, 34, 13, body);
    poly(g, [[-30, 0], [-50, -13], [-46, 0], [-50, 13]], body);
    ell(g, 8, -3, 15, 8, patch); ell(g, -14, 4, 10, 6, patch);
    circ(g, 24, -5, 3, '#22303a'); circ(g, 24, 5, 3, '#22303a');
    g.restore();
  }
  koi(430, 506, 0.35, alt ? '#f6f2e6' : '#e07b39', alt ? '#d8d2c2' : '#f6ecd9');
  koi(300, 448, -0.5, '#f6f2e6', '#c14f42');
  koi(556, 436, 2.7, '#e8b84b', '#c14f42');
  // turtle on rock (diff 5: turtle gone)
  ell(g, 168, 528, 46, 17, '#7d8a8a'); ell(g, 168, 520, 36, 13, '#93a3a0');
  if (!alt) {
    ell(g, 168, 504, 27, 16, '#5d8a5a'); ell(g, 168, 500, 20, 12, '#6fa06a');
    circ(g, 198, 502, 8, '#7fae7c'); circ(g, 201, 500, 2, '#22303a');
    ell(g, 148, 518, 8, 5, '#7fae7c'); ell(g, 188, 518, 8, 5, '#7fae7c');
    g.strokeStyle = 'rgba(40,80,45,.6)'; g.lineWidth = 2;
    g.beginPath(); g.ellipse(168, 500, 11, 8, 0, 0, 7); g.stroke();
  }
  // frog on pad bottom-right (diff 10: frog gone)
  if (!alt) {
    ell(g, 668, 548, 16, 11, '#6fae56'); circ(g, 658, 538, 6, '#7fbe66'); circ(g, 676, 538, 6, '#7fbe66');
    circ(g, 658, 537, 2.6, '#22303a'); circ(g, 676, 537, 2.6, '#22303a');
    ell(g, 667, 552, 9, 6, '#cfe8b8');
  }
  g.fillStyle = '#4d9455'; g.beginPath(); g.moveTo(668, 556); g.arc(668, 556, 30, 0.4, 6.0); g.closePath(); g.fill();
  if (!alt) { ell(g, 668, 544, 15, 10, '#6fae56'); circ(g, 659, 535, 5.5, '#7fbe66'); circ(g, 675, 535, 5.5, '#7fbe66');
    circ(g, 659, 534, 2.4, '#22303a'); circ(g, 675, 534, 2.4, '#22303a'); }
  // dragonfly (diff 7: dragonfly gone)
  if (!alt) {
    ell(g, 486, 286, 26, 7, 'rgba(220,242,248,.75)', -0.5);
    ell(g, 512, 300, 26, 7, 'rgba(220,242,248,.75)', 0.6);
    line(g, 484, 312, 520, 292, '#3a7d9e', 6);
    circ(g, 522, 291, 7, '#2f6d8a'); circ(g, 525, 288, 2.6, '#22303a');
  }
  flowers(g, 43, 330, 380, 16, ['#f0a8c0', '#fdf6e2', '#e8b84b']);
  vignette(g, 0.14);
}

/* ================= Scene 5 — Observatory in the Dunes =================
   diffs: ringed planet, shooting star, dome slit light, telescope aim,
          tent colour, campfire, cactus flower, flag, lantern string,
          small moon                                                     */
function paintObservatory(g, alt) {
  sky(g, '#101c38', '#27355e', '#6a5a7e', 400);
  stars(g, 123, 190, 380);
  // ringed planet (diff 1: rings gone)
  const pg = g.createRadialGradient(150, 118, 8, 150, 118, 90);
  pg.addColorStop(0, 'rgba(240,210,170,.45)'); pg.addColorStop(1, 'rgba(240,210,170,0)');
  g.fillStyle = pg; g.fillRect(40, 10, 230, 220);
  circ(g, 150, 118, 42, '#e0b48a');
  g.save(); g.beginPath(); g.arc(150, 118, 42, 0, 7); g.clip();
  rect(g, 104, 96, 94, 11, '#c98f66'); rect(g, 104, 122, 94, 13, '#d8a87c'); rect(g, 104, 146, 94, 9, '#c98f66');
  ell(g, 168, 112, 13, 8, '#b87a52');
  g.restore();
  if (!alt) {
    g.strokeStyle = '#e8d2a8'; g.lineWidth = 9;
    g.beginPath(); g.ellipse(150, 122, 74, 19, -0.22, 0.15, Math.PI - 0.1); g.stroke();
    g.strokeStyle = 'rgba(232,210,168,.85)'; g.lineWidth = 7;
    g.beginPath(); g.ellipse(150, 122, 74, 19, -0.22, Math.PI + 0.1, Math.PI * 2 - 0.15); g.stroke();
  }
  // small moon (diff 10: second tiny moon gone)
  circ(g, 700, 84, 24, '#e9e4d2'); circ(g, 691, 76, 5, '#d2ccba'); circ(g, 708, 94, 4, '#d2ccba');
  if (!alt) circ(g, 756, 140, 11, '#dcd6c4');
  // shooting star (diff 2: gone)
  if (!alt) {
    const sg = g.createLinearGradient(430, 70, 540, 140);
    sg.addColorStop(0, 'rgba(255,250,225,0)'); sg.addColorStop(1, 'rgba(255,250,225,.95)');
    g.strokeStyle = sg; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(430, 70); g.lineTo(538, 138); g.stroke();
    circ(g, 540, 140, 5, '#fffbe8');
    line(g, 528, 140, 552, 140, 'rgba(255,251,232,.8)', 2.4);
    line(g, 540, 128, 540, 152, 'rgba(255,251,232,.8)', 2.4);
  }
  // mesas + dunes
  poly(g, [[0, 400], [0, 322], [150, 300], [250, 322], [260, 400]], '#5a4460');
  poly(g, [[580, 400], [620, 316], [740, 298], [800, 320], [800, 400]], '#52405c');
  const dg = g.createLinearGradient(0, 390, 0, 600);
  dg.addColorStop(0, '#c99a6e'); dg.addColorStop(1, '#9a6f4c');
  g.fillStyle = dg; g.fillRect(0, 396, W, 204);
  ell(g, 170, 486, 330, 58, '#d8ac7e'); ell(g, 660, 540, 340, 62, '#caa072');
  g.strokeStyle = 'rgba(120,82,50,.45)'; g.lineWidth = 2.6;
  const r = rng(19);
  for (let i = 0; i < 22; i++) {
    const x = r() * 720, y = 440 + r() * 140;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 34, y - 7, x + 72, y); g.stroke();
  }
  // observatory building centre-left
  rect(g, 268, 372, 210, 118, '#e2d6c2');
  rect(g, 268, 372, 210, 14, '#b8a888');
  for (let x = 286; x < 470; x += 34) rect(g, x, 400, 3, 90, 'rgba(140,120,90,.35)');
  // dome (diff 3: slit dark -> glowing)
  g.fillStyle = '#8fa3b8'; g.beginPath(); g.arc(373, 374, 96, Math.PI, 0); g.closePath(); g.fill();
  g.fillStyle = '#a8bccd'; g.beginPath(); g.arc(348, 374, 82, Math.PI, Math.PI * 1.62); g.closePath(); g.fill();
  g.save(); g.beginPath(); g.arc(373, 374, 96, Math.PI, 0); g.closePath(); g.clip();
  poly(g, [[396, 374], [438, 374], [424, 282], [392, 282]], alt ? '#ffd98a' : '#2c3a52');
  if (alt) { const lg = g.createLinearGradient(0, 280, 0, 374);
    lg.addColorStop(0, 'rgba(255,230,170,.95)'); lg.addColorStop(1, 'rgba(255,217,138,.55)');
    g.fillStyle = lg; poly(g, [[396, 374], [438, 374], [424, 282], [392, 282]], 'rgba(255,225,160,.85)'); }
  g.restore();
  rect(g, 262, 368, 222, 12, '#7d92a8');
  // telescope poking from slit (diff 4: aims higher)
  g.save(); g.translate(414, 330); g.rotate(alt ? -0.95 : -0.55);
  rect(g, 0, -11, 92, 22, '#c9d4de'); rect(g, 78, -14, 20, 28, '#8fa3b8');
  rect(g, -14, -8, 16, 16, '#5d7288'); circ(g, 100, 0, 8, '#bfe0ee');
  g.restore();
  // door + windows
  rect(g, 352, 428, 42, 62, '#6a4a36');
  g.strokeStyle = 'rgba(40,24,12,.6)'; g.lineWidth = 3; g.strokeRect(352, 428, 42, 62);
  circ(g, 386, 462, 4, '#e8c476');
  windowPane(g, 292, 408, 34, 40, true, '#6a563e');
  windowPane(g, 424, 408, 34, 40, true, '#6a563e');
  // flag on dome pole (diff 8: flag colour gold -> red)
  line(g, 300, 300, 300, 252, '#d8d2c2', 4);
  flag(g, 300, 252, 38, 19, alt ? '#c14f42' : '#e8b84b');
  // tent right (diff 5: orange -> teal)
  poly(g, [[556, 502], [648, 408], [740, 502]], alt ? '#3f7d7a' : '#e07b39');
  poly(g, [[648, 408], [740, 502], [648, 502]], alt ? '#356a67' : '#c9662f');
  poly(g, [[620, 502], [648, 448], [676, 502]], '#4a3428');
  line(g, 648, 408, 648, 386, '#8a6a4a', 4);
  flag(g, 648, 386, 26, 13, '#f6ecd9');
  // campfire (diff 6: fire out, only logs)
  ell(g, 648, 546, 44, 10, 'rgba(90,58,32,.4)');
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; circ(g, 648 + Math.cos(a) * 34, 544 + Math.sin(a) * 8, 7, '#8a8d90'); }
  line(g, 626, 548, 668, 536, '#6b4630', 8); line(g, 670, 548, 628, 536, '#7a5233', 8);
  if (!alt) {
    const fg = g.createRadialGradient(648, 522, 4, 648, 522, 74);
    fg.addColorStop(0, 'rgba(255,200,110,.75)'); fg.addColorStop(1, 'rgba(255,160,70,0)');
    g.fillStyle = fg; g.fillRect(562, 440, 176, 140);
    poly(g, [[630, 542], [648, 492], [666, 542]], '#e07b39');
    poly(g, [[638, 542], [648, 508], [659, 542]], '#f2b84b');
    poly(g, [[643, 542], [648, 522], [654, 542]], '#fff0c0');
    circ(g, 636, 486, 3, '#ffd98a'); circ(g, 660, 474, 2.6, '#ffd98a'); circ(g, 648, 462, 2.2, '#ffe9a8');
  }
  // cactus left (diff 7: pink flower gone)
  function cactus(x, y, s) {
    g.fillStyle = '#4d8a5e';
    g.beginPath(); g.roundRect(x - 13 * s, y - 104 * s, 26 * s, 106 * s, 13 * s); g.fill();
    g.beginPath(); g.roundRect(x - 40 * s, y - 78 * s, 15 * s, 42 * s, 7 * s); g.fill();
    rect(g, x - 40 * s, y - 48 * s, 30 * s, 13 * s, '#4d8a5e');
    g.beginPath(); g.roundRect(x + 26 * s, y - 92 * s, 15 * s, 48 * s, 7 * s); g.fill();
    rect(g, x + 10 * s, y - 58 * s, 30 * s, 13 * s, '#4d8a5e');
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2;
    for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(x - 8 * s, y - i * 16 * s); g.lineTo(x + 8 * s, y - i * 16 * s); g.stroke(); }
  }
  cactus(118, 528, 1.15);
  if (!alt) {
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3;
      ell(g, 118 + Math.cos(a) * 11, 398 + Math.sin(a) * 9, 9, 6, '#f0a8c0', a); }
    circ(g, 118, 398, 6, '#e8b84b');
  }
  cactus(756, 556, 0.72);
  // lantern string observatory -> tent (diff 9: one bulb dark/missing)
  g.strokeStyle = 'rgba(240,230,210,.65)'; g.lineWidth = 2.2;
  g.beginPath(); g.moveTo(478, 396); g.quadraticCurveTo(540, 446, 606, 424); g.stroke();
  const bulbCols = ['#ffd98a', '#f0a8c0', '#a8d8c8', '#ffd98a', '#f0a8c0'];
  for (let i = 0; i < 5; i++) {
    const t = 0.12 + i * 0.19;
    const x = (1 - t) * (1 - t) * 478 + 2 * (1 - t) * t * 540 + t * t * 606;
    const y = (1 - t) * (1 - t) * 396 + 2 * (1 - t) * t * 446 + t * t * 424;
    if (i === 2 && alt) { circ(g, x, y + 9, 6, '#4a4a58'); continue; }
    const bg = g.createRadialGradient(x, y + 9, 1, x, y + 9, 20);
    bg.addColorStop(0, 'rgba(255,236,180,.9)'); bg.addColorStop(1, 'rgba(255,236,180,0)');
    g.fillStyle = bg; g.fillRect(x - 20, y - 12, 40, 44);
    circ(g, x, y + 9, 6.5, bulbCols[i]);
  }
  // path stones + shrub
  for (const [x, y, s] of [[373, 512, 1], [366, 540, 1.2], [380, 570, 1.4]])
    ell(g, x, y, 26 * s, 8 * s, '#b8a888');
  ell(g, 238, 540, 30, 16, '#7a7d52'); ell(g, 520, 556, 36, 18, '#7a7d52');
  vignette(g, 0.2);
}

/* ================= Scene 6 — The Autumn Local =================
   diffs: signal light, locomotive number plate, steam puff, carriage
          window passenger, station clock, suitcase colour, maple
          canopy patch, cat on bench, poster sun, bird on wire      */
function paintStation(g, alt) {
  sky(g, '#e8a878', '#f6cf9e', '#fbe8c4', 330);
  circ(g, 118, 92, 36, '#ffdf9e'); circ(g, 118, 92, 28, '#ffedb8');
  cloud(g, 420, 76, 0.85, 'rgba(255,248,232,.92)');
  cloud(g, 680, 118, 0.65, 'rgba(255,248,232,.85)');
  // hills
  poly(g, [[0, 340], [200, 238], [430, 340]], '#b87a52');
  poly(g, [[360, 340], [600, 222], [800, 340]], '#a86a48');
  for (const [x, y, s, c] of [[90, 330, 0.9, '#c9662f'], [700, 322, 1.0, '#d98a3a'], [620, 338, 0.75, '#b84a3e']])
    roundTree(g, x, y, s, c, '#e0a04a');
  // station building right-back
  rect(g, 520, 262, 262, 128, '#e6d0ac');
  poly(g, [[502, 266], [800, 266], [760, 216], [544, 216]], '#8a4a3a');
  rect(g, 520, 262, 262, 12, '#b8905e');
  // station clock (diff 5: hands differ)
  circ(g, 651, 306, 26, '#fdf6e2');
  g.strokeStyle = '#6b4c30'; g.lineWidth = 4; g.beginPath(); g.arc(651, 306, 26, 0, 7); g.stroke();
  if (!alt) { line(g, 651, 306, 651, 289, '#3c2a1a', 4.5); line(g, 651, 306, 665, 313, '#3c2a1a', 4.5); }
  else { line(g, 651, 306, 638, 318, '#3c2a1a', 4.5); line(g, 651, 306, 651, 323, '#3c2a1a', 4); }
  circ(g, 651, 306, 3.6, '#3c2a1a');
  windowPane(g, 548, 322, 40, 50, true, '#7a5638');
  windowPane(g, 714, 322, 40, 50, false, '#7a5638');
  // poster on wall (diff 9: sun -> mountain)
  rect(g, 604, 340, 40, 50, '#f6ecd9'); g.strokeStyle = '#8a6238'; g.lineWidth = 2.6; g.strokeRect(604, 340, 40, 50);
  if (!alt) { circ(g, 624, 360, 10, '#e8b84b');
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4;
      line(g, 624 + Math.cos(a) * 13, 360 + Math.sin(a) * 13, 624 + Math.cos(a) * 17, 360 + Math.sin(a) * 17, '#e8b84b', 2.6); } }
  else poly(g, [[608, 384], [624, 356], [640, 384]], '#5d7d8a');
  // platform
  rect(g, 0, 470, W, 46, '#c9b294');
  rect(g, 0, 470, W, 8, '#e6d8bc');
  g.strokeStyle = 'rgba(120,96,64,.5)'; g.lineWidth = 2.4;
  for (let x = 30; x < W; x += 64) { g.beginPath(); g.moveTo(x, 478); g.lineTo(x - 14, 516); g.stroke(); }
  // tracks foreground
  rect(g, 0, 516, W, 84, '#8a7358');
  const r = rng(29);
  for (let i = 0; i < 70; i++) circ(g, r() * W, 524 + r() * 68, 2.6, 'rgba(90,70,50,.6)');
  for (let x = 8; x < W; x += 46) rect(g, x, 548, 30, 46, '#6b4c30');
  rect(g, 0, 542, W, 7, '#c9ccd2'); rect(g, 0, 580, W, 7, '#c9ccd2');
  // locomotive left-centre
  ell(g, 300, 544, 250, 12, 'rgba(60,40,20,.3)');
  rect(g, 92, 424, 300, 66, '#3f6d5e');
  rect(g, 92, 424, 300, 16, '#35604f');
  rect(g, 92, 478, 300, 14, '#2c4f43');
  // cab
  rect(g, 316, 348, 92, 142, '#35604f');
  poly(g, [[306, 352], [418, 352], [398, 326], [326, 326]], '#2c4f43');
  windowPane(g, 336, 366, 46, 50, true, '#24443a');
  // chimney + steam (diff 3: big steam puff gone)
  poly(g, [[118, 424], [150, 424], [144, 372], [124, 372]], '#33505e');
  rect(g, 112, 356, 44, 18, '#24333c');
  if (!alt) {
    circ(g, 140, 336, 20, 'rgba(160,140,150,.55)'); circ(g, 118, 306, 27, 'rgba(160,140,150,.45)');
    circ(g, 150, 274, 34, 'rgba(160,140,150,.35)');
    circ(g, 134, 330, 20, 'rgba(255,252,246,.98)'); circ(g, 112, 300, 27, 'rgba(255,252,246,.94)');
    circ(g, 142, 268, 34, 'rgba(255,252,246,.85)'); circ(g, 186, 240, 40, 'rgba(255,252,246,.62)');
  } else circ(g, 134, 336, 13, 'rgba(255,252,246,.9)');
  circ(g, 238, 402, 17, '#c99a3f'); rect(g, 230, 380, 16, 24, '#b8905e'); // dome
  // number plate (diff 2: gold plate -> red plate)
  circ(g, 196, 456, 19, alt ? '#c14f42' : '#e8c476');
  g.strokeStyle = '#8a6a2c'; g.lineWidth = 3; g.beginPath(); g.arc(196, 456, 19, 0, 7); g.stroke();
  g.fillStyle = alt ? '#f6ecd9' : '#5d4510'; g.font = 'bold 19px Georgia, serif';
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('7', 196, 457);
  // cowcatcher + lamp
  poly(g, [[92, 492], [46, 540], [92, 540]], '#a8433a');
  circ(g, 88, 446, 13, '#ffd98a'); g.strokeStyle = '#8a6a2c'; g.lineWidth = 3.4;
  g.beginPath(); g.arc(88, 446, 13, 0, 7); g.stroke();
  // wheels
  for (const [x, rad] of [[150, 30], [232, 30], [322, 38], [382, 38]]) {
    circ(g, x, 540 - rad + 34, rad, '#8a3a32');
    circ(g, x, 540 - rad + 34, rad - 9, '#a8433a');
    circ(g, x, 540 - rad + 34, 7, '#e8c476');
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4;
      line(g, x - Math.cos(a) * (rad - 10), 540 - rad + 34 - Math.sin(a) * (rad - 10),
              x + Math.cos(a) * (rad - 10), 540 - rad + 34 + Math.sin(a) * (rad - 10), '#7e2f28', 4); }
  }
  line(g, 150, 544, 382, 536, '#c9ccd2', 6);
  // carriage right of loco (partly behind platform edge)
  rect(g, 428, 386, 236, 104, '#a8433a');
  poly(g, [[418, 390], [674, 390], [646, 360], [446, 360]], '#7e2f28');
  rect(g, 428, 386, 236, 13, '#c65d4e');
  for (let i = 0; i < 4; i++) windowPane(g, 448 + i * 56, 410, 38, 44, i !== 2, '#6e2a24');
  // passenger silhouette (diff 4: passenger in 2nd window gone)
  if (!alt) {
    circ(g, 523, 430, 10, '#3c2a2e');
    ell(g, 523, 452, 14, 10, '#3c2a2e');
    rect(g, 508, 414, 30, 7, '#2c1e22');
  }
  for (const x of [478, 614]) { circ(g, x, 516, 24, '#5d3a34'); circ(g, x, 516, 8, '#e8c476'); }
  // signal post (diff 1: green -> red)
  rect(g, 712, 386, 9, 128, '#4a4a52');
  rect(g, 696, 338, 42, 62, '#2c2c34');
  circ(g, 717, 354, 10, alt ? '#e04a3a' : '#5a2e2e');
  circ(g, 717, 382, 10, alt ? '#2e4a3a' : '#57c47e');
  if (alt) { const lg = g.createRadialGradient(717, 354, 2, 717, 354, 34);
    lg.addColorStop(0, 'rgba(255,110,90,.8)'); lg.addColorStop(1, 'rgba(255,110,90,0)');
    g.fillStyle = lg; g.fillRect(678, 316, 80, 80); }
  else { const lg = g.createRadialGradient(717, 382, 2, 717, 382, 34);
    lg.addColorStop(0, 'rgba(120,255,170,.7)'); lg.addColorStop(1, 'rgba(120,255,170,0)');
    g.fillStyle = lg; g.fillRect(678, 344, 80, 80); }
  // maple tree left foreground (diff 7: orange canopy patch -> green)
  rect(g, 34, 380, 13, 96, '#5d4030');
  line(g, 40, 398, 6, 348, '#5d4030', 8); line(g, 42, 390, 88, 340, '#5d4030', 8);
  circ(g, 40, 322, 52, '#d98a3a'); circ(g, 92, 348, 36, '#c9662f'); circ(g, 2, 356, 34, '#e0a04a');
  if (alt) { circ(g, 92, 348, 36, '#7fae6e'); circ(g, 104, 332, 22, '#8fbf7e'); }
  const r2 = rng(53);
  for (let i = 0; i < 30; i++) ell(g, r2() * 300, 440 + r2() * 90, 6, 3.4,
    ['#d98a3a', '#c9662f', '#e8b84b'][i % 3], r2() * 3);
  // bench + cat + suitcases on platform (diff 8 cat, diff 6 suitcase colour)
  rect(g, 150, 500, 120, 10, '#7a5638'); rect(g, 150, 472, 120, 9, '#7a5638');
  rect(g, 158, 481, 8, 32, '#5d4030'); rect(g, 254, 481, 8, 32, '#5d4030');
  if (!alt) {
    ell(g, 228, 492, 19, 10, '#e07b39'); circ(g, 244, 484, 9.5, '#e07b39');
    poly(g, [[238, 479], [240, 469], [245, 478]], '#e07b39');
    poly(g, [[246, 478], [251, 469], [252, 479]], '#e07b39');
    g.strokeStyle = '#c9662f'; g.lineWidth = 4.4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(211, 494); g.quadraticCurveTo(196, 486, 200, 470); g.stroke();
    line(g, 220, 486, 220, 498, '#c9662f', 3.4); line(g, 232, 486, 232, 498, '#c9662f', 3.4);
  }
  rect(g, 292, 478, 44, 34, alt ? '#3a6ea8' : '#a8433a');
  rect(g, 292, 492, 44, 6, 'rgba(0,0,0,.28)');
  g.strokeStyle = '#5d4030'; g.lineWidth = 3.4;
  g.beginPath(); g.moveTo(304, 478); g.quadraticCurveTo(314, 464, 324, 478); g.stroke();
  rect(g, 342, 490, 34, 24, '#c99a3f'); rect(g, 342, 499, 34, 5, 'rgba(0,0,0,.25)');
  // telegraph wire + bird (diff 10: bird gone)
  g.strokeStyle = 'rgba(70,50,35,.75)'; g.lineWidth = 2.4;
  g.beginPath(); g.moveTo(0, 168); g.quadraticCurveTo(400, 216, 800, 150); g.stroke();
  g.beginPath(); g.moveTo(0, 196); g.quadraticCurveTo(400, 244, 800, 180); g.stroke();
  if (!alt) {
    ell(g, 560, 176, 13, 9, '#3c4a5e'); circ(g, 571, 168, 7, '#3c4a5e');
    poly(g, [[577, 168], [586, 171], [577, 174]], '#e8b84b');
    poly(g, [[548, 172], [534, 180], [549, 182]], '#2c3a4c');
    circ(g, 573, 166, 1.8, '#f6ecd9');
  }
  vignette(g, 0.16);
}

/* ================= Scene registry =================
   Each diff: centre on the 800x600 stage + what changed (shown on find). */
const SCENES = [
  { id: 'harbor', name: 'Harbor at First Light', sub: 'A lighthouse, two boats, and one cat who was never there.',
    paint: paintHarbor, diffs: [
      [645, 105, 'The sun shrank and paled'], [140, 82, 'A cloud drifted away'],
      [345, 118, 'A gull vanished'], [112, 213, 'The lighthouse lamp went dark'],
      [112, 333, 'A lighthouse stripe turned teal'], [475, 405, 'The sail gained red stripes'],
      [650, 450, 'The little boat lost its pennant'], [262, 500, 'The buoy turned yellow'],
      [682, 320, 'A cottage window went dark'], [212, 522, 'The pier cat slipped away']] },
  { id: 'cabin', name: 'Cabin Under the Pines', sub: 'Snow, lamplight, and an owl keeping secrets.',
    paint: paintCabin, diffs: [
      [668, 96, 'The full moon became a crescent'], [512, 190, 'The chimney smoke stopped'],
      [140, 410, 'The owl flew off'], [398, 292, 'Snow slid off the roof'],
      [402, 460, 'The door turned green'], [323, 422, 'The curtains closed'],
      [636, 516, 'The sled disappeared'], [150, 466, "The snowman's scarf turned blue"],
      [352, 415, 'The porch lantern went out'], [160, 72, 'A cluster of bright stars faded']] },
  { id: 'market', name: 'Lantern Market', sub: 'Bread, bunting, and a bicycle ready for flowers.',
    paint: paintMarket, diffs: [
      [400, 196, 'The tower clock changed its hour'], [340, 276, 'A bunting flag turned purple'],
      [150, 430, 'The bakery awning turned teal'], [664, 404, 'A lantern went missing'],
      [194, 494, 'A loaf of bread was sold'], [228, 338, 'The window cat left'],
      [419, 508, 'The bicycle basket vanished'], [738, 358, 'The pink window flowers wilted'],
      [650, 492, 'The sign sun became a moon'], [258, 558, 'The pigeon strutted off']] },
  { id: 'pond', name: 'The Koi Pond Garden', sub: 'Blossom, bridges, and three very calm fish.',
    paint: paintPond, diffs: [
      [400, 424, 'The bridge lantern vanished'], [104, 246, 'A blossom bough turned green'],
      [430, 506, 'The big koi turned white'], [252, 484, 'The lotus flower closed away'],
      [168, 504, 'The turtle slid off its rock'], [635, 431, 'The stone lantern went dark'],
      [500, 300, 'The dragonfly darted off'], [718, 180, 'A bamboo stalk was cut'],
      [85, 385, 'The waterfall lost a ribbon'], [668, 544, 'The frog hopped away']] },
  { id: 'observatory', name: 'Observatory in the Dunes', sub: 'A ringed planet watches over the camp.',
    paint: paintObservatory, diffs: [
      [150, 118, 'The planet lost its rings'], [500, 110, 'The shooting star faded'],
      [416, 330, 'The dome slit lit up'], [486, 272, 'The telescope aimed higher'],
      [596, 468, 'The tent turned teal'], [648, 520, 'The campfire burned out'],
      [118, 398, 'The cactus flower fell'], [318, 261, 'The dome flag turned red'],
      [541, 434, 'A string lantern went dark'], [756, 140, 'The little moon vanished']] },
  { id: 'station', name: 'The Autumn Local', sub: 'Steam, maples, and the 4 o’clock that never was.',
    paint: paintStation, diffs: [
      [717, 368, 'The signal turned red'], [196, 456, 'The number plate turned red'],
      [140, 285, 'The steam cloud thinned'], [523, 436, 'A passenger left the carriage'],
      [651, 306, 'The station clock changed'], [314, 495, 'The suitcase turned blue'],
      [92, 348, 'A maple bough turned green'], [228, 490, 'The bench cat wandered off'],
      [624, 365, 'The poster sun became a peak'], [560, 174, 'The wire bird flew away']] },
];

/* ================= Game state ================= */
const DIFFS = {
  cozy:    { radius: 48, label: 'Cozy',    mult: 1 },
  classic: { radius: 38, label: 'Classic', mult: 1.5 },
  expert:  { radius: 29, label: 'Expert',  mult: 2.2 },
};
const state = {
  scene: -1, found: new Set(), hints: 3, hintsUsed: 0, mistakes: 0,
  score: 0, streak: 0, bestStreak: 0, startedAt: 0, elapsed: 0,
  timerId: null, playing: false, finished: false,
  cross: { side: 'left', x: 400, y: 300, show: false },
  hintPulse: null, wrongMarks: [], lens: false, sound: true,
};
const save = (() => {
  try { return JSON.parse(localStorage.getItem('mirrorwick') || '{}'); } catch { return {}; }
})();
save.best = save.best || {};
function persist() { try { localStorage.setItem('mirrorwick', JSON.stringify(save)); } catch { /* private mode */ } }

/* ---------- tiny synth (original, no audio files) ---------- */
let audioCtx = null;
function tone(freq, dur, type, gain, when) {
  if (!state.sound) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime + (when || 0);
    const o = audioCtx.createOscillator(), gn = audioCtx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    gn.gain.setValueAtTime(gain || 0.12, t);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(gn).connect(audioCtx.destination); o.start(t); o.stop(t + dur);
  } catch { /* audio unavailable */ }
}
const sfx = {
  good: streak => { tone(660 + Math.min(streak, 8) * 45, 0.22, 'sine', 0.14); tone(990 + Math.min(streak, 8) * 60, 0.3, 'triangle', 0.1, 0.07); },
  bad: () => tone(150, 0.25, 'sawtooth', 0.05),
  hint: () => { tone(880, 0.18, 'triangle', 0.1); tone(1174, 0.26, 'triangle', 0.09, 0.1); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.42, 'triangle', 0.13, i * 0.13)),
  click: () => tone(520, 0.07, 'triangle', 0.06),
};

/* ---------- rendering ---------- */
function paintInto(canvas, sceneIdx, alt) {
  const g = canvas.getContext('2d');
  g.save();
  g.scale(canvas.width / W, canvas.height / H);
  SCENES[sceneIdx].paint(g, alt);
  g.restore();
}
function drawOverlays(now) {
  for (const side of ['left', 'right']) {
    const cv = $(side + 'Overlay'), g = cv.getContext('2d');
    g.clearRect(0, 0, W, H);
    const scene = SCENES[state.scene];
    // found rings + checks on BOTH twins
    for (const i of state.found) {
      const [x, y] = scene.diffs[i];
      g.strokeStyle = 'rgba(255,244,205,.95)'; g.lineWidth = 7;
      g.beginPath(); g.arc(x, y, 34, 0, 7); g.stroke();
      g.strokeStyle = '#c99a3f'; g.lineWidth = 4;
      g.beginPath(); g.arc(x, y, 34, 0, 7); g.stroke();
      g.fillStyle = '#c99a3f'; g.beginPath(); g.arc(x + 26, y - 26, 13, 0, 7); g.fill();
      g.strokeStyle = '#fff7e0'; g.lineWidth = 3.6; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(x + 19.5, y - 26); g.lineTo(x + 24.5, y - 21); g.lineTo(x + 33, y - 31.5); g.stroke();
    }
    // hint pulse
    if (state.hintPulse) {
      const [x, y] = scene.diffs[state.hintPulse.idx];
      const t = (now - state.hintPulse.at) / 1600;
      if (t < 1) {
        for (let k = 0; k < 2; k++) {
          const p = (t * 2 + k * 0.5) % 1;
          g.strokeStyle = `rgba(232,196,118,${0.9 * (1 - p)})`; g.lineWidth = 5;
          g.beginPath(); g.arc(x, y, 18 + p * 46, 0, 7); g.stroke();
        }
        g.strokeStyle = 'rgba(255,247,224,.95)'; g.setLineDash([7, 7]); g.lineWidth = 3.4;
        g.beginPath(); g.arc(x, y, 40, 0, 7); g.stroke(); g.setLineDash([]);
      }
    }
    // wrong marks fade
    state.wrongMarks = state.wrongMarks.filter(m => now - m.at < 900);
    for (const m of state.wrongMarks) {
      if (m.side !== side) continue;
      const a = 1 - (now - m.at) / 900;
      g.strokeStyle = `rgba(224,74,58,${a})`; g.lineWidth = 6; g.lineCap = 'round';
      g.beginPath();
      g.moveTo(m.x - 15, m.y - 15); g.lineTo(m.x + 15, m.y + 15);
      g.moveTo(m.x + 15, m.y - 15); g.lineTo(m.x - 15, m.y + 15);
      g.stroke();
      g.strokeStyle = `rgba(224,74,58,${a * 0.55})`; g.lineWidth = 3.4;
      g.beginPath(); g.arc(m.x, m.y, 26, 0, 7); g.stroke();
    }
    // keyboard crosshair
    if (state.cross.show && state.cross.side === side) {
      const { x, y } = state.cross;
      g.strokeStyle = 'rgba(255,247,224,.95)'; g.lineWidth = 3;
      g.beginPath(); g.arc(x, y, 24, 0, 7); g.stroke();
      g.strokeStyle = '#c99a3f'; g.lineWidth = 2.6;
      g.beginPath();
      g.moveTo(x - 36, y); g.lineTo(x - 12, y); g.moveTo(x + 12, y); g.lineTo(x + 36, y);
      g.moveTo(x, y - 36); g.lineTo(x, y - 12); g.moveTo(x, y + 12); g.lineTo(x, y + 36);
      g.stroke();
      g.fillStyle = '#c99a3f'; g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill();
    }
  }
  if (state.playing && (state.hintPulse || state.wrongMarks.length))
    requestAnimationFrame(drawOverlays);
}

/* ---------- HUD ---------- */
function fmtTime(s) { return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; }
function setMessage(text, kind) {
  const m = $('message'); m.textContent = text;
  m.className = 'message' + (kind ? ' ' + kind : '');
}
function updateHud() {
  const found = state.found.size, remain = 10 - found;
  $('remainNum').textContent = remain;
  $('foundNum').textContent = `${found}/10`;
  $('score').textContent = state.score.toLocaleString('en-US');
  $('streak').textContent = '×' + state.streak;
  $('mistakes').textContent = state.mistakes;
  $('hintsLeft').textContent = state.hints;
  $('hintBtn').disabled = state.hints <= 0 || state.finished;
  $('progressFill').style.width = (found * 10) + '%';
  $('progressBar').setAttribute('aria-valuenow', found);
  $('pips').innerHTML = Array.from({ length: 10 }, (_, i) =>
    `<i class="${i < found ? 'on' : ''}"></i>`).join('');
  $('timer').textContent = fmtTime(state.elapsed);
}

/* ---------- flow ---------- */
function buildGallery() {
  const cards = $('cards'); cards.innerHTML = '';
  let totalStars = 0, done = 0;
  SCENES.forEach((scene, i) => {
    const best = save.best[scene.id];
    if (best) { totalStars += best.stars; done++; }
    const btn = document.createElement('button');
    btn.className = 'card' + (best ? ' done' : '');
    btn.setAttribute('aria-label', `Play ${scene.name}, ten differences${best ? `, best ${best.stars} stars` : ''}`);
    btn.innerHTML = `
      <span class="thumb"><canvas width="800" height="600" aria-hidden="true"></canvas></span>
      <h3>${i + 1}. ${scene.name}</h3>
      <p class="sub">${scene.sub}</p>
      <span class="meta">
        <span class="stars" aria-hidden="true">${best ? '★'.repeat(best.stars) + '☆'.repeat(3 - best.stars) : '☆☆☆'}</span>
        <span>${best ? `best ${best.score.toLocaleString('en-US')} · ${fmtTime(best.time)}` : 'not yet restored'}</span>
        <span class="play-hint">Hang it →</span>
      </span>`;
    btn.addEventListener('click', () => { sfx.click(); startScene(i); });
    cards.appendChild(btn);
    paintInto(btn.querySelector('canvas'), i, false);
  });
  $('totalLine').textContent = done === 0
    ? 'No painting restored yet — the wall is waiting.'
    : `${done} of 6 paintings restored · ${totalStars} of 18 stars earned.`;
}
function showGallery() {
  state.playing = false;
  clearInterval(state.timerId);
  $('play').hidden = true; $('gallery').hidden = false;
  buildGallery();
  window.scrollTo({ top: 0 });
}
function startScene(i) {
  state.scene = i; state.found = new Set(); state.hints = 3; state.hintsUsed = 0;
  state.mistakes = 0; state.score = 0; state.streak = 0; state.bestStreak = 0;
  state.elapsed = 0; state.finished = false; state.playing = true;
  state.hintPulse = null; state.wrongMarks = [];
  state.cross = { side: 'left', x: 400, y: 300, show: false };
  $('gallery').hidden = true; $('play').hidden = false;
  $('sceneName').textContent = SCENES[i].name;
  $('sceneSub').textContent = SCENES[i].sub;
  paintInto($('leftCanvas'), i, false);
  paintInto($('rightCanvas'), i, true);
  setMessage('Ten differences are hiding. Click either painting where the twins disagree.');
  updateHud(); drawOverlays(performance.now());
  clearInterval(state.timerId);
  state.startedAt = Date.now();
  state.timerId = setInterval(() => {
    if (!state.finished) { state.elapsed = (Date.now() - state.startedAt) / 1000; $('timer').textContent = fmtTime(state.elapsed); }
  }, 250);
  $('leftCanvas').focus({ preventScroll: true });
}
function starsFor() {
  let s = 1;
  if (state.mistakes <= 3 && state.hintsUsed <= 1) s++;
  if (state.mistakes === 0 && state.hintsUsed === 0 && state.elapsed <= 240) s++;
  return s;
}
function finishScene() {
  state.finished = true;
  const diff = DIFFS[$('difficulty').value];
  const timeBonus = Math.max(0, Math.round((300 - state.elapsed) * 4 * diff.mult));
  state.score += timeBonus;
  const stars = starsFor();
  const id = SCENES[state.scene].id;
  const prev = save.best[id];
  if (!prev || state.score > prev.score)
    save.best[id] = { stars: Math.max(stars, prev ? prev.stars : 0), score: state.score, time: Math.round(state.elapsed) };
  persist(); updateHud(); sfx.win();
  $('winTitle').textContent = `${SCENES[state.scene].name} — restored`;
  $('winStars').innerHTML = '★'.repeat(stars) + `<span class="off">${'★'.repeat(3 - stars)}</span>`;
  $('winStars').setAttribute('aria-label', `${stars} of 3 stars`);
  $('winTime').textContent = fmtTime(state.elapsed);
  $('winScore').textContent = state.score.toLocaleString('en-US');
  $('winMistakes').textContent = state.mistakes;
  $('winHints').textContent = state.hintsUsed;
  $('winStreak').textContent = '×' + state.bestStreak;
  $('winDiff').textContent = diff.label;
  $('winNote').textContent =
    (timeBonus > 0 ? `Speed bonus +${timeBonus.toLocaleString('en-US')}. ` : '') +
    (stars === 3 ? 'A flawless eye — the painter could not fool you once.'
      : stars === 2 ? 'Nearly perfect. No hints and no mistakes earns the third star.'
      : 'Restored at last. Replay it and watch the quiet corners.');
  $('winNext').textContent = state.scene < SCENES.length - 1 ? 'Next painting →' : 'Back to the wall →';
  setMessage('All ten found — the twins agree again.', 'good');
  setTimeout(() => { if (!$('winDialog').open) $('winDialog').showModal(); }, 650);
}

/* ---------- marking ---------- */
function mark(side, x, y) {
  if (!state.playing || state.finished) return;
  const diff = DIFFS[$('difficulty').value];
  const scene = SCENES[state.scene];
  let bestIdx = -1, bestDist = Infinity;
  scene.diffs.forEach(([dx, dy], i) => {
    if (state.found.has(i)) return;
    const d = Math.hypot(x - dx, y - dy);
    if (d < bestDist) { bestDist = d; bestIdx = i; }
  });
  if (bestIdx >= 0 && bestDist <= diff.radius) {
    state.found.add(bestIdx);
    state.streak++; state.bestStreak = Math.max(state.bestStreak, state.streak);
    const gained = Math.round((1000 + (state.streak - 1) * 150) * diff.mult);
    state.score += gained;
    if (state.hintPulse && state.hintPulse.idx === bestIdx) state.hintPulse = null;
    sfx.good(state.streak);
    const remain = 10 - state.found.size;
    setMessage(`Found — ${scene.diffs[bestIdx][2].toLowerCase()} (+${gained.toLocaleString('en-US')}). ` +
      (remain ? `${remain} still hiding.` : ''), 'good');
    updateHud(); drawOverlays(performance.now());
    if (state.found.size === 10) finishScene();
  } else {
    // clicking an already-found ring is not a mistake
    for (const i of state.found) {
      const [dx, dy] = scene.diffs[i];
      if (Math.hypot(x - dx, y - dy) <= 40) { setMessage('That one is already ringed — nine… er, the rest still hide.', ''); return; }
    }
    state.mistakes++; state.streak = 0;
    state.score = Math.max(0, state.score - 150);
    state.wrongMarks.push({ side, x, y, at: performance.now() });
    sfx.bad();
    const wrap = $(side + 'Canvas').parentElement;
    wrap.classList.remove('shake'); void wrap.offsetWidth; wrap.classList.add('shake');
    setMessage('The twins agree there. −150, streak broken.', 'bad');
    updateHud(); drawOverlays(performance.now());
  }
}
function useHint() {
  if (!state.playing || state.finished || state.hints <= 0) return;
  const remaining = SCENES[state.scene].diffs.map((_, i) => i).filter(i => !state.found.has(i));
  if (!remaining.length) return;
  state.hints--; state.hintsUsed++;
  state.score = Math.max(0, state.score - 200);
  state.hintPulse = { idx: remaining[Math.floor(Math.random() * remaining.length)], at: performance.now() };
  sfx.hint();
  setMessage('A gold pulse marks one hiding place on both twins. (−200)');
  updateHud(); drawOverlays(performance.now());
  setTimeout(() => { state.hintPulse = null; drawOverlays(performance.now()); }, 1700);
}

/* ---------- input ---------- */
function canvasPoint(ev, canvas) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) / r.width * W, y: (ev.clientY - r.top) / r.height * H, rect: r };
}
for (const side of ['left', 'right']) {
  const cv = $(side + 'Canvas');
  cv.addEventListener('pointerdown', ev => {
    const p = canvasPoint(ev, cv);
    state.cross = { side, x: p.x, y: p.y, show: false };
    mark(side, p.x, p.y);
  });
  cv.addEventListener('pointermove', ev => { if (state.lens) moveLens(ev, side); });
  cv.addEventListener('pointerleave', () => { $('lens').hidden = true; });
  cv.addEventListener('focus', () => { state.cross.side = side; });
}
function moveLens(ev, side) {
  const cv = $(side + 'Canvas'), p = canvasPoint(ev, cv);
  const lens = $('lens'), twins = $('twins').getBoundingClientRect();
  const zoom = 2.2, size = 220, src = size / zoom * (W / p.rect.width);
  const g = lens.getContext('2d');
  g.clearRect(0, 0, size, size);
  g.save(); g.beginPath(); g.arc(size / 2, size / 2, size / 2, 0, 7); g.clip();
  g.drawImage(cv, p.x - src / 2, p.y - src / 2, src, src, 0, 0, size, size);
  // rings stay visible inside the lens
  const k = size / src;
  for (const i of state.found) {
    const [dx, dy] = SCENES[state.scene].diffs[i];
    g.strokeStyle = '#c99a3f'; g.lineWidth = 4;
    g.beginPath(); g.arc((dx - (p.x - src / 2)) * k, (dy - (p.y - src / 2)) * k, 34 * k, 0, 7); g.stroke();
  }
  g.strokeStyle = 'rgba(255,247,224,.85)'; g.lineWidth = 1.6;
  g.beginPath(); g.moveTo(size / 2 - 14, size / 2); g.lineTo(size / 2 + 14, size / 2);
  g.moveTo(size / 2, size / 2 - 14); g.lineTo(size / 2, size / 2 + 14); g.stroke();
  g.restore();
  lens.hidden = false;
  lens.style.left = (ev.clientX - twins.left - size / 2) + 'px';
  lens.style.top = (ev.clientY - twins.top - size / 2) + 'px';
}
function toggleLens() {
  state.lens = !state.lens;
  $('lensBtn').setAttribute('aria-pressed', state.lens);
  if (!state.lens) $('lens').hidden = true;
  setMessage(state.lens ? 'Magnifier on — hover either painting at 2.2×.' : 'Magnifier off.');
}
document.addEventListener('keydown', ev => {
  const inDialog = $('winDialog').open || $('helpDialog').open;
  if (inDialog) return;
  const key = ev.key.toLowerCase();
  if (!$('gallery').hidden) {
    const n = parseInt(key, 10);
    if (n >= 1 && n <= SCENES.length) startScene(n - 1);
    return;
  }
  if (key === 'escape') { showGallery(); return; }
  if (key === 'h') { useHint(); return; }
  if (key === 'm') { toggleLens(); return; }
  if (key === 'r') { startScene(state.scene); return; }
  if (key === 's') { toggleSound(); return; }
  const step = ev.shiftKey ? 6 : 22;
  const moves = { arrowleft: [-step, 0], arrowright: [step, 0], arrowup: [0, -step], arrowdown: [0, step] };
  if (moves[key]) {
    ev.preventDefault();
    state.cross.show = true;
    state.cross.x = Math.max(8, Math.min(W - 8, state.cross.x + moves[key][0]));
    state.cross.y = Math.max(8, Math.min(H - 8, state.cross.y + moves[key][1]));
    drawOverlays(performance.now());
  } else if (key === 'enter' || key === ' ') {
    if (document.activeElement && document.activeElement.tagName === 'CANVAS') {
      ev.preventDefault();
      state.cross.show = true;
      mark(state.cross.side, state.cross.x, state.cross.y);
    }
  }
});
function toggleSound() {
  state.sound = !state.sound;
  $('soundBtn').textContent = state.sound ? 'Sound on' : 'Sound off';
  $('soundBtn').setAttribute('aria-pressed', state.sound);
}
$('backBtn').addEventListener('click', showGallery);
$('hintBtn').addEventListener('click', useHint);
$('lensBtn').addEventListener('click', toggleLens);
$('restartBtn').addEventListener('click', () => startScene(state.scene));
$('soundBtn').addEventListener('click', toggleSound);
$('helpBtn').addEventListener('click', () => $('helpDialog').showModal());
$('helpClose').addEventListener('click', () => $('helpDialog').close());
$('winGallery').addEventListener('click', () => { $('winDialog').close(); showGallery(); });
$('winReplay').addEventListener('click', () => { $('winDialog').close(); startScene(state.scene); });
$('winNext').addEventListener('click', () => {
  $('winDialog').close();
  if (state.scene < SCENES.length - 1) startScene(state.scene + 1); else showGallery();
});
$('difficulty').addEventListener('change', () => {
  if (state.playing) setMessage(`${DIFFS[$('difficulty').value].label} rings from now on — score multiplier ×${DIFFS[$('difficulty').value].mult}.`);
});

/* ---------- screenshot staging (?shot=…) + audit hook ---------- */
function stageShot(name) {
  if (name === 'gallery') { showGallery(); return; }
  const map = { play: 0, cabin: 1, market: 2, pond: 3, observatory: 4, station: 5, win: 3 };
  startScene(map[name] ?? 0);
  clearInterval(state.timerId);
  if (name === 'win') {
    for (let i = 0; i < 10; i++) state.found.add(i);
    state.elapsed = 132; state.streak = 10; state.bestStreak = 10;
    state.score = 18750; updateHud(); drawOverlays(performance.now());
    setMessage('All ten found — the twins agree again.', 'good');
    $('winTitle').textContent = `${SCENES[state.scene].name} — restored`;
    $('winStars').innerHTML = '★★★';
    $('winTime').textContent = '2:12'; $('winScore').textContent = '19,830';
    $('winMistakes').textContent = '0'; $('winHints').textContent = '0';
    $('winStreak').textContent = '×10'; $('winDiff').textContent = 'Classic';
    $('winNote').textContent = 'Speed bonus +1,008. A flawless eye — the painter could not fool you once.';
    $('winDialog').showModal();
    return;
  }
  // mid-game: four ringed, six still hiding, one hint pulsing
  [0, 3, 5, 8].forEach(i => state.found.add(i));
  state.elapsed = 96; state.streak = 4; state.bestStreak = 4; state.mistakes = 1;
  state.score = 6150; state.hints = 2; state.hintsUsed = 1;
  state.hintPulse = { idx: 1, at: performance.now() - 500 };
  setMessage('Found — a gold pulse marks one more hiding place. 6 still hiding.', 'good');
  updateHud(); drawOverlays(performance.now());
}
window.__mirrorwick = { SCENES, state, paintInto, startScene, mark };
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot); else buildGallery();
