const fs = require('fs');
const path = require('path');
const https = require('https');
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
import CoreAudio
import AudioToolbox

func getStringProp(_ devId: AudioObjectID, _ selector: AudioObjectPropertySelector) -> String {
  var addr = AudioObjectPropertyAddress(
    mSelector: selector,
    mScope: kAudioObjectPropertyScopeGlobal,
    mElement: kAudioObjectPropertyElementMain
  )
  var val: CFString = "" as CFString
  var size = UInt32(MemoryLayout<CFString>.size)
  let status = withUnsafeMutablePointer(to: &val) { ptr in
    AudioObjectGetPropertyData(devId, &addr, 0, nil, &size, ptr)
  }
  return status == noErr ? (val as String) : ""
}

func getInputChannelCount(_ devId: AudioObjectID) -> Int {
  var addr = AudioObjectPropertyAddress(
    mSelector: kAudioDevicePropertyStreamConfiguration,
    mScope: kAudioDevicePropertyScopeInput,
    mElement: kAudioObjectPropertyElementMain
  )
  var size: UInt32 = 0
  guard AudioObjectGetPropertyDataSize(devId, &addr, 0, nil, &size) == noErr, size > 0 else { return 0 }
  let raw = UnsafeMutableRawPointer.allocate(byteCount: Int(size), alignment: MemoryLayout<AudioBufferList>.alignment)
  defer { raw.deallocate() }
  guard AudioObjectGetPropertyData(devId, &addr, 0, nil, &size, raw) == noErr else { return 0 }
  let listPtr = UnsafeMutableAudioBufferListPointer(raw.assumingMemoryBound(to: AudioBufferList.self))
  var total = 0
  for buf in listPtr { total += Int(buf.mNumberChannels) }
  return total
}

func getDefaultInputDeviceId() -> AudioDeviceID {
  var addr = AudioObjectPropertyAddress(
    mSelector: kAudioHardwarePropertyDefaultInputDevice,
    mScope: kAudioObjectPropertyScopeGlobal,
    mElement: kAudioObjectPropertyElementMain
  )
  var devId: AudioDeviceID = 0
  var size = UInt32(MemoryLayout<AudioDeviceID>.size)
  _ = AudioObjectGetPropertyData(AudioObjectID(kAudioObjectSystemObject), &addr, 0, nil, &size, &devId)
  return devId
}

func listInputDevices() -> [(id: AudioDeviceID, uid: String, name: String, isDefault: Bool)] {
  var addr = AudioObjectPropertyAddress(
    mSelector: kAudioHardwarePropertyDevices,
    mScope: kAudioObjectPropertyScopeGlobal,
    mElement: kAudioObjectPropertyElementMain
  )
  var size: UInt32 = 0
  guard AudioObjectGetPropertyDataSize(AudioObjectID(kAudioObjectSystemObject), &addr, 0, nil, &size) == noErr, size > 0 else {
    return []
  }
  let count = Int(size) / MemoryLayout<AudioDeviceID>.size
  var ids = [AudioDeviceID](repeating: 0, count: count)
  guard AudioObjectGetPropertyData(AudioObjectID(kAudioObjectSystemObject), &addr, 0, nil, &size, &ids) == noErr else {
    return []
  }
  let defId = getDefaultInputDeviceId()
  var out: [(id: AudioDeviceID, uid: String, name: String, isDefault: Bool)] = []
  for id in ids {
    if getInputChannelCount(id) > 0 {
      let uid = getStringProp(id, kAudioDevicePropertyDeviceUID)
      let name = getStringProp(id, kAudioObjectPropertyName)
      if !uid.isEmpty && !name.isEmpty {
        out.append((id: id, uid: uid, name: name, isDefault: id == defId))
      }
    }
  }
  return out
}

if CommandLine.arguments.contains("--list-mics") {
  let devs = listInputDevices()
  let arr: [[String: Any]] = devs.map { ["uid": $0.uid, "name": $0.name, "isDefault": $0.isDefault] }
  if let data = try? JSONSerialization.data(withJSONObject: arr, options: []),
     let json = String(data: data, encoding: .utf8) {
    print(json)
  } else {
    print("[]")
  }
  fflush(stdout)
  _exit(0)
}

func selectRequestedMic(_ inputNode: AVAudioInputNode, _ wantedUid: String) {
  guard !wantedUid.isEmpty else { return }
  if let match = listInputDevices().first(where: { $0.uid == wantedUid }),
     let audioUnit = inputNode.audioUnit {
    var devId = match.id
    _ = AudioUnitSetProperty(
      audioUnit,
      kAudioOutputUnitProperty_CurrentDevice,
      kAudioUnitScope_Global,
      0,
      &devId,
      UInt32(MemoryLayout<AudioDeviceID>.size)
    )
  }
}

func writeWav16kMono(samples: [Int16], to path: String) throws {
  let sampleRate: UInt32 = 16000
  let numChannels: UInt16 = 1
  let bitsPerSample: UInt16 = 16
  let byteRate: UInt32 = sampleRate * UInt32(numChannels) * UInt32(bitsPerSample / 8)
  let blockAlign: UInt16 = numChannels * (bitsPerSample / 8)
  let dataSize: UInt32 = UInt32(samples.count * 2)
  let chunkSize: UInt32 = 36 + dataSize

  var data = Data()
  data.append(contentsOf: [0x52, 0x49, 0x46, 0x46]) // "RIFF"
  var cs = chunkSize.littleEndian
  withUnsafeBytes(of: &cs) { data.append(contentsOf: $0) }
  data.append(contentsOf: [0x57, 0x41, 0x56, 0x45]) // "WAVE"
  data.append(contentsOf: [0x66, 0x6D, 0x74, 0x20]) // "fmt "
  var sub1: UInt32 = 16; sub1 = sub1.littleEndian
  withUnsafeBytes(of: &sub1) { data.append(contentsOf: $0) }
  var pcm: UInt16 = 1; pcm = pcm.littleEndian
  withUnsafeBytes(of: &pcm) { data.append(contentsOf: $0) }
  var ch = numChannels.littleEndian
  withUnsafeBytes(of: &ch) { data.append(contentsOf: $0) }
  var sr = sampleRate.littleEndian
  withUnsafeBytes(of: &sr) { data.append(contentsOf: $0) }
  var br = byteRate.littleEndian
  withUnsafeBytes(of: &br) { data.append(contentsOf: $0) }
  var ba = blockAlign.littleEndian
  withUnsafeBytes(of: &ba) { data.append(contentsOf: $0) }
  var bps = bitsPerSample.littleEndian
  withUnsafeBytes(of: &bps) { data.append(contentsOf: $0) }
  data.append(contentsOf: [0x64, 0x61, 0x74, 0x61]) // "data"
  var ds = dataSize.littleEndian
  withUnsafeBytes(of: &ds) { data.append(contentsOf: $0) }
  samples.withUnsafeBufferPointer { ptr in
    if let base = ptr.baseAddress {
      data.append(UnsafeBufferPointer(start: UnsafeRawPointer(base).assumingMemoryBound(to: UInt8.self), count: samples.count * 2))
    }
  }
  try data.write(to: URL(fileURLWithPath: path))
}

let env = ProcessInfo.processInfo.environment
let localeId = env["OMNIGRID_VOICE_LOCALE"] ?? "de-DE"
let maxSec = Double(env["OMNIGRID_VOICE_SECONDS"] ?? "5.5") ?? 5.5
let wantedUid = (env["OMNIGRID_VOICE_MIC_UID"] ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
let hintsRaw = env["OMNIGRID_VOICE_HINTS"] ?? ""

// Mode 1: Record 16kHz Mono PCM WAV with Smart VAD for local Whisper.cpp
if let recIdx = CommandLine.arguments.firstIndex(of: "--record-wav"), recIdx + 1 < CommandLine.arguments.count {
  let wavPath = CommandLine.arguments[recIdx + 1]
  let semMic = DispatchSemaphore(value: 0)
  var micGranted = false
  AVCaptureDevice.requestAccess(for: .audio) { ok in
    micGranted = ok
    semMic.signal()
  }
  _ = semMic.wait(timeout: .now() + 8)
  guard micGranted else {
    fputs("ERR:MIC_PERMISSION_DENIED\\n", stderr)
    _exit(6)
  }

  let audioEngine = AVAudioEngine()
  let inputNode = audioEngine.inputNode
  selectRequestedMic(inputNode, wantedUid)

  let format = inputNode.outputFormat(forBus: 0)
  guard format.sampleRate > 0 && format.channelCount > 0 else {
    fputs("ERR:NO_MIC_INPUT_DEVICE\\n", stderr)
    _exit(7)
  }

  let srcRate = format.sampleRate
  let chCount = Int(format.channelCount)
  let lock = NSLock()
  var floatMono: [Float] = []
  floatMono.reserveCapacity(Int(srcRate * (maxSec + 1.0)))
  var maxPeak: Float = 0.0
  var heardSpeech = false
  var lastVoiceTime = Date()
  var finished = false

  func finishWav() {
    lock.lock()
    if finished { lock.unlock(); return }
    finished = true
    let captured = floatMono
    let pk = maxPeak
    lock.unlock()
    if pk < 0.0015 || captured.isEmpty {
      fputs("ERR:ZERO_AUDIO_SIGNAL:ch=\\(chCount),sr=\\(Int(srcRate)),peak=\\(String(format: "%.4f", pk))\\n", stderr)
      fflush(stderr)
      _exit(8)
    }
    // Linear resample to 16000 Hz Int16 Mono
    let ratio = srcRate / 16000.0
    let outLen = max(1, Int(Double(captured.count) / ratio))
    var pcm16 = [Int16](repeating: 0, count: outLen)
    let gain: Float = pk > 0.01 && pk < 0.35 ? min(2.4, 0.7 / pk) : 1.0
    for i in 0..<outLen {
      let srcPos = Double(i) * ratio
      let idx0 = min(captured.count - 1, Int(srcPos))
      let idx1 = min(captured.count - 1, idx0 + 1)
      let frac = Float(srcPos - Double(idx0))
      let s = (captured[idx0] * (1.0 - frac) + captured[idx1] * frac) * gain
      let clamped = max(-1.0, min(1.0, s))
      pcm16[i] = Int16(clamped * 32767.0)
    }
    do {
      try writeWav16kMono(samples: pcm16, to: wavPath)
      print("OK")
      fflush(stdout)
      _exit(0)
    } catch {
      fputs("ERR:WAV_WRITE_FAILED:\\(error.localizedDescription)\\n", stderr)
      fflush(stderr)
      _exit(10)
    }
  }

  inputNode.installTap(onBus: 0, bufferSize: 2048, format: format) { buffer, _ in
    let frames = Int(buffer.frameLength)
    guard frames > 0, let srcData = buffer.floatChannelData else { return }
    var bufPeak: Float = 0.0
    var chunk = [Float](repeating: 0, count: frames)
    for f in 0..<frames {
      var sum: Float = 0
      for c in 0..<chCount {
        let s = srcData[c][f]
        sum += s
        let a = abs(s)
        if a > bufPeak { bufPeak = a }
      }
      chunk[f] = max(-1.0, min(1.0, sum))
    }
    let now = Date()
    lock.lock()
    floatMono.append(contentsOf: chunk)
    if bufPeak > maxPeak { maxPeak = bufPeak }
    if bufPeak > 0.018 {
      heardSpeech = true
      lastVoiceTime = now
    }
    let shouldStop = heardSpeech && now.timeIntervalSince(lastVoiceTime) > 0.90 && Double(floatMono.count) / srcRate > 0.8
    lock.unlock()
    if shouldStop {
      finishWav()
    }
  }

  audioEngine.prepare()
  do {
    try audioEngine.start()
  } catch {
    fputs("ERR:MIC_START_FAILED:\\(error.localizedDescription)\\n", stderr)
    _exit(5)
  }

  DispatchQueue.global().asyncAfter(deadline: .now() + maxSec) {
    finishWav()
  }
  RunLoop.main.run()
}

let semMic = DispatchSemaphore(value: 0)
var micGranted = false
AVCaptureDevice.requestAccess(for: .audio) { ok in
  micGranted = ok
  semMic.signal()
}
_ = semMic.wait(timeout: .now() + 8)
guard micGranted else {
  fputs("ERR:MIC_PERMISSION_DENIED\\n", stderr)
  _exit(6)
}

let semAuth = DispatchSemaphore(value: 0)
var authStatus: SFSpeechRecognizerAuthorizationStatus = .notDetermined
SFSpeechRecognizer.requestAuthorization { st in
  authStatus = st
  semAuth.signal()
}
_ = semAuth.wait(timeout: .now() + 8)
guard authStatus == .authorized else {
  fputs("ERR:SPEECH_PERMISSION_DENIED\\n", stderr)
  _exit(2)
}

guard let recognizer = SFSpeechRecognizer(locale: Locale(identifier: localeId)) ?? SFSpeechRecognizer() else {
  fputs("ERR:RECOGNIZER_UNAVAILABLE\\n", stderr)
  _exit(3)
}
guard recognizer.isAvailable else {
  fputs("ERR:RECOGNIZER_NOT_AVAILABLE\\n", stderr)
  _exit(4)
}

let audioEngine = AVAudioEngine()
let inputNode = audioEngine.inputNode
selectRequestedMic(inputNode, wantedUid)

let request = SFSpeechAudioBufferRecognitionRequest()
request.shouldReportPartialResults = true
let hintList = hintsRaw.split(separator: ",").map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }.filter { !$0.isEmpty }
if !hintList.isEmpty {
  request.contextualStrings = Array(hintList.prefix(80))
}

let format = inputNode.outputFormat(forBus: 0)
guard format.sampleRate > 0 && format.channelCount > 0 else {
  fputs("ERR:NO_MIC_INPUT_DEVICE\\n", stderr)
  _exit(7)
}

// Downmix multi-channel USB interfaces (e.g. Vocaster One, Scarlett, GoXLR) to clean Mono Float32 for SFSpeechRecognizer
let monoFormat = AVAudioFormat(commonFormat: .pcmFormatFloat32, sampleRate: format.sampleRate, channels: 1, interleaved: false)!
var maxPeak: Float = 0.0
var bufferCount = 0

inputNode.installTap(onBus: 0, bufferSize: 2048, format: format) { buffer, _ in
  let frames = Int(buffer.frameLength)
  guard frames > 0 else { return }
  bufferCount += 1
  if format.channelCount == 1 && format.commonFormat == .pcmFormatFloat32 {
    if let ch0 = buffer.floatChannelData?[0] {
      var localPeak: Float = 0
      for i in stride(from: 0, to: frames, by: 4) {
        let a = abs(ch0[i])
        if a > localPeak { localPeak = a }
      }
      if localPeak > maxPeak { maxPeak = localPeak }
    }
    request.append(buffer)
    return
  }
  guard let monoBuf = AVAudioPCMBuffer(pcmFormat: monoFormat, frameCapacity: buffer.frameCapacity) else {
    request.append(buffer)
    return
  }
  monoBuf.frameLength = buffer.frameLength
  if let dst = monoBuf.floatChannelData?[0], let srcData = buffer.floatChannelData {
    let chCount = Int(format.channelCount)
    // Pick loudest active channel or mix down cleanly so multi-channel interfaces (Vocaster/Scarlett) never clip or stay silent
    var localPeak: Float = 0
    for f in 0..<frames {
      var sum: Float = 0
      for c in 0..<chCount {
        let s = srcData[c][f]
        sum += s
        let a = abs(s)
        if a > localPeak { localPeak = a }
      }
      let clamped = max(-1.0, min(1.0, sum))
      dst[f] = clamped
    }
    if localPeak > maxPeak { maxPeak = localPeak }
    request.append(monoBuf)
  } else {
    request.append(buffer)
  }
}

var bestText = ""
var lastSpeechErr = ""
var finished = false
let lock = NSLock()
var silenceTimer: DispatchWorkItem?

func finishNow() {
  lock.lock()
  if finished { lock.unlock(); return }
  finished = true
  let out = bestText.trimmingCharacters(in: .whitespacesAndNewlines)
  let errTxt = lastSpeechErr
  let pk = maxPeak
  let ch = format.channelCount
  let sr = Int(format.sampleRate)
  lock.unlock()
  if out.isEmpty {
    if pk < 0.0015 {
      fputs("ERR:ZERO_AUDIO_SIGNAL:ch=\\(ch),sr=\\(sr),peak=\\(String(format: "%.4f", pk))\\n", stderr)
      fflush(stderr)
      _exit(8)
    }
    if !errTxt.isEmpty {
      fputs("ERR:SPEECH_FAIL:\\(errTxt) (peak=\\(String(format: "%.3f", pk)), ch=\\(ch))\\n", stderr)
      fflush(stderr)
      _exit(9)
    }
  }
  print(out)
  fflush(stdout)
  _exit(0)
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
      DispatchQueue.global().asyncAfter(deadline: .now() + 1.15, execute: work)
    }
    if res.isFinal {
      finishNow()
    }
  }
  if let err = error {
    lock.lock()
    lastSpeechErr = err.localizedDescription
    let hasTxt = !bestText.isEmpty
    lock.unlock()
    if hasTxt { finishNow() }
  }
}

audioEngine.prepare()
do {
  try audioEngine.start()
} catch {
  fputs("ERR:MIC_START_FAILED:\\(error.localizedDescription)\\n", stderr)
  _exit(5)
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

const WIN_PS_WAV_HELPER = `param([string]$OutWav = "")
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public static class OmniWinMM {
  [DllImport("winmm.dll", CharSet = CharSet.Unicode)]
  public static extern int mciSendString(string command, StringBuilder buffer, int bufferSize, IntPtr hwndCallback);
}
"@
$ms = 5000
if ($env:OMNIGRID_VOICE_SECONDS) {
  [double]$s = 5.0
  if ([double]::TryParse($env:OMNIGRID_VOICE_SECONDS, [ref]$s)) { $ms = [int]($s * 1000) }
}
$sb = New-Object System.Text.StringBuilder 256
[void][OmniWinMM]::mciSendString("open new Type waveaudio Alias omnirec", $sb, 256, [IntPtr]::Zero)
[void][OmniWinMM]::mciSendString("set omnirec time format ms bitspersample 16 channels 1 samplespersec 16000 alignment 2 bytespersec 32000", $sb, 256, [IntPtr]::Zero)
[void][OmniWinMM]::mciSendString("record omnirec", $sb, 256, [IntPtr]::Zero)
Start-Sleep -Milliseconds $ms
[void][OmniWinMM]::mciSendString("stop omnirec", $sb, 256, [IntPtr]::Zero)
[void][OmniWinMM]::mciSendString("save omnirec \`"$OutWav\`"", $sb, 256, [IntPtr]::Zero)
[void][OmniWinMM]::mciSendString("close omnirec", $sb, 256, [IntPtr]::Zero)
Write-Output "OK"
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

  // Strip Whisper brackets like [Musik], (Stille), [BLANK_AUDIO] and optional wake words
  const clean = transcript
    .replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')
    .replace(/["'„“‚‘]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^(?:hey\s+)?(?:omnigrid|omni|grid|bot)[,:\s]+/i, '')
    .replace(/[.!?,;:]+$/g, '')
    .trim();

  if (!clean) return { intent: 'empty', transcript };

  // 1. BAN: "ban lyrrics", "bann lyrrics", "banne lyrrics", "pan pixel queen", "permbann ..."
  const banMatch = clean.match(/^(?:perm(?:a)?\s*)?(?:ban|bann|banne|bannen|bahn|pan|band|ben)\s+(?:bitte\s+|den\s+|die\s+|user\s+)?@?([^\s]+(?:\s+[^\s]+){0,2})$/i);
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
  const unbanMatch = clean.match(/^(?:unban|unbann|unpan|entbann|entbanne|entbannen)\s+@?([^\s]+(?:\s+[^\s]+){0,2})$/i);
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

  // 3. TIMEOUT: "timeout lyrrics 5 minuten", "time out pixel queen 10 min"
  const toMatch = clean.match(/^(?:time\s*[- ]?\s*out|timeout|dein\s*out|taimout|stumm|mute)\s+@?(.+)$/i);
  if (toMatch) {
    const rest = toMatch[1].trim();
    const durIdx = rest.search(/\d+\s*(?:sekund\w*|sec\w*|s\b|minut\w*|min\w*|m\b|stund\w*|hour\w*|h\b)/i);
    const rawUser = (durIdx > 0 ? rest.slice(0, durIdx) : rest).replace(/\s+für\s*$/i, '').trim();
    const durPart = durIdx > 0 ? rest.slice(durIdx) : '';
    const spokenTarget = rawUser.replace(/\s+/g, '');
    const resolved = resolveChatterName(spokenTarget, recentUsers);
    const durationSec = parseDurationSeconds(durPart);
    return {
      intent: 'timeout',
      transcript,
      rawTarget: rawUser,
      targetUser: resolved.username,
      durationSec,
      matchedFromChat: resolved.matchedFromChat,
      confidence: resolved.confidence
    };
  }

  // 4. SHOUTOUT: "shoutout max", "so max", "shout out an pixel queen"
  const soMatch = clean.match(/^(?:shout\s*[- ]?\s*out|schaut\s*out|schau\s*dort|so)\s+(?:an\s+|für\s+|for\s+)?@?([^\s]+(?:\s+[^\s]+){0,2})$/i);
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
  if (/^(?:mach\s+einen?\s+|erstelle?\s+einen?\s+)?(?:clip|klipp|klip|klick|highlight)\b/i.test(clean)) {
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

  async listInputDevices() {
    if (process.platform !== 'darwin') {
      return [];
    }
    try {
      const binPath = await this.ensureMacHelper();
      return await new Promise((resolve) => {
        const p = spawn(binPath, ['--list-mics'], { stdio: ['ignore', 'pipe', 'pipe'] });
        let out = '';
        const timer = setTimeout(() => {
          try { p.kill('SIGKILL'); } catch (e) {}
          resolve([]);
        }, 4000);
        p.stdout.on('data', (d) => (out += d.toString()));
        p.on('close', () => {
          clearTimeout(timer);
          try {
            const arr = JSON.parse(out.trim() || '[]');
            resolve(Array.isArray(arr) ? arr : []);
          } catch (e) {
            resolve([]);
          }
        });
        p.on('error', () => {
          clearTimeout(timer);
          resolve([]);
        });
      });
    } catch (e) {
      return [];
    }
  }

  getModelsDir() {
    const dir = path.join(this.getVoiceDir(), 'models');
    try { fs.mkdirSync(dir, { recursive: true }); } catch (e) {}
    return dir;
  }

  findWhisperBinary() {
    const bundledDir = path.join(__dirname, '..', 'bin', 'whisper');
    const candidates = process.platform === 'win32'
      ? [
          path.join(bundledDir, 'whisper-cli.exe'),
          path.join(bundledDir, 'main.exe'),
          path.join(this.getVoiceDir(), 'whisper-cli.exe')
        ]
      : [
          path.join(bundledDir, 'whisper-cli'),
          '/opt/homebrew/bin/whisper-cli',
          '/usr/local/bin/whisper-cli',
          path.join(this.getVoiceDir(), 'whisper-cli')
        ];
    for (const c of candidates) {
      if (c.includes(path.sep) && fs.existsSync(c)) return c;
    }
    return '';
  }

  findWhisperModel() {
    const dir = this.getModelsDir();
    const order = ['ggml-small.bin', 'ggml-medium.bin', 'ggml-base.bin', 'ggml-tiny.bin'];
    for (const name of order) {
      const full = path.join(dir, name);
      try {
        if (fs.existsSync(full) && fs.statSync(full).size > 20 * 1024 * 1024) {
          return { modelPath: full, modelName: name };
        }
      } catch (e) {}
    }
    return { modelPath: '', modelName: '' };
  }

  getWhisperStatus() {
    const binPath = this.findWhisperBinary();
    const { modelPath, modelName } = this.findWhisperModel();
    return {
      available: Boolean(binPath && modelPath),
      hasBinary: Boolean(binPath),
      hasModel: Boolean(modelPath),
      binPath,
      modelPath,
      modelName
    };
  }

  downloadWhisperModel(modelName = 'ggml-small.bin', onProgress = null) {
    const safeName = ['ggml-tiny.bin', 'ggml-base.bin', 'ggml-small.bin'].includes(modelName)
      ? modelName
      : 'ggml-small.bin';
    const destPath = path.join(this.getModelsDir(), safeName);
    const partPath = destPath + '.part';
    const url = `https://huggingface.co/ggerganov/whisper.cpp/resolve/main/${safeName}`;

    return new Promise((resolve, reject) => {
      const fetchFollow = (targetUrl, redirects = 0) => {
        if (redirects > 6) return reject(new Error('Zu viele Weiterleitungen beim Modell-Download.'));
        const req = https.get(targetUrl, { headers: { 'User-Agent': 'OmniGridStudio/1.0' } }, (res) => {
          if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
            res.resume();
            return fetchFollow(res.headers.location, redirects + 1);
          }
          if (res.statusCode !== 200) {
            res.resume();
            return reject(new Error(`Modell-Download fehlgeschlagen (HTTP ${res.statusCode})`));
          }
          const total = parseInt(res.headers['content-length'] || '0', 10) || 0;
          let received = 0;
          let lastPct = -1;
          const out = fs.createWriteStream(partPath);
          res.on('data', (chunk) => {
            received += chunk.length;
            if (total > 0 && typeof onProgress === 'function') {
              const pct = Math.min(100, Math.round((received / total) * 100));
              if (pct !== lastPct) {
                lastPct = pct;
                onProgress({ percent: pct, received, total, modelName: safeName });
              }
            }
          });
          res.pipe(out);
          out.on('finish', () => {
            out.close(() => {
              try {
                if (fs.existsSync(destPath)) fs.unlinkSync(destPath);
                fs.renameSync(partPath, destPath);
                resolve({ ok: true, modelPath: destPath, modelName: safeName });
              } catch (e) {
                reject(e);
              }
            });
          });
          out.on('error', (err) => {
            try { fs.unlinkSync(partPath); } catch (e) {}
            reject(err);
          });
        });
        req.on('error', (err) => {
          try { fs.unlinkSync(partPath); } catch (e) {}
          reject(err);
        });
      };
      fetchFollow(url);
    });
  }

  async listenOnce(opts = {}) {
    if (this.listening) {
      return { ok: false, error: 'Mikrofon hört bereits zu.' };
    }
    const seconds = Math.max(2, Math.min(12, Number(opts.durationSec || 5.5)));
    const locale = String(opts.locale || 'de-DE');
    const deviceUid = String(opts.deviceUid || '').trim();
    const preferredEngine = String(opts.engine || 'auto').toLowerCase();
    const hints = Array.isArray(opts.hints) ? opts.hints.filter(Boolean).slice(0, 60) : [];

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

        const ws = this.getWhisperStatus();
        const useWhisper = ws.available && preferredEngine !== 'apple';

        if (useWhisper) {
          const wavPath = path.join(this.getVoiceDir(), `cmd-${Date.now()}.wav`);
          const recRes = await new Promise((resolve) => {
            let settled = false;
            const finish = (r) => {
              if (settled) return;
              settled = true;
              clearTimeout(watchdog);
              this.activeChild = null;
              resolve(r);
            };
            const child = spawn(binPath, ['--record-wav', wavPath], {
              stdio: ['ignore', 'pipe', 'pipe'],
              env: {
                ...process.env,
                OMNIGRID_VOICE_SECONDS: String(seconds),
                OMNIGRID_VOICE_MIC_UID: deviceUid
              }
            });
            this.activeChild = child;
            let stderr = '';
            const watchdog = setTimeout(() => {
              try { child.kill('SIGKILL'); } catch (e) {}
              finish({ ok: false, error: 'Zeitüberschreitung bei Mikrofon-Aufnahme.' });
            }, Math.round((seconds + 4.5) * 1000));
            child.stderr.on('data', (d) => (stderr += d.toString()));
            child.on('close', (code, signal) => {
              if (code !== 0) {
                let errMsg = stderr.trim();
                if (stderr.includes('MIC_PERMISSION_DENIED')) {
                  errMsg = 'macOS Mikrofon-Zugriff verweigert (Systemeinstellungen → Datenschutz & Sicherheit → Mikrofon → OmniGrid Studio erlauben).';
                } else if (stderr.includes('NO_MIC_INPUT_DEVICE')) {
                  errMsg = 'Kein aktives Mikrofon-Eingabegerät gefunden (macOS Toneingabe prüfen).';
                } else if (stderr.includes('ZERO_AUDIO_SIGNAL')) {
                  errMsg = `Kein Mikrofon-Pegel empfangen (${stderr.trim().replace(/^ERR:ZERO_AUDIO_SIGNAL:?/, '')}) — Mikrofon gemutet oder falsches Gerät gewählt?`;
                } else if (signal === 'SIGABRT' || signal === 'SIGKILL') {
                  errMsg = `Mikrofon-Aufnahme beendet (${signal}).`;
                } else if (!errMsg) {
                  errMsg = `Mikrofon-Aufnahme fehlgeschlagen (Code ${code})`;
                }
                return finish({ ok: false, error: errMsg });
              }
              return finish({ ok: true });
            });
            child.on('error', (err) => finish({ ok: false, error: err.message }));
          });

          if (!recRes.ok) {
            try { if (fs.existsSync(wavPath)) fs.unlinkSync(wavPath); } catch (e) {}
            this.listening = false;
            return recRes;
          }

          const langCode = locale.toLowerCase().startsWith('en') ? 'en' : 'de';
          const baseKeywords = ['Ban', 'Unban', 'Timeout', 'Shoutout', 'Clip', 'Marker', 'Hype', 'Song', 'Szene'];
          const promptText = [...baseKeywords, ...hints].slice(0, 45).join(', ');
          const whRes = await new Promise((resolve) => {
            let settled = false;
            const finish = (r) => {
              if (settled) return;
              settled = true;
              clearTimeout(wTimer);
              this.activeChild = null;
              resolve(r);
            };
            const args = [
              '-m', ws.modelPath,
              '-f', wavPath,
              '-l', langCode,
              '-nt',
              '--no-prints',
              '-t', '4',
              '--prompt', promptText
            ];
            const p = spawn(ws.binPath, args, { stdio: ['ignore', 'pipe', 'pipe'] });
            this.activeChild = p;
            let stdout = '';
            let stderr = '';
            const wTimer = setTimeout(() => {
              try { p.kill('SIGKILL'); } catch (e) {}
              finish({ ok: false, error: 'Whisper-Transkription Zeitüberschreitung.' });
            }, 15000);
            p.stdout.on('data', (d) => (stdout += d.toString()));
            p.stderr.on('data', (d) => (stderr += d.toString()));
            p.on('close', (code) => {
              if (code !== 0) {
                return finish({ ok: false, error: stderr.trim() || `Whisper beendet (Code ${code})` });
              }
              const cleaned = stdout
                .replace(/\r/g, '\n')
                .split('\n')
                .map((l) => l.trim())
                .filter(Boolean)
                .join(' ')
                .trim();
              return finish({ ok: true, transcript: cleaned, engine: 'whisper' });
            });
            p.on('error', (err) => finish({ ok: false, error: err.message }));
          });
          try { if (fs.existsSync(wavPath)) fs.unlinkSync(wavPath); } catch (e) {}
          this.listening = false;
          return whRes;
        }

        // Fallback: Apple Speech with contextualStrings hints
        return await new Promise((resolve) => {
          let settled = false;
          const finish = (res) => {
            if (settled) return;
            settled = true;
            clearTimeout(watchdog);
            this.activeChild = null;
            this.listening = false;
            resolve(res);
          };
          const child = spawn(binPath, [], {
            stdio: ['ignore', 'pipe', 'pipe'],
            env: {
              ...process.env,
              OMNIGRID_VOICE_LOCALE: locale,
              OMNIGRID_VOICE_SECONDS: String(seconds),
              OMNIGRID_VOICE_MIC_UID: deviceUid,
              OMNIGRID_VOICE_HINTS: ['Ban', 'Timeout', 'Shoutout', 'Clip', 'Marker', 'Szene', ...hints].join(',')
            }
          });
          this.activeChild = child;
          let stdout = '';
          let stderr = '';
          const watchdog = setTimeout(() => {
            try { child.kill('SIGKILL'); } catch (e) {}
            const partial = stdout.trim();
            if (partial) return finish({ ok: true, transcript: partial, engine: 'apple' });
            finish({ ok: false, error: 'Zeitüberschreitung beim Mikrofon — bitte anderes Mikrofon wählen oder nochmal versuchen.' });
          }, Math.round((seconds + 4.5) * 1000));
          child.stdout.on('data', (d) => (stdout += d.toString()));
          child.stderr.on('data', (d) => (stderr += d.toString()));
          child.on('close', (code, signal) => {
            if (code !== 0) {
              let errMsg = stderr.trim();
              if (stderr.includes('MIC_PERMISSION_DENIED')) {
                errMsg = 'macOS Mikrofon-Zugriff verweigert (Systemeinstellungen → Datenschutz & Sicherheit → Mikrofon → OmniGrid Studio erlauben).';
              } else if (stderr.includes('SPEECH_PERMISSION_DENIED')) {
                errMsg = 'macOS Spracherkennung nicht erlaubt (Systemeinstellungen → Datenschutz & Sicherheit → Spracherkennung → OmniGrid Studio erlauben).';
              } else if (stderr.includes('NO_MIC_INPUT_DEVICE')) {
                errMsg = 'Kein aktives Mikrofon-Eingabegerät gefunden (macOS Toneingabe prüfen).';
              } else if (stderr.includes('ZERO_AUDIO_SIGNAL')) {
                errMsg = `Kein Mikrofon-Pegel empfangen (${stderr.trim().replace(/^ERR:ZERO_AUDIO_SIGNAL:?/, '')}) — Mikrofon gemutet oder falsches Gerät gewählt?`;
              } else if (stderr.includes('SPEECH_FAIL:')) {
                errMsg = `Spracherkennung: ${stderr.trim().replace(/^ERR:SPEECH_FAIL:/, '')}`;
              } else if (signal === 'SIGABRT' || signal === 'SIGKILL') {
                errMsg = `macOS hat den Sprach-Helper beendet (${signal}). Bitte unter Systemeinstellungen → Datenschutz & Sicherheit → Mikrofon & Spracherkennung für OmniGrid Studio erlauben und App neu starten.`;
              } else if (!errMsg) {
                errMsg = `Spracherkennung beendet (Code ${code}${signal ? ', Signal ' + signal : ''})`;
              }
              return finish({ ok: false, error: errMsg });
            }
            return finish({ ok: true, transcript: stdout.trim(), engine: 'apple' });
          });
          child.on('error', (err) => {
            finish({ ok: false, error: err.message });
          });
        });
      }

      if (process.platform === 'win32') {
        const ws = this.getWhisperStatus();
        const useWhisper = ws.available && preferredEngine !== 'apple';

        if (useWhisper) {
          const wavPath = path.join(this.getVoiceDir(), `cmd-${Date.now()}.wav`);
          const psWavPath = path.join(this.getVoiceDir(), 'omnigrid_record_wav.ps1');
          fs.writeFileSync(psWavPath, WIN_PS_WAV_HELPER, 'utf8');
          const recRes = await new Promise((resolve) => {
            let settled = false;
            const finish = (r) => {
              if (settled) return;
              settled = true;
              clearTimeout(watchdog);
              this.activeChild = null;
              resolve(r);
            };
            const child = spawn(
              'powershell',
              ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-File', psWavPath, '-OutWav', wavPath],
              {
                stdio: ['ignore', 'pipe', 'pipe'],
                env: { ...process.env, OMNIGRID_VOICE_SECONDS: String(seconds) }
              }
            );
            this.activeChild = child;
            let stderr = '';
            const watchdog = setTimeout(() => {
              try { child.kill('SIGKILL'); } catch (e) {}
              finish({ ok: false, error: 'Zeitüberschreitung bei Windows Mikrofon-Aufnahme.' });
            }, Math.round((seconds + 5) * 1000));
            child.stderr.on('data', (d) => (stderr += d.toString()));
            child.on('close', (code) => {
              if (code !== 0 || !fs.existsSync(wavPath)) {
                return finish({ ok: false, error: stderr.trim() || `Mikrofon-Aufnahme fehlgeschlagen (Code ${code})` });
              }
              return finish({ ok: true });
            });
            child.on('error', (err) => finish({ ok: false, error: err.message }));
          });

          if (!recRes.ok) {
            try { if (fs.existsSync(wavPath)) fs.unlinkSync(wavPath); } catch (e) {}
            this.listening = false;
            return recRes;
          }

          const langCode = locale.toLowerCase().startsWith('en') ? 'en' : 'de';
          const baseKeywords = ['Ban', 'Unban', 'Timeout', 'Shoutout', 'Clip', 'Marker', 'Hype', 'Song', 'Szene'];
          const promptText = [...baseKeywords, ...hints].slice(0, 45).join(', ');
          const whRes = await new Promise((resolve) => {
            let settled = false;
            const finish = (r) => {
              if (settled) return;
              settled = true;
              clearTimeout(wTimer);
              this.activeChild = null;
              resolve(r);
            };
            const p = spawn(
              ws.binPath,
              ['-m', ws.modelPath, '-f', wavPath, '-l', langCode, '-nt', '--no-prints', '-t', '4', '--prompt', promptText],
              { stdio: ['ignore', 'pipe', 'pipe'], cwd: path.dirname(ws.binPath) }
            );
            this.activeChild = p;
            let stdout = '';
            let stderr = '';
            const wTimer = setTimeout(() => {
              try { p.kill('SIGKILL'); } catch (e) {}
              finish({ ok: false, error: 'Whisper-Transkription Zeitüberschreitung.' });
            }, 20000);
            p.stdout.on('data', (d) => (stdout += d.toString()));
            p.stderr.on('data', (d) => (stderr += d.toString()));
            p.on('close', (code) => {
              if (code !== 0) {
                return finish({ ok: false, error: stderr.trim() || `Whisper beendet (Code ${code})` });
              }
              const cleaned = stdout
                .replace(/\r/g, '\n')
                .split('\n')
                .map((l) => l.trim())
                .filter(Boolean)
                .join(' ')
                .trim();
              return finish({ ok: true, transcript: cleaned, engine: 'whisper' });
            });
            p.on('error', (err) => finish({ ok: false, error: err.message }));
          });
          try { if (fs.existsSync(wavPath)) fs.unlinkSync(wavPath); } catch (e) {}
          this.listening = false;
          return whRes;
        }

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
            resolve({ ok: true, transcript: stdout.trim(), stderr: stderr.trim(), engine: 'windows' });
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
