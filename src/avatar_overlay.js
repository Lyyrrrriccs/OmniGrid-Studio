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
    <!-- High-Quality Dark-Comic / Cel-Shaded Reactive Ghostface Avatar -->
    <div class="av-kda-wrap" id="avGhostfaceWrap" style="display:flex;">
      <svg class="av-kda-fx" viewBox="0 0 420 440" xmlns="http://www.w3.org/2000/svg" id="gfFxSvg">
        <defs>
          <radialGradient id="gfAura" cx="50%" cy="54%" r="50%">
            <stop offset="0%" stop-color="#ef4444" stop-opacity="0.72" id="gfAuraC1" />
            <stop offset="52%" stop-color="#991b1b" stop-opacity="0.32" />
            <stop offset="100%" stop-color="#000000" stop-opacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="210" cy="240" rx="188" ry="188" fill="url(#gfAura)" id="gfAuraEl" opacity="0.32" />
        <g id="gfSlashGroup" transform="translate(210, 232)" opacity="0.22">
          <path d="M-158 -124 C-62 -174 68 -172 162 -118 C64 -150 -58 -150 -158 -124 Z" fill="#ef4444" stroke="#050205" stroke-width="2.5" />
          <path d="M-182 14 C-152 -84 -108 -148 -36 -184 C-92 -128 -134 -68 -182 14 Z" fill="#dc2626" stroke="#050205" stroke-width="2.2" />
          <path d="M182 14 C152 -84 108 -148 36 -184 C92 -128 134 -68 182 14 Z" fill="#dc2626" stroke="#050205" stroke-width="2.2" />
          <path d="M-168 128 C-188 46 -186 -42 -152 -112 C-166 -42 -166 42 -168 128 Z" fill="#f87171" stroke="#050205" stroke-width="2" />
          <path d="M168 128 C188 46 186 -42 152 -112 C166 -42 166 42 168 128 Z" fill="#f87171" stroke="#050205" stroke-width="2" />
        </g>
        <g id="gfSparks" opacity="0.4">
          <polygon id="gfSp0" points="0,-14 7,0 0,14 -7,0" fill="#ef4444" stroke="#050205" stroke-width="2" transform="translate(56, 130)" />
          <polygon id="gfSp1" points="0,-16 8,0 0,16 -8,0" fill="#f87171" stroke="#050205" stroke-width="2" transform="translate(364, 148)" />
          <polygon id="gfSp2" points="0,-12 6,0 0,12 -6,0" fill="#dc2626" stroke="#050205" stroke-width="2" transform="translate(72, 290)" />
          <polygon id="gfSp3" points="0,-15 7.5,0 0,15 -7.5,0" fill="#fecaca" stroke="#050205" stroke-width="2" transform="translate(348, 286)" />
        </g>
      </svg>
      <img class="av-kda-img" id="avGfImg" src="/api/theme-asset/ghostface-avatar-idle.png" alt="Ghostface Avatar" />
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

    <!-- Chilling Adventures of Sabrina Cel-Shaded Dark-Witch Reactive Avatar -->
    <div class="av-kda-wrap" id="avSabrinaWrap" style="display:none;">
      <svg class="av-kda-fx" viewBox="0 0 420 440" xmlns="http://www.w3.org/2000/svg" id="sabFxSvg">
        <defs>
          <radialGradient id="sabAura" cx="50%" cy="52%" r="50%">
            <stop offset="0%" stop-color="#dc2626" stop-opacity="0.72" id="sabAuraC1" />
            <stop offset="52%" stop-color="#7f1d1d" stop-opacity="0.34" />
            <stop offset="100%" stop-color="#000000" stop-opacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="210" cy="236" rx="188" ry="188" fill="url(#sabAura)" id="sabAuraEl" opacity="0.34" />
        <circle id="sabMoonHalo" cx="210" cy="186" r="118" fill="none" stroke="#dc2626" stroke-width="2.5" opacity="0.28" />
        <g id="sabRuneGroup" transform="translate(210, 210)" opacity="0.28">
          <circle cx="0" cy="0" r="164" fill="none" stroke="#fbbf24" stroke-width="1.6" stroke-dasharray="6 8" />
          <circle cx="0" cy="0" r="142" fill="none" stroke="#dc2626" stroke-width="2.2" stroke-dasharray="22 10" />
          <polygon points="0,-168 38,-38 168,0 38,38 0,168 -38,38 -168,0 -38,-38" fill="none" stroke="#fde68a" stroke-width="1.6" opacity="0.75" />
          <polygon points="0,-148 28,-28 148,0 28,28 0,148 -28,28 -148,0 -28,-28" fill="none" stroke="#ef4444" stroke-width="1.5" transform="rotate(45)" opacity="0.7" />
          <circle cx="0" cy="-164" r="6" fill="#fde047" stroke="#070309" stroke-width="2" />
          <circle cx="164" cy="0" r="6" fill="#ef4444" stroke="#070309" stroke-width="2" />
          <circle cx="0" cy="164" r="6" fill="#fde047" stroke="#070309" stroke-width="2" />
          <circle cx="-164" cy="0" r="6" fill="#ef4444" stroke="#070309" stroke-width="2" />
        </g>
        <g id="sabSparks" opacity="0.42">
          <polygon id="sabSp0" points="0,-14 7,0 0,14 -7,0" fill="#fde047" stroke="#070309" stroke-width="2" transform="translate(56, 128)" />
          <polygon id="sabSp1" points="0,-16 8,0 0,16 -8,0" fill="#ef4444" stroke="#070309" stroke-width="2" transform="translate(364, 144)" />
          <polygon id="sabSp2" points="0,-12 6,0 0,12 -6,0" fill="#fbbf24" stroke="#070309" stroke-width="2" transform="translate(72, 294)" />
          <polygon id="sabSp3" points="0,-15 7.5,0 0,15 -7.5,0" fill="#f87171" stroke="#070309" stroke-width="2" transform="translate(348, 286)" />
        </g>
      </svg>
      <img class="av-kda-img" id="avSabImg" alt="Sabrina Spellman Avatar" />
    </div>

    <!-- Stranger Things Chief Jim Hopper Retro-Comic Reactive Avatar -->
    <div class="av-kda-wrap" id="avHopperWrap" style="display:none;">
      <svg class="av-kda-fx" viewBox="0 0 420 440" xmlns="http://www.w3.org/2000/svg" id="hopFxSvg">
        <defs>
          <radialGradient id="hopAura" cx="50%" cy="52%" r="50%">
            <stop offset="0%" stop-color="#e11d48" stop-opacity="0.72" id="hopAuraC1" />
            <stop offset="52%" stop-color="#7f1d1d" stop-opacity="0.34" />
            <stop offset="100%" stop-color="#000000" stop-opacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="210" cy="236" rx="188" ry="188" fill="url(#hopAura)" id="hopAuraEl" opacity="0.34" />
        <polygon id="hopStrobeL" points="210,210 18,44 18,368" fill="#38bdf8" opacity="0.16" />
        <polygon id="hopStrobeR" points="210,210 402,44 402,368" fill="#ef4444" opacity="0.16" />
        <g id="hopRiftGroup" transform="translate(210, 224)" opacity="0.26">
          <polyline points="-172,-96 -136,-54 -158,-8 -124,42 -164,104" fill="none" stroke="#ef4444" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />
          <polyline points="172,-96 138,-50 160,-4 126,44 166,104" fill="none" stroke="#38bdf8" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />
          <polyline points="-96,-176 -48,-152 0,-182 48,-152 96,-176" fill="none" stroke="#e11d48" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
        </g>
        <g id="hopSparks" opacity="0.42">
          <polygon id="hopSp0" points="0,-14 7,0 0,14 -7,0" fill="#bae6fd" stroke="#070309" stroke-width="2" transform="translate(56, 128)" />
          <polygon id="hopSp1" points="0,-16 8,0 0,16 -8,0" fill="#ef4444" stroke="#070309" stroke-width="2" transform="translate(364, 144)" />
          <polygon id="hopSp2" points="0,-12 6,0 0,12 -6,0" fill="#fbbf24" stroke="#070309" stroke-width="2" transform="translate(72, 294)" />
          <polygon id="hopSp3" points="0,-15 7.5,0 0,15 -7.5,0" fill="#f87171" stroke="#070309" stroke-width="2" transform="translate(348, 286)" />
        </g>
      </svg>
      <img class="av-kda-img" id="avHopImg" alt="Chief Jim Hopper Avatar" />
    </div>

    <!-- Perry Rhodan Sci-Fi Space-Opera Cel-Shaded Reactive Avatar -->
    <div class="av-kda-wrap" id="avPerryWrap" style="display:none;">
      <svg class="av-kda-fx" viewBox="0 0 420 440" xmlns="http://www.w3.org/2000/svg" id="perryFxSvg">
        <defs>
          <radialGradient id="perryAura" cx="50%" cy="52%" r="50%">
            <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.72" id="perryAuraC1" />
            <stop offset="52%" stop-color="#1d4ed8" stop-opacity="0.34" />
            <stop offset="100%" stop-color="#000000" stop-opacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="210" cy="236" rx="188" ry="188" fill="url(#perryAura)" id="perryAuraEl" opacity="0.34" />
        <g id="perryOrbitGroup" transform="translate(210, 212)" opacity="0.28">
          <circle cx="0" cy="0" r="154" fill="none" stroke="#7dd3fc" stroke-width="1.6" stroke-dasharray="4 10" opacity="0.75" />
          <ellipse cx="0" cy="0" rx="172" ry="62" fill="none" stroke="#facc15" stroke-width="2.2" stroke-dasharray="18 8" transform="rotate(-18)" />
          <ellipse cx="0" cy="0" rx="164" ry="56" fill="none" stroke="#38bdf8" stroke-width="2" stroke-dasharray="12 10" transform="rotate(22)" />
          <circle cx="-152" cy="-34" r="5.5" fill="#fde047" stroke="#040712" stroke-width="2" />
          <circle cx="152" cy="34" r="5.5" fill="#38bdf8" stroke="#040712" stroke-width="2" />
        </g>
        <g id="perrySparks" opacity="0.42">
          <polygon id="perrySp0" points="0,-14 7,0 0,14 -7,0" fill="#fde047" stroke="#040712" stroke-width="2" transform="translate(56, 128)" />
          <polygon id="perrySp1" points="0,-16 8,0 0,16 -8,0" fill="#38bdf8" stroke="#040712" stroke-width="2" transform="translate(364, 144)" />
          <polygon id="perrySp2" points="0,-12 6,0 0,12 -6,0" fill="#e0f2fe" stroke="#040712" stroke-width="2" transform="translate(72, 294)" />
          <polygon id="perrySp3" points="0,-15 7.5,0 0,15 -7.5,0" fill="#f59e0b" stroke="#040712" stroke-width="2" transform="translate(348, 286)" />
        </g>
      </svg>
      <img class="av-kda-img" id="avPerryImg" alt="Perry Rhodan Avatar" />
    </div>
    <img class="av-custom-img" id="avCustomImg" alt="Reactive Avatar" />
  </div>

  <script>
    (function initReactiveAvatar() {
      const stage = document.getElementById('avStage');
      const gfWrap = document.getElementById('avGhostfaceWrap');
      const mcpWrap = document.getElementById('avMcpWrap');
      const customImg = document.getElementById('avCustomImg');
      const gfImg = document.getElementById('avGfImg');
      const gfAuraEl = document.getElementById('gfAuraEl');
      const gfAuraC1 = document.getElementById('gfAuraC1');
      const gfSlashGroup = document.getElementById('gfSlashGroup');
      const gfSparksGroup = document.getElementById('gfSparks');
      const gfSparkEls = [0, 1, 2, 3].map((i) => document.getElementById('gfSp' + i));

      const GF_FRAMES = {
        idle: '/api/theme-asset/ghostface-avatar-idle.png',
        talking: '/api/theme-asset/ghostface-avatar-talking.png',
        blink: '/api/theme-asset/ghostface-avatar-blink.png',
        shout: '/api/theme-asset/ghostface-avatar-shout.png'
      };
      // Preload all 4 Ghostface expression frames for zero-flicker switching
      Object.values(GF_FRAMES).forEach((src) => {
        const pre = new Image();
        pre.src = src;
      });
      let lastGfFrame = '';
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
      const sabWrap = document.getElementById('avSabrinaWrap');
      const sabImg = document.getElementById('avSabImg');
      const sabAuraEl = document.getElementById('sabAuraEl');
      const sabAuraC1 = document.getElementById('sabAuraC1');
      const sabMoonHalo = document.getElementById('sabMoonHalo');
      const sabRuneGroup = document.getElementById('sabRuneGroup');
      const sabSparksGroup = document.getElementById('sabSparks');
      const sabSparkEls = [0, 1, 2, 3].map((i) => document.getElementById('sabSp' + i));

      const SAB_FRAMES = {
        idle: '/api/theme-asset/sabrina-avatar-idle.png',
        talking: '/api/theme-asset/sabrina-avatar-talking.png',
        blink: '/api/theme-asset/sabrina-avatar-blink.png',
        shout: '/api/theme-asset/sabrina-avatar-shout.png'
      };
      // Preload all 4 Sabrina expression frames for zero-flicker switching
      Object.values(SAB_FRAMES).forEach((src) => {
        const pre = new Image();
        pre.src = src;
      });
      let lastSabFrame = '';
      const hopWrap = document.getElementById('avHopperWrap');
      const hopImg = document.getElementById('avHopImg');
      const hopAuraEl = document.getElementById('hopAuraEl');
      const hopAuraC1 = document.getElementById('hopAuraC1');
      const hopStrobeL = document.getElementById('hopStrobeL');
      const hopStrobeR = document.getElementById('hopStrobeR');
      const hopRiftGroup = document.getElementById('hopRiftGroup');
      const hopSparksGroup = document.getElementById('hopSparks');
      const hopSparkEls = [0, 1, 2, 3].map((i) => document.getElementById('hopSp' + i));

      const HOP_FRAMES = {
        idle: '/api/theme-asset/hopper-avatar-idle.png',
        talking: '/api/theme-asset/hopper-avatar-talking.png',
        blink: '/api/theme-asset/hopper-avatar-blink.png',
        shout: '/api/theme-asset/hopper-avatar-shout.png'
      };
      // Preload all 4 Hopper expression frames for zero-flicker switching
      Object.values(HOP_FRAMES).forEach((src) => {
        const pre = new Image();
        pre.src = src;
      });
      let lastHopFrame = '';
      const perryWrap = document.getElementById('avPerryWrap');
      const perryImg = document.getElementById('avPerryImg');
      const perryAuraEl = document.getElementById('perryAuraEl');
      const perryAuraC1 = document.getElementById('perryAuraC1');
      const perryOrbitGroup = document.getElementById('perryOrbitGroup');
      const perrySparksGroup = document.getElementById('perrySparks');
      const perrySparkEls = [0, 1, 2, 3].map((i) => document.getElementById('perrySp' + i));

      const PERRY_FRAMES = {
        idle: '/api/theme-asset/perry-avatar-idle.png',
        talking: '/api/theme-asset/perry-avatar-talking.png',
        blink: '/api/theme-asset/perry-avatar-blink.png',
        shout: '/api/theme-asset/perry-avatar-shout.png'
      };
      // Preload all 4 Perry Rhodan expression frames for zero-flicker switching
      Object.values(PERRY_FRAMES).forEach((src) => {
        const pre = new Image();
        pre.src = src;
      });
      let lastPerryFrame = '';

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
        if (sabAuraC1 && cfg.glowColor) sabAuraC1.setAttribute('stop-color', cfg.glowColor);
        if (hopAuraC1 && cfg.glowColor) hopAuraC1.setAttribute('stop-color', cfg.glowColor);
        if (perryAuraC1 && cfg.glowColor) perryAuraC1.setAttribute('stop-color', cfg.glowColor);
        const useCustom = cfg.preset === 'custom' && Boolean(cfg.customAssets.idle || cfg.customAssets.talking);
        const useMcp = !useCustom && cfg.preset === 'mcp';
        const useKda = !useCustom && cfg.preset === 'kda-akali';
        const useSabrina = !useCustom && cfg.preset === 'sabrina';
        const useHopper = !useCustom && cfg.preset === 'hopper';
        const usePerry = !useCustom && cfg.preset === 'perry-rhodan';
        gfWrap.style.display = (!useCustom && !useMcp && !useKda && !useSabrina && !useHopper && !usePerry) ? 'flex' : 'none';
        mcpWrap.style.display = useMcp ? 'flex' : 'none';
        kdaWrap.style.display = useKda ? 'flex' : 'none';
        sabWrap.style.display = useSabrina ? 'flex' : 'none';
        hopWrap.style.display = useHopper ? 'flex' : 'none';
        perryWrap.style.display = usePerry ? 'flex' : 'none';
        customImg.style.display = useCustom ? 'block' : 'none';
        lastShownSrc = '';
        lastKdaFrame = '';
        lastSabFrame = '';
        lastHopFrame = '';
        lastPerryFrame = '';
        lastGfFrame = '';
        // Preload custom avatar frames (e.g. Selfie -> Avatar pack) for zero-flicker switching
        Object.values(cfg.customAssets || {}).forEach((src) => {
          if (typeof src === 'string' && src) {
            const pre = new Image();
            pre.src = src;
          }
        });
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
        const useSabrina = !useCustom && cfg.preset === 'sabrina';
        const useHopper = !useCustom && cfg.preset === 'hopper';
        const usePerry = !useCustom && cfg.preset === 'perry-rhodan';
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
        } else if (useSabrina) {
          // Chilling Adventures of Sabrina Cel-Shaded Dark-Witch Avatar
          let frameKey = 'idle';
          if (shouting) frameKey = 'shout';
          else if (talking) frameKey = 'talking';
          else if (isBlinking) frameKey = 'blink';
          const targetSrc = SAB_FRAMES[frameKey];
          if (targetSrc && targetSrc !== lastSabFrame) {
            lastSabFrame = targetSrc;
            sabImg.src = targetSrc;
          }
          sabImg.style.transform = 'translate(' + shoutShakeX.toFixed(1) + 'px, ' + (bounceY + idleBreath).toFixed(1) + 'px) rotate(' + tilt.toFixed(2) + 'deg) scale(' + squashX.toFixed(3) + ', ' + stretchY.toFixed(3) + ')';
          sabImg.style.filter = 'drop-shadow(4px 4px 0 #070309) drop-shadow(0 0 ' + glowPx + 'px ' + glowCol + ')';
          sabWrap.style.opacity = String(dimOpacity);

          if (sabAuraEl) sabAuraEl.setAttribute('opacity', (0.28 + smoothLevel * 0.72).toFixed(2));
          if (sabMoonHalo) {
            sabMoonHalo.setAttribute('r', (shouting ? 132 : (116 + smoothLevel * 18)).toFixed(1));
            sabMoonHalo.setAttribute('opacity', (shouting ? 0.88 : (0.24 + smoothLevel * 0.48)).toFixed(2));
          }
          if (sabRuneGroup) {
            const runeScale = shouting ? (1.12 + Math.sin(now * 0.045) * 0.04) : (talking ? (0.96 + smoothLevel * 0.16) : 0.86);
            const runeRot = now * (shouting ? -0.028 : (talking ? -0.012 : -0.003));
            sabRuneGroup.setAttribute('transform', 'translate(210, 210) rotate(' + (runeRot % 360).toFixed(1) + ') scale(' + runeScale.toFixed(3) + ')');
            sabRuneGroup.setAttribute('opacity', (shouting ? 0.94 : (talking ? (0.4 + smoothLevel * 0.45) : 0.18)).toFixed(2));
          }
          if (sabSparksGroup) {
            sabSparksGroup.setAttribute('opacity', (shouting ? 1 : (talking ? (0.55 + smoothLevel * 0.4) : 0.28)).toFixed(2));
          }
          const sabSparkPos = [
            [56, 128, 1],
            [364, 144, -1],
            [72, 294, 1],
            [348, 286, -1]
          ];
          for (let s = 0; s < sabSparkEls.length; s++) {
            const sp = sabSparkEls[s];
            if (!sp) continue;
            const [bx, by, dir] = sabSparkPos[s];
            const dy = Math.sin(now * 0.005 + s * 1.6) * (talking ? 12 : 6) - smoothLevel * 18;
            const dx = dir * smoothLevel * 14;
            const sc = (shouting ? 1.35 : (talking ? 1.08 : 0.8)) + Math.sin(now * 0.012 + s) * 0.15;
            sp.setAttribute('transform', 'translate(' + (bx + dx).toFixed(1) + ', ' + (by + dy).toFixed(1) + ') scale(' + sc.toFixed(2) + ')');
          }
        } else if (useHopper) {
          // Stranger Things Chief Jim Hopper 1980s Retro-Comic Avatar
          let frameKey = 'idle';
          if (shouting) frameKey = 'shout';
          else if (talking) frameKey = 'talking';
          else if (isBlinking) frameKey = 'blink';
          const targetSrc = HOP_FRAMES[frameKey];
          if (targetSrc && targetSrc !== lastHopFrame) {
            lastHopFrame = targetSrc;
            hopImg.src = targetSrc;
          }
          hopImg.style.transform = 'translate(' + shoutShakeX.toFixed(1) + 'px, ' + (bounceY + idleBreath).toFixed(1) + 'px) rotate(' + tilt.toFixed(2) + 'deg) scale(' + squashX.toFixed(3) + ', ' + stretchY.toFixed(3) + ')';
          hopImg.style.filter = 'drop-shadow(4px 4px 0 #070309) drop-shadow(0 0 ' + glowPx + 'px ' + glowCol + ')';
          hopWrap.style.opacity = String(dimOpacity);

          if (hopAuraEl) hopAuraEl.setAttribute('opacity', (0.28 + smoothLevel * 0.72).toFixed(2));
          // Alternating Hawkins Police cruiser blue/red patrol strobes
          const strobeWave = Math.sin(now * (shouting ? 0.022 : (talking ? 0.014 : 0.003)));
          const strobeBase = shouting ? 0.36 : (talking ? (0.14 + smoothLevel * 0.18) : 0.06);
          if (hopStrobeL) hopStrobeL.setAttribute('opacity', Math.max(0.02, strobeBase + strobeWave * strobeBase).toFixed(2));
          if (hopStrobeR) hopStrobeR.setAttribute('opacity', Math.max(0.02, strobeBase - strobeWave * strobeBase).toFixed(2));
          if (hopRiftGroup) {
            const riftScale = shouting ? (1.08 + Math.sin(now * 0.05) * 0.04) : (talking ? (0.96 + smoothLevel * 0.14) : 0.88);
            const riftJitX = shouting ? Math.sin(now * 0.08) * 3 : 0;
            hopRiftGroup.setAttribute('transform', 'translate(' + (210 + riftJitX).toFixed(1) + ', 224) scale(' + riftScale.toFixed(3) + ')');
            hopRiftGroup.setAttribute('opacity', (shouting ? 0.92 : (talking ? (0.38 + smoothLevel * 0.45) : 0.16)).toFixed(2));
          }
          if (hopSparksGroup) {
            hopSparksGroup.setAttribute('opacity', (shouting ? 1 : (talking ? (0.55 + smoothLevel * 0.4) : 0.28)).toFixed(2));
          }
          const hopSparkPos = [
            [56, 128, 1],
            [364, 144, -1],
            [72, 294, 1],
            [348, 286, -1]
          ];
          for (let s = 0; s < hopSparkEls.length; s++) {
            const sp = hopSparkEls[s];
            if (!sp) continue;
            const [bx, by, dir] = hopSparkPos[s];
            const dy = Math.sin(now * 0.005 + s * 1.6) * (talking ? 12 : 6) - smoothLevel * 18;
            const dx = dir * smoothLevel * 14;
            const sc = (shouting ? 1.35 : (talking ? 1.08 : 0.8)) + Math.sin(now * 0.012 + s) * 0.15;
            sp.setAttribute('transform', 'translate(' + (bx + dx).toFixed(1) + ', ' + (by + dy).toFixed(1) + ') scale(' + sc.toFixed(2) + ')');
          }
        } else if (usePerry) {
          // Perry Rhodan Space-Opera Cel-Shaded Reactive Avatar
          let frameKey = 'idle';
          if (shouting) frameKey = 'shout';
          else if (talking) frameKey = 'talking';
          else if (isBlinking) frameKey = 'blink';
          const targetSrc = PERRY_FRAMES[frameKey];
          if (targetSrc && targetSrc !== lastPerryFrame) {
            lastPerryFrame = targetSrc;
            perryImg.src = targetSrc;
          }
          perryImg.style.transform = 'translate(' + shoutShakeX.toFixed(1) + 'px, ' + (bounceY + idleBreath).toFixed(1) + 'px) rotate(' + tilt.toFixed(2) + 'deg) scale(' + squashX.toFixed(3) + ', ' + stretchY.toFixed(3) + ')';
          perryImg.style.filter = 'drop-shadow(4px 4px 0 #040712) drop-shadow(0 0 ' + glowPx + 'px ' + glowCol + ')';
          perryWrap.style.opacity = String(dimOpacity);

          if (perryAuraEl) perryAuraEl.setAttribute('opacity', (0.28 + smoothLevel * 0.72).toFixed(2));
          if (perryOrbitGroup) {
            const orbScale = shouting ? (1.12 + Math.sin(now * 0.045) * 0.04) : (talking ? (0.96 + smoothLevel * 0.16) : 0.88);
            const orbRot = now * (shouting ? 0.036 : (talking ? 0.014 : 0.004));
            perryOrbitGroup.setAttribute('transform', 'translate(210, 212) rotate(' + (orbRot % 360).toFixed(1) + ') scale(' + orbScale.toFixed(3) + ')');
            perryOrbitGroup.setAttribute('opacity', (shouting ? 0.96 : (talking ? (0.42 + smoothLevel * 0.45) : 0.22)).toFixed(2));
          }
          if (perrySparksGroup) {
            perrySparksGroup.setAttribute('opacity', (shouting ? 1 : (talking ? (0.55 + smoothLevel * 0.4) : 0.3)).toFixed(2));
          }
          const perrySparkPos = [
            [56, 128, 1],
            [364, 144, -1],
            [72, 294, 1],
            [348, 286, -1]
          ];
          for (let s = 0; s < perrySparkEls.length; s++) {
            const sp = perrySparkEls[s];
            if (!sp) continue;
            const [bx, by, dir] = perrySparkPos[s];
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
          // High-Quality Dark-Comic / Cel-Shaded Ghostface Expression Avatar
          let frameKey = 'idle';
          if (shouting) frameKey = 'shout';
          else if (talking) frameKey = 'talking';
          else if (isBlinking) frameKey = 'blink';
          const targetSrc = GF_FRAMES[frameKey];
          if (targetSrc && targetSrc !== lastGfFrame) {
            lastGfFrame = targetSrc;
            gfImg.src = targetSrc;
          }
          gfImg.style.transform = 'translate(' + shoutShakeX.toFixed(1) + 'px, ' + (bounceY + idleBreath).toFixed(1) + 'px) rotate(' + tilt.toFixed(2) + 'deg) scale(' + squashX.toFixed(3) + ', ' + stretchY.toFixed(3) + ')';
          gfImg.style.filter = 'drop-shadow(4px 4px 0 #050205) drop-shadow(0 0 ' + glowPx + 'px ' + glowCol + ')';
          gfWrap.style.opacity = String(dimOpacity);

          if (gfAuraEl) gfAuraEl.setAttribute('opacity', (0.28 + smoothLevel * 0.72).toFixed(2));
          if (gfSlashGroup) {
            const slashScale = shouting ? (1.12 + Math.sin(now * 0.05) * 0.05) : (talking ? (0.94 + smoothLevel * 0.2) : 0.8);
            const slashRot = shouting ? Math.sin(now * 0.03) * 8 : (talking ? Math.sin(now * 0.012) * 4 : Math.sin(now * 0.002) * 2);
            gfSlashGroup.setAttribute('transform', 'translate(210, 232) rotate(' + slashRot.toFixed(1) + ') scale(' + slashScale.toFixed(3) + ')');
            gfSlashGroup.setAttribute('opacity', (shouting ? 0.92 : (talking ? (0.35 + smoothLevel * 0.5) : 0.14)).toFixed(2));
          }
          if (gfSparksGroup) {
            gfSparksGroup.setAttribute('opacity', (shouting ? 1 : (talking ? (0.52 + smoothLevel * 0.42) : 0.26)).toFixed(2));
          }
          const gfSparkPos = [
            [56, 130, 1],
            [364, 148, -1],
            [72, 290, 1],
            [348, 286, -1]
          ];
          for (let s = 0; s < gfSparkEls.length; s++) {
            const sp = gfSparkEls[s];
            if (!sp) continue;
            const [bx, by, dir] = gfSparkPos[s];
            const dy = Math.sin(now * 0.005 + s * 1.6) * (talking ? 12 : 6) - smoothLevel * 18;
            const dx = dir * smoothLevel * 14;
            const sc = (shouting ? 1.35 : (talking ? 1.08 : 0.8)) + Math.sin(now * 0.012 + s) * 0.15;
            sp.setAttribute('transform', 'translate(' + (bx + dx).toFixed(1) + ', ' + (by + dy).toFixed(1) + ') scale(' + sc.toFixed(2) + ')');
          }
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
