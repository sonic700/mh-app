import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ARMORS, WEAPONS } from '../data/equipment';
import { NPC_ORDER } from '../data/npcs';
import {
  clearGameState, createInitialGameState, exportSaveCode, importSaveCode, loadGameState, saveGameState,
} from '../engine/storage';
import { advance, START_MS, startHunt } from './helpers';

const key = 'mh_wilds_idle_save_v2';
const legacyKey = 'mh_wilds_idle_save_v1';
const store = new Map<string, string>();

beforeEach(() => {
  vi.useFakeTimers({ now: START_MS });
  vi.stubGlobal('localStorage', {
    getItem: (id: string) => store.get(id) ?? null,
    setItem: (id: string, raw: string) => store.set(id, raw),
    removeItem: (id: string) => store.delete(id),
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  store.clear();
});

describe('save compatibility', () => {
  it.each(NPC_ORDER)('keeps selected support hunter %s and progression through both paths', id => {
    const state = createInitialGameState();
    state.hr = 8;
    state.activeNpcId = id;
    state.npcLevels[id] = 4;
    state.npcExp[id] = 73;
    state.hunterName = '猎人 · 测试';
    saveGameState(state);
    expect(loadGameState()).toEqual(state);
    expect(importSaveCode(exportSaveCode(state))).toEqual(state);
  });

  it('preserves the whole inventory, worn gear and enhancements after an offline hunt', () => {
    const state = startHunt({ ownedWeaponIds: Object.keys(WEAPONS), ownedArmorIds: Object.keys(ARMORS),
      equippedWeaponId: 'gore_ls', weaponEnhanceLevels: { gore_ls: 5, hope_longsword: 2 } });
    state.equippedArmor.helm = 'gore_helm';
    saveGameState(state);
    vi.setSystemTime(START_MS + 60_000);
    const loaded = loadGameState();
    const imported = importSaveCode(exportSaveCode(state))!;
    expect(loaded.pendingOfflineReport?.elapsedSec).toBe(60);
    expect(imported.pendingOfflineReport).toBeNull();
    expect(imported.lastSavedAt).toBe(Date.now());
    for (const next of [loaded, imported]) {
      expect(new Set(next.ownedWeaponIds)).toEqual(new Set(state.ownedWeaponIds));
      expect(new Set(next.ownedArmorIds)).toEqual(new Set(state.ownedArmorIds));
      expect(next.equippedArmor).toEqual(state.equippedArmor);
      expect(next.equippedWeaponId).toBe('gore_ls');
      expect(next.weaponEnhanceLevels).toEqual(state.weaponEnhanceLevels);
    }
  });

  it('migrates partial v1 data and clears both slots on reset', () => {
    const legacy = { version: 1, hr: 4, equippedWeaponId: 'hope_longsword', npcLevels: { kai: 3 } };
    store.set(legacyKey, JSON.stringify(legacy));
    const loaded = loadGameState();
    expect(loaded).toMatchObject({ version: 2, hr: 4, difficulty: 'low', npcLevels: { kai: 3, olivia: 1 } });
    expect(importSaveCode(btoa(JSON.stringify(legacy)))).toEqual(loaded);
    saveGameState({ ...loaded, hr: 5 });
    expect(loadGameState().hr).toBe(5);
    clearGameState();
    expect(store.size).toBe(0);
  });

  it('repairs bad references identically without discarding valid progress', () => {
    const raw = JSON.stringify({ hr: 7, zenny: 800, equippedWeaponId: 'missing', ownedArmorIds: {},
      equippedArmor: { helm: 'hope_legs', arms: null }, weaponEnhanceLevels: { missing: 2, gore_ls: 10 },
      activeZoneId: 'missing', activeNpcId: 'missing', difficulty: 'missing', materials: { herb: 9 },
      pendingOfflineReport: {}, logs: [null], activeEvent: {}, npcLevels: { kai: -1 } });
    store.set(key, raw);
    const loaded = loadGameState();
    expect(importSaveCode(btoa(raw))).toEqual(loaded);
    expect(loaded).toMatchObject({ hr: 7, zenny: 800, activeZoneId: 'windward_plains', activeNpcId: 'olivia',
      difficulty: 'low', equippedWeaponId: 'hope_longsword', equippedArmor: { helm: 'hope_helm', arms: null },
      materials: { herb: 9 }, activeEvent: null, pendingOfflineReport: null, npcLevels: { kai: 1 } });
    expect(loaded.weaponEnhanceLevels).toEqual({ gore_ls: 5 });
  });

  it('discards in-progress combat and uses the correct tracking clock', () => {
    const fighting = advance(startHunt(), 10);
    expect(fighting.combat).not.toBeNull();
    expect(importSaveCode(exportSaveCode(fighting))).toMatchObject({
      phase: 'tracking', phaseDurationMs: 2200, phaseProgressMs: 0, combat: null,
    });
  });

  it('rejects unreadable and unsupported codes without touching local progress', () => {
    saveGameState({ ...createInitialGameState(), hr: 9 });
    for (const code of ['?', btoa('null'), btoa('{}'), btoa('{"version":99,"hr":1,"equippedWeaponId":"x"}')]) {
      expect(importSaveCode(code)).toBeNull();
    }
    expect(loadGameState().hr).toBe(9);
  });
});
