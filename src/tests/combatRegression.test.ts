import { presetFor, redistribute } from '../data/tactics';
import { computeOfflineProgress, stepGameState } from '../engine/simulation';
import { describe, expect, it } from 'vitest';
import { craftOrEquipWeapon, fireSosFlare, manualUsePotion, buyPotionPack, craftPotionsFromHerbs, exchangeSosFlare } from '../engine/actions';
import { advance, startHunt } from './helpers';

describe('deterministic hunt', () => {
  it('retains gear and the selected hunter on a three-cart failure', () => {
    const initial = startHunt({ hr: 8, targetMonsterId: 'arkveld', difficulty: 'tempered',
      potions: 0, autoBuyPotions: false, autoSosOnDanger: false, activeNpcId: 'rosso',
      weaponEnhanceLevels: { hope_longsword: 1 } });
    const before = structuredClone(initial);
    let state = initial;
    for (let i = 0; i < 500 && state.totalCarts < 3; i++) state = advance(state, 1);
    expect(state).toMatchObject({ totalCarts: 3, totalKills: 0, combat: null, phase: 'resting',
      activeNpcId: 'rosso', equippedWeaponId: before.equippedWeaponId, equippedArmor: before.equippedArmor,
      ownedWeaponIds: before.ownedWeaponIds, ownedArmorIds: before.ownedArmorIds,
      weaponEnhanceLevels: before.weaponEnhanceLevels });
  });

  it('preserves tracking, hit timing, part break and first kill rewards', () => {
    const tracking = advance(startHunt(), 5);
    expect(tracking.phase).toBe('tracking');
    const combat = advance(tracking, 10);
    expect(combat).toMatchObject({ phase: 'combat', hunterHp: 112, combat: { monsterHp: 274 } });
    const broken = advance(combat, 10);
    expect(broken).toMatchObject({ totalKills: 0, materials: { chatacabra_jaw: 2 } });
    const end = advance(broken, 4);
    expect(end.logs.some(l => l.text.includes('伤口破坏'))).toBe(true);
    expect(end.logs.some(l => l.text.includes('剥取：缠蛙的皮革×2'))).toBe(true);
    expect(end).toMatchObject({
      phase: 'tracking', combat: null, totalKills: 1, zenny: 720, hrExp: 55,
      materials: { chatacabra_jaw: 2, chatacabra_hide: 3 }, codex: { chatacabra: { kills: 1 } },
    });
  });

  it('charges the same for manual and automatic restocks; auto consumes one potion', () => {
    const empty = startHunt({ zenny: 120, potions: 0, hunterHp: 55, autoSosOnDanger: false });
    expect(buyPotionPack(empty)).toMatchObject({ zenny: 0, potions: 5 });
    expect(advance(empty, 15)).toMatchObject({ zenny: 0, potions: 4 });
    const short = { ...empty, zenny: 119 };
    expect(buyPotionPack(short)).toBe(short);
    expect(advance(short, 15)).toMatchObject({ zenny: 119, potions: 0 });
  });

  it('preserves crafting bonuses and caps flare exchange', () => {
    const state = startHunt({ materials: { herb: 2, honey: 1 }, potions: 0, guildPoints: 80, sosFlares: 4 });
    expect(craftPotionsFromHerbs(state)).toMatchObject({ potions: 3, materials: { herb: 0, honey: 0 } });
    const full = exchangeSosFlare(state);
    expect(full).toMatchObject({ guildPoints: 0, sosFlares: 5 });
    expect(exchangeSosFlare({ ...full, guildPoints: 80 }).guildPoints).toBe(80);
  });
});

it('砍腿打断蓄力，倒地后命中弱点，起身恢复攻击腿部', () => {
  const t = presetFor('longsword', 'trip');
  t.weights = redistribute(t.weights, 'legs', 100);
  const state = advance(startHunt({ hr: 8, targetMonsterId: 'arkveld', tactics: { longsword: t } }), 6);
  const c = state.combat!;
  state.equippedArmor.charm = 'charm_adapt';
  c.tripProgress = 10499;
  c.hunterNextAttackMs = 0;
  c.bigAttackChargeMs = 1500;
  const first = advance(state, 1, 100);
  expect(first.combat).toMatchObject({ trips: 1, downMs: 4000, bigAttackChargeMs: 0, lastTarget: 'legs' });
  const next = advance(first, 7, 250);
  expect(next.combat?.lastTarget).toBe('weak');
  expect(next.hunterHp).toBe(first.hunterHp);
  const stunned = advance(next, 15, 250);
  expect(stunned.combat?.downMs).toBe(0);
  expect(stunned.combat?.stunRemainingMs).toBeGreaterThan(0);
  expect(stunned.combat?.lastTarget).toBe('weak');
  expect(advance(stunned, 8, 250).combat?.lastTarget).toBe('legs');
});

it('同一次普攻，主动翻滚消耗耐力并推迟下一击，硬抗留下红血', () => {
  const state = advance(startHunt(), 6);
  state.combat!.monsterNextAttackMs = 0;
  const run = (p: 'safe' | 'tank') => stepGameState({ ...state, tactics: { longsword: presetFor('longsword', p) } }, 100, () => .5).state;
  const safe = run('safe'), tank = run('tank');
  expect(safe.combat?.stamina).toBe(80);
  expect(safe.hunterHp).toBeGreaterThan(tank.hunterHp);
  expect(tank.combat?.hunterRedHp).toBeGreaterThan(0);
  expect(safe.combat!.hunterNextAttackMs).toBeGreaterThan(tank.combat!.hunterNextAttackMs);
});

it.each([['low', 2000], ['high', 3000], ['tempered', 3500]] as const)('%s 自动与手动喝药共享冷却且不重复扣药', (difficulty, ms) => {
  const s = advance(startHunt({ difficulty, hr: 8, targetMonsterId: 'arkveld', autoSosOnDanger: false }), 6);
  s.equippedArmor.charm = 'charm_adapt';
  s.hunterHp = 5;
  s.combat!.monsterNextAttackMs = 10000;
  s.combat!.hunterNextAttackMs = 1000;
  const manual = manualUsePotion(s);
  expect(manual.combat).toMatchObject({ potionCooldownMs: ms, hunterNextAttackMs: 1800 });
  expect(manualUsePotion(manual)).toBe(manual);
  const auto = advance(s, 1, 100);
  expect(auto.combat!.potionCooldownMs).toBe(ms);
  expect(auto.hunterHp).toBe(manual.hunterHp);
  expect(manualUsePotion(auto)).toBe(auto);
  expect(advance(manual, 1, 100).potions).toBe(s.potions - 1);
  const cooled = advance({ ...manual, autoPotionThreshold: 0 }, ms / 100, 100);
  expect(cooled.combat!.potionCooldownMs).toBe(0);
  expect(manualUsePotion(cooled).potions).toBe(s.potions - 2);
});

function waterHunt() {
  return advance(startHunt({ hr: 8, difficulty: 'high', targetMonsterId: 'uth_duna',
    equippedWeaponId: 'uth_duna_ls', ownedWeaponIds: ['uth_duna_ls', 'rey_dau_ls'],
    autoSosOnDanger: false }), 6);
}

it('免疫阻止毒、炮击、掠夺、同伴和 SOS 偷杀，切换属性后恢复伤害且时钟不重置', () => {
  const s = fireSosFlare(waterHunt(), () => .5);
  expect(s.combat?.sosAlly).toBeTruthy();
  Object.assign(s.combat!, { monsterHp: 1, monsterNextAttackMs: 9000, hunterNextAttackMs: 0,
    npcNextAttackMs: 0, npcSkillCooldownMs: 0, palicoCooldownMs: 0, venomMs: 4000, flayerProgress: 100 });
  s.equippedArmor.helm = 'rompopolo_helm';
  s.equippedArmor.chest = 'rompopolo_chest';
  const resisted = advance(s, 8, 250);
  expect(resisted.combat).toMatchObject({ monsterHp: 1, partBreakProgress: 0, woundProgress: 0, tailSeverProgress: 0 });
  expect(resisted.materials).toEqual(s.materials);
  const switched = craftOrEquipWeapon(resisted, 'rey_dau_ls');
  expect(switched.combat!.elapsedMs).toBe(resisted.combat!.elapsedMs);
  expect(advance(switched, 8, 250).totalKills).toBe(1);
});

it('2 倍速跨过 30、10 秒警告各一次，超时优先于同帧攻击，保留素材并重新寻迹', () => {
  let s = waterHunt();
  expect(s.combat!.limitMs).toBe(90000);
  s.gameSpeed = 2;
  s.materials.uth_duna_scale = 2;
  s.combat!.elapsedMs = 59900;
  s = advance(s, 2, 100);
  expect(s.combat!.elapsedMs).toBe(60300);
  s.combat!.elapsedMs = 79900;
  s = advance(s, 2, 100);
  expect(s.logs.filter(l => l.text.includes('讨伐剩余'))).toHaveLength(2);
  s = craftOrEquipWeapon(s, 'rey_dau_ls');
  Object.assign(s.combat!, { elapsedMs: 89800, monsterHp: 1, hunterNextAttackMs: 0 });
  const expired = advance(s, 1, 100);
  expect(expired).toMatchObject({ phase: 'tracking', combat: null, totalCarts: 0, totalKills: 0,
    zenny: s.zenny, hrExp: s.hrExp, materials: s.materials });
  expect(expired.logs.some(l => l.text.includes('讨伐超时'))).toBe(true);
  expect(advance(expired, 12, 100).combat!.elapsedMs).toBeLessThan(500);
});

it('猫车休整消耗任务时间，超时后不会重返残血战斗', () => {
  const s = waterHunt();
  s.phase = 'resting';
  s.phaseDurationMs = 4000;
  s.phaseProgressMs = 0;
  s.combat!.elapsedMs = 89000;
  const resting = advance(s, 2, 250);
  expect(resting.combat!.elapsedMs).toBe(89500);
  const end = advance(resting, 14, 250);
  expect(end).toMatchObject({ combat: null, phase: 'tracking', totalKills: 0 });
});

it('遭遇离场只恢复采集，不扣钱、不发讨伐奖励，后台结算同样生效', () => {
  const s = waterHunt();
  s.mode = 'gather';
  s.encounterPolicy = 'evade_all';
  Object.assign(s.combat!, { source: 'encounter', limitMs: 45000, elapsedMs: 44900 });
  const end = advance(s, 1, 100);
  expect(end).toMatchObject({ phase: 'gathering', combat: null, totalKills: 0, totalCarts: 0,
    zenny: s.zenny, hrExp: s.hrExp, materials: s.materials });
  expect(end.logs.some(l => l.text.includes('怪物离场'))).toBe(true);
  const offline = computeOfflineProgress(s, 30, () => .5)!;
  expect(offline.report).toMatchObject({ escapes: 1, timeouts: 0, kills: 0 });
  expect(offline.nextState.phase).toBe('gathering');
});

it('离线免疫无击杀和报酬，倍速计入时限，重开包含寻迹时间', () => {
  const s = waterHunt();
  s.combat!.elapsedMs = 89900;
  const { report, nextState } = computeOfflineProgress({ ...s, gameSpeed: 2 }, 100, () => .5)!;
  expect(report).toMatchObject({ timeouts: 3, escapes: 0, kills: 0, expGained: 0, zennyGained: 0, materialsGained: {} });
  expect(nextState.combat).toBeNull();
  expect(nextState.totalKills).toBe(0);
});
