import { GATHER_DURATION_MS, SOS_FLARE_LIMIT, SOS_REGEN_MS, WEATHER_DURATION_MS } from '../../config/gameplay';
import type { GameState } from '../../types/game';
import { newSettlement } from '../settlement';

export const SAVE_VERSION = 2;

export function createInitialGameState(now: number = Date.now()): GameState {
  return {
    version: SAVE_VERSION,
    settlement: newSettlement(),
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
    sosFlares: SOS_FLARE_LIMIT,
    sosFlareRegenMs: SOS_REGEN_MS,
    sosCooldownMs: 0,
    autoSosOnDanger: false,
    cloudSosPool: [],
    gameSpeed: 1,

    mode: 'gather',
    difficulty: 'low',
    activeZoneId: 'windward_plains',
    targetMonsterId: 'chatacabra',
    encounterPolicy: 'fight_all',
    finishPolicy: 'slay',
    tactics: {},
    phase: 'gathering',
    phaseProgressMs: 0,
    phaseDurationMs: GATHER_DURATION_MS,

    weatherByZone: {
      windward_plains: 'plenty',
      scarlet_forest: 'fallow',
      oilwell_basin: 'plenty',
      iceshard_cliffs: 'fallow',
      ruins_of_wyveria: 'fallow',
    },
    weatherTimerMs: WEATHER_DURATION_MS,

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
    armorEnhanceLevels: {},
    ownedDecorations: { deco_health: 1, deco_defense: 1 },
    armorDecorations: {},
    artianWeapons: [],
    weaponDecorations: {},
    meldedCharms: [],
    savedLoadouts: [],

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
    investigations: [],
    activeInvestigation: null,
    activeEvent: null,
    logs: [
      {
        id: 'boot_1',
        timestamp: now,
        kind: 'system',
        text: '🦅 封禁之地终端联机！当前为【下位】天堑沙原挂机采集，支援猎人【奥莉维亚】护航中。',
      },
    ],
    pendingOfflineReport: null,
    lastVictory: null,
    huntStreak: 0,
    bestHuntStreak: 0,
    soundEnabled: true,
    weaponMasteryExp: {},
    weaponTalents: {},
  };
}
