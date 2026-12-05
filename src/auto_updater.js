const https = require('https');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { app, shell } = require('electron');

const GITHUB_OWNER = 'Lyyrrrriccs';
const GITHUB_REPO = 'OmniGrid-Studio';

function extractVersionToken(raw) {
  const m = String(raw || '').match(/\bv?(\d{4}\.\d{1,2}\.\d{1,2}[-.]\d{3,4}|\d+\.\d+\.\d+(?:[-.][0-9A-Za-z.]+)?)\b/i);
  return m ? m[1] : '';
}

function parseVersionParts(ver) {
  const clean = String(ver || '').trim().replace(/^v/i, '');
  if (!clean) return [];
  return clean.split(/[.\-_:\s]+/).map((n) => parseInt(n, 10) || 0);
}

function isNewerVersion(remote, current) {
  const r = parseVersionParts(remote);
  const c = parseVersionParts(current);
  const len = Math.max(r.length, c.length, 3);
  for (let i = 0; i < len; i++) {
    const rv = r[i] || 0;
    const cv = c[i] || 0;
    if (rv > cv) return true;
    if (rv < cv) return false;
  }
  return false;
}

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        headers: {
          'User-Agent': 'OmniGrid-Studio-Updater',
          Accept: 'application/vnd.github+json'
        }
      },
      (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          return resolve(fetchJson(res.headers.location));
        }
        let body = '';
        res.on('data', (c) => { body += c; });
        res.on('end', () => {
          if (res.statusCode === 404) {
            return resolve({ notFound: true });
          }
          if (res.statusCode < 200 || res.statusCode >= 300) {
            return reject(new Error(`GitHub API HTTP ${res.statusCode}`));
          }
          try {
            resolve(JSON.parse(body));
          } catch (e) {
            reject(e);
          }
        });
      }
    );
    req.on('error', reject);
    req.setTimeout(12000, () => req.destroy(new Error('GitHub Update-Check Timeout')));
  });
}

function fetchText(url, hops = 0) {
  if (hops > 6) return Promise.reject(new Error('Zu viele Weiterleitungen beim Update-Check'));
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        headers: {
          'User-Agent': 'OmniGrid-Studio-Updater',
          Accept: 'text/html,application/xhtml+xml'
        }
      },
      (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          const nextUrl = res.headers.location.startsWith('http')
            ? res.headers.location
            : new URL(res.headers.location, url).toString();
          return resolve(fetchText(nextUrl, hops + 1));
        }
        let body = '';
        res.on('data', (c) => {
          if (body.length < 131072) body += c;
        });
        res.on('end', () => {
          if (res.statusCode < 200 || res.statusCode >= 300) {
            return reject(new Error(`GitHub Web HTTP ${res.statusCode}`));
          }
          resolve({ html: body, finalUrl: url });
        });
      }
    );
    req.on('error', reject);
    req.setTimeout(12000, () => req.destroy(new Error('GitHub Web Update-Check Timeout')));
  });
}

async function fetchLatestReleaseWebFallback() {
  const latestUrl = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
  const { html, finalUrl } = await fetchText(latestUrl);
  const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
  const titleText = titleMatch ? titleMatch[1].trim() : '';
  const tagMatch = finalUrl.match(/\/releases\/tag\/([^/?#]+)/i);
  const tagName = tagMatch ? decodeURIComponent(tagMatch[1]) : 'latest-build';
  const timeMatch = html.match(/<relative-time[^>]*datetime="([^"]+)"/i);
  const publishedAt = timeMatch ? timeMatch[1].trim() : '';
  const assets = [
    {
      name: 'OmniGridStudio-macOS.zip',
      browser_download_url: `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest/download/OmniGridStudio-macOS.zip`,
      updated_at: publishedAt
    },
    {
      name: 'OmniGridStudio-Windows.zip',
      browser_download_url: `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest/download/OmniGridStudio-Windows.zip`,
      updated_at: publishedAt
    }
  ];
  return {
    tag_name: tagName,
    name: titleText,
    html_url: finalUrl || latestUrl,
    body: '',
    published_at: publishedAt,
    assets
  };
}

function downloadFile(url, destPath, onProgress, hops = 0) {
  if (hops > 8) return Promise.reject(new Error('Zu viele Weiterleitungen beim Download'));
  const partPath = `${destPath}.part`;
  return new Promise((resolve, reject) => {
    const reqHeaders = hops === 0
      ? { 'User-Agent': 'OmniGrid-Studio-Updater', Accept: 'application/octet-stream' }
      : { 'User-Agent': 'OmniGrid-Studio-Updater' };
    const req = https.get(url, { headers: reqHeaders }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return resolve(downloadFile(res.headers.location, destPath, onProgress, hops + 1));
      }
      if (res.statusCode < 200 || res.statusCode >= 300) {
        res.resume();
        return reject(new Error(`Download fehlgeschlagen (HTTP ${res.statusCode})`));
      }
      const totalBytes = parseInt(res.headers['content-length'] || '0', 10) || 0;
      let downloadedBytes = 0;
      let lastEmit = 0;
      const out = fs.createWriteStream(partPath);
      res.on('data', (chunk) => {
        downloadedBytes += chunk.length;
        const now = Date.now();
        if (onProgress && (now - lastEmit >= 250 || downloadedBytes === totalBytes)) {
          lastEmit = now;
          const percent = totalBytes > 0 ? Math.min(100, Math.round((downloadedBytes / totalBytes) * 100)) : 0;
          onProgress({ downloadedBytes, totalBytes, percent });
        }
      });
      res.pipe(out);
      out.on('finish', () => {
        out.close(() => {
          try {
            if (fs.existsSync(destPath)) fs.unlinkSync(destPath);
            fs.renameSync(partPath, destPath);
            resolve(destPath);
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
    req.setTimeout(120000, () => req.destroy(new Error('Download-Timeout (keine Daten seit 120s)')));
  });
}

function pickPlatformAsset(assets) {
  const list = Array.isArray(assets) ? assets : [];
  if (!list.length) return null;
  if (process.platform === 'darwin') {
    return (
      list.find((a) => /mac|darwin|osx/i.test(a.name) && /\.zip$/i.test(a.name)) ||
      list.find((a) => /mac|darwin|osx/i.test(a.name) && /\.dmg$/i.test(a.name)) ||
      list.find((a) => /\.zip$/i.test(a.name)) ||
      list.find((a) => /\.dmg$/i.test(a.name)) ||
      null
    );
  }
  if (process.platform === 'win32') {
    return (
      list.find((a) => /win/i.test(a.name) && /\.exe$/i.test(a.name)) ||
      list.find((a) => /win/i.test(a.name) && /\.zip$/i.test(a.name)) ||
      list.find((a) => /\.exe$/i.test(a.name)) ||
      list.find((a) => /\.zip$/i.test(a.name)) ||
      null
    );
  }
  return list[0] || null;
}

class GitHubAutoUpdater {
  constructor(onState) {
    this.onState = typeof onState === 'function' ? onState : () => {};
    this.state = {
      status: 'idle',
      currentVersion: app.getVersion(),
      latestVersion: '',
      releaseUrl: `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases`,
      releaseNotes: '',
      assetName: '',
      filePath: '',
      percent: 0,
      error: ''
    };
    this._checking = false;
    this._installing = false;
  }

  emit(patch = {}) {
    this.state = { ...this.state, ...patch };
    this.onState({ ...this.state });
    return { ...this.state };
  }

  getState() {
    return { ...this.state };
  }

  getLastInstalledMarker() {
    try {
      const markerPath = path.join(app.getPath('userData'), 'updates', 'last_installed.json');
      if (fs.existsSync(markerPath)) {
        return JSON.parse(fs.readFileSync(markerPath, 'utf8')) || {};
      }
    } catch (e) {}
    return {};
  }

  getLastDownloadedMarker() {
    try {
      const markerPath = path.join(app.getPath('userData'), 'updates', 'last_downloaded.json');
      if (fs.existsSync(markerPath)) {
        return JSON.parse(fs.readFileSync(markerPath, 'utf8')) || {};
      }
    } catch (e) {}
    return {};
  }

  getEffectiveCurrentVersion() {
    let best = String(app.getVersion() || '').trim();
    try {
      const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
      const pkgVer = String(pkg?.version || '').trim();
      if (pkgVer && (!best || isNewerVersion(pkgVer, best))) best = pkgVer;
    } catch (e) {}
    return best || app.getVersion();
  }

  getLocalBuildTimestamp() {
    const marker = this.getLastInstalledMarker();
    if (marker?.assetUpdatedAt) {
      const ts = Date.parse(marker.assetUpdatedAt);
      if (!Number.isNaN(ts)) return ts;
    }
    try {
      const pkgPath = path.join(__dirname, '..', 'package.json');
      const st = fs.statSync(pkgPath);
      return st.mtimeMs || 0;
    } catch (e) {
      return 0;
    }
  }

  async checkForUpdates({ autoDownload = true, forceDownload = false } = {}) {
    if (this._checking) return this.getState();
    this._checking = true;
    const currentVersion = this.getEffectiveCurrentVersion();
    this.emit({ status: 'checking', currentVersion, error: '', percent: 0 });

    try {
      // Rate-limit-free GitHub Web release check first (never consumes the 60/hr api.github.com quota)
      let rel = null;
      try {
        rel = await fetchLatestReleaseWebFallback();
      } catch (webErr) {
        const apiUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
        rel = await fetchJson(apiUrl);
        if (rel?.notFound) {
          const list = await fetchJson(`https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases?per_page=1`);
          rel = Array.isArray(list) && list[0] ? list[0] : { notFound: true };
        }
      }
      if (!rel || rel?.notFound) {
        return this.emit({ status: 'up-to-date', latestVersion: currentVersion, error: '' });
      }
      const rawTag = String(rel.tag_name || '');
      const rawName = String(rel.name || '');
      const detectedVer = extractVersionToken(rawTag) || extractVersionToken(rawName);
      const releaseUrl = rel.html_url || this.state.releaseUrl;
      const releaseNotes = String(rel.body || '').slice(0, 600);
      const asset = pickPlatformAsset(rel.assets);

      let hasUpdate = Boolean(forceDownload);
      let latestVersionLabel = detectedVer || currentVersion;

      if (!hasUpdate && detectedVer) {
        hasUpdate = isNewerVersion(detectedVer, currentVersion);
      } else if (!hasUpdate && asset && (asset.updated_at || rel.published_at)) {
        const remoteTs = Date.parse(asset.updated_at || rel.published_at);
        const localTs = this.getLocalBuildTimestamp();
        if (!Number.isNaN(remoteTs) && remoteTs > localTs + 120 * 1000) {
          hasUpdate = true;
          const dtf = new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Europe/Berlin',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false
          });
          const p = {};
          for (const part of dtf.formatToParts(new Date(remoteTs))) {
            if (part.type !== 'literal') p[part.type] = part.value;
          }
          latestVersionLabel = `${p.year}.${p.month}.${p.day}-${p.hour === '24' ? '00' : p.hour}${p.minute}`;
        }
      }

      if (!hasUpdate) {
        return this.emit({ status: 'up-to-date', latestVersion: latestVersionLabel, releaseUrl, error: '' });
      }

      if (!asset || !autoDownload) {
        return this.emit({
          status: 'available',
          latestVersion: latestVersionLabel,
          releaseUrl,
          releaseNotes,
          assetName: asset ? asset.name : '',
          error: ''
        });
      }

      const updatesDir = path.join(app.getPath('userData'), 'updates');
      fs.mkdirSync(updatesDir, { recursive: true });
      const destPath = path.join(updatesDir, asset.name);
      this._latestAssetUpdatedAt = asset.updated_at || rel.published_at || new Date().toISOString();
      this._latestVersionLabel = latestVersionLabel;
      this._latestTagName = rawTag;

      // Skip re-downloading ONLY if this exact version + asset is already downloaded intact on disk
      if (!forceDownload && fs.existsSync(destPath)) {
        const prevDl = this.getLastDownloadedMarker();
        let diskSize = 0;
        try { diskSize = fs.statSync(destPath).size; } catch (e) {}
        const sameVersion = latestVersionLabel
          ? prevDl.version === latestVersionLabel
          : Boolean(this._latestAssetUpdatedAt && prevDl.assetUpdatedAt === this._latestAssetUpdatedAt);
        if (
          diskSize > 1024 * 100 &&
          prevDl.assetName === asset.name &&
          prevDl.size === diskSize &&
          sameVersion
        ) {
          return this.emit({
            status: 'downloaded',
            latestVersion: latestVersionLabel,
            releaseUrl,
            releaseNotes,
            assetName: asset.name,
            filePath: destPath,
            percent: 100,
            error: ''
          });
        }
      }

      this.emit({
        status: 'downloading',
        latestVersion: latestVersionLabel,
        releaseUrl,
        releaseNotes,
        assetName: asset.name,
        percent: 0,
        error: ''
      });

      await downloadFile(asset.browser_download_url, destPath, (prog) => {
        this.emit({ status: 'downloading', percent: prog.percent });
      });

      try {
        const dlSize = fs.statSync(destPath).size;
        fs.writeFileSync(
          path.join(updatesDir, 'last_downloaded.json'),
          JSON.stringify({
            version: latestVersionLabel,
            tagName: rawTag,
            assetName: asset.name,
            assetUpdatedAt: this._latestAssetUpdatedAt,
            size: dlSize,
            downloadedAt: new Date().toISOString()
          }),
          'utf8'
        );
      } catch (e) {}

      return this.emit({
        status: 'downloaded',
        latestVersion: latestVersionLabel,
        releaseUrl,
        releaseNotes,
        assetName: asset.name,
        filePath: destPath,
        percent: 100,
        error: ''
      });
    } catch (err) {
      return this.emit({ status: 'error', error: err.message });
    } finally {
      this._checking = false;
    }
  }

  async installDownloadedUpdate() {
    if (this._installing) {
      return { ok: false, error: 'Installation läuft bereits…' };
    }
    const filePath = this.state.filePath;
    if (!filePath || !fs.existsSync(filePath)) {
      if (this.state.releaseUrl) await shell.openExternal(this.state.releaseUrl);
      return { ok: false, error: 'Keine heruntergeladene Update-Datei gefunden.' };
    }

    this._installing = true;
    this.emit({ status: 'installing', error: '' });
    try {
      return await this._runInstallDownloadedUpdate(filePath);
    } catch (err) {
      const msg = err?.message || String(err);
      this.emit({ status: 'error', error: `Update-Installation fehlgeschlagen: ${msg}` });
      return { ok: false, error: msg };
    } finally {
      this._installing = false;
    }
  }

  async _runInstallDownloadedUpdate(filePath) {

    try {
      const markerPath = path.join(app.getPath('userData'), 'updates', 'last_installed.json');
      fs.writeFileSync(
        markerPath,
        JSON.stringify({
          version: this._latestVersionLabel || this.state.latestVersion || '',
          tagName: this._latestTagName || '',
          assetName: this.state.assetName || path.basename(filePath),
          assetUpdatedAt: this._latestAssetUpdatedAt || new Date().toISOString(),
          installedAt: new Date().toISOString()
        }),
        'utf8'
      );
    } catch (e) {}

    const execMarker = '.app/Contents/MacOS/';
    if (process.platform === 'darwin' && /\.zip$/i.test(filePath) && process.execPath.includes(execMarker)) {
      let appBundlePath = process.execPath.slice(0, process.execPath.indexOf(execMarker) + 4);
      const extractDir = path.join(path.dirname(filePath), `extract-${Date.now()}`);
      fs.mkdirSync(extractDir, { recursive: true });

      await new Promise((resolve, reject) => {
        const p = spawn('ditto', ['-xk', filePath, extractDir]);
        p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`Entpacken fehlgeschlagen (Code ${code})`))));
        p.on('error', reject);
      });

      const entries = fs.readdirSync(extractDir);
      const appName = entries.find((e) => e.endsWith('.app'));
      if (!appName) {
        shell.showItemInFolder(filePath);
        return { ok: true, mode: 'finder' };
      }

      const newAppPath = path.resolve(extractDir, appName);
      if (!newAppPath.endsWith('.app') || !newAppPath.startsWith(path.resolve(extractDir) + path.sep)) {
        shell.showItemInFolder(filePath);
        return { ok: true, mode: 'finder' };
      }

      // Escape macOS Gatekeeper App Translocation (read-only mount!) by installing to /Applications or ~/Applications
      if (appBundlePath.includes('/AppTranslocation/')) {
        const homeApps = path.join(app.getPath('home'), 'Applications');
        try {
          fs.accessSync('/Applications', fs.constants.W_OK);
          appBundlePath = path.join('/Applications', appName);
        } catch (e) {
          fs.mkdirSync(homeApps, { recursive: true });
          appBundlePath = path.join(homeApps, appName);
        }
      }

      if (!appBundlePath.endsWith('.app')) {
        shell.showItemInFolder(newAppPath);
        return { ok: true, mode: 'finder' };
      }

      const swapLogPath = path.join(path.dirname(filePath), 'last_swap.log');
      const backupAppPath = path.join(extractDir, 'old-backup.app');
      const fallbackAppsDir = path.join(app.getPath('home'), 'Applications');
      const fallbackAppPath = path.join(fallbackAppsDir, appName);
      const swapScriptPath = path.join(extractDir, 'apply-update.sh');
      const swapScriptBody = [
        '#!/bin/sh',
        'exec >"$OMNIGRID_SWAP_LOG" 2>&1',
        'PID="$OMNIGRID_PID"',
        'TARGET_APP="$OMNIGRID_APP_BUNDLE"',
        'NEW_APP="$OMNIGRID_NEW_APP"',
        'BACKUP_APP="$OMNIGRID_BACKUP_APP"',
        'FALLBACK_DIR="$OMNIGRID_FALLBACK_DIR"',
        'FALLBACK_APP="$OMNIGRID_FALLBACK_APP"',
        'echo "[OmniGrid Updater] Waiting for PID $PID to exit..."',
        'i=0',
        'while kill -0 "$PID" 2>/dev/null && [ "$i" -lt 60 ]; do sleep 0.25; i=$((i+1)); done',
        'sleep 0.4',
        'xattr -dr com.apple.quarantine "$NEW_APP" 2>/dev/null || true',
        'SWAPPED=0',
        'if [ -d "$TARGET_APP" ]; then',
        '  rm -rf -- "$BACKUP_APP" 2>/dev/null || true',
        '  if mv -- "$TARGET_APP" "$BACKUP_APP" 2>/dev/null; then',
        '    if mv -- "$NEW_APP" "$TARGET_APP" 2>/dev/null || ditto -- "$NEW_APP" "$TARGET_APP" 2>/dev/null; then',
        '      rm -rf -- "$BACKUP_APP" 2>/dev/null || true',
        '      SWAPPED=1',
        '    else',
        '      mv -- "$BACKUP_APP" "$TARGET_APP" 2>/dev/null || true',
        '    fi',
        '  else',
        '    echo "[OmniGrid Updater] Direct move failed, trying ditto overwrite..."',
        '    if rm -rf -- "$TARGET_APP" 2>/dev/null && (mv -- "$NEW_APP" "$TARGET_APP" 2>/dev/null || ditto -- "$NEW_APP" "$TARGET_APP" 2>/dev/null); then',
        '      SWAPPED=1',
        '    fi',
        '  fi',
        'else',
        '  if mv -- "$NEW_APP" "$TARGET_APP" 2>/dev/null || ditto -- "$NEW_APP" "$TARGET_APP" 2>/dev/null; then',
        '    SWAPPED=1',
        '  fi',
        'fi',
        'if [ "$SWAPPED" -eq 1 ]; then',
        '  echo "[OmniGrid Updater] Swap succeeded: $TARGET_APP"',
        '  xattr -dr com.apple.quarantine "$TARGET_APP" 2>/dev/null || true',
        '  open -n "$TARGET_APP"',
        'else',
        '  echo "[OmniGrid Updater] Target not writable ($TARGET_APP), falling back to $FALLBACK_APP"',
        '  mkdir -p "$FALLBACK_DIR" 2>/dev/null || true',
        '  rm -rf -- "$FALLBACK_APP" 2>/dev/null || true',
        '  if mv -- "$NEW_APP" "$FALLBACK_APP" 2>/dev/null || ditto -- "$NEW_APP" "$FALLBACK_APP" 2>/dev/null; then',
        '    xattr -dr com.apple.quarantine "$FALLBACK_APP" 2>/dev/null || true',
        '    open -n "$FALLBACK_APP"',
        '    open -R "$FALLBACK_APP"',
        '  else',
        '    open -R "$NEW_APP"',
        '  fi',
        'fi',
        ''
      ].join('\n');
      fs.writeFileSync(swapScriptPath, swapScriptBody, { encoding: 'utf8', mode: 0o700 });
      const child = spawn('/bin/sh', [swapScriptPath], {
        detached: true,
        stdio: 'ignore',
        env: {
          ...process.env,
          OMNIGRID_APP_BUNDLE: appBundlePath,
          OMNIGRID_NEW_APP: newAppPath,
          OMNIGRID_BACKUP_APP: backupAppPath,
          OMNIGRID_FALLBACK_DIR: fallbackAppsDir,
          OMNIGRID_FALLBACK_APP: fallbackAppPath,
          OMNIGRID_SWAP_LOG: swapLogPath,
          OMNIGRID_PID: String(process.pid)
        }
      });
      child.unref();
      app.quit();
      return { ok: true, mode: 'relaunch' };
    }

    if (process.platform === 'win32' && /\.zip$/i.test(filePath) && !/electron\.exe$/i.test(process.execPath)) {
      const appDir = path.dirname(process.execPath);
      const exePath = process.execPath;
      const extractDir = path.join(path.dirname(filePath), `extract-${Date.now()}`);
      const psScript = path.join(path.dirname(filePath), `apply-update-${Date.now()}.ps1`);
      const psBody = [
        `Wait-Process -Id ${process.pid} -ErrorAction SilentlyContinue`,
        'Start-Sleep -Milliseconds 600',
        `Expand-Archive -Path '${filePath.replace(/'/g, "''")}' -DestinationPath '${extractDir.replace(/'/g, "''")}' -Force`,
        `Copy-Item -Path '${extractDir.replace(/'/g, "''")}\\*' -Destination '${appDir.replace(/'/g, "''")}' -Recurse -Force`,
        `Start-Process -FilePath '${exePath.replace(/'/g, "''")}'`
      ].join('\r\n');
      fs.writeFileSync(psScript, psBody, 'utf8');
      const child = spawn('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-File', psScript], {
        detached: true,
        stdio: 'ignore'
      });
      child.unref();
      app.quit();
      return { ok: true, mode: 'relaunch' };
    }

    await shell.openPath(filePath);
    return { ok: true, mode: 'opened' };
  }
}

module.exports = { GitHubAutoUpdater };
