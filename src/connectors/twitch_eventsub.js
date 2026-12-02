const { EventEmitter } = require('events');
const https = require('https');
const WebSocket = require('ws');

const EVENTSUB_HOST = 'eventsub.wss.twitch.tv';
const EVENTSUB_WS_URL = `wss://${EVENTSUB_HOST}/ws?keepalive_timeout_seconds=30`;

function sanitizeEventSubUrl(rawUrl) {
  if (!rawUrl) return EVENTSUB_WS_URL;
  try {
    const u = new URL(String(rawUrl));
    if (u.protocol !== 'wss:' || u.hostname !== EVENTSUB_HOST || !u.pathname.startsWith('/')) {
      return EVENTSUB_WS_URL;
    }
    // Reconstruct against the pinned Twitch EventSub host to prevent SSRF
    return `wss://${EVENTSUB_HOST}${u.pathname}${u.search}`;
  } catch (e) {
    return EVENTSUB_WS_URL;
  }
}

/**
 * Local-First Twitch EventSub WebSocket Client.
 * Connects directly to wss://eventsub.wss.twitch.tv/ws (no backend server required)
 * and subscribes to real-time Follows, Channel Points Redemptions, Hype Trains & Raids.
 */
class TwitchEventSubClient extends EventEmitter {
  constructor() {
    super();
    this.ws = null;
    this.sessionId = '';
    this.connected = false;
    this.manualStop = false;
    this.reconnectTimer = null;
    this.keepaliveTimer = null;
    this.keepaliveTimeoutMs = 40000;
    this.creds = null;
    this.activeSubscriptions = [];
    this.missingScopes = [];
  }

  getState() {
    return {
      connected: this.connected,
      sessionId: this.sessionId,
      activeSubscriptions: [...this.activeSubscriptions],
      missingScopes: [...this.missingScopes]
    };
  }

  start(creds = {}) {
    const token = String(creds.token || '').replace(/^oauth:/i, '').trim();
    const clientId = String(creds.clientId || '').trim();
    const broadcasterId = String(creds.broadcasterId || '').trim();
    const userId = String(creds.userId || broadcasterId).trim();
    const scopes = Array.isArray(creds.scopes) ? creds.scopes : [];
    if (!token || !clientId || !broadcasterId) {
      this.stop();
      return;
    }

    // Avoid reconnecting if already connected with identical credentials
    if (
      this.connected &&
      this.creds &&
      this.creds.token === token &&
      this.creds.broadcasterId === broadcasterId
    ) {
      return;
    }

    this.stop();
    this.manualStop = false;
    this.creds = { token, clientId, broadcasterId, userId, scopes };
    this._connect(EVENTSUB_WS_URL);
  }

  stop() {
    this.manualStop = true;
    this.connected = false;
    this.sessionId = '';
    this.activeSubscriptions = [];
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.keepaliveTimer) {
      clearTimeout(this.keepaliveTimer);
      this.keepaliveTimer = null;
    }
    if (this.ws) {
      try { this.ws.close(); } catch (e) {}
      this.ws = null;
    }
    this.emit('state', this.getState());
  }

  _resetKeepalive() {
    if (this.keepaliveTimer) clearTimeout(this.keepaliveTimer);
    if (this.manualStop) return;
    this.keepaliveTimer = setTimeout(() => {
      if (this.manualStop) return;
      this.emit('log', 'warn', 'Twitch EventSub Keepalive-Timeout — verbinde neu...');
      this._scheduleReconnect(1500);
    }, this.keepaliveTimeoutMs + 10000);
  }

  _scheduleReconnect(delayMs = 5000, customUrl = '') {
    if (this.manualStop) return;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    if (this.ws) {
      try { this.ws.close(); } catch (e) {}
      this.ws = null;
    }
    this.connected = false;
    this.emit('state', this.getState());
    this.reconnectTimer = setTimeout(() => {
      if (this.manualStop || !this.creds) return;
      this._connect(customUrl || EVENTSUB_WS_URL);
    }, delayMs);
  }

  _connect(url) {
    if (this.manualStop || !this.creds) return;
    const safeUrl = sanitizeEventSubUrl(url);
    let ws;
    try {
      ws = new WebSocket(safeUrl);
    } catch (err) {
      this._scheduleReconnect(8000);
      return;
    }
    this.ws = ws;

    ws.on('message', async (raw) => {
      let msg;
      try {
        msg = JSON.parse(String(raw || ''));
      } catch (e) {
        return;
      }
      const metaType = msg?.metadata?.message_type || '';
      const payload = msg?.payload || {};

      if (metaType === 'session_welcome') {
        const session = payload.session || {};
        this.sessionId = String(session.id || '');
        this.keepaliveTimeoutMs = Math.max(15000, Number(session.keepalive_timeout_seconds || 30) * 1000);
        this.connected = true;
        this._resetKeepalive();
        this.emit('log', 'info', `🟣 Twitch EventSub WebSocket verbunden (Session ${this.sessionId.slice(0, 8)}…)`);
        await this._subscribeAll();
        this.emit('state', this.getState());
        return;
      }

      if (metaType === 'session_keepalive') {
        this._resetKeepalive();
        return;
      }

      if (metaType === 'session_reconnect') {
        const nextUrl = sanitizeEventSubUrl(payload?.session?.reconnect_url || '');
        this.emit('log', 'info', '🔄 Twitch EventSub Reconnect angefordert — wechsle Verbindung...');
        this._scheduleReconnect(250, nextUrl);
        return;
      }

      if (metaType === 'notification') {
        this._resetKeepalive();
        const subType = msg?.metadata?.subscription_type || payload?.subscription?.type || '';
        const ev = payload?.event || {};
        this._dispatchNotification(subType, ev);
      }
    });

    ws.on('error', (err) => {
      if (!this.manualStop) {
        this.emit('log', 'warn', `Twitch EventSub Fehler: ${err.message}`);
      }
    });

    ws.on('close', () => {
      if (ws !== this.ws) return;
      this.connected = false;
      this.emit('state', this.getState());
      if (!this.manualStop) {
        this._scheduleReconnect(6000);
      }
    });
  }

  _helixSubscribe(type, version, condition) {
    return new Promise((resolve) => {
      if (!this.creds || !this.sessionId) return resolve({ ok: false, status: 0 });
      const body = JSON.stringify({
        type,
        version,
        condition,
        transport: {
          method: 'websocket',
          session_id: this.sessionId
        }
      });
      const req = https.request(
        {
          hostname: 'api.twitch.tv',
          path: '/helix/eventsub/subscriptions',
          method: 'POST',
          headers: {
            'Client-ID': this.creds.clientId,
            Authorization: `Bearer ${this.creds.token}`,
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(body)
          },
          timeout: 6000
        },
        (res) => {
          let raw = '';
          res.on('data', (c) => (raw += c));
          res.on('end', () => {
            const ok = res.statusCode >= 200 && res.statusCode < 300;
            resolve({ ok, status: res.statusCode, body: raw });
          });
        }
      );
      req.on('error', (err) => resolve({ ok: false, status: 0, error: err.message }));
      req.on('timeout', () => {
        req.destroy();
        resolve({ ok: false, status: 0, error: 'timeout' });
      });
      req.write(body);
      req.end();
    });
  }

  async _subscribeAll() {
    if (!this.creds || !this.sessionId) return;
    const { broadcasterId, userId, scopes } = this.creds;
    const hasScope = (s) => !scopes.length || scopes.includes(s);

    const targets = [
      {
        type: 'channel.follow',
        version: '2',
        scope: 'moderator:read:followers',
        condition: { broadcaster_user_id: broadcasterId, moderator_user_id: userId }
      },
      {
        type: 'channel.channel_points_custom_reward_redemption.add',
        version: '1',
        scope: 'channel:read:redemptions',
        condition: { broadcaster_user_id: broadcasterId }
      },
      {
        type: 'channel.hype_train.begin',
        version: '1',
        scope: 'channel:read:hype_train',
        condition: { broadcaster_user_id: broadcasterId }
      },
      {
        type: 'channel.hype_train.progress',
        version: '1',
        scope: 'channel:read:hype_train',
        condition: { broadcaster_user_id: broadcasterId }
      },
      {
        type: 'channel.hype_train.end',
        version: '1',
        scope: 'channel:read:hype_train',
        condition: { broadcaster_user_id: broadcasterId }
      },
      {
        type: 'channel.raid',
        version: '1',
        scope: '',
        condition: { to_broadcaster_user_id: broadcasterId }
      }
    ];

    const active = [];
    const missing = new Set();

    for (const t of targets) {
      if (t.scope && !hasScope(t.scope)) {
        missing.add(t.scope);
        continue;
      }
      const res = await this._helixSubscribe(t.type, t.version, t.condition);
      if (res.ok) {
        active.push(t.type);
      } else if (res.status === 403 && t.scope) {
        missing.add(t.scope);
      }
    }

    this.activeSubscriptions = active;
    this.missingScopes = Array.from(missing);
    if (active.length) {
      this.emit('log', 'info', `✅ EventSub aktiv: ${active.join(', ')}`);
    }
    if (this.missingScopes.length) {
      this.emit('log', 'info', `ℹ️ EventSub optionale Scopes fehlen im Token: ${this.missingScopes.join(', ')}`);
    }
  }

  _dispatchNotification(type, ev) {
    if (type === 'channel.follow') {
      this.emit('follow', {
        userId: String(ev.user_id || ''),
        login: String(ev.user_login || ''),
        displayName: String(ev.user_name || ev.user_login || 'Follower'),
        followedAt: ev.followed_at || new Date().toISOString()
      });
      return;
    }

    if (type === 'channel.channel_points_custom_reward_redemption.add') {
      this.emit('channel-points', {
        id: String(ev.id || ''),
        userId: String(ev.user_id || ''),
        login: String(ev.user_login || ''),
        displayName: String(ev.user_name || ev.user_login || 'Zuschauer'),
        rewardId: String(ev.reward?.id || ''),
        rewardTitle: String(ev.reward?.title || 'Kanalpunkte'),
        rewardCost: Number(ev.reward?.cost || 0),
        userInput: String(ev.user_input || '').trim()
      });
      return;
    }

    if (type === 'channel.hype_train.begin' || type === 'channel.hype_train.progress' || type === 'channel.hype_train.end') {
      const phase = type.endsWith('.begin') ? 'begin' : type.endsWith('.end') ? 'end' : 'progress';
      this.emit('hype-train', {
        phase,
        level: Number(ev.level || 1),
        total: Number(ev.total || 0),
        progress: Number(ev.progress || 0),
        goal: Number(ev.goal || 100),
        expiresAt: ev.expires_at || ''
      });
      return;
    }

    if (type === 'channel.raid') {
      this.emit('raid', {
        fromLogin: String(ev.from_broadcaster_user_login || ''),
        fromName: String(ev.from_broadcaster_user_name || ev.from_broadcaster_user_login || 'Raider'),
        viewers: Number(ev.viewers || 0)
      });
    }
  }
}

module.exports = { TwitchEventSubClient };
