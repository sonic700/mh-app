import { expect, it } from 'vitest';
import { MONSTERS } from '../data/monsters';
import { WEAPON_LIST, WEAPON_TYPE_META } from '../data/equipment';
import { presetFor } from '../data/tactics';
import type { WeaponType, TacticPreset } from '../types/game';
import { createInitialGameState } from './save/initialState';
import { dispatchTargetHunt } from './actions';
import { stepGameState } from './simulation';
import { elementMatch } from './stats';

function hunt(type: WeaponType, id: string, preset: TacticPreset, seed: number, branches = 'ab', alt = false) {
  const state = createInitialGameState(1000);
  const m = MONSTERS[id];
  const pool = WEAPON_LIST.filter(w => w.type === type && w.rank === 'high' && w.series !== 'zoh_shia');
  const value = (w: typeof pool[number]) => w.trueRaw * elementMatch(m,w.element).multiplier;
  const w = pool.sort((a,b) => value(b) - value(a))[0];
  state.hr = 9;
  state.difficulty = 'tempered';
  state.codex.arkveld = { kills: 1, highRankKills: 1 } as typeof state.codex[string];
  state.codex.zoh_shia = { kills: 1 } as typeof state.codex[string];
  state.equippedWeaponId = w.id;
  state.ownedWeaponIds.push(w.id);
  state.weaponEnhanceLevels[w.id] = 5;
  for (const slot of ['helm','chest','arms','waist','legs'] as const) {
    const armor = 'arkveld_hr_' + slot;
    state.equippedArmor[slot] = armor;
    state.ownedArmorIds.push(armor);
    state.armorEnhanceLevels[armor] = 5;
  }
  state.tactics[type] = presetFor(type, preset);
  state.weaponMasteryExp[type] = 15000;
  state.weaponTalents[type] = [type + '_root', ...branches.split('').flatMap(b => [1,2,3,4,5].map(t => type + '_' + b + t + (alt && t >= 2 && t <= 4 ? '_alt' : '')))];
  state.autoSosOnDanger = false;
  state.sosFlares = 0;
  state.activeNpcId = 'alessa';
  state.hunterHp = 125;
  let s = dispatchTargetHunt(state, id);
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 1100 && !s.lastVictory && !s.lastDefeat; i++) s = stepGameState(s, 250, random, 1000 + 250 * i).state;
  return s.lastVictory;
}

it('14 种武器分别可独立击败 29 只历战怪，未使用 SOS', () => {
  const failed: string[] = [];
  for (const type of Object.keys(WEAPON_TYPE_META) as WeaponType[]) {
    for (const id of Object.keys(MONSTERS)) {
      const victory = hunt(type, id, 'balanced', 42) ?? hunt(type, id, 'safe', 7, 'ac') ?? hunt(type, id, 'counter', 93, 'bc');
      if (!victory || victory.report?.assisted) failed.push(type + ':' + id);
    }
  }
  expect(failed).toEqual([]);
}, 120000);

it('操虫棍三流派左右两路及混搭分别产生不同战斗结果', () => {
  for (const b of ['a','b','c','ac']) {
    const left = hunt('insect_glaive','rey_dau','balanced',7,b);
    const right = hunt('insect_glaive','rey_dau','balanced',7,b,true);
    expect(left, b).toBeTruthy();
    expect(right,b).toBeTruthy();
    expect([left?.elapsedMs, left?.maxSingleHit, left?.report?.hunter]).not.toEqual([right?.elapsedMs, right?.maxSingleHit, right?.report?.hunter]);
  }
});
