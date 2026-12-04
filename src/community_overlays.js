/**
 * Community & Broadcast OBS Overlays for OmniGrid Studio:
 *  1. /labels      — Stream-Labels & Event-List (?layout=bar|list)
 *  2. /emote-wall  — Animated 7TV/BTTV/FFZ/Twitch Emote-Wall & Kappagen bursts
 *  3. /webcam-frame — Theme-synced, audio- & alert-reactive Webcam Frame (?shape=rounded|rect|circle)
 *  4. /subathon    — Subathon / Marathon Auto-Timer (+time on Sub/Follow/Bits)
 *  5. /hype-train  — Live Twitch EventSub Hype Train Progress Bar
 *  6. /viewers     — Multistream Live Viewer Counter (Twitch + YouTube + TikTok)
 *  7. /socials     — Animated Social-Rotator Badge
 */

const OBS_LABELS_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="UTF-8" />
<title>OmniGrid Stream-Labels & Event-List</title>
<style>
  :root {
    --lb-primary: #a855f7;
    --lb-secondary: #38bdf8;
    --lb-bg1: rgba(12, 16, 30, 0.9);
    --lb-bg2: rgba(18, 24, 42, 0.94);
    --lb-text: #f8fafc;
    --lb-muted: #94a3b8;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 100%; height: 100%; background: transparent; overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, sans-serif;
    color: var(--lb-text);
  }
  .bar-grid {
    display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; padding: 8px;
  }
  .label-card {
    background: linear-gradient(145deg, var(--lb-bg1), var(--lb-bg2));
    border: 1.5px solid color-mix(in srgb, var(--lb-primary) 55%, transparent);
    border-radius: 12px; padding: 9px 12px;
    box-shadow: 0 6px 18px rgba(0,0,0,0.42);
    min-width: 0;
  }
  .label-k {
    font-size: 10px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase;
    color: var(--lb-secondary); margin-bottom: 3px; white-space: nowrap;
  }
  .label-v {
    font-size: 15px; font-weight: 800; color: var(--lb-text);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .event-list {
    display: flex; flex-direction: column; gap: 6px; padding: 8px;
  }
  .ev-row {
    display: flex; align-items: center; justify-content: space-between; gap: 10px;
    background: linear-gradient(135deg, var(--lb-bg1), var(--lb-bg2));
    border: 1px solid color-mix(in srgb, var(--lb-primary) 45%, transparent);
    border-left: 3.5px solid var(--lb-secondary);
    border-radius: 10px; padding: 7px 12px;
    font-size: 13px; font-weight: 700;
    animation: fadeIn 0.25s ease-out;
  }
  .ev-type { font-size: 10px; font-weight: 800; text-transform: uppercase; color: var(--lb-secondary); padding: 2px 7px; border-radius: 999px; background: rgba(255,255,255,0.08); }
  @keyframes fadeIn { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: translateY(0); } }
</style>
</head>
<body>
  <div id="root"></div>
<script>
(() => {
  const layout = (new URLSearchParams(location.search).get('layout') || 'bar').toLowerCase();
  const root = document.getElementById('root');
  let state = {
    latestFollow: '—',
    latestSub: '—',
    latestRaid: '—',
    latestBits: '—',
    recentEvents: []
  };

  function applyTheme(pack) {
    const s = document.documentElement.style;
    if (!pack || !pack.colors) {
      s.setProperty('--lb-primary', '#a855f7');
      s.setProperty('--lb-secondary', '#38bdf8');
      return;
    }
    s.setProperty('--lb-primary', pack.colors.primary || '#a855f7');
    s.setProperty('--lb-secondary', pack.colors.secondary || '#38bdf8');
    if (pack.colors.bgStart) s.setProperty('--lb-bg1', pack.colors.bgStart);
    if (pack.colors.bgEnd) s.setProperty('--lb-bg2', pack.colors.bgEnd);
  }

  function render() {
    root.innerHTML = '';
    if (layout === 'list') {
      const wrap = document.createElement('div');
      wrap.className = 'event-list';
      const list = (state.recentEvents || []).slice(0, 6);
      if (!list.length) {
        const empty = document.createElement('div');
        empty.className = 'ev-row';
        empty.textContent = '✨ Warte auf Live-Events (Follow, Sub, Raid, Bits)...';
        wrap.appendChild(empty);
      } else {
        list.forEach((ev) => {
          const row = document.createElement('div');
          row.className = 'ev-row';
          const left = document.createElement('span');
          left.textContent = (ev.author || 'Viewer') + (ev.summary ? ' — ' + ev.summary : '');
          const right = document.createElement('span');
          right.className = 'ev-type';
          right.textContent = String(ev.type || 'EVENT').toUpperCase();
          row.append(left, right);
          wrap.appendChild(row);
        });
      }
      root.appendChild(wrap);
      return;
    }
    const grid = document.createElement('div');
    grid.className = 'bar-grid';
    const items = [
      ['💜 LETZTER FOLLOWER', state.latestFollow || '—'],
      ['⭐ LETZTER SUB', state.latestSub || '—'],
      ['🚀 LETZTER RAID', state.latestRaid || '—'],
      ['🪙 LETZTE BITS / PUNKTE', state.latestBits || '—']
    ];
    items.forEach(([k, v]) => {
      const card = document.createElement('div');
      card.className = 'label-card';
      const ke = document.createElement('div'); ke.className = 'label-k'; ke.textContent = k;
      const ve = document.createElement('div'); ve.className = 'label-v'; ve.textContent = v;
      card.append(ke, ve);
      grid.appendChild(card);
    });
    root.appendChild(grid);
  }

  function connect() {
    const ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'champion-theme') applyTheme(msg.data);
        if (msg.type === 'stream-labels' && msg.data) { state = { ...state, ...msg.data }; render(); }
      } catch (e) {}
    };
    ws.onclose = () => setTimeout(connect, 2500);
  }
  render();
  connect();
})();
</script>
</body>
</html>`;

const OBS_EMOTE_WALL_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="UTF-8" />
<title>OmniGrid Emote-Wall & Kappagen</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1920px; height: 1080px; background: transparent; overflow: hidden;
    position: relative; pointer-events: none;
  }
  .ew-item {
    position: absolute;
    will-change: transform, opacity;
    filter: drop-shadow(0 6px 14px rgba(0,0,0,0.45));
  }
</style>
</head>
<body>
<script>
(() => {
  const styleMode = (new URLSearchParams(location.search).get('style') || 'float').toLowerCase();
  const active = [];
  const recentUrls = [];
  const MAX_ITEMS = 64;

  function spawnEmote(url, burst = false) {
    if (!url || active.length >= MAX_ITEMS) return;
    const img = document.createElement('img');
    img.src = url;
    img.className = 'ew-item';
    const size = burst ? (56 + Math.random() * 44) : (48 + Math.random() * 32);
    img.style.width = size + 'px';
    img.style.height = 'auto';
    document.body.appendChild(img);

    const isFountain = burst || styleMode === 'fountain';
    const isRain = !burst && styleMode === 'rain';
    const obj = {
      el: img,
      x: burst ? (960 + (Math.random() - 0.5) * 420) : (80 + Math.random() * 1760),
      y: isRain ? -80 : (isFountain ? 1090 : (940 + Math.random() * 120)),
      vx: burst ? ((Math.random() - 0.5) * 14) : ((Math.random() - 0.5) * 3.4),
      vy: isRain ? (3.5 + Math.random() * 4.5) : (isFountain ? -(13 + Math.random() * 10) : -(2.6 + Math.random() * 2.8)),
      g: isFountain ? 0.28 : 0,
      rot: (Math.random() - 0.5) * 24,
      vrot: (Math.random() - 0.5) * 2.6,
      born: performance.now(),
      life: burst ? (3400 + Math.random() * 1400) : (4200 + Math.random() * 1800)
    };
    active.push(obj);
  }

  function triggerBurst(urls) {
    const pool = (urls && urls.length) ? urls : recentUrls;
    if (!pool.length) return;
    for (let i = 0; i < 22; i++) {
      const u = pool[i % pool.length];
      setTimeout(() => spawnEmote(u, true), i * 35);
    }
  }

  function tick(now) {
    for (let i = active.length - 1; i >= 0; i--) {
      const p = active[i];
      const age = now - p.born;
      if (age >= p.life) {
        p.el.remove();
        active.splice(i, 1);
        continue;
      }
      p.vy += p.g;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      const t = age / p.life;
      const alpha = t < 0.1 ? (t / 0.1) : (t > 0.78 ? Math.max(0, (1 - t) / 0.22) : 1);
      const scale = t < 0.12 ? (0.4 + (t / 0.12) * 0.6) : 1;
      p.el.style.opacity = alpha.toFixed(3);
      p.el.style.transform = 'translate3d(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px,0) rotate(' + p.rot.toFixed(1) + 'deg) scale(' + scale.toFixed(2) + ')';
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  function connect() {
    const ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'chat' && Array.isArray(msg.data?.tokens)) {
          let spawned = 0;
          for (const tok of msg.data.tokens) {
            if (tok && tok.type === 'emote' && tok.url) {
              if (!recentUrls.includes(tok.url)) {
                recentUrls.unshift(tok.url);
                if (recentUrls.length > 24) recentUrls.pop();
              }
              if (spawned < 5) {
                spawnEmote(tok.url, false);
                spawned++;
              }
            }
          }
        }
        if (msg.type === 'alert' || msg.type === 'emote-burst') {
          triggerBurst(msg.data?.urls);
        }
      } catch (e) {}
    };
    ws.onclose = () => setTimeout(connect, 2500);
  }
  connect();
})();
</script>
</body>
</html>`;

const OBS_WEBCAM_FRAME_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="UTF-8" />
<title>OmniGrid Animierter Webcam-Rahmen</title>
<style>
  :root {
    --wc-primary: #a855f7;
    --wc-secondary: #38bdf8;
    --wc-tertiary: #ec4899;
    --wc-radius: 18px;
    --wc-pulse: 0;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 100%; height: 100%; background: transparent; overflow: hidden;
    padding: 14px;
  }
  .frame {
    position: relative;
    width: 100%; height: 100%;
    border-radius: var(--wc-radius);
    border: 4px solid var(--wc-primary);
    box-shadow:
      0 0 calc(16px + var(--wc-pulse) * 26px) color-mix(in srgb, var(--wc-primary) 72%, transparent),
      inset 0 0 calc(14px + var(--wc-pulse) * 22px) color-mix(in srgb, var(--wc-secondary) 55%, transparent);
    transition: border-color 0.25s ease;
  }
  .frame.shape-rect { --wc-radius: 4px; }
  .frame.shape-circle { --wc-radius: 50%; }
  .frame::before {
    content: "";
    position: absolute; inset: -6px;
    border-radius: calc(var(--wc-radius) + 4px);
    border: 2px solid color-mix(in srgb, var(--wc-secondary) 65%, transparent);
    opacity: 0.75;
    animation: borderBreath 3.2s ease-in-out infinite;
    pointer-events: none;
  }
  .corner-dot {
    position: absolute; width: 16px; height: 16px;
    border: 3px solid var(--wc-secondary);
    pointer-events: none;
  }
  .frame.shape-circle .corner-dot { display: none; }
  .c-tl { top: -3px; left: -3px; border-right: 0; border-bottom: 0; border-radius: 6px 0 0 0; }
  .c-tr { top: -3px; right: -3px; border-left: 0; border-bottom: 0; border-radius: 0 6px 0 0; }
  .c-bl { bottom: -3px; left: -3px; border-right: 0; border-top: 0; border-radius: 0 0 0 6px; }
  .c-br { bottom: -3px; right: -3px; border-left: 0; border-top: 0; border-radius: 0 0 6px 0; }
  .frame.alert-flash {
    border-color: #facc15 !important;
    box-shadow: 0 0 42px rgba(250, 204, 21, 0.9), inset 0 0 28px rgba(250, 204, 21, 0.65) !important;
  }
  @keyframes borderBreath {
    0%, 100% { opacity: 0.45; transform: scale(1); }
    50% { opacity: 0.95; transform: scale(1.006); }
  }
</style>
</head>
<body>
  <div class="frame" id="wcFrame">
    <span class="corner-dot c-tl"></span>
    <span class="corner-dot c-tr"></span>
    <span class="corner-dot c-bl"></span>
    <span class="corner-dot c-br"></span>
  </div>
<script>
(() => {
  const shape = (new URLSearchParams(location.search).get('shape') || 'rounded').toLowerCase();
  const frame = document.getElementById('wcFrame');
  if (shape === 'rect') frame.classList.add('shape-rect');
  if (shape === 'circle') frame.classList.add('shape-circle');

  function applyTheme(pack) {
    const s = document.documentElement.style;
    if (!pack || !pack.colors) {
      s.setProperty('--wc-primary', '#a855f7');
      s.setProperty('--wc-secondary', '#38bdf8');
      s.setProperty('--wc-tertiary', '#ec4899');
      return;
    }
    s.setProperty('--wc-primary', pack.colors.primary || '#a855f7');
    s.setProperty('--wc-secondary', pack.colors.secondary || '#38bdf8');
    s.setProperty('--wc-tertiary', pack.colors.tertiary || '#ec4899');
  }

  let flashTimer = null;
  function connect() {
    const ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'champion-theme') applyTheme(msg.data);
        if (msg.type === 'audio-eq' && msg.data) {
          const lvl = Math.max(0, Math.min(1, Number(msg.data.level || 0)));
          document.documentElement.style.setProperty('--wc-pulse', lvl.toFixed(3));
        }
        if (msg.type === 'alert') {
          frame.classList.add('alert-flash');
          clearTimeout(flashTimer);
          flashTimer = setTimeout(() => frame.classList.remove('alert-flash'), 1800);
        }
      } catch (e) {}
    };
    ws.onclose = () => setTimeout(connect, 2500);
  }
  connect();
})();
</script>
</body>
</html>`;

const OBS_SUBATHON_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="UTF-8" />
<title>OmniGrid Subathon-Timer</title>
<style>
  :root {
    --st-primary: #a855f7;
    --st-secondary: #38bdf8;
    --st-bg1: rgba(12, 16, 30, 0.94);
    --st-bg2: rgba(18, 22, 42, 0.96);
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 100%; height: 100%; background: transparent; overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, sans-serif;
    color: #f8fafc; padding: 10px;
  }
  .card {
    position: relative;
    background: linear-gradient(145deg, var(--st-bg1), var(--st-bg2));
    border: 2px solid color-mix(in srgb, var(--st-primary) 70%, transparent);
    border-radius: 16px; padding: 14px 20px;
    box-shadow: 0 10px 30px rgba(0,0,0,0.5), 0 0 22px color-mix(in srgb, var(--st-primary) 28%, transparent);
    text-align: center;
  }
  .title { font-size: 12px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: var(--st-secondary); }
  .clock {
    font-size: 52px; font-weight: 900; font-variant-numeric: tabular-nums;
    letter-spacing: 0.04em; margin: 4px 0;
    text-shadow: 0 0 20px color-mix(in srgb, var(--st-secondary) 45%, transparent);
  }
  .meta { font-size: 11.5px; color: #cbd5e1; font-weight: 600; }
  .pop {
    position: absolute; right: 16px; top: 10px;
    font-size: 13px; font-weight: 900; color: #4ade80;
    background: rgba(16, 185, 129, 0.2); border: 1px solid #4ade80;
    padding: 2px 9px; border-radius: 999px;
    opacity: 0; transform: translateY(8px);
    transition: opacity 0.25s, transform 0.25s;
  }
  .pop.show { opacity: 1; transform: translateY(0); }
</style>
</head>
<body>
  <div class="card">
    <div class="pop" id="stPop">+02:00</div>
    <div class="title" id="stTitle">⏱️ SUBATHON TIMER</div>
    <div class="clock" id="stClock">01:00:00</div>
    <div class="meta" id="stMeta">Sub +2m • Follow +30s • Pause</div>
  </div>
<script>
(() => {
  const titleEl = document.getElementById('stTitle');
  const clockEl = document.getElementById('stClock');
  const metaEl = document.getElementById('stMeta');
  const popEl = document.getElementById('stPop');
  let state = { title: '⏱️ SUBATHON TIMER', running: false, remainingSec: 3600, endAt: 0, subAddSec: 120, followAddSec: 30, lastBonusLabel: '' };
  let popTimer = null;

  function fmt(sec) {
    const s = Math.max(0, Math.floor(sec));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    return [h, m, r].map((v) => String(v).padStart(2, '0')).join(':');
  }

  function applyTheme(pack) {
    const s = document.documentElement.style;
    if (!pack || !pack.colors) return;
    s.setProperty('--st-primary', pack.colors.primary || '#a855f7');
    s.setProperty('--st-secondary', pack.colors.secondary || '#38bdf8');
  }

  function render() {
    titleEl.textContent = state.title || '⏱️ SUBATHON TIMER';
    const subM = Math.round((state.subAddSec || 120) / 60);
    const folS = Number(state.followAddSec || 30);
    metaEl.textContent = (state.running ? '🟢 LÄUFT' : '⏸️ PAUSIERT') + ' • Sub +' + subM + 'm • Follow +' + folS + 's';
    if (state.lastBonusLabel && state.lastBonusAt && Date.now() - state.lastBonusAt < 4500) {
      popEl.textContent = state.lastBonusLabel;
      popEl.classList.add('show');
      clearTimeout(popTimer);
      popTimer = setTimeout(() => popEl.classList.remove('show'), 3200);
    }
  }

  setInterval(() => {
    let rem = Number(state.remainingSec || 0);
    if (state.running && state.endAt) {
      rem = Math.max(0, Math.ceil((state.endAt - Date.now()) / 1000));
    }
    clockEl.textContent = fmt(rem);
  }, 250);

  function connect() {
    const ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'champion-theme') applyTheme(msg.data);
        if (msg.type === 'subathon' && msg.data) { state = { ...state, ...msg.data }; render(); }
      } catch (e) {}
    };
    ws.onclose = () => setTimeout(connect, 2500);
  }
  render();
  connect();
})();
</script>
</body>
</html>`;

const OBS_HYPE_TRAIN_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="UTF-8" />
<title>OmniGrid Hype Train Overlay</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 100%; height: 100%; background: transparent; overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, sans-serif;
    color: #fff; padding: 10px;
  }
  .ht-card {
    background: linear-gradient(135deg, rgba(24, 10, 44, 0.95), rgba(45, 12, 60, 0.96));
    border: 2px solid #c084fc;
    border-radius: 16px; padding: 12px 18px;
    box-shadow: 0 10px 30px rgba(0,0,0,0.55), 0 0 26px rgba(192,132,252,0.45);
    opacity: 0; transform: translateY(-16px) scale(0.96);
    transition: opacity 0.35s, transform 0.35s;
  }
  .ht-card.visible { opacity: 1; transform: translateY(0) scale(1); }
  .ht-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
  .ht-title { font-size: 16px; font-weight: 900; letter-spacing: 0.05em; }
  .ht-lvl { font-size: 13px; font-weight: 900; padding: 3px 10px; border-radius: 999px; background: linear-gradient(90deg, #f59e0b, #ec4899); color: #090d16; }
  .bar-bg { width: 100%; height: 16px; border-radius: 999px; background: rgba(255,255,255,0.12); overflow: hidden; }
  .bar-fill { height: 100%; width: 0%; background: linear-gradient(90deg, #a855f7, #ec4899, #f59e0b); transition: width 0.4s ease; }
  .ht-sub { display: flex; justify-content: space-between; margin-top: 6px; font-size: 11.5px; color: #e9d5ff; font-weight: 700; }
</style>
</head>
<body>
  <div class="ht-card" id="htCard">
    <div class="ht-top">
      <div class="ht-title">🚂 HYPE TRAIN AKTIV!</div>
      <div class="ht-lvl" id="htLvl">LEVEL 1</div>
    </div>
    <div class="bar-bg"><div class="bar-fill" id="htFill"></div></div>
    <div class="ht-sub"><span id="htPct">0%</span><span id="htTime">Live via EventSub</span></div>
  </div>
<script>
(() => {
  const card = document.getElementById('htCard');
  const lvlEl = document.getElementById('htLvl');
  const fillEl = document.getElementById('htFill');
  const pctEl = document.getElementById('htPct');
  const timeEl = document.getElementById('htTime');
  const demo = new URLSearchParams(location.search).get('demo') === '1';
  let hideTimer = null;

  function render(ht) {
    if (!ht || ht.phase === 'end') {
      if (ht && ht.phase === 'end') {
        lvlEl.textContent = 'ENDED LVL ' + (ht.level || 1);
        fillEl.style.width = '100%';
        clearTimeout(hideTimer);
        hideTimer = setTimeout(() => card.classList.remove('visible'), 5000);
      } else {
        card.classList.remove('visible');
      }
      return;
    }
    clearTimeout(hideTimer);
    const goal = Math.max(1, Number(ht.goal || 100));
    const prog = Math.max(0, Number(ht.progress || 0));
    const pct = Math.min(100, Math.round((prog / goal) * 100));
    lvlEl.textContent = 'LEVEL ' + (ht.level || 1);
    fillEl.style.width = pct + '%';
    pctEl.textContent = pct + '% (' + prog + ' / ' + goal + ')';
    timeEl.textContent = ht.expiresAt ? ('Bis ' + new Date(ht.expiresAt).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })) : 'Live via EventSub';
    card.classList.add('visible');
  }

  if (demo) render({ phase: 'progress', level: 3, progress: 72, goal: 100 });

  function connect() {
    const ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'hype-train') render(msg.data);
      } catch (e) {}
    };
    ws.onclose = () => setTimeout(connect, 2500);
  }
  connect();
})();
</script>
</body>
</html>`;

const OBS_VIEWERS_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="UTF-8" />
<title>OmniGrid Multistream Viewer-Counter</title>
<style>
  :root { --vw-primary: #a855f7; --vw-secondary: #38bdf8; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 100%; height: 100%; background: transparent; overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, sans-serif;
    color: #f8fafc; padding: 8px;
  }
  .pill {
    display: inline-flex; align-items: center; gap: 12px;
    background: linear-gradient(135deg, rgba(12, 16, 30, 0.92), rgba(20, 26, 46, 0.94));
    border: 1.5px solid color-mix(in srgb, var(--vw-primary) 65%, transparent);
    border-radius: 999px; padding: 8px 16px;
    box-shadow: 0 8px 22px rgba(0,0,0,0.45);
  }
  .total { font-size: 20px; font-weight: 900; font-variant-numeric: tabular-nums; display: inline-flex; align-items: center; gap: 6px; }
  .dot { width: 9px; height: 9px; border-radius: 50%; background: #ef4444; box-shadow: 0 0 10px #ef4444; }
  .split { display: inline-flex; gap: 8px; font-size: 12.5px; font-weight: 700; color: #cbd5e1; border-left: 1px solid rgba(255,255,255,0.14); padding-left: 10px; }
</style>
</head>
<body>
  <div class="pill">
    <div class="total"><span class="dot"></span><span id="vwTotal">0</span></div>
    <div class="split">
      <span style="color:#c084fc;">🟣 <span id="vwTw">0</span></span>
      <span style="color:#f87171;">🔴 <span id="vwYt">0</span></span>
      <span style="color:#38bdf8;">🎵 <span id="vwTt">0</span></span>
    </div>
  </div>
<script>
(() => {
  const elTot = document.getElementById('vwTotal');
  const elTw = document.getElementById('vwTw');
  const elYt = document.getElementById('vwYt');
  const elTt = document.getElementById('vwTt');

  function update(st) {
    if (!st) return;
    const tw = Number(st.twitch?.viewers || 0);
    const yt = Number(st.youtube?.viewers || 0);
    const tt = Number(st.tiktok?.viewers || 0);
    elTw.textContent = tw;
    elYt.textContent = yt;
    elTt.textContent = tt;
    elTot.textContent = tw + yt + tt;
  }

  function connect() {
    const ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'champion-theme' && msg.data?.colors) {
          document.documentElement.style.setProperty('--vw-primary', msg.data.colors.primary || '#a855f7');
        }
        if (msg.type === 'status') update(msg.data);
      } catch (e) {}
    };
    ws.onclose = () => setTimeout(connect, 2500);
  }
  connect();
})();
</script>
</body>
</html>`;

const OBS_SOCIALS_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="UTF-8" />
<title>OmniGrid Social-Rotator</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 100%; height: 100%; background: transparent; overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, sans-serif;
    color: #fff; padding: 8px;
  }
  .soc-pill {
    display: inline-flex; align-items: center; gap: 12px;
    background: linear-gradient(135deg, rgba(12, 16, 30, 0.94), rgba(22, 26, 46, 0.95));
    border: 2px solid var(--soc-col, #a855f7);
    border-radius: 14px; padding: 10px 18px;
    box-shadow: 0 8px 24px rgba(0,0,0,0.48), 0 0 18px color-mix(in srgb, var(--soc-col, #a855f7) 35%, transparent);
    transition: opacity 0.35s, transform 0.35s;
  }
  .soc-pill.swap { opacity: 0; transform: translateY(8px); }
  .soc-ico { font-size: 24px; }
  .soc-net { font-size: 10px; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; color: var(--soc-col, #38bdf8); }
  .soc-handle { font-size: 17px; font-weight: 900; }
</style>
</head>
<body>
  <div class="soc-pill" id="socPill">
    <span class="soc-ico" id="socIco">💬</span>
    <div>
      <div class="soc-net" id="socNet">DISCORD</div>
      <div class="soc-handle" id="socHandle">!discord</div>
    </div>
  </div>
<script>
(() => {
  const pill = document.getElementById('socPill');
  const icoEl = document.getElementById('socIco');
  const netEl = document.getElementById('socNet');
  const handleEl = document.getElementById('socHandle');
  let items = [
    { icon: '💬', network: 'DISCORD', handle: '!discord', color: '#5865f2' },
    { icon: '🟣', network: 'TWITCH', handle: 'twitch.tv/deinkanal', color: '#9146ff' },
    { icon: '🔴', network: 'YOUTUBE', handle: '@DeinKanal', color: '#ff0033' },
    { icon: '🎵', network: 'TIKTOK', handle: '@deinkanal', color: '#00f2fe' }
  ];
  let idx = 0;

  function show(i) {
    if (!items.length) return;
    const it = items[i % items.length];
    pill.classList.add('swap');
    setTimeout(() => {
      pill.style.setProperty('--soc-col', it.color || '#a855f7');
      icoEl.textContent = it.icon || '🌐';
      netEl.textContent = it.network || 'SOCIAL';
      handleEl.textContent = it.handle || '';
      pill.classList.remove('swap');
    }, 260);
  }

  setInterval(() => {
    idx = (idx + 1) % Math.max(1, items.length);
    show(idx);
  }, 6500);

  function connect() {
    const ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'socials' && Array.isArray(msg.data?.items) && msg.data.items.length) {
          items = msg.data.items;
          idx = 0;
          show(0);
        }
      } catch (e) {}
    };
    ws.onclose = () => setTimeout(connect, 2500);
  }
  show(0);
  connect();
})();
</script>
</body>
</html>`;

module.exports = {
  OBS_LABELS_HTML,
  OBS_EMOTE_WALL_HTML,
  OBS_WEBCAM_FRAME_HTML,
  OBS_SUBATHON_HTML,
  OBS_HYPE_TRAIN_HTML,
  OBS_VIEWERS_HTML,
  OBS_SOCIALS_HTML
};
