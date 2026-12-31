import { expect, it } from 'vitest';
import { bestAvailable, gearStatus, artianReady } from './gearAvailability';
import { ARMOR_LIST, ARMORS, WEAPONS } from '../data/equipment';
import { createInitialGameState } from './save/initialState';

it('解禁上位不等于能制作，可用档位随部位、金币、素材变化', () => {
  const s = createInitialGameState();
  s.hr = 8;
  s.codex.zoh_shia = { kills: 1 } as typeof s.codex[string];
  const list = ARMOR_LIST.filter(a => a.slot === 'helm');
  expect(bestAvailable(s, list)?.id).toBe('hope_helm');
  expect(artianReady(s)).toBe(false);
  const a = ARMORS.hope_hr_helm;
  s.materials = { ...a.craftCost.materials };
  s.zenny = a.craftCost.zenny - 1;
  expect(gearStatus(s, a)).toBe('missing');
  s.zenny++;
  expect(bestAvailable(s, list)?.rarity).toBe(4);
  expect(bestAvailable(s, list, 'low')?.rank).toBe('low');
  expect(bestAvailable(s,[WEAPONS.hope_longsword])?.rank).toBe('low');
  s.ownedArmorIds.push('arkveld_hr_helm');
  expect(bestAvailable(s, list)?.rarity).toBe(6);
});
