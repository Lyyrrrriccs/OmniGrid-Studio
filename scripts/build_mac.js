const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { stampProjectVersion } = require('./bump_version');

const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const appName = 'OmniGridStudio.app';
const targetApp = path.join(distDir, appName);
const electronApp = path.join(rootDir, 'node_modules', 'electron', 'dist', 'Electron.app');
const appVersion = stampProjectVersion();
const plistBundleVersion = appVersion.replace(/[^0-9.]/g, '.');

console.log(`⚡ Building OmniGridStudio.app v${appVersion} for macOS...`);

fs.rmSync(targetApp, { recursive: true, force: true });
fs.rmSync(path.join(distDir, 'OmniStreamChat.app'), { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

execSync(`cp -R "${electronApp}" "${targetApp}"`);

const resourcesAppDir = path.join(targetApp, 'Contents', 'Resources', 'app');
fs.mkdirSync(resourcesAppDir, { recursive: true });

fs.copyFileSync(path.join(rootDir, 'package.json'), path.join(resourcesAppDir, 'package.json'));
for (const docFile of ['ANLEITUNG.md', 'GUIDE.md', 'README.de.md', 'README.md', 'CHANGELOG.md', 'PRIVACY.md']) {
  const srcDoc = path.join(rootDir, docFile);
  if (fs.existsSync(srcDoc)) {
    fs.copyFileSync(srcDoc, path.join(resourcesAppDir, docFile));
  }
}
execSync(`cp -R "${path.join(rootDir, 'src')}" "${path.join(resourcesAppDir, 'src')}"`);
if (fs.existsSync(path.join(rootDir, 'assets'))) {
  execSync(`cp -R "${path.join(rootDir, 'assets')}" "${path.join(resourcesAppDir, 'assets')}"`);
}
// Bundle native Apple Vision selfie segmentation + face landmark helper (100% local)
function bundleSelfieVisionMac() {
  const binDir = path.join(resourcesAppDir, 'bin');
  const destBin = path.join(binDir, 'selfie-vision');
  const swiftSrc = path.join(rootDir, 'src', 'native', 'selfie_vision.swift');
  const prebuiltBin = path.join(rootDir, 'bin', 'selfie-vision');
  fs.mkdirSync(binDir, { recursive: true });
  try {
    if (fs.existsSync(swiftSrc) && fs.existsSync('/usr/bin/swiftc')) {
      fs.mkdirSync(path.join(rootDir, 'bin'), { recursive: true });
      fs.mkdirSync('/tmp/clang-modcache', { recursive: true });
      fs.mkdirSync('/tmp/swift-modcache', { recursive: true });
      execSync(
        `CLANG_MODULE_CACHE_PATH=/tmp/clang-modcache /usr/bin/swiftc -module-cache-path /tmp/swift-modcache -O "${swiftSrc}" -o "${prebuiltBin}" -framework Foundation -framework AppKit -framework Vision -framework CoreImage`
      );
    }
  } catch (e) {
    console.warn('Selfie-Vision compile notice:', e.message);
  }
  if (fs.existsSync(prebuiltBin)) {
    fs.copyFileSync(prebuiltBin, destBin);
    fs.chmodSync(destBin, 0o755);
    console.log('🪄 Bundled native selfie-vision helper into app bundle.');
  }
}
// Selfie-Vision bundling paused while Selfie -> Avatar feature is parked for refinement
// bundleSelfieVisionMac();
const icnsSrc = path.join(rootDir, 'assets', 'icon.icns');
if (fs.existsSync(icnsSrc)) {
  fs.copyFileSync(icnsSrc, path.join(targetApp, 'Contents', 'Resources', 'OmniGridStudio.icns'));
}

// Copy production node_modules (ws, tiktok-live-connector) into bundle
const nmDest = path.join(resourcesAppDir, 'node_modules');
fs.mkdirSync(nmDest, { recursive: true });
for (const entry of fs.readdirSync(path.join(rootDir, 'node_modules'))) {
  if (entry === 'electron' || entry === '.bin' || entry === '.cache') continue;
  execSync(`cp -R "${path.join(rootDir, 'node_modules', entry)}" "${path.join(nmDest, entry)}"`);
}

// Bundle standalone whisper-cli + transitive non-system dylibs (zero Homebrew required for end users!)
function bundleWhisperMac() {
  const candidates = ['/opt/homebrew/bin/whisper-cli', '/usr/local/bin/whisper-cli'];
  const srcBin = candidates.find((p) => fs.existsSync(p));
  if (!srcBin) {
    console.log('ℹ️  whisper-cli not installed locally — skipping bundled Whisper binary.');
    return;
  }
  const destDir = path.join(resourcesAppDir, 'bin', 'whisper');
  fs.mkdirSync(destDir, { recursive: true });
  const destBin = path.join(destDir, 'whisper-cli');
  fs.copyFileSync(fs.realpathSync(srcBin), destBin);
  fs.chmodSync(destBin, 0o755);

  const searchDirs = [
    '/opt/homebrew/opt/whisper.cpp/lib',
    '/opt/homebrew/opt/ggml/lib',
    '/opt/homebrew/opt/libomp/lib',
    '/opt/homebrew/lib',
    '/usr/local/opt/whisper.cpp/lib',
    '/usr/local/opt/ggml/lib',
    '/usr/local/opt/libomp/lib',
    '/usr/local/lib'
  ].filter((d) => fs.existsSync(d));

  const copied = new Set();
  const queue = [destBin];

  const resolveDylib = (ref) => {
    if (ref.startsWith('/') && fs.existsSync(ref)) return ref;
    const base = path.basename(ref);
    for (const d of searchDirs) {
      const p = path.join(d, base);
      if (fs.existsSync(p)) return p;
    }
    return null;
  };

  while (queue.length) {
    const cur = queue.shift();
    let out = '';
    try {
      out = execSync(`otool -L "${cur}"`, { encoding: 'utf8' });
    } catch (e) {
      continue;
    }
    const lines = out.split('\n').slice(1);
    for (const line of lines) {
      const m = line.trim().match(/^([^\s]+)\s+\(/);
      if (!m) continue;
      const ref = m[1];
      if (ref.startsWith('/usr/lib/') || ref.startsWith('/System/Library/')) continue;
      const base = path.basename(ref);
      const srcLib = resolveDylib(ref);
      if (!srcLib) continue;
      const destLib = path.join(destDir, base);
      if (!copied.has(base)) {
        copied.add(base);
        fs.copyFileSync(fs.realpathSync(srcLib), destLib);
        fs.chmodSync(destLib, 0o755);
        try { execSync(`install_name_tool -id "@loader_path/${base}" "${destLib}"`); } catch (e) {}
        queue.push(destLib);
      }
      try { execSync(`install_name_tool -change "${ref}" "@loader_path/${base}" "${cur}"`); } catch (e) {}
    }
  }
  try { execSync(`install_name_tool -add_rpath "@executable_path" "${destBin}" 2>/dev/null || true`); } catch (e) {}
  console.log(`🧠 Bundled standalone whisper-cli (+ ${copied.size} dylibs) into app bundle.`);
}
// Whisper bundling temporarily paused while voice commands are shelved
// bundleWhisperMac();

const plistPath = path.join(targetApp, 'Contents', 'Info.plist');
const macosBinDir = path.join(targetApp, 'Contents', 'MacOS');
try {
  if (fs.existsSync(path.join(macosBinDir, 'Electron'))) {
    fs.renameSync(path.join(macosBinDir, 'Electron'), path.join(macosBinDir, 'OmniGridStudio'));
  }
  execSync(`/usr/libexec/PlistBuddy -c "Set :CFBundleExecutable OmniGridStudio" "${plistPath}"`);
  execSync(`/usr/libexec/PlistBuddy -c "Set :CFBundleName OmniGridStudio" "${plistPath}"`);
  execSync(`/usr/libexec/PlistBuddy -c "Set :CFBundleDisplayName OmniGrid Studio" "${plistPath}"`);
  execSync(`/usr/libexec/PlistBuddy -c "Set :CFBundleIdentifier app.omnigrid.studio" "${plistPath}"`);
  execSync(`/usr/libexec/PlistBuddy -c "Set :CFBundleShortVersionString ${appVersion}" "${plistPath}"`);
  execSync(`/usr/libexec/PlistBuddy -c "Set :CFBundleVersion ${plistBundleVersion}" "${plistPath}"`);
  execSync(`/usr/libexec/PlistBuddy -c "Set :CFBundleIconFile OmniGridStudio.icns" "${plistPath}"`);
  execSync(`/usr/libexec/PlistBuddy -c "Delete :NSAppleEventsUsageDescription" "${plistPath}" 2>/dev/null || true`);
  execSync(`/usr/libexec/PlistBuddy -c "Add :NSAppleEventsUsageDescription string 'OmniGrid Studio liest den aktuellen Spotify-Track fuer das OBS-Widget und !song.'" "${plistPath}"`);
  execSync(`/usr/libexec/PlistBuddy -c "Delete :NSLocalNetworkUsageDescription" "${plistPath}" 2>/dev/null || true`);
  execSync(`/usr/libexec/PlistBuddy -c "Add :NSLocalNetworkUsageDescription string 'OmniGrid Studio stellt den Tablet Companion und OBS-Overlays im lokalen Netzwerk bereit.'" "${plistPath}"`);
  execSync(`/usr/libexec/PlistBuddy -c "Delete :NSMicrophoneUsageDescription" "${plistPath}" 2>/dev/null || true`);
  execSync(`/usr/libexec/PlistBuddy -c "Add :NSMicrophoneUsageDescription string 'OmniGrid Studio nutzt dein Mikrofon lokal fuer Push-to-Talk Sprachbefehle (z. B. Ban, Timeout, Shoutout, Clip) ohne Cloud.'" "${plistPath}"`);
  execSync(`/usr/libexec/PlistBuddy -c "Delete :NSSpeechRecognitionUsageDescription" "${plistPath}" 2>/dev/null || true`);
  execSync(`/usr/libexec/PlistBuddy -c "Add :NSSpeechRecognitionUsageDescription string 'OmniGrid Studio nutzt die lokale macOS-Spracherkennung fuer Stream-Deck Sprachbefehle (100 % lokal auf deinem Mac).'" "${plistPath}"`);
  execSync(`/usr/libexec/PlistBuddy -c "Delete :NSCameraUsageDescription" "${plistPath}" 2>/dev/null || true`);
  execSync(`/usr/libexec/PlistBuddy -c "Add :NSCameraUsageDescription string 'OmniGrid Studio nutzt deine Webcam lokal fuer den Selfie-zu-Avatar Generator und den Teleprompter (100 % lokal ohne Cloud).'" "${plistPath}"`);
} catch (err) {
  console.warn('Plist notice:', err.message);
}

try {
  execSync(`codesign --force --deep --sign - "${targetApp}"`);
} catch (err) {
  console.warn('Codesign notice:', err.message);
}

// Create a direct symlink in the project root AND remove legacy shortcut
try {
  fs.rmSync(path.join(rootDir, 'OmniStreamChat.app'), { recursive: true, force: true });
  const rootShortcut = path.join(rootDir, 'OmniGridStudio.app');
  fs.rmSync(rootShortcut, { recursive: true, force: true });
  fs.symlinkSync(targetApp, rootShortcut);
} catch (e) {}

console.log(`✅ macOS App built (double-click without terminal): ${targetApp}`);
