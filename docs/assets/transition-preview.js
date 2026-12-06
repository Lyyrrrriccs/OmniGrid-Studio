(function initOmniTransitionPreview() {
  let modalEl = null;
  let animId = 0;
  let endTimer = null;
  let switchTimer = null;
  let activePack = null;
  const akaliSkateImg = new Image();
  akaliSkateImg.src = './assets/akali-ignition-art.png';
  const kindredWolfImg = new Image();
  kindredWolfImg.src = './assets/kindred-pandemonium-wolf.png';
  const sennaUltImg = new Image();
  sennaUltImg.src = './assets/senna-winterblessed-splash.jpg';

  function ensureModal() {
    if (modalEl) return modalEl;
    const style = document.createElement('style');
    style.textContent = `
      .otp-backdrop { position:fixed; inset:0; z-index:9999; background:rgba(2,6,23,0.86); backdrop-filter:blur(8px); display:none; align-items:center; justify-content:center; padding:16px; }
      .otp-backdrop.open { display:flex; }
      .otp-box { width:min(960px, 96vw); background:#0b1224; border:1.5px solid rgba(148,163,184,0.3); border-radius:16px; overflow:hidden; box-shadow:0 24px 64px rgba(0,0,0,0.75); }
      .otp-head { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:12px 16px; border-bottom:1px solid rgba(148,163,184,0.18); background:rgba(15,23,42,0.9); }
      .otp-title { font-size:14px; font-weight:800; color:#f8fafc; display:flex; align-items:center; gap:8px; }
      .otp-actions { display:flex; align-items:center; gap:8px; }
      .otp-btn { padding:6px 12px; border-radius:8px; font-size:12px; font-weight:700; border:1px solid rgba(148,163,184,0.3); background:#1e293b; color:#f8fafc; cursor:pointer; }
      .otp-btn:hover { background:#334155; }
      .otp-btn-primary { background:#7c3aed; border-color:#a855f7; }
      .otp-btn-primary:hover { background:#6d28d9; }
      .otp-stage { position:relative; width:100%; aspect-ratio:16/9; overflow:hidden; background:#020617; }
      .otp-scene { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:8px; transition:opacity 0.25s; }
      .otp-scene-a { background:radial-gradient(circle at 25% 25%, rgba(56,189,248,0.22), transparent 55%), linear-gradient(135deg, #0b1428, #050a16); }
      .otp-scene-b { background:radial-gradient(circle at 75% 30%, rgba(168,85,247,0.26), transparent 55%), linear-gradient(135deg, #120922, #070b18); }
      .otp-scene-pill { font-size:11px; font-weight:800; letter-spacing:0.14em; text-transform:uppercase; padding:5px 12px; border-radius:999px; border:1px solid rgba(255,255,255,0.2); background:rgba(2,6,23,0.65); color:#e2e8f0; }
      .otp-scene-label { font-size:22px; font-weight:900; color:#f8fafc; opacity:0.85; }
      .otp-curtain { position:absolute; top:0; bottom:0; width:56%; background:linear-gradient(135deg, var(--tbg-a, #061022), var(--tbg-b, #020814)); border:3px solid var(--t1, #c8aa6e); box-shadow:0 0 42px var(--t1, #c8aa6e); z-index:2; }
      .otp-left { left:-62%; transform:skewX(-12deg); }
      .otp-right { right:-62%; transform:skewX(-12deg); }
      @keyframes otpLeftSweep { 0% { left:-62%; } 42%, 58% { left:-4%; } 100% { left:-62%; } }
      @keyframes otpRightSweep { 0% { right:-62%; } 42%, 58% { right:-4%; } 100% { right:-62%; } }
      @keyframes otpRingBlast { 0%, 34% { opacity:0; transform:translate(-50%,-50%) scale(0.2); } 44% { opacity:0.95; } 78%, 100% { opacity:0; transform:translate(-50%,-50%) scale(2.8); } }
      @keyframes otpEmblemPop { 0%, 26% { opacity:0; transform:translate(-50%,-50%) scale(0.55) rotate(-14deg); } 44%, 58% { opacity:1; transform:translate(-50%,-50%) scale(1) rotate(0deg); } 82%, 100% { opacity:0; transform:translate(-50%,-50%) scale(1.25) rotate(8deg); } }
      .otp-stage.playing .otp-left { animation:otpLeftSweep 1.75s cubic-bezier(0.76,0,0.24,1) forwards; }
      .otp-stage.playing .otp-right { animation:otpRightSweep 1.75s cubic-bezier(0.76,0,0.24,1) forwards; }
      .otp-ring { position:absolute; top:50%; left:50%; width:220px; height:220px; border-radius:50%; border:4px solid var(--t1, #c8aa6e); box-shadow:0 0 36px var(--t1, #c8aa6e), inset 0 0 28px var(--t2, #0ac8b9); opacity:0; z-index:3; pointer-events:none; }
      .otp-stage.playing .otp-ring { animation:otpRingBlast 1.75s ease-out forwards; }
      .otp-emblem { position:absolute; top:50%; left:50%; width:96px; height:96px; border-radius:50%; background:radial-gradient(circle, var(--t2, #0ac8b9) 0%, var(--tbg-b, #020814) 72%); border:3px solid var(--t1, #c8aa6e); box-shadow:0 0 38px var(--t1, #c8aa6e), inset 0 0 20px var(--t2, #0ac8b9); display:flex; align-items:center; justify-content:center; font-size:44px; opacity:0; z-index:5; pointer-events:none; }
      .otp-stage.playing .otp-emblem { animation:otpEmblemPop 1.75s cubic-bezier(0.22,1,0.36,1) forwards; }
      .otp-canvas { position:absolute; inset:0; width:100%; height:100%; z-index:4; pointer-events:none; }
      .otp-stage.canvas-only .otp-curtain,
      .otp-stage.canvas-only .otp-ring,
      .otp-stage.canvas-only .otp-emblem { display:none !important; }
      .otp-stage.canvas-only .otp-canvas { z-index:7; }
    `;
    document.head.appendChild(style);

    modalEl = document.createElement('div');
    modalEl.className = 'otp-backdrop';
    modalEl.innerHTML = `
      <div class="otp-box">
        <div class="otp-head">
          <div class="otp-title"><span id="otpIcon">✨</span><span id="otpName">Transition Preview</span></div>
          <div class="otp-actions">
            <button type="button" class="otp-btn otp-btn-primary" id="otpReplay">🔁 Replay</button>
            <button type="button" class="otp-btn" id="otpClose">✕ Close</button>
          </div>
        </div>
        <div class="otp-stage" id="otpStage">
          <div class="otp-scene otp-scene-a" id="otpSceneA">
            <span class="otp-scene-pill">OBS Scene A</span>
            <div class="otp-scene-label">🖼️ LoL Client / Lobby</div>
          </div>
          <div class="otp-scene otp-scene-b" id="otpSceneB" style="opacity:0;">
            <span class="otp-scene-pill">OBS Scene B</span>
            <div class="otp-scene-label">⚔️ In-Game Live</div>
          </div>
          <div class="otp-curtain otp-left"></div>
          <div class="otp-curtain otp-right"></div>
          <div class="otp-ring"></div>
          <canvas class="otp-canvas" id="otpCanvas"></canvas>
          <video id="otpVideo" muted playsinline style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:none;z-index:6;pointer-events:none;"></video>
          <div class="otp-emblem" id="otpEmblem">⚡</div>
        </div>
      </div>
    `;
    document.body.appendChild(modalEl);

    modalEl.addEventListener('click', (e) => {
      if (e.target === modalEl) closeModal();
    });
    modalEl.querySelector('#otpClose').addEventListener('click', closeModal);
    modalEl.querySelector('#otpReplay').addEventListener('click', () => {
      if (activePack) runAnimation(activePack);
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modalEl.classList.contains('open')) closeModal();
    });
    return modalEl;
  }

  function stopAnim() {
    if (animId) cancelAnimationFrame(animId);
    animId = 0;
    if (endTimer) clearTimeout(endTimer);
    if (switchTimer) clearTimeout(switchTimer);
    const vid = modalEl?.querySelector('#otpVideo');
    if (vid) {
      vid.pause();
      vid.removeAttribute('src');
      vid.style.display = 'none';
    }
  }

  function closeModal() {
    stopAnim();
    if (modalEl) modalEl.classList.remove('open');
  }

  function drawCoffinShape(ctx, cx, cy, w, h) {
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.28, cy - h * 0.5);
    ctx.lineTo(cx + w * 0.28, cy - h * 0.5);
    ctx.lineTo(cx + w * 0.5, cy - h * 0.18);
    ctx.lineTo(cx + w * 0.34, cy + h * 0.5);
    ctx.lineTo(cx - w * 0.34, cy + h * 0.5);
    ctx.lineTo(cx - w * 0.5, cy - h * 0.18);
    ctx.closePath();
  }

  function runAnimation(pack) {
    stopAnim();
    const m = ensureModal();
    const stage = m.querySelector('#otpStage');
    const canvas = m.querySelector('#otpCanvas');
    const ctx = canvas.getContext('2d');
    const sceneA = m.querySelector('#otpSceneA');
    const sceneB = m.querySelector('#otpSceneB');
    const emblem = m.querySelector('#otpEmblem');

    const c = pack.colors || {};
    const c1 = c.primary || '#c8aa6e';
    const c2 = c.secondary || '#0ac8b9';
    stage.style.setProperty('--t1', c1);
    stage.style.setProperty('--t2', c2);
    stage.style.setProperty('--tbg-a', c.bgStart || '#061022');
    stage.style.setProperty('--tbg-b', c.bgEnd || '#020814');
    emblem.textContent = pack.icon || '⚡';

    const showBNext = sceneA.style.opacity !== '0';
    sceneA.style.opacity = showBNext ? '1' : '0';
    sceneB.style.opacity = showBNext ? '0' : '1';
    switchTimer = setTimeout(() => {
      sceneA.style.opacity = showBNext ? '0' : '1';
      sceneB.style.opacity = showBNext ? '1' : '0';
    }, String(pack.effect || '') === 'winterblessed-senna' ? 1280 : 820);

    canvas.width = 1280;
    canvas.height = 720;
    const W = canvas.width;
    const H = canvas.height;
    const cx = W * 0.5;
    const cy = H * 0.5;
    const fx = String(pack.effect || '');
    const start = performance.now();

    stage.classList.remove('playing');
    stage.classList.remove('canvas-only');
    if (fx === 'winterblessed-senna' || fx === 'pandemonium-kindred' || fx === 'pool-party-gangplank' || fx === 'coven-mel') stage.classList.add('canvas-only');
    void stage.offsetWidth;
    stage.classList.add('playing');

    const vid = m.querySelector('#otpVideo');
    const videoClips = {
      'kda-firestarter': 'akali-firestarter-transition.mp4',
      'ahri-firestarter': 'ahri-firestarter-transition.mp4',
      'eve-firestarter': 'evelynn-firestarter-transition.mp4',
      'unbound-thresh': 'thresh-unbound-transition.mp4',
      'revenant-reign': 'viego-revenant-reign-transition.mp4',
      'dj-sona': 'dj-sona-transition.mp4',
      'final-boss': 'veigar-final-boss-transition.mp4',
      'creator-viktor': 'viktor-creator-transition.mp4',
      'withered-rose-zeri': 'zeri-withered-rose-transition.mp4',
      'forecast-janna': 'janna-forecast-transition.mp4',
      'arcade-hecarim': 'hecarim-arcade-transition.mp4',
      'space-groove-gwen': 'gwen-space-groove-transition.mp4',
      'arcane-fractured': 'jinx-arcane-fractured-transition.mp4',
      'true-damage-ekko': 'ekko-true-damage-transition.mp4',
      'bewitching-mf': 'missfortune-bewitching-transition.mp4',
      'arcana-duo': 'xayah-rakan-arcana-transition.mp4',
      'arcanist-zoe': 'zoe-arcanist-transition.mp4',
      'rain-shepherd-milio': 'milio-rain-shepherd-transition.mp4',
      'inkshadow': 'masteryi-inkshadow-transition.mp4'
    };
    if (videoClips[fx] && vid) {
      vid.src = './assets/' + videoClips[fx] + '?t=' + Date.now();
      vid.muted = true;
      vid.load();
      vid.currentTime = 0;
      vid.style.display = 'block';
      vid.onended = () => { vid.style.display = 'none'; };
      vid.play().catch(() => { vid.style.display = 'none'; });
      endTimer = setTimeout(() => {
        stage.classList.remove('playing');
        stopAnim();
      }, 2350);
      return;
    }

    let items = [];
    let wbChargeStreaks = [];
    let wbPrisms = [];
    if (fx === 'winterblessed-senna') {
      const cols = ['#2dd4bf', '#38bdf8', '#c084fc', '#fde68a', '#ffffff'];
      wbChargeStreaks = Array.from({ length: 30 }, (_, i) => ({
        angle: (i / 30) * Math.PI * 2 + (Math.random() - 0.5) * 0.2,
        dist: 90 + Math.random() * 210,
        len: 28 + Math.random() * 62,
        col: cols[i % cols.length],
        speed: 0.7 + Math.random() * 0.7
      }));
      items = Array.from({ length: 78 }, (_, i) => {
        const isStar = i % 3 === 0;
        return {
          isStar,
          delay: 380 + Math.random() * 520,
          x: -60 + Math.random() * (W * 0.32),
          y: H * 0.5 + (Math.random() - 0.5) * H * 0.86,
          vx: 10 + Math.random() * 20,
          vy: (Math.random() - 0.5) * 4.5,
          size: isStar ? 6 + Math.random() * 14 : 8 + Math.random() * 15,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.14,
          col: cols[i % cols.length],
          twinkle: Math.random() * Math.PI * 2
        };
      });
      wbPrisms = Array.from({ length: 24 }, (_, i) => ({
        x: (i / 24) * W + (Math.random() - 0.5) * 70,
        side: i % 2 === 0 ? -1 : 1,
        offset: 50 + Math.random() * (H * 0.34),
        w: 16 + Math.random() * 32,
        h: 34 + Math.random() * 64,
        col: cols[i % 4],
        delay: 420 + (i / 24) * 340
      }));
    } else if (fx === 'pandemonium-kindred') {
      const cols = ['#ff1e6b', '#a855f7', '#e2e8f0', '#38bdf8'];
      items = Array.from({ length: 68 }, (_, i) => ({
        x: -60 + Math.random() * (W * 0.4),
        y: H * (0.15 + Math.random() * 0.7),
        vx: 10 + Math.random() * 18,
        vy: (Math.random() - 0.5) * 6,
        r: 2 + Math.random() * 5,
        col: cols[i % cols.length],
        delay: 260 + Math.random() * 500
      }));
    } else if (fx === 'pool-party-gangplank') {
      const cols = ['#06b6d4', '#22d3ee', '#facc15', '#f97316', '#ffffff'];
      items = Array.from({ length: 68 }, (_, i) => ({
        x: Math.random() * W,
        y: H + Math.random() * 200,
        r: 5 + Math.random() * 16,
        vy: 8 + Math.random() * 12,
        vx: (Math.random() - 0.5) * 3,
        col: cols[i % cols.length]
      }));
    } else if (fx === 'coven-mel') {
      const cols = ['#d4af37', '#c026d3', '#f43f5e', '#fde68a'];
      items = Array.from({ length: 64 }, (_, i) => ({
        angle: (i / 64) * Math.PI * 2,
        radius: 30 + Math.random() * 100,
        speed: 7 + Math.random() * 13,
        size: 3 + Math.random() * 8,
        col: cols[i % cols.length],
        delay: 260 + Math.random() * 440
      }));
    } else if (fx === 'crime-city') {
      const cols = ['#facc15', '#ef4444', '#38bdf8', '#e11d48', '#a855f7'];
      const suits = ['♠', '♥', '♦', '♣'];
      items = Array.from({ length: 40 }, (_, i) => {
        const left = i % 2 === 0;
        const sp = 18 + Math.random() * 18;
        const a = (Math.random() - 0.5) * 0.7;
        return {
          x: left ? -120 - Math.random() * 340 : W + 120 + Math.random() * 340,
          y: H * (0.15 + Math.random() * 0.7),
          vx: (left ? 1 : -1) * Math.cos(a) * sp,
          vy: Math.sin(a) * sp * 0.75 - 1.5,
          rot: Math.random() * Math.PI * 2,
          vrot: (left ? 1 : -1) * (0.14 + Math.random() * 0.16),
          w: 44 + Math.random() * 30,
          col: cols[i % cols.length],
          suit: suits[i % 4]
        };
      });
    } else if (fx === 'prestige-rose') {
      const cols = ['#f5d061', '#e11d48', '#f8fafc', '#fbbf24'];
      for (let wave = 0; wave < 3; wave++) {
        for (let i = 0; i < 24; i++) {
          items.push({
            isDagger: true,
            delay: 140 + wave * 240,
            angle: (i / 24) * Math.PI * 2 + wave * 0.42,
            spin: (wave % 2 === 0 ? 1 : -1) * 0.045,
            radius: 18,
            speed: 17 + (i % 4) * 4 + wave * 2,
            size: 32 + (i % 3) * 10,
            col: i % 2 === 0 ? '#f5d061' : '#f8fafc',
            trailCol: i % 2 === 0 ? '#e11d48' : '#f5d061'
          });
        }
      }
      for (let p = 0; p < 48; p++) {
        items.push({
          isDagger: false,
          delay: 80 + Math.random() * 640,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() > 0.5 ? 1 : -1) * 0.03,
          radius: 20 + Math.random() * 90,
          speed: 6 + Math.random() * 10,
          size: 8 + Math.random() * 10,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.16,
          col: cols[p % cols.length]
        });
      }
    } else if (fx === 'arcane-fractured') {
      const cols = ['#ff2e97', '#00f0ff', '#ffe14d', '#f8fafc'];
      items = Array.from({ length: 54 }, (_, i) => ({
        delay: 180 + Math.random() * 240,
        angle: (i / 54) * Math.PI * 2 + (Math.random() - 0.5) * 0.25,
        radius: 10 + Math.random() * 45,
        speed: 12 + Math.random() * 20,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.26,
        size: 16 + Math.random() * 30,
        col: cols[i % cols.length]
      }));
    } else if (fx === 'kda-firestarter') {
      const cols = ['#ff3b5c', '#ff7a00', '#00f5ff', '#fde047'];
      items = Array.from({ length: 64 }, (_, i) => ({
        x: -160,
        y: H * 0.68,
        vx: -(5 + Math.random() * 12),
        vy: -(2 + Math.random() * 8),
        r: 2 + Math.random() * 5,
        col: cols[i % cols.length],
        life: 0,
        maxLife: 300 + Math.random() * 440
      }));
    } else if (fx === 'eve-firestarter') {
      const cols = ['#ff1e6b', '#ff7a00', '#a855f7', '#fde047'];
      items = Array.from({ length: 58 }, (_, i) => ({
        x: cx + (Math.random() - 0.5) * 300,
        y: cy + (Math.random() - 0.5) * 240,
        vx: (Math.random() - 0.5) * 3.5,
        vy: -(3 + Math.random() * 8),
        r: 2 + Math.random() * 5,
        col: cols[i % cols.length]
      }));
    } else {
      items = Array.from({ length: 60 }, () => ({
        x: Math.random() * W,
        y: H + Math.random() * 180,
        r: 3 + Math.random() * 10,
        vy: 3 + Math.random() * 7,
        vx: (Math.random() - 0.5) * 1.8,
        col: Math.random() > 0.45 ? c1 : c2,
        alpha: 0.35 + Math.random() * 0.55
      }));
    }

    const akaliTrail = [];
    const akaliStars = Array.from({ length: 30 }, (_, i) => ({
      angle: (i / 30) * Math.PI * 2 + (Math.random() - 0.5) * 0.25,
      speed: 10 + Math.random() * 18,
      radius: 12 + Math.random() * 60,
      size: 12 + Math.random() * 28,
      rot: Math.random() * Math.PI,
      vrot: (Math.random() - 0.5) * 0.08,
      col: i % 3 === 0 ? '#fde047' : (i % 3 === 1 ? '#ff2e97' : '#ff5a1f'),
      delay: 520 + Math.random() * 380
    }));

    function drawPolarisStar(x, y, r, rot, col, alpha) {
      if (alpha <= 0.01 || r <= 0.5) return;
      ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.rotate(rot);
      ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = Math.min(20, r * 1.15);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4; const rad = i % 2 === 0 ? r : r * 0.22;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath(); ctx.fill();
      ctx.rotate(Math.PI / 4); ctx.globalAlpha = alpha * 0.72;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4; const rad = i % 2 === 0 ? r * 0.62 : r * 0.14;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.globalAlpha = Math.min(1, alpha * 1.1);
      ctx.beginPath(); ctx.arc(0, 0, r * 0.17, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    function drawSnowflakeCrystal(x, y, r, rot, col, alpha) {
      if (alpha <= 0.01 || r <= 1) return;
      ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.rotate(rot);
      ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = Math.min(14, r * 0.9);
      ctx.lineWidth = Math.max(1.1, r * 0.11); ctx.lineCap = 'round';
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3; const ca = Math.cos(a); const sa = Math.sin(a);
        ctx.moveTo(0, 0); ctx.lineTo(ca * r, sa * r);
        const b1 = r * 0.56; const bl = r * 0.34;
        ctx.moveTo(ca * b1, sa * b1); ctx.lineTo(ca * b1 + Math.cos(a + 0.65) * bl, sa * b1 + Math.sin(a + 0.65) * bl);
        ctx.moveTo(ca * b1, sa * b1); ctx.lineTo(ca * b1 + Math.cos(a - 0.65) * bl, sa * b1 + Math.sin(a - 0.65) * bl);
      }
      ctx.stroke(); ctx.restore();
    }

    function drawWinterblessedRoseSeal(sx, sy, r, rot, chargeP, alpha) {
      if (alpha <= 0.01 || r <= 2) return;
      const petalCols = ['rgba(45,212,191,0.45)', 'rgba(56,189,248,0.48)', 'rgba(192,132,252,0.45)', 'rgba(245,158,11,0.42)'];
      ctx.save(); ctx.globalAlpha = alpha; ctx.translate(sx, sy); ctx.rotate(rot);
      ctx.strokeStyle = '#fde68a'; ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 18; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 8; i++) {
        ctx.save(); ctx.rotate((i * Math.PI) / 4);
        ctx.fillStyle = petalCols[i % petalCols.length]; ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(r * 0.22, 0); ctx.lineTo(r * 0.56, -r * 0.14); ctx.lineTo(r * 0.94, 0); ctx.lineTo(r * 0.56, r * 0.14); ctx.closePath();
        ctx.fill(); ctx.stroke(); ctx.restore();
      }
      ctx.rotate(-rot * 2.2); ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 1.8; ctx.setLineDash([10, 7]);
      ctx.beginPath(); ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      ctx.restore();
      drawPolarisStar(sx, sy, r * (0.42 + chargeP * 0.28), rot * 0.5, '#fef08a', alpha);
    }

    function drawAnimatedWinterblessedSenna(sx, sy, scale, elapsed, aimAngle, chargeP, firePulse, alpha) {
      if (alpha <= 0.01) return;
      ctx.save(); ctx.globalAlpha = alpha; ctx.translate(sx, sy); ctx.scale(scale, scale);
      const t = elapsed * (0.016 + chargeP * 0.012 + firePulse * 0.022);
      // Cloak
      ctx.save();
      const cloakG = ctx.createLinearGradient(-220, -140, 40, 260);
      cloakG.addColorStop(0, '#0f172a'); cloakG.addColorStop(0.45, '#3b0764'); cloakG.addColorStop(0.85, '#1e1b4b'); cloakG.addColorStop(1, '#0c4a6e');
      ctx.fillStyle = cloakG; ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-26, -155);
      ctx.bezierCurveTo(-140 - firePulse * 55, -135 + Math.sin(t) * 18, -235 - firePulse * 75, -20 + Math.cos(t * 1.1) * 26, -275 - firePulse * 85, 195 + Math.sin(t * 1.3) * 24);
      ctx.quadraticCurveTo(-155 - firePulse * 40, 245 + Math.cos(t * 0.9) * 16, -42, 225); ctx.lineTo(18, -125); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      // Legs
      ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#d4af37'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-36, 48); ctx.lineTo(-96, 245); ctx.lineTo(-48, 250); ctx.lineTo(-4, 58); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath(); ctx.moveTo(4, 52); ctx.lineTo(54, 248); ctx.lineTo(104, 244); ctx.lineTo(42, 42); ctx.closePath(); ctx.fill(); ctx.stroke();
      // Torso
      ctx.save(); ctx.rotate(-0.08 - firePulse * 0.14);
      const tunicG = ctx.createLinearGradient(-45, -145, 55, 70);
      tunicG.addColorStop(0, '#1e1b4b'); tunicG.addColorStop(0.45, '#701a75'); tunicG.addColorStop(1, '#0f172a');
      ctx.fillStyle = tunicG; ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-42, -132); ctx.lineTo(44, -126); ctx.lineTo(34, 48); ctx.lineTo(-34, 52); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.ellipse(2, -132, 54, 22, -0.08, 0, Math.PI * 2); ctx.fill();
      drawPolarisStar(36, -124, 18 + chargeP * 6, elapsed * 0.002, '#fde68a', 0.95);
      // 6 animated braids
      for (let b = 0; b < 6; b++) {
        const bY = -182 + b * 10, bLen = 140 + (b % 3) * 42 + firePulse * 35;
        ctx.strokeStyle = b % 2 === 0 ? '#1e293b' : '#312e81'; ctx.lineWidth = 11 - b * 0.6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-14, bY);
        for (let seg = 1; seg <= 6; seg++) {
          const frac = seg / 6;
          ctx.lineTo(-14 - frac * bLen, bY + frac * (32 + b * 8) + Math.sin(frac * 4.5 - t * 1.15 + b * 0.9) * (14 + firePulse * 14) * frac);
        }
        ctx.stroke();
      }
      // Head & glowing eye
      ctx.save(); ctx.translate(8, -186);
      ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-6, -12, 38, Math.PI * 0.85, Math.PI * 2.05); ctx.stroke();
      const skinG = ctx.createLinearGradient(-18, -28, 32, 22);
      skinG.addColorStop(0, '#3b2016'); skinG.addColorStop(0.6, '#5c3324'); skinG.addColorStop(1, '#7dd3fc');
      ctx.fillStyle = skinG; ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(-4, -8, 28, Math.PI * 0.72, Math.PI * 1.92); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.ellipse(16, -4, 6.5, 3.2, -0.08, 0, Math.PI * 2); ctx.fill();
      drawPolarisStar(17, -4, 12 + chargeP * 10 + firePulse * 8, elapsed * 0.004, '#38bdf8', 0.95);
      ctx.restore();
      // Articulated Relic Cannon
      ctx.save(); ctx.translate(14, -92); ctx.rotate(aimAngle);
      const gunG = ctx.createLinearGradient(-130, -48, 220, 48);
      gunG.addColorStop(0, '#0f172a'); gunG.addColorStop(0.5, '#1e293b'); gunG.addColorStop(1, '#0c4a6e');
      ctx.fillStyle = gunG; ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(-145, -24); ctx.lineTo(195, -42); ctx.lineTo(248, -56); ctx.lineTo(212, -16); ctx.lineTo(212, 16); ctx.lineTo(248, 56); ctx.lineTo(195, 42); ctx.lineTo(-145, 24); ctx.lineTo(-165, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      const chanG = ctx.createLinearGradient(-110, 0, 210, 0);
      chanG.addColorStop(0, '#c084fc'); chanG.addColorStop(0.45, '#38bdf8'); chanG.addColorStop(0.85, '#fde68a'); chanG.addColorStop(1, '#ffffff');
      ctx.fillStyle = chanG; ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 20;
      ctx.beginPath(); ctx.roundRect(-115, -11, 310, 22, 10); ctx.fill(); ctx.shadowBlur = 0;
      const crysPulse = 1 + chargeP * 0.55 + firePulse * 0.9;
      ctx.save(); ctx.translate(226, 0); ctx.scale(crysPulse, crysPulse); ctx.fillStyle = firePulse > 0.1 ? '#ffffff' : '#38bdf8'; ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 24;
      ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(12, 0); ctx.lineTo(0, 24); ctx.lineTo(-12, 0); ctx.closePath(); ctx.fill(); ctx.restore();
      ctx.restore(); ctx.restore(); ctx.restore();
    }

    function drawFourPointStar(x, y, r, rot, col, alpha) {
      ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.rotate(rot);
      ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 18;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? r : r * 0.22;
        const a = (i * Math.PI) / 4;
        if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath(); ctx.fill(); ctx.restore();
    }

    function frame(now) {
      const elapsed = Math.max(0, now - start);
      ctx.clearRect(0, 0, W, H);

      if (fx === 'crime-city') {
        for (const it of items) {
          it.x += it.vx; it.y += it.vy; it.rot += it.vrot;
          const h = it.w * 1.44;
          ctx.save();
          ctx.translate(it.x, it.y); ctx.rotate(it.rot);
          ctx.shadowBlur = 22; ctx.shadowColor = it.col;
          ctx.fillStyle = 'rgba(11,6,16,0.94)'; ctx.strokeStyle = it.col; ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.roundRect(-it.w / 2, -h / 2, it.w, h, 6); ctx.fill(); ctx.stroke();
          ctx.fillStyle = it.col; ctx.font = '900 ' + Math.round(it.w * 0.52) + 'px sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(it.suit, 0, 2);
          ctx.restore();
        }
      } else if (fx === 'prestige-rose') {
        const vFade = elapsed < 220 ? elapsed / 220 : elapsed > 1280 ? Math.max(0, 1 - (elapsed - 1280) / 520) : 1;
        if (vFade > 0.01) {
          const spin = elapsed * 0.013;
          const rings = [
            { r: 110 + elapsed * 0.16, dir: 1, col: '#f5d061', w: 4, arcs: 4 },
            { r: 190 + elapsed * 0.24, dir: -1, col: '#e11d48', w: 5, arcs: 5 },
            { r: 280 + elapsed * 0.3, dir: 1, col: '#f8fafc', w: 3, arcs: 3 }
          ];
          for (const rg of rings) {
            for (let a = 0; a < rg.arcs; a++) {
              const sA = spin * rg.dir + (a * Math.PI * 2) / rg.arcs;
              ctx.save(); ctx.globalAlpha = vFade * 0.82; ctx.strokeStyle = rg.col; ctx.shadowColor = rg.col; ctx.shadowBlur = 20; ctx.lineWidth = rg.w; ctx.lineCap = 'round';
              ctx.beginPath(); ctx.arc(cx, cy, rg.r, sA, sA + 0.88); ctx.stroke(); ctx.restore();
            }
          }
        }
        for (const it of items) {
          if (elapsed < it.delay) continue;
          it.radius += it.speed; it.angle += it.spin;
          const x = cx + Math.cos(it.angle) * it.radius;
          const y = cy + Math.sin(it.angle) * it.radius;
          const fade = Math.max(0, 1 - Math.max(0, elapsed - 1320) / 480);
          if (fade <= 0.01) continue;
          ctx.save(); ctx.globalAlpha = 0.92 * fade;
          if (it.isDagger) {
            const pR = Math.max(0, it.radius - it.speed * 3);
            ctx.strokeStyle = it.trailCol; ctx.shadowColor = it.trailCol; ctx.shadowBlur = 14; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(cx + Math.cos(it.angle - it.spin * 3) * pR, cy + Math.sin(it.angle - it.spin * 3) * pR); ctx.lineTo(x, y); ctx.stroke();
            ctx.translate(x, y); ctx.rotate(it.angle + Math.atan2(it.spin * it.radius, it.speed));
            const s = it.size; ctx.fillStyle = it.col; ctx.shadowColor = it.col; ctx.shadowBlur = 18;
            ctx.beginPath(); ctx.moveTo(s, 0); ctx.lineTo(-s * 0.3, -s * 0.17); ctx.lineTo(-s * 0.58, 0); ctx.lineTo(-s * 0.3, s * 0.17); ctx.closePath(); ctx.fill();
          } else {
            it.rot += it.vrot; ctx.translate(x, y); ctx.rotate(it.rot); ctx.fillStyle = it.col; ctx.shadowColor = it.col; ctx.shadowBlur = 12;
            ctx.beginPath(); ctx.ellipse(0, 0, it.size * 1.35, it.size * 0.65, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }
      } else if (fx === 'dj-sona') {
        const env = elapsed < 240 ? elapsed / 240 : elapsed > 1320 ? Math.max(0, 1 - (elapsed - 1320) / 500) : 1;
        const cols = ['#00e5ff', '#ff2a6d', '#c084fc'];
        const bars = 32; const bw = W / bars;
        for (let i = 0; i < bars; i++) {
          const wave = Math.abs(Math.sin(elapsed * 0.012 + i * 0.42)) * 0.65 + Math.abs(Math.cos(elapsed * 0.008 - i * 0.25)) * 0.35;
          const barH = (H * 0.14 + wave * H * 0.34) * env;
          const col = cols[(i + Math.floor(elapsed / 260)) % 3];
          ctx.save(); ctx.globalAlpha = 0.85 * env; ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 18;
          ctx.fillRect(i * bw + 3, H - barH, Math.max(5, bw - 6), barH);
          ctx.fillRect(i * bw + 3, 0, Math.max(5, bw - 6), barH * 0.72);
          ctx.restore();
        }
        for (let r = 0; r < 4; r++) {
          const t = elapsed - r * 220; if (t < 0) continue;
          ctx.save(); ctx.globalAlpha = Math.max(0, 1 - t / 1150) * env; ctx.strokeStyle = cols[r % 3]; ctx.shadowColor = cols[r % 3]; ctx.shadowBlur = 22; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.arc(cx, cy, 30 + t * 0.65, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        }
      } else if (fx === 'arcane-fractured') {
        const cEnv = elapsed < 160 ? elapsed / 160 : elapsed > 960 ? Math.max(0, 1 - (elapsed - 960) / 420) : 1;
        const cCols = ['#ff2e97', '#00f0ff', '#ffe14d'];
        const maxLen = Math.min(W, H) * 0.9 * Math.min(1, elapsed / 320);
        for (let i = 0; i < 10; i++) {
          const bA = (i / 10) * Math.PI * 2 + 0.18;
          ctx.save(); ctx.globalAlpha = cEnv * 0.88; ctx.strokeStyle = cCols[i % 3]; ctx.shadowColor = cCols[i % 3]; ctx.shadowBlur = 18; ctx.lineWidth = i % 2 === 0 ? 3.5 : 2;
          ctx.beginPath(); ctx.moveTo(cx, cy);
          for (let seg = 1; seg <= 4; seg++) {
            const r = (maxLen * seg) / 4; const j = (seg % 2 === 0 ? 0.09 : -0.09) * (i % 2 === 0 ? 1 : -1);
            ctx.lineTo(cx + Math.cos(bA + j) * r, cy + Math.sin(bA + j) * r);
          }
          ctx.stroke(); ctx.restore();
        }
        for (const s of items) {
          if (elapsed < s.delay) continue;
          s.radius += s.speed; s.rot += s.vrot;
          const fade = Math.max(0, 1 - Math.max(0, elapsed - 1280) / 500);
          if (fade <= 0.01) continue;
          ctx.save(); ctx.globalAlpha = 0.9 * fade; ctx.translate(cx + Math.cos(s.angle) * s.radius, cy + Math.sin(s.angle) * s.radius); ctx.rotate(s.rot);
          ctx.fillStyle = 'rgba(14,6,26,0.88)'; ctx.strokeStyle = s.col; ctx.shadowColor = s.col; ctx.shadowBlur = 18; ctx.lineWidth = 2.2;
          const sz = s.size; ctx.beginPath(); ctx.moveTo(0, -sz); ctx.lineTo(sz * 0.76, sz * 0.18); ctx.lineTo(-sz * 0.58, sz * 0.82); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
        }
      } else if (fx === 'kda-firestarter') {
        const prog = Math.min(1, elapsed / 1780);
        const env = elapsed < 140 ? elapsed / 140 : elapsed > 1420 ? Math.max(0, 1 - (elapsed - 1420) / 400) : 1;
        const vpY = H * 0.54;
        const bgG = ctx.createRadialGradient(cx, vpY, 20, cx, vpY, W * 0.7);
        bgG.addColorStop(0, 'rgba(255,30,86,' + (0.28 * env).toFixed(3) + ')');
        bgG.addColorStop(0.5, 'rgba(28,6,20,' + (0.72 * env).toFixed(3) + ')');
        bgG.addColorStop(1, 'rgba(6,2,10,' + (0.88 * env).toFixed(3) + ')');
        ctx.fillStyle = bgG; ctx.fillRect(0, 0, W, H);
        for (let a = 0; a < 7; a++) {
          const z = ((elapsed * 0.0014 + a / 7) % 1);
          ctx.save(); ctx.globalAlpha = Math.sin(z * Math.PI) * 0.85 * env;
          ctx.strokeStyle = a % 2 === 0 ? '#ff1e56' : '#ff2e97'; ctx.shadowColor = '#ff1e56'; ctx.shadowBlur = 22; ctx.lineWidth = 2 + z * 6;
          ctx.beginPath(); ctx.arc(cx, vpY + 40, 60 + Math.pow(z, 2.2) * (W * 0.85), Math.PI * 1.04, Math.PI * 1.96); ctx.stroke(); ctx.restore();
        }
        for (let l = 0; l < 12; l++) {
          const lA = (l / 12) * Math.PI * 2 + 0.12; const lP = ((elapsed * 0.0032 + l * 0.17) % 1);
          const r1 = 55 + lP * (W * 0.45); const r2 = r1 + 95 + lP * 150;
          ctx.save(); ctx.globalAlpha = (1 - lP) * 0.72 * env; ctx.strokeStyle = l % 2 === 0 ? '#ff2a55' : '#ff7a00'; ctx.shadowColor = '#ff2a55'; ctx.shadowBlur = 14; ctx.lineWidth = 2 + lP * 3;
          ctx.beginPath(); ctx.moveTo(cx + Math.cos(lA) * r1, vpY + Math.sin(lA) * r1 * 0.65); ctx.lineTo(cx + Math.cos(lA) * r2, vpY + Math.sin(lA) * r2 * 0.65); ctx.stroke(); ctx.restore();
        }
        const carveX = cx + Math.sin(prog * Math.PI * 1.45 - 0.5) * (W * 0.24) + (prog - 0.5) * (W * 0.18);
        const zoomP = Math.sin(Math.min(1, prog * 1.15) * Math.PI);
        const depthSc = 0.52 + zoomP * 0.72;
        const skateY = H * 0.76 - Math.abs(Math.sin(elapsed * 0.017)) * 16 * depthSc + (zoomP - 0.5) * 28;
        const carveTilt = Math.cos(prog * Math.PI * 1.45 - 0.5) * 0.22 + Math.sin(elapsed * 0.015) * 0.08;
        akaliTrail.push({ x: carveX, y: skateY + 24 * depthSc });
        if (akaliTrail.length > 24) akaliTrail.shift();
        for (let i = 1; i < akaliTrail.length; i++) {
          const r = i / akaliTrail.length;
          ctx.save(); ctx.globalAlpha = r * 0.85 * env; ctx.strokeStyle = i % 2 === 0 ? '#ff2e97' : '#d946ef'; ctx.shadowColor = '#ff2e97'; ctx.shadowBlur = 22;
          ctx.lineWidth = (6 + r * 20) * depthSc; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(akaliTrail[i - 1].x, akaliTrail[i - 1].y); ctx.lineTo(akaliTrail[i].x, akaliTrail[i].y); ctx.stroke(); ctx.restore();
        }
        for (const sp of items) {
          if (sp.life <= 0 && Math.random() < 0.34) {
            sp.x = carveX + (Math.random() - 0.5) * 75 * depthSc; sp.y = skateY + 24 * depthSc;
            sp.vx = (Math.random() - 0.5) * 20 - carveTilt * 28; sp.vy = -(3 + Math.random() * 10); sp.life = sp.maxLife;
          }
          if (sp.life > 0) {
            sp.x += sp.vx; sp.y += sp.vy; sp.vy += 0.3; sp.life -= 16;
            ctx.save(); ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife) * env; ctx.fillStyle = sp.col; ctx.shadowColor = sp.col; ctx.shadowBlur = 12;
            ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
          }
        }
        ctx.save(); ctx.globalAlpha = env; ctx.translate(carveX, skateY); ctx.scale(depthSc, depthSc); ctx.rotate(carveTilt);
        const dW = 190;
        ctx.fillStyle = '#0c0714'; ctx.strokeStyle = '#ff1e56'; ctx.shadowColor = '#ff2e97'; ctx.shadowBlur = 24; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(-dW / 2, 10, dW, 18, 9); ctx.fill(); ctx.stroke();
        const wSpin = elapsed * 0.032;
        for (const wx of [-56, 56]) {
          ctx.save(); ctx.translate(wx, 34); ctx.rotate(wSpin);
          ctx.fillStyle = '#120518'; ctx.strokeStyle = '#ff2e97'; ctx.shadowColor = '#ff2e97'; ctx.shadowBlur = 16; ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
        }
        ctx.save(); ctx.translate(Math.sin(elapsed * 0.022) * 10, 12); ctx.scale(1, 1 + Math.sin(elapsed * 0.032) * 0.05);
        ctx.shadowColor = '#ff2e97'; ctx.shadowBlur = 28;
        if (akaliSkateImg.complete && akaliSkateImg.naturalWidth > 0) {
          const drawH = 300; const drawW = drawH * (akaliSkateImg.naturalWidth / akaliSkateImg.naturalHeight);
          ctx.drawImage(akaliSkateImg, -drawW / 2, -drawH + 14, drawW, drawH);
        }
        ctx.restore(); ctx.restore();
        for (const st of akaliStars) {
          if (elapsed < st.delay) continue;
          st.radius += st.speed; st.rot += st.vrot;
          const sFade = Math.max(0, 1 - Math.max(0, elapsed - 1340) / 440) * env;
          if (sFade > 0.02) drawFourPointStar(cx + Math.cos(st.angle) * st.radius, vpY + Math.sin(st.angle) * st.radius * 0.72, st.size, st.rot, st.col, sFade);
        }
      } else if (fx === 'eve-firestarter') {
        const env = elapsed < 200 ? elapsed / 200 : elapsed > 1340 ? Math.max(0, 1 - (elapsed - 1340) / 480) : 1;
        const openP = Math.max(0, Math.min(1, (elapsed - 260) / 480));
        const riseP = Math.max(0, Math.min(1, (elapsed - 460) / 620));
        const cw = 300; const ch = 520;
        ctx.save(); ctx.globalAlpha = env;
        drawCoffinShape(ctx, cx, cy, cw, ch);
        const iG = ctx.createLinearGradient(cx, cy - ch * 0.5, cx, cy + ch * 0.5);
        iG.addColorStop(0, openP > 0.1 ? 'rgba(255,30,107,0.78)' : 'rgba(18,5,16,0.96)');
        iG.addColorStop(0.5, openP > 0.1 ? 'rgba(255,122,0,0.58)' : 'rgba(10,4,14,0.98)');
        iG.addColorStop(1, 'rgba(12,3,14,0.98)');
        ctx.fillStyle = iG; ctx.fill(); ctx.strokeStyle = '#ff1e6b'; ctx.shadowColor = '#ff1e6b'; ctx.shadowBlur = 24; ctx.lineWidth = 3.5; ctx.stroke(); ctx.restore();
        if (riseP > 0.02) {
          ctx.save(); ctx.globalAlpha = Math.min(1, riseP * 1.4) * env;
          ctx.translate(cx, cy - 12 + (1 - riseP) * 120); ctx.scale(0.65 + riseP * 0.22, 0.65 + riseP * 0.22);
          for (const side of [-1, 1]) {
            ctx.strokeStyle = '#ff1e6b'; ctx.shadowColor = '#ff1e6b'; ctx.shadowBlur = 22; ctx.lineWidth = 7; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(side * 20, 60); ctx.bezierCurveTo(side * (100 + riseP * 100), 15, side * (140 + riseP * 130), -110, side * (200 + riseP * 90), -180); ctx.stroke();
          }
          ctx.fillStyle = 'rgba(12,3,14,0.94)'; ctx.strokeStyle = '#ff7a00'; ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.arc(0, -115, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(-42, -74); ctx.quadraticCurveTo(0, -90, 42, -74); ctx.lineTo(54, 110); ctx.lineTo(-54, 110); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.ellipse(-11, -116, 7, 2.8, 0.18, 0, Math.PI * 2); ctx.ellipse(11, -116, 7, 2.8, -0.18, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        ctx.save(); ctx.globalAlpha = env * Math.max(0.12, 1 - openP * 0.85);
        ctx.translate(cx + openP * cw * 0.92, cy - openP * 32); ctx.rotate(openP * 0.18);
        drawCoffinShape(ctx, 0, 0, cw, ch); ctx.fillStyle = 'rgba(14,5,18,0.94)'; ctx.fill(); ctx.strokeStyle = '#a855f7'; ctx.shadowColor = '#a855f7'; ctx.shadowBlur = 20; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
        for (const e of items) {
          if (elapsed > 240) { e.x += e.vx; e.y += e.vy; }
          ctx.save(); ctx.globalAlpha = 0.85 * env; ctx.fillStyle = e.col; ctx.shadowColor = e.col; ctx.shadowBlur = 12;
          ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        }
      } else if (fx === 'winterblessed-senna') {
        const introP = Math.max(0, Math.min(1, elapsed / 320));
        const aimP = Math.max(0, Math.min(1, (elapsed - 160) / 560));
        const chargeP = Math.max(0, Math.min(1, (elapsed - 280) / 680));
        const fireP = Math.max(0, Math.min(1, (elapsed - 960) / 340));
        const outroP = elapsed > 1760 ? Math.max(0, Math.min(1, (elapsed - 1760) / 820)) : 0;
        const sceneAlpha = elapsed < 260 ? introP : (1 - outroP);
        let recoilX = 0, barrelKick = 0, firePulse = 0, shakeX = 0, shakeY = 0;
        if (elapsed >= 960) {
          const fAge = Math.min(1, (elapsed - 960) / 760); const decay = Math.pow(1 - fAge, 2.0);
          firePulse = decay; recoilX = -40 * Math.sin(Math.min(1, fAge * 4.2) * Math.PI * 0.5) * decay;
          barrelKick = -0.11 * Math.sin(Math.min(1, fAge * 4.8) * Math.PI * 0.5) * decay;
          shakeX = Math.sin(elapsed * 0.18) * 10 * decay; shakeY = Math.cos(elapsed * 0.24) * 7 * decay;
        }
        const stepSlide = 1 - Math.pow(1 - Math.min(1, elapsed / 380), 3);
        const sennaX = -110 + stepSlide * (W * 0.24 + 110) + recoilX - outroP * 100;
        const sennaY = H * 0.62;
        const sennaScale = Math.min(W / 1920, H / 1080) * 1.18;
        const aimAngle = (1 - (1 - Math.pow(1 - aimP, 3))) * 0.34 + barrelKick + outroP * 0.18;
        const muzzleX = sennaX + (14 + Math.cos(aimAngle) * 238) * sennaScale;
        const muzzleY = sennaY + (-92 + Math.sin(aimAngle) * 238) * sennaScale;
        ctx.save(); ctx.translate(shakeX, shakeY);
        if (sceneAlpha > 0.005) {
          ctx.save(); ctx.globalAlpha = sceneAlpha;
          const skyG = ctx.createLinearGradient(0, 0, 0, H);
          skyG.addColorStop(0, '#030816'); skyG.addColorStop(0.45, '#0b1936'); skyG.addColorStop(0.82, '#1a1138'); skyG.addColorStop(1, '#061124');
          ctx.fillStyle = skyG; ctx.fillRect(-20, -20, W + 40, H + 40);
          const parX = -elapsed * 0.02 + recoilX * 0.25;
          ctx.fillStyle = 'rgba(7,13,28,0.88)'; ctx.strokeStyle = 'rgba(253,230,138,0.28)'; ctx.lineWidth = 1.6;
          for (let col = 0; col < 5; col++) {
            const ax = col * (W * 0.28) + (parX % (W * 0.28));
            ctx.fillRect(ax - 16, 0, 32, H * 0.82);
            ctx.beginPath(); ctx.arc(ax + W * 0.14, H * 0.28, W * 0.12, Math.PI, 0); ctx.stroke();
          }
          ctx.fillStyle = '#071326'; ctx.fillRect(-20, H * 0.82, W + 40, H * 0.22);
          ctx.strokeStyle = 'rgba(56,189,248,0.45)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-20, H * 0.82); ctx.lineTo(W + 20, H * 0.82); ctx.stroke();
          ctx.restore();
        }
        drawAnimatedWinterblessedSenna(sennaX, sennaY, sennaScale, elapsed, aimAngle, chargeP, firePulse, sceneAlpha);
        const sealScale = elapsed < 960 ? (0.25 + chargeP * 0.95) : (1.2 + Math.min(0.35, (elapsed - 960) / 600));
        drawWinterblessedRoseSeal(muzzleX, muzzleY, 74 * sealScale, elapsed * 0.004, chargeP, sceneAlpha * 0.95);
        if (elapsed >= 960) {
          const beamFront = muzzleX + Math.pow(fireP, 0.68) * (W - muzzleX + 220);
          const beamEnv = elapsed < 1760 ? 1 : Math.max(0, 1 - (elapsed - 1760) / 800);
          const beamSqueeze = elapsed > 1780 ? Math.max(0.06, 1 - (elapsed - 1780) / 760) : 1;
          const outerH = (H * 0.38 + Math.sin(elapsed * 0.032) * 14) * beamSqueeze;
          const haloG = ctx.createLinearGradient(0, muzzleY - outerH, 0, muzzleY + outerH);
          haloG.addColorStop(0, 'rgba(45,212,191,0)'); haloG.addColorStop(0.2, 'rgba(56,189,248,' + (0.62 * beamEnv).toFixed(3) + ')');
          haloG.addColorStop(0.42, 'rgba(253,230,138,' + (0.9 * beamEnv).toFixed(3) + ')'); haloG.addColorStop(0.5, 'rgba(255,255,255,' + beamEnv.toFixed(3) + ')');
          haloG.addColorStop(0.58, 'rgba(253,230,138,' + (0.9 * beamEnv).toFixed(3) + ')'); haloG.addColorStop(0.8, 'rgba(192,132,252,' + (0.62 * beamEnv).toFixed(3) + ')'); haloG.addColorStop(1, 'rgba(192,132,252,0)');
          ctx.fillStyle = haloG; ctx.fillRect(muzzleX - 16, muzzleY - outerH, beamFront - muzzleX + 36, outerH * 2);
          const coreH = (38 + Math.sin(elapsed * 0.048) * 7) * beamSqueeze;
          const coreG = ctx.createLinearGradient(0, muzzleY - coreH, 0, muzzleY + coreH);
          coreG.addColorStop(0, 'rgba(254,240,138,0)'); coreG.addColorStop(0.28, 'rgba(254,240,138,' + (0.95 * beamEnv).toFixed(3) + ')');
          coreG.addColorStop(0.5, 'rgba(255,255,255,' + beamEnv.toFixed(3) + ')'); coreG.addColorStop(0.72, 'rgba(254,240,138,' + (0.95 * beamEnv).toFixed(3) + ')'); coreG.addColorStop(1, 'rgba(254,240,138,0)');
          ctx.fillStyle = coreG; ctx.fillRect(muzzleX - 8, muzzleY - coreH, beamFront - muzzleX + 24, coreH * 2);
          for (let hIdx = 0; hIdx < 2; hIdx++) {
            const phase = hIdx * Math.PI;
            ctx.save(); ctx.globalAlpha = 0.92 * beamEnv; ctx.strokeStyle = hIdx === 0 ? '#2dd4bf' : '#fde68a'; ctx.shadowColor = hIdx === 0 ? '#38bdf8' : '#f59e0b'; ctx.shadowBlur = 18; ctx.lineWidth = (4.5 + (1 - hIdx) * 1.2) * beamSqueeze;
            ctx.beginPath();
            for (let x = muzzleX; x <= Math.min(W + 30, beamFront); x += 18) {
              const y = muzzleY + Math.sin(x * 0.014 - elapsed * 0.025 + phase) * (64 * beamSqueeze);
              if (x === muzzleX) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            }
            ctx.stroke(); ctx.restore();
          }
          if (elapsed < 1320) {
            const mfP = Math.sin(((elapsed - 960) / 360) * Math.PI);
            drawPolarisStar(muzzleX, muzzleY, 165 * mfP, elapsed * 0.012, '#ffffff', mfP);
          }
        }
        for (const p of items) {
          const isBlast = elapsed >= 960;
          p.x += isBlast ? p.vx * (elapsed > 1760 ? 0.34 : 1) : 2.2;
          p.y += isBlast ? (p.vy + (elapsed > 1760 ? 0.9 : 0)) : 1.5;
          p.rot += p.vrot;
          if (p.x > W + 60 && elapsed < 1680) { p.x = isBlast ? muzzleX - 20 : -30; p.y = Math.random() * H; }
          if (p.y > H + 50 && !isBlast) p.y = -30;
          const pAlpha = sceneAlpha * 0.92; if (pAlpha <= 0.02) continue;
          if (p.isStar) drawPolarisStar(p.x, p.y, p.size, p.rot, p.col, pAlpha);
          else drawSnowflakeCrystal(p.x, p.y, p.size, p.rot, p.col, pAlpha);
        }
        if (elapsed >= 1060 && elapsed <= 1520) {
          const flashP = Math.sin(((elapsed - 1060) / 460) * Math.PI);
          if (flashP > 0.01) {
            const fG = ctx.createRadialGradient(W * 0.52, muzzleY, 20, W * 0.52, muzzleY, W * 0.85);
            fG.addColorStop(0, 'rgba(255,255,255,' + (0.94 * flashP).toFixed(3) + ')'); fG.addColorStop(0.45, 'rgba(253,230,138,' + (0.58 * flashP).toFixed(3) + ')');
            fG.addColorStop(0.78, 'rgba(56,189,248,' + (0.34 * flashP).toFixed(3) + ')'); fG.addColorStop(1, 'rgba(45,212,191,0)');
            ctx.fillStyle = fG; ctx.fillRect(-20, -20, W + 40, H + 40);
          }
        }
        ctx.restore();
      } else if (fx === 'pandemonium-kindred') {
        let veil = elapsed < 340 ? (elapsed / 340) * 0.52 : elapsed < 740 ? 0.52 + ((elapsed - 340) / 400) * 0.48 : elapsed < 1040 ? 1 : Math.max(0, 1 - (elapsed - 1040) / 860);
        if (veil > 0.005) {
          const bgG = ctx.createRadialGradient(cx, cy, 30, cx, cy, W * 0.72);
          bgG.addColorStop(0, 'rgba(34,8,42,' + veil.toFixed(3) + ')'); bgG.addColorStop(0.55, 'rgba(14,6,26,' + veil.toFixed(3) + ')'); bgG.addColorStop(1, 'rgba(6,3,14,' + veil.toFixed(3) + ')');
          ctx.fillStyle = bgG; ctx.fillRect(0, 0, W, H);
        }
        const env = elapsed < 220 ? elapsed / 220 : elapsed > 1280 ? Math.max(0, 1 - (elapsed - 1280) / 820) : 1;
        const ringP = Math.max(0, Math.min(1, elapsed / 720));
        ctx.save(); ctx.globalAlpha = env * 0.88; ctx.strokeStyle = '#e2e8f0'; ctx.shadowColor = '#a855f7'; ctx.shadowBlur = 22; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(cx, cy, 56 + ringP * (H * 0.42), 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#ff1e6b'; ctx.lineWidth = 2.2; ctx.setLineDash([16, 11]);
        ctx.beginPath(); ctx.arc(cx, cy, 40 + ringP * (H * 0.34), elapsed * 0.003, elapsed * 0.003 + Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
        const lungeP = Math.max(0, Math.min(1, (elapsed - 180) / 1180));
        const wx = -180 + Math.pow(lungeP, 0.85) * (W + 380);
        const wy = cy + Math.sin(lungeP * Math.PI * 2.1) * (H * 0.12);
        akaliTrail.push({ x: wx - 60, y: wy }); if (akaliTrail.length > 22) akaliTrail.shift();
        for (let i = 1; i < akaliTrail.length; i++) {
          const r = i / akaliTrail.length; ctx.save(); ctx.globalAlpha = r * 0.85 * env; ctx.strokeStyle = i % 2 === 0 ? '#ff1e6b' : '#a855f7'; ctx.shadowColor = '#ff1e6b'; ctx.shadowBlur = 22; ctx.lineWidth = 14 + r * 52; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(akaliTrail[i - 1].x, akaliTrail[i - 1].y); ctx.lineTo(akaliTrail[i].x, akaliTrail[i].y); ctx.stroke(); ctx.restore();
        }
        for (const em of items) {
          if (elapsed < em.delay) continue; em.x += em.vx; em.y += em.vy;
          ctx.save(); ctx.globalAlpha = 0.85 * env; ctx.fillStyle = em.col; ctx.shadowColor = em.col; ctx.shadowBlur = 12;
          ctx.beginPath(); ctx.arc(em.x, em.y, em.r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        }
        if (kindredWolfImg.complete && kindredWolfImg.naturalWidth > 0 && elapsed >= 160) {
          ctx.save(); ctx.globalAlpha = env; ctx.translate(wx, wy); ctx.rotate(Math.cos(lungeP * Math.PI * 2.1) * 0.14);
          const sc = 0.85 + Math.sin(lungeP * Math.PI) * 0.35; ctx.scale(sc, sc); ctx.shadowColor = '#ff1e6b'; ctx.shadowBlur = 28;
          const sz = Math.min(W, H) * 0.56; ctx.drawImage(kindredWolfImg, -sz * 0.5, -sz * 0.5, sz, sz); ctx.restore();
        }
      } else if (fx === 'pool-party-gangplank') {
        const riseP = Math.max(0, Math.min(1, elapsed / 760));
        const dropP = elapsed > 1060 ? Math.max(0, Math.min(1, (elapsed - 1060) / 860)) : 0;
        const waterY = elapsed <= 1060 ? H - riseP * (H + 120) : -120 + dropP * (H + 200);
        ctx.save(); ctx.beginPath(); ctx.moveTo(0, H);
        for (let x = 0; x <= W + 32; x += 32) ctx.lineTo(x, waterY + Math.sin(x * 0.01 + elapsed * 0.012) * 26);
        ctx.lineTo(W, H); ctx.closePath();
        const wG = ctx.createLinearGradient(0, waterY - 30, 0, H);
        wG.addColorStop(0, 'rgba(34,211,238,0.96)'); wG.addColorStop(0.3, 'rgba(6,182,212,0.98)'); wG.addColorStop(0.75, 'rgba(8,51,68,0.99)'); wG.addColorStop(1, 'rgba(6,26,38,1)');
        ctx.fillStyle = wG; ctx.fill(); ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4.5; ctx.shadowColor = '#f97316'; ctx.shadowBlur = 18; ctx.stroke(); ctx.restore();
        const env = elapsed < 200 ? elapsed / 200 : elapsed > 1250 ? Math.max(0, 1 - (elapsed - 1250) / 680) : 1;
        for (const b of items) {
          b.y -= b.vy; b.x += b.vx;
          ctx.save(); ctx.globalAlpha = 0.78 * env; ctx.strokeStyle = b.col; ctx.fillStyle = b.col; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 0.22 * env; ctx.fill(); ctx.restore();
        }
      } else if (fx === 'coven-mel') {
        let veil = elapsed < 360 ? (elapsed / 360) * 0.5 : elapsed < 760 ? 0.5 + ((elapsed - 360) / 400) * 0.5 : elapsed < 1040 ? 1 : Math.max(0, 1 - (elapsed - 1040) / 860);
        if (veil > 0.005) {
          const bgG = ctx.createRadialGradient(cx, cy, 24, cx, cy, W * 0.72);
          bgG.addColorStop(0, 'rgba(42,10,48,' + veil.toFixed(3) + ')'); bgG.addColorStop(0.55, 'rgba(16,6,22,' + veil.toFixed(3) + ')'); bgG.addColorStop(1, 'rgba(8,3,12,' + veil.toFixed(3) + ')');
          ctx.fillStyle = bgG; ctx.fillRect(0, 0, W, H);
        }
        const env = elapsed < 220 ? elapsed / 220 : elapsed > 1280 ? Math.max(0, 1 - (elapsed - 1280) / 820) : 1;
        const r = 64 + Math.max(0, Math.min(1, elapsed / 780)) * (H * 0.42);
        ctx.save(); ctx.globalAlpha = env * 0.94; ctx.translate(cx, cy); ctx.rotate(elapsed * 0.0018);
        ctx.strokeStyle = '#d4af37'; ctx.shadowColor = '#c026d3'; ctx.shadowBlur = 22; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#c026d3'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2); ctx.stroke();
        for (let k = 0; k < 8; k++) {
          ctx.save(); ctx.rotate((k * Math.PI) / 4); ctx.strokeStyle = k % 2 === 0 ? '#d4af37' : '#f43f5e'; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.moveTo(r * 0.25, 0); ctx.lineTo(r * 0.98, 0); ctx.stroke(); ctx.restore();
        }
        ctx.restore();
        for (const sp of items) {
          if (elapsed < sp.delay) continue; sp.radius += sp.speed;
          drawPolarisStar(cx + Math.cos(sp.angle + elapsed * 0.0015) * sp.radius, cy + Math.sin(sp.angle + elapsed * 0.0015) * sp.radius, sp.size, elapsed * 0.004, sp.col, env * 0.9);
        }
      } else {
        for (const b of items) {
          b.y -= b.vy; b.x += b.vx;
          ctx.save(); ctx.globalAlpha = b.alpha; ctx.strokeStyle = b.col; ctx.fillStyle = b.col; ctx.shadowBlur = 12; ctx.shadowColor = b.col; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.stroke();
          ctx.globalAlpha = b.alpha * 0.25; ctx.fill(); ctx.restore();
        }
      }
      animId = requestAnimationFrame(frame);
    }

    animId = requestAnimationFrame(frame);
    endTimer = setTimeout(() => {
      stage.classList.remove('playing');
      stage.classList.remove('canvas-only');
      stopAnim();
      ctx.clearRect(0, 0, W, H);
    }, fx === 'winterblessed-senna' ? 2650 : (fx === 'pandemonium-kindred' || fx === 'pool-party-gangplank' || fx === 'coven-mel') ? 2150 : 1850);
  }

  window.openOmniTransitionPreview = function openOmniTransitionPreview(pack) {
    activePack = pack || { id: 'none', name: 'Standard Transition', icon: '⚡', effect: 'none', colors: {} };
    const m = ensureModal();
    m.querySelector('#otpIcon').textContent = activePack.icon || '✨';
    m.querySelector('#otpName').textContent = (activePack.name || 'Scene Transition') + ' — Transition Preview';
    m.classList.add('open');
    runAnimation(activePack);
  };
})();
