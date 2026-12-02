/**
 * Modular OBS Overlays for:
 *  1. Shoutout Overlay (/shoutout) — !so @user & Auto-Clip on Raids
 *  2. Starting Soon / BRB / Stream-Ending Screens (/stream-screen?mode=starting|brb|ending)
 */

const OBS_SHOUTOUT_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>OmniGrid Shoutout Overlay</title>
<style>
  :root {
    --so-primary: #a855f7;
    --so-secondary: #38bdf8;
    --so-bg1: rgba(15, 18, 34, 0.94);
    --so-bg2: rgba(10, 12, 24, 0.97);
    --so-text: #f8fafc;
    --so-muted: #cbd5e1;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 100%; height: 100%;
    background: transparent;
    overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, sans-serif;
    color: var(--so-text);
  }
  .wrap {
    width: 100%; height: 100%;
    display: flex; align-items: center; justify-content: center;
    padding: 12px;
  }
  .card {
    width: 100%; max-width: 740px;
    border-radius: 18px;
    background: linear-gradient(145deg, var(--so-bg1), var(--so-bg2));
    border: 2px solid color-mix(in srgb, var(--so-primary) 75%, transparent);
    box-shadow: 0 18px 50px rgba(0, 0, 0, 0.65), 0 0 28px color-mix(in srgb, var(--so-primary) 35%, transparent);
    overflow: hidden;
    opacity: 0;
    transform: translateY(28px) scale(0.95);
    transition: opacity 0.42s cubic-bezier(.22,1,.36,1), transform 0.42s cubic-bezier(.22,1,.36,1);
    pointer-events: none;
  }
  .card.visible {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
  .header {
    display: flex; align-items: center; gap: 14px;
    padding: 14px 18px;
    background: linear-gradient(90deg, color-mix(in srgb, var(--so-primary) 28%, transparent), color-mix(in srgb, var(--so-secondary) 16%, transparent));
    border-bottom: 1px solid rgba(255,255,255,0.1);
  }
  .avatar {
    width: 62px; height: 62px; border-radius: 50%;
    object-fit: cover; flex-shrink: 0;
    border: 2.5px solid var(--so-secondary);
    box-shadow: 0 0 16px color-mix(in srgb, var(--so-secondary) 55%, transparent);
    background: rgba(30,41,59,0.9);
    display: flex; align-items: center; justify-content: center;
    font-size: 26px; font-weight: 800; color: #fff;
  }
  .meta { min-width: 0; flex: 1; }
  .badge {
    display: inline-flex; align-items: center; gap: 6px;
    font-size: 11px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase;
    padding: 3px 9px; border-radius: 999px;
    background: linear-gradient(90deg, var(--so-primary), var(--so-secondary));
    color: #0b0f1d;
    margin-bottom: 4px;
  }
  .name {
    font-size: 24px; font-weight: 900; line-height: 1.1;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .sub {
    font-size: 13px; color: var(--so-muted); margin-top: 3px;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .url-pill {
    font-size: 12px; font-weight: 700; color: var(--so-secondary);
    padding: 6px 11px; border-radius: 10px;
    background: rgba(2,6,23,0.65);
    border: 1px solid color-mix(in srgb, var(--so-secondary) 45%, transparent);
    white-space: nowrap;
  }
  .clip-stage {
    position: relative; width: 100%; aspect-ratio: 16 / 9;
    background: #020617;
    overflow: hidden;
  }
  .clip-stage iframe {
    width: 100%; height: 100%; border: 0; display: block;
  }
  .clip-fallback {
    position: absolute; inset: 0;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px;
    background: radial-gradient(circle at 50% 35%, color-mix(in srgb, var(--so-primary) 28%, #020617), #020617 75%);
    text-align: center; padding: 24px;
  }
  .clip-fallback-title { font-size: 22px; font-weight: 800; }
  .clip-fallback-sub { font-size: 14px; color: var(--so-muted); }
  .clip-caption {
    position: absolute; left: 12px; bottom: 12px; right: 12px;
    display: flex; justify-content: space-between; align-items: center; gap: 10px;
    pointer-events: none;
  }
  .clip-title-pill {
    font-size: 12px; font-weight: 700;
    padding: 5px 10px; border-radius: 8px;
    background: rgba(2,6,23,0.78); border: 1px solid rgba(255,255,255,0.14);
    max-width: 75%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .progress-track {
    width: 100%; height: 5px; background: rgba(255,255,255,0.1);
  }
  .progress-bar {
    height: 100%; width: 100%;
    background: linear-gradient(90deg, var(--so-primary), var(--so-secondary));
    transform-origin: left center;
    transform: scaleX(1);
  }
</style>
</head>
<body>
  <div class="wrap">
    <div class="card" id="soCard">
      <div class="header">
        <div class="avatar" id="soAvatarWrap">💜</div>
        <div class="meta">
          <div class="badge" id="soBadge">🎬 SHOUTOUT</div>
          <div class="name" id="soName">Streamer</div>
          <div class="sub" id="soSub">Zuletzt gespielt: —</div>
        </div>
        <div class="url-pill" id="soUrl">twitch.tv/streamer</div>
      </div>
      <div class="clip-stage" id="soStage"></div>
      <div class="progress-track"><div class="progress-bar" id="soProgress"></div></div>
    </div>
  </div>
<script>
(() => {
  const card = document.getElementById('soCard');
  const avatarWrap = document.getElementById('soAvatarWrap');
  const badgeEl = document.getElementById('soBadge');
  const nameEl = document.getElementById('soName');
  const subEl = document.getElementById('soSub');
  const urlEl = document.getElementById('soUrl');
  const stageEl = document.getElementById('soStage');
  const progEl = document.getElementById('soProgress');
  let hideTimer = null;
  let rafId = 0;

  function applyTheme(pack) {
    const root = document.documentElement.style;
    if (!pack || !pack.colors) {
      root.setProperty('--so-primary', '#a855f7');
      root.setProperty('--so-secondary', '#38bdf8');
      return;
    }
    root.setProperty('--so-primary', pack.colors.primary || '#a855f7');
    root.setProperty('--so-secondary', pack.colors.secondary || '#38bdf8');
    if (pack.colors.bgStart) root.setProperty('--so-bg1', pack.colors.bgStart);
    if (pack.colors.bgEnd) root.setProperty('--so-bg2', pack.colors.bgEnd);
  }

  function hideShoutout() {
    clearTimeout(hideTimer);
    cancelAnimationFrame(rafId);
    card.classList.remove('visible');
    setTimeout(() => { stageEl.innerHTML = ''; }, 450);
  }

  function showShoutout(data) {
    if (!data || !data.login) return;
    clearTimeout(hideTimer);
    cancelAnimationFrame(rafId);

    const durSec = Math.max(5, Math.min(45, Number(data.durationSec || 18)));
    badgeEl.textContent = data.isRaid
      ? ('🚀 RAID SHOUTOUT' + (data.viewers ? ' • ' + data.viewers + ' VIEWER' : ''))
      : '🎬 SHOUTOUT';
    nameEl.textContent = data.displayName || data.login;
    subEl.textContent = data.gameName
      ? ('Zuletzt gespielt: ' + data.gameName)
      : 'Schaut unbedingt auf dem Kanal vorbei!';
    urlEl.textContent = 'twitch.tv/' + data.login;

    if (data.avatar) {
      avatarWrap.innerHTML = '';
      const img = document.createElement('img');
      img.src = data.avatar;
      img.className = 'avatar';
      img.style.border = 'none';
      img.style.width = '100%';
      img.style.height = '100%';
      avatarWrap.appendChild(img);
    } else {
      avatarWrap.textContent = (data.displayName || data.login || 'S').slice(0, 1).toUpperCase();
    }

    stageEl.innerHTML = '';
    const clip = data.clip || null;
    if (clip && clip.embedUrl) {
      const host = location.hostname || '127.0.0.1';
      const sep = clip.embedUrl.includes('?') ? '&' : '?';
      const src = clip.embedUrl + sep + 'parent=' + encodeURIComponent(host) + '&parent=127.0.0.1&parent=localhost&autoplay=true&muted=false';
      const iframe = document.createElement('iframe');
      iframe.src = src;
      iframe.allow = 'autoplay; fullscreen';
      iframe.allowFullscreen = true;
      stageEl.appendChild(iframe);
      if (clip.title) {
        const cap = document.createElement('div');
        cap.className = 'clip-caption';
        const pill = document.createElement('div');
        pill.className = 'clip-title-pill';
        pill.textContent = '🎞️ ' + clip.title;
        cap.appendChild(pill);
        stageEl.appendChild(cap);
      }
    } else {
      const fb = document.createElement('div');
      fb.className = 'clip-fallback';
      if (clip && clip.thumbnailUrl) {
        fb.style.backgroundImage = 'linear-gradient(rgba(2,6,23,0.65), rgba(2,6,23,0.85)), url(' + JSON.stringify(clip.thumbnailUrl) + ')';
        fb.style.backgroundSize = 'cover';
        fb.style.backgroundPosition = 'center';
      }
      const t = document.createElement('div');
      t.className = 'clip-fallback-title';
      t.textContent = '💜 Follow ' + (data.displayName || data.login) + '!';
      const s = document.createElement('div');
      s.className = 'clip-fallback-sub';
      s.textContent = data.channelUrl || ('https://twitch.tv/' + data.login);
      fb.append(t, s);
      stageEl.appendChild(fb);
    }

    card.classList.add('visible');
    const startAt = performance.now();
    const totalMs = durSec * 1000;
    function tick(now) {
      const pct = Math.max(0, 1 - (now - startAt) / totalMs);
      progEl.style.transform = 'scaleX(' + pct.toFixed(4) + ')';
      if (pct > 0) rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
    hideTimer = setTimeout(hideShoutout, totalMs);
  }

  function connect() {
    const ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'champion-theme') applyTheme(msg.data);
        if (msg.type === 'shoutout') showShoutout(msg.data);
        if (msg.type === 'shoutout-hide') hideShoutout();
      } catch (e) {}
    };
    ws.onclose = () => setTimeout(connect, 2500);
  }
  connect();
})();
</script>
</body>
</html>`;

const OBS_STREAM_SCREEN_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>OmniGrid Stream Screen</title>
<style>
  :root {
    --sc-primary: #a855f7;
    --sc-secondary: #38bdf8;
    --sc-tertiary: #ec4899;
    --sc-bg1: #070b18;
    --sc-bg2: #0f172a;
    --sc-text: #f8fafc;
    --sc-muted: #94a3b8;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1920px; height: 1080px;
    overflow: hidden;
    background: radial-gradient(circle at 20% 20%, color-mix(in srgb, var(--sc-primary) 26%, var(--sc-bg1)), var(--sc-bg1) 58%),
                radial-gradient(circle at 82% 78%, color-mix(in srgb, var(--sc-secondary) 24%, var(--sc-bg2)), var(--sc-bg1) 65%);
    font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, sans-serif;
    color: var(--sc-text);
    position: relative;
  }
  canvas#bgFx {
    position: absolute; inset: 0; width: 100%; height: 100%; z-index: 0;
  }
  .grid-overlay {
    position: absolute; inset: 0; z-index: 1;
    background-image:
      linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px);
    background-size: 64px 64px;
    pointer-events: none;
  }
  .shell {
    position: relative; z-index: 2;
    width: 100%; height: 100%;
    padding: 58px 72px;
    display: grid;
    grid-template-columns: 1.45fr 0.75fr;
    grid-template-rows: auto 1fr auto;
    gap: 28px;
  }
  .topbar {
    grid-column: 1 / -1;
    display: flex; justify-content: space-between; align-items: center;
  }
  .brand-pill {
    display: inline-flex; align-items: center; gap: 12px;
    padding: 10px 20px; border-radius: 999px;
    background: rgba(15, 23, 42, 0.72);
    border: 1.5px solid color-mix(in srgb, var(--sc-primary) 55%, transparent);
    font-size: 18px; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase;
    box-shadow: 0 0 24px color-mix(in srgb, var(--sc-primary) 25%, transparent);
  }
  .live-dot {
    width: 12px; height: 12px; border-radius: 50%;
    background: var(--sc-secondary);
    box-shadow: 0 0 14px var(--sc-secondary);
    animation: pulse 1.6s infinite;
  }
  @keyframes pulse { 0%,100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.45; transform: scale(0.8); } }
  .clock {
    font-size: 20px; font-weight: 700; color: var(--sc-muted);
    font-variant-numeric: tabular-nums;
    padding: 10px 18px; border-radius: 12px;
    background: rgba(15, 23, 42, 0.65);
    border: 1px solid rgba(255,255,255,0.08);
  }
  .hero {
    display: flex; flex-direction: column; justify-content: center; gap: 22px;
    padding: 44px 50px;
    border-radius: 26px;
    background: linear-gradient(145deg, rgba(15, 23, 42, 0.78), rgba(7, 11, 24, 0.88));
    border: 2px solid color-mix(in srgb, var(--sc-primary) 55%, transparent);
    box-shadow: 0 24px 64px rgba(0,0,0,0.55), 0 0 42px color-mix(in srgb, var(--sc-primary) 18%, transparent);
  }
  .mode-chip {
    align-self: flex-start;
    padding: 7px 16px; border-radius: 999px;
    font-size: 14px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase;
    background: linear-gradient(90deg, var(--sc-primary), var(--sc-secondary));
    color: #060914;
  }
  .headline {
    font-size: 82px; font-weight: 900; line-height: 1.03; letter-spacing: -0.02em;
    background: linear-gradient(95deg, #ffffff 35%, color-mix(in srgb, var(--sc-secondary) 75%, #ffffff));
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }
  .subtitle {
    font-size: 26px; color: var(--sc-muted); line-height: 1.38; max-width: 900px;
  }
  .countdown-box {
    margin-top: 8px;
    display: inline-flex; align-items: baseline; gap: 18px;
    padding: 20px 32px; border-radius: 20px;
    background: rgba(2, 6, 23, 0.72);
    border: 1.5px solid color-mix(in srgb, var(--sc-secondary) 55%, transparent);
    align-self: flex-start;
  }
  .countdown-box.hidden { display: none; }
  .countdown-label {
    font-size: 15px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: var(--sc-secondary);
  }
  .countdown-val {
    font-size: 74px; font-weight: 900; font-variant-numeric: tabular-nums; letter-spacing: 0.03em;
    color: #fff; text-shadow: 0 0 28px color-mix(in srgb, var(--sc-secondary) 55%, transparent);
  }
  .side-col {
    display: flex; flex-direction: column; gap: 22px; min-height: 0;
  }
  .panel {
    border-radius: 22px;
    background: rgba(15, 23, 42, 0.74);
    border: 1.5px solid rgba(255,255,255,0.1);
    padding: 22px 24px;
    display: flex; flex-direction: column; gap: 12px;
  }
  .panel-title {
    font-size: 13px; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase;
    color: var(--sc-secondary);
  }
  .music-row { display: flex; align-items: center; gap: 16px; }
  .music-art {
    width: 72px; height: 72px; border-radius: 12px; object-fit: cover;
    background: rgba(30,41,59,0.9); flex-shrink: 0;
    border: 1px solid rgba(255,255,255,0.12);
    display: flex; align-items: center; justify-content: center; font-size: 28px;
  }
  .music-title { font-size: 20px; font-weight: 800; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .music-artist { font-size: 15px; color: var(--sc-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 2px; }
  .chat-panel { flex: 1; min-height: 0; overflow: hidden; }
  .chat-list { display: flex; flex-direction: column; gap: 10px; overflow: hidden; }
  .chat-msg {
    font-size: 17px; line-height: 1.35;
    padding: 9px 13px; border-radius: 12px;
    background: rgba(2, 6, 23, 0.55);
    border-left: 3px solid var(--sc-primary);
  }
  .chat-author { font-weight: 800; margin-right: 6px; color: var(--sc-secondary); }
  .footer {
    grid-column: 1 / -1;
    display: flex; justify-content: space-between; align-items: center;
    padding: 16px 26px; border-radius: 16px;
    background: rgba(15, 23, 42, 0.72);
    border: 1px solid rgba(255,255,255,0.1);
    font-size: 19px; font-weight: 700; color: #e2e8f0;
  }
  .footer-right { font-size: 15px; color: var(--sc-muted); font-weight: 600; }
</style>
</head>
<body>
  <canvas id="bgFx" width="1920" height="1080"></canvas>
  <div class="grid-overlay"></div>
  <div class="shell">
    <div class="topbar">
      <div class="brand-pill"><span class="live-dot"></span><span id="scChannel">OMNIGRID STUDIO</span></div>
      <div class="clock" id="scClock">--:--</div>
    </div>
    <div class="hero">
      <div class="mode-chip" id="scModeChip">⏳ STARTING SOON</div>
      <div class="headline" id="scHeadline">Stream startet gleich!</div>
      <div class="subtitle" id="scSubtitle">Mach es dir gemütlich, schnapp dir was zu trinken — wir legen sofort los.</div>
      <div class="countdown-box" id="scCountdownBox">
        <span class="countdown-label" id="scCountdownLabel">COUNTDOWN</span>
        <span class="countdown-val" id="scCountdownVal">05:00</span>
      </div>
    </div>
    <div class="side-col">
      <div class="panel">
        <div class="panel-title">🎵 NOW PLAYING</div>
        <div class="music-row">
          <div class="music-art" id="scMusicArt">🎵</div>
          <div style="min-width: 0; flex: 1;">
            <div class="music-title" id="scMusicTitle">Warte auf Musik...</div>
            <div class="music-artist" id="scMusicArtist">Spotify • Apple Music • YouTube Music</div>
          </div>
        </div>
      </div>
      <div class="panel chat-panel">
        <div class="panel-title">💬 LIVE CHAT</div>
        <div class="chat-list" id="scChatList">
          <div class="chat-msg"><span class="chat-author">OmniGrid</span>Willkommen im Stream! 💜</div>
        </div>
      </div>
    </div>
    <div class="footer">
      <div id="scTicker">!discord • !socials • Danke für euren Support! 💜</div>
      <div class="footer-right" id="scNextSchedule">OmniGrid Studio • 100% Local Broadcast</div>
    </div>
  </div>
<script>
(() => {
  const params = new URLSearchParams(location.search);
  const urlMode = (params.get('mode') || '').toLowerCase();
  const DEFAULTS = {
    starting: {
      chip: '⏳ STARTING SOON',
      headline: 'Stream startet gleich!',
      subtitle: 'Mach es dir gemütlich, schnapp dir was zu trinken — wir legen sofort los.',
      showCountdown: true
    },
    brb: {
      chip: '☕ BE RIGHT BACK',
      headline: 'Kurze Pause — gleich wieder da!',
      subtitle: 'Bleib im Chat, der Stream läuft in wenigen Augenblicken weiter.',
      showCountdown: true
    },
    ending: {
      chip: '🌙 STREAM ENDING',
      headline: 'Danke fürs Zuschauen! 💜',
      subtitle: 'Schön, dass du dabei warst! Lass gern ein Follow da und schau beim nächsten Stream wieder rein.',
      showCountdown: false
    }
  };

  let state = {
    mode: DEFAULTS[urlMode] ? urlMode : 'starting',
    channel: 'OMNIGRID STUDIO',
    headline: '',
    subtitle: '',
    ticker: '!discord • !socials • Danke für euren Support! 💜',
    countdownEndAt: Date.now() + 5 * 60 * 1000,
    countdownRunning: true,
    countdownSec: 300
  };

  const chipEl = document.getElementById('scModeChip');
  const headEl = document.getElementById('scHeadline');
  const subEl = document.getElementById('scSubtitle');
  const tickerEl = document.getElementById('scTicker');
  const chanEl = document.getElementById('scChannel');
  const cdBox = document.getElementById('scCountdownBox');
  const cdVal = document.getElementById('scCountdownVal');
  const clockEl = document.getElementById('scClock');
  const musicArt = document.getElementById('scMusicArt');
  const musicTitle = document.getElementById('scMusicTitle');
  const musicArtist = document.getElementById('scMusicArtist');
  const chatList = document.getElementById('scChatList');
  const nextSchedEl = document.getElementById('scNextSchedule');
  const chatBuf = [];

  function renderState() {
    const activeMode = DEFAULTS[urlMode] ? urlMode : (DEFAULTS[state.mode] ? state.mode : 'starting');
    const def = DEFAULTS[activeMode];
    chipEl.textContent = def.chip;
    headEl.textContent = (state.customHeadlines && state.customHeadlines[activeMode]) || state.headline || def.headline;
    subEl.textContent = (state.customSubtitles && state.customSubtitles[activeMode]) || state.subtitle || def.subtitle;
    if (state.ticker) tickerEl.textContent = state.ticker;
    if (state.channel) chanEl.textContent = state.channel;
    cdBox.classList.toggle('hidden', !def.showCountdown);
  }

  function fmt(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
  }

  setInterval(() => {
    const d = new Date();
    clockEl.textContent = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    let rem = Number(state.countdownSec || 0);
    if (state.countdownRunning && state.countdownEndAt) {
      rem = Math.max(0, Math.ceil((state.countdownEndAt - Date.now()) / 1000));
    }
    cdVal.textContent = rem > 0 ? fmt(rem) : 'LIVE!';
  }, 300);

  function applyTheme(pack) {
    const root = document.documentElement.style;
    if (!pack || !pack.colors) {
      root.setProperty('--sc-primary', '#a855f7');
      root.setProperty('--sc-secondary', '#38bdf8');
      root.setProperty('--sc-tertiary', '#ec4899');
      return;
    }
    root.setProperty('--sc-primary', pack.colors.primary || '#a855f7');
    root.setProperty('--sc-secondary', pack.colors.secondary || '#38bdf8');
    root.setProperty('--sc-tertiary', pack.colors.tertiary || '#ec4899');
  }

  function renderMusic(t) {
    if (!t || !t.title) return;
    musicTitle.textContent = t.title;
    musicArtist.textContent = t.artist || (t.source || 'Now Playing');
    if (t.albumArt) {
      musicArt.innerHTML = '';
      const img = document.createElement('img');
      img.src = t.albumArt;
      img.style.cssText = 'width:100%;height:100%;object-fit:cover;border-radius:11px;';
      musicArt.appendChild(img);
    }
  }

  function pushChat(m) {
    if (!m || !m.text) return;
    chatBuf.push(m);
    if (chatBuf.length > 5) chatBuf.shift();
    chatList.innerHTML = '';
    chatBuf.forEach((item) => {
      const row = document.createElement('div');
      row.className = 'chat-msg';
      const a = document.createElement('span');
      a.className = 'chat-author';
      a.textContent = item.author || 'Viewer';
      if (item.color) a.style.color = item.color;
      const t = document.createElement('span');
      t.textContent = item.text;
      row.append(a, t);
      chatList.appendChild(row);
    });
  }

  // Subtle ambient particles
  const canvas = document.getElementById('bgFx');
  const ctx = canvas.getContext('2d');
  const pts = Array.from({ length: 42 }, () => ({
    x: Math.random() * 1920,
    y: Math.random() * 1080,
    r: 1.5 + Math.random() * 3.2,
    vx: (Math.random() - 0.5) * 0.45,
    vy: -0.25 - Math.random() * 0.55,
    a: 0.2 + Math.random() * 0.55
  }));
  function draw() {
    ctx.clearRect(0, 0, 1920, 1080);
    const col = getComputedStyle(document.documentElement).getPropertyValue('--sc-secondary').trim() || '#38bdf8';
    for (const p of pts) {
      p.x += p.vx; p.y += p.vy;
      if (p.y < -10) { p.y = 1090; p.x = Math.random() * 1920; }
      if (p.x < -10) p.x = 1930;
      if (p.x > 1930) p.x = -10;
      ctx.globalAlpha = p.a;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(draw);
  }
  draw();
  renderState();

  function connect() {
    const ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.type === 'champion-theme') applyTheme(msg.data);
        if (msg.type === 'stream-screen' && msg.data) {
          state = { ...state, ...msg.data };
          renderState();
        }
        if (msg.type === 'spotify' && msg.data) renderMusic(msg.data);
        if (msg.type === 'chat' && msg.data) pushChat(msg.data);
        if (msg.type === 'schedule' && msg.data?.entries?.length) {
          const nxt = msg.data.entries[0];
          nextSchedEl.textContent = '📅 Nächster Stream: ' + (nxt.title || nxt.game || 'Bald!') + (nxt.dateLabel ? ' (' + nxt.dateLabel + ')' : '');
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

const OBS_CHRISTMAS_OVERLAY_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>OmniGrid Weihnachts-Overlay (Alle Sets)</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1920px; height: 1080px;
    background: transparent;
    overflow: hidden;
    position: relative;
    pointer-events: none;
  }
  canvas#snowCanvas {
    position: absolute; inset: 0; width: 1920px; height: 1080px; z-index: 2;
  }
  .garland-wrap {
    position: absolute; top: 0; left: 0; width: 1920px; height: 130px; z-index: 3;
    filter: drop-shadow(0 6px 14px rgba(0, 0, 0, 0.45));
  }
  .corner {
    position: absolute; width: 210px; height: 210px; z-index: 4;
    filter: drop-shadow(0 6px 16px rgba(0, 0, 0, 0.55));
  }
  .corner-tl { top: 0; left: 0; }
  .corner-tr { top: 0; right: 0; transform: scaleX(-1); }
  .corner-bl { bottom: 0; left: 0; transform: scaleY(-1); opacity: 0.78; }
  .corner-br { bottom: 0; right: 0; transform: scale(-1, -1); opacity: 0.78; }
  .frost-frame {
    position: absolute; inset: 10px; z-index: 1;
    border-radius: 18px;
    border: 1.5px solid rgba(253, 230, 138, 0.28);
    box-shadow: inset 0 0 42px rgba(186, 230, 253, 0.12), 0 0 24px rgba(220, 38, 38, 0.14);
  }
  .hidden { display: none !important; }
  @keyframes bulbTwinkle {
    0%, 100% { opacity: 1; filter: brightness(1.18); }
    50% { opacity: 0.52; filter: brightness(0.75); }
  }
  .bulb-glow { animation: bulbTwinkle var(--tw-dur, 2.8s) ease-in-out infinite; animation-delay: var(--tw-del, 0s); }
</style>
</head>
<body>
  <div class="frost-frame" id="frostFrame"></div>
  <canvas id="snowCanvas" width="1920" height="1080"></canvas>
  <svg class="garland-wrap" id="garlandSvg" viewBox="0 0 1920 130" fill="none" xmlns="http://www.w3.org/2000/svg"></svg>

  <!-- Festive Pine, Holly & Golden Snowflake Corner Ornaments -->
  <svg class="corner corner-tl" id="cornerTL" viewBox="0 0 210 210" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M0 0 L175 0 C130 16 86 24 44 46 C24 88 16 132 0 175 Z" fill="url(#pineGrad)" opacity="0.92"/>
    <path d="M8 8 C66 12 114 22 152 6" stroke="#f59e0b" stroke-width="2.2" stroke-linecap="round" opacity="0.85"/>
    <path d="M8 8 C12 66 22 114 6 152" stroke="#f59e0b" stroke-width="2.2" stroke-linecap="round" opacity="0.85"/>
    <!-- Holly leaves -->
    <path d="M36 28 C58 14 78 24 84 44 C64 46 48 44 36 28 Z" fill="#15803d" stroke="#86efac" stroke-width="1"/>
    <path d="M28 36 C14 58 24 78 44 84 C46 64 44 48 28 36 Z" fill="#166534" stroke="#86efac" stroke-width="1"/>
    <!-- Crimson holly berries -->
    <circle cx="38" cy="36" r="7.5" fill="#dc2626" stroke="#fca5a5" stroke-width="1.2"/>
    <circle cx="51" cy="41" r="6.5" fill="#ef4444" stroke="#fca5a5" stroke-width="1.1"/>
    <circle cx="42" cy="49" r="6.2" fill="#b91c1c" stroke="#fca5a5" stroke-width="1.1"/>
    <!-- Golden snowflake accent -->
    <g transform="translate(88 26)" stroke="#fde68a" stroke-width="1.6" stroke-linecap="round" opacity="0.92">
      <line x1="0" y1="-11" x2="0" y2="11"/><line x1="-11" y1="0" x2="11" y2="0"/>
      <line x1="-7.5" y1="-7.5" x2="7.5" y2="7.5"/><line x1="7.5" y1="-7.5" x2="-7.5" y2="7.5"/>
      <circle cx="0" cy="0" r="2.6" fill="#fef3c7" stroke="none"/>
    </g>
    <defs>
      <linearGradient id="pineGrad" x1="0" y1="0" x2="155" y2="155" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#064e3b"/>
        <stop offset="55%" stop-color="#065f46" stop-opacity="0.72"/>
        <stop offset="100%" stop-color="#022c22" stop-opacity="0"/>
      </linearGradient>
    </defs>
  </svg>
  <svg class="corner corner-tr" id="cornerTR" viewBox="0 0 210 210" fill="none" xmlns="http://www.w3.org/2000/svg"></svg>
  <svg class="corner corner-bl" id="cornerBL" viewBox="0 0 210 210" fill="none" xmlns="http://www.w3.org/2000/svg"></svg>
  <svg class="corner corner-br" id="cornerBR" viewBox="0 0 210 210" fill="none" xmlns="http://www.w3.org/2000/svg"></svg>

<script>
(() => {
  const params = new URLSearchParams(location.search);
  const showLights = params.get('lights') !== 'off';
  const showCorners = params.get('corners') !== 'off';
  const snowLevel = (params.get('snow') || 'normal').toLowerCase();

  // Mirror top-left ornament SVG into the other 3 corners
  const tlHtml = document.getElementById('cornerTL').innerHTML;
  ['cornerTR', 'cornerBL', 'cornerBR'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = tlHtml;
  });

  if (!showCorners) {
    ['cornerTL', 'cornerTR', 'cornerBL', 'cornerBR', 'frostFrame'].forEach((id) => {
      document.getElementById(id)?.classList.add('hidden');
    });
  }

  // Build draped fairy lights garland along the top edge
  const garland = document.getElementById('garlandSvg');
  if (!showLights) {
    garland.classList.add('hidden');
  } else {
    const swags = 6;
    const swagW = 1920 / swags;
    const colors = [
      { core: '#fef08a', glow: '#f59e0b' },
      { core: '#fecaca', glow: '#ef4444' },
      { core: '#bbf7d0', glow: '#22c55e' },
      { core: '#bae6fd', glow: '#38bdf8' },
      { core: '#fde68a', glow: '#eab308' }
    ];
    let svgParts = ['<defs>'];
    colors.forEach((c, idx) => {
      svgParts.push(
        '<radialGradient id="bg' + idx + '" cx="50%" cy="50%" r="50%">' +
        '<stop offset="0%" stop-color="' + c.core + '" stop-opacity="1"/>' +
        '<stop offset="42%" stop-color="' + c.glow + '" stop-opacity="0.72"/>' +
        '<stop offset="100%" stop-color="' + c.glow + '" stop-opacity="0"/>' +
        '</radialGradient>'
      );
    });
    svgParts.push('</defs>');

    let cordPath = 'M 0 10';
    for (let s = 0; s < swags; s++) {
      const x0 = s * swagW;
      const xm = x0 + swagW / 2;
      const x1 = x0 + swagW;
      cordPath += ' Q ' + xm + ' 64 ' + x1 + ' 10';
    }
    svgParts.push('<path d="' + cordPath + '" stroke="#14532d" stroke-width="5" stroke-linecap="round" opacity="0.88"/>');
    svgParts.push('<path d="' + cordPath + '" stroke="#f59e0b" stroke-width="1.2" stroke-linecap="round" opacity="0.45"/>');

    let bulbIdx = 0;
    for (let s = 0; s < swags; s++) {
      const x0 = s * swagW;
      const xm = x0 + swagW / 2;
      const x1 = x0 + swagW;
      const bulbsPerSwag = 5;
      for (let b = 1; b <= bulbsPerSwag; b++) {
        const t = b / (bulbsPerSwag + 1);
        const omt = 1 - t;
        const bx = omt * omt * x0 + 2 * omt * t * xm + t * t * x1;
        const by = omt * omt * 10 + 2 * omt * t * 64 + t * t * 10;
        const ci = bulbIdx % colors.length;
        const col = colors[ci];
        const dur = (2.2 + ((bulbIdx * 37) % 18) / 10).toFixed(1);
        const del = (((bulbIdx * 53) % 24) / 10).toFixed(1);
        svgParts.push(
          '<g class="bulb-glow" style="--tw-dur:' + dur + 's;--tw-del:' + del + 's;">' +
          '<circle cx="' + bx.toFixed(1) + '" cy="' + (by + 11).toFixed(1) + '" r="22" fill="url(#bg' + ci + ')"/>' +
          '<rect x="' + (bx - 2.5).toFixed(1) + '" y="' + (by - 1).toFixed(1) + '" width="5" height="6" rx="1.2" fill="#334155"/>' +
          '<ellipse cx="' + bx.toFixed(1) + '" cy="' + (by + 10.5).toFixed(1) + '" rx="4.6" ry="6.8" fill="' + col.core + '" stroke="' + col.glow + '" stroke-width="1"/>' +
          '</g>'
        );
        bulbIdx++;
      }
    }
    garland.innerHTML = svgParts.join('');
  }

  // 60fps 3-layer Snowfall & Golden Sparkles
  const canvas = document.getElementById('snowCanvas');
  const ctx = canvas.getContext('2d');
  const count = snowLevel === 'heavy' ? 145 : snowLevel === 'light' ? 48 : 88;
  const flakes = Array.from({ length: count }, (_, i) => {
    const layer = i % 3; // 0 = far, 1 = mid, 2 = near
    return {
      x: Math.random() * 1920,
      y: Math.random() * 1080,
      r: layer === 0 ? 1.4 + Math.random() * 1.4 : layer === 1 ? 2.4 + Math.random() * 2.2 : 4.2 + Math.random() * 3.0,
      vy: layer === 0 ? 0.35 + Math.random() * 0.45 : layer === 1 ? 0.75 + Math.random() * 0.7 : 1.25 + Math.random() * 0.9,
      drift: 0.25 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2,
      alpha: layer === 0 ? 0.32 + Math.random() * 0.25 : layer === 1 ? 0.55 + Math.random() * 0.3 : 0.72 + Math.random() * 0.25,
      gold: i % 17 === 0
    };
  });

  let t = 0;
  function render() {
    t += 0.014;
    ctx.clearRect(0, 0, 1920, 1080);
    for (const f of flakes) {
      f.y += f.vy;
      f.x += Math.sin(t + f.phase) * f.drift + 0.18;
      if (f.y > 1095) { f.y = -12; f.x = Math.random() * 1920; }
      if (f.x > 1935) f.x = -12;
      if (f.x < -15) f.x = 1930;

      ctx.globalAlpha = f.alpha;
      if (f.gold) {
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * 0.85, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 1.6);
        g.addColorStop(0, 'rgba(255,255,255,0.98)');
        g.addColorStop(0.55, 'rgba(224,242,254,0.65)');
        g.addColorStop(1, 'rgba(224,242,254,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    requestAnimationFrame(render);
  }
  render();
})();
</script>
</body>
</html>`;

module.exports = {
  OBS_SHOUTOUT_HTML,
  OBS_STREAM_SCREEN_HTML,
  OBS_CHRISTMAS_OVERLAY_HTML
};
