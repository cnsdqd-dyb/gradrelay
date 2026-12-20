/* Interactive Real-Data Visualizations for GradRelay:
   1. Empirical Gradient Sparsity + Low-Gradient Interior Pull-Back
   2. 4-Beat Animated Gradient Relay Stage (64 real Panoptic Tennis Gaussians, 25 real steps, clickable vector bend)
   3. Why Adaptive (alpha, beta)? Real 25-Step Over-Compensation vs Smooth Convergence
*/
(() => {
  'use strict';
  const root = document.getElementById('relay-lab-root');
  if (!root) return;

  const AMBER = '#d8560f';
  const COBALT = '#165ccc';
  const TEAL = '#0e8696';
  const RED = '#c6362c';
  const SLATE = '#8295ab';
  const INK = '#162033';
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function gradColor(g) {
    // Cool slate (#9aaec4) -> Warm amber (#d8560f)
    const t = clamp(g, 0, 1);
    const r = Math.round(lerp(154, 216, t));
    const gr = Math.round(lerp(174, 86, t));
    const b = Math.round(lerp(196, 15, t));
    return `rgb(${r},${gr},${b})`;
  }

  function arrow2d(ctx, x0, y0, x1, y1, color, lw = 2.4, head = 9, dashed = false) {
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy);
    if (len < 2.5) return;
    const ux = dx / len, uy = dy / len;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    if (dashed) ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1 - ux * (head * 0.65), y1 - uy * (head * 0.65));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - ux * head - uy * (head * 0.45), y1 - uy * head + ux * (head * 0.45));
    ctx.lineTo(x1 - ux * head + uy * (head * 0.45), y1 - uy * head - ux * (head * 0.45));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function buildUI(data) {
    root.innerHTML = `
      <div class="rl-grid">
        <!-- MODULE 1: EMPIRICAL SPARSITY & PULL-BACK -->
        <div class="rl-card">
          <div class="rl-head">
            <h3>1. Few Gaussians carry motion gradients</h3>
            <span class="rl-tag">Real 4DGS measurements</span>
          </div>
          <p class="rl-sub">Measured per-Gaussian gradient magnitudes across <b>52,387</b> foreground Gaussians in Panoptic Tennis (frame 18) and <b>30,818</b> moving Gaussians in MeetRoom VR Headset (frame 15). Drag the threshold to inspect concentration.</p>
          <svg id="rl-lorenz" class="rl-svg" viewBox="0 0 500 225" aria-label="Empirical cumulative gradient energy curve"></svg>
          <div class="rl-controls">
            <label for="rl-top-pct" style="font-size:13.5px;font-weight:600;color:#334155;white-space:nowrap">Top Gaussians</label>
            <input id="rl-top-pct" type="range" min="5" max="100" step="5" value="10">
            <output id="rl-top-out">Top 10%</output>
          </div>
          <div class="rl-kpis">
            <div class="rl-kpi amber"><b id="rl-ten-l2">97.4%</b><span>Tennis grad. energy (L2)</span></div>
            <div class="rl-kpi cobalt"><b id="rl-vr-l2">92.6%</b><span>VR Sleeve grad. energy (L2)</span></div>
            <div class="rl-kpi"><b id="rl-ten-l1">76.4%</b><span>Tennis grad. norm (L1)</span></div>
          </div>
        </div>

        <div class="rl-card">
          <div class="rl-head">
            <h3>Who gets pulled back onto the surface?</h3>
            <span class="rl-tag">13,097 silent interior Gaussians</span>
          </div>
          <p class="rl-sub">Tracking error relative to a high-budget reference (<i>K</i> = 120) on Panoptic Tennis (frame 18, <i>K</i> = 25). Without relay, low-gradient interior Gaussians barely move. Relaying edge gradients through anchors pulls <b>91.9%</b> of them closer.</p>
          <div style="margin:14px 0 10px">
            <div style="font-size:13px;font-weight:650;color:#162033;margin-bottom:4px">Low-gradient moving interior (bottom 50% gradient, n = 13,097)</div>
            <div class="rl-bar-row"><span>Frame start</span><div class="rl-bar-track"><div class="rl-bar-fill" style="width:100%;background:#94a3b8"></div></div><strong>13.11 mm</strong></div>
            <div class="rl-bar-row"><span style="color:#c6362c;font-weight:600">No relay</span><div class="rl-bar-track"><div class="rl-bar-fill" style="width:99.5%;background:#c6362c"></div></div><strong style="color:#c6362c">13.05 mm</strong></div>
            <div class="rl-bar-row"><span style="color:#165ccc;font-weight:600">GradRelay</span><div class="rl-bar-track"><div class="rl-bar-fill" style="width:48.5%;background:#165ccc"></div></div><strong style="color:#165ccc">6.37 mm</strong></div>
          </div>
          <div style="margin:18px 0 6px">
            <div style="font-size:13px;font-weight:650;color:#162033;margin-bottom:4px">High-gradient edges &amp; folds (top 15% gradient, n = 3,929)</div>
            <div class="rl-bar-row"><span>Frame start</span><div class="rl-bar-track"><div class="rl-bar-fill" style="width:100%;background:#94a3b8"></div></div><strong>15.48 mm</strong></div>
            <div class="rl-bar-row"><span style="color:#c6362c;font-weight:600">No relay</span><div class="rl-bar-track"><div class="rl-bar-fill" style="width:82.6%;background:#d8560f"></div></div><strong style="color:#d8560f">12.78 mm</strong></div>
            <div class="rl-bar-row"><span style="color:#165ccc;font-weight:600">GradRelay</span><div class="rl-bar-track"><div class="rl-bar-fill" style="width:45.0%;background:#165ccc"></div></div><strong style="color:#165ccc">6.96 mm</strong></div>
          </div>
          <div class="rl-kpis" style="margin-top:16px">
            <div class="rl-kpi cobalt"><b>91.9%</b><span>Interior pts pulled closer</span></div>
            <div class="rl-kpi cobalt"><b>−51.2%</b><span>Interior position error</span></div>
            <div class="rl-kpi amber"><b>40.7×</b><span>90th / 50th grad. ratio</span></div>
          </div>
        </div>

        <!-- MODULE 2: 4-BEAT ANIMATED RELAY STAGE -->
        <div class="rl-card rl-full">
          <div class="rl-head">
            <h3>2. Inside the Relay: gather, settle, broadcast, and vector bend</h3>
            <span class="rl-tag">Real 64-Gaussian neighborhood · Panoptic Tennis Anchor #1788</span>
          </div>
          <p class="rl-sub">Step through the four beats on a real foreground neighborhood. Drag the 3D view to orbit, or <b>click any Gaussian</b> to inspect how its individual adjustment (<b class="orange">αfᵢ</b>) and relayed shared displacement (<b style="color:#165ccc">Pβc</b>) combine to bend its trajectory onto the target.</p>
          <div class="rl-beats" id="rl-beats" role="group" aria-label="Relay animation beats">
            <button type="button" aria-pressed="true">1 · Sparse gradients</button>
            <button type="button" aria-pressed="false">2 · Before relay (lag &amp; drift)</button>
            <button type="button" aria-pressed="false">3 · Relay at anchor</button>
            <button type="button" aria-pressed="false">4 · After relay &amp; vector bend</button>
          </div>
          <div class="rl-split">
            <div>
              <div class="rl-canvas-wrap">
                <canvas id="rl-patch-cv" width="840" height="540" aria-label="Interactive 3D Gradient Relay neighborhood animation"></canvas>
              </div>
              <div class="rl-controls">
                <button type="button" class="rl-play" id="rl-patch-play" aria-label="Play or pause relay animation">Ⅱ</button>
                <input id="rl-patch-step" type="range" min="0" max="10" step="1" value="10" aria-label="Optimization step">
                <output id="rl-patch-out">Step 25 / 25</output>
                <button type="button" id="rl-patch-reset" style="font-size:13px;padding:6px 11px;background:#f1f5f9">Reset angle</button>
              </div>
              <div class="rl-legend">
                <span><i style="background:#d8560f"></i>High-gradient edge / individual step αfᵢ</span>
                <span><i style="background:#94a3b8"></i>Silent interior Gaussian (‖g‖ ≈ 0)</span>
                <span><i style="background:#165ccc"></i>Shared anchor / relayed step Pβc</span>
                <span><i style="background:#c6362c"></i>No-relay lag ghost</span>
              </div>
            </div>
            <div class="rl-side">
              <div class="rl-panel" id="rl-beat-copy">
                <h4>Beat 1 · Sparse gradients</h4>
                <p style="margin:0"></p>
              </div>
              <div class="rl-panel">
                <h4>Inspect one Gaussian’s vector bend</h4>
                <div class="rl-point-chips" id="rl-pt-chips">
                  <button type="button" aria-pressed="true" data-pick="interior">Silent interior point</button>
                  <button type="button" aria-pressed="false" data-pick="edge">High-gradient edge point</button>
                </div>
                <div id="rl-pt-stats" style="margin-top:10px;font-size:13.5px"></div>
                <svg id="rl-vec-svg" class="rl-svg" viewBox="0 0 320 158" style="margin-top:8px;background:#fff;border:1px solid #e2e8f0;border-radius:9px"></svg>
              </div>
            </div>
          </div>
        </div>

        <!-- MODULE 3: WHY ADAPTIVE (ALPHA, BETA)? OVER-COMPENSATION VS SMOOTH CONVERGENCE -->
        <div class="rl-card rl-full">
          <div class="rl-head">
            <h3>3. Why adaptive (α, β)? Preventing over-compensation and oscillation</h3>
            <span class="rl-tag">All 4,096 anchors · Panoptic Tennis (frame 18, K = 25)</span>
          </div>
          <p class="rl-sub">Adding individual and shared proposals with fixed scales (α = 1, β = 1) double-counts motion wherever the two proposals align, causing anchors to overshoot and drift. Solving the 2×2 quadratic per anchor damps overlap automatically while preserving cross-motion detail.</p>
          <div class="rl-beats" id="rl-ov-tabs" role="group" aria-label="Anchor overlap regime">
            <button type="button" aria-pressed="true">Aligned overlap · Fixed over-compensates (cos = 0.98)</button>
            <button type="button" aria-pressed="false">Cross-motion · Joint keeps both directions</button>
          </div>
          <div class="rl-split">
            <div>
              <div class="rl-canvas-wrap">
                <canvas id="rl-ov-cv" width="840" height="440" aria-label="25-step anchor trajectory comparing fixed weights and joint solver"></canvas>
              </div>
              <div class="rl-controls">
                <button type="button" class="rl-play" id="rl-ov-play" aria-label="Play or pause 25-step trajectory">Ⅱ</button>
                <input id="rl-ov-step" type="range" min="0" max="25" step="1" value="25" aria-label="Optimization step">
                <output id="rl-ov-out">Step 25 / 25</output>
              </div>
              <div class="rl-legend">
                <span><i style="background:#c6362c"></i>Fixed (α=1, β=1) — over-compensates</span>
                <span><i style="background:#165ccc"></i>GradRelay Joint (αₐ, βₐ) — damped &amp; accurate</span>
                <span><i style="background:#94a3b8"></i>No relay — lags behind</span>
                <span><i style="background:#0e8696"></i>High-budget target (★)</span>
              </div>
            </div>
            <div class="rl-side">
              <div class="rl-panel">
                <h4>Live per-step multipliers at this anchor</h4>
                <div class="rl-gauge">
                  <div class="rl-gauge-box"><small>Individual scale αₐ</small><strong id="rl-g-alpha" style="color:#d8560f">0.90</strong></div>
                  <div class="rl-gauge-box"><small>Shared scale βₐ</small><strong id="rl-g-beta" style="color:#165ccc">0.25</strong></div>
                </div>
                <svg id="rl-ov-err" class="rl-svg" viewBox="0 0 320 148" style="margin-top:10px;background:#fff;border:1px solid #e2e8f0;border-radius:9px"></svg>
              </div>
              <div class="rl-panel">
                <h4>All 4,096 anchors · Frame 18 summary</h4>
                <div class="rl-bar-row"><span>Path · Fixed</span><div class="rl-bar-track"><div class="rl-bar-fill" style="width:100%;background:#c6362c"></div></div><strong style="color:#c6362c">30.2 mm</strong></div>
                <div class="rl-bar-row"><span>Path · Joint</span><div class="rl-bar-track"><div class="rl-bar-fill" style="width:37.4%;background:#165ccc"></div></div><strong style="color:#165ccc">11.3 mm</strong></div>
                <div class="rl-bar-row"><span>Err · Fixed</span><div class="rl-bar-track"><div class="rl-bar-fill" style="width:100%;background:#c6362c"></div></div><strong style="color:#c6362c">8.36 mm</strong></div>
                <div class="rl-bar-row"><span>Err · Joint</span><div class="rl-bar-track"><div class="rl-bar-fill" style="width:45.9%;background:#165ccc"></div></div><strong style="color:#165ccc">3.83 mm</strong></div>
                <div style="font-size:12.5px;color:#64748b;margin-top:8px">
                  Full-image PSNR at frame 18: <b>Fixed 29.41 dB</b> (SSIM 0.912) vs. <b style="color:#165ccc">Joint 29.95 dB</b> (SSIM 0.928). Path travel cut by <b>62.6%</b>.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    initLorenz(data.sparsity);
    initRelayStage(data.patch);
    initOvershootStage(data.overshoot);
  }

  // ---------------- MODULE 1: LORENZ CURVE ----------------
  function initLorenz(sp) {
    const svg = document.getElementById('rl-lorenz');
    const slider = document.getElementById('rl-top-pct');
    const out = document.getElementById('rl-top-out');
    const xs = sp.tennis.curve_x;
    const tL2 = sp.tennis.curve_l2, tL1 = sp.tennis.curve_l1;
    const vL2 = sp.vrheadset.curve_l2;
    const L = 46, R = 482, T = 18, B = 186;
    const mx = x => L + (x / 100) * (R - L);
    const my = y => B - (y / 100) * (B - T);
    const poly = ys => xs.map((x, i) => `${mx(x).toFixed(1)},${my(ys[i]).toFixed(1)}`).join(' ');

    function draw() {
      const p = +slider.value;
      const idx = Math.round(p / 5);
      out.textContent = `Top ${p}%`;
      document.getElementById('rl-ten-l2').textContent = tL2[idx].toFixed(1) + '%';
      document.getElementById('rl-vr-l2').textContent = vL2[idx].toFixed(1) + '%';
      document.getElementById('rl-ten-l1').textContent = tL1[idx].toFixed(1) + '%';
      const px = mx(p);
      let h = '';
      for (const g of [0, 25, 50, 75, 100]) {
        const y = my(g);
        h += `<line x1="${L}" y1="${y}" x2="${R}" y2="${y}" stroke="#e2e8f0" stroke-width="1"/>`;
        if (g % 50 === 0) h += `<text x="${L - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="#64748b">${g}%</text>`;
      }
      for (const g of [0, 10, 25, 50, 100]) {
        const x = mx(g);
        h += `<line x1="${x}" y1="${T}" x2="${x}" y2="${B}" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="${g === 10 ? '3 3' : 'none'}"/>`;
        h += `<text x="${x}" y="${B + 16}" text-anchor="middle" font-size="11" fill="${g === p ? AMBER : '#64748b'}" font-weight="${g === p ? 700 : 400}">${g}%</text>`;
      }
      h += `<line x1="${L}" y1="${B}" x2="${R}" y2="${T}" stroke="#cbd5e1" stroke-width="1.3" stroke-dasharray="5 4"/>`;
      h += `<polygon points="${L},${B} ${poly(tL2)} ${R},${B}" fill="${AMBER}" opacity="0.08"/>`;
      h += `<polyline fill="none" stroke="${AMBER}" stroke-width="2.6" points="${poly(tL2)}"/>`;
      h += `<polyline fill="none" stroke="${COBALT}" stroke-width="2.2" stroke-dasharray="6 3" points="${poly(vL2)}"/>`;
      h += `<line x1="${px}" y1="${T}" x2="${px}" y2="${B}" stroke="#334155" stroke-width="1.2" stroke-dasharray="3 3"/>`;
      h += `<circle cx="${px}" cy="${my(tL2[idx])}" r="5.5" fill="${AMBER}" stroke="#fff" stroke-width="2"/>`;
      h += `<circle cx="${px}" cy="${my(vL2[idx])}" r="5" fill="${COBALT}" stroke="#fff" stroke-width="2"/>`;
      h += `<text x="${(L + R) / 2}" y="218" text-anchor="middle" font-size="11.5" fill="#475569">Top ranked moving Gaussians (%)</text>`;
      h += `<g font-size="11.5" font-weight="600"><line x1="255" y1="154" x2="277" y2="154" stroke="${AMBER}" stroke-width="2.6"/><text x="283" y="158" fill="${AMBER}">Tennis FG (52k pts)</text>`;
      h += `<line x1="255" y1="172" x2="277" y2="172" stroke="${COBALT}" stroke-width="2.2" stroke-dasharray="6 3"/><text x="283" y="176" fill="${COBALT}">VR Sleeve (31k pts)</text></g>`;
      svg.innerHTML = h;
    }
    slider.addEventListener('input', draw);
    draw();
  }

  // ---------------- MODULE 2: 4-BEAT INTERACTIVE RELAY STAGE ----------------
  function initRelayStage(patch) {
    const cv = document.getElementById('rl-patch-cv');
    const ctx = cv.getContext('2d');
    const beatBtns = [...document.querySelectorAll('#rl-beats button')];
    const stepSlider = document.getElementById('rl-patch-step');
    const stepOut = document.getElementById('rl-patch-out');
    const playBtn = document.getElementById('rl-patch-play');
    const resetBtn = document.getElementById('rl-patch-reset');
    const beatCopy = document.getElementById('rl-beat-copy');
    const chipBtns = [...document.querySelectorAll('#rl-pt-chips button')];
    const ptStats = document.getElementById('rl-pt-stats');
    const vecSvg = document.getElementById('rl-vec-svg');

    const M = patch.num_points;
    const steps = patch.steps; // [0,1,2,3,4,5,7,10,15,20,25]
    // Pick best representative silent interior point & high-gradient edge point
    let bestInt = 0, bestIntScore = -1e9;
    let bestEdge = 0, bestEdgeScore = -1e9;
    for (let i = 0; i < M; i++) {
      const g = patch.grad_rel[i];
      const gain = patch.err_norelay_end_mm[i] - patch.err_joint_end_mm[i];
      if (g < 0.20) {
        const sc = gain - 0.3 * patch.err_joint_end_mm[i];
        if (sc > bestIntScore) { bestIntScore = sc; bestInt = i; }
      }
      if (g > 0.65) {
        const indLast = patch.ind_cum[10][i];
        const shrLast = patch.shr_cum[10][i];
        const indMag = Math.hypot(...indLast), shrMag = Math.hypot(...shrLast);
        const sc = gain + 8 * indMag + 4 * g;
        if (sc > bestEdgeScore && shrMag > 0.01) { bestEdgeScore = sc; bestEdge = i; }
      }
    }

    let beat = 0; // 0..3
    let selected = bestInt;
    let playing = !reduceMotion;
    let sFloat = 0;
    let pulse = 0;
    let yaw = 0.42, pitch = 0.28;
    let drag = null;
    let visible = false;
    let projCache = [];

    const beatTexts = [
      ['Beat 1 · Sparse gradients (g)',
       'Only a small cluster of edge/fold Gaussians (amber) receive strong photometric gradients on this frame. Most interior Gaussians (cool slate) sit near zero gradient even though the whole surface moves together.'],
      ['Beat 2 · Before relay (pointwise NAdam lags)',
       'Without gradient sharing, edge Gaussians move partially while silent interior Gaussians stay stranded near their starting positions (mean interior error 21.5 mm; dashed red lines show residual lag to the reference surface).'],
      ['Beat 3 · Relay at the anchor (Pᵀg → α, β → Pβc)',
       'Amber pulses gather edge gradients into the central cobalt anchor (Pᵀg). The anchor forms its shared proposal, solves Eq. (6) jointly for (αₐ, βₐ), and broadcasts the scaled shared step (Pβc) back out to every linked Gaussian.'],
      ['Beat 4 · After relay & vector bend (93.8% pulled back)',
       'Relayed motion pulls silent interior Gaussians straight back onto the reference surface (21.5 → 7.3 mm). On edge points, adding individual αfᵢ to shared Pβc bends the trajectory onto the exact local fold!'],
    ];

    function setBeat(b) {
      beat = b;
      beatBtns.forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === b)));
      beatCopy.innerHTML = `<h4>${beatTexts[b][0]}</h4><p style="margin:0">${beatTexts[b][1]}</p>`;
      if (b === 0) { sFloat = 0; stepSlider.value = '0'; }
      else if (b === 1 || b === 3) { sFloat = 0.01; }
      updateVectorPanel();
    }

    function project(p) {
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      const x1 = p[0] * cy + p[2] * sy;
      const z1 = -p[0] * sy + p[2] * cy;
      const y2 = p[1] * cp - z1 * sp;
      const z2 = p[1] * sp + z1 * cp;
      const d = 4.6 + z2;
      const sc = 860 / d;
      return [cv.width * 0.48 + x1 * sc, cv.height * 0.50 - y2 * sc, z2, sc];
    }

    function interpTraj(traj, sf) {
      const i0 = Math.min(traj.length - 1, Math.floor(sf));
      const i1 = Math.min(traj.length - 1, i0 + 1);
      const t = sf - i0;
      const out = new Array(M);
      for (let i = 0; i < M; i++) {
        out[i] = [
          lerp(traj[i0][i][0], traj[i1][i][0], t),
          lerp(traj[i0][i][1], traj[i1][i][1], t),
          lerp(traj[i0][i][2], traj[i1][i][2], t),
        ];
      }
      return out;
    }

    function updateVectorPanel() {
      const i = selected;
      const isEdge = patch.grad_rel[i] >= 0.45;
      const gRel = patch.grad_rel[i];
      const eNr = patch.err_norelay_end_mm[i];
      const eJt = patch.err_joint_end_mm[i];
      const ind = patch.ind_cum[10][i];
      const shr = patch.shr_cum[10][i];
      const tot = [ind[0] + shr[0], ind[1] + shr[1], ind[2] + shr[2]];
      const rad = patch.patch_radius_mm;
      const mInd = Math.hypot(...ind) * rad;
      const mShr = Math.hypot(...shr) * rad;
      const mTot = Math.hypot(...tot) * rad;

      ptStats.innerHTML = `
        <div><b>Point #${i + 1}</b> · <span style="color:${isEdge ? AMBER : '#64748b'};font-weight:600">${isEdge ? 'High-gradient edge' : 'Silent interior'}</span> (rel. ‖g‖ = ${(gRel * 100).toFixed(0)}%)</div>
        <div style="margin-top:4px;color:#475569">End error: <b style="color:${RED}">${eNr.toFixed(1)} mm</b> (No relay) → <b style="color:${COBALT}">${eJt.toFixed(1)} mm</b> (GradRelay)</div>
        <div style="margin-top:2px;color:#475569">Shared <b style="color:${COBALT}">${mShr.toFixed(1)} mm</b> + Individual <b style="color:${AMBER}">${mInd.toFixed(1)} mm</b> → Net <b>${mTot.toFixed(1)} mm</b></div>
      `;

      // Auto-fit 2D vector addition diagram cleanly inside [24..296] x [32..126] (zero legend overlap!)
      const ptsV = [[0, 0], [shr[0], shr[1]], [tot[0], tot[1]], [ind[0], ind[1]]];
      let vx0 = 0, vx1 = 0, vy0 = 0, vy1 = 0;
      for (const [px, py] of ptsV) {
        if (px < vx0) vx0 = px; if (px > vx1) vx1 = px;
        if (py < vy0) vy0 = py; if (py > vy1) vy1 = py;
      }
      const spanX = Math.max(0.08, vx1 - vx0), spanY = Math.max(0.08, vy1 - vy0);
      const sc = Math.min(236 / spanX, 82 / spanY);
      const cxV = (vx0 + vx1) * 0.5, cyV = (vy0 + vy1) * 0.5;
      const mapX = x => 160 + (x - cxV) * sc;
      const mapY = y => 80 - (y - cyV) * sc;
      const ox = mapX(0), oy = mapY(0);
      const sx = mapX(shr[0]), sy = mapY(shr[1]);
      const tx = mapX(tot[0]), ty = mapY(tot[1]);
      const fx = mapX(ind[0]), fy = mapY(ind[1]);

      const svgArrow = (x0, y0, x1, y1, col, w, dash = '') => {
        const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy);
        if (L < 3) return '';
        const ux = dx / L, uy = dy / L, h = 7;
        const ax = x1 - ux * h - uy * 3.5, ay = y1 - uy * h + ux * 3.5;
        const bx = x1 - ux * h + uy * 3.5, by = y1 - uy * h - ux * 3.5;
        return `<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${(x1 - ux * 4).toFixed(1)}" y2="${(y1 - uy * 4).toFixed(1)}" stroke="${col}" stroke-width="${w}" ${dash} stroke-linecap="round"/><polygon points="${x1.toFixed(1)},${y1.toFixed(1)} ${ax.toFixed(1)},${ay.toFixed(1)} ${bx.toFixed(1)},${by.toFixed(1)}" fill="${col}"/>`;
      };

      vecSvg.innerHTML = `
        <text x="12" y="18" font-size="11" font-weight="650" fill="#162033">Cumulative 25-step vector bend (local x–y plane)</text>
        <line x1="18" y1="${oy}" x2="304" y2="${oy}" stroke="#e2e8f0" stroke-width="1"/>
        <line x1="${ox}" y1="28" x2="${ox}" y2="142" stroke="#e2e8f0" stroke-width="1"/>
        ${svgArrow(ox, oy, fx, fy, AMBER, 2, 'stroke-dasharray="4 3"')}
        ${svgArrow(ox, oy, sx, sy, COBALT, 2.8)}
        ${svgArrow(sx, sy, tx, ty, AMBER, 2.4)}
        ${svgArrow(ox, oy, tx, ty, INK, 2.2, 'stroke-dasharray="5 3"')}
        <circle cx="${ox}" cy="${oy}" r="4" fill="#fff" stroke="${INK}" stroke-width="1.8"/>
        <circle cx="${tx}" cy="${ty}" r="4.5" fill="${TEAL}" stroke="#fff" stroke-width="1.4"/>
        <text x="12" y="149" font-size="10.5" fill="${COBALT}" font-weight="600">■ Shared Pβc</text>
        <text x="98" y="149" font-size="10.5" fill="${AMBER}" font-weight="600">■ Individual αfᵢ</text>
        <text x="200" y="149" font-size="10.5" fill="${INK}" font-weight="600">┄ Combined net</text>
      `;
    }

    function drawPatch() {
      ctx.clearRect(0, 0, cv.width, cv.height);
      const sf = beat === 0 ? 0 : beat === 2 ? 4.5 : sFloat;
      const curIdx = Math.min(10, Math.round(sf));
      stepOut.textContent = beat === 0 ? 'Step 0 (initial gradients)' : `Step ${steps[curIdx]} / 25`;

      const posJ = interpTraj(patch.joint_traj, sf);
      const posN = interpTraj(patch.norelay_traj, sf);
      const curPos = beat === 1 ? posN : (beat === 3 ? posJ : patch.init_xyz);

      // Anchor position
      const a0 = patch.anchor_joint_traj[Math.min(10, Math.floor(sf))];
      const a1 = patch.anchor_joint_traj[Math.min(10, Math.ceil(sf))];
      const at = sf - Math.floor(sf);
      const anc = [lerp(a0[0], a1[0], at), lerp(a0[1], a1[1], at), lerp(a0[2], a1[2], at)];
      const [ax, ay, , asc] = project(anc);

      // Soft ground guide
      ctx.save();
      ctx.strokeStyle = '#e8eef7';
      ctx.lineWidth = 1;
      for (let g = -1.2; g <= 1.21; g += 0.4) {
        const p1 = project([g, -1.1, -0.7]), p2 = project([g, 1.1, -0.7]);
        ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.stroke();
      }
      ctx.restore();

      // Depth-sort Gaussians
      const items = [];
      for (let i = 0; i < M; i++) {
        const pr = project(curPos[i]);
        const prRef = project(patch.ref_xyz[i]);
        const prNr = project(posN[i]);
        items.push({ i, pr, prRef, prNr, g: patch.grad_rel[i] });
      }
      items.sort((a, b) => b.pr[2] - a.pr[2]);
      projCache = items;

      // Subtle anchor links
      ctx.save();
      for (const it of items) {
        ctx.strokeStyle = it.g > 0.5 ? 'rgba(216,86,15,0.22)' : 'rgba(22,92,204,0.12)';
        ctx.lineWidth = it.i === selected ? 1.8 : 0.9;
        ctx.beginPath();
        ctx.moveTo(it.pr[0], it.pr[1]);
        ctx.lineTo(ax, ay);
        ctx.stroke();
      }
      ctx.restore();

      // Beat 2 (No relay lag tethers) or Beat 4 (NoRelay ghost vs pulled-back GradRelay)
      for (const it of items) {
        const [x, y] = it.pr;
        const [rx, ry] = it.prRef;
        if (beat === 1) {
          // Red dashed lag tether from stranded NoRelay point -> true reference target
          ctx.save();
          ctx.strokeStyle = 'rgba(198,54,44,0.42)';
          ctx.lineWidth = it.i === selected ? 2.2 : 1.0;
          ctx.setLineDash([4, 3]);
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(rx, ry); ctx.stroke();
          ctx.restore();
          ctx.fillStyle = 'rgba(14,134,150,0.45)';
          ctx.beginPath(); ctx.arc(rx, ry, 2.8, 0, Math.PI * 2); ctx.fill();
        } else if (beat === 3) {
          // Faint NoRelay ghost + cobalt pull-back trail!
          const [nx, ny] = it.prNr;
          ctx.fillStyle = 'rgba(198,54,44,0.28)';
          ctx.beginPath(); ctx.arc(nx, ny, 3.0, 0, Math.PI * 2); ctx.fill();
          ctx.save();
          ctx.strokeStyle = it.i === selected ? COBALT : 'rgba(22,92,204,0.34)';
          ctx.lineWidth = it.i === selected ? 2.4 : 1.1;
          ctx.beginPath(); ctx.moveTo(nx, ny); ctx.lineTo(x, y); ctx.stroke();
          ctx.restore();
        }
      }

      // Draw Gaussians
      for (const it of items) {
        const [x, y, , sc] = it.pr;
        const isSel = it.i === selected;
        const rad = clamp((isSel ? 8.5 : (4.2 + 3.2 * it.g)) * (sc / 190), 3.6, 11.5);
        ctx.fillStyle = gradColor(it.g);
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = isSel ? INK : '#ffffff';
        ctx.lineWidth = isSel ? 2.6 : 1.1;
        ctx.stroke();
      }

      // Beat 3: Animated Relay Pulses (Amber gather -> Cobalt anchor -> Cobalt broadcast!)
      if (beat === 2) {
        const phase = pulse % 2.0; // 0..1 gather, 1..2 broadcast
        for (const it of items) {
          if (phase < 1.0 && it.g > 0.42) {
            const px = lerp(it.pr[0], ax, phase);
            const py = lerp(it.pr[1], ay, phase);
            ctx.fillStyle = AMBER;
            ctx.beginPath(); ctx.arc(px, py, 4.6, 0, Math.PI * 2); ctx.fill();
          } else if (phase >= 1.0 && it.g < 0.35) {
            const t2 = phase - 1.0;
            const px = lerp(ax, it.pr[0], t2);
            const py = lerp(ay, it.pr[1], t2);
            ctx.fillStyle = COBALT;
            ctx.beginPath(); ctx.arc(px, py, 4.2, 0, Math.PI * 2); ctx.fill();
          }
        }
        // Expanding halo around anchor during broadcast
        if (phase >= 0.85) {
          const rWave = 14 + (phase - 0.85) * 95;
          ctx.save();
          ctx.strokeStyle = `rgba(22,92,204,${Math.max(0, 0.55 - (phase - 0.85) * 0.48)})`;
          ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.arc(ax, ay, rWave, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
      }

      // Draw central Cobalt Anchor
      ctx.save();
      ctx.fillStyle = 'rgba(22,92,204,0.16)';
      ctx.beginPath(); ctx.arc(ax, ay, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = COBALT;
      ctx.beginPath(); ctx.arc(ax, ay, 10.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.fillStyle = COBALT;
      ctx.font = '700 13px "Segoe UI", Arial';
      ctx.fillText('Anchor #1788', ax + 15, ay - 8);
      if (beat >= 2) {
        ctx.fillStyle = '#475569';
        ctx.font = '600 12px Consolas, monospace';
        ctx.fillText(`α=${patch.anchor_alpha[curIdx].toFixed(2)}  β=${patch.anchor_beta[curIdx].toFixed(2)}`, ax + 15, ay + 9);
      }
      ctx.restore();

      // Highlight selected Gaussian's exact vector composition right on the 3D canvas in Beat 4!
      if (beat === 3) {
        const p0 = patch.init_xyz[selected];
        const sVec = patch.shr_cum[curIdx][selected];
        const iVec = patch.ind_cum[curIdx][selected];
        const pShr = [p0[0] + sVec[0], p0[1] + sVec[1], p0[2] + sVec[2]];
        const pNet = [pShr[0] + iVec[0], pShr[1] + iVec[1], pShr[2] + iVec[2]];
        const q0 = project(p0), qS = project(pShr), qN = project(pNet);
        arrow2d(ctx, q0[0], q0[1], qS[0], qS[1], COBALT, 3.0, 10, false);
        arrow2d(ctx, qS[0], qS[1], qN[0], qN[1], AMBER, 2.6, 9, false);
        arrow2d(ctx, q0[0], q0[1], qN[0], qN[1], INK, 2.0, 9, true);
      }

      // Top-left live overlay badge
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.strokeStyle = '#dbe4f0';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.roundRect(14, 14, 376, 52, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = '700 13.5px "Segoe UI", Arial';
      ctx.fillText(beatTexts[beat][0], 26, 34);
      ctx.fillStyle = '#475569';
      ctx.font = '500 12px "Segoe UI", Arial';
      const subLine = beat === 1 ? 'Interior mean lag: 21.5 mm (No relay)' :
                      beat === 3 ? 'Interior error cut: 21.5 → 7.3 mm (93.8% closer)' :
                      beat === 2 ? 'Gather Pᵀg (amber) → Broadcast Pβc (cobalt)' :
                      'Click any Gaussian to inspect its vectors';
      ctx.fillText(subLine, 26, 53);
      ctx.restore();
    }

    beatBtns.forEach((b, i) => b.addEventListener('click', () => setBeat(i)));
    chipBtns.forEach(b => b.addEventListener('click', () => {
      chipBtns.forEach(o => o.setAttribute('aria-pressed', String(o === b)));
      selected = b.dataset.pick === 'edge' ? bestEdge : bestInt;
      updateVectorPanel();
      drawPatch();
    }));
    stepSlider.addEventListener('input', () => {
      playing = false;
      playBtn.textContent = '▶';
      sFloat = +stepSlider.value;
      if (beat === 0) setBeat(3);
      drawPatch();
    });
    playBtn.addEventListener('click', () => {
      playing = !playing;
      playBtn.textContent = playing ? 'Ⅱ' : '▶';
    });
    resetBtn.addEventListener('click', () => { yaw = 0.42; pitch = 0.28; drawPatch(); });

    cv.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      const r = cv.getBoundingClientRect();
      const mx = (e.clientX - r.left) * cv.width / r.width;
      const my = (e.clientY - r.top) * cv.height / r.height;
      drag = { x: e.clientX, y: e.clientY, yaw, pitch, moved: false, mx, my };
      cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener('pointermove', e => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.hypot(dx, dy) > 4) drag.moved = true;
      yaw = drag.yaw + dx * 0.008;
      pitch = clamp(drag.pitch + dy * 0.006, -1.1, 1.1);
      drawPatch();
    });
    cv.addEventListener('pointerup', e => {
      if (drag && !drag.moved) {
        // Click select nearest Gaussian
        let best = selected, bestD = 26;
        for (const it of projCache) {
          const d = Math.hypot(it.pr[0] - drag.mx, it.pr[1] - drag.my);
          if (d < bestD) { bestD = d; best = it.i; }
        }
        selected = best;
        chipBtns.forEach(o => o.setAttribute('aria-pressed', 'false'));
        updateVectorPanel();
        drawPatch();
      }
      drag = null;
    });

    new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: 0.1 }).observe(cv);

    let lastTs = performance.now();
    function tick(ts) {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      if (visible && playing) {
        pulse += dt * 1.15;
        if (beat === 1 || beat === 3) {
          sFloat += dt * 2.4;
          if (sFloat > 11.4) sFloat = 0;
          stepSlider.value = String(Math.min(10, Math.round(sFloat)));
        } else if (beat === 0) {
          yaw += dt * 0.22;
        }
        drawPatch();
      }
      requestAnimationFrame(tick);
    }

    setBeat(3);
    sFloat = 10;
    stepSlider.value = '10';
    playBtn.textContent = playing ? 'Ⅱ' : '▶';
    drawPatch();
    requestAnimationFrame(tick);
  }

  // ---------------- MODULE 3: WHY ADAPTIVE (ALPHA, BETA)? ----------------
  function initOvershootStage(ov) {
    const cv = document.getElementById('rl-ov-cv');
    const ctx = cv.getContext('2d');
    const tabBtns = [...document.querySelectorAll('#rl-ov-tabs button')];
    const slider = document.getElementById('rl-ov-step');
    const out = document.getElementById('rl-ov-out');
    const playBtn = document.getElementById('rl-ov-play');
    const gAlpha = document.getElementById('rl-g-alpha');
    const gBeta = document.getElementById('rl-g-beta');
    const errSvg = document.getElementById('rl-ov-err');

    let regime = 0; // 0 = aligned overlap, 1 = cross-motion
    let stepF = 25;
    let playing = !reduceMotion;
    let visible = false;

    function curData() {
      return regime === 0 ? ov.aligned : ov.cross;
    }

    function draw() {
      const a = curData();
      const k = Math.min(25, Math.max(0, Math.round(stepF)));
      out.textContent = `Step ${k} / 25`;
      slider.value = String(k);
      const al = k === 0 ? 1.0 : a.alpha[k - 1];
      const be = k === 0 ? 1.0 : a.beta[k - 1];
      gAlpha.textContent = al.toFixed(2);
      gBeta.textContent = be.toFixed(2);

      // Map 2D coordinates cleanly to canvas
      const scMm = a.scale_mm || a.true_disp_mm;
      const ptsAll = [...a.fixed_2d, ...a.joint_2d, ...a.norelay_2d, a.target_2d, [0, 0]];
      let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity;
      for (const [x, y] of ptsAll) {
        if (x < xMin) xMin = x; if (x > xMax) xMax = x;
        if (y < yMin) yMin = y; if (y > yMax) yMax = y;
      }
      const padX = Math.max(0.25, (xMax - xMin) * 0.18);
      const padY = Math.max(0.25, (yMax - yMin) * 0.24);
      xMin -= padX; xMax += padX; yMin -= padY; yMax += padY;
      const L = 58, R = cv.width - 34, T = 44, B = cv.height - 42;
      const mx = x => L + ((x - xMin) / (xMax - xMin)) * (R - L);
      const my = y => B - ((y - yMin) / (yMax - yMin)) * (B - T);

      ctx.clearRect(0, 0, cv.width, cv.height);
      // Subtle grid
      ctx.strokeStyle = '#e7edf6'; ctx.lineWidth = 1;
      for (let i = 0; i <= 5; i++) {
        const gx = L + i * (R - L) / 5, gy = T + i * (B - T) / 5;
        ctx.beginPath(); ctx.moveTo(gx, T); ctx.lineTo(gx, B); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(L, gy); ctx.lineTo(R, gy); ctx.stroke();
      }
      // Target acceptance ring
      const tx = mx(a.target_2d[0]), ty = my(a.target_2d[1]);
      ctx.save();
      ctx.fillStyle = 'rgba(14,134,150,0.09)';
      ctx.strokeStyle = 'rgba(14,134,150,0.38)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.arc(tx, ty, 32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();

      function trace(arr, col, lw, dash) {
        ctx.save();
        ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        if (dash) ctx.setLineDash([6, 4]);
        ctx.beginPath();
        for (let i = 0; i <= k; i++) {
          const px = mx(arr[i][0]), py = my(arr[i][1]);
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.setLineDash([]);
        // Dots along path
        for (let i = 0; i <= k; i++) {
          const px = mx(arr[i][0]), py = my(arr[i][1]);
          ctx.fillStyle = i === k ? col : '#fff';
          ctx.strokeStyle = col; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(px, py, i === k ? 6.2 : 2.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      }

      trace(a.norelay_2d, SLATE, 2.0, false);
      trace(a.fixed_2d, RED, 2.7, true);
      trace(a.joint_2d, COBALT, 3.2, false);

      // Start & Target markers
      const sx = mx(0), sy = my(0);
      ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(sx, sy, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK; ctx.font = '700 12.5px "Segoe UI", Arial';
      ctx.fillText('Start (k=0)', sx - 24, sy + 20);

      // Target star
      ctx.fillStyle = TEAL; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(tx, ty, 7.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = TEAL; ctx.font = '700 13px "Segoe UI", Arial';
      ctx.fillText('Target ★', tx + 11, ty - 8);

      // Header annotation
      ctx.fillStyle = INK; ctx.font = '700 14px "Segoe UI", Arial';
      ctx.fillText(
        regime === 0
          ? `Real Anchor #${a.anchor_id} (aligned overlap · cos(f, c) = 0.98): Fixed drifts ${a.err_fixed_mm.toFixed(1)} mm vs Joint ${a.err_joint_mm.toFixed(1)} mm`
          : `Real Anchor #${a.anchor_id} (cross-motion · cos ≈ 0): Joint cuts error to ${a.err_joint_mm.toFixed(1)} mm (Fixed ${a.err_fixed_mm.toFixed(1)} · NoRelay ${a.err_norelay_mm.toFixed(1)} mm)`,
        L, 25
      );
      ctx.fillStyle = '#64748b'; ctx.font = '500 12px "Segoe UI", Arial';
      ctx.fillText(`2D trajectory projected on principal motion plane (1 unit = ${scMm.toFixed(1)} mm)`, L, cv.height - 14);

      // Error vs Step mini SVG
      const errFx = a.fixed_2d.map(p => Math.hypot(p[0] - a.target_2d[0], p[1] - a.target_2d[1]) * scMm);
      const errJt = a.joint_2d.map(p => Math.hypot(p[0] - a.target_2d[0], p[1] - a.target_2d[1]) * scMm);
      const eMax = Math.max(10, ...errFx, ...errJt) * 1.1;
      const eL = 38, eR = 306, eT = 22, eB = 124;
      const ex = i => eL + (i / 25) * (eR - eL);
      const ey = v => eB - (v / eMax) * (eB - eT);
      const pFx = errFx.map((v, i) => `${ex(i).toFixed(1)},${ey(v).toFixed(1)}`).join(' ');
      const pJt = errJt.map((v, i) => `${ex(i).toFixed(1)},${ey(v).toFixed(1)}`).join(' ');
      errSvg.innerHTML = `
        <text x="10" y="14" font-size="10.5" font-weight="650" fill="#162033">Distance to target across 25 steps (mm)</text>
        <line x1="${eL}" y1="${eB}" x2="${eR}" y2="${eB}" stroke="#cbd5e1"/>
        <line x1="${eL}" y1="${eT}" x2="${eL}" y2="${eB}" stroke="#cbd5e1"/>
        <text x="${eL - 5}" y="${eT + 6}" text-anchor="end" font-size="10" fill="#64748b">${Math.round(eMax)}</text>
        <text x="${eL - 5}" y="${eB + 3}" text-anchor="end" font-size="10" fill="#64748b">0</text>
        <polyline fill="none" stroke="${RED}" stroke-width="2" stroke-dasharray="5 3" points="${pFx}"/>
        <polyline fill="none" stroke="${COBALT}" stroke-width="2.4" points="${pJt}"/>
        <line x1="${ex(k)}" y1="${eT}" x2="${ex(k)}" y2="${eB}" stroke="#475569" stroke-width="1" stroke-dasharray="2 2"/>
        <circle cx="${ex(k)}" cy="${ey(errFx[k])}" r="4" fill="${RED}" stroke="#fff" stroke-width="1.4"/>
        <circle cx="${ex(k)}" cy="${ey(errJt[k])}" r="4.2" fill="${COBALT}" stroke="#fff" stroke-width="1.4"/>
        <text x="${(eL + eR) / 2}" y="142" text-anchor="middle" font-size="10.5" fill="#64748b">Step k (Fixed ${errFx[k].toFixed(1)} mm · Joint ${errJt[k].toFixed(1)} mm)</text>
      `;
    }

    tabBtns.forEach((b, i) => b.addEventListener('click', () => {
      regime = i;
      tabBtns.forEach((o, j) => o.setAttribute('aria-pressed', String(j === i)));
      stepF = 0;
      draw();
    }));
    slider.addEventListener('input', () => {
      playing = false; playBtn.textContent = '▶';
      stepF = +slider.value; draw();
    });
    playBtn.addEventListener('click', () => {
      playing = !playing; playBtn.textContent = playing ? 'Ⅱ' : '▶';
    });

    new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: 0.1 }).observe(cv);

    let last = performance.now();
    function loop(ts) {
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      if (visible && playing) {
        stepF += dt * 5.2;
        if (stepF > 31) stepF = 0;
        draw();
      }
      requestAnimationFrame(loop);
    }
    playBtn.textContent = playing ? 'Ⅱ' : '▶';
    draw();
    requestAnimationFrame(loop);
  }

  fetch('media/relay-evidence.json?v=gradrelay2')
    .then(r => { if (!r.ok) throw Error(r.status); return r.json(); })
    .then(buildUI)
    .catch(err => {
      console.error('Relay lab load failed:', err);
      root.innerHTML = '<p style="color:#64748b">Interactive relay evidence failed to load. Please refresh.</p>';
    });
})();
