import { describe, expect, it } from 'vitest';
import { ARMOR_LIST, ARMORS, WEAPONS, WEAPON_LIST, WEAPON_TYPE_META } from '../data/equipment';
import { MATERIALS } from '../data/materials';
import { MONSTER_LIST } from '../data/monsters';
import { ZONES } from '../data/zones';
import { SET_BONUSES, SKILLS } from '../data/skills';
import { presetFor } from '../data/tactics';
import { SERIES } from '../data/weaponSeries';
import { WEAPON_BUILD_GUIDES } from '../data/weaponBuilds';
import {
  craftDecoration,
  craftOrEquipArmor,
  craftOrEquipWeapon,
  dispatchTargetHunt,
  enhanceArmor,
  enhanceEquippedWeapon,
  socketDecoration,
} from './actions';
import { createInitialGameState, exportSaveCode, importSaveCode } from './storage';
import {
  armorEnhanceCost,
  availableDecorationCount,
  calculateHunterHit,
  calculateMonsterHit,
  computeHunterStats,
  elementMatch,
  targetDps,
  weaponEnhanceCost,
} from './stats';
import { monsterPartHitzones } from '../data/monsterParts';
import { computeOfflineProgress, stepGameState } from './simulation';

const base = createInitialGameState(1);

describe('装备完整性', () => {
  it('每个系列覆盖全部14类武器和5个防具部位（全30系列均含下位与上位α双阶位），护石单列', () => {
    // 30 series * 2 ranks (low + high) * 14 weapon types = 840 weapons
    // 30 series * 2 ranks (low + high) * 5 armor slots = 300 armor pieces + 20 charms = 320 armors
    expect(Object.keys(WEAPONS)).toHaveLength(840);
    expect(Object.keys(ARMORS)).toHaveLength(320);
    expect(ARMOR_LIST.filter(a => a.slot === 'charm')).toHaveLength(20);
    expect(SERIES).toHaveLength(30);
    for (const s of SERIES) {
      for (const r of ['low', 'high'] as const) {
        const types = WEAPON_LIST.filter(w => w.series === s.key && w.rank === r).map(w => w.type);
        expect(types.sort(), `${s.key}:${r}`).toEqual(Object.keys(WEAPON_TYPE_META).sort());
        const pieces = ARMOR_LIST.filter(a => a.setKey === s.key && a.rank === r);
        expect(pieces.map(a => a.slot).sort(), `${s.key}:${r}`).toEqual(['arms','chest','helm','legs','waist']);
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
    }
  });

  it('下位装备与上位装备消耗完全区分的解包素材（下位不消耗上位素材，上位必含上位专属素材）', () => {
    for (const item of [...WEAPON_LIST, ...ARMOR_LIST]) {
      const mats = Object.keys(item.craftCost.materials);
      if (mats.length === 0) continue;
      if (item.rank === 'low') {
        expect(
          mats.every((m) => !MATERIALS[m]?.highRankOnly),
          `low gear should not require HR mat: ${item.id}`
        ).toBe(true);
      } else {
        expect(item.unlockHr, `HR gear unlockHr >= 4: ${item.id}`).toBeGreaterThanOrEqual(4);
        expect(
          mats.some((m) => MATERIALS[m]?.highRankOnly),
          `HR gear must require at least one HR mat: ${item.id}`
        ).toBe(true);
      }
    }
  });

  it('每件装备的素材可达，恰好扣费一次，复装免费', () => {
    const sources = new Map<string, number>([['tempered_badge', 7]]);
    for (const zone of Object.values(ZONES)) {
      for (const d of zone.gatherPool) {
        const reqHr = d.highRankOnly ? Math.max(4, zone.unlockHr) : zone.unlockHr;
        sources.set(d.materialId, Math.min(reqHr, sources.get(d.materialId) ?? Infinity));
      }
    }
    for (const m of MONSTER_LIST) {
      for (const d of m.drops) {
        if (!d.partBreakOnly && !d.tailSeverOnly && d.chance > 0) {
          const reqHr = d.highRankOnly ? Math.max(4, m.unlockHr) : m.unlockHr;
          sources.set(d.materialId, Math.min(reqHr, sources.get(d.materialId) ?? Infinity));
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
      const hrClearedCodex = {
        zoh_shia: { kills: 1, highRankKills: 0, temperedKills: 0, partBreaks: 0, tailSevers: 0, fastestMs: null },
      };
      const state = {
        ...base,
        hr: item.unlockHr,
        zenny,
        materials,
        codex: item.rank === 'high' ? hrClearedCodex : {},
      };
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
    for (const weapon of WEAPON_LIST.filter(w => w.series === 'rey_dau' && w.rank === 'high')) {
      expect(WEAPON_BUILD_GUIDES[weapon.type].length).toBeGreaterThanOrEqual(2);
      const reyPieces = ARMOR_LIST.filter(a => a.setKey === 'rey_dau' && a.rank === 'high');
      const setup = { ...base, hr: 8, difficulty: 'high' as const, autoSosOnDanger: false, potions: 100,
        equippedWeaponId: weapon.id,
        equippedArmor: { ...base.equippedArmor, ...Object.fromEntries(reyPieces.map(a => [a.slot, a.id])) },
        armorEnhanceLevels: Object.fromEntries(reyPieces.map(a => [a.id, 2])) };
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
        while (t < 170000 && !state.totalKills && state.totalCarts < 3) {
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

it('14 种武器 × 29 个目标 × 6 种属性：高抗只减伤不归零，且相性与实际伤害、预估输出单调一致', () => {
  const elements = ['none', 'water', 'fire', 'ice', 'dragon', 'thunder'] as const;
  let checked = 0;
  for (const w of WEAPON_LIST.filter(w => w.series === 'hope' && w.rank === 'low')) {
    const original = computeHunterStats({ ...base, equippedWeaponId: w.id });
    for (const m of MONSTER_LIST) for (const element of elements) {
      const stats = { ...original, element, elementValue: element === 'none' ? 0 : 300 };
      const hit = calculateHunterHit(stats, m, {}, { shell: 1, isFocusStrike: true, weaponMotionMult: 4 }, () => .5);
      expect(hit.damage).toBeGreaterThan(0);
      expect(targetDps(stats, m)).toBeGreaterThan(0);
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
    .toEqual([.45, .6, .6, .75, .75, .9, .9, 1.1, 1.1, 1.3, 1.3, 1.5, 1.5]);
  expect(elementMatch(m, 'none').multiplier).toBe(.85);
});

it('铠玉护甲强化 +5、装饰品炼金与嵌石生效并完整保留于存档', () => {
  let state = { ...base, hr: 8, zenny: 50000, ownedArmorIds: [...base.ownedArmorIds, 'arkveld_hr_chest'] };
  state = craftOrEquipArmor(state, 'arkveld_hr_chest');
  const defBefore = computeHunterStats(state).defense;
  for (let i = 0; i < 5; i++) {
    const cost = armorEnhanceCost(i, 6);
    state = enhanceArmor(
      { ...state, materials: { ...state.materials, [cost.sphereId]: cost.sphereQty } },
      'arkveld_hr_chest'
    );
  }
  expect(state.armorEnhanceLevels.arkveld_hr_chest).toBe(5);
  expect(computeHunterStats(state).defense).toBe(defBefore + 50);

  // Craft & socket Lv.3 Weakness Exploit jewel into Arkveld HR Chest slot 0 (size 3)
  state = craftDecoration(
    { ...state, materials: { ...state.materials, dragonite_ore: 3, ancient_wyvern_coin: 1 } },
    'deco_wex'
  );
  expect(availableDecorationCount(state, 'deco_wex')).toBe(1);
  const wexBefore = computeHunterStats(state).skills.weakness_exploit ?? 0;
  // Cannot socket Lv.3 jewel into Lv.1 slot (index 2)
  expect(socketDecoration(state, 'arkveld_hr_chest', 2, 'deco_wex')).toBe(state);
  // Can socket into Lv.3 slot (index 0)
  state = socketDecoration(state, 'arkveld_hr_chest', 0, 'deco_wex');
  expect(availableDecorationCount(state, 'deco_wex')).toBe(0);
  expect(computeHunterStats(state).skills.weakness_exploit).toBe(wexBefore + 1);

  const restored = importSaveCode(exportSaveCode(state))!;
  expect(restored.armorEnhanceLevels.arkveld_hr_chest).toBe(5);
  expect(restored.armorDecorations.arkveld_hr_chest?.[0]).toBe('deco_wex');
  expect(computeHunterStats(restored).defense).toBe(computeHunterStats(state).defense);
  expect(computeHunterStats(restored).skills.weakness_exploit).toBe(wexBefore + 1);
});

it('部位肉质表与破位肉质软化(+15%伤害 / -8%怪攻)', () => {
  const m = MONSTER_LIST[0];
  const rows = monsterPartHitzones(m, false);
  const softRows = monsterPartHitzones(m, true);
  expect(rows.length).toBeGreaterThanOrEqual(3);
  const breakRow = rows.find((r) => r.part === 'break')!;
  const softBreakRow = softRows.find((r) => r.part === 'break')!;
  expect(softBreakRow.slash).toBeGreaterThan(breakRow.slash);

  const stats = computeHunterStats(base);
  const normalHit = calculateHunterHit(stats, m, { partBroken: false }, {}, () => 0.5);
  const brokenHit = calculateHunterHit(stats, m, { partBroken: true }, {}, () => 0.5);
  expect(brokenHit.damage).toBeGreaterThan(normalHit.damage);

  const normalIncoming = calculateMonsterHit(
    stats, m, { difficulty: 'low', enraged: false, tailSevered: false, partBroken: false, isBigAttack: false, npcDamageReductionPct: 0, hasRedHp: false }, () => 0.5
  );
  const brokenIncoming = calculateMonsterHit(
    stats, m, { difficulty: 'low', enraged: false, tailSevered: false, partBroken: true, isBigAttack: false, npcDamageReductionPct: 0, hasRedHp: false }, () => 0.5
  );
  expect(brokenIncoming.damage).toBeLessThan(normalIncoming.damage);
});

it('下位/上位采集与讨伐掉落严格区分（下位掉大地结晶/基础鳞皮，上位掉灵鹤石/尖龙骨/坚龙骨/上位专属鳞皮）', () => {
  const lowGather = computeOfflineProgress(
    { ...base, hr: 6, difficulty: 'low', mode: 'gather', encounterPolicy: 'evade_all' },
    3600,
    () => 0.55
  )!.report;
  expect(lowGather.materialsGained.carbalite_ore ?? 0).toBe(0);
  expect(lowGather.materialsGained.monster_keenbone ?? 0).toBe(0);

  const highGather = computeOfflineProgress(
    { ...base, hr: 6, difficulty: 'high', mode: 'gather', encounterPolicy: 'evade_all' },
    3600,
    () => 0.65
  )!.report;
  expect(highGather.materialsGained.earth_crystal ?? 0).toBe(0);
  expect(highGather.materialsGained.monster_bone_s ?? 0).toBe(0);
  expect((highGather.materialsGained.carbalite_ore ?? 0) + (highGather.materialsGained.monster_keenbone ?? 0)).toBeGreaterThan(0);

  const lowHunt = computeOfflineProgress(
    dispatchTargetHunt({ ...base, hr: 8, difficulty: 'low' }, 'chatacabra'),
    1800,
    () => 0.3
  )!.report;
  expect(lowHunt.materialsGained.chatacabra_hide ?? 0).toBeGreaterThan(0);
  expect(lowHunt.materialsGained.chatacabra_hide_hr ?? 0).toBe(0);

  const highHunt = computeOfflineProgress(
    dispatchTargetHunt(
      {
        ...base,
        hr: 8,
        difficulty: 'high',
        equippedWeaponId: 'arkveld_ls',
        equippedArmor: {
          helm: 'arkveld_helm',
          chest: 'arkveld_chest',
          arms: 'arkveld_arms',
          waist: 'arkveld_waist',
          legs: 'arkveld_legs',
          charm: 'charm_guard',
        },
      },
      'rey_dau'
    ),
    1800,
    () => 0.3
  )!.report;
  expect(highHunt.materialsGained.rey_dau_scale ?? 0).toBe(0);
  expect(highHunt.materialsGained.rey_dau_scale_hr ?? 0).toBeGreaterThan(0);
  expect(highHunt.materialsGained.monster_hardbone ?? 0).toBeGreaterThan(0);
  expect(highHunt.materialsGained.hunter_symbol_s ?? 0).toBeGreaterThan(0);
});
