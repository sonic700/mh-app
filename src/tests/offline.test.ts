import { describe, expect, it } from 'vitest';
import { computeOfflineProgress } from '../engine/simulation';
import { createInitialGameState } from '../engine/storage';
import { fixedRoll, START_MS, startHunt } from './helpers';

describe('offline progress', () => {
  it('starts at 30 seconds, rounds down and caps rewards at 12 hours', () => {
    const state = startHunt();
    const report = (seconds: number) => computeOfflineProgress(state, seconds, fixedRoll)?.report;
    expect(report(29.999)).toBeUndefined();
    expect(report(30.9)?.elapsedSec).toBe(30);
    expect(report(43_200)?.elapsedSec).toBe(43_200);
    expect(report(86_400)).toEqual(report(43_200));
  });

  it('credits gathering once without encounters or mutations of the input', () => {
    const state = createInitialGameState(START_MS);
    state.encounterPolicy = 'evade_all';
    const before = structuredClone(state);
    const { nextState, report } = computeOfflineProgress(state, 340, fixedRoll)!;
    expect(report).toMatchObject({ gatherCycles: 100, kills: 0, eventsTriggered: 14 });
    expect(nextState.totalGathers).toBe(100);
    expect(nextState.zenny).toBe(before.zenny + report.zennyGained);
    expect(nextState.pendingOfflineReport).toEqual(report);
    for (const [id, qty] of Object.entries(report.materialsGained)) {
      expect(nextState.materials[id]).toBe((before.materials[id] ?? 0) + qty);
    }
    expect(state).toEqual(before);
  });

  it('credits one badge and one codex entry per tempered kill', () => {
    const state = startHunt({ hr: 8, difficulty: 'tempered' });
    const { report, nextState } = computeOfflineProgress(state, 1800, fixedRoll)!;
    expect(report.kills).toBeGreaterThan(0);
    expect(nextState.materials.tempered_badge).toBe(report.kills);
    expect(nextState.codex.chatacabra.temperedKills).toBe(report.kills);
  });
});
