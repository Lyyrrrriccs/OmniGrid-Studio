// Dedicated Reactive PNGTuber / Ghostface Avatar OBS Overlay (/avatar)
// 100% local, zero external requests, driven via WebSocket mic-level frames from OmniGrid Studio.

const OBS_AVATAR_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>OmniGrid Studio — Reactive Avatar (/avatar)</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: transparent !important;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      user-select: none;
    }
    .av-stage {
      position: relative;
      width: min(92vw, 92vh, 520px);
      height: min(92vw, 92vh, 520px);
      display: flex;
      align-items: flex-end;
      justify-content: center;
      transform-origin: bottom center;
      will-change: transform, filter, opacity;
    }
    .av-stage.mirrored { transform: scaleX(-1); }
    .av-custom-img {
      display: none;
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
      transform-origin: bottom center;
      will-change: transform, filter;
    }
    .av-svg-wrap {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      transform-origin: bottom center;
      will-change: transform, filter;
    }
    .av-svg-wrap svg {
      width: 100%;
      height: 100%;
      overflow: visible;
    }
    .av-kda-wrap {
      position: relative;
      width: 100%;
      height: 100%;
      display: none;
      align-items: flex-end;
      justify-content: center;
      transform-origin: bottom center;
      will-change: transform, filter, opacity;
    }
    .av-kda-fx {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      overflow: visible;
      z-index: 1;
    }
    .av-kda-img {
      position: relative;
      z-index: 2;
      width: 96%;
      height: 96%;
      object-fit: contain;
      object-position: bottom center;
      transform-origin: bottom center;
      will-change: transform, filter;
    }
  </style>
</head>
<body>
  <div class="av-stage" id="avStage">
    <div class="av-svg-wrap" id="avGhostfaceWrap">
      <svg viewBox="0 0 420 440" xmlns="http://www.w3.org/2000/svg" id="gfSvg">
        <defs>
          <radialGradient id="gfAura" cx="50%" cy="48%" r="48%">
            <stop offset="0%" stop-color="#ef4444" stop-opacity="0.55" id="gfAuraC1" />
            <stop offset="60%" stop-color="#7f1d1d" stop-opacity="0.18" id="gfAuraC2" />
            <stop offset="100%" stop-color="#000000" stop-opacity="0" />
          </radialGradient>
          <linearGradient id="gfHoodGrad" x1="15%" y1="5%" x2="85%" y2="95%">
            <stop offset="0%" stop-color="#27272a" />
            <stop offset="42%" stop-color="#111116" />
            <stop offset="100%" stop-color="#050508" />
          </linearGradient>
          <linearGradient id="gfHoodRim" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#52525b" />
            <stop offset="50%" stop-color="#18181b" />
            <stop offset="100%" stop-color="#ef4444" stop-opacity="0.65" />
          </linearGradient>
          <linearGradient id="gfMaskGrad" x1="30%" y1="10%" x2="72%" y2="92%">
            <stop offset="0%" stop-color="#ffffff" />
            <stop offset="55%" stop-color="#f1f5f9" />
            <stop offset="88%" stop-color="#cbd5e1" />
            <stop offset="100%" stop-color="#94a3b8" />
          </linearGradient>
          <linearGradient id="gfBladeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#f8fafc" />
            <stop offset="45%" stop-color="#94a3b8" />
            <stop offset="100%" stop-color="#334155" />
          </linearGradient>
        </defs>

        <!-- Reactive Horror Rim Aura -->
        <ellipse cx="210" cy="225" rx="178" ry="185" fill="url(#gfAura)" id="gfAuraEl" opacity="0.28" />

        <!-- Floating Silver Knife Accent (sways & glints on talk/shout) -->
        <g id="gfKnife" transform="translate(332, 265) rotate(14)">
          <path d="M-8 -110 C12 -72 22 -24 14 26 L-12 26 C-16 -28 -16 -74 -8 -110 Z" fill="url(#gfBladeGrad)" stroke="#e2e8f0" stroke-width="2" />
          <path d="M-4 -96 C4 -64 10 -24 5 18" fill="none" stroke="#ffffff" stroke-width="2.2" opacity="0.7" />
          <rect x="-18" y="24" width="38" height="10" rx="4" fill="#3f3f46" stroke="#71717a" stroke-width="1.5" />
          <rect x="-10" y="34" width="22" height="58" rx="6" fill="#18181b" stroke="#52525b" stroke-width="1.8" />
        </g>

        <!-- Draped Black Cloak & Shoulders -->
        <g id="gfBody">
          <path d="M62 435 C72 325 112 276 210 272 C308 276 348 325 358 435 Z" fill="url(#gfHoodGrad)" stroke="#27272a" stroke-width="3" />
          <path d="M108 435 C120 356 154 316 210 314 C266 316 300 356 312 435" fill="none" stroke="#3f3f46" stroke-width="2.5" opacity="0.5" />
          <!-- Hood Outer Shell -->
          <path d="M74 282 C54 172 94 46 210 36 C326 46 366 172 346 282 C332 332 290 362 210 366 C130 362 88 332 74 282 Z" fill="url(#gfHoodGrad)" stroke="url(#gfHoodRim)" stroke-width="4" />
          <!-- Hood Inner Shadow Cavity -->
          <path d="M106 274 C92 184 122 82 210 74 C298 82 328 184 314 274 C302 322 268 346 210 350 C152 346 118 322 106 274 Z" fill="#030306" />

          <!-- Iconic Elongated White Ghostface Mask -->
          <g id="gfHead" transform="translate(210, 214)">
            <path d="M0 -122 C56 -122 88 -78 86 -20 C84 26 62 56 46 88 C34 112 20 132 0 134 C-20 132 -34 112 -46 88 C-62 56 -84 26 -86 -20 C-88 -78 -56 -122 0 -122 Z" fill="url(#gfMaskGrad)" stroke="#cbd5e1" stroke-width="2.5" />
            <!-- Cheekbone Sculpting Shadows -->
            <path d="M-64 8 C-56 38 -42 62 -30 82" fill="none" stroke="#94a3b8" stroke-width="4" stroke-linecap="round" opacity="0.45" />
            <path d="M64 8 C56 38 42 62 30 82" fill="none" stroke="#94a3b8" stroke-width="4" stroke-linecap="round" opacity="0.45" />

            <!-- Expressive Drooping Ghostface Eyes (blink + shout red glint!) -->
            <g id="gfEyes">
              <path id="gfEyeL" d="M-54 -28 C-46 -56 -18 -56 -14 -24 C-12 -8 -36 10 -52 2 C-62 -4 -58 -16 -54 -28 Z" fill="#050508" />
              <path id="gfEyeR" d="M54 -28 C46 -56 18 -56 14 -24 C12 -8 36 10 52 2 C62 -4 58 -16 54 -28 Z" fill="#050508" />
              <circle id="gfGlintL" cx="-34" cy="-24" r="5" fill="#ef4444" opacity="0" />
              <circle id="gfGlintR" cx="34" cy="-24" r="5" fill="#ef4444" opacity="0" />
            </g>

            <!-- Nasal Cavity -->
            <path d="M-10 18 L0 -2 L10 18 C5 22 -5 22 -10 18 Z" fill="#09090d" />

            <!-- Reactive Elongated Scream Mouth (scales smoothly with mic level!) -->
            <g id="gfMouthGroup" transform="translate(0, 68)">
              <ellipse id="gfMouth" cx="0" cy="0" rx="22" ry="18" fill="#050508" stroke="#334155" stroke-width="2" />
              <ellipse id="gfMouthInner" cx="0" cy="6" rx="12" ry="8" fill="#450a0a" opacity="0" />
            </g>
          </g>
        </g>
      </svg>
    </div>

    <!-- TRON (1982) Master Control Program (MCP) Reactive Hologram Avatar -->
    <div class="av-svg-wrap" id="avMcpWrap" style="display:none;">
      <svg viewBox="0 0 420 440" xmlns="http://www.w3.org/2000/svg" id="mcpSvg">
        <defs>
          <radialGradient id="mcpAura" cx="50%" cy="48%" r="48%">
            <stop offset="0%" stop-color="#ff2a1f" stop-opacity="0.72" id="mcpAuraC1" />
            <stop offset="55%" stop-color="#b91c1c" stop-opacity="0.28" />
            <stop offset="100%" stop-color="#000000" stop-opacity="0" />
          </radialGradient>
          <linearGradient id="mcpConeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#450a0a" />
            <stop offset="18%" stop-color="#b91c1c" />
            <stop offset="46%" stop-color="#ff2e1f" />
            <stop offset="54%" stop-color="#ff5a1f" />
            <stop offset="82%" stop-color="#b91c1c" />
            <stop offset="100%" stop-color="#450a0a" />
          </linearGradient>
          <linearGradient id="mcpCoreLight" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#fde047" />
            <stop offset="50%" stop-color="#ff5a1f" />
            <stop offset="100%" stop-color="#ef4444" />
          </linearGradient>
          <linearGradient id="mcpFacePlate" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#fff7ed" />
            <stop offset="50%" stop-color="#fdba74" />
            <stop offset="100%" stop-color="#ef4444" />
          </linearGradient>
          <clipPath id="mcpConeClip">
            <path d="M126 54 L294 54 L344 378 L76 378 Z" />
          </clipPath>
        </defs>

        <!-- Glowing Red Hologram Aura -->
        <ellipse cx="210" cy="222" rx="188" ry="190" fill="url(#mcpAura)" id="mcpAuraEl" opacity="0.45" />

        <!-- Top & Bottom Rotating Energy Rings -->
        <ellipse cx="210" cy="54" rx="88" ry="18" fill="none" stroke="#ff5a1f" stroke-width="3.5" opacity="0.85" />
        <ellipse cx="210" cy="54" rx="108" ry="23" fill="none" stroke="#ef4444" stroke-width="2" stroke-dasharray="14 10" id="mcpRingTop" opacity="0.7" />
        <ellipse cx="210" cy="378" rx="142" ry="26" fill="none" stroke="#ff2e1f" stroke-width="4" opacity="0.9" />
        <ellipse cx="210" cy="378" rx="166" ry="32" fill="none" stroke="#fb923c" stroke-width="2" stroke-dasharray="18 12" id="mcpRingBot" opacity="0.65" />

        <!-- Main Truncated Conical MCP Cylinder -->
        <g id="mcpCylinder">
          <path d="M126 54 L294 54 L344 378 L76 378 Z" fill="url(#mcpConeGrad)" stroke="#ff6b35" stroke-width="3" />
          <!-- Rotating 3D Vertical Facet Ribs (animated in JS) -->
          <g clip-path="url(#mcpConeClip)" id="mcpRibs" stroke="#fca5a5" stroke-width="2" opacity="0.48">
            <line id="mcpRib0" x1="150" y1="50" x2="110" y2="384" />
            <line id="mcpRib1" x1="175" y1="50" x2="155" y2="384" />
            <line id="mcpRib2" x1="205" y1="50" x2="205" y2="384" />
            <line id="mcpRib3" x1="235" y1="50" x2="255" y2="384" />
            <line id="mcpRib4" x1="265" y1="50" x2="305" y2="384" />
            <line id="mcpRib5" x1="290" y1="50" x2="340" y2="384" />
          </g>
          <!-- Horizontal Hologram Scanline Rings -->
          <g clip-path="url(#mcpConeClip)" stroke="#ffffff" stroke-width="1.2" opacity="0.16">
            <line x1="70" y1="98" x2="350" y2="98" />
            <line x1="70" y1="142" x2="350" y2="142" />
            <line x1="70" y1="186" x2="350" y2="186" />
            <line x1="70" y1="230" x2="350" y2="230" />
            <line x1="70" y1="274" x2="350" y2="274" />
            <line x1="70" y1="318" x2="350" y2="318" />
            <line x1="70" y1="358" x2="350" y2="358" />
          </g>
          <!-- Moving Scan Beam -->
          <g clip-path="url(#mcpConeClip)">
            <rect id="mcpScanBeam" x="60" y="100" width="300" height="16" fill="#fef08a" opacity="0.22" />
          </g>
          <!-- Top Cap -->
          <ellipse cx="210" cy="54" rx="84" ry="16" fill="#7f1d1d" stroke="#fb923c" stroke-width="2.5" />
          <ellipse cx="210" cy="54" rx="44" ry="8" fill="#fef08a" opacity="0.72" />

          <!-- Iconic Geometric MCP Face -->
          <g id="mcpFace" transform="translate(210, 212)">
            <!-- Angular Helmet / Brow Ridge -->
            <path id="mcpBrow" d="M-86 -72 L-24 -54 L0 -64 L24 -54 L86 -72 L76 -42 L18 -26 L0 -34 L-18 -26 L-76 -42 Z" fill="url(#mcpFacePlate)" stroke="#fef08a" stroke-width="2" />
            <!-- Cheek & Jaw Geometric Plates -->
            <path d="M-84 -32 L-56 -22 L-64 46 L-92 32 Z" fill="#fca5a5" opacity="0.55" />
            <path d="M84 -32 L56 -22 L64 46 L92 32 Z" fill="#fca5a5" opacity="0.55" />

            <!-- Piercing Geometric MCP Eyes -->
            <g id="mcpEyes">
              <polygon points="-66,-30 -18,-18 -24,-2 -62,-10" fill="#180404" stroke="#fb923c" stroke-width="2" />
              <polygon points="66,-30 18,-18 24,-2 62,-10" fill="#180404" stroke="#fb923c" stroke-width="2" />
              <polygon id="mcpEyeCoreL" points="-56,-23 -24,-15 -27,-7 -54,-13" fill="#fef08a" />
              <polygon id="mcpEyeCoreR" points="56,-23 24,-15 27,-7 54,-13" fill="#fef08a" />
            </g>

            <!-- Geometric Nose Pyramid -->
            <polygon points="0,-24 -16,28 0,20 16,28" fill="url(#mcpFacePlate)" stroke="#fef08a" stroke-width="1.6" />
            <polygon points="0,-24 0,20 16,28" fill="#991b1b" opacity="0.45" />

            <!-- Voice-Reactive Segmented MCP Mouth -->
            <g id="mcpMouthGroup" transform="translate(0, 62)">
              <polygon id="mcpMouthOuter" points="-56,-12 56,-12 44,12 -44,12" fill="#1a0303" stroke="#fde047" stroke-width="2.5" />
              <rect id="mcpMouthGlow" x="-44" y="-6" width="88" height="12" rx="3" fill="url(#mcpCoreLight)" opacity="0.35" />
              <!-- 5 Pulsing Voice Equalizer Bars inside MCP Mouth -->
              <rect id="mcpEq0" x="-36" y="-4" width="10" height="8" rx="1.5" fill="#fffbeb" opacity="0.85" />
              <rect id="mcpEq1" x="-20" y="-6" width="10" height="12" rx="1.5" fill="#fffbeb" opacity="0.92" />
              <rect id="mcpEq2" x="-5" y="-8" width="10" height="16" rx="1.5" fill="#ffffff" opacity="0.98" />
              <rect id="mcpEq3" x="10" y="-6" width="10" height="12" rx="1.5" fill="#fffbeb" opacity="0.92" />
              <rect id="mcpEq4" x="26" y="-4" width="10" height="8" rx="1.5" fill="#fffbeb" opacity="0.85" />
            </g>

            <!-- Lower Chin Plate -->
            <polygon points="-42,92 42,92 26,118 -26,118" fill="url(#mcpFacePlate)" opacity="0.72" />
          </g>
        </g>
      </svg>
    </div>

    <!-- K/DA FIRESTARTER IGNITION Akali Cel-Shaded Reactive Avatar -->
    <div class="av-kda-wrap" id="avKdaWrap" style="display:none;">
      <svg class="av-kda-fx" viewBox="0 0 420 440" xmlns="http://www.w3.org/2000/svg" id="kdaFxSvg">
        <defs>
          <radialGradient id="kdaAura" cx="50%" cy="54%" r="50%">
            <stop offset="0%" stop-color="#ff2e97" stop-opacity="0.72" id="kdaAuraC1" />
            <stop offset="52%" stop-color="#ff7a00" stop-opacity="0.32" />
            <stop offset="100%" stop-color="#000000" stop-opacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="210" cy="240" rx="188" ry="188" fill="url(#kdaAura)" id="kdaAuraEl" opacity="0.35" />
        <g id="kdaSpeedGroup" transform="translate(210, 232)" opacity="0.25">
          <polygon id="kdaRay0" points="-16,-92 16,-92 0,-212" fill="#ff2e97" stroke="#09040e" stroke-width="2.5" />
          <polygon id="kdaRay1" points="-12,-92 12,-92 0,-198" fill="#ff7a00" stroke="#09040e" stroke-width="2" transform="rotate(36)" />
          <polygon id="kdaRay2" points="-14,-92 14,-92 0,-208" fill="#fde047" stroke="#09040e" stroke-width="2.2" transform="rotate(72)" />
          <polygon id="kdaRay3" points="-12,-92 12,-92 0,-195" fill="#ff1e56" stroke="#09040e" stroke-width="2" transform="rotate(108)" />
          <polygon id="kdaRay4" points="-14,-92 14,-92 0,-206" fill="#ff2e97" stroke="#09040e" stroke-width="2.2" transform="rotate(144)" />
          <polygon id="kdaRay5" points="-12,-92 12,-92 0,-198" fill="#ff7a00" stroke="#09040e" stroke-width="2" transform="rotate(216)" />
          <polygon id="kdaRay6" points="-14,-92 14,-92 0,-208" fill="#fde047" stroke="#09040e" stroke-width="2.2" transform="rotate(252)" />
          <polygon id="kdaRay7" points="-12,-92 12,-92 0,-195" fill="#ff1e56" stroke="#09040e" stroke-width="2" transform="rotate(288)" />
          <polygon id="kdaRay8" points="-14,-92 14,-92 0,-206" fill="#ff2e97" stroke="#09040e" stroke-width="2.2" transform="rotate(324)" />
        </g>
        <g id="kdaSparks" opacity="0.45">
          <polygon id="kdaSp0" points="0,-14 7,0 0,14 -7,0" fill="#fde047" stroke="#09040e" stroke-width="2" transform="translate(56, 130)" />
          <polygon id="kdaSp1" points="0,-16 8,0 0,16 -8,0" fill="#ff2e97" stroke="#09040e" stroke-width="2" transform="translate(364, 148)" />
          <polygon id="kdaSp2" points="0,-12 6,0 0,12 -6,0" fill="#ff7a00" stroke="#09040e" stroke-width="2" transform="translate(72, 290)" />
          <polygon id="kdaSp3" points="0,-15 7.5,0 0,15 -7.5,0" fill="#fde047" stroke="#09040e" stroke-width="2" transform="translate(348, 286)" />
        </g>
      </svg>
      <img class="av-kda-img" id="avKdaImg" alt="K/DA Firestarter Akali" />
    </div>
    <img class="av-custom-img" id="avCustomImg" alt="Reactive Avatar" />
  </div>

  <script>
    (function initReactiveAvatar() {
      const stage = document.getElementById('avStage');
      const gfWrap = document.getElementById('avGhostfaceWrap');
      const mcpWrap = document.getElementById('avMcpWrap');
      const customImg = document.getElementById('avCustomImg');
      const gfAuraEl = document.getElementById('gfAuraEl');
      const gfAuraC1 = document.getElementById('gfAuraC1');
      const gfKnife = document.getElementById('gfKnife');
      const gfHead = document.getElementById('gfHead');
      const gfEyes = document.getElementById('gfEyes');
      const gfGlintL = document.getElementById('gfGlintL');
      const gfGlintR = document.getElementById('gfGlintR');
      const gfMouth = document.getElementById('gfMouth');
      const gfMouthInner = document.getElementById('gfMouthInner');
      const mcpAuraEl = document.getElementById('mcpAuraEl');
      const mcpAuraC1 = document.getElementById('mcpAuraC1');
      const mcpScanBeam = document.getElementById('mcpScanBeam');
      const mcpEyes = document.getElementById('mcpEyes');
      const mcpFace = document.getElementById('mcpFace');
      const mcpMouthOuter = document.getElementById('mcpMouthOuter');
      const mcpMouthGlow = document.getElementById('mcpMouthGlow');
      const mcpRingTop = document.getElementById('mcpRingTop');
      const mcpRingBot = document.getElementById('mcpRingBot');
      const mcpRibs = [0, 1, 2, 3, 4, 5].map((i) => document.getElementById('mcpRib' + i));
      const mcpEqs = [0, 1, 2, 3, 4].map((i) => document.getElementById('mcpEq' + i));
      const kdaWrap = document.getElementById('avKdaWrap');
      const kdaImg = document.getElementById('avKdaImg');
      const kdaAuraEl = document.getElementById('kdaAuraEl');
      const kdaAuraC1 = document.getElementById('kdaAuraC1');
      const kdaSpeedGroup = document.getElementById('kdaSpeedGroup');
      const kdaSparksGroup = document.getElementById('kdaSparks');
      const kdaSparkEls = [0, 1, 2, 3].map((i) => document.getElementById('kdaSp' + i));

      const KDA_FRAMES = {
        idle: '/api/theme-asset/akali-avatar-idle.png',
        talking: '/api/theme-asset/akali-avatar-talking.png',
        blink: '/api/theme-asset/akali-avatar-blink.png',
        shout: '/api/theme-asset/akali-avatar-shout.png'
      };
      // Preload all 4 Akali expression frames for zero-flicker switching
      Object.values(KDA_FRAMES).forEach((src) => {
        const pre = new Image();
        pre.src = src;
      });
      let lastKdaFrame = '';

      let cfg = {
        preset: 'ghostface',
        threshold: 0.08,
        shoutThreshold: 0.42,
        bounceStrength: 1.0,
        glowColor: '#ef4444',
        dimWhenSilent: false,
        mirror: false,
        customAssets: { idle: '', talking: '', blink: '', shout: '' }
      };

      let rawLevel = 0;
      let smoothLevel = 0;
      let talking = false;
      let shouting = false;
      let lastTalkTs = 0;
      let blinkUntil = 0;
      let nextBlinkTs = performance.now() + 2600;
      let bounceVel = 0;
      let bounceY = 0;
      let lastShownSrc = '';

      function applyConfig(next) {
        if (!next || typeof next !== 'object') return;
        cfg = {
          ...cfg,
          ...next,
          customAssets: { ...(cfg.customAssets || {}), ...(next.customAssets || {}) }
        };
        stage.classList.toggle('mirrored', Boolean(cfg.mirror));
        if (gfAuraC1 && cfg.glowColor) gfAuraC1.setAttribute('stop-color', cfg.glowColor);
        if (mcpAuraC1 && cfg.glowColor) mcpAuraC1.setAttribute('stop-color', cfg.glowColor);
        if (kdaAuraC1 && cfg.glowColor) kdaAuraC1.setAttribute('stop-color', cfg.glowColor);
        const useCustom = cfg.preset === 'custom' && Boolean(cfg.customAssets.idle || cfg.customAssets.talking);
        const useMcp = !useCustom && cfg.preset === 'mcp';
        const useKda = !useCustom && cfg.preset === 'kda-akali';
        gfWrap.style.display = (!useCustom && !useMcp && !useKda) ? 'flex' : 'none';
        mcpWrap.style.display = useMcp ? 'flex' : 'none';
        kdaWrap.style.display = useKda ? 'flex' : 'none';
        customImg.style.display = useCustom ? 'block' : 'none';
        lastShownSrc = '';
        lastKdaFrame = '';
      }

      function onLevelFrame(payload) {
        if (!payload) return;
        rawLevel = Math.max(0, Math.min(1, Number(payload.level) || 0));
        const now = performance.now();
        const th = Number(cfg.threshold) || 0.08;
        const shTh = Number(cfg.shoutThreshold) || 0.42;
        if (rawLevel >= th) {
          if (!talking) {
            bounceVel = -10.5 * (Number(cfg.bounceStrength) || 1);
          }
          talking = true;
          lastTalkTs = now;
        }
        shouting = rawLevel >= shTh;
      }

      function tick(now) {
        // Hold talking briefly (130ms) so mouth never flickers between syllables
        if (talking && now - lastTalkTs > 130 && rawLevel < (Number(cfg.threshold) || 0.08)) {
          talking = false;
          shouting = false;
        }
        smoothLevel += (rawLevel - smoothLevel) * 0.28;

        // Natural random blink every 2.8 - 5.5s
        if (now >= nextBlinkTs) {
          blinkUntil = now + 135;
          nextBlinkTs = now + 2800 + Math.random() * 2700;
        }
        const isBlinking = now < blinkUntil && !shouting;

        // Spring bounce physics
        const bStr = Number(cfg.bounceStrength) || 1;
        if (talking && Math.abs(bounceY) < 1.2 && Math.abs(bounceVel) < 1.2) {
          bounceVel = (-5.5 - smoothLevel * 8) * bStr;
        }
        bounceVel += (-bounceY * 0.22);
        bounceVel *= 0.76;
        bounceY += bounceVel;
        if (bounceY > 4) { bounceY = 4; bounceVel *= -0.35; }

        const idleBreath = Math.sin(now * 0.0028) * 3.2;
        const stretchY = 1 + Math.max(0, -bounceY) * 0.0045 - Math.max(0, bounceY) * 0.003;
        const squashX = 1 / Math.sqrt(Math.max(0.85, stretchY));
        const tilt = talking ? Math.sin(now * 0.018) * (2.2 + smoothLevel * 4.5) * bStr : Math.sin(now * 0.0018) * 1.2;
        const shoutShakeX = shouting ? Math.sin(now * 0.09) * 5 * bStr : 0;
        const dimOpacity = (cfg.dimWhenSilent && !talking) ? 0.62 : 1;
        const glowPx = talking ? Math.round(12 + smoothLevel * 28) : 6;
        const glowCol = cfg.glowColor || '#ef4444';

        const useCustom = cfg.preset === 'custom' && Boolean(cfg.customAssets.idle || cfg.customAssets.talking);
        const useMcp = !useCustom && cfg.preset === 'mcp';
        const useKda = !useCustom && cfg.preset === 'kda-akali';
        if (useCustom) {
          let wanted = cfg.customAssets.idle || cfg.customAssets.talking;
          if (shouting && cfg.customAssets.shout) wanted = cfg.customAssets.shout;
          else if (talking && cfg.customAssets.talking) wanted = cfg.customAssets.talking;
          else if (isBlinking && cfg.customAssets.blink) wanted = cfg.customAssets.blink;
          if (wanted && wanted !== lastShownSrc) {
            lastShownSrc = wanted;
            customImg.src = wanted;
          }
          customImg.style.transform = 'translate(' + shoutShakeX.toFixed(1) + 'px, ' + (bounceY + idleBreath).toFixed(1) + 'px) rotate(' + tilt.toFixed(2) + 'deg) scale(' + squashX.toFixed(3) + ', ' + stretchY.toFixed(3) + ')';
          customImg.style.filter = 'drop-shadow(0 0 ' + glowPx + 'px ' + glowCol + ')';
          customImg.style.opacity = String(dimOpacity);
        } else if (useKda) {
          // K/DA FIRESTARTER IGNITION Akali Cel-Shaded Reactive Expression Avatar
          let frameKey = 'idle';
          if (shouting) frameKey = 'shout';
          else if (talking) frameKey = 'talking';
          else if (isBlinking) frameKey = 'blink';
          const targetSrc = KDA_FRAMES[frameKey];
          if (targetSrc && targetSrc !== lastKdaFrame) {
            lastKdaFrame = targetSrc;
            kdaImg.src = targetSrc;
          }
          kdaImg.style.transform = 'translate(' + shoutShakeX.toFixed(1) + 'px, ' + (bounceY + idleBreath).toFixed(1) + 'px) rotate(' + tilt.toFixed(2) + 'deg) scale(' + squashX.toFixed(3) + ', ' + stretchY.toFixed(3) + ')';
          kdaImg.style.filter = 'drop-shadow(4px 4px 0 #09040e) drop-shadow(0 0 ' + glowPx + 'px ' + glowCol + ')';
          kdaWrap.style.opacity = String(dimOpacity);

          if (kdaAuraEl) kdaAuraEl.setAttribute('opacity', (0.28 + smoothLevel * 0.72).toFixed(2));
          if (kdaSpeedGroup) {
            const rayScale = shouting ? (1.14 + Math.sin(now * 0.05) * 0.06) : (talking ? (0.94 + smoothLevel * 0.22) : 0.76);
            const rayRot = now * (shouting ? 0.045 : (talking ? 0.018 : 0.004));
            kdaSpeedGroup.setAttribute('transform', 'translate(210, 232) rotate(' + (rayRot % 360).toFixed(1) + ') scale(' + rayScale.toFixed(3) + ')');
            kdaSpeedGroup.setAttribute('opacity', (shouting ? 0.92 : (talking ? (0.35 + smoothLevel * 0.5) : 0.14)).toFixed(2));
          }
          if (kdaSparksGroup) {
            kdaSparksGroup.setAttribute('opacity', (shouting ? 1 : (talking ? (0.55 + smoothLevel * 0.4) : 0.3)).toFixed(2));
          }
          const sparkPos = [
            [56, 130, 1],
            [364, 148, -1],
            [72, 290, 1],
            [348, 286, -1]
          ];
          for (let s = 0; s < kdaSparkEls.length; s++) {
            const sp = kdaSparkEls[s];
            if (!sp) continue;
            const [bx, by, dir] = sparkPos[s];
            const dy = Math.sin(now * 0.005 + s * 1.6) * (talking ? 12 : 6) - smoothLevel * 18;
            const dx = dir * smoothLevel * 14;
            const sc = (shouting ? 1.35 : (talking ? 1.08 : 0.8)) + Math.sin(now * 0.012 + s) * 0.15;
            sp.setAttribute('transform', 'translate(' + (bx + dx).toFixed(1) + ', ' + (by + dy).toFixed(1) + ') scale(' + sc.toFixed(2) + ')');
          }
        } else if (useMcp) {
          // TRON Master Control Program (MCP) 60fps Hologram Animation
          const hoverY = Math.sin(now * 0.0034) * 6 + bounceY * 0.65;
          const glitchX = shouting ? (Math.random() - 0.5) * 10 * bStr : 0;
          mcpWrap.style.transform = 'translate(' + glitchX.toFixed(1) + 'px, ' + hoverY.toFixed(1) + 'px) scale(' + squashX.toFixed(3) + ', ' + stretchY.toFixed(3) + ')';
          mcpWrap.style.filter = 'drop-shadow(0 0 ' + (glowPx + 6) + 'px ' + glowCol + ')';
          mcpWrap.style.opacity = String(dimOpacity);

          // Rotate 3D vertical cone facet ribs continuously (faster when speaking!)
          const rotSpeed = 0.0009 + smoothLevel * 0.0022;
          for (let i = 0; i < mcpRibs.length; i++) {
            const rib = mcpRibs[i];
            if (!rib) continue;
            const ang = (i / mcpRibs.length) * Math.PI + now * rotSpeed;
            const sinA = Math.sin(ang);
            const xTop = 210 + Math.cos(ang) * 82;
            const xBot = 210 + Math.cos(ang) * 132;
            rib.setAttribute('x1', xTop.toFixed(1));
            rib.setAttribute('x2', xBot.toFixed(1));
            rib.setAttribute('opacity', (0.18 + Math.abs(sinA) * 0.45).toFixed(2));
          }
          // Rotating dashed hologram rings + descending scan beam
          if (mcpRingTop) mcpRingTop.setAttribute('stroke-dashoffset', (-now * 0.04).toFixed(1));
          if (mcpRingBot) mcpRingBot.setAttribute('stroke-dashoffset', (now * 0.05).toFixed(1));
          if (mcpScanBeam) mcpScanBeam.setAttribute('y', (56 + ((now * 0.14) % 315)).toFixed(1));
          if (mcpAuraEl) mcpAuraEl.setAttribute('opacity', (0.35 + smoothLevel * 0.65).toFixed(2));

          // Voice-reactive segmented MCP mouth + 5 equalizer bars
          const mouthOpen = talking ? Math.min(1, 0.25 + smoothLevel * 1.4) : 0.04;
          const mh = 7 + mouthOpen * 26;
          if (mcpMouthOuter) {
            mcpMouthOuter.setAttribute('points', '-56,' + (-mh).toFixed(1) + ' 56,' + (-mh).toFixed(1) + ' 44,' + mh.toFixed(1) + ' -44,' + mh.toFixed(1));
          }
          if (mcpMouthGlow) {
            mcpMouthGlow.setAttribute('y', (-mh * 0.72).toFixed(1));
            mcpMouthGlow.setAttribute('height', (mh * 1.44).toFixed(1));
            mcpMouthGlow.setAttribute('opacity', (0.28 + mouthOpen * 0.72).toFixed(2));
          }
          for (let e = 0; e < mcpEqs.length; e++) {
            const bar = mcpEqs[e];
            if (!bar) continue;
            const wave = talking ? (0.45 + 0.55 * Math.abs(Math.sin(now * 0.024 + e * 1.35))) : 0.18;
            const bh = Math.max(4, mh * 1.45 * wave);
            bar.setAttribute('y', (-bh * 0.5).toFixed(1));
            bar.setAttribute('height', bh.toFixed(1));
          }
          if (mcpEyes) mcpEyes.setAttribute('transform', isBlinking ? 'translate(0,-14) scale(1, 0.16)' : 'translate(0,0) scale(1, 1)');
          if (mcpFace) mcpFace.setAttribute('transform', 'translate(210, ' + (212 - smoothLevel * 8).toFixed(1) + ')');
        } else {
          // Reactive Ghostface vector animation
          gfWrap.style.transform = 'translate(' + shoutShakeX.toFixed(1) + 'px, ' + (bounceY + idleBreath).toFixed(1) + 'px) rotate(' + tilt.toFixed(2) + 'deg) scale(' + squashX.toFixed(3) + ', ' + stretchY.toFixed(3) + ')';
          gfWrap.style.filter = 'drop-shadow(0 0 ' + glowPx + 'px ' + glowCol + ')';
          gfWrap.style.opacity = String(dimOpacity);

          // Continuous mouth opening proportional to voice level
          const mouthOpen = talking ? Math.min(1, 0.28 + smoothLevel * 1.45) : 0.06;
          const rx = 18 + mouthOpen * 12;
          const ry = 10 + mouthOpen * 38;
          gfMouth.setAttribute('rx', rx.toFixed(1));
          gfMouth.setAttribute('ry', ry.toFixed(1));
          gfMouthInner.setAttribute('opacity', shouting ? '0.9' : (talking ? (mouthOpen * 0.45).toFixed(2) : '0'));
          gfMouthInner.setAttribute('ry', (ry * 0.45).toFixed(1));

          // Eye blink + red shout glint
          gfEyes.setAttribute('transform', isBlinking ? 'translate(0,-18) scale(1, 0.14)' : 'translate(0,0) scale(1, 1)');
          const glintOp = shouting ? '0.95' : (talking && smoothLevel > 0.25 ? '0.45' : '0');
          gfGlintL.setAttribute('opacity', glintOp);
          gfGlintR.setAttribute('opacity', glintOp);

          // Aura & knife sway
          gfAuraEl.setAttribute('opacity', (0.22 + smoothLevel * 0.78).toFixed(2));
          const knifeRot = 14 + Math.sin(now * 0.004) * 4 + (talking ? Math.sin(now * 0.025) * 8 : 0) + (shouting ? 10 : 0);
          const knifeY = 265 + Math.sin(now * 0.0032) * 6 - (talking ? smoothLevel * 18 : 0);
          gfKnife.setAttribute('transform', 'translate(332, ' + knifeY.toFixed(1) + ') rotate(' + knifeRot.toFixed(1) + ')');
          gfHead.setAttribute('transform', 'translate(210, ' + (214 - smoothLevel * 6).toFixed(1) + ')');
        }

        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);

      fetch('/api/avatar', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (d) applyConfig(d); })
        .catch(() => {});

      function connectWs() {
        try {
          const ws = new WebSocket('ws://' + location.host);
          ws.onmessage = (ev) => {
            try {
              const msg = JSON.parse(ev.data);
              if (msg.type === 'avatar-config') applyConfig(msg.data);
              else if (msg.type === 'avatar-level') onLevelFrame(msg.data);
            } catch (e) {}
          };
          ws.onclose = () => setTimeout(connectWs, 2000);
        } catch (e) {}
      }
      connectWs();
    })();
  </script>
</body>
</html>`;

module.exports = { OBS_AVATAR_HTML };
