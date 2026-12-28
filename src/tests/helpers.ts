import { dispatchTargetHunt } from '../engine/actions';
import { stepGameState } from '../engine/simulation';
import { createInitialGameState } from '../engine/storage';
import type { GameState } from '../types/game';

export const START_MS = 1_000;
export const fixedRoll = () => 0.5;

export function startHunt(overrides: Partial<GameState> = {}) {
  const state = { ...createInitialGameState(START_MS), ...overrides };
  return dispatchTargetHunt(state, state.targetMonsterId);
}

export function advance(state: GameState, ticks: number, deltaMs = 400): GameState {
  for (let i = 0; i < ticks; i++) {
    state = stepGameState(state, deltaMs, fixedRoll, state.lastSavedAt + deltaMs).state;
  }
  return state;
}
