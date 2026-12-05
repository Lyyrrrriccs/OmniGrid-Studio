const { exec, execFile } = require('child_process');
const { EventEmitter } = require('events');
const fs = require('fs');
const os = require('os');
const path = require('path');
const https = require('https');

const MAC_MR_HELPER_SRC = `#import <Foundation/Foundation.h>
#import <dlfcn.h>

typedef void (*MRGetNowPlayingInfoFn)(dispatch_queue_t, void (^)(NSDictionary *));
typedef void (*MRGetNowPlayingClientFn)(dispatch_queue_t, void (^)(id));
typedef NSString *(*MRClientGetBundleIdFn)(id);
typedef NSString *(*MRClientGetDisplayNameFn)(id);
typedef Boolean (*MRSendCommandFn)(int, id);

int main(int argc, char **argv) {
  @autoreleasepool {
    void *h = dlopen("/System/Library/PrivateFrameworks/MediaRemote.framework/MediaRemote", RTLD_LAZY);
    if (!h) return 1;
    if (argc > 1) {
      MRGetNowPlayingClientFn getClient = (MRGetNowPlayingClientFn)dlsym(h, "MRMediaRemoteGetNowPlayingClient");
      MRClientGetBundleIdFn getBid = (MRClientGetBundleIdFn)dlsym(h, "MRNowPlayingClientGetBundleIdentifier");
      MRClientGetDisplayNameFn getName = (MRClientGetDisplayNameFn)dlsym(h, "MRNowPlayingClientGetDisplayName");
      MRSendCommandFn sendCmd = (MRSendCommandFn)dlsym(h, "MRMediaRemoteSendCommand");
      if (!sendCmd || !getClient) return 1;
      NSString *arg = [NSString stringWithUTF8String:argv[1]];
      int cmd = -1;
      if ([arg isEqualToString:@"playpause"]) cmd = 2;
      else if ([arg isEqualToString:@"next"]) cmd = 4;
      else if ([arg isEqualToString:@"previous"]) cmd = 5;
      if (cmd < 0) return 1;
      getClient(dispatch_get_main_queue(), ^(id client) {
        NSString *bid = (client && getBid) ? [(getBid(client) ?: @"") lowercaseString] : @"";
        NSString *dname = (client && getName) ? [(getName(client) ?: @"") lowercaseString] : @"";
        BOOL isMusicApp = (
          [bid containsString:@"spotify"] || [bid containsString:@"amazon"] ||
          [bid containsString:@"com.apple.music"] || [bid containsString:@"com.apple.itunes"] ||
          [bid containsString:@"tidal"] || [bid containsString:@"deezer"] || [bid containsString:@"youtube"] ||
          [bid containsString:@"chrome"] || [bid containsString:@"safari"] || [bid containsString:@"firefox"] ||
          [bid containsString:@"brave"] || [bid containsString:@"edge"] || [bid containsString:@"arc"] ||
          [bid containsString:@"opera"] || [bid containsString:@"vivaldi"] || [bid containsString:@"webkit"] ||
          [dname isEqualToString:@"music"] || [dname containsString:@"spotify"] || [dname containsString:@"amazon music"] ||
          [dname containsString:@"youtube"] || [dname containsString:@"chrome"] || [dname containsString:@"safari"] ||
          [dname containsString:@"firefox"] || [dname containsString:@"brave"] || [dname containsString:@"edge"] || [dname containsString:@"arc"]
        );
        if (!isMusicApp) {
          exit(2);
        }
        sendCmd(cmd, nil);
        usleep(120000);
        exit(0);
      });
      dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 1500 * NSEC_PER_MSEC), dispatch_get_main_queue(), ^{ exit(2); });
      dispatch_main();
    }

    MRGetNowPlayingInfoFn getInfo = (MRGetNowPlayingInfoFn)dlsym(h, "MRMediaRemoteGetNowPlayingInfo");
    MRGetNowPlayingClientFn getClient = (MRGetNowPlayingClientFn)dlsym(h, "MRMediaRemoteGetNowPlayingClient");
    MRClientGetBundleIdFn getBid = (MRClientGetBundleIdFn)dlsym(h, "MRNowPlayingClientGetBundleIdentifier");
    MRClientGetDisplayNameFn getName = (MRClientGetDisplayNameFn)dlsym(h, "MRNowPlayingClientGetDisplayName");
    if (!getInfo || !getClient) return 1;

    getClient(dispatch_get_main_queue(), ^(id client) {
      NSString *bid = (client && getBid) ? (getBid(client) ?: @"") : @"";
      NSString *dname = (client && getName) ? (getName(client) ?: @"") : @"";
      getInfo(dispatch_get_main_queue(), ^(NSDictionary *info) {
        NSString *title = info[@"kMRMediaRemoteNowPlayingInfoTitle"] ?: @"";
        NSString *artist = info[@"kMRMediaRemoteNowPlayingInfoArtist"] ?: @"";
        NSString *album = info[@"kMRMediaRemoteNowPlayingInfoAlbum"] ?: @"";
        NSNumber *rate = info[@"kMRMediaRemoteNowPlayingInfoPlaybackRate"];
        NSNumber *dur = info[@"kMRMediaRemoteNowPlayingInfoDuration"];
        BOOL playing = rate ? ([rate doubleValue] > 0.0) : NO;
        double durationSec = dur ? [dur doubleValue] : 0.0;
        NSDictionary *out = @{
          @"bundleId": bid,
          @"appName": dname,
          @"title": title,
          @"artist": artist,
          @"album": album,
          @"duration": @(durationSec),
          @"playing": @(playing)
        };
        NSData *json = [NSJSONSerialization dataWithJSONObject:out options:0 error:nil];
        if (json) {
          printf("%s\\n", [[[NSString alloc] initWithData:json encoding:NSUTF8StringEncoding] UTF8String]);
        }
        exit(0);
      });
    });
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 1800 * NSEC_PER_MSEC), dispatch_get_main_queue(), ^{ exit(0); });
    dispatch_main();
  }
}
`;

function isBlockedNonMusicMedia(title = '', artist = '', album = '') {
  const txt = `${title} ${artist} ${album}`.toLowerCase();
  return /\b(twitch|twitch\.tv|kick\.com|netflix|disney\+|prime video|crunchyroll|tiktok|instagram|facebook|discord|just chatting|drops enabled|!drops|subathon|livestream|live stream)\b/i.test(txt);
}

function isBrowserClient(bundleId, appName) {
  const combined = `${bundleId || ''} ${appName || ''}`.toLowerCase();
  return /chrome|safari|firefox|brave|edge|arc|opera|vivaldi|webkit|chromium|zen/.test(combined);
}

function mapMusicSourceFromClient(bundleId, appName, title = '', album = '', browserTabSource = '') {
  const combined = `${bundleId || ''} ${appName || ''}`.toLowerCase();
  const lowMeta = `${title || ''} ${album || ''}`.toLowerCase();
  if (combined.includes('amazon')) return 'Amazon Music';
  if (combined.includes('spotify')) return 'Spotify';
  if (combined.includes('com.apple.music') || combined.includes('com.apple.itunes') || appName === 'Music') {
    return 'Apple Music';
  }
  if (combined.includes('youtube music') || combined.includes('ytmusic') || combined.includes('th-ch')) {
    return 'YouTube Music';
  }
  if (combined.includes('tidal')) return 'TIDAL';
  if (combined.includes('deezer')) return 'Deezer';
  if (combined.includes('soundcloud')) return 'SoundCloud';
  if (isBrowserClient(bundleId, appName)) {
    if (browserTabSource === 'NONE') return '';
    if (browserTabSource) return browserTabSource;
    if (lowMeta.includes('youtube music')) return 'YouTube Music';
    if (lowMeta.includes('soundcloud')) return 'SoundCloud';
    if (lowMeta.includes('spotify')) return 'Spotify Web';
    if (lowMeta.includes('deezer')) return 'Deezer';
    if (lowMeta.includes('tidal')) return 'TIDAL';
    // Fallback when AppleScript tab inspection isn't available (e.g. Firefox or missing Automation permission):
    // caller already verified duration > 0 (not a livestream) & not on Twitch/Kick/Netflix blocklist
    return 'Web Music';
  }
  return '';
}

function cleanWebTrackMeta(rawTitle, rawArtist, source) {
  let title = String(rawTitle || '').trim();
  let artist = String(rawArtist || '').trim();
  // Strip common browser & web-player suffixes
  title = title
    .replace(/\s*[-|–—]\s*(Google Chrome|Microsoft Edge|Safari|Brave|Mozilla Firefox|Arc|Opera|Vivaldi)\s*$/i, '')
    .replace(/\s*[-|–—]\s*(YouTube Music|YouTube|SoundCloud|Spotify|Deezer|TIDAL)\s*$/i, '')
    .replace(/^\(\d+\)\s*/, '')
    .trim();
  // If browser didn't report separate artist, split "Artist - Song"
  if (!artist && title.includes(' - ')) {
    const idx = title.indexOf(' - ');
    const left = title.slice(0, idx).trim();
    const right = title.slice(idx + 3).trim();
    if (left && right) {
      artist = left;
      title = right;
    }
  }
  // Clean "- Topic" suffix from YouTube Music auto-generated artist channels
  artist = artist.replace(/\s*-\s*Topic$/i, '').trim();
  return { title, artist, source };
}

/**
 * Zero-Config Local Music Bridge (Spotify, Apple Music, Amazon Music, YouTube Music, SoundCloud & Web Players on macOS & Windows)
 * Reads the currently playing track directly from local desktop players or web browsers
 * without requiring any Developer API keys or OAuth setup.
 */
class SpotifyBridge extends EventEmitter {
  constructor() {
    super();
    this.enabled = true;
    this.pollTimer = null;
    this.currentTrack = {
      running: false,
      playing: false,
      source: '',
      artist: '',
      title: '',
      artworkUrl: ''
    };
    this._lastKey = '';
    this._artworkCache = new Map();
    this._mrHelperPath = path.join(os.tmpdir(), 'omnigrid_mr_helper_v4');
    this._mrCompiling = null;
  }

  start(enabled = true) {
    this.enabled = Boolean(enabled);
    this.stop();
    if (!this.enabled) return;
    this.pollNow();
    this.pollTimer = setInterval(() => this.pollNow(), 3000);
  }

  stop() {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  _ensureMacMrHelper() {
    if (process.platform !== 'darwin') return Promise.resolve(null);
    if (fs.existsSync(this._mrHelperPath)) return Promise.resolve(this._mrHelperPath);
    if (this._mrCompiling) return this._mrCompiling;

    this._mrCompiling = new Promise((resolve) => {
      const srcPath = `${this._mrHelperPath}.m`;
      try {
        fs.writeFileSync(srcPath, MAC_MR_HELPER_SRC, 'utf8');
      } catch (e) {
        this._mrCompiling = null;
        return resolve(null);
      }
      exec(
        `/usr/bin/clang -O2 -framework Foundation "${srcPath}" -o "${this._mrHelperPath}" && /usr/bin/codesign -f -s - -i com.apple.mediaremote.reader "${this._mrHelperPath}"`,
        { timeout: 8000 },
        (err) => {
          try { fs.unlinkSync(srcPath); } catch (e) {}
          this._mrCompiling = null;
          resolve(!err && fs.existsSync(this._mrHelperPath) ? this._mrHelperPath : null);
        }
      );
    });
    return this._mrCompiling;
  }

  _detectMacBrowserMusicSource(bundleId, appName, trackTitle = '') {
    const low = `${bundleId || ''} ${appName || ''}`.toLowerCase();
    let appTarget = '';
    let isSafari = false;
    if (low.includes('safari') || low.includes('webkit')) { appTarget = 'Safari'; isSafari = true; }
    else if (low.includes('brave')) appTarget = 'Brave Browser';
    else if (low.includes('edge')) appTarget = 'Microsoft Edge';
    else if (low.includes('arc')) appTarget = 'Arc';
    else if (low.includes('vivaldi')) appTarget = 'Vivaldi';
    else if (low.includes('opera')) appTarget = 'Opera';
    else if (low.includes('chrome')) appTarget = 'Google Chrome';
    if (!appTarget) return Promise.resolve('');

    const titleProp = isSafari ? 'name of t' : 'title of t';
    const script = [
      `tell application "${appTarget}"`,
      '  set outLines to ""',
      '  repeat with w in windows',
      '    repeat with t in tabs of w',
      '      try',
      `        set outLines to outLines & (URL of t) & "|||" & (${titleProp}) & "\\n"`,
      '      end try',
      '    end repeat',
      '  end repeat',
      '  return outLines',
      'end tell'
    ].join('\n');

    // const classifyMusicUrl = (u) => {
    //   if (u.includes('music.youtube.com')) return 'YouTube Music';
    //   if (u.includes('youtube.com/watch') || u.includes('youtu.be/')) return 'YouTube';
    //   if (u.includes('open.spotify.com')) return 'Spotify Web';
    //   if (u.includes('soundcloud.com')) return 'SoundCloud';
    //   if (u.includes('tidal.com')) return 'TIDAL';
    //   if (u.includes('deezer.com')) return 'Deezer';
    //   if (u.includes('music.apple.com')) return 'Apple Music';
    //   if (u.includes('music.amazon.')) return 'Amazon Music';
    //   if (u.includes('bandcamp.com')) return 'Bandcamp';
    //   if (u.includes('mixcloud.com')) return 'Mixcloud';
    //   return '';
    // };
    const classifyMusicUrl = (u) => {
  let parsed;
  try {
    parsed = new URL(u && u.includes('://') ? u : 'https://' + (u || ''));
  } catch {
    return '';
  }

  const host = parsed.hostname.toLowerCase();
  const path = parsed.pathname;
  const isHost = (domain) => host === domain || host.endsWith('.' + domain);

  return host === 'music.youtube.com' ? 'YouTube Music'
    : ((isHost('youtube.com') && path.startsWith('/watch')) || host === 'youtu.be') ? 'YouTube'
    : host === 'open.spotify.com' ? 'Spotify Web'
    : isHost('soundcloud.com') ? 'SoundCloud'
    : isHost('tidal.com') ? 'TIDAL'
    : isHost('deezer.com') ? 'Deezer'
    : host === 'music.apple.com' ? 'Apple Music'
    : /^music\.amazon\.(de|com|co\.uk|fr|es|it|ca|co\.jp|com\.au|in)$/.test(host) ? 'Amazon Music'
    : isHost('bandcamp.com') ? 'Bandcamp'
    : isHost('mixcloud.com') ? 'Mixcloud'
    : '';
};
    const isBlockedUrl = (u) => /twitch\.tv|kick\.com|netflix\.com|tiktok\.com|disneyplus\.com|primevideo\.com|crunchyroll\.com/.test(u);

    return new Promise((resolve) => {
      execFile('osascript', ['-e', script], { timeout: 900 }, (err, stdout) => {
        if (err || !stdout) return resolve('');
        const lines = String(stdout).split('\n').map((l) => l.trim()).filter(Boolean);
        const needle = String(trackTitle || '').toLowerCase().trim();
        let fallbackMusic = '';
        let hasTwitchTab = false;
        for (const line of lines) {
          const [rawUrl = '', rawTabTitle = ''] = line.split('|||');
          const u = rawUrl.toLowerCase();
          const tt = rawTabTitle.toLowerCase();
          if (isBlockedUrl(u)) hasTwitchTab = true;
          const matchedTitle = needle.length >= 3 && (tt.includes(needle) || (tt.length >= 4 && needle.includes(tt)));
          if (matchedTitle) {
            if (isBlockedUrl(u)) return resolve('NONE');
            const mSrc = classifyMusicUrl(u);
            return resolve(mSrc || 'NONE');
          }
          if (!fallbackMusic) {
            const mSrc = classifyMusicUrl(u);
            if (mSrc) fallbackMusic = mSrc;
          }
        }
        // If no tab title matched the playing track and a Twitch/stream tab is open, do NOT misattribute it!
        if (hasTwitchTab && !fallbackMusic) return resolve('NONE');
        return resolve(fallbackMusic || 'NONE');
      });
    });
  }

  _queryMacMediaRemote() {
    return new Promise(async (resolve) => {
      const bin = await this._ensureMacMrHelper();
      if (!bin) return resolve(null);
      execFile(bin, [], { timeout: 2200 }, async (err, stdout) => {
        if (err || !stdout) return resolve(null);
        try {
          const data = JSON.parse(stdout.trim());
          if (!data.title) return resolve(null);
          const fromBrowser = isBrowserClient(data.bundleId, data.appName);
          if (fromBrowser) {
            // Never pick up Twitch/Kick/Netflix streams or live streams (duration <= 0)
            if (isBlockedNonMusicMedia(data.title, data.artist, data.album)) return resolve(null);
            const dur = Number(data.duration || 0);
            if (!Number.isFinite(dur) || dur <= 0) return resolve(null);
          }
          const browserTabSource = fromBrowser
            ? await this._detectMacBrowserMusicSource(data.bundleId, data.appName, data.title)
            : '';
          if (fromBrowser && !browserTabSource && !String(data.artist || '').trim()) {
            // Without tab URL confirmation, require a real artist name so random browser videos aren't treated as music
            return resolve(null);
          }
          const source = mapMusicSourceFromClient(data.bundleId, data.appName, data.title, data.album, browserTabSource);
          if (!source) return resolve(null);
          const cleaned = cleanWebTrackMeta(data.title, data.artist, source);
          if (!cleaned.title) return resolve(null);
          resolve({
            running: true,
            playing: Boolean(data.playing),
            source: cleaned.source,
            artist: cleaned.artist,
            title: cleaned.title,
            artworkUrl: ''
          });
        } catch (e) {
          resolve(null);
        }
      });
    });
  }

  _lookupArtwork(artist, title) {
    const cleanTitle = String(title || '')
      .replace(/\s*[\(\[](?:feat\.?|ft\.?|remaster(?:ed)?|official|audio|video|lyric|live|radio edit|explicit|deluxe)[^\)\]]*[\)\]]/gi, '')
      .trim();
    const cleanArtist = String(artist || '').split(/[,&]|feat\.?|ft\.?/i)[0].trim();
    const queryKey = `${cleanArtist}|${cleanTitle}`.toLowerCase();
    if (!cleanTitle) return Promise.resolve('');
    if (this._artworkCache.has(queryKey)) {
      return Promise.resolve(this._artworkCache.get(queryKey));
    }
    const queryItunes = (q) => new Promise((resolve) => {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=song&limit=1`;
      const req = https.get(url, { timeout: 4500, headers: { 'User-Agent': 'OmniGridStudio/1.0' } }, (res) => {
        let body = '';
        res.on('data', (c) => { body += c; });
        res.on('end', () => {
          try {
            const json = JSON.parse(body);
            const rawUrl = json?.results?.[0]?.artworkUrl100 || '';
            resolve(rawUrl ? rawUrl.replace('100x100bb', '600x600bb') : '');
          } catch (e) {
            resolve('');
          }
        });
      });
      req.on('error', () => resolve(''));
      req.on('timeout', () => {
        req.destroy();
        resolve('');
      });
    });

    return (async () => {
      let art = await queryItunes(`${cleanArtist ? cleanArtist + ' ' : ''}${cleanTitle}`.trim());
      if (!art && cleanArtist) {
        art = await queryItunes(cleanTitle);
      }
      if (art) this._artworkCache.set(queryKey, art);
      return art;
    })();
  }

  async pollNow() {
    if (!this.enabled) return;
    if (process.platform === 'darwin') {
      // 1) Check macOS MediaRemote first (supports Amazon Music, Spotify & Apple Music natively)
      const mrTrack = await this._queryMacMediaRemote();
      if (mrTrack && mrTrack.playing) {
        if (!mrTrack.artworkUrl && mrTrack.title) {
          mrTrack.artworkUrl = await this._lookupArtwork(mrTrack.artist, mrTrack.title);
        }
        this._updateTrack(mrTrack);
        return;
      }

      // 2) AppleScript fallback for Spotify & Apple Music (or paused MediaRemote track)
      const script = [
        'tell application "System Events"',
        '  set procNames to (name of processes)',
        '  set spRun to procNames contains "Spotify"',
        '  set amRun to procNames contains "Music"',
        'end tell',
        'if not spRun and not amRun then return "OFF||||||"',
        'set spData to ""',
        'if spRun then',
        '  tell application "Spotify"',
        '    try',
        '      set pState to (player state as text)',
        '      set tName to (name of current track)',
        '      set tArtist to (artist of current track)',
        '      set tArt to (artwork url of current track)',
        '      set spData to pState & "||Spotify||" & tArtist & "||" & tName & "||" & tArt',
        '    end try',
        '  end tell',
        'end if',
        'if spData starts with "playing||" then return spData',
        'set amData to ""',
        'if amRun then',
        '  tell application "Music"',
        '    try',
        '      set pState to (player state as text)',
        '      set tName to (name of current track)',
        '      set tArtist to (artist of current track)',
        '      set amData to pState & "||Apple Music||" & tArtist & "||" & tName & "||"',
        '    end try',
        '  end tell',
        'end if',
        'if amData starts with "playing||" then return amData',
        'if spData is not "" then return spData',
        'if amData is not "" then return amData',
        'return "paused||||||"'
      ].join('\n');

      execFile('osascript', ['-e', script], { timeout: 2500 }, async (err, stdout) => {
        if (!err && stdout) {
          const parts = stdout.trim().split('||');
          if (parts[0] !== 'OFF' && parts[3]) {
            const playing = parts[0] === 'playing';
            const source = parts[1] || 'Spotify';
            const artist = parts[2] || '';
            const title = parts[3] || '';
            let artworkUrl = parts[4] || '';
            if (!artworkUrl && title) {
              artworkUrl = await this._lookupArtwork(artist, title);
            }
            this._updateTrack({ running: true, playing, source, artist, title, artworkUrl });
            return;
          }
        }
        // If AppleScript returned OFF/error, use paused MediaRemote track if available
        if (mrTrack && mrTrack.title) {
          if (!mrTrack.artworkUrl) {
            mrTrack.artworkUrl = await this._lookupArtwork(mrTrack.artist, mrTrack.title);
          }
          this._updateTrack(mrTrack);
          return;
        }
        this._updateTrack({ running: false, playing: false, source: '', artist: '', title: '', artworkUrl: '' });
      });
    } else if (process.platform === 'win32') {
      const psCmd = [
        '$sp = Get-Process Spotify -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowTitle } | Select-Object -First 1;',
        '$az = Get-Process "Amazon Music" -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowTitle } | Select-Object -First 1;',
        '$am = Get-Process AppleMusic, iTunes -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowTitle } | Select-Object -First 1;',
        '$ytm = Get-Process "YouTube Music", "YouTube Music Desktop App" -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowTitle } | Select-Object -First 1;',
        '$web = Get-Process chrome, msedge, brave, firefox, opera, vivaldi, arc -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowTitle -match "YouTube Music| - YouTube|SoundCloud|Spotify|TIDAL|Deezer" -and $_.MainWindowTitle -notmatch "Twitch|Kick|Netflix" } | Select-Object -First 1;',
        'if ($az -and $az.MainWindowTitle -notmatch "^Amazon Music$") { "Amazon Music||" + $az.MainWindowTitle }',
        'elseif ($sp -and $sp.MainWindowTitle -notmatch "^Spotify( Free| Premium)?$") { "Spotify||" + $sp.MainWindowTitle }',
        'elseif ($am -and $am.MainWindowTitle -notmatch "^(Apple Music|iTunes)$") { "Apple Music||" + $am.MainWindowTitle }',
        'elseif ($ytm -and $ytm.MainWindowTitle -notmatch "^YouTube Music") { "YouTube Music||" + $ytm.MainWindowTitle }',
        'elseif ($web) { $wt = $web.MainWindowTitle; $ws = if ($wt -match "YouTube Music") { "YouTube Music" } elseif ($wt -match "SoundCloud") { "SoundCloud" } elseif ($wt -match "Spotify") { "Spotify Web" } elseif ($wt -match "TIDAL") { "TIDAL" } elseif ($wt -match "Deezer") { "Deezer" } else { "YouTube" }; $ws + "||" + $wt }',
        'elseif ($az) { "Amazon Music||PAUSED" }',
        'elseif ($sp) { "Spotify||PAUSED" }',
        'elseif ($am) { "Apple Music||PAUSED" }',
        'elseif ($ytm) { "YouTube Music||PAUSED" }',
        'else { "OFF||" }'
      ].join(' ');
      exec(
        `powershell -NoProfile -Command "${psCmd}"`,
        { timeout: 2500 },
        async (err, stdout) => {
          if (err || !stdout) return;
          const [source, rawTitle] = stdout.trim().split('||');
          if (source === 'OFF' || !source) {
            this._updateTrack({ running: false, playing: false, source: '', artist: '', title: '', artworkUrl: '' });
            return;
          }
          if (rawTitle === 'PAUSED' || !rawTitle) {
            this._updateTrack({ ...this.currentTrack, running: true, playing: false, source });
            return;
          }
          const cleaned = cleanWebTrackMeta(rawTitle, '', source);
          const artworkUrl = cleaned.title ? await this._lookupArtwork(cleaned.artist, cleaned.title) : '';
          this._updateTrack({
            running: true,
            playing: true,
            source: cleaned.source,
            artist: cleaned.artist,
            title: cleaned.title,
            artworkUrl
          });
        }
      );
    }
  }

  _updateTrack(next) {
    const key = `${next.running}|${next.playing}|${next.source}|${next.artist}|${next.title}|${next.artworkUrl}`;
    this.currentTrack = next;
    if (key !== this._lastKey) {
      this._lastKey = key;
      this.emit('track', next);
    }
  }

  control(action) {
    return new Promise(async (resolve) => {
      const validActions = ['playpause', 'next', 'previous'];
      if (!validActions.includes(action)) return resolve({ ok: false });

      if (process.platform === 'darwin') {
        const cmdMap = { playpause: 'playpause', next: 'next track', previous: 'previous track' };
        const appleCmd = cmdMap[action];
        const source = this.currentTrack?.source || '';

        if (source === 'Spotify' || source === 'Apple Music') {
          const targetApp = source === 'Apple Music' ? 'Music' : 'Spotify';
          execFile('osascript', ['-e', `tell application "${targetApp}" to ${appleCmd}`], { timeout: 2500 }, (err) => {
            setTimeout(() => this.pollNow(), 350);
            resolve({ ok: !err });
          });
          return;
        }

        if (['YouTube Music', 'YouTube', 'SoundCloud', 'Spotify Web', 'Deezer', 'TIDAL', 'Web Music'].includes(source)) {
          const bin = await this._ensureMacMrHelper();
          if (bin) {
            execFile(bin, [action], { timeout: 2500 }, (mrErr) => {
              setTimeout(() => this.pollNow(), 350);
              resolve({ ok: !mrErr });
            });
            return;
          }
        }

        if (source === 'Amazon Music') {
          const bin = await this._ensureMacMrHelper();
          if (bin) {
            const mrOk = await new Promise((res) => {
              execFile(bin, [action], { timeout: 2500 }, (err) => res(!err));
            });
            if (mrOk) {
              setTimeout(() => this.pollNow(), 350);
              return resolve({ ok: true });
            }
          }
          const menuTargets = {
            playpause: ['Play', 'Pause', 'Wiedergabe', 'Anhalten'],
            next: ['Next', 'Next Track', 'Nächster Titel', 'Weiter'],
            previous: ['Previous', 'Previous Track', 'Vorheriger Titel', 'Zurück']
          }[action];
          const azScript = [
            'tell application "System Events"',
            '  if not (exists process "Amazon Music") then return "OFF"',
            '  tell process "Amazon Music"',
            '    repeat with m in menu bar items of menu bar 1',
            '      try',
            '        repeat with mi in menu items of menu 1 of m',
            '          set n to name of mi',
            `          if {${menuTargets.map((t) => `"${t}"`).join(', ')}} contains n then`,
            '            click mi',
            '            return "OK"',
            '          end if',
            '        end repeat',
            '      end try',
            '    end repeat',
            '  end tell',
            'end tell',
            'return "MISS"'
          ].join('\n');
          execFile('osascript', ['-e', azScript], { timeout: 2500 }, (err, stdout) => {
            setTimeout(() => this.pollNow(), 350);
            resolve({ ok: !err && String(stdout || '').trim() === 'OK' });
          });
          return;
        }

        const directScript = [
          'tell application "System Events"',
          '  set procNames to (name of processes)',
          '  set spRun to procNames contains "Spotify"',
          '  set amRun to procNames contains "Music"',
          'end tell',
          `if spRun then`,
          `  tell application "Spotify" to ${appleCmd}`,
          '  return "Spotify"',
          `else if amRun then`,
          `  tell application "Music" to ${appleCmd}`,
          '  return "Music"',
          'end if',
          'return "NONE"'
        ].join('\n');
        execFile('osascript', ['-e', directScript], { timeout: 2500 }, async (err, stdout) => {
          const out = String(stdout || '').trim();
          if (!err && (out === 'Spotify' || out === 'Music')) {
            setTimeout(() => this.pollNow(), 350);
            return resolve({ ok: true });
          }
          const bin = await this._ensureMacMrHelper();
          if (!bin) return resolve({ ok: false });
          execFile(bin, [action], { timeout: 2500 }, (mrErr) => {
            setTimeout(() => this.pollNow(), 350);
            resolve({ ok: !mrErr });
          });
        });
      } else if (process.platform === 'win32') {
        const appCmdMap = { playpause: 14 << 16, next: 11 << 16, previous: 12 << 16 };
        const lParam = appCmdMap[action];
        const source = this.currentTrack?.source || '';
        const procOrder = source === 'Amazon Music'
          ? '"Amazon Music","Spotify","AppleMusic","iTunes","chrome","msedge","brave","firefox"'
          : source === 'Apple Music'
            ? '"AppleMusic","iTunes","Spotify","Amazon Music","chrome","msedge","brave","firefox"'
            : ['YouTube Music', 'YouTube', 'SoundCloud', 'Spotify Web', 'Deezer', 'TIDAL', 'Web Music'].includes(source)
              ? '"YouTube Music","chrome","msedge","brave","firefox","opera","vivaldi","Spotify","Amazon Music"'
              : '"Spotify","Amazon Music","AppleMusic","iTunes","chrome","msedge","brave","firefox"';
        const ps = `$sig='[DllImport("user32.dll")]public static extern IntPtr SendMessageW(IntPtr hWnd,int Msg,IntPtr wParam,IntPtr lParam);';$t=Add-Type -MemberDefinition $sig -Name M -Namespace W -PassThru;$p=$null;foreach($n in @(${procOrder})){$p=Get-Process -Name $n -ErrorAction SilentlyContinue|Where-Object{$_.MainWindowHandle -ne 0}|Select-Object -First 1;if($p){break}};if($p){$t::SendMessageW($p.MainWindowHandle,0x0319,[IntPtr]::Zero,[IntPtr]${lParam})|Out-Null;'OK'}else{'NONE'}`;
        exec(`powershell -NoProfile -Command "${ps}"`, { timeout: 2500 }, (err, stdout) => {
          setTimeout(() => this.pollNow(), 350);
          resolve({ ok: !err && String(stdout || '').trim() === 'OK' });
        });
      } else {
        resolve({ ok: false });
      }
    });
  }
}

module.exports = { SpotifyBridge };
