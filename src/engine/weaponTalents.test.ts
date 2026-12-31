import { expect, it } from 'vitest';
import { WEAPON_TALENT_TREES } from '../data/weaponTalents';
import { createInitialGameState } from './save/initialState';
import { computeWeaponTalentEffects, getWeaponMasteryProgress } from './weaponTalents';
import { unlockWeaponTalent } from './actions';

it('126 对抉择左右触发不同，免费切换不继承另一侧专属动作', () => {
  let count = 0;
  for (const tree of Object.values(WEAPON_TALENT_TREES)) {
    const type = tree.weaponType;
    for (const branch of ['a','b','c']) {
      let s = createInitialGameState();
      s.weaponMasteryExp[type] = 15000;
      s = unlockWeaponTalent(s,type,type + '_root');
      s = unlockWeaponTalent(s,type,type + '_' + branch + '1');
      for (const tier of [2,3,4]) {
        const id = type + '_' + branch + tier;
        const a = tree.nodes.find(n => n.id === id)!;
        const b = tree.nodes.find(n => n.id === id + '_alt')!;
        expect(a.trigger).toBeTruthy();
        expect(b.trigger).toBeTruthy();
        expect(a.trigger).not.toEqual(b.trigger);
        s = unlockWeaponTalent(s, type, a.id);
        const swapped = unlockWeaponTalent(s, type, b.id);
        expect(getWeaponMasteryProgress(swapped,type).spentPoints).toBe(getWeaponMasteryProgress(s,type).spentPoints);
        expect(computeWeaponTalentEffects(swapped,type).triggers.has(b.trigger!)).toBe(true);
        if (a.mods.signature) expect(computeWeaponTalentEffects(swapped,type).signatures.has(a.mods.signature)).toBe(false);
        count++;
      }
    }
  }
  expect(count).toBe(126);
});
