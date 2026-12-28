import { ARMORS } from '../data/equipment';
import type { ArmorSlot, GameState } from '../types/game';
import { computeOfflineProgress } from './simulation';

const STORAGE_KEY = 'mh_wilds_idle_save_v2';

export function createInitialGameState(now: number = Date.now()): GameState {
  return {
    version: 2,
    lastSavedAt: now,
    hunterName: '封禁之地猎人',
    hr: 1,
    hrExp: 0,
    zenny: 460,
    guildPoints: 100,
    hunterHp: 125,
    potions: 12,
    autoPotionThreshold: 0.55,
    autoBuyPotions: true,
    sosFlares: 5,
    sosFlareRegenMs: 60_000,
    sosCooldownMs: 0,
    autoSosOnDanger: true,
    cloudSosPool: [],
    gameSpeed: 1,

    mode: 'gather',
    difficulty: 'low',
    activeZoneId: 'windward_plains',
    targetMonsterId: 'chatacabra',
    encounterPolicy: 'fight_all',
    phase: 'gathering',
    phaseProgressMs: 0,
    phaseDurationMs: 2800,

    weatherByZone: {
      windward_plains: 'plenty',
      scarlet_forest: 'fallow',
      oilwell_basin: 'plenty',
      iceshard_cliffs: 'fallow',
    },
    weatherTimerMs: 75_000,

    equippedWeaponId: 'hope_longsword',
    equippedArmor: {
      helm: 'hope_helm',
      chest: 'hope_chest',
      arms: 'hope_arms',
      waist: 'hope_waist',
      legs: 'hope_legs',
      charm: null,
    },
    ownedWeaponIds: ['hope_longsword'],
    ownedArmorIds: ['hope_helm', 'hope_chest', 'hope_arms', 'hope_waist', 'hope_legs'],
    weaponEnhanceLevels: {},

    activeNpcId: 'olivia',
    npcLevels: { olivia: 1, alessa: 1, rosso: 1, kai: 1, mina: 1 },
    npcExp: { olivia: 0, alessa: 0, rosso: 0, kai: 0, mina: 0 },
    palicoName: '艾露',
    palicoLevel: 1,

    materials: { herb: 4, earth_crystal: 2 },
    codex: {},
    totalGathers: 0,
    totalEvents: 0,
    totalKills: 0,
    totalCarts: 0,

    combat: null,
    activeEvent: null,
    logs: [
      {
        id: 'boot_1',
        timestamp: now,
        kind: 'system',
        text: '🦅 封禁之地终端联机！当前为【下位】天堑沙原挂机采集，同行固定态支援猎人【奥莉维亚】护航中。',
      },
    ],
    pendingOfflineReport: null,
  };
}

export function loadGameState(): GameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('mh_wilds_idle_save_v1');
    if (!raw) return createInitialGameState();
    const parsed = JSON.parse(raw) as Partial<GameState>;
    const base = createInitialGameState();

    // Migrate v1 saves seamlessly by ensuring 5 armor slots + difficulty exist
    const mergedOwnedArmor = Array.from(
      new Set([...(parsed.ownedArmorIds ?? []), ...base.ownedArmorIds])
    );

    const rawEquipped = { ...base.equippedArmor, ...(parsed.equippedArmor ?? {}) };
    const sanitizedEquipped = { ...rawEquipped };
    for (const slot of ['helm', 'chest', 'arms', 'waist', 'legs', 'charm'] as ArmorSlot[]) {
      const id = sanitizedEquipped[slot];
      if (id && !ARMORS[id]) {
        sanitizedEquipped[slot] = base.equippedArmor[slot];
      }
    }

    const merged: GameState = {
      ...base,
      ...parsed,
      version: 2,
      difficulty: parsed.difficulty ?? 'low',
      totalCarts: parsed.totalCarts ?? 0,
      sosFlares: typeof parsed.sosFlares === 'number' ? parsed.sosFlares : 5,
      sosFlareRegenMs: typeof parsed.sosFlareRegenMs === 'number' ? parsed.sosFlareRegenMs : 60_000,
      sosCooldownMs: 0,
      autoSosOnDanger: typeof parsed.autoSosOnDanger === 'boolean' ? parsed.autoSosOnDanger : true,
      cloudSosPool: Array.isArray(parsed.cloudSosPool) ? parsed.cloudSosPool : [],
      weatherByZone: { ...base.weatherByZone, ...(parsed.weatherByZone ?? {}) },
      equippedArmor: sanitizedEquipped,
      ownedArmorIds: mergedOwnedArmor,
      npcLevels: { ...base.npcLevels, ...(parsed.npcLevels ?? {}) },
      npcExp: { ...base.npcExp, ...(parsed.npcExp ?? {}) },
      materials: { ...(parsed.materials ?? {}) },
      codex: { ...(parsed.codex ?? {}) },
      weaponEnhanceLevels: { ...(parsed.weaponEnhanceLevels ?? {}) },
      combat: null, // Safely reset stale v1 combat object on schema migration
      phase: parsed.mode === 'hunt' ? 'tracking' : 'gathering',
      logs: Array.isArray(parsed.logs) && parsed.logs.length > 0 ? parsed.logs : base.logs,
    };

    const elapsedSec = (Date.now() - (merged.lastSavedAt || Date.now())) / 1000;
    const offline = computeOfflineProgress(merged, elapsedSec);
    if (offline) return offline.nextState;
    return merged;
  } catch {
    return createInitialGameState();
  }
}

export function saveGameState(state: GameState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function exportSaveCode(state: GameState): string {
  const json = JSON.stringify(state);
  return btoa(unescape(encodeURIComponent(json)));
}

export function importSaveCode(code: string): GameState | null {
  try {
    const json = decodeURIComponent(escape(atob(code.trim())));
    const parsed = JSON.parse(json) as GameState;
    if (!parsed || typeof parsed.hr !== 'number' || !parsed.equippedWeaponId) return null;
    const base = createInitialGameState();
    return {
      ...base,
      ...parsed,
      equippedArmor: { ...base.equippedArmor, ...(parsed.equippedArmor ?? {}) },
      combat: null,
      lastSavedAt: Date.now(),
    };
  } catch {
    return null;
  }
}

export function clearGameState(): GameState {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem('mh_wilds_idle_save_v1');
  } catch {
    // noop
  }
  return createInitialGameState();
}
