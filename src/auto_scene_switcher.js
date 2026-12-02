/**
 * Extensible Auto-Scene-Switcher (Lobby <-> Ingame) for OmniGrid Studio.
 *
 * Adding a new game in the future only requires registering a provider via
 * `registerGameProvider({ id, name, icon, sourceLabel })` and calling
 * `switcher.reportPhase(gameId, 'lobby' | 'ingame', meta)` from your local
 * poller or webhook handler.
 */

const VALID_PHASES = ['lobby', 'ingame'];

const DEFAULT_GAME_PROVIDERS = [
  {
    id: 'lol',
    name: 'League of Legends',
    icon: '⚔️',
    sourceLabel: 'LCU + Live API (127.0.0.1:2999)',
    supportedPhases: ['lobby', 'ingame']
  },
  {
    id: 'cs2',
    name: 'Counter-Strike 2 (GSI)',
    icon: '🎯',
    sourceLabel: 'POST /api/game/cs2-gsi',
    supportedPhases: ['lobby', 'ingame']
  },
  {
    id: 'custom',
    name: 'Custom / Andere Games (Webhook)',
    icon: '🧩',
    sourceLabel: 'POST /api/game/custom { phase: "lobby"|"ingame" }',
    supportedPhases: ['lobby', 'ingame']
  }
];

function sanitizeGameId(raw) {
  return String(raw || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32);
}

function sanitizeSceneName(raw) {
  return String(raw || '').trim().slice(0, 120);
}

class AutoSceneSwitcher {
  constructor(options = {}) {
    this.providers = new Map();
    this.onSwitchScene = typeof options.onSwitchScene === 'function' ? options.onSwitchScene : async () => ({ ok: false });
    this.onStatusChange = typeof options.onStatusChange === 'function' ? options.onStatusChange : () => {};
    this.getConfig = typeof options.getConfig === 'function' ? options.getConfig : () => this.normalizeConfig({});

    this.lastPhaseByGame = new Map();
    this.pendingTimers = new Map();
    this.status = {
      activeGameId: '',
      activeGameName: '',
      currentPhase: '',
      lastSwitchedScene: '',
      lastSwitchAt: 0,
      lastError: ''
    };

    for (const p of DEFAULT_GAME_PROVIDERS) {
      this.registerGameProvider(p);
    }
  }

  /**
   * Register a new game telemetry provider (or update an existing one).
   * Future games can hook in with a single call.
   */
  registerGameProvider(provider = {}) {
    const id = sanitizeGameId(provider.id);
    if (!id) return null;
    const entry = {
      id,
      name: String(provider.name || id).trim().slice(0, 64),
      icon: String(provider.icon || '🎮').slice(0, 8),
      sourceLabel: String(provider.sourceLabel || 'Local API').trim().slice(0, 96),
      supportedPhases: Array.isArray(provider.supportedPhases) && provider.supportedPhases.length
        ? provider.supportedPhases.filter((p) => VALID_PHASES.includes(p))
        : ['lobby', 'ingame']
    };
    this.providers.set(id, entry);
    return entry;
  }

  getProviders() {
    return Array.from(this.providers.values());
  }

  normalizeConfig(raw = {}) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const rawRules = src.rules && typeof src.rules === 'object' ? src.rules : {};
    const rules = {};

    // Ensure every registered provider has a normalized rule slot
    for (const p of this.providers.values()) {
      const r = rawRules[p.id] && typeof rawRules[p.id] === 'object' ? rawRules[p.id] : {};
      rules[p.id] = {
        enabled: r.enabled !== false,
        lobbyScene: sanitizeSceneName(r.lobbyScene),
        ingameScene: sanitizeSceneName(r.ingameScene)
      };
    }

    // Preserve any extra custom game rules that might be saved in config
    for (const [key, val] of Object.entries(rawRules)) {
      const id = sanitizeGameId(key);
      if (!id || rules[id] || !val || typeof val !== 'object') continue;
      rules[id] = {
        enabled: val.enabled !== false,
        lobbyScene: sanitizeSceneName(val.lobbyScene),
        ingameScene: sanitizeSceneName(val.ingameScene)
      };
    }

    const delayMs = Number(src.delayMs);
    return {
      enabled: Boolean(src.enabled),
      delayMs: Number.isFinite(delayMs) ? Math.max(0, Math.min(15000, Math.round(delayMs))) : 1500,
      rules
    };
  }

  getState() {
    return {
      config: this.normalizeConfig(this.getConfig()),
      providers: this.getProviders(),
      status: { ...this.status }
    };
  }

  clearPending(gameId) {
    const t = this.pendingTimers.get(gameId);
    if (t) {
      clearTimeout(t);
      this.pendingTimers.delete(gameId);
    }
  }

  /**
   * Report a normalized phase ('lobby' | 'ingame') from any game provider.
   * Only triggers an OBS scene switch when the phase actually transitions,
   * so manual scene switches by the streamer are never overridden.
   */
  reportPhase(rawGameId, rawPhase, meta = {}) {
    const requestedId = sanitizeGameId(rawGameId);
    const phase = String(rawPhase || '').trim().toLowerCase();
    if (!requestedId || !VALID_PHASES.includes(phase)) return false;

    const cfg = this.normalizeConfig(this.getConfig());
    const effectiveId = cfg.rules[requestedId] ? requestedId : (cfg.rules.custom ? 'custom' : '');
    if (!effectiveId) return false;

    const prevPhase = this.lastPhaseByGame.get(effectiveId) || '';
    const provider = this.providers.get(effectiveId) || { id: effectiveId, name: meta.gameName || effectiveId, icon: '🎮' };

    // Always track latest observed phase for status display
    const phaseChanged = prevPhase !== phase;
    this.lastPhaseByGame.set(effectiveId, phase);

    if (phaseChanged) {
      this.status.activeGameId = effectiveId;
      this.status.activeGameName = provider.name;
      this.status.currentPhase = phase;
      this.onStatusChange(this.getState());
    }

    if (!cfg.enabled || !phaseChanged) return false;

    const rule = cfg.rules[effectiveId];
    if (!rule || !rule.enabled) return false;

    const targetScene = phase === 'ingame' ? rule.ingameScene : rule.lobbyScene;
    if (!targetScene) return false;

    this.clearPending(effectiveId);

    const runSwitch = async () => {
      this.pendingTimers.delete(effectiveId);
      // Re-verify config & phase after debounce delay
      const latestCfg = this.normalizeConfig(this.getConfig());
      if (!latestCfg.enabled) return;
      const latestRule = latestCfg.rules[effectiveId];
      if (!latestRule || !latestRule.enabled) return;
      if (this.lastPhaseByGame.get(effectiveId) !== phase) return;

      const latestTarget = phase === 'ingame' ? latestRule.ingameScene : latestRule.lobbyScene;
      if (!latestTarget) return;

      try {
        const res = await this.onSwitchScene(latestTarget, { gameId: effectiveId, gameName: provider.name, phase });
        if (res?.ok) {
          this.status.lastSwitchedScene = latestTarget;
          this.status.lastSwitchAt = Date.now();
          this.status.lastError = '';
        } else if (res?.error) {
          this.status.lastError = String(res.error);
        }
      } catch (err) {
        this.status.lastError = String(err?.message || err);
      }
      this.onStatusChange(this.getState());
    };

    if (cfg.delayMs > 0 && !meta.immediate) {
      const timer = setTimeout(runSwitch, cfg.delayMs);
      this.pendingTimers.set(effectiveId, timer);
    } else {
      runSwitch();
    }
    return true;
  }

  /**
   * Helper for CS2 GSI payloads to extract normalized phase.
   */
  extractCs2Phase(body = {}) {
    const activity = String(body?.player?.activity || '').trim().toLowerCase();
    const mapPhase = String(body?.map?.phase || '').trim().toLowerCase();
    if (activity === 'playing' || mapPhase === 'live' || mapPhase === 'warmup' || mapPhase === 'intermission') {
      return 'ingame';
    }
    if (activity === 'menu' || mapPhase === 'gameover') {
      return 'lobby';
    }
    return '';
  }
}

module.exports = {
  AutoSceneSwitcher,
  DEFAULT_GAME_PROVIDERS,
  VALID_PHASES
};
