const { exec, execFile } = require('child_process');

const RODE_VENDOR_ID = 0x19f7; // 6647 (RØDE Microphones)
const ELGATO_VENDOR_ID = 0x0fd9; // 4057 (Elgato / Corsair)

const DEFAULT_SMART_PADS = [
  // Bank 1 (MIDI Notes 36..39)
  { bank: 1, padIndex: 0, label: '🎙️ Mic Mute', color: '#f59e0b', midiType: 'note', midiChannel: 0, midiNumber: 36, action: 'obs-mic', param: '' },
  { bank: 1, padIndex: 1, label: '🎬 Clip + Marker', color: '#38bdf8', midiType: 'note', midiChannel: 0, midiNumber: 37, action: 'clip-and-marker', param: 'Streamer X Highlight' },
  { bank: 1, padIndex: 2, label: '⏪ OBS Replay', color: '#c084fc', midiType: 'note', midiChannel: 0, midiNumber: 38, action: 'obs-replay', param: '' },
  { bank: 1, padIndex: 3, label: '✨ Emote Burst', color: '#10b981', midiType: 'note', midiChannel: 0, midiNumber: 39, action: 'emote-burst', param: '' },
  // Bank 2 (MIDI Notes 40..43)
  { bank: 2, padIndex: 0, label: '⚡ Transition', color: '#ec4899', midiType: 'note', midiChannel: 0, midiNumber: 40, action: 'obs-transition', param: '' },
  { bank: 2, padIndex: 1, label: '📊 Poll Toggle', color: '#f97316', midiType: 'note', midiChannel: 0, midiNumber: 41, action: 'toggle-poll', param: '' },
  { bank: 2, padIndex: 2, label: '📜 Teleprompter', color: '#6366f1', midiType: 'note', midiChannel: 0, midiNumber: 42, action: 'teleprompter-toggle', param: '' },
  { bank: 2, padIndex: 3, label: '🔔 Test-Alert', color: '#22d3ee', midiType: 'note', midiChannel: 0, midiNumber: 43, action: 'test-alert', param: 'sub' },
  // Bank 3 (MIDI Notes 44..47)
  { bank: 3, padIndex: 0, label: '🎮 Szene wechseln', color: '#3b82f6', midiType: 'note', midiChannel: 0, midiNumber: 44, action: 'obs-scene', param: '' },
  { bank: 3, padIndex: 1, label: '🔊 Soundboard SFX', color: '#eab308', midiType: 'note', midiChannel: 0, midiNumber: 45, action: 'sound', param: '' },
  { bank: 3, padIndex: 2, label: '☕ Pause Screen', color: '#14b8a6', midiType: 'note', midiChannel: 0, midiNumber: 46, action: 'stream-screen', param: 'brb' },
  { bank: 3, padIndex: 3, label: '⏺️ OBS Aufnahme', color: '#ef4444', midiType: 'note', midiChannel: 0, midiNumber: 47, action: 'obs-record', param: '' },
  // Bank 4 (MIDI Notes 48..51)
  { bank: 4, padIndex: 0, label: '📌 Letzte anpinnen', color: '#a855f7', midiType: 'note', midiChannel: 0, midiNumber: 48, action: 'pin-last', param: '' },
  { bank: 4, padIndex: 1, label: '❌ Unpin', color: '#64748b', midiType: 'note', midiChannel: 0, midiNumber: 49, action: 'unpin', param: '' },
  { bank: 4, padIndex: 2, label: '🎭 Avatar Fenster', color: '#f43f5e', midiType: 'note', midiChannel: 0, midiNumber: 50, action: 'avatar-toggle', param: '' },
  { bank: 4, padIndex: 3, label: '🗑️ Chat leeren', color: '#94a3b8', midiType: 'note', midiChannel: 0, midiNumber: 51, action: 'clear-chat', param: '' }
];

function cloneDefaultPads() {
  return DEFAULT_SMART_PADS.map((p) => ({ ...p }));
}

function normalizeStreamerXConfig(raw = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const defaults = cloneDefaultPads();
  const inPads = Array.isArray(src.pads) ? src.pads : [];
  const pads = defaults.map((def, idx) => {
    const match = inPads.find((p) => p && Number(p.bank) === def.bank && Number(p.padIndex) === def.padIndex) || inPads[idx] || {};
    const midiType = match.midiType === 'cc' ? 'cc' : 'note';
    const midiChannel = Math.max(0, Math.min(15, Number.isFinite(Number(match.midiChannel)) ? Math.floor(Number(match.midiChannel)) : def.midiChannel));
    const midiNumber = Math.max(0, Math.min(127, Number.isFinite(Number(match.midiNumber)) ? Math.floor(Number(match.midiNumber)) : def.midiNumber));
    const color = /^#[0-9a-f]{6}$/i.test(String(match.color || '').trim()) ? String(match.color).trim() : def.color;
    return {
      bank: def.bank,
      padIndex: def.padIndex,
      label: typeof match.label === 'string' && match.label.trim() ? match.label.trim().slice(0, 40) : def.label,
      color,
      midiType,
      midiChannel,
      midiNumber,
      action: typeof match.action === 'string' && match.action.trim() ? match.action.trim().slice(0, 48) : def.action,
      param: typeof match.param === 'string' ? match.param.slice(0, 240) : def.param
    };
  });

  const activeBank = Math.max(1, Math.min(4, Math.floor(Number(src.activeBank) || 1)));
  const videoResolution = ['1920x1080', '3840x2160', '1280x720'].includes(src.videoResolution) ? src.videoResolution : '1920x1080';
  const videoFps = Number(src.videoFps) === 30 ? 30 : 60;

  return {
    enabled: src.enabled !== false,
    midiEnabled: src.midiEnabled !== false,
    midiPortName: String(src.midiPortName || '').slice(0, 140),
    activeBank,
    videoInputName: String(src.videoInputName || 'Streamer X Video (HDMI)').trim().slice(0, 80) || 'Streamer X Video (HDMI)',
    micInputName: String(src.micInputName || 'Streamer X Mic (Main)').trim().slice(0, 80) || 'Streamer X Mic (Main)',
    secondaryInputName: String(src.secondaryInputName || 'Streamer X Secondary / Chat').trim().slice(0, 80) || 'Streamer X Secondary / Chat',
    videoResolution,
    videoFps,
    setupSceneName: String(src.setupSceneName || '').trim().slice(0, 80),
    dualUsbMode: src.dualUsbMode === 'dual' ? 'dual' : 'single',
    createVideo: src.createVideo !== false,
    createMic: src.createMic !== false,
    createSecondary: Boolean(src.createSecondary),
    bindObsMicMute: src.bindObsMicMute !== false,
    bindAvatarMic: Boolean(src.bindAvatarMic),
    protectVodTrack: src.protectVodTrack !== false,
    elgatoCaptureInputName: String(src.elgatoCaptureInputName || 'Elgato Capture Card').trim().slice(0, 80) || 'Elgato Capture Card',
    elgatoCaptureAudioName: String(src.elgatoCaptureAudioName || 'Elgato Capture Audio (HDMI)').trim().slice(0, 80) || 'Elgato Capture Audio (HDMI)',
    elgatoCaptureResolution: ['1920x1080', '3840x2160', '1280x720'].includes(src.elgatoCaptureResolution) ? src.elgatoCaptureResolution : '1920x1080',
    elgatoCaptureIncludeAudio: src.elgatoCaptureIncludeAudio !== false,
    camLinkInputName: String(src.camLinkInputName || 'Elgato Cam Link (Kamera)').trim().slice(0, 80) || 'Elgato Cam Link (Kamera)',
    camLinkAudioName: String(src.camLinkAudioName || 'Elgato Cam Link Audio').trim().slice(0, 80) || 'Elgato Cam Link Audio',
    camLinkResolution: ['1920x1080', '3840x2160', '1280x720'].includes(src.camLinkResolution) ? src.camLinkResolution : '1920x1080',
    camLinkIncludeAudio: Boolean(src.camLinkIncludeAudio),
    pads
  };
}

function getOsSetupProfile(platform = process.platform) {
  if (platform === 'darwin') {
    return {
      platform: 'darwin',
      osLabel: 'macOS',
      videoKinds: ['av_capture_input_v2', 'av_capture_input'],
      videoProp: 'device',
      audioKind: 'coreaudio_input_capture',
      audioProp: 'device_id',
      midiBackend: 'CoreMIDI (Web MIDI)',
      rodeCentralHint: 'RØDE Central (macOS)'
    };
  }
  if (platform === 'win32') {
    return {
      platform: 'win32',
      osLabel: 'Windows',
      videoKinds: ['dshow_input'],
      videoProp: 'video_device_id',
      audioKind: 'wasapi_input_capture',
      audioProp: 'device_id',
      midiBackend: 'WinMM (Web MIDI)',
      rodeCentralHint: 'RØDE Central / UNIFY (Windows)'
    };
  }
  return {
    platform,
    osLabel: platform,
    videoKinds: ['v4l2_input'],
    videoProp: 'device_id',
    audioKind: 'pulse_input_capture',
    audioProp: 'device_id',
    midiBackend: 'ALSA (Web MIDI)',
    rodeCentralHint: 'RØDE Central'
  };
}

function classifyCaptureHardwareDevice(dev = {}) {
  const name = String(dev.name || dev._name || '');
  const mfg = String(dev.manufacturer || '');
  const vendor = String(dev.vendorId || dev.vendor_id || dev.deviceId || '');
  const combined = `${name} ${mfg}`;

  if (/streamer\s*x/i.test(name) || (/0x?19f7|VID_19F7/i.test(vendor) && /r[oø]de/i.test(combined))) {
    return 'streamer_x';
  }
  if (/cam\s*link/i.test(name)) {
    return 'cam_link';
  }
  if (/game\s*capture|hd60|4k\s*x|4k60|4k\s*pro|capture\s*neo/i.test(name)) {
    return 'elgato_capture';
  }
  if (/0x?0fd9|VID_0FD9/i.test(vendor) && !/stream\s*deck|key\s*light|wave|facecam|pedal|cam\s*link|prompter|ring\s*light/i.test(name)) {
    return 'elgato_capture';
  }
  return null;
}

function summarizeBucket(devices = []) {
  const primary = devices[0] || null;
  const speedLabel = primary?.speed || '';
  const isSuperSpeed = /(5\s*gb|10\s*gb|20\s*gb|super|pcie|windows pnp)/i.test(speedLabel);
  const speedWarning = Boolean(devices.length > 0 && speedLabel && /(480\s*mb|12\s*mb|high|full)/i.test(speedLabel) && !isSuperSpeed);
  return {
    found: devices.length > 0,
    devices,
    speedLabel,
    isSuperSpeed,
    speedWarning
  };
}

function detectCaptureHardware() {
  return new Promise((resolve) => {
    const emptyResult = {
      streamerX: summarizeBucket([]),
      elgatoCapture: summarizeBucket([]),
      camLink: summarizeBucket([]),
      allDevices: []
    };

    if (process.platform === 'darwin') {
      exec('system_profiler SPUSBDataType -json', { timeout: 5000 }, (err, stdout) => {
        if (err || !stdout) return resolve(emptyResult);
        try {
          const parsed = JSON.parse(stdout);
          const buckets = { streamer_x: [], elgato_capture: [], cam_link: [] };
          const allDevices = [];
          const walk = (items) => {
            if (!Array.isArray(items)) return;
            for (const it of items) {
              const name = String(it?._name || '');
              const mfg = String(it?.manufacturer || '');
              const vendorRaw = String(it?.vendor_id || '');
              const dev = {
                name: name || 'USB Capture Device',
                manufacturer: mfg,
                vendorId: vendorRaw,
                productId: String(it?.product_id || ''),
                speed: String(it?.device_speed || '')
              };
              const kind = classifyCaptureHardwareDevice(dev);
              if (kind && buckets[kind]) {
                dev.category = kind;
                buckets[kind].push(dev);
                allDevices.push(dev);
              }
              if (Array.isArray(it?._items)) walk(it._items);
            }
          };
          walk(parsed?.SPUSBDataType);
          resolve({
            streamerX: summarizeBucket(buckets.streamer_x),
            elgatoCapture: summarizeBucket(buckets.elgato_capture),
            camLink: summarizeBucket(buckets.cam_link),
            allDevices
          });
        } catch (e) {
          resolve(emptyResult);
        }
      });
      return;
    }

    if (process.platform === 'win32') {
      const psCmd = "Get-CimInstance Win32_PnPEntity | Where-Object { $_.Name -match 'Streamer X|RODE|Elgato|Game Capture|HD60|4K60|4K X|4K Pro|Cam Link|Capture Neo' -or $_.DeviceID -match 'VID_19F7|VID_0FD9' } | Select-Object Name,Status,PNPClass,DeviceID | ConvertTo-Json -Compress";
      execFile('powershell.exe', ['-NoProfile', '-Command', psCmd], { timeout: 6000 }, (err, stdout) => {
        if (err || !stdout || !stdout.trim()) return resolve(emptyResult);
        try {
          const parsed = JSON.parse(stdout.trim());
          const list = Array.isArray(parsed) ? parsed : (parsed ? [parsed] : []);
          const buckets = { streamer_x: [], elgato_capture: [], cam_link: [] };
          const allDevices = [];
          for (const it of list) {
            const devId = String(it?.DeviceID || '');
            const isPcie = /^PCI\\/i.test(devId);
            const dev = {
              name: String(it?.Name || 'Capture Device'),
              manufacturer: /VID_0FD9|elgato|game\s*capture|cam\s*link/i.test(`${it?.Name || ''} ${devId}`) ? 'Elgato' : 'RØDE',
              status: String(it?.Status || 'OK'),
              pnpClass: String(it?.PNPClass || ''),
              deviceId: devId,
              speed: isPcie ? 'PCIe (Internal)' : 'USB (Windows PnP)'
            };
            const kind = classifyCaptureHardwareDevice(dev);
            if (kind && buckets[kind]) {
              dev.category = kind;
              buckets[kind].push(dev);
              allDevices.push(dev);
            }
          }
          resolve({
            streamerX: summarizeBucket(buckets.streamer_x),
            elgatoCapture: summarizeBucket(buckets.elgato_capture),
            camLink: summarizeBucket(buckets.cam_link),
            allDevices
          });
        } catch (e) {
          resolve(emptyResult);
        }
      });
      return;
    }

    resolve(emptyResult);
  });
}

async function detectStreamerXUsbHardware() {
  const all = await detectCaptureHardware();
  return all.streamerX;
}

module.exports = {
  RODE_VENDOR_ID,
  ELGATO_VENDOR_ID,
  DEFAULT_SMART_PADS,
  normalizeStreamerXConfig,
  getOsSetupProfile,
  classifyCaptureHardwareDevice,
  detectCaptureHardware,
  detectStreamerXUsbHardware
};
