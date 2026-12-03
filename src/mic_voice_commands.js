const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

/**
 * 100% Local Push-to-Talk / Stream-Deck Microphone Voice Commands for OmniGrid Studio.
 * - macOS: Native on-device SFSpeechRecognizer + AVAudioEngine via static Swift helper.
 * - Windows: Native offline System.Speech.Recognition via static PowerShell helper.
 * - Smart Fuzzy Username Matching (e.g., "ban lyrrics" -> "Lyyrrrriccs" from live chat).
 */

const MAC_SWIFT_HELPER = `import Foundation
import AVFoundation
import Speech

let env = ProcessInfo.processInfo.environment
let localeId = env["OMNIGRID_VOICE_LOCALE"] ?? "de-DE"
let maxSec = Double(env["OMNIGRID_VOICE_SECONDS"] ?? "5.5") ?? 5.5

let semAuth = DispatchSemaphore(value: 0)
var authStatus: SFSpeechRecognizerAuthorizationStatus = .notDetermined
SFSpeechRecognizer.requestAuthorization { st in
  authStatus = st
  semAuth.signal()
}
_ = semAuth.wait(timeout: .now() + 10)
guard authStatus == .authorized else {
  fputs("ERR:SPEECH_PERMISSION_DENIED\\n", stderr)
  exit(2)
}

guard let recognizer = SFSpeechRecognizer(locale: Locale(identifier: localeId)) ?? SFSpeechRecognizer() else {
  fputs("ERR:RECOGNIZER_UNAVAILABLE\\n", stderr)
  exit(3)
}
guard recognizer.isAvailable else {
  fputs("ERR:RECOGNIZER_NOT_AVAILABLE\\n", stderr)
  exit(4)
}

let audioEngine = AVAudioEngine()
let request = SFSpeechAudioBufferRecognitionRequest()
request.shouldReportPartialResults = true
if #available(macOS 10.15, *), recognizer.supportsOnDeviceRecognition {
  request.requiresOnDeviceRecognition = true
}

let inputNode = audioEngine.inputNode
let format = inputNode.outputFormat(forBus: 0)
inputNode.installTap(onBus: 0, bufferSize: 1024, format: format) { buffer, _ in
  request.append(buffer)
}

var bestText = ""
var finished = false
let lock = NSLock()
var silenceTimer: DispatchWorkItem?

func finishNow() {
  lock.lock()
  if finished { lock.unlock(); return }
  finished = true
  let out = bestText.trimmingCharacters(in: .whitespacesAndNewlines)
  lock.unlock()
  audioEngine.stop()
  inputNode.removeTap(onBus: 0)
  request.endAudio()
  print(out)
  fflush(stdout)
  exit(0)
}

let task = recognizer.recognitionTask(with: request) { result, error in
  if let res = result {
    let txt = res.bestTranscription.formattedString.trimmingCharacters(in: .whitespacesAndNewlines)
    if !txt.isEmpty {
      lock.lock()
      bestText = txt
      silenceTimer?.cancel()
      let work = DispatchWorkItem { finishNow() }
      silenceTimer = work
      lock.unlock()
      DispatchQueue.global().asyncAfter(deadline: .now() + 1.25, execute: work)
    }
    if res.isFinal {
      finishNow()
    }
  }
  if error != nil {
    finishNow()
  }
}

audioEngine.prepare()
do {
  try audioEngine.start()
} catch {
  fputs("ERR:MIC_START_FAILED:\\(error.localizedDescription)\\n", stderr)
  exit(5)
}

DispatchQueue.global().asyncAfter(deadline: .now() + maxSec) {
  _ = task
  finishNow()
}
RunLoop.main.run()
`;

const WIN_PS_HELPER = `Add-Type -AssemblyName System.Speech
$sec = 6
if ($env:OMNIGRID_VOICE_SECONDS) { [int]::TryParse($env:OMNIGRID_VOICE_SECONDS, [ref]$sec) | Out-Null }
$engine = New-Object System.Speech.Recognition.SpeechRecognitionEngine
$engine.LoadGrammar((New-Object System.Speech.Recognition.DictationGrammar))
$engine.SetInputToDefaultAudioDevice()
$engine.InitialSilenceTimeout = [TimeSpan]::FromSeconds($sec)
$engine.EndSilenceTimeout = [TimeSpan]::FromMilliseconds(1100)
$res = $engine.Recognize([TimeSpan]::FromSeconds($sec))
if ($res -and $res.Text) {
  Write-Output $res.Text.Trim()
}
`;

function collapseRepeats(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/(.)\1+/g, '$1');
}

function normalizeToken(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '');
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function similarity(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const maxLen = Math.max(a.length, b.length);
  return Math.max(0, 1 - levenshtein(a, b) / maxLen);
}

/**
 * Fuzzy-matches a spoken name (e.g. "lyrrics" or "lyrics") against recent chatters
 * (e.g. "Lyyrrrriccs") using collapsed-character phonetic matching + Levenshtein distance.
 */
function resolveChatterName(rawSpoken, recentUsers = []) {
  const cleaned = normalizeToken(rawSpoken);
  const collapsedSpoken = collapseRepeats(rawSpoken);
  if (!cleaned) return { username: '', matchedFromChat: false, confidence: 0 };

  let best = null;
  let bestScore = 0;

  for (const candidate of Array.isArray(recentUsers) ? recentUsers : []) {
    const rawCand = String(candidate || '').trim();
    const normCand = normalizeToken(rawCand);
    const colCand = collapseRepeats(rawCand);
    if (!normCand) continue;

    let score = 0;
    if (normCand === cleaned) {
      score = 1.0;
    } else if (collapsedSpoken.length >= 3 && colCand === collapsedSpoken) {
      score = 0.96;
    } else {
      const simRaw = similarity(cleaned, normCand);
      const simCol = similarity(collapsedSpoken, colCand);
      score = Math.max(simRaw, simCol * 0.94);
      if (normCand.startsWith(cleaned) && cleaned.length >= 3) {
        score = Math.max(score, 0.84);
      } else if (colCand.startsWith(collapsedSpoken) && collapsedSpoken.length >= 3) {
        score = Math.max(score, 0.8);
      }
    }

    if (score > bestScore) {
      bestScore = score;
      best = rawCand;
    }
  }

  if (best && bestScore >= 0.56) {
    return { username: best, matchedFromChat: true, confidence: Number(bestScore.toFixed(2)) };
  }
  return { username: cleaned, matchedFromChat: false, confidence: 0 };
}

function parseDurationSeconds(text) {
  const s = String(text || '').toLowerCase();
  const numMatch = s.match(/(\d+)\s*(sekund\w*|sec\w*|s\b|minut\w*|min\w*|m\b|stund\w*|hour\w*|h\b)/i);
  if (!numMatch) return 600;
  const val = Math.max(1, parseInt(numMatch[1], 10) || 10);
  const unit = numMatch[2].toLowerCase();
  if (unit.startsWith('s')) return val;
  if (unit.startsWith('h') || unit.startsWith('stund')) return val * 3600;
  return val * 60;
}

/**
 * Parses a spoken DE/EN transcript into a structured OmniGrid / Twitch action.
 */
function parseVoiceCommand(rawTranscript, context = {}) {
  const transcript = String(rawTranscript || '').trim();
  if (!transcript) return { intent: 'empty', transcript: '' };

  const recentUsers = Array.isArray(context.recentUsers) ? context.recentUsers : [];
  const obsScenes = Array.isArray(context.obsScenes) ? context.obsScenes : [];
  const customCommands = Array.isArray(context.customCommands) ? context.customCommands : [];

  // Strip optional wake words if user said "Hey Omni, ban lyrrics"
  const clean = transcript
    .replace(/^(?:hey\s+)?(?:omnigrid|omni|grid|bot)[,:\s]+/i, '')
    .replace(/[.!?]+$/g, '')
    .trim();

  // 1. BAN: "ban lyrrics", "bann lyrrics", "banne lyrrics", "permbann lyrrics"
  const banMatch = clean.match(/^(?:perm(?:a)?\s*)?(?:ban|bann|banne|bannen|bahn)\s+(?:bitte\s+|den\s+|die\s+|user\s+)?@?([^\s]+(?:\s+[^\s]+)?)$/i);
  if (banMatch) {
    const spokenTarget = banMatch[1].replace(/\s+/g, '');
    const resolved = resolveChatterName(spokenTarget, recentUsers);
    return {
      intent: 'ban',
      transcript,
      rawTarget: banMatch[1].trim(),
      targetUser: resolved.username,
      matchedFromChat: resolved.matchedFromChat,
      confidence: resolved.confidence
    };
  }

  // 2. UNBAN: "unban lyrrics", "entbann lyrrics"
  const unbanMatch = clean.match(/^(?:unban|unbann|entbann|entbanne|entbannen)\s+@?([^\s]+(?:\s+[^\s]+)?)$/i);
  if (unbanMatch) {
    const spokenTarget = unbanMatch[1].replace(/\s+/g, '');
    const resolved = resolveChatterName(spokenTarget, recentUsers);
    return {
      intent: 'unban',
      transcript,
      rawTarget: unbanMatch[1].trim(),
      targetUser: resolved.username,
      matchedFromChat: resolved.matchedFromChat,
      confidence: resolved.confidence
    };
  }

  // 3. TIMEOUT: "timeout lyrrics 5 minuten", "time out max"
  const toMatch = clean.match(/^(?:time\s*out|timeout|stumm|mute)\s+@?([^\s]+)(?:\s+(.*))?$/i);
  if (toMatch) {
    const resolved = resolveChatterName(toMatch[1], recentUsers);
    const durationSec = parseDurationSeconds(toMatch[2] || '');
    return {
      intent: 'timeout',
      transcript,
      rawTarget: toMatch[1].trim(),
      targetUser: resolved.username,
      durationSec,
      matchedFromChat: resolved.matchedFromChat,
      confidence: resolved.confidence
    };
  }

  // 4. SHOUTOUT: "shoutout max", "so max", "shout out an max"
  const soMatch = clean.match(/^(?:shout\s*out|schaut\s*out|so)\s+(?:an\s+|für\s+|for\s+)?@?([^\s]+(?:\s+[^\s]+)?)$/i);
  if (soMatch) {
    const spokenTarget = soMatch[1].replace(/\s+/g, '');
    const resolved = resolveChatterName(spokenTarget, recentUsers);
    return {
      intent: 'shoutout',
      transcript,
      rawTarget: soMatch[1].trim(),
      targetUser: resolved.username,
      matchedFromChat: resolved.matchedFromChat,
      confidence: resolved.confidence
    };
  }

  // 5. CLIP
  if (/^(?:mach\s+einen?\s+|erstelle?\s+einen?\s+)?(?:clip|klipp|klip|highlight)\b/i.test(clean)) {
    return { intent: 'clip', transcript };
  }

  // 6. MARKER
  const markerMatch = clean.match(/^(?:setze?\s+)?(?:stream\s*)?(?:marker|markierung)(?:\s+(.*))?$/i);
  if (markerMatch) {
    return { intent: 'marker', transcript, description: (markerMatch[1] || 'Voice Marker').trim() };
  }

  // 7. HYPE
  if (/^(?:hype|hype\s*modus|hype\s*auslösen)\b/i.test(clean)) {
    return { intent: 'hype', transcript };
  }

  // 8. SONG
  if (/^(?:welcher\s+|aktueller\s+|poste\s+|sende\s+)?(?:song|musik|lied|track)\b/i.test(clean)) {
    return { intent: 'song', transcript };
  }

  // 9. OBS SCENE SWITCH: "szene pause", "wechsel auf ingame", "scene lobby"
  const sceneMatch = clean.match(/^(?:szene|scene|wechsel(?:e)?\s+(?:auf|zu)|switch\s+to)\s+(.+)$/i);
  if (sceneMatch && obsScenes.length) {
    const spokenScene = sceneMatch[1].trim();
    const res = resolveChatterName(spokenScene, obsScenes);
    if (res.matchedFromChat) {
      return { intent: 'obs-scene', transcript, sceneName: res.username, confidence: res.confidence };
    }
  }

  // 10. CUSTOM CHAT COMMAND: "sende discord" / "poste specs" / "discord"
  const cmdMatch = clean.match(/^(?:sende|poste|schreib(?:e)?|command|befehl)?\s*!?([a-z0-9_-]{2,24})$/i);
  if (cmdMatch && customCommands.length) {
    const wanted = '!' + cmdMatch[1].toLowerCase();
    const found = customCommands.find((r) => String(r.cmd || '').toLowerCase() === wanted);
    if (found) {
      return { intent: 'custom-command', transcript, command: found.cmd, reply: found.reply };
    }
  }

  return { intent: 'unknown', transcript, clean };
}

class LocalMicVoiceListener {
  constructor(userDataDir) {
    this.userDataDir = userDataDir;
    this.listening = false;
    this.activeChild = null;
  }

  getVoiceDir() {
    const dir = path.join(this.userDataDir, 'voice');
    try { fs.mkdirSync(dir, { recursive: true }); } catch (e) {}
    return dir;
  }

  stop() {
    if (this.activeChild) {
      try { this.activeChild.kill(); } catch (e) {}
      this.activeChild = null;
    }
    this.listening = false;
  }

  async ensureMacHelper() {
    const dir = this.getVoiceDir();
    const swiftSrc = path.join(dir, 'omnigrid_speech.swift');
    const binPath = path.join(dir, 'omnigrid_speech');
    const needsWrite = !fs.existsSync(swiftSrc) || fs.readFileSync(swiftSrc, 'utf8') !== MAC_SWIFT_HELPER;
    if (needsWrite) {
      fs.writeFileSync(swiftSrc, MAC_SWIFT_HELPER, 'utf8');
    }
    if (!fs.existsSync(binPath) || needsWrite) {
      await new Promise((resolve, reject) => {
        const p = spawn('swiftc', ['-O', swiftSrc, '-o', binPath], { stdio: ['ignore', 'pipe', 'pipe'] });
        let errOut = '';
        p.stderr.on('data', (d) => (errOut += d.toString()));
        p.on('close', (code) => {
          if (code === 0 && fs.existsSync(binPath)) return resolve();
          reject(new Error(errOut.trim() || `swiftc exited with code ${code}`));
        });
        p.on('error', reject);
      });
    }
    return binPath;
  }

  async listenOnce(opts = {}) {
    if (this.listening) {
      return { ok: false, error: 'Mikrofon hört bereits zu.' };
    }
    const seconds = Math.max(2, Math.min(12, Number(opts.durationSec || 5.5)));
    const locale = String(opts.locale || 'de-DE');

    this.listening = true;
    try {
      if (process.platform === 'darwin') {
        let binPath;
        try {
          binPath = await this.ensureMacHelper();
        } catch (compileErr) {
          return {
            ok: false,
            error: `Lokaler macOS Sprach-Helper konnte nicht kompiliert werden (Xcode Command Line Tools benötigt: xcode-select --install): ${compileErr.message}`
          };
        }
        return await new Promise((resolve) => {
          const child = spawn(binPath, [], {
            stdio: ['ignore', 'pipe', 'pipe'],
            env: {
              ...process.env,
              OMNIGRID_VOICE_LOCALE: locale,
              OMNIGRID_VOICE_SECONDS: String(seconds)
            }
          });
          this.activeChild = child;
          let stdout = '';
          let stderr = '';
          child.stdout.on('data', (d) => (stdout += d.toString()));
          child.stderr.on('data', (d) => (stderr += d.toString()));
          child.on('close', (code) => {
            this.activeChild = null;
            this.listening = false;
            if (code !== 0) {
              const errMsg = stderr.includes('SPEECH_PERMISSION_DENIED')
                ? 'macOS Spracherkennung/Mikrofon nicht erlaubt (Systemeinstellungen → Datenschutz → Spracherkennung & Mikrofon).'
                : (stderr.trim() || `Spracherkennung beendet (Code ${code})`);
              return resolve({ ok: false, error: errMsg });
            }
            return resolve({ ok: true, transcript: stdout.trim() });
          });
          child.on('error', (err) => {
            this.activeChild = null;
            this.listening = false;
            resolve({ ok: false, error: err.message });
          });
        });
      }

      if (process.platform === 'win32') {
        const psPath = path.join(this.getVoiceDir(), 'omnigrid_speech.ps1');
        fs.writeFileSync(psPath, WIN_PS_HELPER, 'utf8');
        return await new Promise((resolve) => {
          const child = spawn(
            'powershell',
            ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-File', psPath],
            {
              stdio: ['ignore', 'pipe', 'pipe'],
              env: { ...process.env, OMNIGRID_VOICE_SECONDS: String(Math.round(seconds)) }
            }
          );
          this.activeChild = child;
          let stdout = '';
          let stderr = '';
          child.stdout.on('data', (d) => (stdout += d.toString()));
          child.stderr.on('data', (d) => (stderr += d.toString()));
          child.on('close', () => {
            this.activeChild = null;
            this.listening = false;
            resolve({ ok: true, transcript: stdout.trim(), stderr: stderr.trim() });
          });
          child.on('error', (err) => {
            this.activeChild = null;
            this.listening = false;
            resolve({ ok: false, error: err.message });
          });
        });
      }

      return { ok: false, error: 'Lokale Mikrofon-Spracherkennung wird aktuell auf macOS und Windows unterstützt.' };
    } finally {
      this.listening = false;
      this.activeChild = null;
    }
  }
}

module.exports = {
  LocalMicVoiceListener,
  parseVoiceCommand,
  resolveChatterName,
  collapseRepeats
};
