import { expect, it } from 'vitest';
import { buildRecommendedLoadout, buildLoadoutForDesiredSkills } from './loadouts';
import { createInitialGameState } from './save/initialState';
import { equipPlan } from './actions';
import { ARMORS } from '../data/equipment';
import { gearBill, affordable } from './gearAvailability';

it('指定技能优先于装等，针对雌火龙时默认保留操虫棍', () => {
  const s = createInitialGameState();
  s.hr = 8;
  s.targetMonsterId = 'rathian';
  s.ownedArmorIds.push('blangonga_hr_helm');
  s.ownedWeaponIds.push('hope_glaive', 'rey_dau_ls');
  s.equippedWeaponId = 'hope_glaive';
  expect(buildLoadoutForDesiredSkills(s, { botanist: 1 }).allMet).toBe(true);
  for (const mode of ['stable','target_dps','break'] as const) expect(buildRecommendedLoadout(s, mode).weaponId).toBe('hope_glaive');
  expect(buildRecommendedLoadout(s, 'target_dps', {scope:'all'}).weaponId).toBe('rey_dau_ls');
});

it('整套共享预算；拒绝未确认制作和过期库存', () => {
  const s = createInitialGameState();
  s.hr = 8;
  s.codex.zoh_shia = { kills: 1 } as typeof s.codex[string];
  const a = ARMORS.hope_hr_helm;
  s.zenny = a.craftCost.zenny;
  s.materials = { ...a.craftCost.materials };
  const p = buildRecommendedLoadout(s, 'survival', { source:'craft', scope:'exact' });
  const { ids, cost } = gearBill(s, p.weaponId, p.equippedArmor);
  expect(ids.length).toBe(1);
  expect(affordable(s, cost)).toBe(true);
  expect(equipPlan(s, p, false)).toBe(s);
  expect(equipPlan(s, p, true).zenny).toBe(s.zenny - cost.zenny);
  s.materials = {};
  expect(equipPlan(s, p, true)).toBe(s);
});
