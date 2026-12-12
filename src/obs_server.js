const http = require('http');
const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');
const { OBS_SHOUTOUT_HTML, OBS_STREAM_SCREEN_HTML, OBS_CHRISTMAS_OVERLAY_HTML } = require('./stream_screens');
const { OBS_AVATAR_HTML } = require('./avatar_overlay');
const {
  OBS_LABELS_HTML,
  OBS_EMOTE_WALL_HTML,
  OBS_WEBCAM_FRAME_HTML,
  OBS_SUBATHON_HTML,
  OBS_HYPE_TRAIN_HTML,
  OBS_VIEWERS_HTML,
  OBS_SOCIALS_HTML
} = require('./community_overlays');

const OBS_OVERLAY_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <title>OmniGrid OBS Stream-Overlay</title>
  <style>
    :root {
      --name-size: 14px;
      --msg-size: 14px;
      --msg-pad-v: 4px;
      --msg-pad-h: 8px;
      --msg-gap: 0px;
      --sep-display: 1px;
      --sep-color: rgba(255, 255, 255, 0.10);
      --chat-bg: rgba(11, 15, 25, 0.0);
      --item-bg: rgba(13, 17, 26, 0.65);
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: var(--chat-bg);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #f8fafc;
      overflow: hidden;
      height: 100vh;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      padding: 8px;
    }
    #pinnedBox {
      position: fixed;
      top: 8px;
      left: 8px;
      right: 8px;
      background: rgba(15, 23, 42, 0.94);
      border: 2px solid #f59e0b;
      border-radius: 10px;
      padding: 8px 12px;
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.65);
      display: none;
      z-index: 50;
    }
    #pinnedBox.active { display: block; }
    .pin-label {
      font-size: 9.5px;
      font-weight: 800;
      color: #fbbf24;
      letter-spacing: 0.8px;
      text-transform: uppercase;
      margin-bottom: 3px;
    }
    #chatList {
      display: flex;
      flex-direction: column;
      gap: var(--msg-gap);
      max-height: 94vh;
      overflow: hidden;
      justify-content: flex-end;
    }
    .msg-row {
      padding: var(--msg-pad-v) var(--msg-pad-h);
      font-size: var(--msg-size);
      line-height: 1.38;
      word-wrap: break-word;
      overflow-wrap: anywhere;
      border-bottom: var(--sep-display) solid var(--sep-color);
      background: var(--item-bg);
    }
    body.style-bubbles .msg-row {
      border-radius: 8px;
      border-left: 3px solid #9146ff;
      border-bottom: none;
      margin-bottom: 4px;
    }
    body.style-bubbles .msg-row.twitch { border-left-color: #9146ff; }
    body.style-bubbles .msg-row.youtube { border-left-color: #ff0033; }
    body.style-bubbles .msg-row.tiktok { border-left-color: #00f2fe; }
    body.chat-theme-lol #chatList { gap: 5px; }
    body.chat-theme-lol .msg-row {
      position: relative;
      background: linear-gradient(145deg, rgba(9, 20, 40, 0.92) 0%, rgba(1, 10, 19, 0.94) 100%) !important;
      border: 1px solid rgba(200, 170, 110, 0.52);
      border-left: 3px solid #0ac8b9;
      border-radius: 3px;
      padding: 6px 10px;
      color: #f0e6d2;
      box-shadow: inset 0 0 0 1px rgba(200, 170, 110, 0.16), 0 4px 14px rgba(0, 0, 0, 0.45);
    }
    body.chat-theme-lol .msg-row::after {
      content: "";
      position: absolute;
      top: 0;
      right: 0;
      width: 7px;
      height: 7px;
      border-top: 1.5px solid #c8aa6e;
      border-right: 1.5px solid #c8aa6e;
      pointer-events: none;
    }
    body.chat-theme-lol .author {
      font-family: Georgia, "Times New Roman", serif;
      letter-spacing: 0.03em;
      text-shadow: 0 0 8px rgba(10, 200, 185, 0.35);
    }
    body.chat-theme-lol .badge {
      background: rgba(200, 170, 110, 0.18);
      border: 1px solid rgba(200, 170, 110, 0.5);
      color: #f0e6d2;
    }
    body.chat-theme-lol #pinnedBox {
      background: linear-gradient(155deg, rgba(9, 20, 40, 0.96), rgba(1, 10, 19, 0.98));
      border: 2px solid #c8aa6e;
      border-radius: 4px;
    }
    body.chat-theme-lol .pin-label { color: #0ac8b9; }

    body.chat-theme-valorant #chatList { gap: 5px; }
    body.chat-theme-valorant .msg-row {
      background: linear-gradient(135deg, rgba(15, 25, 35, 0.93) 0%, rgba(19, 28, 39, 0.94) 80%, rgba(45, 16, 22, 0.92) 100%) !important;
      border: 1px solid rgba(236, 232, 225, 0.16);
      border-left: 3.5px solid #ff4655;
      border-radius: 0;
      clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 0 100%);
      padding: 6px 12px 6px 10px;
      color: #ece8e1;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.5);
    }
    body.chat-theme-valorant .author {
      text-transform: uppercase;
      letter-spacing: 0.05em;
      font-weight: 900;
    }
    body.chat-theme-valorant .badge {
      background: rgba(255, 70, 85, 0.22);
      border: 1px solid #ff4655;
      color: #ff8b94;
      border-radius: 1px;
    }
    body.chat-theme-valorant #pinnedBox {
      background: linear-gradient(135deg, rgba(15, 25, 35, 0.97), rgba(45, 16, 22, 0.96));
      border: 2px solid #ff4655;
      border-radius: 0;
      clip-path: polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 12px 100%, 0 calc(100% - 12px));
    }
    body.chat-theme-valorant .pin-label { color: #ff4655; }

    body.chat-theme-tron #chatList { gap: 5px; }
    body.chat-theme-tron .msg-row {
      background: linear-gradient(145deg, rgba(2, 10, 22, 0.92), rgba(4, 20, 36, 0.94)) !important;
      border: 1px solid rgba(0, 240, 255, 0.45);
      border-left: 3px solid #00f0ff;
      border-radius: 2px;
      clip-path: polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%);
      padding: 6px 10px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      color: #e0fbff;
      box-shadow: 0 0 14px rgba(0, 240, 255, 0.14);
    }
    body.chat-theme-tron .badge {
      background: rgba(255, 106, 0, 0.2);
      border: 1px solid #ff6a00;
      color: #ff9f4d;
    }
    body.chat-theme-tron #pinnedBox {
      background: rgba(2, 12, 24, 0.96);
      border: 1.5px solid #00f0ff;
      border-radius: 2px;
    }
    body.chat-theme-tron .pin-label { color: #00f0ff; }

    @keyframes chatBubbleIn {
      from { opacity: 0; transform: translateY(10px) scale(0.96); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }

    /* 1. Chat Bubbles — Glassmorphism */
    body.chat-theme-bubbles-glass #chatList { gap: 8px; }
    body.chat-theme-bubbles-glass .msg-row {
      position: relative;
      background: linear-gradient(135deg, rgba(255, 255, 255, 0.14), rgba(15, 23, 42, 0.62)) !important;
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border: 1px solid rgba(255, 255, 255, 0.24);
      border-bottom: 1px solid rgba(255, 255, 255, 0.16);
      border-radius: 16px 16px 16px 4px;
      padding: 8px 13px;
      margin-bottom: 2px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.22);
      animation: chatBubbleIn 0.24s cubic-bezier(.22,1,.36,1);
    }
    body.chat-theme-bubbles-glass .msg-row.twitch { border-left: 3.5px solid #a855f7; }
    body.chat-theme-bubbles-glass .msg-row.youtube { border-left: 3.5px solid #ff3355; }
    body.chat-theme-bubbles-glass .msg-row.tiktok { border-left: 3.5px solid #00f2fe; }
    body.chat-theme-bubbles-glass .author {
      display: inline-block;
      padding: 1px 7px;
      border-radius: 999px;
      background: rgba(2, 6, 23, 0.48);
      margin-right: 6px;
    }
    body.chat-theme-bubbles-glass #pinnedBox {
      background: linear-gradient(135deg, rgba(255,255,255,0.18), rgba(15,23,42,0.82));
      backdrop-filter: blur(14px);
      border: 1.5px solid rgba(255,255,255,0.35);
      border-radius: 16px;
    }

    /* 2. Chat Bubbles — Neon Cyber */
    body.chat-theme-bubbles-neon #chatList { gap: 8px; }
    body.chat-theme-bubbles-neon .msg-row {
      position: relative;
      background: linear-gradient(135deg, rgba(12, 8, 28, 0.92), rgba(18, 12, 42, 0.94)) !important;
      border: 1.5px solid rgba(0, 240, 255, 0.6);
      border-radius: 14px 14px 14px 3px;
      padding: 8px 13px;
      color: #f8fafc;
      box-shadow: 0 0 16px rgba(0, 240, 255, 0.22), inset 0 0 14px rgba(236, 72, 153, 0.14);
      animation: chatBubbleIn 0.22s cubic-bezier(.22,1,.36,1);
    }
    body.chat-theme-bubbles-neon .msg-row.twitch { border-color: rgba(168, 85, 247, 0.85); box-shadow: 0 0 16px rgba(168, 85, 247, 0.28); }
    body.chat-theme-bubbles-neon .msg-row.youtube { border-color: rgba(255, 42, 95, 0.85); box-shadow: 0 0 16px rgba(255, 42, 95, 0.28); }
    body.chat-theme-bubbles-neon .msg-row.tiktok { border-color: rgba(0, 242, 254, 0.85); box-shadow: 0 0 16px rgba(0, 242, 254, 0.28); }
    body.chat-theme-bubbles-neon .author {
      text-shadow: 0 0 10px currentColor;
      letter-spacing: 0.02em;
    }
    body.chat-theme-bubbles-neon #pinnedBox {
      background: linear-gradient(135deg, rgba(18, 8, 36, 0.96), rgba(8, 18, 38, 0.96));
      border: 2px solid #00f0ff;
      border-radius: 14px;
      box-shadow: 0 0 22px rgba(0, 240, 255, 0.35);
    }

    /* 3. Chat Bubbles — Cozy Pastel */
    body.chat-theme-bubbles-pastel #chatList { gap: 9px; }
    body.chat-theme-bubbles-pastel .msg-row {
      background: linear-gradient(145deg, rgba(255, 247, 237, 0.94), rgba(254, 242, 242, 0.93)) !important;
      border: 2px solid rgba(251, 146, 60, 0.55);
      border-radius: 20px 20px 20px 6px;
      padding: 9px 14px;
      color: #292524;
      text-shadow: none;
      box-shadow: 0 6px 18px rgba(28, 25, 23, 0.25);
      animation: chatBubbleIn 0.25s cubic-bezier(.22,1,.36,1);
    }
    body.chat-theme-bubbles-pastel .author {
      display: inline-block;
      background: rgba(251, 146, 60, 0.2);
      color: #9a3412 !important;
      padding: 1px 8px;
      border-radius: 999px;
      margin-right: 6px;
    }
    body.chat-theme-bubbles-pastel .time { color: #78716c; }
    body.chat-theme-bubbles-pastel .badge { background: rgba(251, 113, 133, 0.2); color: #9f1239; border-radius: 999px; }
    body.chat-theme-bubbles-pastel #pinnedBox {
      background: linear-gradient(145deg, #fff7ed, #fef2f2);
      border: 2px solid #fb923c;
      border-radius: 18px;
      color: #292524;
    }
    body.chat-theme-bubbles-pastel .pin-label { color: #ea580c; }

    /* 4. Chat Bubbles — Comic / Pop */
    body.chat-theme-bubbles-comic #chatList { gap: 10px; }
    body.chat-theme-bubbles-comic .msg-row {
      background: #111827 !important;
      border: 2.5px solid #facc15;
      border-radius: 16px 16px 16px 2px;
      padding: 8px 13px;
      color: #ffffff;
      box-shadow: 4px 4px 0 #facc15, 0 8px 18px rgba(0, 0, 0, 0.45);
      animation: chatBubbleIn 0.2s cubic-bezier(.22,1,.36,1);
    }
    body.chat-theme-bubbles-comic .msg-row.twitch { border-color: #c084fc; box-shadow: 4px 4px 0 #9333ea; }
    body.chat-theme-bubbles-comic .msg-row.youtube { border-color: #fb7185; box-shadow: 4px 4px 0 #e11d48; }
    body.chat-theme-bubbles-comic .msg-row.tiktok { border-color: #38bdf8; box-shadow: 4px 4px 0 #0284c7; }
    body.chat-theme-bubbles-comic .author {
      text-transform: uppercase;
      letter-spacing: 0.04em;
      font-weight: 900;
    }
    body.chat-theme-bubbles-comic #pinnedBox {
      background: #111827;
      border: 3px solid #facc15;
      border-radius: 14px;
      box-shadow: 5px 5px 0 #facc15;
    }
    body.chat-theme-bubbles-comic .pin-label { color: #facc15; }

    /* 5. Chat Bubbles — Minimal Clean (iMessage / Broadcast Pill) */
    body.chat-theme-bubbles-minimal #chatList { gap: 7px; }
    body.chat-theme-bubbles-minimal .msg-row {
      background: rgba(15, 23, 42, 0.84) !important;
      border: 1px solid rgba(148, 163, 184, 0.22);
      border-radius: 18px 18px 18px 5px;
      padding: 7px 13px;
      color: #f1f5f9;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.28);
      animation: chatBubbleIn 0.22s ease-out;
    }
    body.chat-theme-bubbles-minimal #pinnedBox {
      background: rgba(15, 23, 42, 0.94);
      border: 1px solid rgba(148, 163, 184, 0.38);
      border-radius: 16px;
    }

    /* 6. Editorial Minimal (Podcast / Product Launch) */
    body.chat-theme-minimal #chatList { gap: 4px; }
    body.chat-theme-minimal .msg-row {
      background: rgba(10, 14, 24, 0.72) !important;
      border: none;
      border-left: 2.5px solid #d4af37;
      border-radius: 0 6px 6px 0;
      padding: 6px 11px;
      color: #f8fafc;
    }
    body.chat-theme-minimal .pin-label { color: #d4af37; }

    /* 7. Club Neon (DJ Stream) */
    body.chat-theme-neon #chatList { gap: 6px; }
    body.chat-theme-neon .msg-row {
      background: linear-gradient(125deg, rgba(12, 8, 28, 0.9), rgba(28, 10, 40, 0.88)) !important;
      border: 1px solid rgba(236, 72, 153, 0.55);
      border-left: 3.5px solid #00e5ff;
      border-radius: 10px;
      padding: 7px 11px;
      box-shadow: 0 0 16px rgba(236, 72, 153, 0.2);
    }
    body.chat-theme-neon .pin-label { color: #f472b6; }

    /* 8. Weihnachten — Winter Glow Bubbles */
    body.chat-theme-christmas #chatList { gap: 8px; }
    body.chat-theme-christmas .msg-row {
      background: linear-gradient(140deg, rgba(10, 28, 21, 0.93), rgba(28, 11, 18, 0.94)) !important;
      border: 1.5px solid rgba(245, 158, 11, 0.65);
      border-left: 3.5px solid #dc2626;
      border-radius: 16px 16px 16px 4px;
      padding: 8px 13px;
      color: #fffbeb;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.42), inset 0 0 12px rgba(245, 158, 11, 0.12);
      animation: chatBubbleIn 0.24s cubic-bezier(.22,1,.36,1);
    }
    body.chat-theme-christmas .author { color: #fde68a !important; text-shadow: 0 0 8px rgba(245, 158, 11, 0.4); }
    body.chat-theme-christmas #pinnedBox {
      background: linear-gradient(140deg, rgba(10, 28, 21, 0.97), rgba(36, 12, 20, 0.97));
      border: 2px solid #f59e0b;
      border-radius: 16px;
    }
    body.chat-theme-christmas .pin-label { color: #fde68a; }
    /* ===== CHAT OVERLAY ALIGNMENT (LEFT / CENTER / RIGHT) ===== */
    body.chat-align-left #chatList { align-items: flex-start; }
    body.chat-align-center #chatList { align-items: center; }
    body.chat-align-right #chatList { align-items: flex-end; }
    body.chat-align-center .msg-row { text-align: center; }
    body.chat-align-right .msg-row { text-align: right; }
    body:not(.style-pill-bubbles):not(.chat-theme-pill-bubbles):is(.chat-align-left, .chat-align-center, .chat-align-right) .msg-row { width: 100%; }

    /* ===== STACKED NAME-PILL + AUTO-WIDTH CHAT-BUBBLE LAYOUT ===== */
    body:is(.style-pill-bubbles, .chat-theme-pill-bubbles) #chatList {
      gap: 10px;
      padding: 6px 4px;
    }
    body:is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-row {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      width: fit-content !important;
      max-width: 94%;
      padding: 0 !important;
      margin: 0 !important;
      background: transparent !important;
      border: none !important;
      border-bottom: none !important;
      box-shadow: none !important;
      clip-path: none !important;
      overflow: visible !important;
      animation: chatBubbleIn 0.24s cubic-bezier(.22,1,.36,1);
    }
    body:is(.style-pill-bubbles, .chat-theme-pill-bubbles).chat-align-center .msg-row {
      align-items: center;
      text-align: center;
    }
    body:is(.style-pill-bubbles, .chat-theme-pill-bubbles).chat-align-right .msg-row {
      align-items: flex-end;
      text-align: right;
    }
    .msg-head-pill {
      position: relative;
      z-index: 3;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      margin-bottom: -10px;
      margin-left: 10px;
      padding: 3px 13px;
      border-radius: 999px;
      background: var(--author-col, #b91c1c);
      color: #ffffff;
      font-size: var(--name-size);
      font-weight: 800;
      line-height: 1.25;
      letter-spacing: 0.01em;
      box-shadow: 0 3px 10px rgba(0, 0, 0, 0.28);
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
      max-width: calc(100% - 16px);
      white-space: nowrap;
    }
    body.chat-align-center .msg-head-pill { margin-left: 0; margin-right: 0; }
    body.chat-align-right .msg-head-pill { margin-left: 0; margin-right: 10px; }
    .msg-head-pill .author {
      margin-right: 0;
      color: #ffffff !important;
      font-size: var(--name-size);
    }
    .msg-head-pill .time {
      color: rgba(255, 255, 255, 0.84);
      font-weight: 600;
      margin-right: 2px;
    }
    .msg-head-pill .plat-icon { margin-right: 0; }
    .msg-head-pill .badge {
      background: rgba(0, 0, 0, 0.24);
      color: #ffffff;
      margin-right: 0;
    }
    .msg-bubble-body {
      position: relative;
      z-index: 1;
      width: fit-content;
      max-width: 100%;
      min-width: 96px;
      padding: 14px 15px 9px 15px;
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.96);
      color: #1e293b;
      font-size: var(--msg-size);
      font-weight: 500;
      line-height: 1.38;
      word-wrap: break-word;
      overflow-wrap: anywhere;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.24);
    }
    body:is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-row.highlight {
      background: transparent !important;
      border: none !important;
    }
    body:is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-row.highlight .msg-bubble-body {
      background: linear-gradient(135deg, #fef3c7, #fde68a) !important;
      color: #1e293b !important;
      box-shadow: 0 4px 18px rgba(245, 158, 11, 0.45), inset 0 0 0 2px #f59e0b !important;
    }
    .msg-row.highlight {
      background: rgba(245, 158, 11, 0.24) !important;
      border-left: 3px solid #fbbf24;
    }
    .time {
      font-size: 0.8em;
      color: #94a3b8;
      margin-right: 5px;
    }
    body.hide-timestamps .time { display: none; }
    .plat-icon {
      display: inline-block;
      font-size: 0.85em;
      font-weight: 800;
      margin-right: 5px;
      vertical-align: baseline;
    }
    body.hide-platicons .plat-icon { display: none; }
    .plat-tag {
      display: inline-block;
      font-size: 0.72em;
      font-weight: 800;
      padding: 1px 5px;
      border-radius: 3px;
      text-transform: uppercase;
    }
    .plat-tag.twitch { background: #9146ff; color: #fff; }
    .plat-tag.youtube { background: #ff0033; color: #fff; }
    .plat-tag.tiktok { background: #00f2fe; color: #000; }
    .author {
      font-size: var(--name-size);
      font-weight: 800;
      margin-right: 5px;
    }
    .badge {
      font-size: 0.72em;
      font-weight: 700;
      background: rgba(255, 255, 255, 0.16);
      padding: 1px 4px;
      border-radius: 3px;
      margin-right: 4px;
    }
    .emote-wrap {
      display: inline-flex;
      align-items: center;
      vertical-align: middle;
      height: 1.2em;
      line-height: 1;
      margin: 0 2px;
    }
    .emote-img {
      max-height: 1.45em;
      height: 1.45em;
      width: auto;
      vertical-align: middle;
      margin: -0.2em 0;
      display: inline-block;
    }
  </style>
</head>
<body>
  <div id="pinnedBox">
    <div class="pin-label">📌 GEPINNTE NACHRICHT</div>
    <div id="pinnedContent"></div>
  </div>
  <div id="chatList"></div>

  <script>
    const chatList = document.getElementById('chatList');
    const pinnedBox = document.getElementById('pinnedBox');
    const pinnedContent = document.getElementById('pinnedContent');
    let appearance = {
      layoutMode: 'inline',
      obsChatTheme: 'auto',
      obsChatAlign: 'left',
      nameFontSize: 13,
      msgFontSize: 13,
      maxNameLength: 16,
      showPlatformIcons: true,
      platformIndicatorStyle: 'icon_only',
      showTimestamps: false,
      msgPadding: 4,
      showSeparator: true,
      sepColor: '#ffffff',
      sepOpacity: 10,
      usernameColorMode: 'user'
    };
    let activeAddonId = '';
    let cachedMessages = [];

    const urlParams = new URLSearchParams(location.search);
    const urlThemeOverride = urlParams.get('theme') || '';
    const urlAlignOverride = urlParams.get('align') || '';
    const urlStyleOverride = urlParams.get('style') || '';
    const ALL_CHAT_THEMES = [
      'lol', 'valorant', 'tron', 'minimal', 'neon', 'christmas', 'pill-bubbles',
      'bubbles-glass', 'bubbles-neon', 'bubbles-pastel', 'bubbles-comic', 'bubbles-minimal'
    ];

    function getResolvedChatTheme() {
      const mode = String(urlThemeOverride || appearance.obsChatTheme || 'auto').trim().toLowerCase();
      const autoMap = {
        lol: 'lol',
        valorant: 'valorant',
        techtalk: 'tron',
        djstream: 'neon',
        productlaunch: 'minimal',
        podcast: 'minimal',
        cookingirl: 'bubbles-pastel',
        justchatting: 'bubbles-glass'
      };
      return mode === 'auto' ? (autoMap[activeAddonId] || 'default') : mode;
    }

    function isPillBubbleMode() {
      const layout = String(urlStyleOverride || appearance.layoutMode || 'inline').trim().toLowerCase();
      return layout === 'pill-bubbles' || getResolvedChatTheme() === 'pill-bubbles';
    }

    function syncChatThemeClass() {
      const resolved = getResolvedChatTheme();
      ALL_CHAT_THEMES.forEach((t) => {
        document.body.classList.toggle('chat-theme-' + t, resolved === t);
      });
      document.body.classList.toggle('style-pill-bubbles', isPillBubbleMode());
    }

    function syncChatAlignClass() {
      const raw = String(urlAlignOverride || appearance.obsChatAlign || 'left').trim().toLowerCase();
      const align = (raw === 'center' || raw === 'right') ? raw : 'left';
      document.body.classList.toggle('chat-align-left', align === 'left');
      document.body.classList.toggle('chat-align-center', align === 'center');
      document.body.classList.toggle('chat-align-right', align === 'right');
    }

    function hexToRgba(hex, alphaPercent) {
      const clean = (hex || '#ffffff').replace('#', '');
      const num = parseInt(clean, 16) || 0xffffff;
      const r = (num >> 16) & 255;
      const g = (num >> 8) & 255;
      const b = num & 255;
      return 'rgba(' + r + ',' + g + ',' + b + ',' + (alphaPercent / 100).toFixed(2) + ')';
    }

    function applyAppearance(cfg) {
      if (!cfg) return;
      appearance = { ...appearance, ...cfg };
      const root = document.documentElement;
      root.style.setProperty('--name-size', (appearance.nameFontSize || 13) + 'px');
      root.style.setProperty('--msg-size', (appearance.msgFontSize || 13) + 'px');
      root.style.setProperty('--msg-pad-v', (appearance.msgPadding ?? 4) + 'px');
      root.style.setProperty('--msg-gap', appearance.layoutMode === 'bubbles' ? (appearance.msgPadding ?? 4) + 'px' : '0px');
      root.style.setProperty('--sep-display', appearance.showSeparator !== false ? '1px' : '0px');
      root.style.setProperty('--sep-color', hexToRgba(appearance.sepColor || '#ffffff', appearance.sepOpacity ?? 10));
      root.style.setProperty('--item-bg', hexToRgba(appearance.bgColor || '#0b0f19', appearance.obsBgOpacity ?? 65));

      document.body.classList.toggle('style-bubbles', appearance.layoutMode === 'bubbles');
      document.body.classList.toggle('style-pill-bubbles', isPillBubbleMode());
      document.body.classList.toggle('hide-timestamps', !appearance.showTimestamps);
      document.body.classList.toggle('hide-platicons', appearance.showPlatformIcons === false);
      syncChatThemeClass();
      syncChatAlignClass();
      rerenderAll();
    }

    function escapeHtml(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function truncateName(name) {
      const s = String(name || 'User');
      const max = Number(appearance.maxNameLength || 18);
      if (max > 0 && s.length > max) {
        return s.slice(0, max) + '…';
      }
      return s;
    }

    function resolveAuthorColor(m) {
      if (appearance.usernameColorMode === 'mono') return '#e2e8f0';
      if (appearance.usernameColorMode === 'platform') {
        return m.platform === 'twitch' ? '#a970ff' : m.platform === 'youtube' ? '#ff4e45' : '#00f2fe';
      }
      return m.color || '#a970ff';
    }

    function renderPlatBadge(plat) {
      const safePlat = plat === 'twitch' ? 'twitch' : plat === 'youtube' ? 'youtube' : plat === 'tiktok' ? 'tiktok' : 'chat';
      const icons = { twitch: '🟣', youtube: '🔴', tiktok: '🎵' };
      const ic = icons[safePlat] || '💬';
      if (appearance.platformIndicatorStyle === 'icon_only') {
        return '<span class="plat-icon">' + ic + '</span>';
      }
      return '<span class="plat-icon"><span class="plat-tag ' + safePlat + '">' + ic + ' ' + safePlat + '</span></span>';
    }

    function renderTokens(m) {
      if (Array.isArray(m.tokens) && m.tokens.length > 0) {
        return m.tokens
          .map((t) =>
            t.type === 'emote'
              ? '<span class="emote-wrap"><img class="emote-img" src="' + escapeHtml(t.url) + '" alt="' + escapeHtml(t.name) + '" /></span>'
              : escapeHtml(t.text)
          )
          .join('');
      }
      return escapeHtml(m.text);
    }

    function renderMessageInner(m) {
      const d = new Date(m.timestamp || Date.now());
      const tStr = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
      const badges = (m.badges || [])
        .map(b => '<span class="badge">' + escapeHtml(b) + '</span>')
        .join('');
      const col = resolveAuthorColor(m);
      if (isPillBubbleMode()) {
        return (
          '<div class="msg-head-pill" style="--author-col:' + escapeHtml(col) + '">' +
            '<span class="time">' + escapeHtml(tStr) + '</span>' +
            renderPlatBadge(m.platform) +
            badges +
            '<span class="author">' + escapeHtml(truncateName(m.author)) + '</span>' +
          '</div>' +
          '<div class="msg-bubble-body"><span class="text">' + renderTokens(m) + '</span></div>'
        );
      }
      return (
        '<span class="time">' + escapeHtml(tStr) + '</span>' +
        renderPlatBadge(m.platform) +
        badges +
        '<span class="author" style="color:' + escapeHtml(col) + '">' + escapeHtml(truncateName(m.author)) + ':</span>' +
        '<span class="text">' + renderTokens(m) + '</span>'
      );
    }

    function rerenderAll() {
      chatList.innerHTML = '';
      for (const m of cachedMessages.slice(-40)) {
        const div = document.createElement('div');
        div.className = 'msg-row ' + m.platform + (m.isHighlight ? ' highlight' : '');
        div.dataset.id = m.id;
        div.dataset.author = (m.author || '').toLowerCase();
        div.innerHTML = renderMessageInner(m);
        chatList.appendChild(div);
      }
    }

    function connectWs() {
      const ws = new WebSocket('ws://' + location.host);
      ws.onmessage = (ev) => {
        try {
          const payload = JSON.parse(ev.data);
          if (payload.type === 'appearance') {
            applyAppearance(payload.data);
          } else if (payload.type === 'game-stats') {
            activeAddonId = String(payload.data?.addonId || '');
            syncChatThemeClass();
          } else if (payload.type === 'chat') {
            const m = payload.data;
            cachedMessages.push(m);
            if (cachedMessages.length > 60) cachedMessages.shift();
            const div = document.createElement('div');
            div.className = 'msg-row ' + m.platform + (m.isHighlight ? ' highlight' : '');
            div.dataset.id = m.id;
            div.dataset.author = (m.author || '').toLowerCase();
            div.innerHTML = renderMessageInner(m);
            chatList.appendChild(div);
            while (chatList.children.length > 40) {
              chatList.removeChild(chatList.firstChild);
            }
          } else if (payload.type === 'delete-msg') {
            cachedMessages = cachedMessages.filter(x => x.id !== payload.id);
            rerenderAll();
          } else if (payload.type === 'delete-user') {
            const low = (payload.author || '').toLowerCase();
            cachedMessages = cachedMessages.filter(x => (x.author || '').toLowerCase() !== low);
            rerenderAll();
          } else if (payload.type === 'pin') {
            const m = payload.data;
            if (m) {
              pinnedContent.innerHTML = renderMessageInner(m);
              pinnedBox.classList.add('active');
            } else {
              pinnedBox.classList.remove('active');
            }
          } else if (payload.type === 'clear') {
            cachedMessages = [];
            chatList.innerHTML = '';
            pinnedBox.classList.remove('active');
          }
        } catch (e) {}
      };
      ws.onclose = () => setTimeout(connectWs, 2000);
    }
    connectWs();
  </script>
</body>
</html>`;

/**
 * Interactive OBS Custom Browser Dock HTML (/dock)
 * Works completely independently of OBS scenes inside OBS -> View -> Docks -> Custom Browser Docks!
 * Supports live status, filters, auto-scroll pause, user quick-menu, pinning, and replying via WebSocket!
 */
const OBS_CUSTOM_DOCK_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>OmniGrid Studio — OBS Custom Dock</title>
  <style>
    :root {
      --name-size: 13px;
      --msg-size: 13.5px;
      --msg-pad-v: 5px;
      --sep-display: 1px;
      --sep-color: rgba(255, 255, 255, 0.08);
      --chat-bg: #0b0f19;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: var(--chat-bg);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #f8fafc;
      height: 100vh;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    .dock-header {
      background: #111827;
      border-bottom: 1px solid rgba(255,255,255,0.08);
      padding: 5px 8px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 4px;
      flex-wrap: wrap;
    }
    .dock-title {
      font-size: 11.5px;
      font-weight: 800;
      color: #38bdf8;
      display: flex;
      align-items: center;
      gap: 5px;
    }
    .status-dots {
      display: flex;
      gap: 6px;
      font-size: 10px;
      color: #94a3b8;
    }
    .s-pill { display: flex; align-items: center; gap: 3px; }
    .s-dot { width: 6px; height: 6px; border-radius: 50%; background: #64748b; }
    .s-pill.connected .s-dot { background: #10b981; box-shadow: 0 0 6px #10b981; }
    .s-pill.standby .s-dot, .s-pill.reconnecting .s-dot { background: #f59e0b; }

    .dock-filters {
      display: flex;
      gap: 3px;
      padding: 4px 6px;
      background: rgba(17, 24, 39, 0.75);
      border-bottom: 1px solid rgba(255,255,255,0.06);
      overflow-x: auto;
    }
    .f-btn {
      background: rgba(255,255,255,0.05);
      color: #94a3b8;
      border: 1px solid rgba(255,255,255,0.08);
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: 700;
      cursor: pointer;
      white-space: nowrap;
    }
    .f-btn.active {
      background: rgba(56, 189, 248, 0.2);
      color: #fff;
      border-color: #38bdf8;
    }
    #pinnedBox {
      background: rgba(245, 158, 11, 0.16);
      border-bottom: 2px solid #f59e0b;
      padding: 5px 8px;
      font-size: 12px;
      display: none;
      justify-content: space-between;
      align-items: center;
      gap: 6px;
    }
    #pinnedBox.active { display: flex; }
    .unpin-btn {
      background: rgba(0,0,0,0.4);
      color: #fde68a;
      border: 1px solid rgba(251,191,36,0.4);
      border-radius: 4px;
      padding: 2px 6px;
      font-size: 10px;
      cursor: pointer;
    }
    .feed-wrap {
      position: relative;
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    #chatList {
      flex: 1;
      overflow-y: auto;
      padding: 2px 0;
      display: flex;
      flex-direction: column;
    }
    .resume-btn {
      position: absolute;
      bottom: 8px;
      left: 50%;
      transform: translateX(-50%);
      background: #0284c7;
      color: #fff;
      border: none;
      padding: 4px 10px;
      border-radius: 99px;
      font-size: 10.5px;
      font-weight: 800;
      cursor: pointer;
      display: none;
      box-shadow: 0 6px 18px rgba(0,0,0,0.6);
    }
    .resume-btn.show { display: block; }
    .msg-row {
      position: relative;
      padding: var(--msg-pad-v) 8px;
      font-size: var(--msg-size);
      line-height: 1.36;
      border-bottom: var(--sep-display) solid var(--sep-color);
      border-left: 3px solid transparent;
      word-wrap: break-word;
      overflow-wrap: anywhere;
    }
    .msg-row.twitch { border-left-color: rgba(145, 70, 255, 0.7); }
    .msg-row.youtube { border-left-color: rgba(255, 0, 51, 0.7); }
    .msg-row.tiktok { border-left-color: rgba(0, 242, 254, 0.7); }
    .msg-row.highlight { background: rgba(245, 158, 11, 0.16); border-left-color: #f59e0b; }
    .msg-row.mention { background: rgba(16, 185, 129, 0.15); border-left-color: #10b981; }
    .time { font-size: 0.78em; color: #64748b; margin-right: 4px; }
    body.hide-timestamps .time { display: none; }
    .plat-icon { margin-right: 4px; font-size: 0.88em; }
    body.hide-platicons .plat-icon { display: none; }
    .author { font-size: var(--name-size); font-weight: 800; margin-right: 4px; cursor: pointer; }
    .author:hover { text-decoration: underline; }
    .badge {
      font-size: 0.72em;
      font-weight: 700;
      background: rgba(255,255,255,0.12);
      padding: 0 4px;
      border-radius: 3px;
      margin-right: 4px;
    }
    .emote-wrap {
      display: inline-flex;
      align-items: center;
      vertical-align: middle;
      height: 1.2em;
      line-height: 1;
      margin: 0 2px;
    }
    .emote-img {
      max-height: 1.45em;
      height: 1.45em;
      width: auto;
      vertical-align: middle;
      margin: -0.2em 0;
    }
    .row-actions {
      position: absolute;
      top: 50%;
      right: 4px;
      transform: translateY(-50%);
      display: none;
      gap: 2px;
      background: rgba(15, 23, 42, 0.92);
      padding: 1px 4px;
      border-radius: 5px;
      border: 1px solid rgba(255,255,255,0.14);
    }
    .msg-row:hover .row-actions { display: flex; }
    .act-btn {
      background: transparent;
      border: none;
      color: #fbbf24;
      font-size: 10.5px;
      padding: 1px 4px;
      cursor: pointer;
    }
    .reply-bar {
      display: flex;
      gap: 4px;
      padding: 6px;
      background: #111827;
      border-top: 1px solid rgba(255,255,255,0.08);
    }
    .reply-bar input {
      flex: 1;
      min-width: 0;
      background: #0b0f19;
      border: 1px solid rgba(255,255,255,0.14);
      color: #fff;
      padding: 5px 8px;
      border-radius: 5px;
      font-size: 11.5px;
      outline: none;
    }
    .reply-bar button {
      background: #9146ff;
      color: #fff;
      border: none;
      padding: 0 10px;
      border-radius: 5px;
      font-size: 11px;
      font-weight: 800;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div class="dock-header">
    <div class="dock-title">⚡ OmniGrid Dock <span id="totalViewers" style="color:#34d399;"></span></div>
    <div class="status-dots">
      <span class="s-pill" id="sp_twitch"><span class="s-dot"></span>TW</span>
      <span class="s-pill" id="sp_youtube"><span class="s-dot"></span>YT</span>
      <span class="s-pill" id="sp_tiktok"><span class="s-dot"></span>TT</span>
    </div>
  </div>
  <div class="dock-filters">
    <button class="f-btn active" data-f="all">Alle</button>
    <button class="f-btn" data-f="mentions">🔔 @Mich</button>
    <button class="f-btn" data-f="highlights">⭐ Events</button>
    <button class="f-btn" data-f="twitch">TW</button>
    <button class="f-btn" data-f="youtube">YT</button>
    <button class="f-btn" data-f="tiktok">TT</button>
  </div>
  <div id="pinnedBox">
    <div id="pinnedContent"></div>
    <button class="unpin-btn" id="btnUnpin">✕</button>
  </div>
  <div class="feed-wrap">
    <div id="chatList"></div>
    <button class="resume-btn" id="btnResume">⬇️ Neue Nachrichten</button>
  </div>
  <div class="reply-bar">
    <input type="text" id="inputReply" placeholder="In Chat schreiben (Enter)..." />
    <button id="btnSend">↵</button>
  </div>

  <script>
    const chatList = document.getElementById('chatList');
    const btnResume = document.getElementById('btnResume');
    const pinnedBox = document.getElementById('pinnedBox');
    const pinnedContent = document.getElementById('pinnedContent');
    const inputReply = document.getElementById('inputReply');
    let ws = null;
    let cachedMessages = [];
    let activeFilter = 'all';
    let pausedScroll = false;
    let appearance = { nameFontSize: 13, msgFontSize: 13.5, maxNameLength: 16, msgPadding: 5, showSeparator: true, sepColor: '#ffffff', sepOpacity: 8, usernameColorMode: 'user' };

    function escapeHtml(s) {
      return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
    function hexToRgba(hex, alphaPercent) {
      const clean = (hex || '#ffffff').replace('#', '');
      const num = parseInt(clean, 16) || 0xffffff;
      return 'rgba(' + ((num >> 16) & 255) + ',' + ((num >> 8) & 255) + ',' + (num & 255) + ',' + (alphaPercent / 100).toFixed(2) + ')';
    }
    function applyAppearance(cfg) {
      if (!cfg) return;
      appearance = { ...appearance, ...cfg };
      const r = document.documentElement;
      r.style.setProperty('--name-size', (appearance.nameFontSize || 13) + 'px');
      r.style.setProperty('--msg-size', (appearance.msgFontSize || 13.5) + 'px');
      r.style.setProperty('--msg-pad-v', (appearance.msgPadding ?? 5) + 'px');
      r.style.setProperty('--sep-display', appearance.showSeparator !== false ? '1px' : '0px');
      r.style.setProperty('--sep-color', hexToRgba(appearance.sepColor || '#ffffff', appearance.sepOpacity ?? 8));
      document.body.classList.toggle('hide-timestamps', !appearance.showTimestamps);
      document.body.classList.toggle('hide-platicons', appearance.showPlatformIcons === false);
      rerender();
    }
    function truncateName(n) {
      const s = String(n || 'User');
      const m = Number(appearance.maxNameLength || 16);
      return m > 0 && s.length > m ? s.slice(0, m) + '…' : s;
    }
    function renderTokens(m) {
      if (Array.isArray(m.tokens) && m.tokens.length > 0) {
        return m.tokens.map(t => t.type === 'emote' ? '<span class="emote-wrap"><img class="emote-img" src="' + escapeHtml(t.url) + '" alt="' + escapeHtml(t.name) + '" /></span>' : escapeHtml(t.text)).join('');
      }
      return escapeHtml(m.text);
    }
    function renderInner(m) {
      const d = new Date(m.timestamp || Date.now());
      const tStr = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
      const icons = { twitch: '🟣', youtube: '🔴', tiktok: '🎵' };
      const badges = (m.badges || []).map(b => '<span class="badge">' + escapeHtml(b) + '</span>').join('');
      return '<span class="time">' + escapeHtml(tStr) + '</span><span class="plat-icon">' + (icons[m.platform] || '💬') + '</span>' + badges +
        '<span class="author" style="color:' + escapeHtml(m.color || '#38bdf8') + '">' + escapeHtml(truncateName(m.author)) + ':</span>' +
        '<span class="text">' + renderTokens(m) + '</span>';
    }
    function matches(m) {
      if (activeFilter === 'mentions') return Boolean(m.isMention);
      if (activeFilter === 'highlights') return Boolean(m.isHighlight);
      if (activeFilter !== 'all' && m.platform !== activeFilter) return false;
      return true;
    }
    function createRow(m) {
      const div = document.createElement('div');
      div.className = 'msg-row ' + m.platform + (m.isHighlight ? ' highlight' : '') + (m.isMention ? ' mention' : '');
      div.innerHTML = renderInner(m) + '<div class="row-actions"><button class="act-btn pin-b" title="In OBS pinnen">📌</button><button class="act-btn del-b" title="Löschen">🗑️</button></div>';
      div.querySelector('.author').onclick = () => { inputReply.value = '@' + m.author + ' '; inputReply.focus(); };
      div.querySelector('.pin-b').onclick = () => ws?.send(JSON.stringify({ action: 'pin', data: m }));
      div.querySelector('.del-b').onclick = () => ws?.send(JSON.stringify({ action: 'delete-msg', id: m.id }));
      return div;
    }
    function rerender() {
      chatList.innerHTML = '';
      cachedMessages.filter(matches).slice(-120).forEach(m => chatList.appendChild(createRow(m)));
      if (!pausedScroll) chatList.scrollTop = chatList.scrollHeight;
    }
    chatList.addEventListener('scroll', () => {
      const dist = chatList.scrollHeight - chatList.scrollTop - chatList.clientHeight;
      pausedScroll = dist > 45;
      btnResume.classList.toggle('show', pausedScroll);
    });
    btnResume.onclick = () => { pausedScroll = false; btnResume.classList.remove('show'); chatList.scrollTop = chatList.scrollHeight; };
    document.querySelectorAll('.f-btn').forEach(btn => {
      btn.onclick = () => {
        document.querySelectorAll('.f-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeFilter = btn.dataset.f;
        rerender();
      };
    });
    document.getElementById('btnUnpin').onclick = () => ws?.send(JSON.stringify({ action: 'pin', data: null }));
    function sendChat() {
      const txt = inputReply.value.trim();
      if (!txt || !ws) return;
      ws.send(JSON.stringify({ action: 'send-chat', text: txt }));
      inputReply.value = '';
    }
    document.getElementById('btnSend').onclick = sendChat;
    inputReply.onkeydown = (e) => { if (e.key === 'Enter') sendChat(); };

    function connectWs() {
      ws = new WebSocket('ws://' + location.host);
      ws.onmessage = (ev) => {
        try {
          const p = JSON.parse(ev.data);
          if (p.type === 'appearance') applyAppearance(p.data);
          else if (p.type === 'status') {
            let tot = 0;
            ['twitch', 'youtube', 'tiktok'].forEach(k => {
              const s = p.data?.[k] || {};
              const el = document.getElementById('sp_' + k);
              if (el) el.className = 's-pill ' + (s.status || '');
              if (s.status === 'connected') tot += Number(s.viewers || 0);
            });
            document.getElementById('totalViewers').textContent = tot > 0 ? '👁️ ' + tot : '';
          } else if (p.type === 'chat') {
            cachedMessages.push(p.data);
            if (cachedMessages.length > 200) cachedMessages.shift();
            if (matches(p.data)) {
              chatList.appendChild(createRow(p.data));
              if (!pausedScroll) chatList.scrollTop = chatList.scrollHeight;
            }
          } else if (p.type === 'delete-msg') {
            cachedMessages = cachedMessages.filter(x => x.id !== p.id);
            rerender();
          } else if (p.type === 'delete-user') {
            const low = (p.author || '').toLowerCase();
            cachedMessages = cachedMessages.filter(x => (x.author || '').toLowerCase() !== low);
            rerender();
          } else if (p.type === 'pin') {
            if (p.data) { pinnedContent.innerHTML = renderInner(p.data); pinnedBox.classList.add('active'); }
            else pinnedBox.classList.remove('active');
          } else if (p.type === 'clear') {
            cachedMessages = []; chatList.innerHTML = ''; pinnedBox.classList.remove('active');
          }
        } catch (e) {}
      };
      ws.onclose = () => setTimeout(connectWs, 2000);
    }
    connectWs();
  </script>
</body>
</html>`;

const OBS_SPOTIFY_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <title>OmniGrid Spotify Overlay</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: transparent;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #fff;
      padding: 8px;
      overflow: hidden;
    }
    .sp-card {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      background: rgba(15, 23, 42, 0.88);
      border: 1px solid rgba(29, 185, 84, 0.5);
      border-left: 4px solid #1db954;
      border-radius: 10px;
      padding: 8px 14px 8px 8px;
      box-shadow: 0 8px 24px rgba(0,0,0,0.45);
      max-width: 420px;
      transition: opacity 0.25s ease, transform 0.25s ease;
    }
    .sp-card.paused { opacity: 0.45; }
    .sp-card.hidden { opacity: 0; transform: translateY(8px); pointer-events: none; }
    .sp-cover {
      width: 44px;
      height: 44px;
      border-radius: 6px;
      object-fit: cover;
      background: #1db954;
      flex-shrink: 0;
    }
    .sp-cover-fallback {
      width: 44px;
      height: 44px;
      border-radius: 6px;
      background: rgba(29, 185, 84, 0.2);
      border: 1px solid rgba(29, 185, 84, 0.45);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      flex-shrink: 0;
    }
    .sp-meta { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
    .sp-tag { font-size: 9.5px; font-weight: 800; color: #1db954; text-transform: uppercase; letter-spacing: 0.5px; }
    .sp-title { font-size: 14px; font-weight: 800; color: #f8fafc; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .sp-artist { font-size: 12px; color: #cbd5e1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  </style>
</head>
<body>
  <div class="sp-card hidden" id="spCard">
    <img class="sp-cover" id="spCover" style="display:none;" alt="" />
    <div class="sp-cover-fallback" id="spFallback">🎵</div>
    <div class="sp-meta">
      <span class="sp-tag" id="spTag">SPOTIFY • LIVE</span>
      <strong class="sp-title" id="spTitle">-</strong>
      <span class="sp-artist" id="spArtist">-</span>
    </div>
  </div>
  <script>
    const card = document.getElementById('spCard');
    const cover = document.getElementById('spCover');
    const fallback = document.getElementById('spFallback');
    const tag = document.getElementById('spTag');
    const title = document.getElementById('spTitle');
    const artist = document.getElementById('spArtist');

    function renderTrack(t) {
      if (!t || !t.running || !t.title) {
        card.classList.add('hidden');
        return;
      }
      card.classList.remove('hidden');
      card.classList.toggle('paused', !t.playing);
      const srcLabel = (t.source || 'SPOTIFY').toUpperCase();
      tag.textContent = t.playing ? srcLabel + ' • NOW PLAYING' : srcLabel + ' • PAUSIERT';
      tag.style.color = t.source === 'Amazon Music' ? '#00a8e1' : t.source === 'Apple Music' ? '#fb7185' : '#1ed760';
      title.textContent = t.title;
      artist.textContent = t.artist || t.source || 'Music';
      const artUrl = t.artworkUrl || t.albumArt || t.coverUrl || '';
      if (artUrl) {
        cover.onerror = () => {
          cover.style.display = 'none';
          fallback.style.display = 'flex';
        };
        cover.src = artUrl;
        cover.style.display = 'block';
        fallback.style.display = 'none';
      } else {
        cover.style.display = 'none';
        fallback.style.display = 'flex';
      }
    }

    function connectWs() {
      const ws = new WebSocket('ws://' + location.host);
      ws.onmessage = (ev) => {
        try {
          const p = JSON.parse(ev.data);
          if (p.type === 'spotify') renderTrack(p.data);
        } catch (e) {}
      };
      ws.onclose = () => setTimeout(connectWs, 2000);
    }
    connectWs();
  </script>
</body>
</html>`;

const OBS_TABLET_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <title>OmniGrid Tablet Companion</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
    body {
      background: #0b0f19;
      color: #f8fafc;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      height: 100dvh;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    .tb-header {
      background: #111827;
      border-bottom: 1px solid rgba(255,255,255,0.1);
      padding: 8px 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
    }
    .tb-brand { font-size: 14px; font-weight: 800; color: #38bdf8; display: flex; align-items: center; gap: 8px; }
    .tb-pills { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; }
    .tb-pill {
      display: inline-flex; align-items: center; gap: 5px;
      font-size: 11px; font-weight: 700; padding: 4px 8px;
      border-radius: 99px; background: rgba(255,255,255,0.06); color: #cbd5e1;
    }
    .tb-dot { width: 7px; height: 7px; border-radius: 50%; background: #64748b; }
    .tb-pill.connected .tb-dot { background: #10b981; box-shadow: 0 0 6px #10b981; }
    .tb-sp-pill {
      display: inline-flex; align-items: center; gap: 6px;
      background: rgba(29, 185, 84, 0.16); border: 1px solid rgba(29, 185, 84, 0.45);
      color: #86efac; padding: 4px 10px; border-radius: 99px; font-size: 11px; font-weight: 700;
      max-width: 260px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .tb-main {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: row;
    }
    @media (max-width: 760px) {
      .tb-main { flex-direction: column; }
      .tb-deck { width: 100% !important; border-right: none !important; border-bottom: 1px solid rgba(255,255,255,0.1); max-height: 210px; overflow-y: auto; }
    }
    .tb-deck {
      width: 270px;
      flex-shrink: 0;
      background: #0f172a;
      border-right: 1px solid rgba(255,255,255,0.1);
      padding: 10px;
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 8px;
      align-content: start;
      overflow-y: auto;
    }
    .deck-btn {
      background: rgba(30, 41, 59, 0.9);
      border: 1px solid rgba(255,255,255,0.12);
      border-radius: 10px;
      color: #f8fafc;
      padding: 12px 8px;
      font-size: 12px;
      font-weight: 700;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 4px;
      cursor: pointer;
      text-align: center;
      min-height: 62px;
      transition: transform 0.08s ease, background 0.12s ease;
    }
    .deck-btn:active { transform: scale(0.95); background: rgba(56, 189, 248, 0.25); }
    .deck-btn.sp { border-color: rgba(29, 185, 84, 0.45); background: rgba(29, 185, 84, 0.14); }
    .deck-btn.warn { border-color: rgba(245, 158, 11, 0.45); color: #fde68a; }
    .deck-btn .ic { font-size: 19px; }

    .tb-chat-wrap {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }
    .tb-pinned {
      background: rgba(245, 158, 11, 0.16);
      border-bottom: 1px solid rgba(245, 158, 11, 0.4);
      padding: 8px 12px;
      font-size: 13px;
      display: none;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .tb-pinned.active { display: flex; }
    .tb-feed {
      flex: 1;
      overflow-y: auto;
      padding: 8px 10px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .tb-msg {
      padding: 8px 10px;
      border-radius: 8px;
      background: rgba(255,255,255,0.03);
      border-left: 3.5px solid #9146ff;
      font-size: 15px;
      line-height: 1.4;
      word-break: break-word;
    }
    .tb-msg.youtube { border-left-color: #ff0033; }
    .tb-msg.tiktok { border-left-color: #00f2fe; }
    .tb-msg.highlight { background: rgba(245, 158, 11, 0.16); border-left-color: #f59e0b; }
    .tb-msg img.emote { height: 1.45em; vertical-align: middle; margin: 0 2px; }
    .tb-author { font-weight: 800; margin-right: 6px; }
    .tb-reply-bar {
      display: flex;
      gap: 8px;
      padding: 8px 10px;
      background: #111827;
      border-top: 1px solid rgba(255,255,255,0.1);
    }
    .tb-reply-bar input {
      flex: 1;
      min-width: 0;
      background: #0b0f19;
      border: 1px solid rgba(255,255,255,0.16);
      color: #fff;
      padding: 10px 12px;
      border-radius: 8px;
      font-size: 14px;
      outline: none;
    }
    .tb-send {
      background: #9146ff;
      color: #fff;
      border: none;
      border-radius: 8px;
      padding: 0 16px;
      font-size: 14px;
      font-weight: 800;
      cursor: pointer;
    }
    .tb-sheet {
      position: fixed;
      bottom: 66px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(15, 23, 42, 0.98);
      border: 1px solid rgba(255,255,255,0.2);
      border-radius: 12px;
      padding: 10px;
      display: none;
      gap: 8px;
      box-shadow: 0 14px 36px rgba(0,0,0,0.8);
      z-index: 99;
      flex-wrap: wrap;
      max-width: 92vw;
    }
    .tb-sheet.open { display: flex; }
    .sheet-btn {
      background: rgba(255,255,255,0.1);
      border: none;
      color: #fff;
      padding: 9px 12px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
    }
    .sheet-btn.warn { background: rgba(239, 68, 68, 0.28); color: #fecaca; }
  </style>
</head>
<body>
  <header class="tb-header">
    <div class="tb-brand">⚡ OmniGrid Tablet</div>
    <div class="tb-pills">
      <span class="tb-sp-pill" id="tbSpotify">🎵 Spotify: Warte...</span>
      <span class="tb-pill" id="tbTw"><span class="tb-dot"></span>TW <strong id="tbTwV">0</strong></span>
      <span class="tb-pill" id="tbYt"><span class="tb-dot"></span>YT <strong id="tbYtV">0</strong></span>
      <span class="tb-pill" id="tbTt"><span class="tb-dot"></span>TT <strong id="tbTtV">0</strong></span>
    </div>
  </header>

  <div class="tb-main">
    <aside class="tb-deck">
      <button class="deck-btn" onclick="sdApi('/pin-last')"><span class="ic">📌</span>Letzte pinnen</button>
      <button class="deck-btn warn" onclick="sdApi('/unpin')"><span class="ic">❌</span>OBS-Pin aus</button>
      <button class="deck-btn warn" onclick="sdApi('/clear-chat')"><span class="ic">🗑️</span>Chat leeren</button>
      <button class="deck-btn" onclick="sdApi('/toggle-compact')"><span class="ic">↕️</span>Kompakt</button>
      <button class="deck-btn sp" onclick="sdApi('/spotify-playpause')"><span class="ic">⏯</span>Play / Pause</button>
      <button class="deck-btn sp" onclick="sdApi('/spotify-next')"><span class="ic">⏭</span>Nächster Song</button>
      <button class="deck-btn sp" onclick="sdApi('/spotify-announce')"><span class="ic">📢</span>Song in Chat</button>
      <button class="deck-btn" onclick="sdApi('/send?text=GG!')"><span class="ic">💬</span>Sende GG!</button>
      <button class="deck-btn" onclick="sdApi('/send?text=!discord')"><span class="ic">🎮</span>!discord</button>
      <button class="deck-btn" onclick="sdApi('/toggle-poll')"><span class="ic">🗳️</span>Poll Ein/Aus</button>
      <button class="deck-btn" onclick="sdApi('/clip')"><span class="ic">🎬</span>Clip</button>
      <button class="deck-btn" onclick="sdApi('/marker')"><span class="ic">🚩</span>Marker</button>
      <button class="deck-btn" onclick="sdApi('/obs-replay')"><span class="ic">💾</span>OBS Replay</button>
      <button class="deck-btn" onclick="sdApi('/obs-mic')"><span class="ic">🎙️</span>Mic Mute</button>
      <button class="deck-btn" onclick="sdApi('/obs-record')"><span class="ic">🔴</span>OBS Rec</button>
      <button class="deck-btn" onclick="sdApi('/reconnect?platform=all')"><span class="ic">↻</span>Reconnect</button>
    </aside>

    <main class="tb-chat-wrap">
      <div class="tb-pinned" id="tbPinned">
        <span id="tbPinnedText"></span>
        <button class="sheet-btn" onclick="sdApi('/unpin')">✕</button>
      </div>
      <div class="tb-feed" id="tbFeed"></div>
      <footer class="tb-reply-bar">
        <input type="text" id="tbInput" placeholder="Als Streamer schreiben..." />
        <button class="tb-send" id="tbSend">Senden</button>
      </footer>
    </main>
  </div>

  <div class="tb-sheet" id="tbSheet">
    <button class="sheet-btn" id="shPin">📌 In OBS pinnen</button>
    <button class="sheet-btn" id="shReply">💬 Antworten</button>
    <button class="sheet-btn warn" id="shDel">🗑️ Lokal löschen</button>
    <button class="sheet-btn" onclick="closeSheet()">✕</button>
  </div>

  <script>
    const feed = document.getElementById('tbFeed');
    const tbInput = document.getElementById('tbInput');
    const tbPinned = document.getElementById('tbPinned');
    const tbPinnedText = document.getElementById('tbPinnedText');
    const tbSheet = document.getElementById('tbSheet');
    const tbSpotify = document.getElementById('tbSpotify');
    let selectedMsg = null;
    let ws = null;

    function esc(s) {
      return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
    }

    async function sdApi(path) {
      try { await fetch('/api/streamdeck' + path); } catch (e) {}
    }

    function renderTokens(m) {
      if (Array.isArray(m.tokens) && m.tokens.length > 0) {
        return m.tokens.map(t => t.type === 'emote'
          ? '<img class="emote" src="' + esc(t.url) + '" alt="' + esc(t.name) + '" />'
          : esc(t.text)
        ).join('');
      }
      return esc(m.text);
    }

    function addMsg(m) {
      const div = document.createElement('div');
      div.className = 'tb-msg ' + m.platform + (m.isHighlight ? ' highlight' : '');
      div.dataset.id = m.id;
      const ic = m.platform === 'twitch' ? '🟣' : m.platform === 'youtube' ? '🔴' : '🎵';
      div.innerHTML = ic + ' <span class="tb-author" style="color:' + esc(m.color || '#38bdf8') + '">' + esc(m.author) + ':</span>' + renderTokens(m);
      div.onclick = () => {
        selectedMsg = m;
        tbSheet.classList.add('open');
      };
      feed.appendChild(div);
      while (feed.children.length > 100) feed.removeChild(feed.firstChild);
      feed.scrollTop = feed.scrollHeight;
    }

    function closeSheet() {
      tbSheet.classList.remove('open');
      selectedMsg = null;
    }

    document.getElementById('shPin').onclick = () => {
      if (selectedMsg && ws) ws.send(JSON.stringify({ action: 'pin', data: selectedMsg }));
      closeSheet();
    };
    document.getElementById('shReply').onclick = () => {
      if (selectedMsg) {
        tbInput.value = '@' + selectedMsg.author + ' ';
        tbInput.focus();
      }
      closeSheet();
    };
    document.getElementById('shDel').onclick = () => {
      if (selectedMsg && ws) ws.send(JSON.stringify({ action: 'delete-msg', id: selectedMsg.id }));
      closeSheet();
    };

    function sendChat() {
      const txt = tbInput.value.trim();
      if (!txt) return;
      sdApi('/send?text=' + encodeURIComponent(txt));
      tbInput.value = '';
    }
    document.getElementById('tbSend').onclick = sendChat;
    tbInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendChat(); });

    function updateStatus(st) {
      if (!st) return;
      const map = [['twitch','tbTw','tbTwV'],['youtube','tbYt','tbYtV'],['tiktok','tbTt','tbTtV']];
      map.forEach(([k, pId, vId]) => {
        const s = st[k] || {};
        document.getElementById(pId).classList.toggle('connected', s.status === 'connected');
        document.getElementById(vId).textContent = s.viewers || 0;
      });
    }

    function updateSpotify(t) {
      if (!t || !t.running || !t.title) {
        tbSpotify.textContent = '🎵 Spotify: Pausiert/Aus';
        return;
      }
      tbSpotify.textContent = (t.playing ? '▶️ ' : '⏸️ ') + t.title + (t.artist ? ' – ' + t.artist : '');
    }

    function connect() {
      ws = new WebSocket('ws://' + location.host);
      ws.onmessage = (ev) => {
        try {
          const p = JSON.parse(ev.data);
          if (p.type === 'chat') addMsg(p.data);
          else if (p.type === 'status') updateStatus(p.data);
          else if (p.type === 'spotify') updateSpotify(p.data);
          else if (p.type === 'pin') {
            if (p.data) {
              tbPinnedText.innerHTML = '📌 <strong>' + esc(p.data.author) + ':</strong> ' + renderTokens(p.data);
              tbPinned.classList.add('active');
            } else {
              tbPinned.classList.remove('active');
            }
          } else if (p.type === 'delete-msg') {
            const el = feed.querySelector('[data-id="' + p.id + '"]');
            if (el) el.remove();
          } else if (p.type === 'clear') {
            feed.innerHTML = '';
            tbPinned.classList.remove('active');
          }
        } catch (e) {}
      };
      ws.onclose = () => setTimeout(connect, 2000);
    }
    connect();
  </script>
</body>
</html>`;

const OBS_ALERTS_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <title>OmniGrid OBS Alert Overlay</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: transparent;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #fff;
      height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      padding: 16px;
    }
    .alert-card {
      width: 440px;
      max-width: 94vw;
      background: rgba(15, 23, 42, 0.94);
      border: 2px solid #f59e0b;
      border-radius: 16px;
      padding: 18px 22px;
      text-align: center;
      box-shadow: 0 18px 46px rgba(0,0,0,0.65), 0 0 28px rgba(245, 158, 11, 0.35);
      opacity: 0;
      transform: scale(0.82) translateY(16px);
      pointer-events: none;
      transition: opacity 0.32s ease, transform 0.36s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .alert-card.anim-slide {
      transform: translateY(-48px);
    }
    .alert-card.visible {
      opacity: 1;
      transform: scale(1) translateY(0);
    }
    .alert-card.anim-glow.visible {
      animation: alertPulse 1.4s ease-in-out infinite alternate;
    }
    @keyframes alertPulse {
      from { box-shadow: 0 18px 46px rgba(0,0,0,0.65), 0 0 18px var(--ac-glow, rgba(245,158,11,0.4)); }
      to { box-shadow: 0 18px 46px rgba(0,0,0,0.65), 0 0 42px var(--ac-glow, rgba(245,158,11,0.85)); }
    }
    .al-top {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 4px 12px;
      border-radius: 99px;
      font-size: 11px;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.7px;
      background: rgba(255,255,255,0.1);
      margin-bottom: 10px;
    }
    .al-author {
      font-size: 26px;
      font-weight: 900;
      color: #ffffff;
      text-shadow: 0 2px 10px rgba(0,0,0,0.55);
      margin-bottom: 6px;
      word-break: break-word;
    }
    .al-summary {
      font-size: 15px;
      font-weight: 600;
      color: #e2e8f0;
      line-height: 1.35;
    }
  </style>
</head>
<body>
  <div class="alert-card" id="alertCard">
    <img id="alMedia" style="display:none;max-width:160px;max-height:110px;border-radius:10px;margin:0 auto 10px;object-fit:contain;" alt="" />
    <div class="al-top" id="alTop">⭐ NEUES EVENT</div>
    <div class="al-author" id="alAuthor">Streamer</div>
    <div class="al-summary" id="alSummary">Vielen Dank!</div>
  </div>
  <script>
    const card = document.getElementById('alertCard');
    const alMedia = document.getElementById('alMedia');
    const alTop = document.getElementById('alTop');
    const alAuthor = document.getElementById('alAuthor');
    const alSummary = document.getElementById('alSummary');

    let alertConfig = {
      enabled: true,
      durationSec: 5,
      soundEnabled: true,
      animation: 'pop',
      types: { follow: true, sub: true, resub: true, subgift: true, bits: true, raid: true },
      customMedia: {}
    };
    const queue = [];
    let isShowing = false;
    let audioCtx = null;

    const LABELS = {
      follow: ['❤️', 'Neuer Follow'],
      sub: ['⭐', 'Neues Sub / Member'],
      resub: ['🌟', 'Resub'],
      subgift: ['🎁', 'Gifted Subs'],
      bits: ['💎', 'Bits / Gift / SuperChat'],
      raid: ['🚨', 'Raid']
    };
    const PLAT_ICONS = { twitch: '🟣', youtube: '🔴', tiktok: '🎵' };

    function playChime() {
      if (!alertConfig.soundEnabled) return;
      try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.1);
        osc.frequency.setValueAtTime(783.99, now + 0.2);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
        osc.start(now);
        osc.stop(now + 0.55);
      } catch (e) {}
    }

    function playAlertAudio(customAudioUrl) {
      if (!alertConfig.soundEnabled) return;
      if (customAudioUrl) {
        try {
          const audio = new Audio(customAudioUrl);
          audio.volume = 0.85;
          audio.play().catch(() => playChime());
          return;
        } catch (e) {}
      }
      playChime();
    }

    function processQueue() {
      if (isShowing || queue.length === 0) return;
      isShowing = true;
      const ev = queue.shift();
      const t = ev.normType || ev.type || 'sub';
      const [evIcon, evLabel] = LABELS[t] || ['✨', 'Stream Event'];
      const pIcon = PLAT_ICONS[ev.platform] || '⚡';
      const color = ev.color || '#f59e0b';
      const media = (alertConfig.customMedia && alertConfig.customMedia[t]) || {};

      if (media.imageUrl) {
        alMedia.src = media.imageUrl;
        alMedia.style.display = 'block';
      } else {
        alMedia.style.display = 'none';
        alMedia.removeAttribute('src');
      }

      card.style.borderColor = color;
      card.style.setProperty('--ac-glow', color);
      alTop.style.background = color;
      alTop.style.color = '#0b0f19';
      alTop.textContent = pIcon + ' ' + evIcon + ' ' + evLabel;
      alAuthor.textContent = ev.author || 'Zuschauer';
      alSummary.textContent = ev.summary || '';

      card.className = 'alert-card anim-' + (alertConfig.animation || 'pop');
      void card.offsetWidth;
      card.classList.add('visible');
      playAlertAudio(media.audioUrl || '');

      const ms = Math.max(2000, Math.min(15000, Number(alertConfig.durationSec || 5) * 1000));
      setTimeout(() => {
        card.classList.remove('visible');
        setTimeout(() => {
          isShowing = false;
          processQueue();
        }, 420);
      }, ms);
    }

    function connectWs() {
      const ws = new WebSocket('ws://' + location.host);
      ws.onmessage = (ev) => {
        try {
          const p = JSON.parse(ev.data);
          if (p.type === 'alert-config' && p.data) {
            alertConfig = { ...alertConfig, ...p.data };
          } else if (p.type === 'obs-alert' && p.data) {
            queue.push(p.data);
            processQueue();
          } else if (p.type === 'soundboard' && p.data) {
            try {
              const s = p.data;
              const vol = Math.max(0, Math.min(1, Number(s.volume ?? 0.8)));
              if (s.url) {
                const a = new Audio(s.url);
                a.volume = vol;
                a.play().catch(() => {});
              } else if (s.builtin) {
                const actx = new (window.AudioContext || window.webkitAudioContext)();
                const g = actx.createGain();
                g.gain.value = vol * 0.35;
                g.connect(actx.destination);
                const o = actx.createOscillator();
                o.type = s.builtin === 'airhorn' ? 'sawtooth' : s.builtin === 'alarm' ? 'square' : 'sine';
                o.frequency.setValueAtTime(s.builtin === 'airhorn' ? 440 : s.builtin === 'ding' ? 880 : s.builtin === 'rimshot' ? 220 : 660, actx.currentTime);
                o.connect(g);
                o.start();
                o.stop(actx.currentTime + (s.builtin === 'airhorn' ? 0.55 : 0.25));
              }
            } catch (e) {}
          }
        } catch (e) {}
      };
      ws.onclose = () => setTimeout(connectWs, 2000);
    }
    connectWs();
  </script>
</body>
</html>`;

const OBS_GOALS_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <title>OmniGrid Studio — OBS Goal-Bar</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { background: transparent !important; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; overflow: hidden; }
    .goal-wrap {
      width: 100%;
      max-width: 520px;
      padding: 12px 16px;
      border-radius: 14px;
      background: rgba(15, 23, 42, 0.88);
      border: 1px solid rgba(255,255,255,0.14);
      box-shadow: 0 10px 28px rgba(0,0,0,0.45);
      color: #f8fafc;
    }
    .goal-wrap.hidden { display: none; }
    .goal-head {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      margin-bottom: 8px;
      gap: 10px;
    }
    .goal-title { font-size: 14px; font-weight: 800; letter-spacing: 0.2px; }
    .goal-nums { font-size: 13px; font-weight: 800; color: #e2e8f0; }
    .goal-track {
      position: relative;
      height: 18px;
      border-radius: 99px;
      background: rgba(255,255,255,0.1);
      overflow: hidden;
    }
    .goal-fill {
      height: 100%;
      width: 0%;
      border-radius: 99px;
      background: linear-gradient(90deg, var(--bar-color, #9146ff), #38bdf8);
      transition: width 0.45s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .goal-pct {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: 900;
      text-shadow: 0 1px 4px rgba(0,0,0,0.8);
    }
  </style>
</head>
<body>
  <div class="goal-wrap" id="goalWrap">
    <div class="goal-head">
      <div class="goal-title" id="goalTitle">Sub-Goal</div>
      <div class="goal-nums" id="goalNums">0 / 50</div>
    </div>
    <div class="goal-track">
      <div class="goal-fill" id="goalFill"></div>
      <div class="goal-pct" id="goalPct">0%</div>
    </div>
  </div>
  <script>
    const wrap = document.getElementById('goalWrap');
    const titleEl = document.getElementById('goalTitle');
    const numsEl = document.getElementById('goalNums');
    const fillEl = document.getElementById('goalFill');
    const pctEl = document.getElementById('goalPct');

    function renderGoal(g) {
      if (!g || g.enabled === false) {
        wrap.classList.add('hidden');
        return;
      }
      wrap.classList.remove('hidden');
      const cur = Math.max(0, Number(g.current || 0));
      const tgt = Math.max(1, Number(g.target || 50));
      const pct = Math.min(100, Math.round((cur / tgt) * 100));
      titleEl.textContent = g.title || 'Stream-Goal';
      numsEl.textContent = cur + ' / ' + tgt;
      fillEl.style.width = pct + '%';
      fillEl.style.setProperty('--bar-color', g.barColor || '#9146ff');
      pctEl.textContent = pct + '%';
    }

    function connectWs() {
      const ws = new WebSocket('ws://' + location.host);
      ws.onmessage = (ev) => {
        try {
          const p = JSON.parse(ev.data);
          if (p.type === 'goals') renderGoal(p.data);
        } catch (e) {}
      };
      ws.onclose = () => setTimeout(connectWs, 2000);
    }
    connectWs();
  </script>
</body>
</html>`;

const OBS_POLL_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <title>OmniGrid Studio — OBS Multistream Poll</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { background: transparent !important; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; overflow: hidden; }
    .poll-card {
      width: 100%;
      max-width: 460px;
      padding: 14px 16px;
      border-radius: 14px;
      background: rgba(15, 23, 42, 0.9);
      border: 1px solid rgba(56, 189, 248, 0.35);
      box-shadow: 0 12px 32px rgba(0,0,0,0.5);
      color: #f8fafc;
    }
    .poll-card.hidden { display: none; }
    .poll-q { font-size: 15px; font-weight: 800; margin-bottom: 10px; line-height: 1.3; }
    .poll-opts { display: flex; flex-direction: column; gap: 7px; }
    .poll-opt {
      position: relative;
      border-radius: 9px;
      background: rgba(255,255,255,0.07);
      overflow: hidden;
      padding: 7px 10px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 13px;
      font-weight: 700;
    }
    .poll-bar {
      position: absolute;
      inset: 0 auto 0 0;
      background: linear-gradient(90deg, rgba(145, 70, 255, 0.55), rgba(56, 189, 248, 0.55));
      transition: width 0.3s ease;
      z-index: 0;
    }
    .poll-lbl, .poll-val { position: relative; z-index: 1; }
    .poll-foot { margin-top: 9px; font-size: 11px; color: #94a3b8; display: flex; justify-content: space-between; }
  </style>
</head>
<body>
  <div class="poll-card hidden" id="pollCard">
    <div class="poll-q" id="pollQ"></div>
    <div class="poll-opts" id="pollOpts"></div>
    <div class="poll-foot">
      <span id="pollHint">Abstimmen im Chat: !vote 1</span>
      <span id="pollTotal">0 Stimmen</span>
    </div>
  </div>
  <script>
    const card = document.getElementById('pollCard');
    const qEl = document.getElementById('pollQ');
    const optsEl = document.getElementById('pollOpts');
    const totalEl = document.getElementById('pollTotal');
    const hintEl = document.getElementById('pollHint');

    function renderPoll(poll) {
      if (!poll || poll.visible === false || (!poll.active && !poll.visibleWhenStopped)) {
        card.classList.add('hidden');
        return;
      }
      card.classList.remove('hidden');
      qEl.textContent = poll.question || 'Umfrage';
      const total = Math.max(0, Number(poll.totalVotes || 0));
      totalEl.textContent = total + (total === 1 ? ' Stimme' : ' Stimmen');
      hintEl.textContent = poll.active ? 'Abstimmen im Chat: !vote 1..' + (poll.options || []).length : 'Abstimmung beendet';
      optsEl.innerHTML = '';
      (poll.options || []).forEach((opt, idx) => {
        const pct = total > 0 ? Math.round((opt.votes / total) * 100) : 0;
        const row = document.createElement('div');
        row.className = 'poll-opt';
        const escPoll = (v) => String(v || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        row.innerHTML =
          '<div class="poll-bar" style="width:' + pct + '%"></div>' +
          '<span class="poll-lbl">' + (idx + 1) + '. ' + escPoll(opt.label) + '</span>' +
          '<span class="poll-val">' + pct + '% (' + (opt.votes || 0) + ')</span>';
        optsEl.appendChild(row);
      });
    }

    function connectWs() {
      const ws = new WebSocket('ws://' + location.host);
      ws.onmessage = (ev) => {
        try {
          const p = JSON.parse(ev.data);
          if (p.type === 'poll') renderPoll(p.data);
        } catch (e) {}
      };
      ws.onclose = () => setTimeout(connectWs, 2000);
    }
    connectWs();
  </script>
</body>
</html>`;

const OBS_SCHEDULE_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <title>OmniGrid Schedule Overlay</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { background: transparent; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #f8fafc; overflow: hidden; }
    .sched-card { width: 420px; background: rgba(15, 23, 42, 0.90); border: 1px solid rgba(148, 163, 184, 0.25); border-radius: 14px; padding: 14px 16px; box-shadow: 0 12px 32px rgba(0,0,0,0.45); }
    .sched-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
    .sched-title { font-size: 15px; font-weight: 800; color: #f8fafc; }
    .sched-next { font-size: 11px; font-weight: 700; color: #38bdf8; background: rgba(56,189,248,0.14); padding: 3px 8px; border-radius: 999px; }
    .sched-list { display: flex; flex-direction: column; gap: 8px; }
    .sched-row { background: rgba(30, 41, 59, 0.85); border: 1px solid rgba(148, 163, 184, 0.16); border-radius: 10px; padding: 8px 11px; }
    .sched-top { display: flex; justify-content: space-between; align-items: center; font-size: 11px; color: #94a3b8; font-weight: 600; }
    .sched-name { font-size: 13px; font-weight: 700; color: #f1f5f9; margin-top: 2px; }
    .sched-meta { font-size: 11px; color: #cbd5e1; margin-top: 2px; display: flex; justify-content: space-between; }
    .sched-empty { font-size: 12px; color: #94a3b8; padding: 10px 0; text-align: center; }
  </style>
</head>
<body>
  <div class="sched-card" id="schedCard">
    <div class="sched-head">
      <span class="sched-title" id="schedTitle">📅 Stream-Sendeplan</span>
      <span class="sched-next" id="schedNext">—</span>
    </div>
    <div class="sched-list" id="schedList">
      <div class="sched-empty">Lade Sendeplan...</div>
    </div>
  </div>
  <script>
    const titleEl = document.getElementById('schedTitle');
    const nextEl = document.getElementById('schedNext');
    const listEl = document.getElementById('schedList');
    let latestData = null;

    function formatCountdown(ms) {
      const diff = ms - Date.now();
      if (diff <= 0) return '🔴 JETZT / BALD';
      const mins = Math.floor(diff / 60000);
      const hrs = Math.floor(mins / 60);
      const days = Math.floor(hrs / 24);
      if (days > 0) return 'in ' + days + 'd ' + (hrs % 24) + 'h';
      if (hrs > 0) return 'in ' + hrs + 'h ' + (mins % 60) + 'm';
      return 'in ' + mins + 'm';
    }

    function renderSchedule(data) {
      latestData = data;
      if (!data) return;
      titleEl.textContent = '📅 ' + (data.channel || 'Stream') + ' Sendeplan';
      const items = Array.isArray(data.entries) ? data.entries : [];
      if (!items.length) {
        nextEl.textContent = 'Keine Termine';
        listEl.innerHTML = '<div class="sched-empty">Aktuell keine Termine geplant.</div>';
        return;
      }
      nextEl.textContent = formatCountdown(items[0].startMs);
      listEl.innerHTML = '';
      items.slice(0, 5).forEach((e) => {
        const dt = new Date(e.startMs);
        const dateStr = dt.toLocaleDateString(undefined, { weekday: 'short', day: '2-digit', month: '2-digit' });
        const timeStr = dt.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
        const plats = (e.platforms || []).map((p) => p.toUpperCase()).join(' • ');
        const row = document.createElement('div');
        row.className = 'sched-row';
        const escSched = (v) => String(v || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        row.innerHTML =
          '<div class="sched-top"><span>' + escSched(dateStr) + ' • ' + escSched(timeStr) + '</span><span>' + escSched(plats) + '</span></div>' +
          '<div class="sched-name">' + escSched(e.title) + '</div>' +
          (e.game ? '<div class="sched-meta"><span>🎮 ' + escSched(e.game) + '</span><span>' + Number(e.durationMin || 0) + ' Min.</span></div>' : '');
        listEl.appendChild(row);
      });
    }

    setInterval(() => { if (latestData) renderSchedule(latestData); }, 30000);

    function connectWs() {
      const ws = new WebSocket('ws://' + location.host);
      ws.onmessage = (ev) => {
        try {
          const p = JSON.parse(ev.data);
          if (p.type === 'schedule') renderSchedule(p.data);
        } catch (e) {}
      };
      ws.onclose = () => setTimeout(connectWs, 2000);
    }
    connectWs();
  </script>
</body>
</html>`;

const OBS_GIVEAWAY_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <title>OmniGrid Giveaway Overlay</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { background: transparent; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #f8fafc; overflow: hidden; }
    .gw-card { width: 420px; background: rgba(15, 23, 42, 0.92); border: 1px solid rgba(168, 85, 247, 0.45); border-radius: 16px; padding: 16px 18px; box-shadow: 0 14px 36px rgba(0,0,0,0.55); transition: opacity 0.25s, transform 0.25s; }
    .gw-card.hidden { opacity: 0; transform: translateY(10px); pointer-events: none; }
    .gw-head { display: flex; justify-content: space-between; align-items: center; }
    .gw-title { font-size: 16px; font-weight: 800; color: #f8fafc; }
    .gw-badge { font-size: 11px; font-weight: 700; padding: 3px 9px; border-radius: 999px; background: rgba(168,85,247,0.22); color: #e9d5ff; }
    .gw-sub { font-size: 12px; color: #cbd5e1; margin-top: 4px; }
    .gw-slot { margin-top: 12px; background: rgba(2, 6, 23, 0.78); border: 1px solid rgba(148,163,184,0.25); border-radius: 12px; padding: 14px; text-align: center; min-height: 62px; display: flex; align-items: center; justify-content: center; flex-direction: column; }
    .gw-winner { font-size: 22px; font-weight: 900; color: #fde047; text-shadow: 0 0 18px rgba(250,204,21,0.45); }
    .gw-plat { font-size: 11px; color: #94a3b8; margin-top: 2px; text-transform: uppercase; letter-spacing: 0.06em; }
    .gw-deck { display: none; position: relative; width: 140px; height: 52px; margin-bottom: 8px; align-items: center; justify-content: center; }
    .gw-mini-card { position: absolute; width: 32px; height: 46px; border-radius: 5px; background: linear-gradient(145deg, #12081c, #07040c); border: 1.8px solid #facc15; display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: 900; box-shadow: 0 4px 14px rgba(0,0,0,0.65); }
  </style>
</head>
<body>
  <div class="gw-card hidden" id="gwCard">
    <div class="gw-head">
      <span class="gw-title" id="gwTitle">🎁 Giveaway</span>
      <span class="gw-badge" id="gwCount">0 Teilnehmer</span>
    </div>
    <div class="gw-sub" id="gwSub">Schreibe !join in den Chat</div>
    <div class="gw-slot">
      <div class="gw-deck" aria-hidden="true">
        <div class="gw-mini-card c1">♠</div>
        <div class="gw-mini-card c2">♥</div>
        <div class="gw-mini-card c3">♦</div>
        <div class="gw-mini-card c4">♣</div>
        <div class="gw-mini-card c5">🃏</div>
      </div>
      <div class="gw-winner" id="gwWinner">—</div>
      <div class="gw-plat" id="gwPlat"></div>
    </div>
  </div>
  <script>
    const card = document.getElementById('gwCard');
    const titleEl = document.getElementById('gwTitle');
    const countEl = document.getElementById('gwCount');
    const subEl = document.getElementById('gwSub');
    const winnerEl = document.getElementById('gwWinner');
    const platEl = document.getElementById('gwPlat');
    let spinTimer = null;

    function renderGiveaway(gw) {
      if (!gw || !gw.visible) {
        card.classList.add('hidden');
        return;
      }
      card.classList.remove('hidden');
      titleEl.textContent = '🎁 ' + (gw.title || 'Giveaway');
      const list = Array.isArray(gw.participants) ? gw.participants : [];
      countEl.textContent = list.length + ' Teilnehmer';
      subEl.textContent = gw.active
        ? 'Teilnahme offen: Schreibe ' + (gw.keyword || '!join') + ' in den Chat!'
        : (gw.winner ? '🎉 Gewinner gezogen!' : 'Teilnahme geschlossen');

      const gwSlot = document.querySelector('.gw-slot');
      clearInterval(spinTimer);
      if (gwSlot) {
        gwSlot.classList.toggle('is-spinning', Boolean(gw.spinning && list.length > 0));
        gwSlot.classList.toggle('has-winner', Boolean(!gw.spinning && gw.winner));
      }
      if (gw.spinning && list.length > 0) {
        platEl.textContent = 'Ziehung läuft...';
        spinTimer = setInterval(() => {
          const pick = list[Math.floor(Math.random() * list.length)];
          winnerEl.textContent = pick.name;
        }, 70);
      } else if (gw.winner) {
        winnerEl.textContent = '🏆 ' + gw.winner.name;
        platEl.textContent = gw.winner.platform || '';
      } else {
        winnerEl.textContent = list.length ? 'Bereit zur Ziehung...' : 'Warte auf Teilnehmer...';
        platEl.textContent = '';
      }
    }

    function connectWs() {
      const ws = new WebSocket('ws://' + location.host);
      ws.onmessage = (ev) => {
        try {
          const p = JSON.parse(ev.data);
          if (p.type === 'giveaway') renderGiveaway(p.data);
        } catch (e) {}
      };
      ws.onclose = () => setTimeout(connectWs, 2000);
    }
    connectWs();
  </script>
</body>
</html>`;

const OBS_SOUNDBOARD_HTML = `<!DOCTYPE html>
<html lang="de">
<head><meta charset="UTF-8" /><title>OmniGrid Soundboard</title></head>
<body style="background:transparent;">
  <script>
    function playSoundPayload(s) {
      if (!s) return;
      const vol = Math.max(0, Math.min(1, Number(s.volume ?? 0.8)));
      if (s.url) {
        const a = new Audio(s.url);
        a.volume = vol;
        a.play().catch(() => {});
      } else if (s.builtin) {
        try {
          const actx = new (window.AudioContext || window.webkitAudioContext)();
          const g = actx.createGain();
          g.gain.value = vol * 0.35;
          g.connect(actx.destination);
          const o = actx.createOscillator();
          o.type = s.builtin === 'airhorn' ? 'sawtooth' : s.builtin === 'alarm' ? 'square' : 'sine';
          o.frequency.setValueAtTime(s.builtin === 'airhorn' ? 440 : s.builtin === 'ding' ? 880 : s.builtin === 'rimshot' ? 220 : 660, actx.currentTime);
          o.connect(g);
          o.start();
          o.stop(actx.currentTime + (s.builtin === 'airhorn' ? 0.55 : 0.25));
        } catch (e) {}
      }
    }
    function connectWs() {
      const ws = new WebSocket('ws://' + location.host);
      ws.onmessage = (ev) => {
        try {
          const p = JSON.parse(ev.data);
          if (p.type === 'soundboard') playSoundPayload(p.data);
        } catch (e) {}
      };
      ws.onclose = () => setTimeout(connectWs, 2000);
    }
    connectWs();
  </script>
</body>
</html>`;

const OBS_GAME_STATS_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <title>OmniGrid Studio — Game Stats Overlay</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { background: transparent; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #f8fafc; overflow: hidden; }
    .gs-card { position: relative; width: 390px; background: rgba(10, 15, 28, 0.90); border: 1.5px solid var(--accent, #38bdf8); border-radius: 14px; padding: 12px 14px; box-shadow: 0 0 24px rgba(56,189,248,0.18), 0 12px 28px rgba(0,0,0,0.5); transition: all 0.3s ease; }
    .gs-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
    .gs-title { font-size: 14px; font-weight: 800; letter-spacing: 0.02em; color: #f8fafc; display: flex; align-items: center; gap: 6px; }
    .gs-badge { font-size: 10px; font-weight: 700; text-transform: uppercase; padding: 2px 8px; border-radius: 999px; background: rgba(56,189,248,0.16); color: var(--accent, #38bdf8); }
    .gs-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; }
    .gs-cell { background: rgba(30, 41, 59, 0.78); border: 1px solid rgba(148,163,184,0.18); border-radius: 9px; padding: 7px 8px; text-align: center; }
    .gs-lbl { font-size: 10px; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.05em; }
    .gs-val { font-size: 16px; font-weight: 800; color: #f8fafc; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    /* League of Legends Hextech Theme */
    .gs-card.theme-lol {
      width: 410px;
      background: linear-gradient(155deg, rgba(9, 20, 40, 0.96) 0%, rgba(1, 10, 19, 0.97) 100%);
      border: 2px solid #c8aa6e;
      border-radius: 4px;
      padding: 13px 15px;
      box-shadow: inset 0 0 0 1px rgba(200, 170, 110, 0.32), 0 0 26px rgba(10, 200, 185, 0.20), 0 12px 32px rgba(0,0,0,0.65);
    }
    .gs-card.theme-lol::before,
    .gs-card.theme-lol::after {
      content: "";
      position: absolute;
      width: 10px;
      height: 10px;
      border: 2px solid #0ac8b9;
      pointer-events: none;
    }
    .gs-card.theme-lol::before { top: -3px; left: -3px; border-right: none; border-bottom: none; }
    .gs-card.theme-lol::after { bottom: -3px; right: -3px; border-left: none; border-top: none; }
    .gs-card.theme-lol .gs-head {
      border-bottom: 1px solid rgba(200, 170, 110, 0.42);
      padding-bottom: 8px;
      margin-bottom: 10px;
    }
    .gs-card.theme-lol .gs-title {
      color: #f0e6d2;
      font-family: Georgia, "Times New Roman", serif;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      font-size: 13.5px;
    }
    .gs-card.theme-lol .gs-badge {
      background: rgba(10, 200, 185, 0.14);
      border: 1px solid rgba(10, 200, 185, 0.55);
      color: #0ac8b9;
      border-radius: 3px;
      letter-spacing: 0.06em;
    }
    .gs-card.theme-lol .gs-grid { grid-template-columns: 1.55fr 1fr 0.85fr 0.75fr; gap: 6px; }
    .gs-card.theme-lol .gs-cell {
      background: linear-gradient(180deg, rgba(16, 32, 58, 0.88) 0%, rgba(7, 16, 32, 0.92) 100%);
      border: 1px solid rgba(200, 170, 110, 0.35);
      border-radius: 3px;
      padding: 5px 6px;
    }
    .gs-card.theme-lol .gs-lbl { color: #c8aa6e; font-size: 9px; font-weight: 700; letter-spacing: 0.06em; }
    .gs-card.theme-lol .gs-val { color: #f0e6d2; font-size: 14px; }
    .gs-card.theme-lol .gs-cell.is-highlight .gs-val { color: #0ac8b9; text-shadow: 0 0 10px rgba(10,200,185,0.4); }
    .gs-matches-wrap { display: none; margin-top: 9px; padding-top: 8px; border-top: 1px solid rgba(200, 170, 110, 0.3); }
    .gs-card.theme-lol .gs-matches-wrap { display: block; }
    @keyframes tronScan { 0% { transform: translateY(-100%); opacity: 0; } 30% { opacity: 0.45; } 100% { transform: translateY(380%); opacity: 0; } }
    .gs-card.theme-tron {
      width: 420px;
      background:
        linear-gradient(rgba(0, 240, 255, 0.06) 1px, transparent 1px),
        linear-gradient(90deg, rgba(0, 240, 255, 0.06) 1px, transparent 1px),
        radial-gradient(circle at 15% 0%, rgba(0, 240, 255, 0.16), transparent 55%),
        linear-gradient(160deg, rgba(2, 9, 20, 0.96) 0%, rgba(4, 15, 29, 0.97) 100%);
      background-size: 20px 20px, 20px 20px, 100% 100%, 100% 100%;
      border: 1.5px solid #00f0ff;
      border-radius: 2px;
      clip-path: polygon(0 12px, 12px 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%);
      box-shadow: 0 0 28px rgba(0, 240, 255, 0.28), inset 0 0 18px rgba(0, 240, 255, 0.12);
      overflow: hidden;
    }
    .gs-card.theme-tron::before {
      content: "";
      position: absolute;
      inset: 0;
      height: 28%;
      background: linear-gradient(180deg, transparent, rgba(0, 240, 255, 0.14), transparent);
      animation: tronScan 4.5s linear infinite;
      pointer-events: none;
    }
    .gs-card.theme-tron .gs-head { border-bottom: 1px solid rgba(0, 240, 255, 0.35); padding-bottom: 7px; }
    .gs-card.theme-tron .gs-title { color: #e0fbff; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; text-transform: uppercase; letter-spacing: 0.1em; font-size: 13px; text-shadow: 0 0 10px rgba(0, 240, 255, 0.65); }
    .gs-card.theme-tron .gs-badge { background: rgba(255, 106, 0, 0.16); border: 1px solid #ff6a00; color: #ff9a44; border-radius: 2px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; letter-spacing: 0.08em; text-shadow: 0 0 8px rgba(255, 106, 0, 0.6); }
    .gs-card.theme-tron .gs-grid { grid-template-columns: repeat(2, 1fr); gap: 6px; }
    .gs-card.theme-tron .gs-cell { background: rgba(2, 22, 38, 0.85); border: 1px solid rgba(0, 240, 255, 0.35); border-radius: 2px; text-align: left; padding: 6px 9px; }
    .gs-card.theme-tron .gs-lbl { color: #00f0ff; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 9px; letter-spacing: 0.12em; }
    .gs-card.theme-tron .gs-val { color: #f0fdff; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 13.5px; text-shadow: 0 0 8px rgba(0, 240, 255, 0.45); }
    .gs-card.theme-tron .gs-jc-agenda { display: flex; border-top-color: rgba(0, 240, 255, 0.3); }
    .gs-card.theme-tron .gs-jc-topic { color: #00f0ff; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; letter-spacing: 0.04em; text-shadow: 0 0 8px rgba(0, 240, 255, 0.4); }
    .gs-card.theme-tron .gs-jc-step { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; border-radius: 2px; background: rgba(0, 240, 255, 0.05); border-left: 2px solid rgba(0, 240, 255, 0.25); color: #7dd3fc; }
    .gs-card.theme-tron .gs-jc-step.active { background: rgba(0, 240, 255, 0.18); border-left: 3px solid #ff6a00; color: #ffffff; text-shadow: 0 0 8px rgba(0, 240, 255, 0.65); }
    .gs-card.theme-tron .gs-jc-step.done { opacity: 0.48; text-decoration: line-through; }
    .gs-card.theme-val {
      width: 410px;
      background: linear-gradient(155deg, rgba(15, 25, 35, 0.96) 0%, rgba(10, 16, 24, 0.97) 100%);
      border: 1.5px solid #ff4655;
      border-radius: 2px;
      clip-path: polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 14px 100%, 0 calc(100% - 14px));
      box-shadow: 0 0 26px rgba(255, 70, 85, 0.25), 0 12px 28px rgba(0, 0, 0, 0.6);
    }
    .gs-card.theme-val .gs-head { border-bottom: 1px solid rgba(255, 70, 85, 0.4); padding-bottom: 7px; }
    .gs-card.theme-val .gs-title { color: #ece8e1; text-transform: uppercase; letter-spacing: 0.08em; font-size: 13.5px; }
    .gs-card.theme-val .gs-badge { background: rgba(255, 70, 85, 0.18); border: 1px solid #ff4655; color: #ff6b78; border-radius: 2px; letter-spacing: 0.08em; }
    .gs-card.theme-val .gs-grid { grid-template-columns: repeat(2, 1fr); gap: 6px; }
    .gs-card.theme-val .gs-cell { background: rgba(24, 36, 48, 0.88); border: 1px solid rgba(236, 232, 225, 0.16); border-left: 3px solid #ff4655; border-radius: 2px; text-align: left; padding: 6px 9px; }
    .gs-card.theme-val .gs-lbl { color: #ff6b78; font-size: 9.5px; font-weight: 800; letter-spacing: 0.1em; }
    .gs-card.theme-val .gs-val { color: #ece8e1; font-size: 14.5px; }
    .gs-matches-lbl { font-size: 9.5px; color: #c8aa6e; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 6px; }
    .gs-matches-row { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; }
    .gs-match-slot { position: relative; height: 46px; border-radius: 4px; background: rgba(7, 16, 32, 0.82); border: 1px solid rgba(148, 163, 184, 0.25); display: flex; align-items: center; justify-content: center; overflow: hidden; }
    .gs-match-slot.win { border-color: #0ac8b9; box-shadow: 0 0 10px rgba(10, 200, 185, 0.28); }
    .gs-match-slot.loss { border-color: #ef4444; box-shadow: 0 0 8px rgba(239, 68, 68, 0.22); }
    .gs-match-slot img { width: 100%; height: 100%; object-fit: cover; opacity: 0.92; }
    .gs-match-badge { position: absolute; bottom: 2px; right: 2px; font-size: 9px; font-weight: 900; padding: 1px 4px; border-radius: 3px; line-height: 1.1; }
    .gs-match-slot.win .gs-match-badge { background: #0ac8b9; color: #010a13; }
    .gs-match-slot.loss .gs-match-badge { background: #ef4444; color: #ffffff; }
    .gs-match-empty { font-size: 11px; color: rgba(200,170,110,0.35); }
    .gs-splash { position: absolute; inset: 0; background-size: cover; background-position: center 20%; opacity: 0.45; pointer-events: none; z-index: 0; border-radius: inherit; filter: saturate(1.2); }
    .gs-splash::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(9,20,40,0.45) 0%, rgba(1,10,19,0.88) 100%); }
    .gs-content { position: relative; z-index: 1; }
    .gs-lol-hero { display: none; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 10px; }
    .gs-card.theme-lol .gs-lol-hero.visible { display: flex; }
    .gs-lol-left { display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1; }
    .gs-champ-icon { width: 56px; height: 56px; border-radius: 4px; border: 2px solid #c8aa6e; box-shadow: 0 0 14px rgba(10,200,185,0.42); object-fit: cover; object-position: center 15%; background: #091428; flex-shrink: 0; }
    .gs-champ-meta { min-width: 0; flex: 1; }
    .gs-champ-name { font-size: 16px; font-weight: 800; color: #f0e6d2; font-family: Georgia, "Times New Roman", serif; text-shadow: 0 2px 6px rgba(0,0,0,0.8); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .gs-skin-name { font-size: 11px; color: #0ac8b9; font-weight: 700; margin-top: 2px; text-shadow: 0 1px 4px rgba(0,0,0,0.9); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .gs-elo-sub { font-size: 10px; color: #c8aa6e; font-weight: 700; margin-top: 2px; letter-spacing: 0.03em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .gs-rank-box {
      flex-shrink: 0;
      min-width: 148px;
      padding: 6px 9px;
      border-radius: 4px;
      background: linear-gradient(160deg, rgba(14, 30, 56, 0.94) 0%, rgba(5, 13, 26, 0.97) 100%);
      border: 1.5px solid var(--tier-color, #c8aa6e);
      box-shadow: inset 0 0 10px rgba(0,0,0,0.55), 0 0 14px rgba(10,200,185,0.18);
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .gs-rank-emblem { width: 36px; height: 36px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; filter: drop-shadow(0 0 6px var(--tier-color, #38bdf8)); }
    .gs-rank-emblem svg { width: 36px; height: 36px; display: block; }
    .gs-rank-info { display: flex; flex-direction: column; align-items: flex-end; justify-content: center; text-align: right; flex: 1; min-width: 0; }
    .gs-rank-tier { font-family: Georgia, "Times New Roman", serif; font-size: 12px; font-weight: 900; color: #f0e6d2; letter-spacing: 0.04em; text-transform: uppercase; white-space: nowrap; }
    .gs-rank-lp { font-size: 13px; font-weight: 900; color: var(--tier-color, #0ac8b9); margin-top: 1px; line-height: 1.1; text-shadow: 0 1px 6px rgba(0,0,0,0.85); }
    .gs-lp-track { width: 100%; height: 4px; border-radius: 999px; background: rgba(148, 163, 184, 0.22); margin-top: 4px; overflow: hidden; }
    .gs-lp-fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, #c8aa6e, var(--tier-color, #0ac8b9)); transition: width 0.35s ease; }

    /* Just Chatting / Talk-Show Agenda Theme */
    .gs-card.theme-jc {
      width: 410px;
      background: linear-gradient(145deg, rgba(17, 24, 39, 0.94) 0%, rgba(30, 18, 46, 0.95) 100%);
      border: 1.5px solid rgba(236, 72, 153, 0.5);
      border-radius: 14px;
      padding: 14px 16px;
      box-shadow: 0 12px 32px rgba(0,0,0,0.55), 0 0 24px rgba(236, 72, 153, 0.16);
    }
    .gs-jc-agenda { display: none; margin-top: 10px; padding-top: 9px; border-top: 1px solid rgba(236,72,153,0.25); flex-direction: column; gap: 5px; }
    .gs-card.theme-jc .gs-jc-agenda { display: flex; }
    .gs-jc-topic { font-size: 13px; font-weight: 800; color: #fdf2f8; margin-bottom: 3px; line-height: 1.3; }
    .gs-jc-step { display: flex; align-items: center; gap: 8px; font-size: 11.5px; padding: 4px 8px; border-radius: 7px; color: #cbd5e1; background: rgba(15, 23, 42, 0.5); }
    .gs-jc-step.done { opacity: 0.55; text-decoration: line-through; }
    .gs-jc-step.active { background: rgba(236, 72, 153, 0.22); border: 1px solid rgba(236, 72, 153, 0.55); color: #fff; font-weight: 700; }
  </style>
</head>
<body>
  <div class="gs-card" id="gsCard">
    <div class="gs-splash" id="gsSplash"></div>
    <div class="gs-content">
      <div class="gs-head">
        <div class="gs-title" id="gsTitle">🎮 Game Stats</div>
        <div class="gs-badge" id="gsBadge">OmniGrid</div>
      </div>
      <div class="gs-lol-hero" id="gsLolHero">
        <div class="gs-lol-left">
          <img class="gs-champ-icon" id="gsChampIcon" alt="" />
          <div class="gs-champ-meta">
            <div class="gs-champ-name" id="gsChampName"></div>
            <div class="gs-skin-name" id="gsSkinName"></div>
            <div class="gs-elo-sub" id="gsEloSub"></div>
          </div>
        </div>
        <div class="gs-rank-box" id="gsRankBox">
          <div class="gs-rank-emblem" id="gsRankEmblem"></div>
          <div class="gs-rank-info">
            <span class="gs-rank-tier" id="gsRankTier">DIAMOND IV</span>
            <div class="gs-rank-lp" id="gsRankLp">50 LP</div>
            <div class="gs-lp-track"><div class="gs-lp-fill" id="gsLpFill" style="width: 50%;"></div></div>
          </div>
        </div>
      </div>
      <div class="gs-grid" id="gsGrid"></div>
      <div class="gs-jc-agenda" id="gsJcAgenda"></div>
      <div class="gs-matches-wrap" id="gsMatchesWrap">
        <div class="gs-matches-lbl" id="gsMatchesLbl">Letzte 6 Matches</div>
        <div class="gs-matches-row" id="gsMatchesRow"></div>
      </div>
    </div>
  </div>
  <script>
    const card = document.getElementById('gsCard');
    const splashEl = document.getElementById('gsSplash');
    const titleEl = document.getElementById('gsTitle');
    const badgeEl = document.getElementById('gsBadge');
    const lolHeroEl = document.getElementById('gsLolHero');
    const champIconEl = document.getElementById('gsChampIcon');
    const champNameEl = document.getElementById('gsChampName');
    const skinNameEl = document.getElementById('gsSkinName');
    const eloSubEl = document.getElementById('gsEloSub');
    const rankBoxEl = document.getElementById('gsRankBox');
    const rankEmblemEl = document.getElementById('gsRankEmblem');
    const rankTierEl = document.getElementById('gsRankTier');
    const rankLpEl = document.getElementById('gsRankLp');
    const lpFillEl = document.getElementById('gsLpFill');
    const gridEl = document.getElementById('gsGrid');
    const jcAgendaEl = document.getElementById('gsJcAgenda');
    const matchesLblEl = document.getElementById('gsMatchesLbl');
    const matchesRowEl = document.getElementById('gsMatchesRow');

    function resolveTierMeta(rankStr) {
      const r = String(rankStr || '').toLowerCase();
      if (r.includes('challenger')) return { color: '#facc15', accent: '#38bdf8', crown: true, tag: 'C' };
      if (r.includes('grandmaster') || r.includes('großmeister')) return { color: '#f43f5e', accent: '#fbbf24', crown: true, tag: 'GM' };
      if (r.includes('master') || r.includes('meister')) return { color: '#c084fc', accent: '#f0abfc', crown: true, tag: 'M' };
      if (r.includes('diamond') || r.includes('diamant')) return { color: '#38bdf8', accent: '#bae6fd', crown: false, tag: 'D' };
      if (r.includes('emerald') || r.includes('smaragd')) return { color: '#10b981', accent: '#6ee7b7', crown: false, tag: 'E' };
      if (r.includes('platin')) return { color: '#2dd4bf', accent: '#99f6e4', crown: false, tag: 'P' };
      if (r.includes('gold')) return { color: '#f59e0b', accent: '#fde68a', crown: false, tag: 'G' };
      if (r.includes('silver') || r.includes('silber')) return { color: '#cbd5e1', accent: '#f1f5f9', crown: false, tag: 'S' };
      if (r.includes('bronze')) return { color: '#d97706', accent: '#fcd34d', crown: false, tag: 'B' };
      if (r.includes('iron') || r.includes('eisen')) return { color: '#94a3b8', accent: '#cbd5e1', crown: false, tag: 'I' };
      return { color: '#c8aa6e', accent: '#0ac8b9', crown: false, tag: 'U' };
    }

    function buildRankEmblemSvg(rankStr) {
      const m = resolveTierMeta(rankStr);
      const crownPath = m.crown
        ? '<path d="M11 8L15 3L20 7L25 3L29 8L27 11H13L11 8Z" fill="' + m.accent + '" stroke="#091428" stroke-width="1"/>'
        : '<path d="M20 4L24 9H16L20 4Z" fill="' + m.accent + '"/>';
      return '<svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">'
        + '<path d="M4 13L11 10L10 21L5 18L4 13Z" fill="' + m.color + '" opacity="0.72"/>'
        + '<path d="M36 13L29 10L30 21L35 18L36 13Z" fill="' + m.color + '" opacity="0.72"/>'
        + crownPath
        + '<path d="M20 8L31 13V24.5L20 36L9 24.5V13L20 8Z" fill="#091428" stroke="' + m.color + '" stroke-width="2.4"/>'
        + '<path d="M20 12.5L27 16V23.2L20 31L13 23.2V16L20 12.5Z" fill="' + m.color + '" fill-opacity="0.28" stroke="' + m.accent + '" stroke-width="1.3"/>'
        + '<text x="20" y="24.5" text-anchor="middle" font-family="Georgia,serif" font-size="10.5" font-weight="900" fill="#f8fafc">' + m.tag + '</text>'
        + '</svg>';
    }

    function fallbackChampIcon(champName) {
      const raw = String(champName || '').trim();
      if (!raw || raw === '—') return '';
      const alias = { wukong: 'MonkeyKing', 'nunu & willump': 'Nunu', 'renata glasc': 'Renata' };
      const id = alias[raw.toLowerCase()] || raw.replace(/[^a-zA-Z0-9]/g, '');
      return id ? 'https://ddragon.leagueoflegends.com/cdn/14.23.1/img/champion/' + id + '.png' : '';
    }

    const forceLolMode = new URLSearchParams(location.search).get('addon') === 'lol';

    function renderStats(data) {
      if (!data) return;
      card.style.display = data.overlayEnabled === false ? 'none' : '';
      if (data.overlayEnabled === false) return;
      const isLol = forceLolMode || data.addonId === 'lol';
      const isJc = !isLol && data.addonId === 'justchatting';
      const isTron = !isLol && data.addonId === 'techtalk';
      const isVal = !isLol && data.addonId === 'valorant';
      card.classList.toggle('theme-lol', isLol);
      card.classList.toggle('theme-jc', isJc);
      card.classList.toggle('theme-tron', isTron);
      card.classList.toggle('theme-val', isVal);
      card.style.setProperty('--accent', data.accent || '#38bdf8');
      const cleanTitle = isLol
        ? 'League of Legends'
        : String(data.addonName || 'Game Stats').replace(/\s*\([^)]*\)/g, '').replace(/—.*/, '').trim();
      titleEl.textContent = (isLol ? '⚔️' : (data.icon || '🎮')) + ' ' + cleanTitle;
      if (isLol) {
        badgeEl.textContent = data.riotId || (data.lolRole ? data.lolRole.toUpperCase() : 'RANKED');
      } else if (isJc) {
        badgeEl.textContent = data.jcMood || 'LIVE TALK';
      } else if (isTron) {
        badgeEl.textContent = data.tronPhase || 'LIVE CODING';
      } else if (isVal) {
        badgeEl.textContent = (data.valAgent || 'AGENT') + ' • ' + (data.valRank || 'RANKED') + ' (' + Number(data.valRr || 0) + ' RR)';
      } else {
        badgeEl.textContent = data.currentGameName || (data.selectedMode === 'auto' ? 'Auto' : data.addonId);
      }

      const fallbackIcon = fallbackChampIcon(data.champion);
      const iconUrl = data.skinIconUrl || data.championIconUrl || fallbackIcon;
      if (isLol) {
        lolHeroEl.classList.add('visible');
        if (iconUrl) {
          champIconEl.style.display = 'block';
          champIconEl.onerror = () => {
            const nextFallback = data.championIconUrl || fallbackIcon;
            if (nextFallback && champIconEl.src !== nextFallback) {
              champIconEl.src = nextFallback;
            }
          };
          champIconEl.src = iconUrl;
        } else {
          champIconEl.style.display = 'none';
        }
        champNameEl.textContent = (data.champion || 'Champion') + (data.lolRole ? ' • ' + data.lolRole : '');
        skinNameEl.textContent = data.skinName ? '✨ ' + data.skinName : 'Classic';
        const extras = [];
        if (data.keystone) extras.push('⚡ ' + data.keystone);
        if (data.currentGold > 0) extras.push('🪙 ' + data.currentGold + 'g');
        eloSubEl.textContent = extras.join('  •  ');
        splashEl.style.backgroundImage = data.skinSplashUrl ? 'url("' + data.skinSplashUrl + '")' : 'none';

        const rankText = String(data.lolRank || 'Unranked').trim();
        const lpVal = Number(data.lolLp || 0);
        const tierCol = resolveTierMeta(rankText).color;
        if (rankBoxEl) {
          rankBoxEl.style.setProperty('--tier-color', tierCol);
          rankBoxEl.style.color = tierCol;
        }
        if (rankEmblemEl) rankEmblemEl.innerHTML = buildRankEmblemSvg(rankText);
        if (rankTierEl) rankTierEl.textContent = rankText;
        if (rankLpEl) rankLpEl.textContent = lpVal + ' LP';
        if (lpFillEl) lpFillEl.style.width = Math.max(4, Math.min(100, lpVal % 100 === 0 && lpVal > 0 ? 100 : lpVal % 100)) + '%';
      } else {
        lolHeroEl.classList.remove('visible');
        splashEl.style.backgroundImage = 'none';
      }

      gridEl.innerHTML = '';
      (data.stats || []).forEach((s) => {
        const cell = document.createElement('div');
        const highlight = isLol && (s.key === 'champion' || s.key === 'kd');
        cell.className = 'gs-cell' + (highlight ? ' is-highlight' : '');
        cell.innerHTML = '<div class="gs-lbl"></div><div class="gs-val"></div>';
        cell.querySelector('.gs-lbl').textContent = s.label;
        cell.querySelector('.gs-val').textContent = String(s.value);
        gridEl.appendChild(cell);
      });

      if ((isJc || isTron) && jcAgendaEl) {
        jcAgendaEl.innerHTML = '';
        const topicDiv = document.createElement('div');
        topicDiv.className = 'gs-jc-topic';
        topicDiv.textContent = isTron
          ? '💠 ' + (data.tronTopic || 'Tech Talk') + (data.tronStack ? ' // ' + data.tronStack : '')
          : '🎙️ ' + (data.jcTopic || 'Chill Talk');
        jcAgendaEl.appendChild(topicDiv);
        const steps = Array.isArray(isTron ? data.tronAgendaItems : data.jcAgendaItems)
          ? (isTron ? data.tronAgendaItems : data.jcAgendaItems)
          : [];
        const cur = Number((isTron ? data.tronActiveAgendaIdx : data.jcActiveAgendaIdx) || 0);
        steps.forEach((st, idx) => {
          const row = document.createElement('div');
          row.className = 'gs-jc-step' + (idx < cur ? ' done' : idx === cur ? ' active' : '');
          const icon = idx < cur ? '✓' : idx === cur ? '▶' : String(idx + 1).padStart(2, '0');
          row.textContent = icon + ' ' + st;
          jcAgendaEl.appendChild(row);
        });
      }

      if (isLol && matchesRowEl) {
        const list = Array.isArray(data.recentMatches) ? data.recentMatches.slice(0, 6) : [];
        const w = Number(data.lolWins || 0);
        const l = Number(data.lolLosses || 0);
        if (matchesLblEl) {
          matchesLblEl.textContent = w + l > 0 ? 'Session: ' + w + 'W - ' + l + 'L • Letzte 6 Matches' : 'Letzte 6 Matches';
        }
        matchesRowEl.innerHTML = '';
        for (let i = 0; i < 6; i++) {
          const m = list[i];
          const slot = document.createElement('div');
          if (m) {
            slot.className = 'gs-match-slot ' + (m.win ? 'win' : 'loss');
            const rawUrl = m.championIconUrl || fallbackChampIcon(m.champion);
            const safeUrl = String(rawUrl || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
            const img = safeUrl ? '<img src="' + safeUrl + '" alt="" />' : '';
            slot.innerHTML = img + '<span class="gs-match-badge">' + (m.win ? 'W' : 'L') + '</span>';
          } else {
            slot.className = 'gs-match-slot';
            slot.innerHTML = '<span class="gs-match-empty">—</span>';
          }
          matchesRowEl.appendChild(slot);
        }
      }
    }

    function fetchLatest() {
      fetch('/api/game-stats')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (d && d.addonId) renderStats(d); })
        .catch(() => {});
    }

    function connectWs() {
      const ws = new WebSocket('ws://' + location.host);
      ws.onmessage = (ev) => {
        try {
          const p = JSON.parse(ev.data);
          if (p.type === 'game-stats') renderStats(p.data);
        } catch (e) {}
      };
      ws.onclose = () => setTimeout(connectWs, 2000);
    }
    fetchLatest();
    connectWs();
    setInterval(fetchLatest, 4000);
  </script>
</body>
</html>`;

const OBS_LOL_BG_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <title>OmniGrid Studio — LoL Client Animated Background</title>
  <style>
    :root {
      --c1: #c8aa6e;
      --c2: #0ac8b9;
      --c3: #38bdf8;
      --bg-a: #061022;
      --bg-b: #020814;
      --txt: #f0e6d2;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100vw; height: 100vh; overflow: hidden; background: var(--bg-b); font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: var(--txt); }
    .bg-root {
      position: fixed;
      inset: 0;
      background:
        radial-gradient(circle at 18% 22%, rgba(255,255,255,0.03), transparent 45%),
        linear-gradient(145deg, var(--bg-a) 0%, var(--bg-b) 100%);
      transition: background 0.8s ease;
    }
    @keyframes kenBurns {
      0% { transform: scale(1.04) translate3d(0%, 0%, 0); }
      50% { transform: scale(1.12) translate3d(-1.6%, -1.0%, 0); }
      100% { transform: scale(1.04) translate3d(0%, 0%, 0); }
    }
    @keyframes fxGlitchSplash {
      0%, 91%, 100% { transform: scale(1.07) translate3d(0, 0, 0); filter: blur(1.5px) saturate(1.25) brightness(0.72); }
      93% { transform: scale(1.08) translate3d(4px, -2px, 0); filter: blur(0.5px) saturate(1.8) hue-rotate(16deg) brightness(0.86); }
      95% { transform: scale(1.07) translate3d(-4px, 2px, 0); filter: blur(1px) saturate(1.6) hue-rotate(-14deg) brightness(0.8); }
    }
    @keyframes fxCosmicSpin {
      0% { transform: scale(1.10) rotate(-1.4deg); }
      50% { transform: scale(1.16) rotate(1.4deg); }
      100% { transform: scale(1.10) rotate(-1.4deg); }
    }
    @keyframes fxBreatheZoom {
      0%, 100% { transform: scale(1.04); filter: blur(1.5px) saturate(1.18) brightness(0.68); }
      50% { transform: scale(1.11); filter: blur(1px) saturate(1.32) brightness(0.78); }
    }
    @keyframes fxPanDrift {
      0% { transform: scale(1.08) translate3d(-2.2%, 0.6%, 0); }
      50% { transform: scale(1.11) translate3d(2.2%, -0.8%, 0); }
      100% { transform: scale(1.08) translate3d(-2.2%, 0.6%, 0); }
    }
    @keyframes fxElementalHue {
      0%, 100% { transform: scale(1.06); filter: blur(1.5px) saturate(1.28) hue-rotate(0deg) brightness(0.74); }
      50% { transform: scale(1.12); filter: blur(1px) saturate(1.42) hue-rotate(24deg) brightness(0.82); }
    }
    @keyframes fxCyberScan {
      0% { transform: translateY(-100%); }
      100% { transform: translateY(100vh); }
    }
    .bg-splash {
      position: fixed;
      inset: -4%;
      background-size: cover;
      background-position: center 22%;
      opacity: 0;
      filter: blur(1.5px) saturate(1.18) brightness(0.70);
      animation: kenBurns 28s ease-in-out infinite;
      transition: opacity 0.9s ease, background-image 0.6s ease;
      pointer-events: none;
    }
    .bg-splash.visible { opacity: 0.46; }
    body.fx-jinx-glitch .bg-splash,
    body.fx-soul-fighter .bg-splash { animation: fxGlitchSplash 4.8s infinite; }
    body.fx-dark-cosmic .bg-splash,
    body.fx-prestige-cosmic .bg-splash { animation: fxCosmicSpin 26s ease-in-out infinite; }
    body.fx-elementalist .bg-splash,
    body.fx-kda-all-out .bg-splash { animation: fxElementalHue 14s ease-in-out infinite; }
    body.fx-high-noon .bg-splash,
    body.fx-god-king .bg-splash,
    body.fx-nightbringer .bg-splash,
    body.fx-risen-legend .bg-splash,
    body.fx-kda-firestarter .bg-splash,
    body.fx-dj-sona .bg-splash,
    body.fx-arcane-fractured .bg-splash,
    body.fx-eve-firestarter .bg-splash,
    body.fx-ahri-firestarter .bg-splash { animation: fxBreatheZoom 12s ease-in-out infinite; }
    body.fx-inkshadow .bg-splash,
    body.fx-black-rose .bg-splash,
    body.fx-ravenborn .bg-splash,
    body.fx-spirit-blossom .bg-splash,
    body.fx-blossom-springs .bg-splash,
    body.fx-radiant-cloud .bg-splash,
    body.fx-ruined-mist .bg-splash,
    body.fx-revenant-reign .bg-splash,
    body.fx-final-boss .bg-splash,
    body.fx-creator-viktor .bg-splash,
    body.fx-withered-rose-zeri .bg-splash,
    body.fx-forecast-janna .bg-splash,
    body.fx-arcade-hecarim .bg-splash,
    body.fx-space-groove-gwen .bg-splash,
    body.fx-true-damage-ekko .bg-splash,
    body.fx-bewitching-mf .bg-splash,
    body.fx-arcana-duo .bg-splash,
    body.fx-arcanist-zoe .bg-splash,
    body.fx-rain-shepherd-milio .bg-splash,
    body.fx-winterblessed-senna .bg-splash,
    body.fx-heartsteel-kayn .bg-splash,
    body.fx-battle-academia-ezreal .bg-splash,
    body.fx-storm-dragon-leesin .bg-splash,
    body.fx-pool-party-gangplank .bg-splash,
    body.fx-pandemonium-kindred .bg-splash,
    body.fx-coven-mel .bg-splash,
    body.fx-zaun-lab .bg-splash,
    body.fx-crime-city .bg-splash,
    body.fx-prestige-rose .bg-splash,
    body.fx-unbound-thresh .bg-splash { animation: fxPanDrift 24s ease-in-out infinite; }
    @keyframes slotFramePulse {
      0%, 100% { box-shadow: 0 0 28px rgba(0, 0, 0, 0.72), inset 0 0 0 1px rgba(255, 255, 255, 0.08), 0 0 18px var(--c1); border-color: var(--c1); }
      50% { box-shadow: 0 0 34px rgba(0, 0, 0, 0.78), inset 0 0 14px rgba(255, 255, 255, 0.06), 0 0 28px var(--c2); border-color: var(--c2); }
    }
    .bg-scanline {
      position: fixed;
      left: 0;
      right: 0;
      height: 120px;
      background: linear-gradient(180deg, transparent, var(--c2), transparent);
      opacity: 0;
      pointer-events: none;
    }
    body.fx-project-cyber .bg-scanline,
    body.fx-jinx-glitch .bg-scanline,
    body.fx-kda-firestarter .bg-scanline { opacity: 0.14; animation: fxCyberScan 5.5s linear infinite; }
    .bg-vignette {
      position: fixed;
      inset: 0;
      background:
        radial-gradient(ellipse at center, rgba(2, 6, 16, 0.25) 0%, rgba(2, 6, 16, 0.82) 100%),
        linear-gradient(180deg, rgba(2, 6, 16, 0.45) 0%, transparent 25%, transparent 75%, rgba(2, 6, 16, 0.72) 100%);
      pointer-events: none;
    }
    @keyframes orbFloatA {
      0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
      50% { transform: translate3d(6vw, 4vh, 0) scale(1.14); }
    }
    @keyframes orbFloatB {
      0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
      50% { transform: translate3d(-6vw, -5vh, 0) scale(1.18); }
    }
    .bg-orb {
      position: fixed;
      border-radius: 50%;
      filter: blur(110px);
      opacity: 0.28;
      pointer-events: none;
      transition: background 0.8s ease;
    }
    .bg-orb-1 { width: 46vw; height: 46vw; top: -16vw; left: -12vw; background: var(--c1); animation: orbFloatA 16s ease-in-out infinite; }
    .bg-orb-2 { width: 42vw; height: 42vw; bottom: -16vw; right: -10vw; background: var(--c2); animation: orbFloatB 19s ease-in-out infinite; }
    .bg-grid {
      position: fixed;
      inset: 0;
      background-image:
        linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
      background-size: 64px 64px;
      opacity: 0.55;
      pointer-events: none;
    }
    #bgParticles { position: fixed; inset: 0; width: 100%; height: 100%; pointer-events: none; }
    .bg-frame {
      position: fixed;
      inset: 14px;
      border: 1.5px solid var(--c1);
      opacity: 0.36;
      pointer-events: none;
      transition: border-color 0.6s ease;
    }
    .bg-corner { position: fixed; width: 34px; height: 34px; pointer-events: none; transition: border-color 0.6s ease; }
    .bg-c-tl { top: 12px; left: 12px; border-top: 3px solid var(--c2); border-left: 3px solid var(--c2); }
    .bg-c-tr { top: 12px; right: 12px; border-top: 3px solid var(--c1); border-right: 3px solid var(--c1); }
    .bg-c-bl { bottom: 12px; left: 12px; border-bottom: 3px solid var(--c1); border-left: 3px solid var(--c1); }
    .bg-c-br { bottom: 12px; right: 12px; border-bottom: 3px solid var(--c2); border-right: 3px solid var(--c2); }
    .bg-watermark {
      position: fixed;
      bottom: 18px;
      left: 36px;
      display: inline-flex;
      align-items: center;
      gap: 9px;
      padding: 6px 14px;
      border-radius: 4px;
      background: rgba(5, 10, 22, 0.82);
      border: 1px solid var(--c1);
      border-left: 4px solid var(--c2);
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--txt);
      text-shadow: 0 0 10px var(--c1);
      backdrop-filter: blur(8px);
      transition: all 0.5s ease;
      z-index: 4;
    }
    .bg-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--c2); box-shadow: 0 0 10px var(--c2); }

    .frame-layout {
      position: fixed;
      inset: 28px 36px 155px 36px;
      display: grid;
      grid-template-columns: 1fr 440px;
      gap: 26px;
      z-index: 3;
      pointer-events: none;
    }
    body.layout-clean .frame-layout { display: none; }
    .frame-left {
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
      min-width: 0;
    }
    .frame-right {
      display: flex;
      flex-direction: column;
      gap: 20px;
      min-height: 0;
    }
    .slot-box {
      position: relative;
      border: 2.5px solid var(--c1);
      background: rgba(3, 8, 18, 0.58);
      box-shadow: 0 0 32px rgba(0, 0, 0, 0.72), inset 0 0 0 1px rgba(255, 255, 255, 0.08), 0 0 22px var(--c1);
      border-radius: 6px;
      overflow: hidden;
      transition: border-color 0.5s ease, box-shadow 0.5s ease;
      animation: slotFramePulse 4.8s ease-in-out infinite;
    }
    .slot-box::before,
    .slot-box::after {
      content: "";
      position: absolute;
      width: 24px;
      height: 24px;
      border: 3px solid var(--c2);
      pointer-events: none;
      z-index: 3;
      transition: border-color 0.5s ease;
    }
    .slot-box::before { top: 0; left: 0; border-right: none; border-bottom: none; }
    .slot-box::after { bottom: 0; right: 0; border-left: none; border-top: none; }
    .client-slot {
      width: 100%;
      aspect-ratio: 16 / 9;
      max-height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .cam-slot {
      width: 100%;
      height: 248px;
      flex-shrink: 0;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .chat-slot {
      width: 100%;
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .slot-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 14px;
      background: linear-gradient(90deg, rgba(4, 10, 22, 0.90), rgba(4, 10, 22, 0.55));
      border-bottom: 1px solid var(--c1);
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--txt);
      text-shadow: 0 0 8px var(--c1);
    }
    .slot-pill {
      font-size: 9.5px;
      padding: 2px 8px;
      border-radius: 3px;
      border: 1px solid var(--c2);
      color: var(--c2);
      background: rgba(0, 0, 0, 0.45);
    }
    .slot-placeholder {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 6px;
      opacity: 0.28;
      font-size: 13px;
      font-weight: 700;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: var(--txt);
      text-align: center;
    }
    .slot-placeholder small { font-size: 10px; letter-spacing: 0.1em; color: var(--c2); }
    .bg-status-right {
      position: fixed;
      bottom: 18px;
      right: 36px;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--c2);
      background: rgba(5, 10, 22, 0.78);
      border: 1px solid var(--c2);
      padding: 6px 14px;
      border-radius: 4px;
      z-index: 4;
    }
  </style>
</head>
<body>
  <div class="bg-root"></div>
  <div class="bg-splash" id="bgSplash"></div>
  <div class="bg-orb bg-orb-1"></div>
  <div class="bg-orb bg-orb-2"></div>
  <div class="bg-grid"></div>
  <div class="bg-scanline"></div>
  <canvas id="bgParticles"></canvas>
  <div class="bg-vignette"></div>
  <div class="bg-frame"></div>
  <div class="bg-corner bg-c-tl"></div>
  <div class="bg-corner bg-c-tr"></div>
  <div class="bg-corner bg-c-bl"></div>
  <div class="bg-corner bg-c-br"></div>

  <div class="frame-layout">
    <div class="frame-left">
      <div class="slot-box client-slot"></div>
    </div>
    <div class="frame-right">
      <div class="slot-box cam-slot"></div>
      <div class="slot-box chat-slot"></div>
    </div>
  </div>
  <script>
    (function initLolAnimatedBg() {
      const root = document.documentElement;
      const splashEl = document.getElementById('bgSplash');
      const canvas = document.getElementById('bgParticles');
      const ctx = canvas.getContext('2d');

      let palette = ['#c8aa6e', '#0ac8b9', '#38bdf8'];
      let packSplashUrl = '';
      let activeMode = 'motes';
      let ddVerPromise = null;
      const skinCache = {};

      const MODE_BY_EFFECT = {
        'jinx-glitch': 'sparks',
        'soul-fighter': 'sparks',
        'kda-firestarter': 'embers',
        'high-noon': 'embers',
        'nightbringer': 'embers',
        'god-king': 'embers',
        'risen-legend': 'streaks',
        'kda-all-out': 'stars',
        'dark-cosmic': 'orbit',
        'prestige-cosmic': 'orbit',
        'black-rose': 'petals',
        'spirit-blossom': 'petals',
        'blossom-springs': 'bubbles',
        'ravenborn': 'feathers',
        'inkshadow': 'ink',
        'elementalist': 'orbs',
        'radiant-cloud': 'orbs',
        'arcane-prestige': 'diamonds',
        'project-cyber': 'cyber',
        'ruined-mist': 'mist',
        'revenant-reign': 'mist',
        'final-boss': 'cyber',
        'creator-viktor': 'sparks',
        'withered-rose-zeri': 'sparks',
        'forecast-janna': 'streaks',
        'arcade-hecarim': 'cyber',
        'space-groove-gwen': 'stars',
        'true-damage-ekko': 'eq',
        'bewitching-mf': 'embers',
        'arcana-duo': 'feathers',
        'arcanist-zoe': 'stars',
        'rain-shepherd-milio': 'bubbles',
        'winterblessed-senna': 'snow',
        'heartsteel-kayn': 'eq',
        'battle-academia-ezreal': 'sparks',
        'storm-dragon-leesin': 'sparks',
        'pool-party-gangplank': 'bubbles',
        'pandemonium-kindred': 'embers',
        'coven-mel': 'stars',
        'zaun-lab': 'bubbles',
        'crime-city': 'cards',
        'prestige-rose': 'petals',
        'dj-sona': 'eq',
        'arcane-fractured': 'shards',
        'eve-firestarter': 'embers',
        'ahri-firestarter': 'shards',
        'unbound-thresh': 'mist'
      };

      function resize() {
        canvas.width = window.innerWidth || 1920;
        canvas.height = window.innerHeight || 1080;
      }
      resize();
      window.addEventListener('resize', resize);

      const particles = Array.from({ length: 64 }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: 1.6 + Math.random() * 3.8,
        speed: 0.4 + Math.random() * 1.4,
        vx: (Math.random() - 0.5) * 0.6,
        phase: Math.random() * Math.PI * 2,
        angle: Math.random() * Math.PI * 2,
        orbitR: 120 + Math.random() * (Math.max(canvas.width, canvas.height) * 0.48),
        ci: Math.floor(Math.random() * 3),
        alpha: 0.28 + Math.random() * 0.65
      }));

      function tick() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const w = canvas.width;
        const h = canvas.height;
        const cx = w * 0.5;
        const cy = h * 0.5;

        for (const p of particles) {
          const col = palette[p.ci % palette.length];
          p.phase += 0.02;
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.shadowBlur = 14;
          ctx.shadowColor = col;
          ctx.fillStyle = col;
          ctx.strokeStyle = col;

          if (activeMode === 'orbit') {
            p.angle += 0.0018 * p.speed;
            const ox = cx + Math.cos(p.angle) * p.orbitR;
            const oy = cy + Math.sin(p.angle) * (p.orbitR * 0.58);
            ctx.beginPath();
            ctx.arc(ox, oy, p.r, 0, Math.PI * 2);
            ctx.fill();
          } else if (activeMode === 'petals' || activeMode === 'feathers') {
            p.y += p.speed * 0.85;
            p.x += Math.sin(p.phase) * 0.9 + 0.35;
            if (p.y > h + 20) { p.y = -20; p.x = Math.random() * w; }
            if (p.x > w + 20) p.x = -20;
            ctx.translate(p.x, p.y);
            ctx.rotate(Math.sin(p.phase) * 0.8);
            ctx.beginPath();
            ctx.ellipse(0, 0, p.r * (activeMode === 'feathers' ? 2.6 : 1.7), p.r * 0.75, 0, 0, Math.PI * 2);
            ctx.fill();
          } else if (activeMode === 'sparks' || activeMode === 'streaks') {
            p.y -= p.speed * 2.2;
            p.x += (activeMode === 'sparks' ? p.vx * 3.2 : p.speed * 0.8);
            if (p.y < -30 || p.x < -30 || p.x > w + 30) { p.y = h + 20; p.x = Math.random() * w; }
            ctx.lineWidth = Math.max(1.5, p.r * 0.55);
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x - (activeMode === 'sparks' ? p.vx * 14 : 10), p.y + 18);
            ctx.stroke();
          } else if (activeMode === 'cyber') {
            p.y += p.speed * 2.6;
            if (p.y > h + 40) { p.y = -40; p.x = Math.floor(Math.random() * (w / 32)) * 32; }
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x, p.y - 24 * p.speed);
            ctx.stroke();
          } else if (activeMode === 'shards') {
            p.y -= p.speed * 0.85;
            p.x += Math.sin(p.phase * 1.4) * 0.9;
            if (p.y < -40) { p.y = h + 40; p.x = Math.random() * w; }
            const shCols = ['#ff2e97', '#00f0ff', '#ffe14d'];
            const sCol = shCols[p.ci % 3];
            const sz = 8 + p.r * 3.4;
            ctx.translate(p.x, p.y);
            ctx.rotate(p.phase * 0.9 + p.ci);
            ctx.fillStyle = 'rgba(14, 6, 24, 0.72)';
            ctx.strokeStyle = sCol;
            ctx.shadowColor = sCol;
            ctx.shadowBlur = 16;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(0, -sz);
            ctx.lineTo(sz * 0.72, sz * 0.25);
            ctx.lineTo(-sz * 0.55, sz * 0.85);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          } else if (activeMode === 'eq') {
            const idx = particles.indexOf(p);
            const bars = 40;
            if (idx < bars) {
              const barW = w / bars;
              const amp = 18 + Math.abs(Math.sin(p.phase * 2.2 + idx * 0.45)) * 105 + Math.abs(Math.cos(p.phase * 1.3 + idx * 0.8)) * 42;
              const bx = idx * barW + 4;
              const eqCols = ['#00e5ff', '#ff2a6d', '#c084fc'];
              const eqCol = eqCols[idx % 3];
              ctx.globalAlpha = 0.65;
              ctx.fillStyle = eqCol;
              ctx.shadowColor = eqCol;
              ctx.shadowBlur = 16;
              ctx.fillRect(bx, h - amp, Math.max(4, barW - 8), amp);
            } else {
              p.y -= p.speed * 1.1;
              if (p.y < -20) { p.y = h + 20; p.x = Math.random() * w; }
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.r * 1.6, 0, Math.PI * 2);
              ctx.stroke();
            }
          } else if (activeMode === 'cards') {
            p.y -= p.speed * 0.72;
            p.x += Math.sin(p.phase) * 0.75;
            if (p.y < -60) { p.y = h + 60; p.x = Math.random() * w; }
            const tfCols = ['#facc15', '#ef4444', '#38bdf8'];
            const suits = ['♠', '♥', '♦', '♣'];
            const cardCol = tfCols[p.ci % 3];
            const cw = 20 + p.r * 3.8;
            const ch = cw * 1.42;
            ctx.translate(p.x, p.y);
            ctx.rotate(Math.sin(p.phase) * 0.45);
            ctx.fillStyle = 'rgba(10, 6, 16, 0.88)';
            ctx.strokeStyle = cardCol;
            ctx.shadowColor = cardCol;
            ctx.shadowBlur = 16;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.roundRect(-cw / 2, -ch / 2, cw, ch, 4);
            ctx.fill();
            ctx.stroke();
            ctx.shadowBlur = 6;
            ctx.fillStyle = cardCol;
            ctx.font = 'bold ' + Math.round(cw * 0.56) + 'px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(suits[Math.floor(p.phase * 0.5 + p.ci) % 4], 0, 1);
          } else if (activeMode === 'stars' || activeMode === 'diamonds') {
            p.y -= p.speed * 0.4;
            if (p.y < -20) { p.y = h + 20; p.x = Math.random() * w; }
            const tw = 0.45 + 0.55 * Math.abs(Math.sin(p.phase * 1.4));
            ctx.globalAlpha = p.alpha * tw;
            ctx.translate(p.x, p.y);
            ctx.rotate(Math.PI / 4);
            const sz = p.r * 1.6;
            ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
          } else if (activeMode === 'bubbles') {
            p.y -= p.speed * 0.65;
            p.x += Math.sin(p.phase) * 0.5;
            if (p.y < -25) { p.y = h + 25; p.x = Math.random() * w; }
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * 1.8, 0, Math.PI * 2);
            ctx.stroke();
          } else if (activeMode === 'ink' || activeMode === 'mist' || activeMode === 'orbs') {
            p.x += activeMode === 'ink' ? p.speed * 1.1 : Math.sin(p.phase) * 0.55;
            p.y += activeMode === 'mist' ? -p.speed * 0.25 : -p.speed * 0.55;
            if (p.y < -40 || p.x > w + 40) { p.y = activeMode === 'mist' ? h - Math.random() * 260 : h + 30; p.x = activeMode === 'ink' ? -30 : Math.random() * w; }
            ctx.globalAlpha = p.alpha * (activeMode === 'mist' ? 0.25 : 0.45);
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * (activeMode === 'mist' ? 5.5 : 3.2), 0, Math.PI * 2);
            ctx.fill();
          } else {
            p.y -= p.speed * (activeMode === 'embers' ? 1.45 : 0.65);
            p.x += p.vx + Math.sin(p.phase) * (activeMode === 'embers' ? 0.75 : 0.35);
            if (p.y < -15) { p.y = h + 15; p.x = Math.random() * w; }
            if (p.x < -15) p.x = w + 15;
            if (p.x > w + 15) p.x = -15;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);

      function updateSplash() {
        if (packSplashUrl) {
          splashEl.style.backgroundImage = 'url("' + packSplashUrl + '")';
          splashEl.classList.add('visible');
        } else {
          splashEl.style.backgroundImage = 'none';
          splashEl.classList.remove('visible');
        }
      }

      function getDdVer() {
        if (!ddVerPromise) {
          ddVerPromise = fetch('https://ddragon.leagueoflegends.com/api/versions.json')
            .then((r) => (r.ok ? r.json() : null))
            .then((a) => (Array.isArray(a) && a[0] ? a[0] : '15.22.1'))
            .catch(() => '15.22.1');
        }
        return ddVerPromise;
      }

      async function resolveSkinSplash(art) {
        if (!art) return '';
        if (art.localAsset && /^[a-z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(String(art.localAsset))) {
          return '/api/theme-asset/' + encodeURIComponent(String(art.localAsset));
        }
        if (!art.championId) return '';
        const cid = String(art.championId).replace(/[^A-Za-z0-9]/g, '');
        if (!cid) return '';
        const q = String(art.skinQuery || '').trim().toLowerCase();
        const key = cid + ':' + q;
        if (skinCache[key]) return skinCache[key];
        let num = 0;
        if (q && q !== 'default') {
          try {
            const ver = await getDdVer();
            const r = await fetch('https://ddragon.leagueoflegends.com/cdn/' + ver + '/data/en_US/champion/' + cid + '.json');
            if (r.ok) {
              const j = await r.json();
              const skins = j && j.data && j.data[cid] && Array.isArray(j.data[cid].skins) ? j.data[cid].skins : [];
              const words = q.split(/\s+/).filter(Boolean);
              const hit = skins.find((s) => String(s.name || '').toLowerCase().includes(q))
                || skins.find((s) => words.every((w) => String(s.name || '').toLowerCase().includes(w)))
                || skins.find((s) => words.some((w) => w.length > 3 && String(s.name || '').toLowerCase().includes(w)));
              if (hit && Number.isFinite(Number(hit.num))) num = Number(hit.num);
            }
          } catch (e) {}
        }
        const url = 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/' + cid + '_' + num + '.jpg';
        skinCache[key] = url;
        return url;
      }

      const isCleanLayout = new URLSearchParams(location.search).get('layout') === 'clean';
      function clearFxClasses() {
        document.body.className = isCleanLayout ? 'layout-clean' : '';
      }

      function applyPack(pack) {
        clearFxClasses();
        if (!pack || !pack.id) {
          palette = ['#c8aa6e', '#0ac8b9', '#38bdf8'];
          activeMode = 'motes';
          root.style.setProperty('--c1', '#c8aa6e');
          root.style.setProperty('--c2', '#0ac8b9');
          root.style.setProperty('--c3', '#38bdf8');
          root.style.setProperty('--bg-a', '#061022');
          root.style.setProperty('--bg-b', '#020814');
          root.style.setProperty('--txt', '#f0e6d2');
          packSplashUrl = '';
          updateSplash();
          return;
        }
        const eff = String(pack.effect || 'none');
        if (eff && eff !== 'none') document.body.classList.add('fx-' + eff);
        activeMode = MODE_BY_EFFECT[eff] || 'motes';
        const c = pack.colors || {};
        const c1 = c.primary || '#ff2a85';
        const c2 = c.secondary || '#39ff14';
        const c3 = c.tertiary || '#00f5d4';
        palette = [c1, c2, c3];
        root.style.setProperty('--c1', c1);
        root.style.setProperty('--c2', c2);
        root.style.setProperty('--c3', c3);
        root.style.setProperty('--bg-a', c.bgStart || '#12061a');
        root.style.setProperty('--bg-b', c.bgEnd || '#061216');
        root.style.setProperty('--txt', c.text || '#f8fafc');
        if (pack.skinArt && pack.skinArt.championId) {
          resolveSkinSplash(pack.skinArt).then((u) => { packSplashUrl = u; updateSplash(); }).catch(() => {});
        } else {
          packSplashUrl = '';
          updateSplash();
        }
      }

      function fetchTheme() {
        fetch('/api/champion-theme', { cache: 'no-store' })
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => applyPack(d && d.pack ? d.pack : null))
          .catch(() => {});
      }

      function connectWs() {
        try {
          const ws = new WebSocket('ws://' + location.host);
          ws.onmessage = (ev) => {
            try {
              const p = JSON.parse(ev.data);
              if (p.type === 'champion-theme') applyPack(p.data);
            } catch (e) {}
          };
          ws.onclose = () => setTimeout(connectWs, 2500);
        } catch (e) {}
      }

      fetchTheme();
      connectWs();
      setInterval(fetchTheme, 4000);
    })();
  </script>
</body>
</html>`;

const OBS_SCENE_TRANSITION_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <title>OmniGrid Studio — Scene Transition</title>
  <style>
    :root { --t1: #c8aa6e; --t2: #0ac8b9; --t3: #38bdf8; --tbg-a: #061022; --tbg-b: #020814; --ttxt: #f8fafc; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100vw; height: 100vh; overflow: hidden; background: transparent; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    .st-stage { position: fixed; inset: 0; pointer-events: none; opacity: 0; }
    .st-stage.playing { opacity: 1; }
    .st-curtain {
      position: absolute;
      top: 0;
      bottom: 0;
      width: 62vw;
      background:
        radial-gradient(circle at 50% 45%, var(--t1), transparent 62%),
        linear-gradient(135deg, var(--tbg-a) 0%, var(--tbg-b) 100%);
      border: 3px solid var(--t1);
      box-shadow: 0 0 60px var(--t1), inset 0 0 40px var(--t2);
    }
    .st-left { left: -66vw; border-left: none; clip-path: polygon(0 0, 88% 0, 100% 50%, 88% 100%, 0 100%); }
    .st-right { right: -66vw; border-right: none; clip-path: polygon(12% 0, 100% 0, 100% 100%, 12% 100%, 0 50%); }
    @keyframes stLeftSweep {
      0% { transform: translateX(0); }
      38% { transform: translateX(64vw); }
      58% { transform: translateX(64vw); }
      100% { transform: translateX(0); }
    }
    @keyframes stRightSweep {
      0% { transform: translateX(0); }
      38% { transform: translateX(-64vw); }
      58% { transform: translateX(-64vw); }
      100% { transform: translateX(0); }
    }
    @keyframes stEmblemPop {
      0%, 22% { opacity: 0; transform: translate(-50%, -50%) scale(0.45) rotate(-14deg); }
      40% { opacity: 1; transform: translate(-50%, -50%) scale(1.08) rotate(2deg); }
      58% { opacity: 1; transform: translate(-50%, -50%) scale(1) rotate(0deg); }
      82%, 100% { opacity: 0; transform: translate(-50%, -50%) scale(1.25) rotate(8deg); }
    }
    @keyframes stRingBlast {
      0%, 34% { opacity: 0; transform: translate(-50%, -50%) scale(0.2); }
      44% { opacity: 0.95; }
      78%, 100% { opacity: 0; transform: translate(-50%, -50%) scale(2.8); }
    }
    .st-stage.playing .st-left { animation: stLeftSweep 1.75s cubic-bezier(0.76, 0, 0.24, 1) forwards; }
    .st-stage.playing .st-right { animation: stRightSweep 1.75s cubic-bezier(0.76, 0, 0.24, 1) forwards; }
    .st-ring {
      position: absolute;
      top: 50%;
      left: 50%;
      width: 340px;
      height: 340px;
      border-radius: 50%;
      border: 4px solid var(--t1);
      box-shadow: 0 0 42px var(--t1), inset 0 0 32px var(--t2);
      opacity: 0;
    }
    .st-stage.playing .st-ring { animation: stRingBlast 1.75s ease-out forwards; }
    .st-emblem {
      position: absolute;
      top: 50%;
      left: 50%;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
      opacity: 0;
    }
    .st-stage.playing .st-emblem { animation: stEmblemPop 1.75s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
    .st-flask {
      width: 144px;
      height: 144px;
      border-radius: 50%;
      background: radial-gradient(circle, var(--t2) 0%, var(--tbg-b) 72%);
      border: 3px solid var(--t1);
      box-shadow: 0 0 45px var(--t1), inset 0 0 24px var(--t2);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 64px;
    }
    .st-title {
      font-size: 22px;
      font-weight: 900;
      letter-spacing: 0.22em;
      text-transform: uppercase;
      color: var(--ttxt);
      text-shadow: 0 0 18px var(--t1), 0 0 8px var(--t2);
      white-space: nowrap;
    }
    #stBubbles { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 4; pointer-events: none; }
    .st-emblem { z-index: 5; }
    .st-ring { z-index: 3; }
    .st-stage.canvas-only .st-curtain,
    .st-stage.canvas-only .st-ring,
    .st-stage.canvas-only .st-emblem { display: none !important; }
    .st-stage.canvas-only #stBubbles { z-index: 10; }
  </style>
</head>
<body>
  <div class="st-stage" id="stStage">
    <div class="st-curtain st-left"></div>
    <div class="st-curtain st-right"></div>
    <canvas id="stBubbles"></canvas>
    <div class="st-ring"></div>
    <div class="st-emblem">
      <div class="st-flask" id="stIcon">⚡</div>
    </div>
  </div>
  <video id="stCustomVideo" playsinline style="position:fixed;inset:0;width:100%;height:100%;object-fit:cover;display:none;z-index:20;pointer-events:none;"></video>
  <img id="stCustomImg" alt="" style="position:fixed;inset:0;width:100%;height:100%;object-fit:cover;display:none;z-index:20;pointer-events:none;" />
  <iframe id="stCustomFrame" style="position:fixed;inset:0;width:100%;height:100%;border:0;display:none;z-index:20;pointer-events:none;background:transparent;"></iframe>
  <script>
    (function initSceneTransition() {
      const root = document.documentElement;
      const stage = document.getElementById('stStage');
      const iconEl = document.getElementById('stIcon');
      const customVideo = document.getElementById('stCustomVideo');
      const customImg = document.getElementById('stCustomImg');
      const customFrame = document.getElementById('stCustomFrame');
      const canvas = document.getElementById('stBubbles');
      const ctx = canvas.getContext('2d');
      let palette = ['#c8aa6e', '#0ac8b9'];
      let activeEffect = '';
      let animId = 0;
      let timer = null;
      let bubbles = [];
      let thrownCards = [];
      let lotusItems = [];

      function resize() {
        canvas.width = window.innerWidth || 1920;
        canvas.height = window.innerHeight || 1080;
      }
      resize();
      window.addEventListener('resize', resize);

      function applyTheme(pack) {
        if (!pack || !pack.id) {
          activeEffect = '';
          palette = ['#c8aa6e', '#0ac8b9'];
          root.style.setProperty('--t1', '#c8aa6e');
          root.style.setProperty('--t2', '#0ac8b9');
          root.style.setProperty('--t3', '#38bdf8');
          root.style.setProperty('--tbg-a', '#061022');
          root.style.setProperty('--tbg-b', '#020814');
          root.style.setProperty('--ttxt', '#f8fafc');
          iconEl.textContent = '⚡';
          return;
        }
        const c = pack.colors || {};
        activeEffect = String(pack.effect || '');
        const c1 = c.primary || '#76ff03';
        const c2 = c.secondary || '#00e5ff';
        palette = [c1, c2];
        root.style.setProperty('--t1', c1);
        root.style.setProperty('--t2', c2);
        root.style.setProperty('--t3', c.tertiary || c2);
        root.style.setProperty('--tbg-a', c.bgStart || '#071012');
        root.style.setProperty('--tbg-b', c.bgEnd || '#050b10');
        root.style.setProperty('--ttxt', c.text || '#f8fafc');
        iconEl.textContent = pack.icon || '⚡';
      }

      function spawnBubbles() {
        bubbles = Array.from({ length: 70 }, () => ({
          x: Math.random() * canvas.width,
          y: canvas.height + Math.random() * 240,
          r: 4 + Math.random() * 14,
          vy: 4 + Math.random() * 9,
          vx: (Math.random() - 0.5) * 2.2,
          col: Math.random() > 0.45 ? palette[0] : palette[1],
          alpha: 0.35 + Math.random() * 0.55
        }));
      }

      function spawnThrownCards() {
        const tfCols = ['#facc15', '#ef4444', '#38bdf8', '#e11d48', '#a855f7'];
        const suits = ['♠', '♥', '♦', '♣'];
        thrownCards = Array.from({ length: 42 }, (_, i) => {
          const fromLeft = i % 2 === 0;
          const speed = 26 + Math.random() * 24;
          const spreadAngle = (Math.random() - 0.5) * 0.72;
          return {
            x: fromLeft ? -160 - Math.random() * 520 : canvas.width + 160 + Math.random() * 520,
            y: canvas.height * (0.15 + Math.random() * 0.72),
            vx: (fromLeft ? 1 : -1) * Math.cos(spreadAngle) * speed,
            vy: Math.sin(spreadAngle) * speed * 0.75 - 2.5,
            rot: Math.random() * Math.PI * 2,
            vrot: (fromLeft ? 1 : -1) * (0.14 + Math.random() * 0.18),
            w: 66 + Math.random() * 44,
            col: tfCols[i % tfCols.length],
            suit: suits[i % 4],
            alpha: 0.82 + Math.random() * 0.18
          };
        });
      }

      function drawThrownCards() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (const c of thrownCards) {
          c.x += c.vx;
          c.y += c.vy;
          c.rot += c.vrot;
          const h = c.w * 1.44;
          ctx.save();
          ctx.globalAlpha = c.alpha;
          ctx.translate(c.x, c.y);
          ctx.rotate(c.rot);
          ctx.shadowBlur = 28;
          ctx.shadowColor = c.col;
          ctx.fillStyle = 'rgba(11, 6, 16, 0.94)';
          ctx.strokeStyle = c.col;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.roundRect(-c.w / 2, -h / 2, c.w, h, 8);
          ctx.fill();
          ctx.stroke();
          ctx.lineWidth = 1.2;
          ctx.strokeStyle = 'rgba(255,255,255,0.28)';
          ctx.strokeRect(-c.w / 2 + 6, -h / 2 + 6, c.w - 12, h - 12);
          ctx.fillStyle = c.col;
          ctx.font = '900 ' + Math.round(c.w * 0.52) + 'px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(c.suit, 0, 2);
          ctx.restore();
        }
        animId = requestAnimationFrame(drawThrownCards);
      }

      let lotusStart = 0;
      let djStart = 0;
      let fracturedStart = 0;
      let fracturedShards = [];
      let eveStart = 0;
      let eveEmbers = [];
      let akaliStart = 0;
      let akaliSparks = [];
      let akaliStars = [];
      let akaliTrail = [];
      const akaliSkateImg = new Image();
      akaliSkateImg.src = '/api/theme-asset/akali-ignition-art.png';
      const kindredWolfImg = new Image();
      kindredWolfImg.src = '/api/theme-asset/kindred-pandemonium-wolf.png';
      const sennaUltImg = new Image();
      sennaUltImg.src = '/api/theme-asset/senna-winterblessed-splash.jpg';
      const sennaUltPoseImg = new Image();
      sennaUltPoseImg.src = '/api/theme-asset/senna-winterblessed-ult-pose.png';
      const seraphineUltPoseImg = new Image();
      seraphineUltPoseImg.src = '/api/theme-asset/seraphine-kda-ult-pose.png';
      const zoeUltPoseImg = new Image();
      zoeUltPoseImg.src = '/api/theme-asset/zoe-arcanist-ult-pose.png';
      const zoeWhFrames = ['dive', 'tunnel', 'emerge', 'wink'].map((k) => {
        const img = new Image();
        img.src = '/api/theme-asset/zoe-wh-' + k + '.png';
        return img;
      });
      const kaynUltPoseImg = new Image();
      kaynUltPoseImg.src = '/api/theme-asset/kayn-heartsteel-ult-pose.png';
      const sennaUltFrames = [
        '/api/theme-asset/senna-ult-aim.png',
        '/api/theme-asset/senna-ult-charge.png',
        '/api/theme-asset/senna-ult-fire.png',
        '/api/theme-asset/senna-ult-after.png'
      ].map((src) => { const im = new Image(); im.src = src; return im; });
      const sennaAllyImgs = [
        '/api/theme-asset/senna-ult-ally-1.png',
        '/api/theme-asset/senna-ult-ally-2.png'
      ].map((src) => { const im = new Image(); im.src = src; return im; });
      const sennaEnemyImgs = [
        '/api/theme-asset/senna-ult-enemy-1.png',
        '/api/theme-asset/senna-ult-enemy-2.png'
      ].map((src) => { const im = new Image(); im.src = src; return im; });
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
        im.src = '/api/theme-asset/' + f;
        sennaCinImgs[k] = im;
      }

      function spawnAkaliSkate() {
        akaliStart = performance.now();
        akaliTrail = [];
        const cols = ['#ff2e97', '#ff1e56', '#ff7a00', '#fde047', '#f472b6'];
        akaliSparks = Array.from({ length: 84 }, (_, i) => ({
          x: canvas.width * 0.5,
          y: canvas.height * 0.72,
          vx: (Math.random() - 0.5) * 24,
          vy: -(3 + Math.random() * 14),
          r: 2 + Math.random() * 5.5,
          col: cols[i % cols.length],
          life: 0,
          maxLife: 280 + Math.random() * 440
        }));
        akaliStars = Array.from({ length: 34 }, (_, i) => {
          const angle = (i / 34) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
          return {
            angle,
            speed: 14 + Math.random() * 26,
            radius: 16 + Math.random() * 90,
            size: 16 + Math.random() * 42,
            rot: Math.random() * Math.PI,
            vrot: (Math.random() - 0.5) * 0.08,
            col: i % 3 === 0 ? '#fde047' : (i % 3 === 1 ? '#ff2e97' : '#ff5a1f'),
            delay: 520 + Math.random() * 380
          };
        });
      }

      function drawFourPointStar(ctx, x, y, r, rot, col, alpha) {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.fillStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = 24;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const rad = i % 2 === 0 ? r : r * 0.22;
          const a = (i * Math.PI) / 4;
          if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      function drawAkaliSkate(now) {
        const elapsed = Math.max(0, (now || performance.now()) - akaliStart);
        const w = canvas.width;
        const h = canvas.height;
        const cx = w * 0.5;
        const vpY = h * 0.54;
        ctx.clearRect(0, 0, w, h);

        const prog = Math.min(1, elapsed / 1780);
        const env = elapsed < 140
          ? elapsed / 140
          : elapsed > 1420 ? Math.max(0, 1 - (elapsed - 1420) / 400) : 1;
        if (env <= 0.01) {
          animId = requestAnimationFrame(drawAkaliSkate);
          return;
        }

        const bgGrad = ctx.createRadialGradient(cx, vpY, 30, cx, vpY, w * 0.72);
        bgGrad.addColorStop(0, 'rgba(255, 30, 86, ' + (0.28 * env).toFixed(3) + ')');
        bgGrad.addColorStop(0.45, 'rgba(28, 6, 20, ' + (0.72 * env).toFixed(3) + ')');
        bgGrad.addColorStop(1, 'rgba(6, 2, 10, ' + (0.88 * env).toFixed(3) + ')');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, w, h);

        for (let a = 0; a < 7; a++) {
          const z = ((elapsed * 0.0014 + a / 7) % 1);
          const archR = 90 + Math.pow(z, 2.2) * (w * 0.85);
          const archAlpha = Math.sin(z * Math.PI) * 0.85 * env;
          ctx.save();
          ctx.globalAlpha = archAlpha;
          ctx.strokeStyle = a % 2 === 0 ? '#ff1e56' : '#ff2e97';
          ctx.shadowColor = '#ff1e56';
          ctx.shadowBlur = 28;
          ctx.lineWidth = 3 + z * 8;
          ctx.beginPath();
          ctx.arc(cx, vpY + 60, archR, Math.PI * 1.04, Math.PI * 1.96);
          ctx.stroke();
          ctx.restore();
        }

        for (let l = 0; l < 14; l++) {
          const lAngle = (l / 14) * Math.PI * 2 + 0.12;
          const lPhase = ((elapsed * 0.0032 + l * 0.17) % 1);
          const r1 = 80 + lPhase * (w * 0.45);
          const r2 = r1 + 140 + lPhase * 220;
          ctx.save();
          ctx.globalAlpha = (1 - lPhase) * 0.75 * env;
          ctx.strokeStyle = l % 2 === 0 ? '#ff2a55' : '#ff7a00';
          ctx.shadowColor = '#ff2a55';
          ctx.shadowBlur = 18;
          ctx.lineWidth = 2 + lPhase * 4;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(lAngle) * r1, vpY + Math.sin(lAngle) * r1 * 0.65);
          ctx.lineTo(cx + Math.cos(lAngle) * r2, vpY + Math.sin(lAngle) * r2 * 0.65);
          ctx.stroke();
          ctx.restore();
        }

        const carveX = cx + Math.sin(prog * Math.PI * 1.45 - 0.5) * (w * 0.24) + (prog - 0.5) * (w * 0.18);
        const zoomP = Math.sin(Math.min(1, prog * 1.15) * Math.PI);
        const depthScale = 0.52 + zoomP * 0.72;
        const danceBounce = Math.abs(Math.sin(elapsed * 0.017)) * 22 * depthScale;
        const skateY = h * 0.76 - danceBounce + (zoomP - 0.5) * 40;
        const carveTilt = Math.cos(prog * Math.PI * 1.45 - 0.5) * 0.22 + Math.sin(elapsed * 0.015) * 0.08;

        akaliTrail.push({ x: carveX, y: skateY + 34 * depthScale });
        if (akaliTrail.length > 26) akaliTrail.shift();
        for (let i = 1; i < akaliTrail.length; i++) {
          const r = i / akaliTrail.length;
          ctx.save();
          ctx.globalAlpha = r * 0.88 * env;
          ctx.strokeStyle = i % 2 === 0 ? '#ff2e97' : '#d946ef';
          ctx.shadowColor = '#ff2e97';
          ctx.shadowBlur = 30;
          ctx.lineWidth = (8 + r * 28) * depthScale;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(akaliTrail[i - 1].x, akaliTrail[i - 1].y);
          ctx.lineTo(akaliTrail[i].x, akaliTrail[i].y);
          ctx.stroke();
          ctx.restore();
        }

        const floorGlow = ctx.createRadialGradient(carveX, skateY + 38 * depthScale, 10, carveX, skateY + 38 * depthScale, 260 * depthScale);
        floorGlow.addColorStop(0, 'rgba(255, 46, 151, ' + (0.78 * env).toFixed(3) + ')');
        floorGlow.addColorStop(0.5, 'rgba(255, 122, 0, ' + (0.35 * env).toFixed(3) + ')');
        floorGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = floorGlow;
        ctx.beginPath();
        ctx.ellipse(carveX, skateY + 42 * depthScale, 260 * depthScale, 52 * depthScale, 0, 0, Math.PI * 2);
        ctx.fill();

        for (const sp of akaliSparks) {
          if (sp.life <= 0 && Math.random() < 0.34) {
            sp.x = carveX + (Math.random() - 0.5) * 110 * depthScale;
            sp.y = skateY + 36 * depthScale;
            sp.vx = (Math.random() - 0.5) * 26 - carveTilt * 36;
            sp.vy = -(4 + Math.random() * 14);
            sp.life = sp.maxLife;
          }
          if (sp.life > 0) {
            sp.x += sp.vx;
            sp.y += sp.vy;
            sp.vy += 0.38;
            sp.life -= 16;
            ctx.save();
            ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife) * env;
            ctx.fillStyle = sp.col;
            ctx.shadowColor = sp.col;
            ctx.shadowBlur = 16;
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }

        ctx.save();
        ctx.globalAlpha = env;
        ctx.translate(carveX, skateY);
        ctx.scale(depthScale, depthScale);
        ctx.rotate(carveTilt);

        const deckW = 270;
        const deckH = 26;
        ctx.save();
        ctx.shadowColor = '#ff2e97';
        ctx.shadowBlur = 32;
        ctx.fillStyle = '#0c0714';
        ctx.strokeStyle = '#ff1e56';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(-deckW / 2, 14, deckW, deckH, 13);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#ff2e97';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-deckW * 0.35, 27);
        ctx.lineTo(deckW * 0.35, 27);
        ctx.stroke();

        const wSpin = elapsed * 0.032;
        for (const wx of [-82, 82]) {
          ctx.save();
          ctx.translate(wx, 50);
          ctx.rotate(wSpin);
          ctx.fillStyle = '#120518';
          ctx.strokeStyle = '#ff2e97';
          ctx.shadowColor = '#ff2e97';
          ctx.shadowBlur = 22;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(0, 0, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(-12, 0);
          ctx.lineTo(12, 0);
          ctx.moveTo(0, -12);
          ctx.lineTo(0, 12);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();

        const danceSway = Math.sin(elapsed * 0.022) * 14;
        ctx.save();
        ctx.translate(danceSway, 16);
        ctx.scale(1, 1 + Math.sin(elapsed * 0.032) * 0.05);
        ctx.shadowColor = '#ff2e97';
        ctx.shadowBlur = 36;
        if (akaliSkateImg.complete && akaliSkateImg.naturalWidth > 0) {
          const drawH = 440;
          const drawW = drawH * (akaliSkateImg.naturalWidth / akaliSkateImg.naturalHeight);
          ctx.drawImage(akaliSkateImg, -drawW / 2, -drawH + 20, drawW, drawH);
        }
        ctx.restore();
        ctx.restore();

        for (const st of akaliStars) {
          if (elapsed < st.delay) continue;
          st.radius += st.speed;
          st.rot += st.vrot;
          const sx = cx + Math.cos(st.angle) * st.radius;
          const sy = vpY + Math.sin(st.angle) * st.radius * 0.72;
          const sFade = Math.max(0, 1 - Math.max(0, elapsed - 1340) / 440) * env;
          if (sFade > 0.02) drawFourPointStar(ctx, sx, sy, st.size, st.rot, st.col, sFade);
        }

        if (elapsed > 720 && elapsed < 1180) {
          const flash = Math.sin(((elapsed - 720) / 460) * Math.PI) * 0.42;
          const fGrad = ctx.createRadialGradient(cx, vpY, 20, cx, vpY, w * 0.68);
          fGrad.addColorStop(0, 'rgba(255, 46, 151, ' + flash.toFixed(3) + ')');
          fGrad.addColorStop(0.5, 'rgba(255, 30, 86, ' + (flash * 0.65).toFixed(3) + ')');
          fGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = fGrad;
          ctx.fillRect(0, 0, w, h);
        }

        animId = requestAnimationFrame(drawAkaliSkate);
      }

      function spawnEveCoffin() {
        eveStart = performance.now();
        const cols = ['#ff1e6b', '#ff7a00', '#a855f7', '#fde047'];
        eveEmbers = Array.from({ length: 64 }, (_, i) => ({
          x: canvas.width * 0.5 + (Math.random() - 0.5) * 420,
          y: canvas.height * 0.5 + (Math.random() - 0.5) * 320,
          vx: (Math.random() - 0.5) * 4.5,
          vy: -(4 + Math.random() * 11),
          r: 2.5 + Math.random() * 6.5,
          col: cols[i % cols.length],
          alpha: 0.75 + Math.random() * 0.25
        }));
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

      function drawEveCoffin(now) {
        const elapsed = Math.max(0, (now || performance.now()) - eveStart);
        const w = canvas.width;
        const h = canvas.height;
        const cx = w * 0.5;
        const cy = h * 0.52;
        ctx.clearRect(0, 0, w, h);

        const env = elapsed < 200
          ? elapsed / 200
          : elapsed > 1340 ? Math.max(0, 1 - (elapsed - 1340) / 480) : 1;
        if (env <= 0.01) {
          animId = requestAnimationFrame(drawEveCoffin);
          return;
        }

        const openProg = Math.max(0, Math.min(1, (elapsed - 260) / 480));
        const riseProg = Math.max(0, Math.min(1, (elapsed - 460) / 620));
        const cw = Math.min(w * 0.28, 440);
        const ch = Math.min(h * 0.74, 760);

        if (openProg > 0.02) {
          const glowGrad = ctx.createRadialGradient(cx, cy, 20, cx, cy, ch * 0.85);
          glowGrad.addColorStop(0, 'rgba(255, 30, 107, ' + (0.68 * openProg * env).toFixed(3) + ')');
          glowGrad.addColorStop(0.45, 'rgba(255, 122, 0, ' + (0.42 * openProg * env).toFixed(3) + ')');
          glowGrad.addColorStop(0.75, 'rgba(168, 85, 247, ' + (0.24 * openProg * env).toFixed(3) + ')');
          glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = glowGrad;
          ctx.fillRect(0, 0, w, h);
        }

        ctx.save();
        ctx.globalAlpha = env;
        drawCoffinShape(ctx, cx, cy, cw, ch);
        const innerGrad = ctx.createLinearGradient(cx, cy - ch * 0.5, cx, cy + ch * 0.5);
        innerGrad.addColorStop(0, openProg > 0.1 ? 'rgba(255, 30, 107, 0.78)' : 'rgba(18, 5, 16, 0.96)');
        innerGrad.addColorStop(0.5, openProg > 0.1 ? 'rgba(255, 122, 0, 0.58)' : 'rgba(10, 4, 14, 0.98)');
        innerGrad.addColorStop(1, 'rgba(12, 3, 14, 0.98)');
        ctx.fillStyle = innerGrad;
        ctx.fill();
        ctx.strokeStyle = '#ff1e6b';
        ctx.shadowColor = '#ff1e6b';
        ctx.shadowBlur = 28;
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.restore();

        if (riseProg > 0.02) {
          const liftY = (1 - riseProg) * 180;
          const sc = 0.78 + riseProg * 0.28;
          ctx.save();
          ctx.globalAlpha = Math.min(1, riseProg * 1.4) * env;
          ctx.translate(cx, cy - 20 + liftY);
          ctx.scale(sc, sc);

          for (const side of [-1, 1]) {
            ctx.save();
            ctx.strokeStyle = '#ff1e6b';
            ctx.shadowColor = '#ff1e6b';
            ctx.shadowBlur = 26;
            ctx.lineWidth = 8;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(side * 22, 70);
            ctx.bezierCurveTo(side * (120 + riseProg * 120), 20, side * (160 + riseProg * 150), -130, side * (230 + riseProg * 110), -210 - Math.sin(elapsed * 0.01) * 18);
            ctx.stroke();
            ctx.fillStyle = '#ff7a00';
            ctx.beginPath();
            const tipX = side * (230 + riseProg * 110);
            const tipY = -210 - Math.sin(elapsed * 0.01) * 18;
            ctx.moveTo(tipX, tipY);
            ctx.lineTo(tipX - side * 26, tipY + 10);
            ctx.lineTo(tipX - side * 10, tipY + 30);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }

          ctx.fillStyle = 'rgba(12, 3, 14, 0.94)';
          ctx.strokeStyle = '#ff7a00';
          ctx.shadowColor = '#ff1e6b';
          ctx.shadowBlur = 24;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(0, -135, 36, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-48, -86);
          ctx.quadraticCurveTo(0, -104, 48, -86);
          ctx.lineTo(64, 130);
          ctx.lineTo(-64, 130);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#fde047';
          ctx.shadowColor = '#ff7a00';
          ctx.shadowBlur = 18;
          ctx.beginPath();
          ctx.ellipse(-13, -136, 8, 3.2, 0.18, 0, Math.PI * 2);
          ctx.ellipse(13, -136, 8, 3.2, -0.18, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        const lidSlideX = openProg * (cw * 0.92);
        const lidSlideY = -openProg * 42;
        const lidRot = openProg * 0.18;
        ctx.save();
        ctx.globalAlpha = env * Math.max(0.12, 1 - openProg * 0.85);
        ctx.translate(cx + lidSlideX, cy + lidSlideY);
        ctx.rotate(lidRot);
        drawCoffinShape(ctx, 0, 0, cw, ch);
        ctx.fillStyle = 'rgba(14, 5, 18, 0.94)';
        ctx.fill();
        ctx.strokeStyle = '#a855f7';
        ctx.shadowColor = '#a855f7';
        ctx.shadowBlur = 24;
        ctx.lineWidth = 3.5;
        ctx.stroke();
        ctx.restore();

        for (const e of eveEmbers) {
          if (elapsed > 240) {
            e.x += e.vx;
            e.y += e.vy;
          }
          ctx.save();
          ctx.globalAlpha = e.alpha * env;
          ctx.fillStyle = e.col;
          ctx.shadowColor = e.col;
          ctx.shadowBlur = 16;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        animId = requestAnimationFrame(drawEveCoffin);
      }

      function spawnFracturedShatter() {
        fracturedStart = performance.now();
        const cols = ['#ff2e97', '#00f0ff', '#ffe14d', '#f8fafc'];
        fracturedShards = Array.from({ length: 58 }, (_, i) => {
          const angle = (i / 58) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
          const speed = 16 + Math.random() * 26;
          return {
            delay: 180 + Math.random() * 240,
            angle,
            radius: 14 + Math.random() * 60,
            speed,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 0.28,
            size: 24 + Math.random() * 44,
            col: cols[i % cols.length],
            alpha: 0.9
          };
        });
      }

      function drawFracturedShatter(now) {
        const elapsed = Math.max(0, (now || performance.now()) - fracturedStart);
        const w = canvas.width;
        const h = canvas.height;
        const cx = w * 0.5;
        const cy = h * 0.5;
        ctx.clearRect(0, 0, w, h);

        const crackEnv = elapsed < 160
          ? elapsed / 160
          : elapsed > 960 ? Math.max(0, 1 - (elapsed - 960) / 420) : 1;
        if (crackEnv > 0.01) {
          const crackCols = ['#ff2e97', '#00f0ff', '#ffe14d'];
          const maxLen = Math.min(w, h) * 0.92 * Math.min(1, elapsed / 320);
          for (let c = 0; c < 10; c++) {
            const baseA = (c / 10) * Math.PI * 2 + 0.18;
            const col = crackCols[c % 3];
            ctx.save();
            ctx.globalAlpha = crackEnv * 0.88;
            ctx.strokeStyle = col;
            ctx.shadowColor = col;
            ctx.shadowBlur = 22;
            ctx.lineWidth = c % 2 === 0 ? 4 : 2.5;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            for (let seg = 1; seg <= 4; seg++) {
              const r = (maxLen * seg) / 4;
              const jitter = (seg % 2 === 0 ? 0.09 : -0.09) * (c % 2 === 0 ? 1 : -1);
              ctx.lineTo(cx + Math.cos(baseA + jitter) * r, cy + Math.sin(baseA + jitter) * r);
            }
            ctx.stroke();
            ctx.restore();
          }
        }

        if (elapsed > 520 && elapsed < 860) {
          const flash = Math.sin(((elapsed - 520) / 340) * Math.PI) * 0.4;
          const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, w * 0.65);
          grad.addColorStop(0, 'rgba(255, 46, 151, ' + flash.toFixed(3) + ')');
          grad.addColorStop(0.5, 'rgba(0, 240, 255, ' + (flash * 0.72).toFixed(3) + ')');
          grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);
        }

        for (const s of fracturedShards) {
          if (elapsed < s.delay) continue;
          s.radius += s.speed;
          s.rot += s.vrot;
          const fade = Math.max(0, 1 - Math.max(0, elapsed - 1280) / 500);
          if (fade <= 0.01) continue;
          const x = cx + Math.cos(s.angle) * s.radius;
          const y = cy + Math.sin(s.angle) * s.radius;
          ctx.save();
          ctx.globalAlpha = s.alpha * fade;
          ctx.translate(x, y);
          ctx.rotate(s.rot);
          ctx.fillStyle = 'rgba(14, 6, 26, 0.88)';
          ctx.strokeStyle = s.col;
          ctx.shadowColor = s.col;
          ctx.shadowBlur = 22;
          ctx.lineWidth = 2.6;
          const sz = s.size;
          ctx.beginPath();
          ctx.moveTo(0, -sz);
          ctx.lineTo(sz * 0.76, sz * 0.18);
          ctx.lineTo(-sz * 0.58, sz * 0.82);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        animId = requestAnimationFrame(drawFracturedShatter);
      }

      function spawnDjCrescendo() {
        djStart = performance.now();
      }

      function drawDjCrescendo(now) {
        const elapsed = Math.max(0, (now || performance.now()) - djStart);
        const w = canvas.width;
        const h = canvas.height;
        const cx = w * 0.5;
        const cy = h * 0.5;
        ctx.clearRect(0, 0, w, h);

        const env = elapsed < 240
          ? elapsed / 240
          : elapsed > 1320 ? Math.max(0, 1 - (elapsed - 1320) / 500) : 1;
        if (env <= 0.01) {
          animId = requestAnimationFrame(drawDjCrescendo);
          return;
        }

        const cols = ['#00e5ff', '#ff2a6d', '#c084fc'];
        const bars = 36;
        const bw = w / bars;
        for (let i = 0; i < bars; i++) {
          const distFromCenter = Math.abs(i - bars / 2) / (bars / 2);
          const wave = Math.abs(Math.sin(elapsed * 0.012 + i * 0.42)) * 0.65 + Math.abs(Math.cos(elapsed * 0.008 - i * 0.25)) * 0.35;
          const barH = (h * 0.14 + wave * h * 0.34 * (1 - distFromCenter * 0.35)) * env;
          const col = cols[(i + Math.floor(elapsed / 260)) % 3];
          ctx.save();
          ctx.globalAlpha = 0.85 * env;
          ctx.fillStyle = col;
          ctx.shadowColor = col;
          ctx.shadowBlur = 22;
          const x = i * bw + 4;
          const rw = Math.max(6, bw - 8);
          ctx.fillRect(x, h - barH, rw, barH);
          ctx.fillRect(x, 0, rw, barH * 0.72);
          ctx.restore();
        }

        for (let r = 0; r < 4; r++) {
          const t = elapsed - r * 220;
          if (t < 0) continue;
          const rad = 40 + t * 0.88;
          const rAlpha = Math.max(0, 1 - t / 1150) * env;
          const col = cols[r % 3];
          ctx.save();
          ctx.globalAlpha = rAlpha * 0.9;
          ctx.strokeStyle = col;
          ctx.shadowColor = col;
          ctx.shadowBlur = 28;
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        if (elapsed > 580 && elapsed < 920) {
          const flash = Math.sin(((elapsed - 580) / 340) * Math.PI) * 0.36;
          const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, w * 0.65);
          grad.addColorStop(0, 'rgba(0, 229, 255, ' + flash.toFixed(3) + ')');
          grad.addColorStop(0.5, 'rgba(255, 42, 109, ' + (flash * 0.65).toFixed(3) + ')');
          grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);
        }

        animId = requestAnimationFrame(drawDjCrescendo);
      }

      function spawnDeathLotus() {
        lotusStart = performance.now();
        const cols = ['#f5d061', '#e11d48', '#f8fafc', '#fbbf24'];
        lotusItems = [];
        for (let wave = 0; wave < 3; wave++) {
          const delay = 140 + wave * 240;
          for (let i = 0; i < 24; i++) {
            const angle = (i / 24) * Math.PI * 2 + wave * 0.42;
            lotusItems.push({
              isDagger: true,
              delay,
              angle,
              spinSpeed: (wave % 2 === 0 ? 1 : -1) * 0.045,
              radius: 26,
              speed: 24 + (i % 4) * 5 + wave * 3,
              size: 46 + (i % 3) * 14,
              col: i % 2 === 0 ? '#f5d061' : '#f8fafc',
              trailCol: i % 2 === 0 ? '#e11d48' : '#f5d061',
              alpha: 0.96
            });
          }
        }
        for (let p = 0; p < 52; p++) {
          const angle = Math.random() * Math.PI * 2;
          lotusItems.push({
            isDagger: false,
            delay: 80 + Math.random() * 680,
            angle,
            spinSpeed: (Math.random() > 0.5 ? 1 : -1) * (0.02 + Math.random() * 0.04),
            radius: 30 + Math.random() * 140,
            speed: 8 + Math.random() * 14,
            size: 11 + Math.random() * 15,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 0.16,
            col: cols[p % cols.length],
            alpha: 0.85
          });
        }
      }

      function drawDeathLotus(now) {
        const elapsed = Math.max(0, (now || performance.now()) - lotusStart);
        const cx = canvas.width * 0.5;
        const cy = canvas.height * 0.5;
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const vortexFade = elapsed < 220
          ? elapsed / 220
          : elapsed > 1280 ? Math.max(0, 1 - (elapsed - 1280) / 520) : 1;
        if (vortexFade > 0.01) {
          const baseSpin = elapsed * 0.013;
          const rings = [
            { r: 170 + elapsed * 0.24, dir: 1, col: '#f5d061', w: 5, arcs: 4 },
            { r: 280 + elapsed * 0.34, dir: -1, col: '#e11d48', w: 6, arcs: 5 },
            { r: 410 + elapsed * 0.42, dir: 1, col: '#f8fafc', w: 3.5, arcs: 3 }
          ];
          for (const rg of rings) {
            for (let a = 0; a < rg.arcs; a++) {
              const startA = baseSpin * rg.dir + (a * Math.PI * 2) / rg.arcs;
              ctx.save();
              ctx.globalAlpha = vortexFade * 0.82;
              ctx.strokeStyle = rg.col;
              ctx.shadowColor = rg.col;
              ctx.shadowBlur = 24;
              ctx.lineWidth = rg.w;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.arc(cx, cy, rg.r, startA, startA + 0.88);
              ctx.stroke();
              ctx.restore();
            }
          }
          if (elapsed > 620 && elapsed < 920) {
            const flashAlpha = Math.sin(((elapsed - 620) / 300) * Math.PI) * 0.34;
            const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, canvas.width * 0.65);
            grad.addColorStop(0, 'rgba(245, 208, 97, ' + flashAlpha.toFixed(3) + ')');
            grad.addColorStop(0.5, 'rgba(225, 29, 72, ' + (flashAlpha * 0.65).toFixed(3) + ')');
            grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
        }

        for (const it of lotusItems) {
          if (elapsed < it.delay) continue;
          it.radius += it.speed;
          it.angle += it.spinSpeed;
          const x = cx + Math.cos(it.angle) * it.radius;
          const y = cy + Math.sin(it.angle) * it.radius;
          const fadeOut = Math.max(0, 1 - Math.max(0, elapsed - 1320) / 480);
          if (fadeOut <= 0.01) continue;

          ctx.save();
          ctx.globalAlpha = it.alpha * fadeOut;
          if (it.isDagger) {
            const prevR = Math.max(0, it.radius - it.speed * 3.4);
            const px = cx + Math.cos(it.angle - it.spinSpeed * 3.4) * prevR;
            const py = cy + Math.sin(it.angle - it.spinSpeed * 3.4) * prevR;
            ctx.strokeStyle = it.trailCol;
            ctx.shadowColor = it.trailCol;
            ctx.shadowBlur = 18;
            ctx.lineWidth = 4;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(x, y);
            ctx.stroke();

            ctx.translate(x, y);
            ctx.rotate(it.angle + Math.atan2(it.spinSpeed * it.radius, it.speed));
            const s = it.size;
            ctx.shadowColor = it.col;
            ctx.shadowBlur = 22;
            ctx.fillStyle = it.col;
            ctx.beginPath();
            ctx.moveTo(s, 0);
            ctx.lineTo(-s * 0.3, -s * 0.17);
            ctx.lineTo(-s * 0.58, 0);
            ctx.lineTo(-s * 0.3, s * 0.17);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = '#e11d48';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(-s * 0.28, -s * 0.32);
            ctx.lineTo(-s * 0.28, s * 0.32);
            ctx.stroke();
          } else {
            it.rot += it.vrot;
            ctx.translate(x, y);
            ctx.rotate(it.rot);
            ctx.shadowColor = it.col;
            ctx.shadowBlur = 16;
            ctx.fillStyle = it.col;
            ctx.beginPath();
            ctx.ellipse(0, 0, it.size * 1.4, it.size * 0.65, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
        animId = requestAnimationFrame(drawDeathLotus);
      }

      function drawBubbles() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (const b of bubbles) {
          b.y -= b.vy;
          b.x += b.vx;
          ctx.save();
          ctx.globalAlpha = b.alpha;
          ctx.strokeStyle = b.col;
          ctx.fillStyle = b.col;
          ctx.shadowBlur = 14;
          ctx.shadowColor = b.col;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = b.alpha * 0.25;
          ctx.fill();
          ctx.restore();
        }
        animId = requestAnimationFrame(drawBubbles);
      }

      let wbUltStart = 0;
      let wbParticles = [];
      let wbChargeStreaks = [];
      let wbPrisms = [];

      function drawPolarisStar(x, y, r, rot, col, alpha) {
        if (alpha <= 0.01 || r <= 0.5) return;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.fillStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = Math.min(26, r * 1.15);
        // 4 cardinal long rays
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          const rad = i % 2 === 0 ? r : r * 0.22;
          if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
        // 4 diagonal secondary rays
        ctx.rotate(Math.PI / 4);
        ctx.globalAlpha = alpha * 0.72;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          const rad = i % 2 === 0 ? r * 0.62 : r * 0.14;
          if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
        // Bright white core
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = Math.min(1, alpha * 1.1);
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.17, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      function drawSnowflakeCrystal(x, y, r, rot, col, alpha) {
        if (alpha <= 0.01 || r <= 1) return;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.strokeStyle = col;
        ctx.shadowColor = col;
        ctx.shadowBlur = Math.min(18, r * 0.9);
        ctx.lineWidth = Math.max(1.2, r * 0.11);
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3;
          const ca = Math.cos(a);
          const sa = Math.sin(a);
          ctx.moveTo(0, 0);
          ctx.lineTo(ca * r, sa * r);
          const b1 = r * 0.56;
          const bl = r * 0.34;
          ctx.moveTo(ca * b1, sa * b1);
          ctx.lineTo(ca * b1 + Math.cos(a + 0.65) * bl, sa * b1 + Math.sin(a + 0.65) * bl);
          ctx.moveTo(ca * b1, sa * b1);
          ctx.lineTo(ca * b1 + Math.cos(a - 0.65) * bl, sa * b1 + Math.sin(a - 0.65) * bl);
        }
        ctx.stroke();
        ctx.restore();
      }

      function drawWinterblessedRoseSeal(cx, cy, r, rot, chargeP, alpha) {
        if (alpha <= 0.01 || r <= 2) return;
        const petalCols = ['rgba(45,212,191,0.45)', 'rgba(56,189,248,0.48)', 'rgba(192,132,252,0.45)', 'rgba(245,158,11,0.42)'];
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(cx, cy);
        // Outer gothic filigree ring
        ctx.rotate(rot);
        ctx.strokeStyle = '#fde68a';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 24;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2);
        ctx.stroke();
        // 8 stained-glass diamond petals
        for (let i = 0; i < 8; i++) {
          ctx.save();
          ctx.rotate((i * Math.PI) / 4);
          ctx.fillStyle = petalCols[i % petalCols.length];
          ctx.strokeStyle = '#fde68a';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(r * 0.22, 0);
          ctx.lineTo(r * 0.56, -r * 0.14);
          ctx.lineTo(r * 0.94, 0);
          ctx.lineTo(r * 0.56, r * 0.14);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        // Counter-rotating inner arcane ring
        ctx.rotate(-rot * 2.2);
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
        // Polaris star core
        drawPolarisStar(cx, cy, r * (0.42 + chargeP * 0.28), rot * 0.5, '#fef08a', alpha);
      }

      let wbMistBands = [];
      let wbMate = { shieldedAt: 0, deflectAt: 0 };
      let wbEnemy = { hitAt: 0, kx: 0, ky: 0, krot: 0 };
      let wbImpactShards = [];
      let wbShieldMotes = [];
      let wbDeflectSparks = [];
      function spawnWinterblessedUlt() {
        wbUltStart = performance.now();
        const W = canvas.width;
        const H = canvas.height;
        const mistCols = ['rgba(14, 48, 56, ', 'rgba(10, 34, 46, ', 'rgba(16, 62, 68, ', 'rgba(6, 22, 32, '];
        wbMistBands = Array.from({ length: 12 }, (_, i) => ({
          col: mistCols[i % mistCols.length],
          yFrac: 0.14 + (i / 12) * 0.68,
          amp: 26 + Math.random() * 44,
          freq: 0.0022 + Math.random() * 0.0028,
          spd: (i % 2 === 0 ? 1 : -1) * (0.0018 + Math.random() * 0.0024),
          thick: H * (0.18 + Math.random() * 0.16),
          alpha: 0.24 + Math.random() * 0.2
        }));
        const cols = ['#fde68a', '#f59e0b', '#fef9c3', '#38bdf8', '#ffffff'];
        wbChargeStreaks = Array.from({ length: 56 }, (_, i) => ({
          angle: (i / 56) * Math.PI * 2 + (Math.random() - 0.5) * 0.2,
          dist: 120 + Math.random() * 340,
          len: 44 + Math.random() * 98,
          col: cols[i % 4],
          speed: 0.72 + Math.random() * 0.82
        }));
        wbParticles = Array.from({ length: 105 }, (_, i) => ({
          isStar: i % 4 === 0,
          delay: 120 + Math.random() * 680,
          x: Math.random() * W,
          y: Math.random() * H,
          vx: 8 + Math.random() * 24,
          vy: (Math.random() - 0.5) * 9,
          size: 4 + Math.random() * 11,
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
      }

      function drawVolumetricMistBackdrop(W, H, elapsed, sceneAlpha, floorY, goldenFlood) {
        if (sceneAlpha <= 0.005) return;
        ctx.save();
        ctx.globalAlpha = sceneAlpha;
        const skyG = ctx.createLinearGradient(0, 0, 0, H);
        skyG.addColorStop(0, '#030912');
        skyG.addColorStop(0.45, '#09222e');
        skyG.addColorStop(0.78, '#061520');
        skyG.addColorStop(1, '#040a13');
        ctx.fillStyle = skyG;
        ctx.fillRect(-40, -40, W + 80, H + 80);

        // Undulating layered Shadow Isles Black Mist clouds
        for (const mb of wbMistBands) {
          const yBase = H * mb.yFrac;
          ctx.beginPath();
          for (let x = -50; x <= W + 60; x += 72) {
            const y = yBase + Math.sin(x * mb.freq + elapsed * mb.spd) * mb.amp;
            if (x === -50) ctx.moveTo(x, y - mb.thick * 0.5); else ctx.lineTo(x, y - mb.thick * 0.5);
          }
          for (let x = W + 60; x >= -50; x -= 72) {
            const y = yBase + Math.sin(x * mb.freq + elapsed * mb.spd) * mb.amp;
            ctx.lineTo(x, y + mb.thick * 0.5);
          }
          ctx.closePath();
          const mG = ctx.createLinearGradient(0, yBase - mb.thick * 0.55, 0, yBase + mb.thick * 0.55);
          mG.addColorStop(0, mb.col + '0)');
          mG.addColorStop(0.5, mb.col + mb.alpha.toFixed(3) + ')');
          mG.addColorStop(1, mb.col + '0)');
          ctx.fillStyle = mG;
          ctx.fill();
        }

        // Dynamic warm golden-amber fog bounce illumination when firing
        if (goldenFlood > 0.01) {
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          const gfG = ctx.createRadialGradient(W * 0.42, H * 0.54, 40, W * 0.48, H * 0.56, W * 0.78);
          gfG.addColorStop(0, 'rgba(253, 224, 71, ' + (0.34 * goldenFlood).toFixed(3) + ')');
          gfG.addColorStop(0.45, 'rgba(245, 158, 11, ' + (0.22 * goldenFlood).toFixed(3) + ')');
          gfG.addColorStop(1, 'rgba(14, 34, 46, 0)');
          ctx.fillStyle = gfG;
          ctx.fillRect(-40, -40, W + 80, H + 80);
          ctx.restore();
        }

        // Glossy wet dark cathedral floor below floorY
        const flG = ctx.createLinearGradient(0, floorY, 0, H + 40);
        flG.addColorStop(0, '#0b1e28');
        flG.addColorStop(0.28, '#050e16');
        flG.addColorStop(1, '#02050a');
        ctx.fillStyle = flG;
        ctx.fillRect(-40, floorY, W + 80, H - floorY + 60);

        const rimG = ctx.createLinearGradient(0, floorY, W, floorY);
        rimG.addColorStop(0, 'rgba(45, 212, 191, 0.14)');
        rimG.addColorStop(0.45, 'rgba(253, 230, 138, ' + (0.22 + goldenFlood * 0.48).toFixed(3) + ')');
        rimG.addColorStop(1, 'rgba(45, 212, 191, 0.18)');
        ctx.strokeStyle = rimG;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-40, floorY);
        ctx.lineTo(W + 40, floorY);
        ctx.stroke();
        ctx.restore();
      }

      function drawFeatheredRelicBeam(x1, y1, x2, y2, elapsed, beamEnv, plumeSpread, floorY, scale) {
        if (beamEnv <= 0.01 || x2 <= x1 + 8) return;
        const len = x2 - x1;
        ctx.save();
        ctx.beginPath();
        ctx.rect(x1 - 24, -40, len + 54, floorY + 260);
        ctx.clip();

        // 28 Layered Procedural Feathery Golden Flame-Silk Wing Plumes (screen blend)
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let p = 0; p < 28; p++) {
          const frac = p / 27;
          const side = p % 2 === 0 ? -1 : 1;
          const baseX = x1 + len * (0.04 + frac * 0.84);
          const span = (170 + (1 - frac * 0.35) * 230) * scale;
          const arch = side * (62 + Math.sin(frac * Math.PI * 1.4 + elapsed * 0.014) * 58 + (p % 3) * 38) * plumeSpread * scale;
          const wave = Math.sin(elapsed * 0.022 + p * 0.9) * 18 * scale;
          const alpha = (0.34 - frac * 0.12) * beamEnv;
          if (alpha <= 0.01) continue;
          const pG = ctx.createLinearGradient(baseX, y1, baseX + span, y1 + arch);
          pG.addColorStop(0, 'rgba(255, 255, 255, ' + (alpha * 0.9).toFixed(3) + ')');
          pG.addColorStop(0.35, 'rgba(253, 224, 71, ' + alpha.toFixed(3) + ')');
          pG.addColorStop(0.75, 'rgba(245, 158, 11, ' + (alpha * 0.65).toFixed(3) + ')');
          pG.addColorStop(1, 'rgba(245, 158, 11, 0)');
          ctx.strokeStyle = pG;
          ctx.lineWidth = (18 + (1 - frac) * 28) * scale;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(baseX, y1 + side * 6 * scale);
          ctx.bezierCurveTo(
            baseX + span * 0.32, y1 + arch * 0.82 + wave,
            baseX + span * 0.72, y1 + arch * 1.05 - wave * 0.5,
            baseX + span, y1 + arch * 0.62
          );
          ctx.stroke();
        }

        // Wide Warm Golden-White Beam Aura
        const auraH = (125 + Math.sin(elapsed * 0.036) * 14) * scale * plumeSpread;
        const aG = ctx.createLinearGradient(0, y1 - auraH, 0, y1 + auraH);
        aG.addColorStop(0, 'rgba(245, 158, 11, 0)');
        aG.addColorStop(0.26, 'rgba(245, 158, 11, ' + (0.42 * beamEnv).toFixed(3) + ')');
        aG.addColorStop(0.5, 'rgba(254, 249, 195, ' + (0.88 * beamEnv).toFixed(3) + ')');
        aG.addColorStop(0.74, 'rgba(245, 158, 11, ' + (0.42 * beamEnv).toFixed(3) + ')');
        aG.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = aG;
        ctx.fillRect(x1 - 12, y1 - auraH, len + 30, auraH * 2);
        ctx.restore();

        // Blinding White-Gold Central Piercing Relic Spear Core
        const coreH = (26 + Math.sin(elapsed * 0.05) * 5) * scale * Math.max(0.28, plumeSpread);
        const cG = ctx.createLinearGradient(0, y1 - coreH, 0, y1 + coreH);
        cG.addColorStop(0, 'rgba(253, 224, 71, 0)');
        cG.addColorStop(0.28, 'rgba(253, 224, 71, ' + (0.95 * beamEnv).toFixed(3) + ')');
        cG.addColorStop(0.5, 'rgba(255, 255, 255, ' + beamEnv.toFixed(3) + ')');
        cG.addColorStop(0.72, 'rgba(253, 224, 71, ' + (0.95 * beamEnv).toFixed(3) + ')');
        cG.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = cG;
        ctx.fillRect(x1 - 8, y1 - coreH, len + 24, coreH * 2);

        // Crackling Golden Energy Micro-Arcs
        ctx.save();
        ctx.globalAlpha = 0.84 * beamEnv;
        for (const side of [-1, 1]) {
          ctx.strokeStyle = side < 0 ? '#fef9c3' : '#f59e0b';
          ctx.shadowColor = '#fde047';
          ctx.shadowBlur = 14;
          ctx.lineWidth = 2.6 * scale;
          ctx.beginPath();
          for (let x = x1; x <= x2; x += 42) {
            const jit = (Math.sin(x * 0.08 + elapsed * 0.09) + Math.cos(x * 0.03 - elapsed * 0.07)) * 18 * scale * plumeSpread;
            const py = y1 + side * 26 * scale + jit;
            if (x === x1) ctx.moveTo(x, py); else ctx.lineTo(x, py);
          }
          ctx.stroke();
        }
        ctx.restore();

        // Wet Floor Golden Reflection directly below the beam
        const refH = 74 * scale;
        const refG = ctx.createLinearGradient(0, floorY, 0, floorY + refH);
        refG.addColorStop(0, 'rgba(253, 224, 71, ' + (0.34 * beamEnv).toFixed(3) + ')');
        refG.addColorStop(0.5, 'rgba(245, 158, 11, ' + (0.14 * beamEnv).toFixed(3) + ')');
        refG.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = refG;
        ctx.fillRect(x1, floorY, len, refH);
        ctx.restore();
      }

      function drawFibrousGoldenAegis(cx, cy, rx, ry, elapsed, shAlpha, deflectPulse) {
        if (shAlpha <= 0.01) return;
        ctx.save();
        ctx.globalAlpha = shAlpha;
        ctx.translate(cx, cy);

        // Soft Warm Translucent Golden-White Energy Shell
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const sG = ctx.createRadialGradient(0, 0, ry * 0.16, 0, 0, ry * 1.08);
        sG.addColorStop(0, 'rgba(255, 255, 255, 0.06)');
        sG.addColorStop(0.56, 'rgba(253, 224, 71, 0.22)');
        sG.addColorStop(0.84, 'rgba(245, 158, 11, 0.62)');
        sG.addColorStop(0.95, 'rgba(254, 249, 195, 0.85)');
        sG.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = sG;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx * 1.06, ry * 1.06, 0, 0, Math.PI * 2);
        ctx.fill();

        // 26 Layered Counter-Rotating Fibrous Golden Flame-Silk Strands
        for (let i = 0; i < 26; i++) {
          const dir = i % 2 === 0 ? 1 : -1;
          const rotSpeed = 0.0022 + (i % 4) * 0.0007;
          const baseA = (i / 26) * Math.PI * 2 + elapsed * rotSpeed * dir;
          const span = 1.15 + (i % 5) * 0.28;
          const rMul = 0.84 + (i % 6) * 0.038 + Math.sin(elapsed * 0.012 + i) * 0.03;
          ctx.strokeStyle = i % 3 === 0 ? 'rgba(255, 255, 255, 0.72)' : (i % 2 === 0 ? 'rgba(253, 224, 71, 0.64)' : 'rgba(245, 158, 11, 0.52)');
          ctx.lineWidth = (1.6 + (i % 3) * 1.4);
          ctx.beginPath();
          for (let s = 0; s <= 18; s++) {
            const a = baseA + (s / 18) * span;
            const noise = Math.sin(a * 5 + elapsed * 0.01 + i) * 5;
            const px = Math.cos(a) * (rx * rMul + noise);
            const py = Math.sin(a) * (ry * rMul + noise);
            if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }

        // Deflection Splash Impact Hotspot on right perimeter (+rx, 0) when enemy chain hits
        if (deflectPulse > 0.02) {
          const dG = ctx.createRadialGradient(rx * 0.94, 0, 6, rx * 0.94, 0, rx * 0.78);
          dG.addColorStop(0, 'rgba(255, 255, 255, ' + (0.96 * deflectPulse).toFixed(3) + ')');
          dG.addColorStop(0.35, 'rgba(253, 224, 71, ' + (0.72 * deflectPulse).toFixed(3) + ')');
          dG.addColorStop(0.75, 'rgba(45, 212, 191, ' + (0.35 * deflectPulse).toFixed(3) + ')');
          dG.addColorStop(1, 'rgba(245, 158, 11, 0)');
          ctx.fillStyle = dG;
          ctx.beginPath();
          ctx.arc(rx * 0.94, 0, rx * 0.78, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        ctx.restore();
      }

      function drawSpectralChainAttack(fromX, fromY, hitX, hitY, elapsed, env, deflectP, scale) {
        if (env <= 0.01) return;
        ctx.save();
        ctx.globalAlpha = env;
        const whipCtrlX = (fromX + hitX) * 0.5;
        const whipCtrlY = Math.max(fromY, hitY) + (68 - deflectP * 42) * scale + Math.sin(elapsed * 0.025) * 14 * scale;

        // Ghostly Emerald-Teal Dark Mist Chain Trail
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.strokeStyle = '#2dd4bf';
        ctx.shadowColor = '#10b981';
        ctx.shadowBlur = 24;
        ctx.lineWidth = (12 + (1 - deflectP) * 6) * scale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(fromX, fromY);
        ctx.quadraticCurveTo(whipCtrlX, whipCtrlY, hitX, hitY);
        ctx.stroke();

        // Dark Iron Chain Links along the Bezier whip
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 6 * scale;
        ctx.setLineDash([14 * scale, 10 * scale]);
        ctx.beginPath();
        ctx.moveTo(fromX, fromY);
        ctx.quadraticCurveTo(whipCtrlX, whipCtrlY, hitX, hitY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Violent Spectral Emerald Splash Deflecting Upward from Shield Edge
        if (deflectP > 0.02) {
          for (let j = 0; j < 7; j++) {
            const ang = -Math.PI * 0.18 - j * 0.24 + Math.sin(elapsed * 0.03 + j) * 0.1;
            const slen = (90 + deflectP * 190 + (j % 3) * 45) * scale;
            const sG = ctx.createLinearGradient(hitX, hitY, hitX + Math.cos(ang) * slen, hitY + Math.sin(ang) * slen);
            sG.addColorStop(0, 'rgba(255, 255, 255, ' + (0.9 * deflectP).toFixed(3) + ')');
            sG.addColorStop(0.4, 'rgba(45, 212, 191, ' + (0.78 * deflectP).toFixed(3) + ')');
            sG.addColorStop(1, 'rgba(16, 185, 129, 0)');
            ctx.strokeStyle = sG;
            ctx.lineWidth = (7 - j * 0.6) * scale;
            ctx.beginPath();
            ctx.moveTo(hitX, hitY);
            ctx.quadraticCurveTo(
              hitX + Math.cos(ang - 0.15) * slen * 0.55,
              hitY + Math.sin(ang - 0.15) * slen * 0.55,
              hitX + Math.cos(ang) * slen,
              hitY + Math.sin(ang) * slen
            );
            ctx.stroke();
          }
        }
        ctx.restore();
        ctx.restore();
      }

      function drawAnimatedWinterblessedSenna(sx, sy, scale, elapsed, aimAngle, chargeP, firePulse, alpha) {
        if (alpha <= 0.01) return;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(sx, sy);
        ctx.scale(scale, scale);

        const wind = 0.016 + chargeP * 0.012 + firePulse * 0.022;
        const t = elapsed * wind;

        // 1. Billowing Royal Winterblessed Cloak (back layer with cloth wave physics)
        ctx.save();
        const cloakG = ctx.createLinearGradient(-220, -140, 40, 260);
        cloakG.addColorStop(0, '#0f172a');
        cloakG.addColorStop(0.45, '#3b0764');
        cloakG.addColorStop(0.85, '#1e1b4b');
        cloakG.addColorStop(1, '#0c4a6e');
        ctx.fillStyle = cloakG;
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-26, -155);
        ctx.bezierCurveTo(
          -140 - firePulse * 55, -135 + Math.sin(t) * 18,
          -235 - firePulse * 75, -20 + Math.cos(t * 1.1) * 26,
          -275 - firePulse * 85, 195 + Math.sin(t * 1.3) * 24
        );
        ctx.quadraticCurveTo(-155 - firePulse * 40, 245 + Math.cos(t * 0.9) * 16, -42, 225);
        ctx.lineTo(18, -125);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Glowing aurora inner lining
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-258 - firePulse * 80, 188 + Math.sin(t * 1.3) * 24);
        ctx.quadraticCurveTo(-150 - firePulse * 40, 234 + Math.cos(t * 0.9) * 16, -44, 215);
        ctx.stroke();
        ctx.restore();

        // 2. Heroic Braced Legs & Armored Boots
        ctx.save();
        // Back leg (planted left)
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#d4af37';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-36, 48);
        ctx.lineTo(-96, 245);
        ctx.lineTo(-48, 250);
        ctx.lineTo(-4, 58);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Front leg (braced right)
        ctx.fillStyle = '#1e1b4b';
        ctx.beginPath();
        ctx.moveTo(4, 52);
        ctx.lineTo(54, 248);
        ctx.lineTo(104, 244);
        ctx.lineTo(42, 42);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Golden knee guards
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.moveTo(44, 134); ctx.lineTo(62, 152); ctx.lineTo(48, 174); ctx.lineTo(30, 152); ctx.closePath();
        ctx.fill();
        ctx.restore();

        // 3. Sculpted Winterblessed Torso, Plum-Gold Corset & Fur-Trimmed Mantle
        ctx.save();
        const torsoLean = -0.08 - firePulse * 0.14;
        ctx.rotate(torsoLean);
        // Waist sash & armored tunic
        const tunicG = ctx.createLinearGradient(-45, -145, 55, 70);
        tunicG.addColorStop(0, '#1e1b4b');
        tunicG.addColorStop(0.45, '#701a75');
        tunicG.addColorStop(1, '#0f172a');
        ctx.fillStyle = tunicG;
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-42, -132);
        ctx.lineTo(44, -126);
        ctx.lineTo(34, 48);
        ctx.lineTo(-34, 52);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // White winter-fur royal collar mantle
        ctx.fillStyle = '#e2e8f0';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.ellipse(2, -132, 54, 22, -0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        // Golden Polaris shoulder brooch
        drawPolarisStar(36, -124, 18 + chargeP * 6, elapsed * 0.002, '#fde68a', 0.95);

        // 4. Articulated Flowing Braids (6 independent wind-whipped strands!)
        ctx.save();
        for (let b = 0; b < 6; b++) {
          const bY = -182 + b * 10;
          const bLen = 140 + (b % 3) * 42 + firePulse * 35;
          ctx.strokeStyle = b % 2 === 0 ? '#1e293b' : '#312e81';
          ctx.lineWidth = 11 - b * 0.6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-14, bY);
          for (let seg = 1; seg <= 6; seg++) {
            const frac = seg / 6;
            const bx = -14 - frac * bLen;
            const by = bY + frac * (32 + b * 8) + Math.sin(frac * 4.5 - t * 1.15 + b * 0.9) * (14 + firePulse * 14) * frac;
            ctx.lineTo(bx, by);
          }
          ctx.stroke();
          // Frost-cyan glowing braid tip highlight
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        ctx.restore();

        // 5. Heroic Head Profile, Crown Halo & Glowing Icy-Cyan Eyes
        ctx.save();
        ctx.translate(8, -186);
        // Golden Winterblessed Halo Crown behind head
        ctx.strokeStyle = '#fde68a';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 14;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(-6, -12, 38, Math.PI * 0.85, Math.PI * 2.05);
        ctx.stroke();
        ctx.shadowBlur = 0;
        // Sculpted neck & face profile (warm rich bronze with icy-cyan rim light)
        const skinG = ctx.createLinearGradient(-18, -28, 32, 22);
        skinG.addColorStop(0, '#3b2016');
        skinG.addColorStop(0.6, '#5c3324');
        skinG.addColorStop(1, '#7dd3fc');
        ctx.fillStyle = skinG;
        ctx.beginPath();
        ctx.arc(0, 0, 28, 0, Math.PI * 2);
        ctx.fill();
        // Determined profile nose/jaw contour facing right
        ctx.beginPath();
        ctx.moveTo(22, -10); ctx.lineTo(31, 0); ctx.lineTo(25, 16); ctx.lineTo(10, 26); ctx.closePath();
        ctx.fill();
        // Hairline / braided crown
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(-4, -8, 28, Math.PI * 0.72, Math.PI * 1.92);
        ctx.closePath();
        ctx.fill();
        // Glowing icy-cyan Senna eye + flare glint!
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.ellipse(16, -4, 6.5, 3.2, -0.08, 0, Math.PI * 2);
        ctx.fill();
        drawPolarisStar(17, -4, 12 + chargeP * 10 + firePulse * 8, elapsed * 0.004, '#38bdf8', 0.95);
        ctx.restore();

        // 6. MASSIVE ARTICULATED WINTERBLESSED RELIC CANNON (Rotates from carry angle -> horizontal firing line!)
        ctx.save();
        ctx.translate(14, -92);
        ctx.rotate(aimAngle);
        // Back shoulder-brace arm
        ctx.strokeStyle = '#4c1d95';
        ctx.lineWidth = 22;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-18, -8);
        ctx.lineTo(-76, 18);
        ctx.lineTo(-42, 4);
        ctx.stroke();

        // Main Cathedral-Gold & Obsidian Relic Cannon Chassis (-145..+245)
        const gunG = ctx.createLinearGradient(-130, -48, 220, 48);
        gunG.addColorStop(0, '#0f172a');
        gunG.addColorStop(0.35, '#1e293b');
        gunG.addColorStop(0.7, '#334155');
        gunG.addColorStop(1, '#0c4a6e');
        ctx.fillStyle = gunG;
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(-145, -24);
        ctx.lineTo(195, -42);
        ctx.lineTo(248, -56);
        ctx.lineTo(212, -16);
        ctx.lineTo(212, 16);
        ctx.lineTo(248, 56);
        ctx.lineTo(195, 42);
        ctx.lineTo(-145, 24);
        ctx.lineTo(-165, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glowing Stained-Glass Energy Core Channel running the full length of the barrel
        const coreGlow = 0.45 + chargeP * 0.55 + firePulse * 0.5;
        const chanG = ctx.createLinearGradient(-110, 0, 210, 0);
        chanG.addColorStop(0, '#c084fc');
        chanG.addColorStop(0.45, '#38bdf8');
        chanG.addColorStop(0.85, '#fde68a');
        chanG.addColorStop(1, '#ffffff');
        ctx.fillStyle = chanG;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 22 * coreGlow;
        ctx.beginPath();
        ctx.roundRect(-115, -11, 310, 22, 10);
        ctx.fill();

        // Ornate Gothic Gold Filigree Ribs along the Relic Cannon
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 3;
        for (const rx of [-75, -10, 58, 126]) {
          ctx.beginPath();
          ctx.moveTo(rx, -32);
          ctx.lineTo(rx + 18, 0);
          ctx.lineTo(rx, 32);
          ctx.stroke();
        }

        // Levitating 4-point Polaris Crystal suspended right between the Crescent Barrel Jaws (+226, 0)
        const crysPulse = 1 + chargeP * 0.55 + firePulse * 0.9;
        ctx.save();
        ctx.translate(226, 0);
        ctx.scale(crysPulse, crysPulse);
        ctx.fillStyle = firePulse > 0.1 ? '#ffffff' : '#38bdf8';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 28;
        ctx.beginPath();
        ctx.moveTo(0, -24); ctx.lineTo(12, 0); ctx.lineTo(0, 24); ctx.lineTo(-12, 0); ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Front gripping forearm & gloved hand bracing the cannon barrel
        ctx.strokeStyle = '#5c3324';
        ctx.lineWidth = 18;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(16, -24);
        ctx.lineTo(54, 24);
        ctx.lineTo(96, 12);
        ctx.stroke();
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.arc(98, 12, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore(); // end cannon

        ctx.restore(); // end torso
        ctx.restore(); // end character
      }

      function drawWinterblessedUlt() {
        const elapsed = performance.now() - wbUltStart;
        const W = canvas.width;
        const H = canvas.height;
        const scale = Math.min(W / 1920, H / 1080);
        const floorY = H * 0.80;
        ctx.clearRect(0, 0, W, H);

        // AAA 3400ms "SENNA: SHADOW'S EMBRACE" MULTI-SHOT TRANSITION (OBS cut-point 1460..1780ms, peak 1620ms):
        // Act I   (0..940ms)    : Volumetric mist + Senna enters swinging Relic Cannon + Anamorphic Eyes Cut-In (480..860ms) + Muzzle Ignition
        // Act II  (940..1620ms) : Wide side-shot: Feathered Golden Relic Beam hits Hero Mate's chest & pierces straight toward Enemy behind
        // Act III (1520..2580ms): OBS Cut Flash + Camera Push-In: Mate wrapped in Fibrous Golden Aegis deflecting Enemy Shadow Chain + Enemy behind obliterated!
        // Act IV  (2580..3400ms): Golden ember aftermath + smooth dissolve to 100% transparent
        const introP = Math.max(0, Math.min(1, elapsed / 220));
        const outroP = elapsed > 2580 ? Math.max(0, Math.min(1, (elapsed - 2580) / 820)) : 0;
        const sceneAlpha = elapsed < 220 ? introP : (1 - outroP);

        const camPush = elapsed >= 1520 ? Math.min(1, (elapsed - 1520) / 720) : 0;
        const zoom = 1 + camPush * 0.14;
        const chargeP = Math.max(0, Math.min(1, (elapsed - 200) / 680));
        const fireP = elapsed >= 940 ? Math.min(1, (elapsed - 940) / 560) : 0;
        const beamEnv = elapsed >= 940 ? (elapsed < 2240 ? 1 : Math.max(0, 1 - (elapsed - 2240) / 780)) : 0;
        const goldenFlood = elapsed >= 840 ? Math.max(0, 1 - (elapsed - 840) / 1850) * sceneAlpha : 0;

        let shakeX = 0;
        let shakeY = 0;
        let recoilX = 0;
        if (elapsed >= 860) {
          const fAge = Math.min(1, (elapsed - 860) / 960);
          const decay = Math.pow(1 - fAge, 2.0);
          recoilX = -46 * Math.sin(Math.min(1, fAge * 4.2) * Math.PI * 0.5) * decay * scale;
          shakeX = Math.sin(elapsed * 0.23) * 15 * decay * scale;
          shakeY = Math.cos(elapsed * 0.29) * 11 * decay * scale;
        }

        // Helper for wet dark floor reflection of grounded sprites
        const drawFloorUnit = (img, cx, cy, dh, rot, alpha, shadowCol, shadowBlur, flipX) => {
          if (!img || !img.complete || img.naturalWidth <= 0 || alpha <= 0.01) return;
          const dw = dh * (img.naturalWidth / img.naturalHeight);
          // Inverted subtle wet-floor reflection below floorY
          ctx.save();
          ctx.beginPath();
          ctx.rect(-80, floorY, W + 160, H - floorY + 80);
          ctx.clip();
          ctx.globalAlpha = alpha * 0.22;
          ctx.translate(cx, floorY * 2 - cy + dh * 0.06);
          ctx.scale(flipX ? -1 : 1, -0.82);
          ctx.rotate(-rot * 0.5);
          ctx.drawImage(img, -dw * 0.5, -dh * 0.5, dw, dh);
          ctx.restore();

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(cx, cy);
          if (flipX) ctx.scale(-1, 1);
          ctx.rotate(rot);
          ctx.shadowColor = shadowCol;
          ctx.shadowBlur = shadowBlur;
          ctx.drawImage(img, -dw * 0.5, -dh * 0.5, dw, dh);
          ctx.restore();
        };

        ctx.save();
        ctx.translate(shakeX, shakeY);
        if (zoom > 1.001) {
          const focX = W * 0.62;
          const focY = H * 0.52;
          ctx.translate(focX, focY);
          ctx.scale(zoom, zoom);
          ctx.translate(-focX, -focY);
        }

        // 1. Volumetric Black Mist Sky + Wet Reflective Floor
        drawVolumetricMistBackdrop(W, H, elapsed, sceneAlpha, floorY, goldenFlood);

        // Stage Positions
        const stepIn = 1 - Math.pow(1 - Math.min(1, elapsed / 380), 3);
        const sennaX = (elapsed < 940 ? W * 0.34 : (W * 0.14 - camPush * W * 0.11)) + (1 - stepIn) * (-160 * scale) + recoilX;
        const sennaY = floorY - 265 * scale;
        const sennaSize = (elapsed < 940 ? 640 : 580) * scale;
        const muzzleX = sennaX + sennaSize * 0.42;
        const muzzleY = sennaY - sennaSize * 0.09;

        const mateX = W * (0.54 - camPush * 0.06);
        const mateY = floorY - 245 * scale;
        const mateSize = 530 * scale;

        const baseEnemyX = W * (0.84 - camPush * 0.04);
        const baseEnemyY = floorY - 258 * scale;
        const enemySize = 560 * scale;

        const beamFront = elapsed >= 940 ? (muzzleX + Math.pow(fireP, 0.7) * (W * 0.96 - muzzleX)) : -999;

        // Track Single Mate Shield + Single Enemy Impact
        if (elapsed >= 940 && !wbMate.shieldedAt && beamFront >= mateX - 24 * scale) {
          wbMate.shieldedAt = elapsed;
          for (let m = 0; m < 44; m++) {
            wbShieldMotes.push({
              x: mateX + (Math.random() - 0.5) * 180 * scale,
              y: mateY + (Math.random() - 0.3) * 260 * scale,
              vx: (Math.random() - 0.5) * 3.2,
              vy: -(3.0 + Math.random() * 6.5),
              size: 4 + Math.random() * 10,
              rot: Math.random() * Math.PI * 2,
              col: m % 3 === 0 ? '#ffffff' : (m % 2 === 0 ? '#fde68a' : '#f59e0b'),
              life: 1
            });
          }
        }
        if (elapsed >= 1640 && !wbMate.deflectAt) {
          wbMate.deflectAt = elapsed;
          const hitEdgeX = mateX + 148 * scale;
          const hitEdgeY = mateY - 12 * scale;
          for (let d = 0; d < 46; d++) {
            const ang = -Math.PI * 0.65 + (Math.random() - 0.5) * 1.4;
            const spd = 8 + Math.random() * 20;
            wbDeflectSparks.push({
              x: hitEdgeX,
              y: hitEdgeY,
              vx: Math.cos(ang) * spd + 4,
              vy: Math.sin(ang) * spd,
              size: 4 + Math.random() * 10,
              rot: Math.random() * Math.PI * 2,
              col: d % 2 === 0 ? '#2dd4bf' : '#fde68a',
              life: 1
            });
          }
        }
        if (elapsed >= 940 && !wbEnemy.hitAt && beamFront >= baseEnemyX - 36 * scale) {
          wbEnemy.hitAt = elapsed;
          for (let k = 0; k < 78; k++) {
            const ang = (Math.random() - 0.5) * Math.PI * 1.15;
            const spd = 13 + Math.random() * 30;
            wbImpactShards.push({
              x: baseEnemyX,
              y: baseEnemyY - 16 * scale,
              vx: Math.cos(ang) * spd + 10,
              vy: Math.sin(ang) * spd,
              size: 6 + Math.random() * 18,
              rot: Math.random() * Math.PI * 2,
              vrot: (Math.random() - 0.5) * 0.25,
              col: k % 3 === 0 ? '#fef9c3' : (k % 3 === 1 ? '#f59e0b' : '#2dd4bf'),
              life: 1
            });
          }
        }

        // 2. Render Wide Scene Characters (Act II..IV: 900..3400ms, plus Act I Senna entry 0..940ms)
        const wideMix = elapsed >= 880 ? Math.min(1, (elapsed - 880) / 140) : 0;

        // 2A. SHADOW ENEMY BEHIND THE MATE (Act II..IV)
        let curEnemyX = baseEnemyX;
        let curEnemyY = baseEnemyY;
        if (wideMix > 0.01) {
          let flashHit = 0;
          if (wbEnemy.hitAt) {
            const hAge = elapsed - wbEnemy.hitAt;
            const kProg = 1 - Math.pow(1 - Math.min(1, hAge / 620), 3);
            wbEnemy.kx = kProg * 240 * scale;
            wbEnemy.ky = Math.sin(Math.min(1, hAge / 580) * Math.PI) * -48 * scale;
            wbEnemy.krot = kProg * 0.34;
            curEnemyX += wbEnemy.kx;
            curEnemyY += wbEnemy.ky;
            flashHit = Math.max(0, 1 - hAge / 420);
          }
          const enImg = wbEnemy.hitAt ? (sennaCinImgs.enemyHit || sennaCinImgs.enemy) : sennaCinImgs.enemy;
          const enAlpha = sceneAlpha * wideMix * (wbEnemy.hitAt ? Math.max(0.18, 1 - (elapsed - wbEnemy.hitAt) / 1380) : 1);

          // Chromatic afterimage + knockback shockwave rings on Enemy hit
          if (wbEnemy.hitAt && flashHit > 0.04) {
            drawFloorUnit(enImg, curEnemyX - 48 * scale, curEnemyY + 8 * scale, enemySize, wbEnemy.krot * 0.5, enAlpha * 0.38 * flashHit, '#2dd4bf', 28, false);
            const rAge = (elapsed - wbEnemy.hitAt) / 560;
            if (rAge < 1) {
              ctx.save();
              ctx.globalAlpha = (1 - rAge) * 0.9 * sceneAlpha;
              ctx.strokeStyle = '#fde047';
              ctx.shadowColor = '#f59e0b';
              ctx.shadowBlur = 24;
              ctx.lineWidth = (9 - rAge * 7) * scale;
              ctx.beginPath();
              ctx.ellipse(baseEnemyX, baseEnemyY - 12 * scale, (36 + rAge * 130) * scale, (80 + rAge * 260) * scale, 0.12, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }
          }
          drawFloorUnit(enImg, curEnemyX, curEnemyY, enemySize, wbEnemy.krot, enAlpha, flashHit > 0.15 ? '#fde047' : '#10b981', flashHit > 0.15 ? 42 : 20, false);

          // Blinding golden torso burst flare when shot pierces Enemy
          if (wbEnemy.hitAt && flashHit > 0.05) {
            ctx.save();
            ctx.globalCompositeOperation = 'screen';
            ctx.globalAlpha = flashHit * 0.92 * sceneAlpha;
            const bG = ctx.createRadialGradient(curEnemyX, curEnemyY - 18 * scale, 8, curEnemyX, curEnemyY - 18 * scale, 165 * scale);
            bG.addColorStop(0, '#ffffff');
            bG.addColorStop(0.35, '#fde047');
            bG.addColorStop(0.75, 'rgba(245, 158, 11, 0.4)');
            bG.addColorStop(1, 'rgba(245, 158, 11, 0)');
            ctx.fillStyle = bG;
            ctx.beginPath();
            ctx.arc(curEnemyX, curEnemyY - 18 * scale, 165 * scale, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Spectral Shadow Chain whipping from Enemy toward Mate's shield
          const chainStart = elapsed >= 1060 && elapsed < 2240;
          if (chainStart) {
            const cEnv = elapsed < 1960 ? Math.min(1, (elapsed - 1060) / 220) : Math.max(0, 1 - (elapsed - 1960) / 280);
            const reachP = Math.min(1, (elapsed - 1060) / 480);
            const targetShieldX = mateX + 148 * scale;
            const targetShieldY = mateY - 12 * scale;
            const curTipX = curEnemyX - 96 * scale + reachP * (targetShieldX - (curEnemyX - 96 * scale));
            const curTipY = curEnemyY - 18 * scale + reachP * (targetShieldY - (curEnemyY - 18 * scale));
            const deflectP = wbMate.deflectAt ? Math.max(0, Math.sin(Math.min(1, (elapsed - wbMate.deflectAt) / 480) * Math.PI)) : 0;
            drawSpectralChainAttack(curEnemyX - 92 * scale, curEnemyY - 16 * scale, curTipX, curTipY, elapsed, cEnv * sceneAlpha, deflectP, scale);
          }
        }

        // 2B. HERO SENTINEL MATE (Normal stance -> Golden Shield Shock Pose)
        if (wideMix > 0.01) {
          const shMix = wbMate.shieldedAt ? Math.min(1, (elapsed - wbMate.shieldedAt) / 200) : 0;
          const mNorm = sennaCinImgs.mate;
          const mShld = sennaCinImgs.mateShield || sennaCinImgs.mate;
          if (shMix < 0.99) {
            drawFloorUnit(mNorm, mateX, mateY, mateSize, 0, sceneAlpha * wideMix * (1 - shMix), '#38bdf8', 18, false);
          }
          if (shMix > 0.01) {
            drawFloorUnit(mShld, mateX, mateY, mateSize * (1 + shMix * 0.03), 0, sceneAlpha * wideMix * shMix, '#fde047', 34, false);
          }
        }

        // 2C. SENNA (Act I swing -> fire; Act II..III firing recoil left side)
        const sImg = elapsed < 440 ? (sennaCinImgs.swing || sennaCinImgs.fire) : (sennaCinImgs.fire || sennaCinImgs.swing);
        const sennaAlpha = sceneAlpha * (elapsed < 940 ? 1 : Math.max(0, 1 - Math.max(0, camPush - 0.35) * 1.5));
        if (sennaAlpha > 0.01) {
          if (elapsed < 480 && elapsed > 280 && sennaCinImgs.swing && sennaCinImgs.fire) {
            const blend = (elapsed - 280) / 200;
            drawFloorUnit(sennaCinImgs.swing, sennaX, sennaY, sennaSize, 0, sennaAlpha * (1 - blend), '#fde047', 22, false);
            drawFloorUnit(sennaCinImgs.fire, sennaX, sennaY, sennaSize, 0, sennaAlpha * blend, '#fde047', 28, false);
          } else {
            drawFloorUnit(sImg, sennaX, sennaY, sennaSize, 0, sennaAlpha, elapsed >= 840 ? '#fde047' : '#2dd4bf', elapsed >= 840 ? 34 : 18, false);
          }
        }

        // Converging Golden Muzzle Charge Streaks (Act I: 180..940ms)
        if (elapsed >= 180 && elapsed < 960) {
          const cEnv = elapsed < 820 ? chargeP : Math.max(0, 1 - (elapsed - 820) / 140);
          for (const st of wbChargeStreaks) {
            const p = ((1 - chargeP * st.speed) % 1 + 1) % 1;
            const rOut = st.dist * scale * p + 18 * scale;
            const rIn = Math.max(6, rOut - st.len * scale * (0.4 + chargeP * 0.9));
            ctx.save();
            ctx.globalAlpha = cEnv * 0.88 * sceneAlpha;
            ctx.strokeStyle = st.col;
            ctx.shadowColor = st.col;
            ctx.shadowBlur = 14;
            ctx.lineWidth = (2.2 + chargeP * 2.4) * scale;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(muzzleX + Math.cos(st.angle) * rOut, muzzleY + Math.sin(st.angle) * rOut);
            ctx.lineTo(muzzleX + Math.cos(st.angle) * rIn, muzzleY + Math.sin(st.angle) * rIn);
            ctx.stroke();
            ctx.restore();
          }
        }

        // 3. FEATHERED GOLDEN RELIC BEAM (940..3020ms): Wraps Mate & Pierces Past to Enemy Behind!
        if (beamEnv > 0.01) {
          const plumeSpread = elapsed > 2180 ? Math.max(0.16, 1 - (elapsed - 2180) / 760) : 1;
          drawFeatheredRelicBeam(muzzleX - 18 * scale, muzzleY, Math.min(W + 90, beamFront), muzzleY, elapsed, beamEnv * sceneAlpha, plumeSpread, floorY, scale);
        }

        // 4. ORGANIC FIBROUS GOLDEN AEGIS AROUND PROTECTED MATE
        if (wbMate.shieldedAt) {
          const shAge = elapsed - wbMate.shieldedAt;
          const shOpen = Math.min(1, shAge / 240);
          const shFade = elapsed > 2480 ? Math.max(0, 1 - (elapsed - 2480) / 720) : 1;
          const deflectPulse = wbMate.deflectAt ? Math.max(0, Math.sin(Math.min(1, (elapsed - wbMate.deflectAt) / 520) * Math.PI)) : 0;
          drawFibrousGoldenAegis(
            mateX + 6 * scale,
            mateY - 8 * scale,
            165 * scale * (0.65 + 0.35 * shOpen),
            262 * scale * (0.65 + 0.35 * shOpen),
            elapsed,
            shOpen * shFade * sceneAlpha,
            deflectPulse
          );
        }

        // 5. Incandescent Muzzle Detonation Flare (820..1120ms)
        if (elapsed >= 820 && elapsed <= 1120) {
          const mfP = Math.sin(((elapsed - 820) / 300) * Math.PI);
          if (mfP > 0.01) {
            ctx.save();
            ctx.globalCompositeOperation = 'screen';
            const mG = ctx.createRadialGradient(muzzleX, muzzleY, 12, muzzleX, muzzleY, 540 * scale * mfP);
            mG.addColorStop(0, 'rgba(255, 255, 255, ' + (0.98 * mfP).toFixed(3) + ')');
            mG.addColorStop(0.32, 'rgba(253, 224, 71, ' + (0.85 * mfP).toFixed(3) + ')');
            mG.addColorStop(0.7, 'rgba(245, 158, 11, ' + (0.38 * mfP).toFixed(3) + ')');
            mG.addColorStop(1, 'rgba(245, 158, 11, 0)');
            ctx.fillStyle = mG;
            ctx.fillRect(-40, -40, W + 80, H + 80);
            ctx.restore();
          }
        }

        // 6. Particles: Enemy Shatter Shards, Deflect Sparks, Shield Motes & Atmospheric Mist Embers
        for (const sh of wbImpactShards) {
          sh.x += sh.vx; sh.y += sh.vy; sh.vx *= 0.95; sh.vy += 0.24; sh.rot += sh.vrot; sh.life -= 0.022;
          if (sh.life > 0.02) drawPolarisStar(sh.x, sh.y, sh.size, sh.rot, sh.col, sh.life * sceneAlpha);
        }
        for (const sp of wbDeflectSparks) {
          sp.x += sp.vx; sp.y += sp.vy; sp.vx *= 0.94; sp.vy += 0.18; sp.rot += 0.09; sp.life -= 0.026;
          if (sp.life > 0.02) drawPolarisStar(sp.x, sp.y, sp.size, sp.rot, sp.col, sp.life * sceneAlpha);
        }
        for (const mo of wbShieldMotes) {
          mo.x += mo.vx; mo.y += mo.vy; mo.rot += 0.05; mo.life -= 0.017;
          if (mo.life > 0.02) drawPolarisStar(mo.x, mo.y, mo.size, mo.rot, mo.col, mo.life * sceneAlpha);
        }
        for (const p of wbParticles) {
          if (elapsed < p.delay) continue;
          const blast = elapsed >= 940;
          p.x += blast ? p.vx : p.vx * 0.22;
          p.y += blast ? p.vy : Math.sin(elapsed * 0.004 + p.twinkle) * 1.4;
          p.rot += p.vrot;
          if (p.x > W + 60 && elapsed < 2600) { p.x = -30; p.y = Math.random() * H; }
          const tw = 0.55 + 0.45 * Math.sin(elapsed * 0.015 + p.twinkle);
          drawPolarisStar(p.x, p.y, p.size, p.rot, p.col, sceneAlpha * tw * 0.78);
        }
        ctx.restore(); // end camera transform

        // 7. ANAMORPHIC WIDESCREEN EYES CUT-IN (460..880ms, un-zoomed screen space!)
        if (elapsed >= 460 && elapsed <= 880 && sennaCinImgs.eyes && sennaCinImgs.eyes.complete && sennaCinImgs.eyes.naturalWidth > 0) {
          const eAge = elapsed - 460;
          const eEnv = eAge < 90 ? eAge / 90 : (eAge > 310 ? Math.max(0, 1 - (eAge - 310) / 110) : 1);
          const kbZoom = 1 + (eAge / 420) * 0.075;
          const bandH = H * 0.44;
          const bandY = H * 0.28;
          ctx.save();
          ctx.globalAlpha = eEnv;
          ctx.fillStyle = 'rgba(2, 6, 12, 0.72)';
          ctx.fillRect(0, 0, W, H);

          ctx.save();
          ctx.beginPath();
          ctx.rect(0, bandY, W, bandH);
          ctx.clip();
          const iw = sennaCinImgs.eyes.naturalWidth;
          const ih = sennaCinImgs.eyes.naturalHeight;
          const coverScale = Math.max(W / iw, bandH / ih) * kbZoom;
          const dw = iw * coverScale;
          const dh = ih * coverScale;
          ctx.drawImage(sennaCinImgs.eyes, (W - dw) * 0.5, bandY + (bandH - dh) * 0.42, dw, dh);

          // Glowing cyan eye-glint flare highlight across the sights
          ctx.globalCompositeOperation = 'screen';
          const eyeGlint = Math.sin(Math.min(1, eAge / 340) * Math.PI);
          for (const exPos of [W * 0.44, W * 0.56]) {
            drawPolarisStar(exPos, bandY + bandH * 0.36, 36 * scale * eyeGlint, elapsed * 0.006, '#5eead4', 0.55 * eyeGlint);
          }
          ctx.restore();

          // Sleek golden anamorphic letterbox hairline borders
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
          ctx.shadowColor = '#f59e0b';
          ctx.shadowBlur = 16;
          ctx.lineWidth = 2.6 * scale;
          ctx.beginPath();
          ctx.moveTo(0, bandY); ctx.lineTo(W, bandY);
          ctx.moveTo(0, bandY + bandH); ctx.lineTo(W, bandY + bandH);
          ctx.stroke();
          ctx.restore();
        }

        // 8. Peak Golden Cut-Point Flash (1460..1780ms, peaks at 1620ms to cover OBS scene swap seamlessly)
        if (elapsed >= 1460 && elapsed <= 1780) {
          const flashP = Math.sin(((elapsed - 1460) / 320) * Math.PI);
          if (flashP > 0.01) {
            const fG = ctx.createRadialGradient(W * 0.55, H * 0.52, 24, W * 0.55, H * 0.52, W * 0.9);
            fG.addColorStop(0, 'rgba(255, 255, 255, ' + (0.98 * flashP).toFixed(3) + ')');
            fG.addColorStop(0.38, 'rgba(253, 224, 71, ' + (0.72 * flashP).toFixed(3) + ')');
            fG.addColorStop(0.76, 'rgba(245, 158, 11, ' + (0.42 * flashP).toFixed(3) + ')');
            fG.addColorStop(1, 'rgba(45, 212, 191, 0)');
            ctx.fillStyle = fG;
            ctx.fillRect(0, 0, W, H);
          }
        }

        animId = requestAnimationFrame(drawWinterblessedUlt);
      }

      let pkStart = 0;
      let pkEmbers = [];
      let pkTrail = [];
      function spawnPandemoniumKindred() {
        pkStart = performance.now();
        pkTrail = [];
        const cols = ['#ff1e6b', '#a855f7', '#e2e8f0', '#38bdf8'];
        pkEmbers = Array.from({ length: 84 }, (_, i) => ({
          x: -80 + Math.random() * (canvas.width * 0.4),
          y: canvas.height * (0.15 + Math.random() * 0.7),
          vx: 14 + Math.random() * 24,
          vy: (Math.random() - 0.5) * 8,
          r: 2.5 + Math.random() * 6,
          col: cols[i % cols.length],
          delay: 260 + Math.random() * 520
        }));
      }
      function drawPandemoniumKindred() {
        const elapsed = performance.now() - pkStart;
        const W = canvas.width;
        const H = canvas.height;
        const cx = W * 0.5;
        const cy = H * 0.5;
        ctx.clearRect(0, 0, W, H);
        let veil = 0;
        if (elapsed < 340) veil = (elapsed / 340) * 0.52;
        else if (elapsed < 740) veil = 0.52 + ((elapsed - 340) / 400) * 0.48;
        else if (elapsed < 1040) veil = 1.0;
        else veil = Math.max(0, 1 - (elapsed - 1040) / 860);
        if (veil > 0.005) {
          const bgG = ctx.createRadialGradient(cx, cy, 40, cx, cy, W * 0.72);
          bgG.addColorStop(0, 'rgba(34, 8, 42, ' + veil.toFixed(3) + ')');
          bgG.addColorStop(0.55, 'rgba(14, 6, 26, ' + veil.toFixed(3) + ')');
          bgG.addColorStop(1, 'rgba(6, 3, 14, ' + veil.toFixed(3) + ')');
          ctx.fillStyle = bgG;
          ctx.fillRect(0, 0, W, H);
        }
        const env = elapsed < 220 ? elapsed / 220 : elapsed > 1280 ? Math.max(0, 1 - (elapsed - 1280) / 820) : 1;
        // Lamb's Respite sanctuary ring
        const ringP = Math.max(0, Math.min(1, elapsed / 720));
        ctx.save();
        ctx.globalAlpha = env * 0.88;
        ctx.strokeStyle = '#e2e8f0';
        ctx.shadowColor = '#a855f7';
        ctx.shadowBlur = 26;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(cx, cy, 80 + ringP * (H * 0.42), 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#ff1e6b';
        ctx.lineWidth = 2.6;
        ctx.setLineDash([20, 14]);
        ctx.beginPath();
        ctx.arc(cx, cy, 55 + ringP * (H * 0.34), elapsed * 0.003, elapsed * 0.003 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
        // Wolf lunge across screen
        const lungeP = Math.max(0, Math.min(1, (elapsed - 180) / 1180));
        const wx = -240 + Math.pow(lungeP, 0.85) * (W + 520);
        const wy = cy + Math.sin(lungeP * Math.PI * 2.1) * (H * 0.12);
        pkTrail.push({ x: wx - 90, y: wy });
        if (pkTrail.length > 26) pkTrail.shift();
        for (let i = 1; i < pkTrail.length; i++) {
          const r = i / pkTrail.length;
          ctx.save();
          ctx.globalAlpha = r * 0.85 * env;
          ctx.strokeStyle = i % 2 === 0 ? '#ff1e6b' : '#a855f7';
          ctx.shadowColor = '#ff1e6b';
          ctx.shadowBlur = 28;
          ctx.lineWidth = 18 + r * 72;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(pkTrail[i - 1].x, pkTrail[i - 1].y);
          ctx.lineTo(pkTrail[i].x, pkTrail[i].y);
          ctx.stroke();
          ctx.restore();
        }
        for (const em of pkEmbers) {
          if (elapsed < em.delay) continue;
          em.x += em.vx;
          em.y += em.vy;
          ctx.save();
          ctx.globalAlpha = 0.86 * env;
          ctx.fillStyle = em.col;
          ctx.shadowColor = em.col;
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(em.x, em.y, em.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        if (kindredWolfImg.complete && kindredWolfImg.naturalWidth > 0 && elapsed >= 160) {
          ctx.save();
          ctx.globalAlpha = env;
          ctx.translate(wx, wy);
          ctx.rotate(Math.cos(lungeP * Math.PI * 2.1) * 0.14);
          const sc = 0.85 + Math.sin(lungeP * Math.PI) * 0.35;
          ctx.scale(sc, sc);
          ctx.shadowColor = '#ff1e6b';
          ctx.shadowBlur = 34;
          const sz = Math.min(W, H) * 0.56;
          ctx.drawImage(kindredWolfImg, -sz * 0.5, -sz * 0.5, sz, sz);
          ctx.restore();
        }
        if (elapsed >= 700 && elapsed <= 1080) {
          const fp = Math.sin(((elapsed - 700) / 380) * Math.PI);
          const fG = ctx.createRadialGradient(cx, cy, 20, cx, cy, W * 0.72);
          fG.addColorStop(0, 'rgba(255, 240, 248, ' + (0.72 * fp).toFixed(3) + ')');
          fG.addColorStop(0.45, 'rgba(255, 30, 107, ' + (0.45 * fp).toFixed(3) + ')');
          fG.addColorStop(1, 'rgba(168, 85, 247, 0)');
          ctx.fillStyle = fG;
          ctx.fillRect(0, 0, W, H);
        }
        animId = requestAnimationFrame(drawPandemoniumKindred);
      }

      let gpStart = 0;
      let gpBubbles = [];
      function spawnPoolPartyGp() {
        gpStart = performance.now();
        const cols = ['#06b6d4', '#22d3ee', '#facc15', '#f97316', '#ffffff'];
        gpBubbles = Array.from({ length: 82 }, (_, i) => ({
          x: Math.random() * canvas.width,
          y: canvas.height + Math.random() * 260,
          r: 6 + Math.random() * 22,
          vy: 10 + Math.random() * 16,
          vx: (Math.random() - 0.5) * 4,
          col: cols[i % cols.length]
        }));
      }
      function drawPoolPartyGp() {
        const elapsed = performance.now() - gpStart;
        const W = canvas.width;
        const H = canvas.height;
        ctx.clearRect(0, 0, W, H);
        const riseP = Math.max(0, Math.min(1, elapsed / 760));
        const dropP = elapsed > 1060 ? Math.max(0, Math.min(1, (elapsed - 1060) / 860)) : 0;
        const waterY = elapsed <= 1060 ? H - riseP * (H + 160) : -160 + dropP * (H + 260);
        // Tropical wave curtain
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(0, H);
        for (let x = 0; x <= W + 40; x += 40) {
          const y = waterY + Math.sin(x * 0.008 + elapsed * 0.012) * 34;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(W, H);
        ctx.closePath();
        const wG = ctx.createLinearGradient(0, waterY - 40, 0, H);
        wG.addColorStop(0, 'rgba(34, 211, 238, 0.96)');
        wG.addColorStop(0.28, 'rgba(6, 182, 212, 0.98)');
        wG.addColorStop(0.75, 'rgba(8, 51, 68, 0.99)');
        wG.addColorStop(1, 'rgba(6, 26, 38, 1)');
        ctx.fillStyle = wG;
        ctx.fill();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 6;
        ctx.shadowColor = '#f97316';
        ctx.shadowBlur = 22;
        ctx.stroke();
        ctx.restore();
        // Cannon barrage orange-gold flare rings
        const env = elapsed < 200 ? elapsed / 200 : elapsed > 1250 ? Math.max(0, 1 - (elapsed - 1250) / 680) : 1;
        for (let k = 0; k < 3; k++) {
          const kp = Math.max(0, Math.min(1, (elapsed - 240 - k * 140) / 560));
          if (kp <= 0 || kp >= 1) continue;
          const rx = W * (0.24 + k * 0.26);
          const ry = H * (0.38 + (k % 2) * 0.22);
          ctx.save();
          ctx.globalAlpha = Math.sin(kp * Math.PI) * 0.85 * env;
          ctx.strokeStyle = k === 1 ? '#facc15' : '#f97316';
          ctx.shadowColor = '#f97316';
          ctx.shadowBlur = 24;
          ctx.lineWidth = 5 * (1 - kp * 0.5);
          ctx.beginPath();
          ctx.arc(rx, ry, 24 + kp * 220, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        for (const b of gpBubbles) {
          b.y -= b.vy;
          b.x += b.vx + Math.sin(elapsed * 0.01 + b.r) * 1.2;
          ctx.save();
          ctx.globalAlpha = 0.78 * env;
          ctx.strokeStyle = b.col;
          ctx.fillStyle = b.col;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 0.22 * env;
          ctx.fill();
          ctx.restore();
        }
        animId = requestAnimationFrame(drawPoolPartyGp);
      }

      let melStart = 0;
      let melSparks = [];
      function spawnCovenMel() {
        melStart = performance.now();
        const cols = ['#d4af37', '#c026d3', '#f43f5e', '#fde68a'];
        melSparks = Array.from({ length: 76 }, (_, i) => ({
          angle: (i / 76) * Math.PI * 2,
          radius: 40 + Math.random() * 140,
          speed: 9 + Math.random() * 16,
          size: 4 + Math.random() * 10,
          col: cols[i % cols.length],
          delay: 260 + Math.random() * 440
        }));
      }
      function drawCovenMel() {
        const elapsed = performance.now() - melStart;
        const W = canvas.width;
        const H = canvas.height;
        const cx = W * 0.5;
        const cy = H * 0.5;
        ctx.clearRect(0, 0, W, H);
        let veil = 0;
        if (elapsed < 360) veil = (elapsed / 360) * 0.5;
        else if (elapsed < 760) veil = 0.5 + ((elapsed - 360) / 400) * 0.5;
        else if (elapsed < 1040) veil = 1.0;
        else veil = Math.max(0, 1 - (elapsed - 1040) / 860);
        if (veil > 0.005) {
          const bgG = ctx.createRadialGradient(cx, cy, 30, cx, cy, W * 0.72);
          bgG.addColorStop(0, 'rgba(42, 10, 48, ' + veil.toFixed(3) + ')');
          bgG.addColorStop(0.55, 'rgba(16, 6, 22, ' + veil.toFixed(3) + ')');
          bgG.addColorStop(1, 'rgba(8, 3, 12, ' + veil.toFixed(3) + ')');
          ctx.fillStyle = bgG;
          ctx.fillRect(0, 0, W, H);
        }
        const env = elapsed < 220 ? elapsed / 220 : elapsed > 1280 ? Math.max(0, 1 - (elapsed - 1280) / 820) : 1;
        const growP = Math.max(0, Math.min(1, elapsed / 780));
        const r = 90 + growP * (H * 0.42);
        // Rotating Coven Eclipse Sigil
        ctx.save();
        ctx.globalAlpha = env * 0.94;
        ctx.translate(cx, cy);
        ctx.rotate(elapsed * 0.0018);
        ctx.strokeStyle = '#d4af37';
        ctx.shadowColor = '#c026d3';
        ctx.shadowBlur = 28;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#c026d3';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
        ctx.stroke();
        for (let k = 0; k < 8; k++) {
          ctx.save();
          ctx.rotate((k * Math.PI) / 4);
          ctx.strokeStyle = k % 2 === 0 ? '#d4af37' : '#f43f5e';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(r * 0.25, 0);
          ctx.lineTo(r * 0.98, 0);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
        for (const sp of melSparks) {
          if (elapsed < sp.delay) continue;
          sp.radius += sp.speed;
          const x = cx + Math.cos(sp.angle + elapsed * 0.0015) * sp.radius;
          const y = cy + Math.sin(sp.angle + elapsed * 0.0015) * sp.radius;
          drawPolarisStar(x, y, sp.size, elapsed * 0.004, sp.col, env * 0.9);
        }
        if (elapsed >= 700 && elapsed <= 1080) {
          const fp = Math.sin(((elapsed - 700) / 380) * Math.PI);
          const fG = ctx.createRadialGradient(cx, cy, 20, cx, cy, W * 0.72);
          fG.addColorStop(0, 'rgba(254, 243, 199, ' + (0.78 * fp).toFixed(3) + ')');
          fG.addColorStop(0.45, 'rgba(192, 38, 211, ' + (0.45 * fp).toFixed(3) + ')');
          fG.addColorStop(1, 'rgba(244, 63, 94, 0)');
          ctx.fillStyle = fG;
          ctx.fillRect(0, 0, W, H);
        }
        animId = requestAnimationFrame(drawCovenMel);
      }

      let seraStart = 0;
      let seraCrystals = [];
      let seraEq = [];
      function spawnKdaSeraphineEncore() {
        seraStart = performance.now();
        const W = canvas.width;
        const H = canvas.height;
        const cols = ['#67e8f9', '#f472b6', '#c4b5fd', '#ffffff', '#38bdf8'];
        seraEq = Array.from({ length: 28 }, (_, i) => ({ phase: i * 0.42, speed: 0.014 + (i % 5) * 0.003 }));
        seraCrystals = Array.from({ length: 90 }, (_, i) => ({
          angle: (i / 90) * Math.PI * 2 + (Math.random() - 0.5) * 0.18,
          radius: 40 + Math.random() * 140,
          speed: 7 + Math.random() * 16,
          size: 8 + Math.random() * 20,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.1,
          col: cols[i % cols.length],
          delay: 320 + Math.random() * 540,
          x: Math.random() * W,
          y: Math.random() * H
        }));
      }

      function drawKdaSeraphineEncore() {
        const elapsed = performance.now() - seraStart;
        const W = canvas.width;
        const H = canvas.height;
        const cx = W * 0.5;
        const cy = H * 0.5;
        ctx.clearRect(0, 0, W, H);

        // 2450ms K/DA ALL OUT Superstar Seraphine Encore (OBS cut 1060..1460ms):
        // 0..380ms     : Holographic diamond concert stage sweeps in + Seraphine glides up
        // 380..980ms   : Mic raises + 28-band prismatic EQ pulses + crystal rings charge
        // 980..1720ms  : ENCORE! Full-screen holographic sonic wave + diamond-prism burst + pearlescent flash
        // 1720..2420ms : Smooth fade to 100% transparent
        const introP = Math.max(0, Math.min(1, elapsed / 360));
        const chargeP = Math.max(0, Math.min(1, (elapsed - 280) / 680));
        const encoreP = Math.max(0, Math.min(1, (elapsed - 940) / 420));
        const outroP = elapsed > 1720 ? Math.max(0, Math.min(1, (elapsed - 1720) / 700)) : 0;
        const sceneAlpha = elapsed < 280 ? introP : (1 - outroP);

        // 1. Prismatic K/DA Concert Stage Backdrop + Perspective Diamond Floor
        if (sceneAlpha > 0.005) {
          ctx.save();
          ctx.globalAlpha = sceneAlpha;
          const bgG = ctx.createRadialGradient(cx * 0.72, cy, 40, cx, cy, W * 0.78);
          bgG.addColorStop(0, '#2a1252');
          bgG.addColorStop(0.45, '#0c081e');
          bgG.addColorStop(1, '#050a18');
          ctx.fillStyle = bgG;
          ctx.fillRect(0, 0, W, H);

          // Holographic spotlight beams from stage top
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          for (let b = 0; b < 5; b++) {
            const bx = W * (0.14 + b * 0.18) + Math.sin(elapsed * 0.002 + b) * 40;
            const bCol = b % 2 === 0 ? 'rgba(103, 232, 249, ' : 'rgba(244, 114, 182, ';
            const bG = ctx.createLinearGradient(bx, 0, cx, H * 0.88);
            bG.addColorStop(0, bCol + (0.28 + chargeP * 0.18).toFixed(3) + ')');
            bG.addColorStop(1, bCol + '0)');
            ctx.fillStyle = bG;
            ctx.beginPath();
            ctx.moveTo(bx - 28, 0); ctx.lineTo(bx + 28, 0);
            ctx.lineTo(bx + 210, H); ctx.lineTo(bx - 130, H);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();

          // Perspective diamond stage grid
          const flY = H * 0.76;
          ctx.strokeStyle = 'rgba(103, 232, 249, 0.28)';
          ctx.lineWidth = 1.8;
          for (let i = -8; i <= 8; i++) {
            ctx.beginPath();
            ctx.moveTo(cx + i * 70, flY);
            ctx.lineTo(cx + i * 240, H + 20);
            ctx.stroke();
          }
          for (let r = 0; r < 5; r++) {
            const ry = flY + Math.pow((r + 1) / 5, 1.4) * (H - flY);
            ctx.beginPath();
            ctx.moveTo(0, ry);
            ctx.lineTo(W, ry);
            ctx.stroke();
          }

          // Top & Bottom 28-Band Iridescent Concert Equalizer Bars
          const barW = W / seraEq.length;
          for (let i = 0; i < seraEq.length; i++) {
            const bar = seraEq[i];
            const wave = 0.28 + 0.72 * Math.abs(Math.sin(elapsed * bar.speed + bar.phase));
            const bh = (28 + chargeP * 44 + encoreP * 90) * wave * sceneAlpha;
            const bG = ctx.createLinearGradient(0, H - bh, 0, H);
            bG.addColorStop(0, '#67e8f9');
            bG.addColorStop(0.5, '#c4b5fd');
            bG.addColorStop(1, '#f472b6');
            ctx.fillStyle = bG;
            ctx.fillRect(i * barW + 4, H - bh, barW - 8, bh);
            ctx.globalAlpha = sceneAlpha * 0.45;
            ctx.fillRect(i * barW + 4, 0, barW - 8, bh * 0.55);
            ctx.globalAlpha = sceneAlpha;
          }
          ctx.restore();
        }

        // 2. Seraphine AAA Holographic Sprite Gliding onto Stage
        const glideP = 1 - Math.pow(1 - Math.min(1, elapsed / 440), 3);
        const seraX = -220 + glideP * (W * 0.34 + 220) - outroP * 180;
        const seraY = cy + Math.sin(elapsed * 0.006) * 14;
        const sScale = Math.min(W / 1920, H / 1080);
        const micX = seraX + 185 * sScale;
        const micY = seraY - 125 * sScale;

        // Expanding Holographic Hexagon Prism Aura behind Seraphine
        ctx.save();
        ctx.globalAlpha = sceneAlpha * (0.4 + chargeP * 0.55);
        ctx.translate(seraX, seraY + 20 * sScale);
        ctx.rotate(elapsed * 0.0012);
        for (let ring = 0; ring < 2; ring++) {
          const rad = (240 + ring * 95 + chargeP * 80) * sScale;
          ctx.strokeStyle = ring === 0 ? '#67e8f9' : '#f472b6';
          ctx.shadowColor = ring === 0 ? '#67e8f9' : '#f472b6';
          ctx.shadowBlur = 22;
          ctx.lineWidth = 3;
          ctx.beginPath();
          for (let v = 0; v < 6; v++) {
            const a = (v / 6) * Math.PI * 2;
            const px = Math.cos(a) * rad;
            const py = Math.sin(a) * rad;
            if (v === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        }
        ctx.restore();

        if (seraphineUltPoseImg.complete && seraphineUltPoseImg.naturalWidth > 0 && sceneAlpha > 0.01) {
          const dh = 790 * sScale;
          const dw = dh * (seraphineUltPoseImg.naturalWidth / seraphineUltPoseImg.naturalHeight);
          ctx.save();
          ctx.globalAlpha = sceneAlpha;
          ctx.translate(seraX, seraY);
          ctx.rotate((1 - glideP) * -0.08 + Math.sin(elapsed * 0.004) * 0.02);
          ctx.shadowColor = encoreP > 0.1 ? '#f472b6' : '#67e8f9';
          ctx.shadowBlur = 26 + chargeP * 24 + encoreP * 32;
          ctx.drawImage(seraphineUltPoseImg, -dw * 0.5, -dh * 0.52, dw, dh);
          ctx.restore();
        }

        // 3. ENCORE (R) Prismatic Sonic Wave Sweep across 1920px (940..2400ms)
        if (elapsed >= 920) {
          const waveFront = micX + Math.pow(encoreP, 0.72) * (W - micX + 340);
          const waveEnv = elapsed < 1720 ? 1 : Math.max(0, 1 - (elapsed - 1720) / 680);
          ctx.save();
          ctx.beginPath();
          ctx.rect(micX - 60, 0, Math.min(W + 60, waveFront) - (micX - 60), H);
          ctx.clip();

          const sonicRibs = [
            { col: 'rgba(103, 232, 249, ', amp: 65, freq: 0.0055, spd: 0.012, thick: H * 0.44 },
            { col: 'rgba(196, 181, 253, ', amp: 48, freq: 0.0072, spd: -0.01, thick: H * 0.34 },
            { col: 'rgba(244, 114, 182, ', amp: 56, freq: 0.0061, spd: 0.015, thick: H * 0.28 }
          ];
          for (const rib of sonicRibs) {
            ctx.save();
            ctx.globalCompositeOperation = 'screen';
            ctx.beginPath();
            for (let x = micX - 60; x <= W + 60; x += 48) {
              const y = cy + Math.sin(x * rib.freq - elapsed * rib.spd) * rib.amp;
              if (x <= micX - 40) ctx.moveTo(x, y - rib.thick * 0.5); else ctx.lineTo(x, y - rib.thick * 0.5);
            }
            for (let x = W + 60; x >= micX - 60; x -= 48) {
              const y = cy + Math.sin(x * rib.freq - elapsed * rib.spd) * rib.amp;
              ctx.lineTo(x, y + rib.thick * 0.5);
            }
            ctx.closePath();
            const wG = ctx.createLinearGradient(0, cy - rib.thick * 0.6, 0, cy + rib.thick * 0.6);
            wG.addColorStop(0, rib.col + '0)');
            wG.addColorStop(0.5, rib.col + (0.58 * waveEnv).toFixed(3) + ')');
            wG.addColorStop(1, rib.col + '0)');
            ctx.fillStyle = wG;
            ctx.fill();
            ctx.restore();
          }

          // Expanding Iridescent Diamond Soundwave Rings along the Encore Blast
          for (let r = 0; r < 5; r++) {
            const rp = Math.max(0, Math.min(1, (elapsed - (940 + r * 85)) / 660));
            const rA = Math.sin(rp * Math.PI) * 0.92 * waveEnv;
            if (rA <= 0.02) continue;
            const rx = micX + rp * (W - micX + 180);
            ctx.save();
            ctx.globalAlpha = rA;
            ctx.strokeStyle = r % 2 === 0 ? '#67e8f9' : '#f472b6';
            ctx.shadowColor = r % 2 === 0 ? '#67e8f9' : '#f472b6';
            ctx.shadowBlur = 24;
            ctx.lineWidth = 5 * (1 - rp * 0.45);
            ctx.beginPath();
            ctx.ellipse(rx, cy, 44 + rp * 84, 160 + rp * (H * 0.46), 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
          ctx.restore();
        }

        // 4. Floating Diamond Stardust Crystals
        for (const c of seraCrystals) {
          if (elapsed < c.delay - 300) continue;
          c.radius += c.speed * (encoreP > 0.05 ? 1.45 : 0.45);
          c.rot += c.vrot;
          const x = micX + Math.cos(c.angle) * c.radius;
          const y = micY + Math.sin(c.angle) * c.radius * 0.72;
          drawPolarisStar(x, y, c.size * 0.55, c.rot, c.col, sceneAlpha * 0.9);
        }

        // 5. Pearlescent Encore Cut-Point Flash (1060..1460ms)
        if (elapsed >= 1060 && elapsed <= 1460) {
          const fp = Math.sin(((elapsed - 1060) / 400) * Math.PI);
          if (fp > 0.01) {
            const fG = ctx.createRadialGradient(cx * 1.05, cy, 24, cx, cy, W * 0.82);
            fG.addColorStop(0, 'rgba(255, 255, 255, ' + (0.94 * fp).toFixed(3) + ')');
            fG.addColorStop(0.4, 'rgba(103, 232, 249, ' + (0.62 * fp).toFixed(3) + ')');
            fG.addColorStop(0.75, 'rgba(244, 114, 182, ' + (0.38 * fp).toFixed(3) + ')');
            fG.addColorStop(1, 'rgba(196, 181, 253, 0)');
            ctx.fillStyle = fG;
            ctx.fillRect(0, 0, W, H);
          }
        }

        animId = requestAnimationFrame(drawKdaSeraphineEncore);
      }

      let zoeStart = 0;
      let zoeStars = [];
      let zoeWarpStreaks = [];
      let zoePages = [];
      let zoeTail = [];
      function spawnArcanistZoeUlt() {
        zoeStart = performance.now();
        zoeTail = [];
        const W = canvas.width;
        const H = canvas.height;
        const cols = ['#facc15', '#8b5cf6', '#e0f2fe', '#c084fc', '#ffffff'];
        zoeStars = Array.from({ length: 84 }, (_, i) => ({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: 5 + Math.random() * 12,
          vy: (Math.random() - 0.5) * 5,
          size: 7 + Math.random() * 15,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.14,
          col: cols[i % cols.length],
          twinkle: Math.random() * Math.PI * 2,
          delay: Math.random() * 450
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
          size: 26 + Math.random() * 24,
          gold: i % 3 === 0
        }));
      }

      function drawWormholePortal(px, py, radius, rot, openP, alpha, frontRimOnly) {
        if (alpha <= 0.01 || openP <= 0.02) return;
        const rx = radius * 0.64 * openP;
        const ry = radius * openP;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(px, py);
        if (!frontRimOnly) {
          // Deep Swirling Event Horizon Core & Nebula Accretion
          const vG = ctx.createRadialGradient(0, 0, ry * 0.06, 0, 0, ry);
          vG.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
          vG.addColorStop(0.22, 'rgba(250, 204, 21, 0.94)');
          vG.addColorStop(0.52, 'rgba(139, 92, 246, 0.90)');
          vG.addColorStop(0.84, 'rgba(14, 17, 38, 0.98)');
          vG.addColorStop(1, 'rgba(49, 46, 129, 0)');
          ctx.fillStyle = vG;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();

          // Inner spiral nebula arms
          for (let a = 0; a < 3; a++) {
            ctx.save();
            ctx.rotate(rot * 1.4 + (a * Math.PI * 2) / 3);
            ctx.strokeStyle = a % 2 === 0 ? 'rgba(224, 242, 254, 0.55)' : 'rgba(250, 204, 21, 0.5)';
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.arc(rx * 0.14, 0, ry * 0.42, 0, Math.PI * 1.15);
            ctx.stroke();
            ctx.restore();
          }
        } else {
          // Outer golden-violet astrolabe rim & rune halo drawn OVER diving Zoe so she slips inside cleanly
          ctx.strokeStyle = '#facc15';
          ctx.shadowColor = '#8b5cf6';
          ctx.shadowBlur = 28;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.save();
          ctx.rotate(rot);
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 2.6;
          ctx.setLineDash([16, 12]);
          ctx.beginPath();
          ctx.ellipse(0, 0, rx * 0.86, ry * 0.86, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
        ctx.restore();
      }

      function drawArcanistZoeUlt() {
        const elapsed = performance.now() - zoeStart;
        const W = canvas.width;
        const H = canvas.height;
        const cx = W * 0.5;
        const cy = H * 0.5;
        const scale = Math.min(W / 1920, H / 1080);
        ctx.clearRect(0, 0, W, H);

        // 2850ms 4-Act Cosmic Wormhole Jump (OBS cut-point coverage 1220..1580ms):
        // Act I   (0..720ms)    : Entry Wormhole spins open; Zoe dives headfirst & slips cleanly through event horizon
        // Act II  (640..1580ms) : 3D Hyperspace Wormhole Tunnel engulfs screen (22 astrolabe rings + 120 warp streaks + 16 pages) + Singularity flash
        // Act III (1480..2260ms): Exit Wormhole bursts open + Zoe flips out w/ Sleepy Trouble Bubble (E)
        // Act IV  (1920..2850ms): Wink hero pose + clean iris snap shut to 100% transparent
        const introP = Math.max(0, Math.min(1, elapsed / 240));
        const outroP = elapsed > 2260 ? Math.max(0, Math.min(1, (elapsed - 2260) / 590)) : 0;
        const sceneAlpha = elapsed < 240 ? introP : (1 - outroP);

        // 1. Twilight Cosmic Backdrop
        if (sceneAlpha > 0.005) {
          ctx.save();
          ctx.globalAlpha = sceneAlpha;
          const bgG = ctx.createRadialGradient(cx, cy, 40, cx, cy, W * 0.82);
          bgG.addColorStop(0, '#1e1b4b');
          bgG.addColorStop(0.55, '#0e1126');
          bgG.addColorStop(1, '#050611');
          ctx.fillStyle = bgG;
          ctx.fillRect(0, 0, W, H);
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.2)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(cx, cy, H * 0.44, elapsed * 0.0011, elapsed * 0.0011 + Math.PI * 1.45);
          ctx.stroke();
          ctx.restore();
        }

        const entryX = W * 0.64;
        const entryY = H * 0.47;

        // ACT I: Entry Wormhole + Zoe Clipped Dive (0..760ms)
        if (elapsed < 820) {
          const entryOpen = Math.max(0, Math.min(1, elapsed / 320)) * (elapsed > 580 ? (1 + (elapsed - 580) * 0.012) : 1);
          const entryAlpha = sceneAlpha * (elapsed < 660 ? 1 : Math.max(0, 1 - (elapsed - 660) / 160));
          drawWormholePortal(entryX, entryY, 295 * scale, elapsed * 0.005, entryOpen, entryAlpha, false);

          // Zoe leaps from bottom-left directly into the wormhole mouth
          const diveRaw = Math.max(0, Math.min(1, (elapsed - 70) / 610));
          const diveEase = diveRaw < 0.5 ? 2 * diveRaw * diveRaw : 1 - Math.pow(-2 * diveRaw + 2, 2) / 2;
          const zX = W * 0.16 + diveEase * (entryX - W * 0.16 + 38 * scale);
          const zY = H * 0.68 - Math.sin(diveEase * Math.PI * 0.85) * 140 * scale + diveEase * (entryY - H * 0.68);
          const diveImg = (zoeWhFrames[0] && zoeWhFrames[0].complete && zoeWhFrames[0].naturalWidth > 0) ? zoeWhFrames[0] : zoeUltPoseImg;

          if (diveImg && diveImg.complete && diveImg.naturalWidth > 0 && elapsed >= 60 && elapsed < 700) {
            const rx = 295 * scale * 0.64 * entryOpen;
            const ry = 295 * scale * entryOpen;
            const zScale = diveRaw < 0.65 ? (0.86 + diveRaw * 0.24) : Math.max(0.22, 1.02 - (diveRaw - 0.65) * 2.2);
            const dh = 620 * scale * zScale;
            const dw = dh * (diveImg.naturalWidth / diveImg.naturalHeight);
            ctx.save();
            // Clip everything strictly inside/left of the wormhole mouth so Zoe disappears cleanly inside it
            ctx.beginPath();
            ctx.rect(0, 0, entryX, H);
            ctx.ellipse(entryX, entryY, rx * 0.96, ry * 0.96, 0, 0, Math.PI * 2);
            ctx.clip();
            ctx.globalAlpha = entryAlpha * (diveRaw > 0.78 ? Math.max(0, 1 - (diveRaw - 0.78) / 0.22) : 1);
            ctx.translate(zX, zY);
            ctx.rotate(-0.08 + diveEase * 0.26);
            ctx.shadowColor = '#facc15';
            ctx.shadowBlur = 24;
            ctx.drawImage(diveImg, -dw * 0.5, -dh * 0.5, dw, dh);
            ctx.restore();
          }

          drawWormholePortal(entryX, entryY, 295 * scale, elapsed * 0.005, entryOpen, entryAlpha, true);
        }

        // ACT II: 3D Hyperspace Wormhole Tunnel (580..1640ms)
        if (elapsed >= 580 && elapsed < 1640) {
          const tunIn = Math.max(0, Math.min(1, (elapsed - 580) / 240));
          const tunOut = elapsed > 1420 ? Math.max(0, 1 - (elapsed - 1420) / 220) : 1;
          const tunAlpha = tunIn * tunOut;
          const swayX = Math.sin(elapsed * 0.0055) * 75 * scale;
          const swayY = Math.cos(elapsed * 0.0042) * 44 * scale;
          const vpX = cx + swayX;
          const vpY = cy + swayY;

          ctx.save();
          ctx.globalAlpha = tunAlpha;
          const tBg = ctx.createRadialGradient(vpX, vpY, 16, vpX, vpY, W * 0.75);
          tBg.addColorStop(0, '#facc15');
          tBg.addColorStop(0.18, '#8b5cf6');
          tBg.addColorStop(0.55, '#1e1b4b');
          tBg.addColorStop(1, '#04050e');
          ctx.fillStyle = tBg;
          ctx.fillRect(0, 0, W, H);

          // 22 Receding 3D Astrolabe & Nebula Tunnel Rings
          const numRings = 22;
          const tPhase = ((elapsed - 580) * 0.0024) % 1;
          for (let i = 0; i < numRings; i++) {
            const z = ((i / numRings) + (1 - tPhase)) % 1;
            const depth = Math.max(0.06, z);
            const radius = (110 + Math.pow(1 - depth, 2.35) * 1450) * scale;
            const ringAlpha = Math.sin(depth * Math.PI) * 0.92 * tunAlpha;
            if (ringAlpha <= 0.02) continue;
            ctx.save();
            ctx.globalAlpha = ringAlpha;
            ctx.translate(vpX + swayX * depth * 0.4, vpY + swayY * depth * 0.4);
            ctx.rotate((i % 2 === 0 ? 1 : -1) * elapsed * 0.0028 + i * 0.4);
            ctx.strokeStyle = i % 3 === 0 ? '#facc15' : (i % 2 === 0 ? '#8b5cf6' : '#e0f2fe');
            ctx.shadowColor = i % 3 === 0 ? '#facc15' : '#8b5cf6';
            ctx.shadowBlur = 18;
            ctx.lineWidth = (2.5 + (1 - depth) * 7.5) * scale;
            ctx.beginPath();
            ctx.arc(0, 0, radius, 0, Math.PI * 2);
            ctx.stroke();
            if (i % 2 === 0) {
              ctx.setLineDash([20, 18]);
              ctx.lineWidth = 2 * scale;
              ctx.beginPath();
              ctx.arc(0, 0, radius * 0.92, 0, Math.PI * 2);
              ctx.stroke();
              ctx.setLineDash([]);
            }
            ctx.restore();
          }

          // 120 Radial Warp Star-Streaks
          for (const st of zoeWarpStreaks) {
            st.z -= st.speed;
            if (st.z <= 0.05) st.z += 0.95;
            const r1 = (1 - st.z) * W * 0.72;
            const r2 = Math.max(8, r1 - st.len * W * 0.55);
            ctx.save();
            ctx.globalAlpha = tunAlpha * Math.min(1, (1 - st.z) * 1.5);
            ctx.strokeStyle = st.col;
            ctx.lineWidth = st.w * (1.4 - st.z * 0.6) * scale;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(vpX + Math.cos(st.angle) * r2, vpY + Math.sin(st.angle) * r2);
            ctx.lineTo(vpX + Math.cos(st.angle) * r1, vpY + Math.sin(st.angle) * r1);
            ctx.stroke();
            ctx.restore();
          }

          // 16 Tumbling Golden Arcane Spellbook Pages
          for (const pg of zoePages) {
            pg.z -= pg.speed;
            pg.rot += pg.vrot;
            if (pg.z <= 0.08) pg.z += 0.92;
            const dist = (1 - pg.z) * W * 0.58 + 70 * scale;
            const px = vpX + Math.cos(pg.angle) * dist;
            const py = vpY + Math.sin(pg.angle) * dist * 0.68;
            const ps = pg.size * (0.45 + (1 - pg.z) * 1.15) * scale;
            ctx.save();
            ctx.globalAlpha = tunAlpha * Math.sin(pg.z * Math.PI) * 0.85;
            ctx.translate(px, py);
            ctx.rotate(pg.rot);
            ctx.fillStyle = pg.gold ? '#fef3c7' : '#e0f2fe';
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 2;
            ctx.fillRect(-ps * 0.55, -ps * 0.75, ps * 1.1, ps * 1.5);
            ctx.strokeRect(-ps * 0.55, -ps * 0.75, ps * 1.1, ps * 1.5);
            ctx.restore();
          }

          // Zoe surfing exuberantly down the Wormhole Tunnel
          const tunImg = (zoeWhFrames[1] && zoeWhFrames[1].complete && zoeWhFrames[1].naturalWidth > 0) ? zoeWhFrames[1] : zoeUltPoseImg;
          if (tunImg && tunImg.complete && tunImg.naturalWidth > 0) {
            const surfP = (elapsed - 640) / 900;
            const zx = cx + Math.sin(surfP * Math.PI * 1.4) * 145 * scale;
            const zy = cy + Math.cos(surfP * Math.PI * 1.8) * 58 * scale;
            zoeTail.push({ x: zx - 45 * scale, y: zy + 20 * scale });
            if (zoeTail.length > 18) zoeTail.shift();
            for (let i = 1; i < zoeTail.length; i++) {
              const frac = i / zoeTail.length;
              ctx.save();
              ctx.globalAlpha = frac * 0.88 * tunAlpha;
              ctx.strokeStyle = i % 2 === 0 ? '#facc15' : '#c084fc';
              ctx.lineWidth = (8 + frac * 34) * scale;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(zoeTail[i - 1].x, zoeTail[i - 1].y);
              ctx.lineTo(zoeTail[i].x, zoeTail[i].y);
              ctx.stroke();
              ctx.restore();
            }
            const dh = (560 + Math.sin(surfP * Math.PI) * 120) * scale;
            const dw = dh * (tunImg.naturalWidth / tunImg.naturalHeight);
            ctx.save();
            ctx.globalAlpha = tunAlpha;
            ctx.translate(zx, zy);
            ctx.rotate(Math.sin(surfP * Math.PI * 2) * 0.16);
            ctx.shadowColor = '#facc15';
            ctx.shadowBlur = 32;
            ctx.drawImage(tunImg, -dw * 0.5, -dh * 0.5, dw, dh);
            ctx.restore();
          }
          ctx.restore();
        }

        // ACT III & IV: Exit Wormhole Burst + Acrobatic Emerge + Cheeky Wink Hero Pose (1460..2850ms)
        const exitX = W * 0.36;
        const exitY = H * 0.49;
        if (elapsed >= 1460) {
          const exitOpen = elapsed < 2260
            ? Math.max(0, Math.min(1, (elapsed - 1460) / 260))
            : Math.max(0, 1 - (elapsed - 2260) / 520);
          drawWormholePortal(exitX, exitY, 310 * scale, -elapsed * 0.0055, exitOpen, sceneAlpha, false);
          drawWormholePortal(exitX, exitY, 310 * scale, -elapsed * 0.0055, exitOpen, sceneAlpha, true);

          // Shockwave ring bursting out of Exit Wormhole
          if (elapsed >= 1480 && elapsed < 1940) {
            const swP = (elapsed - 1480) / 460;
            ctx.save();
            ctx.globalAlpha = (1 - swP) * 0.85 * sceneAlpha;
            ctx.strokeStyle = '#facc15';
            ctx.shadowColor = '#8b5cf6';
            ctx.shadowBlur = 24;
            ctx.lineWidth = (12 - swP * 9) * scale;
            ctx.beginPath();
            ctx.arc(exitX, exitY, (120 + swP * 680) * scale, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Orbiting Sleepy Trouble Bubble (E)
          const bOut = Math.min(1, (elapsed - 1500) / 440);
          const bubX = exitX + 430 * scale * bOut + Math.cos(elapsed * 0.005) * 24;
          const bubY = exitY - 210 * scale * bOut + Math.sin(elapsed * 0.006) * 20;
          ctx.save();
          ctx.globalAlpha = sceneAlpha * 0.92;
          const bG = ctx.createRadialGradient(bubX - 8, bubY - 8, 4, bubX, bubY, 44 * scale);
          bG.addColorStop(0, '#e0f2fe');
          bG.addColorStop(0.52, '#8b5cf6');
          bG.addColorStop(1, 'rgba(139, 92, 246, 0)');
          ctx.fillStyle = bG;
          ctx.beginPath();
          ctx.arc(bubX, bubY, 44 * scale, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(bubX, bubY, 34 * scale, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          // Acrobatic Emerge (1480..2080ms) crossfading into cheeky Wink landing (1920..2850ms)
          const emergeP = 1 - Math.pow(1 - Math.max(0, Math.min(1, (elapsed - 1480) / 420)), 3);
          const landX = exitX + emergeP * (W * 0.21) - outroP * 110 * scale;
          const landY = exitY - Math.sin(emergeP * Math.PI) * 70 * scale + Math.sin(elapsed * 0.007) * 14 * scale;
          const winkMix = Math.max(0, Math.min(1, (elapsed - 1900) / 180));

          const emImg = (zoeWhFrames[2] && zoeWhFrames[2].complete && zoeWhFrames[2].naturalWidth > 0) ? zoeWhFrames[2] : zoeUltPoseImg;
          const wkImg = (zoeWhFrames[3] && zoeWhFrames[3].complete && zoeWhFrames[3].naturalWidth > 0) ? zoeWhFrames[3] : zoeUltPoseImg;

          if (emImg && emImg.complete && emImg.naturalWidth > 0 && winkMix < 0.99) {
            const dh = 740 * scale * (0.36 + 0.64 * emergeP);
            const dw = dh * (emImg.naturalWidth / emImg.naturalHeight);
            ctx.save();
            ctx.globalAlpha = sceneAlpha * (1 - winkMix);
            ctx.translate(landX, landY);
            ctx.rotate((1 - emergeP) * -0.45);
            ctx.shadowColor = '#facc15';
            ctx.shadowBlur = 28;
            ctx.drawImage(emImg, -dw * 0.5, -dh * 0.5, dw, dh);
            ctx.restore();
          }

          if (wkImg && wkImg.complete && wkImg.naturalWidth > 0 && winkMix > 0.01) {
            const dh = 760 * scale * (0.94 + 0.06 * winkMix - outroP * 0.14);
            const dw = dh * (wkImg.naturalWidth / wkImg.naturalHeight);
            ctx.save();
            ctx.globalAlpha = sceneAlpha * winkMix;
            ctx.translate(landX + 18 * scale, landY);
            ctx.rotate(Math.sin(elapsed * 0.004) * 0.035);
            ctx.shadowColor = '#facc15';
            ctx.shadowBlur = 30;
            ctx.drawImage(wkImg, -dw * 0.5, -dh * 0.5, dw, dh);
            ctx.restore();
          }
        }

        // Twinkling Celestial Stars outside the full-screen tunnel peak
        if (elapsed < 720 || elapsed > 1440) {
          for (const s of zoeStars) {
            if (elapsed < s.delay) continue;
            s.x += s.vx * 0.45;
            s.y += s.vy;
            s.rot += s.vrot;
            if (s.x > W + 40) s.x = -30;
            const tw = 0.6 + 0.4 * Math.sin(elapsed * 0.015 + s.twinkle);
            drawPolarisStar(s.x, s.y, s.size, s.rot, s.col, sceneAlpha * tw * 0.9);
          }
        }

        // Singularity Cut-Point Flash (1220..1580ms, peaks at ~1400ms to cover OBS scene swap seamlessly)
        if (elapsed >= 1220 && elapsed <= 1580) {
          const fp = Math.sin(((elapsed - 1220) / 360) * Math.PI);
          if (fp > 0.01) {
            const fG = ctx.createRadialGradient(cx, cy, 28, cx, cy, W * 0.9);
            fG.addColorStop(0, 'rgba(255, 255, 255, ' + (0.98 * fp).toFixed(3) + ')');
            fG.addColorStop(0.38, 'rgba(250, 204, 21, ' + (0.72 * fp).toFixed(3) + ')');
            fG.addColorStop(0.75, 'rgba(139, 92, 246, ' + (0.46 * fp).toFixed(3) + ')');
            fG.addColorStop(1, 'rgba(30, 27, 75, 0)');
            ctx.fillStyle = fG;
            ctx.fillRect(0, 0, W, H);
          }
        }

        animId = requestAnimationFrame(drawArcanistZoeUlt);
      }

      let kaynStart = 0;
      let kaynSparks = [];
      let kaynEq = [];
      function spawnHeartsteelKaynUlt() {
        kaynStart = performance.now();
        const W = canvas.width;
        const H = canvas.height;
        const cols = ['#00f0ff', '#ff1e56', '#facc15', '#ffffff'];
        kaynEq = Array.from({ length: 30 }, (_, i) => ({ phase: i * 0.5, speed: 0.018 + (i % 4) * 0.004 }));
        kaynSparks = Array.from({ length: 100 }, (_, i) => {
          const a = (i / 100) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
          const sp = 10 + Math.random() * 24;
          return {
            x: W * 0.5,
            y: H * 0.5,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            size: 5 + Math.random() * 14,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 0.22,
            col: cols[i % cols.length],
            delay: 780 + Math.random() * 240
          };
        });
      }

      function drawScytheSlashArc(cx, cy, angle, progress, col, glowCol, thickness, alpha) {
        if (alpha <= 0.01 || progress <= 0.01) return;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        const span = 1850 * Math.min(1, progress);
        const startX = -925;
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = glowCol;
        ctx.shadowBlur = 32;
        ctx.beginPath();
        ctx.moveTo(startX, 0);
        ctx.quadraticCurveTo(startX + span * 0.5, -thickness, startX + span, 0);
        ctx.quadraticCurveTo(startX + span * 0.5, thickness * 0.45, startX, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 6;
        ctx.stroke();
        ctx.restore();
      }

      function drawHeartsteelKaynUlt() {
        const elapsed = performance.now() - kaynStart;
        const W = canvas.width;
        const H = canvas.height;
        const cx = W * 0.5;
        const cy = H * 0.5;
        ctx.clearRect(0, 0, W, H);

        // 2400ms HEARTSTEEL Kayn Dual Shadow × Rhaast Scythe X-Slash (OBS cut 980..1360ms):
        // 0..360ms     : Obsidian concert arena sweeps in + Kayn lunges forward with scythe
        // 360..820ms   : Sweeping Cyan/Crimson laser beams + pounding Bass EQ build
        // 820..1680ms  : X-SLASH! Electric Cyan slash (820ms) + Rhaast Crimson slash (960ms) + heavy shake + sparks
        // 1680..2380ms : Smooth fade to 100% transparent
        const introP = Math.max(0, Math.min(1, elapsed / 320));
        const slash1P = elapsed >= 800 ? Math.max(0, Math.min(1, (elapsed - 800) / 360)) : 0;
        const slash2P = elapsed >= 940 ? Math.max(0, Math.min(1, (elapsed - 940) / 360)) : 0;
        const outroP = elapsed > 1680 ? Math.max(0, Math.min(1, (elapsed - 1680) / 680)) : 0;
        const sceneAlpha = elapsed < 240 ? introP : (1 - outroP);

        let shakeX = 0;
        let shakeY = 0;
        if (elapsed >= 820 && elapsed < 1560) {
          const sDec = Math.max(0, 1 - (elapsed - 820) / 740);
          shakeX = Math.sin(elapsed * 0.24) * 18 * sDec;
          shakeY = Math.cos(elapsed * 0.31) * 14 * sDec;
        }

        ctx.save();
        ctx.translate(shakeX, shakeY);

        // 1. Concert Obsidian Stage + Split Cyan (Left) / Crimson (Right) Spotlights + Bass EQ
        if (sceneAlpha > 0.005) {
          ctx.save();
          ctx.globalAlpha = sceneAlpha;
          const bgG = ctx.createLinearGradient(0, 0, W, H);
          bgG.addColorStop(0, '#041222');
          bgG.addColorStop(0.5, '#090b16');
          bgG.addColorStop(1, '#220612');
          ctx.fillStyle = bgG;
          ctx.fillRect(-30, -30, W + 60, H + 60);

          // Split laser cones
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          for (let i = 0; i < 6; i++) {
            const isCyan = i < 3;
            const originX = isCyan ? W * (0.1 + i * 0.1) : W * (0.65 + (i - 3) * 0.12);
            const col = isCyan ? 'rgba(0, 240, 255, ' : 'rgba(255, 30, 86, ';
            const sway = Math.sin(elapsed * 0.004 + i) * 140;
            const lG = ctx.createLinearGradient(originX, 0, cx + sway, H);
            lG.addColorStop(0, col + '0.38)');
            lG.addColorStop(1, col + '0)');
            ctx.fillStyle = lG;
            ctx.beginPath();
            ctx.moveTo(originX - 24, 0); ctx.lineTo(originX + 24, 0);
            ctx.lineTo(cx + sway + 190, H); ctx.lineTo(cx + sway - 140, H);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();

          // Pounding Bottom 30-Band Bass EQ
          const bw = W / kaynEq.length;
          for (let i = 0; i < kaynEq.length; i++) {
            const bar = kaynEq[i];
            const hRatio = 0.25 + 0.75 * Math.abs(Math.sin(elapsed * bar.speed + bar.phase));
            const bh = (36 + (slash1P > 0 ? 110 : 40)) * hRatio * sceneAlpha;
            const g = ctx.createLinearGradient(0, H - bh, 0, H);
            g.addColorStop(0, i % 2 === 0 ? '#00f0ff' : '#ff1e56');
            g.addColorStop(1, '#facc15');
            ctx.fillStyle = g;
            ctx.fillRect(i * bw + 4, H - bh, bw - 8, bh);
          }
          ctx.restore();
        }

        // 2. Kayn AAA Sprite Lunge + Chromatic Cyan/Crimson Ghost Afterimages
        const lungeP = 1 - Math.pow(1 - Math.min(1, elapsed / 380), 3);
        const scale = Math.min(W / 1920, H / 1080);
        const kaynX = cx + (1 - lungeP) * 280 - outroP * 180;
        const kaynY = cy + 24 * scale;
        if (kaynUltPoseImg.complete && kaynUltPoseImg.naturalWidth > 0 && sceneAlpha > 0.01) {
          const dh = 840 * scale * (0.72 + lungeP * 0.34);
          const dw = dh * (kaynUltPoseImg.naturalWidth / kaynUltPoseImg.naturalHeight);
          // Chromatic dual afterimages on lunge / slash
          const ghostOff = (1 - lungeP) * 90 + (slash1P > 0 ? Math.sin(elapsed * 0.05) * 26 : 8);
          for (const [gx, col] of [[-ghostOff, '#00f0ff'], [ghostOff, '#ff1e56']]) {
            ctx.save();
            ctx.globalAlpha = sceneAlpha * 0.32;
            ctx.translate(kaynX + gx, kaynY);
            ctx.shadowColor = col;
            ctx.shadowBlur = 24;
            ctx.drawImage(kaynUltPoseImg, -dw * 0.5, -dh * 0.52, dw, dh);
            ctx.restore();
          }
          ctx.save();
          ctx.globalAlpha = sceneAlpha;
          ctx.translate(kaynX, kaynY);
          ctx.shadowColor = elapsed > 940 ? '#ff1e56' : '#00f0ff';
          ctx.shadowBlur = 28 + slash1P * 26;
          ctx.drawImage(kaynUltPoseImg, -dw * 0.5, -dh * 0.52, dw, dh);
          ctx.restore();
        }

        // 3. Dual Diagonal Scythe X-Slashes (Cyan + Crimson)
        const slashEnv = elapsed < 1580 ? 1 : Math.max(0, 1 - (elapsed - 1580) / 540);
        drawScytheSlashArc(cx, cy, -0.46, slash1P, '#00f0ff', '#00f0ff', 76 * scale, slashEnv);
        drawScytheSlashArc(cx, cy, 0.46, slash2P, '#ff1e56', '#ff1e56', 84 * scale, slashEnv);

        // 4. Erupting Concert Sparks & Metallic Shards
        for (const sp of kaynSparks) {
          if (elapsed < sp.delay) continue;
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.rot += sp.vrot;
          drawPolarisStar(sp.x, sp.y, sp.size, sp.rot, sp.col, sceneAlpha * 0.92);
        }

        // 5. Dual-Neon X-Flash Cut-Point (980..1360ms)
        if (elapsed >= 980 && elapsed <= 1360) {
          const fp = Math.sin(((elapsed - 980) / 380) * Math.PI);
          if (fp > 0.01) {
            const fG = ctx.createRadialGradient(cx, cy, 24, cx, cy, W * 0.84);
            fG.addColorStop(0, 'rgba(255, 255, 255, ' + (0.94 * fp).toFixed(3) + ')');
            fG.addColorStop(0.38, 'rgba(0, 240, 255, ' + (0.58 * fp).toFixed(3) + ')');
            fG.addColorStop(0.72, 'rgba(255, 30, 86, ' + (0.45 * fp).toFixed(3) + ')');
            fG.addColorStop(1, 'rgba(9, 11, 22, 0)');
            ctx.fillStyle = fG;
            ctx.fillRect(-30, -30, W + 60, H + 60);
          }
        }

        ctx.restore();
        animId = requestAnimationFrame(drawHeartsteelKaynUlt);
      }

      function resetCustomMedia(isInit) {
        if (customVideo) {
          customVideo.pause();
          customVideo.removeAttribute('src');
          customVideo.load();
          customVideo.style.display = 'none';
        }
        if (customImg) {
          customImg.removeAttribute('src');
          customImg.style.display = 'none';
        }
        if (customFrame) {
          customFrame.src = 'about:blank';
          customFrame.style.display = 'none';
        }
        if (!isInit) notifyTransitionDone();
      }

      function playTransition(opts) {
        if (timer) clearTimeout(timer);
        if (animId) cancelAnimationFrame(animId);
        stage.classList.remove('playing');
        stage.classList.remove('canvas-only');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        resetCustomMedia(true);

        if (opts && opts.mode === 'custom-file' && opts.mediaUrl) {
          const url = opts.mediaUrl + (opts.mediaUrl.includes('?') ? '&' : '?') + 't=' + Date.now();
          const kind = opts.fileKind || 'video';
          const fallbackMs = Math.max(800, Number(opts.durationMs) || 3500);
          if (kind === 'video' && customVideo) {
            customVideo.src = url;
            customVideo.currentTime = 0;
            customVideo.style.display = 'block';
            customVideo.onended = () => resetCustomMedia();
            customVideo.onerror = () => resetCustomMedia();
            customVideo.play().catch(() => {
              customVideo.muted = true;
              customVideo.play().catch(() => {});
            });
            timer = setTimeout(resetCustomMedia, Math.max(fallbackMs, 12000));
            return;
          }
          if (kind === 'image' && customImg) {
            customImg.src = url;
            customImg.style.display = 'block';
            timer = setTimeout(resetCustomMedia, fallbackMs);
            return;
          }
          if (kind === 'html' && customFrame) {
            customFrame.src = url;
            customFrame.style.display = 'block';
            timer = setTimeout(resetCustomMedia, fallbackMs);
            return;
          }
        }

        void stage.offsetWidth;
        stage.classList.add('playing');
        if (activeEffect === 'crime-city') {
          spawnThrownCards();
          drawThrownCards();
        } else if (activeEffect === 'prestige-rose') {
          spawnDeathLotus();
          drawDeathLotus();
        } else if (activeEffect === 'dj-sona') {
          if (customVideo) {
            customVideo.src = '/api/theme-asset/dj-sona-transition.mp4?t=' + Date.now();
            customVideo.muted = true;
            customVideo.load();
            customVideo.currentTime = 0;
            customVideo.style.display = 'block';
            customVideo.onended = () => resetCustomMedia();
            customVideo.onerror = () => {
              resetCustomMedia();
              spawnDjCrescendo();
              drawDjCrescendo();
            };
            customVideo.play().catch(() => {});
            timer = setTimeout(() => {
              stage.classList.remove('playing');
              resetCustomMedia();
            }, 2250);
            return;
          }
          spawnDjCrescendo();
          drawDjCrescendo();
        } else if (activeEffect === 'arcane-fractured') {
          if (customVideo) {
            customVideo.src = '/api/theme-asset/jinx-arcane-fractured-transition.mp4?t=' + Date.now();
            customVideo.muted = true;
            customVideo.load();
            customVideo.currentTime = 0;
            customVideo.style.display = 'block';
            customVideo.onended = () => resetCustomMedia();
            customVideo.onerror = () => {
              resetCustomMedia();
              spawnFracturedShatter();
              drawFracturedShatter();
            };
            customVideo.play().catch(() => {});
            timer = setTimeout(() => {
              stage.classList.remove('playing');
              resetCustomMedia();
            }, 2400);
            return;
          }
          spawnFracturedShatter();
          drawFracturedShatter();
        } else if (activeEffect === 'eve-firestarter') {
          if (customVideo) {
            customVideo.src = '/api/theme-asset/evelynn-firestarter-transition.mp4?t=' + Date.now();
            customVideo.muted = true;
            customVideo.load();
            customVideo.currentTime = 0;
            customVideo.style.display = 'block';
            customVideo.onended = () => resetCustomMedia();
            customVideo.onerror = () => {
              resetCustomMedia();
              spawnEveCoffin();
              drawEveCoffin();
            };
            customVideo.play().catch(() => {});
            timer = setTimeout(() => {
              stage.classList.remove('playing');
              resetCustomMedia();
            }, 2350);
            return;
          }
          spawnEveCoffin();
          drawEveCoffin();
        } else if (activeEffect === 'creator-viktor') {
          if (customVideo) {
            customVideo.src = '/api/theme-asset/viktor-creator-transition.mp4?t=' + Date.now();
            customVideo.muted = true;
            customVideo.load();
            customVideo.currentTime = 0;
            customVideo.style.display = 'block';
            customVideo.onended = () => resetCustomMedia();
            customVideo.onerror = () => {
              resetCustomMedia();
              spawnBubbles();
              drawBubbles();
            };
            customVideo.play().catch(() => {});
            timer = setTimeout(() => {
              stage.classList.remove('playing');
              resetCustomMedia();
            }, 2250);
            return;
          }
          spawnBubbles();
          drawBubbles();
        } else if (activeEffect === 'withered-rose-zeri') {
          if (customVideo) {
            customVideo.src = '/api/theme-asset/zeri-withered-rose-transition.mp4?t=' + Date.now();
            customVideo.muted = true;
            customVideo.load();
            customVideo.currentTime = 0;
            customVideo.style.display = 'block';
            customVideo.onended = () => resetCustomMedia();
            customVideo.onerror = () => {
              resetCustomMedia();
              spawnBubbles();
              drawBubbles();
            };
            customVideo.play().catch(() => {});
            timer = setTimeout(() => {
              stage.classList.remove('playing');
              resetCustomMedia();
            }, 2400);
            return;
          }
          spawnBubbles();
          drawBubbles();
        } else if (activeEffect === 'forecast-janna') {
          if (customVideo) {
            customVideo.src = '/api/theme-asset/janna-forecast-transition.mp4?t=' + Date.now();
            customVideo.muted = true;
            customVideo.load();
            customVideo.currentTime = 0;
            customVideo.style.display = 'block';
            customVideo.onended = () => resetCustomMedia();
            customVideo.onerror = () => {
              resetCustomMedia();
              spawnBubbles();
              drawBubbles();
            };
            customVideo.play().catch(() => {});
            timer = setTimeout(() => {
              stage.classList.remove('playing');
              resetCustomMedia();
            }, 2400);
            return;
          }
          spawnBubbles();
          drawBubbles();
        } else if (activeEffect === 'arcade-hecarim') {
          if (customVideo) {
            customVideo.src = '/api/theme-asset/hecarim-arcade-transition.mp4?t=' + Date.now();
            customVideo.muted = true;
            customVideo.load();
            customVideo.currentTime = 0;
            customVideo.style.display = 'block';
            customVideo.onended = () => resetCustomMedia();
            customVideo.onerror = () => {
              resetCustomMedia();
              spawnBubbles();
              drawBubbles();
            };
            customVideo.play().catch(() => {});
            timer = setTimeout(() => {
              stage.classList.remove('playing');
              resetCustomMedia();
            }, 2400);
            return;
          }
          spawnBubbles();
          drawBubbles();
        } else if (activeEffect === 'space-groove-gwen') {
          if (customVideo) {
            customVideo.src = '/api/theme-asset/gwen-space-groove-transition.mp4?t=' + Date.now();
            customVideo.muted = true;
            customVideo.load();
            customVideo.currentTime = 0;
            customVideo.style.display = 'block';
            customVideo.onended = () => resetCustomMedia();
            customVideo.onerror = () => {
              resetCustomMedia();
              spawnBubbles();
              drawBubbles();
            };
            customVideo.play().catch(() => {});
            timer = setTimeout(() => {
              stage.classList.remove('playing');
              resetCustomMedia();
            }, 2400);
            return;
          }
          spawnBubbles();
          drawBubbles();
        } else if (activeEffect === 'true-damage-ekko') {
          if (customVideo) {
            customVideo.src = '/api/theme-asset/ekko-true-damage-transition.mp4?t=' + Date.now();
            customVideo.muted = true;
            customVideo.load();
            customVideo.currentTime = 0;
            customVideo.style.display = 'block';
            customVideo.onended = () => resetCustomMedia();
            customVideo.onerror = () => {
              resetCustomMedia();
              spawnBubbles();
              drawBubbles();
            };
            customVideo.play().catch(() => {});
            timer = setTimeout(() => {
              stage.classList.remove('playing');
              resetCustomMedia();
            }, 2400);
            return;
          }
          spawnBubbles();
          drawBubbles();
        } else if (activeEffect === 'bewitching-mf') {
          if (customVideo) {
            customVideo.src = '/api/theme-asset/missfortune-bewitching-transition.mp4?t=' + Date.now();
            customVideo.muted = true;
            customVideo.load();
            customVideo.currentTime = 0;
            customVideo.style.display = 'block';
            customVideo.onended = () => resetCustomMedia();
            customVideo.onerror = () => {
              resetCustomMedia();
              spawnBubbles();
              drawBubbles();
            };
            customVideo.play().catch(() => {});
            timer = setTimeout(() => {
              stage.classList.remove('playing');
              resetCustomMedia();
            }, 2400);
            return;
          }
          spawnBubbles();
          drawBubbles();
        } else if (activeEffect === 'arcana-duo') {
          if (customVideo) {
            customVideo.src = '/api/theme-asset/xayah-rakan-arcana-transition.mp4?t=' + Date.now();
            customVideo.muted = true;
            customVideo.load();
            customVideo.currentTime = 0;
            customVideo.style.display = 'block';
            customVideo.onended = () => resetCustomMedia();
            customVideo.onerror = () => {
              resetCustomMedia();
              spawnBubbles();
              drawBubbles();
            };
            customVideo.play().catch(() => {});
            timer = setTimeout(() => {
              stage.classList.remove('playing');
              resetCustomMedia();
            }, 2400);
            return;
          }
          spawnBubbles();
          drawBubbles();
        } else if (activeEffect === 'kda-all-out') {
          stage.classList.add('canvas-only');
          spawnKdaSeraphineEncore();
          drawKdaSeraphineEncore();
          timer = setTimeout(() => {
            stage.classList.remove('playing');
            stage.classList.remove('canvas-only');
            if (animId) cancelAnimationFrame(animId);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            notifyTransitionDone();
          }, 2450);
          return;
        } else if (activeEffect === 'arcanist-zoe') {
          stage.classList.add('canvas-only');
          spawnArcanistZoeUlt();
          drawArcanistZoeUlt();
          timer = setTimeout(() => {
            stage.classList.remove('playing');
            stage.classList.remove('canvas-only');
            if (animId) cancelAnimationFrame(animId);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            notifyTransitionDone();
          }, 2850);
          return;
        } else if (activeEffect === 'heartsteel-kayn') {
          stage.classList.add('canvas-only');
          spawnHeartsteelKaynUlt();
          drawHeartsteelKaynUlt();
          timer = setTimeout(() => {
            stage.classList.remove('playing');
            stage.classList.remove('canvas-only');
            if (animId) cancelAnimationFrame(animId);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            notifyTransitionDone();
          }, 2400);
          return;
        } else if (activeEffect === 'winterblessed-senna') {
          stage.classList.add('canvas-only');
          spawnWinterblessedUlt();
          drawWinterblessedUlt();
          timer = setTimeout(() => {
            stage.classList.remove('playing');
            stage.classList.remove('canvas-only');
            if (animId) cancelAnimationFrame(animId);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            notifyTransitionDone();
          }, 3400);
          return;
        } else if (activeEffect === 'pandemonium-kindred') {
          stage.classList.add('canvas-only');
          spawnPandemoniumKindred();
          drawPandemoniumKindred();
          timer = setTimeout(() => {
            stage.classList.remove('playing');
            stage.classList.remove('canvas-only');
            if (animId) cancelAnimationFrame(animId);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            notifyTransitionDone();
          }, 2150);
          return;
        } else if (activeEffect === 'pool-party-gangplank') {
          stage.classList.add('canvas-only');
          spawnPoolPartyGp();
          drawPoolPartyGp();
          timer = setTimeout(() => {
            stage.classList.remove('playing');
            stage.classList.remove('canvas-only');
            if (animId) cancelAnimationFrame(animId);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            notifyTransitionDone();
          }, 2050);
          return;
        } else if (activeEffect === 'coven-mel') {
          stage.classList.add('canvas-only');
          spawnCovenMel();
          drawCovenMel();
          timer = setTimeout(() => {
            stage.classList.remove('playing');
            stage.classList.remove('canvas-only');
            if (animId) cancelAnimationFrame(animId);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            notifyTransitionDone();
          }, 2150);
          return;
        } else if (activeEffect === 'rain-shepherd-milio') {
          if (customVideo) {
            customVideo.src = '/api/theme-asset/milio-rain-shepherd-transition.mp4?t=' + Date.now();
            customVideo.muted = true;
            customVideo.load();
            customVideo.currentTime = 0;
            customVideo.style.display = 'block';
            customVideo.onended = () => resetCustomMedia();
            customVideo.onerror = () => {
              resetCustomMedia();
              spawnBubbles();
              drawBubbles();
            };
            customVideo.play().catch(() => {});
            timer = setTimeout(() => {
              stage.classList.remove('playing');
              resetCustomMedia();
            }, 2400);
            return;
          }
          spawnBubbles();
          drawBubbles();
        } else if (activeEffect === 'inkshadow') {
          if (customVideo) {
            customVideo.src = '/api/theme-asset/masteryi-inkshadow-transition.mp4?t=' + Date.now();
            customVideo.muted = true;
            customVideo.load();
            customVideo.currentTime = 0;
            customVideo.style.display = 'block';
            customVideo.onended = () => resetCustomMedia();
            customVideo.onerror = () => {
              resetCustomMedia();
              spawnBubbles();
              drawBubbles();
            };
            customVideo.play().catch(() => {});
            timer = setTimeout(() => {
              stage.classList.remove('playing');
              resetCustomMedia();
            }, 2400);
            return;
          }
          spawnBubbles();
          drawBubbles();
        } else if (activeEffect === 'final-boss') {
          if (customVideo) {
            customVideo.src = '/api/theme-asset/veigar-final-boss-transition.mp4?t=' + Date.now();
            customVideo.muted = true;
            customVideo.load();
            customVideo.currentTime = 0;
            customVideo.style.display = 'block';
            customVideo.onended = () => resetCustomMedia();
            customVideo.onerror = () => {
              resetCustomMedia();
              spawnBubbles();
              drawBubbles();
            };
            customVideo.play().catch(() => {});
            timer = setTimeout(() => {
              stage.classList.remove('playing');
              resetCustomMedia();
            }, 2250);
            return;
          }
          spawnBubbles();
          drawBubbles();
        } else if (activeEffect === 'revenant-reign') {
          if (customVideo) {
            customVideo.src = '/api/theme-asset/viego-revenant-reign-transition.mp4?t=' + Date.now();
            customVideo.muted = true;
            customVideo.load();
            customVideo.currentTime = 0;
            customVideo.style.display = 'block';
            customVideo.onended = () => resetCustomMedia();
            customVideo.onerror = () => {
              resetCustomMedia();
              spawnBubbles();
              drawBubbles();
            };
            customVideo.play().catch(() => {});
            timer = setTimeout(() => {
              stage.classList.remove('playing');
              resetCustomMedia();
            }, 2200);
            return;
          }
          spawnBubbles();
          drawBubbles();
        } else if (activeEffect === 'unbound-thresh') {
          if (customVideo) {
            customVideo.src = '/api/theme-asset/thresh-unbound-transition.mp4?t=' + Date.now();
            customVideo.muted = true;
            customVideo.load();
            customVideo.currentTime = 0;
            customVideo.style.display = 'block';
            customVideo.onended = () => resetCustomMedia();
            customVideo.onerror = () => {
              resetCustomMedia();
              spawnBubbles();
              drawBubbles();
            };
            customVideo.play().catch(() => {});
            timer = setTimeout(() => {
              stage.classList.remove('playing');
              resetCustomMedia();
            }, 2350);
            return;
          }
          spawnBubbles();
          drawBubbles();
        } else if (activeEffect === 'ahri-firestarter') {
          if (customVideo) {
            customVideo.src = '/api/theme-asset/ahri-firestarter-transition.mp4?t=' + Date.now();
            customVideo.muted = true;
            customVideo.load();
            customVideo.currentTime = 0;
            customVideo.style.display = 'block';
            customVideo.onended = () => resetCustomMedia();
            customVideo.onerror = () => {
              resetCustomMedia();
              spawnBubbles();
              drawBubbles();
            };
            customVideo.play().catch(() => {});
            timer = setTimeout(() => {
              stage.classList.remove('playing');
              resetCustomMedia();
            }, 2350);
            return;
          }
          spawnBubbles();
          drawBubbles();
        } else if (activeEffect === 'kda-firestarter') {
          if (customVideo) {
            customVideo.src = '/api/theme-asset/akali-firestarter-transition.mp4?t=' + Date.now();
            customVideo.muted = true;
            customVideo.load();
            customVideo.currentTime = 0;
            customVideo.style.display = 'block';
            customVideo.onended = () => resetCustomMedia();
            customVideo.onerror = () => {
              resetCustomMedia();
              spawnAkaliSkate();
              drawAkaliSkate();
            };
            customVideo.play().catch(() => {});
            timer = setTimeout(() => {
              stage.classList.remove('playing');
              resetCustomMedia();
            }, 2350);
            return;
          }
          spawnAkaliSkate();
          drawAkaliSkate();
        } else {
          spawnBubbles();
          drawBubbles();
        }
        timer = setTimeout(() => {
          stage.classList.remove('playing');
          if (animId) cancelAnimationFrame(animId);
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          notifyTransitionDone();
        }, 1820);
      }

      let activeWs = null;
      function notifyTransitionDone() {
        try {
          if (activeWs && activeWs.readyState === 1) {
            activeWs.send(JSON.stringify({ type: 'scene-transition-done' }));
          }
        } catch (e) {}
      }

      fetch('/api/champion-theme', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => applyTheme(d && d.pack ? d.pack : null))
        .catch(() => {});

      function connectWs() {
        try {
          const ws = new WebSocket('ws://' + location.host);
          activeWs = ws;
          ws.onmessage = (ev) => {
            try {
              const p = JSON.parse(ev.data);
              if (p.type === 'champion-theme') applyTheme(p.data);
              if (p.type === 'scene-transition' || p.type === 'singed-transition') playTransition(p.data || null);
            } catch (e) {}
          };
          ws.onclose = () => {
            if (activeWs === ws) activeWs = null;
            setTimeout(connectWs, 2500);
          };
        } catch (e) {}
      }
      connectWs();

      const params = new URLSearchParams(location.search);
      if (params.get('autoplay') === '1' || params.get('play') === '1') {
        setTimeout(playTransition, 80);
      }
      window.addEventListener('click', playTransition);
    })();
  </script>
</body>
</html>`;

const OBS_LOL_MAP_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <title>OmniGrid Studio — LoL Map Streamer-Modus</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100vw; height: 100vh; background: transparent; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #f0e6d2; overflow: hidden; }
    .map-cover {
      position: relative;
      width: 100%;
      height: 100%;
      background: linear-gradient(155deg, rgba(9, 20, 40, 0.98) 0%, rgba(1, 10, 19, 0.99) 100%);
      border: 2.5px solid #c8aa6e;
      box-shadow: inset 0 0 0 1px rgba(200,170,110,0.35), inset 0 0 28px rgba(10,200,185,0.22);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 16px;
      transition: opacity 0.25s ease;
    }
    .map-cover.hidden { opacity: 0; pointer-events: none; }
    .map-cover::before, .map-cover::after { content: ""; position: absolute; width: 14px; height: 14px; border: 2.5px solid #0ac8b9; pointer-events: none; z-index: 2; }
    .map-cover::before { top: 4px; left: 4px; border-right: none; border-bottom: none; }
    .map-cover::after { bottom: 4px; right: 4px; border-left: none; border-top: none; }
    .map-splash { position: absolute; inset: 0; background-size: cover; background-position: center 20%; opacity: 0.34; filter: saturate(1.15) blur(1px); z-index: 0; }
    .map-splash::after { content: ""; position: absolute; inset: 0; background: radial-gradient(circle, rgba(9,20,40,0.45) 0%, rgba(1,10,19,0.92) 100%); }
    .map-inner { position: relative; z-index: 1; display: flex; flex-direction: column; align-items: center; gap: 8px; }
    .map-icon { width: 64px; height: 64px; border-radius: 6px; border: 2px solid #c8aa6e; box-shadow: 0 0 18px rgba(10,200,185,0.45); object-fit: cover; object-position: center 15%; background: #091428; }
    .map-badge { font-size: 10px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: #0ac8b9; background: rgba(10,200,185,0.14); border: 1px solid rgba(10,200,185,0.5); padding: 3px 10px; border-radius: 3px; }
    .map-title { font-family: Georgia, "Times New Roman", serif; font-size: 16px; font-weight: 800; color: #f0e6d2; letter-spacing: 0.04em; text-shadow: 0 2px 8px rgba(0,0,0,0.9); }
    .map-sub { font-size: 11.5px; color: #c8aa6e; font-weight: 600; max-width: 90%; line-height: 1.35; }
  </style>
</head>
<body>
  <div class="map-cover hidden" id="mapCover">
    <div class="map-splash" id="mapSplash"></div>
    <div class="map-inner">
      <img class="map-icon" id="mapIcon" alt="" style="display:none;" />
      <div class="map-badge">🛡️ Streamer-Modus</div>
      <div class="map-title" id="mapTitle">MINIMAP VERDECKT</div>
      <div class="map-sub" id="mapSub">Minimap verdeckt • Kein Ghosting</div>
    </div>
  </div>
  <script>
    const coverEl = document.getElementById('mapCover');
    const splashEl = document.getElementById('mapSplash');
    const iconEl = document.getElementById('mapIcon');
    const titleEl = document.getElementById('mapTitle');
    const subEl = document.getElementById('mapSub');

    function renderMapCover(data) {
      if (!data) return;
      const show = Boolean(data.mapCoverEnabled) && data.overlayEnabled !== false;
      coverEl.classList.toggle('hidden', !show);
      subEl.textContent = data.mapCoverText || 'Minimap verdeckt • Kein Ghosting';
      const iconUrl = data.skinIconUrl || data.championIconUrl;
      if (iconUrl) {
        iconEl.style.display = 'block';
        iconEl.src = iconUrl;
      } else {
        iconEl.style.display = 'none';
      }
      splashEl.style.backgroundImage = data.skinSplashUrl ? 'url("' + data.skinSplashUrl + '")' : 'none';
      titleEl.textContent = data.champion ? data.champion.toUpperCase() : 'MINIMAP VERDECKT';
    }

    function fetchLatest() {
      fetch('/api/game-stats')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (d && d.addonId) renderMapCover(d); })
        .catch(() => {});
    }

    function connectWs() {
      const ws = new WebSocket('ws://' + location.host);
      ws.onmessage = (ev) => {
        try {
          const p = JSON.parse(ev.data);
          if (p.type === 'game-stats') renderMapCover(p.data);
        } catch (e) {}
      };
      ws.onclose = () => setTimeout(connectWs, 2000);
    }
    fetchLatest();
    connectWs();
    setInterval(fetchLatest, 4000);
  </script>
</body>
</html>`;

const OBS_LOL_ABILITY_BAR_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <title>OmniGrid Studio — LoL Ability-Bar Rahmen</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 100vw;
      height: 100vh;
      background: transparent;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      overflow: hidden;
      user-select: none;
    }
    .ab-stage {
      position: relative;
      width: 100vw;
      height: 100vh;
      --ab-p: var(--ct-primary, #c8aa6e);
      --ab-s: var(--ct-secondary, #0ac8b9);
      --ab-t: var(--ct-tertiary, #38bdf8);
      --ab-bg: var(--ct-bg-start, rgba(9, 20, 40, 0.92));
      --ab-txt: var(--ct-text, #f0e6d2);
    }
    .ab-svg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      overflow: visible;
      filter: drop-shadow(0 0 10px color-mix(in srgb, var(--ab-p) 58%, transparent));
    }
    .ab-energy-dash {
      stroke-dasharray: 28 240;
      animation: abFlow 4.2s linear infinite;
    }
    .ab-ring-spin {
      transform-origin: 84px 96px;
      animation: abSpin 14s linear infinite;
    }
    .ab-crest-pill {
      position: absolute;
      left: 44.3%;
      top: 1.5%;
      transform: translateX(-50%);
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 2px 14px;
      border-radius: 999px;
      background: linear-gradient(135deg, var(--ab-bg), rgba(2, 6, 20, 0.96));
      border: 1.8px solid var(--ab-p);
      box-shadow: 0 0 14px color-mix(in srgb, var(--ab-p) 65%, transparent), inset 0 0 8px color-mix(in srgb, var(--ab-s) 35%, transparent);
      color: var(--ab-txt);
      font-size: clamp(9px, 1.3vw, 12px);
      font-weight: 900;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      white-space: nowrap;
      z-index: 5;
    }
    .ab-crest-icon { font-size: clamp(11px, 1.5vw, 14px); filter: drop-shadow(0 0 6px var(--ab-s)); }
    .ab-fx-layer { display: none; pointer-events: none; }

    /* Unbound Thresh: Chain rails + swaying Soul Lantern */
    body.champ-fx-unbound-thresh .ab-fx-thresh { display: block; }
    .ab-lantern-sway {
      transform-origin: 36px 26px;
      animation: abLanternSway 3.4s ease-in-out infinite;
    }

    /* Twisted Fate Crime City: Card suits + Pick-a-Card glow */
    body.champ-fx-crime-city .ab-fx-tf { display: block; }
    body.champ-fx-crime-city .ab-svg { animation: abTfGlow 3.6s ease-in-out infinite; }

    /* DJ Sona, K/DA ALL OUT Superstar Seraphine & True Damage Ekko: Live EQ bars along top rail */
    body.champ-fx-dj-sona .ab-fx-sona,
    body.champ-fx-kda-all-out .ab-fx-sona,
    body.champ-fx-true-damage-ekko .ab-fx-sona { display: flex; }
    .ab-eq-strip {
      position: absolute;
      left: 19%;
      right: 29%;
      top: 0%;
      height: 25%;
      display: none;
      align-items: flex-end;
      justify-content: space-between;
      gap: 4px;
      pointer-events: none;
      z-index: 6;
    }
    .ab-eq-bar {
      flex: 1;
      border-radius: 3px 3px 0 0;
      background: linear-gradient(180deg, #ffffff 0%, var(--ab-s) 24%, var(--ab-p) 100%);
      border-top: 2px solid #ffffff;
      box-shadow: 0 0 12px var(--ab-p), 0 0 6px var(--ab-s);
      animation: abEqBounce 0.9s ease-in-out infinite alternate;
    }
    body.champ-fx-kda-all-out .ab-eq-bar {
      background: linear-gradient(180deg, #ffffff 0%, #f472b6 28%, #c4b5fd 62%, #67e8f9 100%);
      box-shadow: 0 0 14px rgba(103, 232, 249, 0.9), 0 0 8px rgba(244, 114, 182, 0.85);
    }
    body.champ-fx-true-damage-ekko .ab-eq-bar {
      background: linear-gradient(180deg, #facc15 0%, #39ff14 35%, #00e5ff 100%);
      box-shadow: 0 0 12px rgba(57, 255, 20, 0.85), 0 0 6px rgba(0, 229, 255, 0.8);
    }
    body.champ-fx-heartsteel-kayn .ab-fx-sona { display: flex; }
    body.champ-fx-heartsteel-kayn .ab-eq-bar {
      background: linear-gradient(180deg, #00f0ff 0%, #facc15 48%, #ff1e56 100%);
      box-shadow: 0 0 14px rgba(0, 240, 255, 0.85), 0 0 10px rgba(255, 30, 86, 0.78);
    }
    body.champ-fx-heartsteel-kayn.kayn-form-shadow .ab-eq-bar {
      background: linear-gradient(180deg, #ffffff 0%, #00f0ff 38%, #2563eb 100%);
      box-shadow: 0 0 16px rgba(0, 240, 255, 0.95), 0 0 10px rgba(56, 189, 248, 0.85);
    }
    body.champ-fx-heartsteel-kayn.kayn-form-rhaast .ab-eq-bar {
      background: linear-gradient(180deg, #fde047 0%, #ff1e56 40%, #991b1b 100%);
      box-shadow: 0 0 16px rgba(255, 30, 86, 0.95), 0 0 10px rgba(249, 115, 22, 0.85);
    }

    /* Ahri K/DA FIRESTARTER: Crystal Heart Crest */
    body.champ-fx-ahri-firestarter .ab-fx-ahri { display: block; }

    /* Evelynn K/DA FIRESTARTER: Shadow Lasher Wings */
    body.champ-fx-eve-firestarter .ab-fx-eve { display: block; }

    /* Akali K/DA Ignition: Kunai Wings */
    body.champ-fx-kda-firestarter .ab-fx-akali { display: block; }

    /* Katarina Prestige Black Rose / Elise Black Rose */
    body.champ-fx-prestige-rose .ab-fx-rose,
    body.champ-fx-black-rose .ab-fx-rose { display: block; }

    /* Jinx Arcane Fractured / Zaun Glitch (minimalist clean Ability-Bar for Fractured Jinx) */
    body.champ-fx-arcane-fractured .ab-fx-jinx,
    body.champ-fx-jinx-glitch .ab-fx-jinx { display: block; }
    body.champ-fx-jinx-glitch .ab-stage { animation: abJinxJitter 4.2s infinite; }
    body.champ-fx-arcane-fractured .ab-svg { filter: drop-shadow(0 0 10px rgba(255, 30, 142, 0.72)) drop-shadow(0 0 5px rgba(0, 229, 255, 0.65)); }

    /* Singed Mad Scientist Lab: Hazard stripes */
    body.champ-fx-zaun-lab .ab-fx-lab { display: block; }

    /* Revenant Reign Viego: Morphing Greatsword (Form & Color Cycle) + Noble True-Alpha Painted Soul River & Spectral Hands */
    body.champ-fx-revenant-reign .ab-fx-revenant { display: block; }
    .ab-revenant-river-img {
      display: none;
      position: absolute;
      left: 11%;
      right: -1%;
      bottom: -8%;
      width: 90%;
      height: 82%;
      object-fit: fill;
      pointer-events: none;
      z-index: 4;
      filter: drop-shadow(0 0 10px rgba(168, 85, 247, 0.72)) drop-shadow(0 0 16px rgba(56, 189, 248, 0.45));
      animation: abRevenantMistWave 4.6s ease-in-out infinite;
    }
    body.champ-fx-revenant-reign .ab-revenant-river-img { display: block; }
    .ab-revenant-sword {
      transform-origin: 410px 22px;
      animation: abRevenantSwordShift 7.2s ease-in-out infinite;
    }
    @keyframes abRevenantSwordShift {
      0%, 100% { filter: hue-rotate(0deg) drop-shadow(0 0 10px #e11d48); transform: scaleX(1) scaleY(1); }
      25% { filter: hue-rotate(275deg) drop-shadow(0 0 10px #a855f7); transform: scaleX(1.05) scaleY(0.94); }
      50% { filter: hue-rotate(195deg) drop-shadow(0 0 10px #38bdf8); transform: scaleX(0.97) scaleY(1.08); }
      75% { filter: hue-rotate(48deg) drop-shadow(0 0 10px #facc15); transform: scaleX(1.04) scaleY(1.02); }
    }
    @keyframes abRevenantMistWave {
      0%, 100% { transform: translateY(0px) scaleY(1); opacity: 0.92; }
      50% { transform: translateY(-3px) scaleY(1.04); opacity: 1; }
    }

    /* Lux Elementalist: Prismatic hue cycle */
    body.champ-fx-elementalist .ab-svg { animation: abPrismCycle 6s linear infinite; }

    /* Soul Fighter: Hard cel-shaded comic drop shadow */
    body.champ-fx-soul-fighter .ab-svg { filter: drop-shadow(3px 3px 0 #05050a) drop-shadow(0 0 10px var(--ab-p)); }

    /* Final Boss Veigar: 8-bit Retro Arcade Pixel Blocks & Glitch Pulse */
    body.champ-fx-final-boss .ab-fx-finalboss { display: block; }
    body.champ-fx-final-boss .ab-svg { filter: drop-shadow(3px 3px 0 #050212) drop-shadow(0 0 12px rgba(34, 255, 102, 0.72)); }
    .ab-fb-voxels { animation: abFbVoxelFloat 2.4s steps(4, end) infinite; }
    @keyframes abFbVoxelFloat {
      0%, 100% { transform: translateY(0px); }
      50% { transform: translateY(-4px); }
    }

    /* Creator Viktor: Dr. Doom Armored Iron Tech + Red-White High-Voltage Lightning Arcs */
    body.champ-fx-creator-viktor .ab-fx-viktor { display: block; }
    body.champ-fx-creator-viktor .ab-svg { filter: drop-shadow(0 0 12px rgba(255, 30, 45, 0.78)) drop-shadow(0 0 4px rgba(255, 255, 255, 0.65)); }
    /* Withered Rose Zeri: Gothic Electric Cobalt-Blue Lightning */
    body.champ-fx-withered-rose-zeri .ab-svg { filter: drop-shadow(0 0 14px rgba(56, 189, 248, 0.85)) drop-shadow(0 0 5px rgba(224, 242, 254, 0.75)); }
    /* Forecast Janna: Broadcast Weather Sky-Blue & Storm Amber */
    body.champ-fx-forecast-janna .ab-svg { filter: drop-shadow(0 0 14px rgba(56, 189, 248, 0.82)) drop-shadow(0 0 6px rgba(251, 191, 36, 0.52)); }
    /* Arcade Hecarim: Retro 16-Bit Synthwave Magenta/Cyan Pixel Glow */
    body.champ-fx-arcade-hecarim .ab-fx-finalboss { display: block; }
    body.champ-fx-arcade-hecarim .ab-svg { filter: drop-shadow(3px 3px 0 #120824) drop-shadow(0 0 12px rgba(255, 42, 133, 0.78)) drop-shadow(0 0 6px rgba(0, 240, 255, 0.65)); }
    /* Space Groove Gwen: 70s Retro-Sci-Fi Capsule Pink/Cyan/Yellow Glow */
    body.champ-fx-space-groove-gwen .ab-svg { filter: drop-shadow(0 0 14px rgba(244, 114, 182, 0.8)) drop-shadow(0 0 6px rgba(6, 182, 212, 0.7)); }
    /* Bewitching Miss Fortune: Wrought Iron + Pumpkin Orange & Spectral Teal */
    body.champ-fx-bewitching-mf .ab-svg { filter: drop-shadow(0 0 12px rgba(255, 107, 0, 0.72)) drop-shadow(0 0 6px rgba(45, 212, 191, 0.55)); }
    /* Arcana Xayah & Rakan: Art-Deco Tarot Gold & Crimson */
    body.champ-fx-arcana-duo .ab-svg { filter: drop-shadow(0 0 12px rgba(245, 158, 11, 0.75)) drop-shadow(0 0 6px rgba(220, 38, 38, 0.65)); }
    body.champ-fx-arcanist-zoe .ab-svg { filter: drop-shadow(0 0 12px rgba(139, 92, 246, 0.78)) drop-shadow(0 0 6px rgba(250, 204, 21, 0.65)); }
    body.champ-fx-rain-shepherd-milio .ab-svg { filter: drop-shadow(0 0 12px rgba(45, 212, 191, 0.72)) drop-shadow(0 0 6px rgba(125, 211, 252, 0.65)); }
    body.champ-fx-winterblessed-senna .ab-svg { filter: drop-shadow(0 0 14px rgba(56, 189, 248, 0.8)) drop-shadow(0 0 8px rgba(245, 158, 11, 0.65)) drop-shadow(0 0 12px rgba(192, 132, 252, 0.55)); }
    body.champ-fx-heartsteel-kayn .ab-svg { filter: drop-shadow(0 0 13px rgba(0, 240, 255, 0.78)) drop-shadow(0 0 10px rgba(255, 30, 86, 0.72)); }
    body.champ-fx-heartsteel-kayn.kayn-form-shadow .ab-svg { filter: drop-shadow(0 0 16px rgba(0, 240, 255, 0.92)) drop-shadow(0 0 8px rgba(56, 189, 248, 0.8)); }
    body.champ-fx-heartsteel-kayn.kayn-form-rhaast .ab-svg { filter: drop-shadow(0 0 16px rgba(255, 30, 86, 0.92)) drop-shadow(0 0 8px rgba(249, 115, 22, 0.8)); }
    body.champ-fx-battle-academia-ezreal .ab-svg { filter: drop-shadow(3px 3px 0 rgba(5, 8, 22, 0.95)) drop-shadow(0 0 14px rgba(0, 229, 255, 0.85)) drop-shadow(0 0 8px rgba(250, 204, 21, 0.65)); }
    body.champ-fx-storm-dragon-leesin .ab-svg { filter: drop-shadow(0 0 15px rgba(56, 189, 248, 0.88)) drop-shadow(0 0 9px rgba(129, 140, 248, 0.72)) drop-shadow(0 0 7px rgba(245, 158, 11, 0.68)); }
    body.champ-fx-pool-party-gangplank .ab-svg { filter: drop-shadow(0 0 14px rgba(6, 182, 212, 0.85)) drop-shadow(0 0 8px rgba(249, 115, 22, 0.72)) drop-shadow(0 0 6px rgba(250, 204, 21, 0.65)); }
    body.champ-fx-pandemonium-kindred .ab-svg { filter: drop-shadow(0 0 16px rgba(255, 30, 107, 0.9)) drop-shadow(0 0 10px rgba(168, 85, 247, 0.78)); }
    body.champ-fx-coven-mel .ab-svg { filter: drop-shadow(0 0 14px rgba(192, 38, 211, 0.85)) drop-shadow(0 0 9px rgba(212, 175, 55, 0.72)) drop-shadow(0 0 6px rgba(244, 63, 94, 0.6)); }
    body.champ-fx-inkshadow .ab-svg { filter: drop-shadow(0 0 12px rgba(192, 132, 252, 0.78)) drop-shadow(0 0 6px rgba(0, 229, 255, 0.72)); }
    .ab-viktor-arc-a { animation: abViktorArcA 1.15s steps(3, end) infinite; }
    .ab-viktor-arc-b { animation: abViktorArcB 1.45s steps(3, end) infinite; }
    @keyframes abViktorArcA {
      0%, 100% { opacity: 1; transform: translateY(0px); }
      33% { opacity: 0.35; transform: translateY(-1.5px); }
      66% { opacity: 0.95; transform: translateY(1.5px); }
    }
    @keyframes abViktorArcB {
      0%, 100% { opacity: 0.3; transform: translateY(1px); }
      45% { opacity: 1; transform: translateY(-1px); }
      80% { opacity: 0.6; transform: translateY(0px); }
    }

    @keyframes abFlow { to { stroke-dashoffset: -268; } }
    @keyframes abSpin { to { transform: rotate(360deg); } }
    @keyframes abLanternSway {
      0%, 100% { transform: rotate(-7deg); }
      50% { transform: rotate(7deg); }
    }
    @keyframes abTfGlow {
      0%, 100% { filter: drop-shadow(0 0 12px rgba(250, 204, 21, 0.85)); }
      33% { filter: drop-shadow(0 0 12px rgba(239, 68, 68, 0.85)); }
      66% { filter: drop-shadow(0 0 12px rgba(56, 189, 248, 0.85)); }
    }
    @keyframes abEqBounce {
      0% { height: 22%; opacity: 0.72; }
      100% { height: 100%; opacity: 1; }
    }
    @keyframes abJinxJitter {
      0%, 93%, 100% { transform: translate(0, 0); }
      95% { transform: translate(2px, -1px); }
      97% { transform: translate(-2px, 1px); }
    }
    @keyframes abPrismCycle {
      0% { filter: hue-rotate(0deg) drop-shadow(0 0 11px var(--ab-p)); }
      100% { filter: hue-rotate(360deg) drop-shadow(0 0 11px var(--ab-p)); }
    }
  </style>
</head>
<body>
  <div class="ab-stage" id="abStage">
    <div class="ab-eq-strip ab-fx-sona" id="abEqStrip"></div>
    <img class="ab-revenant-river-img" src="/api/theme-asset/viego-ability-soul-arms.png" alt="" />

    <svg class="ab-svg" viewBox="0 0 920 175" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="abGradMain" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="var(--ct-primary, #c8aa6e)" />
          <stop offset="50%" stop-color="var(--ct-secondary, #0ac8b9)" />
          <stop offset="100%" stop-color="var(--ct-tertiary, #38bdf8)" />
        </linearGradient>
        <linearGradient id="abGradVertical" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="var(--ct-primary, #c8aa6e)" />
          <stop offset="100%" stop-color="var(--ct-secondary, #0ac8b9)" />
        </linearGradient>
        <pattern id="abChainPat" width="22" height="10" patternUnits="userSpaceOnUse">
          <rect x="1" y="2" width="12" height="6" rx="3" fill="none" stroke="#10b981" stroke-width="2.2" />
          <rect x="9" y="3" width="12" height="4" rx="2" fill="none" stroke="#5eead4" stroke-width="1.6" />
        </pattern>
        <pattern id="abHazardPat" width="16" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <rect width="8" height="10" fill="#76ff03" />
          <rect x="8" width="8" height="10" fill="#091216" />
        </pattern>
      </defs>

      <!-- MAIN HOLLOW SILHOUETTE: Portrait Ring (Left) + Ability Deck (Center) + Item Wing (Right) -->
      <path d="M 148 36 L 172 22 L 642 22 L 664 38 L 892 38 L 912 56 L 912 154 L 896 170 L 146 170"
            fill="none" stroke="rgba(2, 6, 18, 0.88)" stroke-width="11" stroke-linejoin="round" />
      <circle cx="84" cy="96" r="71" fill="none" stroke="rgba(2, 6, 18, 0.88)" stroke-width="12" />

      <path d="M 148 36 L 172 22 L 642 22 L 664 38 L 892 38 L 912 56 L 912 154 L 896 170 L 146 170"
            fill="none" stroke="url(#abGradMain)" stroke-width="4.5" stroke-linejoin="round" />
      <path d="M 154 41 L 175 28 L 639 28 L 660 44 L 888 44 L 905 59 L 905 150 L 892 164 L 152 164"
            fill="none" stroke="var(--ct-secondary, #0ac8b9)" stroke-opacity="0.58" stroke-width="1.5" stroke-linejoin="round" />

      <path class="ab-energy-dash"
            d="M 148 36 L 172 22 L 642 22 L 664 38 L 892 38 L 912 56 L 912 154 L 896 170 L 146 170"
            fill="none" stroke="#ffffff" stroke-opacity="0.9" stroke-width="2.4" stroke-linecap="round" />

      <path d="M 664 38 L 664 166" fill="none" stroke="rgba(2,6,18,0.85)" stroke-width="7" />
      <path d="M 664 38 L 664 166" fill="none" stroke="url(#abGradVertical)" stroke-width="2.6" />
      <polygon points="664,31 671,39 664,47 657,39" fill="var(--ct-secondary, #0ac8b9)" stroke="rgba(2,6,18,0.9)" stroke-width="1.2" />

      <circle cx="84" cy="96" r="71" fill="none" stroke="url(#abGradMain)" stroke-width="5" />
      <circle cx="84" cy="96" r="64" fill="none" stroke="var(--ct-secondary, #0ac8b9)" stroke-opacity="0.6" stroke-width="1.5" />
      <circle class="ab-ring-spin" cx="84" cy="96" r="71" fill="none" stroke="#ffffff" stroke-opacity="0.72" stroke-width="2" stroke-dasharray="22 126" stroke-linecap="round" />

      <polygon points="172,15 186,22 172,29 158,22" fill="var(--ct-primary, #c8aa6e)" stroke="#020612" stroke-width="1.5" />
      <polygon points="642,15 656,22 642,29 628,22" fill="var(--ct-primary, #c8aa6e)" stroke="#020612" stroke-width="1.5" />
      <path d="M 884 38 L 916 38 L 916 70" fill="none" stroke="var(--ct-secondary, #0ac8b9)" stroke-width="3" />
      <path d="M 884 170 L 916 170 L 916 138" fill="none" stroke="var(--ct-primary, #c8aa6e)" stroke-width="3" />
      <polygon points="84,19 92,27 84,35 76,27" fill="var(--ct-secondary, #0ac8b9)" stroke="#020612" stroke-width="1.5" />

      <!-- UNBOUND THRESH: Chain rails + swaying Soul Lantern -->
      <g class="ab-fx-layer ab-fx-thresh">
        <rect x="174" y="17" width="466" height="10" fill="url(#abChainPat)" />
        <rect x="156" y="165" width="738" height="10" fill="url(#abChainPat)" />
        <rect x="668" y="33" width="222" height="10" fill="url(#abChainPat)" />
        <g class="ab-lantern-sway">
          <line x1="36" y1="8" x2="36" y2="26" stroke="#5eead4" stroke-width="2.2" />
          <polygon points="24,26 48,26 44,54 28,54" fill="#041816" stroke="#10b981" stroke-width="2.4" />
          <ellipse cx="36" cy="40" rx="6" ry="9" fill="#5eead4" opacity="0.92" />
          <polygon points="28,54 44,54 36,63" fill="#10b981" />
        </g>
      </g>

      <!-- TWISTED FATE CRIME CITY: Card Suits -->
      <g class="ab-fx-layer ab-fx-tf" font-size="16" font-weight="900" text-anchor="middle">
        <text x="172" y="27" fill="#facc15">♠</text>
        <text x="642" y="27" fill="#e11d48">♥</text>
        <text x="898" y="55" fill="#facc15">♦</text>
        <text x="898" y="164" fill="#a855f7">♣</text>
      </g>

      <!-- AHRI K/DA FIRESTARTER: Crystal Heart Crest -->
      <g class="ab-fx-layer ab-fx-ahri">
        <path d="M 84 18 C 84 10, 72 8, 72 17 C 72 24, 84 31, 84 34 C 84 31, 96 24, 96 17 C 96 8, 84 10, 84 18 Z"
              fill="#ff2e97" stroke="#fda4af" stroke-width="1.8" />
        <polygon points="902,42 918,52 908,66 894,54" fill="#ff1e56" stroke="#fda4af" stroke-width="1.5" />
      </g>

      <!-- EVELYNN K/DA FIRESTARTER: Shadow Lasher Wings -->
      <g class="ab-fx-layer ab-fx-eve">
        <path d="M 8 88 Q 22 44 48 26 Q 30 60 22 92 Z" fill="#ff1e6b" stroke="#a855f7" stroke-width="1.6" />
        <path d="M 918 68 Q 904 42 878 28 Q 896 54 904 82 Z" fill="#a855f7" stroke="#ff7a00" stroke-width="1.6" />
      </g>

      <!-- AKALI K/DA IGNITION: Kunai Blades -->
      <g class="ab-fx-layer ab-fx-akali">
        <polygon points="10,72 34,54 24,78 16,80" fill="#ff3b5c" stroke="#00f5ff" stroke-width="1.6" />
        <polygon points="918,46 890,34 904,58 914,58" fill="#ff7a00" stroke="#00f5ff" stroke-width="1.6" />
      </g>

      <!-- KATARINA / ELISE BLACK ROSE: Gold Filigree & Daggers -->
      <g class="ab-fx-layer ab-fx-rose">
        <path d="M 152 24 L 194 14 L 180 28 Z" fill="#f5d061" stroke="#e11d48" stroke-width="1.4" />
        <path d="M 662 24 L 620 14 L 634 28 Z" fill="#f5d061" stroke="#e11d48" stroke-width="1.4" />
        <circle cx="84" cy="25" r="7" fill="#e11d48" stroke="#f5d061" stroke-width="2" />
      </g>

      <!-- JINX ARCANE FRACTURED / ZAUN: Shattered Shards -->
      <g class="ab-fx-layer ab-fx-jinx">
        <polygon points="156,28 176,10 190,26" fill="#ff2e97" opacity="0.9" />
        <polygon points="628,24 648,10 662,30" fill="#00f0ff" opacity="0.9" />
        <polygon points="894,32 918,44 900,60" fill="#ffe14d" opacity="0.9" />
      </g>

      <!-- SINGED MAD SCIENTIST LAB: Hazard Trim -->
      <g class="ab-fx-layer ab-fx-lab">
        <rect x="174" y="18" width="110" height="8" rx="2" fill="url(#abHazardPat)" stroke="#091216" stroke-width="1" />
        <rect x="530" y="18" width="110" height="8" rx="2" fill="url(#abHazardPat)" stroke="#091216" stroke-width="1" />
      </g>

      <!-- REVENANT REIGN VIEGO: Ornate Morphing Greatsword Crest (Form & Color Cycle) -->
      <g class="ab-fx-layer ab-fx-revenant">
        <g class="ab-revenant-sword">
          <!-- Left Wing Blade -->
          <path d="M 156 22 L 198 11 L 214 18 L 328 19 L 340 22 L 328 25 L 214 26 L 198 33 Z" fill="#e11d48" stroke="#fda4af" stroke-width="1.6" />
          <line x1="176" y1="22" x2="328" y2="22" stroke="#ffffff" stroke-width="2" stroke-opacity="0.88" />
          <!-- Right Wing Blade -->
          <path d="M 658 22 L 616 11 L 600 18 L 486 19 L 474 22 L 486 25 L 600 26 L 616 33 Z" fill="#e11d48" stroke="#fda4af" stroke-width="1.6" />
          <line x1="638" y1="22" x2="486" y2="22" stroke="#ffffff" stroke-width="2" stroke-opacity="0.88" />
          <!-- Spiked Crown Gem on Portrait Ring -->
          <polygon points="84,8 91,20 100,14 95,28 84,35 73,28 68,14 77,20" fill="#1e1b4b" stroke="#e11d48" stroke-width="1.8" />
          <polygon points="84,15 89,23 84,30 79,23" fill="#fda4af" />
        </g>
      </g>

      <!-- FINAL BOSS VEIGAR: 8-Bit Arcade Pixel Voxels, Retro Hearts & Stepped Pixel Brackets -->
      <g class="ab-fx-layer ab-fx-finalboss">
        <!-- Chunky 8-bit Pixel-Stepped Corner Blocks -->
        <rect x="166" y="14" width="12" height="12" fill="#22ff66" stroke="#080614" stroke-width="2" />
        <rect x="178" y="18" width="8" height="8" fill="#a855f7" stroke="#080614" stroke-width="1.5" />
        <rect x="634" y="14" width="12" height="12" fill="#22ff66" stroke="#080614" stroke-width="2" />
        <rect x="626" y="18" width="8" height="8" fill="#00f0ff" stroke="#080614" stroke-width="1.5" />
        <rect x="898" y="34" width="14" height="14" fill="#a855f7" stroke="#22ff66" stroke-width="2" />
        <rect x="898" y="158" width="14" height="14" fill="#22ff66" stroke="#080614" stroke-width="2" />
        <!-- 8-Bit Retro Pixel Boss Emblem & Floating Voxels -->
        <g class="ab-fb-voxels">
          <!-- Left Portrait 8-Bit Boss Crown / Pixel Invader Crest -->
          <rect x="74" y="12" width="20" height="12" fill="#a855f7" stroke="#22ff66" stroke-width="2" />
          <rect x="78" y="16" width="4" height="4" fill="#22ff66" />
          <rect x="86" y="16" width="4" height="4" fill="#22ff66" />
          <!-- Floating Glitch Cubes along Top & Bottom -->
          <rect x="242" y="12" width="8" height="8" fill="#00f0ff" />
          <rect x="254" y="16" width="6" height="6" fill="#22ff66" />
          <rect x="556" y="12" width="8" height="8" fill="#ff2a85" />
          <rect x="568" y="16" width="6" height="6" fill="#22ff66" />
          <rect x="360" y="164" width="10" height="8" fill="#22ff66" stroke="#080614" stroke-width="1.5" />
          <rect x="440" y="164" width="10" height="8" fill="#a855f7" stroke="#080614" stroke-width="1.5" />
          <rect x="520" y="164" width="10" height="8" fill="#00f0ff" stroke="#080614" stroke-width="1.5" />
          <rect x="750" y="164" width="10" height="8" fill="#ffe14d" stroke="#080614" stroke-width="1.5" />
        </g>
      </g>

      <!-- CREATOR VIKTOR: Armored Iron Plates & Dr. Doom Tech Mask Crest (60fps Fractal Lightning drawn by Canvas Perimeter Engine) -->
      <g class="ab-fx-layer ab-fx-viktor">
        <!-- Heavy Gunmetal Armor Corner Rivet Plates -->
        <polygon points="154,32 174,16 218,16 206,28 166,28" fill="#1e293b" stroke="#94a3b8" stroke-width="1.8" />
        <polygon points="656,32 636,16 592,16 604,28 644,28" fill="#1e293b" stroke="#94a3b8" stroke-width="1.8" />
        <polygon points="878,34 916,34 916,74 904,64 904,46 888,46" fill="#1e293b" stroke="#ff1e2d" stroke-width="1.8" />
        <!-- Dr. Doom / Creator Iron Mask Crest over Portrait Ring -->
        <polygon points="71,12 97,12 94,31 84,37 74,31" fill="#1e293b" stroke="#cbd5e1" stroke-width="1.8" />
        <line x1="76" y1="21" x2="82" y2="23" stroke="#ff1e2d" stroke-width="2.6" stroke-linecap="round" />
        <line x1="92" y1="21" x2="86" y2="23" stroke="#ff1e2d" stroke-width="2.6" stroke-linecap="round" />
        <line x1="78" y1="29" x2="90" y2="29" stroke="#94a3b8" stroke-width="1.5" />
      </g>
    </svg>
  </div>

  <script>
    (function initAbilityBarFrame() {
      const iconEl = document.getElementById('abCrestIcon');
      const textEl = document.getElementById('abCrestText');
      const eqEl = document.getElementById('abEqStrip');

      if (eqEl) {
        for (let i = 0; i < 18; i++) {
          const b = document.createElement('div');
          b.className = 'ab-eq-bar';
          b.style.animation = 'none';
          b.style.transition = 'height 0.06s linear, opacity 0.12s ease';
          b.style.height = '12%';
          eqEl.appendChild(b);
        }
      }

      let musicPlaying = false;
      let liveEq = null;
      let liveEqAt = 0;
      let prevObsLevel = 0;

      function tickAbEq(now) {
        requestAnimationFrame(tickAbEq);
        if (!eqEl || (!document.body.classList.contains('champ-fx-dj-sona') && !document.body.classList.contains('champ-fx-kda-all-out') && !document.body.classList.contains('champ-fx-true-damage-ekko') && !document.body.classList.contains('champ-fx-heartsteel-kayn'))) return;
        const bars = eqEl.children;
        const fresh = liveEq && (now - liveEqAt) < 900;
        const bands = fresh && Array.isArray(liveEq.bands) && liveEq.bands.length >= 18 ? liveEq.bands : null;
        const obsLv = fresh && typeof liveEq.level === 'number' ? liveEq.level : 0;
        const delta = Math.max(0, obsLv - prevObsLevel);
        prevObsLevel = prevObsLevel * 0.82 + obsLv * 0.18;
        const hasLiveSignal = (bands && bands.some((v) => v >= 0.015)) || (fresh && obsLv >= 0.015);
        for (let i = 0; i < bars.length; i++) {
          let h = 8;
          if (bands && hasLiveSignal) {
            h = bands[i] < 0.015 ? 8 : Math.max(16, Math.min(100, Math.round(bands[i] * 125)));
          } else if (fresh && obsLv >= 0.015) {
            const side = i < 9 ? (liveEq.left ?? obsLv) : (liveEq.right ?? obsLv);
            const curve = 0.52 + 0.48 * Math.sin((i / 17) * Math.PI);
            const ripple = 0.38 + 0.62 * Math.abs(Math.sin(now * 0.011 + i * 0.72) * Math.cos(now * 0.006 - i * 0.31));
            const punch = Math.min(1, side * curve * ripple * 1.45 + delta * 2.2);
            h = side < 0.015 ? 8 : Math.max(16, Math.min(100, Math.round(14 + punch * 86)));
          } else if (musicPlaying) {
            const synth = Math.abs(Math.sin(now * 0.006 + i * 0.52) * Math.cos(now * 0.0032 - i * 0.27));
            h = Math.round(20 + synth * 80);
          } else if (document.body.classList.contains('champ-fx-heartsteel-kayn')) {
            const idle = Math.abs(Math.sin(now * 0.0042 + i * 0.58) * Math.cos(now * 0.0021 - i * 0.29));
            h = Math.round(18 + idle * 52);
          } else {
            h = 8;
          }
          bars[i].style.height = h + '%';
          bars[i].style.opacity = (hasLiveSignal || musicPlaying || document.body.classList.contains('champ-fx-heartsteel-kayn')) ? '0.96' : '0.28';
        }
      }
      requestAnimationFrame(tickAbEq);

      function connectAbWs() {
        try {
          const ws = new WebSocket('ws://' + location.host);
          ws.onmessage = (ev) => {
            try {
              const p = JSON.parse(ev.data);
              if (p.type === 'spotify' && p.data) {
                musicPlaying = Boolean(p.data.playing) && Boolean(p.data.title);
              } else if (p.type === 'audio-eq' && p.data) {
                liveEq = p.data;
                liveEqAt = performance.now();
              }
            } catch (e) {}
          };
          ws.onclose = () => setTimeout(connectAbWs, 2000);
        } catch (e) {}
      }
      connectAbWs();
    })();
  </script>
</body>
</html>`;

const OBS_LOL_BUILD_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <title>OmniGrid Studio — LoL Live Item-Build & Elo Bar</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { background: transparent; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #f0e6d2; overflow: hidden; }
    .lb-bar {
      display: inline-flex;
      align-items: center;
      gap: 14px;
      padding: 10px 16px;
      background: linear-gradient(155deg, rgba(9, 20, 40, 0.96) 0%, rgba(1, 10, 19, 0.98) 100%);
      border: 2px solid #c8aa6e;
      border-radius: 5px;
      box-shadow: inset 0 0 0 1px rgba(200,170,110,0.3), 0 8px 24px rgba(0,0,0,0.65);
      position: relative;
    }
    .lb-elo { display: flex; flex-direction: column; gap: 3px; padding-right: 12px; border-right: 1px solid rgba(200,170,110,0.35); min-width: 145px; }
    .lb-rank { font-family: Georgia, "Times New Roman", serif; font-size: 14px; font-weight: 800; color: #f0e6d2; letter-spacing: 0.04em; text-transform: uppercase; }
    .lb-lp { font-size: 11.5px; font-weight: 800; color: #0ac8b9; }
    .lb-meta { font-size: 10px; color: #c8aa6e; white-space: nowrap; }
    .lb-items { display: flex; align-items: center; gap: 5px; }
    .lb-slot {
      width: 40px;
      height: 40px;
      border-radius: 4px;
      background: rgba(7, 16, 32, 0.9);
      border: 1.5px solid rgba(200, 170, 110, 0.45);
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      position: relative;
    }
    .lb-slot.trinket { border-radius: 50%; border-color: #0ac8b9; margin-left: 3px; width: 36px; height: 36px; }
    .lb-slot img { width: 100%; height: 100%; object-fit: cover; }
    .lb-slot-empty { font-size: 10px; color: rgba(200,170,110,0.28); }
    .lb-cnt { position: absolute; bottom: 1px; right: 2px; font-size: 9px; font-weight: 900; background: rgba(1,10,19,0.9); color: #f0e6d2; padding: 0 3px; border-radius: 2px; }
  </style>
</head>
<body>
  <div class="lb-bar" id="lbBar">
    <div class="lb-elo">
      <div class="lb-rank" id="lbRank">DIAMOND IV</div>
      <div class="lb-lp" id="lbLp">50 LP • 0W - 0L</div>
      <div class="lb-meta" id="lbMeta">⚔️ Live Build</div>
    </div>
    <div class="lb-items" id="lbItems"></div>
  </div>
  <script>
    const barEl = document.getElementById('lbBar');
    const rankEl = document.getElementById('lbRank');
    const lpEl = document.getElementById('lbLp');
    const metaEl = document.getElementById('lbMeta');
    const itemsEl = document.getElementById('lbItems');

    function fmtTime(sec) {
      const s = Math.max(0, Math.floor(Number(sec || 0)));
      const m = Math.floor(s / 60);
      const r = String(s % 60).padStart(2, '0');
      return m + ':' + r;
    }

    function renderBuild(d) {
      if (!d) return;
      barEl.style.display = d.overlayEnabled === false ? 'none' : 'inline-flex';
      if (d.overlayEnabled === false) return;
      rankEl.textContent = (d.lolRank || 'UNRANKED') + (d.lolRole ? ' • ' + d.lolRole : '');
      const wl = Number(d.lolWins || 0) + Number(d.lolLosses || 0) > 0
        ? ' • ' + Number(d.lolWins || 0) + 'W-' + Number(d.lolLosses || 0) + 'L'
        : '';
      lpEl.textContent = Number(d.lolLp || 0) + ' LP' + wl;

      const metaParts = [];
      if (d.keystone) metaParts.push('⚡ ' + d.keystone);
      if (d.currentGold > 0) metaParts.push('🪙 ' + d.currentGold + 'g');
      if (d.gameTimeSec > 0) metaParts.push('⏱️ ' + fmtTime(d.gameTimeSec));
      metaEl.textContent = metaParts.join(' • ') || ('⚔️ ' + (d.champion || 'League of Legends'));

      const bySlot = {};
      (Array.isArray(d.items) ? d.items : []).forEach((it, i) => {
        const s = typeof it.slot === 'number' ? it.slot : i;
        bySlot[s] = it;
      });
      itemsEl.innerHTML = '';
      for (let slot = 0; slot < 7; slot++) {
        const box = document.createElement('div');
        box.className = 'lb-slot' + (slot === 6 ? ' trinket' : '');
        const it = bySlot[slot];
        if (it && it.iconUrl) {
          const safeIconUrl = String(it.iconUrl).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
          const cnt = Number(it.count || 1) > 1 ? '<span class="lb-cnt">' + Number(it.count) + '</span>' : '';
          box.innerHTML = '<img src="' + safeIconUrl + '" alt="" />' + cnt;
        } else {
          box.innerHTML = '<span class="lb-slot-empty">' + (slot === 6 ? '👁️' : '•') + '</span>';
        }
        itemsEl.appendChild(box);
      }
    }

    function fetchLatest() {
      fetch('/api/game-stats').then((r) => (r.ok ? r.json() : null)).then((d) => { if (d) renderBuild(d); }).catch(() => {});
    }
    function connectWs() {
      const ws = new WebSocket('ws://' + location.host);
      ws.onmessage = (ev) => {
        try {
          const p = JSON.parse(ev.data);
          if (p.type === 'game-stats') renderBuild(p.data);
        } catch (e) {}
      };
      ws.onclose = () => setTimeout(connectWs, 2000);
    }
    fetchLatest();
    connectWs();
    setInterval(fetchLatest, 4000);
  </script>
</body>
</html>`;

const OBS_JC_LOWERTHIRD_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <title>OmniGrid Studio — Just Chatting Bauchbinde</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { background: transparent; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #f8fafc; overflow: hidden; }
    .lt-wrap {
      display: flex;
      flex-direction: column;
      max-width: 900px;
      background: linear-gradient(135deg, rgba(15, 23, 42, 0.94) 0%, rgba(30, 18, 46, 0.95) 100%);
      border: 1.5px solid rgba(236, 72, 153, 0.55);
      border-left: 6px solid #ec4899;
      border-radius: 12px;
      padding: 12px 18px;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55), 0 0 24px rgba(236, 72, 153, 0.18);
      backdrop-filter: blur(12px);
    }
    .lt-top { display: flex; align-items: center; gap: 10px; margin-bottom: 4px; }
    .lt-live { background: #ef4444; color: #fff; font-size: 10px; font-weight: 900; padding: 2px 8px; border-radius: 999px; letter-spacing: 0.08em; text-transform: uppercase; }
    .lt-mood { background: rgba(236, 72, 153, 0.2); border: 1px solid rgba(236, 72, 153, 0.5); color: #fbcfe8; font-size: 11px; font-weight: 700; padding: 2px 10px; border-radius: 999px; }
    .lt-clock { margin-left: auto; font-size: 12px; font-weight: 700; color: #cbd5e1; font-variant-numeric: tabular-nums; }
    .lt-topic { font-size: 22px; font-weight: 900; color: #ffffff; letter-spacing: -0.01em; line-height: 1.2; text-shadow: 0 2px 8px rgba(0,0,0,0.5); }
    .lt-bottom { display: flex; align-items: center; justify-content: space-between; gap: 14px; margin-top: 5px; font-size: 12.5px; color: #cbd5e1; }
    .lt-sub { font-weight: 600; color: #f9a8d4; }
    .lt-ticker { font-size: 11.5px; color: #94a3b8; white-space: nowrap; }
  </style>
</head>
<body>
  <div class="lt-wrap" id="ltWrap">
    <div class="lt-top">
      <span class="lt-live">● LIVE TALK</span>
      <span class="lt-mood" id="ltMood">☕ Cozy Talk</span>
      <span class="lt-clock" id="ltClock">--:--</span>
    </div>
    <div class="lt-topic" id="ltTopic">Chill Talk &amp; Community Q&amp;A</div>
    <div class="lt-bottom">
      <span class="lt-sub" id="ltSub">Fragen mit !ask stellen</span>
      <span class="lt-ticker" id="ltTicker">!discord • !socials</span>
    </div>
  </div>
  <script>
    const wrapEl = document.getElementById('ltWrap');
    const moodEl = document.getElementById('ltMood');
    const clockEl = document.getElementById('ltClock');
    const topicEl = document.getElementById('ltTopic');
    const subEl = document.getElementById('ltSub');
    const tickerEl = document.getElementById('ltTicker');

    function tickClock() {
      clockEl.textContent = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr';
    }
    tickClock();
    setInterval(tickClock, 10000);

    function renderLt(d) {
      if (!d) return;
      wrapEl.style.display = d.overlayEnabled === false ? 'none' : 'flex';
      if (d.overlayEnabled === false) return;
      moodEl.textContent = d.jcMood || '☕ Cozy Talk';
      topicEl.textContent = d.jcTopic || 'Chill Talk & Community Q&A';
      subEl.textContent = d.jcSubtopic || '';
      tickerEl.textContent = d.jcSocialTicker || '';
    }

    function fetchLatest() {
      fetch('/api/game-stats').then((r) => (r.ok ? r.json() : null)).then((d) => { if (d) renderLt(d); }).catch(() => {});
    }
    function connectWs() {
      const ws = new WebSocket('ws://' + location.host);
      ws.onmessage = (ev) => {
        try {
          const p = JSON.parse(ev.data);
          if (p.type === 'game-stats') renderLt(p.data);
        } catch (e) {}
      };
      ws.onclose = () => setTimeout(connectWs, 2000);
    }
    fetchLatest();
    connectWs();
    setInterval(fetchLatest, 4000);
  </script>
</body>
</html>`;

const OBS_JC_QNA_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <title>OmniGrid Studio — Viewer Q&A Spotlight</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { background: transparent; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #f8fafc; overflow: hidden; }
    .qna-card {
      max-width: 620px;
      background: linear-gradient(145deg, rgba(15, 23, 42, 0.96) 0%, rgba(46, 16, 101, 0.95) 100%);
      border: 2px solid rgba(236, 72, 153, 0.7);
      border-radius: 16px;
      padding: 16px 20px;
      box-shadow: 0 16px 38px rgba(0,0,0,0.65), 0 0 28px rgba(236, 72, 153, 0.25);
      transition: opacity 0.3s ease, transform 0.3s ease;
    }
    .qna-card.hidden { opacity: 0; transform: translateY(14px); pointer-events: none; }
    .qna-head { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
    .qna-pill { background: #ec4899; color: #fff; font-size: 10.5px; font-weight: 900; padding: 3px 9px; border-radius: 999px; letter-spacing: 0.06em; text-transform: uppercase; }
    .qna-author { font-size: 14px; font-weight: 800; color: #fbcfe8; }
    .qna-plat { margin-left: auto; font-size: 10.5px; font-weight: 700; color: #cbd5e1; text-transform: uppercase; opacity: 0.85; }
    .qna-text { font-size: 19px; font-weight: 700; color: #ffffff; line-height: 1.38; word-break: break-word; }
  </style>
</head>
<body>
  <div class="qna-card hidden" id="qnaCard">
    <div class="qna-head">
      <span class="qna-pill">❓ Zuschauer-Frage</span>
      <span class="qna-author" id="qnaAuthor">@Viewer fragt:</span>
      <span class="qna-plat" id="qnaPlat">CHAT</span>
    </div>
    <div class="qna-text" id="qnaText"></div>
  </div>
  <script>
    const cardEl = document.getElementById('qnaCard');
    const authorEl = document.getElementById('qnaAuthor');
    const platEl = document.getElementById('qnaPlat');
    const textEl = document.getElementById('qnaText');

    function renderQna(d) {
      if (!d || d.overlayEnabled === false || !d.jcActiveQuestion || !d.jcActiveQuestion.text) {
        cardEl.classList.add('hidden');
        return;
      }
      const q = d.jcActiveQuestion;
      authorEl.textContent = '@' + (q.author || 'Zuschauer') + ' fragt:';
      platEl.textContent = String(q.platform || 'chat').toUpperCase();
      textEl.textContent = '„' + q.text + '“';
      cardEl.classList.remove('hidden');
    }

    function fetchLatest() {
      fetch('/api/game-stats').then((r) => (r.ok ? r.json() : null)).then((d) => renderQna(d)).catch(() => {});
    }
    function connectWs() {
      const ws = new WebSocket('ws://' + location.host);
      ws.onmessage = (ev) => {
        try {
          const p = JSON.parse(ev.data);
          if (p.type === 'game-stats') renderQna(p.data);
        } catch (e) {}
      };
      ws.onclose = () => setTimeout(connectWs, 2000);
    }
    fetchLatest();
    connectWs();
    setInterval(fetchLatest, 4000);
  </script>
</body>
</html>`;

const OBS_TRON_TALK_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <title>OmniGrid TRON Tech Talk &amp; GameDev Overlay</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { background: transparent; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Segoe UI", monospace; color: #e0fbff; overflow: hidden; }
    @keyframes discSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    @keyframes lightTrace { 0% { left: -30%; opacity: 0; } 20% { opacity: 1; } 80% { opacity: 1; } 100% { left: 110%; opacity: 0; } }
    .tron-bar {
      position: relative;
      width: 960px;
      padding: 14px 20px 12px;
      background:
        linear-gradient(rgba(0, 240, 255, 0.06) 1px, transparent 1px),
        linear-gradient(90deg, rgba(0, 240, 255, 0.06) 1px, transparent 1px),
        linear-gradient(125deg, rgba(2, 10, 22, 0.95) 0%, rgba(5, 22, 40, 0.94) 60%, rgba(18, 12, 6, 0.94) 100%);
      background-size: 22px 22px, 22px 22px, 100% 100%;
      border: 1.5px solid #00f0ff;
      clip-path: polygon(0 16px, 16px 0, calc(100% - 16px) 0, 100% 16px, 100% calc(100% - 16px), calc(100% - 16px) 100%, 16px 100%, 0 calc(100% - 16px));
      box-shadow: 0 0 34px rgba(0, 240, 255, 0.30), inset 0 0 24px rgba(0, 240, 255, 0.14);
      display: grid;
      grid-template-columns: 74px 1fr auto;
      gap: 16px;
      align-items: center;
      overflow: hidden;
    }
    .tron-bar::before {
      content: "";
      position: absolute;
      top: 0;
      height: 2px;
      width: 28%;
      background: linear-gradient(90deg, transparent, #00f0ff, #ffffff, #00f0ff, transparent);
      animation: lightTrace 4.2s linear infinite;
    }
    .tron-bar::after {
      content: "";
      position: absolute;
      bottom: 0;
      height: 2px;
      width: 24%;
      background: linear-gradient(90deg, transparent, #ff6a00, #ffd199, #ff6a00, transparent);
      animation: lightTrace 5.6s linear infinite reverse;
    }
    .tron-disc {
      position: relative;
      width: 64px;
      height: 64px;
      border-radius: 50%;
      border: 2.5px solid #00f0ff;
      box-shadow: 0 0 18px rgba(0, 240, 255, 0.65), inset 0 0 14px rgba(0, 240, 255, 0.45);
      display: flex;
      align-items: center;
      justify-content: center;
      background: radial-gradient(circle, rgba(0, 240, 255, 0.18), rgba(2, 10, 22, 0.9));
    }
    .tron-disc::before {
      content: "";
      position: absolute;
      inset: 6px;
      border-radius: 50%;
      border: 2px dashed rgba(255, 106, 0, 0.85);
      animation: discSpin 9s linear infinite;
    }
    .tron-disc-core { font-size: 22px; text-shadow: 0 0 12px #00f0ff; }
    .tron-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 4px; }
    .tron-phase {
      padding: 2px 9px;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: #ff9f4d;
      background: rgba(255, 106, 0, 0.16);
      border: 1px solid #ff6a00;
      box-shadow: 0 0 10px rgba(255, 106, 0, 0.35);
    }
    .tron-project { font-size: 12px; color: #7dd3fc; letter-spacing: 0.08em; text-transform: uppercase; }
    .tron-topic {
      font-size: 23px;
      font-weight: 900;
      color: #ffffff;
      letter-spacing: 0.03em;
      text-shadow: 0 0 14px rgba(0, 240, 255, 0.55);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .tron-stack-row { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 6px; }
    .tron-chip {
      font-size: 10.5px;
      font-weight: 700;
      padding: 2px 8px;
      color: #00f0ff;
      background: rgba(0, 240, 255, 0.1);
      border: 1px solid rgba(0, 240, 255, 0.42);
      letter-spacing: 0.06em;
    }
    .tron-ticker {
      grid-column: 1 / -1;
      margin-top: 2px;
      padding-top: 6px;
      border-top: 1px solid rgba(0, 240, 255, 0.25);
      font-size: 11px;
      color: #67e8f9;
      letter-spacing: 0.1em;
      display: flex;
      justify-content: space-between;
      gap: 12px;
    }
    .tron-metrics { display: flex; gap: 8px; }
    .tron-metric {
      min-width: 82px;
      padding: 8px 10px;
      background: rgba(0, 24, 42, 0.85);
      border: 1px solid rgba(0, 240, 255, 0.45);
      text-align: center;
    }
    .tron-metric.orange { border-color: rgba(255, 106, 0, 0.65); }
    .tron-m-lbl { font-size: 9px; letter-spacing: 0.14em; color: #7dd3fc; }
    .tron-metric.orange .tron-m-lbl { color: #ff9f4d; }
    .tron-m-val { font-size: 22px; font-weight: 900; color: #ffffff; text-shadow: 0 0 10px rgba(0, 240, 255, 0.65); }
    .tron-metric.orange .tron-m-val { text-shadow: 0 0 10px rgba(255, 106, 0, 0.65); }
  </style>
</head>
<body>
  <div class="tron-bar" id="tronBar">
    <div class="tron-disc"><span class="tron-disc-core">💠</span></div>
    <div style="min-width: 0;">
      <div class="tron-meta">
        <span class="tron-phase" id="tronPhase">LIVE CODING</span>
        <span class="tron-project" id="tronProject">GAMEDEV GRID</span>
      </div>
      <div class="tron-topic" id="tronTopic">Game Engine Architektur &amp; Live Coding</div>
      <div class="tron-stack-row" id="tronStackRow"></div>
    </div>
    <div class="tron-metrics">
      <div class="tron-metric orange">
        <div class="tron-m-lbl">BUGS</div>
        <div class="tron-m-val" id="tronBugs">0</div>
      </div>
      <div class="tron-metric">
        <div class="tron-m-lbl">COMMITS</div>
        <div class="tron-m-val" id="tronCommits">0</div>
      </div>
    </div>
    <div class="tron-ticker">
      <span id="tronTickerText">GRID ONLINE // !stack • !repo • !agenda</span>
      <span id="tronSectorBadge" style="color: #ff9f4d; font-weight: 800;">SECTOR 01</span>
    </div>
  </div>
  <script>
    const bar = document.getElementById('tronBar');
    const phaseEl = document.getElementById('tronPhase');
    const projEl = document.getElementById('tronProject');
    const topicEl = document.getElementById('tronTopic');
    const stackRow = document.getElementById('tronStackRow');
    const bugsEl = document.getElementById('tronBugs');
    const commitsEl = document.getElementById('tronCommits');
    const tickerEl = document.getElementById('tronTickerText');
    const sectorEl = document.getElementById('tronSectorBadge');

    function renderTron(d) {
      if (!d) return;
      bar.style.display = d.overlayEnabled === false ? 'none' : '';
      phaseEl.textContent = d.tronPhase || 'LIVE CODING';
      projEl.textContent = d.tronProject || 'GAMEDEV GRID';
      topicEl.textContent = d.tronTopic || 'Tech Talk & GameDev';
      bugsEl.textContent = String(Number(d.tronBugsFixed || 0));
      commitsEl.textContent = String(Number(d.tronCommits || 0));
      tickerEl.textContent = d.tronTickerText || 'GRID ONLINE // !stack • !repo • !agenda';
      const items = Array.isArray(d.tronAgendaItems) ? d.tronAgendaItems : [];
      const idx = Number(d.tronActiveAgendaIdx || 0);
      sectorEl.textContent = items.length ? 'SECTOR ' + String(idx + 1).padStart(2, '0') + '/' + String(items.length).padStart(2, '0') + ' :: ' + items[idx] : 'GRID ACTIVE';
      stackRow.innerHTML = '';
      String(d.tronStack || '').split(/[•,|/]+/).map((s) => s.trim()).filter(Boolean).slice(0, 6).forEach((tag) => {
        const chip = document.createElement('span');
        chip.className = 'tron-chip';
        chip.textContent = tag;
        stackRow.appendChild(chip);
      });
    }
    function fetchLatest() {
      fetch('/api/game-stats').then((r) => (r.ok ? r.json() : null)).then((d) => { if (d) renderTron(d); }).catch(() => {});
    }
    function connectWs() {
      const ws = new WebSocket('ws://' + location.host);
      ws.onmessage = (ev) => {
        try { const p = JSON.parse(ev.data); if (p.type === 'game-stats') renderTron(p.data); } catch (e) {}
      };
      ws.onclose = () => setTimeout(connectWs, 2000);
    }
    fetchLatest();
    connectWs();
    setInterval(fetchLatest, 4000);
  </script>
</body>
</html>`;

const OBS_PRODUCT_LOWERTHIRD_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <title>OmniGrid Studio — Produkt-Präsentation Bauchbinde</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100vw; height: 100vh; background: transparent; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif; color: #f8fafc; overflow: hidden; }
    .pr-wrap {
      position: relative;
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 16px 24px 14px 28px;
      background: linear-gradient(135deg, rgba(14, 18, 26, 0.94), rgba(22, 27, 38, 0.92));
      border: 1px solid rgba(212, 175, 55, 0.42);
      border-left: 5px solid #d4af37;
      border-radius: 10px;
      box-shadow: 0 14px 36px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.08);
    }
    .pr-top { display: flex; align-items: center; justify-content: space-between; gap: 14px; }
    .pr-eyebrow { display: inline-flex; align-items: center; gap: 8px; font-size: 11px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: #e2c779; }
    .pr-dot { width: 7px; height: 7px; border-radius: 50%; background: #d4af37; box-shadow: 0 0 10px #d4af37; }
    .pr-badges { display: flex; gap: 8px; align-items: center; }
    .pr-pill { font-size: 11px; font-weight: 700; letter-spacing: 0.06em; padding: 4px 11px; border-radius: 999px; background: rgba(212, 175, 55, 0.14); border: 1px solid rgba(212, 175, 55, 0.52); color: #f5e6b3; white-space: nowrap; }
    .pr-pill.url { background: rgba(248, 250, 252, 0.08); border-color: rgba(248, 250, 252, 0.22); color: #e2e8f0; }
    .pr-main { display: flex; align-items: baseline; gap: 14px; margin: 4px 0; min-width: 0; }
    .pr-title { font-family: Georgia, "Times New Roman", serif; font-size: 27px; font-weight: 700; letter-spacing: 0.01em; color: #ffffff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .pr-tag { font-size: 14px; font-weight: 400; color: #cbd5e1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .pr-bottom { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-top: 8px; border-top: 1px solid rgba(255, 255, 255, 0.10); font-size: 12px; color: #94a3b8; }
    .pr-step { font-weight: 700; color: #e2c779; white-space: nowrap; }
    .pr-ticker { flex: 1; text-align: right; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; letter-spacing: 0.03em; }
  </style>
</head>
<body>
  <div class="pr-wrap">
    <div class="pr-top">
      <div class="pr-eyebrow"><span class="pr-dot"></span><span>KEYNOTE SHOWCASE</span></div>
      <div class="pr-badges">
        <span class="pr-pill" id="prPrice">AB 299 € • NEU</span>
        <span class="pr-pill url" id="prUrl">shop.beispiel.de/launch</span>
      </div>
    </div>
    <div class="pr-main">
      <div class="pr-title" id="prTitle">Studio Pro Series X</div>
      <div class="pr-tag" id="prTag">Präzision, Design &amp; Leistung — Live Keynote</div>
    </div>
    <div class="pr-bottom">
      <div class="pr-step" id="prStep">01 / 04 • Willkommen &amp; Vision</div>
      <div class="pr-ticker" id="prTicker">KEYNOTE LIVE • Fragen gerne im Chat</div>
    </div>
  </div>
  <script>
    function renderProd(d) {
      if (!d) return;
      document.getElementById('prTitle').textContent = d.prodName || 'Studio Pro Series X';
      document.getElementById('prTag').textContent = d.prodTagline || '';
      const pEl = document.getElementById('prPrice');
      pEl.textContent = d.prodPriceBadge || '';
      pEl.style.display = d.prodPriceBadge ? 'inline-flex' : 'none';
      const uEl = document.getElementById('prUrl');
      uEl.textContent = d.prodPromoUrl || '';
      uEl.style.display = d.prodPromoUrl ? 'inline-flex' : 'none';
      document.getElementById('prTicker').textContent = d.prodTickerText || '';
      const items = Array.isArray(d.prodAgendaItems) ? d.prodAgendaItems : [];
      const idx = Math.min(Math.max(0, Number(d.prodActiveAgendaIdx || 0)), Math.max(0, items.length - 1));
      const num = String(idx + 1).padStart(2, '0') + ' / ' + String(Math.max(1, items.length)).padStart(2, '0');
      document.getElementById('prStep').textContent = items.length ? (num + ' • ' + items[idx]) : 'LIVE PRÄSENTATION';
    }
    fetch('/api/game-stats').then((r) => (r.ok ? r.json() : null)).then(renderProd).catch(() => {});
    try {
      const ws = new WebSocket('ws://' + location.host);
      ws.onmessage = (ev) => { try { const p = JSON.parse(ev.data); if (p.type === 'game-stats') renderProd(p.data); } catch (e) {} };
    } catch (e) {}
  </script>
</body>
</html>`;

const OBS_PRODUCT_CARD_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <title>OmniGrid Studio — Produkt-Spotlight-Karte</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100vw; height: 100vh; background: transparent; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif; color: #f8fafc; overflow: hidden; }
    .pc-card {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 22px 24px;
      background: linear-gradient(155deg, rgba(14, 18, 26, 0.95), rgba(22, 28, 40, 0.93));
      border: 1px solid rgba(212, 175, 55, 0.45);
      border-top: 4px solid #d4af37;
      border-radius: 14px;
      box-shadow: 0 18px 42px rgba(0, 0, 0, 0.58), inset 0 1px 0 rgba(255, 255, 255, 0.08);
      transition: opacity 0.35s ease, transform 0.35s ease;
    }
    .pc-card.hidden { opacity: 0; transform: translateY(14px); pointer-events: none; }
    .pc-kicker { font-size: 10.5px; font-weight: 800; letter-spacing: 0.16em; text-transform: uppercase; color: #e2c779; }
    .pc-title { font-family: Georgia, "Times New Roman", serif; font-size: 26px; font-weight: 700; color: #ffffff; margin-top: 5px; line-height: 1.15; }
    .pc-sub { font-size: 13px; color: #cbd5e1; margin-top: 4px; }
    .pc-list { list-style: none; display: flex; flex-direction: column; gap: 9px; margin: 14px 0; }
    .pc-list li { display: flex; align-items: flex-start; gap: 10px; font-size: 13.5px; color: #f1f5f9; line-height: 1.3; }
    .pc-check { width: 18px; height: 18px; border-radius: 50%; flex-shrink: 0; background: rgba(212, 175, 55, 0.18); border: 1px solid #d4af37; color: #f5e6b3; display: inline-flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 900; margin-top: 1px; }
    .pc-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding-top: 12px; border-top: 1px solid rgba(255, 255, 255, 0.10); }
    .pc-price { font-size: 14px; font-weight: 800; color: #0f172a; background: linear-gradient(90deg, #e2c779, #d4af37); padding: 6px 14px; border-radius: 999px; letter-spacing: 0.04em; }
    .pc-url { font-size: 12px; font-weight: 600; color: #cbd5e1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  </style>
</head>
<body>
  <div class="pc-card" id="pcCard">
    <div>
      <div class="pc-kicker">PRODUKT-HIGHLIGHTS</div>
      <div class="pc-title" id="pcTitle">Studio Pro Series X</div>
      <div class="pc-sub" id="pcSub">Präzision, Design &amp; Leistung — Live Keynote</div>
      <ul class="pc-list" id="pcList"></ul>
    </div>
    <div class="pc-foot">
      <div class="pc-price" id="pcPrice">AB 299 € • NEU</div>
      <div class="pc-url" id="pcUrl">shop.beispiel.de/launch</div>
    </div>
  </div>
  <script>
    function renderCard(d) {
      if (!d) return;
      const card = document.getElementById('pcCard');
      card.classList.toggle('hidden', d.prodShowCard === false);
      document.getElementById('pcTitle').textContent = d.prodName || 'Studio Pro Series X';
      document.getElementById('pcSub').textContent = d.prodTagline || '';
      document.getElementById('pcPrice').textContent = d.prodPriceBadge || 'LIVE';
      document.getElementById('pcUrl').textContent = d.prodPromoUrl || '';
      const list = document.getElementById('pcList');
      list.innerHTML = '';
      const hl = Array.isArray(d.prodHighlights) && d.prodHighlights.length ? d.prodHighlights : ['Premium Verarbeitung', 'Sofort einsatzbereit'];
      hl.forEach((txt) => {
        const li = document.createElement('li');
        const ic = document.createElement('span');
        ic.className = 'pc-check';
        ic.textContent = '✓';
        const sp = document.createElement('span');
        sp.textContent = txt;
        li.appendChild(ic);
        li.appendChild(sp);
        list.appendChild(li);
      });
    }
    fetch('/api/game-stats').then((r) => (r.ok ? r.json() : null)).then(renderCard).catch(() => {});
    try {
      const ws = new WebSocket('ws://' + location.host);
      ws.onmessage = (ev) => { try { const p = JSON.parse(ev.data); if (p.type === 'game-stats') renderCard(p.data); } catch (e) {} };
    } catch (e) {}
  </script>
</body>
</html>`;

const OBS_DJ_STAGE_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <title>OmniGrid Studio — DJ Stream 36-Band Audio-EQ Bühne</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100vw; height: 100vh; background: transparent; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #f8fafc; overflow: hidden; }
    .dj-stage {
      position: relative;
      width: 100vw;
      height: 100vh;
      --dj-p: #00e5ff;
      --dj-s: #ff2a6d;
      --dj-t: #c084fc;
      --dj-bg: rgba(7, 10, 22, 0.88);
    }
    .dj-stage.scheme-sunset_house { --dj-p: #ff5e3a; --dj-s: #fbbf24; --dj-t: #ec4899; --dj-bg: rgba(20, 8, 16, 0.88); }
    .dj-stage.scheme-techno_mono { --dj-p: #f8fafc; --dj-s: #ef4444; --dj-t: #94a3b8; --dj-bg: rgba(8, 8, 10, 0.92); }
    .dj-stage.scheme-acid_rave { --dj-p: #a3e635; --dj-s: #a855f7; --dj-t: #22d3ee; --dj-bg: rgba(8, 14, 16, 0.90); }
    .dj-stage.scheme-ibiza_gold { --dj-p: #f5c542; --dj-s: #2dd4bf; --dj-t: #fde68a; --dj-bg: rgba(8, 16, 28, 0.88); }
    #djEqCanvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
    .dj-hud {
      position: absolute;
      left: 28px;
      right: 28px;
      bottom: 14px;
      height: 58px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 18px;
      padding: 0 20px;
      background: var(--dj-bg);
      border: 1.5px solid var(--dj-p);
      border-radius: 12px;
      box-shadow: 0 0 24px color-mix(in srgb, var(--dj-p) 42%, transparent), inset 0 0 18px color-mix(in srgb, var(--dj-s) 20%, transparent);
    }
    .dj-left { display: flex; align-items: center; gap: 14px; min-width: 0; }
    .dj-name { font-size: 18px; font-weight: 900; letter-spacing: 0.1em; text-transform: uppercase; color: #ffffff; text-shadow: 0 0 12px var(--dj-p); white-space: nowrap; }
    .dj-set { font-size: 13px; font-weight: 600; color: #cbd5e1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .dj-right { display: flex; align-items: center; gap: 10px; }
    .dj-pill { font-size: 11px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; padding: 5px 12px; border-radius: 999px; border: 1px solid var(--dj-s); background: color-mix(in srgb, var(--dj-s) 18%, transparent); color: #ffffff; white-space: nowrap; }
    .dj-pill.bpm { border-color: var(--dj-p); background: color-mix(in srgb, var(--dj-p) 18%, transparent); }
    .dj-ticker { font-size: 12px; color: #e2e8f0; max-width: 440px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  </style>
</head>
<body>
  <div class="dj-stage scheme-cyber_club" id="djStage">
    <canvas id="djEqCanvas"></canvas>
    <div class="dj-hud">
      <div class="dj-left">
        <div class="dj-name" id="djName">DJ LIVE SET</div>
        <div class="dj-set" id="djSet">Midnight Club Session Vol. 1</div>
      </div>
      <div class="dj-ticker" id="djTicker">LIVE IN THE MIX</div>
      <div class="dj-right">
        <span class="dj-pill" id="djGenre">MELODIC TECHNO</span>
        <span class="dj-pill bpm" id="djBpm">128 BPM</span>
      </div>
    </div>
  </div>
  <script>
    const stageEl = document.getElementById('djStage');
    const canvas = document.getElementById('djEqCanvas');
    const ctx = canvas.getContext('2d');
    const SCHEMES = {
      cyber_club: ['#00e5ff', '#ff2a6d', '#c084fc'],
      sunset_house: ['#ff5e3a', '#fbbf24', '#ec4899'],
      techno_mono: ['#f8fafc', '#ef4444', '#94a3b8'],
      acid_rave: ['#a3e635', '#a855f7', '#22d3ee'],
      ibiza_gold: ['#f5c542', '#2dd4bf', '#fde68a']
    };
    let curScheme = 'cyber_club';
    let bpm = 128;
    let musicPlaying = false;
    let liveEq = null;
    let liveEqAt = 0;
    const smoothBars = new Float32Array(36);

    function applyDjState(d) {
      if (!d) return;
      curScheme = SCHEMES[d.djColorScheme] ? d.djColorScheme : 'cyber_club';
      stageEl.className = 'dj-stage scheme-' + curScheme;
      document.getElementById('djName').textContent = d.djName || 'DJ LIVE SET';
      document.getElementById('djSet').textContent = d.djSetTitle || '';
      document.getElementById('djGenre').textContent = d.djGenre || 'CLUB MIX';
      bpm = Math.max(60, Math.min(220, Number(d.djBpm || 128)));
      document.getElementById('djBpm').textContent = bpm + ' BPM';
      if (d.djTickerText) document.getElementById('djTicker').textContent = d.djTickerText;
    }

    function tick(now) {
      requestAnimationFrame(tick);
      const w = window.innerWidth, h = window.innerHeight;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      ctx.clearRect(0, 0, w, h);
      const cols = SCHEMES[curScheme] || SCHEMES.cyber_club;
      const fresh = liveEq && (now - liveEqAt) < 1500;
      const fft = fresh && Array.isArray(liveEq.bands) && liveEq.bands.length >= 18 ? liveEq.bands : null;
      const obsLv = fresh && typeof liveEq.level === 'number' ? liveEq.level : 0;
      const beatPhase = (now / 1000) * (bpm / 60) * Math.PI * 2;
      const beatPulse = Math.pow(Math.max(0, Math.sin(beatPhase * 0.5)), 4);

      const barCount = 36;
      const padX = 32;
      const usableW = w - padX * 2;
      const gap = 8;
      const barW = Math.max(6, (usableW - gap * (barCount - 1)) / barCount);
      const baseY = h - 78;
      const maxBarH = Math.max(40, h - 92);

      const hasLiveSignal = (fft && fft.some((v) => v >= 0.015)) || (fresh && obsLv >= 0.012);
      let avgEnergy = 0;
      for (let i = 0; i < barCount; i++) {
        const distMid = Math.abs(i - (barCount - 1) / 2) / ((barCount - 1) / 2);
        const bandIdx = Math.min(17, Math.floor(distMid * 17));
        let target = 0.04;
        if (fft && hasLiveSignal) {
          target = fft[bandIdx] < 0.015 ? 0.04 : Math.max(0.05, fft[bandIdx]);
        } else if (fresh && obsLv >= 0.012) {
          const side = i < barCount / 2 ? (liveEq.left ?? obsLv) : (liveEq.right ?? obsLv);
          if (side < 0.012) {
            target = 0.04;
          } else {
            const shape = (1 - distMid * 0.42) * (0.45 + 0.55 * Math.abs(Math.sin(now * 0.012 + i * 0.65) * Math.cos(now * 0.007 - i * 0.28)));
            target = Math.max(0.06, Math.min(1, side * shape * 1.35));
          }
        } else if (musicPlaying) {
          const wave = Math.abs(Math.sin(now * 0.005 + i * 0.45) * Math.cos(now * 0.0028 - i * 0.22));
          target = 0.14 + wave * (0.55 + beatPulse * 0.35) * (1 - distMid * 0.35);
        }
        smoothBars[i] += (target - smoothBars[i]) * 0.3;
        avgEnergy += smoothBars[i];
      }
      avgEnergy /= barCount;

      // Pulsing bass glow along bottom floor
      const gradFloor = ctx.createLinearGradient(0, baseY - 40, 0, baseY + 12);
      gradFloor.addColorStop(0, 'rgba(0,0,0,0)');
      gradFloor.addColorStop(1, cols[0]);
      ctx.globalAlpha = 0.16 + avgEnergy * 0.42;
      ctx.fillStyle = gradFloor;
      ctx.fillRect(padX, baseY - 40, usableW, 52);

      const barGrad = ctx.createLinearGradient(0, baseY, 0, baseY - maxBarH);
      barGrad.addColorStop(0, cols[0]);
      barGrad.addColorStop(0.58, cols[1]);
      barGrad.addColorStop(1, cols[2]);
      ctx.globalAlpha = 0.94;
      ctx.fillStyle = barGrad;

      for (let i = 0; i < barCount; i++) {
        const bh = Math.max(4, smoothBars[i] * maxBarH);
        const x = padX + i * (barW + gap);
        ctx.fillRect(x, baseY - bh, barW, bh);
        // Peak cap
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x, baseY - bh - 4, barW, 2.5);
        ctx.fillStyle = barGrad;
      }
      ctx.globalAlpha = 1;
    }
    requestAnimationFrame(tick);

    fetch('/api/game-stats').then((r) => (r.ok ? r.json() : null)).then(applyDjState).catch(() => {});
    function connectDjStageWs() {
      try {
        const ws = new WebSocket('ws://' + location.host);
        ws.onmessage = (ev) => {
          try {
            const p = JSON.parse(ev.data);
            if (p.type === 'game-stats') applyDjState(p.data);
            else if (p.type === 'spotify' && p.data) {
              musicPlaying = Boolean(p.data.playing) && Boolean(p.data.title);
              if (p.data.title) {
                document.getElementById('djTicker').textContent = '🎵 ' + p.data.title + (p.data.artist ? ' — ' + p.data.artist : '');
              }
            } else if (p.type === 'audio-eq' && p.data) {
              liveEq = p.data;
              liveEqAt = performance.now();
            }
          } catch (e) {}
        };
        ws.onclose = () => setTimeout(connectDjStageWs, 2000);
      } catch (e) {}
    }
    connectDjStageWs();
  </script>
</body>
</html>`;

const OBS_DJ_NOWPLAYING_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <title>OmniGrid Studio — DJ Stream Vinyl &amp; BPM Deck</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100vw; height: 100vh; background: transparent; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #f8fafc; overflow: hidden; }
    .dj-deck {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 14px 18px;
      --dj-p: #00e5ff;
      --dj-s: #ff2a6d;
      --dj-t: #c084fc;
      background: linear-gradient(135deg, rgba(8, 11, 24, 0.94), rgba(16, 10, 28, 0.94));
      border: 2px solid var(--dj-p);
      border-radius: 16px;
      box-shadow: 0 0 24px color-mix(in srgb, var(--dj-p) 45%, transparent);
    }
    .dj-deck.scheme-sunset_house { --dj-p: #ff5e3a; --dj-s: #fbbf24; --dj-t: #ec4899; }
    .dj-deck.scheme-techno_mono { --dj-p: #f8fafc; --dj-s: #ef4444; --dj-t: #94a3b8; }
    .dj-deck.scheme-acid_rave { --dj-p: #a3e635; --dj-s: #a855f7; --dj-t: #22d3ee; }
    .dj-deck.scheme-ibiza_gold { --dj-p: #f5c542; --dj-s: #2dd4bf; --dj-t: #fde68a; }
    .dj-vinyl {
      width: 88px;
      height: 88px;
      border-radius: 50%;
      flex-shrink: 0;
      background: radial-gradient(circle, var(--dj-s) 0 18%, #090d16 19% 25%, #161e2e 26% 30%, #090d16 31% 52%, #1e293b 53% 56%, #090d16 57% 100%);
      border: 2.5px solid var(--dj-p);
      box-shadow: 0 0 18px color-mix(in srgb, var(--dj-p) 65%, transparent);
      display: flex;
      align-items: center;
      justify-content: center;
      animation: djSpin 3.2s linear infinite;
    }
    .dj-vinyl.paused { animation-play-state: paused; }
    .dj-vinyl-dot { width: 14px; height: 14px; border-radius: 50%; background: #ffffff; box-shadow: 0 0 8px var(--dj-p); }
    @keyframes djSpin { to { transform: rotate(360deg); } }
    .dj-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 5px; }
    .dj-top-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .dj-kicker { font-size: 10.5px; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; color: var(--dj-p); }
    .dj-bpm-tag { font-size: 11px; font-weight: 900; padding: 2px 9px; border-radius: 999px; background: color-mix(in srgb, var(--dj-s) 22%, transparent); border: 1px solid var(--dj-s); color: #ffffff; }
    .dj-track { font-size: 18px; font-weight: 900; color: #ffffff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .dj-artist { font-size: 12.5px; color: #cbd5e1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .dj-mini-eq { display: flex; align-items: flex-end; gap: 4px; height: 22px; margin-top: 3px; }
    .dj-mini-bar { flex: 1; border-radius: 2px 2px 0 0; background: linear-gradient(180deg, var(--dj-s), var(--dj-p)); height: 20%; transition: height 0.06s linear; }
  </style>
</head>
<body>
  <div class="dj-deck scheme-cyber_club" id="djDeck">
    <div class="dj-vinyl" id="djVinyl"><div class="dj-vinyl-dot"></div></div>
    <div class="dj-info">
      <div class="dj-top-row">
        <span class="dj-kicker" id="djDeckGenre">MELODIC TECHNO</span>
        <span class="dj-bpm-tag" id="djDeckBpm">128 BPM</span>
      </div>
      <div class="dj-track" id="djDeckTrack">Midnight Club Session Vol. 1</div>
      <div class="dj-artist" id="djDeckArtist">DJ LIVE SET</div>
      <div class="dj-mini-eq" id="djMiniEq"></div>
    </div>
  </div>
  <script>
    const deck = document.getElementById('djDeck');
    const vinyl = document.getElementById('djVinyl');
    const miniEq = document.getElementById('djMiniEq');
    for (let i = 0; i < 14; i++) {
      const b = document.createElement('div');
      b.className = 'dj-mini-bar';
      miniEq.appendChild(b);
    }
    let hasSpotifyTrack = false;
    let musicPlaying = false;
    let liveEq = null;
    let liveEqAt = 0;

    function applyDeck(d) {
      if (!d) return;
      deck.className = 'dj-deck scheme-' + (d.djColorScheme || 'cyber_club');
      document.getElementById('djDeckGenre').textContent = d.djGenre || 'CLUB MIX';
      const bpm = Math.max(60, Math.min(220, Number(d.djBpm || 128)));
      document.getElementById('djDeckBpm').textContent = bpm + ' BPM';
      vinyl.style.animationDuration = (60 / bpm * 4).toFixed(2) + 's';
      if (!hasSpotifyTrack) {
        document.getElementById('djDeckTrack').textContent = d.djSetTitle || 'LIVE SET';
        document.getElementById('djDeckArtist').textContent = d.djName || 'DJ LIVE SET';
      }
    }

    function tickMini(now) {
      requestAnimationFrame(tickMini);
      const bars = miniEq.children;
      const fresh = liveEq && (now - liveEqAt) < 1500;
      const fft = fresh && Array.isArray(liveEq.bands) && liveEq.bands.length >= 14 ? liveEq.bands : null;
      const obsLv = fresh && typeof liveEq.level === 'number' ? liveEq.level : 0;
      const isActive = fresh ? (obsLv >= 0.012) : musicPlaying;
      vinyl.classList.toggle('paused', !isActive);
      for (let i = 0; i < bars.length; i++) {
        let h = 10;
        if (fft) h = fft[i] < 0.015 ? 10 : Math.max(10, Math.min(100, Math.round(fft[i] * 100)));
        else if (fresh && obsLv >= 0.012) h = Math.max(10, Math.min(100, Math.round(12 + obsLv * (0.45 + 0.55 * Math.abs(Math.sin(now * 0.014 + i * 0.7))) * 96)));
        else if (musicPlaying) h = Math.round(18 + Math.abs(Math.sin(now * 0.006 + i * 0.55)) * 74);
        bars[i].style.height = h + '%';
      }
    }
    requestAnimationFrame(tickMini);

    fetch('/api/game-stats').then((r) => (r.ok ? r.json() : null)).then(applyDeck).catch(() => {});
    function connectDjDeckWs() {
      try {
        const ws = new WebSocket('ws://' + location.host);
        ws.onmessage = (ev) => {
          try {
            const p = JSON.parse(ev.data);
            if (p.type === 'game-stats') applyDeck(p.data);
            else if (p.type === 'spotify' && p.data) {
              musicPlaying = Boolean(p.data.playing) && Boolean(p.data.title);
              if (p.data.title) {
                hasSpotifyTrack = true;
                document.getElementById('djDeckTrack').textContent = p.data.title;
                document.getElementById('djDeckArtist').textContent = p.data.artist || '';
              }
            } else if (p.type === 'audio-eq' && p.data) {
              liveEq = p.data;
              liveEqAt = performance.now();
            }
          } catch (e) {}
        };
        ws.onclose = () => setTimeout(connectDjDeckWs, 2000);
      } catch (e) {}
    }
    connectDjDeckWs();
  </script>
</body>
</html>`;

const OBS_PODCAST_DESK_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <title>OmniGrid Studio — Podcast Broadcast Desk</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100vw; height: 100vh; background: transparent; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #f8fafc; overflow: hidden; }
    .pod-desk {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      padding: 12px 24px 16px;
    }
    .pod-shell {
      background: linear-gradient(135deg, rgba(10, 12, 20, 0.96), rgba(20, 23, 34, 0.95));
      border: 1.5px solid rgba(239, 68, 68, 0.55);
      border-left: 6px solid #ef4444;
      border-radius: 12px;
      box-shadow: 0 14px 40px rgba(0, 0, 0, 0.65);
      overflow: hidden;
    }
    .pod-main {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      padding: 14px 20px;
    }
    .pod-left { flex: 1; min-width: 0; }
    .pod-meta { display: flex; align-items: center; gap: 10px; margin-bottom: 5px; }
    .pod-onair {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 10.5px;
      font-weight: 900;
      letter-spacing: 0.14em;
      padding: 3px 9px;
      border-radius: 999px;
      background: #ef4444;
      color: #ffffff;
    }
    .pod-dot { width: 7px; height: 7px; border-radius: 50%; background: #ffffff; animation: podPulse 1.3s ease-in-out infinite; }
    @keyframes podPulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
    .pod-show { font-size: 11.5px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: #fca5a5; }
    .pod-ep { font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 6px; background: rgba(255,255,255,0.08); color: #e2e8f0; }
    .pod-topic { font-size: 22px; font-weight: 900; color: #ffffff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; letter-spacing: -0.01em; }
    .pod-hosts { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
    .pod-host {
      padding: 7px 13px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(148, 163, 184, 0.25);
      transition: all 0.22s ease;
      min-width: 112px;
    }
    .pod-host.active {
      background: linear-gradient(135deg, rgba(239, 68, 68, 0.28), rgba(244, 63, 94, 0.18));
      border-color: #ef4444;
      box-shadow: 0 0 18px rgba(239, 68, 68, 0.35);
      transform: translateY(-2px);
    }
    .pod-host-name { font-size: 13px; font-weight: 800; color: #ffffff; display: flex; align-items: center; gap: 5px; }
    .pod-host-role { font-size: 10.5px; color: #94a3b8; margin-top: 1px; }
    .pod-host.active .pod-host-role { color: #fecaca; }
    .pod-ticker {
      padding: 6px 20px;
      background: rgba(0, 0, 0, 0.38);
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      font-size: 11.5px;
      color: #cbd5e1;
      letter-spacing: 0.03em;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  </style>
</head>
<body>
  <div class="pod-desk">
    <div class="pod-shell">
      <div class="pod-main">
        <div class="pod-left">
          <div class="pod-meta">
            <span class="pod-onair"><span class="pod-dot"></span>ON AIR</span>
            <span class="pod-show" id="podShow">STUDIO TALK PODCAST</span>
            <span class="pod-ep" id="podEp">EP. 42</span>
          </div>
          <div class="pod-topic" id="podTopic">KI, Creator Economy &amp; Streaming-Zukunft 2026</div>
        </div>
        <div class="pod-hosts" id="podHosts"></div>
      </div>
      <div class="pod-ticker" id="podTicker">LIVE PODCAST • Fragen im Chat mit !ask</div>
    </div>
  </div>
  <script>
    function applyPodcast(d) {
      if (!d) return;
      document.getElementById('podShow').textContent = d.podShowTitle || 'STUDIO TALK PODCAST';
      document.getElementById('podEp').textContent = d.podEpisode || 'LIVE';
      document.getElementById('podTopic').textContent = d.podTopic || '';
      document.getElementById('podTicker').textContent = d.podTickerText || '';
      const hostsEl = document.getElementById('podHosts');
      hostsEl.innerHTML = '';
      const hosts = Array.isArray(d.podHosts) ? d.podHosts : [];
      const activeIdx = Math.max(0, Number(d.podActiveSpeakerIdx || 0));
      hosts.forEach((h, idx) => {
        const div = document.createElement('div');
        div.className = 'pod-host' + (idx === activeIdx ? ' active' : '');
        const n = document.createElement('div');
        n.className = 'pod-host-name';
        n.textContent = (idx === activeIdx ? '🎙️ ' : '') + (h.name || 'Host');
        const r = document.createElement('div');
        r.className = 'pod-host-role';
        r.textContent = h.role || 'Sprecher';
        div.appendChild(n);
        div.appendChild(r);
        hostsEl.appendChild(div);
      });
    }
    fetch('/api/game-stats').then((r) => (r.ok ? r.json() : null)).then(applyPodcast).catch(() => {});
    try {
      const ws = new WebSocket('ws://' + location.host);
      ws.onmessage = (ev) => {
        try {
          const p = JSON.parse(ev.data);
          if (p.type === 'game-stats') applyPodcast(p.data);
        } catch (e) {}
      };
    } catch (e) {}
  </script>
</body>
</html>`;

const OBS_PODCAST_GUEST_BAR_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <title>OmniGrid Studio — Podcast Active Speaker Bar</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100vw; height: 100vh; background: transparent; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #ffffff; overflow: hidden; display: flex; align-items: center; padding: 10px; }
    .guest-bar {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      padding: 14px 20px;
      background: linear-gradient(135deg, rgba(12, 14, 22, 0.96), rgba(24, 18, 28, 0.95));
      border: 1.5px solid rgba(239, 68, 68, 0.6);
      border-left: 5px solid #ef4444;
      border-radius: 12px;
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.58);
      transition: opacity 0.25s ease, transform 0.25s ease;
    }
    .guest-bar.hidden { opacity: 0; transform: translateY(14px); pointer-events: none; }
    .guest-kicker { font-size: 10px; font-weight: 900; letter-spacing: 0.16em; text-transform: uppercase; color: #f87171; }
    .guest-name { font-size: 22px; font-weight: 900; color: #ffffff; margin-top: 2px; }
    .guest-role { font-size: 12.5px; color: #cbd5e1; margin-top: 1px; }
    .guest-badge { font-size: 11px; font-weight: 900; padding: 5px 12px; border-radius: 999px; background: rgba(239, 68, 68, 0.2); border: 1px solid #ef4444; color: #fecaca; white-space: nowrap; }
  </style>
</head>
<body>
  <div class="guest-bar" id="guestBar">
    <div>
      <div class="guest-kicker" id="guestShow">STUDIO TALK PODCAST</div>
      <div class="guest-name" id="guestName">Tobi</div>
      <div class="guest-role" id="guestRole">Host</div>
    </div>
    <div class="guest-badge">🎙️ AM MIKRO</div>
  </div>
  <script>
    function applyGuest(d) {
      if (!d) return;
      const bar = document.getElementById('guestBar');
      bar.classList.toggle('hidden', d.podShowGuestBar === false);
      const hosts = Array.isArray(d.podHosts) ? d.podHosts : [];
      const idx = Math.max(0, Math.min(Number(d.podActiveSpeakerIdx || 0), Math.max(0, hosts.length - 1)));
      const cur = hosts[idx] || { name: 'Host', role: 'Sprecher' };
      document.getElementById('guestShow').textContent = (d.podShowTitle || 'PODCAST') + (d.podEpisode ? ' • ' + d.podEpisode : '');
      document.getElementById('guestName').textContent = cur.name || 'Host';
      document.getElementById('guestRole').textContent = cur.role || 'Sprecher';
    }
    fetch('/api/game-stats').then((r) => (r.ok ? r.json() : null)).then(applyGuest).catch(() => {});
    try {
      const ws = new WebSocket('ws://' + location.host);
      ws.onmessage = (ev) => {
        try {
          const p = JSON.parse(ev.data);
          if (p.type === 'game-stats') applyGuest(p.data);
        } catch (e) {}
      };
    } catch (e) {}
  </script>
</body>
</html>`;

const OBS_COOKING_HUD_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <title>OmniGrid Studio — Cooking &amp; IRL HUD</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100vw; height: 100vh; background: transparent; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #fefce8; overflow: hidden; padding: 10px; }
    .cook-hud {
      --ck-accent: #f97316;
      --ck-soft: #fed7aa;
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      background: linear-gradient(135deg, rgba(20, 15, 12, 0.95), rgba(32, 22, 16, 0.94));
      border: 1.5px solid color-mix(in srgb, var(--ck-accent) 60%, transparent);
      border-left: 6px solid var(--ck-accent);
      border-radius: 14px;
      padding: 14px 18px 10px;
      box-shadow: 0 14px 36px rgba(0, 0, 0, 0.55);
    }
    .cook-hud.mode-irl {
      --ck-accent: #10b981;
      --ck-soft: #a7f3d0;
      background: linear-gradient(135deg, rgba(10, 20, 22, 0.95), rgba(14, 28, 32, 0.94));
    }
    .cook-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .cook-badges { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .cook-pill { font-size: 10.5px; font-weight: 900; letter-spacing: 0.12em; text-transform: uppercase; padding: 3px 10px; border-radius: 999px; background: color-mix(in srgb, var(--ck-accent) 22%, transparent); border: 1px solid var(--ck-accent); color: var(--ck-soft); }
    .cook-loc { font-size: 12px; font-weight: 700; color: #e2e8f0; }
    .cook-right { display: flex; align-items: center; gap: 10px; }
    .cook-timer { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 18px; font-weight: 900; padding: 4px 12px; border-radius: 8px; background: rgba(0,0,0,0.45); border: 1px solid var(--ck-accent); color: #ffffff; }
    .cook-clock { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 13px; font-weight: 700; color: var(--ck-soft); }
    .cook-title { font-size: 21px; font-weight: 900; color: #ffffff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 4px; }
    .cook-step { font-size: 13px; color: var(--ck-soft); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .cook-ticker { font-size: 11px; color: #cbd5e1; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  </style>
</head>
<body>
  <div class="cook-hud" id="cookHud">
    <div>
      <div class="cook-top">
        <div class="cook-badges">
          <span class="cook-pill" id="cookModePill">🍳 COOKING</span>
          <span class="cook-loc" id="cookLoc">📍 Studio-Küche</span>
        </div>
        <div class="cook-right">
          <span class="cook-timer" id="cookTimer">06:30</span>
          <span class="cook-clock" id="cookClock">12:00</span>
        </div>
      </div>
      <div class="cook-title" id="cookTitle">Hausgemachte Ramen Bowl</div>
      <div class="cook-step" id="cookStep">Schritt 1/4: Brühe ansetzen</div>
    </div>
    <div class="cook-ticker" id="cookTicker">LIVE IN DER KÜCHE • !rezept • !zutaten • !timer</div>
  </div>
  <script>
    let timerBaseSec = 390;
    let timerRunning = false;
    let timerStartedAt = 0;

    function fmtTime(sec) {
      const s = Math.max(0, Math.floor(sec));
      const m = Math.floor(s / 60);
      const r = s % 60;
      return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
    }

    function applyCook(d) {
      if (!d) return;
      const isIrl = d.cookMode === 'irl';
      const hud = document.getElementById('cookHud');
      hud.classList.toggle('mode-irl', isIrl);
      document.getElementById('cookModePill').textContent = isIrl ? '🌍 IRL / TRAVEL' : '🍳 COOKING';
      document.getElementById('cookLoc').textContent = '📍 ' + (d.cookLocation || 'Unterwegs');
      document.getElementById('cookTitle').textContent = d.cookDishOrTitle || '';
      document.getElementById('cookTicker').textContent = d.cookTickerText || '';
      const steps = Array.isArray(d.cookSteps) ? d.cookSteps : [];
      const idx = Math.max(0, Math.min(Number(d.cookActiveStepIdx || 0), Math.max(0, steps.length - 1)));
      const prefix = isIrl ? 'Stopp ' : 'Schritt ';
      document.getElementById('cookStep').textContent = steps.length ? (prefix + (idx + 1) + '/' + steps.length + ': ' + steps[idx]) : '';
      timerBaseSec = Math.max(0, Number(d.cookTimerSec || 0));
      timerRunning = Boolean(d.cookTimerRunning);
      timerStartedAt = Number(d.cookTimerStartedAt || 0);
    }

    function tickClock() {
      const now = new Date();
      document.getElementById('cookClock').textContent = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
      let rem = timerBaseSec;
      if (timerRunning && timerStartedAt > 0) {
        rem = Math.max(0, timerBaseSec - Math.floor((Date.now() - timerStartedAt) / 1000));
      }
      const el = document.getElementById('cookTimer');
      el.textContent = (timerRunning ? '⏱ ' : '⏸ ') + fmtTime(rem);
    }
    setInterval(tickClock, 400);
    tickClock();

    fetch('/api/game-stats').then((r) => (r.ok ? r.json() : null)).then(applyCook).catch(() => {});
    try {
      const ws = new WebSocket('ws://' + location.host);
      ws.onmessage = (ev) => {
        try {
          const p = JSON.parse(ev.data);
          if (p.type === 'game-stats') applyCook(p.data);
        } catch (e) {}
      };
    } catch (e) {}
  </script>
</body>
</html>`;

const OBS_COOKING_CARD_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <title>OmniGrid Studio — Cooking Zutaten &amp; IRL Checkliste</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100vw; height: 100vh; background: transparent; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #fefce8; overflow: hidden; padding: 12px; }
    .cook-card {
      --ck-accent: #f97316;
      --ck-soft: #fed7aa;
      width: 100%;
      height: 100%;
      background: linear-gradient(155deg, rgba(20, 15, 12, 0.96), rgba(32, 22, 16, 0.95));
      border: 1.5px solid color-mix(in srgb, var(--ck-accent) 60%, transparent);
      border-radius: 16px;
      padding: 18px 20px;
      box-shadow: 0 18px 42px rgba(0, 0, 0, 0.58);
      display: flex;
      flex-direction: column;
      transition: opacity 0.25s ease, transform 0.25s ease;
    }
    .cook-card.mode-irl {
      --ck-accent: #10b981;
      --ck-soft: #a7f3d0;
      background: linear-gradient(155deg, rgba(10, 20, 22, 0.96), rgba(14, 28, 32, 0.95));
    }
    .cook-card.hidden { opacity: 0; transform: scale(0.95); pointer-events: none; }
    .cc-kicker { font-size: 10.5px; font-weight: 900; letter-spacing: 0.14em; text-transform: uppercase; color: var(--ck-accent); }
    .cc-title { font-size: 19px; font-weight: 900; color: #ffffff; margin-top: 3px; }
    .cc-list { list-style: none; margin-top: 14px; display: flex; flex-direction: column; gap: 9px; flex: 1; overflow: hidden; }
    .cc-item { display: flex; align-items: flex-start; gap: 9px; font-size: 13.5px; color: #f1f5f9; line-height: 1.35; }
    .cc-dot { color: var(--ck-accent); font-weight: 900; flex-shrink: 0; }
  </style>
</head>
<body>
  <div class="cook-card" id="cookCard">
    <div class="cc-kicker" id="ccKicker">🥕 ZUTATEN &amp; VORBEREITUNG</div>
    <div class="cc-title" id="ccTitle">Hausgemachte Ramen Bowl</div>
    <ul class="cc-list" id="ccList"></ul>
  </div>
  <script>
    function applyCard(d) {
      if (!d) return;
      const isIrl = d.cookMode === 'irl';
      const card = document.getElementById('cookCard');
      card.classList.toggle('mode-irl', isIrl);
      card.classList.toggle('hidden', d.cookShowCard === false);
      document.getElementById('ccKicker').textContent = isIrl ? '🎒 IRL CHECKLISTE / ROUTE' : '🥕 ZUTATEN & VORBEREITUNG';
      document.getElementById('ccTitle').textContent = d.cookDishOrTitle || '';
      const list = document.getElementById('ccList');
      list.innerHTML = '';
      const items = Array.isArray(d.cookIngredients) ? d.cookIngredients : [];
      items.forEach((txt) => {
        const li = document.createElement('li');
        li.className = 'cc-item';
        const dot = document.createElement('span');
        dot.className = 'cc-dot';
        dot.textContent = isIrl ? '▸' : '✦';
        const sp = document.createElement('span');
        sp.textContent = txt;
        li.appendChild(dot);
        li.appendChild(sp);
        list.appendChild(li);
      });
    }
    fetch('/api/game-stats').then((r) => (r.ok ? r.json() : null)).then(applyCard).catch(() => {});
    try {
      const ws = new WebSocket('ws://' + location.host);
      ws.onmessage = (ev) => {
        try {
          const p = JSON.parse(ev.data);
          if (p.type === 'game-stats') applyCard(p.data);
        } catch (e) {}
      };
    } catch (e) {}
  </script>
</body>
</html>`;

const OBS_VAL_BAR_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <title>OmniGrid Valorant Rank &amp; Match Bar</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { background: transparent; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #ece8e1; overflow: hidden; }
    .val-bar {
      width: 550px;
      padding: 12px 16px;
      background: linear-gradient(135deg, rgba(15, 25, 35, 0.96) 0%, rgba(19, 28, 39, 0.95) 65%, rgba(45, 16, 22, 0.94) 100%);
      border: 1.5px solid #ff4655;
      clip-path: polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 14px 100%, 0 calc(100% - 14px));
      box-shadow: 0 0 28px rgba(255, 70, 85, 0.28);
      display: grid;
      grid-template-columns: 1.35fr 1fr 1fr;
      gap: 12px;
      align-items: center;
    }
    .val-rank-lbl { font-size: 10px; font-weight: 800; letter-spacing: 0.12em; color: #ff6b78; text-transform: uppercase; }
    .val-rank-name { font-size: 18px; font-weight: 900; letter-spacing: 0.04em; text-transform: uppercase; color: #ece8e1; }
    .val-rr-track { height: 6px; background: rgba(236, 232, 225, 0.14); margin-top: 5px; overflow: hidden; }
    .val-rr-fill { height: 100%; background: linear-gradient(90deg, #ff4655, #ff8b94); transition: width 0.3s ease; }
    .val-box { padding: 7px 10px; background: rgba(255, 255, 255, 0.04); border-left: 2.5px solid #ff4655; }
    .val-box-lbl { font-size: 9.5px; font-weight: 800; letter-spacing: 0.1em; color: #94a3b8; text-transform: uppercase; }
    .val-box-val { font-size: 16px; font-weight: 900; color: #ece8e1; margin-top: 2px; }
    .val-sub { font-size: 11px; color: #cbd5e1; margin-top: 2px; }
  </style>
</head>
<body>
  <div class="val-bar" id="valBar">
    <div>
      <div class="val-rank-lbl" id="valAgentMap">JETT • ASCENT</div>
      <div class="val-rank-name"><span id="valRank">DIAMOND II</span> <span id="valRrText" style="font-size: 13px; color: #ff6b78;">62 RR</span></div>
      <div class="val-rr-track"><div class="val-rr-fill" id="valRrFill" style="width: 62%;"></div></div>
    </div>
    <div class="val-box">
      <div class="val-box-lbl">SCORE / KDA</div>
      <div class="val-box-val" id="valScore">7 : 5</div>
      <div class="val-sub" id="valKda">0/0/0 • HS 28%</div>
    </div>
    <div class="val-box">
      <div class="val-box-lbl">SESSION</div>
      <div class="val-box-val" id="valSession">0W - 0L</div>
      <div class="val-sub" id="valRiotId">VALORANT LIVE</div>
    </div>
  </div>
  <script>
    const bar = document.getElementById('valBar');
    function renderVal(d) {
      if (!d) return;
      bar.style.display = d.overlayEnabled === false ? 'none' : '';
      document.getElementById('valAgentMap').textContent = (d.valAgent || 'JETT') + ' • ' + (d.valMap || 'ASCENT');
      document.getElementById('valRank').textContent = d.valRank || 'UNRANKED';
      const rr = Math.max(0, Math.min(100, Number(d.valRr || 0)));
      document.getElementById('valRrText').textContent = rr + ' RR';
      document.getElementById('valRrFill').style.width = rr + '%';
      document.getElementById('valScore').textContent = d.valScore || '0 : 0';
      document.getElementById('valKda').textContent = Number(d.valKills || 0) + '/' + Number(d.valDeaths || 0) + '/' + Number(d.valAssists || 0) + ' • HS ' + Number(d.valHsPercent || 0) + '%';
      document.getElementById('valSession').textContent = Number(d.valWins || 0) + 'W - ' + Number(d.valLosses || 0) + 'L';
      document.getElementById('valRiotId').textContent = d.valRiotId || 'VALORANT LIVE';
    }
    function fetchLatest() { fetch('/api/game-stats').then((r) => (r.ok ? r.json() : null)).then((d) => { if (d) renderVal(d); }).catch(() => {}); }
    function connectWs() {
      const ws = new WebSocket('ws://' + location.host);
      ws.onmessage = (ev) => { try { const p = JSON.parse(ev.data); if (p.type === 'game-stats') renderVal(p.data); } catch (e) {} };
      ws.onclose = () => setTimeout(connectWs, 2000);
    }
    fetchLatest(); connectWs(); setInterval(fetchLatest, 4000);
  </script>
</body>
</html>`;

const OBS_VAL_MAP_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <title>OmniGrid Valorant Anti-Snipe Radar Cover</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100%; height: 100%; background: transparent; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; overflow: hidden; }
    .cover {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 10px;
      padding: 18px;
      text-align: center;
      background:
        repeating-linear-gradient(45deg, rgba(255, 70, 85, 0.08) 0 10px, transparent 10px 20px),
        linear-gradient(155deg, rgba(15, 25, 35, 0.98), rgba(9, 14, 22, 0.98));
      border: 2px solid #ff4655;
      clip-path: polygon(0 0, calc(100% - 16px) 0, 100% 16px, 100% 100%, 16px 100%, 0 calc(100% - 16px));
      color: #ece8e1;
    }
    .cover.hidden { display: none; }
    .cover-icon { font-size: 32px; }
    .cover-title { font-size: 13px; font-weight: 900; letter-spacing: 0.14em; color: #ff4655; text-transform: uppercase; }
    .cover-sub { font-size: 11px; color: #94a3b8; }
  </style>
</head>
<body>
  <div class="cover hidden" id="valMapCover">
    <div class="cover-icon">🛡️</div>
    <div class="cover-title" id="valMapText">RADAR VERDECKT // ANTI-SNIPE</div>
    <div class="cover-sub" id="valMapAgent">VALORANT TACTICAL SHIELD</div>
  </div>
  <script>
    const el = document.getElementById('valMapCover');
    function renderCover(d) {
      if (!d) return;
      const show = d.overlayEnabled !== false && Boolean(d.valMapCoverEnabled);
      el.classList.toggle('hidden', !show);
      document.getElementById('valMapText').textContent = d.valMapCoverText || 'RADAR VERDECKT // ANTI-SNIPE';
      document.getElementById('valMapAgent').textContent = (d.valAgent || 'AGENT') + ' • ' + (d.valMap || 'MAP');
    }
    function fetchLatest() { fetch('/api/game-stats').then((r) => (r.ok ? r.json() : null)).then((d) => { if (d) renderCover(d); }).catch(() => {}); }
    function connectWs() {
      const ws = new WebSocket('ws://' + location.host);
      ws.onmessage = (ev) => { try { const p = JSON.parse(ev.data); if (p.type === 'game-stats') renderCover(p.data); } catch (e) {} };
      ws.onclose = () => setTimeout(connectWs, 2000);
    }
    fetchLatest(); connectWs(); setInterval(fetchLatest, 4000);
  </script>
</body>
</html>`;

const OBS_SPONSORS_HTML = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <title>OmniGrid Werbepartner Overlay</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { background: transparent; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #f8fafc; overflow: hidden; }
    .sp-wrap { width: 450px; padding: 6px; }
    .sp-card {
      position: relative;
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 14px 15px;
      background: linear-gradient(145deg, rgba(10, 15, 28, 0.95), rgba(15, 23, 42, 0.94));
      border: 1.5px solid var(--sp-accent, #38bdf8);
      border-radius: 14px;
      box-shadow: 0 0 26px rgba(56, 189, 248, 0.22), 0 12px 28px rgba(0, 0, 0, 0.55);
      text-decoration: none;
      color: inherit;
      overflow: hidden;
      transition: opacity 0.35s ease, transform 0.35s ease;
    }
    .sp-card.is-hidden { opacity: 0; transform: translateY(10px); pointer-events: none; }
    .sp-card.is-clickable { cursor: pointer; }
    .sp-logo {
      width: 72px;
      height: 72px;
      border-radius: 10px;
      object-fit: contain;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.12);
      flex-shrink: 0;
      padding: 4px;
    }
    .sp-logo.empty { display: none; }
    .sp-body { flex: 1; min-width: 0; }
    .sp-top { display: flex; align-items: center; gap: 6px; margin-bottom: 4px; }
    .sp-badge {
      font-size: 9.5px;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      padding: 2px 7px;
      border-radius: 999px;
      background: rgba(56, 189, 248, 0.18);
      border: 1px solid var(--sp-accent, #38bdf8);
      color: var(--sp-accent, #38bdf8);
    }
    .sp-next-hint { font-size: 9.5px; color: #94a3b8; margin-left: auto; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .sp-title { font-size: 17px; font-weight: 900; color: #ffffff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .sp-sub { font-size: 12.5px; color: #cbd5e1; margin-top: 2px; line-height: 1.3; }
    .sp-url { font-size: 10.5px; color: var(--sp-accent, #38bdf8); margin-top: 5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .sp-qr-box {
      width: 74px;
      height: 74px;
      border-radius: 8px;
      background: #ffffff;
      padding: 4px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .sp-qr-box.hidden { display: none; }
    .sp-qr-box img { width: 100%; height: 100%; display: block; }
    .sp-prog-track {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 3.5px;
      background: rgba(255, 255, 255, 0.1);
    }
    .sp-prog-track.hidden { display: none; }
    .sp-prog-fill {
      height: 100%;
      width: 0%;
      background: var(--sp-accent, #38bdf8);
    }
  </style>
</head>
<body>
  <div class="sp-wrap">
    <a class="sp-card is-hidden" id="spCard" target="_blank" rel="noopener noreferrer">
      <img class="sp-logo empty" id="spLogo" alt="" />
      <div class="sp-body">
        <div class="sp-top">
          <span class="sp-badge" id="spBadge">WERBUNG</span>
          <span class="sp-next-hint" id="spCounter"></span>
        </div>
        <div class="sp-title" id="spTitle"></div>
        <div class="sp-sub" id="spSub"></div>
        <div class="sp-url" id="spUrl"></div>
      </div>
      <div class="sp-qr-box hidden" id="spQrBox"><img id="spQrImg" alt="QR" /></div>
      <div class="sp-prog-track" id="spProgTrack"><div class="sp-prog-fill" id="spProgFill"></div></div>
    </a>
  </div>
  <script>
    const card = document.getElementById('spCard');
    const logo = document.getElementById('spLogo');
    const badge = document.getElementById('spBadge');
    const counter = document.getElementById('spCounter');
    const titleEl = document.getElementById('spTitle');
    const subEl = document.getElementById('spSub');
    const urlEl = document.getElementById('spUrl');
    const qrBox = document.getElementById('spQrBox');
    const qrImg = document.getElementById('spQrImg');
    const progTrack = document.getElementById('spProgTrack');
    const progFill = document.getElementById('spProgFill');

    let state = { enabled: true, pauseBetweenSec: 0, showQrCode: true, showProgressBar: true, activeIndex: 0, items: [] };
    let idx = 0;
    let rotTimer = null;
    let pauseTimer = null;
    let lastRevision = '';

    function clearTimers() {
      if (rotTimer) { clearTimeout(rotTimer); rotTimer = null; }
      if (pauseTimer) { clearTimeout(pauseTimer); pauseTimer = null; }
    }

    function cleanDisplayUrl(raw) {
      return String(raw || '').replace(/^https?:\\/\\//i, '').replace(/\\/$/, '');
    }

    function showSlide(nextIdx) {
      clearTimers();
      const activeItems = (state.items || []).filter((it) => it && it.enabled !== false && (it.name || it.resolvedImageUrl));
      if (!state.enabled || !activeItems.length) {
        card.classList.add('is-hidden');
        return;
      }
      idx = ((nextIdx % activeItems.length) + activeItems.length) % activeItems.length;
      const item = activeItems[idx];
      const durationMs = Math.max(3, Math.min(600, Number(item.durationSec || 15))) * 1000;
      const pauseMs = Math.max(0, Math.min(300, Number(state.pauseBetweenSec || 0))) * 1000;

      card.style.setProperty('--sp-accent', item.accentColor || '#38bdf8');
      badge.textContent = item.badge || 'WERBUNG';
      titleEl.textContent = item.name || 'Partner';
      subEl.textContent = item.subtitle || '';
      subEl.style.display = item.subtitle ? '' : 'none';
      counter.textContent = activeItems.length > 1 ? (idx + 1) + ' / ' + activeItems.length : '';

      const safeHref = /^https?:\\/\\//i.test(item.url || '') ? item.url : '';
      if (safeHref) {
        card.setAttribute('href', safeHref);
        card.classList.add('is-clickable');
        urlEl.textContent = '🔗 ' + cleanDisplayUrl(safeHref);
        urlEl.style.display = '';
      } else {
        card.removeAttribute('href');
        card.classList.remove('is-clickable');
        urlEl.textContent = '';
        urlEl.style.display = 'none';
      }

      if (item.resolvedImageUrl) {
        logo.src = item.resolvedImageUrl;
        logo.classList.remove('empty');
      } else {
        logo.removeAttribute('src');
        logo.classList.add('empty');
      }

      if (state.showQrCode !== false && item.qrDataUrl && safeHref) {
        qrImg.src = item.qrDataUrl;
        qrBox.classList.remove('hidden');
      } else {
        qrBox.classList.add('hidden');
      }

      progTrack.classList.toggle('hidden', state.showProgressBar === false || activeItems.length <= 1);
      progFill.style.transition = 'none';
      progFill.style.width = '0%';
      card.classList.remove('is-hidden');
      void progFill.offsetWidth;
      progFill.style.transition = 'width ' + durationMs + 'ms linear';
      progFill.style.width = '100%';

      if (activeItems.length > 1 || pauseMs > 0) {
        rotTimer = setTimeout(() => {
          if (pauseMs > 0) {
            card.classList.add('is-hidden');
            pauseTimer = setTimeout(() => showSlide(idx + 1), pauseMs);
          } else {
            showSlide(idx + 1);
          }
        }, durationMs);
      }
    }

    function applyState(next) {
      if (!next) return;
      const rev = String(next.revision || '');
      if (rev && rev === lastRevision) return;
      lastRevision = rev;
      state = next;
      showSlide(Number(next.activeIndex || 0));
    }

    function fetchLatest() {
      fetch('/api/sponsors').then((r) => (r.ok ? r.json() : null)).then((d) => { if (d) applyState(d); }).catch(() => {});
    }
    function connectWs() {
      const ws = new WebSocket('ws://' + location.host);
      ws.onmessage = (ev) => {
        try { const p = JSON.parse(ev.data); if (p.type === 'sponsors') applyState(p.data); } catch (e) {}
      };
      ws.onclose = () => setTimeout(connectWs, 2000);
    }
    fetchLatest();
    connectWs();
  </script>
</body>
</html>`;

const ALL_OVERLAY_CARDS_SEL = [
  '.gs-card', '.lb-bar', '.map-cover', '.sp-card', '.goal-wrap', '.poll-card',
  '.gw-card', '.sched-card', '.alert-card', '.lt-wrap', '.qna-card',
  '.tron-bar', '.val-bar', '.cover'
];

const CHAMPION_THEME_INJECT_SNIPPET = `<style id="omniChampThemeStyle">
body.champ-pack-active .alert-card:not(.visible) {
  opacity: 0 !important;
  visibility: hidden !important;
  animation: none !important;
  box-shadow: none !important;
  border-color: transparent !important;
}
body.champ-pack-active .alert-card:not(.visible)::before,
body.champ-pack-active .alert-card:not(.visible)::after {
  display: none !important;
}
@keyframes jinxGlitchBorder {
  0%, 92%, 100% { box-shadow: 0 0 22px rgba(255, 42, 133, 0.45), inset 0 0 14px rgba(57, 255, 20, 0.14); border-color: var(--ct-primary, #ff2a85); }
  94% { box-shadow: -3px 0 26px rgba(57, 255, 20, 0.7), 3px 0 26px rgba(255, 42, 133, 0.7); border-color: var(--ct-secondary, #39ff14); transform: translateX(1px); }
  96% { box-shadow: 3px 0 24px rgba(0, 245, 212, 0.65), -2px 0 24px rgba(255, 42, 133, 0.7); border-color: var(--ct-tertiary, #00f5d4); transform: translateX(-1px); }
}
@keyframes kdaFirePulse {
  0%, 100% { box-shadow: 0 0 24px rgba(255, 59, 92, 0.56), inset 0 0 18px rgba(255, 122, 0, 0.22); border-color: var(--ct-primary, #ff3b5c); }
  50% { box-shadow: 0 0 32px rgba(255, 122, 0, 0.64), 0 0 18px rgba(0, 245, 255, 0.45), inset 0 0 20px rgba(255, 59, 92, 0.24); border-color: var(--ct-secondary, #ff7a00); }
}
@keyframes risenLegendGlow {
  0%, 100% { box-shadow: 0 0 24px rgba(245, 197, 66, 0.48), inset 0 0 16px rgba(255, 46, 85, 0.18); border-color: var(--ct-primary, #f5c542); }
  50% { box-shadow: 0 0 30px rgba(255, 46, 85, 0.55), 0 0 18px rgba(245, 197, 66, 0.55), inset 0 0 18px rgba(245, 197, 66, 0.2); border-color: #ffe07d; }
}
@keyframes inkshadowPulse {
  0%, 100% { box-shadow: 0 0 22px rgba(20, 241, 198, 0.42), inset 0 0 18px rgba(255, 59, 78, 0.14); border-color: var(--ct-primary, #14f1c6); }
  50% { box-shadow: 0 0 28px rgba(255, 59, 78, 0.48), 0 0 14px rgba(20, 241, 198, 0.45), inset 0 0 20px rgba(20, 241, 198, 0.18); border-color: var(--ct-secondary, #ff3b4e); }
}
@keyframes kdaAllOutShimmer {
  0%, 100% { box-shadow: 0 0 24px rgba(103, 232, 249, 0.48), inset 0 0 18px rgba(244, 114, 182, 0.18); border-color: var(--ct-primary, #67e8f9); }
  50% { box-shadow: 0 0 30px rgba(244, 114, 182, 0.55), 0 0 18px rgba(196, 181, 253, 0.5), inset 0 0 20px rgba(103, 232, 249, 0.22); border-color: var(--ct-secondary, #f472b6); }
}
@keyframes darkCosmicPulse {
  0%, 100% { box-shadow: 0 0 26px rgba(168, 85, 247, 0.52), inset 0 0 20px rgba(255, 123, 41, 0.16); border-color: var(--ct-primary, #a855f7); }
  50% { box-shadow: 0 0 32px rgba(255, 123, 41, 0.52), 0 0 20px rgba(236, 72, 153, 0.48), inset 0 0 22px rgba(168, 85, 247, 0.24); border-color: var(--ct-secondary, #ff7b29); }
}
@keyframes blackRosePulse {
  0%, 100% { box-shadow: 0 0 24px rgba(225, 29, 72, 0.48), inset 0 0 18px rgba(212, 175, 55, 0.16); border-color: var(--ct-primary, #e11d48); }
  50% { box-shadow: 0 0 30px rgba(212, 175, 55, 0.5), 0 0 16px rgba(225, 29, 72, 0.5), inset 0 0 20px rgba(225, 29, 72, 0.2); border-color: var(--ct-secondary, #d4af37); }
}
@keyframes ravenbornPulse {
  0%, 100% { box-shadow: 0 0 24px rgba(45, 212, 191, 0.45), inset 0 0 18px rgba(139, 92, 246, 0.18); border-color: var(--ct-primary, #2dd4bf); }
  50% { box-shadow: 0 0 30px rgba(139, 92, 246, 0.52), 0 0 16px rgba(45, 212, 191, 0.45), inset 0 0 20px rgba(45, 212, 191, 0.2); border-color: var(--ct-secondary, #8b5cf6); }
}
@keyframes elementalistCycle {
  0%, 100% { box-shadow: 0 0 26px rgba(253, 224, 71, 0.48), inset 0 0 18px rgba(56, 189, 248, 0.18); border-color: #fde047; }
  33% { box-shadow: 0 0 28px rgba(56, 189, 248, 0.52), inset 0 0 18px rgba(232, 121, 249, 0.2); border-color: #38bdf8; }
  66% { box-shadow: 0 0 28px rgba(232, 121, 249, 0.52), inset 0 0 18px rgba(253, 224, 71, 0.2); border-color: #e879f9; }
}
@keyframes highNoonEmber {
  0%, 100% { box-shadow: 0 0 24px rgba(255, 90, 31, 0.52), inset 0 0 18px rgba(245, 158, 11, 0.18); border-color: var(--ct-primary, #ff5a1f); }
  50% { box-shadow: 0 0 32px rgba(220, 38, 38, 0.55), 0 0 18px rgba(245, 158, 11, 0.5), inset 0 0 20px rgba(255, 90, 31, 0.24); border-color: var(--ct-secondary, #f59e0b); }
}
@keyframes arcanePrestigeGlow {
  0%, 100% { box-shadow: 0 0 24px rgba(243, 207, 122, 0.48), inset 0 0 18px rgba(56, 189, 248, 0.16); border-color: var(--ct-primary, #f3cf7a); }
  50% { box-shadow: 0 0 30px rgba(56, 189, 248, 0.52), 0 0 18px rgba(243, 207, 122, 0.45), inset 0 0 20px rgba(243, 207, 122, 0.2); border-color: #fef08a; }
}
@keyframes prestigeCosmicGlow {
  0%, 100% { box-shadow: 0 0 26px rgba(250, 204, 21, 0.48), inset 0 0 18px rgba(192, 132, 252, 0.18); border-color: var(--ct-primary, #facc15); }
  50% { box-shadow: 0 0 32px rgba(192, 132, 252, 0.55), 0 0 18px rgba(250, 204, 21, 0.5), inset 0 0 20px rgba(224, 231, 255, 0.2); border-color: var(--ct-secondary, #c084fc); }
}
@keyframes godKingAura {
  0%, 100% { box-shadow: 0 0 26px rgba(239, 68, 68, 0.54), inset 0 0 18px rgba(251, 191, 36, 0.20); border-color: var(--ct-primary, #ef4444); }
  50% { box-shadow: 0 0 34px rgba(251, 191, 36, 0.54), 0 0 18px rgba(239, 68, 68, 0.54), inset 0 0 22px rgba(239, 68, 68, 0.24); border-color: var(--ct-secondary, #fbbf24); }
}
@keyframes radiantCloudGlow {
  0%, 100% { box-shadow: 0 0 26px rgba(251, 191, 36, 0.50), inset 0 0 18px rgba(52, 211, 153, 0.18); border-color: var(--ct-primary, #fbbf24); }
  50% { box-shadow: 0 0 32px rgba(52, 211, 153, 0.52), 0 0 18px rgba(244, 63, 94, 0.42), inset 0 0 20px rgba(251, 191, 36, 0.22); border-color: var(--ct-secondary, #34d399); }
}
@keyframes soulFighterPulse {
  0%, 100% { box-shadow: 4px 4px 0 rgba(255, 31, 113, 0.85), 0 0 24px rgba(34, 211, 238, 0.50); border-color: var(--ct-primary, #22d3ee); }
  50% { box-shadow: 4px 4px 0 rgba(34, 211, 238, 0.90), 0 0 28px rgba(255, 31, 113, 0.55); border-color: var(--ct-secondary, #ff1f71); }
}
@keyframes blossomSpringsGlow {
  0%, 100% { box-shadow: 0 0 24px rgba(94, 234, 212, 0.45), inset 0 0 20px rgba(251, 113, 133, 0.16); border-color: var(--ct-primary, #5eead4); }
  50% { box-shadow: 0 0 30px rgba(251, 113, 133, 0.48), 0 0 18px rgba(253, 230, 138, 0.40), inset 0 0 22px rgba(94, 234, 212, 0.20); border-color: var(--ct-secondary, #fb7185); }
}
@keyframes zaunLabFramePulse {
  0%, 100% { box-shadow: 0 0 24px rgba(118, 255, 3, 0.50), inset 0 0 18px rgba(0, 229, 255, 0.18); border-color: var(--ct-primary, #76ff03); }
  50% { box-shadow: 0 0 34px rgba(0, 229, 255, 0.58), 0 0 18px rgba(250, 204, 21, 0.42), inset 0 0 22px rgba(118, 255, 3, 0.24); border-color: var(--ct-secondary, #00e5ff); }
}
body.champ-fx-jinx-glitch .msg-row {
  background:
    repeating-linear-gradient(-45deg, rgba(255, 42, 133, 0.08) 0 8px, rgba(57, 255, 20, 0.05) 8px 16px, transparent 16px 32px),
    linear-gradient(135deg, var(--ct-bg-start, rgba(18, 6, 26, 0.94)), var(--ct-bg-end, rgba(6, 18, 22, 0.95))) !important;
  border: 1.5px solid var(--ct-primary, #ff2a85) !important;
  border-left: 4px solid var(--ct-secondary, #39ff14) !important;
  border-radius: 2px !important;
  clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 8px 100%, 0 calc(100% - 8px));
  color: var(--ct-text, #fff0f7) !important;
  margin-bottom: 5px;
  box-shadow: 0 0 16px rgba(255, 42, 133, 0.28), -2px 0 0 rgba(57, 255, 20, 0.35);
}
body.champ-fx-jinx-glitch .author { text-shadow: 0 0 9px rgba(255, 42, 133, 0.65), 1px 0 0 rgba(57, 255, 20, 0.45); letter-spacing: 0.04em; }
body.champ-fx-jinx-glitch .badge { background: rgba(255, 42, 133, 0.24) !important; border: 1px solid var(--ct-secondary, #39ff14) !important; color: var(--ct-secondary, #39ff14) !important; }
body.champ-fx-jinx-glitch #pinnedBox {
  background: linear-gradient(135deg, rgba(24, 6, 32, 0.97), rgba(8, 22, 24, 0.97)) !important;
  border: 2px solid var(--ct-primary, #ff2a85) !important;
  animation: jinxGlitchBorder 4.5s infinite;
}
body.champ-fx-jinx-glitch .pin-label { color: var(--ct-secondary, #39ff14) !important; }
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-jinx-glitch ${s}`).join(',\n')} {
  background:
    repeating-linear-gradient(-45deg, rgba(255, 42, 133, 0.09) 0 10px, rgba(57, 255, 20, 0.06) 10px 20px, transparent 20px 40px),
    linear-gradient(145deg, var(--ct-bg-start, rgba(18, 6, 26, 0.96)), var(--ct-bg-end, rgba(6, 18, 22, 0.96))) !important;
  border: 2px solid var(--ct-primary, #ff2a85) !important;
  border-radius: 3px !important;
  clip-path: polygon(0 12px, 12px 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%);
  animation: jinxGlitchBorder 4.5s infinite;
}
body.champ-fx-jinx-glitch .gs-card::before,
body.champ-fx-jinx-glitch .map-cover::before { border-color: var(--ct-secondary, #39ff14) !important; }
body.champ-fx-jinx-glitch .gs-card::after,
body.champ-fx-jinx-glitch .map-cover::after { border-color: var(--ct-primary, #ff2a85) !important; }
body.champ-fx-jinx-glitch .gs-head,
body.champ-fx-jinx-glitch .gs-matches-wrap,
body.champ-fx-jinx-glitch .lb-elo,
body.champ-fx-jinx-glitch .sched-head { border-color: rgba(255, 42, 133, 0.45) !important; }
body.champ-fx-jinx-glitch .gs-title,
body.champ-fx-jinx-glitch .gs-champ-name,
body.champ-fx-jinx-glitch .lb-rank,
body.champ-fx-jinx-glitch .map-title,
body.champ-fx-jinx-glitch .sp-title,
body.champ-fx-jinx-glitch .goal-title,
body.champ-fx-jinx-glitch .poll-q,
body.champ-fx-jinx-glitch .gw-title,
body.champ-fx-jinx-glitch .sched-title,
body.champ-fx-jinx-glitch .al-author,
body.champ-fx-jinx-glitch .lt-topic,
body.champ-fx-jinx-glitch .qna-author,
body.champ-fx-jinx-glitch .tron-topic,
body.champ-fx-jinx-glitch .val-rank-name,
body.champ-fx-jinx-glitch .cover-title { color: #ffffff !important; text-shadow: 0 0 12px rgba(255, 42, 133, 0.8), 2px 0 0 rgba(57, 255, 20, 0.55) !important; }
body.champ-fx-jinx-glitch .gs-badge,
body.champ-fx-jinx-glitch .map-badge,
body.champ-fx-jinx-glitch .sp-badge,
body.champ-fx-jinx-glitch .sp-tag,
body.champ-fx-jinx-glitch .gw-badge,
body.champ-fx-jinx-glitch .lt-live,
body.champ-fx-jinx-glitch .lt-mood,
body.champ-fx-jinx-glitch .qna-pill,
body.champ-fx-jinx-glitch .tron-phase { background: rgba(57, 255, 20, 0.16) !important; border-color: var(--ct-secondary, #39ff14) !important; color: var(--ct-secondary, #39ff14) !important; }
body.champ-fx-jinx-glitch .gs-skin-name,
body.champ-fx-jinx-glitch .lb-lp,
body.champ-fx-jinx-glitch .gs-rank-lp,
body.champ-fx-jinx-glitch .goal-pct,
body.champ-fx-jinx-glitch .gw-winner,
body.champ-fx-jinx-glitch .sched-next,
body.champ-fx-jinx-glitch .sp-url,
body.champ-fx-jinx-glitch .lt-ticker,
body.champ-fx-jinx-glitch .tron-ticker { color: var(--ct-secondary, #39ff14) !important; }
body.champ-fx-jinx-glitch .gs-elo-sub,
body.champ-fx-jinx-glitch .gs-matches-lbl,
body.champ-fx-jinx-glitch .lb-meta,
body.champ-fx-jinx-glitch .map-sub,
body.champ-fx-jinx-glitch .sp-artist,
body.champ-fx-jinx-glitch .goal-nums,
body.champ-fx-jinx-glitch .lt-sub,
body.champ-fx-jinx-glitch .val-rank-lbl,
body.champ-fx-jinx-glitch .val-box-lbl,
body.champ-fx-jinx-glitch .tron-m-lbl,
body.champ-fx-jinx-glitch .cover-sub { color: var(--ct-primary, #ff2a85) !important; }
body.champ-fx-jinx-glitch .gs-champ-icon,
body.champ-fx-jinx-glitch .map-icon,
body.champ-fx-jinx-glitch .gs-rank-box,
body.champ-fx-jinx-glitch .lb-slot,
body.champ-fx-jinx-glitch .sp-cover,
body.champ-fx-jinx-glitch .gw-slot,
body.champ-fx-jinx-glitch .val-box,
body.champ-fx-jinx-glitch .tron-metric { border-color: var(--ct-primary, #ff2a85) !important; }
body.champ-fx-jinx-glitch .lb-slot.trinket,
body.champ-fx-jinx-glitch .gs-match-slot.win { border-color: var(--ct-secondary, #39ff14) !important; }
body.champ-fx-jinx-glitch .gs-match-slot.win .gs-match-badge { background: var(--ct-secondary, #39ff14) !important; color: #05080f !important; }
body.champ-fx-jinx-glitch .gs-cell { border-color: rgba(255, 42, 133, 0.48) !important; border-left: 3px solid var(--ct-secondary, #39ff14) !important; background: rgba(16, 8, 24, 0.9) !important; }
body.champ-fx-jinx-glitch .gs-lbl { color: var(--ct-primary, #ff2a85) !important; }
body.champ-fx-jinx-glitch .gs-val,
body.champ-fx-jinx-glitch .val-box-val,
body.champ-fx-jinx-glitch .tron-m-val { color: #ffffff !important; text-shadow: 0 0 8px rgba(0, 245, 212, 0.55); }
body.champ-fx-jinx-glitch .gs-lp-fill,
body.champ-fx-jinx-glitch .lb-lp-fill,
body.champ-fx-jinx-glitch .goal-fill,
body.champ-fx-jinx-glitch .sp-prog-fill,
body.champ-fx-jinx-glitch .val-rr-fill { background: linear-gradient(90deg, var(--ct-primary, #ff2a85), var(--ct-secondary, #39ff14)) !important; }

body.champ-pack-active:not(.champ-fx-jinx-glitch) .msg-row {
  background: linear-gradient(135deg, var(--ct-bg-start, rgba(16, 16, 28, 0.94)), var(--ct-bg-end, rgba(10, 14, 24, 0.95))) !important;
  border: 1.5px solid var(--ct-primary, #38bdf8) !important;
  border-left: 4px solid var(--ct-secondary, #a855f7) !important;
  color: var(--ct-text, #f8fafc) !important;
  margin-bottom: 5px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.45) !important;
}
body.champ-pack-active:not(.champ-fx-jinx-glitch) #pinnedBox {
  background: linear-gradient(135deg, var(--ct-bg-start, rgba(16, 16, 28, 0.96)), var(--ct-bg-end, rgba(10, 14, 24, 0.96))) !important;
  border: 2px solid var(--ct-primary, #38bdf8) !important;
}
body.champ-pack-active:not(.champ-fx-jinx-glitch) .pin-label { color: var(--ct-secondary, #a855f7) !important; }
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-pack-active:not(.champ-fx-jinx-glitch) ${s}`).join(',\n')} {
  background: linear-gradient(145deg, var(--ct-bg-start, rgba(16, 16, 28, 0.96)), var(--ct-bg-end, rgba(10, 14, 24, 0.96))) !important;
  border: 2px solid var(--ct-primary, #38bdf8) !important;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.6), inset 0 0 18px rgba(255, 255, 255, 0.06) !important;
}
body.champ-pack-active:not(.champ-fx-jinx-glitch) .gs-card::before,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .map-cover::before { border-color: var(--ct-secondary, #a855f7) !important; }
body.champ-pack-active:not(.champ-fx-jinx-glitch) .gs-card::after,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .map-cover::after { border-color: var(--ct-primary, #38bdf8) !important; }
body.champ-pack-active:not(.champ-fx-jinx-glitch) .gs-head,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .gs-matches-wrap,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .lb-elo,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .sched-head { border-color: var(--ct-primary, #38bdf8) !important; }
body.champ-pack-active:not(.champ-fx-jinx-glitch) .gs-title,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .gs-champ-name,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .lb-rank,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .map-title,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .sp-title,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .goal-title,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .poll-q,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .gw-title,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .sched-title,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .al-author,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .lt-topic,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .qna-author,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .tron-topic,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .val-rank-name,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .cover-title { color: var(--ct-text, #f8fafc) !important; }
body.champ-pack-active:not(.champ-fx-jinx-glitch) .gs-lbl,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .gs-matches-lbl,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .gs-elo-sub,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .lb-meta,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .map-sub,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .sp-artist,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .goal-nums,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .lt-sub,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .val-rank-lbl,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .val-box-lbl,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .tron-m-lbl,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .cover-sub { color: var(--ct-primary, #38bdf8) !important; }
body.champ-pack-active:not(.champ-fx-jinx-glitch) .gs-badge,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .map-badge,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .sp-badge,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .sp-tag,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .gw-badge,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .lt-live,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .lt-mood,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .qna-pill,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .tron-phase { border-color: var(--ct-secondary, #a855f7) !important; color: var(--ct-secondary, #a855f7) !important; }
body.champ-pack-active:not(.champ-fx-jinx-glitch) .gs-skin-name,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .lb-lp,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .gs-rank-lp,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .goal-pct,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .gw-winner,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .sched-next,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .sp-url,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .lt-ticker,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .tron-ticker { color: var(--ct-secondary, #a855f7) !important; }
body.champ-pack-active:not(.champ-fx-jinx-glitch) .gs-champ-icon,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .map-icon,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .gs-rank-box,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .lb-slot,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .sp-cover,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .gw-slot,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .val-box,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .tron-metric { border-color: var(--ct-primary, #38bdf8) !important; }
body.champ-pack-active:not(.champ-fx-jinx-glitch) .gs-cell { border-color: var(--ct-primary, #38bdf8) !important; border-left: 3px solid var(--ct-secondary, #a855f7) !important; }
body.champ-pack-active:not(.champ-fx-jinx-glitch) .lb-slot.trinket,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .gs-match-slot.win { border-color: var(--ct-secondary, #a855f7) !important; }
body.champ-pack-active:not(.champ-fx-jinx-glitch) .gs-lp-fill,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .lb-lp-fill,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .goal-fill,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .sp-prog-fill,
body.champ-pack-active:not(.champ-fx-jinx-glitch) .val-rr-fill { background: linear-gradient(90deg, var(--ct-primary, #38bdf8), var(--ct-secondary, #a855f7)) !important; }

${['.msg-row', ...ALL_OVERLAY_CARDS_SEL].map((s) => `body.champ-fx-spirit-blossom ${s}`).join(',\n')} { border-radius: 14px !important; }
${['.msg-row', ...ALL_OVERLAY_CARDS_SEL].map((s) => `body.champ-fx-nightbringer ${s},\nbody.champ-fx-project-cyber ${s}`).join(',\n')} { clip-path: polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 10px 100%, 0 calc(100% - 10px)); border-radius: 0 !important; }

body.champ-fx-kda-firestarter .msg-row {
  background:
    linear-gradient(125deg, rgba(255, 59, 92, 0.18), rgba(255, 122, 0, 0.14) 55%, rgba(0, 245, 255, 0.08)),
    linear-gradient(135deg, var(--ct-bg-start, rgba(22, 6, 20, 0.96)), var(--ct-bg-end, rgba(10, 8, 26, 0.97))) !important;
  clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px));
  border-radius: 0 !important;
  box-shadow: 0 0 18px rgba(255, 59, 92, 0.34), -2px 0 0 rgba(255, 122, 0, 0.65) !important;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-kda-firestarter ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 86% 14%, rgba(255, 122, 0, 0.26), transparent 46%),
    radial-gradient(circle at 14% 86%, rgba(255, 59, 92, 0.22), transparent 50%),
    radial-gradient(circle at 50% 10%, rgba(0, 245, 255, 0.12), transparent 48%),
    linear-gradient(145deg, var(--ct-bg-start, rgba(22, 6, 20, 0.96)), var(--ct-bg-end, rgba(10, 8, 26, 0.97))) !important;
  clip-path: polygon(0 12px, 12px 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%);
  border-radius: 0 !important;
  animation: kdaFirePulse 3.2s ease-in-out infinite;
}
body.champ-fx-kda-firestarter .gs-title,
body.champ-fx-kda-firestarter .gs-champ-name,
body.champ-fx-kda-firestarter .lb-rank,
body.champ-fx-kda-firestarter .sp-title,
body.champ-fx-kda-firestarter .goal-title,
body.champ-fx-kda-firestarter .poll-q,
body.champ-fx-kda-firestarter .gw-title,
body.champ-fx-kda-firestarter .sched-title,
body.champ-fx-kda-firestarter .al-author,
body.champ-fx-kda-firestarter .lt-topic,
body.champ-fx-kda-firestarter .qna-author,
body.champ-fx-kda-firestarter .tron-topic,
body.champ-fx-kda-firestarter .val-rank-name { text-shadow: 0 0 12px rgba(255, 59, 92, 0.88), 0 0 8px rgba(255, 122, 0, 0.65) !important; }
body.champ-fx-kda-firestarter .gs-lp-fill,
body.champ-fx-kda-firestarter .lb-lp-fill,
body.champ-fx-kda-firestarter .goal-fill,
body.champ-fx-kda-firestarter .sp-prog-fill,
body.champ-fx-kda-firestarter .val-rr-fill { background: linear-gradient(90deg, #ff3b5c, #ff7a00, #00f5ff) !important; }

body.champ-fx-risen-legend .msg-row {
  background:
    linear-gradient(125deg, rgba(245, 197, 66, 0.14), rgba(255, 46, 85, 0.10) 60%, rgba(192, 132, 252, 0.08)),
    linear-gradient(135deg, var(--ct-bg-start, rgba(18, 7, 14, 0.96)), var(--ct-bg-end, rgba(9, 8, 18, 0.97))) !important;
  border: 1.5px solid var(--ct-primary, #f5c542) !important;
  border-left: 4px solid var(--ct-secondary, #ff2e55) !important;
  clip-path: polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px);
  border-radius: 0 !important;
  box-shadow: 0 0 16px rgba(245, 197, 66, 0.28), -2px 0 0 rgba(255, 46, 85, 0.5) !important;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-risen-legend ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 88% 12%, rgba(245, 197, 66, 0.22), transparent 46%),
    radial-gradient(circle at 12% 88%, rgba(255, 46, 85, 0.18), transparent 50%),
    linear-gradient(145deg, var(--ct-bg-start, rgba(18, 7, 14, 0.96)), var(--ct-bg-end, rgba(9, 8, 18, 0.97))) !important;
  border: 2px solid var(--ct-primary, #f5c542) !important;
  clip-path: polygon(12px 0, calc(100% - 12px) 0, 100% 12px, 100% calc(100% - 12px), calc(100% - 12px) 100%, 12px 100%, 0 calc(100% - 12px), 0 12px);
  border-radius: 0 !important;
  animation: risenLegendGlow 3.8s ease-in-out infinite;
}
body.champ-fx-risen-legend .gs-title,
body.champ-fx-risen-legend .gs-champ-name,
body.champ-fx-risen-legend .lb-rank,
body.champ-fx-risen-legend .sp-title,
body.champ-fx-risen-legend .goal-title,
body.champ-fx-risen-legend .poll-q,
body.champ-fx-risen-legend .gw-title,
body.champ-fx-risen-legend .sched-title,
body.champ-fx-risen-legend .al-author,
body.champ-fx-risen-legend .lt-topic,
body.champ-fx-risen-legend .qna-author,
body.champ-fx-risen-legend .tron-topic,
body.champ-fx-risen-legend .val-rank-name { color: #fff8e7 !important; text-shadow: 0 0 12px rgba(245, 197, 66, 0.8), 0 0 6px rgba(255, 46, 85, 0.45) !important; }
body.champ-fx-risen-legend .gs-lp-fill,
body.champ-fx-risen-legend .lb-lp-fill,
body.champ-fx-risen-legend .goal-fill,
body.champ-fx-risen-legend .sp-prog-fill,
body.champ-fx-risen-legend .val-rr-fill { background: linear-gradient(90deg, #ff2e55, #f5c542, #ffe07d) !important; }

body.champ-fx-inkshadow .msg-row {
  background:
    linear-gradient(90deg, rgba(147, 51, 234, 0.16), rgba(0, 229, 255, 0.08) 65%, transparent),
    linear-gradient(135deg, #0b0c10, #140d20) !important;
  border: 1.5px solid rgba(147, 51, 234, 0.8) !important;
  border-left: 4px solid #00e5ff !important;
  clip-path: polygon(0 0, calc(100% - 12px) 0, 100% 8px, 100% 100%, 12px 100%, 0 calc(100% - 8px));
  border-radius: 0 !important;
  box-shadow: 0 0 16px rgba(147, 51, 234, 0.28), -2px 0 0 rgba(0, 229, 255, 0.55) !important;
}
${ALL_OVERLAY_CARDS_SEL.filter((s) => s !== '.map-cover' && s !== '.cover').map((s) => `body.champ-fx-inkshadow ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 88% 12%, rgba(0, 229, 255, 0.16), transparent 45%),
    radial-gradient(circle at 12% 88%, rgba(147, 51, 234, 0.22), transparent 48%),
    linear-gradient(145deg, rgba(11, 12, 16, 0.98), rgba(20, 13, 32, 0.98)) !important;
  border: 2px solid #9333ea !important;
  clip-path: polygon(0 0, calc(100% - 16px) 0, 100% 12px, 100% 100%, 16px 100%, 0 calc(100% - 12px));
  border-radius: 0 !important;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.78), 0 0 22px rgba(147, 51, 234, 0.34), inset 0 0 0 1px rgba(0, 229, 255, 0.35) !important;
}
/* Modul 2: Minimalist 3px Sharp Sumi-e Katana Minimap Frame (unobstructed interior) */
body.champ-fx-inkshadow .map-cover,
body.champ-fx-inkshadow .cover {
  background: linear-gradient(155deg, rgba(11, 12, 16, 0.95), rgba(20, 13, 32, 0.97)) !important;
  border: 2.5px solid #9333ea !important;
  border-radius: 2px !important;
  box-shadow: 0 0 10px rgba(0, 229, 255, 0.32) !important;
}
/* Modul 4: Obsidian Ink Plaque Alert with Diagonal Alpha-Strike (Q) Slash left & Crimson Seal right */
body.champ-fx-inkshadow .alert-card.visible {
  border: 2px solid #9333ea !important;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.8), 0 0 26px rgba(147, 51, 234, 0.45), inset 0 0 0 2px #0b0c10, inset 0 0 0 3.5px rgba(0, 229, 255, 0.55) !important;
}
body.champ-fx-inkshadow .alert-card.visible::before {
  content: "";
  position: absolute;
  left: 10px;
  top: 50%;
  width: 28px;
  height: 28px;
  margin-top: -14px;
  background-repeat: no-repeat;
  background-size: contain;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 28 28'%3E%3Cpath d='M3 25 L25 3' stroke='%239333ea' stroke-width='5.5' stroke-linecap='round'/%3E%3Cpath d='M4 24 L24 4' stroke='%23f8fafc' stroke-width='2.2' stroke-linecap='round'/%3E%3Cpath d='M8 25 L25 8' stroke='%2300e5ff' stroke-width='1.4' stroke-linecap='round'/%3E%3C/svg%3E");
  pointer-events: none;
  z-index: 9;
}
body.champ-fx-inkshadow .alert-card.visible::after {
  content: "";
  position: absolute;
  right: 12px;
  top: 50%;
  width: 22px;
  height: 22px;
  margin-top: -11px;
  background-repeat: no-repeat;
  background-size: contain;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect x='3' y='3' width='18' height='18' rx='2' fill='%23e11d48' stroke='%23f8fafc' stroke-width='1.4'/%3E%3Cpath d='M8 8 H16 M12 8 V16 M8 13 H16' stroke='%23f8fafc' stroke-width='1.6' stroke-linecap='round'/%3E%3C/svg%3E");
  pointer-events: none;
  z-index: 9;
}
body.champ-fx-inkshadow .gs-title,
body.champ-fx-inkshadow .gs-champ-name,
body.champ-fx-inkshadow .lb-rank,
body.champ-fx-inkshadow .sp-title,
body.champ-fx-inkshadow .goal-title,
body.champ-fx-inkshadow .poll-q,
body.champ-fx-inkshadow .gw-title,
body.champ-fx-inkshadow .sched-title,
body.champ-fx-inkshadow .al-author,
body.champ-fx-inkshadow .lt-topic,
body.champ-fx-inkshadow .qna-author,
body.champ-fx-inkshadow .tron-topic,
body.champ-fx-inkshadow .val-rank-name { color: #f8fafc !important; text-shadow: 0 0 12px rgba(147, 51, 234, 0.8), 1px 0 0 rgba(0, 229, 255, 0.7) !important; }
body.champ-fx-inkshadow .gs-lp-fill,
body.champ-fx-inkshadow .lb-lp-fill,
body.champ-fx-inkshadow .goal-fill,
body.champ-fx-inkshadow .sp-prog-fill,
body.champ-fx-inkshadow .val-rr-fill { background: linear-gradient(90deg, #9333ea, #c084fc, #00e5ff, #f8fafc) !important; }

body.champ-fx-kda-all-out .msg-row {
  background:
    linear-gradient(125deg, rgba(103, 232, 249, 0.14), rgba(196, 181, 253, 0.12) 50%, rgba(244, 114, 182, 0.14)),
    linear-gradient(135deg, var(--ct-bg-start, rgba(14, 10, 32, 0.95)), var(--ct-bg-end, rgba(10, 18, 38, 0.96))) !important;
  border: 1.5px solid var(--ct-primary, #67e8f9) !important;
  border-left: 4px solid var(--ct-secondary, #f472b6) !important;
  border-radius: 12px !important;
  box-shadow: 0 0 18px rgba(103, 232, 249, 0.25), inset 0 0 10px rgba(244, 114, 182, 0.12) !important;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-kda-all-out ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 18% 12%, rgba(103, 232, 249, 0.24), transparent 46%),
    radial-gradient(circle at 86% 85%, rgba(244, 114, 182, 0.24), transparent 48%),
    radial-gradient(circle at 55% 45%, rgba(196, 181, 253, 0.14), transparent 60%),
    linear-gradient(145deg, var(--ct-bg-start, rgba(12, 8, 30, 0.96)), var(--ct-bg-end, rgba(8, 16, 38, 0.97))) !important;
  border: 2px solid var(--ct-primary, #67e8f9) !important;
  border-radius: 14px !important;
  animation: kdaAllOutShimmer 3.8s ease-in-out infinite;
}
${ALL_OVERLAY_CARDS_SEL.filter((s) => s !== '.alert-card').map((s) => `body.champ-fx-kda-all-out ${s}::before`).join(',\n')} {
  content: "";
  position: absolute;
  left: 8px;
  right: 8px;
  bottom: 2px;
  height: 16px;
  background-repeat: repeat-x;
  background-size: 84px 16px;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 84 16'%3E%3Cg opacity='0.88'%3E%3Crect x='2' y='8' width='6' height='8' rx='2' fill='%2367e8f9'/%3E%3Crect x='14' y='3' width='6' height='13' rx='2' fill='%23f472b6'/%3E%3Crect x='26' y='6' width='6' height='10' rx='2' fill='%23c4b5fd'/%3E%3Crect x='38' y='2' width='6' height='14' rx='2' fill='%23ffffff'/%3E%3Crect x='50' y='7' width='6' height='9' rx='2' fill='%2367e8f9'/%3E%3Crect x='62' y='4' width='6' height='12' rx='2' fill='%23f472b6'/%3E%3Crect x='74' y='9' width='6' height='7' rx='2' fill='%23c4b5fd'/%3E%3C/g%3E%3C/svg%3E");
  animation: djSonaEqScroll 4.6s linear infinite;
  transform: scaleY(var(--dj-eq-scale, 0.24));
  transform-origin: bottom center;
  transition: opacity 0.22s ease;
  pointer-events: none;
  z-index: 6;
}
${ALL_OVERLAY_CARDS_SEL.filter((s) => s !== '.alert-card').map((s) => `body.champ-fx-kda-all-out.dj-audio-idle ${s}::before`).join(',\n')} {
  animation-play-state: paused !important;
  opacity: 0.2 !important;
  transform: scaleY(0.2) !important;
}
body.champ-fx-kda-all-out .gs-title,
body.champ-fx-kda-all-out .gs-champ-name,
body.champ-fx-kda-all-out .lb-rank,
body.champ-fx-kda-all-out .sp-title,
body.champ-fx-kda-all-out .goal-title,
body.champ-fx-kda-all-out .poll-q,
body.champ-fx-kda-all-out .gw-title,
body.champ-fx-kda-all-out .sched-title,
body.champ-fx-kda-all-out .al-author,
body.champ-fx-kda-all-out .lt-topic,
body.champ-fx-kda-all-out .qna-author,
body.champ-fx-kda-all-out .tron-topic,
body.champ-fx-kda-all-out .val-rank-name { color: #f8fbff !important; text-shadow: 0 0 12px rgba(103, 232, 249, 0.8), 0 0 8px rgba(244, 114, 182, 0.55) !important; }
body.champ-fx-kda-all-out .gs-lp-fill,
body.champ-fx-kda-all-out .lb-lp-fill,
body.champ-fx-kda-all-out .goal-fill,
body.champ-fx-kda-all-out .sp-prog-fill,
body.champ-fx-kda-all-out .val-rr-fill { background: linear-gradient(90deg, #67e8f9, #c4b5fd, #f472b6) !important; }

body.champ-fx-dark-cosmic .msg-row {
  background:
    radial-gradient(circle at 92% 50%, rgba(255, 123, 41, 0.18), transparent 48%),
    linear-gradient(125deg, rgba(168, 85, 247, 0.16), rgba(236, 72, 153, 0.10) 55%, rgba(8, 4, 20, 0.96)),
    linear-gradient(135deg, var(--ct-bg-start, rgba(8, 4, 20, 0.97)), var(--ct-bg-end, rgba(15, 5, 26, 0.98))) !important;
  border: 1.5px solid var(--ct-primary, #a855f7) !important;
  border-left: 4px solid var(--ct-secondary, #ff7b29) !important;
  clip-path: polygon(8px 0, calc(100% - 8px) 0, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0 calc(100% - 8px), 0 8px);
  border-radius: 0 !important;
  box-shadow: 0 0 18px rgba(168, 85, 247, 0.3), -2px 0 0 rgba(255, 123, 41, 0.55) !important;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-dark-cosmic ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 84% 18%, rgba(255, 123, 41, 0.24), transparent 42%),
    radial-gradient(circle at 18% 82%, rgba(236, 72, 153, 0.22), transparent 48%),
    radial-gradient(circle at 50% 50%, rgba(168, 85, 247, 0.14), transparent 62%),
    linear-gradient(145deg, var(--ct-bg-start, rgba(8, 4, 20, 0.97)), var(--ct-bg-end, rgba(15, 5, 26, 0.98))) !important;
  border: 2px solid var(--ct-primary, #a855f7) !important;
  clip-path: polygon(10px 0, calc(100% - 10px) 0, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0 calc(100% - 10px), 0 10px);
  border-radius: 0 !important;
  animation: darkCosmicPulse 4s ease-in-out infinite;
}
body.champ-fx-dark-cosmic .gs-title,
body.champ-fx-dark-cosmic .gs-champ-name,
body.champ-fx-dark-cosmic .lb-rank,
body.champ-fx-dark-cosmic .sp-title,
body.champ-fx-dark-cosmic .goal-title,
body.champ-fx-dark-cosmic .poll-q,
body.champ-fx-dark-cosmic .gw-title,
body.champ-fx-dark-cosmic .sched-title,
body.champ-fx-dark-cosmic .al-author,
body.champ-fx-dark-cosmic .lt-topic,
body.champ-fx-dark-cosmic .qna-author,
body.champ-fx-dark-cosmic .tron-topic,
body.champ-fx-dark-cosmic .val-rank-name { color: #faf5ff !important; text-shadow: 0 0 12px rgba(168, 85, 247, 0.85), 0 0 8px rgba(255, 123, 41, 0.55) !important; }
body.champ-fx-dark-cosmic .gs-lp-fill,
body.champ-fx-dark-cosmic .lb-lp-fill,
body.champ-fx-dark-cosmic .goal-fill,
body.champ-fx-dark-cosmic .sp-prog-fill,
body.champ-fx-dark-cosmic .val-rr-fill { background: linear-gradient(90deg, #9333ea, #ec4899, #ff7b29) !important; }

body.champ-fx-black-rose .msg-row {
  background:
    linear-gradient(125deg, rgba(225, 29, 72, 0.16), rgba(212, 175, 55, 0.08) 55%, rgba(147, 51, 234, 0.10)),
    linear-gradient(135deg, var(--ct-bg-start, rgba(16, 4, 10, 0.97)), var(--ct-bg-end, rgba(10, 4, 14, 0.98))) !important;
  border: 1.5px solid var(--ct-primary, #e11d48) !important;
  border-left: 4px solid var(--ct-secondary, #d4af37) !important;
  clip-path: polygon(6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px), 0 6px);
  border-radius: 0 !important;
  box-shadow: 0 0 16px rgba(225, 29, 72, 0.28), -2px 0 0 rgba(212, 175, 55, 0.55) !important;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-black-rose ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 86% 14%, rgba(212, 175, 55, 0.18), transparent 44%),
    radial-gradient(circle at 14% 86%, rgba(225, 29, 72, 0.24), transparent 50%),
    linear-gradient(145deg, var(--ct-bg-start, rgba(16, 4, 10, 0.97)), var(--ct-bg-end, rgba(10, 4, 14, 0.98))) !important;
  border: 2px solid var(--ct-primary, #e11d48) !important;
  clip-path: polygon(10px 0, calc(100% - 10px) 0, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0 calc(100% - 10px), 0 10px);
  border-radius: 0 !important;
  animation: blackRosePulse 4s ease-in-out infinite;
}
body.champ-fx-black-rose .gs-title,
body.champ-fx-black-rose .gs-champ-name,
body.champ-fx-black-rose .lb-rank,
body.champ-fx-black-rose .sp-title,
body.champ-fx-black-rose .goal-title,
body.champ-fx-black-rose .poll-q,
body.champ-fx-black-rose .gw-title,
body.champ-fx-black-rose .sched-title,
body.champ-fx-black-rose .al-author,
body.champ-fx-black-rose .lt-topic,
body.champ-fx-black-rose .qna-author,
body.champ-fx-black-rose .tron-topic,
body.champ-fx-black-rose .val-rank-name { color: #fff1f2 !important; text-shadow: 0 0 12px rgba(225, 29, 72, 0.8), 0 0 6px rgba(212, 175, 55, 0.55) !important; }
body.champ-fx-black-rose .gs-lp-fill,
body.champ-fx-black-rose .lb-lp-fill,
body.champ-fx-black-rose .goal-fill,
body.champ-fx-black-rose .sp-prog-fill,
body.champ-fx-black-rose .val-rr-fill { background: linear-gradient(90deg, #9f1239, #e11d48, #d4af37) !important; }

body.champ-fx-ravenborn .msg-row {
  background:
    linear-gradient(125deg, rgba(45, 212, 191, 0.14), rgba(139, 92, 246, 0.14) 60%, rgba(7, 10, 20, 0.96)),
    linear-gradient(135deg, var(--ct-bg-start, rgba(7, 10, 20, 0.97)), var(--ct-bg-end, rgba(12, 7, 24, 0.98))) !important;
  border: 1.5px solid var(--ct-primary, #2dd4bf) !important;
  border-left: 4px solid var(--ct-secondary, #8b5cf6) !important;
  clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px));
  border-radius: 0 !important;
  box-shadow: 0 0 16px rgba(45, 212, 191, 0.24), -2px 0 0 rgba(139, 92, 246, 0.55) !important;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-ravenborn ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 14% 16%, rgba(45, 212, 191, 0.20), transparent 46%),
    radial-gradient(circle at 86% 84%, rgba(139, 92, 246, 0.22), transparent 50%),
    linear-gradient(145deg, var(--ct-bg-start, rgba(7, 10, 20, 0.97)), var(--ct-bg-end, rgba(12, 7, 24, 0.98))) !important;
  border: 2px solid var(--ct-primary, #2dd4bf) !important;
  clip-path: polygon(0 12px, 12px 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%);
  border-radius: 0 !important;
  animation: ravenbornPulse 4s ease-in-out infinite;
}
body.champ-fx-ravenborn .gs-title,
body.champ-fx-ravenborn .gs-champ-name,
body.champ-fx-ravenborn .lb-rank,
body.champ-fx-ravenborn .sp-title,
body.champ-fx-ravenborn .goal-title,
body.champ-fx-ravenborn .poll-q,
body.champ-fx-ravenborn .gw-title,
body.champ-fx-ravenborn .sched-title,
body.champ-fx-ravenborn .al-author,
body.champ-fx-ravenborn .lt-topic,
body.champ-fx-ravenborn .qna-author,
body.champ-fx-ravenborn .tron-topic,
body.champ-fx-ravenborn .val-rank-name { color: #f0fdfa !important; text-shadow: 0 0 12px rgba(45, 212, 191, 0.8), 0 0 8px rgba(139, 92, 246, 0.6) !important; }
body.champ-fx-ravenborn .gs-lp-fill,
body.champ-fx-ravenborn .lb-lp-fill,
body.champ-fx-ravenborn .goal-fill,
body.champ-fx-ravenborn .sp-prog-fill,
body.champ-fx-ravenborn .val-rr-fill { background: linear-gradient(90deg, #2dd4bf, #8b5cf6, #e2e8f0) !important; }

body.champ-fx-elementalist .msg-row {
  background:
    linear-gradient(125deg, rgba(253, 224, 71, 0.14), rgba(56, 189, 248, 0.12) 50%, rgba(232, 121, 249, 0.14)),
    linear-gradient(135deg, var(--ct-bg-start, rgba(10, 14, 34, 0.95)), var(--ct-bg-end, rgba(18, 12, 36, 0.96))) !important;
  border: 1.5px solid var(--ct-primary, #fde047) !important;
  border-left: 4px solid var(--ct-secondary, #38bdf8) !important;
  border-radius: 10px !important;
  box-shadow: 0 0 16px rgba(253, 224, 71, 0.24), inset 0 0 10px rgba(56, 189, 248, 0.14) !important;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-elementalist ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 14% 14%, rgba(253, 224, 71, 0.22), transparent 44%),
    radial-gradient(circle at 86% 20%, rgba(56, 189, 248, 0.20), transparent 46%),
    radial-gradient(circle at 50% 88%, rgba(232, 121, 249, 0.20), transparent 50%),
    linear-gradient(145deg, var(--ct-bg-start, rgba(10, 14, 34, 0.95)), var(--ct-bg-end, rgba(18, 12, 36, 0.96))) !important;
  border: 2px solid #fde047 !important;
  border-radius: 12px !important;
  animation: elementalistCycle 6s ease-in-out infinite;
}
body.champ-fx-elementalist .gs-title,
body.champ-fx-elementalist .gs-champ-name,
body.champ-fx-elementalist .lb-rank,
body.champ-fx-elementalist .sp-title,
body.champ-fx-elementalist .goal-title,
body.champ-fx-elementalist .poll-q,
body.champ-fx-elementalist .gw-title,
body.champ-fx-elementalist .sched-title,
body.champ-fx-elementalist .al-author,
body.champ-fx-elementalist .lt-topic,
body.champ-fx-elementalist .qna-author,
body.champ-fx-elementalist .tron-topic,
body.champ-fx-elementalist .val-rank-name { color: #fefce8 !important; text-shadow: 0 0 12px rgba(253, 224, 71, 0.78), 0 0 8px rgba(56, 189, 248, 0.55) !important; }
body.champ-fx-elementalist .gs-lp-fill,
body.champ-fx-elementalist .lb-lp-fill,
body.champ-fx-elementalist .goal-fill,
body.champ-fx-elementalist .sp-prog-fill,
body.champ-fx-elementalist .val-rr-fill { background: linear-gradient(90deg, #fde047, #38bdf8, #e879f9, #fb7185) !important; }

body.champ-fx-high-noon .msg-row {
  background:
    linear-gradient(125deg, rgba(255, 90, 31, 0.16), rgba(245, 158, 11, 0.10) 55%, rgba(220, 38, 38, 0.14)),
    linear-gradient(135deg, var(--ct-bg-start, rgba(20, 8, 5, 0.97)), var(--ct-bg-end, rgba(12, 6, 5, 0.98))) !important;
  border: 1.5px solid var(--ct-primary, #ff5a1f) !important;
  border-left: 4px solid var(--ct-secondary, #f59e0b) !important;
  clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 8px, 100% 100%, 10px 100%, 0 calc(100% - 8px));
  border-radius: 0 !important;
  box-shadow: 0 0 16px rgba(255, 90, 31, 0.28), -2px 0 0 rgba(245, 158, 11, 0.55) !important;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-high-noon ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 86% 16%, rgba(245, 158, 11, 0.22), transparent 46%),
    radial-gradient(circle at 14% 86%, rgba(220, 38, 38, 0.24), transparent 50%),
    linear-gradient(145deg, var(--ct-bg-start, rgba(20, 8, 5, 0.97)), var(--ct-bg-end, rgba(12, 6, 5, 0.98))) !important;
  border: 2px solid var(--ct-primary, #ff5a1f) !important;
  clip-path: polygon(8px 0, calc(100% - 8px) 0, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0 calc(100% - 8px), 0 8px);
  border-radius: 0 !important;
  animation: highNoonEmber 3.4s ease-in-out infinite;
}
body.champ-fx-high-noon .gs-title,
body.champ-fx-high-noon .gs-champ-name,
body.champ-fx-high-noon .lb-rank,
body.champ-fx-high-noon .sp-title,
body.champ-fx-high-noon .goal-title,
body.champ-fx-high-noon .poll-q,
body.champ-fx-high-noon .gw-title,
body.champ-fx-high-noon .sched-title,
body.champ-fx-high-noon .al-author,
body.champ-fx-high-noon .lt-topic,
body.champ-fx-high-noon .qna-author,
body.champ-fx-high-noon .tron-topic,
body.champ-fx-high-noon .val-rank-name { color: #fff7ed !important; text-shadow: 0 0 12px rgba(255, 90, 31, 0.85), 0 0 6px rgba(245, 158, 11, 0.6) !important; }
body.champ-fx-high-noon .gs-lp-fill,
body.champ-fx-high-noon .lb-lp-fill,
body.champ-fx-high-noon .goal-fill,
body.champ-fx-high-noon .sp-prog-fill,
body.champ-fx-high-noon .val-rr-fill { background: linear-gradient(90deg, #dc2626, #ff5a1f, #f59e0b) !important; }

body.champ-fx-arcane-prestige .msg-row {
  background:
    linear-gradient(125deg, rgba(243, 207, 122, 0.14), rgba(56, 189, 248, 0.12) 60%, rgba(9, 14, 30, 0.96)),
    linear-gradient(135deg, var(--ct-bg-start, rgba(9, 14, 30, 0.96)), var(--ct-bg-end, rgba(15, 20, 38, 0.97))) !important;
  border: 1.5px solid var(--ct-primary, #f3cf7a) !important;
  border-left: 4px solid var(--ct-secondary, #38bdf8) !important;
  clip-path: polygon(6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px), 0 6px);
  border-radius: 0 !important;
  box-shadow: 0 0 16px rgba(243, 207, 122, 0.24), -2px 0 0 rgba(56, 189, 248, 0.55) !important;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-arcane-prestige ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 14% 14%, rgba(243, 207, 122, 0.22), transparent 46%),
    radial-gradient(circle at 86% 86%, rgba(56, 189, 248, 0.20), transparent 50%),
    linear-gradient(145deg, var(--ct-bg-start, rgba(9, 14, 30, 0.96)), var(--ct-bg-end, rgba(15, 20, 38, 0.97))) !important;
  border: 2px solid var(--ct-primary, #f3cf7a) !important;
  clip-path: polygon(10px 0, calc(100% - 10px) 0, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0 calc(100% - 10px), 0 10px);
  border-radius: 0 !important;
  animation: arcanePrestigeGlow 4s ease-in-out infinite;
}
body.champ-fx-arcane-prestige .gs-title,
body.champ-fx-arcane-prestige .gs-champ-name,
body.champ-fx-arcane-prestige .lb-rank,
body.champ-fx-arcane-prestige .sp-title,
body.champ-fx-arcane-prestige .goal-title,
body.champ-fx-arcane-prestige .poll-q,
body.champ-fx-arcane-prestige .gw-title,
body.champ-fx-arcane-prestige .sched-title,
body.champ-fx-arcane-prestige .al-author,
body.champ-fx-arcane-prestige .lt-topic,
body.champ-fx-arcane-prestige .qna-author,
body.champ-fx-arcane-prestige .tron-topic,
body.champ-fx-arcane-prestige .val-rank-name { color: #fefce8 !important; text-shadow: 0 0 12px rgba(243, 207, 122, 0.8), 0 0 8px rgba(56, 189, 248, 0.55) !important; }
body.champ-fx-arcane-prestige .gs-lp-fill,
body.champ-fx-arcane-prestige .lb-lp-fill,
body.champ-fx-arcane-prestige .goal-fill,
body.champ-fx-arcane-prestige .sp-prog-fill,
body.champ-fx-arcane-prestige .val-rr-fill { background: linear-gradient(90deg, #38bdf8, #f3cf7a, #fef9c3) !important; }

body.champ-fx-prestige-cosmic .msg-row {
  background:
    linear-gradient(125deg, rgba(250, 204, 21, 0.14), rgba(192, 132, 252, 0.14) 55%, rgba(224, 231, 255, 0.08)),
    linear-gradient(135deg, var(--ct-bg-start, rgba(10, 7, 24, 0.97)), var(--ct-bg-end, rgba(16, 10, 32, 0.98))) !important;
  border: 1.5px solid var(--ct-primary, #facc15) !important;
  border-left: 4px solid var(--ct-secondary, #c084fc) !important;
  clip-path: polygon(8px 0, calc(100% - 8px) 0, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0 calc(100% - 8px), 0 8px);
  border-radius: 0 !important;
  box-shadow: 0 0 18px rgba(250, 204, 21, 0.26), -2px 0 0 rgba(192, 132, 252, 0.55) !important;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-prestige-cosmic ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 86% 14%, rgba(250, 204, 21, 0.24), transparent 44%),
    radial-gradient(circle at 14% 86%, rgba(192, 132, 252, 0.24), transparent 48%),
    radial-gradient(circle at 50% 50%, rgba(224, 231, 255, 0.08), transparent 60%),
    linear-gradient(145deg, var(--ct-bg-start, rgba(10, 7, 24, 0.97)), var(--ct-bg-end, rgba(16, 10, 32, 0.98))) !important;
  border: 2px solid var(--ct-primary, #facc15) !important;
  clip-path: polygon(12px 0, calc(100% - 12px) 0, 100% 12px, 100% calc(100% - 12px), calc(100% - 12px) 100%, 12px 100%, 0 calc(100% - 12px), 0 12px);
  border-radius: 0 !important;
  animation: prestigeCosmicGlow 3.8s ease-in-out infinite;
}
body.champ-fx-prestige-cosmic .gs-title,
body.champ-fx-prestige-cosmic .gs-champ-name,
body.champ-fx-prestige-cosmic .lb-rank,
body.champ-fx-prestige-cosmic .sp-title,
body.champ-fx-prestige-cosmic .goal-title,
body.champ-fx-prestige-cosmic .poll-q,
body.champ-fx-prestige-cosmic .gw-title,
body.champ-fx-prestige-cosmic .sched-title,
body.champ-fx-prestige-cosmic .al-author,
body.champ-fx-prestige-cosmic .lt-topic,
body.champ-fx-prestige-cosmic .qna-author,
body.champ-fx-prestige-cosmic .tron-topic,
body.champ-fx-prestige-cosmic .val-rank-name { color: #faf5ff !important; text-shadow: 0 0 12px rgba(250, 204, 21, 0.8), 0 0 8px rgba(192, 132, 252, 0.65) !important; }
body.champ-fx-prestige-cosmic .gs-lp-fill,
body.champ-fx-prestige-cosmic .lb-lp-fill,
body.champ-fx-prestige-cosmic .goal-fill,
body.champ-fx-prestige-cosmic .sp-prog-fill,
body.champ-fx-prestige-cosmic .val-rr-fill { background: linear-gradient(90deg, #c084fc, #facc15, #e0e7ff) !important; }

body.champ-fx-god-king .msg-row {
  background:
    linear-gradient(125deg, rgba(239, 68, 68, 0.18), rgba(251, 191, 36, 0.12) 60%, rgba(18, 6, 8, 0.97)),
    linear-gradient(135deg, var(--ct-bg-start, rgba(18, 6, 8, 0.97)), var(--ct-bg-end, rgba(12, 8, 12, 0.98))) !important;
  border: 1.5px solid var(--ct-primary, #ef4444) !important;
  border-left: 4px solid var(--ct-secondary, #fbbf24) !important;
  clip-path: polygon(0 0, calc(100% - 12px) 0, 100% 10px, 100% 100%, 12px 100%, 0 calc(100% - 10px));
  border-radius: 0 !important;
  box-shadow: 0 0 18px rgba(239, 68, 68, 0.30), -2px 0 0 rgba(251, 191, 36, 0.6) !important;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-god-king ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 86% 14%, rgba(251, 191, 36, 0.24), transparent 46%),
    radial-gradient(circle at 14% 86%, rgba(239, 68, 68, 0.26), transparent 50%),
    linear-gradient(145deg, var(--ct-bg-start, rgba(18, 6, 8, 0.97)), var(--ct-bg-end, rgba(12, 8, 12, 0.98))) !important;
  border: 2px solid var(--ct-primary, #ef4444) !important;
  clip-path: polygon(0 0, calc(100% - 16px) 0, 100% 14px, 100% 100%, 16px 100%, 0 calc(100% - 14px));
  border-radius: 0 !important;
  animation: godKingAura 3.4s ease-in-out infinite;
}
body.champ-fx-god-king .gs-title,
body.champ-fx-god-king .gs-champ-name,
body.champ-fx-god-king .lb-rank,
body.champ-fx-god-king .sp-title,
body.champ-fx-god-king .goal-title,
body.champ-fx-god-king .poll-q,
body.champ-fx-god-king .gw-title,
body.champ-fx-god-king .sched-title,
body.champ-fx-god-king .al-author,
body.champ-fx-god-king .lt-topic,
body.champ-fx-god-king .qna-author,
body.champ-fx-god-king .tron-topic,
body.champ-fx-god-king .val-rank-name { color: #fef3c7 !important; text-shadow: 0 0 12px rgba(239, 68, 68, 0.85), 0 0 8px rgba(251, 191, 36, 0.65) !important; }
body.champ-fx-god-king .gs-lp-fill,
body.champ-fx-god-king .lb-lp-fill,
body.champ-fx-god-king .goal-fill,
body.champ-fx-god-king .sp-prog-fill,
body.champ-fx-god-king .val-rr-fill { background: linear-gradient(90deg, #b91c1c, #ef4444, #fbbf24, #fef3c7) !important; }

body.champ-fx-radiant-cloud .msg-row {
  background:
    linear-gradient(125deg, rgba(251, 191, 36, 0.14), rgba(52, 211, 153, 0.12) 55%, rgba(244, 63, 94, 0.10)),
    linear-gradient(135deg, var(--ct-bg-start, rgba(8, 18, 16, 0.96)), var(--ct-bg-end, rgba(20, 13, 8, 0.97))) !important;
  border: 1.5px solid var(--ct-primary, #fbbf24) !important;
  border-left: 4px solid var(--ct-secondary, #34d399) !important;
  border-radius: 10px !important;
  box-shadow: 0 0 16px rgba(251, 191, 36, 0.26), inset 0 0 10px rgba(52, 211, 153, 0.14) !important;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-radiant-cloud ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 14% 14%, rgba(251, 191, 36, 0.24), transparent 46%),
    radial-gradient(circle at 86% 84%, rgba(52, 211, 153, 0.20), transparent 48%),
    radial-gradient(circle at 84% 18%, rgba(244, 63, 94, 0.14), transparent 42%),
    linear-gradient(145deg, var(--ct-bg-start, rgba(8, 18, 16, 0.96)), var(--ct-bg-end, rgba(20, 13, 8, 0.97))) !important;
  border: 2px solid var(--ct-primary, #fbbf24) !important;
  border-radius: 10px !important;
  animation: radiantCloudGlow 3.8s ease-in-out infinite;
}
body.champ-fx-radiant-cloud .gs-title,
body.champ-fx-radiant-cloud .gs-champ-name,
body.champ-fx-radiant-cloud .lb-rank,
body.champ-fx-radiant-cloud .sp-title,
body.champ-fx-radiant-cloud .goal-title,
body.champ-fx-radiant-cloud .poll-q,
body.champ-fx-radiant-cloud .gw-title,
body.champ-fx-radiant-cloud .sched-title,
body.champ-fx-radiant-cloud .al-author,
body.champ-fx-radiant-cloud .lt-topic,
body.champ-fx-radiant-cloud .qna-author,
body.champ-fx-radiant-cloud .tron-topic,
body.champ-fx-radiant-cloud .val-rank-name { color: #fefce8 !important; text-shadow: 0 0 12px rgba(251, 191, 36, 0.85), 0 0 8px rgba(52, 211, 153, 0.55) !important; }
body.champ-fx-radiant-cloud .gs-lp-fill,
body.champ-fx-radiant-cloud .lb-lp-fill,
body.champ-fx-radiant-cloud .goal-fill,
body.champ-fx-radiant-cloud .sp-prog-fill,
body.champ-fx-radiant-cloud .val-rr-fill { background: linear-gradient(90deg, #10b981, #fbbf24, #f43f5e) !important; }

body.champ-fx-soul-fighter .msg-row {
  background:
    repeating-linear-gradient(-45deg, rgba(34, 211, 238, 0.08) 0 6px, rgba(255, 31, 113, 0.06) 6px 12px, transparent 12px 24px),
    linear-gradient(135deg, var(--ct-bg-start, rgba(11, 8, 22, 0.97)), var(--ct-bg-end, rgba(20, 6, 22, 0.98))) !important;
  border: 2px solid var(--ct-primary, #22d3ee) !important;
  border-left: 5px solid var(--ct-secondary, #ff1f71) !important;
  clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px));
  border-radius: 0 !important;
  box-shadow: 3px 3px 0 rgba(255, 31, 113, 0.78) !important;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-soul-fighter ${s}`).join(',\n')} {
  background:
    repeating-linear-gradient(-45deg, rgba(34, 211, 238, 0.06) 0 8px, rgba(255, 31, 113, 0.05) 8px 16px, transparent 16px 32px),
    radial-gradient(circle at 86% 14%, rgba(255, 31, 113, 0.22), transparent 46%),
    radial-gradient(circle at 14% 86%, rgba(34, 211, 238, 0.20), transparent 48%),
    linear-gradient(145deg, var(--ct-bg-start, rgba(11, 8, 22, 0.97)), var(--ct-bg-end, rgba(20, 6, 22, 0.98))) !important;
  border: 2.5px solid var(--ct-primary, #22d3ee) !important;
  clip-path: polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 14px 100%, 0 calc(100% - 14px));
  border-radius: 0 !important;
  animation: soulFighterPulse 3.2s ease-in-out infinite;
}
body.champ-fx-soul-fighter .gs-title,
body.champ-fx-soul-fighter .gs-champ-name,
body.champ-fx-soul-fighter .lb-rank,
body.champ-fx-soul-fighter .sp-title,
body.champ-fx-soul-fighter .goal-title,
body.champ-fx-soul-fighter .poll-q,
body.champ-fx-soul-fighter .gw-title,
body.champ-fx-soul-fighter .sched-title,
body.champ-fx-soul-fighter .al-author,
body.champ-fx-soul-fighter .lt-topic,
body.champ-fx-soul-fighter .qna-author,
body.champ-fx-soul-fighter .tron-topic,
body.champ-fx-soul-fighter .val-rank-name { color: #ffffff !important; text-shadow: 2px 2px 0 rgba(255, 31, 113, 0.9), 0 0 10px rgba(34, 211, 238, 0.75) !important; }
body.champ-fx-soul-fighter .gs-lp-fill,
body.champ-fx-soul-fighter .lb-lp-fill,
body.champ-fx-soul-fighter .goal-fill,
body.champ-fx-soul-fighter .sp-prog-fill,
body.champ-fx-soul-fighter .val-rr-fill { background: linear-gradient(90deg, #22d3ee, #ff1f71, #facc15) !important; }

body.champ-fx-blossom-springs .msg-row {
  background:
    linear-gradient(125deg, rgba(94, 234, 212, 0.14), rgba(251, 113, 133, 0.12) 55%, rgba(253, 230, 138, 0.10)),
    linear-gradient(135deg, var(--ct-bg-start, rgba(10, 18, 28, 0.94)), var(--ct-bg-end, rgba(22, 12, 26, 0.95))) !important;
  border: 1.5px solid var(--ct-primary, #5eead4) !important;
  border-left: 4px solid var(--ct-secondary, #fb7185) !important;
  border-radius: 14px !important;
  box-shadow: 0 0 18px rgba(94, 234, 212, 0.24), inset 0 0 12px rgba(251, 113, 133, 0.12) !important;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-blossom-springs ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 16% 16%, rgba(94, 234, 212, 0.22), transparent 48%),
    radial-gradient(circle at 86% 84%, rgba(251, 113, 133, 0.22), transparent 50%),
    radial-gradient(circle at 82% 16%, rgba(253, 230, 138, 0.16), transparent 44%),
    linear-gradient(145deg, var(--ct-bg-start, rgba(10, 18, 28, 0.94)), var(--ct-bg-end, rgba(22, 12, 26, 0.95))) !important;
  border: 2px solid var(--ct-primary, #5eead4) !important;
  border-radius: 16px !important;
  animation: blossomSpringsGlow 4.4s ease-in-out infinite;
}
body.champ-fx-blossom-springs .gs-title,
body.champ-fx-blossom-springs .gs-champ-name,
body.champ-fx-blossom-springs .lb-rank,
body.champ-fx-blossom-springs .sp-title,
body.champ-fx-blossom-springs .goal-title,
body.champ-fx-blossom-springs .poll-q,
body.champ-fx-blossom-springs .gw-title,
body.champ-fx-blossom-springs .sched-title,
body.champ-fx-blossom-springs .al-author,
body.champ-fx-blossom-springs .lt-topic,
body.champ-fx-blossom-springs .qna-author,
body.champ-fx-blossom-springs .tron-topic,
body.champ-fx-blossom-springs .val-rank-name { color: #fff1f2 !important; text-shadow: 0 0 12px rgba(94, 234, 212, 0.78), 0 0 8px rgba(251, 113, 133, 0.55) !important; }
body.champ-fx-blossom-springs .gs-lp-fill,
body.champ-fx-blossom-springs .lb-lp-fill,
body.champ-fx-blossom-springs .goal-fill,
body.champ-fx-blossom-springs .sp-prog-fill,
body.champ-fx-blossom-springs .val-rr-fill { background: linear-gradient(90deg, #5eead4, #fb7185, #fde68a) !important; }

body.champ-fx-rain-shepherd-milio .msg-row {
  background:
    linear-gradient(90deg, rgba(45, 212, 191, 0.14), rgba(250, 204, 21, 0.08) 65%, transparent),
    linear-gradient(135deg, #0c1615, #162624) !important;
  border: 1.5px solid rgba(45, 212, 191, 0.7) !important;
  border-left: 4px solid #facc15 !important;
  border-radius: 12px !important;
  box-shadow: 0 0 16px rgba(45, 212, 191, 0.2), inset 0 0 10px rgba(22, 38, 36, 0.5) !important;
}
${ALL_OVERLAY_CARDS_SEL.filter((s) => s !== '.map-cover' && s !== '.cover').map((s) => `body.champ-fx-rain-shepherd-milio ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 12% 16%, rgba(45, 212, 191, 0.2), transparent 46%),
    radial-gradient(circle at 88% 84%, rgba(250, 204, 21, 0.16), transparent 46%),
    linear-gradient(145deg, rgba(12, 22, 21, 0.97), rgba(22, 38, 36, 0.98)) !important;
  border: 2px solid #2dd4bf !important;
  border-radius: 14px !important;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.68), 0 0 22px rgba(45, 212, 191, 0.24), inset 0 0 0 3px rgba(12, 22, 21, 0.88), inset 0 0 0 4px rgba(16, 185, 129, 0.45) !important;
}
/* Modul 2: Ultra-thin 3px Pond Emerald & Moss Minimap Frame (unobstructed interior) */
body.champ-fx-rain-shepherd-milio .map-cover,
body.champ-fx-rain-shepherd-milio .cover {
  background: linear-gradient(155deg, rgba(12, 22, 21, 0.94), rgba(22, 38, 36, 0.96)) !important;
  border: 2.5px solid #10b981 !important;
  border-radius: 10px !important;
  box-shadow: 0 0 10px rgba(45, 212, 191, 0.3) !important;
}
/* Modul 4: Cozy Rainforest Slate Alert Plaque with Fuemigo Raincoat Badge left & Raindrop Sparkles right */
body.champ-fx-rain-shepherd-milio .alert-card.visible {
  border: 2px solid #2dd4bf !important;
  border-radius: 16px !important;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.72), 0 0 24px rgba(45, 212, 191, 0.36), inset 0 0 0 3px #0c1615, inset 0 0 0 4.5px rgba(250, 204, 21, 0.55) !important;
}
body.champ-fx-rain-shepherd-milio .alert-card.visible::before {
  content: "";
  position: absolute;
  left: 12px;
  top: 50%;
  width: 26px;
  height: 26px;
  margin-top: -13px;
  background-repeat: no-repeat;
  background-size: contain;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 28 28'%3E%3Cpath d='M5 17 A9 9 0 0 1 23 17 Z' fill='%23facc15' stroke='%23f0fdfa' stroke-width='1.2'/%3E%3Ccircle cx='14' cy='18' r='6.5' fill='%23162624' stroke='%232dd4bf' stroke-width='1.3'/%3E%3Ccircle cx='11.5' cy='17.5' r='1.3' fill='%23facc15'/%3E%3Ccircle cx='16.5' cy='17.5' r='1.3' fill='%23facc15'/%3E%3C/svg%3E");
  pointer-events: none;
  z-index: 9;
}
body.champ-fx-rain-shepherd-milio .alert-card.visible::after {
  content: "";
  position: absolute;
  right: 12px;
  top: 50%;
  width: 22px;
  height: 22px;
  margin-top: -11px;
  background-repeat: no-repeat;
  background-size: contain;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 3 C12 3 18 11 18 15 A6 6 0 1 1 6 15 C6 11 12 3 12 3 Z' fill='%237dd3fc' stroke='%23f0fdfa' stroke-width='1.1'/%3E%3Ccircle cx='10' cy='14' r='1.5' fill='%23ffffff'/%3E%3C/svg%3E");
  pointer-events: none;
  z-index: 9;
}
body.champ-fx-rain-shepherd-milio .gs-title,
body.champ-fx-rain-shepherd-milio .gs-champ-name,
body.champ-fx-rain-shepherd-milio .lb-rank,
body.champ-fx-rain-shepherd-milio .sp-title,
body.champ-fx-rain-shepherd-milio .goal-title,
body.champ-fx-rain-shepherd-milio .poll-q,
body.champ-fx-rain-shepherd-milio .gw-title,
body.champ-fx-rain-shepherd-milio .sched-title,
body.champ-fx-rain-shepherd-milio .al-author,
body.champ-fx-rain-shepherd-milio .lt-topic,
body.champ-fx-rain-shepherd-milio .qna-author,
body.champ-fx-rain-shepherd-milio .tron-topic,
body.champ-fx-rain-shepherd-milio .val-rank-name { color: #f0fdfa !important; text-shadow: 0 0 10px rgba(45, 212, 191, 0.72), 0 0 8px rgba(250, 204, 21, 0.45) !important; }
body.champ-fx-rain-shepherd-milio .gs-lp-fill,
body.champ-fx-rain-shepherd-milio .lb-lp-fill,
body.champ-fx-rain-shepherd-milio .goal-fill,
body.champ-fx-rain-shepherd-milio .sp-prog-fill,
body.champ-fx-rain-shepherd-milio .val-rr-fill { background: linear-gradient(90deg, #10b981, #2dd4bf, #7dd3fc, #facc15) !important; }

/* Winterblessed Senna — Polaris Aurora & Stained-Glass Cathedral HUD */
body.champ-fx-winterblessed-senna .msg-row {
  background:
    linear-gradient(90deg, rgba(56, 189, 248, 0.16), rgba(192, 132, 252, 0.12) 55%, rgba(245, 158, 11, 0.08)),
    linear-gradient(135deg, #080e1c, #120c22) !important;
  border: 1.5px solid rgba(56, 189, 248, 0.72) !important;
  border-left: 4px solid #f59e0b !important;
  border-radius: 10px !important;
  box-shadow: 0 0 18px rgba(56, 189, 248, 0.24), inset 0 0 10px rgba(192, 132, 252, 0.18) !important;
}
${ALL_OVERLAY_CARDS_SEL.filter((s) => s !== '.map-cover' && s !== '.cover').map((s) => `body.champ-fx-winterblessed-senna ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 12% 14%, rgba(45, 212, 191, 0.2), transparent 44%),
    radial-gradient(circle at 86% 20%, rgba(192, 132, 252, 0.22), transparent 46%),
    radial-gradient(circle at 50% 92%, rgba(245, 158, 11, 0.16), transparent 48%),
    linear-gradient(145deg, rgba(8, 14, 28, 0.96), rgba(18, 12, 34, 0.97)) !important;
  border: 2px solid #38bdf8 !important;
  border-radius: 12px !important;
  box-shadow: 0 12px 34px rgba(0, 0, 0, 0.72), 0 0 24px rgba(56, 189, 248, 0.28), inset 0 0 0 3px rgba(8, 14, 28, 0.9), inset 0 0 0 4.5px rgba(245, 158, 11, 0.62) !important;
}
body.champ-fx-winterblessed-senna .map-cover,
body.champ-fx-winterblessed-senna .cover {
  background: linear-gradient(155deg, rgba(8, 14, 28, 0.94), rgba(18, 12, 34, 0.96)) !important;
  border: 2.5px solid #f59e0b !important;
  border-radius: 8px !important;
  box-shadow: 0 0 14px rgba(56, 189, 248, 0.42), inset 0 0 0 1px rgba(192, 132, 252, 0.45) !important;
}
body.champ-fx-winterblessed-senna .alert-card.visible {
  border: 2px solid #f59e0b !important;
  border-radius: 14px !important;
  box-shadow: 0 14px 38px rgba(0, 0, 0, 0.78), 0 0 28px rgba(56, 189, 248, 0.45), inset 0 0 0 3px #080e1c, inset 0 0 0 4.5px rgba(192, 132, 252, 0.65) !important;
}
body.champ-fx-winterblessed-senna .alert-card.visible::before {
  content: "";
  position: absolute;
  left: 12px;
  top: 50%;
  width: 26px;
  height: 26px;
  margin-top: -13px;
  background-repeat: no-repeat;
  background-size: contain;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 28 28'%3E%3Cpolygon points='14,1 16.8,10.2 26,14 16.8,17.8 14,27 11.2,17.8 2,14 11.2,10.2' fill='%23f59e0b' stroke='%23f0f9ff' stroke-width='1.1'/%3E%3Ccircle cx='14' cy='14' r='3.2' fill='%2338bdf8'/%3E%3C/svg%3E");
  pointer-events: none;
  z-index: 9;
}
body.champ-fx-winterblessed-senna .alert-card.visible::after {
  content: "";
  position: absolute;
  right: 12px;
  top: 50%;
  width: 24px;
  height: 24px;
  margin-top: -12px;
  background-repeat: no-repeat;
  background-size: contain;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpolygon points='12,2 19,12 12,22 5,12' fill='%23c084fc' fill-opacity='0.85' stroke='%23bae6fd' stroke-width='1.3'/%3E%3Cpolygon points='12,6 15.5,12 12,18 8.5,12' fill='%2338bdf8'/%3E%3C/svg%3E");
  pointer-events: none;
  z-index: 9;
}
body.champ-fx-winterblessed-senna .gs-title,
body.champ-fx-winterblessed-senna .gs-champ-name,
body.champ-fx-winterblessed-senna .lb-rank,
body.champ-fx-winterblessed-senna .sp-title,
body.champ-fx-winterblessed-senna .goal-title,
body.champ-fx-winterblessed-senna .poll-q,
body.champ-fx-winterblessed-senna .gw-title,
body.champ-fx-winterblessed-senna .sched-title,
body.champ-fx-winterblessed-senna .al-author,
body.champ-fx-winterblessed-senna .lt-topic,
body.champ-fx-winterblessed-senna .qna-author,
body.champ-fx-winterblessed-senna .tron-topic,
body.champ-fx-winterblessed-senna .val-rank-name { color: #f0f9ff !important; text-shadow: 0 0 12px rgba(56, 189, 248, 0.8), 0 0 8px rgba(245, 158, 11, 0.55) !important; }
body.champ-fx-winterblessed-senna .gs-lp-fill,
body.champ-fx-winterblessed-senna .lb-lp-fill,
body.champ-fx-winterblessed-senna .goal-fill,
body.champ-fx-winterblessed-senna .sp-prog-fill,
body.champ-fx-winterblessed-senna .val-rr-fill { background: linear-gradient(90deg, #2dd4bf, #38bdf8, #c084fc, #f59e0b) !important; }

/* HEARTSTEEL Kayn — Dynamic 3-Form (Base Dual / Shadow Assassin Cyan / Rhaast Crimson) + Live Music EQ */
body.champ-fx-heartsteel-kayn .msg-row {
  background: linear-gradient(125deg, rgba(9, 14, 28, 0.96), rgba(26, 9, 20, 0.96)) !important;
  border: 1.5px solid rgba(0, 240, 255, 0.72) !important;
  border-left: 4px solid #ff1e56 !important;
  border-radius: 8px !important;
  box-shadow: 0 0 16px rgba(0, 240, 255, 0.22), 0 0 12px rgba(255, 30, 86, 0.18) !important;
}
body.champ-fx-heartsteel-kayn.kayn-form-shadow .msg-row {
  background: linear-gradient(135deg, rgba(5, 16, 36, 0.97), rgba(8, 28, 56, 0.97)) !important;
  border-color: rgba(0, 240, 255, 0.88) !important;
  border-left: 4px solid #00f0ff !important;
  box-shadow: 0 0 20px rgba(0, 240, 255, 0.34) !important;
}
body.champ-fx-heartsteel-kayn.kayn-form-rhaast .msg-row {
  background: linear-gradient(135deg, rgba(28, 7, 14, 0.97), rgba(44, 10, 18, 0.97)) !important;
  border-color: rgba(255, 30, 86, 0.88) !important;
  border-left: 4px solid #f97316 !important;
  box-shadow: 0 0 20px rgba(255, 30, 86, 0.36) !important;
}
${ALL_OVERLAY_CARDS_SEL.filter((s) => s !== '.map-cover' && s !== '.cover').map((s) => `body.champ-fx-heartsteel-kayn ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 12% 18%, rgba(0, 240, 255, 0.22), transparent 46%),
    radial-gradient(circle at 88% 82%, rgba(255, 30, 86, 0.24), transparent 48%),
    linear-gradient(145deg, rgba(9, 11, 22, 0.97), rgba(22, 9, 20, 0.98)) !important;
  border: 2px solid #00f0ff !important;
  border-right-color: #ff1e56 !important;
  border-bottom-color: #ff1e56 !important;
  border-radius: 10px !important;
  box-shadow: 0 12px 34px rgba(0, 0, 0, 0.76), 0 0 22px rgba(0, 240, 255, 0.24), 0 0 18px rgba(255, 30, 86, 0.22) !important;
}
${ALL_OVERLAY_CARDS_SEL.filter((s) => s !== '.map-cover' && s !== '.cover').map((s) => `body.champ-fx-heartsteel-kayn.kayn-form-shadow ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 18% 16%, rgba(0, 240, 255, 0.3), transparent 48%),
    radial-gradient(circle at 84% 84%, rgba(56, 189, 248, 0.22), transparent 48%),
    linear-gradient(145deg, rgba(4, 14, 30, 0.97), rgba(8, 22, 46, 0.98)) !important;
  border-color: #00f0ff !important;
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.76), 0 0 28px rgba(0, 240, 255, 0.36) !important;
}
${ALL_OVERLAY_CARDS_SEL.filter((s) => s !== '.map-cover' && s !== '.cover').map((s) => `body.champ-fx-heartsteel-kayn.kayn-form-rhaast ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 16% 18%, rgba(255, 30, 86, 0.32), transparent 48%),
    radial-gradient(circle at 84% 84%, rgba(249, 115, 22, 0.22), transparent 48%),
    linear-gradient(145deg, rgba(24, 6, 12, 0.97), rgba(40, 8, 16, 0.98)) !important;
  border-color: #ff1e56 !important;
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.78), 0 0 28px rgba(255, 30, 86, 0.4) !important;
}
body.champ-fx-heartsteel-kayn .map-cover,
body.champ-fx-heartsteel-kayn .cover {
  border: 2.5px solid #00f0ff !important;
  border-right-color: #ff1e56 !important;
  border-bottom-color: #ff1e56 !important;
  border-radius: 6px !important;
}
body.champ-fx-heartsteel-kayn.kayn-form-shadow .map-cover,
body.champ-fx-heartsteel-kayn.kayn-form-shadow .cover { border-color: #00f0ff !important; box-shadow: 0 0 16px rgba(0, 240, 255, 0.5) !important; }
body.champ-fx-heartsteel-kayn.kayn-form-rhaast .map-cover,
body.champ-fx-heartsteel-kayn.kayn-form-rhaast .cover { border-color: #ff1e56 !important; box-shadow: 0 0 16px rgba(255, 30, 86, 0.55) !important; }
body.champ-fx-heartsteel-kayn .gs-lp-fill,
body.champ-fx-heartsteel-kayn .lb-lp-fill,
body.champ-fx-heartsteel-kayn .goal-fill,
body.champ-fx-heartsteel-kayn .sp-prog-fill,
body.champ-fx-heartsteel-kayn .val-rr-fill { background: linear-gradient(90deg, #00f0ff, #facc15, #ff1e56) !important; }
body.champ-fx-heartsteel-kayn.kayn-form-shadow .gs-lp-fill,
body.champ-fx-heartsteel-kayn.kayn-form-shadow .lb-lp-fill,
body.champ-fx-heartsteel-kayn.kayn-form-shadow .goal-fill,
body.champ-fx-heartsteel-kayn.kayn-form-shadow .sp-prog-fill { background: linear-gradient(90deg, #2563eb, #00f0ff, #ffffff) !important; }
body.champ-fx-heartsteel-kayn.kayn-form-rhaast .gs-lp-fill,
body.champ-fx-heartsteel-kayn.kayn-form-rhaast .lb-lp-fill,
body.champ-fx-heartsteel-kayn.kayn-form-rhaast .goal-fill,
body.champ-fx-heartsteel-kayn.kayn-form-rhaast .sp-prog-fill { background: linear-gradient(90deg, #991b1b, #ff1e56, #f97316, #fde047) !important; }

/* ===== EZREAL — BATTLE ACADEMIA (Anime Cel-Shading, Cyan-Blitz & Durandal Crest) ===== */
body.champ-fx-battle-academia-ezreal .msg-row {
  background:
    repeating-linear-gradient(-30deg, rgba(0, 229, 255, 0.06) 0px, rgba(0, 229, 255, 0.06) 4px, transparent 4px, transparent 14px),
    linear-gradient(125deg, #0a0e1e, #160c22) !important;
  border: 2px solid #00e5ff !important;
  border-left: 5px solid #f43f5e !important;
  border-radius: 4px !important;
  box-shadow: 4px 4px 0 #050816, 0 0 16px rgba(0, 229, 255, 0.28) !important;
}
${ALL_OVERLAY_CARDS_SEL.filter((s) => s !== '.map-cover' && s !== '.cover').map((s) => `body.champ-fx-battle-academia-ezreal ${s}`).join(',\n')} {
  background:
    repeating-linear-gradient(-28deg, rgba(0, 229, 255, 0.045) 0px, rgba(0, 229, 255, 0.045) 3px, transparent 3px, transparent 16px),
    radial-gradient(circle at 12% 14%, rgba(0, 229, 255, 0.20), transparent 44%),
    radial-gradient(circle at 88% 86%, rgba(244, 63, 94, 0.20), transparent 44%),
    linear-gradient(145deg, rgba(10, 14, 30, 0.97), rgba(22, 12, 34, 0.98)) !important;
  border: 2.5px solid #00e5ff !important;
  border-radius: 6px !important;
  box-shadow: 6px 6px 0 #050816, 0 0 24px rgba(0, 229, 255, 0.30), inset 0 0 0 2px rgba(250, 204, 21, 0.55) !important;
}
body.champ-fx-battle-academia-ezreal .map-cover,
body.champ-fx-battle-academia-ezreal .cover {
  background: linear-gradient(150deg, rgba(10, 14, 30, 0.95), rgba(22, 12, 34, 0.97)) !important;
  border: 3px solid #00e5ff !important;
  border-radius: 4px !important;
  box-shadow: 5px 5px 0 #050816, 0 0 14px rgba(0, 229, 255, 0.42), inset 0 0 0 1.5px rgba(250, 204, 21, 0.65) !important;
}
body.champ-fx-battle-academia-ezreal .alert-card.visible {
  border: 2.5px solid #facc15 !important;
  box-shadow: 6px 6px 0 #050816, 0 0 28px rgba(0, 229, 255, 0.48), inset 0 0 0 2.5px #0a0e1e, inset 0 0 0 4.5px #f43f5e !important;
}
body.champ-fx-battle-academia-ezreal .alert-card.visible::before {
  content: "";
  position: absolute;
  left: 12px;
  top: 50%;
  width: 26px;
  height: 26px;
  margin-top: -13px;
  background-repeat: no-repeat;
  background-size: contain;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 28 28'%3E%3Cpath d='M14 2 L24 6 L22 17 L14 26 L6 17 L4 6 Z' fill='%23f43f5e' stroke='%23facc15' stroke-width='2'/%3E%3Cpath d='M14 6 L19 10 L14 21 L9 10 Z' fill='%230a0e1e' stroke='%2300e5ff' stroke-width='1.4'/%3E%3Ccircle cx='14' cy='12' r='2.3' fill='%23facc15'/%3E%3C/svg%3E");
  pointer-events: none;
  z-index: 9;
}
body.champ-fx-battle-academia-ezreal .alert-card.visible::after {
  content: "";
  position: absolute;
  right: 12px;
  top: 50%;
  width: 24px;
  height: 24px;
  margin-top: -12px;
  background-repeat: no-repeat;
  background-size: contain;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M14 2 L5 13 H12 L10 22 L19 11 H12 Z' fill='%2300e5ff' stroke='%23050816' stroke-width='1.5' stroke-linejoin='round'/%3E%3C/svg%3E");
  pointer-events: none;
  z-index: 9;
}
body.champ-fx-battle-academia-ezreal .gs-title,
body.champ-fx-battle-academia-ezreal .gs-champ-name,
body.champ-fx-battle-academia-ezreal .lb-rank,
body.champ-fx-battle-academia-ezreal .sp-title,
body.champ-fx-battle-academia-ezreal .goal-title,
body.champ-fx-battle-academia-ezreal .poll-q,
body.champ-fx-battle-academia-ezreal .gw-title,
body.champ-fx-battle-academia-ezreal .sched-title,
body.champ-fx-battle-academia-ezreal .al-author,
body.champ-fx-battle-academia-ezreal .lt-topic,
body.champ-fx-battle-academia-ezreal .qna-author,
body.champ-fx-battle-academia-ezreal .tron-topic,
body.champ-fx-battle-academia-ezreal .val-rank-name { font-style: italic !important; letter-spacing: 0.03em !important; color: #f8fafc !important; text-shadow: 2px 2px 0 #050816, 0 0 12px rgba(0, 229, 255, 0.85), 0 0 6px rgba(250, 204, 21, 0.55) !important; }
body.champ-fx-battle-academia-ezreal .gs-lp-fill,
body.champ-fx-battle-academia-ezreal .lb-lp-fill,
body.champ-fx-battle-academia-ezreal .goal-fill,
body.champ-fx-battle-academia-ezreal .sp-prog-fill { background: linear-gradient(90deg, #f43f5e, #facc15, #00e5ff) !important; }

/* ===== LEE SIN — STORM DRAGON (Tempest Electric Blue, Violet & Dragon Gold) ===== */
body.champ-fx-storm-dragon-leesin .msg-row {
  background:
    linear-gradient(95deg, rgba(56, 189, 248, 0.16), rgba(129, 140, 248, 0.10) 55%, rgba(245, 158, 11, 0.08)),
    linear-gradient(135deg, #070c1a, #121028) !important;
  border: 1.5px solid rgba(56, 189, 248, 0.78) !important;
  border-left: 4px solid #f59e0b !important;
  border-radius: 6px !important;
  box-shadow: 0 0 18px rgba(56, 189, 248, 0.28), inset 0 0 10px rgba(129, 140, 248, 0.25) !important;
}
${ALL_OVERLAY_CARDS_SEL.filter((s) => s !== '.map-cover' && s !== '.cover').map((s) => `body.champ-fx-storm-dragon-leesin ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 14% 18%, rgba(56, 189, 248, 0.24), transparent 46%),
    radial-gradient(circle at 86% 82%, rgba(129, 140, 248, 0.22), transparent 46%),
    radial-gradient(circle at 50% 0%, rgba(245, 158, 11, 0.14), transparent 42%),
    linear-gradient(145deg, rgba(7, 12, 26, 0.97), rgba(18, 16, 40, 0.98)) !important;
  border: 2px solid #38bdf8 !important;
  border-radius: 8px !important;
  box-shadow: 0 12px 34px rgba(0, 0, 0, 0.78), 0 0 26px rgba(56, 189, 248, 0.34), inset 0 0 0 2.5px rgba(7, 12, 26, 0.94), inset 0 0 0 4px rgba(245, 158, 11, 0.58) !important;
}
body.champ-fx-storm-dragon-leesin .map-cover,
body.champ-fx-storm-dragon-leesin .cover {
  background: linear-gradient(155deg, rgba(7, 12, 26, 0.95), rgba(18, 16, 40, 0.97)) !important;
  border: 2.5px solid #38bdf8 !important;
  border-radius: 6px !important;
  box-shadow: 0 0 16px rgba(56, 189, 248, 0.45), inset 0 0 0 1.5px rgba(245, 158, 11, 0.65) !important;
}
body.champ-fx-storm-dragon-leesin .alert-card.visible {
  border: 2px solid #38bdf8 !important;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.8), 0 0 30px rgba(56, 189, 248, 0.52), inset 0 0 0 3px #070c1a, inset 0 0 0 4.5px rgba(245, 158, 11, 0.82) !important;
}
body.champ-fx-storm-dragon-leesin .alert-card.visible::before {
  content: "";
  position: absolute;
  left: 12px;
  top: 50%;
  width: 26px;
  height: 26px;
  margin-top: -13px;
  background-repeat: no-repeat;
  background-size: contain;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 28 28'%3E%3Cpath d='M3 14 Q14 4 25 14 Q14 24 3 14 Z' fill='%23070c1a' stroke='%23f59e0b' stroke-width='1.8'/%3E%3Ccircle cx='14' cy='14' r='4.5' fill='%2338bdf8'/%3E%3Cpath d='M14 9.5 L15.4 14 L14 18.5 L12.6 14 Z' fill='%23ffffff'/%3E%3C/svg%3E");
  pointer-events: none;
  z-index: 9;
}
body.champ-fx-storm-dragon-leesin .alert-card.visible::after {
  content: "";
  position: absolute;
  right: 12px;
  top: 50%;
  width: 24px;
  height: 24px;
  margin-top: -12px;
  background-repeat: no-repeat;
  background-size: contain;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='12' r='9' fill='none' stroke='%23818cf8' stroke-width='1.6' stroke-dasharray='3 2'/%3E%3Cpath d='M13.5 3 L7 13 H12 L10.5 21 L17 11 H12 Z' fill='%23f59e0b' stroke='%23e0f2fe' stroke-width='0.8'/%3E%3C/svg%3E");
  pointer-events: none;
  z-index: 9;
}
body.champ-fx-storm-dragon-leesin .gs-title,
body.champ-fx-storm-dragon-leesin .gs-champ-name,
body.champ-fx-storm-dragon-leesin .lb-rank,
body.champ-fx-storm-dragon-leesin .sp-title,
body.champ-fx-storm-dragon-leesin .goal-title,
body.champ-fx-storm-dragon-leesin .poll-q,
body.champ-fx-storm-dragon-leesin .gw-title,
body.champ-fx-storm-dragon-leesin .sched-title,
body.champ-fx-storm-dragon-leesin .al-author,
body.champ-fx-storm-dragon-leesin .lt-topic,
body.champ-fx-storm-dragon-leesin .qna-author,
body.champ-fx-storm-dragon-leesin .tron-topic,
body.champ-fx-storm-dragon-leesin .val-rank-name { color: #f0f9ff !important; text-shadow: 0 0 12px rgba(56, 189, 248, 0.88), 0 0 8px rgba(129, 140, 248, 0.65), 0 0 6px rgba(245, 158, 11, 0.55) !important; }
body.champ-fx-storm-dragon-leesin .gs-lp-fill,
body.champ-fx-storm-dragon-leesin .lb-lp-fill,
body.champ-fx-storm-dragon-leesin .goal-fill,
body.champ-fx-storm-dragon-leesin .sp-prog-fill { background: linear-gradient(90deg, #818cf8, #38bdf8, #f59e0b) !important; }

/* ===== GANGPLANK — POOL PARTY (Tropical Lagoon Turquoise, Tiki BBQ Orange & Sunbeam Gold) ===== */
body.champ-fx-pool-party-gangplank .msg-row {
  background:
    linear-gradient(95deg, rgba(6, 182, 212, 0.18), rgba(249, 115, 22, 0.12) 58%, rgba(250, 204, 21, 0.09)),
    linear-gradient(135deg, #061a26, #16100c) !important;
  border: 1.5px solid rgba(6, 182, 212, 0.82) !important;
  border-left: 4px solid #f97316 !important;
  border-radius: 10px !important;
  box-shadow: 0 0 18px rgba(6, 182, 212, 0.28), inset 0 0 10px rgba(250, 204, 21, 0.16) !important;
}
${ALL_OVERLAY_CARDS_SEL.filter((s) => s !== '.map-cover' && s !== '.cover').map((s) => `body.champ-fx-pool-party-gangplank ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 14% 16%, rgba(6, 182, 212, 0.28), transparent 48%),
    radial-gradient(circle at 86% 84%, rgba(249, 115, 22, 0.24), transparent 48%),
    radial-gradient(circle at 52% 0%, rgba(250, 204, 21, 0.16), transparent 42%),
    linear-gradient(145deg, rgba(6, 26, 38, 0.96), rgba(22, 16, 12, 0.97)) !important;
  border: 2px solid #06b6d4 !important;
  border-radius: 12px !important;
  box-shadow: 0 12px 34px rgba(0, 0, 0, 0.72), 0 0 26px rgba(6, 182, 212, 0.36), inset 0 0 0 2.5px rgba(6, 26, 38, 0.92), inset 0 0 0 4px rgba(249, 115, 22, 0.62) !important;
}
body.champ-fx-pool-party-gangplank .map-cover,
body.champ-fx-pool-party-gangplank .cover {
  background: linear-gradient(155deg, rgba(6, 26, 38, 0.95), rgba(22, 16, 12, 0.97)) !important;
  border: 2.5px solid #06b6d4 !important;
  border-radius: 10px !important;
  box-shadow: 0 0 18px rgba(6, 182, 212, 0.48), inset 0 0 0 1.5px rgba(250, 204, 21, 0.72) !important;
}
body.champ-fx-pool-party-gangplank .alert-card.visible {
  border: 2px solid #06b6d4 !important;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.78), 0 0 30px rgba(6, 182, 212, 0.52), inset 0 0 0 3px #061a26, inset 0 0 0 4.5px rgba(249, 115, 22, 0.85) !important;
}
body.champ-fx-pool-party-gangplank .gs-title,
body.champ-fx-pool-party-gangplank .gs-champ-name,
body.champ-fx-pool-party-gangplank .lb-rank,
body.champ-fx-pool-party-gangplank .sp-title,
body.champ-fx-pool-party-gangplank .goal-title,
body.champ-fx-pool-party-gangplank .poll-q,
body.champ-fx-pool-party-gangplank .gw-title,
body.champ-fx-pool-party-gangplank .sched-title,
body.champ-fx-pool-party-gangplank .al-author,
body.champ-fx-pool-party-gangplank .lt-topic,
body.champ-fx-pool-party-gangplank .qna-author,
body.champ-fx-pool-party-gangplank .tron-topic,
body.champ-fx-pool-party-gangplank .val-rank-name { color: #f0fdfa !important; text-shadow: 0 0 12px rgba(6, 182, 212, 0.85), 0 0 8px rgba(249, 115, 22, 0.6) !important; }
body.champ-fx-pool-party-gangplank .gs-lp-fill,
body.champ-fx-pool-party-gangplank .lb-lp-fill,
body.champ-fx-pool-party-gangplank .goal-fill,
body.champ-fx-pool-party-gangplank .sp-prog-fill { background: linear-gradient(90deg, #06b6d4, #facc15, #f97316) !important; }

/* ===== KINDRED — PANDEMONIUM (High-Quality Wolf UI Crests, Neon Crimson-Magenta & Spectral Violet) ===== */
@keyframes wolfCrestFloat {
  0%, 100% { transform: translateY(0px) rotate(-2deg) scale(1); filter: drop-shadow(0 0 14px rgba(255, 30, 107, 0.85)) drop-shadow(0 0 26px rgba(168, 85, 247, 0.65)); }
  50% { transform: translateY(-5px) rotate(2deg) scale(1.04); filter: drop-shadow(0 0 20px rgba(255, 30, 107, 0.98)) drop-shadow(0 0 34px rgba(168, 85, 247, 0.85)); }
}
body.champ-fx-pandemonium-kindred .msg-row {
  background:
    linear-gradient(95deg, rgba(255, 30, 107, 0.16), rgba(168, 85, 247, 0.12) 55%, rgba(226, 232, 240, 0.06)),
    linear-gradient(135deg, #0c0616, #180612) !important;
  border: 1.5px solid rgba(255, 30, 107, 0.78) !important;
  border-left: 4px solid #a855f7 !important;
  border-radius: 8px !important;
  box-shadow: 0 0 18px rgba(255, 30, 107, 0.28), inset 0 0 10px rgba(168, 85, 247, 0.22) !important;
}
${ALL_OVERLAY_CARDS_SEL.filter((s) => s !== '.map-cover' && s !== '.cover').map((s) => `body.champ-fx-pandemonium-kindred ${s}`).join(',\n')} {
  position: relative;
  overflow: visible !important;
  background:
    radial-gradient(circle at 14% 18%, rgba(255, 30, 107, 0.24), transparent 46%),
    radial-gradient(circle at 86% 82%, rgba(168, 85, 247, 0.26), transparent 48%),
    radial-gradient(circle at 50% 0%, rgba(226, 232, 240, 0.1), transparent 42%),
    linear-gradient(145deg, rgba(12, 6, 22, 0.97), rgba(24, 6, 18, 0.98)) !important;
  border: 2px solid #ff1e6b !important;
  border-radius: 10px !important;
  box-shadow: 0 12px 34px rgba(0, 0, 0, 0.82), 0 0 28px rgba(255, 30, 107, 0.36), inset 0 0 0 2.5px rgba(12, 6, 22, 0.94), inset 0 0 0 4px rgba(168, 85, 247, 0.62) !important;
}
body.champ-fx-pandemonium-kindred :is(.gs-card, .lb-bar, .sp-card, .goal-wrap, .poll-card, .gw-card, .sched-card, .val-card, .lt-card, .qna-card)::after {
  content: "";
  position: absolute;
  top: -30px;
  right: -18px;
  width: 88px;
  height: 88px;
  background-image: url("/api/theme-asset/kindred-pandemonium-wolf.png");
  background-repeat: no-repeat;
  background-size: contain;
  background-position: center;
  pointer-events: none;
  z-index: 18;
  animation: wolfCrestFloat 3.6s ease-in-out infinite;
}
body.champ-fx-pandemonium-kindred .map-cover,
body.champ-fx-pandemonium-kindred .cover {
  position: relative;
  overflow: visible !important;
  background: linear-gradient(155deg, rgba(12, 6, 22, 0.95), rgba(24, 6, 18, 0.98)) !important;
  border: 2.5px solid #ff1e6b !important;
  border-radius: 8px !important;
  box-shadow: 0 0 20px rgba(255, 30, 107, 0.52), inset 0 0 0 1.5px rgba(168, 85, 247, 0.72) !important;
}
body.champ-fx-pandemonium-kindred .map-cover::after,
body.champ-fx-pandemonium-kindred .cover::after {
  content: "";
  position: absolute;
  top: -42px;
  right: -22px;
  width: 132px;
  height: 132px;
  background-image: url("/api/theme-asset/kindred-pandemonium-wolf.png");
  background-repeat: no-repeat;
  background-size: contain;
  background-position: center;
  pointer-events: none;
  z-index: 18;
  animation: wolfCrestFloat 3.4s ease-in-out infinite;
}
body.champ-fx-pandemonium-kindred .alert-card.visible {
  overflow: visible !important;
  border: 2px solid #ff1e6b !important;
  box-shadow: 0 14px 38px rgba(0, 0, 0, 0.85), 0 0 34px rgba(255, 30, 107, 0.58), inset 0 0 0 3px #0c0616, inset 0 0 0 4.5px rgba(168, 85, 247, 0.85) !important;
}
body.champ-fx-pandemonium-kindred .alert-card.visible::before {
  content: "";
  position: absolute;
  left: 12px;
  top: 50%;
  width: 26px;
  height: 26px;
  margin-top: -13px;
  background-repeat: no-repeat;
  background-size: contain;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 28 28'%3E%3Ccircle cx='14' cy='14' r='10' fill='%230c0616' stroke='%23e2e8f0' stroke-width='1.8'/%3E%3Cpath d='M14 5 A9 9 0 0 1 14 23 A5 5 0 0 0 14 5 Z' fill='%23ff1e6b'/%3E%3Ccircle cx='14' cy='10' r='2' fill='%23e2e8f0'/%3E%3C/svg%3E");
  pointer-events: none;
  z-index: 9;
}
body.champ-fx-pandemonium-kindred .alert-card.visible::after {
  content: "";
  position: absolute;
  right: -20px;
  top: -26px;
  width: 86px;
  height: 86px;
  background-image: url("/api/theme-asset/kindred-pandemonium-wolf.png");
  background-repeat: no-repeat;
  background-size: contain;
  background-position: center;
  pointer-events: none;
  z-index: 18;
  animation: wolfCrestFloat 3.2s ease-in-out infinite;
}
#omniKindredWolfBadge {
  position: fixed;
  top: 10px;
  right: 12px;
  width: 104px;
  height: 104px;
  object-fit: contain;
  pointer-events: none;
  z-index: 95;
  display: none;
  animation: wolfCrestFloat 3.6s ease-in-out infinite;
}
#omniKindredWolfBadge.visible { display: block; }
body.champ-fx-pandemonium-kindred .gs-title,
body.champ-fx-pandemonium-kindred .gs-champ-name,
body.champ-fx-pandemonium-kindred .lb-rank,
body.champ-fx-pandemonium-kindred .sp-title,
body.champ-fx-pandemonium-kindred .goal-title,
body.champ-fx-pandemonium-kindred .poll-q,
body.champ-fx-pandemonium-kindred .gw-title,
body.champ-fx-pandemonium-kindred .sched-title,
body.champ-fx-pandemonium-kindred .al-author,
body.champ-fx-pandemonium-kindred .lt-topic,
body.champ-fx-pandemonium-kindred .qna-author,
body.champ-fx-pandemonium-kindred .tron-topic,
body.champ-fx-pandemonium-kindred .val-rank-name { color: #fdf2f8 !important; text-shadow: 0 0 12px rgba(255, 30, 107, 0.88), 0 0 8px rgba(168, 85, 247, 0.72) !important; }
body.champ-fx-pandemonium-kindred .gs-lp-fill,
body.champ-fx-pandemonium-kindred .lb-lp-fill,
body.champ-fx-pandemonium-kindred .goal-fill,
body.champ-fx-pandemonium-kindred .sp-prog-fill { background: linear-gradient(90deg, #a855f7, #ff1e6b, #e2e8f0) !important; }

/* ===== MEL — COVEN (Old Gods Plum-Velvet, Antique Ritual Gold & Blood-Thorn Crimson) ===== */
body.champ-fx-coven-mel .msg-row {
  background:
    linear-gradient(95deg, rgba(192, 38, 211, 0.16), rgba(212, 175, 55, 0.10) 56%, rgba(244, 63, 94, 0.08)),
    linear-gradient(135deg, #0e0614, #160812) !important;
  border: 1.5px solid rgba(212, 175, 55, 0.76) !important;
  border-left: 4px solid #c026d3 !important;
  border-radius: 6px !important;
  box-shadow: 0 0 18px rgba(192, 38, 211, 0.28), inset 0 0 10px rgba(212, 175, 55, 0.18) !important;
}
${ALL_OVERLAY_CARDS_SEL.filter((s) => s !== '.map-cover' && s !== '.cover').map((s) => `body.champ-fx-coven-mel ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 14% 16%, rgba(192, 38, 211, 0.24), transparent 48%),
    radial-gradient(circle at 86% 84%, rgba(244, 63, 94, 0.20), transparent 46%),
    radial-gradient(circle at 50% 0%, rgba(212, 175, 55, 0.16), transparent 42%),
    linear-gradient(145deg, rgba(14, 6, 20, 0.97), rgba(22, 8, 18, 0.98)) !important;
  border: 2px solid #d4af37 !important;
  border-radius: 8px !important;
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.84), 0 0 28px rgba(192, 38, 211, 0.34), inset 0 0 0 2.5px rgba(14, 6, 20, 0.94), inset 0 0 0 4px rgba(192, 38, 211, 0.56) !important;
}
body.champ-fx-coven-mel .map-cover,
body.champ-fx-coven-mel .cover {
  background: linear-gradient(155deg, rgba(14, 6, 20, 0.95), rgba(22, 8, 18, 0.98)) !important;
  border: 2.5px solid #d4af37 !important;
  border-radius: 6px !important;
  box-shadow: 0 0 18px rgba(192, 38, 211, 0.48), inset 0 0 0 1.5px rgba(244, 63, 94, 0.65) !important;
}
body.champ-fx-coven-mel .alert-card.visible {
  border: 2px solid #d4af37 !important;
  box-shadow: 0 14px 38px rgba(0, 0, 0, 0.85), 0 0 32px rgba(192, 38, 211, 0.52), inset 0 0 0 3px #0e0614, inset 0 0 0 4.5px rgba(244, 63, 94, 0.78) !important;
}
body.champ-fx-coven-mel .alert-card.visible::before {
  content: "";
  position: absolute;
  left: 12px;
  top: 50%;
  width: 26px;
  height: 26px;
  margin-top: -13px;
  background-repeat: no-repeat;
  background-size: contain;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 28 28'%3E%3Ccircle cx='14' cy='14' r='9.5' fill='none' stroke='%23d4af37' stroke-width='1.6'/%3E%3Cpath d='M14 4 L16.5 11.5 L24 14 L16.5 16.5 L14 24 L11.5 16.5 L4 14 L11.5 11.5 Z' fill='%23c026d3' stroke='%23fde68a' stroke-width='0.9'/%3E%3C/svg%3E");
  pointer-events: none;
  z-index: 9;
}
body.champ-fx-coven-mel .alert-card.visible::after {
  content: "";
  position: absolute;
  right: 12px;
  top: 50%;
  width: 24px;
  height: 24px;
  margin-top: -12px;
  background-repeat: no-repeat;
  background-size: contain;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M15 3 A9 9 0 1 0 15 21 A6.5 6.5 0 1 1 15 3 Z' fill='%23d4af37' stroke='%23f43f5e' stroke-width='0.9'/%3E%3C/svg%3E");
  pointer-events: none;
  z-index: 9;
}
body.champ-fx-coven-mel .gs-title,
body.champ-fx-coven-mel .gs-champ-name,
body.champ-fx-coven-mel .lb-rank,
body.champ-fx-coven-mel .sp-title,
body.champ-fx-coven-mel .goal-title,
body.champ-fx-coven-mel .poll-q,
body.champ-fx-coven-mel .gw-title,
body.champ-fx-coven-mel .sched-title,
body.champ-fx-coven-mel .al-author,
body.champ-fx-coven-mel .lt-topic,
body.champ-fx-coven-mel .qna-author,
body.champ-fx-coven-mel .tron-topic,
body.champ-fx-coven-mel .val-rank-name { color: #fdf4ff !important; text-shadow: 0 0 12px rgba(192, 38, 211, 0.85), 0 0 8px rgba(212, 175, 55, 0.68) !important; }
body.champ-fx-coven-mel .gs-lp-fill,
body.champ-fx-coven-mel .lb-lp-fill,
body.champ-fx-coven-mel .goal-fill,
body.champ-fx-coven-mel .sp-prog-fill { background: linear-gradient(90deg, #c026d3, #d4af37, #f43f5e) !important; }

@keyframes zoeRuneSpin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
body.champ-fx-arcanist-zoe .msg-row {
  background:
    linear-gradient(90deg, rgba(139, 92, 246, 0.16), rgba(250, 204, 21, 0.08) 60%, transparent),
    linear-gradient(135deg, #0e1126, #1e1b4b) !important;
  border: 1.5px solid rgba(250, 204, 21, 0.72) !important;
  border-left: 4px solid #8b5cf6 !important;
  border-radius: 7px !important;
  box-shadow: 0 0 16px rgba(139, 92, 246, 0.24), inset 0 0 10px rgba(30, 27, 75, 0.45) !important;
}
${ALL_OVERLAY_CARDS_SEL.filter((s) => s !== '.map-cover' && s !== '.cover').map((s) => `body.champ-fx-arcanist-zoe ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 12% 16%, rgba(139, 92, 246, 0.22), transparent 46%),
    radial-gradient(circle at 88% 84%, rgba(250, 204, 21, 0.16), transparent 46%),
    linear-gradient(145deg, rgba(14, 17, 38, 0.97), rgba(30, 27, 75, 0.98)) !important;
  border: 2px solid #facc15 !important;
  border-radius: 8px !important;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.72), 0 0 22px rgba(139, 92, 246, 0.28), inset 0 0 0 3px rgba(14, 17, 38, 0.92), inset 0 0 0 4px rgba(250, 204, 21, 0.5) !important;
}
/* Modul 2: Ultra-thin 3px Celestial Gold & Indigo Minimap Frame (unobstructed interior) */
body.champ-fx-arcanist-zoe .map-cover,
body.champ-fx-arcanist-zoe .cover {
  background: linear-gradient(155deg, rgba(14, 17, 38, 0.94), rgba(30, 27, 75, 0.96)) !important;
  border: 2.5px solid #facc15 !important;
  border-radius: 6px !important;
  box-shadow: 0 0 10px rgba(139, 92, 246, 0.34) !important;
}
/* Modul 4: Dark-blue Spellbook Alert Plaque with Astrolabe Gold border + rotating E Rune Seal left & Starlight Sparks right */
body.champ-fx-arcanist-zoe .alert-card.visible {
  border: 2px solid #facc15 !important;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.76), 0 0 26px rgba(139, 92, 246, 0.45), inset 0 0 0 3px #0e1126, inset 0 0 0 4.5px rgba(250, 204, 21, 0.75) !important;
}
body.champ-fx-arcanist-zoe .alert-card.visible::before {
  content: "";
  position: absolute;
  left: 12px;
  top: 50%;
  width: 26px;
  height: 26px;
  margin-top: -13px;
  background-repeat: no-repeat;
  background-size: contain;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 28 28'%3E%3Ccircle cx='14' cy='14' r='11' fill='none' stroke='%238b5cf6' stroke-width='1.8' stroke-dasharray='4 2'/%3E%3Ccircle cx='14' cy='14' r='7' fill='%231e1b4b' stroke='%23facc15' stroke-width='1.3'/%3E%3Cpath d='M14 5 L16 12 L23 14 L16 16 L14 23 L12 16 L5 14 L12 12 Z' fill='%23e0f2fe'/%3E%3C/svg%3E");
  animation: zoeRuneSpin 9s linear infinite;
  pointer-events: none;
  z-index: 9;
}
body.champ-fx-arcanist-zoe .alert-card.visible::after {
  content: "";
  position: absolute;
  right: 12px;
  top: 50%;
  width: 24px;
  height: 24px;
  margin-top: -12px;
  background-repeat: no-repeat;
  background-size: contain;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 2 L14 9 L21 11 L14 13 L12 20 L10 13 L3 11 L10 9 Z' fill='%23facc15'/%3E%3Ccircle cx='19' cy='5' r='2' fill='%23e0f2fe'/%3E%3Ccircle cx='5' cy='19' r='1.6' fill='%238b5cf6'/%3E%3C/svg%3E");
  pointer-events: none;
  z-index: 9;
}
body.champ-fx-arcanist-zoe .gs-title,
body.champ-fx-arcanist-zoe .gs-champ-name,
body.champ-fx-arcanist-zoe .lb-rank,
body.champ-fx-arcanist-zoe .sp-title,
body.champ-fx-arcanist-zoe .goal-title,
body.champ-fx-arcanist-zoe .poll-q,
body.champ-fx-arcanist-zoe .gw-title,
body.champ-fx-arcanist-zoe .sched-title,
body.champ-fx-arcanist-zoe .al-author,
body.champ-fx-arcanist-zoe .lt-topic,
body.champ-fx-arcanist-zoe .qna-author,
body.champ-fx-arcanist-zoe .tron-topic,
body.champ-fx-arcanist-zoe .val-rank-name { font-family: Georgia, "Times New Roman", serif !important; color: #e0f2fe !important; text-shadow: 0 0 10px rgba(139, 92, 246, 0.78), 0 0 8px rgba(250, 204, 21, 0.55) !important; }
body.champ-fx-arcanist-zoe .gs-lp-fill,
body.champ-fx-arcanist-zoe .lb-lp-fill,
body.champ-fx-arcanist-zoe .goal-fill,
body.champ-fx-arcanist-zoe .sp-prog-fill,
body.champ-fx-arcanist-zoe .val-rr-fill { background: linear-gradient(90deg, #1e1b4b, #8b5cf6, #facc15, #e0f2fe) !important; }

body.champ-fx-arcana-duo .msg-row {
  background:
    linear-gradient(90deg, rgba(220, 38, 38, 0.14), rgba(245, 158, 11, 0.08) 60%, transparent),
    linear-gradient(135deg, #120b0e, #1b0f14) !important;
  border: 1.5px solid rgba(245, 158, 11, 0.75) !important;
  border-left: 4px solid #dc2626 !important;
  border-radius: 6px !important;
  box-shadow: 0 0 16px rgba(245, 158, 11, 0.2), inset 0 0 10px rgba(153, 27, 27, 0.25) !important;
}
${ALL_OVERLAY_CARDS_SEL.filter((s) => s !== '.map-cover' && s !== '.cover').map((s) => `body.champ-fx-arcana-duo ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 12% 16%, rgba(220, 38, 38, 0.22), transparent 46%),
    radial-gradient(circle at 88% 84%, rgba(245, 158, 11, 0.2), transparent 46%),
    linear-gradient(145deg, rgba(18, 11, 14, 0.97), rgba(26, 12, 16, 0.98)) !important;
  border: 2px solid #f59e0b !important;
  border-radius: 8px !important;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.7), 0 0 20px rgba(245, 158, 11, 0.24), inset 0 0 0 3px rgba(18, 11, 14, 0.9), inset 0 0 0 4px rgba(245, 158, 11, 0.45) !important;
}
/* Modul 2: Ultra-thin 3px Tarot Gold & Crimson Minimap Frame (unobstructed interior) */
body.champ-fx-arcana-duo .map-cover,
body.champ-fx-arcana-duo .cover {
  background: linear-gradient(155deg, rgba(18, 11, 14, 0.94), rgba(26, 12, 16, 0.96)) !important;
  border: 2.5px solid #f59e0b !important;
  border-radius: 6px !important;
  box-shadow: 0 0 10px rgba(220, 38, 38, 0.35) !important;
}
/* Modul 4: Horizontal Tarot Card Alert Plaque with double Gold border + Moon/Feather left & Sun/Wing right */
body.champ-fx-arcana-duo .alert-card.visible {
  border: 2px solid #f59e0b !important;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.74), 0 0 26px rgba(220, 38, 38, 0.4), inset 0 0 0 3px #120b0e, inset 0 0 0 4.5px rgba(245, 158, 11, 0.75) !important;
}
body.champ-fx-arcana-duo .alert-card.visible::before,
body.champ-fx-arcana-duo .alert-card.visible::after {
  content: "";
  position: absolute;
  top: 50%;
  width: 24px;
  height: 24px;
  margin-top: -12px;
  background-repeat: no-repeat;
  background-size: contain;
  pointer-events: none;
  z-index: 9;
}
body.champ-fx-arcana-duo .alert-card.visible::before {
  left: 12px;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M15 3a9 9 0 1 0 6 15.5A7.5 7.5 0 0 1 15 3z' fill='%23dc2626' stroke='%23f59e0b' stroke-width='1.3'/%3E%3Cpath d='M5 20 L19 6' stroke='%23f5f5f4' stroke-width='1.4'/%3E%3C/svg%3E");
}
body.champ-fx-arcana-duo .alert-card.visible::after {
  right: 12px;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='12' r='5' fill='%23f59e0b' stroke='%23f5f5f4' stroke-width='1.2'/%3E%3Cpath d='M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2.2 2.2M16.8 16.8L19 19M19 5l-2.2 2.2M7.2 16.8L5 19' stroke='%23f59e0b' stroke-width='1.6' stroke-linecap='round'/%3E%3C/svg%3E");
}
body.champ-fx-arcana-duo .gs-title,
body.champ-fx-arcana-duo .gs-champ-name,
body.champ-fx-arcana-duo .lb-rank,
body.champ-fx-arcana-duo .sp-title,
body.champ-fx-arcana-duo .goal-title,
body.champ-fx-arcana-duo .poll-q,
body.champ-fx-arcana-duo .gw-title,
body.champ-fx-arcana-duo .sched-title,
body.champ-fx-arcana-duo .al-author,
body.champ-fx-arcana-duo .lt-topic,
body.champ-fx-arcana-duo .qna-author,
body.champ-fx-arcana-duo .tron-topic,
body.champ-fx-arcana-duo .val-rank-name { font-family: Georgia, "Times New Roman", serif !important; color: #f5f5f4 !important; text-shadow: 0 0 10px rgba(245, 158, 11, 0.72), 0 0 8px rgba(220, 38, 38, 0.55) !important; }
body.champ-fx-arcana-duo .gs-lp-fill,
body.champ-fx-arcana-duo .lb-lp-fill,
body.champ-fx-arcana-duo .goal-fill,
body.champ-fx-arcana-duo .sp-prog-fill,
body.champ-fx-arcana-duo .val-rr-fill { background: linear-gradient(90deg, #991b1b, #dc2626, #f59e0b, #f5f5f4) !important; }

@keyframes bewitchingCandleFlicker {
  0%, 100% { transform: scaleY(1) scaleX(1); opacity: 0.95; }
  35% { transform: scaleY(1.12) scaleX(0.92); opacity: 1; }
  70% { transform: scaleY(0.92) scaleX(1.06); opacity: 0.88; }
}
body.champ-fx-bewitching-mf .msg-row {
  background:
    radial-gradient(circle at 8% 50%, rgba(255, 107, 0, 0.16), transparent 45%),
    radial-gradient(circle at 92% 50%, rgba(45, 212, 191, 0.12), transparent 45%),
    linear-gradient(135deg, #120b1e, #1d1230) !important;
  border: 1.5px solid #272235 !important;
  border-left: 4px solid #ff6b00 !important;
  border-radius: 10px !important;
  box-shadow: 0 0 16px rgba(255, 107, 0, 0.24), inset 0 0 10px rgba(126, 34, 206, 0.22) !important;
}
${ALL_OVERLAY_CARDS_SEL.filter((s) => s !== '.map-cover' && s !== '.cover').map((s) => `body.champ-fx-bewitching-mf ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 14% 16%, rgba(126, 34, 206, 0.28), transparent 48%),
    radial-gradient(circle at 86% 84%, rgba(255, 107, 0, 0.2), transparent 48%),
    radial-gradient(circle at 50% 90%, rgba(45, 212, 191, 0.1), transparent 52%),
    linear-gradient(145deg, rgba(18, 11, 30, 0.97), rgba(24, 14, 38, 0.98)) !important;
  border: 2px solid #272235 !important;
  border-radius: 12px !important;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.68), 0 0 22px rgba(255, 107, 0, 0.3), inset 0 0 0 1px rgba(255, 107, 0, 0.45) !important;
}
/* Modul 2: Minimalist 3px Wrought-Iron Minimap Frame with warm Pumpkin-Orange Glow */
body.champ-fx-bewitching-mf .map-cover,
body.champ-fx-bewitching-mf .cover {
  background: linear-gradient(155deg, rgba(18, 11, 30, 0.94), rgba(24, 14, 38, 0.96)) !important;
  border: 2.5px solid #272235 !important;
  border-radius: 8px !important;
  box-shadow: 0 0 12px rgba(255, 107, 0, 0.42), inset 0 0 0 1px rgba(255, 107, 0, 0.55) !important;
}
/* Modul 4: Gothic Baroque Alert Plaque with mirrored ornate Candle-Pistols left & right */
body.champ-fx-bewitching-mf .alert-card.visible {
  border: 2px solid #ff6b00 !important;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.72), 0 0 28px rgba(255, 107, 0, 0.45), inset 0 0 18px rgba(126, 34, 206, 0.35) !important;
}
body.champ-fx-bewitching-mf .alert-card.visible::before,
body.champ-fx-bewitching-mf .alert-card.visible::after {
  content: "";
  position: absolute;
  top: 50%;
  width: 34px;
  height: 28px;
  margin-top: -14px;
  background-repeat: no-repeat;
  background-size: contain;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 38 30'%3E%3Cpath d='M4 25 Q6 17 11 16 L28 16 L34 14 L34 20 L28 19 L14 19 Q11 21 9 27 Z' fill='%23272235' stroke='%23fbbf24' stroke-width='1.3'/%3E%3Crect x='14' y='15' width='16' height='4' rx='1' fill='%23475569' stroke='%23ff6b00' stroke-width='0.9'/%3E%3Crect x='19' y='9' width='5' height='6.5' rx='1' fill='%23fef3c7' stroke='%23272235' stroke-width='0.8'/%3E%3Cpath d='M21.5 1.5 C24.5 5 24.8 8 21.5 9.5 C18.2 8 18.5 5 21.5 1.5 Z' fill='%23ff6b00'/%3E%3Cpath d='M21.5 4 C23 6 23 7.8 21.5 9 C20 7.8 20 6 21.5 4 Z' fill='%232dd4bf'/%3E%3C/svg%3E");
  animation: bewitchingCandleFlicker 1.2s ease-in-out infinite;
  pointer-events: none;
  z-index: 9;
}
body.champ-fx-bewitching-mf .alert-card.visible::before { left: 8px; }
body.champ-fx-bewitching-mf .alert-card.visible::after { right: 8px; transform: scaleX(-1); animation-delay: 0.4s; }
body.champ-fx-bewitching-mf .gs-title,
body.champ-fx-bewitching-mf .gs-champ-name,
body.champ-fx-bewitching-mf .lb-rank,
body.champ-fx-bewitching-mf .sp-title,
body.champ-fx-bewitching-mf .goal-title,
body.champ-fx-bewitching-mf .poll-q,
body.champ-fx-bewitching-mf .gw-title,
body.champ-fx-bewitching-mf .sched-title,
body.champ-fx-bewitching-mf .al-author,
body.champ-fx-bewitching-mf .lt-topic,
body.champ-fx-bewitching-mf .qna-author,
body.champ-fx-bewitching-mf .tron-topic,
body.champ-fx-bewitching-mf .val-rank-name { font-family: Georgia, "Times New Roman", serif !important; color: #fef3c7 !important; text-shadow: 0 0 12px rgba(255, 107, 0, 0.8), 0 0 8px rgba(45, 212, 191, 0.45) !important; }
body.champ-fx-bewitching-mf .gs-lp-fill,
body.champ-fx-bewitching-mf .lb-lp-fill,
body.champ-fx-bewitching-mf .goal-fill,
body.champ-fx-bewitching-mf .sp-prog-fill,
body.champ-fx-bewitching-mf .val-rr-fill { background: linear-gradient(90deg, #7e22ce, #ff6b00, #fbbf24, #2dd4bf) !important; }

body.champ-fx-true-damage-ekko .msg-row {
  background:
    linear-gradient(125deg, rgba(57, 255, 20, 0.1), rgba(0, 229, 255, 0.08) 55%, rgba(168, 85, 247, 0.08)),
    linear-gradient(135deg, #0d0e12, #13121c) !important;
  border: 1.5px solid #39ff14 !important;
  border-left: 4px solid #00e5ff !important;
  clip-path: polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px);
  border-radius: 0 !important;
  box-shadow: 0 0 16px rgba(57, 255, 20, 0.22) !important;
}
${ALL_OVERLAY_CARDS_SEL.filter((s) => s !== '.map-cover' && s !== '.cover').map((s) => `body.champ-fx-true-damage-ekko ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 14% 16%, rgba(57, 255, 20, 0.16), transparent 45%),
    radial-gradient(circle at 86% 84%, rgba(0, 229, 255, 0.16), transparent 48%),
    radial-gradient(circle at 50% 50%, rgba(168, 85, 247, 0.09), transparent 62%),
    linear-gradient(145deg, rgba(13, 14, 18, 0.97), rgba(16, 15, 24, 0.98)) !important;
  border: 2px solid #39ff14 !important;
  clip-path: polygon(12px 0, calc(100% - 12px) 0, 100% 12px, 100% calc(100% - 12px), calc(100% - 12px) 100%, 12px 100%, 0 calc(100% - 12px), 0 12px);
  border-radius: 0 !important;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.65), 0 0 20px rgba(57, 255, 20, 0.26), inset 0 0 14px rgba(0, 229, 255, 0.12) !important;
}
/* Modul 2: Ultra-thin 3px Minimap Frame with 45-degree beveled corners & unobstructed interior */
body.champ-fx-true-damage-ekko .map-cover,
body.champ-fx-true-damage-ekko .cover {
  background: linear-gradient(155deg, rgba(13, 14, 18, 0.94), rgba(16, 15, 24, 0.96)) !important;
  border: 2.5px solid rgba(57, 255, 20, 0.72) !important;
  clip-path: polygon(10px 0, calc(100% - 10px) 0, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0 calc(100% - 10px), 0 10px);
  border-radius: 0 !important;
  box-shadow: 0 0 10px rgba(0, 229, 255, 0.22) !important;
}
/* Modul 4: True Damage Carbon Stream Alerts with REWIND // +4.0s stamp & Cyan/Lime glitch typography */
body.champ-fx-true-damage-ekko .alert-card.visible {
  border: 2px solid #39ff14 !important;
  box-shadow: 0 0 28px rgba(57, 255, 20, 0.45), -3px 0 0 rgba(0, 229, 255, 0.7), 3px 0 0 rgba(168, 85, 247, 0.7) !important;
}
body.champ-fx-true-damage-ekko .alert-card.visible::after {
  content: "REWIND // +4.0s";
  position: absolute;
  top: 7px;
  right: 12px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 9.5px;
  font-weight: 900;
  letter-spacing: 0.14em;
  color: #facc15;
  text-shadow: -1px 0 #00e5ff, 1px 0 #a855f7;
  z-index: 9;
}
body.champ-fx-true-damage-ekko .al-author,
body.champ-fx-true-damage-ekko .al-top,
body.champ-fx-true-damage-ekko .al-summary {
  color: #ffffff !important;
  text-shadow: -1.5px 0 #00e5ff, 1.5px 0 #39ff14 !important;
}
body.champ-fx-true-damage-ekko .gs-title,
body.champ-fx-true-damage-ekko .gs-champ-name,
body.champ-fx-true-damage-ekko .lb-rank,
body.champ-fx-true-damage-ekko .sp-title,
body.champ-fx-true-damage-ekko .goal-title,
body.champ-fx-true-damage-ekko .poll-q,
body.champ-fx-true-damage-ekko .gw-title,
body.champ-fx-true-damage-ekko .sched-title,
body.champ-fx-true-damage-ekko .lt-topic,
body.champ-fx-true-damage-ekko .qna-author,
body.champ-fx-true-damage-ekko .tron-topic,
body.champ-fx-true-damage-ekko .val-rank-name { color: #ffffff !important; text-shadow: -1.2px 0 rgba(0, 229, 255, 0.85), 1.2px 0 rgba(57, 255, 20, 0.85) !important; }
body.champ-fx-true-damage-ekko .gs-lp-fill,
body.champ-fx-true-damage-ekko .lb-lp-fill,
body.champ-fx-true-damage-ekko .goal-fill,
body.champ-fx-true-damage-ekko .sp-prog-fill,
body.champ-fx-true-damage-ekko .val-rr-fill { background: linear-gradient(90deg, #39ff14, #00e5ff, #a855f7, #facc15) !important; }

body.champ-fx-space-groove-gwen .msg-row {
  background:
    radial-gradient(circle at 8% 50%, rgba(244, 114, 182, 0.2), transparent 42%),
    radial-gradient(circle at 92% 50%, rgba(6, 182, 212, 0.18), transparent 44%),
    linear-gradient(135deg, #190e2b, #26103e) !important;
  border: 2px solid #f472b6 !important;
  border-left: 5px solid #06b6d4 !important;
  border-radius: 18px !important;
  box-shadow: 0 0 18px rgba(244, 114, 182, 0.32), inset 0 0 12px rgba(250, 204, 21, 0.1) !important;
}
${ALL_OVERLAY_CARDS_SEL.filter((s) => s !== '.map-cover' && s !== '.cover').map((s) => `body.champ-fx-space-groove-gwen ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 14% 18%, rgba(244, 114, 182, 0.26), transparent 44%),
    radial-gradient(circle at 86% 82%, rgba(6, 182, 212, 0.24), transparent 46%),
    radial-gradient(circle at 52% 92%, rgba(250, 204, 21, 0.14), transparent 42%),
    linear-gradient(155deg, rgba(25, 14, 43, 0.96), rgba(38, 16, 62, 0.97)) !important;
  border: 2.5px solid #f472b6 !important;
  border-radius: 20px !important;
  box-shadow: 0 12px 34px rgba(0, 0, 0, 0.58), 0 0 24px rgba(244, 114, 182, 0.34), inset 0 0 0 1.5px rgba(6, 182, 212, 0.45) !important;
}
/* Space Groove Gwen Minimap: slim unobstructed border with needle-tip corners only */
body.champ-fx-space-groove-gwen .map-cover,
body.champ-fx-space-groove-gwen .cover {
  background: linear-gradient(155deg, rgba(25, 14, 43, 0.94), rgba(38, 16, 62, 0.96)) !important;
  border: 1.5px solid rgba(244, 114, 182, 0.48) !important;
  border-radius: 10px !important;
  box-shadow: 0 0 10px rgba(6, 182, 212, 0.22) !important;
}
body.champ-fx-space-groove-gwen .gs-title,
body.champ-fx-space-groove-gwen .gs-champ-name,
body.champ-fx-space-groove-gwen .lb-rank,
body.champ-fx-space-groove-gwen .sp-title,
body.champ-fx-space-groove-gwen .goal-title,
body.champ-fx-space-groove-gwen .poll-q,
body.champ-fx-space-groove-gwen .gw-title,
body.champ-fx-space-groove-gwen .sched-title,
body.champ-fx-space-groove-gwen .al-author,
body.champ-fx-space-groove-gwen .lt-topic,
body.champ-fx-space-groove-gwen .qna-author,
body.champ-fx-space-groove-gwen .tron-topic,
body.champ-fx-space-groove-gwen .val-rank-name { color: #fdf4ff !important; text-shadow: 0 0 12px rgba(244, 114, 182, 0.85), 0 0 8px rgba(6, 182, 212, 0.65) !important; }
body.champ-fx-space-groove-gwen .gs-lp-fill,
body.champ-fx-space-groove-gwen .lb-lp-fill,
body.champ-fx-space-groove-gwen .goal-fill,
body.champ-fx-space-groove-gwen .sp-prog-fill,
body.champ-fx-space-groove-gwen .val-rr-fill { background: linear-gradient(90deg, #f472b6, #facc15, #06b6d4) !important; }

@keyframes arcadeAlertFlash {
  0%, 100% { border-color: #ff2a85; box-shadow: 4px 4px 0 #090414, 0 0 26px rgba(255, 42, 133, 0.65), inset 0 0 18px rgba(0, 240, 255, 0.2); }
  50% { border-color: #00f0ff; box-shadow: 4px 4px 0 #090414, 0 0 32px rgba(0, 240, 255, 0.75), inset 0 0 22px rgba(255, 42, 133, 0.25); }
}
body.champ-fx-arcade-hecarim .msg-row {
  background:
    linear-gradient(90deg, rgba(255, 42, 133, 0.14), rgba(0, 240, 255, 0.08) 65%, transparent),
    linear-gradient(135deg, #120824, #1b0d34) !important;
  border: 2px solid #ff2a85 !important;
  border-left: 5px solid #00f0ff !important;
  border-radius: 3px !important;
  box-shadow: 3px 3px 0 #090414, 0 0 14px rgba(255, 42, 133, 0.35) !important;
}
${ALL_OVERLAY_CARDS_SEL.filter((s) => s !== '.map-cover' && s !== '.cover').map((s) => `body.champ-fx-arcade-hecarim ${s}`).join(',\n')} {
  background:
    linear-gradient(90deg, rgba(0, 240, 255, 0.06) 1px, transparent 1px) 0 0 / 16px 16px,
    linear-gradient(rgba(255, 42, 133, 0.06) 1px, transparent 1px) 0 0 / 16px 16px,
    linear-gradient(155deg, rgba(18, 8, 36, 0.97), rgba(10, 5, 24, 0.98)) !important;
  border: 2px solid #ff2a85 !important;
  border-radius: 4px !important;
  box-shadow: 4px 4px 0 #090414, 0 0 20px rgba(255, 42, 133, 0.35), inset 0 0 0 1px rgba(0, 240, 255, 0.35) !important;
}
/* Pixel Hearts + 16-Bit Mana Bar strip on top-right of Arcade Hecarim cards */
${ALL_OVERLAY_CARDS_SEL.filter((s) => s !== '.map-cover' && s !== '.cover' && s !== '.alert-card').map((s) => `body.champ-fx-arcade-hecarim ${s}::before`).join(',\n')} {
  content: "";
  position: absolute;
  top: 5px;
  right: 8px;
  width: 78px;
  height: 16px;
  background-repeat: no-repeat;
  background-size: contain;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 78 16'%3E%3Cpath d='M3 3h3v2h2V3h3v3h-1v2H8v2H6V8H4V6H3z' fill='%23ff2a85'/%3E%3Cpath d='M15 3h3v2h2V3h3v3h-1v2h-2v2h-2V8h-2V6h-1z' fill='%23ff2a85'/%3E%3Cpath d='M27 3h3v2h2V3h3v3h-1v2h-2v2h-2V8h-2V6h-1z' fill='%23ff2a85'/%3E%3Crect x='40' y='4' width='36' height='8' fill='%23090414' stroke='%2300f0ff' stroke-width='1.5'/%3E%3Crect x='42' y='6' width='7' height='4' fill='%2300f0ff'/%3E%3Crect x='51' y='6' width='7' height='4' fill='%2322ff66'/%3E%3Crect x='60' y='6' width='7' height='4' fill='%23fbbf24'/%3E%3Crect x='69' y='6' width='5' height='4' fill='%23ff2a85'/%3E%3C/svg%3E");
  pointer-events: none;
  z-index: 8;
}
/* Animated Retro-Arcade Alert Banner (Sub/Follow/Kill-Streak style) */
body.champ-fx-arcade-hecarim .alert-card.visible {
  border: 3px solid #ff2a85 !important;
  animation: arcadeAlertFlash 0.9s steps(2, end) infinite !important;
}
body.champ-fx-arcade-hecarim .alert-card.visible::before {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  height: 4px;
  background: linear-gradient(90deg, #ff2a85, #fbbf24, #22ff66, #00f0ff, #a855f7, #ff2a85);
  z-index: 9;
}
/* Distraction-Free THIN Minimap Frame (so bright synthwave colors never distract in-game) */
body.champ-fx-arcade-hecarim .map-cover,
body.champ-fx-arcade-hecarim .cover {
  background: linear-gradient(155deg, rgba(18, 8, 36, 0.94), rgba(10, 5, 24, 0.96)) !important;
  border: 1.5px solid rgba(0, 240, 255, 0.52) !important;
  border-radius: 4px !important;
  box-shadow: 0 0 8px rgba(255, 42, 133, 0.22) !important;
}
body.champ-fx-arcade-hecarim .gs-title,
body.champ-fx-arcade-hecarim .gs-champ-name,
body.champ-fx-arcade-hecarim .lb-rank,
body.champ-fx-arcade-hecarim .sp-title,
body.champ-fx-arcade-hecarim .goal-title,
body.champ-fx-arcade-hecarim .poll-q,
body.champ-fx-arcade-hecarim .gw-title,
body.champ-fx-arcade-hecarim .sched-title,
body.champ-fx-arcade-hecarim .al-author,
body.champ-fx-arcade-hecarim .lt-topic,
body.champ-fx-arcade-hecarim .qna-author,
body.champ-fx-arcade-hecarim .tron-topic,
body.champ-fx-arcade-hecarim .val-rank-name { color: #f8fafc !important; text-shadow: 2px 2px 0 #120824, 0 0 12px rgba(0, 240, 255, 0.85), 0 0 8px rgba(255, 42, 133, 0.65) !important; }
body.champ-fx-arcade-hecarim .gs-lp-fill,
body.champ-fx-arcade-hecarim .lb-lp-fill,
body.champ-fx-arcade-hecarim .goal-fill,
body.champ-fx-arcade-hecarim .sp-prog-fill,
body.champ-fx-arcade-hecarim .val-rr-fill {
  background:
    repeating-linear-gradient(90deg, transparent 0 8px, rgba(18, 8, 36, 0.55) 8px 10px),
    linear-gradient(90deg, #ff2a85, #fbbf24, #22ff66, #00f0ff) !important;
}

body.champ-fx-forecast-janna .msg-row {
  background:
    linear-gradient(125deg, rgba(56, 189, 248, 0.14), rgba(251, 191, 36, 0.08) 65%, transparent),
    linear-gradient(135deg, var(--ct-bg-start, rgba(8, 20, 38, 0.96)), var(--ct-bg-end, rgba(12, 29, 52, 0.97))) !important;
  border: 1.5px solid rgba(56, 189, 248, 0.75) !important;
  border-left: 4px solid #fbbf24 !important;
  border-radius: 10px !important;
  box-shadow: 0 0 18px rgba(56, 189, 248, 0.25), inset 0 0 10px rgba(251, 191, 36, 0.08) !important;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-forecast-janna ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 14% 12%, rgba(56, 189, 248, 0.22), transparent 46%),
    radial-gradient(circle at 88% 86%, rgba(251, 191, 36, 0.16), transparent 48%),
    linear-gradient(145deg, var(--ct-bg-start, rgba(8, 20, 38, 0.96)), var(--ct-bg-end, rgba(12, 29, 52, 0.97))) !important;
  border: 2px solid rgba(56, 189, 248, 0.8) !important;
  border-top: 3px solid #fbbf24 !important;
  border-radius: 12px !important;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.62), 0 0 22px rgba(56, 189, 248, 0.28), inset 0 0 16px rgba(125, 211, 252, 0.1) !important;
}
body.champ-fx-forecast-janna .gs-title,
body.champ-fx-forecast-janna .gs-champ-name,
body.champ-fx-forecast-janna .lb-rank,
body.champ-fx-forecast-janna .sp-title,
body.champ-fx-forecast-janna .goal-title,
body.champ-fx-forecast-janna .poll-q,
body.champ-fx-forecast-janna .gw-title,
body.champ-fx-forecast-janna .sched-title,
body.champ-fx-forecast-janna .al-author,
body.champ-fx-forecast-janna .lt-topic,
body.champ-fx-forecast-janna .qna-author,
body.champ-fx-forecast-janna .tron-topic,
body.champ-fx-forecast-janna .val-rank-name { color: #f8fafc !important; text-shadow: 0 0 12px rgba(56, 189, 248, 0.85), 0 0 6px rgba(251, 191, 36, 0.48) !important; }
body.champ-fx-forecast-janna .gs-lp-fill,
body.champ-fx-forecast-janna .lb-lp-fill,
body.champ-fx-forecast-janna .goal-fill,
body.champ-fx-forecast-janna .sp-prog-fill,
body.champ-fx-forecast-janna .val-rr-fill { background: linear-gradient(90deg, #0284c7, #38bdf8, #fbbf24) !important; }

body.champ-fx-withered-rose-zeri .msg-row {
  background:
    radial-gradient(circle at 90% 25%, rgba(56, 189, 248, 0.16), transparent 48%),
    linear-gradient(135deg, var(--ct-bg-start, rgba(7, 10, 24, 0.96)), var(--ct-bg-end, rgba(11, 16, 38, 0.97))) !important;
  border: 1.5px solid rgba(56, 189, 248, 0.72) !important;
  border-left: 4px solid #38bdf8 !important;
  border-radius: 10px !important;
  box-shadow: 0 0 18px rgba(37, 99, 235, 0.3), inset 0 0 10px rgba(56, 189, 248, 0.12) !important;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-withered-rose-zeri ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 16% 14%, rgba(56, 189, 248, 0.2), transparent 46%),
    radial-gradient(circle at 86% 84%, rgba(37, 99, 235, 0.24), transparent 50%),
    linear-gradient(145deg, var(--ct-bg-start, rgba(7, 10, 24, 0.96)), var(--ct-bg-end, rgba(11, 16, 38, 0.97))) !important;
  border: 2px solid rgba(56, 189, 248, 0.78) !important;
  border-radius: 12px !important;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.65), 0 0 22px rgba(37, 99, 235, 0.32), inset 0 0 16px rgba(56, 189, 248, 0.12) !important;
}
body.champ-fx-withered-rose-zeri .gs-title,
body.champ-fx-withered-rose-zeri .gs-champ-name,
body.champ-fx-withered-rose-zeri .lb-rank,
body.champ-fx-withered-rose-zeri .sp-title,
body.champ-fx-withered-rose-zeri .goal-title,
body.champ-fx-withered-rose-zeri .poll-q,
body.champ-fx-withered-rose-zeri .gw-title,
body.champ-fx-withered-rose-zeri .sched-title,
body.champ-fx-withered-rose-zeri .al-author,
body.champ-fx-withered-rose-zeri .lt-topic,
body.champ-fx-withered-rose-zeri .qna-author,
body.champ-fx-withered-rose-zeri .tron-topic,
body.champ-fx-withered-rose-zeri .val-rank-name { color: #f0f9ff !important; text-shadow: 0 0 12px rgba(56, 189, 248, 0.88), 0 0 6px rgba(224, 242, 254, 0.65) !important; }
body.champ-fx-withered-rose-zeri .gs-lp-fill,
body.champ-fx-withered-rose-zeri .lb-lp-fill,
body.champ-fx-withered-rose-zeri .goal-fill,
body.champ-fx-withered-rose-zeri .sp-prog-fill,
body.champ-fx-withered-rose-zeri .val-rr-fill { background: linear-gradient(90deg, #1d4ed8, #38bdf8, #e0f2fe) !important; }

body.champ-fx-zaun-lab .msg-row {
  background:
    repeating-linear-gradient(-40deg, rgba(57, 255, 20, 0.07) 0 6px, rgba(0, 229, 160, 0.04) 6px 12px, transparent 12px 26px),
    linear-gradient(135deg, var(--ct-bg-start, rgba(6, 18, 12, 0.96)), var(--ct-bg-end, rgba(4, 12, 14, 0.97))) !important;
  border: 1.5px solid var(--ct-primary, #39ff14) !important;
  border-left: 4px solid var(--ct-secondary, #00e5a0) !important;
  clip-path: polygon(6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px), 0 6px);
  border-radius: 0 !important;
  animation: zaunLabFramePulse 4.2s ease-in-out infinite;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-zaun-lab ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 14% 16%, rgba(118, 255, 3, 0.16), transparent 46%),
    radial-gradient(circle at 86% 84%, rgba(0, 229, 255, 0.14), transparent 50%),
    linear-gradient(145deg, var(--ct-bg-start, rgba(7, 16, 18, 0.96)), var(--ct-bg-end, rgba(5, 11, 16, 0.97))) !important;
  border: 3px solid rgba(10, 28, 22, 0.92) !important;
  border-radius: 10px !important;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.65), inset 0 0 18px rgba(118, 255, 3, 0.12) !important;
}
body.champ-fx-zaun-lab .gs-title,
body.champ-fx-zaun-lab .gs-champ-name,
body.champ-fx-zaun-lab .lb-rank,
body.champ-fx-zaun-lab .sp-title,
body.champ-fx-zaun-lab .goal-title,
body.champ-fx-zaun-lab .poll-q,
body.champ-fx-zaun-lab .gw-title,
body.champ-fx-zaun-lab .sched-title,
body.champ-fx-zaun-lab .al-author,
body.champ-fx-zaun-lab .lt-topic,
body.champ-fx-zaun-lab .qna-author,
body.champ-fx-zaun-lab .tron-topic,
body.champ-fx-zaun-lab .val-rank-name { color: #ecfdf5 !important; text-shadow: 0 0 12px rgba(57, 255, 20, 0.85), 0 0 8px rgba(0, 229, 160, 0.6) !important; }
body.champ-fx-zaun-lab .gs-lp-fill,
body.champ-fx-zaun-lab .lb-lp-fill,
body.champ-fx-zaun-lab .goal-fill,
body.champ-fx-zaun-lab .sp-prog-fill,
body.champ-fx-zaun-lab .val-rr-fill { background: linear-gradient(90deg, #76ff03, #00e5ff, #facc15) !important; }

@keyframes crimeCityCardPulse {
  0%, 100% { border-color: #e11d48; box-shadow: 0 0 18px rgba(225, 29, 72, 0.42), inset 0 0 12px rgba(168, 85, 247, 0.14); }
  50% { border-color: #a855f7; box-shadow: 0 0 22px rgba(168, 85, 247, 0.48), inset 0 0 14px rgba(250, 204, 21, 0.14); }
  80% { border-color: #facc15; box-shadow: 0 0 18px rgba(250, 204, 21, 0.36), inset 0 0 12px rgba(225, 29, 72, 0.16); }
}
body.champ-fx-crime-city .msg-row {
  background:
    repeating-linear-gradient(-45deg, rgba(225, 29, 72, 0.06) 0 4px, rgba(168, 85, 247, 0.04) 4px 10px, transparent 10px 24px),
    linear-gradient(135deg, var(--ct-bg-start, rgba(11, 6, 14, 0.97)), var(--ct-bg-end, rgba(6, 5, 10, 0.98))) !important;
  border: 1.5px solid var(--ct-primary, #e11d48) !important;
  border-left: 4px solid var(--ct-tertiary, #facc15) !important;
  clip-path: polygon(6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px), 0 6px);
  border-radius: 0 !important;
  animation: crimeCityCardPulse 6s ease-in-out infinite;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-crime-city ${s}`).join(',\n')} {
  position: relative;
  background:
    radial-gradient(circle at 14% 16%, rgba(225, 29, 72, 0.24), transparent 46%),
    radial-gradient(circle at 86% 84%, rgba(168, 85, 247, 0.24), transparent 50%),
    linear-gradient(145deg, var(--ct-bg-start, rgba(11, 6, 14, 0.97)), var(--ct-bg-end, rgba(6, 5, 10, 0.98))) !important;
  border: 2px solid var(--ct-primary, #e11d48) !important;
  clip-path: polygon(10px 0, calc(100% - 10px) 0, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0 calc(100% - 10px), 0 10px);
  border-radius: 0 !important;
  animation: crimeCityCardPulse 5.4s ease-in-out infinite;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-crime-city ${s}::before`).join(',\n')} {
  content: '♠';
  position: absolute;
  top: 4px;
  left: 7px;
  font-size: 12px;
  line-height: 1;
  color: #facc15;
  text-shadow: 0 0 10px rgba(250, 204, 21, 0.85);
  pointer-events: none;
  z-index: 6;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-crime-city ${s}::after`).join(',\n')} {
  content: '♦';
  position: absolute;
  bottom: 4px;
  right: 7px;
  font-size: 12px;
  line-height: 1;
  color: #e11d48;
  text-shadow: 0 0 10px rgba(225, 29, 72, 0.85);
  pointer-events: none;
  z-index: 6;
}
body.champ-fx-crime-city .gs-title,
body.champ-fx-crime-city .gs-champ-name,
body.champ-fx-crime-city .lb-rank,
body.champ-fx-crime-city .sp-title,
body.champ-fx-crime-city .goal-title,
body.champ-fx-crime-city .poll-q,
body.champ-fx-crime-city .gw-title,
body.champ-fx-crime-city .sched-title,
body.champ-fx-crime-city .al-author,
body.champ-fx-crime-city .lt-topic,
body.champ-fx-crime-city .qna-author,
body.champ-fx-crime-city .tron-topic,
body.champ-fx-crime-city .val-rank-name { color: #faf5ff !important; text-shadow: 0 0 12px rgba(225, 29, 72, 0.85), 0 0 8px rgba(168, 85, 247, 0.65) !important; }
body.champ-fx-crime-city .gs-lp-fill,
body.champ-fx-crime-city .lb-lp-fill,
body.champ-fx-crime-city .goal-fill,
body.champ-fx-crime-city .sp-prog-fill,
body.champ-fx-crime-city .val-rr-fill { background: linear-gradient(90deg, #e11d48, #a855f7, #facc15) !important; }
@keyframes tfPickACardGlow {
  0%, 100% { border-color: #facc15 !important; box-shadow: 0 18px 46px rgba(0,0,0,0.7), 0 0 34px rgba(250, 204, 21, 0.72), inset 0 0 16px rgba(250, 204, 21, 0.22) !important; }
  33% { border-color: #ef4444 !important; box-shadow: 0 18px 46px rgba(0,0,0,0.7), 0 0 34px rgba(239, 68, 68, 0.72), inset 0 0 16px rgba(239, 68, 68, 0.22) !important; }
  66% { border-color: #38bdf8 !important; box-shadow: 0 18px 46px rgba(0,0,0,0.7), 0 0 34px rgba(56, 189, 248, 0.72), inset 0 0 16px rgba(56, 189, 248, 0.22) !important; }
}
@keyframes tfCardFlipReveal {
  0% { transform: perspective(700px) rotateY(90deg) scale(0.92); opacity: 0.4; }
  65% { transform: perspective(700px) rotateY(-10deg) scale(1.03); opacity: 1; }
  100% { transform: perspective(700px) rotateY(0deg) scale(1); opacity: 1; }
}
@keyframes tfCardShuffle {
  0% { border-color: #facc15; box-shadow: 0 0 22px rgba(250, 204, 21, 0.65); }
  33% { border-color: #ef4444; box-shadow: 0 0 22px rgba(239, 68, 68, 0.65); }
  66% { border-color: #38bdf8; box-shadow: 0 0 22px rgba(56, 189, 248, 0.65); }
  100% { border-color: #facc15; box-shadow: 0 0 22px rgba(250, 204, 21, 0.65); }
}
body.champ-fx-crime-city .alert-card {
  position: relative;
  animation: tfPickACardGlow 3.6s ease-in-out infinite !important;
}
body.champ-fx-crime-city .alert-card::before {
  content: '♠  ♥';
  position: absolute;
  top: 8px;
  left: 12px;
  font-size: 13px;
  letter-spacing: 2px;
  color: #facc15;
  text-shadow: 0 0 10px rgba(250, 204, 21, 0.85);
  pointer-events: none;
}
body.champ-fx-crime-city .alert-card::after {
  content: '♦  ♣';
  position: absolute;
  bottom: 8px;
  right: 12px;
  font-size: 13px;
  letter-spacing: 2px;
  color: #e11d48;
  text-shadow: 0 0 10px rgba(225, 29, 72, 0.85);
  pointer-events: none;
}
body.champ-fx-crime-city .gw-card {
  position: relative;
  animation: tfPickACardGlow 4.8s ease-in-out infinite !important;
}
body.champ-fx-crime-city .gw-slot {
  position: relative;
  background: linear-gradient(145deg, rgba(18, 9, 26, 0.96), rgba(9, 5, 14, 0.98)) !important;
  border: 2px solid #facc15 !important;
  border-radius: 10px !important;
  box-shadow: 0 0 20px rgba(250, 204, 21, 0.35), inset 0 0 0 3px rgba(11, 6, 14, 0.95), inset 0 0 0 4px rgba(250, 204, 21, 0.35) !important;
  padding: 18px 16px !important;
}
body.champ-fx-crime-city .gw-slot::before {
  content: '♠ A';
  position: absolute;
  top: 6px;
  left: 10px;
  font-size: 11px;
  font-weight: 800;
  color: #facc15;
  text-shadow: 0 0 8px rgba(250, 204, 21, 0.7);
}
body.champ-fx-crime-city .gw-slot::after {
  content: 'A ♦';
  position: absolute;
  bottom: 6px;
  right: 10px;
  font-size: 11px;
  font-weight: 800;
  color: #e11d48;
  text-shadow: 0 0 8px rgba(225, 29, 72, 0.7);
}
@keyframes tfDeckShuffleL {
  0%, 100% { transform: translateX(0) rotate(0deg) scale(1); z-index: 2; }
  25% { transform: translateX(-46px) translateY(-6px) rotate(-18deg) scale(1.06); z-index: 5; }
  55% { transform: translateX(6px) translateY(2px) rotate(4deg) scale(0.96); z-index: 1; }
  80% { transform: translateX(-28px) translateY(-3px) rotate(-10deg) scale(1.02); z-index: 4; }
}
@keyframes tfDeckShuffleR {
  0%, 100% { transform: translateX(0) rotate(0deg) scale(1); z-index: 3; }
  25% { transform: translateX(46px) translateY(-6px) rotate(18deg) scale(1.06); z-index: 4; }
  55% { transform: translateX(-6px) translateY(2px) rotate(-4deg) scale(0.96); z-index: 5; }
  80% { transform: translateX(28px) translateY(-3px) rotate(10deg) scale(1.02); z-index: 2; }
}
@keyframes tfDeckShuffleC {
  0%, 100% { transform: translateY(0) scale(1) rotate(0deg); }
  50% { transform: translateY(-9px) scale(1.1) rotate(8deg); }
}
body.champ-fx-crime-city .gw-slot.is-spinning .gw-deck { display: flex !important; }
body.champ-fx-crime-city .gw-slot.is-spinning .gw-mini-card.c1 { color: #facc15; border-color: #facc15; box-shadow: 0 0 14px rgba(250,204,21,0.75); animation: tfDeckShuffleL 0.48s cubic-bezier(0.45,0,0.55,1) infinite; }
body.champ-fx-crime-city .gw-slot.is-spinning .gw-mini-card.c2 { color: #ef4444; border-color: #ef4444; box-shadow: 0 0 14px rgba(239,68,68,0.75); animation: tfDeckShuffleR 0.48s cubic-bezier(0.45,0,0.55,1) infinite 0.08s; }
body.champ-fx-crime-city .gw-slot.is-spinning .gw-mini-card.c3 { color: #38bdf8; border-color: #38bdf8; box-shadow: 0 0 14px rgba(56,189,248,0.75); animation: tfDeckShuffleL 0.48s cubic-bezier(0.45,0,0.55,1) infinite 0.16s; }
body.champ-fx-crime-city .gw-slot.is-spinning .gw-mini-card.c4 { color: #a855f7; border-color: #a855f7; box-shadow: 0 0 14px rgba(168,85,247,0.75); animation: tfDeckShuffleR 0.48s cubic-bezier(0.45,0,0.55,1) infinite 0.24s; }
body.champ-fx-crime-city .gw-slot.is-spinning .gw-mini-card.c5 { color: #fde047; border-color: #e11d48; box-shadow: 0 0 16px rgba(225,29,72,0.8); animation: tfDeckShuffleC 0.36s ease-in-out infinite; z-index: 6; }
body.champ-fx-crime-city .gw-slot.is-spinning {
  animation: tfCardShuffle 0.65s linear infinite !important;
}
body.champ-fx-crime-city .gw-slot.has-winner {
  animation: tfCardFlipReveal 0.65s cubic-bezier(0.22, 1, 0.36, 1) forwards !important;
  border-color: #facc15 !important;
  box-shadow: 0 0 30px rgba(250, 204, 21, 0.75), inset 0 0 18px rgba(250, 204, 21, 0.25) !important;
}
body.champ-fx-crime-city .gw-winner {
  color: #fef08a !important;
  text-shadow: 0 0 18px rgba(250, 204, 21, 0.9), 0 0 8px rgba(225, 29, 72, 0.7) !important;
}

@keyframes prestigeRoseBladePulse {
  0%, 100% { border-color: #f5d061; box-shadow: 0 0 20px rgba(245, 208, 97, 0.45), inset 0 0 12px rgba(225, 29, 72, 0.16); }
  50% { border-color: #e11d48; box-shadow: 0 0 24px rgba(225, 29, 72, 0.52), inset 0 0 14px rgba(245, 208, 97, 0.22); }
}
body.champ-fx-prestige-rose .msg-row {
  background:
    repeating-linear-gradient(-40deg, rgba(245, 208, 97, 0.06) 0 4px, rgba(225, 29, 72, 0.05) 4px 10px, transparent 10px 24px),
    linear-gradient(135deg, var(--ct-bg-start, rgba(16, 6, 12, 0.97)), var(--ct-bg-end, rgba(8, 5, 11, 0.98))) !important;
  border: 1.5px solid var(--ct-primary, #f5d061) !important;
  border-left: 4px solid var(--ct-secondary, #e11d48) !important;
  clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px));
  border-radius: 0 !important;
  animation: prestigeRoseBladePulse 4.6s ease-in-out infinite;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-prestige-rose ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 14% 16%, rgba(245, 208, 97, 0.22), transparent 46%),
    radial-gradient(circle at 86% 84%, rgba(225, 29, 72, 0.24), transparent 50%),
    linear-gradient(145deg, var(--ct-bg-start, rgba(16, 6, 12, 0.97)), var(--ct-bg-end, rgba(8, 5, 11, 0.98))) !important;
  border: 2px solid var(--ct-primary, #f5d061) !important;
  clip-path: polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 14px 100%, 0 calc(100% - 14px));
  border-radius: 0 !important;
  animation: prestigeRoseBladePulse 4.2s ease-in-out infinite;
}
body.champ-fx-prestige-rose .gs-title,
body.champ-fx-prestige-rose .gs-champ-name,
body.champ-fx-prestige-rose .lb-rank,
body.champ-fx-prestige-rose .sp-title,
body.champ-fx-prestige-rose .goal-title,
body.champ-fx-prestige-rose .poll-q,
body.champ-fx-prestige-rose .gw-title,
body.champ-fx-prestige-rose .sched-title,
body.champ-fx-prestige-rose .al-author,
body.champ-fx-prestige-rose .lt-topic,
body.champ-fx-prestige-rose .qna-author,
body.champ-fx-prestige-rose .tron-topic,
body.champ-fx-prestige-rose .val-rank-name { color: #fff8eb !important; text-shadow: 0 0 12px rgba(245, 208, 97, 0.85), 0 0 8px rgba(225, 29, 72, 0.65) !important; }
body.champ-fx-prestige-rose .gs-lp-fill,
body.champ-fx-prestige-rose .lb-lp-fill,
body.champ-fx-prestige-rose .goal-fill,
body.champ-fx-prestige-rose .sp-prog-fill,
body.champ-fx-prestige-rose .val-rr-fill { background: linear-gradient(90deg, #f5d061, #e11d48, #f8fafc) !important; }
body.champ-fx-prestige-rose .alert-card {
  position: relative;
  animation: prestigeRoseBladePulse 3.2s ease-in-out infinite !important;
}
body.champ-fx-prestige-rose .alert-card::before {
  content: '🥀  ✦';
  position: absolute;
  top: 8px;
  left: 12px;
  font-size: 13px;
  color: #f5d061;
  text-shadow: 0 0 10px rgba(245, 208, 97, 0.85);
  pointer-events: none;
}
body.champ-fx-prestige-rose .alert-card::after {
  content: '✦  🗡️';
  position: absolute;
  bottom: 8px;
  right: 12px;
  font-size: 13px;
  color: #e11d48;
  text-shadow: 0 0 10px rgba(225, 29, 72, 0.85);
  pointer-events: none;
}
body.champ-fx-prestige-rose .gw-slot {
  position: relative;
  background: linear-gradient(145deg, rgba(22, 8, 16, 0.96), rgba(10, 5, 11, 0.98)) !important;
  border: 2px solid #f5d061 !important;
  box-shadow: 0 0 20px rgba(245, 208, 97, 0.35), inset 0 0 12px rgba(225, 29, 72, 0.18) !important;
}
body.champ-fx-prestige-rose .gw-slot::before {
  content: '🥀';
  position: absolute;
  top: 6px;
  left: 10px;
  font-size: 12px;
}
body.champ-fx-prestige-rose .gw-slot::after {
  content: '🗡️';
  position: absolute;
  bottom: 6px;
  right: 10px;
  font-size: 12px;
}
body.champ-fx-prestige-rose .gw-slot.is-spinning {
  animation: prestigeRoseBladePulse 0.65s linear infinite !important;
}
body.champ-fx-prestige-rose .gw-slot.has-winner {
  animation: tfCardFlipReveal 0.65s cubic-bezier(0.22, 1, 0.36, 1) forwards !important;
  box-shadow: 0 0 30px rgba(245, 208, 97, 0.78), inset 0 0 18px rgba(225, 29, 72, 0.25) !important;
}
body.champ-fx-prestige-rose .gw-winner {
  color: #fef08a !important;
  text-shadow: 0 0 18px rgba(245, 208, 97, 0.9), 0 0 8px rgba(225, 29, 72, 0.75) !important;
}

@keyframes djSonaBeatCycle {
  0%, 100% { border-color: #00e5ff; box-shadow: 0 0 22px rgba(0, 229, 255, 0.5), inset 0 0 14px rgba(0, 229, 255, 0.16); }
  33% { border-color: #ff2a6d; box-shadow: 0 0 24px rgba(255, 42, 109, 0.52), inset 0 0 14px rgba(255, 42, 109, 0.16); }
  66% { border-color: #c084fc; box-shadow: 0 0 24px rgba(192, 132, 252, 0.52), inset 0 0 14px rgba(192, 132, 252, 0.16); }
}
body.champ-fx-dj-sona .msg-row {
  background:
    repeating-linear-gradient(90deg, rgba(0, 229, 255, 0.05) 0 4px, transparent 4px 10px),
    linear-gradient(135deg, var(--ct-bg-start, rgba(6, 10, 24, 0.96)), var(--ct-bg-end, rgba(12, 6, 26, 0.97))) !important;
  border: 1.5px solid var(--ct-primary, #00e5ff) !important;
  border-left: 4px solid var(--ct-secondary, #ff2a6d) !important;
  border-radius: 10px !important;
  animation: djSonaBeatCycle 4.5s ease-in-out infinite;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-dj-sona ${s}`).join(',\n')} {
  position: relative;
  background:
    radial-gradient(circle at 14% 16%, rgba(0, 229, 255, 0.22), transparent 46%),
    radial-gradient(circle at 86% 84%, rgba(255, 42, 109, 0.22), transparent 50%),
    linear-gradient(145deg, var(--ct-bg-start, rgba(6, 10, 24, 0.96)), var(--ct-bg-end, rgba(12, 6, 26, 0.97))) !important;
  border: 2px solid var(--ct-primary, #00e5ff) !important;
  border-radius: 14px !important;
  animation: djSonaBeatCycle 4.2s ease-in-out infinite;
}
@keyframes djSonaEqScroll {
  0% { background-position: 0% 100%; filter: hue-rotate(0deg); }
  50% { background-position: 100% 100%; filter: hue-rotate(155deg); }
  100% { background-position: 200% 100%; filter: hue-rotate(360deg); }
}
@keyframes djSonaVisorPulse {
  0%, 100% { transform: scale(1); filter: drop-shadow(0 0 8px #00e5ff); }
  33% { transform: scale(1.08); filter: hue-rotate(150deg) drop-shadow(0 0 10px #ff2a6d); }
  66% { transform: scale(1.04); filter: hue-rotate(260deg) drop-shadow(0 0 10px #c084fc); }
}
${ALL_OVERLAY_CARDS_SEL.filter((s) => s !== '.alert-card').map((s) => `body.champ-fx-dj-sona ${s}::before`).join(',\n')} {
  content: "";
  position: absolute;
  left: 6px;
  right: 6px;
  bottom: 2px;
  height: 18px;
  background-repeat: repeat-x;
  background-size: 96px 18px;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 96 18'%3E%3Cg fill='%2300e5ff' opacity='0.78'%3E%3Ccircle cx='6' cy='14' r='2.3'/%3E%3Ccircle cx='6' cy='9' r='2.3'/%3E%3Ccircle cx='18' cy='14' r='2.3'/%3E%3Ccircle cx='18' cy='9' r='2.3'/%3E%3Ccircle cx='18' cy='4' r='2.3'/%3E%3Ccircle cx='30' cy='14' r='2.3'/%3E%3Ccircle cx='42' cy='14' r='2.3'/%3E%3Ccircle cx='42' cy='9' r='2.3'/%3E%3Ccircle cx='42' cy='4' r='2.3'/%3E%3Ccircle cx='54' cy='14' r='2.3'/%3E%3Ccircle cx='54' cy='9' r='2.3'/%3E%3Ccircle cx='66' cy='14' r='2.3'/%3E%3Ccircle cx='66' cy='9' r='2.3'/%3E%3Ccircle cx='66' cy='4' r='2.3'/%3E%3Ccircle cx='78' cy='14' r='2.3'/%3E%3Ccircle cx='78' cy='9' r='2.3'/%3E%3Ccircle cx='90' cy='14' r='2.3'/%3E%3C/g%3E%3C/svg%3E");
  animation: djSonaEqScroll 5.2s linear infinite;
  transform: scaleY(var(--dj-eq-scale, 0.25));
  transform-origin: bottom center;
  transition: opacity 0.22s ease;
  pointer-events: none;
  z-index: 6;
}
${ALL_OVERLAY_CARDS_SEL.filter((s) => s !== '.alert-card').map((s) => `body.champ-fx-dj-sona.dj-audio-idle ${s}::before`).join(',\n')} {
  animation-play-state: paused !important;
  opacity: 0.22 !important;
  transform: scaleY(0.22) !important;
}
${ALL_OVERLAY_CARDS_SEL.filter((s) => s !== '.alert-card').map((s) => `body.champ-fx-dj-sona ${s}::after`).join(',\n')} {
  content: "";
  position: absolute;
  top: 5px;
  right: 7px;
  width: 26px;
  height: 22px;
  background-repeat: no-repeat;
  background-size: contain;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 36 30'%3E%3Cpolygon points='18,2 32,9 32,21 18,28 4,21 4,9' fill='%23060a18' stroke='%2300e5ff' stroke-width='2.2'/%3E%3Cpath d='M7 15 L12 15 L15 8 L18 22 L21 11 L24 15 L29 15' fill='none' stroke='%23ff2a6d' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  animation: djSonaVisorPulse 3.6s ease-in-out infinite;
  pointer-events: none;
  z-index: 8;
}
body.champ-fx-dj-sona .gs-title,
body.champ-fx-dj-sona .gs-champ-name,
body.champ-fx-dj-sona .lb-rank,
body.champ-fx-dj-sona .sp-title,
body.champ-fx-dj-sona .goal-title,
body.champ-fx-dj-sona .poll-q,
body.champ-fx-dj-sona .gw-title,
body.champ-fx-dj-sona .sched-title,
body.champ-fx-dj-sona .al-author,
body.champ-fx-dj-sona .lt-topic,
body.champ-fx-dj-sona .qna-author,
body.champ-fx-dj-sona .tron-topic,
body.champ-fx-dj-sona .val-rank-name { color: #f0f9ff !important; text-shadow: 0 0 12px rgba(0, 229, 255, 0.85), 0 0 8px rgba(255, 42, 109, 0.65) !important; }
body.champ-fx-dj-sona .gs-lp-fill,
body.champ-fx-dj-sona .lb-lp-fill,
body.champ-fx-dj-sona .goal-fill,
body.champ-fx-dj-sona .sp-prog-fill,
body.champ-fx-dj-sona .val-rr-fill { background: linear-gradient(90deg, #00e5ff, #ff2a6d, #c084fc) !important; }
body.champ-fx-dj-sona .alert-card {
  position: relative;
  animation: djSonaBeatCycle 2.8s ease-in-out infinite !important;
}
body.champ-fx-dj-sona .alert-card::before {
  content: '🎧  ♫';
  position: absolute;
  top: 8px;
  left: 12px;
  font-size: 13px;
  color: #00e5ff;
  text-shadow: 0 0 10px rgba(0, 229, 255, 0.85);
  pointer-events: none;
}
body.champ-fx-dj-sona .alert-card::after {
  content: '♪  🎛️';
  position: absolute;
  bottom: 8px;
  right: 12px;
  font-size: 13px;
  color: #ff2a6d;
  text-shadow: 0 0 10px rgba(255, 42, 109, 0.85);
  pointer-events: none;
}
body.champ-fx-dj-sona .gw-slot {
  position: relative;
  background: linear-gradient(145deg, rgba(8, 12, 30, 0.96), rgba(14, 6, 28, 0.98)) !important;
  border: 2px solid #00e5ff !important;
  box-shadow: 0 0 22px rgba(0, 229, 255, 0.38), inset 0 0 14px rgba(192, 132, 252, 0.2) !important;
}
body.champ-fx-dj-sona .gw-slot::before {
  content: '🎧';
  position: absolute;
  top: 6px;
  left: 10px;
  font-size: 12px;
}
body.champ-fx-dj-sona .gw-slot::after {
  content: '♫';
  position: absolute;
  bottom: 6px;
  right: 10px;
  font-size: 13px;
  color: #ff2a6d;
}
body.champ-fx-dj-sona .gw-slot.is-spinning {
  animation: djSonaBeatCycle 0.6s linear infinite !important;
}
body.champ-fx-dj-sona .gw-slot.has-winner {
  animation: tfCardFlipReveal 0.65s cubic-bezier(0.22, 1, 0.36, 1) forwards !important;
  box-shadow: 0 0 32px rgba(0, 229, 255, 0.8), inset 0 0 18px rgba(255, 42, 109, 0.28) !important;
}
body.champ-fx-dj-sona .gw-winner {
  color: #e0f2fe !important;
  text-shadow: 0 0 18px rgba(0, 229, 255, 0.95), 0 0 10px rgba(255, 42, 109, 0.75) !important;
}

@keyframes fracturedJinxPulse {
  0%, 100% { border-color: #ff1e8e; box-shadow: 0 0 22px rgba(255, 30, 142, 0.48), inset 0 0 14px rgba(0, 229, 255, 0.16); }
  50% { border-color: #00e5ff; box-shadow: 0 0 24px rgba(0, 229, 255, 0.5), inset 0 0 14px rgba(157, 78, 221, 0.22); }
}
body.champ-fx-arcane-fractured .msg-row {
  background:
    repeating-linear-gradient(-32deg, rgba(255, 30, 142, 0.07) 0 4px, rgba(0, 229, 255, 0.05) 4px 9px, transparent 9px 24px),
    linear-gradient(135deg, #0f0d15, #161024) !important;
  border: 1.5px solid #ff1e8e !important;
  border-left: 4px solid #00e5ff !important;
  clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 8px, 100% 100%, 8px 100%, 0 calc(100% - 10px));
  border-radius: 0 !important;
}
${ALL_OVERLAY_CARDS_SEL.filter((s) => s !== '.map-cover' && s !== '.cover').map((s) => `body.champ-fx-arcane-fractured ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 12% 14%, rgba(255, 30, 142, 0.22), transparent 44%),
    radial-gradient(circle at 88% 86%, rgba(0, 229, 255, 0.2), transparent 46%),
    radial-gradient(circle at 50% 50%, rgba(157, 78, 221, 0.12), transparent 62%),
    linear-gradient(145deg, rgba(15, 13, 21, 0.97), rgba(18, 12, 28, 0.98)) !important;
  border: 2px solid #ff1e8e !important;
  clip-path: polygon(10px 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%, 0 10px);
  border-radius: 0 !important;
  animation: fracturedJinxPulse 4.0s ease-in-out infinite;
}
/* Modul 2: Minimalist 3px Minimap Frame with beveled corners — unobstructed view for pings & vision icons */
body.champ-fx-arcane-fractured .map-cover,
body.champ-fx-arcane-fractured .cover {
  background: linear-gradient(155deg, rgba(15, 13, 21, 0.94), rgba(18, 12, 28, 0.96)) !important;
  border: 2.5px solid rgba(255, 30, 142, 0.72) !important;
  clip-path: polygon(8px 0, calc(100% - 8px) 0, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0 calc(100% - 8px), 0 8px);
  border-radius: 0 !important;
  box-shadow: 0 0 10px rgba(0, 229, 255, 0.25) !important;
}
/* Modul 4: Fractured Dark-Glass Stream Alerts with subtle Cyan/Magenta Chromatic Aberration */
body.champ-fx-arcane-fractured .alert-card.visible {
  background:
    radial-gradient(circle at 18% 20%, rgba(255, 30, 142, 0.28), transparent 46%),
    radial-gradient(circle at 84% 80%, rgba(0, 229, 255, 0.24), transparent 48%),
    linear-gradient(135deg, #0f0d15, #191029) !important;
  border: 2px solid #ff1e8e !important;
  box-shadow: 0 0 28px rgba(255, 30, 142, 0.55), -3px 0 0 rgba(0, 229, 255, 0.65), 3px 0 0 rgba(255, 30, 142, 0.65) !important;
}
body.champ-fx-arcane-fractured .al-author,
body.champ-fx-arcane-fractured .al-top,
body.champ-fx-arcane-fractured .al-summary {
  color: #ffffff !important;
  text-shadow: -1.5px 0 #00e5ff, 1.5px 0 #ff1e8e !important;
}
body.champ-fx-arcane-fractured .gs-title,
body.champ-fx-arcane-fractured .gs-champ-name,
body.champ-fx-arcane-fractured .lb-rank,
body.champ-fx-arcane-fractured .sp-title,
body.champ-fx-arcane-fractured .goal-title,
body.champ-fx-arcane-fractured .poll-q,
body.champ-fx-arcane-fractured .gw-title,
body.champ-fx-arcane-fractured .sched-title,
body.champ-fx-arcane-fractured .lt-topic,
body.champ-fx-arcane-fractured .qna-author,
body.champ-fx-arcane-fractured .tron-topic,
body.champ-fx-arcane-fractured .val-rank-name { color: #ffffff !important; text-shadow: -1.2px 0 rgba(0, 229, 255, 0.85), 1.2px 0 rgba(255, 30, 142, 0.85) !important; }
body.champ-fx-arcane-fractured .gs-lp-fill,
body.champ-fx-arcane-fractured .lb-lp-fill,
body.champ-fx-arcane-fractured .goal-fill,
body.champ-fx-arcane-fractured .sp-prog-fill,
body.champ-fx-arcane-fractured .val-rr-fill { background: linear-gradient(90deg, #ff1e8e, #9d4edd, #00e5ff) !important; }
body.champ-fx-arcane-fractured .alert-card {
  position: relative;
  animation: fracturedJinxPulse 2.6s ease-in-out infinite !important;
}
body.champ-fx-arcane-fractured .alert-card::before {
  content: '💣  ✕';
  position: absolute;
  top: 8px;
  left: 12px;
  font-size: 13px;
  color: #ff2e97;
  text-shadow: 0 0 10px rgba(255, 46, 151, 0.9);
  pointer-events: none;
}
body.champ-fx-arcane-fractured .alert-card::after {
  content: '⚡  ✖';
  position: absolute;
  bottom: 8px;
  right: 12px;
  font-size: 13px;
  color: #00f0ff;
  text-shadow: 0 0 10px rgba(0, 240, 255, 0.9);
  pointer-events: none;
}
body.champ-fx-arcane-fractured .gw-slot {
  position: relative;
  background: linear-gradient(145deg, rgba(20, 6, 28, 0.96), rgba(6, 14, 26, 0.98)) !important;
  border: 2px solid #ff2e97 !important;
  box-shadow: 0 0 22px rgba(255, 46, 151, 0.42), inset 0 0 14px rgba(0, 240, 255, 0.2) !important;
}
body.champ-fx-arcane-fractured .gw-slot::before {
  content: '💣';
  position: absolute;
  top: 6px;
  left: 10px;
  font-size: 12px;
}
body.champ-fx-arcane-fractured .gw-slot::after {
  content: '⚡';
  position: absolute;
  bottom: 6px;
  right: 10px;
  font-size: 12px;
}
body.champ-fx-arcane-fractured .gw-slot.is-spinning {
  animation: fracturedJinxPulse 0.55s linear infinite !important;
}
body.champ-fx-arcane-fractured .gw-slot.has-winner {
  animation: tfCardFlipReveal 0.65s cubic-bezier(0.22, 1, 0.36, 1) forwards !important;
  box-shadow: 0 0 32px rgba(255, 46, 151, 0.85), inset 0 0 18px rgba(0, 240, 255, 0.3) !important;
}
body.champ-fx-arcane-fractured .gw-winner {
  color: #fff5fb !important;
  text-shadow: 0 0 18px rgba(255, 46, 151, 0.95), 0 0 10px rgba(0, 240, 255, 0.8) !important;
}

@keyframes eveFirestarterPulse {
  0%, 100% { border-color: #ff1e6b; box-shadow: 0 0 22px rgba(255, 30, 107, 0.55), inset 0 0 14px rgba(168, 85, 247, 0.18); }
  50% { border-color: #a855f7; box-shadow: 0 0 26px rgba(168, 85, 247, 0.55), inset 0 0 14px rgba(255, 122, 0, 0.2); }
  80% { border-color: #ff7a00; box-shadow: 0 0 22px rgba(255, 122, 0, 0.5), inset 0 0 14px rgba(255, 30, 107, 0.2); }
}
body.champ-fx-eve-firestarter .msg-row {
  background:
    repeating-linear-gradient(-38deg, rgba(255, 30, 107, 0.07) 0 4px, rgba(168, 85, 247, 0.05) 4px 10px, transparent 10px 24px),
    linear-gradient(135deg, var(--ct-bg-start, rgba(16, 4, 14, 0.97)), var(--ct-bg-end, rgba(8, 3, 12, 0.98))) !important;
  border: 1.5px solid var(--ct-primary, #ff1e6b) !important;
  border-left: 4px solid var(--ct-tertiary, #ff7a00) !important;
  clip-path: polygon(8px 0, calc(100% - 8px) 0, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0 calc(100% - 8px), 0 8px);
  border-radius: 0 !important;
  animation: eveFirestarterPulse 4.6s ease-in-out infinite;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-eve-firestarter ${s}`).join(',\n')} {
  background:
    radial-gradient(circle at 14% 16%, rgba(255, 30, 107, 0.26), transparent 46%),
    radial-gradient(circle at 86% 84%, rgba(168, 85, 247, 0.24), transparent 50%),
    linear-gradient(145deg, var(--ct-bg-start, rgba(16, 4, 14, 0.97)), var(--ct-bg-end, rgba(8, 3, 12, 0.98))) !important;
  border: 2px solid var(--ct-primary, #ff1e6b) !important;
  clip-path: polygon(12px 0, calc(100% - 12px) 0, 100% 12px, 100% calc(100% - 12px), calc(100% - 12px) 100%, 12px 100%, 0 calc(100% - 12px), 0 12px);
  border-radius: 0 !important;
  animation: eveFirestarterPulse 4.2s ease-in-out infinite;
}
body.champ-fx-eve-firestarter .gs-title,
body.champ-fx-eve-firestarter .gs-champ-name,
body.champ-fx-eve-firestarter .lb-rank,
body.champ-fx-eve-firestarter .sp-title,
body.champ-fx-eve-firestarter .goal-title,
body.champ-fx-eve-firestarter .poll-q,
body.champ-fx-eve-firestarter .gw-title,
body.champ-fx-eve-firestarter .sched-title,
body.champ-fx-eve-firestarter .al-author,
body.champ-fx-eve-firestarter .lt-topic,
body.champ-fx-eve-firestarter .qna-author,
body.champ-fx-eve-firestarter .tron-topic,
body.champ-fx-eve-firestarter .val-rank-name { color: #fff0f6 !important; text-shadow: 0 0 12px rgba(255, 30, 107, 0.92), 0 0 8px rgba(255, 122, 0, 0.72) !important; }
body.champ-fx-eve-firestarter .gs-lp-fill,
body.champ-fx-eve-firestarter .lb-lp-fill,
body.champ-fx-eve-firestarter .goal-fill,
body.champ-fx-eve-firestarter .sp-prog-fill,
body.champ-fx-eve-firestarter .val-rr-fill { background: linear-gradient(90deg, #ff1e6b, #a855f7, #ff7a00) !important; }
body.champ-fx-eve-firestarter .alert-card {
  position: relative;
  animation: eveFirestarterPulse 2.8s ease-in-out infinite !important;
}
body.champ-fx-eve-firestarter .alert-card::before {
  content: '🖤  🔥';
  position: absolute;
  top: 8px;
  left: 12px;
  font-size: 13px;
  color: #ff1e6b;
  text-shadow: 0 0 10px rgba(255, 30, 107, 0.9);
  pointer-events: none;
}
body.champ-fx-eve-firestarter .alert-card::after {
  content: '🔥  ✦';
  position: absolute;
  bottom: 8px;
  right: 12px;
  font-size: 13px;
  color: #ff7a00;
  text-shadow: 0 0 10px rgba(255, 122, 0, 0.9);
  pointer-events: none;
}
body.champ-fx-eve-firestarter .gw-slot {
  position: relative;
  background: linear-gradient(145deg, rgba(22, 5, 18, 0.96), rgba(10, 3, 14, 0.98)) !important;
  border: 2px solid #ff1e6b !important;
  box-shadow: 0 0 22px rgba(255, 30, 107, 0.45), inset 0 0 14px rgba(168, 85, 247, 0.22) !important;
}
body.champ-fx-eve-firestarter .gw-slot::before {
  content: '🖤';
  position: absolute;
  top: 6px;
  left: 10px;
  font-size: 12px;
}
body.champ-fx-eve-firestarter .gw-slot::after {
  content: '🔥';
  position: absolute;
  bottom: 6px;
  right: 10px;
  font-size: 12px;
}
body.champ-fx-eve-firestarter .gw-slot.is-spinning {
  animation: eveFirestarterPulse 0.6s linear infinite !important;
}
body.champ-fx-eve-firestarter .gw-slot.has-winner {
  animation: tfCardFlipReveal 0.65s cubic-bezier(0.22, 1, 0.36, 1) forwards !important;
  box-shadow: 0 0 32px rgba(255, 30, 107, 0.85), inset 0 0 18px rgba(255, 122, 0, 0.32) !important;
}
body.champ-fx-eve-firestarter .gw-winner {
  color: #fff0f6 !important;
  text-shadow: 0 0 18px rgba(255, 30, 107, 0.95), 0 0 10px rgba(255, 122, 0, 0.82) !important;
}

@keyframes ahriFirestarterPulse {
  0%, 100% { border-color: #ff2e97; box-shadow: 0 0 22px rgba(255, 46, 151, 0.58), inset 0 0 14px rgba(255, 30, 86, 0.18); }
  50% { border-color: #ff1e56; box-shadow: 0 0 26px rgba(255, 30, 86, 0.62), inset 0 0 14px rgba(253, 164, 175, 0.22); }
}
body.champ-fx-ahri-firestarter .msg-row {
  background:
    repeating-linear-gradient(-35deg, rgba(255, 46, 151, 0.07) 0 4px, rgba(255, 30, 86, 0.05) 4px 10px, transparent 10px 24px),
    linear-gradient(135deg, var(--ct-bg-start, rgba(18, 4, 14, 0.97)), var(--ct-bg-end, rgba(9, 3, 12, 0.98))) !important;
  border: 1.5px solid var(--ct-primary, #ff2e97) !important;
  border-left: 4px solid var(--ct-secondary, #ff1e56) !important;
  border-radius: 12px !important;
  animation: ahriFirestarterPulse 4.2s ease-in-out infinite;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-ahri-firestarter ${s}`).join(',\n')} {
  position: relative;
  background:
    radial-gradient(circle at 14% 16%, rgba(255, 46, 151, 0.26), transparent 46%),
    radial-gradient(circle at 86% 84%, rgba(255, 30, 86, 0.24), transparent 50%),
    linear-gradient(145deg, var(--ct-bg-start, rgba(18, 4, 14, 0.97)), var(--ct-bg-end, rgba(9, 3, 12, 0.98))) !important;
  border: 2px solid var(--ct-primary, #ff2e97) !important;
  border-radius: 14px !important;
  animation: ahriFirestarterPulse 3.8s ease-in-out infinite;
}
body.champ-fx-ahri-firestarter .gs-title,
body.champ-fx-ahri-firestarter .gs-champ-name,
body.champ-fx-ahri-firestarter .lb-rank,
body.champ-fx-ahri-firestarter .sp-title,
body.champ-fx-ahri-firestarter .goal-title,
body.champ-fx-ahri-firestarter .poll-q,
body.champ-fx-ahri-firestarter .gw-title,
body.champ-fx-ahri-firestarter .sched-title,
body.champ-fx-ahri-firestarter .al-author,
body.champ-fx-ahri-firestarter .lt-topic,
body.champ-fx-ahri-firestarter .qna-author,
body.champ-fx-ahri-firestarter .tron-topic,
body.champ-fx-ahri-firestarter .val-rank-name { color: #fff0f7 !important; text-shadow: 0 0 12px rgba(255, 46, 151, 0.92), 0 0 8px rgba(255, 30, 86, 0.72) !important; }
body.champ-fx-ahri-firestarter .gs-lp-fill,
body.champ-fx-ahri-firestarter .lb-lp-fill,
body.champ-fx-ahri-firestarter .goal-fill,
body.champ-fx-ahri-firestarter .sp-prog-fill,
body.champ-fx-ahri-firestarter .val-rr-fill { background: linear-gradient(90deg, #ff2e97, #ff1e56, #fda4af) !important; }
body.champ-fx-ahri-firestarter .alert-card {
  position: relative;
  animation: ahriFirestarterPulse 2.6s ease-in-out infinite !important;
}
body.champ-fx-ahri-firestarter .alert-card::before {
  content: '♥  🦊';
  position: absolute;
  top: 8px;
  left: 12px;
  font-size: 13px;
  color: #ff2e97;
  text-shadow: 0 0 12px rgba(255, 46, 151, 0.95);
  pointer-events: none;
}
body.champ-fx-ahri-firestarter .alert-card::after {
  content: '🔥  ♥';
  position: absolute;
  bottom: 8px;
  right: 12px;
  font-size: 13px;
  color: #ff1e56;
  text-shadow: 0 0 12px rgba(255, 30, 86, 0.95);
  pointer-events: none;
}
body.champ-fx-ahri-firestarter .gw-slot {
  position: relative;
  background: linear-gradient(145deg, rgba(26, 5, 20, 0.96), rgba(10, 3, 14, 0.98)) !important;
  border: 2px solid #ff2e97 !important;
  box-shadow: 0 0 22px rgba(255, 46, 151, 0.45), inset 0 0 14px rgba(255, 30, 86, 0.22) !important;
}
body.champ-fx-ahri-firestarter .gw-slot::before {
  content: '♥';
  position: absolute;
  top: 6px;
  left: 10px;
  font-size: 13px;
  color: #ff2e97;
}
body.champ-fx-ahri-firestarter .gw-slot::after {
  content: '🦊';
  position: absolute;
  bottom: 6px;
  right: 10px;
  font-size: 12px;
}
body.champ-fx-ahri-firestarter .gw-slot.is-spinning {
  animation: ahriFirestarterPulse 0.55s linear infinite !important;
}
body.champ-fx-ahri-firestarter .gw-slot.has-winner {
  animation: tfCardFlipReveal 0.65s cubic-bezier(0.22, 1, 0.36, 1) forwards !important;
  box-shadow: 0 0 34px rgba(255, 46, 151, 0.88), inset 0 0 18px rgba(255, 30, 86, 0.32) !important;
}
body.champ-fx-ahri-firestarter .gw-winner {
  color: #fff0f7 !important;
  text-shadow: 0 0 18px rgba(255, 46, 151, 0.95), 0 0 10px rgba(255, 30, 86, 0.82) !important;
}

@keyframes threshChainPulse {
  0%, 100% { box-shadow: 0 0 22px rgba(16, 185, 129, 0.48), inset 0 0 14px rgba(94, 234, 212, 0.16); }
  50% { box-shadow: 0 0 28px rgba(94, 234, 212, 0.58), inset 0 0 18px rgba(16, 185, 129, 0.24); }
}
@keyframes threshLanternSway {
  0%, 100% { transform: rotate(-6deg); filter: drop-shadow(0 0 8px rgba(94, 234, 212, 0.9)); }
  50% { transform: rotate(6deg); filter: drop-shadow(0 0 14px rgba(16, 185, 129, 1)); }
}
body.champ-fx-unbound-thresh .msg-row {
  background:
    repeating-linear-gradient(-40deg, rgba(16, 185, 129, 0.06) 0 4px, rgba(94, 234, 212, 0.04) 4px 10px, transparent 10px 24px),
    linear-gradient(135deg, var(--ct-bg-start, rgba(4, 16, 14, 0.97)), var(--ct-bg-end, rgba(2, 9, 10, 0.98))) !important;
  border: 4px solid transparent !important;
  border-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 48 48'%3E%3Crect x='2' y='2' width='14' height='8' rx='4' fill='none' stroke='%2310b981' stroke-width='2.6'/%3E%3Crect x='13' y='4' width='12' height='4' rx='2' fill='%235eead4'/%3E%3Crect x='22' y='2' width='14' height='8' rx='4' fill='none' stroke='%2310b981' stroke-width='2.6'/%3E%3Crect x='33' y='4' width='12' height='4' rx='2' fill='%235eead4'/%3E%3Crect x='2' y='38' width='14' height='8' rx='4' fill='none' stroke='%2310b981' stroke-width='2.6'/%3E%3Crect x='13' y='40' width='12' height='4' rx='2' fill='%235eead4'/%3E%3Crect x='22' y='38' width='14' height='8' rx='4' fill='none' stroke='%2310b981' stroke-width='2.6'/%3E%3Crect x='33' y='40' width='12' height='4' rx='2' fill='%235eead4'/%3E%3Crect x='2' y='14' width='8' height='14' rx='4' fill='none' stroke='%2310b981' stroke-width='2.6'/%3E%3Crect x='4' y='25' width='4' height='10' rx='2' fill='%235eead4'/%3E%3Crect x='38' y='14' width='8' height='14' rx='4' fill='none' stroke='%2310b981' stroke-width='2.6'/%3E%3Crect x='40' y='25' width='4' height='10' rx='2' fill='%235eead4'/%3E%3C/svg%3E") 12 round !important;
  border-radius: 0 !important;
  animation: threshChainPulse 4.6s ease-in-out infinite;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-unbound-thresh ${s}`).join(',\n')} {
  position: relative;
  background:
    radial-gradient(circle at 14% 16%, rgba(16, 185, 129, 0.24), transparent 46%),
    radial-gradient(circle at 86% 84%, rgba(94, 234, 212, 0.22), transparent 50%),
    linear-gradient(145deg, var(--ct-bg-start, rgba(4, 16, 14, 0.97)), var(--ct-bg-end, rgba(2, 9, 10, 0.98))) !important;
  border: 6px solid transparent !important;
  border-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 48 48'%3E%3Crect x='2' y='2' width='14' height='8' rx='4' fill='none' stroke='%2310b981' stroke-width='2.8'/%3E%3Crect x='13' y='4' width='12' height='4' rx='2' fill='%235eead4'/%3E%3Crect x='22' y='2' width='14' height='8' rx='4' fill='none' stroke='%2310b981' stroke-width='2.8'/%3E%3Crect x='33' y='4' width='12' height='4' rx='2' fill='%235eead4'/%3E%3Crect x='2' y='38' width='14' height='8' rx='4' fill='none' stroke='%2310b981' stroke-width='2.8'/%3E%3Crect x='13' y='40' width='12' height='4' rx='2' fill='%235eead4'/%3E%3Crect x='22' y='38' width='14' height='8' rx='4' fill='none' stroke='%2310b981' stroke-width='2.8'/%3E%3Crect x='33' y='40' width='12' height='4' rx='2' fill='%235eead4'/%3E%3Crect x='2' y='14' width='8' height='14' rx='4' fill='none' stroke='%2310b981' stroke-width='2.8'/%3E%3Crect x='4' y='25' width='4' height='10' rx='2' fill='%235eead4'/%3E%3Crect x='38' y='14' width='8' height='14' rx='4' fill='none' stroke='%2310b981' stroke-width='2.8'/%3E%3Crect x='40' y='25' width='4' height='10' rx='2' fill='%235eead4'/%3E%3C/svg%3E") 12 round !important;
  border-radius: 0 !important;
  animation: threshChainPulse 4.2s ease-in-out infinite;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-unbound-thresh ${s}::after`).join(',\n')} {
  content: '';
  position: absolute;
  top: 4px;
  right: 6px;
  width: 24px;
  height: 30px;
  background-repeat: no-repeat;
  background-size: contain;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 42'%3E%3Cpath d='M16 1v5M11 6h10l3 6H8l3-6z' fill='%23111827' stroke='%235eead4' stroke-width='1.8'/%3E%3Cpath d='M9 12h14l2 18-9 9-9-9 2-18z' fill='%23052e2b' stroke='%2310b981' stroke-width='2'/%3E%3Cellipse cx='16' cy='22' rx='5' ry='8' fill='%235eead4'/%3E%3Cellipse cx='16' cy='22' rx='2.5' ry='5' fill='%23ecfdf5'/%3E%3Cpath d='M16 12v27M10 18h12M10 26h12' stroke='%23041414' stroke-width='1.5'/%3E%3C/svg%3E");
  transform-origin: top center;
  animation: threshLanternSway 3.4s ease-in-out infinite;
  pointer-events: none;
  z-index: 8;
}
body.champ-fx-unbound-thresh .gs-title,
body.champ-fx-unbound-thresh .gs-champ-name,
body.champ-fx-unbound-thresh .lb-rank,
body.champ-fx-unbound-thresh .sp-title,
body.champ-fx-unbound-thresh .goal-title,
body.champ-fx-unbound-thresh .poll-q,
body.champ-fx-unbound-thresh .gw-title,
body.champ-fx-unbound-thresh .sched-title,
body.champ-fx-unbound-thresh .al-author,
body.champ-fx-unbound-thresh .lt-topic,
body.champ-fx-unbound-thresh .qna-author,
body.champ-fx-unbound-thresh .tron-topic,
body.champ-fx-unbound-thresh .val-rank-name { color: #ecfdf5 !important; text-shadow: 0 0 12px rgba(16, 185, 129, 0.92), 0 0 8px rgba(94, 234, 212, 0.72) !important; }
body.champ-fx-unbound-thresh .gs-lp-fill,
body.champ-fx-unbound-thresh .lb-lp-fill,
body.champ-fx-unbound-thresh .goal-fill,
body.champ-fx-unbound-thresh .sp-prog-fill,
body.champ-fx-unbound-thresh .val-rr-fill { background: linear-gradient(90deg, #059669, #10b981, #5eead4) !important; }
body.champ-fx-unbound-thresh .alert-card::before {
  content: '⛓️  👻';
  position: absolute;
  top: 6px;
  left: 10px;
  font-size: 13px;
  color: #5eead4;
  text-shadow: 0 0 12px rgba(94, 234, 212, 0.95);
  pointer-events: none;
}
body.champ-fx-unbound-thresh .gw-slot {
  position: relative;
  background: linear-gradient(145deg, rgba(4, 24, 20, 0.96), rgba(2, 10, 12, 0.98)) !important;
  border: 2px solid #10b981 !important;
  box-shadow: 0 0 24px rgba(16, 185, 129, 0.48), inset 0 0 16px rgba(94, 234, 212, 0.24) !important;
}
body.champ-fx-unbound-thresh .gw-slot.is-spinning {
  animation: threshChainPulse 0.55s linear infinite !important;
}
body.champ-fx-unbound-thresh .gw-slot.has-winner {
  animation: tfCardFlipReveal 0.65s cubic-bezier(0.22, 1, 0.36, 1) forwards !important;
  box-shadow: 0 0 34px rgba(94, 234, 212, 0.88), inset 0 0 18px rgba(16, 185, 129, 0.35) !important;
}
body.champ-fx-unbound-thresh .gw-winner {
  color: #a7f3d0 !important;
  text-shadow: 0 0 18px rgba(94, 234, 212, 0.95), 0 0 10px rgba(16, 185, 129, 0.85) !important;
}

/* REVENANT REIGN VIEGO: Purple & Spectral-Blue Soul River Mist (E) with Reaching Arms + Morphing Greatsword */
@keyframes revenantSwordCycle {
  0%, 100% {
    filter: hue-rotate(0deg) drop-shadow(0 0 10px rgba(225, 29, 72, 0.9));
    transform: rotate(-16deg) scale(1, 1);
  }
  25% {
    filter: hue-rotate(270deg) drop-shadow(0 0 11px rgba(168, 85, 247, 0.92));
    transform: rotate(-12deg) scale(1.12, 0.94);
  }
  50% {
    filter: hue-rotate(195deg) drop-shadow(0 0 11px rgba(56, 189, 248, 0.92));
    transform: rotate(-20deg) scale(0.95, 1.12);
  }
  75% {
    filter: hue-rotate(48deg) drop-shadow(0 0 11px rgba(250, 204, 21, 0.92));
    transform: rotate(-14deg) scale(1.08, 1.04);
  }
}
@keyframes revenantRiverFlow {
  0% { background-position: 0% 100%, 0% 0%; }
  50% { background-position: 100% 100%, 50% 0%; }
  100% { background-position: 0% 100%, 100% 0%; }
}
@keyframes revenantBorderShift {
  0%, 100% { border-color: #e11d48; box-shadow: 0 0 24px rgba(225, 29, 72, 0.44), inset 0 -18px 28px rgba(168, 85, 247, 0.28); }
  33% { border-color: #a855f7; box-shadow: 0 0 26px rgba(168, 85, 247, 0.52), inset 0 -18px 28px rgba(56, 189, 248, 0.30); }
  66% { border-color: #38bdf8; box-shadow: 0 0 26px rgba(56, 189, 248, 0.48), inset 0 -18px 28px rgba(168, 85, 247, 0.32); }
}
body.champ-fx-revenant-reign .msg-row {
  background:
    linear-gradient(90deg, rgba(168, 85, 247, 0.22), rgba(56, 189, 248, 0.14) 55%, rgba(225, 29, 72, 0.16)),
    linear-gradient(135deg, var(--ct-bg-start, rgba(12, 6, 22, 0.97)), var(--ct-bg-end, rgba(6, 10, 24, 0.98))) !important;
  border: 1.5px solid #a855f7 !important;
  border-left: 4px solid #e11d48 !important;
  clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 8px 100%, 0 calc(100% - 8px));
  border-radius: 0 !important;
  box-shadow: 0 0 18px rgba(168, 85, 247, 0.32), -2px 0 10px rgba(225, 29, 72, 0.48) !important;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-revenant-reign ${s}`).join(',\n')} {
  position: relative;
  background:
    radial-gradient(ellipse at 20% 100%, rgba(168, 85, 247, 0.36), transparent 56%),
    radial-gradient(ellipse at 80% 100%, rgba(56, 189, 248, 0.32), transparent 56%),
    linear-gradient(145deg, var(--ct-bg-start, rgba(12, 6, 22, 0.97)), var(--ct-bg-end, rgba(6, 10, 24, 0.98))) !important;
  border: 2px solid #e11d48 !important;
  clip-path: polygon(10px 0, calc(100% - 10px) 0, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0 calc(100% - 10px), 0 10px);
  border-radius: 0 !important;
  animation: revenantBorderShift 6.4s ease-in-out infinite;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-revenant-reign ${s}::before`).join(',\n')} {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 54px;
  background-image: url('/api/theme-asset/viego-soul-river.jpg');
  background-size: 220% auto;
  background-position: 0% 82%;
  mix-blend-mode: screen;
  opacity: 0.68;
  -webkit-mask-image: linear-gradient(to top, rgba(0,0,0,1) 0%, rgba(0,0,0,0.82) 48%, rgba(0,0,0,0) 100%);
  mask-image: linear-gradient(to top, rgba(0,0,0,1) 0%, rgba(0,0,0,0.82) 48%, rgba(0,0,0,0) 100%);
  filter: saturate(1.35) contrast(1.15) drop-shadow(0 -2px 10px rgba(168, 85, 247, 0.55));
  animation: revenantRiverFlow 11s ease-in-out infinite alternate;
  pointer-events: none;
  z-index: 6;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-revenant-reign ${s}::after`).join(',\n')} {
  content: "";
  position: absolute;
  top: 4px;
  right: 6px;
  width: 26px;
  height: 34px;
  background-repeat: no-repeat;
  background-size: contain;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 46'%3E%3Cpath d='M16 1 L21 10 L19 16 L22 22 L18 28 L16 30 L14 28 L10 22 L13 16 L11 10 Z' fill='%23e11d48' stroke='%23fda4af' stroke-width='1.5'/%3E%3Cpath d='M16 4 L16 28' stroke='%23ffffff' stroke-width='1.6'/%3E%3Cpath d='M5 30 Q16 24 27 30 Q16 33 5 30 Z' fill='%231e1b4b' stroke='%23e11d48' stroke-width='1.8'/%3E%3Crect x='14.5' y='31' width='3' height='9' fill='%230f172a' stroke='%23a855f7' stroke-width='1'/%3E%3Cpolygon points='16,40 19,43 16,46 13,43' fill='%2338bdf8'/%3E%3C/svg%3E");
  transform-origin: center center;
  animation: revenantSwordCycle 7.2s ease-in-out infinite;
  pointer-events: none;
  z-index: 8;
}
body.champ-fx-revenant-reign .gs-title,
body.champ-fx-revenant-reign .gs-champ-name,
body.champ-fx-revenant-reign .lb-rank,
body.champ-fx-revenant-reign .sp-title,
body.champ-fx-revenant-reign .goal-title,
body.champ-fx-revenant-reign .poll-q,
body.champ-fx-revenant-reign .gw-title,
body.champ-fx-revenant-reign .sched-title,
body.champ-fx-revenant-reign .al-author,
body.champ-fx-revenant-reign .lt-topic,
body.champ-fx-revenant-reign .qna-author,
body.champ-fx-revenant-reign .tron-topic,
body.champ-fx-revenant-reign .val-rank-name { color: #f5f3ff !important; text-shadow: 0 0 12px rgba(225, 29, 72, 0.88), 0 0 8px rgba(168, 85, 247, 0.78) !important; }
body.champ-fx-revenant-reign .gs-lp-fill,
body.champ-fx-revenant-reign .lb-lp-fill,
body.champ-fx-revenant-reign .goal-fill,
body.champ-fx-revenant-reign .sp-prog-fill,
body.champ-fx-revenant-reign .val-rr-fill { background: linear-gradient(90deg, #e11d48, #a855f7, #38bdf8) !important; }

/* FINAL BOSS VEIGAR: 8-Bit Retro Arcade Pixel HUD, CRT Scanlines, Glitch Voxels & Pixel Hearts */
@keyframes finalBossGlitch {
  0%, 90%, 100% { box-shadow: 4px 4px 0 #050212, 0 0 22px rgba(34, 255, 102, 0.45), inset 0 0 14px rgba(168, 85, 247, 0.22); border-color: #22ff66; }
  93% { box-shadow: -3px 3px 0 #ff2a85, 3px -2px 0 #00f0ff, 0 0 26px rgba(168, 85, 247, 0.65); border-color: #a855f7; }
  96% { box-shadow: 3px 4px 0 #22ff66, -2px 0 0 #ffe14d, 0 0 24px rgba(0, 240, 255, 0.6); border-color: #00f0ff; }
}
@keyframes finalBossPixelFloat {
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-3px); }
}
body.champ-fx-final-boss .msg-row {
  background:
    repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.24) 0 2px, transparent 2px 4px),
    linear-gradient(135deg, var(--ct-bg-start, rgba(8, 6, 20, 0.97)), var(--ct-bg-end, rgba(16, 6, 28, 0.98))) !important;
  border: 2px solid #22ff66 !important;
  border-left: 5px solid #a855f7 !important;
  border-radius: 0 !important;
  box-shadow: 3px 3px 0 #050212, 0 0 14px rgba(34, 255, 102, 0.28) !important;
  font-family: ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace !important;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-final-boss ${s}`).join(',\n')} {
  position: relative;
  background:
    repeating-linear-gradient(0deg, rgba(0, 0, 0, 0.22) 0 2px, transparent 2px 4px),
    radial-gradient(circle at 12% 14%, rgba(34, 255, 102, 0.20), transparent 45%),
    radial-gradient(circle at 88% 86%, rgba(168, 85, 247, 0.26), transparent 48%),
    linear-gradient(145deg, var(--ct-bg-start, rgba(8, 6, 20, 0.97)), var(--ct-bg-end, rgba(16, 6, 28, 0.98))) !important;
  border: 3px solid #22ff66 !important;
  border-radius: 0 !important;
  clip-path: polygon(6px 0, calc(100% - 6px) 0, calc(100% - 6px) 6px, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 6px calc(100% - 6px), 0 calc(100% - 6px), 0 6px, 6px 6px);
  animation: finalBossGlitch 4.4s steps(2, end) infinite;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-final-boss ${s}::before`).join(',\n')} {
  content: "";
  position: absolute;
  left: 6px;
  right: 6px;
  bottom: 2px;
  height: 12px;
  background-repeat: repeat-x;
  background-size: 64px 12px;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 12'%3E%3Crect x='2' y='6' width='6' height='6' fill='%2322ff66' opacity='0.85'/%3E%3Crect x='10' y='3' width='6' height='6' fill='%23a855f7' opacity='0.8'/%3E%3Crect x='22' y='6' width='6' height='6' fill='%2300f0ff' opacity='0.78'/%3E%3Crect x='34' y='4' width='6' height='6' fill='%2322ff66' opacity='0.72'/%3E%3Crect x='46' y='6' width='6' height='6' fill='%23ff2a85' opacity='0.78'/%3E%3Crect x='54' y='2' width='6' height='6' fill='%23ffe14d' opacity='0.75'/%3E%3C/svg%3E");
  pointer-events: none;
  z-index: 6;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-final-boss ${s}::after`).join(',\n')} {
  content: "";
  position: absolute;
  top: 6px;
  right: 8px;
  width: 28px;
  height: 22px;
  background-repeat: no-repeat;
  background-size: contain;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 28 22'%3E%3Crect x='4' y='2' width='4' height='4' fill='%2322ff66'/%3E%3Crect x='20' y='2' width='4' height='4' fill='%2322ff66'/%3E%3Crect x='8' y='6' width='12' height='4' fill='%23a855f7'/%3E%3Crect x='4' y='10' width='20' height='6' fill='%23a855f7'/%3E%3Crect x='8' y='10' width='4' height='4' fill='%2322ff66'/%3E%3Crect x='16' y='10' width='4' height='4' fill='%2322ff66'/%3E%3Crect x='2' y='16' width='4' height='4' fill='%2300f0ff'/%3E%3Crect x='22' y='16' width='4' height='4' fill='%2300f0ff'/%3E%3C/svg%3E");
  animation: finalBossPixelFloat 1.8s steps(3, end) infinite;
  pointer-events: none;
  z-index: 8;
}
body.champ-fx-final-boss .gs-title,
body.champ-fx-final-boss .gs-champ-name,
body.champ-fx-final-boss .lb-rank,
body.champ-fx-final-boss .sp-title,
body.champ-fx-final-boss .goal-title,
body.champ-fx-final-boss .poll-q,
body.champ-fx-final-boss .gw-title,
body.champ-fx-final-boss .sched-title,
body.champ-fx-final-boss .al-author,
body.champ-fx-final-boss .lt-topic,
body.champ-fx-final-boss .qna-author,
body.champ-fx-final-boss .tron-topic,
body.champ-fx-final-boss .val-rank-name {
  color: #ecfdf5 !important;
  font-family: ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace !important;
  text-shadow: 2px 2px 0 #050212, 0 0 10px rgba(34, 255, 102, 0.85), 0 0 8px rgba(168, 85, 247, 0.72) !important;
}
body.champ-fx-final-boss .gs-lp-fill,
body.champ-fx-final-boss .lb-lp-fill,
body.champ-fx-final-boss .goal-fill,
body.champ-fx-final-boss .sp-prog-fill,
body.champ-fx-final-boss .val-rr-fill {
  background: repeating-linear-gradient(90deg, #22ff66 0 10px, #16a34a 10px 12px, #a855f7 12px 22px, #00f0ff 22px 24px) !important;
}

/* CREATOR VIKTOR: Heavy Armored Battlecast Tech + Dr. Doom Iron Sovereign + Animated Red-White Lightning */
@keyframes viktorVoltagePulse {
  0%, 86%, 100% { border-color: #ff1e2d; box-shadow: inset 0 0 0 1px rgba(203, 213, 225, 0.35), 0 0 22px rgba(255, 30, 45, 0.48); }
  90% { border-color: #ffffff; box-shadow: inset 0 0 12px rgba(255, 255, 255, 0.35), 0 0 32px rgba(255, 30, 45, 0.88), 0 0 14px rgba(255, 255, 255, 0.8); }
  94% { border-color: #ff1e2d; box-shadow: 0 0 28px rgba(255, 30, 45, 0.72), 0 0 10px rgba(255, 255, 255, 0.65); }
}
@keyframes viktorArcCrack {
  0% { background-position: 0% 100%; opacity: 0.95; }
  25% { background-position: 45% 100%; opacity: 0.42; }
  50% { background-position: 110% 100%; opacity: 1; }
  75% { background-position: 165% 100%; opacity: 0.52; }
  100% { background-position: 220% 100%; opacity: 0.95; }
}
body.champ-fx-creator-viktor .msg-row {
  background:
    repeating-linear-gradient(-45deg, rgba(148, 163, 184, 0.06) 0 4px, transparent 4px 12px),
    linear-gradient(135deg, var(--ct-bg-start, rgba(11, 12, 16, 0.98)), var(--ct-bg-end, rgba(22, 8, 12, 0.98))) !important;
  border: 1.5px solid #64748b !important;
  border-left: 4px solid #ff1e2d !important;
  clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 8px 100%, 0 calc(100% - 8px));
  border-radius: 0 !important;
  box-shadow: inset 0 0 0 1px rgba(255, 30, 45, 0.25), 0 0 14px rgba(255, 30, 45, 0.28) !important;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-creator-viktor ${s}`).join(',\n')} {
  position: relative;
  background:
    repeating-linear-gradient(135deg, rgba(148, 163, 184, 0.05) 0 3px, transparent 3px 14px),
    radial-gradient(circle at 86% 14%, rgba(255, 30, 45, 0.24), transparent 44%),
    radial-gradient(circle at 14% 88%, rgba(248, 250, 252, 0.12), transparent 46%),
    linear-gradient(145deg, var(--ct-bg-start, rgba(11, 12, 16, 0.98)), var(--ct-bg-end, rgba(22, 8, 12, 0.98))) !important;
  border: 2.5px solid #ff1e2d !important;
  clip-path: polygon(12px 0, calc(100% - 12px) 0, 100% 12px, 100% calc(100% - 12px), calc(100% - 12px) 100%, 12px 100%, 0 calc(100% - 12px), 0 12px);
  border-radius: 0 !important;
  animation: viktorVoltagePulse 3.2s linear infinite;
}
${ALL_OVERLAY_CARDS_SEL.map((s) => `body.champ-fx-creator-viktor ${s}::after`).join(',\n')} {
  content: "";
  position: absolute;
  top: 5px;
  right: 7px;
  width: 24px;
  height: 28px;
  background-repeat: no-repeat;
  background-size: contain;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 28 32'%3E%3Cpolygon points='4,3 24,3 22,22 14,29 6,22' fill='%231e293b' stroke='%23cbd5e1' stroke-width='2'/%3E%3Cline x1='8' y1='12' x2='12.5' y2='14' stroke='%23ff1e2d' stroke-width='2.6' stroke-linecap='round'/%3E%3Cline x1='20' y1='12' x2='15.5' y2='14' stroke='%23ff1e2d' stroke-width='2.6' stroke-linecap='round'/%3E%3Cline x1='9' y1='20' x2='19' y2='20' stroke='%2394a3b8' stroke-width='1.6'/%3E%3Cline x1='11' y1='23' x2='17' y2='23' stroke='%23ff1e2d' stroke-width='1.4'/%3E%3C/svg%3E");
  filter: drop-shadow(0 0 8px rgba(255, 30, 45, 0.85));
  pointer-events: none;
  z-index: 8;
}
body.champ-fx-creator-viktor .gs-title,
body.champ-fx-creator-viktor .gs-champ-name,
body.champ-fx-creator-viktor .lb-rank,
body.champ-fx-creator-viktor .sp-title,
body.champ-fx-creator-viktor .goal-title,
body.champ-fx-creator-viktor .poll-q,
body.champ-fx-creator-viktor .gw-title,
body.champ-fx-creator-viktor .sched-title,
body.champ-fx-creator-viktor .al-author,
body.champ-fx-creator-viktor .lt-topic,
body.champ-fx-creator-viktor .qna-author,
body.champ-fx-creator-viktor .tron-topic,
body.champ-fx-creator-viktor .val-rank-name { color: #f8fafc !important; text-shadow: 0 0 10px rgba(255, 30, 45, 0.92), 0 0 4px rgba(255, 255, 255, 0.65) !important; letter-spacing: 0.05em; }
body.champ-fx-creator-viktor .gs-lp-fill,
body.champ-fx-creator-viktor .lb-lp-fill,
body.champ-fx-creator-viktor .goal-fill,
body.champ-fx-creator-viktor .sp-prog-fill,
body.champ-fx-creator-viktor .val-rr-fill { background: linear-gradient(90deg, #991b1b, #ff1e2d, #ffffff) !important; }
body.champ-has-skin-art .gs-splash,
body.champ-has-skin-art .map-splash { background-image: var(--ct-skin-splash) !important; opacity: 0.42 !important; }
@keyframes omniCharFloat { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
#omniCharArt {
  position: fixed;
  right: 2px;
  bottom: 2px;
  height: 112px;
  width: auto;
  display: none;
  pointer-events: none;
  z-index: 9;
  filter: drop-shadow(0 0 12px var(--ct-primary, #ff3b5c)) drop-shadow(0 4px 10px rgba(0,0,0,0.88));
  animation: omniCharFloat 4.2s ease-in-out infinite;
}
#gsCard.theme-lol ~ #omniCharArt.visible { display: block; }
${ALL_OVERLAY_CARDS_SEL.filter((s) => s !== '.gs-card' && s !== '.map-cover').map((s) => `body.champ-has-skin-art ${s}`).join(',\n')} {
  background-image: linear-gradient(145deg, var(--ct-bg-start, rgba(12, 12, 24, 0.86)), var(--ct-bg-end, rgba(8, 10, 20, 0.90))), var(--ct-skin-splash) !important;
  background-size: cover !important;
  background-position: center 22% !important;
  background-blend-mode: multiply !important;
}

/* =========================================================================
   PACK-ADAPTIVE NAME-PILL + CHAT-BUBBLE ENGINE (ALL 42+ DESIGN PACKS)
   ========================================================================= */
body.champ-pack-active:is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-row {
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  clip-path: none !important;
  padding: 0 !important;
}
/* Universal Pack Styling — automatically styles EVERY pack via its palette variables */
body.champ-pack-active:is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-head-pill {
  background: linear-gradient(95deg, var(--ct-primary, #38bdf8), var(--ct-secondary, #a855f7)) !important;
  border: 1.5px solid rgba(255, 255, 255, 0.35) !important;
  color: #ffffff !important;
  box-shadow: 0 3px 14px rgba(0, 0, 0, 0.45), 0 0 12px color-mix(in srgb, var(--ct-primary, #38bdf8) 55%, transparent) !important;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.65) !important;
}
body.champ-pack-active:is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-bubble-body {
  background: linear-gradient(145deg, var(--ct-bg-start, rgba(12, 16, 30, 0.95)), var(--ct-bg-end, rgba(6, 10, 22, 0.97))) !important;
  color: var(--ct-text, #f8fafc) !important;
  border: 1.8px solid var(--ct-primary, #38bdf8) !important;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.55), 0 0 14px color-mix(in srgb, var(--ct-primary, #38bdf8) 28%, transparent), inset 0 0 0 1px color-mix(in srgb, var(--ct-secondary, #a855f7) 35%, transparent) !important;
}

/* 1. Ezreal — Battle Academia (Anime Cel-Shading, Hard Ink Shadows & Skewed Crest Pill) */
body.champ-fx-battle-academia-ezreal:is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-head-pill {
  background: linear-gradient(95deg, #f43f5e, #facc15) !important;
  border: 2px solid #050816 !important;
  border-radius: 6px !important;
  transform: skewX(-7deg);
  box-shadow: 3px 3px 0 #050816, 0 0 12px rgba(250, 204, 21, 0.5) !important;
}
body.champ-fx-battle-academia-ezreal:is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-head-pill .author {
  color: #050816 !important;
  text-shadow: none !important;
  font-style: italic;
}
body.champ-fx-battle-academia-ezreal:is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-bubble-body {
  background: repeating-linear-gradient(-28deg, rgba(0, 229, 255, 0.06) 0 3px, transparent 3px 14px), linear-gradient(145deg, #0a0e1e, #160c22) !important;
  border: 2.5px solid #00e5ff !important;
  border-radius: 8px !important;
  box-shadow: 5px 5px 0 #050816, 0 0 16px rgba(0, 229, 255, 0.35) !important;
}

/* 2. Lee Sin — Storm Dragon (Tempest Electric Blue/Violet & Dragon-Gold Rim) */
body.champ-fx-storm-dragon-leesin:is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-head-pill {
  background: linear-gradient(95deg, #0284c7, #38bdf8 55%, #818cf8) !important;
  border: 1.8px solid #f59e0b !important;
  box-shadow: 0 3px 14px rgba(56, 189, 248, 0.55), 0 0 10px rgba(245, 158, 11, 0.45) !important;
}
body.champ-fx-storm-dragon-leesin:is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-bubble-body {
  background: radial-gradient(circle at 15% 20%, rgba(56, 189, 248, 0.18), transparent 55%), linear-gradient(145deg, #070c1a, #121028) !important;
  border: 2px solid #38bdf8 !important;
  border-radius: 12px !important;
  box-shadow: 0 6px 22px rgba(0, 0, 0, 0.65), 0 0 18px rgba(56, 189, 248, 0.38), inset 0 0 0 1.5px rgba(245, 158, 11, 0.45) !important;
}

/* 2b. Gangplank — Pool Party (Tropical Turquoise & Tiki Sunset Pill-Bubbles) */
body.champ-fx-pool-party-gangplank:is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-head-pill {
  background: linear-gradient(95deg, #0891b2, #06b6d4 52%, #f97316) !important;
  border: 1.8px solid #facc15 !important;
  box-shadow: 0 3px 14px rgba(6, 182, 212, 0.52), 0 0 10px rgba(249, 115, 22, 0.42) !important;
}
body.champ-fx-pool-party-gangplank:is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-bubble-body {
  background: radial-gradient(circle at 15% 20%, rgba(6, 182, 212, 0.2), transparent 55%), linear-gradient(145deg, #061a26, #16100c) !important;
  border: 2px solid #06b6d4 !important;
  border-radius: 14px !important;
  box-shadow: 0 6px 22px rgba(0, 0, 0, 0.62), 0 0 18px rgba(6, 182, 212, 0.35), inset 0 0 0 1.5px rgba(249, 115, 22, 0.48) !important;
}

/* 2c. Kindred — Pandemonium (Lamb Ivory Stillness Pill & Wolf Crimson-Violet Bubble) */
body.champ-fx-pandemonium-kindred:is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-head-pill {
  background: linear-gradient(95deg, #ff1e6b, #a855f7 65%, #3b0764) !important;
  border: 1.8px solid #e2e8f0 !important;
  box-shadow: 0 3px 16px rgba(255, 30, 107, 0.6), 0 0 12px rgba(168, 85, 247, 0.5) !important;
}
body.champ-fx-pandemonium-kindred:is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-bubble-body {
  background: radial-gradient(circle at 14% 18%, rgba(255, 30, 107, 0.2), transparent 55%), linear-gradient(145deg, #0c0616, #180612) !important;
  border: 2px solid #ff1e6b !important;
  border-radius: 12px !important;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.72), 0 0 20px rgba(255, 30, 107, 0.38), inset 0 0 0 1.5px rgba(168, 85, 247, 0.55) !important;
}

/* 2d. Mel — Coven (Old Gods Plum-Velvet & Burnished Ritual Gold Pill-Bubbles) */
body.champ-fx-coven-mel:is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-head-pill {
  background: linear-gradient(95deg, #701a75, #c026d3 55%, #f43f5e) !important;
  border: 1.8px solid #d4af37 !important;
  box-shadow: 0 3px 14px rgba(192, 38, 211, 0.55), 0 0 10px rgba(212, 175, 55, 0.45) !important;
}
body.champ-fx-coven-mel:is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-bubble-body {
  background: radial-gradient(circle at 15% 20%, rgba(192, 38, 211, 0.18), transparent 55%), linear-gradient(145deg, #0e0614, #160812) !important;
  border: 2px solid #d4af37 !important;
  border-radius: 10px !important;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.72), 0 0 18px rgba(192, 38, 211, 0.36), inset 0 0 0 1.5px rgba(244, 63, 94, 0.42) !important;
}

/* 3. Kayn — HEARTSTEEL (Dynamic 3-Form: Base Dual, Shadow Cyan, Rhaast Crimson) */
body.champ-fx-heartsteel-kayn:is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-head-pill {
  background: linear-gradient(95deg, #00f0ff, #ff1e56) !important;
  border: 1.5px solid #facc15 !important;
  border-radius: 7px !important;
  box-shadow: 0 3px 14px rgba(0, 240, 255, 0.4), 0 3px 14px rgba(255, 30, 86, 0.4) !important;
}
body.champ-fx-heartsteel-kayn:is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-bubble-body {
  background: linear-gradient(145deg, rgba(9, 11, 22, 0.96), rgba(22, 9, 20, 0.97)) !important;
  border: 2px solid #00f0ff !important;
  border-right-color: #ff1e56 !important;
  border-bottom-color: #ff1e56 !important;
  border-radius: 10px !important;
}
body.champ-fx-heartsteel-kayn.kayn-form-shadow:is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-head-pill {
  background: linear-gradient(95deg, #2563eb, #00f0ff) !important;
  border-color: #ffffff !important;
  box-shadow: 0 0 16px rgba(0, 240, 255, 0.7) !important;
}
body.champ-fx-heartsteel-kayn.kayn-form-shadow:is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-bubble-body {
  background: linear-gradient(145deg, rgba(6, 14, 30, 0.97), rgba(10, 26, 48, 0.97)) !important;
  border-color: #00f0ff !important;
  box-shadow: 0 6px 22px rgba(0, 240, 255, 0.35) !important;
}
body.champ-fx-heartsteel-kayn.kayn-form-rhaast:is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-head-pill {
  background: linear-gradient(95deg, #991b1b, #ff1e56, #f97316) !important;
  border-color: #fde047 !important;
  box-shadow: 0 0 16px rgba(255, 30, 86, 0.72) !important;
}
body.champ-fx-heartsteel-kayn.kayn-form-rhaast:is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-bubble-body {
  background: linear-gradient(145deg, rgba(24, 6, 12, 0.97), rgba(40, 8, 18, 0.97)) !important;
  border-color: #ff1e56 !important;
  box-shadow: 0 6px 22px rgba(255, 30, 86, 0.4) !important;
}

/* 4. Senna — Winterblessed (Polaris Aurora & Gilded Cathedral Frost) */
body.champ-fx-winterblessed-senna:is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-head-pill {
  background: linear-gradient(95deg, #2dd4bf, #38bdf8 55%, #c084fc) !important;
  border: 1.5px solid #f59e0b !important;
  box-shadow: 0 0 14px rgba(56, 189, 248, 0.55) !important;
}
body.champ-fx-winterblessed-senna:is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-bubble-body {
  background: linear-gradient(145deg, rgba(8, 14, 28, 0.95), rgba(18, 12, 34, 0.97)) !important;
  border: 2px solid #38bdf8 !important;
  box-shadow: 0 6px 22px rgba(0, 0, 0, 0.6), inset 0 0 0 2px rgba(8, 14, 28, 0.9), inset 0 0 0 3.2px rgba(245, 158, 11, 0.65) !important;
}

/* 5. Christmas — Winter Wonderland */
body:is(.champ-fx-christmas-snow, .chat-theme-christmas):is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-head-pill {
  background: linear-gradient(95deg, #dc2626, #f59e0b) !important;
  border: 1.5px solid #fef3c7 !important;
  box-shadow: 0 3px 14px rgba(220, 38, 38, 0.5) !important;
}
body:is(.champ-fx-christmas-snow, .chat-theme-christmas):is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-bubble-body {
  background: linear-gradient(145deg, rgba(10, 30, 22, 0.96), rgba(22, 10, 18, 0.96)) !important;
  border: 2px solid #f59e0b !important;
  color: #fffbeb !important;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.55), 0 0 14px rgba(56, 189, 248, 0.3) !important;
}

/* 6. Arcade Hecarim & Final Boss Veigar (8-Bit Retro Pixel Bubbles) */
body:is(.champ-fx-arcade-hecarim, .champ-fx-final-boss):is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-head-pill {
  border-radius: 3px !important;
  border: 2px solid #090414 !important;
  box-shadow: 3px 3px 0 #090414 !important;
  font-family: ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace !important;
}
body:is(.champ-fx-arcade-hecarim, .champ-fx-final-boss):is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-bubble-body {
  border-radius: 4px !important;
  box-shadow: 4px 4px 0 #090414, 0 0 16px color-mix(in srgb, var(--ct-primary, #ff2a85) 40%, transparent) !important;
  font-family: ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace !important;
}

/* 7. Space Groove Gwen (70s Pop-Art Round Capsule + Stitch Inner Rim) */
body.champ-fx-space-groove-gwen:is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-head-pill {
  background: linear-gradient(95deg, #f472b6, #06b6d4) !important;
  border: 2px solid #facc15 !important;
  border-radius: 999px !important;
}
body.champ-fx-space-groove-gwen:is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-bubble-body {
  border-radius: 22px !important;
  border: 2.5px solid #f472b6 !important;
  outline: 1.5px dashed rgba(250, 204, 21, 0.55);
  outline-offset: -5px;
}

/* 8. Jinx Arcane / Fractured & Inkshadow (Sharp Angular Graffiti / Sumi-e Cuts) */
body:is(.champ-fx-jinx-glitch, .champ-fx-arcane-fractured, .champ-fx-inkshadow):is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-head-pill {
  border-radius: 4px !important;
  transform: skewX(-6deg);
}
body:is(.champ-fx-jinx-glitch, .champ-fx-arcane-fractured, .champ-fx-inkshadow):is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-bubble-body {
  border-radius: 6px !important;
  border-left-width: 4px !important;
}

/* 9. Arcana Duo & Arcanist Zoe (Tarot / Celestial Serif Gold Trim) */
body:is(.champ-fx-arcana-duo, .champ-fx-arcanist-zoe):is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-head-pill {
  font-family: Georgia, "Times New Roman", serif !important;
  border: 1.5px solid #facc15 !important;
}
body:is(.champ-fx-arcana-duo, .champ-fx-arcanist-zoe):is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-bubble-body {
  font-family: Georgia, "Times New Roman", serif !important;
  border: 2px solid #f59e0b !important;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.65), inset 0 0 0 2.5px rgba(14, 17, 38, 0.9), inset 0 0 0 3.5px rgba(250, 204, 21, 0.55) !important;
}

/* 10. Rain Shepherd Milio & Spirit Blossom (Soft Cozy Rounded Bubbles) */
body:is(.champ-fx-rain-shepherd-milio, .champ-fx-spirit-blossom, .champ-fx-blossom-springs):is(.style-pill-bubbles, .chat-theme-pill-bubbles) .msg-bubble-body {
  border-radius: 18px !important;
}

/* =========================================================================
   EXPLICIT CHAT-DESIGN OVERRIDES (ALWAYS VISIBLE EVEN WITH ACTIVE PACK!)
   ========================================================================= */
body.champ-pack-active.chat-theme-bubbles-glass .msg-row {
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.18), rgba(15, 23, 42, 0.56)) !important;
  backdrop-filter: blur(14px) !important;
  border: 1.5px solid rgba(255, 255, 255, 0.34) !important;
  border-left: 4px solid var(--ct-primary, #a855f7) !important;
  border-radius: 18px 18px 18px 4px !important;
  clip-path: none !important;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.28) !important;
}
body.champ-pack-active.chat-theme-bubbles-neon .msg-row {
  background: linear-gradient(135deg, rgba(10, 6, 28, 0.92), rgba(20, 10, 44, 0.95)) !important;
  border: 2px solid #00f0ff !important;
  border-radius: 16px 16px 16px 3px !important;
  clip-path: none !important;
  box-shadow: 0 0 20px rgba(0, 240, 255, 0.42), inset 0 0 14px rgba(236, 72, 153, 0.22) !important;
}
body.champ-pack-active.chat-theme-bubbles-pastel .msg-row {
  background: linear-gradient(145deg, rgba(255, 247, 237, 0.96), rgba(254, 242, 242, 0.95)) !important;
  border: 2.5px solid #fb923c !important;
  border-radius: 22px 22px 22px 6px !important;
  clip-path: none !important;
  color: #292524 !important;
  text-shadow: none !important;
  box-shadow: 0 6px 18px rgba(28, 25, 23, 0.26) !important;
}
body.champ-pack-active.chat-theme-bubbles-comic .msg-row {
  background: #111827 !important;
  border: 3px solid #facc15 !important;
  border-radius: 16px 16px 16px 2px !important;
  clip-path: none !important;
  color: #ffffff !important;
  box-shadow: 5px 5px 0 #facc15, 0 8px 18px rgba(0, 0, 0, 0.5) !important;
}
body.champ-pack-active.chat-theme-bubbles-minimal .msg-row {
  background: rgba(15, 23, 42, 0.86) !important;
  border: 1px solid rgba(148, 163, 184, 0.30) !important;
  border-radius: 20px 20px 20px 5px !important;
  clip-path: none !important;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.28) !important;
}
body.champ-pack-active.chat-theme-minimal .msg-row {
  background: rgba(8, 12, 22, 0.72) !important;
  border: none !important;
  border-left: 3px solid #d4af37 !important;
  border-radius: 0 6px 6px 0 !important;
  clip-path: none !important;
  box-shadow: none !important;
}
body.champ-pack-active.chat-theme-neon .msg-row {
  background: linear-gradient(125deg, rgba(12, 8, 28, 0.92), rgba(32, 10, 44, 0.90)) !important;
  border: 1.5px solid #ec4899 !important;
  border-left: 4px solid #00e5ff !important;
  border-radius: 10px !important;
  clip-path: none !important;
  box-shadow: 0 0 18px rgba(236, 72, 153, 0.35) !important;
}
body.champ-pack-active.chat-theme-christmas .msg-row {
  background: linear-gradient(140deg, rgba(10, 30, 22, 0.94), rgba(32, 10, 18, 0.94)) !important;
  border: 2px solid #f59e0b !important;
  border-left: 4px solid #dc2626 !important;
  border-radius: 16px 16px 16px 4px !important;
  clip-path: none !important;
  color: #fffbeb !important;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.45), 0 0 14px rgba(245, 158, 11, 0.25) !important;
}
body.champ-pack-active.chat-theme-valorant .msg-row {
  background: linear-gradient(135deg, rgba(15, 25, 35, 0.94), rgba(24, 14, 22, 0.95)) !important;
  border: 1.5px solid rgba(255, 70, 85, 0.72) !important;
  border-left: 4px solid #ff4655 !important;
  border-radius: 2px !important;
  clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 0 100%) !important;
}
body.champ-pack-active.chat-theme-tron .msg-row {
  background: rgba(2, 12, 22, 0.92) !important;
  border: 1.5px solid #00f0ff !important;
  border-radius: 2px !important;
  clip-path: none !important;
  box-shadow: 0 0 16px rgba(0, 240, 255, 0.32), inset 0 0 12px rgba(0, 240, 255, 0.12) !important;
}
</style>
<script>
(function initChampionThemeClient(){
  let ddVerPromise = null;
  const skinUrlCache = {};
  function getDdVer(){
    if (!ddVerPromise) {
      ddVerPromise = fetch('https://ddragon.leagueoflegends.com/api/versions.json')
        .then((r) => (r.ok ? r.json() : null))
        .then((arr) => (Array.isArray(arr) && arr[0] ? arr[0] : '15.22.1'))
        .catch(() => '15.22.1');
    }
    return ddVerPromise;
  }
  async function resolvePackSkinSplash(art){
    if (!art) return '';
    if (art.localAsset && /^[a-z0-9_-]+\.(jpg|jpeg|png|webp)$/i.test(String(art.localAsset))) {
      return '/api/theme-asset/' + encodeURIComponent(String(art.localAsset));
    }
    if (!art.championId) return '';
    const cid = String(art.championId).replace(/[^A-Za-z0-9]/g, '');
    if (!cid) return '';
    const q = String(art.skinQuery || '').trim().toLowerCase();
    const key = cid + ':' + q;
    if (skinUrlCache[key]) return skinUrlCache[key];
    let num = 0;
    if (q && q !== 'default') {
      try {
        const ver = await getDdVer();
        const res = await fetch('https://ddragon.leagueoflegends.com/cdn/' + ver + '/data/en_US/champion/' + cid + '.json');
        if (res.ok) {
          const j = await res.json();
          const skins = j && j.data && j.data[cid] && Array.isArray(j.data[cid].skins) ? j.data[cid].skins : [];
          const words = q.split(/\s+/).filter(Boolean);
          const hit = skins.find((s) => String(s.name || '').toLowerCase().includes(q))
            || skins.find((s) => words.every((w) => String(s.name || '').toLowerCase().includes(w)))
            || skins.find((s) => words.some((w) => w.length > 3 && String(s.name || '').toLowerCase().includes(w)));
          if (hit && Number.isFinite(Number(hit.num))) num = Number(hit.num);
        }
      } catch (e) {}
    }
    const url = 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/' + cid + '_' + num + '.jpg';
    skinUrlCache[key] = url;
    return url;
  }
  function applyChampPack(pack){
    const r = document.documentElement;
    document.body.classList.remove('champ-pack-active', 'champ-has-skin-art', 'champ-fx-jinx-glitch', 'champ-fx-kda-firestarter', 'champ-fx-kda-all-out', 'champ-fx-risen-legend', 'champ-fx-inkshadow', 'champ-fx-dark-cosmic', 'champ-fx-black-rose', 'champ-fx-ravenborn', 'champ-fx-elementalist', 'champ-fx-high-noon', 'champ-fx-arcane-prestige', 'champ-fx-prestige-cosmic', 'champ-fx-god-king', 'champ-fx-radiant-cloud', 'champ-fx-soul-fighter', 'champ-fx-blossom-springs', 'champ-fx-zaun-lab', 'champ-fx-crime-city', 'champ-fx-prestige-rose', 'champ-fx-dj-sona', 'champ-fx-arcane-fractured', 'champ-fx-eve-firestarter', 'champ-fx-ahri-firestarter', 'champ-fx-unbound-thresh', 'champ-fx-revenant-reign', 'champ-fx-final-boss', 'champ-fx-creator-viktor', 'champ-fx-withered-rose-zeri', 'champ-fx-forecast-janna', 'champ-fx-arcade-hecarim', 'champ-fx-space-groove-gwen', 'champ-fx-true-damage-ekko', 'champ-fx-bewitching-mf', 'champ-fx-arcana-duo', 'champ-fx-arcanist-zoe', 'champ-fx-rain-shepherd-milio', 'champ-fx-winterblessed-senna', 'champ-fx-heartsteel-kayn', 'champ-fx-battle-academia-ezreal', 'champ-fx-storm-dragon-leesin', 'champ-fx-pool-party-gangplank', 'champ-fx-pandemonium-kindred', 'champ-fx-coven-mel', 'champ-fx-spirit-blossom', 'champ-fx-nightbringer', 'champ-fx-project-cyber', 'champ-fx-ruined-mist', 'champ-fx-neon-pulse', 'champ-fx-hextech');
    r.style.removeProperty('--ct-skin-splash');
    if (!pack || !pack.id) return;
    document.body.classList.add('champ-pack-active');
    if (pack.effect && pack.effect !== 'none') document.body.classList.add('champ-fx-' + pack.effect);
    const c = pack.colors || {};
    if (c.primary) r.style.setProperty('--ct-primary', c.primary);
    if (c.secondary) r.style.setProperty('--ct-secondary', c.secondary);
    if (c.tertiary) r.style.setProperty('--ct-tertiary', c.tertiary);
    if (c.bgStart) r.style.setProperty('--ct-bg-start', c.bgStart);
    if (c.bgEnd) r.style.setProperty('--ct-bg-end', c.bgEnd);
    if (c.text) r.style.setProperty('--ct-text', c.text);
    if (pack.skinArt && pack.skinArt.championId) {
      resolvePackSkinSplash(pack.skinArt).then((url) => {
        if (!url) return;
        r.style.setProperty('--ct-skin-splash', 'url("' + url + '")');
        document.body.classList.add('champ-has-skin-art');
      }).catch(() => {});
    }
    const isLolGameStatsPage = Boolean(document.getElementById('gsCard'));
    let charEl = document.getElementById('omniCharArt');
    if (isLolGameStatsPage && pack.id === 'akali-kda-firestarter-ignition' && pack.characterArt && /^[a-z0-9_-]+\.(png|webp|jpg|jpeg)$/i.test(String(pack.characterArt))) {
      if (!charEl) {
        charEl = document.createElement('img');
        charEl.id = 'omniCharArt';
        charEl.alt = '';
        document.body.appendChild(charEl);
      }
      charEl.src = '/api/theme-asset/' + encodeURIComponent(String(pack.characterArt));
      charEl.classList.add('visible');
    } else if (charEl) {
      charEl.classList.remove('visible');
    }
    let wolfBadge = document.getElementById('omniKindredWolfBadge');
    const isChatOrMinimalPage = Boolean(document.getElementById('chat') || document.querySelector('.chat-wrap'));
    if (isChatOrMinimalPage && pack.effect === 'pandemonium-kindred') {
      if (!wolfBadge) {
        wolfBadge = document.createElement('img');
        wolfBadge.id = 'omniKindredWolfBadge';
        wolfBadge.alt = 'Pandemonium Wolf';
        document.body.appendChild(wolfBadge);
      }
      wolfBadge.src = '/api/theme-asset/kindred-pandemonium-wolf.png';
      wolfBadge.classList.add('visible');
    } else if (wolfBadge) {
      wolfBadge.classList.remove('visible');
    }
    syncViktorLightning(Boolean(pack && pack.effect === 'creator-viktor'));
    syncAkaliEdgeFx(Boolean(pack && pack.effect === 'kda-firestarter'));
    const sigFx = ['revenant-reign', 'dj-sona', 'kda-all-out', 'zaun-lab', 'withered-rose-zeri', 'forecast-janna', 'arcade-hecarim', 'space-groove-gwen', 'true-damage-ekko', 'bewitching-mf', 'arcana-duo', 'arcanist-zoe', 'rain-shepherd-milio', 'winterblessed-senna', 'heartsteel-kayn', 'battle-academia-ezreal', 'storm-dragon-leesin', 'pool-party-gangplank', 'pandemonium-kindred', 'coven-mel', 'inkshadow', 'eve-firestarter', 'risen-legend', 'ahri-firestarter', 'elementalist', 'arcane-fractured'];
    syncSignatureEdgeFx(pack && sigFx.indexOf(pack.effect) >= 0 ? pack.effect : '');
  }

  // 60fps Fractal Red-and-White Perimeter Lightning Engine for Creator Viktor
  let viktorRaf = 0;
  let viktorCanvas = null;
  function buildFractalBolt(x0, y0, x1, y1, disp, depth, out) {
    if (depth <= 0) { out.push([x1, y1]); return; }
    const mx = (x0 + x1) * 0.5;
    const my = (y0 + y1) * 0.5;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const off = (Math.random() - 0.5) * disp;
    const px = mx + nx * off;
    const py = my + ny * off;
    buildFractalBolt(x0, y0, px, py, disp * 0.56, depth - 1, out);
    buildFractalBolt(px, py, x1, y1, disp * 0.56, depth - 1, out);
  }
  function strokeBolt(ctx, pts, mainW, alpha) {
    if (pts.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = '#ff1e2d';
    ctx.shadowBlur = 16;
    ctx.strokeStyle = 'rgba(255, 24, 42, ' + (0.45 * alpha).toFixed(2) + ')';
    ctx.lineWidth = mainW * 4.2;
    ctx.stroke();
    ctx.shadowBlur = 8;
    ctx.strokeStyle = 'rgba(255, 58, 74, ' + (0.92 * alpha).toFixed(2) + ')';
    ctx.lineWidth = mainW * 1.9;
    ctx.stroke();
    ctx.shadowBlur = 4;
    ctx.shadowColor = '#ffffff';
    ctx.strokeStyle = 'rgba(255, 255, 255, ' + alpha.toFixed(2) + ')';
    ctx.lineWidth = mainW * 0.85;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  function samplePoly(poly, u) {
    let total = 0;
    const lens = [];
    for (let i = 0; i < poly.length - 1; i++) {
      const l = Math.hypot(poly[i + 1][0] - poly[i][0], poly[i + 1][1] - poly[i][1]);
      lens.push(l);
      total += l;
    }
    let target = (((u % 1) + 1) % 1) * total;
    for (let i = 0; i < lens.length; i++) {
      if (target <= lens[i] || i === lens.length - 1) {
        const f = lens[i] > 0 ? target / lens[i] : 0;
        return [poly[i][0] + (poly[i + 1][0] - poly[i][0]) * f, poly[i][1] + (poly[i + 1][1] - poly[i][1]) * f];
      }
      target -= lens[i];
    }
    return poly[0];
  }
  function drawArcAlongPoly(ctx, poly, uStart, uSpan, disp, mainW, alpha) {
    const steps = 4;
    const pts = [];
    let prev = samplePoly(poly, uStart);
    pts.push(prev);
    for (let s = 1; s <= steps; s++) {
      const cur = samplePoly(poly, uStart + (uSpan * s) / steps);
      buildFractalBolt(prev[0], prev[1], cur[0], cur[1], disp, 3, pts);
      prev = cur;
    }
    strokeBolt(ctx, pts, mainW, alpha);
    // Occasional forked micro-branch snapping off the frame
    if (pts.length > 6 && Math.random() < 0.65) {
      const bi = 2 + Math.floor(Math.random() * (pts.length - 4));
      const p0 = pts[bi];
      const ang = Math.random() * Math.PI * 2;
      const blen = 10 + Math.random() * 18;
      const bpts = [p0];
      buildFractalBolt(p0[0], p0[1], p0[0] + Math.cos(ang) * blen, p0[1] + Math.sin(ang) * blen, 7, 2, bpts);
      strokeBolt(ctx, bpts, mainW * 0.62, alpha * 0.85);
    }
  }
  function syncViktorLightning(active) {
    if (!active) {
      if (viktorRaf) { cancelAnimationFrame(viktorRaf); viktorRaf = 0; }
      if (viktorCanvas) { viktorCanvas.remove(); viktorCanvas = null; }
      return;
    }
    if (viktorRaf) return;
    viktorCanvas = document.createElement('canvas');
    viktorCanvas.id = 'omniViktorLightningCanvas';
    viktorCanvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9999;';
    document.body.appendChild(viktorCanvas);
    const ctx = viktorCanvas.getContext('2d');
    const cardSels = ${JSON.stringify(ALL_OVERLAY_CARDS_SEL.join(','))};
    let lastTick = 0;
    function tick(now) {
      viktorRaf = requestAnimationFrame(tick);
      if (now - lastTick < 34) return; // crisp ~30Hz electrical crackle with smooth gliding
      lastTick = now;
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (viktorCanvas.width !== w || viktorCanvas.height !== h) { viktorCanvas.width = w; viktorCanvas.height = h; }
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      const t = now * 0.00028;

      const abStage = document.getElementById('abStage');
      if (abStage) {
        const sx = w / 920;
        const sy = h / 175;
        const abPoly = [
          [148*sx,36*sy],[172*sx,22*sy],[642*sx,22*sy],[664*sx,38*sy],
          [892*sx,38*sy],[912*sx,56*sy],[912*sx,154*sy],[896*sx,170*sy],[146*sx,170*sy],[148*sx,36*sy]
        ];
        drawArcAlongPoly(ctx, abPoly, t * 1.15, 0.14, 14, 1.8, 0.96);
        drawArcAlongPoly(ctx, abPoly, t * 1.15 + 0.48, 0.13, 13, 1.6, 0.92);
        drawArcAlongPoly(ctx, abPoly, -t * 0.85 + 0.22, 0.11, 12, 1.4, 0.85);
        // Portrait Ring circular perimeter lightning
        const ringPoly = [];
        for (let i = 0; i <= 24; i++) {
          const a = (i / 24) * Math.PI * 2;
          ringPoly.push([(84 + Math.cos(a) * 71) * sx, (96 + Math.sin(a) * 71) * sy]);
        }
        drawArcAlongPoly(ctx, ringPoly, t * 1.6, 0.24, 11, 1.6, 0.95);
        drawArcAlongPoly(ctx, ringPoly, -t * 1.2 + 0.5, 0.20, 10, 1.4, 0.88);
        return;
      }

      const nodes = document.querySelectorAll(cardSels);
      for (let i = 0; i < nodes.length; i++) {
        const el = nodes[i];
        if (el.classList.contains('hidden') || (el.classList.contains('alert-card') && !el.classList.contains('visible'))) continue;
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 20 || r.height < 20) continue;
        const poly = [
          [r.left + 10, r.top], [r.right - 10, r.top], [r.right, r.top + 10],
          [r.right, r.bottom - 10], [r.right - 10, r.bottom], [r.left + 10, r.bottom],
          [r.left, r.bottom - 10], [r.left, r.top + 10], [r.left + 10, r.top]
        ];
        const phase = t + i * 0.27;
        drawArcAlongPoly(ctx, poly, phase, 0.18, 12, 1.6, 0.95);
        drawArcAlongPoly(ctx, poly, phase + 0.5, 0.16, 11, 1.45, 0.90);
        drawArcAlongPoly(ctx, poly, -phase * 0.8 + 0.25, 0.12, 10, 1.25, 0.82);
      }
    }
    viktorRaf = requestAnimationFrame(tick);
  }

  // 60fps Akali K/DA Firestarter Edge Engine (#1 Ignition Flame-Ribbon + Streak Embers + #3 Kunai Slash & Starbursts — zero-shadowBlur batched for locked 60fps)
  let akaliRaf = 0;
  let akaliCanvas = null;
  function drawAkaliStarburst(ctx, x, y, r, rot, col, alpha) {
    if (alpha < 0.04) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha * 0.55;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.0 * alpha;
    ctx.stroke();
    ctx.globalAlpha = alpha;
    for (let tier = 0; tier < 2; tier++) {
      ctx.save();
      ctx.rotate(rot + (tier === 1 ? Math.PI / 4 : 0));
      const len = tier === 0 ? r * 1.6 : r * 0.9;
      const wid = tier === 0 ? r * 0.22 : r * 0.16;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        const aMid = a + Math.PI / 4;
        if (i === 0) ctx.moveTo(Math.cos(a) * len, Math.sin(a) * len);
        else ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
        ctx.lineTo(Math.cos(aMid) * wid, Math.sin(aMid) * wid);
      }
      ctx.closePath();
      ctx.fillStyle = tier === 0 ? '#ffffff' : col;
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  function drawAkaliTrail(ctx, poly, uHead, uLen, col1, col2, width, sparksArr, now, isFlame) {
    const steps = 14;
    const pts = [];
    for (let s = 0; s <= steps; s++) pts.push(samplePoly(poly, uHead - uLen * (1 - s / steps)));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Batched Pass 1: Sleek outer bloom (1 stroke!)
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let s = 1; s <= steps; s++) ctx.lineTo(pts[s][0], pts[s][1]);
    ctx.globalAlpha = 0.24;
    ctx.strokeStyle = col1;
    ctx.lineWidth = width * 2.0;
    ctx.stroke();
    // Batched Pass 2: Crisp mid plasma ribbon (front 75%)
    const mid0 = Math.floor(steps * 0.25);
    ctx.beginPath();
    ctx.moveTo(pts[mid0][0], pts[mid0][1]);
    for (let s = mid0 + 1; s <= steps; s++) ctx.lineTo(pts[s][0], pts[s][1]);
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = col2;
    ctx.lineWidth = width * 0.82;
    ctx.stroke();
    // Batched Pass 3: White-hot spear tip (front 40%)
    const tip0 = Math.floor(steps * 0.6);
    ctx.beginPath();
    ctx.moveTo(pts[tip0][0], pts[tip0][1]);
    for (let s = tip0 + 1; s <= steps; s++) ctx.lineTo(pts[s][0], pts[s][1]);
    ctx.globalAlpha = 0.96;
    ctx.strokeStyle = '#fffbeb';
    ctx.lineWidth = Math.max(0.9, width * 0.35);
    ctx.stroke();
    // Subtle flickering flame licks (batched into 1 path!)
    if (isFlame) {
      ctx.beginPath();
      for (let s = 5; s < steps; s += 3) {
        const p0 = pts[s], p1 = pts[s + 1];
        const dx = p1[0] - p0[0], dy = p1[1] - p0[1], l = Math.hypot(dx, dy) || 1;
        const flick = Math.sin(now * 0.025 + s * 1.9) * 0.5 + 0.5;
        const tg = 3 + flick * 5.5;
        ctx.moveTo(p0[0], p0[1]);
        ctx.quadraticCurveTo(p1[0] + (-dy / l) * tg, p1[1] + (dx / l) * tg, p1[0], p1[1]);
      }
      ctx.globalAlpha = 0.6;
      ctx.strokeStyle = '#ff7a00';
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
    const head = pts[steps];
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(head[0], head[1], width * 0.48, 0, Math.PI * 2);
    ctx.fill();
    if (sparksArr && sparksArr.length < 70 && Math.random() < 0.5) {
      sparksArr.push({
        x: head[0] + (Math.random() - 0.5) * 4,
        y: head[1] + (Math.random() - 0.5) * 4,
        vx: (Math.random() - 0.5) * 2.0,
        vy: -1.0 - Math.random() * 2.2,
        life: 1,
        col: Math.random() < 0.28 ? '#00f5ff' : (Math.random() < 0.55 ? '#ff7a00' : '#ff3b5c'),
        w: 1.5 + Math.random() * 1.4
      });
    }
  }
  function syncAkaliEdgeFx(active) {
    if (!active) {
      if (akaliRaf) { cancelAnimationFrame(akaliRaf); akaliRaf = 0; }
      if (akaliCanvas) { akaliCanvas.remove(); akaliCanvas = null; }
      return;
    }
    if (akaliRaf) return;
    akaliCanvas = document.createElement('canvas');
    akaliCanvas.id = 'omniAkaliEdgeCanvas';
    akaliCanvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9998;';
    document.body.appendChild(akaliCanvas);
    const ctx = akaliCanvas.getContext('2d');
    const cardSels = ${JSON.stringify(ALL_OVERLAY_CARDS_SEL.join(','))};
    const sparks = [];
    let cachedPolys = [];
    let lastLayoutMs = 0;
    function tick(now) {
      akaliRaf = requestAnimationFrame(tick);
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (akaliCanvas.width !== w || akaliCanvas.height !== h) { akaliCanvas.width = w; akaliCanvas.height = h; lastLayoutMs = 0; }
      if (now - lastLayoutMs > 180) {
        lastLayoutMs = now;
        cachedPolys = [];
        const abStage = document.getElementById('abStage');
        if (abStage) {
          const sx = w / 920, sy = h / 175;
          cachedPolys.push([
            [148*sx,36*sy],[172*sx,22*sy],[642*sx,22*sy],[664*sx,38*sy],
            [892*sx,38*sy],[912*sx,56*sy],[912*sx,154*sy],[896*sx,170*sy],[146*sx,170*sy],[148*sx,36*sy]
          ]);
          const ring = [];
          for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2; ring.push([(84 + Math.cos(a) * 71) * sx, (96 + Math.sin(a) * 71) * sy]); }
          cachedPolys.push(ring);
        } else {
          const nodes = document.querySelectorAll(cardSels);
          for (let i = 0; i < nodes.length; i++) {
            const el = nodes[i];
            if (el.classList.contains('hidden') || (el.classList.contains('alert-card') && !el.classList.contains('visible'))) continue;
            const cs = getComputedStyle(el);
            if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) continue;
            const r = el.getBoundingClientRect();
            if (r.width < 20 || r.height < 20) continue;
            const p = [[r.left, r.top], [r.right, r.top], [r.right, r.bottom], [r.left, r.bottom], [r.left, r.top]];
            p._thin = el.classList.contains('map-cover') || el.classList.contains('cover');
            cachedPolys.push(p);
          }
        }
      }
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      const t = now * 0.00032;

      for (let i = 0; i < cachedPolys.length; i++) {
        const poly = cachedPolys[i];
        const ph = t + i * 0.31;
        drawAkaliTrail(ctx, poly, ph, 0.24, '#ff3b5c', '#ff7a00', 2.8, sparks, now, true);
        drawAkaliTrail(ctx, poly, -ph * 1.25 + 0.5, 0.17, '#00f5ff', '#ffffff', 2.1, null, now, false);
        if (poly.length === 5) {
          for (let c = 0; c < 4; c++) {
            const dist = Math.abs((((ph % 1) + 1) % 1) - c * 0.25);
            const burst = Math.max(0, 1 - dist * 14);
            if (burst > 0.05) drawAkaliStarburst(ctx, poly[c][0], poly[c][1], 14 * burst + 5, now * 0.005 + c, c % 2 === 0 ? '#00f5ff' : '#ff7a00', burst);
          }
        }
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i], px = sp.x, py = sp.y;
        sp.vx += Math.sin(now * 0.015 + i) * 0.06;
        sp.x += sp.vx; sp.y += sp.vy; sp.vy *= 0.985; sp.life -= 0.028;
        if (sp.life <= 0) { sparks.splice(i, 1); continue; }
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(sp.x + sp.vx * 2.2, sp.y + sp.vy * 2.2);
        ctx.globalAlpha = sp.life;
        ctx.strokeStyle = sp.col;
        ctx.lineWidth = sp.w * sp.life;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    akaliRaf = requestAnimationFrame(tick);
  }

  // Unified Locked-60fps Signature Edge Engine (Viego, DJ Sona, Evelynn, Kai'Sa, Ahri, Lux, Arcane Fractured Jinx)
  let sigEdgeRaf = 0;
  let sigEdgeCanvas = null;
  let sigEdgeMode = '';
  let djMusicPlaying = false;
  let djLastTrackTitle = '';
  let djStanceIdx = 0;
  let djLiveAudioLevel = 0;
  let djLiveAudioAt = 0;
  function drawBatchedRibbon(ctx, poly, uHead, uLen, col1, col2, width, waveAmp, waveFreq, now) {
    const steps = 16;
    const pts = [];
    for (let s = 0; s <= steps; s++) {
      const f = s / steps;
      const p = samplePoly(poly, uHead - uLen * (1 - f));
      if (waveAmp > 0) {
        const pNext = samplePoly(poly, uHead - uLen * (1 - f) + 0.004);
        const dx = pNext[0] - p[0], dy = pNext[1] - p[1], l = Math.hypot(dx, dy) || 1;
        const w = Math.sin(f * waveFreq + now * 0.016) * waveAmp * Math.sin(f * Math.PI);
        pts.push([p[0] + (-dy / l) * w, p[1] + (dx / l) * w]);
      } else {
        pts.push(p);
      }
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let s = 1; s <= steps; s++) ctx.lineTo(pts[s][0], pts[s][1]);
    ctx.globalAlpha = 0.24;
    ctx.strokeStyle = col1;
    ctx.lineWidth = width * 2.2;
    ctx.stroke();

    const mid0 = 4;
    ctx.beginPath();
    ctx.moveTo(pts[mid0][0], pts[mid0][1]);
    for (let s = mid0 + 1; s <= steps; s++) ctx.lineTo(pts[s][0], pts[s][1]);
    ctx.globalAlpha = 0.86;
    ctx.strokeStyle = col2;
    ctx.lineWidth = width * 0.88;
    ctx.stroke();

    const tip0 = 10;
    ctx.beginPath();
    ctx.moveTo(pts[tip0][0], pts[tip0][1]);
    for (let s = tip0 + 1; s <= steps; s++) ctx.lineTo(pts[s][0], pts[s][1]);
    ctx.globalAlpha = 0.96;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(0.9, width * 0.36);
    ctx.stroke();
    return pts[steps];
  }
  function drawDiamondGlint(ctx, x, y, r, col, alpha) {
    if (alpha < 0.05) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.45); ctx.lineTo(r * 0.32, -r * 0.32);
    ctx.lineTo(r * 1.45, 0); ctx.lineTo(r * 0.32, r * 0.32);
    ctx.lineTo(0, r * 1.45); ctx.lineTo(-r * 0.32, r * 0.32);
    ctx.lineTo(-r * 1.45, 0); ctx.lineTo(-r * 0.32, -r * 0.32);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
  }
  function syncSignatureEdgeFx(mode) {
    sigEdgeMode = mode || '';
    if (!sigEdgeMode) {
      if (sigEdgeRaf) { cancelAnimationFrame(sigEdgeRaf); sigEdgeRaf = 0; }
      if (sigEdgeCanvas) { sigEdgeCanvas.remove(); sigEdgeCanvas = null; }
      return;
    }
    if (sigEdgeRaf) return;
    sigEdgeCanvas = document.createElement('canvas');
    sigEdgeCanvas.id = 'omniSigEdgeCanvas';
    sigEdgeCanvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9997;';
    document.body.appendChild(sigEdgeCanvas);
    const ctx = sigEdgeCanvas.getContext('2d');
    const cardSels = ${JSON.stringify(ALL_OVERLAY_CARDS_SEL.join(','))};
    const motes = [];
    let cachedPolys = [];
    let lastLayout = 0;
    const viegoCols = ['#e11d48', '#a855f7', '#38bdf8', '#facc15'];
    const sonaCols = ['#00e5ff', '#ff2a6d', '#c084fc'];
    const luxCols = ['#fde047', '#38bdf8', '#e879f9', '#34d399'];

    function tick(now) {
      sigEdgeRaf = requestAnimationFrame(tick);
      const w = window.innerWidth, h = window.innerHeight;
      if (sigEdgeCanvas.width !== w || sigEdgeCanvas.height !== h) { sigEdgeCanvas.width = w; sigEdgeCanvas.height = h; lastLayout = 0; }
      if (now - lastLayout > 180) {
        lastLayout = now;
        cachedPolys = [];
        const abStage = document.getElementById('abStage');
        if (abStage) {
          const sx = w / 920, sy = h / 175;
          cachedPolys.push([[148*sx,36*sy],[172*sx,22*sy],[642*sx,22*sy],[664*sx,38*sy],[892*sx,38*sy],[912*sx,56*sy],[912*sx,154*sy],[896*sx,170*sy],[146*sx,170*sy],[148*sx,36*sy]]);
          const ring = [];
          for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2; ring.push([(84 + Math.cos(a) * 71) * sx, (96 + Math.sin(a) * 71) * sy]); }
          cachedPolys.push(ring);
        } else {
          const nodes = document.querySelectorAll(cardSels);
          for (let i = 0; i < nodes.length; i++) {
            const el = nodes[i];
            if (el.classList.contains('hidden') || (el.classList.contains('alert-card') && !el.classList.contains('visible'))) continue;
            const cs = getComputedStyle(el);
            if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) continue;
            const r = el.getBoundingClientRect();
            if (r.width < 20 || r.height < 20) continue;
            const p = [[r.left, r.top], [r.right, r.top], [r.right, r.bottom], [r.left, r.bottom], [r.left, r.top]];
            p._thin = el.classList.contains('map-cover') || el.classList.contains('cover');
            cachedPolys.push(p);
          }
        }
      }
      ctx.clearRect(0, 0, w, h);
      const m = sigEdgeMode;
      ctx.globalCompositeOperation = m === 'zaun-lab' ? 'source-over' : 'lighter';
      const t = now * 0.00024;

      for (let i = 0; i < cachedPolys.length; i++) {
        const poly = cachedPolys[i];
        const ph = t + i * 0.29;
        let head = null;
        let moteCol = '#ffffff';

        if (m === 'revenant-reign') {
          const ci = Math.floor(now / 1800) % 4;
          const colA = viegoCols[ci], colB = viegoCols[(ci + 1) % 4];
          head = drawBatchedRibbon(ctx, poly, ph, 0.24, colA, colB, 2.7, 3.2, 10, now);
          drawBatchedRibbon(ctx, poly, -ph * 0.85 + 0.5, 0.18, '#a855f7', '#38bdf8', 2.2, 4.0, 12, now);
          moteCol = Math.random() < 0.5 ? '#a855f7' : '#38bdf8';
        } else if (m === 'dj-sona') {
          const hasLive = (now - djLiveAudioAt) < 900 && djLiveAudioLevel > 0.015;
          const activeAudio = hasLive || djMusicPlaying;
          if (i === 0) {
            document.body.classList.toggle('dj-audio-idle', !activeAudio);
            const eqScale = hasLive
              ? (0.45 + djLiveAudioLevel * 0.95)
              : (djMusicPlaying ? (0.55 + Math.abs(Math.sin(now * 0.008)) * 0.65) : 0.22);
            document.body.style.setProperty('--dj-eq-scale', eqScale.toFixed(2));
          }
          const si = djStanceIdx % 3;
          const colA = sonaCols[si], colB = sonaCols[(si + 1) % 3];
          const beatAmp = hasLive
            ? (1.2 + djLiveAudioLevel * 10.5)
            : (djMusicPlaying ? (2.2 + Math.pow(Math.max(0, Math.sin(now * 0.013)), 3) * 6.0) : 0);
          const speedMul = activeAudio ? 1.15 : 0.22;
          head = drawBatchedRibbon(ctx, poly, ph * speedMul, 0.30, colA, colB, 2.6, beatAmp, 24, now);
          drawBatchedRibbon(ctx, poly, ph * speedMul + 0.5, 0.28, colB, colA, 2.2, beatAmp * 0.85, 22, now);
          moteCol = colA;
        } else if (m === 'kda-all-out') {
          const hasLive = (now - djLiveAudioAt) < 1500 && djLiveAudioLevel > 0.012;
          const activeAudio = hasLive || djMusicPlaying;
          const energy = hasLive ? djLiveAudioLevel : (djMusicPlaying ? (0.45 + 0.4 * Math.abs(Math.sin(now * 0.007))) : 0);
          if (i === 0) {
            document.body.classList.toggle('dj-audio-idle', !activeAudio);
            const eqScale = hasLive
              ? (0.48 + djLiveAudioLevel * 1.05)
              : (djMusicPlaying ? (0.55 + Math.abs(Math.sin(now * 0.008)) * 0.65) : 0.2);
            document.body.style.setProperty('--dj-eq-scale', eqScale.toFixed(2));
          }
          // Subtle holographic crystal shimmer gliding smoothly along the edges
          const speedMul = activeAudio ? 0.72 : 0.32;
          head = drawBatchedRibbon(ctx, poly, ph * speedMul, 0.24, '#67e8f9', '#ffffff', 1.8, 0, 0, now);
          drawBatchedRibbon(ctx, poly, ph * speedMul + 0.5, 0.20, '#f472b6', '#c4b5fd', 1.5, 0, 0, now);
          // Sparkling crystal diamond glints along edges & corners
          const glintCount = activeAudio ? 3 : 2;
          for (let g = 0; g < glintCount; g++) {
            const gu = (ph * speedMul * 0.85 + g / glintCount + i * 0.19) % 1;
            const gp = samplePoly(poly, gu);
            const tw = Math.pow(Math.max(0, Math.sin(now * 0.0045 + g * 2.1 + i)), 2);
            const sz = 5 + tw * (activeAudio ? (6 + energy * 7) : 4);
            const gCol = g === 0 ? '#ffffff' : (g === 1 ? '#67e8f9' : '#f472b6');
            drawDiamondGlint(ctx, gp[0], gp[1], sz, gCol, 0.35 + tw * 0.65);
          }
          if (poly.length === 5) {
            for (let c = 0; c < 4; c++) {
              const tw = Math.pow(Math.max(0, Math.sin(now * 0.0038 + c * 1.55 + i)), 3);
              if (tw > 0.15) drawDiamondGlint(ctx, poly[c][0], poly[c][1], 5 + tw * (activeAudio ? 8 : 5), c % 2 === 0 ? '#ffffff' : '#c4b5fd', tw * 0.85);
            }
          }
          // Floating small music notes spawned around the perimeter
          const noteChance = activeAudio ? (0.14 + energy * 0.24) : 0.025;
          if (motes.length < 48 && Math.random() < noteChance) {
            const np = samplePoly(poly, Math.random());
            const noteCols = ['#67e8f9', '#f472b6', '#c4b5fd', '#ffffff'];
            motes.push({
              x: np[0] + (Math.random() - 0.5) * 6,
              y: np[1] + (Math.random() - 0.5) * 6,
              vx: (Math.random() - 0.5) * 0.45,
              vy: -0.55 - Math.random() * 0.75,
              life: 1,
              col: noteCols[Math.floor(Math.random() * noteCols.length)],
              r: 2.2 + Math.random() * 1.1,
              note: true,
              doubleNote: Math.random() < 0.35,
              swayPhase: Math.random() * Math.PI * 2
            });
          }
          moteCol = Math.random() < 0.5 ? '#ffffff' : '#67e8f9';
        } else if (m === 'eve-firestarter') {
          head = drawBatchedRibbon(ctx, poly, ph * 1.05, 0.26, '#ff1e6b', '#a855f7', 2.8, 5.2, 14, now);
          drawBatchedRibbon(ctx, poly, -ph * 1.1 + 0.5, 0.22, '#a855f7', '#ff7a00', 2.3, 4.6, 13, now);
          moteCol = Math.random() < 0.35 ? '#ff7a00' : '#ff1e6b';
        } else if (m === 'risen-legend') {
          head = drawBatchedRibbon(ctx, poly, ph * 0.95, 0.25, '#f5c542', '#fff3b0', 2.9, 0, 0, now);
          drawBatchedRibbon(ctx, poly, ph * 0.95 + 0.5, 0.20, '#ff2e55', '#f5c542', 2.2, 0, 0, now);
          if (poly.length === 5) {
            for (let c = 0; c < 4; c++) {
              const b = Math.max(0, 1 - Math.abs((((ph * 0.95) % 1) + 1) % 1 - c * 0.25) * 14);
              if (b > 0.08) drawDiamondGlint(ctx, poly[c][0], poly[c][1], 9 * b + 3, '#f5c542', b);
            }
          }
          moteCol = '#f5c542';
        } else if (m === 'ahri-firestarter') {
          head = drawBatchedRibbon(ctx, poly, ph * 1.08, 0.26, '#ff2e97', '#fda4af', 2.7, 3.8, 11, now);
          drawBatchedRibbon(ctx, poly, -ph * 0.95 + 0.5, 0.20, '#ff1e56', '#ff2e97', 2.2, 3.2, 10, now);
          moteCol = Math.random() < 0.45 ? '#fda4af' : '#ff2e97';
        } else if (m === 'elementalist') {
          const li = Math.floor(now / 1500) % 4;
          const colA = luxCols[li], colB = luxCols[(li + 1) % 4];
          head = drawBatchedRibbon(ctx, poly, ph * 0.9, 0.28, colA, colB, 2.7, 2.2, 9, now);
          drawBatchedRibbon(ctx, poly, ph * 0.9 + 0.5, 0.24, luxCols[(li + 2) % 4], colA, 2.2, 2.0, 8, now);
          if (poly.length === 5) {
            const cIdx = Math.floor(now / 550 + i) % 4;
            const pulse = Math.sin(((now % 550) / 550) * Math.PI);
            drawDiamondGlint(ctx, poly[cIdx][0], poly[cIdx][1], 8 * pulse + 2, colA, pulse * 0.9);
          }
          moteCol = colB;
        } else if (m === 'arcane-fractured') {
          // Arcane Fractured Jinx (#0F0D15 / #FF1E8E / #00E5FF / #9D4EDD):
          // Minimap (.map-cover/.cover): clean 3px crosshair corners + subtle side glitch cracks (free interior!)
          // Cards/Webcam: shattered-glass cracks, Fishbones shark-teeth top-left, neon graffiti X + Monkey-tag bottom-right!
          const jit = ((Math.floor(now / 85) + i) % 2 === 0) ? 4.8 : 2.2;
          if (poly._thin && poly.length === 5) {
            // Modul 2: Minimalist crosshair corner brackets + subtle side glitch fractures
            const dirs = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
            for (let c = 0; c < 4; c++) {
              const pt = poly[c], dx = dirs[c][0], dy = dirs[c][1];
              ctx.globalAlpha = 0.92;
              ctx.strokeStyle = c % 2 === 0 ? '#ff1e8e' : '#00e5ff';
              ctx.lineWidth = 2.4;
              ctx.beginPath();
              ctx.moveTo(pt[0] + dx * 18, pt[1]); ctx.lineTo(pt[0], pt[1]); ctx.lineTo(pt[0], pt[1] + dy * 18);
              ctx.stroke();
              // Crosshair tick
              ctx.strokeStyle = '#9d4edd';
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.moveTo(pt[0] + dx * 6, pt[1] + dy * 6); ctx.lineTo(pt[0] + dx * 11, pt[1] + dy * 11);
              ctx.stroke();
            }
            drawBatchedRibbon(ctx, poly, ph * 0.9, 0.14, '#ff1e8e', '#00e5ff', 1.5, 2.2, 18, now);
          } else {
            // Shattered-glass crack ribbons in strict #FF1E8E / #00E5FF / #9D4EDD palette
            head = drawBatchedRibbon(ctx, poly, ph * 1.15, 0.22, '#ff1e8e', '#00e5ff', 2.4, jit, 24, now);
            drawBatchedRibbon(ctx, poly, -ph * 1.05 + 0.5, 0.18, '#00e5ff', '#9d4edd', 2.0, jit * 0.85, 20, now);
            if (poly.length === 5) {
              // Modul 1 — Top-Left: Stylized Fishbones Shark-Teeth Silhouette
              const tl = poly[0];
              ctx.save();
              ctx.translate(tl[0] + 6, tl[1] + 2);
              ctx.globalAlpha = 0.92;
              ctx.fillStyle = '#0f0d15';
              ctx.strokeStyle = '#00e5ff';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(0, 0);
              for (let tIdx = 0; tIdx < 4; tIdx++) {
                ctx.lineTo(tIdx * 9 + 4.5, 8);
                ctx.lineTo((tIdx + 1) * 9, 0);
              }
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.restore();

              // Modul 1 — Bottom-Right: Glowing Neon Graffiti "X" Scratch + Mini Monkey-Tag Badge
              const br = poly[2];
              ctx.save();
              ctx.translate(br[0] - 12, br[1] - 12);
              ctx.globalAlpha = 0.94;
              // Hand-drawn neon magenta X scratch
              ctx.strokeStyle = '#ff1e8e';
              ctx.lineWidth = 2.4;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(-14, -9); ctx.lineTo(2, 7);
              ctx.moveTo(2, -9); ctx.lineTo(-14, 7);
              ctx.stroke();
              // Mini Cyan Monkey-Tag icon badge beside the X
              ctx.fillStyle = '#0f0d15';
              ctx.strokeStyle = '#00e5ff';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.arc(6, -1, 7.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              // Monkey X-eyes & jagged grin
              ctx.strokeStyle = '#ff1e8e';
              ctx.lineWidth = 1.3;
              ctx.beginPath();
              ctx.moveTo(2.5, -3.5); ctx.lineTo(5, -1); ctx.moveTo(5, -3.5); ctx.lineTo(2.5, -1);
              ctx.moveTo(7.2, -3.5); ctx.lineTo(9.7, -1); ctx.moveTo(9.7, -3.5); ctx.lineTo(7.2, -1);
              ctx.stroke();
              ctx.strokeStyle = '#00e5ff';
              ctx.beginPath();
              ctx.moveTo(2.5, 2.5); ctx.lineTo(4.8, 1.2); ctx.lineTo(7.2, 2.8); ctx.lineTo(9.5, 1.5);
              ctx.stroke();
              ctx.restore();
            }
            moteCol = Math.random() < 0.42 ? '#ff1e8e' : (Math.random() < 0.55 ? '#00e5ff' : '#9d4edd');
          }
        } else if (m === 'zaun-lab') {
          // AAA 3D Borosilicate Glass Chemtech Tubes with cylindrical shading, dual glass reflections,
          // multi-layer flowing radioactive liquid, calibration rings, brass/steel corner valves & rising chemtech vapor/droplets
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          const pulse = 0.82 + 0.18 * Math.sin(now * 0.0038 + i);
          const traceTube = () => {
            ctx.beginPath();
            ctx.moveTo(poly[0][0], poly[0][1]);
            for (let k = 1; k < poly.length; k++) ctx.lineTo(poly[k][0], poly[k][1]);
          };
          // 1. Layered radioactive ambient bloom (zero shadowBlur)
          traceTube();
          ctx.globalAlpha = 0.11 * pulse;
          ctx.strokeStyle = '#76ff03';
          ctx.lineWidth = 17;
          ctx.stroke();
          traceTube();
          ctx.globalAlpha = 0.22 * pulse;
          ctx.strokeStyle = '#22c55e';
          ctx.lineWidth = 12.5;
          ctx.stroke();
          // 2. Dark steel/glass outer rim casing
          traceTube();
          ctx.globalAlpha = 0.96;
          ctx.strokeStyle = '#05110e';
          ctx.lineWidth = 10.6;
          ctx.stroke();
          // 3. Borosilicate glass wall tint
          traceTube();
          ctx.globalAlpha = 0.95;
          ctx.strokeStyle = '#0c2d25';
          ctx.lineWidth = 8.4;
          ctx.stroke();
          // 4. Deep liquid channel base
          traceTube();
          ctx.globalAlpha = 0.88;
          ctx.strokeStyle = '#15803d';
          ctx.lineWidth = 6.2;
          ctx.stroke();
          // 5. Viscous flowing glowing mutagen surges (4 interleaved streams)
          ctx.save();
          traceTube();
          ctx.setLineDash([48, 20, 22, 24]);
          ctx.lineDashOffset = -(now * 0.052 + i * 41);
          ctx.globalAlpha = 0.92;
          ctx.strokeStyle = '#4ade80';
          ctx.lineWidth = 5.4;
          ctx.stroke();

          traceTube();
          ctx.setLineDash([30, 26, 14, 34]);
          ctx.lineDashOffset = -(now * 0.072 + i * 57);
          ctx.globalAlpha = 0.95;
          ctx.strokeStyle = '#76ff03';
          ctx.lineWidth = 3.8;
          ctx.stroke();

          traceTube();
          ctx.setLineDash([18, 42, 10, 38]);
          ctx.lineDashOffset = -(now * 0.095 + i * 29);
          ctx.globalAlpha = 0.88;
          ctx.strokeStyle = '#ecfccb';
          ctx.lineWidth = 1.9;
          ctx.stroke();

          traceTube();
          ctx.setLineDash([16, 74, 10, 56]);
          ctx.lineDashOffset = -(now * 0.064 + i * 19 + 30);
          ctx.globalAlpha = 0.82;
          ctx.strokeStyle = '#00e5ff';
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.restore();

          // 6. Drifting glowing micro-bubbles inside the liquid
          const bubbleCount = poly.length === 5 ? 18 : 22;
          for (let b = 0; b < bubbleCount; b++) {
            const spd = 0.000075 + (b % 4) * 0.000018;
            const bu = (now * spd + b / bubbleCount + i * 0.13) % 1;
            const bp = samplePoly(poly, bu);
            const br = 1.1 + (b % 3) * 0.65;
            ctx.globalAlpha = 0.28;
            ctx.fillStyle = b % 4 === 0 ? '#00e5ff' : '#76ff03';
            ctx.beginPath();
            ctx.arc(bp[0], bp[1], br * 1.9, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 0.92;
            ctx.fillStyle = b % 4 === 0 ? '#67e8f9' : '#d9f99d';
            ctx.beginPath();
            ctx.arc(bp[0], bp[1], br, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 0.98;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(bp[0] - br * 0.32, bp[1] - br * 0.32, br * 0.4, 0, Math.PI * 2);
            ctx.fill();
          }

          // 7. Dual curved-glass cylindrical specular highlights (top bright + bottom caustic)
          ctx.save();
          ctx.translate(-1.8, -1.8);
          traceTube();
          ctx.globalAlpha = 0.56;
          ctx.strokeStyle = '#f0fff8';
          ctx.lineWidth = 1.45;
          ctx.stroke();
          ctx.restore();
          ctx.save();
          ctx.translate(1.7, 1.7);
          traceTube();
          ctx.globalAlpha = 0.24;
          ctx.strokeStyle = '#a7f3d0';
          ctx.lineWidth = 1.1;
          ctx.stroke();
          ctx.restore();

          // 8. Metallic glass calibration / reinforcement collar bands along the tube
          const bandCount = poly.length === 5 ? 8 : 10;
          for (let cb = 0; cb < bandCount; cb++) {
            const cu = (cb + 0.5) / bandCount;
            const cp = samplePoly(poly, cu);
            const cp2 = samplePoly(poly, (cu + 0.003) % 1);
            const dx = cp2[0] - cp[0], dy = cp2[1] - cp[1];
            const len = Math.hypot(dx, dy) || 1;
            const nx = -dy / len, ny = dx / len;
            ctx.globalAlpha = 0.85;
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(cp[0] - nx * 4.8, cp[1] - ny * 4.8);
            ctx.lineTo(cp[0] + nx * 4.8, cp[1] + ny * 4.8);
            ctx.stroke();
            ctx.globalAlpha = 0.72;
            ctx.strokeStyle = '#cbd5e1';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.moveTo(cp[0] - nx * 4.2, cp[1] - ny * 4.2);
            ctx.lineTo(cp[0] + nx * 4.2, cp[1] + ny * 4.2);
            ctx.stroke();
          }

          // 9. Machined Zaun Brass & Gunmetal Corner Valves + Pressure Indicators
          const jointPts = poly.length === 5 ? [0, 1, 2, 3] : [0, 1, 2, 3, 4, 5, 6, 7, 8];
          for (let j = 0; j < jointPts.length; j++) {
            const pt = poly[jointPts[j]];
            if (!pt) continue;
            // Outer dark collar shadow
            ctx.globalAlpha = 0.92;
            ctx.fillStyle = '#090f14';
            ctx.beginPath();
            ctx.arc(pt[0], pt[1], 8.2, 0, Math.PI * 2);
            ctx.fill();
            // Gunmetal housing + brass rim
            ctx.fillStyle = '#1e293b';
            ctx.strokeStyle = '#eab308';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(pt[0], pt[1], 6.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            // Glowing live chemical pressure core
            ctx.fillStyle = j % 3 === 0 ? '#00e5ff' : '#76ff03';
            ctx.beginPath();
            ctx.arc(pt[0], pt[1], 2.7 * pulse, 0, Math.PI * 2);
            ctx.fill();
            // Specular rivet dot
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(pt[0] - 1.2, pt[1] - 1.2, 1.0, 0, Math.PI * 2);
            ctx.fill();
          }

          // 10. High-Quality Chemtech Particle Effects: rising toxic vapor wisps & glowing mutagen droplets/sparks
          if (motes.length < 68) {
            if (Math.random() < 0.24) {
              const vp = samplePoly(poly, Math.random());
              motes.push({
                x: vp[0] + (Math.random() - 0.5) * 6,
                y: vp[1] + (Math.random() - 0.5) * 6,
                vx: (Math.random() - 0.5) * 0.4,
                vy: -0.35 - Math.random() * 0.55,
                life: 1,
                col: Math.random() < 0.25 ? '#00e5ff' : '#76ff03',
                r: 4.5 + Math.random() * 5.5,
                vapor: true,
                swayPhase: Math.random() * Math.PI * 2
              });
            }
            if (Math.random() < 0.34) {
              const jp = poly[jointPts[Math.floor(Math.random() * jointPts.length)]] || samplePoly(poly, Math.random());
              motes.push({
                x: jp[0] + (Math.random() - 0.5) * 8,
                y: jp[1] + (Math.random() - 0.5) * 8,
                vx: (Math.random() - 0.5) * 0.9,
                vy: -0.7 - Math.random() * 1.1,
                life: 1,
                col: Math.random() < 0.28 ? '#00e5ff' : (Math.random() < 0.5 ? '#76ff03' : '#d9f99d'),
                r: 1.4 + Math.random() * 1.6,
                droplet: true,
                swayPhase: Math.random() * Math.PI * 2
              });
            }
          }
        } else if (m === 'withered-rose-zeri') {
          // High-Quality Electric Cobalt-Blue Fractal Lightning Arcs + Forked Branches + Withered Blue Rose Petals
          const drawBlueBolt = (uStart, uSpan, disp, lwScale) => {
            const segs = 10;
            const pts = [];
            for (let s = 0; s <= segs; s++) {
              const p0 = samplePoly(poly, uStart + (uSpan * s) / segs);
              if (s > 0 && s < segs) {
                const pPrev = samplePoly(poly, uStart + (uSpan * (s - 1)) / segs);
                const dx = p0[0] - pPrev[0], dy = p0[1] - pPrev[1];
                const l = Math.hypot(dx, dy) || 1;
                const nx = -dy / l, ny = dx / l;
                const j = (Math.random() - 0.5) * disp * Math.sin((s / segs) * Math.PI);
                pts.push([p0[0] + nx * j, p0[1] + ny * j]);
              } else {
                pts.push(p0);
              }
            }
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            const trace = () => {
              ctx.beginPath();
              ctx.moveTo(pts[0][0], pts[0][1]);
              for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
            };
            trace(); ctx.globalAlpha = 0.22; ctx.strokeStyle = '#1d4ed8'; ctx.lineWidth = 9.5 * lwScale; ctx.stroke();
            trace(); ctx.globalAlpha = 0.65; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4.2 * lwScale; ctx.stroke();
            trace(); ctx.globalAlpha = 0.96; ctx.strokeStyle = '#f0f9ff'; ctx.lineWidth = 1.45 * lwScale; ctx.stroke();
            // Forked electric micro-branch snapping outward
            if (Math.random() < 0.55) {
              const bi = 2 + Math.floor(Math.random() * (pts.length - 4));
              const bp = pts[bi];
              const ang = Math.random() * Math.PI * 2;
              const blen = 12 + Math.random() * 18;
              const mx = bp[0] + Math.cos(ang) * blen * 0.55 + (Math.random() - 0.5) * 6;
              const my = bp[1] + Math.sin(ang) * blen * 0.55 + (Math.random() - 0.5) * 6;
              const ex = bp[0] + Math.cos(ang) * blen;
              const ey = bp[1] + Math.sin(ang) * blen;
              ctx.beginPath(); ctx.moveTo(bp[0], bp[1]); ctx.lineTo(mx, my); ctx.lineTo(ex, ey);
              ctx.globalAlpha = 0.45; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.6 * lwScale; ctx.stroke();
              ctx.globalAlpha = 0.92; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.0 * lwScale; ctx.stroke();
            }
            return pts[pts.length - 1];
          };
          const zPh = ph * 1.35;
          head = drawBlueBolt(zPh, 0.22, 13, 1.0);
          drawBlueBolt(-zPh * 0.9 + 0.5, 0.19, 11, 0.85);
          drawBlueBolt(zPh + 0.33, 0.14, 9, 0.72);
          // Electric surge flash at corners
          if (poly.length === 5) {
            const ci = Math.floor(now / 260 + i) % 4;
            const fl = 0.55 + 0.45 * Math.sin(now * 0.025 + ci);
            drawDiamondGlint(ctx, poly[ci][0], poly[ci][1], 9 + fl * 6, '#38bdf8', fl * 0.9);
            drawDiamondGlint(ctx, poly[ci][0], poly[ci][1], 5 + fl * 3, '#ffffff', fl);
          }
          // Spawn electric sparks & drifting withered blue rose petals
          if (motes.length < 64) {
            if (head && Math.random() < 0.42) {
              motes.push({
                x: head[0] + (Math.random() - 0.5) * 6,
                y: head[1] + (Math.random() - 0.5) * 6,
                vx: (Math.random() - 0.5) * 2.2,
                vy: -0.9 - Math.random() * 1.8,
                life: 1,
                col: Math.random() < 0.45 ? '#ffffff' : '#38bdf8',
                r: 1.5 + Math.random() * 1.4,
                shard: true
              });
            }
            if (Math.random() < 0.14) {
              const pp = samplePoly(poly, Math.random());
              motes.push({
                x: pp[0],
                y: pp[1],
                vx: (Math.random() - 0.5) * 0.65,
                vy: -0.45 - Math.random() * 0.65,
                life: 1,
                col: Math.random() < 0.5 ? '#2563eb' : '#60a5fa',
                r: 3.2 + Math.random() * 1.8,
                petal: true,
                rot: Math.random() * Math.PI * 2,
                swayPhase: Math.random() * Math.PI * 2
              });
            }
          }
        } else if (m === 'forecast-janna') {
          // High-Quality Rain & Storm FX: swirling gale wind ribbons, slanted high-speed raindrops,
          // bouncing top-border raindrop splashes, storm-mist wisps & occasional amber/cyan sky-lightning flickers
          head = drawBatchedRibbon(ctx, poly, ph * 1.18, 0.30, '#38bdf8', '#e0f2fe', 2.4, 3.8, 12, now);
          drawBatchedRibbon(ctx, poly, ph * 1.18 + 0.5, 0.24, '#7dd3fc', '#ffffff', 1.8, 4.4, 14, now);
          drawBatchedRibbon(ctx, poly, -ph * 0.85 + 0.25, 0.16, '#fbbf24', '#fef3c7', 1.5, 2.2, 9, now);

          // Occasional crisp storm lightning snap along top edge
          const stormCycle = (now + i * 730) % 2100;
          if (stormCycle < 110) {
            const lx0 = poly[0][0] + (poly[1][0] - poly[0][0]) * (0.15 + ((Math.floor(now / 2100) * 0.37) % 0.55));
            const ly0 = poly[0][1];
            const lPts = [[lx0, ly0]];
            let cx = lx0, cy = ly0;
            for (let s = 1; s <= 5; s++) {
              cx += 14 + (Math.random() - 0.35) * 14;
              cy += (Math.random() - 0.5) * 10;
              lPts.push([cx, cy]);
            }
            ctx.beginPath();
            ctx.moveTo(lPts[0][0], lPts[0][1]);
            for (let k = 1; k < lPts.length; k++) ctx.lineTo(lPts[k][0], lPts[k][1]);
            ctx.globalAlpha = 0.45; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 4.5; ctx.stroke();
            ctx.globalAlpha = 0.95; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke();
          }

          // Spawn slanted rain streaks & bouncing top-border splash ripples
          if (motes.length < 85) {
            // Slanted rain falling across/around the card
            if (Math.random() < 0.72) {
              const rx0 = poly[0][0] - 24;
              const rw = (poly.length === 5 ? (poly[1][0] - poly[0][0]) : 760) + 48;
              const ryTop = poly[0][1] - 26;
              const rH = poly.length === 5 ? (poly[2][1] - poly[0][1]) : 160;
              motes.push({
                x: rx0 + Math.random() * rw,
                y: ryTop + Math.random() * (rH * 0.45),
                vx: -2.4 - Math.random() * 1.4,
                vy: 6.2 + Math.random() * 3.4,
                len: 9 + Math.random() * 10,
                life: 1,
                col: Math.random() < 0.35 ? '#ffffff' : '#bae6fd',
                r: 1.0 + Math.random() * 0.6,
                rain: true
              });
            }
            // Tiny water splash bouncing off the top border of the overlay
            if (Math.random() < 0.34) {
              const sx = poly[0][0] + Math.random() * Math.max(40, (poly[1][0] - poly[0][0]));
              const sy = poly[0][1];
              motes.push({
                x: sx,
                y: sy,
                vx: (Math.random() - 0.5) * 1.8,
                vy: -1.6 - Math.random() * 1.4,
                life: 1,
                col: '#e0f2fe',
                r: 1.6 + Math.random() * 1.2,
                splash: true
              });
            }
            // Swirling storm-mist wisp curling from corners
            if (Math.random() < 0.14) {
              const mp = samplePoly(poly, Math.random());
              motes.push({
                x: mp[0],
                y: mp[1],
                vx: -0.9 - Math.random() * 0.7,
                vy: -0.25 - Math.random() * 0.35,
                life: 1,
                col: '#7dd3fc',
                r: 5 + Math.random() * 5.5,
                vapor: true,
                swayPhase: Math.random() * Math.PI * 2
              });
            }
          }
        } else if (m === 'arcade-hecarim') {
          // Retro 8-Bit / 16-Bit Synthwave Pixel-Rainbow Perimeter FX
          // Distraction-free THIN rim on minimap (.map-cover / .cover), full vibrant pixel-rainbow + hearts on all other overlays!
          const rainbow = ['#ff2a85', '#fbbf24', '#22ff66', '#00f0ff', '#a855f7'];
          if (poly._thin) {
            drawBatchedRibbon(ctx, poly, ph * 0.65, 0.18, '#00f0ff', '#ff2a85', 1.15, 0, 0, now);
          } else {
            const ci = Math.floor(now / 650 + i) % rainbow.length;
            const colA = rainbow[ci];
            const colB = rainbow[(ci + 2) % rainbow.length];
            head = drawBatchedRibbon(ctx, poly, ph * 1.1, 0.28, colA, colB, 2.5, 0, 0, now);
            drawBatchedRibbon(ctx, poly, -ph * 0.95 + 0.5, 0.22, '#00f0ff', '#ff2a85', 2.0, 0, 0, now);
            // 8-Bit corner pixel blocks flashing in synthwave palette
            if (poly.length === 5) {
              for (let c = 0; c < 4; c++) {
                const pt = poly[c];
                const bCol = rainbow[(ci + c) % rainbow.length];
                ctx.globalAlpha = 0.92;
                ctx.fillStyle = bCol;
                ctx.fillRect(pt[0] - 4, pt[1] - 4, 8, 8);
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(pt[0] - 1.5, pt[1] - 1.5, 3, 3);
              }
            }
            // Spawn floating 8-bit pixel hearts & neon square voxels
            if (motes.length < 60) {
              if (Math.random() < 0.16) {
                const hp = samplePoly(poly, Math.random());
                motes.push({
                  x: hp[0],
                  y: hp[1],
                  vx: (Math.random() - 0.5) * 0.55,
                  vy: -0.65 - Math.random() * 0.85,
                  life: 1,
                  col: Math.random() < 0.65 ? '#ff2a85' : '#00f0ff',
                  r: 1.8,
                  pixelHeart: true,
                  swayPhase: Math.random() * Math.PI * 2
                });
              }
              if (head && Math.random() < 0.34) {
                motes.push({
                  x: head[0] + (Math.random() - 0.5) * 6,
                  y: head[1] + (Math.random() - 0.5) * 6,
                  vx: (Math.random() - 0.5) * 1.4,
                  vy: -0.7 - Math.random() * 1.2,
                  life: 1,
                  col: rainbow[Math.floor(Math.random() * rainbow.length)],
                  r: 3 + Math.random() * 2.5,
                  voxel: true
                });
              }
            }
          }
        } else if (m === 'space-groove-gwen') {
          // 70s Retro-Sci-Fi Space Groove Gwen:
          // Minimap (.map-cover / .cover): ONLY slim needle-tip corner ornaments (edges stay 100% unobstructed for pings/vision!)
          // All other overlays: fine animated stitching lines, symmetrical scissor-handle top corners, disco stars & floating lava-lamp blobs!
          if (poly._thin && poly.length === 5) {
            const dirs = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
            for (let c = 0; c < 4; c++) {
              const pt = poly[c];
              const dx = dirs[c][0], dy = dirs[c][1];
              // Sharp needle-tip bracket along corner
              ctx.globalAlpha = 0.92;
              ctx.strokeStyle = c % 2 === 0 ? '#06b6d4' : '#f472b6';
              ctx.lineWidth = 2.0;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(pt[0] + dx * 20, pt[1]);
              ctx.lineTo(pt[0], pt[1]);
              ctx.lineTo(pt[0], pt[1] + dy * 20);
              ctx.stroke();
              // Needle point tip + tiny golden needle eye
              ctx.fillStyle = '#facc15';
              ctx.beginPath();
              ctx.arc(pt[0], pt[1], 2.4, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#ffffff';
              ctx.beginPath();
              ctx.arc(pt[0] + dx * 18, pt[1], 1.3, 0, Math.PI * 2);
              ctx.arc(pt[0], pt[1] + dy * 18, 1.3, 0, Math.PI * 2);
              ctx.fill();
            }
          } else {
            // 1. Fine animated sewing stitch lines gliding along the capsule border
            const tracePoly = () => {
              ctx.beginPath();
              ctx.moveTo(poly[0][0], poly[0][1]);
              for (let k = 1; k < poly.length; k++) ctx.lineTo(poly[k][0], poly[k][1]);
            };
            ctx.save();
            tracePoly();
            ctx.setLineDash([7, 6]);
            ctx.lineDashOffset = -(now * 0.022 + i * 19);
            ctx.globalAlpha = 0.82;
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 1.6;
            ctx.lineCap = 'round';
            ctx.stroke();
            ctx.restore();

            // 2. Smooth bubblegum-pink & electric-cyan groove ribbon shimmer
            head = drawBatchedRibbon(ctx, poly, ph * 0.85, 0.24, '#f472b6', '#06b6d4', 2.2, 0, 0, now);
            drawBatchedRibbon(ctx, poly, ph * 0.85 + 0.5, 0.20, '#06b6d4', '#facc15', 1.8, 0, 0, now);

            // 3. Symmetrical Scissor-Handle Ornaments in BOTH top corners (top-left & top-right)
            if (poly.length === 5) {
              const drawScissorHandle = (x, y, side) => {
                ctx.save();
                ctx.translate(x, y);
                ctx.scale(side, 1);
                // Outer pink finger loop
                ctx.globalAlpha = 0.94;
                ctx.strokeStyle = '#f472b6';
                ctx.lineWidth = 2.6;
                ctx.beginPath();
                ctx.ellipse(-6, -6, 7.5, 5.2, -0.55, 0, Math.PI * 2);
                ctx.stroke();
                // Inner cyan finger loop
                ctx.strokeStyle = '#06b6d4';
                ctx.lineWidth = 2.3;
                ctx.beginPath();
                ctx.ellipse(5, -7, 6.2, 4.4, 0.45, 0, Math.PI * 2);
                ctx.stroke();
                // Sunny-yellow pivot rivet & glossy highlight
                ctx.fillStyle = '#facc15';
                ctx.beginPath();
                ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(-1, -1, 1.1, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
              };
              drawScissorHandle(poly[0][0], poly[0][1], 1);
              drawScissorHandle(poly[1][0], poly[1][1], -1);
            }

            // 4. Sparkling 4-point Retro Disco Stars along edges
            for (let g = 0; g < 3; g++) {
              const gp = samplePoly(poly, (ph * 0.7 + g / 3 + i * 0.23) % 1);
              const tw = Math.pow(Math.max(0, Math.sin(now * 0.005 + g * 2.1 + i)), 2);
              const sCol = g === 0 ? '#facc15' : (g === 1 ? '#06b6d4' : '#f472b6');
              drawDiamondGlint(ctx, gp[0], gp[1], 5 + tw * 7, sCol, 0.4 + tw * 0.6);
            }

            // 5. Floating glossy Lava-Lamp Blobs (pink, cyan, sunny yellow)
            if (motes.length < 52 && Math.random() < 0.16) {
              const lp = samplePoly(poly, Math.random());
              const lCols = ['#f472b6', '#06b6d4', '#facc15'];
              motes.push({
                x: lp[0] + (Math.random() - 0.5) * 6,
                y: lp[1] + (Math.random() - 0.5) * 6,
                vx: (Math.random() - 0.5) * 0.45,
                vy: -0.45 - Math.random() * 0.65,
                life: 1,
                col: lCols[Math.floor(Math.random() * lCols.length)],
                r: 3.4 + Math.random() * 3.6,
                lavaBlob: true,
                swayPhase: Math.random() * Math.PI * 2
              });
            }
          }
        } else if (m === 'true-damage-ekko') {
          // True Damage Ekko (#0D0E12 / #39FF14 / #00E5FF / #A855F7 / #FACC15):
          // Minimap: ultra-clean 3px 45-deg corners + 12/3/6/9 o'clock neon-green ticks (free interior!)
          // Cards/Webcam: live music-coupled bottom Audio-EQ bars + top-right Z-Drive clock emblem with chromatic aberration!
          const hasLive = (now - djLiveAudioAt) < 1500 && djLiveAudioLevel > 0.012;
          const activeAudio = hasLive || djMusicPlaying;
          const energy = hasLive ? djLiveAudioLevel : (djMusicPlaying ? (0.48 + 0.42 * Math.abs(Math.sin(now * 0.008))) : 0);
          if (poly._thin && poly.length === 5) {
            // Modul 2: 12, 3, 6, 9 o'clock neon-green ticks on the 4 side midpoints + 45-deg corner accents
            const cx = (poly[0][0] + poly[1][0]) * 0.5;
            const cy = (poly[0][1] + poly[2][1]) * 0.5;
            ctx.globalAlpha = 0.94;
            ctx.strokeStyle = '#39ff14';
            ctx.lineWidth = 2.4;
            ctx.lineCap = 'round';
            ctx.beginPath();
            // 12 o'clock, 6 o'clock, 3 o'clock, 9 o'clock
            ctx.moveTo(cx, poly[0][1] - 4); ctx.lineTo(cx, poly[0][1] + 5);
            ctx.moveTo(cx, poly[2][1] - 5); ctx.lineTo(cx, poly[2][1] + 4);
            ctx.moveTo(poly[1][0] - 5, cy); ctx.lineTo(poly[1][0] + 4, cy);
            ctx.moveTo(poly[0][0] - 4, cy); ctx.lineTo(poly[0][0] + 5, cy);
            ctx.stroke();
            const dirs = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
            for (let c = 0; c < 4; c++) {
              const pt = poly[c], dx = dirs[c][0], dy = dirs[c][1];
              ctx.strokeStyle = c % 2 === 0 ? '#00e5ff' : '#39ff14';
              ctx.lineWidth = 2.0;
              ctx.beginPath();
              ctx.moveTo(pt[0] + dx * 14, pt[1]); ctx.lineTo(pt[0], pt[1]); ctx.lineTo(pt[0], pt[1] + dy * 14);
              ctx.stroke();
            }
          } else {
            // Subtle Z-Drive neon-green & cyan perimeter shimmer
            head = drawBatchedRibbon(ctx, poly, ph * (activeAudio ? 1.1 : 0.45), 0.24, '#39ff14', '#00e5ff', 2.0, 0, 0, now);
            drawBatchedRibbon(ctx, poly, -ph * (activeAudio ? 0.95 : 0.38) + 0.5, 0.18, '#a855f7', '#00e5ff', 1.6, 0, 0, now);

            if (poly.length === 5) {
              // Modul 1 — Bottom Edge: Live Music-Coupled Audio-Equalizer Bars (#39FF14 & #00E5FF)
              const bx0 = poly[3][0] + 18;
              const bw = Math.max(40, (poly[2][0] - poly[3][0]) - 36);
              const by = poly[3][1] - 2;
              const bars = 16;
              const gap = 3;
              const barW = Math.max(2.5, (bw - gap * (bars - 1)) / bars);
              for (let b = 0; b < bars; b++) {
                const wave = Math.abs(Math.sin(now * 0.011 + b * 0.62) * Math.cos(now * 0.0055 - b * 0.31));
                const bh = activeAudio ? (4 + (0.28 + energy * 0.95) * wave * 16) : 2.5;
                ctx.globalAlpha = activeAudio ? 0.9 : 0.32;
                ctx.fillStyle = b % 3 === 0 ? '#00e5ff' : (b % 7 === 0 ? '#facc15' : '#39ff14');
                ctx.fillRect(bx0 + b * (barW + gap), by - bh, barW, bh);
              }

              // Modul 1 — Top-Right Corner: Stylized Z-Drive Clock-Hand Emblem with Chromatic Aberration (#A855F7 / #00E5FF)
              const tr = poly[1];
              const zx = tr[0] - 12, zy = tr[1] + 12;
              // Chromatic aberration ghost rings
              ctx.globalAlpha = 0.55;
              ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 1.6;
              ctx.beginPath(); ctx.arc(zx - 1.8, zy, 9.5, 0, Math.PI * 2); ctx.stroke();
              ctx.strokeStyle = '#00e5ff';
              ctx.beginPath(); ctx.arc(zx + 1.8, zy, 9.5, 0, Math.PI * 2); ctx.stroke();
              // Main carbon dial + neon-green rim
              ctx.globalAlpha = 0.95;
              ctx.fillStyle = '#0d0e12';
              ctx.strokeStyle = '#39ff14';
              ctx.lineWidth = 1.8;
              ctx.beginPath(); ctx.arc(zx, zy, 9.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
              // Rotating Z-Drive clock hands (occasionally rewinding!)
              const rewindDir = ((Math.floor(now / 2600) % 4) === 0) ? -3.2 : 1.0;
              const aMin = now * 0.0022 * rewindDir;
              const aHr = now * 0.0007 * rewindDir;
              ctx.strokeStyle = '#39ff14'; ctx.lineWidth = 1.7; ctx.lineCap = 'round';
              ctx.beginPath(); ctx.moveTo(zx, zy); ctx.lineTo(zx + Math.cos(aMin) * 6.8, zy + Math.sin(aMin) * 6.8); ctx.stroke();
              ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.7;
              ctx.beginPath(); ctx.moveTo(zx, zy); ctx.lineTo(zx + Math.cos(aHr) * 4.5, zy + Math.sin(aHr) * 4.5); ctx.stroke();
              ctx.fillStyle = '#facc15';
              ctx.beginPath(); ctx.arc(zx, zy, 1.8, 0, Math.PI * 2); ctx.fill();
            }
          }
        } else if (m === 'bewitching-mf') {
          // Bewitching Miss Fortune (Standard Edition: #120B1E / #FF6B00 / #2DD4BF / #7E22CE / #FBBF24):
          // No corner triangles! Ornate Baroque Candle-Pistols (flintlock + dripping wax candle + flickering spectral flame) + high-quality animated flapping little bats!
          const drawCandlePistol = (x, y, flipX, sc) => {
            ctx.save();
            ctx.translate(x, y);
            ctx.scale(flipX * sc, sc);
            ctx.globalAlpha = 0.96;
            // Curved gothic flintlock grip & gold pommel
            ctx.fillStyle = '#1e162e'; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(-14, 10); ctx.quadraticCurveTo(-12, 2, -6, 1); ctx.lineTo(-1, 3);
            ctx.quadraticCurveTo(-6, 6, -8, 12); ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(-11.5, 11.2, 2.1, 0, Math.PI * 2); ctx.fill();
            // Trigger guard
            ctx.strokeStyle = '#ff6b00'; ctx.lineWidth = 1.1;
            ctx.beginPath(); ctx.arc(-2, 4.5, 2.8, 0, Math.PI); ctx.stroke();
            // Wrought-iron baroque barrel + flared muzzle bell
            ctx.fillStyle = '#272235'; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(-7, -2.2); ctx.lineTo(14, -2.5); ctx.lineTo(18, -4.5); ctx.lineTo(18, 3.8); ctx.lineTo(14, 1.8); ctx.lineTo(-7, 2.2); ctx.closePath();
            ctx.fill(); ctx.stroke();
            // Gold filigree barrel rings
            ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.3;
            ctx.beginPath(); ctx.moveTo(-2, -2.4); ctx.lineTo(-2, 2.2); ctx.moveTo(8, -2.6); ctx.lineTo(8, 2.0); ctx.stroke();
            // Ivory wax candle perched on barrel with wax drips
            ctx.fillStyle = '#fef3c7'; ctx.strokeStyle = '#272235'; ctx.lineWidth = 0.9;
            ctx.fillRect(0.5, -9.2, 5.2, 7.0); ctx.strokeRect(0.5, -9.2, 5.2, 7.0);
            ctx.fillStyle = '#e2e8f0'; ctx.fillRect(1.5, -8.5, 1.4, 3.2);
            // Live flickering multi-layered spectral/pumpkin candle flame
            const flk = Math.sin(now * 0.018 + x * 0.1) * 1.1;
            const flH = 8.2 + Math.cos(now * 0.025 + y * 0.1) * 1.4;
            ctx.globalAlpha = 0.32; ctx.fillStyle = '#ff6b00';
            ctx.beginPath(); ctx.arc(3.1 + flk * 0.4, -12.5, 6.2, 0, Math.PI * 2); ctx.fill();
            ctx.globalAlpha = 0.96; ctx.fillStyle = '#ff6b00';
            ctx.beginPath(); ctx.moveTo(3.1, -9.2); ctx.quadraticCurveTo(6.6, -12.2, 3.1 + flk, -9.2 - flH); ctx.quadraticCurveTo(-0.4, -12.2, 3.1, -9.2); ctx.fill();
            ctx.fillStyle = '#fbbf24';
            ctx.beginPath(); ctx.moveTo(3.1, -9.5); ctx.quadraticCurveTo(5.1, -11.5, 3.1 + flk * 0.6, -9.5 - flH * 0.68); ctx.quadraticCurveTo(1.1, -11.5, 3.1, -9.5); ctx.fill();
            ctx.fillStyle = '#2dd4bf';
            ctx.beginPath(); ctx.arc(3.1 + flk * 0.25, -10.5, 1.3, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          };
          if (poly._thin && poly.length === 5) {
            const dirs = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
            for (let c = 0; c < 4; c++) {
              const pt = poly[c], dx = dirs[c][0], dy = dirs[c][1];
              ctx.globalAlpha = 0.92;
              ctx.strokeStyle = '#ff6b00';
              ctx.lineWidth = 2.0;
              ctx.beginPath();
              ctx.moveTo(pt[0] + dx * 15, pt[1]); ctx.lineTo(pt[0], pt[1]); ctx.lineTo(pt[0], pt[1] + dy * 15);
              ctx.stroke();
              ctx.fillStyle = '#2dd4bf';
              ctx.beginPath(); ctx.arc(pt[0], pt[1], 1.8, 0, Math.PI * 2); ctx.fill();
            }
            // Subtle Full Moon emblem at top-center of minimap frame
            const mx = (poly[0][0] + poly[1][0]) * 0.5, my = poly[0][1];
            ctx.globalAlpha = 0.88;
            ctx.fillStyle = '#fbbf24';
            ctx.beginPath(); ctx.arc(mx, my, 4.2, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fef3c7';
            ctx.beginPath(); ctx.arc(mx - 1, my - 1, 2.0, 0, Math.PI * 2); ctx.fill();
            // Occasional tiny flapping bat gliding outside minimap border
            if (motes.length < 48 && Math.random() < 0.05) {
              const bp = samplePoly(poly, Math.random());
              const dir = Math.random() < 0.5 ? 1 : -1;
              motes.push({ x: bp[0], y: bp[1], vx: dir * (0.7 + Math.random() * 0.7), vy: -0.45 - Math.random() * 0.55, life: 1, col: '#120b1e', r: 5.5 + Math.random() * 2.5, bat: true, swayPhase: Math.random() * Math.PI * 2 });
            }
          } else {
            // Warm pumpkin-orange & spectral-teal magic glow gliding along wrought-iron frame
            head = drawBatchedRibbon(ctx, poly, ph * 0.85, 0.24, '#ff6b00', '#fbbf24', 2.2, 1.8, 9, now);
            drawBatchedRibbon(ctx, poly, -ph * 0.75 + 0.5, 0.18, '#7e22ce', '#2dd4bf', 1.8, 2.2, 11, now);

            if (poly.length === 5) {
              // Top-Left & Bottom-Right: Mirrored Ornate Bewitching Candle-Pistols (no triangles!)
              drawCandlePistol(poly[0][0] + 18, poly[0][1] + 7, 1, 0.92);
              drawCandlePistol(poly[2][0] - 18, poly[2][1] - 7, -1, 0.92);
            }

            // High-quality animated flapping little bats + rising witchfire sparks
            if (motes.length < 58 && Math.random() < 0.14) {
              const bp = samplePoly(poly, Math.random());
              const dir = Math.random() < 0.5 ? 1 : -1;
              motes.push({
                x: bp[0] + (Math.random() - 0.5) * 10,
                y: bp[1] + (Math.random() - 0.5) * 8,
                vx: dir * (0.75 + Math.random() * 0.9),
                vy: -0.45 - Math.random() * 0.7,
                life: 1,
                col: '#120b1e',
                r: 6.2 + Math.random() * 3.4,
                bat: true,
                swayPhase: Math.random() * Math.PI * 2
              });
            } else if (motes.length < 58 && Math.random() < 0.2) {
              const ep = samplePoly(poly, Math.random());
              motes.push({
                x: ep[0] + (Math.random() - 0.5) * 6,
                y: ep[1] + (Math.random() - 0.5) * 6,
                vx: (Math.random() - 0.5) * 0.6,
                vy: -0.6 - Math.random() * 1.0,
                life: 1,
                col: Math.random() < 0.45 ? '#2dd4bf' : (Math.random() < 0.6 ? '#ff6b00' : '#fbbf24'),
                r: 1.5 + Math.random() * 1.4,
                droplet: true,
                swayPhase: Math.random() * Math.PI * 2
              });
            }
          }
        } else if (m === 'arcana-duo') {
          // Arcana Xayah & Rakan Dual-Botlane Tarot Theme (#120B0E / #DC2626 / #F59E0B / #991B1B / #F5F5F4):
          // Minimap: ultra-thin 3px feather-tip corners + top Sun & bottom Moon markers (interior 100% free!)
          // Cards/Webcam: Xayah crescent moon & feather-blades top-left, Rakan sun-rays & wing curves bottom-right, symmetrical Tarot Diamond at top-center!
          if (poly._thin && poly.length === 5) {
            const dirs = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
            for (let c = 0; c < 4; c++) {
              const pt = poly[c], dx = dirs[c][0], dy = dirs[c][1];
              ctx.globalAlpha = 0.94;
              ctx.strokeStyle = c % 2 === 0 ? '#f59e0b' : '#dc2626';
              ctx.lineWidth = 2.0;
              ctx.beginPath();
              ctx.moveTo(pt[0] + dx * 16, pt[1]); ctx.lineTo(pt[0], pt[1]); ctx.lineTo(pt[0], pt[1] + dy * 16);
              ctx.stroke();
              // Mirrored feather-tip diamond
              ctx.fillStyle = '#f5f5f4';
              ctx.beginPath(); ctx.arc(pt[0] + dx * 14, pt[1], 1.4, 0, Math.PI * 2); ctx.arc(pt[0], pt[1] + dy * 14, 1.4, 0, Math.PI * 2); ctx.fill();
            }
            const cx = (poly[0][0] + poly[1][0]) * 0.5;
            // Top-center Sun marker (Rakan)
            ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(cx, poly[0][1], 3.8, 0, Math.PI * 2); ctx.fill();
            // Bottom-center Crescent Moon marker (Xayah)
            ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(cx, poly[2][1], 3.8, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#120b0e'; ctx.beginPath(); ctx.arc(cx + 1.5, poly[2][1] - 0.8, 2.8, 0, Math.PI * 2); ctx.fill();
          } else {
            // Dual-harmonic ribbons: Xayah crimson-ivory & Rakan tarot-gold
            head = drawBatchedRibbon(ctx, poly, ph * 0.78, 0.25, '#f59e0b', '#f5f5f4', 2.0, 0, 0, now);
            drawBatchedRibbon(ctx, poly, -ph * 0.78 + 0.5, 0.22, '#dc2626', '#f59e0b', 1.8, 0, 0, now);

            if (poly.length === 5) {
              // Modul 1 — Top-Left (Xayah): Crescent Moon & Sharp Crimson Feather-Blades
              const tl = poly[0];
              ctx.save();
              ctx.translate(tl[0] + 6, tl[1] + 6);
              ctx.globalAlpha = 0.96;
              // Sharp crimson feather blades fanning outward
              ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#f5f5f4'; ctx.lineWidth = 1.0;
              for (let fIdx = 0; fIdx < 2; fIdx++) {
                ctx.save(); ctx.rotate(-0.35 + fIdx * 0.45);
                ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(15, -3); ctx.lineTo(20, 0); ctx.lineTo(15, 3); ctx.closePath();
                ctx.fill(); ctx.stroke(); ctx.restore();
              }
              // Crescent moon emblem
              ctx.fillStyle = '#f5f5f4'; ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#120b0e'; ctx.beginPath(); ctx.arc(2.2, -1.2, 4.4, 0, Math.PI * 2); ctx.fill();
              ctx.restore();

              // Modul 1 — Bottom-Right (Rakan): Golden Sun-Rays & Flowing Ceremonial Wing Curve
              const br = poly[2];
              ctx.save();
              ctx.translate(br[0] - 8, br[1] - 8);
              ctx.globalAlpha = 0.96;
              ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
              ctx.beginPath(); ctx.moveTo(-18, 2); ctx.quadraticCurveTo(-6, -12, 6, -4); ctx.stroke();
              ctx.strokeStyle = '#f5f5f4'; ctx.lineWidth = 1.2;
              for (let rIdx = 0; rIdx < 6; rIdx++) {
                const a = (rIdx / 6) * Math.PI * 2 + now * 0.0006;
                ctx.beginPath(); ctx.moveTo(Math.cos(a) * 5, Math.sin(a) * 5); ctx.lineTo(Math.cos(a) * 10, Math.sin(a) * 10); ctx.stroke();
              }
              ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill();
              ctx.restore();

              // Modul 1 — Top-Center: Symmetrical Tarot Diamond Emblem uniting Xayah & Rakan
              const tcX = (poly[0][0] + poly[1][0]) * 0.5, tcY = poly[0][1];
              ctx.save();
              ctx.translate(tcX, tcY);
              ctx.globalAlpha = 0.96;
              ctx.fillStyle = '#120b0e'; ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 1.6;
              ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(11, 0); ctx.lineTo(0, 8); ctx.lineTo(-11, 0); ctx.closePath();
              ctx.fill(); ctx.stroke();
              ctx.fillStyle = '#dc2626';
              ctx.beginPath(); ctx.moveTo(0, -4.2); ctx.lineTo(5.5, 0); ctx.lineTo(0, 4.2); ctx.lineTo(-5.5, 0); ctx.closePath();
              ctx.fill();
              ctx.restore();
            }

            // Floating golden tarot dust particles
            if (motes.length < 48 && Math.random() < 0.2) {
              const gp = samplePoly(poly, Math.random());
              motes.push({
                x: gp[0] + (Math.random() - 0.5) * 6,
                y: gp[1] + (Math.random() - 0.5) * 6,
                vx: (Math.random() - 0.5) * 0.45,
                vy: -0.45 - Math.random() * 0.75,
                life: 1,
                col: Math.random() < 0.55 ? '#f59e0b' : (Math.random() < 0.65 ? '#dc2626' : '#f5f5f4'),
                r: 1.5 + Math.random() * 1.4,
                shard: true
              });
            }
          }
        } else if (m === 'arcanist-zoe') {
          // Arcanist Zoe Celestial Spellbook & Astrolabe (#0E1126 / #8B5CF6 / #FACC15 / #E0F2FE / #1E1B4B):
          // Minimap: ultra-thin 3px gold/indigo border with 4 small crescent-moon & 4-pointed star corners (interior 100% free!)
          // Cards/Webcam: offset Arcane Portal Rings (R) top-left & bottom-right with violet geometric runes + Golden Key & Spellbook bottom-center!
          if (poly._thin && poly.length === 5) {
            const dirs = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
            for (let c = 0; c < 4; c++) {
              const pt = poly[c], dx = dirs[c][0], dy = dirs[c][1];
              ctx.globalAlpha = 0.94;
              ctx.strokeStyle = '#facc15';
              ctx.lineWidth = 2.0;
              ctx.beginPath();
              ctx.moveTo(pt[0] + dx * 15, pt[1]); ctx.lineTo(pt[0], pt[1]); ctx.lineTo(pt[0], pt[1] + dy * 15);
              ctx.stroke();
              // Alternating Crescent Moon & 4-pointed Star corner rune
              if (c % 2 === 0) {
                ctx.fillStyle = '#e0f2fe';
                ctx.beginPath(); ctx.moveTo(pt[0], pt[1] - 4.5); ctx.lineTo(pt[0] + 1.4, pt[1] - 1.4); ctx.lineTo(pt[0] + 4.5, pt[1]); ctx.lineTo(pt[0] + 1.4, pt[1] + 1.4); ctx.lineTo(pt[0], pt[1] + 4.5); ctx.lineTo(pt[0] - 1.4, pt[1] + 1.4); ctx.lineTo(pt[0] - 4.5, pt[1]); ctx.lineTo(pt[0] - 1.4, pt[1] - 1.4); ctx.closePath(); ctx.fill();
              } else {
                ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(pt[0], pt[1], 3.8, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#0e1126'; ctx.beginPath(); ctx.arc(pt[0] + 1.4, pt[1] - 0.8, 2.8, 0, Math.PI * 2); ctx.fill();
              }
            }
          } else {
            // Arcane violet & celestial gold astrolabe energy ribbons
            head = drawBatchedRibbon(ctx, poly, ph * 0.82, 0.25, '#8b5cf6', '#e0f2fe', 2.0, 1.4, 8, now);
            drawBatchedRibbon(ctx, poly, -ph * 0.72 + 0.5, 0.22, '#facc15', '#8b5cf6', 1.7, 1.2, 8, now);

            if (poly.length === 5) {
              // Modul 1 — Offset Arcane Portal Rings (R) at Top-Left & Bottom-Right
              const portals = [[poly[0][0] + 7, poly[0][1] + 7, 1], [poly[2][0] - 7, poly[2][1] - 7, -1]];
              for (let pIdx = 0; pIdx < 2; pIdx++) {
                const px = portals[pIdx][0], py = portals[pIdx][1], dir = portals[pIdx][2];
                ctx.save();
                ctx.translate(px, py);
                ctx.rotate(now * 0.0014 * dir);
                ctx.globalAlpha = 0.94;
                ctx.fillStyle = 'rgba(14, 17, 38, 0.9)';
                ctx.strokeStyle = '#8b5cf6';
                ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.strokeStyle = '#facc15';
                ctx.lineWidth = 1.1;
                ctx.beginPath(); ctx.arc(0, 0, 6.2, 0, Math.PI * 1.45); ctx.stroke();
                ctx.fillStyle = '#e0f2fe';
                for (let r = 0; r < 4; r++) {
                  const a = r * Math.PI * 0.5;
                  ctx.beginPath(); ctx.arc(Math.cos(a) * 9.5, Math.sin(a) * 9.5, 1.4, 0, Math.PI * 2); ctx.fill();
                }
                ctx.restore();
              }

              // Modul 1 — Bottom-Center: Golden Key & Spellbook Emblem
              const bcX = (poly[2][0] + poly[3][0]) * 0.5, bcY = poly[2][1];
              ctx.save();
              ctx.translate(bcX, bcY);
              ctx.globalAlpha = 0.96;
              // Open Spellbook pages
              ctx.fillStyle = '#1e1b4b'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.4;
              ctx.beginPath(); ctx.moveTo(0, -4); ctx.quadraticCurveTo(-8, -7, -13, -3); ctx.lineTo(-12, 5); ctx.quadraticCurveTo(-6, 3, 0, 5); ctx.quadraticCurveTo(6, 3, 12, 5); ctx.lineTo(13, -3); ctx.quadraticCurveTo(8, -7, 0, -4); ctx.closePath();
              ctx.fill(); ctx.stroke();
              // Stylized Golden Key vertically across center
              ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.6;
              ctx.beginPath(); ctx.arc(0, -6.5, 2.8, 0, Math.PI * 2); ctx.moveTo(0, -3.5); ctx.lineTo(0, 6.5); ctx.moveTo(0, 3.5); ctx.lineTo(3, 3.5); ctx.moveTo(0, 5.5); ctx.lineTo(2.4, 5.5); ctx.stroke();
              ctx.restore();
            }

            // Floating moonlight starlight sparks
            if (motes.length < 52 && Math.random() < 0.24) {
              const sp = samplePoly(poly, Math.random());
              motes.push({
                x: sp[0] + (Math.random() - 0.5) * 6,
                y: sp[1] + (Math.random() - 0.5) * 6,
                vx: (Math.random() - 0.5) * 0.5,
                vy: -0.5 - Math.random() * 0.85,
                life: 1,
                col: Math.random() < 0.45 ? '#e0f2fe' : (Math.random() < 0.55 ? '#facc15' : '#8b5cf6'),
                r: 1.5 + Math.random() * 1.4,
                shard: true
              });
            }
          }
        } else if (m === 'rain-shepherd-milio') {
          // Rain Shepherd Milio Cozy Rainforest Pond (#0C1615 / #2DD4BF / #10B981 / #FACC15 / #7DD3FC / #162624):
          // Minimap: ultra-thin 3px pond-emerald border with 4 waterdrop corners + subtle yellow lantern marker at top-center (interior 100% free!)
          // Cards/Webcam: overlapping Lily Pad leaf with sparkling raindrops top-left, warm Fuemigo rainhat/lantern & concentric ripples bottom-right!
          if (poly._thin && poly.length === 5) {
            const dirs = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
            for (let c = 0; c < 4; c++) {
              const pt = poly[c], dx = dirs[c][0], dy = dirs[c][1];
              ctx.globalAlpha = 0.94;
              ctx.strokeStyle = '#10b981';
              ctx.lineWidth = 2.0;
              ctx.beginPath();
              ctx.moveTo(pt[0] + dx * 15, pt[1]); ctx.lineTo(pt[0], pt[1]); ctx.lineTo(pt[0], pt[1] + dy * 15);
              ctx.stroke();
              // Sparkling raindrop corner bead
              ctx.fillStyle = '#7dd3fc';
              ctx.beginPath(); ctx.arc(pt[0], pt[1], 3.0, 0, Math.PI * 2); ctx.fill();
            }
            // Top-center warm golden lantern marker
            const cx = (poly[0][0] + poly[1][0]) * 0.5;
            ctx.fillStyle = '#facc15';
            ctx.beginPath(); ctx.arc(cx, poly[0][1], 4.0, 0, Math.PI * 2); ctx.fill();
          } else {
            // Cozy emerald-cyan & warm lantern water-ripple ribbons
            head = drawBatchedRibbon(ctx, poly, ph * 0.72, 0.25, '#2dd4bf', '#7dd3fc', 2.0, 1.4, 7, now);
            drawBatchedRibbon(ctx, poly, -ph * 0.65 + 0.5, 0.2, '#facc15', '#10b981', 1.7, 1.2, 7, now);

            if (poly.length === 5) {
              // Modul 1 — Top-Left: Overlapping Lily Pad Leaf with Sparkling Raindrops
              const tl = poly[0];
              ctx.save();
              ctx.translate(tl[0] + 7, tl[1] + 7);
              ctx.globalAlpha = 0.95;
              ctx.fillStyle = '#162624'; ctx.strokeStyle = '#2dd4bf'; ctx.lineWidth = 1.6;
              ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 11.5, 0.35, Math.PI * 2 - 0.35); ctx.closePath();
              ctx.fill(); ctx.stroke();
              // Sparkling cyan raindrops on leaf
              ctx.fillStyle = '#7dd3fc';
              ctx.beginPath(); ctx.arc(-4, -3, 2.0, 0, Math.PI * 2); ctx.arc(2, 4, 1.6, 0, Math.PI * 2); ctx.fill();
              ctx.restore();

              // Modul 1 — Bottom-Right: Warm Fuemigo Rainhat Lantern + Concentric Water Ripples
              const br = poly[2];
              ctx.save();
              ctx.translate(br[0] - 9, br[1] - 9);
              const rip = (now * 0.001) % 1;
              ctx.globalAlpha = (1 - rip) * 0.7;
              ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 1.3;
              ctx.beginPath(); ctx.arc(0, 0, 7 + rip * 11, 0, Math.PI * 2); ctx.stroke();
              ctx.globalAlpha = 0.96;
              ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#f0fdfa'; ctx.lineWidth = 1.1;
              ctx.beginPath(); ctx.arc(0, 1, 7.2, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
              ctx.fillStyle = '#0c1615';
              ctx.beginPath(); ctx.arc(-2.2, 2.2, 1.1, 0, Math.PI * 2); ctx.arc(2.2, 2.2, 1.1, 0, Math.PI * 2); ctx.fill();
              ctx.restore();
            }

            // Gentle falling raindrops & warm rising lantern motes
            if (motes.length < 52 && Math.random() < 0.24) {
              const rp = samplePoly(poly, Math.random());
              const isDrop = Math.random() < 0.52;
              motes.push({
                x: rp[0] + (Math.random() - 0.5) * 6,
                y: rp[1] + (Math.random() - 0.5) * 6,
                vx: isDrop ? -0.45 : (Math.random() - 0.5) * 0.4,
                vy: isDrop ? (1.4 + Math.random() * 1.1) : (-0.55 - Math.random() * 0.7),
                life: 1,
                col: isDrop ? '#7dd3fc' : (Math.random() < 0.55 ? '#facc15' : '#2dd4bf'),
                r: isDrop ? 1.4 : (1.7 + Math.random() * 1.4),
                rain: isDrop
              });
            }
          }
        } else if (m === 'inkshadow') {
          // Inkshadow Master Yi Sumi-e Katana & 7-Lenses (#0B0C10 / #9333EA / #C084FC / #00E5FF / #E11D48 / #F8FAFC):
          // Minimap: ultra-thin 3px sharp ink-brush frame with diagonally sliced Katana corners (interior 100% free!)
          // Cards/Webcam: 7-Lenses of Insight visor top-right, diagonal white-violet Katana Slash + ink splatters + Crimson Seal bottom-left!
          if (poly._thin && poly.length === 5) {
            const dirs = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
            for (let c = 0; c < 4; c++) {
              const pt = poly[c], dx = dirs[c][0], dy = dirs[c][1];
              ctx.globalAlpha = 0.96;
              ctx.strokeStyle = '#9333ea';
              ctx.lineWidth = 2.2;
              ctx.beginPath();
              ctx.moveTo(pt[0] + dx * 16, pt[1]); ctx.lineTo(pt[0] + dx * 4, pt[1]); ctx.lineTo(pt[0], pt[1] + dy * 4); ctx.lineTo(pt[0], pt[1] + dy * 16);
              ctx.stroke();
              ctx.strokeStyle = '#00e5ff';
              ctx.lineWidth = 1.0;
              ctx.beginPath(); ctx.moveTo(pt[0] + dx * 14, pt[1] + dy * 2); ctx.lineTo(pt[0] + dx * 2, pt[1] + dy * 14); ctx.stroke();
            }
          } else {
            // Fast Sumi-e violet & spectral-cyan blade ribbons
            head = drawBatchedRibbon(ctx, poly, ph * 0.96, 0.24, '#9333ea', '#f8fafc', 2.1, 0, 0, now);
            drawBatchedRibbon(ctx, poly, -ph * 0.88 + 0.5, 0.2, '#00e5ff', '#c084fc', 1.7, 0, 0, now);

            if (poly.length === 5) {
              // Modul 1 — Top-Right: Stylized 7-Lenses of Insight Visor Geometry
              const tr = poly[1];
              ctx.save();
              ctx.translate(tr[0] - 13, tr[1] + 10);
              ctx.globalAlpha = 0.96;
              const lenses = [[0,-5],[ -6,-2],[6,-2],[-9,3],[0,1],[9,3],[0,6]];
              for (let l = 0; l < 7; l++) {
                ctx.fillStyle = l === 4 ? '#f8fafc' : '#00e5ff';
                ctx.beginPath(); ctx.arc(lenses[l][0], lenses[l][1], l === 4 ? 2.2 : 1.6, 0, Math.PI * 2); ctx.fill();
              }
              ctx.restore();

              // Modul 1 — Bottom-Left: Diagonal White-Violet Katana Slash + Ink Splatters + Crimson Seal (#E11D48)
              const bl = poly[3];
              ctx.save();
              ctx.translate(bl[0] + 10, bl[1] - 10);
              ctx.globalAlpha = 0.96;
              ctx.strokeStyle = '#9333ea'; ctx.lineWidth = 4.2; ctx.lineCap = 'round';
              ctx.beginPath(); ctx.moveTo(-12, 10); ctx.lineTo(18, -12); ctx.stroke();
              ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 1.6;
              ctx.beginPath(); ctx.moveTo(-10, 9); ctx.lineTo(16, -11); ctx.stroke();
              // Small Crimson Calligraphy Seal Stamp
              ctx.fillStyle = '#e11d48'; ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 1.0;
              ctx.fillRect(10, -2, 8, 8); ctx.strokeRect(10, -2, 8, 8);
              ctx.restore();
            }

            // Drifting Sumi-e ink splatter & cyan spirit sparks
            if (motes.length < 52 && Math.random() < 0.24) {
              const ip = samplePoly(poly, Math.random());
              motes.push({
                x: ip[0] + (Math.random() - 0.5) * 6,
                y: ip[1] + (Math.random() - 0.5) * 6,
                vx: (Math.random() - 0.5) * 0.7,
                vy: -0.55 - Math.random() * 0.95,
                life: 1,
                col: Math.random() < 0.45 ? '#9333ea' : (Math.random() < 0.65 ? '#00e5ff' : '#e11d48'),
                r: 1.6 + Math.random() * 1.5,
                shard: true
              });
            }
          }
        } else if (m === 'winterblessed-senna') {
            // Winterblessed Senna: Flowing Polaris Aurora Ribbon + Orbiting Star Flares + Rotating Polaris Star & 6-Arm Ice Crystal
            const isThin = Boolean(poly._thin);
            const wt = now * 0.001;
            const bx = poly[0][0], by = poly[0][1];
            const bw = poly.length === 5 ? (poly[1][0] - poly[0][0]) : 220;
            const bh = poly.length === 5 ? (poly[2][1] - poly[0][1]) : 120;
            const aurGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
            const shift = (Math.sin(wt * 1.4) + 1) * 0.5;
            aurGrad.addColorStop(0, '#2dd4bf');
            aurGrad.addColorStop(0.28 + shift * 0.14, '#38bdf8');
            aurGrad.addColorStop(0.65, '#c084fc');
            aurGrad.addColorStop(1, '#f59e0b');
            ctx.save();
            ctx.globalAlpha = 0.88;
            ctx.strokeStyle = aurGrad;
            ctx.lineWidth = isThin ? 2.6 : 3.2;
            if (poly.length === 5) ctx.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);

            // Two orbiting Polaris star-flares gliding along the aurora perimeter
            for (let oi = 0; oi < 2; oi++) {
              const op = samplePoly(poly, (wt * 0.16 + oi * 0.5) % 1);
              const tw = 0.65 + 0.35 * Math.sin(wt * 5.2 + oi * 2.4);
              const sr = (isThin ? 6 : 8) * tw;
              ctx.save();
              ctx.translate(op[0], op[1]);
              ctx.globalAlpha = 0.92 * tw;
              ctx.fillStyle = oi === 0 ? '#fef08a' : '#bae6fd';
              ctx.beginPath();
              ctx.moveTo(0, -sr); ctx.lineTo(sr * 0.24, -sr * 0.24);
              ctx.lineTo(sr, 0); ctx.lineTo(sr * 0.24, sr * 0.24);
              ctx.lineTo(0, sr); ctx.lineTo(-sr * 0.24, sr * 0.24);
              ctx.lineTo(-sr, 0); ctx.lineTo(-sr * 0.24, -sr * 0.24);
              ctx.closePath();
              ctx.fill();
              ctx.restore();
            }

            // Polaris 8-Point Golden Star top-left
            if (poly.length === 5) {
              ctx.translate(bx + 12, by + 12);
              ctx.rotate(wt * 0.42);
              ctx.fillStyle = '#f59e0b';
              ctx.strokeStyle = '#f0f9ff';
              ctx.lineWidth = 0.9;
              ctx.beginPath();
              for (let k = 0; k < 16; k++) {
                const rad = k % 2 === 0 ? (isThin ? 8 : 10.5) : 3.2;
                const ang = (k * Math.PI) / 8;
                if (k === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
                else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
              }
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
            }
            ctx.restore();

            // Rotating 6-Arm Ice Crystal Emblem bottom-right
            if (!isThin && poly.length === 5) {
              ctx.save();
              ctx.translate(bx + bw - 14, by + bh - 14);
              ctx.rotate(-wt * 0.55);
              ctx.strokeStyle = '#bae6fd';
              ctx.lineWidth = 1.35;
              ctx.lineCap = 'round';
              for (let a = 0; a < 6; a++) {
                ctx.rotate(Math.PI / 3);
                ctx.beginPath();
                ctx.moveTo(0, 0); ctx.lineTo(0, -10.5);
                ctx.moveTo(0, -6.2); ctx.lineTo(-3.2, -8.5);
                ctx.moveTo(0, -6.2); ctx.lineTo(3.2, -8.5);
                ctx.stroke();
              }
              ctx.fillStyle = '#c084fc';
              ctx.beginPath(); ctx.arc(0, 0, 2.4, 0, Math.PI * 2); ctx.fill();
              ctx.restore();
            }

            // Spawn animated 6-arm Ice Crystals & twinkling Polaris Stars
            if (motes.length < 64 && Math.random() < 0.34) {
              const sp = samplePoly(poly, Math.random());
              const isCrystal = Math.random() < 0.52;
              motes.push({
                x: sp[0] + (Math.random() - 0.5) * 10,
                y: sp[1] + (Math.random() - 0.5) * 10,
                vx: (Math.random() - 0.5) * 0.45,
                vy: isCrystal ? (0.35 + Math.random() * 0.65) : (-0.35 - Math.random() * 0.55),
                life: 1,
                col: isCrystal
                  ? (Math.random() < 0.55 ? '#bae6fd' : (Math.random() < 0.6 ? '#38bdf8' : '#e9d5ff'))
                  : (Math.random() < 0.6 ? '#fde68a' : '#f0f9ff'),
                r: isCrystal ? (4.8 + Math.random() * 4.4) : (4.2 + Math.random() * 4.2),
                rot: Math.random() * Math.PI * 2,
                vrot: (Math.random() < 0.5 ? 1 : -1) * (0.018 + Math.random() * 0.028),
                swayPhase: Math.random() * Math.PI * 2,
                iceCrystal: isCrystal,
                polarisStar: !isCrystal
              });
            }
          } else if (m === 'heartsteel-kayn') {
            // HEARTSTEEL Kayn: Dynamic 3-Form (Base Dual Cyan/Crimson, Shadow Assassin Cyan, Rhaast Crimson) + Live Audio-Reactive EQ Bars
            const kf = window.__kaynForm || 'base';
            const colA = kf === 'shadow' ? '#00f0ff' : (kf === 'rhaast' ? '#ff1e56' : '#00f0ff');
            const colB = kf === 'shadow' ? '#38bdf8' : (kf === 'rhaast' ? '#f97316' : '#ff1e56');
            const colC = kf === 'shadow' ? '#ffffff' : (kf === 'rhaast' ? '#fde047' : '#facc15');
            const freshAud = (now - djLiveAudioAt) < 1500;
            const liveLv = freshAud ? djLiveAudioLevel : 0;
            const eqActive = liveLv >= 0.015 || djMusicPlaying;
            const energy = liveLv >= 0.015 ? liveLv : (djMusicPlaying ? (0.45 + 0.45 * Math.abs(Math.sin(now * 0.006))) : 0.28);

            // Dual Scythe-Cut Neon Border Ribbons
            head = drawBatchedRibbon(ctx, poly, ph * 1.05, 0.28, colA, colC, poly._thin ? 2.2 : 2.8, 0, 0, now);
            drawBatchedRibbon(ctx, poly, -ph * 0.95 + 0.5, 0.28, colB, colC, poly._thin ? 2.2 : 2.8, 0, 0, now);

            // Live Audio-Reactive Equalizer Bars along bottom edge of overlay card (with smooth idle groove when silent)
            if (!poly._thin && poly.length === 5) {
              const bx0 = poly[0][0];
              const bx1 = poly[1][0];
              const by1 = poly[2][1];
              const bw = bx1 - bx0;
              if (bw >= 120) {
                const barCount = Math.min(24, Math.max(10, Math.floor((bw - 24) / 11)));
                const gap = (bw - 20) / barCount;
                const maxH = eqActive ? 18 : 12;
                ctx.save();
                for (let bi = 0; bi < barCount; bi++) {
                  const bx = bx0 + 10 + bi * gap;
                  const wave = Math.abs(Math.sin(now * (eqActive ? 0.0095 : 0.0052) + bi * 0.65) * Math.cos(now * (eqActive ? 0.0042 : 0.0024) - bi * 0.35));
                  const bh = Math.max(3, Math.round((0.24 + wave * 0.76) * maxH * (eqActive ? (0.55 + energy * 0.85) : 0.85)));
                  const isRightHalf = bi >= barCount / 2;
                  ctx.fillStyle = isRightHalf ? colB : colA;
                  ctx.globalAlpha = eqActive ? 0.92 : 0.72;
                  ctx.fillRect(bx, by1 - bh - 2, Math.max(3, gap - 3.5), bh);
                  if (bh > 5) {
                    ctx.fillStyle = colC;
                    ctx.fillRect(bx, by1 - bh - 4, Math.max(3, gap - 3.5), 1.8);
                  }
                }
                ctx.restore();
              }
            }

            // Form-reactive neon bass sparks
            if (motes.length < 56 && Math.random() < (eqActive ? 0.32 : 0.18)) {
              const ep = samplePoly(poly, Math.random());
              motes.push({
                x: ep[0] + (Math.random() - 0.5) * 6,
                y: ep[1] + (Math.random() - 0.5) * 6,
                vx: (Math.random() - 0.5) * 0.9,
                vy: -0.55 - Math.random() * 1.1,
                life: 1,
                col: Math.random() < 0.45 ? colA : (Math.random() < 0.75 ? colB : colC),
                r: 1.6 + Math.random() * 1.6,
                shard: true
              });
            }
          } else if (m === 'battle-academia-ezreal') {
            // Battle Academia Ezreal: Anime cel-shaded Cyan-Blitz & Durandal Gold/Crimson speed streaks + crackling arc
            for (let k = 0; k < 2; k++) {
              const s0 = (now * 0.00028 + k * 0.5 + i * 0.17) % 1;
              const segLen = 0.20;
              const colMain = k === 0 ? '#00e5ff' : '#f43f5e';
              const colCore = k === 0 ? '#f8fafc' : '#facc15';
              // Hard anime ink outline behind ribbon
              ctx.save();
              ctx.strokeStyle = 'rgba(5, 8, 22, 0.92)';
              ctx.lineWidth = 5.4;
              ctx.beginPath();
              for (let s = 0; s <= 20; s++) {
                const pt = samplePoly(poly, (s0 + (s / 20) * segLen) % 1);
                if (s === 0) ctx.moveTo(pt[0] + 2, pt[1] + 2);
                else ctx.lineTo(pt[0] + 2, pt[1] + 2);
              }
              ctx.stroke();
              // Electric Cyan/Crimson cel ribbon
              ctx.strokeStyle = colMain;
              ctx.lineWidth = 2.8;
              ctx.shadowColor = colMain;
              ctx.shadowBlur = 10;
              ctx.beginPath();
              for (let s = 0; s <= 20; s++) {
                const pt = samplePoly(poly, (s0 + (s / 20) * segLen) % 1);
                if (s === 0) ctx.moveTo(pt[0], pt[1]);
                else ctx.lineTo(pt[0], pt[1]);
              }
              ctx.stroke();
              // Crisp white/gold highlight
              ctx.strokeStyle = colCore;
              ctx.lineWidth = 1.2;
              ctx.stroke();
              ctx.restore();
            }
            // Periodic Anime Cyan-Blitz fractal lightning snap along perimeter
            if (Math.random() < 0.26) {
              const bStart = Math.random();
              const pA = samplePoly(poly, bStart);
              const pB = samplePoly(poly, (bStart + 0.09 + Math.random() * 0.07) % 1);
              const pts = [pA];
              buildFractalBolt(pA[0], pA[1], pB[0], pB[1], 14, 3, pts);
              ctx.save();
              ctx.strokeStyle = '#050816';
              ctx.lineWidth = 4.2;
              ctx.beginPath();
              pts.forEach((p, bi) => bi === 0 ? ctx.moveTo(p[0] + 1.5, p[1] + 1.5) : ctx.lineTo(p[0] + 1.5, p[1] + 1.5));
              ctx.stroke();
              ctx.strokeStyle = '#00e5ff';
              ctx.lineWidth = 2.2;
              ctx.shadowColor = '#00e5ff';
              ctx.shadowBlur = 12;
              ctx.beginPath();
              pts.forEach((p, bi) => bi === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]));
              ctx.stroke();
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 1.0;
              ctx.stroke();
              ctx.restore();
            }
            // Cel-shaded anime energy diamond sparks
            if (motes.length < 52 && Math.random() < 0.24) {
              const ep = samplePoly(poly, Math.random());
              motes.push({
                x: ep[0] + (Math.random() - 0.5) * 6,
                y: ep[1] + (Math.random() - 0.5) * 6,
                vx: (Math.random() - 0.5) * 1.3,
                vy: -0.7 - Math.random() * 1.2,
                life: 1,
                col: Math.random() < 0.55 ? '#00e5ff' : (Math.random() < 0.8 ? '#facc15' : '#f43f5e'),
                r: 1.8 + Math.random() * 1.7,
                shard: true
              });
            }
          } else if (m === 'storm-dragon-leesin') {
            // Storm Dragon Lee Sin: Continuous Tempest Blue/Violet/Dragon-Gold fractal lightning arcs + glowing storm orbs
            const tLead = (now * 0.00024 + i * 0.21) % 1;
            const headP = samplePoly(poly, tLead);
            // Glowing storm-dragon current ribbon
            ctx.save();
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
            ctx.lineWidth = 2.6;
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 14;
            ctx.beginPath();
            for (let s = 0; s <= 24; s++) {
              const pt = samplePoly(poly, (tLead - 0.22 + (s / 24) * 0.22 + 1) % 1);
              if (s === 0) ctx.moveTo(pt[0], pt[1]);
              else ctx.lineTo(pt[0], pt[1]);
            }
            ctx.stroke();
            ctx.restore();
            // 2 crackling fractal tempest lightning bolts per frame
            for (let b = 0; b < 2; b++) {
              if (Math.random() < 0.52) {
                const s0 = (tLead + b * 0.5 + (Math.random() - 0.5) * 0.14 + 1) % 1;
                const pA = samplePoly(poly, s0);
                const pB = samplePoly(poly, (s0 + 0.08 + Math.random() * 0.11) % 1);
                const pts = [pA];
                buildFractalBolt(pA[0], pA[1], pB[0], pB[1], 18, 4, pts);
                const isGold = b === 1 && Math.random() < 0.45;
                ctx.save();
                ctx.strokeStyle = isGold ? '#f59e0b' : (b === 0 ? '#38bdf8' : '#818cf8');
                ctx.lineWidth = isGold ? 2.0 : 2.5;
                ctx.shadowColor = isGold ? '#f59e0b' : '#38bdf8';
                ctx.shadowBlur = 14;
                ctx.beginPath();
                pts.forEach((p, i) => i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]));
                ctx.stroke();
                ctx.strokeStyle = '#f0f9ff';
                ctx.lineWidth = 0.95;
                ctx.stroke();
                ctx.restore();
              }
            }
            // Glowing Tempest Dragon orb at the current head
            if (headP) {
              ctx.save();
              ctx.fillStyle = '#f0f9ff';
              ctx.shadowColor = '#38bdf8';
              ctx.shadowBlur = 16;
              ctx.beginPath();
              ctx.arc(headP[0], headP[1], 3.4, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = '#f59e0b';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.arc(headP[0], headP[1], 6.0 + Math.sin(now * 0.012) * 1.4, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }
            // Rising tempest electric sparks
            if (motes.length < 56 && Math.random() < 0.28) {
              const ep = samplePoly(poly, Math.random());
              motes.push({
                x: ep[0] + (Math.random() - 0.5) * 7,
                y: ep[1] + (Math.random() - 0.5) * 7,
                vx: (Math.random() - 0.5) * 1.1,
                vy: -0.65 - Math.random() * 1.3,
                life: 1,
                col: Math.random() < 0.5 ? '#38bdf8' : (Math.random() < 0.78 ? '#818cf8' : '#f59e0b'),
                r: 1.5 + Math.random() * 1.7,
                shard: true
              });
            }
          } else if (m === 'pool-party-gangplank') {
            // Pool Party Gangplank: Sunlit turquoise water-caustic wave ribbon + Tiki BBQ orange flare + rising pool bubbles
            const tLead = (now * 0.0002 + i * 0.19) % 1;
            const headP = samplePoly(poly, tLead);
            ctx.save();
            ctx.strokeStyle = 'rgba(6, 182, 212, 0.72)';
            ctx.lineWidth = 3.0;
            ctx.shadowColor = '#06b6d4';
            ctx.shadowBlur = 14;
            ctx.beginPath();
            for (let s = 0; s <= 24; s++) {
              const pt = samplePoly(poly, (tLead - 0.24 + (s / 24) * 0.24 + 1) % 1);
              if (s === 0) ctx.moveTo(pt[0], pt[1]);
              else ctx.lineTo(pt[0], pt[1]);
            }
            ctx.stroke();
            ctx.strokeStyle = 'rgba(249, 115, 22, 0.78)';
            ctx.lineWidth = 2.0;
            ctx.shadowColor = '#f97316';
            ctx.beginPath();
            for (let s = 0; s <= 16; s++) {
              const pt = samplePoly(poly, (tLead + 0.5 - 0.16 + (s / 16) * 0.16 + 1) % 1);
              if (s === 0) ctx.moveTo(pt[0], pt[1]);
              else ctx.lineTo(pt[0], pt[1]);
            }
            ctx.stroke();
            ctx.restore();
            if (headP) {
              ctx.save();
              ctx.fillStyle = '#fef08a';
              ctx.shadowColor = '#facc15';
              ctx.shadowBlur = 14;
              ctx.beginPath();
              ctx.arc(headP[0], headP[1], 3.2, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
            if (motes.length < 52 && Math.random() < 0.3) {
              const bp = samplePoly(poly, Math.random());
              motes.push({
                x: bp[0] + (Math.random() - 0.5) * 8,
                y: bp[1] + (Math.random() - 0.5) * 6,
                vx: (Math.random() - 0.5) * 0.9,
                vy: -0.75 - Math.random() * 1.2,
                life: 1,
                col: Math.random() < 0.58 ? '#22d3ee' : (Math.random() < 0.8 ? '#facc15' : '#f97316'),
                r: 2.0 + Math.random() * 2.4,
                shard: false
              });
            }
          } else if (m === 'pandemonium-kindred') {
            // Pandemonium Kindred: Dual-nature Wolf (neon crimson-magenta/violet spectral flame) chasing Lamb (pale ivory stillness)
            const tWolf = (now * 0.00024 + i * 0.21) % 1;
            const tLamb = (tWolf + 0.5) % 1;
            const wolfP = samplePoly(poly, tWolf);
            const lambP = samplePoly(poly, tLamb);
            ctx.save();
            // Wolf crimson-violet spectral trail
            ctx.strokeStyle = 'rgba(255, 30, 107, 0.85)';
            ctx.lineWidth = 3.2;
            ctx.shadowColor = '#ff1e6b';
            ctx.shadowBlur = 16;
            ctx.beginPath();
            for (let s = 0; s <= 24; s++) {
              const pt = samplePoly(poly, (tWolf - 0.26 + (s / 24) * 0.26 + 1) % 1);
              if (s === 0) ctx.moveTo(pt[0], pt[1]);
              else ctx.lineTo(pt[0], pt[1]);
            }
            ctx.stroke();
            // Lamb pale ivory-violet stillness arc
            ctx.strokeStyle = 'rgba(226, 232, 240, 0.78)';
            ctx.lineWidth = 2.0;
            ctx.shadowColor = '#a855f7';
            ctx.shadowBlur = 12;
            ctx.beginPath();
            for (let s = 0; s <= 18; s++) {
              const pt = samplePoly(poly, (tLamb - 0.18 + (s / 18) * 0.18 + 1) % 1);
              if (s === 0) ctx.moveTo(pt[0], pt[1]);
              else ctx.lineTo(pt[0], pt[1]);
            }
            ctx.stroke();
            ctx.restore();
            if (wolfP) {
              ctx.save();
              ctx.fillStyle = '#ff1e6b';
              ctx.shadowColor = '#ff1e6b';
              ctx.shadowBlur = 18;
              ctx.beginPath();
              ctx.arc(wolfP[0], wolfP[1], 3.8, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
            if (lambP) {
              ctx.save();
              ctx.fillStyle = '#f8fafc';
              ctx.shadowColor = '#a855f7';
              ctx.shadowBlur = 14;
              ctx.beginPath();
              ctx.arc(lambP[0], lambP[1], 2.8, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
            if (motes.length < 56 && Math.random() < 0.3) {
              const kp = samplePoly(poly, Math.random());
              motes.push({
                x: kp[0] + (Math.random() - 0.5) * 8,
                y: kp[1] + (Math.random() - 0.5) * 8,
                vx: (Math.random() - 0.5) * 1.1,
                vy: -0.7 - Math.random() * 1.35,
                life: 1,
                col: Math.random() < 0.5 ? '#ff1e6b' : (Math.random() < 0.8 ? '#a855f7' : '#e2e8f0'),
                r: 1.6 + Math.random() * 1.9,
                shard: true
              });
            }
          } else if (m === 'coven-mel') {
            // Coven Mel: Regal plum-magenta & antique ritual gold eclipse ribbon + crimson occult sparks
            const tLead = (now * 0.00018 + i * 0.23) % 1;
            const headP = samplePoly(poly, tLead);
            ctx.save();
            ctx.strokeStyle = 'rgba(212, 175, 55, 0.82)';
            ctx.lineWidth = 2.4;
            ctx.shadowColor = '#d4af37';
            ctx.shadowBlur = 14;
            ctx.beginPath();
            for (let s = 0; s <= 24; s++) {
              const pt = samplePoly(poly, (tLead - 0.22 + (s / 24) * 0.22 + 1) % 1);
              if (s === 0) ctx.moveTo(pt[0], pt[1]);
              else ctx.lineTo(pt[0], pt[1]);
            }
            ctx.stroke();
            ctx.strokeStyle = 'rgba(192, 38, 211, 0.72)';
            ctx.lineWidth = 2.6;
            ctx.shadowColor = '#c026d3';
            ctx.beginPath();
            for (let s = 0; s <= 20; s++) {
              const pt = samplePoly(poly, (tLead + 0.5 - 0.20 + (s / 20) * 0.20 + 1) % 1);
              if (s === 0) ctx.moveTo(pt[0], pt[1]);
              else ctx.lineTo(pt[0], pt[1]);
            }
            ctx.stroke();
            ctx.restore();
            if (headP) {
              ctx.save();
              ctx.fillStyle = '#fde68a';
              ctx.shadowColor = '#d4af37';
              ctx.shadowBlur = 16;
              ctx.beginPath();
              ctx.arc(headP[0], headP[1], 3.2, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = '#c026d3';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.arc(headP[0], headP[1], 6.4 + Math.sin(now * 0.01) * 1.4, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }
            if (motes.length < 52 && Math.random() < 0.26) {
              const mp = samplePoly(poly, Math.random());
              motes.push({
                x: mp[0] + (Math.random() - 0.5) * 7,
                y: mp[1] + (Math.random() - 0.5) * 7,
                vx: (Math.random() - 0.5) * 0.85,
                vy: -0.55 - Math.random() * 1.15,
                life: 1,
                col: Math.random() < 0.45 ? '#d4af37' : (Math.random() < 0.8 ? '#c026d3' : '#f43f5e'),
                r: 1.5 + Math.random() * 1.8,
                shard: true
              });
            }
        }

        if (head && m !== 'kda-all-out' && m !== 'zaun-lab' && m !== 'withered-rose-zeri' && m !== 'forecast-janna' && m !== 'arcade-hecarim' && m !== 'space-groove-gwen' && m !== 'true-damage-ekko' && m !== 'bewitching-mf' && m !== 'arcana-duo' && m !== 'arcanist-zoe' && m !== 'rain-shepherd-milio' && m !== 'winterblessed-senna' && m !== 'heartsteel-kayn' && m !== 'battle-academia-ezreal' && m !== 'storm-dragon-leesin' && m !== 'pool-party-gangplank' && m !== 'pandemonium-kindred' && m !== 'coven-mel' && m !== 'inkshadow' && motes.length < 55 && Math.random() < 0.34) {
          motes.push({
            x: head[0] + (Math.random() - 0.5) * 4,
            y: head[1] + (Math.random() - 0.5) * 4,
            vx: (Math.random() - 0.5) * 1.3,
            vy: -0.6 - Math.random() * 1.4,
            life: 1,
            col: moteCol,
            r: 1.5 + Math.random() * 1.8,
            shard: m === 'ahri-firestarter' || m === 'arcane-fractured' || m === 'risen-legend'
          });
        }
      }

      for (let i = motes.length - 1; i >= 0; i--) {
        const sp = motes[i];
        if (sp.note) {
          sp.x += sp.vx + Math.sin(now * 0.004 + sp.swayPhase) * 0.35;
          sp.y += sp.vy;
          sp.life -= 0.015;
        } else if (sp.bat) {
          // High-quality flapping gothic bat silhouette with violet/orange rim & glowing eyes
          const s = sp.r * Math.min(1, sp.life * 2.2);
          const flap = Math.sin(now * 0.024 + sp.swayPhase);
          const wy = flap * s * 0.62;
          ctx.save();
          ctx.translate(sp.x, sp.y);
          ctx.rotate(Math.atan2(sp.vy, sp.vx) * 0.18);
          ctx.globalAlpha = Math.min(0.95, sp.life * 1.4);
          ctx.fillStyle = '#120b1e';
          ctx.strokeStyle = flap > 0 ? '#a855f7' : '#ff6b00';
          ctx.lineWidth = 1.05;
          ctx.beginPath();
          ctx.moveTo(0, -s * 0.25);
          ctx.lineTo(s * 0.22, -s * 0.52);
          ctx.lineTo(s * 0.3, -s * 0.18);
          ctx.quadraticCurveTo(s * 0.85, -s * 0.55 + wy, s * 1.35, wy * 0.85);
          ctx.quadraticCurveTo(s * 0.9, s * 0.22 + wy * 0.4, s * 0.55, s * 0.14 + wy * 0.25);
          ctx.quadraticCurveTo(s * 0.28, s * 0.4, 0, s * 0.28);
          ctx.quadraticCurveTo(-s * 0.28, s * 0.4, -s * 0.55, s * 0.14 + wy * 0.25);
          ctx.quadraticCurveTo(-s * 0.9, s * 0.22 + wy * 0.4, -s * 1.35, wy * 0.85);
          ctx.quadraticCurveTo(-s * 0.85, -s * 0.55 + wy, -s * 0.3, -s * 0.18);
          ctx.lineTo(-s * 0.22, -s * 0.52);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(-s * 0.11, -s * 0.08, Math.max(0.7, s * 0.09), 0, Math.PI * 2);
          ctx.arc(s * 0.11, -s * 0.08, Math.max(0.7, s * 0.09), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (sp.vapor) {
          sp.x += sp.vx + Math.sin(now * 0.0025 + sp.swayPhase) * 0.45;
          sp.y += sp.vy;
          sp.r += 0.14;
          sp.life -= 0.014;
        } else if (sp.droplet) {
          sp.x += sp.vx + Math.sin(now * 0.005 + sp.swayPhase) * 0.25;
          sp.y += sp.vy;
          sp.vy *= 0.985;
          sp.life -= 0.022;
        } else if (sp.petal) {
          sp.x += sp.vx + Math.sin(now * 0.0035 + sp.swayPhase) * 0.45;
          sp.y += sp.vy;
          sp.rot += 0.04;
          sp.life -= 0.015;
        } else if (sp.rain) {
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.life -= 0.048;
        } else if (sp.splash) {
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.vy += 0.18;
          sp.life -= 0.042;
        } else if (sp.pixelHeart) {
          sp.x += sp.vx + Math.sin(now * 0.005 + sp.swayPhase) * 0.35;
          sp.y += sp.vy;
          sp.life -= 0.016;
        } else if (sp.voxel) {
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.life -= 0.025;
        } else if (sp.lavaBlob) {
          sp.x += sp.vx + Math.sin(now * 0.0038 + sp.swayPhase) * 0.5;
          sp.y += sp.vy;
          sp.life -= 0.014;
        } else if (sp.bat) {
          sp.x += sp.vx + Math.sin(now * 0.006 + sp.swayPhase) * 0.55;
          sp.y += sp.vy + Math.cos(now * 0.014 + sp.swayPhase) * 0.45;
          sp.life -= 0.011;
        } else if (sp.iceCrystal) {
          sp.x += sp.vx + Math.sin(now * 0.003 + sp.swayPhase) * 0.42;
          sp.y += sp.vy;
          sp.rot += sp.vrot || 0.02;
          sp.life -= 0.011;
        } else if (sp.polarisStar) {
          sp.x += sp.vx + Math.sin(now * 0.004 + sp.swayPhase) * 0.28;
          sp.y += sp.vy;
          sp.rot += (sp.vrot || 0.015) * 0.5;
          sp.life -= 0.013;
        } else {
          sp.x += sp.vx; sp.y += sp.vy; sp.life -= 0.026;
        }
        if (sp.life <= 0) { motes.splice(i, 1); continue; }
        ctx.globalAlpha = sp.life * 0.92;
        ctx.fillStyle = sp.col;
        ctx.strokeStyle = sp.col;
        if (sp.iceCrystal) {
          // Animated 6-Arm Geometric Ice Crystal (Eiskristall) with frost barbs & luminous core
          const cr = sp.r * Math.min(1, sp.life * 2.2);
          ctx.save();
          ctx.translate(sp.x, sp.y);
          ctx.rotate(sp.rot || 0);
          ctx.globalAlpha = Math.min(0.95, sp.life * 1.25);
          ctx.strokeStyle = sp.col;
          ctx.lineWidth = 1.15;
          ctx.lineCap = 'round';
          for (let a = 0; a < 6; a++) {
            ctx.rotate(Math.PI / 3);
            ctx.beginPath();
            ctx.moveTo(0, 0); ctx.lineTo(0, -cr);
            ctx.moveTo(0, -cr * 0.58); ctx.lineTo(-cr * 0.28, -cr * 0.82);
            ctx.moveTo(0, -cr * 0.58); ctx.lineTo(cr * 0.28, -cr * 0.82);
            ctx.stroke();
          }
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(1.1, cr * 0.2), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (sp.polarisStar) {
          // Twinkling 4- & 8-Point Polaris Star with soft radiance
          const tw = 0.58 + 0.42 * Math.sin(now * 0.012 + sp.swayPhase);
          const sr = sp.r * tw * Math.min(1, sp.life * 2.4);
          ctx.save();
          ctx.translate(sp.x, sp.y);
          ctx.rotate((sp.rot || 0) * 0.4);
          ctx.globalAlpha = Math.min(0.96, sp.life * 1.3 * tw);
          ctx.fillStyle = sp.col;
          ctx.beginPath();
          ctx.moveTo(0, -sr); ctx.lineTo(sr * 0.22, -sr * 0.22);
          ctx.lineTo(sr, 0); ctx.lineTo(sr * 0.22, sr * 0.22);
          ctx.lineTo(0, sr); ctx.lineTo(-sr * 0.22, sr * 0.22);
          ctx.lineTo(-sr, 0); ctx.lineTo(-sr * 0.22, -sr * 0.22);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(1, sr * 0.22), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (sp.vapor) {
          // Soft layered toxic chemtech gas wisp (no shadowBlur)
          ctx.globalAlpha = sp.life * 0.14;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r * 1.45, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = sp.life * 0.22;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r * 0.78, 0, Math.PI * 2);
          ctx.fill();
        } else if (sp.droplet) {
          // Glowing mutagen droplet with bright specular core
          ctx.globalAlpha = sp.life * 0.32;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r * 2.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = sp.life * 0.95;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(sp.x - sp.r * 0.28, sp.y - sp.r * 0.28, sp.r * 0.4, 0, Math.PI * 2);
          ctx.fill();
        } else if (sp.rain) {
          ctx.globalAlpha = sp.life * 0.72;
          ctx.lineWidth = sp.r;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(sp.x, sp.y);
          ctx.lineTo(sp.x - sp.vx * 1.9, sp.y - sp.vy * 1.9);
          ctx.stroke();
        } else if (sp.splash) {
          ctx.globalAlpha = sp.life * 0.85;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r * sp.life, 0, Math.PI * 2);
          ctx.fill();
        } else if (sp.pixelHeart) {
          const u = sp.r;
          ctx.globalAlpha = sp.life * 0.95;
          ctx.fillRect(sp.x - 2 * u, sp.y - u, u * 1.5, u);
          ctx.fillRect(sp.x + 0.5 * u, sp.y - u, u * 1.5, u);
          ctx.fillRect(sp.x - 2.5 * u, sp.y, u * 5, u * 1.2);
          ctx.fillRect(sp.x - 1.5 * u, sp.y + 1.2 * u, u * 3, u);
          ctx.fillRect(sp.x - 0.5 * u, sp.y + 2.2 * u, u, u);
        } else if (sp.voxel) {
          const sz = sp.r * sp.life;
          ctx.globalAlpha = sp.life * 0.95;
          ctx.fillRect(sp.x - sz * 0.5, sp.y - sz * 0.5, sz, sz);
        } else if (sp.lavaBlob) {
          const rx = sp.r * (0.85 + 0.25 * Math.sin(now * 0.008 + sp.swayPhase)) * sp.life;
          const ry = sp.r * (1.15 - 0.2 * Math.sin(now * 0.008 + sp.swayPhase)) * sp.life;
          ctx.globalAlpha = sp.life * 0.24;
          ctx.beginPath(); ctx.ellipse(sp.x, sp.y, rx * 1.45, ry * 1.45, 0, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = sp.life * 0.84;
          ctx.beginPath(); ctx.ellipse(sp.x, sp.y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = sp.life * 0.92;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(sp.x - rx * 0.3, sp.y - ry * 0.3, Math.max(0.8, rx * 0.28), 0, Math.PI * 2); ctx.fill();
        } else if (sp.petal) {
          ctx.save();
          ctx.translate(sp.x, sp.y);
          ctx.rotate(sp.rot || 0);
          ctx.globalAlpha = sp.life * 0.85;
          ctx.beginPath();
          ctx.ellipse(0, 0, sp.r, sp.r * 0.52, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = sp.life * 0.6;
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 0.7;
          ctx.stroke();
          ctx.restore();
        } else if (sp.note) {
          const nr = sp.r;
          ctx.lineWidth = 1.35;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.ellipse(sp.x, sp.y, nr, nr * 0.72, -0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(sp.x + nr * 0.8, sp.y);
          ctx.lineTo(sp.x + nr * 0.8, sp.y - nr * 3.4);
          if (sp.doubleNote) {
            ctx.lineTo(sp.x + nr * 3.2, sp.y - nr * 3.9);
            ctx.lineTo(sp.x + nr * 3.2, sp.y - nr * 0.5);
            ctx.stroke();
            ctx.beginPath();
            ctx.ellipse(sp.x + nr * 2.4, sp.y - nr * 0.5, nr, nr * 0.72, -0.35, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.quadraticCurveTo(sp.x + nr * 2.4, sp.y - nr * 2.9, sp.x + nr * 2.1, sp.y - nr * 1.6);
            ctx.stroke();
          }
        } else if (sp.shard) {
          ctx.beginPath();
          ctx.moveTo(sp.x, sp.y - sp.r * 1.5);
          ctx.lineTo(sp.x + sp.r, sp.y);
          ctx.lineTo(sp.x, sp.y + sp.r * 1.5);
          ctx.lineTo(sp.x - sp.r, sp.y);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r * sp.life, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }
    sigEdgeRaf = requestAnimationFrame(tick);
  }
  function fetchTheme(){
    fetch('/api/champion-theme', { cache: 'no-store' }).then((res) => (res.ok ? res.json() : null)).then((d) => applyChampPack(d && d.pack ? d.pack : null)).catch(() => {});
  }
  function applyKaynForm(form){
    const f = (form === 'shadow' || form === 'rhaast') ? form : 'base';
    window.__kaynForm = f;
    document.body.classList.toggle('kayn-form-shadow', f === 'shadow');
    document.body.classList.toggle('kayn-form-rhaast', f === 'rhaast');
  }
  const urlKaynForm = new URLSearchParams(location.search).get('kaynForm');
  if (urlKaynForm) applyKaynForm(urlKaynForm.toLowerCase());
  function connectThemeWs(){
    try {
      const ws = new WebSocket('ws://' + location.host);
      ws.onmessage = (ev) => {
        try {
          const p = JSON.parse(ev.data);
          if (p.type === 'champion-theme') applyChampPack(p.data);
          else if (p.type === 'game-stats' && p.data && !urlKaynForm) {
            applyKaynForm(String(p.data.kaynForm || 'base').toLowerCase());
          }
          else if (p.type === 'spotify' && p.data) {
            djMusicPlaying = Boolean(p.data.playing) && Boolean(p.data.title);
            const ttl = String(p.data.title || '');
            if (ttl && djLastTrackTitle && ttl !== djLastTrackTitle) djStanceIdx = (djStanceIdx + 1) % 3;
            if (ttl) djLastTrackTitle = ttl;
          } else if (p.type === 'audio-eq' && p.data) {
            djLiveAudioLevel = Math.max(0, Math.min(1, Number(p.data.level) || 0));
            djLiveAudioAt = performance.now();
          }
        } catch (e) {}
      };
      ws.onclose = () => setTimeout(connectThemeWs, 2500);
    } catch (e) {}
  }
  fetchTheme();
  connectThemeWs();
  setInterval(fetchTheme, 3500);
})();
</script>`;

const OVERLAY_TRANSITION_AUTOHIDE_SNIPPET = `
<style id="omni-transition-autohide-style">
html.omni-transition-hidden body,
html.omni-transition-hidden body * {
  opacity: 0 !important;
  visibility: hidden !important;
  transition: none !important;
}
</style>
<script>
(function initOmniTransitionAutoHide(){
  let hideTimer = null;
  function setHidden(hidden, durationMs){
    if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
    if (hidden) {
      document.documentElement.classList.add('omni-transition-hidden');
      const ms = Math.max(800, Math.min(15000, Number(durationMs) || 2450));
      hideTimer = setTimeout(() => {
        document.documentElement.classList.remove('omni-transition-hidden');
        hideTimer = null;
      }, ms);
    } else {
      document.documentElement.classList.remove('omni-transition-hidden');
    }
  }
  function connectHideWs(){
    try {
      const ws = new WebSocket('ws://' + location.host);
      ws.onmessage = (ev) => {
        try {
          const p = JSON.parse(ev.data);
          if (p.type === 'overlay-transition-visibility' && p.data) {
            setHidden(Boolean(p.data.hidden), p.data.durationMs);
          } else if (p.type === 'scene-transition' || p.type === 'singed-transition') {
            setHidden(true, p.data && p.data.durationMs);
          }
        } catch (e) {}
      };
      ws.onclose = () => setTimeout(connectHideWs, 2500);
    } catch (e) {}
  }
  connectHideWs();
})();
</script>`;

function withTransitionAutoHide(html) {
  const s = String(html || '');
  if (s.includes('omni-transition-autohide-style')) return s;
  return s.replace('</body>', `${OVERLAY_TRANSITION_AUTOHIDE_SNIPPET}</body>`);
}

function withChampionTheme(html) {
  return withTransitionAutoHide(String(html || '').replace('</body>', `${CHAMPION_THEME_INJECT_SNIPPET}</body>`));
}

class ObsServer {
  constructor(port = 4588) {
    this.port = port;

    this.server = null;
    this.wss = null;
    this.recentMessages = [];
    this.pinnedMessage = null;
    this.currentAppearance = null;
    this.currentStatus = null;
    this.currentSpotify = null;
    this.currentAlertConfig = null;
    this.currentGoals = null;
    this.currentPoll = null;
    this.currentSchedule = null;
    this.currentGiveaway = null;
    this.currentGameStats = null;
    this.currentChampionTheme = null;
    this.currentSponsors = null;
    this.currentIcsProvider = null;
    this.soundFileResolver = null;
    this.alertMediaResolver = null;
    this.sponsorMediaResolver = null;
    this.onClientAction = null;
    this.onStreamDeckApi = null;
    this.onVoiceTestApi = null;
    this.onGameWebhook = null;
  }

  start(listenHost = '0.0.0.0') {
    return new Promise((resolve) => {
      this.server = http.createServer((req, res) => {
        const parsedUrl = new URL(req.url || '/', `http://127.0.0.1:${this.port}`);
        const urlPath = parsedUrl.pathname;

        if (urlPath === '/api/game-stats') {
          res.writeHead(200, {
            'Content-Type': 'application/json; charset=utf-8',
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'no-cache'
          });
          res.end(JSON.stringify(this.currentGameStats || {}));
          return;
        }

        if (urlPath === '/api/sponsors') {
          res.writeHead(200, {
            'Content-Type': 'application/json; charset=utf-8',
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'no-cache'
          });
          res.end(JSON.stringify(this.currentSponsors || { enabled: false, items: [] }));
          return;
        }

        if (urlPath === '/api/avatar') {
          res.writeHead(200, {
            'Content-Type': 'application/json; charset=utf-8',
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'no-cache'
          });
          res.end(JSON.stringify(this.currentAvatarConfig || { preset: 'ghostface', threshold: 0.08, shoutThreshold: 0.42, bounceStrength: 1.0, glowColor: '#ef4444', dimWhenSilent: false, mirror: false, customAssets: {} }));
          return;
        }

        if (urlPath.startsWith('/api/avatar-asset/')) {
          const slot = decodeURIComponent(urlPath.replace('/api/avatar-asset/', '')).replace(/[^a-z]/gi, '');
          const filePath = this.avatarAssetPaths && this.avatarAssetPaths[slot];
          if (filePath && fs.existsSync(filePath)) {
            const ext = path.extname(filePath).toLowerCase();
            const mime = ext === '.png' ? 'image/png' : ext === '.gif' ? 'image/gif' : ext === '.webp' ? 'image/webp' : ext === '.svg' ? 'image/svg+xml' : 'image/jpeg';
            res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-cache', 'Access-Control-Allow-Origin': '*' });
            fs.createReadStream(filePath).pipe(res);
            return;
          }
          res.writeHead(404);
          res.end('Not found');
          return;
        }

        if (urlPath === '/api/transition/scene' || urlPath === '/api/transition/singed') {
          this.broadcastSceneTransition();
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-cache' });
          res.end(JSON.stringify({ ok: true }));
          return;
        }

        if (urlPath === '/api/champion-theme') {
          res.writeHead(200, {
            'Content-Type': 'application/json; charset=utf-8',
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'no-cache'
          });
          res.end(JSON.stringify({ pack: this.getEffectiveChampionTheme() }));
          return;
        }

        if (urlPath.startsWith('/api/theme-asset/')) {
          const safeFile = decodeURIComponent(urlPath.replace('/api/theme-asset/', '')).trim();
          if (!/^[a-z0-9_-]+\.(jpg|jpeg|png|webp|mp4|webm)$/i.test(safeFile)) {
            res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff' });
            res.end('Invalid theme asset');
            return;
          }
          const primaryAsset = path.join(__dirname, 'assets', 'themes', safeFile);
          const fallbackAsset = path.join(__dirname, '..', 'docs', 'assets', safeFile);
          const assetPath = fs.existsSync(primaryAsset) ? primaryAsset : fallbackAsset;
          if (!fs.existsSync(assetPath)) {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff' });
            res.end('Theme asset not found');
            return;
          }
          const ext = path.extname(assetPath).toLowerCase();
          const mime = ext === '.png' ? 'image/png'
            : ext === '.webp' ? 'image/webp'
              : ext === '.mp4' ? 'video/mp4'
                : ext === '.webm' ? 'video/webm'
                  : 'image/jpeg';
          const stat = fs.statSync(assetPath);
          const total = stat.size;
          const range = req.headers.range;
          if (range && (ext === '.mp4' || ext === '.webm')) {
            const m = range.replace(/bytes=/, '').split('-');
            const start = Math.max(0, parseInt(m[0], 10) || 0);
            const end = m[1] ? Math.min(total - 1, parseInt(m[1], 10)) : total - 1;
            res.writeHead(206, {
              'Content-Range': `bytes ${start}-${end}/${total}`,
              'Accept-Ranges': 'bytes',
              'Content-Length': (end - start) + 1,
              'Content-Type': mime,
              'Cache-Control': 'no-cache',
              'Access-Control-Allow-Origin': '*'
            });
            fs.createReadStream(assetPath, { start, end }).pipe(res);
            return;
          }
          res.writeHead(200, {
            'Content-Type': mime,
            'Content-Length': total,
            'Accept-Ranges': 'bytes',
            'Cache-Control': 'no-cache',
            'Access-Control-Allow-Origin': '*'
          });
          fs.createReadStream(assetPath).pipe(res);
          return;
        }

        if (urlPath.startsWith('/api/custom-transition/')) {
          const safeId = decodeURIComponent(urlPath.replace('/api/custom-transition/', '')).replace(/[^a-zA-Z0-9_-]/g, '');
          const filePath = safeId && this.customTransitionResolver ? this.customTransitionResolver(safeId) : null;
          if (!filePath || !fs.existsSync(filePath)) {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff' });
            res.end('Custom transition file not found');
            return;
          }
          const ext = path.extname(filePath).toLowerCase();
          const mimeMap = {
            '.webm': 'video/webm',
            '.mp4': 'video/mp4',
            '.mov': 'video/quicktime',
            '.gif': 'image/gif',
            '.webp': 'image/webp',
            '.png': 'image/png',
            '.html': 'text/html; charset=utf-8',
            '.htm': 'text/html; charset=utf-8'
          };
          const mime = mimeMap[ext] || 'application/octet-stream';
          const stat = fs.statSync(filePath);
          const total = stat.size;
          const range = req.headers.range;
          if (range && (ext === '.mp4' || ext === '.webm' || ext === '.mov')) {
            const m = range.replace(/bytes=/, '').split('-');
            const start = Math.max(0, parseInt(m[0], 10) || 0);
            const end = m[1] ? Math.min(total - 1, parseInt(m[1], 10)) : total - 1;
            res.writeHead(206, {
              'Content-Range': `bytes ${start}-${end}/${total}`,
              'Accept-Ranges': 'bytes',
              'Content-Length': (end - start) + 1,
              'Content-Type': mime,
              'Cache-Control': 'no-cache',
              'X-Content-Type-Options': 'nosniff'
            });
            fs.createReadStream(filePath, { start, end }).pipe(res);
            return;
          }
          res.writeHead(200, {
            'Content-Type': mime,
            'Content-Length': total,
            'Accept-Ranges': 'bytes',
            'Cache-Control': 'no-cache',
            'X-Content-Type-Options': 'nosniff'
          });
          fs.createReadStream(filePath).pipe(res);
          return;
        }

        if (urlPath.startsWith('/api/sponsor-media/')) {
          const safeId = decodeURIComponent(urlPath.replace('/api/sponsor-media/', '')).replace(/[^a-zA-Z0-9_-]/g, '');
          const filePath = safeId && this.sponsorMediaResolver ? this.sponsorMediaResolver(safeId) : null;
          if (!filePath || !fs.existsSync(filePath)) {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff' });
            res.end('Sponsor media not found');
            return;
          }
          const ext = path.extname(filePath).toLowerCase();
          const mimeMap = {
            '.png': 'image/png',
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.gif': 'image/gif',
            '.webp': 'image/webp',
            '.svg': 'image/svg+xml',
            '.apng': 'image/apng'
          };
          res.writeHead(200, {
            'Content-Type': mimeMap[ext] || 'application/octet-stream',
            'Cache-Control': 'no-cache',
            'X-Content-Type-Options': 'nosniff'
          });
          fs.createReadStream(filePath).pipe(res);
          return;
        }

        if (urlPath.startsWith('/api/game/')) {
          const kind = urlPath.replace('/api/game/', '').replace(/\/+$/, '');
          let rawBody = '';
          req.on('data', (chunk) => {
            rawBody += chunk;
            if (rawBody.length > 262144) rawBody = rawBody.slice(0, 262144);
          });
          req.on('end', async () => {
            let body = {};
            if (rawBody) {
              try { body = JSON.parse(rawBody); } catch (e) {}
            }
            try {
              if (this.onGameWebhook) await this.onGameWebhook(kind, body);
              res.writeHead(200, {
                'Content-Type': 'application/json; charset=utf-8',
                'X-Content-Type-Options': 'nosniff',
                'Access-Control-Allow-Origin': '*'
              });
              res.end(JSON.stringify({ ok: true }));
            } catch (err) {
              res.writeHead(400, {
                'Content-Type': 'application/json; charset=utf-8',
                'X-Content-Type-Options': 'nosniff',
                'Access-Control-Allow-Origin': '*'
              });
              res.end(JSON.stringify({ ok: false, error: err.message }));
            }
          });
          return;
        }

        if (urlPath.startsWith('/api/alert-media/')) {
          const parts = urlPath.replace('/api/alert-media/', '').split('/');
          const allowedEvTypes = ['follow', 'sub', 'resub', 'subgift', 'bits', 'raid'];
          const allowedKinds = ['image', 'audio'];
          const safeEvType = allowedEvTypes.find((t) => t === parts[0]);
          const safeKind = allowedKinds.find((k) => k === parts[1]);
          const filePath = safeEvType && safeKind && this.alertMediaResolver ? this.alertMediaResolver(safeEvType, safeKind) : null;
          if (!filePath || !fs.existsSync(filePath)) {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff' });
            res.end('Alert media not found');
            return;
          }
          const ext = path.extname(filePath).toLowerCase();
          const mimeMap = {
            '.png': 'image/png',
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.gif': 'image/gif',
            '.webp': 'image/webp',
            '.svg': 'image/svg+xml',
            '.apng': 'image/apng',
            '.mp3': 'audio/mpeg',
            '.wav': 'audio/wav',
            '.ogg': 'audio/ogg',
            '.m4a': 'audio/mp4',
            '.aac': 'audio/aac',
            '.flac': 'audio/flac'
          };
          const mime = mimeMap[ext] || 'application/octet-stream';
          res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-cache', 'Access-Control-Allow-Origin': '*' });
          fs.createReadStream(filePath).pipe(res);
          return;
        }

        if (urlPath.startsWith('/api/sound/')) {
          const soundId = decodeURIComponent(urlPath.replace('/api/sound/', '').trim());
          if (!/^[a-zA-Z0-9_-]{1,64}$/.test(soundId)) {
            res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff' });
            res.end('Invalid sound id');
            return;
          }
          const filePath = this.soundFileResolver ? this.soundFileResolver(soundId) : null;
          if (!filePath || !fs.existsSync(filePath)) {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff' });
            res.end('Sound not found');
            return;
          }
          const ext = path.extname(filePath).toLowerCase();
          const mime = ext === '.wav' ? 'audio/wav' : ext === '.ogg' ? 'audio/ogg' : 'audio/mpeg';
          res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-cache', 'Access-Control-Allow-Origin': '*' });
          fs.createReadStream(filePath).pipe(res);
          return;
        }

        if (urlPath === '/api/voice/test' && req.method === 'POST') {
          let rawBody = '';
          req.on('data', (chunk) => {
            rawBody += chunk;
            if (rawBody.length > 65536) rawBody = rawBody.slice(0, 65536);
          });
          req.on('end', async () => {
            let body = {};
            if (rawBody) {
              try {
                body = JSON.parse(rawBody);
              } catch (e) {}
            }
            try {
              const result = this.onVoiceTestApi
                ? await this.onVoiceTestApi(body.action || '', body.payload || {})
                : { ok: false, error: 'Voice test handler not registered.' };
              res.writeHead(result?.ok === false ? 400 : 200, {
                'Content-Type': 'application/json; charset=utf-8',
                'X-Content-Type-Options': 'nosniff',
                'Access-Control-Allow-Origin': '*',
                'Cache-Control': 'no-cache'
              });
              res.end(JSON.stringify(result || { ok: true }));
            } catch (err) {
              res.writeHead(500, {
                'Content-Type': 'application/json; charset=utf-8',
                'X-Content-Type-Options': 'nosniff',
                'Access-Control-Allow-Origin': '*'
              });
              res.end(JSON.stringify({ ok: false, error: err.message }));
            }
          });
          return;
        }

        if (urlPath.startsWith('/api/streamdeck')) {
          const action = urlPath.replace(/^\/api\/streamdeck\/?/, '').replace(/\/+$/, '') || 'status';
          const params = Object.fromEntries(parsedUrl.searchParams.entries());
          let rawBody = '';
          req.on('data', (chunk) => {
            rawBody += chunk;
            if (rawBody.length > 65536) rawBody = rawBody.slice(0, 65536);
          });
          req.on('end', async () => {
            let body = {};
            if (rawBody) {
              try {
                body = JSON.parse(rawBody);
              } catch (e) {}
            }
            try {
              const result = this.onStreamDeckApi
                ? await this.onStreamDeckApi(action, params, body)
                : { ok: false, error: 'Stream Deck API handler not registered.' };
              res.writeHead(result?.ok === false ? 400 : 200, {
                'Content-Type': 'application/json; charset=utf-8',
                'Access-Control-Allow-Origin': '*',
                'Cache-Control': 'no-cache'
              });
              res.end(JSON.stringify(result || { ok: true }));
            } catch (err) {
              res.writeHead(500, {
                'Content-Type': 'application/json; charset=utf-8',
                'Access-Control-Allow-Origin': '*'
              });
              res.end(JSON.stringify({ ok: false, error: err.message }));
            }
          });
          return;
        }

        if (urlPath === '/schedule.ics') {
          const ics = this.currentIcsProvider ? this.currentIcsProvider() : 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR';
          res.writeHead(200, {
            'Content-Type': 'text/calendar; charset=utf-8',
            'Content-Disposition': 'inline; filename="stream-schedule.ics"',
            'Cache-Control': 'no-cache'
          });
          res.end(ics);
          return;
        }

        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-cache'
        });
        if (urlPath === '/dock') {
          res.end(OBS_CUSTOM_DOCK_HTML);
        } else if (urlPath === '/spotify') {
          res.end(withChampionTheme(OBS_SPOTIFY_HTML));
        } else if (urlPath === '/tablet') {
          res.end(OBS_TABLET_HTML);
        } else if (urlPath === '/alerts') {
          res.end(withChampionTheme(OBS_ALERTS_HTML));
        } else if (urlPath === '/goals') {
          res.end(withChampionTheme(OBS_GOALS_HTML));
        } else if (urlPath === '/poll') {
          res.end(withChampionTheme(OBS_POLL_HTML));
        } else if (urlPath === '/schedule') {
          res.end(withChampionTheme(OBS_SCHEDULE_HTML));
        } else if (urlPath === '/giveaway') {
          res.end(withChampionTheme(OBS_GIVEAWAY_HTML));
        } else if (urlPath === '/soundboard') {
          res.end(OBS_SOUNDBOARD_HTML);
        } else if (urlPath === '/game-stats') {
          res.end(withChampionTheme(OBS_GAME_STATS_HTML));
        } else if (urlPath === '/lol-map') {
          res.end(withChampionTheme(OBS_LOL_MAP_HTML));
        } else if (urlPath === '/lol-ability-bar') {
          res.end(withChampionTheme(OBS_LOL_ABILITY_BAR_HTML));
        } else if (urlPath === '/lol-bg') {
          res.end(withTransitionAutoHide(OBS_LOL_BG_HTML));
        } else if (urlPath === '/scene-transition' || urlPath === '/singed-transition') {
          res.end(OBS_SCENE_TRANSITION_HTML);
        } else if (urlPath === '/lol-build') {
          res.end(withChampionTheme(OBS_LOL_BUILD_HTML));
        } else if (urlPath === '/jc-lowerthird') {
          res.end(withTransitionAutoHide(OBS_JC_LOWERTHIRD_HTML));
        } else if (urlPath === '/jc-qna') {
          res.end(withTransitionAutoHide(OBS_JC_QNA_HTML));
        } else if (urlPath === '/tron-talk') {
          res.end(withTransitionAutoHide(OBS_TRON_TALK_HTML));
        } else if (urlPath === '/product-lowerthird') {
          res.end(withTransitionAutoHide(OBS_PRODUCT_LOWERTHIRD_HTML));
        } else if (urlPath === '/product-card') {
          res.end(withTransitionAutoHide(OBS_PRODUCT_CARD_HTML));
        } else if (urlPath === '/dj-stage') {
          res.end(withTransitionAutoHide(OBS_DJ_STAGE_HTML));
        } else if (urlPath === '/dj-nowplaying') {
          res.end(withTransitionAutoHide(OBS_DJ_NOWPLAYING_HTML));
        } else if (urlPath === '/podcast-desk') {
          res.end(withTransitionAutoHide(OBS_PODCAST_DESK_HTML));
        } else if (urlPath === '/podcast-guest-bar') {
          res.end(withTransitionAutoHide(OBS_PODCAST_GUEST_BAR_HTML));
        } else if (urlPath === '/cooking-hud') {
          res.end(withTransitionAutoHide(OBS_COOKING_HUD_HTML));
        } else if (urlPath === '/cooking-card') {
          res.end(withTransitionAutoHide(OBS_COOKING_CARD_HTML));
        } else if (urlPath === '/val-bar') {
          res.end(withTransitionAutoHide(OBS_VAL_BAR_HTML));
        } else if (urlPath === '/val-map') {
          res.end(withTransitionAutoHide(OBS_VAL_MAP_HTML));
        } else if (urlPath === '/sponsors') {
          res.end(withChampionTheme(OBS_SPONSORS_HTML));
        } else if (urlPath === '/shoutout') {
          res.end(withTransitionAutoHide(OBS_SHOUTOUT_HTML));
        } else if (urlPath === '/stream-screen') {
          res.end(withTransitionAutoHide(OBS_STREAM_SCREEN_HTML));
        } else if (urlPath === '/christmas-overlay') {
          res.end(withTransitionAutoHide(OBS_CHRISTMAS_OVERLAY_HTML));
        } else if (urlPath === '/labels' || urlPath === '/event-list') {
          res.end(withTransitionAutoHide(OBS_LABELS_HTML));
        } else if (urlPath === '/emote-wall') {
          res.end(withTransitionAutoHide(OBS_EMOTE_WALL_HTML));
        } else if (urlPath === '/webcam-frame') {
          res.end(withTransitionAutoHide(OBS_WEBCAM_FRAME_HTML));
        } else if (urlPath === '/subathon') {
          res.end(withTransitionAutoHide(OBS_SUBATHON_HTML));
        } else if (urlPath === '/hype-train') {
          res.end(withTransitionAutoHide(OBS_HYPE_TRAIN_HTML));
        } else if (urlPath === '/viewers') {
          res.end(withTransitionAutoHide(OBS_VIEWERS_HTML));
        } else if (urlPath === '/socials') {
          res.end(withTransitionAutoHide(OBS_SOCIALS_HTML));
        } else if (urlPath === '/avatar') {
          res.end(withTransitionAutoHide(OBS_AVATAR_HTML));
        } else {
          res.end(withChampionTheme(OBS_OVERLAY_HTML));
        }
      });

      this.wss = new WebSocket.Server({ server: this.server });

      this.wss.on('connection', (ws) => {
        if (this.currentAppearance) {
          ws.send(JSON.stringify({ type: 'appearance', data: this.currentAppearance }));
        }
        if (this.currentStatus) {
          ws.send(JSON.stringify({ type: 'status', data: this.currentStatus }));
        }
        if (this.currentSpotify) {
          ws.send(JSON.stringify({ type: 'spotify', data: this.currentSpotify }));
        }
        if (this.currentAlertConfig) {
          ws.send(JSON.stringify({ type: 'alert-config', data: this.currentAlertConfig }));
        }
        if (this.currentGoals) {
          ws.send(JSON.stringify({ type: 'goals', data: this.currentGoals }));
        }
        if (this.currentPoll) {
          ws.send(JSON.stringify({ type: 'poll', data: this.currentPoll }));
        }
        if (this.currentSchedule) {
          ws.send(JSON.stringify({ type: 'schedule', data: this.currentSchedule }));
        }
        if (this.currentGiveaway) {
          ws.send(JSON.stringify({ type: 'giveaway', data: this.currentGiveaway }));
        }
        if (this.currentGameStats) {
          ws.send(JSON.stringify({ type: 'game-stats', data: this.currentGameStats }));
        }
        if (this.currentSponsors) {
          ws.send(JSON.stringify({ type: 'sponsors', data: this.currentSponsors }));
        }
        if (this.currentStreamScreen) {
          ws.send(JSON.stringify({ type: 'stream-screen', data: this.currentStreamScreen }));
        }
        if (this.currentHypeTrain) {
          ws.send(JSON.stringify({ type: 'hype-train', data: this.currentHypeTrain }));
        }
        if (this.currentStreamLabels) {
          ws.send(JSON.stringify({ type: 'stream-labels', data: this.currentStreamLabels }));
        }
        if (this.currentSubathon) {
          ws.send(JSON.stringify({ type: 'subathon', data: this.currentSubathon }));
        }
        if (this.currentSocials) {
          ws.send(JSON.stringify({ type: 'socials', data: this.currentSocials }));
        }
        if (this.currentChampionTheme !== undefined) {
          ws.send(JSON.stringify({ type: 'champion-theme', data: this.getEffectiveChampionTheme() }));
        }
        for (const msg of this.recentMessages.slice(-40)) {
          ws.send(JSON.stringify({ type: 'chat', data: msg }));
        }
        if (this.pinnedMessage) {
          ws.send(JSON.stringify({ type: 'pin', data: this.pinnedMessage }));
        }
        if (this.transitionUntil > Date.now()) {
          ws.send(JSON.stringify({
            type: 'overlay-transition-visibility',
            data: { hidden: true, durationMs: this.transitionUntil - Date.now(), at: Date.now() }
          }));
        }

        ws.on('message', (raw) => {
          try {
            const data = JSON.parse(raw.toString());
            if (data && data.type === 'scene-transition-done') {
              this.setTransitionActive(false);
              return;
            }
            if (this.onClientAction) {
              this.onClientAction(data);
            }
          } catch (e) {}
        });
      });

      this.server.on('error', () => {
        this.port += 1;
        this.server.listen(this.port, listenHost, () => resolve(this.port));
      });

      this.server.listen(this.port, listenHost, () => {
        resolve(this.port);
      });
    });
  }

  broadcastAlertConfig(cfg) {
    this.currentAlertConfig = cfg;
    this._broadcast({ type: 'alert-config', data: cfg });
  }

  broadcastAlert(alertPayload) {
    this._broadcast({ type: 'obs-alert', data: alertPayload });
  }

  broadcastSpotify(track) {
    this.currentSpotify = track;
    this._broadcast({ type: 'spotify', data: track });
  }

  broadcastAudioEq(payload) {
    this._broadcast({ type: 'audio-eq', data: payload });
  }

  updateAvatarConfig(cfg, assetPaths) {
    this.currentAvatarConfig = cfg || null;
    if (assetPaths && typeof assetPaths === 'object') {
      this.avatarAssetPaths = { ...assetPaths };
    }
    this._broadcast({ type: 'avatar-config', data: this.currentAvatarConfig });
  }

  broadcastAvatarLevel(payload) {
    this._broadcast({ type: 'avatar-level', data: payload });
  }

  broadcastAppearance(appearance) {
    this.currentAppearance = appearance;
    this._broadcast({ type: 'appearance', data: appearance });
  }

  broadcastStatus(status) {
    this.currentStatus = status;
    this._broadcast({ type: 'status', data: status });
  }

  broadcastChat(msg) {
    this.recentMessages.push(msg);
    if (this.recentMessages.length > 150) {
      this.recentMessages.shift();
    }
    this._broadcast({ type: 'chat', data: msg });
  }

  deleteMessage(id) {
    this.recentMessages = this.recentMessages.filter((m) => m.id !== id);
    if (this.pinnedMessage && this.pinnedMessage.id === id) {
      this.pinnedMessage = null;
      this._broadcast({ type: 'pin', data: null });
    }
    this._broadcast({ type: 'delete-msg', id });
  }

  deleteUserMessages(author) {
    const low = (author || '').toLowerCase();
    this.recentMessages = this.recentMessages.filter((m) => (m.author || '').toLowerCase() !== low);
    if (this.pinnedMessage && (this.pinnedMessage.author || '').toLowerCase() === low) {
      this.pinnedMessage = null;
      this._broadcast({ type: 'pin', data: null });
    }
    this._broadcast({ type: 'delete-user', author: low });
  }

  broadcastPin(msgOrNull) {
    this.pinnedMessage = msgOrNull;
    this._broadcast({ type: 'pin', data: msgOrNull });
  }

  clearChat() {
    this.recentMessages = [];
    this.pinnedMessage = null;
    this._broadcast({ type: 'clear' });
  }

  _broadcast(payload) {
    if (!this.wss) return;
    const raw = JSON.stringify(payload);
    for (const client of this.wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(raw);
      }
    }
  }

  broadcastGoals(goals) {
    this.currentGoals = goals;
    this._broadcast({ type: 'goals', data: goals });
  }

  broadcastPoll(poll) {
    this.currentPoll = poll;
    this._broadcast({ type: 'poll', data: poll });
  }

  broadcastObsWsState(st) {
    this.currentObsWsState = st;
    this._broadcast({ type: 'obs-ws', data: st });
  }

  broadcastSchedule(schedulePayload) {
    this.currentSchedule = schedulePayload;
    this._broadcast({ type: 'schedule', data: schedulePayload });
  }

  setIcsProvider(fn) {
    this.currentIcsProvider = typeof fn === 'function' ? fn : null;
  }

  broadcastGiveaway(giveawayPayload) {
    this.currentGiveaway = giveawayPayload;
    this._broadcast({ type: 'giveaway', data: giveawayPayload });
  }

  broadcastSound(soundPayload) {
    this._broadcast({ type: 'soundboard', data: soundPayload });
  }

  setSoundFileResolver(fn) {
    this.soundFileResolver = typeof fn === 'function' ? fn : null;
  }

  setAlertMediaResolver(fn) {
    this.alertMediaResolver = typeof fn === 'function' ? fn : null;
  }

  setSponsorMediaResolver(fn) {
    this.sponsorMediaResolver = typeof fn === 'function' ? fn : null;
  }

  broadcastSponsors(payload) {
    this.currentSponsors = payload;
    this._broadcast({ type: 'sponsors', data: payload });
  }

  getEffectiveChampionTheme() {
    const pack = this.currentChampionTheme || null;
    if (!pack) return null;
    if (pack.addonId === 'all') return pack;
    const activeAddon = this.currentGameStats && this.currentGameStats.addonId;
    if (activeAddon && activeAddon !== 'lol') return null;
    return pack;
  }

  broadcastChampionTheme(pack) {
    this.currentChampionTheme = pack || null;
    this._broadcast({ type: 'champion-theme', data: this.getEffectiveChampionTheme() });
  }

  setCustomTransitionResolver(fn) {
    this.customTransitionResolver = typeof fn === 'function' ? fn : null;
  }

  setTransitionActive(active, opts = {}) {
    if (this._transitionEndTimer) {
      clearTimeout(this._transitionEndTimer);
      this._transitionEndTimer = null;
    }
    if (active) {
      const durationMs = Math.max(800, Math.min(15000, Number(opts.durationMs) || 2450));
      this.transitionUntil = Math.max(this.transitionUntil || 0, Date.now() + durationMs);
      const remaining = Math.max(200, this.transitionUntil - Date.now());
      this._transitionEndTimer = setTimeout(() => {
        this._transitionEndTimer = null;
        this.transitionUntil = 0;
        this._broadcast({ type: 'overlay-transition-visibility', data: { hidden: false, at: Date.now() } });
      }, remaining);
      this._broadcast({
        type: 'overlay-transition-visibility',
        data: { hidden: true, durationMs: remaining, at: Date.now() }
      });
    } else {
      this.transitionUntil = 0;
      this._broadcast({ type: 'overlay-transition-visibility', data: { hidden: false, at: Date.now() } });
    }
  }

  broadcastSceneTransition(payload = {}) {
    const durationMs = Math.max(800, Math.min(15000, Number(payload?.durationMs) || 2450));
    this.setTransitionActive(true, { durationMs });
    this._broadcast({ type: 'scene-transition', data: { at: Date.now(), durationMs, ...(payload || {}) } });
  }

  broadcastSingedTransition() {
    this.broadcastSceneTransition();
  }

  setVoiceTestHandler(fn) {
    this.onVoiceTestApi = typeof fn === 'function' ? fn : null;
  }

  broadcastGameStats(statsPayload) {
    const prevAddon = this.currentGameStats && this.currentGameStats.addonId;
    this.currentGameStats = statsPayload;
    this._broadcast({ type: 'game-stats', data: statsPayload });
    const nextAddon = statsPayload && statsPayload.addonId;
    if (prevAddon !== nextAddon) {
      this._broadcast({ type: 'champion-theme', data: this.getEffectiveChampionTheme() });
    }
  }

  broadcastShoutout(payload) {
    this._broadcast({ type: 'shoutout', data: payload });
  }

  hideShoutout() {
    this._broadcast({ type: 'shoutout-hide', data: { at: Date.now() } });
  }

  broadcastStreamScreen(payload) {
    this.currentStreamScreen = payload;
    this._broadcast({ type: 'stream-screen', data: payload });
  }

  broadcastHypeTrain(payload) {
    this.currentHypeTrain = payload;
    this._broadcast({ type: 'hype-train', data: payload });
  }

  broadcastStreamLabels(payload) {
    this.currentStreamLabels = payload;
    this._broadcast({ type: 'stream-labels', data: payload });
  }

  broadcastSubathon(payload) {
    this.currentSubathon = payload;
    this._broadcast({ type: 'subathon', data: payload });
  }

  broadcastSocials(payload) {
    this.currentSocials = payload;
    this._broadcast({ type: 'socials', data: payload });
  }

  broadcastEmoteBurst(urls = []) {
    this._broadcast({ type: 'emote-burst', data: { urls, at: Date.now() } });
  }

  stop() {
    if (this.wss) this.wss.close();
    if (this.server) this.server.close();
  }
}

module.exports = { ObsServer };
