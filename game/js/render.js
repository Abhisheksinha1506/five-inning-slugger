/* render.js — canvas renderer for "Five Inning Slugger".
   Stadium baseball: floodlit sky, packed stands, dirt infield,
   detailed batter/pitcher/fielder, ball trails, timing meters. */
(function (root) {
  "use strict";
  const D = root.GF_DATA;
  const FX = (typeof window !== "undefined" ? window.FX : require("./fx.js"));

  let trail = [], lastTime = 0, hitAnim = null, lastResult = null;

  function init(canvas) {
    const ctx = canvas.getContext("2d");
    function fit() {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    fit();
    window.addEventListener("resize", fit);
    return { ctx, fit, w: () => canvas.clientWidth, h: () => canvas.clientHeight };
  }

  function text(ctx, str, x, y, size, color, align, bold) {
    ctx.font = (bold ? "bold " : "") + size + "px 'Trebuchet MS', sans-serif";
    ctx.fillStyle = color || D.colors.ink;
    ctx.textAlign = align || "center";
    ctx.textBaseline = "middle";
    ctx.fillText(str, x, y);
  }

  /* ---------- scenery ---------- */
  function drawStadium(ctx, W, H, t, s) {
    const C = D.colors;
    // sky with sun glow
    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.55);
    sky.addColorStop(0, "#3d8fd1"); sky.addColorStop(0.7, C.sky); sky.addColorStop(1, "#cfe8f5");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H * 0.6);
    // sun
    FX.glow(ctx, W * 0.82, H * 0.12, 60, "#fff4c8", 0.6);
    ctx.fillStyle = "#fff4c8"; ctx.beginPath(); ctx.arc(W * 0.82, H * 0.12, 22, 0, 7); ctx.fill();
    // clouds
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    for (let i = 0; i < 5; i++) {
      const cx = ((i * 260 + t * 6) % (W + 200)) - 100;
      const cy = H * (0.08 + (i % 3) * 0.07);
      ctx.beginPath();
      ctx.ellipse(cx, cy, 42, 12, 0, 0, 7);
      ctx.ellipse(cx + 24, cy + 4, 30, 9, 0, 0, 7);
      ctx.ellipse(cx - 26, cy + 5, 26, 8, 0, 0, 7);
      ctx.fill();
    }
    // stands (dark band with crowd dots)
    ctx.fillStyle = "#2c3444"; ctx.fillRect(0, H * 0.34, W, H * 0.14);
    ctx.fillStyle = "#1c2230"; ctx.fillRect(0, H * 0.34, W, H * 0.03);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 60; i++) {
      const cx = (i * 97 + r * 53) % W, cy = H * (0.365 + r * 0.04);
      ctx.fillStyle = ["#e8d8b0", "#b8d8f0", "#f0b8b8", "#c8e8c8"][(i + r) % 4];
      ctx.fillRect(cx, cy, 4, 5);
    }
    // floodlight towers
    for (const fx of [W * 0.06, W * 0.94]) {
      ctx.fillStyle = "#3a4456"; ctx.fillRect(fx - 3, H * 0.1, 6, H * 0.3);
      ctx.fillStyle = "#fff8d0";
      for (let i = 0; i < 6; i++) ctx.fillRect(fx - 14 + (i % 3) * 10, H * 0.08 + Math.floor(i / 3) * 8, 7, 6);
      FX.glow(ctx, fx, H * 0.1, 50, "#fff4c8", 0.35);
    }
    // outfield wall with ad stripes
    const wallY = H * 0.46;
    ctx.fillStyle = "#1f6a3a"; ctx.fillRect(0, wallY, W, H * 0.09);
    ctx.fillStyle = "#17552e";
    for (let i = 0; i < 8; i++) ctx.fillRect(i * W / 8, wallY, W / 16, H * 0.09);
    ctx.fillStyle = "#f0e6d2";
    for (let i = 0; i < 6; i++) text(ctx, ["SLUG", "GRAND", "SLAM", "SLUGGER", "PARK", "COLA"][i], (i + 0.5) * W / 6, wallY + H * 0.045, 15, "#ffe9a0", "center", true);
    // distance markers
    text(ctx, "330", W * 0.18, wallY + H * 0.1, 11, "#cfe8d0");
    text(ctx, "400", W * 0.5, wallY + H * 0.1, 11, "#cfe8d0");
    text(ctx, "330", W * 0.82, wallY + H * 0.1, 11, "#cfe8d0");
    // grass outfield with mow stripes
    ctx.fillStyle = C.grass; ctx.fillRect(0, wallY + H * 0.09, W, H * 0.91 - wallY);
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    for (let i = 0; i < 8; i += 2) {
      ctx.beginPath();
      ctx.moveTo(W * i / 8, wallY + H * 0.09);
      ctx.lineTo(W * (i + 1) / 8, wallY + H * 0.09);
      ctx.lineTo(W * (i + 1.4) / 8, H);
      ctx.lineTo(W * (i + 0.4) / 8, H);
      ctx.closePath(); ctx.fill();
    }
    // infield dirt
    const cx = W / 2, py = H * 0.68;
    ctx.fillStyle = C.dirt;
    ctx.beginPath();
    ctx.ellipse(cx, py + H * 0.05, W * 0.3, H * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    // home plate area dirt circle
    ctx.fillStyle = "rgba(0,0,0,0.08)";
    ctx.beginPath(); ctx.ellipse(cx, py + H * 0.05, W * 0.3, H * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    // pitcher's mound
    ctx.fillStyle = "#b8844a";
    ctx.beginPath(); ctx.ellipse(cx, py - H * 0.14, W * 0.06, H * 0.05, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, py - H * 0.14, W * 0.05, 0, Math.PI * 2); ctx.stroke();
    // base paths
    ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx, py); ctx.lineTo(cx - W * 0.2, py - H * 0.17);   // 3B
    ctx.lineTo(cx - W * 0.05, py - H * 0.28);                    // 2B
    ctx.lineTo(cx + W * 0.14, py - H * 0.13);                    // 1B
    ctx.closePath(); ctx.stroke();
    // bases
    const bases = [[cx - W * 0.2, py - H * 0.17], [cx - W * 0.05, py - H * 0.28], [cx + W * 0.14, py - H * 0.13]];
    const team = s.half === "top" ? 0 : 1;
    bases.forEach((b, i) => {
      ctx.fillStyle = s.bases[team][i] ? "#ffd75e" : "#fff";
      ctx.strokeStyle = "#8a7a5a"; ctx.lineWidth = 1.5;
      ctx.save(); ctx.translate(b[0], b[1]); ctx.rotate(Math.PI / 4);
      ctx.fillRect(-6, -6, 12, 12); ctx.strokeRect(-6, -6, 12, 12); ctx.restore();
      // runner figure when occupied
      if (s.bases[team][i]) {
        ctx.fillStyle = team === 0 ? "#3a6ab0" : "#a83a3a";
        ctx.beginPath(); ctx.arc(b[0] - 8, b[1] - 6, 4, 0, 7); ctx.fill();
        ctx.fillRect(b[0] - 10, b[1] - 2, 8, 8);
      }
    });
    // home plate
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.moveTo(cx, py - 7); ctx.lineTo(cx + 7, py); ctx.lineTo(cx, py + 7); ctx.lineTo(cx - 7, py);
    ctx.closePath(); ctx.fill();
    return { cx, py, bases };
  }

  function drawCrowd(ctx, W, H, t) {
    // animated crowd in stands
    for (let r = 0; r < 3; r++) for (let i = 0; i < 55; i++) {
      const cx = (i * 83 + r * 41) % W, cy = H * (0.365 + r * 0.04);
      const bounce = Math.sin(t * 2 + i * 0.9 + r * 2) * 1.5;
      ctx.fillStyle = ["#e8d8b0", "#b8d8f0", "#f0b8b8", "#c8e8c8"][(i + r) % 4];
      ctx.fillRect(cx, cy + bounce, 4, 5);
    }
  }

  /* ---------- players ---------- */
  function drawBatter(ctx, x, y, swingAnim, t) {
    // shadow
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath(); ctx.ellipse(x, y + 2, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
    // legs
    ctx.fillStyle = "#e8e4da";
    ctx.fillRect(x - 10, y - 26, 7, 26); ctx.fillRect(x + 3, y - 26, 7, 26);
    // jersey
    ctx.fillStyle = "#3a6ab0";
    ctx.fillRect(x - 11, y - 52, 22, 28);
    // number
    text(ctx, "7", x, y - 40, 13, "#fff", "center", true);
    // arms + bat
    ctx.strokeStyle = "#f0c8a0"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x + 8, y - 46); ctx.lineTo(x + 16, y - 34); ctx.stroke();
    ctx.save(); ctx.translate(x + 14, y - 34);
    const ang = swingAnim >= 0 ? (-1.3 + Math.min(1, swingAnim) * 2.6) : (-0.45 + Math.sin(t * 2) * 0.05);
    ctx.rotate(ang);
    // bat: knob + barrel
    ctx.fillStyle = D.colors.bat;
    ctx.fillRect(-4, -3, 10, 6);           // knob
    ctx.fillRect(4, -4.5, 30, 9);          // barrel
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.fillRect(4, -4.5, 30, 3);
    ctx.restore();
    // helmet
    ctx.fillStyle = "#2a4a8a";
    ctx.beginPath(); ctx.arc(x, y - 58, 10, Math.PI, 0); ctx.fill();
    ctx.fillRect(x - 11, y - 59, 22, 4);
    // face
    ctx.fillStyle = "#f0c8a0";
    ctx.beginPath(); ctx.arc(x, y - 55, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#2a2a2a";
    ctx.beginPath(); ctx.arc(x - 3, y - 56, 1.2, 0, 7); ctx.arc(x + 3, y - 56, 1.2, 0, 7); ctx.fill();
  }

  function drawPitcher(ctx, x, y, frac, t) {
    // rubber
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath(); ctx.ellipse(x, y + 2, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
    // legs
    ctx.fillStyle = "#d8d4c8";
    ctx.fillRect(x - 10, y - 24, 7, 24); ctx.fillRect(x + 3, y - 24, 7, 24);
    // mound shadow
    ctx.fillStyle = "#8a5a28";
    ctx.beginPath(); ctx.ellipse(x, y + 2, 20, 7, 0, 0, Math.PI * 2); ctx.fill();
    // torso
    ctx.fillStyle = "#a83a3a";
    ctx.fillRect(x - 11, y - 50, 22, 28);
    text(ctx, "31", x, y - 38, 12, "#fff", "center", true);
    // windup arm
    const wind = Math.sin(t * 3) * 4;
    ctx.strokeStyle = "#f0c8a0"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x - 8, y - 44); ctx.lineTo(x - 18, y - 52 + wind); ctx.stroke();
    // throwing arm follows pitch frac
    ctx.beginPath(); ctx.moveTo(x + 8, y - 44);
    ctx.lineTo(x + 14 + frac * 14, y - 56 + frac * 30); ctx.stroke();
    // head + cap
    ctx.fillStyle = "#f0c8a0";
    ctx.beginPath(); ctx.arc(x, y - 56, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#a83a3a";
    ctx.beginPath(); ctx.arc(x, y - 58, 9.5, Math.PI, 0); ctx.fill();
    ctx.fillRect(x - 10, y - 59, 20, 4);
  }

  function drawBall(ctx, x, y, t) {
    // trail
    for (let i = trail.length - 1; i >= 0; i--) {
      const tr = trail[i];
      ctx.globalAlpha = tr.a * 0.5;
      ctx.fillStyle = "#fff2c8";
      ctx.beginPath(); ctx.arc(tr.x, tr.y, tr.r * (1 - i / trail.length * 0.5), 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
    FX.glow(ctx, x, y, 14, "#fff2c8", 0.4);
    ctx.fillStyle = D.colors.ball;
    ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill();
    // seams
    ctx.strokeStyle = "rgba(160,120,60,0.8)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x, y, 5, t * 20, t * 20 + Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 5, t * 20 + Math.PI, t * 20 + Math.PI * 2); ctx.stroke();
  }

  function drawGlove(ctx, x, y) {
    ctx.fillStyle = D.colors.glove;
    ctx.beginPath(); ctx.arc(x, y, 15, 0, 7); ctx.fill();
    ctx.strokeStyle = "#5a3a1a"; ctx.lineWidth = 2; ctx.stroke();
    // lacing
    ctx.strokeStyle = "#d8cfc0"; ctx.lineWidth = 1;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(x - 8, y + i * 5); ctx.lineTo(x + 8, y + i * 5); ctx.stroke();
    }
    ctx.fillStyle = "rgba(0,0,0,0.2)";
    ctx.beginPath(); ctx.arc(x - 4, y - 4, 6, 0, 7); ctx.fill();
  }

  /* ---------- HUD ---------- */
  function drawHUD(ctx, W, s) {
    const C = D.colors;
    ctx.fillStyle = "rgba(10,14,20,0.85)"; ctx.fillRect(0, 0, W, 44);
    const inn = "INN " + Math.min(s.inning, D.innings + 4) + (s.inning > D.innings ? " ★" : "");
    const half = s.half === "top" ? "TOP — YOU BAT" : "BOTTOM — YOU FIELD";
    text(ctx, inn + "   " + half, 16, 22, 15, C.ink, "left", true);
    text(ctx, "YOU " + s.score[0] + "  —  " + s.score[1] + " CPU", W / 2, 22, 18, C.ink, "center", true);
    // count display
    text(ctx, "OUTS " + s.outs[s.half === "top" ? 0 : 1] + "   STRKES " + s.strikes, W - 16, 22, 14, C.dim, "right");
    if (s.msgT > 0 && s.msg) {
      const a = Math.min(1, s.msgT);
      ctx.globalAlpha = a;
      text(ctx, s.msg, W / 2, 66, 26, "#ffe9a0", "center", true);
      ctx.globalAlpha = 1;
    }
  }

  function drawTimingBar(ctx, W, H, s) {
    const my = H * 0.87;
    const mw = W * 0.42, mx = W / 2 - mw / 2;
    // frame
    ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(mx - 6, my - 6, mw + 12, 26);
    ctx.fillStyle = "#3a2a4a"; ctx.fillRect(mx, my, mw, 14);
    // strike zone (green)
    const zx = mx + mw * D.swing.strikeZone;
    ctx.fillStyle = "rgba(126,224,138,0.5)"; ctx.fillRect(zx - mw * 0.05, my - 4, mw * 0.1, 22);
    // pitch progress
    const frac = s.pitch ? Math.min(1, s.pitch.t / s.pitch.dur) : 0;
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(mx + mw * frac, my + 7, 6, 0, 7); ctx.fill();
    // swing marker
    if (s.swingT >= 0 && s.pitch) {
      ctx.fillStyle = "#ff6a55";
      ctx.beginPath(); ctx.arc(mx + mw * Math.min(1, s.swingT / s.pitch.dur), my + 7, 6, 0, 7); ctx.fill();
    }
    text(ctx, "SPACE = SWING", W / 2, my + 32, 14, D.colors.dim);
  }

  /* ---------- render ---------- */
  function render(ctx, view, s) {
    const W = view.w(), H = view.h();
    const t = performance.now() / 1000;
    const dt = Math.min(0.05, t - lastTime || 0.016); lastTime = t;

    // trail update
    if (s && s.pitch && (s.phase === "pitch" || s.phase === "result")) {
      const { cx, py } = { cx: W / 2, py: H * 0.68 };
      const frac = s.pitch.t / s.pitch.dur;
      const bx = cx, by = py - H * 0.28 - 60 + frac * H * 0.42;
      trail.push({ x: bx, y: by, a: 1, r: 6 });
    }
    for (const tr of trail) { tr.a -= dt * 3; tr.r *= (1 - dt * 2); }
    trail = trail.filter(tr => tr.a > 0);

    // hit ball anim trigger
    if (s && s.lastResult && s.lastResult !== lastResult) {
      lastResult = s.lastResult;
      const q = s.lastResult.quality;
      hitAnim = { t: 0, dur: q === "perfect" ? 1.4 : 0.9, quality: q };
    }
    if (hitAnim) {
      hitAnim.t += dt;
      if (hitAnim.t > hitAnim.dur) hitAnim = null;
    }

    if (s._title) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#2a6ab8"); g.addColorStop(0.55, D.colors.sky); g.addColorStop(1, D.colors.grass);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      // mini field silhouette
      ctx.fillStyle = "rgba(0,0,0,0.12)";
      ctx.beginPath(); ctx.ellipse(W / 2, H * 0.75, W * 0.3, H * 0.12, 0, 0, 7); ctx.fill();
      text(ctx, "FIVE INNING SLUGGER", W / 2, H * 0.26, 74, "#fff2c8", "center", true);
      text(ctx, D.subtitle, W / 2, H * 0.35, 20, "#e8f0ff");
      text(ctx, "5 innings vs CPU — bat, field, score runs", W / 2, H * 0.44, 18, "#f0f4ff");
      text(ctx, "SPACE / click to play ball", W / 2, H * 0.6, 22, "#7ee08a", "center", true);
      FX.panel(ctx, W / 2 - 260, H * 0.68, 520, 90, { radius: 12, fill: "rgba(10,20,10,0.6)", border: "rgba(126,224,138,0.4)" });
      text(ctx, "Batting: time SPACE as the pitch crosses the green zone", W / 2, H * 0.71, 14, "#d8f0d8");
      text(ctx, "Fielding: SPACE when the glove marker is in the green", W / 2, H * 0.76, 14, "#d8f0d8");
      FX.vignette(ctx, W, H, 0.3);
      return;
    }

    const { cx, py } = drawStadium(ctx, W, H, t, s);
    drawCrowd(ctx, W, H, t);

    if (s.status === "gameOver") {
      ctx.fillStyle = "rgba(5,8,12,0.82)"; ctx.fillRect(0, 0, W, H);
      const youWin = s.score[0] > s.score[1];
      FX.panel(ctx, W / 2 - 280, H * 0.28, 560, 300, { radius: 20, fill: "rgba(15,22,32,0.95)", border: youWin ? "#7ee08a" : "#ff6a55" });
      text(ctx, youWin ? "YOU WIN!" : s.score[0] === s.score[1] ? "TIE GAME" : "CPU WINS", W / 2, H * 0.38, 54, youWin ? "#7ee08a" : "#ff6a55", "center", true);
      text(ctx, "Final: YOU " + s.score[0] + " — " + s.score[1] + " CPU", W / 2, H * 0.5, 26, D.colors.ink);
      text(ctx, "R to play again · T for title", W / 2, H * 0.6, 17, D.colors.dim);
      FX.vignette(ctx, W, H, 0.5);
      return;
    }

    drawHUD(ctx, W, s);
    const moundX = cx, moundY = py - H * 0.14;

    if (s.phase === "pitch" || s.phase === "result" || s.phase === "idle") {
      // batting view
      drawPitcher(ctx, moundX, moundY, s.pitch ? 1 - s.pitch.t / s.pitch.dur : 0, t);
      const frac = s.pitch ? s.pitch.t / s.pitch.dur : 0;
      const swingAnim = s.swingT >= 0 && s.pitch ? Math.max(0, (s.swingT / s.pitch.dur - frac) * 3) : -1;
      drawBatter(ctx, cx + W * 0.03, py, swingAnim, t);
      // ball in flight
      if (s.pitch && (s.phase === "pitch" || s.phase === "result")) {
        const f = Math.min(1, frac);
        const bx = cx + Math.sin(t * 2) * 4;
        const by = moundY - 40 - f * (moundY - 60 - py) * 0.9;
        drawBall(ctx, bx, by, t);
      }
      // hit ball arc after contact
      if (hitAnim && hitAnim.quality !== "whiff") {
        const ht = hitAnim.t / hitAnim.dur;
        const dist = hitAnim.quality === "perfect" ? W * 0.3 : hitAnim.quality === "good" ? W * 0.18 : W * 0.1;
        const hx = cx + dist * ht;
        const hy = py - 80 - Math.sin(ht * Math.PI) * H * 0.18;
        ctx.fillStyle = "#fff2c8";
        ctx.beginPath(); ctx.arc(hx, hy, 7, 0, 7); ctx.fill();
        // landing marker
        if (ht > 0.7) {
          ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(hx, py + H * 0.06, 14, 6, 0, 0, 7); ctx.stroke();
        }
      }
      if (s.phase === "pitch" && s.pitch) {
        const ptype = s.pitch.type.label;
        drawTimingBar(ctx, W, H, s);
        text(ctx, ptype + " incoming — SPACE to swing", W / 2, H * 0.8, 15, D.colors.dim);
      } else {
        text(ctx, "SPACE / click to swing", W / 2, H * 0.84, 18, D.colors.ink);
      }
    } else if (s.phase === "fieldSwing" || s.phase === "fieldWait") {
      // fielding: CPU batter + ball in play + glove timing
      drawPitcher(ctx, moundX, moundY, 1, t);
      drawBatter(ctx, cx - W * 0.12, py, 0.5, t);
      // ball flying toward glove
      const ft = Math.min(1, (s.fieldT || 0) / (s.fieldDur || 1.4));
      const bx = W * 0.9 - ft * W * 0.45;
      const by = H * 0.18 + ft * ft * (py - H * 0.15 - H * 0.18) + ft * H * 0.1;
      drawBall(ctx, bx, by, t);
      // fielder near bag
      const fx = cx + W * 0.08, fy = py - H * 0.12;
      drawGlove(ctx, fx, fy);
      ctx.fillStyle = "#c8a23c";
      ctx.beginPath(); ctx.arc(fx - 6, fy - 26, 9, 0, 7); ctx.fill();
      ctx.fillRect(fx - 14, fy - 18, 16, 20);
      if (s.phase === "fieldSwing") {
        // timing bar
        const bw = W * 0.5, bx0 = W / 2 - bw / 2, by0 = H * 0.82;
        ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(bx0 - 6, by0 - 6, bw + 12, 30);
        ctx.fillStyle = "#3a2a4a"; ctx.fillRect(bx0, by0, bw, 18);
        ctx.fillStyle = "rgba(126,224,138,0.45)"; ctx.fillRect(bx0 + bw * 0.36, by0 - 3, bw * 0.28, 24);
        ctx.fillStyle = "#ff6a55";
        ctx.fillRect(bx0 + bw * s.fieldMarker - 4, by0 - 6, 8, 30);
        text(ctx, "SPACE to catch!", W / 2, by0 + 38, 15, D.colors.ink);
      } else {
        text(ctx, "...", W / 2, H * 0.84, 26, D.colors.dim);
      }
    } else if (s.phase === "halfEnd") {
      FX.panel(ctx, W / 2 - 240, H * 0.4, 480, 110, { radius: 16, fill: "rgba(15,22,32,0.9)", border: "#e8c96a" });
      text(ctx, s.half === "top" ? "TOP HALF DONE" : "BOTTOM HALF DONE", W / 2, H * 0.46, 30, "#ffe9a0", "center", true);
    }

    FX.vignette(ctx, W, H, 0.3);
  }

  root.GF_RENDER = { init, render };
})(typeof window !== "undefined" ? window : globalThis);
