import { describe, expect, it } from 'vitest';
import { ARMOR_LIST, ARMORS, WEAPONS, WEAPON_LIST, WEAPON_TYPE_META } from '../data/equipment';
import { MATERIALS } from '../data/materials';
import { MONSTER_LIST } from '../data/monsters';
import { ZONES } from '../data/zones';
import { SET_BONUSES, SKILLS } from '../data/skills';
import { presetFor } from '../data/tactics';
import { SERIES } from '../data/weaponSeries';
import { WEAPON_BUILD_GUIDES } from '../data/weaponBuilds';
import { craftOrEquipArmor, craftOrEquipWeapon, dispatchTargetHunt, enhanceEquippedWeapon } from './actions';
import { createInitialGameState, exportSaveCode, importSaveCode } from './storage';
import { calculateHunterHit, computeHunterStats, elementMatch, targetDps, weaponEnhanceCost } from './stats';
import { stepGameState } from './simulation';

const base = createInitialGameState(1);

describe('装备完整性', () => {
  it('每个系列覆盖全部武器和五个部位，护石单列', () => {
    expect(Object.keys(WEAPONS)).toHaveLength(420);
    expect(Object.keys(ARMORS)).toHaveLength(170);
    expect(ARMOR_LIST.filter(a => a.slot === 'charm')).toHaveLength(20);
    expect(SERIES).toHaveLength(30);
    for (const s of SERIES) {
      const types = WEAPON_LIST.filter(w => w.series === s.key).map(w => w.type);
      expect(types.sort()).toEqual(Object.keys(WEAPON_TYPE_META).sort());
      const pieces = ARMOR_LIST.filter(a => a.setKey === s.key);
      expect(pieces.map(a => a.slot).sort()).toEqual(['arms','chest','helm','legs','waist']);
      if (s.key === 'hope') continue;
      const id = pieces[0].setBonusId!;
      expect(SET_BONUSES[id]).toBeDefined();
      for (const n of [1, 2, 4, 5]) {
        const equippedArmor = { ...base.equippedArmor };
        for (const a of pieces.slice(0, n)) equippedArmor[a.slot] = a.id;
        const stats = computeHunterStats({ ...base, equippedArmor });
        expect(stats.activeSetBonuses).toEqual(n === 1 ? [] : [{ id, pieces: n }]);
      }
    }
  });

  it('每件装备的素材可达，恰好扣费一次，复装免费', () => {
    const sources = new Map<string, number>([['tempered_badge', 7]]);
    for (const zone of Object.values(ZONES)) {
      for (const d of zone.gatherPool) sources.set(d.materialId, Math.min(zone.unlockHr, sources.get(d.materialId) ?? Infinity));
    }
    for (const m of MONSTER_LIST) {
      for (const d of m.drops) {
        if (!d.partBreakOnly && !d.tailSeverOnly && d.chance > 0) {
          sources.set(d.materialId, Math.min(m.unlockHr, sources.get(d.materialId) ?? Infinity));
        }
      }
    }
    for (const item of [...WEAPON_LIST, ...ARMOR_LIST]) {
      const { zenny, materials } = item.craftCost;
      for (const [k, n] of Object.entries(materials)) {
        expect(MATERIALS[k]).toBeDefined();
        expect(sources.get(k), item.id + ':' + k).toBeLessThanOrEqual(item.unlockHr);
        expect(n).toBeGreaterThan(0);
      }
      for (const [k, n] of Object.entries(item.skills)) {
        expect(n).toBeLessThanOrEqual(SKILLS[k as keyof typeof SKILLS].maxLevel);
      }
      const state = { ...base, hr: item.unlockHr, zenny, materials };
      const craft = 'slot' in item ? craftOrEquipArmor : craftOrEquipWeapon;
      if (zenny > 0) {
        expect(craft({ ...state, zenny: zenny - 1 }, item.id).zenny).toBe(zenny - 1);
        expect(craft({ ...state, materials: {} }, item.id).zenny).toBe(zenny);
      }
      const result = craft(state, item.id);
      expect('slot' in item ? result.equippedArmor[item.slot] : result.equippedWeaponId).toBe(item.id);
      expect(result.zenny).toBe(0);
      for (const k of Object.keys(materials)) expect(result.materials[k] ?? 0).toBe(0);
      expect(craft(result, item.id)).toBe(result);
    }
  });

  it('强化至 +5 并保留导入存档，错误槽位回退', () => {
    const id = 'arkveld_hammer';
    let state = craftOrEquipWeapon({ ...base, hr: 8, ownedWeaponIds: [id] }, id);
    for (let i = 0; i < 5; i++) {
      const cost = weaponEnhanceCost(i, 6);
      state = enhanceEquippedWeapon({ ...state, zenny: cost.zenny, materials: { [cost.oreId]: cost.oreQty } }, id);
    }
    expect(state.weaponEnhanceLevels[id]).toBe(5);
    expect(enhanceEquippedWeapon(state, id)).toBe(state);
    const restored = importSaveCode(exportSaveCode({ ...state, equippedArmor: { ...state.equippedArmor, arms: 'hope_legs', helm: null } }));
    expect(restored?.equippedWeaponId).toBe(id);
    expect(restored?.weaponEnhanceLevels[id]).toBe(5);
    expect(restored?.equippedArmor.arms).toBe('hope_arms');
    expect(restored?.equippedArmor.helm).toBeNull();
  });
});

describe('武器循环与数值', () => {
  it('十四类武器均有攻略、实战行为及合理的持续输出', () => {
    const times: number[] = [];
    for (const weapon of WEAPON_LIST.filter(w => w.series === 'rey_dau')) {
      expect(WEAPON_BUILD_GUIDES[weapon.type].length).toBeGreaterThanOrEqual(2);
      const setup = { ...base, hr: 8, difficulty: 'high' as const, autoSosOnDanger: false, potions: 100,
        equippedWeaponId: weapon.id, equippedArmor: { ...base.equippedArmor, ...Object.fromEntries(ARMOR_LIST.filter(a => a.setKey === 'rey_dau').map(a => [a.slot, a.id])) } };
      // 每类武器使用相同种子；恒定掷骰会让某些武器每次都反击，另一些从不反击。
      const runTimes: number[] = [];
      let victories = 0;
      for (let seed = 1; seed <= 6; seed++) {
        let r = seed;
        const rng = () => (r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 4294967296;
        const tactics = { [weapon.type]: presetFor(weapon.type, 'balanced') };
        let state = dispatchTargetHunt({ ...setup, hunterHp: computeHunterStats(setup).maxHp, tactics }, 'uth_duna');
        let active = false;
        let t = 0;
        while (t < 120000 && !state.totalKills && state.totalCarts < 3) {
          t += 250;
          const step = stepGameState(state, 250, rng, t);
          state = step.state;
          active ||= !!state.combat?.weaponStage || !!state.combat?.weaponGauge;
        }
        expect(active, weapon.type).toBe(true);
        expect(state.totalKills || state.totalCarts === 3, weapon.type).toBeTruthy();
        if (state.totalKills) { victories++; runTimes.push(t); }
      }
      expect(victories, weapon.type).toBeGreaterThanOrEqual(3);
      times.push(runTimes.reduce((a, b) => a + b, 0) / victories);
    }
    expect(Math.max(...times) / Math.min(...times)).toBeLessThan(1.65);
  });
});

it('14 种武器 × 29 个目标 × 6 种属性：相性与实际伤害、预估输出一致', () => {
  const elements = ['none', 'water', 'fire', 'ice', 'dragon', 'thunder'] as const;
  let checked = 0;
  for (const w of WEAPON_LIST.filter(w => w.series === 'hope')) {
    const original = computeHunterStats({ ...base, equippedWeaponId: w.id });
    for (const m of MONSTER_LIST) for (const element of elements) {
      const stats = { ...original, element, elementValue: element === 'none' ? 0 : 300 };
      const immune = element !== 'none' && m.elemHitzones[element] === 0;
      const hit = calculateHunterHit(stats, m, {}, { shell: 1, isFocusStrike: true, weaponMotionMult: 4 }, () => .5);
      expect(hit.damage === 0).toBe(immune);
      expect(targetDps(stats, m) === 0).toBe(immune);
      checked++;
    }
  }
  expect(checked).toBe(14 * MONSTER_LIST.length * 6);
  expect(MONSTER_LIST).toHaveLength(29);
});

it('属性阈值两侧的倍率及纯物理例外', () => {
  const m = MONSTER_LIST[0];
  const values = [0, 1, 5, 6, 10, 11, 15, 16, 20, 21, 25, 26, 30];
  expect(values.map(water => elementMatch({ ...m, elemHitzones: { ...m.elemHitzones, water } }, 'water').multiplier))
    .toEqual([0, .25, .25, .55, .55, .85, .85, 1.1, 1.1, 1.35, 1.35, 1.6, 1.6]);
  expect(elementMatch(m, 'none').multiplier).toBe(.85);
});
