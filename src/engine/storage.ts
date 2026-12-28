import type { GameState } from '../types/game';
import { createInitialGameState, SAVE_VERSION } from './save/initialState';
import { migrateSave } from './save/migrations';
import { computeOfflineProgress } from './simulation';

export { createInitialGameState };

const STORAGE_KEY = `mh_wilds_idle_save_v${SAVE_VERSION}`;
const LEGACY_KEY = 'mh_wilds_idle_save_v1';

export function loadGameState(): GameState {
  const now = Date.now();
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY);
    if (!raw) return createInitialGameState(now);
    const state = migrateSave(JSON.parse(raw), now);
    if (!state) return createInitialGameState(now);
    // A cold start clears the flare cooldown; importing a code retains it.
    state.sosCooldownMs = 0;
    return computeOfflineProgress(state, (now - state.lastSavedAt) / 1000)?.nextState ?? state;
  } catch {
    return createInitialGameState(now);
  }
}

export function saveGameState(state: GameState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage may be unavailable or full; the in-memory game remains playable.
  }
}

export function exportSaveCode(state: GameState): string {
  const json = JSON.stringify(state);
  return btoa(unescape(encodeURIComponent(json)));
}

export function importSaveCode(code: string): GameState | null {
  try {
    const json = decodeURIComponent(escape(atob(code.trim())));
    const now = Date.now();
    const state = migrateSave(JSON.parse(json), now);
    // Re-importing an old code must not award another offline interval.
    if (state) state.lastSavedAt = now;
    return state;
  } catch {
    return null;
  }
}

export function clearGameState(): GameState {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    // Reset the in-memory state even if storage is unavailable.
  }
  return createInitialGameState();
}
