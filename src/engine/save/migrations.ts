import { GATHER_DURATION_MS, SOS_FLARE_LIMIT, TRACKING_DURATION_MS } from '../../config/gameplay';
import { MONSTERS } from '../../data/monsters';
import { SUPPORT_NPCS } from '../../data/npcs';
import { restoreSettlement } from '../settlement';
import { learned } from '../weaponResearch';
import type { WeaponType } from '../../types/game';
import { ZONES } from '../../data/zones';
import type { GameState, NpcId, ZoneId } from '../../types/game';
import { createInitialGameState, SAVE_VERSION } from './initialState';
import {
  count, isKnownId, isLog, isRecord, isSosProfile, restoreCodex, restoreEvent,
  restoreGear, restoreMaterials, restoreReport, restoreTactics, restoreWeaponTalents,
} from './validation';

// Both v1 (including unversioned codes) and v2 are merged onto fresh defaults.
export function migrateSave(value: unknown, now: number): GameState | null {
  if (!isRecord(value) || (value.version !== undefined && value.version !== 1 && value.version !== SAVE_VERSION)) return null;
  if (!count(value.hr) || typeof value.equippedWeaponId !== 'string' || !value.equippedWeaponId) return null;
  const saved = value as Partial<GameState>;
  const state = createInitialGameState(now);
  Object.assign(state, restoreGear(state, saved));
  Object.assign(state, restoreWeaponTalents(saved.weaponMasteryExp, saved.weaponTalents));
  state.tactics = restoreTactics(saved.tactics);

  for (const key of ['hr', 'hrExp', 'zenny', 'guildPoints', 'potions', 'palicoLevel',
    'totalGathers', 'totalEvents', 'totalKills', 'totalCarts',
    'huntStreak', 'bestHuntStreak'] as const) {
    state[key] = count(saved[key], state[key]);
  }
  if (typeof saved.soundEnabled === 'boolean') state.soundEnabled = saved.soundEnabled;
  for (const key of ['hunterHp', 'weatherTimerMs', 'sosFlareRegenMs', 'sosCooldownMs'] as const) {
    const n = saved[key];
    if (n !== undefined && Number.isFinite(n) && n >= 0) state[key] = n;
  }
  for (const key of ['hunterName', 'palicoName'] as const) {
    const name = saved[key];
    if (typeof name === 'string') state[key] = name;
  }
  if (typeof saved.autoBuyPotions === 'boolean') state.autoBuyPotions = saved.autoBuyPotions;
  if (typeof saved.autoSosOnDanger === 'boolean') state.autoSosOnDanger = saved.autoSosOnDanger;
  const threshold = saved.autoPotionThreshold;
  if (typeof threshold === 'number' && threshold >= 0 && threshold <= 1) state.autoPotionThreshold = threshold;
  state.sosFlares = Math.min(SOS_FLARE_LIMIT, count(saved.sosFlares, state.sosFlares));
  if (Array.isArray(saved.cloudSosPool)) state.cloudSosPool = saved.cloudSosPool.filter(isSosProfile);
  if (saved.gameSpeed === 0.5 || saved.gameSpeed === 2) state.gameSpeed = saved.gameSpeed;

  if (saved.mode === 'hunt') state.mode = 'hunt';
  if (saved.difficulty === 'high' || saved.difficulty === 'tempered') state.difficulty = saved.difficulty;
  if (saved.encounterPolicy === 'skip_apex' || saved.encounterPolicy === 'evade_all') {
    state.encounterPolicy = saved.encounterPolicy;
  }
  if (saved.finishPolicy === 'capture') state.finishPolicy = 'capture';
  if (isKnownId(ZONES, saved.activeZoneId)) state.activeZoneId = saved.activeZoneId;
  if (isKnownId(MONSTERS, saved.targetMonsterId)) state.targetMonsterId = saved.targetMonsterId;
  if (isKnownId(SUPPORT_NPCS, saved.activeNpcId)) state.activeNpcId = saved.activeNpcId;
  for (const zone of Object.keys(ZONES) as ZoneId[]) {
    const weather = saved.weatherByZone?.[zone];
    if (isKnownId(ZONES[zone].weatherInfo, weather)) state.weatherByZone[zone] = weather;
  }
  for (const id of Object.keys(SUPPORT_NPCS) as NpcId[]) {
    state.npcLevels[id] = count(saved.npcLevels?.[id]) || 1;
    state.npcExp[id] = count(saved.npcExp?.[id]);
  }

  // Never resume a serialized fight or carry its timers into a new hunt.
  state.phase = state.mode === 'hunt' ? 'tracking' : 'gathering';
  state.phaseDurationMs = state.mode === 'hunt' ? TRACKING_DURATION_MS : GATHER_DURATION_MS;
  if (saved.phase === state.phase) state.phaseProgressMs = count(saved.phaseProgressMs);
  state.settlement = restoreSettlement(saved.settlement,state.hr);
  for (const type of Object.keys(state.tactics) as WeaponType[]) {
    const p=state.tactics[type]?.scrolls;
    if (!p) continue;
    const known=learned(state,type);
    for (const book of ['red','blue'] as const) {
      p[book]=p[book].map((id,i)=>id===2&&!known[i]?Number(book==='blue'):id);
    }
  }
  state.materials = restoreMaterials(saved.materials);
  state.codex = restoreCodex(saved.codex);
  state.activeEvent = restoreEvent(saved.activeEvent);
  if (Array.isArray(saved.investigations)) {
    state.investigations = saved.investigations.filter(
      (c): c is GameState['investigations'][number] =>
        isRecord(c) &&
        typeof c.id === 'string' &&
        typeof c.title === 'string' &&
        isKnownId(ZONES, c.zoneId) &&
        Array.isArray(c.monsterIds) &&
        c.monsterIds.length >= 1 &&
        c.monsterIds.every((mid) => isKnownId(MONSTERS, mid)) &&
        count(c.usesLeft) > 0
    ).slice(0, 6);
  }
  state.activeInvestigation = null;
  state.pendingOfflineReport = restoreReport(saved.pendingOfflineReport);
  const logs = Array.isArray(saved.logs) ? saved.logs.filter(isLog) : [];
  if (logs.length) state.logs = logs;
  state.lastSavedAt = count(saved.lastSavedAt) || now;
  return state;
}
