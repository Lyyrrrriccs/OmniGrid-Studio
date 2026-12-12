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
  const sennaUltPoseImg = new Image();
  sennaUltPoseImg.src = './assets/senna-winterblessed-ult-pose.png';
  const seraphineUltPoseImg = new Image();
  seraphineUltPoseImg.src = './assets/seraphine-kda-ult-pose.png';
  const zoeUltPoseImg = new Image();
  zoeUltPoseImg.src = './assets/zoe-arcanist-ult-pose.png';
  const zoeWhFrames = ['dive', 'tunnel', 'emerge', 'wink'].map((k) => {
    const im = new Image();
    im.src = './assets/zoe-wh-' + k + '.png';
    return im;
  });
  const kaynUltPoseImg = new Image();
  kaynUltPoseImg.src = './assets/kayn-heartsteel-ult-pose.png';
  const sennaUltFrames = [
    './assets/senna-ult-aim.png',
    './assets/senna-ult-charge.png',
    './assets/senna-ult-fire.png',
    './assets/senna-ult-after.png'
  ].map((s) => { const im = new Image(); im.src = s; return im; });
  const sennaAllyImgs = [
    './assets/senna-ult-ally-1.png',
    './assets/senna-ult-ally-2.png'
  ].map((s) => { const im = new Image(); im.src = s; return im; });
  const sennaEnemyImgs = [
    './assets/senna-ult-enemy-1.png',
    './assets/senna-ult-enemy-2.png'
  ].map((s) => { const im = new Image(); im.src = s; return im; });
  const sennaCinImgs = {};
  for (const [k, f] of [
    ['swing', 'senna-cin-swing.png'],
    ['fire', 'senna-cin-fire.png'],
    ['mate', 'senna-cin-mate.png'],
    ['mateShield', 'senna-cin-mate-shield.png'],
    ['enemy', 'senna-cin-enemy.png'],
    ['enemyHit', 'senna-cin-enemy-hit.png'],
    ['eyes', 'senna-cin-eyes.jpg']
  ]) {
    const im = new Image();
    im.src = './assets/' + f;
    sennaCinImgs[k] = im;
  }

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
    const fx = String(pack.effect || '');
    const cutDelay = fx === 'winterblessed-senna' ? 1620 : fx === 'arcanist-zoe' ? 1340 : (fx === 'kda-all-out' || fx === 'heartsteel-kayn') ? 1180 : 820;
    switchTimer = setTimeout(() => {
      sceneA.style.opacity = showBNext ? '0' : '1';
      sceneB.style.opacity = showBNext ? '1' : '0';
    }, cutDelay);

    canvas.width = 1280;
    canvas.height = 720;
    const W = canvas.width;
    const H = canvas.height;
    const cx = W * 0.5;
    const cy = H * 0.5;
    const start = performance.now();

    stage.classList.remove('playing');
    stage.classList.remove('canvas-only');
    if (fx === 'winterblessed-senna' || fx === 'pandemonium-kindred' || fx === 'pool-party-gangplank' || fx === 'coven-mel' || fx === 'kda-all-out' || fx === 'arcanist-zoe' || fx === 'heartsteel-kayn') stage.classList.add('canvas-only');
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
    let zoeWarpStreaks = [];
    let zoePages = [];
    let wbMistBands = [];
    let wbChargeStreaks = [];
    let wbMate = { shieldedAt: 0, deflectAt: 0 };
    let wbEnemy = { hitAt: 0, kx: 0, ky: 0, krot: 0 };
    let wbImpactShards = [];
    let wbShieldMotes = [];
    let wbDeflectSparks = [];
    if (fx === 'kda-all-out') {
      const cols = ['#67e8f9', '#f472b6', '#c4b5fd', '#ffffff', '#38bdf8'];
      items = Array.from({ length: 76 }, (_, i) => ({
        angle: (i / 76) * Math.PI * 2 + (Math.random() - 0.5) * 0.2,
        radius: 30 + Math.random() * 110,
        speed: 6 + Math.random() * 13,
        size: 6 + Math.random() * 14,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.1,
        col: cols[i % cols.length],
        delay: 280 + Math.random() * 480
      }));
    } else if (fx === 'arcanist-zoe') {
      const cols = ['#facc15', '#8b5cf6', '#e0f2fe', '#c084fc', '#ffffff'];
      items = Array.from({ length: 84 }, (_, i) => ({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: 4 + Math.random() * 10,
        vy: (Math.random() - 0.5) * 4,
        size: 5 + Math.random() * 11,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.14,
        col: cols[i % cols.length],
        twinkle: Math.random() * Math.PI * 2,
        delay: Math.random() * 420
      }));
      zoeWarpStreaks = Array.from({ length: 120 }, (_, i) => ({
        angle: (i / 120) * Math.PI * 2 + (Math.random() - 0.5) * 0.14,
        z: 0.08 + Math.random() * 0.92,
        speed: 0.022 + Math.random() * 0.032,
        len: 0.14 + Math.random() * 0.24,
        col: cols[i % cols.length],
        w: 1.5 + Math.random() * 3.4
      }));
      zoePages = Array.from({ length: 16 }, (_, i) => ({
        angle: (i / 16) * Math.PI * 2 + Math.random() * 0.3,
        z: 0.1 + (i / 16) * 0.9,
        speed: 0.015 + Math.random() * 0.016,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.12,
        size: 20 + Math.random() * 18,
        gold: i % 3 === 0
      }));
    } else if (fx === 'heartsteel-kayn') {
      const cols = ['#00f0ff', '#ff1e56', '#facc15', '#ffffff'];
      items = Array.from({ length: 82 }, (_, i) => {
        const a = (i / 82) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
        const sp = 8 + Math.random() * 18;
        return {
          x: cx,
          y: cy,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          size: 4 + Math.random() * 11,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.22,
          col: cols[i % cols.length],
          delay: 780 + Math.random() * 240
        };
      });
    } else if (fx === 'winterblessed-senna') {
      const mistCols = ['rgba(14, 48, 56, ', 'rgba(10, 34, 46, ', 'rgba(16, 62, 68, ', 'rgba(6, 22, 32, '];
      wbMistBands = Array.from({ length: 12 }, (_, i) => ({
        col: mistCols[i % mistCols.length],
        yFrac: 0.14 + (i / 12) * 0.68,
        amp: 20 + Math.random() * 34,
        freq: 0.0024 + Math.random() * 0.003,
        spd: (i % 2 === 0 ? 1 : -1) * (0.0018 + Math.random() * 0.0024),
        thick: H * (0.18 + Math.random() * 0.16),
        alpha: 0.24 + Math.random() * 0.2
      }));
      const cols = ['#fde68a', '#f59e0b', '#fef9c3', '#38bdf8', '#ffffff'];
      wbChargeStreaks = Array.from({ length: 48 }, (_, i) => ({
        angle: (i / 48) * Math.PI * 2 + (Math.random() - 0.5) * 0.2,
        dist: 80 + Math.random() * 220,
        len: 30 + Math.random() * 64,
        col: cols[i % 4],
        speed: 0.72 + Math.random() * 0.82
      }));
      items = Array.from({ length: 84 }, (_, i) => ({
        isStar: i % 4 === 0,
        delay: 120 + Math.random() * 680,
        x: Math.random() * W,
        y: Math.random() * H,
        vx: 6 + Math.random() * 18,
        vy: (Math.random() - 0.5) * 6,
        size: 3 + Math.random() * 8,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.14,
        col: i % 5 === 0 ? '#2dd4bf' : (i % 2 === 0 ? '#fde68a' : '#f59e0b'),
        twinkle: Math.random() * Math.PI * 2
      }));
      wbMate = { shieldedAt: 0, deflectAt: 0 };
      wbEnemy = { hitAt: 0, kx: 0, ky: 0, krot: 0 };
      wbImpactShards = [];
      wbShieldMotes = [];
      wbDeflectSparks = [];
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
        const scale = Math.min(W / 1920, H / 1080);
        const floorY = H * 0.80;
        const introP = Math.max(0, Math.min(1, elapsed / 220));
        const outroP = elapsed > 2580 ? Math.max(0, Math.min(1, (elapsed - 2580) / 820)) : 0;
        const sceneAlpha = elapsed < 220 ? introP : (1 - outroP);
        const camPush = elapsed >= 1520 ? Math.min(1, (elapsed - 1520) / 720) : 0;
        const zoom = 1 + camPush * 0.14;
        const chargeP = Math.max(0, Math.min(1, (elapsed - 200) / 680));
        const fireP = elapsed >= 940 ? Math.min(1, (elapsed - 940) / 560) : 0;
        const beamEnv = elapsed >= 940 ? (elapsed < 2240 ? 1 : Math.max(0, 1 - (elapsed - 2240) / 780)) : 0;
        const goldenFlood = elapsed >= 840 ? Math.max(0, 1 - (elapsed - 840) / 1850) * sceneAlpha : 0;
        let shakeX = 0, shakeY = 0, recoilX = 0;
        if (elapsed >= 860) {
          const fAge = Math.min(1, (elapsed - 860) / 960), decay = Math.pow(1 - fAge, 2.0);
          recoilX = -46 * Math.sin(Math.min(1, fAge * 4.2) * Math.PI * 0.5) * decay * scale;
          shakeX = Math.sin(elapsed * 0.23) * 15 * decay * scale;
          shakeY = Math.cos(elapsed * 0.29) * 11 * decay * scale;
        }
        const drawFloorUnit = (img, cxu, cyu, dh, rot, alpha, shadowCol, shadowBlur) => {
          if (!img || !img.complete || img.naturalWidth <= 0 || alpha <= 0.01) return;
          const dw = dh * (img.naturalWidth / img.naturalHeight);
          ctx.save(); ctx.beginPath(); ctx.rect(-60, floorY, W + 120, H - floorY + 60); ctx.clip();
          ctx.globalAlpha = alpha * 0.22; ctx.translate(cxu, floorY * 2 - cyu + dh * 0.06); ctx.scale(1, -0.82); ctx.rotate(-rot * 0.5);
          ctx.drawImage(img, -dw * 0.5, -dh * 0.5, dw, dh); ctx.restore();
          ctx.save(); ctx.globalAlpha = alpha; ctx.translate(cxu, cyu); ctx.rotate(rot);
          ctx.shadowColor = shadowCol; ctx.shadowBlur = shadowBlur;
          ctx.drawImage(img, -dw * 0.5, -dh * 0.5, dw, dh); ctx.restore();
        };

        ctx.save(); ctx.translate(shakeX, shakeY);
        if (zoom > 1.001) { ctx.translate(W * 0.62, H * 0.52); ctx.scale(zoom, zoom); ctx.translate(-W * 0.62, -H * 0.52); }

        if (sceneAlpha > 0.005) {
          ctx.save(); ctx.globalAlpha = sceneAlpha;
          const skyG = ctx.createLinearGradient(0, 0, 0, H);
          skyG.addColorStop(0, '#030912'); skyG.addColorStop(0.45, '#09222e'); skyG.addColorStop(0.78, '#061520'); skyG.addColorStop(1, '#040a13');
          ctx.fillStyle = skyG; ctx.fillRect(-30, -30, W + 60, H + 60);
          for (const mb of wbMistBands) {
            const yBase = H * mb.yFrac; ctx.beginPath();
            for (let x = -40; x <= W + 50; x += 64) { const y = yBase + Math.sin(x * mb.freq + elapsed * mb.spd) * mb.amp; if (x === -40) ctx.moveTo(x, y - mb.thick * 0.5); else ctx.lineTo(x, y - mb.thick * 0.5); }
            for (let x = W + 50; x >= -40; x -= 64) { const y = yBase + Math.sin(x * mb.freq + elapsed * mb.spd) * mb.amp; ctx.lineTo(x, y + mb.thick * 0.5); }
            ctx.closePath();
            const mG = ctx.createLinearGradient(0, yBase - mb.thick * 0.55, 0, yBase + mb.thick * 0.55);
            mG.addColorStop(0, mb.col + '0)'); mG.addColorStop(0.5, mb.col + mb.alpha.toFixed(3) + ')'); mG.addColorStop(1, mb.col + '0)');
            ctx.fillStyle = mG; ctx.fill();
          }
          if (goldenFlood > 0.01) {
            ctx.save(); ctx.globalCompositeOperation = 'screen';
            const gfG = ctx.createRadialGradient(W * 0.42, H * 0.54, 30, W * 0.48, H * 0.56, W * 0.78);
            gfG.addColorStop(0, 'rgba(253,224,71,' + (0.34 * goldenFlood).toFixed(3) + ')'); gfG.addColorStop(0.45, 'rgba(245,158,11,' + (0.22 * goldenFlood).toFixed(3) + ')'); gfG.addColorStop(1, 'rgba(14,34,46,0)');
            ctx.fillStyle = gfG; ctx.fillRect(-30, -30, W + 60, H + 60); ctx.restore();
          }
          const flG = ctx.createLinearGradient(0, floorY, 0, H + 30);
          flG.addColorStop(0, '#0b1e28'); flG.addColorStop(0.28, '#050e16'); flG.addColorStop(1, '#02050a');
          ctx.fillStyle = flG; ctx.fillRect(-30, floorY, W + 60, H - floorY + 50);
          const rimG = ctx.createLinearGradient(0, floorY, W, floorY);
          rimG.addColorStop(0, 'rgba(45,212,191,0.14)'); rimG.addColorStop(0.45, 'rgba(253,230,138,' + (0.22 + goldenFlood * 0.48).toFixed(3) + ')'); rimG.addColorStop(1, 'rgba(45,212,191,0.18)');
          ctx.strokeStyle = rimG; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-30, floorY); ctx.lineTo(W + 30, floorY); ctx.stroke(); ctx.restore();
        }

        const stepIn = 1 - Math.pow(1 - Math.min(1, elapsed / 380), 3);
        const sennaX = (elapsed < 940 ? W * 0.34 : (W * 0.14 - camPush * W * 0.11)) + (1 - stepIn) * (-160 * scale) + recoilX;
        const sennaY = floorY - 265 * scale, sennaSize = (elapsed < 940 ? 640 : 580) * scale;
        const muzzleX = sennaX + sennaSize * 0.42, muzzleY = sennaY - sennaSize * 0.09;
        const mateX = W * (0.54 - camPush * 0.06), mateY = floorY - 245 * scale, mateSize = 530 * scale;
        const baseEnemyX = W * (0.84 - camPush * 0.04), baseEnemyY = floorY - 258 * scale, enemySize = 560 * scale;
        const beamFront = elapsed >= 940 ? (muzzleX + Math.pow(fireP, 0.7) * (W * 0.96 - muzzleX)) : -999;

        if (elapsed >= 940 && !wbMate.shieldedAt && beamFront >= mateX - 24 * scale) {
          wbMate.shieldedAt = elapsed;
          for (let m = 0; m < 36; m++) wbShieldMotes.push({ x: mateX + (Math.random() - 0.5) * 160 * scale, y: mateY + (Math.random() - 0.3) * 230 * scale, vx: (Math.random() - 0.5) * 2.8, vy: -(2.5 + Math.random() * 5.2), size: 3.5 + Math.random() * 8, rot: Math.random() * 6.28, col: m % 3 === 0 ? '#ffffff' : (m % 2 === 0 ? '#fde68a' : '#f59e0b'), life: 1 });
        }
        if (elapsed >= 1640 && !wbMate.deflectAt) {
          wbMate.deflectAt = elapsed;
          const hitEdgeX = mateX + 148 * scale, hitEdgeY = mateY - 12 * scale;
          for (let d = 0; d < 36; d++) {
            const ang = -Math.PI * 0.65 + (Math.random() - 0.5) * 1.4, spd = 7 + Math.random() * 16;
            wbDeflectSparks.push({ x: hitEdgeX, y: hitEdgeY, vx: Math.cos(ang) * spd + 3, vy: Math.sin(ang) * spd, size: 3.5 + Math.random() * 8, rot: Math.random() * 6.28, col: d % 2 === 0 ? '#2dd4bf' : '#fde68a', life: 1 });
          }
        }
        if (elapsed >= 940 && !wbEnemy.hitAt && beamFront >= baseEnemyX - 36 * scale) {
          wbEnemy.hitAt = elapsed;
          for (let k = 0; k < 56; k++) {
            const ang = (Math.random() - 0.5) * Math.PI * 1.15, spd = 11 + Math.random() * 24;
            wbImpactShards.push({ x: baseEnemyX, y: baseEnemyY - 16 * scale, vx: Math.cos(ang) * spd + 8, vy: Math.sin(ang) * spd, size: 5 + Math.random() * 13, rot: Math.random() * 6.28, vrot: (Math.random() - 0.5) * 0.25, col: k % 3 === 0 ? '#fef9c3' : (k % 3 === 1 ? '#f59e0b' : '#2dd4bf'), life: 1 });
          }
        }

        const wideMix = elapsed >= 880 ? Math.min(1, (elapsed - 880) / 140) : 0;
        let curEnemyX = baseEnemyX, curEnemyY = baseEnemyY;
        if (wideMix > 0.01) {
          let flashHit = 0;
          if (wbEnemy.hitAt) {
            const hAge = elapsed - wbEnemy.hitAt, kProg = 1 - Math.pow(1 - Math.min(1, hAge / 620), 3);
            wbEnemy.kx = kProg * 240 * scale; wbEnemy.ky = Math.sin(Math.min(1, hAge / 580) * Math.PI) * -48 * scale; wbEnemy.krot = kProg * 0.34;
            curEnemyX += wbEnemy.kx; curEnemyY += wbEnemy.ky; flashHit = Math.max(0, 1 - hAge / 420);
          }
          const enImg = wbEnemy.hitAt ? (sennaCinImgs.enemyHit || sennaCinImgs.enemy) : sennaCinImgs.enemy;
          const enAlpha = sceneAlpha * wideMix * (wbEnemy.hitAt ? Math.max(0.18, 1 - (elapsed - wbEnemy.hitAt) / 1380) : 1);
          if (wbEnemy.hitAt && flashHit > 0.04) {
            drawFloorUnit(enImg, curEnemyX - 48 * scale, curEnemyY + 8 * scale, enemySize, wbEnemy.krot * 0.5, enAlpha * 0.38 * flashHit, '#2dd4bf', 20);
            const rAge = (elapsed - wbEnemy.hitAt) / 560;
            if (rAge < 1) {
              ctx.save(); ctx.globalAlpha = (1 - rAge) * 0.9 * sceneAlpha; ctx.strokeStyle = '#fde047'; ctx.lineWidth = (8 - rAge * 6) * scale;
              ctx.beginPath(); ctx.ellipse(baseEnemyX, baseEnemyY - 12 * scale, (36 + rAge * 130) * scale, (80 + rAge * 260) * scale, 0.12, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
            }
          }
          drawFloorUnit(enImg, curEnemyX, curEnemyY, enemySize, wbEnemy.krot, enAlpha, flashHit > 0.15 ? '#fde047' : '#10b981', flashHit > 0.15 ? 30 : 14);
          if (wbEnemy.hitAt && flashHit > 0.05) {
            ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = flashHit * 0.92 * sceneAlpha;
            const bG = ctx.createRadialGradient(curEnemyX, curEnemyY - 18 * scale, 6, curEnemyX, curEnemyY - 18 * scale, 165 * scale);
            bG.addColorStop(0, '#ffffff'); bG.addColorStop(0.35, '#fde047'); bG.addColorStop(0.75, 'rgba(245,158,11,0.4)'); bG.addColorStop(1, 'rgba(245,158,11,0)');
            ctx.fillStyle = bG; ctx.beginPath(); ctx.arc(curEnemyX, curEnemyY - 18 * scale, 165 * scale, 0, Math.PI * 2); ctx.fill(); ctx.restore();
          }
          if (elapsed >= 1060 && elapsed < 2240) {
            const cEnv = elapsed < 1960 ? Math.min(1, (elapsed - 1060) / 220) : Math.max(0, 1 - (elapsed - 1960) / 280);
            const reachP = Math.min(1, (elapsed - 1060) / 480);
            const fx = curEnemyX - 92 * scale, fy = curEnemyY - 16 * scale, tx = mateX + 148 * scale, ty = mateY - 12 * scale;
            const hx = fx + reachP * (tx - fx), hy = fy + reachP * (ty - fy);
            const deflectP = wbMate.deflectAt ? Math.max(0, Math.sin(Math.min(1, (elapsed - wbMate.deflectAt) / 480) * Math.PI)) : 0;
            const ctrlX = (fx + hx) * 0.5, ctrlY = Math.max(fy, hy) + (64 - deflectP * 38) * scale + Math.sin(elapsed * 0.025) * 12 * scale;
            ctx.save(); ctx.globalAlpha = cEnv * sceneAlpha;
            ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.strokeStyle = '#2dd4bf'; ctx.shadowColor = '#10b981'; ctx.shadowBlur = 18; ctx.lineWidth = (11 + (1 - deflectP) * 5) * scale; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(fx, fy); ctx.quadraticCurveTo(ctrlX, ctrlY, hx, hy); ctx.stroke();
            if (deflectP > 0.02) {
              for (let j = 0; j < 6; j++) {
                const ang = -Math.PI * 0.18 - j * 0.24, slen = (85 + deflectP * 175 + (j % 3) * 40) * scale;
                const sG = ctx.createLinearGradient(hx, hy, hx + Math.cos(ang) * slen, hy + Math.sin(ang) * slen);
                sG.addColorStop(0, 'rgba(255,255,255,' + (0.9 * deflectP).toFixed(3) + ')'); sG.addColorStop(0.45, 'rgba(45,212,191,' + (0.75 * deflectP).toFixed(3) + ')'); sG.addColorStop(1, 'rgba(16,185,129,0)');
                ctx.strokeStyle = sG; ctx.lineWidth = (6 - j * 0.5) * scale; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + Math.cos(ang) * slen, hy + Math.sin(ang) * slen); ctx.stroke();
              }
            }
            ctx.restore();
            ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 5 * scale; ctx.setLineDash([12 * scale, 9 * scale]);
            ctx.beginPath(); ctx.moveTo(fx, fy); ctx.quadraticCurveTo(ctrlX, ctrlY, hx, hy); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
          }
        }

        if (wideMix > 0.01) {
          const shMix = wbMate.shieldedAt ? Math.min(1, (elapsed - wbMate.shieldedAt) / 200) : 0;
          if (shMix < 0.99) drawFloorUnit(sennaCinImgs.mate, mateX, mateY, mateSize, 0, sceneAlpha * wideMix * (1 - shMix), '#38bdf8', 14);
          if (shMix > 0.01) drawFloorUnit(sennaCinImgs.mateShield || sennaCinImgs.mate, mateX, mateY, mateSize * (1 + shMix * 0.03), 0, sceneAlpha * wideMix * shMix, '#fde047', 24);
        }

        const sennaAlpha = sceneAlpha * (elapsed < 940 ? 1 : Math.max(0, 1 - Math.max(0, camPush - 0.35) * 1.5));
        if (sennaAlpha > 0.01) {
          if (elapsed < 480 && elapsed > 280 && sennaCinImgs.swing && sennaCinImgs.fire) {
            const blend = (elapsed - 280) / 200;
            drawFloorUnit(sennaCinImgs.swing, sennaX, sennaY, sennaSize, 0, sennaAlpha * (1 - blend), '#fde047', 16);
            drawFloorUnit(sennaCinImgs.fire, sennaX, sennaY, sennaSize, 0, sennaAlpha * blend, '#fde047', 22);
          } else {
            drawFloorUnit(elapsed < 440 ? (sennaCinImgs.swing || sennaCinImgs.fire) : (sennaCinImgs.fire || sennaCinImgs.swing), sennaX, sennaY, sennaSize, 0, sennaAlpha, elapsed >= 840 ? '#fde047' : '#2dd4bf', elapsed >= 840 ? 24 : 14);
          }
        }

        if (elapsed >= 180 && elapsed < 960) {
          const cEnv = elapsed < 820 ? chargeP : Math.max(0, 1 - (elapsed - 820) / 140);
          for (const st of wbChargeStreaks) {
            const p = ((1 - chargeP * st.speed) % 1 + 1) % 1, rOut = st.dist * scale * p + 16 * scale, rIn = Math.max(5, rOut - st.len * scale * (0.4 + chargeP * 0.9));
            ctx.save(); ctx.globalAlpha = cEnv * 0.88 * sceneAlpha; ctx.strokeStyle = st.col; ctx.lineWidth = (2 + chargeP * 2.2) * scale; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(muzzleX + Math.cos(st.angle) * rOut, muzzleY + Math.sin(st.angle) * rOut); ctx.lineTo(muzzleX + Math.cos(st.angle) * rIn, muzzleY + Math.sin(st.angle) * rIn); ctx.stroke(); ctx.restore();
          }
        }

        if (beamEnv > 0.01 && beamFront > muzzleX) {
          const x1 = muzzleX - 18 * scale, x2 = Math.min(W + 80, beamFront), len = x2 - x1;
          const plumeSpread = elapsed > 2180 ? Math.max(0.16, 1 - (elapsed - 2180) / 760) : 1;
          ctx.save(); ctx.beginPath(); ctx.rect(x1 - 20, -30, len + 45, floorY + 220); ctx.clip();
          ctx.save(); ctx.globalCompositeOperation = 'screen';
          for (let p = 0; p < 24; p++) {
            const frac = p / 23, side = p % 2 === 0 ? -1 : 1, baseX = x1 + len * (0.04 + frac * 0.84), span = (165 + (1 - frac * 0.35) * 220) * scale;
            const arch = side * (58 + Math.sin(frac * Math.PI * 1.4 + elapsed * 0.014) * 52 + (p % 3) * 34) * plumeSpread * scale;
            const wave = Math.sin(elapsed * 0.022 + p * 0.9) * 16 * scale, al = (0.34 - frac * 0.12) * beamEnv * sceneAlpha;
            if (al <= 0.01) continue;
            const pG = ctx.createLinearGradient(baseX, muzzleY, baseX + span, muzzleY + arch);
            pG.addColorStop(0, 'rgba(255,255,255,' + (al * 0.9).toFixed(3) + ')'); pG.addColorStop(0.35, 'rgba(253,224,71,' + al.toFixed(3) + ')'); pG.addColorStop(1, 'rgba(245,158,11,0)');
            ctx.strokeStyle = pG; ctx.lineWidth = (16 + (1 - frac) * 24) * scale; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(baseX, muzzleY + side * 5 * scale); ctx.bezierCurveTo(baseX + span * 0.32, muzzleY + arch * 0.82 + wave, baseX + span * 0.72, muzzleY + arch * 1.05 - wave * 0.5, baseX + span, muzzleY + arch * 0.62); ctx.stroke();
          }
          const auraH = (120 + Math.sin(elapsed * 0.036) * 12) * scale * plumeSpread;
          const aG = ctx.createLinearGradient(0, muzzleY - auraH, 0, muzzleY + auraH);
          aG.addColorStop(0, 'rgba(245,158,11,0)'); aG.addColorStop(0.28, 'rgba(245,158,11,' + (0.42 * beamEnv * sceneAlpha).toFixed(3) + ')'); aG.addColorStop(0.5, 'rgba(254,249,195,' + (0.88 * beamEnv * sceneAlpha).toFixed(3) + ')'); aG.addColorStop(0.72, 'rgba(245,158,11,' + (0.42 * beamEnv * sceneAlpha).toFixed(3) + ')'); aG.addColorStop(1, 'rgba(245,158,11,0)');
          ctx.fillStyle = aG; ctx.fillRect(x1 - 10, muzzleY - auraH, len + 26, auraH * 2); ctx.restore();
          const coreH = (24 + Math.sin(elapsed * 0.05) * 4) * scale * Math.max(0.28, plumeSpread);
          const cG = ctx.createLinearGradient(0, muzzleY - coreH, 0, muzzleY + coreH);
          cG.addColorStop(0, 'rgba(253,224,71,0)'); cG.addColorStop(0.28, 'rgba(253,224,71,' + (0.95 * beamEnv * sceneAlpha).toFixed(3) + ')'); cG.addColorStop(0.5, 'rgba(255,255,255,' + (beamEnv * sceneAlpha).toFixed(3) + ')'); cG.addColorStop(0.72, 'rgba(253,224,71,' + (0.95 * beamEnv * sceneAlpha).toFixed(3) + ')'); cG.addColorStop(1, 'rgba(253,224,71,0)');
          ctx.fillStyle = cG; ctx.fillRect(x1 - 6, muzzleY - coreH, len + 20, coreH * 2);
          const refG = ctx.createLinearGradient(0, floorY, 0, floorY + 70 * scale);
          refG.addColorStop(0, 'rgba(253,224,71,' + (0.34 * beamEnv * sceneAlpha).toFixed(3) + ')'); refG.addColorStop(1, 'rgba(245,158,11,0)');
          ctx.fillStyle = refG; ctx.fillRect(x1, floorY, len, 70 * scale); ctx.restore();
        }

        if (wbMate.shieldedAt) {
          const shAge = elapsed - wbMate.shieldedAt, shOpen = Math.min(1, shAge / 240), shFade = elapsed > 2480 ? Math.max(0, 1 - (elapsed - 2480) / 720) : 1;
          const rx = 165 * scale * (0.65 + 0.35 * shOpen), ry = 262 * scale * (0.65 + 0.35 * shOpen);
          const deflectPulse = wbMate.deflectAt ? Math.max(0, Math.sin(Math.min(1, (elapsed - wbMate.deflectAt) / 520) * Math.PI)) : 0;
          ctx.save(); ctx.globalAlpha = shOpen * shFade * sceneAlpha; ctx.translate(mateX + 6 * scale, mateY - 8 * scale);
          ctx.save(); ctx.globalCompositeOperation = 'screen';
          const sG = ctx.createRadialGradient(0, 0, ry * 0.16, 0, 0, ry * 1.08);
          sG.addColorStop(0, 'rgba(255,255,255,0.06)'); sG.addColorStop(0.56, 'rgba(253,224,71,0.22)'); sG.addColorStop(0.84, 'rgba(245,158,11,0.62)'); sG.addColorStop(0.95, 'rgba(254,249,195,0.85)'); sG.addColorStop(1, 'rgba(245,158,11,0)');
          ctx.fillStyle = sG; ctx.beginPath(); ctx.ellipse(0, 0, rx * 1.06, ry * 1.06, 0, 0, Math.PI * 2); ctx.fill();
          for (let i = 0; i < 24; i++) {
            const dir = i % 2 === 0 ? 1 : -1, baseA = (i / 24) * Math.PI * 2 + elapsed * (0.0022 + (i % 4) * 0.0007) * dir, span = 1.15 + (i % 5) * 0.28;
            const rMul = 0.84 + (i % 6) * 0.038 + Math.sin(elapsed * 0.012 + i) * 0.03;
            ctx.strokeStyle = i % 3 === 0 ? 'rgba(255,255,255,0.72)' : (i % 2 === 0 ? 'rgba(253,224,71,0.64)' : 'rgba(245,158,11,0.52)');
            ctx.lineWidth = (1.5 + (i % 3) * 1.2); ctx.beginPath();
            for (let s = 0; s <= 16; s++) {
              const a = baseA + (s / 16) * span, noise = Math.sin(a * 5 + elapsed * 0.01 + i) * 4;
              const px = Math.cos(a) * (rx * rMul + noise), py = Math.sin(a) * (ry * rMul + noise);
              if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            }
            ctx.stroke();
          }
          if (deflectPulse > 0.02) {
            const dG = ctx.createRadialGradient(rx * 0.94, 0, 4, rx * 0.94, 0, rx * 0.78);
            dG.addColorStop(0, 'rgba(255,255,255,' + (0.96 * deflectPulse).toFixed(3) + ')'); dG.addColorStop(0.35, 'rgba(253,224,71,' + (0.72 * deflectPulse).toFixed(3) + ')'); dG.addColorStop(0.75, 'rgba(45,212,191,' + (0.35 * deflectPulse).toFixed(3) + ')'); dG.addColorStop(1, 'rgba(245,158,11,0)');
            ctx.fillStyle = dG; ctx.beginPath(); ctx.arc(rx * 0.94, 0, rx * 0.78, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore(); ctx.restore();
        }

        if (elapsed >= 820 && elapsed <= 1120) {
          const mfP = Math.sin(((elapsed - 820) / 300) * Math.PI);
          if (mfP > 0.01) {
            ctx.save(); ctx.globalCompositeOperation = 'screen';
            const mG = ctx.createRadialGradient(muzzleX, muzzleY, 10, muzzleX, muzzleY, 540 * scale * mfP);
            mG.addColorStop(0, 'rgba(255,255,255,' + (0.98 * mfP).toFixed(3) + ')'); mG.addColorStop(0.32, 'rgba(253,224,71,' + (0.85 * mfP).toFixed(3) + ')'); mG.addColorStop(0.7, 'rgba(245,158,11,' + (0.38 * mfP).toFixed(3) + ')'); mG.addColorStop(1, 'rgba(245,158,11,0)');
            ctx.fillStyle = mG; ctx.fillRect(-30, -30, W + 60, H + 60); ctx.restore();
          }
        }

        for (const sh of wbImpactShards) { sh.x += sh.vx; sh.y += sh.vy; sh.vx *= 0.95; sh.vy += 0.24; sh.rot += sh.vrot; sh.life -= 0.022; if (sh.life > 0.02) drawPolarisStar(sh.x, sh.y, sh.size, sh.rot, sh.col, sh.life * sceneAlpha); }
        for (const sp of wbDeflectSparks) { sp.x += sp.vx; sp.y += sp.vy; sp.vx *= 0.94; sp.vy += 0.18; sp.rot += 0.09; sp.life -= 0.026; if (sp.life > 0.02) drawPolarisStar(sp.x, sp.y, sp.size, sp.rot, sp.col, sp.life * sceneAlpha); }
        for (const mo of wbShieldMotes) { mo.x += mo.vx; mo.y += mo.vy; mo.rot += 0.05; mo.life -= 0.017; if (mo.life > 0.02) drawPolarisStar(mo.x, mo.y, mo.size, mo.rot, mo.col, mo.life * sceneAlpha); }
        for (const p of items) {
          if (elapsed < p.delay) continue; const blast = elapsed >= 940;
          p.x += blast ? p.vx : p.vx * 0.22; p.y += blast ? p.vy : Math.sin(elapsed * 0.004 + p.twinkle) * 1.4; p.rot += p.vrot;
          if (p.x > W + 50 && elapsed < 2600) { p.x = -24; p.y = Math.random() * H; }
          const tw = 0.55 + 0.45 * Math.sin(elapsed * 0.015 + p.twinkle);
          drawPolarisStar(p.x, p.y, p.size, p.rot, p.col, sceneAlpha * tw * 0.78);
        }
        ctx.restore();

        if (elapsed >= 460 && elapsed <= 880 && sennaCinImgs.eyes && sennaCinImgs.eyes.complete && sennaCinImgs.eyes.naturalWidth > 0) {
          const eAge = elapsed - 460, eEnv = eAge < 90 ? eAge / 90 : (eAge > 310 ? Math.max(0, 1 - (eAge - 310) / 110) : 1);
          const kbZoom = 1 + (eAge / 420) * 0.075, bandH = H * 0.44, bandY = H * 0.28;
          ctx.save(); ctx.globalAlpha = eEnv; ctx.fillStyle = 'rgba(2,6,12,0.72)'; ctx.fillRect(0, 0, W, H);
          ctx.save(); ctx.beginPath(); ctx.rect(0, bandY, W, bandH); ctx.clip();
          const iw = sennaCinImgs.eyes.naturalWidth, ih = sennaCinImgs.eyes.naturalHeight, coverScale = Math.max(W / iw, bandH / ih) * kbZoom;
          const dw = iw * coverScale, dh = ih * coverScale;
          ctx.drawImage(sennaCinImgs.eyes, (W - dw) * 0.5, bandY + (bandH - dh) * 0.42, dw, dh);
          ctx.globalCompositeOperation = 'screen'; const eyeGlint = Math.sin(Math.min(1, eAge / 340) * Math.PI);
          for (const exPos of [W * 0.44, W * 0.56]) drawPolarisStar(exPos, bandY + bandH * 0.36, 36 * scale * eyeGlint, elapsed * 0.006, '#5eead4', 0.55 * eyeGlint);
          ctx.restore();
          ctx.strokeStyle = 'rgba(253,224,71,0.85)'; ctx.shadowColor = '#f59e0b'; ctx.shadowBlur = 14; ctx.lineWidth = 2.4 * scale;
          ctx.beginPath(); ctx.moveTo(0, bandY); ctx.lineTo(W, bandY); ctx.moveTo(0, bandY + bandH); ctx.lineTo(W, bandY + bandH); ctx.stroke(); ctx.restore();
        }
        if (elapsed >= 1460 && elapsed <= 1780) {
          const flashP = Math.sin(((elapsed - 1460) / 320) * Math.PI);
          if (flashP > 0.01) {
            const fG = ctx.createRadialGradient(W * 0.55, H * 0.52, 20, W * 0.55, H * 0.52, W * 0.9);
            fG.addColorStop(0, 'rgba(255,255,255,' + (0.98 * flashP).toFixed(3) + ')'); fG.addColorStop(0.38, 'rgba(253,224,71,' + (0.72 * flashP).toFixed(3) + ')');
            fG.addColorStop(0.76, 'rgba(245,158,11,' + (0.42 * flashP).toFixed(3) + ')'); fG.addColorStop(1, 'rgba(45,212,191,0)');
            ctx.fillStyle = fG; ctx.fillRect(0, 0, W, H);
          }
        }
        } else if (fx === 'kda-all-out') {
        const introP = Math.max(0, Math.min(1, elapsed / 360));
        const chargeP = Math.max(0, Math.min(1, (elapsed - 280) / 680));
        const encoreP = Math.max(0, Math.min(1, (elapsed - 940) / 420));
        const outroP = elapsed > 1720 ? Math.max(0, Math.min(1, (elapsed - 1720) / 700)) : 0;
        const sceneAlpha = elapsed < 280 ? introP : (1 - outroP);
        if (sceneAlpha > 0.005) {
          ctx.save(); ctx.globalAlpha = sceneAlpha;
          const bgG = ctx.createRadialGradient(cx * 0.72, cy, 30, cx, cy, W * 0.78);
          bgG.addColorStop(0, '#2a1252'); bgG.addColorStop(0.45, '#0c081e'); bgG.addColorStop(1, '#050a18');
          ctx.fillStyle = bgG; ctx.fillRect(0, 0, W, H);
          const barW = W / 28;
          for (let i = 0; i < 28; i++) {
            const bh = (20 + chargeP * 32 + encoreP * 68) * (0.3 + 0.7 * Math.abs(Math.sin(elapsed * 0.014 + i * 0.42))) * sceneAlpha;
            const bG = ctx.createLinearGradient(0, H - bh, 0, H);
            bG.addColorStop(0, '#67e8f9'); bG.addColorStop(0.5, '#c4b5fd'); bG.addColorStop(1, '#f472b6');
            ctx.fillStyle = bG; ctx.fillRect(i * barW + 3, H - bh, barW - 6, bh);
          }
          ctx.restore();
        }
        const glideP = 1 - Math.pow(1 - Math.min(1, elapsed / 440), 3);
        const sScale = Math.min(W / 1920, H / 1080);
        const seraX = -150 + glideP * (W * 0.34 + 150) - outroP * 140;
        const seraY = cy + Math.sin(elapsed * 0.006) * 10;
        const micX = seraX + 185 * sScale;
        const micY = seraY - 125 * sScale;
        if (seraphineUltPoseImg.complete && seraphineUltPoseImg.naturalWidth > 0 && sceneAlpha > 0.01) {
          const dh = 790 * sScale; const dw = dh * (seraphineUltPoseImg.naturalWidth / seraphineUltPoseImg.naturalHeight);
          ctx.save(); ctx.globalAlpha = sceneAlpha; ctx.translate(seraX, seraY);
          ctx.shadowColor = encoreP > 0.1 ? '#f472b6' : '#67e8f9'; ctx.shadowBlur = 22 + encoreP * 24;
          ctx.drawImage(seraphineUltPoseImg, -dw * 0.5, -dh * 0.52, dw, dh); ctx.restore();
        }
        if (elapsed >= 920) {
          const waveFront = micX + Math.pow(encoreP, 0.72) * (W - micX + 260);
          const waveEnv = elapsed < 1720 ? 1 : Math.max(0, 1 - (elapsed - 1720) / 680);
          ctx.save(); ctx.beginPath(); ctx.rect(micX - 40, 0, Math.min(W + 40, waveFront) - (micX - 40), H); ctx.clip();
          for (let r = 0; r < 5; r++) {
            const rp = Math.max(0, Math.min(1, (elapsed - (940 + r * 85)) / 660));
            const rA = Math.sin(rp * Math.PI) * 0.9 * waveEnv; if (rA <= 0.02) continue;
            const rx = micX + rp * (W - micX + 120);
            ctx.save(); ctx.globalAlpha = rA; ctx.strokeStyle = r % 2 === 0 ? '#67e8f9' : '#f472b6'; ctx.shadowColor = r % 2 === 0 ? '#67e8f9' : '#f472b6'; ctx.shadowBlur = 18; ctx.lineWidth = 4 * (1 - rp * 0.45);
            ctx.beginPath(); ctx.ellipse(rx, cy, 32 + rp * 56, 110 + rp * (H * 0.45), 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
          }
          ctx.restore();
        }
        for (const cItem of items) {
          if (elapsed < cItem.delay - 300) continue;
          cItem.radius += cItem.speed * (encoreP > 0.05 ? 1.45 : 0.45); cItem.rot += cItem.vrot;
          drawPolarisStar(micX + Math.cos(cItem.angle) * cItem.radius, micY + Math.sin(cItem.angle) * cItem.radius * 0.72, cItem.size * 0.5, cItem.rot, cItem.col, sceneAlpha * 0.9);
        }
        if (elapsed >= 1060 && elapsed <= 1460) {
          const fp = Math.sin(((elapsed - 1060) / 400) * Math.PI);
          if (fp > 0.01) {
            const fG = ctx.createRadialGradient(cx * 1.05, cy, 20, cx, cy, W * 0.82);
            fG.addColorStop(0, 'rgba(255,255,255,' + (0.94 * fp).toFixed(3) + ')'); fG.addColorStop(0.4, 'rgba(103,232,249,' + (0.62 * fp).toFixed(3) + ')'); fG.addColorStop(0.75, 'rgba(244,114,182,' + (0.38 * fp).toFixed(3) + ')'); fG.addColorStop(1, 'rgba(196,181,253,0)');
            ctx.fillStyle = fG; ctx.fillRect(0, 0, W, H);
          }
        }
      } else if (fx === 'arcanist-zoe') {
        const scale = Math.min(W / 1920, H / 1080);
        const introP = Math.max(0, Math.min(1, elapsed / 240));
        const outroP = elapsed > 2260 ? Math.max(0, Math.min(1, (elapsed - 2260) / 590)) : 0;
        const sceneAlpha = elapsed < 240 ? introP : (1 - outroP);

        const drawWormhole = (px, py, radius, rot, openP, alpha, frontRimOnly) => {
          if (alpha <= 0.01 || openP <= 0.02) return;
          const rx = radius * 0.64 * openP, ry = radius * openP;
          ctx.save(); ctx.globalAlpha = alpha; ctx.translate(px, py);
          if (!frontRimOnly) {
            const vG = ctx.createRadialGradient(0, 0, ry * 0.06, 0, 0, ry);
            vG.addColorStop(0, 'rgba(255,255,255,0.98)'); vG.addColorStop(0.22, 'rgba(250,204,21,0.94)');
            vG.addColorStop(0.52, 'rgba(139,92,246,0.9)'); vG.addColorStop(0.84, 'rgba(14,17,38,0.98)'); vG.addColorStop(1, 'rgba(49,46,129,0)');
            ctx.fillStyle = vG; ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
            for (let a = 0; a < 3; a++) {
              ctx.save(); ctx.rotate(rot * 1.4 + (a * Math.PI * 2) / 3);
              ctx.strokeStyle = a % 2 === 0 ? 'rgba(224,242,254,0.55)' : 'rgba(250,204,21,0.5)';
              ctx.lineWidth = 2.8; ctx.beginPath(); ctx.arc(rx * 0.14, 0, ry * 0.42, 0, Math.PI * 1.15); ctx.stroke(); ctx.restore();
            }
          } else {
            ctx.strokeStyle = '#facc15'; ctx.shadowColor = '#8b5cf6'; ctx.shadowBlur = 22; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
            ctx.save(); ctx.rotate(rot); ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 2; ctx.setLineDash([12, 10]);
            ctx.beginPath(); ctx.ellipse(0, 0, rx * 0.86, ry * 0.86, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
          }
          ctx.restore();
        };

        if (sceneAlpha > 0.005) {
          ctx.save(); ctx.globalAlpha = sceneAlpha;
          const bgG = ctx.createRadialGradient(cx, cy, 30, cx, cy, W * 0.82);
          bgG.addColorStop(0, '#1e1b4b'); bgG.addColorStop(0.55, '#0e1126'); bgG.addColorStop(1, '#050611');
          ctx.fillStyle = bgG; ctx.fillRect(0, 0, W, H); ctx.restore();
        }

        const entryX = W * 0.64, entryY = H * 0.47;
        if (elapsed < 820) {
          const entryOpen = Math.max(0, Math.min(1, elapsed / 320)) * (elapsed > 580 ? (1 + (elapsed - 580) * 0.012) : 1);
          const entryAlpha = sceneAlpha * (elapsed < 660 ? 1 : Math.max(0, 1 - (elapsed - 660) / 160));
          drawWormhole(entryX, entryY, 295 * scale, elapsed * 0.005, entryOpen, entryAlpha, false);
          const diveRaw = Math.max(0, Math.min(1, (elapsed - 70) / 610));
          const diveEase = diveRaw < 0.5 ? 2 * diveRaw * diveRaw : 1 - Math.pow(-2 * diveRaw + 2, 2) / 2;
          const zX = W * 0.16 + diveEase * (entryX - W * 0.16 + 38 * scale);
          const zY = H * 0.68 - Math.sin(diveEase * Math.PI * 0.85) * 140 * scale + diveEase * (entryY - H * 0.68);
          const diveImg = (zoeWhFrames[0] && zoeWhFrames[0].complete && zoeWhFrames[0].naturalWidth > 0) ? zoeWhFrames[0] : zoeUltPoseImg;
          if (diveImg && diveImg.complete && diveImg.naturalWidth > 0 && elapsed >= 60 && elapsed < 700) {
            const rx = 295 * scale * 0.64 * entryOpen, ry = 295 * scale * entryOpen;
            const zScale = diveRaw < 0.65 ? (0.86 + diveRaw * 0.24) : Math.max(0.22, 1.02 - (diveRaw - 0.65) * 2.2);
            const dh = 620 * scale * zScale, dw = dh * (diveImg.naturalWidth / diveImg.naturalHeight);
            ctx.save(); ctx.beginPath(); ctx.rect(0, 0, entryX, H); ctx.ellipse(entryX, entryY, rx * 0.96, ry * 0.96, 0, 0, Math.PI * 2); ctx.clip();
            ctx.globalAlpha = entryAlpha * (diveRaw > 0.78 ? Math.max(0, 1 - (diveRaw - 0.78) / 0.22) : 1);
            ctx.translate(zX, zY); ctx.rotate(-0.08 + diveEase * 0.26); ctx.shadowColor = '#facc15'; ctx.shadowBlur = 18;
            ctx.drawImage(diveImg, -dw * 0.5, -dh * 0.5, dw, dh); ctx.restore();
          }
          drawWormhole(entryX, entryY, 295 * scale, elapsed * 0.005, entryOpen, entryAlpha, true);
        }

        if (elapsed >= 580 && elapsed < 1640) {
          const tunIn = Math.max(0, Math.min(1, (elapsed - 580) / 240));
          const tunOut = elapsed > 1420 ? Math.max(0, 1 - (elapsed - 1420) / 220) : 1;
          const tunAlpha = tunIn * tunOut;
          const swayX = Math.sin(elapsed * 0.0055) * 75 * scale, swayY = Math.cos(elapsed * 0.0042) * 44 * scale;
          const vpX = cx + swayX, vpY = cy + swayY;
          ctx.save(); ctx.globalAlpha = tunAlpha;
          const tBg = ctx.createRadialGradient(vpX, vpY, 12, vpX, vpY, W * 0.75);
          tBg.addColorStop(0, '#facc15'); tBg.addColorStop(0.18, '#8b5cf6'); tBg.addColorStop(0.55, '#1e1b4b'); tBg.addColorStop(1, '#04050e');
          ctx.fillStyle = tBg; ctx.fillRect(0, 0, W, H);
          const numRings = 22, tPhase = ((elapsed - 580) * 0.0024) % 1;
          for (let i = 0; i < numRings; i++) {
            const z = ((i / numRings) + (1 - tPhase)) % 1, depth = Math.max(0.06, z);
            const radius = (110 + Math.pow(1 - depth, 2.35) * 1450) * scale;
            const ringAlpha = Math.sin(depth * Math.PI) * 0.92 * tunAlpha;
            if (ringAlpha <= 0.02) continue;
            ctx.save(); ctx.globalAlpha = ringAlpha; ctx.translate(vpX + swayX * depth * 0.4, vpY + swayY * depth * 0.4);
            ctx.rotate((i % 2 === 0 ? 1 : -1) * elapsed * 0.0028 + i * 0.4);
            ctx.strokeStyle = i % 3 === 0 ? '#facc15' : (i % 2 === 0 ? '#8b5cf6' : '#e0f2fe');
            ctx.lineWidth = (2.5 + (1 - depth) * 7.5) * scale;
            ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
          }
          for (const st of zoeWarpStreaks) {
            st.z -= st.speed; if (st.z <= 0.05) st.z += 0.95;
            const r1 = (1 - st.z) * W * 0.72, r2 = Math.max(8, r1 - st.len * W * 0.55);
            ctx.save(); ctx.globalAlpha = tunAlpha * Math.min(1, (1 - st.z) * 1.5); ctx.strokeStyle = st.col;
            ctx.lineWidth = st.w * (1.4 - st.z * 0.6) * scale; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(vpX + Math.cos(st.angle) * r2, vpY + Math.sin(st.angle) * r2); ctx.lineTo(vpX + Math.cos(st.angle) * r1, vpY + Math.sin(st.angle) * r1); ctx.stroke(); ctx.restore();
          }
          for (const pg of zoePages) {
            pg.z -= pg.speed; pg.rot += pg.vrot; if (pg.z <= 0.08) pg.z += 0.92;
            const dist = (1 - pg.z) * W * 0.58 + 70 * scale;
            const px = vpX + Math.cos(pg.angle) * dist, py = vpY + Math.sin(pg.angle) * dist * 0.68, ps = pg.size * (0.45 + (1 - pg.z) * 1.15) * scale;
            ctx.save(); ctx.globalAlpha = tunAlpha * Math.sin(pg.z * Math.PI) * 0.85; ctx.translate(px, py); ctx.rotate(pg.rot);
            ctx.fillStyle = pg.gold ? '#fef3c7' : '#e0f2fe'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.6;
            ctx.fillRect(-ps * 0.55, -ps * 0.75, ps * 1.1, ps * 1.5); ctx.strokeRect(-ps * 0.55, -ps * 0.75, ps * 1.1, ps * 1.5); ctx.restore();
          }
          const tunImg = (zoeWhFrames[1] && zoeWhFrames[1].complete && zoeWhFrames[1].naturalWidth > 0) ? zoeWhFrames[1] : zoeUltPoseImg;
          if (tunImg && tunImg.complete && tunImg.naturalWidth > 0) {
            const surfP = (elapsed - 640) / 900;
            const zx = cx + Math.sin(surfP * Math.PI * 1.4) * 145 * scale, zy = cy + Math.cos(surfP * Math.PI * 1.8) * 58 * scale;
            akaliTrail.push({ x: zx - 45 * scale, y: zy + 20 * scale }); if (akaliTrail.length > 18) akaliTrail.shift();
            for (let i = 1; i < akaliTrail.length; i++) {
              const r = i / akaliTrail.length; ctx.save(); ctx.globalAlpha = r * 0.88 * tunAlpha; ctx.strokeStyle = i % 2 === 0 ? '#facc15' : '#c084fc';
              ctx.lineWidth = (8 + r * 34) * scale; ctx.lineCap = 'round';
              ctx.beginPath(); ctx.moveTo(akaliTrail[i - 1].x, akaliTrail[i - 1].y); ctx.lineTo(akaliTrail[i].x, akaliTrail[i].y); ctx.stroke(); ctx.restore();
            }
            const dh = (560 + Math.sin(surfP * Math.PI) * 120) * scale, dw = dh * (tunImg.naturalWidth / tunImg.naturalHeight);
            ctx.save(); ctx.globalAlpha = tunAlpha; ctx.translate(zx, zy); ctx.rotate(Math.sin(surfP * Math.PI * 2) * 0.16);
            ctx.shadowColor = '#facc15'; ctx.shadowBlur = 24; ctx.drawImage(tunImg, -dw * 0.5, -dh * 0.5, dw, dh); ctx.restore();
          }
          ctx.restore();
        }

        const exitX = W * 0.36, exitY = H * 0.49;
        if (elapsed >= 1460) {
          const exitOpen = elapsed < 2260 ? Math.max(0, Math.min(1, (elapsed - 1460) / 260)) : Math.max(0, 1 - (elapsed - 2260) / 520);
          drawWormhole(exitX, exitY, 310 * scale, -elapsed * 0.0055, exitOpen, sceneAlpha, false);
          drawWormhole(exitX, exitY, 310 * scale, -elapsed * 0.0055, exitOpen, sceneAlpha, true);
          if (elapsed >= 1480 && elapsed < 1940) {
            const swP = (elapsed - 1480) / 460;
            ctx.save(); ctx.globalAlpha = (1 - swP) * 0.85 * sceneAlpha; ctx.strokeStyle = '#facc15'; ctx.lineWidth = (12 - swP * 9) * scale;
            ctx.beginPath(); ctx.arc(exitX, exitY, (120 + swP * 680) * scale, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
          }
          const bOut = Math.min(1, (elapsed - 1500) / 440);
          const bubX = exitX + 430 * scale * bOut + Math.cos(elapsed * 0.005) * 20;
          const bubY = exitY - 210 * scale * bOut + Math.sin(elapsed * 0.006) * 16;
          ctx.save(); ctx.globalAlpha = sceneAlpha * 0.92;
          const bG = ctx.createRadialGradient(bubX - 6, bubY - 6, 3, bubX, bubY, 44 * scale);
          bG.addColorStop(0, '#e0f2fe'); bG.addColorStop(0.52, '#8b5cf6'); bG.addColorStop(1, 'rgba(139,92,246,0)');
          ctx.fillStyle = bG; ctx.beginPath(); ctx.arc(bubX, bubY, 44 * scale, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(bubX, bubY, 34 * scale, 0, Math.PI * 2); ctx.stroke(); ctx.restore();

          const emergeP = 1 - Math.pow(1 - Math.max(0, Math.min(1, (elapsed - 1480) / 420)), 3);
          const landX = exitX + emergeP * (W * 0.21) - outroP * 110 * scale;
          const landY = exitY - Math.sin(emergeP * Math.PI) * 70 * scale + Math.sin(elapsed * 0.007) * 14 * scale;
          const winkMix = Math.max(0, Math.min(1, (elapsed - 1900) / 180));
          const emImg = (zoeWhFrames[2] && zoeWhFrames[2].complete && zoeWhFrames[2].naturalWidth > 0) ? zoeWhFrames[2] : zoeUltPoseImg;
          const wkImg = (zoeWhFrames[3] && zoeWhFrames[3].complete && zoeWhFrames[3].naturalWidth > 0) ? zoeWhFrames[3] : zoeUltPoseImg;
          if (emImg && emImg.complete && emImg.naturalWidth > 0 && winkMix < 0.99) {
            const dh = 740 * scale * (0.36 + 0.64 * emergeP), dw = dh * (emImg.naturalWidth / emImg.naturalHeight);
            ctx.save(); ctx.globalAlpha = sceneAlpha * (1 - winkMix); ctx.translate(landX, landY); ctx.rotate((1 - emergeP) * -0.45);
            ctx.shadowColor = '#facc15'; ctx.shadowBlur = 22; ctx.drawImage(emImg, -dw * 0.5, -dh * 0.5, dw, dh); ctx.restore();
          }
          if (wkImg && wkImg.complete && wkImg.naturalWidth > 0 && winkMix > 0.01) {
            const dh = 760 * scale * (0.94 + 0.06 * winkMix - outroP * 0.14), dw = dh * (wkImg.naturalWidth / wkImg.naturalHeight);
            ctx.save(); ctx.globalAlpha = sceneAlpha * winkMix; ctx.translate(landX + 18 * scale, landY); ctx.rotate(Math.sin(elapsed * 0.004) * 0.035);
            ctx.shadowColor = '#facc15'; ctx.shadowBlur = 24; ctx.drawImage(wkImg, -dw * 0.5, -dh * 0.5, dw, dh); ctx.restore();
          }
        }

        if (elapsed < 720 || elapsed > 1440) {
          for (const s of items) {
            if (elapsed < s.delay) continue; s.x += s.vx * 0.45; s.y += s.vy; s.rot += s.vrot; if (s.x > W + 40) s.x = -30;
            drawPolarisStar(s.x, s.y, s.size, s.rot, s.col, sceneAlpha * 0.9);
          }
        }
        if (elapsed >= 1220 && elapsed <= 1580) {
          const fp = Math.sin(((elapsed - 1220) / 360) * Math.PI);
          if (fp > 0.01) {
            const fG = ctx.createRadialGradient(cx, cy, 24, cx, cy, W * 0.9);
            fG.addColorStop(0, 'rgba(255,255,255,' + (0.98 * fp).toFixed(3) + ')'); fG.addColorStop(0.38, 'rgba(250,204,21,' + (0.72 * fp).toFixed(3) + ')');
            fG.addColorStop(0.75, 'rgba(139,92,246,' + (0.46 * fp).toFixed(3) + ')'); fG.addColorStop(1, 'rgba(30,27,75,0)');
            ctx.fillStyle = fG; ctx.fillRect(0, 0, W, H);
          }
        }
      } else if (fx === 'heartsteel-kayn') {
        const introP = Math.max(0, Math.min(1, elapsed / 320));
        const slash1P = elapsed >= 800 ? Math.max(0, Math.min(1, (elapsed - 800) / 360)) : 0;
        const slash2P = elapsed >= 940 ? Math.max(0, Math.min(1, (elapsed - 940) / 360)) : 0;
        const outroP = elapsed > 1680 ? Math.max(0, Math.min(1, (elapsed - 1680) / 680)) : 0;
        const sceneAlpha = elapsed < 240 ? introP : (1 - outroP);
        if (sceneAlpha > 0.005) {
          ctx.save(); ctx.globalAlpha = sceneAlpha;
          const bgG = ctx.createLinearGradient(0, 0, W, H);
          bgG.addColorStop(0, '#041222'); bgG.addColorStop(0.5, '#090b16'); bgG.addColorStop(1, '#220612');
          ctx.fillStyle = bgG; ctx.fillRect(0, 0, W, H);
          const bw = W / 30;
          for (let i = 0; i < 30; i++) {
            const bh = (26 + (slash1P > 0 ? 78 : 28)) * (0.25 + 0.75 * Math.abs(Math.sin(elapsed * 0.018 + i * 0.5))) * sceneAlpha;
            ctx.fillStyle = i % 2 === 0 ? '#00f0ff' : '#ff1e56'; ctx.fillRect(i * bw + 3, H - bh, bw - 6, bh);
          }
          ctx.restore();
        }
        const lungeP = 1 - Math.pow(1 - Math.min(1, elapsed / 380), 3);
        const scale = Math.min(W / 1920, H / 1080);
        const kaynX = cx + (1 - lungeP) * 200 - outroP * 140;
        const kaynY = cy + 16 * scale;
        if (kaynUltPoseImg.complete && kaynUltPoseImg.naturalWidth > 0 && sceneAlpha > 0.01) {
          const dh = 840 * scale * (0.72 + lungeP * 0.34); const dw = dh * (kaynUltPoseImg.naturalWidth / kaynUltPoseImg.naturalHeight);
          ctx.save(); ctx.globalAlpha = sceneAlpha; ctx.translate(kaynX, kaynY);
          ctx.shadowColor = elapsed > 940 ? '#ff1e56' : '#00f0ff'; ctx.shadowBlur = 24 + slash1P * 20;
          ctx.drawImage(kaynUltPoseImg, -dw * 0.5, -dh * 0.52, dw, dh); ctx.restore();
        }
        const slashEnv = elapsed < 1580 ? 1 : Math.max(0, 1 - (elapsed - 1580) / 540);
        for (const [ang, sp, col] of [[-0.46, slash1P, '#00f0ff'], [0.46, slash2P, '#ff1e56']]) {
          if (slashEnv <= 0.01 || sp <= 0.01) continue;
          ctx.save(); ctx.globalAlpha = slashEnv; ctx.translate(cx, cy); ctx.rotate(ang);
          const span = 1400 * Math.min(1, sp), sx = -700, th = 56 * scale;
          ctx.fillStyle = '#ffffff'; ctx.shadowColor = col; ctx.shadowBlur = 24;
          ctx.beginPath(); ctx.moveTo(sx, 0); ctx.quadraticCurveTo(sx + span * 0.5, -th, sx + span, 0); ctx.quadraticCurveTo(sx + span * 0.5, th * 0.45, sx, 0); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.stroke(); ctx.restore();
        }
        for (const s of items) {
          if (elapsed < s.delay) continue; s.x += s.vx; s.y += s.vy; s.rot += s.vrot;
          drawPolarisStar(s.x, s.y, s.size, s.rot, s.col, sceneAlpha * 0.9);
        }
        if (elapsed >= 980 && elapsed <= 1360) {
          const fp = Math.sin(((elapsed - 980) / 380) * Math.PI);
          if (fp > 0.01) {
            const fG = ctx.createRadialGradient(cx, cy, 20, cx, cy, W * 0.84);
            fG.addColorStop(0, 'rgba(255,255,255,' + (0.94 * fp).toFixed(3) + ')'); fG.addColorStop(0.38, 'rgba(0,240,255,' + (0.58 * fp).toFixed(3) + ')'); fG.addColorStop(0.72, 'rgba(255,30,86,' + (0.45 * fp).toFixed(3) + ')'); fG.addColorStop(1, 'rgba(9,11,22,0)');
            ctx.fillStyle = fG; ctx.fillRect(0, 0, W, H);
          }
        }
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
    }, fx === 'winterblessed-senna' ? 3400 : fx === 'arcanist-zoe' ? 2850 : (fx === 'kda-all-out' || fx === 'heartsteel-kayn') ? 2650 : (fx === 'pandemonium-kindred' || fx === 'pool-party-gangplank' || fx === 'coven-mel') ? 2150 : 1850);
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
