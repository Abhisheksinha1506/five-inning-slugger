/* render.js — canvas renderer for "Five Inning Slugger".
   The view is from behind home plate in a ballpark at dusk: floodlights,
   a crowd in the stands, an outfield wall with ads, a mowed outfield and
   an infield diamond in perspective. The pitch grows as it comes in and
   breaks with its type, the batter swings through, hits fly out to the
   field and home runs set off fireworks. A broadcast-style scoreboard
   shows inning, score, outs, strikes and runners. Reads the state and
   draws it; it never changes the rules. Clicks anywhere swing, so the
   stage can fill the whole window. */
(function (root) {
  "use strict";
  const D = root.GF_DATA;
  const SW = 960, SH = 600;                 // stage
  const PLATE = { x: 480, y: 520 }, MOUND = { x: 480, y: 318 };
  const BASES = [[700, 392], [480, 262], [260, 392]];   // 1B, 2B, 3B
  const GLOVE = { x: 630, y: 250 };
  const FONT = "'Trebuchet MS',Verdana,sans-serif";
  const INK = "#0b1220";
  const look = { burstFor: null, hitFor: null };

  /** Keeps game.js's contract: returns the drawing context and the CSS size of the canvas. */
  function init(canvas) {
    const ctx = canvas.getContext("2d");
    return { ctx, fit() {}, w: () => canvas.clientWidth, h: () => canvas.clientHeight };
  }

  // ---------- ballpark (painted once per window size) ----------
  function paintPark(g) {
    const ox = 320, oy = 150;                // the layer is 1600 x 900, stage centred
    g.translate(ox, oy);
    g.fillStyle = FX.fade(g, 0, -oy, 0, 140, ["#1b1f4a", "#46336e", "#c0607a", "#f3a65f"]); g.fillRect(-ox, -oy, 1600, 300);
    // stands with crowd
    g.fillStyle = FX.fade(g, 0, 70, 0, 190, ["#1c2133", "#2a3047"]); g.fillRect(-ox, 70, 1600, 130);
    const shirts = ["#e53935", "#1e88e5", "#fdd835", "#ffffff", "#43a047", "#fb8c00", "#8e24aa", "#90a4ae"];
    for (let row = 0; row < 9; row++) for (let i = 0; i < 230; i++) {
      const x = -ox + i * 7 + (row % 2) * 3.5 + FX.rnd(i * 9 + row) * 2, y = 84 + row * 12;
      g.fillStyle = shirts[Math.floor(FX.rnd(i * 31 + row * 7) * shirts.length)]; g.globalAlpha = 0.55 + row * 0.04;
      FX.disc(g, x, y + 3, 2.8, 3.2); g.fill();
      g.fillStyle = FX.rnd(i + row * 3) > 0.5 ? "#f1c9a5" : "#8d5b3c"; FX.disc(g, x, y - 1.5, 1.8); g.fill();
    }
    g.globalAlpha = 1;
    // light towers
    for (const lx of [-160, 120, 840, 1120]) {
      g.fillStyle = "#30364a"; g.fillRect(lx - 3, -60, 6, 140);
      g.fillStyle = "#3d4459"; g.fillRect(lx - 30, -86, 60, 28);
      for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) { g.fillStyle = "#fffbe6"; FX.disc(g, lx - 22 + c * 11, -78 + r * 12, 4); g.fill(); }
    }
    // outfield wall with ads
    g.fillStyle = "#1d5a3a"; g.fillRect(-ox, 196, 1600, 34);
    const ads = [["#ffca28", "SLUGGER"], ["#ef5350", "HOT DOGS"], ["#42a5f5", "ICE COLD"], ["#ab47bc", "GO TEAM"], ["#26c6da", "5 INNINGS"]];
    for (let i = 0; i < 12; i++) {
      const x = -ox + 40 + i * 132, a = ads[i % ads.length];
      g.fillStyle = a[0]; g.fillRect(x, 202, 108, 22);
      FX.text(g, a[1], x + 54, 218, { size: 13, weight: 900, font: FONT, color: INK });
    }
    g.fillStyle = "#ffeb3b"; g.fillRect(-ox, 228, 1600, 3);
    // outfield grass with mowing stripes
    g.fillStyle = FX.fade(g, 0, 231, 0, SH + oy, ["#3f8f3f", "#4caf50", "#3f8a3c"]); g.fillRect(-ox, 231, 1600, 900);
    for (let i = -16; i < 30; i++) {
      g.fillStyle = i % 2 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.05)";
      FX.poly(g, [PLATE.x + i * 60, 231, PLATE.x + (i + 1) * 60, 231, PLATE.x + (i + 1) * 260, SH + oy, PLATE.x + i * 260, SH + oy]); g.fill();
    }
    // infield dirt and grass
    FX.poly(g, [PLATE.x, 560, BASES[0][0] + 50, BASES[0][1], BASES[1][0], BASES[1][1] - 34, BASES[2][0] - 50, BASES[2][1]]);
    g.fillStyle = "#b98552"; g.fill();
    FX.poly(g, [PLATE.x, 492, BASES[0][0] - 40, BASES[0][1] - 2, BASES[1][0], BASES[1][1] + 26, BASES[2][0] + 40, BASES[2][1] - 2]);
    g.fillStyle = "#47a047"; g.fill();
    // foul lines
    g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(PLATE.x, PLATE.y); g.lineTo(PLATE.x + 900, 120); g.moveTo(PLATE.x, PLATE.y); g.lineTo(PLATE.x - 900, 120); g.stroke();
    // mound
    FX.disc(g, MOUND.x, MOUND.y, 44, 14); g.fillStyle = "#c08c58"; g.fill();
    g.fillStyle = "#fff"; g.fillRect(MOUND.x - 8, MOUND.y - 2, 16, 3);
    // home plate area
    FX.disc(g, PLATE.x, PLATE.y + 4, 86, 30); g.fillStyle = "#b98552"; g.fill();
    g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 2;
    g.strokeRect(PLATE.x - 64, PLATE.y - 16, 36, 42); g.strokeRect(PLATE.x + 28, PLATE.y - 16, 36, 42);
    FX.poly(g, [PLATE.x - 12, PLATE.y - 4, PLATE.x + 12, PLATE.y - 4, PLATE.x + 12, PLATE.y + 4, PLATE.x, PLATE.y + 10, PLATE.x - 12, PLATE.y + 4]); g.fillStyle = "#fff"; g.fill();
  }

  // ---------- people ----------
  function batter(ctx, x, y, swing, colors, flip) {
    ctx.save(); ctx.translate(x, y); if (flip) ctx.scale(-1, 1);
    FX.shadow(ctx, 0, 4, 24, 6, 0.3);
    const [shirt, pants, cap] = colors;
    ctx.fillStyle = pants; FX.box(ctx, -12, -30, 10, 32, 4); ctx.fill(); FX.box(ctx, 2, -30, 10, 32, 4); ctx.fill();
    ctx.fillStyle = "#222"; FX.disc(ctx, -7, 2, 7, 3.5); ctx.fill(); FX.disc(ctx, 8, 2, 7, 3.5); ctx.fill();
    ctx.fillStyle = shirt; FX.box(ctx, -15, -66, 30, 40, 9); FX.ink(ctx, shirt, 2, INK);
    ctx.fillStyle = "#fff"; FX.text(ctx, "7", 0, -40, { size: 16, weight: 900, font: FONT, color: "rgba(255,255,255,.85)" });
    ctx.fillStyle = "#f1c9a5"; FX.disc(ctx, 0, -76, 10); FX.ink(ctx, "#f1c9a5", 2, INK);
    ctx.fillStyle = cap; FX.disc(ctx, 0, -80, 11, 8); ctx.fill(); ctx.fillRect(-2, -82, 16, 4);    // helmet
    // bat: from cocked behind the head to through the zone
    const ang = swing > 0 ? -2.2 + swing * 3.4 : -2.2;
    ctx.save(); ctx.translate(6, -56); ctx.rotate(ang);
    ctx.fillStyle = "#f1c9a5"; FX.disc(ctx, 0, 0, 5); ctx.fill();
    FX.poly(ctx, [0, -2.5, 46, -5, 50, 0, 46, 5, 0, 2.5]); FX.ink(ctx, "#d9a74a", 1.5, "#6b4a1a");
    ctx.restore();
    if (swing > 0.25 && swing < 0.9 && !FX.view.calm) {               // swing blur
      ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(6, -56, 42, -2.2 + swing * 3.4 - 1, -2.2 + swing * 3.4); ctx.stroke();
    }
    ctx.restore();
  }
  function pitcher(ctx, wind, colors) {
    const x = MOUND.x, y = MOUND.y;
    FX.shadow(ctx, x, y + 2, 14, 4, 0.3);
    ctx.fillStyle = colors[1]; ctx.fillRect(x - 7, y - 22, 6, 22); ctx.fillRect(x + 1, y - 22, 6, 22);
    ctx.fillStyle = colors[0]; FX.box(ctx, x - 10, y - 46, 20, 26, 6); FX.ink(ctx, colors[0], 1.5, INK);
    const arm = -1.6 + wind * 3;
    ctx.strokeStyle = colors[0]; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x + 8, y - 40); ctx.lineTo(x + 8 + Math.cos(arm) * 16, y - 40 + Math.sin(arm) * 16); ctx.stroke();
    ctx.fillStyle = "#8a5a2e"; FX.disc(ctx, x - 13, y - 34, 6); ctx.fill();                         // glove
    ctx.fillStyle = "#f1c9a5"; FX.disc(ctx, x, y - 53, 7); ctx.fill();
    ctx.fillStyle = colors[2]; FX.disc(ctx, x, y - 57, 7.5, 4.5); ctx.fill();
  }
  function catcher(ctx) {
    const x = PLATE.x + 6, y = PLATE.y + 64;
    ctx.fillStyle = "#37474f"; FX.disc(ctx, x, y, 26, 18); ctx.fill();
    ctx.fillStyle = "#263238"; FX.disc(ctx, x, y - 22, 12); ctx.fill();
    ctx.fillStyle = "#8a5a2e"; FX.disc(ctx, x + 24, y - 14, 10); FX.ink(ctx, "#8a5a2e", 2, "#4e2f12");
  }
  function fielder(ctx, x, y, reach) {
    FX.shadow(ctx, x, y + 2, 12, 4, 0.3);
    ctx.fillStyle = "#eceff1"; ctx.fillRect(x - 6, y - 20, 5, 20); ctx.fillRect(x + 1, y - 20, 5, 20);
    ctx.fillStyle = "#c62828"; FX.box(ctx, x - 9, y - 42, 18, 24, 6); FX.ink(ctx, "#c62828", 1.5, INK);
    ctx.fillStyle = "#f1c9a5"; FX.disc(ctx, x, y - 49, 6.5); ctx.fill();
    ctx.fillStyle = "#c62828"; FX.disc(ctx, x, y - 53, 7, 4); ctx.fill();
    ctx.fillStyle = "#8a5a2e"; FX.disc(ctx, x + 12, y - 42 - reach * 18, 8); FX.ink(ctx, "#8a5a2e", 2, "#4e2f12");
  }
  function ball(ctx, x, y, r, trail) {
    if (trail && !FX.view.calm) { ctx.strokeStyle = "rgba(255,255,255,.3)"; ctx.lineWidth = r * 1.4; ctx.beginPath(); ctx.moveTo(trail[0], trail[1]); ctx.lineTo(x, y); ctx.stroke(); }
    FX.shadow(ctx, x, y + r * 3, r, r * 0.35, 0.25);
    FX.disc(ctx, x, y, r); FX.ink(ctx, "#fffdf2", Math.max(1, r * 0.18), "#9e9e9e");
    ctx.strokeStyle = "#e53935"; ctx.lineWidth = Math.max(0.8, r * 0.14);
    ctx.beginPath(); ctx.arc(x - r * 0.9, y, r * 0.7, -0.8, 0.8); ctx.stroke(); ctx.beginPath(); ctx.arc(x + r * 0.9, y, r * 0.7, Math.PI - 0.8, Math.PI + 0.8); ctx.stroke();
  }

  const YOU = ["#1e5bb8", "#eceff1", "#0d3c84"], CPU = ["#c62828", "#eceff1", "#8e0000"];

  // ---------- HUD ----------
  function dots(ctx, x, y, n, max, color) {
    for (let i = 0; i < max; i++) { FX.disc(ctx, x + i * 13, y, 4.5); FX.ink(ctx, i < n ? color : "rgba(255,255,255,.12)", 1, "rgba(255,255,255,.4)"); }
  }
  function scoreboard(ctx, s) {
    const v = FX.view, x = v.x + 16, y = v.y + 14, team = s.half === "top" ? 0 : 1;
    FX.box(ctx, x, y, 300, 70, 12); FX.ink(ctx, "rgba(10,16,30,.88)", 1.5, "rgba(255,255,255,.25)");
    FX.box(ctx, x + 6, y + 6, 150, 27, 6); FX.ink(ctx, YOU[0]);
    FX.box(ctx, x + 6, y + 37, 150, 27, 6); FX.ink(ctx, CPU[0]);
    FX.text(ctx, "YOU", x + 16, y + 24.5, { size: 15, weight: 900, font: FONT, align: "left" });
    FX.text(ctx, "CPU", x + 16, y + 55.5, { size: 15, weight: 900, font: FONT, align: "left" });
    FX.text(ctx, String(s.score[0]), x + 146, y + 25, { size: 19, weight: 900, font: FONT, align: "right" });
    FX.text(ctx, String(s.score[1]), x + 146, y + 56, { size: 19, weight: 900, font: FONT, align: "right" });
    // inning with half arrow
    const inn = Math.min(s.inning, D.innings + 4);
    FX.poly(ctx, s.half === "top" ? [x + 170, y + 24, x + 178, y + 14, x + 186, y + 24] : [x + 170, y + 46, x + 178, y + 56, x + 186, y + 46]);
    ctx.fillStyle = "#ffd54f"; ctx.fill();
    FX.text(ctx, String(inn) + (s.inning > D.innings ? "★" : ""), x + 178, y + 38, { size: 16, weight: 900, font: FONT });
    // runners diamond
    const bx = x + 222, by = y + 36;
    [[bx + 16, by], [bx, by - 16], [bx - 16, by]].forEach((p, i) => {
      ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = s.bases[team][i] ? "#ffd54f" : "rgba(255,255,255,.15)"; ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = 1.2;
      ctx.fillRect(-6, -6, 12, 12); ctx.strokeRect(-6, -6, 12, 12); ctx.restore();
    });
    FX.text(ctx, "OUTS", x + 268, y + 22, { size: 9, weight: 900, font: FONT, color: "#90a4ae" });
    dots(ctx, x + 256, y + 32, s.outs[team], 3, "#ef5350");
    FX.text(ctx, "STR", x + 268, y + 49, { size: 9, weight: 900, font: FONT, color: "#90a4ae" });
    dots(ctx, x + 256, y + 59, s.strikes, 3, "#ffd54f");
    // role tag
    const role = s.half === "top" ? "YOU BAT" : "YOU FIELD";
    FX.box(ctx, v.x + v.w - 130, y, 114, 28, 14); FX.ink(ctx, s.half === "top" ? YOU[0] : CPU[0], 1.5, "rgba(255,255,255,.4)");
    FX.text(ctx, role, v.x + v.w - 73, y + 19, { size: 14, weight: 900, font: FONT });
  }
  function banner(ctx, str, y, color) {
    ctx.font = "900 30px " + FONT; const w = Math.min(860, ctx.measureText(str).width + 60);
    FX.box(ctx, 480 - w / 2, y - 26, w, 48, 24); FX.ink(ctx, "rgba(10,16,30,.85)", 2, color);
    FX.text(ctx, str, 480, y + 9, { size: 30, weight: 900, font: FONT, color, fit: w - 30 });
  }
  function meter(ctx, frac, zone, marks, label) {
    const mw = 420, mx = 480 - mw / 2, my = 556;
    FX.box(ctx, mx - 10, my - 12, mw + 20, 54, 14); FX.ink(ctx, "rgba(10,16,30,.85)", 1.5, "rgba(255,255,255,.25)");
    FX.box(ctx, mx, my - 2, mw, 14, 7); FX.ink(ctx, "#2b2340");
    ctx.fillStyle = "rgba(126,224,138,.85)"; FX.box(ctx, mx + mw * zone[0], my - 6, mw * (zone[1] - zone[0]), 22, 5); ctx.fill();
    marks.forEach(([f, col, r]) => { FX.disc(ctx, mx + mw * Math.min(1, f), my + 5, r); FX.ink(ctx, col, 2, INK); });
    FX.text(ctx, label, 480, my + 32, { size: 13, weight: 700, font: FONT, color: "#cfd8dc" });
  }

  // ---------- frame ----------
  function backdrop(ctx) {
    const v = FX.view;
    ctx.fillStyle = "#3f8a3c"; ctx.fillRect(v.x, v.y, v.w, v.h);
    if (v.y < -150) { ctx.fillStyle = "#1b1f4a"; ctx.fillRect(v.x, v.y, v.w, -150 - v.y + 1); }   // sky above the park layer on tall windows
    ctx.drawImage(FX.layer("park", 1600, 900, paintPark), -320, -150, 1600, 900);
  }

  function render(ctx, view, s) {
    const v = FX.begin(ctx, SW, SH), t = v.t;
    backdrop(ctx);
    if (s._title) return title(ctx, t);
    if (s.status === "gameOver") return gameOver(ctx, s);

    const batting = s.half === "top";
    const p = s.pitch, frac = p ? p.t / p.dur : 0;
    catcher(ctx);
    if (s.phase === "pitch" || (batting && (s.phase === "idle" || s.phase === "result"))) {
      pitcher(ctx, s.phase === "pitch" ? Math.min(1, frac * 4) : 0, CPU);
      const swing = s.swingT >= 0 && p ? Math.max(0, Math.min(1, frac - s.swingT / p.dur + 0.3)) : -1;
      batter(ctx, PLATE.x - 50, PLATE.y + 10, swing, YOU, false);
      if (s.phase === "pitch" && p) {
        const k = Math.min(1, frac / D.swing.strikeZone), bk = (p.type.breakX || 0) * 90 * k * k;
        const bx = MOUND.x + 8 + bk, by = MOUND.y - 40 + (PLATE.y - 30 - MOUND.y + 40) * k + (frac > D.swing.strikeZone ? (frac - D.swing.strikeZone) * 300 : 0);
        ball(ctx, bx, by, 3 + k * 7);
        meter(ctx, frac, [D.swing.strikeZone - D.swing.windowGood, D.swing.strikeZone + D.swing.windowGood],
          [[frac, "#fff", 7]].concat(s.swingT >= 0 ? [[s.swingT / p.dur, "#ff6a55", 6]] : []), p.type.label + "  —  SPACE / click to swing");
      }
      if (s.phase === "result" && s.lastResult && /SINGLE|DOUBLE|TRIPLE|HOME RUN/.test(s.msg)) hitFlight(ctx, s);
    } else {
      // CPU bats, you field
      pitcher(ctx, 0, YOU);
      batter(ctx, PLATE.x + 50, PLATE.y + 10, s.phase === "fieldSwing" || s.phase === "result" ? 1 : -1, CPU, true);
      const reach = s.phase === "fieldSwing" ? Math.min(1, s.fieldT / (s.fieldDur || 1.5) * 1.2) : 0;
      fielder(ctx, GLOVE.x, GLOVE.y + 50, reach);
      if (s.phase === "fieldSwing") {
        const q = Math.min(1, s.fieldT / (s.fieldDur || 1.5));
        const bx = PLATE.x + (GLOVE.x + 12 - PLATE.x) * q, by = PLATE.y - 40 + (GLOVE.y - PLATE.y + 40) * q - Math.sin(q * Math.PI) * 140;
        ball(ctx, bx, by, 9 - q * 4, [bx - (GLOVE.x - PLATE.x) * 0.05, by + 12]);
        meter(ctx, s.fieldMarker, [0.36, 0.64], [[s.fieldMarker, "#ff6a55", 8]], "SPACE / click to catch!");
      } else if (s.phase === "fieldWait") {
        FX.text(ctx, "CPU at bat…", 480, 570, { size: 20, weight: 900, font: FONT, color: "#eceff1", line: INK, width: 4 });
      }
    }
    FX.particles(ctx);
    scoreboard(ctx, s);
    if (s.phase === "halfEnd") banner(ctx, s.half === "top" ? "TOP HALF DONE" : "BOTTOM HALF DONE", 300, "#ffe9a0");
    else if (s.msgT > 0 && s.msg) {
      ctx.globalAlpha = Math.min(1, s.msgT * 3);
      banner(ctx, s.msg, 130, /HOME RUN|PERFECT|DOUBLE|TRIPLE|SINGLE|CAUGHT|OUT!/.test(s.msg) ? "#ffd54f" : "#eceff1");
      ctx.globalAlpha = 1;
    }
    FX.vignette(ctx, 0.35);
  }

  /** The ball leaving the bat after a hit; home runs clear the wall and set off fireworks. */
  function hitFlight(ctx, s) {
    const hr = /HOME RUN/.test(s.msg), q = Math.max(0, Math.min(1, 1 - s.msgT / 1.6));
    const tx = hr ? 300 : /TRIPLE/.test(s.msg) ? 220 : /DOUBLE/.test(s.msg) ? 760 : 640, ty = hr ? 110 : /TRIPLE/.test(s.msg) ? 250 : 300;
    const bx = PLATE.x + (tx - PLATE.x) * q, by = PLATE.y - 50 + (ty - PLATE.y + 50) * q - Math.sin(q * Math.PI) * 180;
    ball(ctx, bx, by, 8 - q * 5, [bx - (tx - PLATE.x) * 0.06, by + 14]);
    if (hr && look.burstFor !== s.msg + s.time.toFixed(0) && q > 0.6 && !FX.view.calm) {
      look.burstFor = s.msg + s.time.toFixed(0);
      const cols = ["#ffd54f", "#ff5c8a", "#64b5f6", "#b9f6ca"];
      for (let k = 0; k < 3; k++) FX.burst(30, 160, { x: 260 + k * 220, y: 40 + k * 18, color: cols[k], life: 1.1, kind: "spark", size: 3 });
    }
  }

  function title(ctx, t) {
    ctx.fillStyle = "rgba(10,14,30,.45)"; ctx.fillRect(FX.view.x, FX.view.y, FX.view.w, FX.view.h);
    batter(ctx, 170, 520, FX.view.calm ? 0.6 : (Math.sin(t * 1.4) + 1) / 2, YOU, false);
    ball(ctx, 800 + Math.sin(t) * 6, 470 - Math.cos(t * 1.3) * 6, 14);
    FX.glow(ctx, 480, 170, 300, "#ffd54f", 0.25);
    FX.text(ctx, "FIVE INNING", 480, 150, { size: 72, weight: 900, font: FONT, color: "#fff2c8", line: INK, width: 10 });
    FX.text(ctx, "SLUGGER", 480, 232, { size: 92, weight: 900, font: FONT, color: "#ffca28", line: INK, width: 12 });
    FX.text(ctx, D.subtitle, 480, 276, { size: 20, weight: 700, font: FONT, color: "#eceff1", line: INK, width: 4 });
    FX.box(ctx, 250, 300, 460, 104, 16); FX.ink(ctx, "rgba(10,16,30,.85)", 1.5, "rgba(255,213,79,.5)");
    ["5 innings vs CPU — bat, field, score runs", "Batting: time SPACE as the pitch crosses the green zone", "Fielding: SPACE when the red marker is in the green"]
      .forEach((l, i) => FX.text(ctx, l, 480, 328 + i * 28, { size: 15, weight: i ? 700 : 900, font: FONT, color: i ? "#cfd8dc" : "#fff", fit: 430 }));
    ctx.globalAlpha = FX.view.calm ? 1 : 0.65 + Math.sin(t * 3) * 0.35;
    FX.text(ctx, "SPACE / click to play ball", 480, 450, { size: 26, weight: 900, font: FONT, color: "#7ee08a", line: INK, width: 6 });
    ctx.globalAlpha = 1;
    FX.vignette(ctx, 0.35);
  }

  function gameOver(ctx, s) {
    ctx.fillStyle = "rgba(6,10,20,.72)"; ctx.fillRect(FX.view.x, FX.view.y, FX.view.w, FX.view.h);
    const youWin = s.score[0] > s.score[1], tie = s.score[0] === s.score[1];
    const col = youWin ? "#7ee08a" : tie ? "#ffd54f" : "#ff6a55";
    FX.box(ctx, 240, 170, 480, 250, 22); FX.ink(ctx, "rgba(10,16,30,.92)", 3, col);
    FX.text(ctx, youWin ? "YOU WIN!" : tie ? "TIE GAME" : "CPU WINS", 480, 250, { size: 60, weight: 900, font: FONT, color: col, line: INK, width: 8 });
    FX.box(ctx, 330, 282, 300, 60, 12); FX.ink(ctx, "rgba(255,255,255,.06)", 1, "rgba(255,255,255,.2)");
    FX.text(ctx, "YOU", 380, 320, { size: 20, weight: 900, font: FONT, color: "#90caf9" });
    FX.text(ctx, s.score[0] + "  —  " + s.score[1], 480, 322, { size: 28, weight: 900, font: FONT });
    FX.text(ctx, "CPU", 580, 320, { size: 20, weight: 900, font: FONT, color: "#ef9a9a" });
    FX.text(ctx, "R to play again · T for title", 480, 388, { size: 16, weight: 700, font: FONT, color: "#cfd8dc" });
    FX.vignette(ctx, 0.35);
  }

  root.GF_RENDER = { init, render };
})(typeof window !== "undefined" ? window : globalThis);
