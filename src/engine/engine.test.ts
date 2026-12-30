import { describe, expect, it } from 'vitest';
import type { GameState } from '../types/game';
import { MONSTERS } from '../data/monsters';
import { WEAPONS } from '../data/equipment';
import {
  abandonInvestigation,
  acceptInvestigation,
  applyAutoSocketDecorations,
  applyDesiredSkillsLoadout,
  applyEquipmentLoadout,
  applyMetaBuildTemplate,
  applyRecommendedLoadout,
  claimSurvivorsReward,
  craftArtianWeapon,
  craftOrEquipArmor,
  craftOrEquipWeapon,
  deleteEquipmentLoadout,
  dismantleArtianWeapon,
  dismantleMeldedCharm,
  dismantleUnlockedCharms,
  dispatchTargetHunt,
  fireSosFlare,
  meldCharms,
  refreshInvestigations,
  reinforceArtianWeapon,
  resetArtianRolls,
  resetWeaponTalents,
  saveEquipmentLoadout,
  setFinishPolicy,
  setHuntDifficulty,
  socketDecoration,
  socketWeaponDecoration,
  toggleCharmLock,
  unlockWeaponTalent,
} from './actions';
import { resolveWeapon } from './artian';
import { buildLoadoutForDesiredSkills } from './loadouts';
import { diagnoseMonsterMatchup } from './matchupDiagnosis';
import { computeWeaponTalentEffects, getWeaponMasteryProgress } from './weaponTalents';
import { computeReactionRates } from './tactics';
import { computeCrownSummary, getMonsterResearchInfo, rollMonsterSizeEncounter } from './crowns';
import { generateInvestigations, INVESTIGATION_REFRESH_COST } from './investigations';
import { resolveMaterialSources } from './materialSources';
import {
  computeOfflineProgress,
  stepGameState,
} from './simulation';
import { availableDecorationCount, calculateHunterHit, calculateMonsterHit, computeHunterStats, isHighRankUnlocked, isTemperedUnlocked, recommendedDefense } from './stats';
import { createInitialGameState, exportSaveCode, importSaveCode } from './storage';

describe('MH Wilds Datamined Idle Engine v2', () => {
  it('activates Gore 4pc Full-Crit archetype & Nu Udra Counterstrike/Resentment archetype across 5 armor slots', () => {
    const base = {
      ...createInitialGameState(1000),
      hr: 8,
      zenny: 50000,
      ownedWeaponIds: ['hope_longsword', 'gore_ls', 'nu_udra_db', 'rey_dau_ls'],
      ownedArmorIds: [
        'hope_helm',
        'hope_chest',
        'hope_arms',
        'hope_waist',
        'hope_legs',
        'gore_helm',
        'gore_chest',
        'gore_arms',
        'gore_waist',
        'gore_legs',
        'nu_udra_helm',
        'nu_udra_chest',
        'nu_udra_arms',
        'nu_udra_waist',
        'nu_udra_legs',
        'charm_crit',
        'charm_counter',
      ],
    };

    // 1. Build 黑蚀无我·满会心超心流
    let goreBuild = craftOrEquipWeapon(base, 'gore_ls');
    for (const id of ['gore_helm', 'gore_chest', 'gore_arms', 'gore_waist', 'gore_legs', 'charm_crit']) {
      goreBuild = craftOrEquipArmor(goreBuild, id);
    }
    const goreStats = computeHunterStats(goreBuild);
    expect(goreStats.activeSetBonuses.some((s) => s.id === 'gore_eclipse' && s.pieces === 5)).toBe(true);
    expect(goreStats.archetype.id).toBe('gore_full_crit');
    expect(goreStats.weaknessAffinity).toBeGreaterThanOrEqual(80);
    expect(goreStats.woundAffinity).toBeGreaterThanOrEqual(95);
    expect(goreStats.critMultiplier).toBeGreaterThanOrEqual(1.37);

    // 2. Build 逆袭怨恨·碰瓷反击流
    let counterBuild = craftOrEquipWeapon(base, 'nu_udra_db');
    for (const id of ['nu_udra_helm', 'nu_udra_chest', 'nu_udra_arms', 'nu_udra_waist', 'nu_udra_legs', 'charm_counter']) {
      counterBuild = craftOrEquipArmor(counterBuild, id);
    }
    const counterStats = computeHunterStats(counterBuild);
    expect(counterStats.activeSetBonuses.some((s) => s.id === 'nu_udra_mutiny' && s.pieces === 5)).toBe(true);
    expect(counterStats.archetype.weaponType).toBe('dual_blades');
    expect(counterStats.archetype.name).toContain('双剑');

    // Counterstrike + Red HP Resentment dramatically spikes hit damage!
    const calmHit = calculateHunterHit(counterStats, MONSTERS.arkveld, { hunterRedHp: 0, counterstrikeRemainingMs: 0 }, {}, () => 0.5);
    const enragedCounterHit = calculateHunterHit(
      counterStats,
      MONSTERS.arkveld,
      { hunterRedHp: 25, counterstrikeRemainingMs: 20000, enraged: true },
      {},
      () => 0.5
    );
    expect(enragedCounterHit.damage).toBeGreaterThan(calmHit.damage * 1.45);
  });

  it('differentiates build archetypes and core mechanics across the original weapon types', () => {
    const base = {
      ...createInitialGameState(1000),
      hr: 8,
      ownedWeaponIds: ['hope_greatsword', 'gore_ls', 'hope_dual_blades', 'hope_hammer', 'uth_duna_hbg', 'hope_sns'],
      ownedArmorIds: ['gore_helm', 'gore_chest', 'gore_arms', 'gore_waist', 'gore_legs', 'nu_udra_helm', 'nu_udra_chest', 'nu_udra_arms', 'nu_udra_waist', 'nu_udra_legs', 'rey_dau_helm', 'rey_dau_chest', 'rey_dau_arms', 'rey_dau_waist', 'hope_legs'],
    };

    // Same Gore 4pc armor on Dual Blades vs Heavy Bowgun -> HBG gets full Maximum Might (+30%), DB gets half (+15%)!
    let dbGore = craftOrEquipWeapon(base, 'hope_dual_blades');
    let hbgGore = craftOrEquipWeapon(base, 'uth_duna_hbg');
    for (const id of ['gore_helm', 'gore_chest', 'gore_arms', 'gore_waist', 'gore_legs']) {
      dbGore = craftOrEquipArmor(dbGore, id);
      hbgGore = craftOrEquipArmor(hbgGore, id);
    }
    const dbStats = computeHunterStats(dbGore);
    const hbgStats = computeHunterStats(hbgGore);
    expect(hbgStats.affinity).toBeGreaterThan(dbStats.affinity);
    expect(hbgStats.archetype.id).toBe('hbg_crit_ignition');

    // Greatsword + Nu Udra = 碰瓷相杀真蓄流
    let gsNu = craftOrEquipWeapon(base, 'hope_greatsword');
    for (const id of ['nu_udra_helm', 'nu_udra_chest', 'nu_udra_arms', 'nu_udra_waist', 'nu_udra_legs']) {
      gsNu = craftOrEquipArmor(gsNu, id);
    }
    expect(computeHunterStats(gsNu).archetype.id).toBe('gs_counter');

    // Hammer = 气绝浑身破甲流
    const hmState = craftOrEquipWeapon(base, 'hope_hammer');
    expect(computeHunterStats(hmState).archetype.id).toBe('hm_ko_control');

    // Longsword spirit gauge levels up in combat
    let lsCombat = dispatchTargetHunt(craftOrEquipWeapon(base, 'gore_ls'), 'rey_dau');
    let now = 1000;
    let sawStageUp = false;
    for (let i = 0; i < 60; i++) {
      now += 350;
      const res = stepGameState(lsCombat, 350, () => 0.45, now);
      lsCombat = res.state;
      if (lsCombat.combat && lsCombat.combat.weaponStage >= 1) {
        sawStageUp = true;
        break;
      }
    }
    expect(sawStageUp).toBe(true);

    // Insect Glaive builds triple extract (红/白/橙三灯) and activates 虫棍·黑蚀三灯螺旋满暴流!
    let igState = craftOrEquipWeapon(
      { ...base, ownedWeaponIds: [...base.ownedWeaponIds, 'gore_glaive'] },
      'gore_glaive'
    );
    for (const id of ['gore_helm', 'gore_chest', 'gore_arms', 'gore_waist', 'gore_legs']) {
      igState = craftOrEquipArmor(igState, id);
    }
    expect(computeHunterStats(igState).archetype.id).toBe('ig_spiral_crit');
    let igCombat = dispatchTargetHunt(igState, 'rey_dau');
    let sawTripleExtract = false;
    for (let i = 0; i < 80; i++) {
      now += 350;
      const res = stepGameState(igCombat, 350, () => 0.45, now);
      igCombat = res.state;
      if (igCombat.combat && igCombat.combat.weaponStage >= 3) {
        sawTripleExtract = true;
        break;
      }
    }
    expect(sawTripleExtract).toBe(true);
  });

  it('respects elemental absorption hitzones and Slash tail-severing vs Blunt KO', () => {
    const base = {
      ...createInitialGameState(1000),
      hr: 8,
      ownedWeaponIds: ['hope_longsword', 'rey_dau_ls'],
    };
    const thunderBuild = craftOrEquipWeapon(base, 'rey_dau_ls');
    const tStats = computeHunterStats(thunderBuild);
    // Uth Duna has 28 thunder absorption vs Rey Dau 0 thunder absorption
    const hitUth = calculateHunterHit(tStats, MONSTERS.uth_duna, {}, {}, () => 0.5);
    const hitRey = calculateHunterHit(tStats, MONSTERS.rey_dau, {}, {}, () => 0.5);
    expect(hitUth.damage).toBeGreaterThan(hitRey.damage);

    // Slash weapon (longsword) can sever Quematrice tail!
    let state = dispatchTargetHunt(createInitialGameState(1000), 'quematrice');
    let severed = false;
    let now = 1000;
    for (let i = 0; i < 120; i++) {
      now += 400;
      const res = stepGameState(state, 400, () => 0.4, now);
      state = res.state;
      if (state.codex.quematrice?.tailSevers && state.codex.quematrice.tailSevers > 0) {
        severed = true;
        break;
      }
    }
    expect(severed).toBe(true);
  });

  it('enforces real Tempered difficulty where undergeared hunters genuinely cart (人会死)', () => {
    // Undergeared Hope starter set fighting Tempered Arkveld with 0 potions -> MUST cart!
    let state: GameState = {
      ...createInitialGameState(1000),
      hr: 8,
      codex: {
        zoh_shia: { kills: 1, highRankKills: 1, temperedKills: 0, partBreaks: 0, tailSevers: 0, fastestMs: null },
      },
      potions: 0,
      autoBuyPotions: false,
      autoSosOnDanger: false,
    };
    state = setHuntDifficulty(state, 'tempered');
    state = dispatchTargetHunt(state, 'arkveld');

    let now = 1000;
    for (let i = 0; i < 120; i++) {
      now += 400;
      const res = stepGameState(state, 400, () => 0.5, now);
      state = res.state;
      if (state.totalCarts > 0) break;
    }
    expect(state.totalCarts).toBeGreaterThan(0);
  });

  it('summons a Chad Hunter via SOS Flare who heals on arrival and deals heavy damage', () => {
    let state = { ...createInitialGameState(1000), hr: 4, hunterHp: 60, autoSosOnDanger: false };
    state = dispatchTargetHunt(state, 'rey_dau');
    // Advance tracking -> combat
    let now = 1000;
    for (let i = 0; i < 10; i++) {
      now += 400;
      state = stepGameState(state, 400, () => 0.45, now).state;
      if (state.phase === 'combat') break;
    }
    expect(state.phase).toBe('combat');
    const hpBeforeFlare = state.hunterHp;
    const flaresBefore = state.sosFlares;

    // Fire SOS Flare!
    state = fireSosFlare(state, () => 0.1);
    expect(state.sosFlares).toBe(flaresBefore - 1);
    expect(state.hunterHp).toBeGreaterThan(hpBeforeFlare);
    expect(state.combat?.sosAlly).not.toBeNull();

    // Verify Chad deals floating SOS damage on next combat ticks
    let sawSosDmg = false;
    for (let i = 0; i < 12; i++) {
      now += 400;
      const res = stepGameState(state, 400, () => 0.45, now);
      state = res.state;
      if (res.floatingDamages.some((d) => d.isSos)) {
        sawSosDmg = true;
        break;
      }
    }
    expect(sawSosDmg).toBe(true);
  });

  it('clears weapon-specific gauges on a real switch and preserves the ongoing hunt', () => {
    const state = dispatchTargetHunt(createInitialGameState(1), 'quematrice');
    let active = state;
    for (let i = 0; i < 25 && !active.combat?.weaponGauge; i++) {
      active = stepGameState(active, 250, () => .5, 250 * i).state;
    }
    expect(active.combat?.weaponGauge).toBeGreaterThan(0);
    const next = craftOrEquipWeapon(active, 'hope_bow');
    expect(next.combat?.weaponGauge).toBe(0);
    expect(next.combat?.weaponStage).toBe(0);
    expect(next.combat?.monsterHp).toBe(active.combat?.monsterHp);
    expect(next.equippedWeaponId).toBe('hope_bow');
  });

  it('computes offline progress cleanly across difficulties', () => {
    const state = dispatchTargetHunt(createInitialGameState(1000), 'chatacabra');
    const offline = computeOfflineProgress(state, 1800, () => 0.4);
    expect(offline).not.toBeNull();
    expect(offline!.report.kills).toBeGreaterThan(10);
    expect(offline!.report.zennyGained).toBeGreaterThan(0);
  });
});

it('离线估算考虑装备不变时的药品供应和战术', () => {
  const s = dispatchTargetHunt({ ...createInitialGameState(1000), hr: 8, difficulty: 'high',
    autoBuyPotions: false, potions: 0 }, 'uth_duna');
  const undergeared = computeOfflineProgress(s, 3600, () => .5)!.report;
  expect(undergeared.kills).toBe(0);
  expect(undergeared.timeouts).toBeGreaterThan(0);
  const thunder = { ...s, equippedWeaponId: 'rey_dau_ls' };
  const empty = computeOfflineProgress(thunder, 3600, () => .5)!.report;
  const supplied = computeOfflineProgress({ ...thunder, potions: 2000 }, 3600, () => .5)!.report;
  expect(empty.kills).toBeGreaterThan(0);
  expect(supplied.kills).toBeGreaterThan(empty.kills);
  expect(supplied.carts / supplied.kills).toBeLessThanOrEqual(empty.carts / empty.kills);
});

it('纯挂机三幕剧高潮战斗：开场咆哮、自动角力压制、濒死自动绝命一击与自动捕获策略', () => {
  const highDefBase = {
    ...createInitialGameState(1000),
    hr: 8,
    equippedArmor: {
      helm: 'arkveld_helm',
      chest: 'arkveld_chest',
      arms: 'arkveld_arms',
      waist: 'arkveld_waist',
      legs: 'arkveld_legs',
      charm: 'charm_guard',
    },
    ownedArmorIds: ['arkveld_helm', 'arkveld_chest', 'arkveld_arms', 'arkveld_waist', 'arkveld_legs', 'charm_guard'],
  };
  let state = dispatchTargetHunt(highDefBase, 'rey_dau');
  for (let i = 0; i < 10 && state.phase !== 'combat'; i++) {
    state = stepGameState(state, 400, () => 0.2, 1000 + i * 400).state;
  }
  expect(state.phase).toBe('combat');
  // Tick 1 triggers Act 1 Opening Roar
  state = stepGameState(state, 200, () => 0.2, 5000).state;
  expect(state.combat?.roarDone).toBe(true);
  expect(state.logs.some((l) => l.text.includes('生态咆哮'))).toBe(true);

  // Drop HP to 55% -> Act 2 Auto Power Clash resolves immediately without manual QTE!
  state.combat!.monsterHp = Math.round(state.combat!.monsterMaxHp * 0.55);
  state.combat!.bigAttackChargeMs = 2000;
  const clashTick = stepGameState(state, 200, () => 0.2, 5200);
  state = clashTick.state;
  expect(state.combat?.actPhase).toBe('climax');
  expect(state.combat?.clashTriggered).toBe(true);
  expect(state.combat?.clashesWon).toBe(1);
  expect(state.combat?.downMs).toBeGreaterThanOrEqual(3800);
  expect(state.combat?.bigAttackChargeMs).toBe(0);
  expect(clashTick.floatingDamages.some((d) => d.label?.includes('自动相杀'))).toBe(true);

  // Drop HP to 18% (finishPolicy: 'slay') -> Act 3 Dying Skull + automatic Final Strike after ~800ms
  state.combat!.monsterHp = Math.round(state.combat!.monsterMaxHp * 0.18);
  for (let i = 0; i < 5 && state.combat && !state.combat.finalStrikeUsed; i++) {
    state = stepGameState(state, 250, () => 0.5, 5400 + i * 250).state;
  }
  expect(state.combat ? state.combat.finalStrikeUsed : state.totalKills === 1).toBe(true);

  // Test automatic Capture policy ('capture') on a fresh dying monster
  let capState = setFinishPolicy(dispatchTargetHunt(highDefBase, 'rey_dau'), 'capture');
  for (let i = 0; i < 10 && capState.phase !== 'combat'; i++) {
    capState = stepGameState(capState, 400, () => 0.5, 1000 + i * 400).state;
  }
  capState.combat!.monsterHp = Math.round(capState.combat!.monsterMaxHp * 0.15);
  for (let i = 0; i < 8 && capState.combat; i++) {
    capState = stepGameState(capState, 250, () => 0.5, 6000 + i * 250).state;
  }
  expect(capState.totalKills).toBe(1);
  expect(capState.combat).toBeNull();
  expect(capState.lastVictory?.outcome).toBe('captured');
  expect(capState.lastVictory?.isNewRecord).toBe(true);
  expect(capState.lastVictory?.rewards.some((r) => r.includes('捕获追加'))).toBe(true);
});

it('越阶防御压制 + 自定义配装方案与智能推荐配装及存档持久化', () => {
  const base = createInitialGameState(1000);
  const weakStats = computeHunterStats(base);
  const rey = MONSTERS.rey_dau;
  expect(weakStats.defense).toBeLessThan(recommendedDefense(rey, 'high'));

  const geared = {
    ...base,
    hr: 8,
    codex: {
      zoh_shia: { kills: 1, highRankKills: 0, temperedKills: 0, partBreaks: 0, tailSevers: 0, fastestMs: null },
    },
    ownedWeaponIds: ['hope_longsword', 'rey_dau_ls', 'arkveld_ls'],
    ownedArmorIds: [
      ...base.ownedArmorIds,
      'arkveld_hr_helm',
      'arkveld_hr_chest',
      'arkveld_hr_arms',
      'arkveld_hr_waist',
      'arkveld_hr_legs',
      'charm_botanist',
      'charm_guard',
    ],
    equippedArmor: {
      helm: 'arkveld_hr_helm',
      chest: 'arkveld_hr_chest',
      arms: 'arkveld_hr_arms',
      waist: 'arkveld_hr_waist',
      legs: 'arkveld_hr_legs',
      charm: 'charm_guard',
    },
  };
  const strongStats = computeHunterStats(geared);
  const hitWeak = calculateMonsterHit(
    weakStats,
    rey,
    { difficulty: 'high', enraged: false, tailSevered: false, isBigAttack: false, npcDamageReductionPct: 0, hasRedHp: false },
    () => 0.5
  ).damage;
  const hitStrong = calculateMonsterHit(
    strongStats,
    rey,
    { difficulty: 'high', enraged: false, tailSevered: false, isBigAttack: false, npcDamageReductionPct: 0, hasRedHp: false },
    () => 0.5
  ).damage;
  expect(hitWeak).toBeGreaterThan(hitStrong * 2.2);

  // Smart recommended builds & saved loadouts
  let s = saveEquipmentLoadout(geared, '锁刃铁壁套');
  expect(s.savedLoadouts).toHaveLength(1);
  s = applyRecommendedLoadout(s, 'gather');
  expect(s.equippedArmor.charm).toBe('charm_botanist');

  s = applyRecommendedLoadout(s, 'survival');
  expect(s.equippedArmor.charm).toBe('charm_guard');

  s = applyMetaBuildTemplate(s, 'meta_arkveld_vamp');
  expect(s.equippedArmor.chest).toBe('arkveld_hr_chest');

  const savedId = s.savedLoadouts[0].id;
  s = applyEquipmentLoadout(s, savedId);
  expect(s.equippedArmor.charm).toBe('charm_guard');

  // Round-trip save export/import preserves savedLoadouts & finishPolicy
  s = setFinishPolicy(s, 'capture');
  const restored = importSaveCode(exportSaveCode(s))!;
  expect(restored.finishPolicy).toBe('capture');
  expect(restored.savedLoadouts).toHaveLength(1);
  expect(restored.savedLoadouts[0].name).toBe('锁刃铁壁套');

  s = deleteEquipmentLoadout(s, savedId);
  expect(s.savedLoadouts).toHaveLength(0);
});

it('严格按怪猎荒野主线解禁：未击败下位白炽龙不可解锁上位，击败后解锁上位，击败上位锁刃/白炽解锁历战', () => {
  const hr8NoClear = { ...createInitialGameState(1000), hr: 8 };
  expect(isHighRankUnlocked(hr8NoClear)).toBe(false);
  expect(isTemperedUnlocked(hr8NoClear)).toBe(false);
  expect(setHuntDifficulty(hr8NoClear, 'high').difficulty).toBe('low');

  const clearedLowZoh = {
    ...hr8NoClear,
    codex: {
      zoh_shia: { kills: 1, highRankKills: 0, temperedKills: 0, partBreaks: 0, tailSevers: 0, fastestMs: null },
    },
  };
  expect(isHighRankUnlocked(clearedLowZoh)).toBe(true);
  expect(isTemperedUnlocked(clearedLowZoh)).toBe(false);
  expect(setHuntDifficulty(clearedLowZoh, 'high').difficulty).toBe('high');
  expect(setHuntDifficulty(clearedLowZoh, 'tempered').difficulty).toBe('low');

  const clearedHighArk = {
    ...clearedLowZoh,
    codex: {
      ...clearedLowZoh.codex,
      arkveld: { kills: 1, highRankKills: 1, temperedKills: 0, partBreaks: 0, tailSevers: 0, fastestMs: null },
    },
  };
  expect(isTemperedUnlocked(clearedHighArk)).toBe(true);
  expect(setHuntDifficulty(clearedHighArk, 'tempered').difficulty).toBe('tempered');
});

it('生态「高危调查任务」：生成4契约、词条机制(1猫/限时/硬化/狂暴/禁SOS)、双怪车轮战继承猫车与活捉悬赏翻倍', () => {
  const base: GameState = {
    ...createInitialGameState(1000),
    hr: 6,
    guildPoints: 500,
    zenny: 20000,
    potions: 10,
    sosFlares: 3,
    codex: {
      zoh_shia: { kills: 1, highRankKills: 0, temperedKills: 0, partBreaks: 0, tailSevers: 0, fastestMs: null },
    },
  };

  // 1. Generate & Refresh board
  const board = generateInvestigations(base, () => 0.25);
  expect(board).toHaveLength(4);
  expect(board[0].tier).toBe('standard');
  expect(board[3].tier).toBe('gauntlet');
  expect(board[3].monsterIds).toHaveLength(2);
  expect(board.every((c) => c.difficulty === 'high')).toBe(true);

  const refreshed = refreshInvestigations({ ...base, investigations: board }, false, () => 0.7);
  expect(refreshed.guildPoints).toBe(500 - INVESTIGATION_REFRESH_COST);
  expect(refreshed.investigations).toHaveLength(4);

  // 2. Combat modifier math: iron_shell & frenzied_atk
  const stats = computeHunterStats(base);
  const monster = MONSTERS.chatacabra;
  const dummyCombat = {
    monsterId: monster.id,
    difficulty: 'low' as const,
    source: 'targeted' as const,
    monsterHp: 1000,
    monsterMaxHp: 1000,
    enraged: false,
    stamina: 100,
    maxStamina: 100,
    exhaustedMs: 0,
    tripProgress: 0,
    trips: 0,
    downMs: 0,
    partBreakProgress: 0,
    partBroken: false,
    tailSeverProgress: 0,
    tailSevered: false,
    koProgress: 0,
    woundProgress: 0,
    flayerProgress: 0,
    hitComboCount: 0,
    hunterRedHp: 0,
    counterstrikeRemainingMs: 0,
    doshagumaMightRemainingMs: 0,
    burstRemainingMs: 0,
    frenzyStage: 'none' as const,
    frenzyProgress: 0,
    frenzyTimerMs: 0,
    potionCooldownMs: 0,
    actionName: '',
    actionLockMs: 0,
    weaponCooldownMs: 0,
    weaponGauge: 0,
    weaponStage: 0,
    weaponSpecialBuffMs: 0,
    bigAttackChargeMs: 0,
    stunRemainingMs: 0,
    paralyzeRemainingMs: 0,
    hunterNextAttackMs: 500,
    monsterNextAttackMs: 1000,
    npcNextAttackMs: 1000,
    npcSkillCooldownMs: 2000,
    palicoCooldownMs: 3000,
    kaiBuffRemainingMs: 0,
    minaBuffRemainingMs: 0,
    sosAlly: null,
    cartsUsed: 0,
    maxCarts: 3,
    elapsedMs: 0,
    limitMs: 120000,
  };
  const normalHit = calculateHunterHit(stats, monster, dummyCombat, {}, () => 0.5).damage;
  const ironHit = calculateHunterHit(stats, monster, dummyCombat, { ironShell: true }, () => 0.5).damage;
  expect(ironHit).toBeLessThan(normalHit);

  const normalIncoming = calculateMonsterHit(
    stats,
    monster,
    { difficulty: 'low', enraged: false, tailSevered: false, isBigAttack: false, npcDamageReductionPct: 0, hasRedHp: false },
    () => 0.5
  ).damage;
  const frenziedIncoming = calculateMonsterHit(
    stats,
    monster,
    { difficulty: 'low', enraged: false, tailSevered: false, isBigAttack: false, npcDamageReductionPct: 0, hasRedHp: false, frenziedAtk: true },
    () => 0.5
  ).damage;
  expect(frenziedIncoming).toBeGreaterThan(normalIncoming);

  // 3. Accept custom risk contract (one_cart + tight_timer + no_sos)
  const riskContract = {
    id: 'test_risk_1',
    title: '★★ 测试高危',
    tier: 'risk' as const,
    difficulty: 'low' as const,
    zoneId: 'windward_plains' as const,
    monsterIds: ['chatacabra'],
    modifiers: ['one_cart', 'tight_timer', 'no_sos'] as GameState['investigations'][number]['modifiers'],
    usesLeft: 2,
    maxUses: 2,
    pointCost: 30,
    rewardMult: 2.35,
    bonusMaterials: { chatacabra_hide: 2, armor_sphere: 4 },
    guaranteedDecoTier: 1 as const,
    guaranteedDecoCount: 1,
  };
  let s = acceptInvestigation({ ...base, investigations: [riskContract] }, 'test_risk_1');
  expect(s.guildPoints).toBe(470);
  expect(s.activeInvestigation?.contract.id).toBe('test_risk_1');
  // Step tracking to enter combat
  for (let i = 0; i < 30 && !s.combat; i++) {
    s = stepGameState(s, 200, () => 0.5, 1000 + i * 200).state;
  }
  expect(s.combat).not.toBeNull();
  expect(s.combat!.maxCarts).toBe(1);
  expect(s.combat!.limitMs).toBeLessThan(120_000);
  // no_sos blocks SOS flare
  const blockedSos = fireSosFlare(s);
  expect(blockedSos.combat?.sosAlly).toBeNull();
  expect(blockedSos.sosFlares).toBe(s.sosFlares);

  // 1-cart immediate failure consumes 1 use and clears activeInvestigation
  const oneCartFail = stepGameState(
    { ...s, hunterHp: 0, autoPotionThreshold: 0 },
    100,
    () => 0.5,
    9999
  ).state;
  expect(oneCartFail.activeInvestigation).toBeNull();
  expect(oneCartFail.combat).toBeNull();
  expect(oneCartFail.investigations.find((c) => c.id === 'test_risk_1')?.usesLeft).toBe(1);

  // 4. 2-Monster Gauntlet + capture_bounty jackpot & carryover cartsUsed
  const gauntletContract = {
    id: 'test_gauntlet_1',
    title: '★★★ 双怪测试',
    tier: 'gauntlet' as const,
    difficulty: 'low' as const,
    zoneId: 'windward_plains' as const,
    monsterIds: ['chatacabra', 'quematrice'],
    modifiers: ['capture_bounty'] as GameState['investigations'][number]['modifiers'],
    usesLeft: 1,
    maxUses: 1,
    pointCost: 60,
    rewardMult: 3.4,
    bonusMaterials: { rey_dau_plate: 2, armor_sphere: 6 },
    guaranteedDecoTier: 1 as const,
    guaranteedDecoCount: 2,
  };
  let g = setFinishPolicy(
    acceptInvestigation({ ...base, investigations: [gauntletContract], materials: {}, ownedDecorations: {} }, 'test_gauntlet_1'),
    'capture'
  );
  // Enter stage 1 combat
  for (let i = 0; i < 30 && !g.combat; i++) {
    g = stepGameState(g, 200, () => 0.5, 2000 + i * 200).state;
  }
  expect(g.combat?.monsterId).toBe('chatacabra');
  // Simulate 1 cart used and skull HP (<20%) so stage 1 finishes via pure-idle auto-capture (1.2s trap)
  g = {
    ...g,
    combat: {
      ...g.combat!,
      cartsUsed: 1,
      monsterHp: Math.floor(g.combat!.monsterMaxHp * 0.15),
      hunterNextAttackMs: 5000,
      npcNextAttackMs: 5000,
      elapsedMs: 5000,
    },
  };
  for (let i = 0; i < 20 && g.activeInvestigation?.stageIndex === 0; i++) {
    g = stepGameState(g, 200, () => 0.5, 5000 + i * 200).state;
  }
  // Advanced to Stage 2 carrying over cartsUsed === 1 & bountySatisfied === true!
  expect(g.activeInvestigation?.stageIndex).toBe(1);
  expect(g.activeInvestigation?.cartsUsed).toBe(1);
  expect(g.activeInvestigation?.bountySatisfied).toBe(true);
  expect(g.targetMonsterId).toBe('quematrice');

  // Enter stage 2 combat
  for (let i = 0; i < 30 && !g.combat; i++) {
    g = stepGameState(g, 200, () => 0.5, 10000 + i * 200).state;
  }
  expect(g.combat?.monsterId).toBe('quematrice');
  expect(g.combat?.cartsUsed).toBe(1);
  // Finish stage 2
  g = { ...g, combat: { ...g.combat!, monsterHp: 1 } };
  for (let i = 0; i < 20 && g.activeInvestigation !== null; i++) {
    g = stepGameState(g, 200, () => 0.5, 15000 + i * 200).state;
  }
  expect(g.activeInvestigation).toBeNull();
  // Capture bounty doubled rey_dau_plate (2 * 2 = 4) & paid 6 armor spheres + >=2 guaranteed decos!
  expect(g.materials.rey_dau_plate).toBe(4);
  expect(g.materials.armor_sphere).toBeGreaterThanOrEqual(6);
  const totalDecos = Object.values(g.ownedDecorations).reduce((sum, n) => sum + n, 0);
  expect(totalDecos).toBeGreaterThanOrEqual(2);
  // Contract consumed (usesLeft reached 0 -> removed from board)
  expect(g.investigations.find((c) => c.id === 'test_gauntlet_1')).toBeUndefined();

  // 5. Abandon & save persistence
  const accepted = acceptInvestigation({ ...base, investigations: board }, board[0].id);
  const abandoned = abandonInvestigation(accepted);
  expect(abandoned.activeInvestigation).toBeNull();
  const restored = importSaveCode(exportSaveCode(abandoned))!;
  expect(restored.investigations).toHaveLength(4);
});

it('R8「机械武器（Artian）」：消耗零件与霸主宝玉组装、5词条复原与洗练、3×③级嵌石、存档持久化与拆解返还', () => {
  const lowLocked: GameState = {
    ...createInitialGameState(1000),
    hr: 8,
    zenny: 50000,
    materials: { artian_part_r8: 6, rey_dau_plate: 2, orichalcite: 40 },
    ownedDecorations: { deco_crit_boost: 1, deco_wex: 1, deco_burst: 1 },
  };
  // Blocked before clearing Low Rank Zoh Shia
  expect(craftArtianWeapon(lowLocked, 'longsword', 'thunder', 'attack').artianWeapons).toHaveLength(0);

  // Unlock High Rank
  const base: GameState = {
    ...lowLocked,
    codex: {
      zoh_shia: { kills: 1, highRankKills: 1, temperedKills: 0, partBreaks: 0, tailSevers: 0, fastestMs: null },
    },
  };

  // 1. Assemble R8 Thunder Longsword with 3x Attack Parts + Rey Dau Apex Gem
  let s = craftArtianWeapon(base, 'longsword', 'thunder', 'attack', '苍雷机械太刀');
  expect(s.artianWeapons).toHaveLength(1);
  const artId = s.artianWeapons[0].id;
  expect(s.equippedWeaponId).toBe(artId);
  expect(s.materials.artian_part_r8).toBe(3);
  expect(s.materials.rey_dau_plate).toBe(1);
  expect(s.materials.orichalcite).toBe(36);

  const baseDef = resolveWeapon(s, artId);
  expect(baseDef.rarity).toBe(8);
  expect(baseDef.trueRaw).toBe(235);
  expect(baseDef.elementValue).toBe(340);
  expect(baseDef.sharpness).toBe('blue');
  expect(baseDef.decoSlots).toEqual([3, 3, 3]);

  // 2. Reinforce 5 rolls (force attack + sharpness rolls via deterministic rng)
  s = reinforceArtianWeapon(s, artId, () => 0.05); // attack (+8 raw)
  s = reinforceArtianWeapon(s, artId, () => 0.95); // sharpness (blue -> white!)
  s = reinforceArtianWeapon(s, artId, () => 0.05); // attack
  s = reinforceArtianWeapon(s, artId, () => 0.05); // attack
  s = reinforceArtianWeapon(s, artId, () => 0.05); // attack
  expect(s.artianWeapons[0].rolls).toHaveLength(5);
  const rolledDef = resolveWeapon(s, artId);
  expect(rolledDef.sharpness).toBe('white');
  expect(rolledDef.trueRaw).toBe(235 + 4 * 8);

  // 6th roll is ignored
  const afterCap = reinforceArtianWeapon(s, artId, () => 0.05);
  expect(afterCap.artianWeapons[0].rolls).toHaveLength(5);

  // 3. Socket 3x Lv3 Decorations into Artian weapon
  s = socketWeaponDecoration(s, artId, 0, 'deco_crit_boost');
  s = socketWeaponDecoration(s, artId, 1, 'deco_wex');
  s = socketWeaponDecoration(s, artId, 2, 'deco_burst');
  expect(availableDecorationCount(s, 'deco_crit_boost')).toBe(0);
  const stats = computeHunterStats(s);
  expect(stats.skills.critical_boost).toBeGreaterThanOrEqual(1);
  expect(stats.skills.weakness_exploit).toBeGreaterThanOrEqual(1);
  expect(stats.skills.burst).toBeGreaterThanOrEqual(1);

  // 4. Save export/import preserves Artian weapon, equipped ID, rolls & weaponDecorations
  const restored = importSaveCode(exportSaveCode(s))!;
  expect(restored.equippedWeaponId).toBe(artId);
  expect(restored.artianWeapons).toHaveLength(1);
  expect(restored.artianWeapons[0].rolls).toHaveLength(5);
  expect(restored.weaponDecorations[artId]).toEqual(['deco_crit_boost', 'deco_wex', 'deco_burst']);

  // 5. Reset rolls
  const reset = resetArtianRolls(restored, artId);
  expect(reset.artianWeapons[0].rolls).toHaveLength(0);

  // 6. Dismantle unequipped Artian refunds part + ore and frees all socketed decorations
  const swapped = craftOrEquipWeapon(reset, 'hope_longsword');
  const oreBefore = swapped.materials.orichalcite ?? 0;
  const partBefore = swapped.materials.artian_part_r8 ?? 0;
  const dismantled = dismantleArtianWeapon(swapped, artId);
  expect(dismantled.artianWeapons).toHaveLength(0);
  expect(dismantled.materials.artian_part_r8).toBe(partBefore + 1);
  expect(dismantled.materials.orichalcite).toBeGreaterThan(oreBefore);
  expect(availableDecorationCount(dismantled, 'deco_crit_boost')).toBe(1);
});

it('全自动爽点引擎：大小金冠奇遇、29怪金冠永久加成、生态研究等级Lv1~10看破增伤、5连猎FEVER狂热与存档持久化', () => {
  const base = createInitialGameState(1000);
  // 1. Crown rolling & size scaling
  const smallCrown = rollMonsterSizeEncounter('rey_dau', 'tempered', 'inclemency', true, undefined, () => 0.01);
  expect(smallCrown.crown).toBe('gold_small');
  expect(smallCrown.sizeCm).toBeLessThan(1945);

  const largeCrown = rollMonsterSizeEncounter('rey_dau', 'tempered', 'inclemency', true, undefined, () => 0.2);
  expect(largeCrown.crown).toBe('gold_large');
  expect(largeCrown.sizeCm).toBeGreaterThan(1945 * 1.19);
  expect(largeCrown.hpMult).toBe(1.08);

  // 2. Permanent Gold Crown Collection boosts global stats
  const baseStats = computeHunterStats(base);
  const crownedState: GameState = {
    ...base,
    codex: {
      chatacabra: { kills: 30, highRankKills: 15, temperedKills: 10, partBreaks: 20, tailSevers: 0, fastestMs: 12000, hasSmallGold: true, hasLargeGold: true, smallestCm: 610, largestCm: 920 },
      rey_dau: { kills: 25, highRankKills: 12, temperedKills: 10, partBreaks: 15, tailSevers: 10, fastestMs: 15000, hasSmallGold: true, hasLargeGold: true, smallestCm: 1620, largestCm: 2420 },
      arkveld: { kills: 15, highRankKills: 10, temperedKills: 5, partBreaks: 10, tailSevers: 5, fastestMs: 18000, hasSmallGold: true, hasLargeGold: false, smallestCm: 1790, largestCm: 2150 },
    },
  };
  const crownSummary = computeCrownSummary(crownedState.codex);
  expect(crownSummary.totalGoldCount).toBe(5);
  expect(crownSummary.title).toBe('新锐测量师');
  expect(crownSummary.affinityBonus).toBe(2);
  const crownedStats = computeHunterStats(crownedState);
  expect(crownedStats.trueRaw).toBeGreaterThan(baseStats.trueRaw);
  expect(crownedStats.affinity).toBeGreaterThanOrEqual(baseStats.affinity + 2);

  // 3. Ecological Research Level scales up to Lv.10 & boosts damage against studied monster
  const resInfo = getMonsterResearchInfo(crownedState.codex.chatacabra);
  expect(resInfo.level).toBeGreaterThanOrEqual(7);
  expect(resInfo.damageBonusPct).toBe((resInfo.level - 1) * 3);
  const dmgLv1 = calculateHunterHit(baseStats, MONSTERS.chatacabra, { partBroken: false }, { researchDamageBonusPct: 0 }, () => 0.5).damage;
  const dmgStudied = calculateHunterHit(baseStats, MONSTERS.chatacabra, { partBroken: false }, { researchDamageBonusPct: resInfo.damageBonusPct }, () => 0.5).damage;
  expect(dmgStudied).toBeGreaterThan(dmgLv1);

  // 4. Auto Hunt Streak FEVER (5+ streak boosts speed & +10% crit)
  const feverStats = computeHunterStats({ ...base, huntStreak: 6 });
  expect(feverStats.attackIntervalMs).toBeLessThan(baseStats.attackIntervalMs);
  expect(feverStats.affinity).toBe(Math.min(100, baseStats.affinity + 10));

  // 5. Save round-trip preserves crown records & huntStreak
  const restored = importSaveCode(exportSaveCode({ ...crownedState, huntStreak: 7, bestHuntStreak: 12 }))!;
  expect(restored.huntStreak).toBe(7);
  expect(restored.bestHuntStreak).toBe(12);
  expect(restored.codex.rey_dau?.hasLargeGold).toBe(true);
  expect(restored.codex.rey_dau?.largestCm).toBe(2420);
});

it('「百兽夜行」弹幕射击肉鸽奖励结算：按存活/击杀/精英/BOSS与阶位发放霸主宝玉、高阶宝珠、重铠玉与R8机械零件', () => {
  const lowBase = createInitialGameState(1000);
  const lowRun = claimSurvivorsReward(
    lowBase,
    { survivedSec: 50, kills: 65, elitesKilled: 1, bossKilled: false, victory: false, maxLevel: 4 },
    () => 0.1
  );
  expect(lowRun.bundle.grade).toBe('B');
  expect(lowRun.bundle.materials.armor_sphere).toBeGreaterThanOrEqual(2);
  expect(lowRun.bundle.decorations).toHaveLength(1);
  expect(lowRun.state.zenny).toBeGreaterThan(lowBase.zenny);

  // Tempered endgame S-rank Boss Clear awards Heavy Armor Spheres, Oricalcite, R8 Artian Parts, 2 Apex Gems & 2 High-Tier Decorations!
  const endgameBase: GameState = {
    ...lowBase,
    hr: 10,
    codex: {
      zoh_shia: { kills: 2, highRankKills: 1, temperedKills: 0, partBreaks: 0, tailSevers: 0, fastestMs: null },
    },
  };
  const bossRun = claimSurvivorsReward(
    endgameBase,
    { survivedSec: 90, kills: 180, elitesKilled: 3, bossKilled: true, victory: true, maxLevel: 9 },
    () => 0.2
  );
  expect(bossRun.bundle.grade).toBe('S');
  expect(bossRun.bundle.materials.heavy_armor_sphere).toBeGreaterThanOrEqual(5);
  expect(bossRun.bundle.materials.orichalcite).toBeGreaterThanOrEqual(6);
  expect(bossRun.bundle.materials.artian_part_r8).toBe(3);
  expect(bossRun.bundle.decorations).toHaveLength(2);
  const totalOwnedDecos = Object.values(bossRun.state.ownedDecorations).reduce((a, b) => a + b, 0);
  expect(totalOwnedDecos).toBeGreaterThanOrEqual(4);
});

it('14类武器宽幅二选一菱形天赋树：T2/T3/T4互斥二选一、0点免费同层切边、满级21点双流派终极觉醒与存档无损', () => {
  const base = createInitialGameState(1000);
  const p0 = getWeaponMasteryProgress(base, 'insect_glaive');
  expect(p0.level).toBe(1);
  expect(p0.availablePoints).toBe(3);

  let s = craftOrEquipWeapon({ ...base, ownedWeaponIds: ['hope_longsword', 'hope_glaive'] }, 'hope_glaive');
  const statsBefore = computeHunterStats(s);
  s = unlockWeaponTalent(s, 'insect_glaive', 'insect_glaive_root'); // 1 pt
  s = unlockWeaponTalent(s, 'insect_glaive', 'insect_glaive_a1');   // 1 pt
  expect(getWeaponMasteryProgress(s, 'insect_glaive').availablePoints).toBe(1);
  expect(computeHunterStats(s).trueRaw).toBeGreaterThan(statsBefore.trueRaw);

  // Max mastery Lv.15 gives 21 pts -> Root(1) + Full Branch A(10) + Full Branch C(10) = 21 pts!
  s = { ...s, weaponMasteryExp: { insect_glaive: 15000 } };
  const pMax = getWeaponMasteryProgress(s, 'insect_glaive');
  expect(pMax.level).toBe(15);
  expect(pMax.totalPoints).toBe(21);
  expect(pMax.availablePoints).toBe(19);

  // Pick T2 Left -> then test 1-tap 0-cost free swap to T2 Right -> then swap back to T2 Left!
  s = unlockWeaponTalent(s, 'insect_glaive', 'insect_glaive_a2'); // 2 pts
  expect(getWeaponMasteryProgress(s, 'insect_glaive').availablePoints).toBe(17);
  s = unlockWeaponTalent(s, 'insect_glaive', 'insect_glaive_a2_alt'); // 0-cost swap!
  expect(getWeaponMasteryProgress(s, 'insect_glaive').availablePoints).toBe(17);
  expect(s.weaponTalents.insect_glaive).toContain('insect_glaive_a2_alt');
  expect(s.weaponTalents.insect_glaive).not.toContain('insect_glaive_a2');
  s = unlockWeaponTalent(s, 'insect_glaive', 'insect_glaive_a2'); // swap back to Left!

  // Complete Branch A (using T3 Left + T4 Right alt + T5 Capstone) AND Branch C (using alt choices + T5 Capstone)!
  for (const id of [
    'insect_glaive_a3',     // 2 pts (滞空铁壁回旋 +28 def)
    'insect_glaive_a4_alt', // 2 pts (Right choice: 见切反制)
    'insect_glaive_a5',     // 3 pts (真·苍空降龙升虫奥义 -> 8 layers!)
    'insect_glaive_c1',     // 1 pt
    'insect_glaive_c2',     // 2 pts (爆破粉尘引爆)
    'insect_glaive_c3',     // 2 pts (回复粉尘雾幕 +35 def)
    'insect_glaive_c4_alt', // 2 pts (Right choice)
    'insect_glaive_c5',     // 3 pts (Dual T5 Capstone!)
  ]) {
    s = unlockWeaponTalent(s, 'insect_glaive', id);
  }
  expect(getWeaponMasteryProgress(s, 'insect_glaive').availablePoints).toBe(0);
  expect(s.weaponTalents.insect_glaive).toHaveLength(11);

  // Even at 0 remaining points, swapping an already-lit choice tier (a3 -> a3_alt) still succeeds at 0 cost!
  const swappedAtZero = unlockWeaponTalent(s, 'insect_glaive', 'insect_glaive_a3_alt');
  expect(swappedAtZero.weaponTalents.insect_glaive).toContain('insect_glaive_a3_alt');
  expect(swappedAtZero.weaponTalents.insect_glaive).not.toContain('insect_glaive_a3');
  expect(getWeaponMasteryProgress(swappedAtZero, 'insect_glaive').availablePoints).toBe(0);

  const hybridEff = computeWeaponTalentEffects(s, 'insect_glaive');
  expect(hybridEff.signatures.has('ig_aerial_stack')).toBe(true);
  expect(hybridEff.signatures.has('ig_powder_kinsect')).toBe(true);
  expect(hybridEff.maxAerialStacksBonus).toBe(3);
  expect(hybridEff.flatDefBonus).toBe(63);
  const hybridStats = computeHunterStats(s);
  expect(hybridStats.defense).toBeGreaterThanOrEqual(statsBefore.defense + 63);

  // Save round-trip preserves mastery EXP & ALL 11 choice-tree unlocked nodes (including *_alt choices)!
  const restored = importSaveCode(exportSaveCode(s))!;
  expect(restored.weaponMasteryExp.insect_glaive).toBe(15000);
  expect(restored.weaponTalents.insect_glaive).toHaveLength(11);
  expect(restored.weaponTalents.insect_glaive).toContain('insect_glaive_a4_alt');

  // Free 1-tap respec returns all 21 points!
  const respecced = resetWeaponTalents(restored, 'insect_glaive');
  expect(getWeaponMasteryProgress(respecced, 'insect_glaive').availablePoints).toBe(21);

  // Live probability readout reflects tactics + talent bonuses accurately!
  const rxBaseLs = computeReactionRates(base, 'longsword');
  let lsState: GameState = { ...base, weaponMasteryExp: { longsword: 15000 } };
  lsState = unlockWeaponTalent(lsState, 'longsword', 'longsword_root');
  lsState = unlockWeaponTalent(lsState, 'longsword', 'longsword_a1');
  lsState = unlockWeaponTalent(lsState, 'longsword', 'longsword_a2');
  const rxTalentedLs = computeReactionRates(lsState, 'longsword');
  expect(rxTalentedLs.nativeLabel).toBe('水月居合');
  expect(rxTalentedLs.totalNativePct).toBeGreaterThan(rxBaseLs.totalNativePct);
  expect(rxTalentedLs.counterDmgMultPct).toBe(170);
});

it('怪猎经典4大异常状态（毒/麻痹/爆破/睡眠）：武器专属异常值、1/3积蓄触发、剧毒真伤、麻痹控场、爆破破位、2×眠斩与R8机械异常武器', () => {
  // 1. Verify authentic Wilds status weapon lines (including Insect Glaives!)
  expect(WEAPONS.lala_barina_glaive.status).toBe('paralysis');
  expect(WEAPONS.lala_barina_glaive.statusValue).toBeGreaterThanOrEqual(240);
  expect(WEAPONS.lala_barina_hr_glaive.statusValue).toBeGreaterThan(WEAPONS.lala_barina_glaive.statusValue!);
  expect(WEAPONS.rompopolo_glaive.status).toBe('poison');
  expect(WEAPONS.rathian_glaive.status).toBe('poison');
  expect(WEAPONS.gypceros_glaive.status).toBe('poison');
  expect(WEAPONS.ajarakan_glaive.status).toBe('blast');
  expect(WEAPONS.gravios_glaive.status).toBe('blast');
  expect(WEAPONS.nerscylla_glaive.status).toBe('sleep');
  // Pure-physical raw weapons must have decisively higher True Raw than same-tier status weapons!
  expect(WEAPONS.guardian_doshaguma_glaive.trueRaw).toBeGreaterThanOrEqual(
    WEAPONS.rompopolo_glaive.trueRaw + 30
  );
  expect(WEAPONS.doshaguma_glaive.trueRaw).toBeGreaterThanOrEqual(
    WEAPONS.rathian_glaive.trueRaw + 20
  );
  expect(WEAPONS.xu_wu_glaive.trueRaw).toBeGreaterThan(WEAPONS.arkveld_glaive.trueRaw);

  const makeCombatState = (weaponId: string): GameState => {
    const base = createInitialGameState(1000);
    let s: GameState = {
      ...base,
      hr: 10,
      ownedWeaponIds: [...base.ownedWeaponIds, weaponId],
      equippedWeaponId: weaponId,
      mode: 'hunt',
      targetMonsterId: 'doshaguma',
      activeZoneId: 'windward_plains',
      phase: 'tracking',
      phaseProgressMs: 99999,
      phaseDurationMs: 1000,
    };
    s = stepGameState(s, 100, () => 0.1, 2000).state;
    // Give monster huge HP and disable NPC/monster interruption so we isolate status procs cleanly
    return {
      ...s,
      combat: {
        ...s.combat!,
        monsterHp: 50000,
        monsterMaxHp: 50000,
        npcNextAttackMs: 999999,
        npcSkillCooldownMs: 999999,
        palicoCooldownMs: 999999,
        monsterNextAttackMs: 999999,
      },
    };
  };

  // 2. Poison (毒棍): triggers 18s poison and deals true-damage DoT ticks!
  let pois = makeCombatState('rompopolo_glaive');
  let sawPoisonTick = false;
  for (let i = 0; i < 120; i++) {
    const res = stepGameState(pois, 250, () => 0.1, 3000 + i * 250);
    pois = res.state;
    if (res.floatingDamages.some((d) => d.label === '☠剧毒')) sawPoisonTick = true;
    if (sawPoisonTick) break;
  }
  expect(pois.combat?.statusProcs).toBeGreaterThanOrEqual(1);
  expect(pois.combat?.poisonRemainingMs).toBeGreaterThan(0);
  expect(sawPoisonTick).toBe(true);

  // 3. Paralysis (麻痹棍): triggers 4.8s lockdown & interrupts bigAttackChargeMs!
  let para = makeCombatState('lala_barina_glaive');
  para = {
    ...para,
    combat: { ...para.combat!, bigAttackChargeMs: 2200 },
  };
  let triggeredPara = false;
  for (let i = 0; i < 120; i++) {
    const res = stepGameState(para, 250, () => 0.1, 5000 + i * 250);
    para = res.state;
    if (para.combat && para.combat.paralyzeRemainingMs > 0) {
      triggeredPara = true;
      expect(para.combat.bigAttackChargeMs).toBe(0);
      break;
    }
  }
  expect(triggeredPara).toBe(true);

  // 4. Blast (爆破棍): triggers instant true-damage burst + part break!
  let blast = makeCombatState('ajarakan_glaive');
  let sawBlastPop = false;
  for (let i = 0; i < 120; i++) {
    const res = stepGameState(blast, 250, () => 0.1, 7000 + i * 250);
    blast = res.state;
    if (res.floatingDamages.some((d) => d.label === '💥爆破引爆!')) {
      sawBlastPop = true;
      break;
    }
  }
  expect(sawBlastPop).toBe(true);
  expect(blast.combat?.statusProcs).toBeGreaterThanOrEqual(1);

  // 5. Sleep (睡眠棍): puts monster to sleep -> next hit triggers 2.0x Wake-Up Hit and wakes monster!
  let sleep = makeCombatState('nerscylla_glaive');
  let sawSleep = false;
  let sawWakeUp = false;
  for (let i = 0; i < 160; i++) {
    const res = stepGameState(sleep, 250, () => 0.1, 9000 + i * 250);
    sleep = res.state;
    if (sleep.combat && (sleep.combat.sleepRemainingMs ?? 0) > 0) sawSleep = true;
    if (res.floatingDamages.some((d) => d.signatureMove === '💤2×眠斩核爆!')) {
      sawWakeUp = true;
      expect(sleep.combat?.sleepRemainingMs ?? 0).toBe(0);
      break;
    }
  }
  expect(sawSleep).toBe(true);
  expect(sawWakeUp).toBe(true);

  // 6. R8 Status Artian Weapon: craft Paralysis Artian Insect Glaive + reinforce + save round-trip!
  const hrReady: GameState = {
    ...createInitialGameState(1000),
    hr: 10,
    zenny: 100000,
    codex: {
      zoh_shia: { kills: 1, highRankKills: 0, temperedKills: 0, partBreaks: 0, tailSevers: 0, fastestMs: null },
    },
    materials: {
      artian_part_r8: 10,
      orichalcite: 20,
      rey_dau_plate: 5,
    },
  };
  let artState = craftArtianWeapon(hrReady, 'insect_glaive', 'paralysis', 'attack', '机械麻痹虫棍');
  expect(artState.artianWeapons).toHaveLength(1);
  expect(artState.artianWeapons[0].status).toBe('paralysis');
  expect(artState.artianWeapons[0].element).toBe('none');
  const artStatsBefore = computeHunterStats(artState);
  expect(artStatsBefore.status).toBe('paralysis');
  expect(artStatsBefore.statusValue).toBe(280);

  // Save round-trip preserves Artian status!
  const restored = importSaveCode(exportSaveCode(artState))!;
  expect(restored.artianWeapons[0].status).toBe('paralysis');
  expect(computeHunterStats(restored).status).toBe('paralysis');
});

it('缺啥点啥素材获取来源解析（燕雀石下位采集、上位矿解禁判断、怪物掉落与R8百兽夜行捷径）', () => {
  const hr2State: GameState = { ...createInitialGameState(1000), hr: 2 };
  // 1. 燕雀石 (machalite_ore): Scarlet Forest (HR2 unlocked) & Oilwell Basin (HR4 locked), low rank gather
  const machaliteSources = resolveMaterialSources(hr2State, 'machalite_ore');
  expect(machaliteSources.length).toBeGreaterThanOrEqual(2);
  const forestOpt = machaliteSources.find((o) => o.kind === 'gather' && o.zoneId === 'scarlet_forest');
  expect(forestOpt).toBeDefined();
  expect(forestOpt!.unlocked).toBe(true);
  if (forestOpt?.kind === 'gather') {
    expect(forestOpt.difficulty).toBe('low');
  }
  const oilwellOpt = machaliteSources.find((o) => o.kind === 'gather' && o.zoneId === 'oilwell_basin');
  expect(oilwellOpt?.unlocked).toBe(false);

  // 2. 上位矿石 灵鹤石 (carbalite_ore): locked before clearing LR Zoh Shia, unlocked after!
  const lockedCarb = resolveMaterialSources(hr2State, 'carbalite_ore');
  expect(lockedCarb.length).toBeGreaterThan(0);
  expect(lockedCarb.every((o) => !o.unlocked)).toBe(true);

  const hrUnlockedState: GameState = {
    ...hr2State,
    hr: 8,
    codex: {
      zoh_shia: { kills: 1, highRankKills: 0, temperedKills: 0, partBreaks: 0, tailSevers: 0, fastestMs: null },
    },
  };
  const unlockedCarb = resolveMaterialSources(hrUnlockedState, 'carbalite_ore');
  expect(unlockedCarb.some((o) => o.kind === 'gather' && o.unlocked && o.difficulty === 'high')).toBe(true);

  // 3. 古代机械零件(R8) includes both Apex Hunt & Night Parade shortcut!
  const artianSources = resolveMaterialSources(hrUnlockedState, 'artian_part_r8');
  expect(artianSources.some((o) => o.kind === 'hunt')).toBe(true);
  expect(artianSources.some((o) => o.kind === 'night_parade' && o.unlocked)).toBe(true);
});

it('神秘护石炼金系统：5连刷随机双技能组+孔位、佩戴生效、护石嵌石、存档持久化、锁定与批量分解回收', () => {
  const hrReady: GameState = {
    ...createInitialGameState(1000),
    hr: 10,
    zenny: 100000,
    guildPoints: 5000,
    materials: { orichalcite: 20 },
    ownedDecorations: { deco_attack: 2, deco_wex: 1 },
    codex: {
      zoh_shia: { kills: 1, highRankKills: 0, temperedKills: 0, partBreaks: 0, tailSevers: 0, fastestMs: null },
    },
  };

  // 1. 5x God Melding produces 5 distinct 2-skill high-rarity charms with deco slots!
  let s = meldCharms(hrReady, 'god', 5, () => 0.15);
  expect(s.meldedCharms).toHaveLength(5);
  const first = s.meldedCharms[0];
  expect(first.rarity).toBe(8);
  expect(Object.keys(first.skills)).toHaveLength(2);
  expect(first.decoSlots.length).toBeGreaterThanOrEqual(2);

  // 2. Equipping melded charm & socketing a decoration applies both charm skill group and jewel to hunter stats!
  const statsBefore = computeHunterStats(s);
  s = craftOrEquipArmor(s, first.id);
  expect(s.equippedArmor.charm).toBe(first.id);
  const statsEquipped = computeHunterStats(s);
  expect(statsEquipped.defense).toBeGreaterThan(statsBefore.defense);

  s = socketDecoration(s, first.id, 0, 'deco_attack');
  expect(s.armorDecorations[first.id]?.[0]).toBe('deco_attack');
  const statsSocketed = computeHunterStats(s);
  expect(statsSocketed.skills.attack_boost ?? 0).toBeGreaterThanOrEqual(
    (statsEquipped.skills.attack_boost ?? 0) + 1
  );

  // 3. Save round-trip preserves meldedCharms, equipped charm, and socketed charm decorations!
  const restored = importSaveCode(exportSaveCode(s))!;
  expect(restored.meldedCharms).toHaveLength(5);
  expect(restored.equippedArmor.charm).toBe(first.id);
  expect(restored.armorDecorations[first.id]?.[0]).toBe('deco_attack');

  // 4. Lock protection + batch dismantle unlocked charms refunds guild points & orichalcite while keeping equipped/locked!
  const second = restored.meldedCharms[1];
  let d = toggleCharmLock(restored, second.id);
  // Unlock all others except equipped(first) and locked(second)
  d = {
    ...d,
    meldedCharms: d.meldedCharms.map((c) => ({
      ...c,
      locked: c.id === second.id ? true : false,
    })),
  };
  // Locked charm cannot be individually dismantled
  expect(dismantleMeldedCharm(d, second.id).meldedCharms).toHaveLength(5);
  const ptsBefore = d.guildPoints;
  const batch = dismantleUnlockedCharms(d);
  expect(batch.meldedCharms).toHaveLength(2); // equipped + locked kept!
  expect(batch.guildPoints).toBeGreaterThan(ptsBefore);
});

it('指定技能自动配装器 + 技能溢出检测与防溢出自动填孔：自选攻击/看破/弱特/属性拉满自动解出混装+神护石+宝珠', () => {
  const godCharm = {
    id: 'mcharm_test_god',
    name: '神威护石·弱特',
    rarity: 8 as const,
    skills: { weakness_exploit: 3, element_boost: 3 },
    decoSlots: [3, 2] as Array<1 | 2 | 3>,
    locked: true,
    createdAt: 1000,
  };
  const s: GameState = {
    ...createInitialGameState(1000),
    hr: 12,
    ownedWeaponIds: ['hope_longsword', 'rey_dau_hr_longsword'],
    equippedWeaponId: 'rey_dau_hr_longsword',
    ownedArmorIds: [
      'hope_helm', 'hope_chest', 'hope_arms', 'hope_waist', 'hope_legs',
      'gore_hr_helm', 'gore_hr_chest', 'gore_hr_arms', 'gore_hr_waist', 'gore_hr_legs',
      'arkveld_hr_helm', 'arkveld_hr_chest', 'arkveld_hr_arms', 'arkveld_hr_waist', 'arkveld_hr_legs',
      'rathalos_hr_helm', 'rathalos_hr_chest', 'rathalos_hr_arms', 'rathalos_hr_waist', 'rathalos_hr_legs',
      'rey_dau_hr_helm', 'rey_dau_hr_chest', 'rey_dau_hr_arms', 'rey_dau_hr_waist', 'rey_dau_hr_legs',
      'charm_attack',
    ],
    meldedCharms: [godCharm],
    ownedDecorations: {
      deco_attack: 5,
      deco_crit_eye: 5,
      deco_wex: 4,
      deco_crit_boost: 3,
      deco_element: 3,
    },
    equippedArmor: {
      helm: 'arkveld_hr_helm',
      chest: 'arkveld_hr_chest',
      arms: 'arkveld_hr_arms',
      waist: 'arkveld_hr_waist',
      legs: 'arkveld_hr_legs',
      charm: 'mcharm_test_god',
    },
    // Intentionally socket overflowing WEX jewels onto already-high WEX gear!
    armorDecorations: {
      mcharm_test_god: ['deco_wex', null],
      arkveld_hr_helm: ['deco_wex', 'deco_wex'],
    },
  };

  // 1. Overflow detection catches WEX exceeding Lv.5!
  const ovStats = computeHunterStats(s);
  expect((ovStats.skillOverflows?.weakness_exploit ?? 0)).toBeGreaterThan(0);

  // 2. Auto-socket removes overflowing WEX jewels and fills non-overflowing combat jewels!
  const reSocketed = applyAutoSocketDecorations(s, 'target_dps');
  const reStats = computeHunterStats(reSocketed);
  expect(reStats.skillOverflows?.weakness_exploit ?? 0).toBeLessThan(
    ovStats.skillOverflows?.weakness_exploit ?? 0
  );

  // 3. Desired-Skill Auto-Builder: request 弱特5 + 属性3 + 攻击5 + 看破3 -> auto-picks God Charm + mixed armor + jewels!
  const planned = applyDesiredSkillsLoadout(
    s,
    { weakness_exploit: 5, element_boost: 3, attack_boost: 5, critical_eye: 3 },
    { keepWeapon: true }
  );
  const pStats = computeHunterStats(planned);
  expect(planned.equippedArmor.charm).toBe('mcharm_test_god');
  expect(pStats.skills.weakness_exploit).toBe(5);
  expect(pStats.skills.element_boost).toBe(3);
  expect(pStats.skills.attack_boost ?? 0).toBeGreaterThanOrEqual(4);
  expect(Object.values(pStats.skillOverflows ?? {}).reduce((a, b) => a + (b ?? 0), 0)).toBe(0);
});

it('指定技能自动配装：默认优先最高装等防具 & 背包材料充足时识别可炼金技能珠并支持确认一键炼金嵌满 + 战力诊断', () => {
  const base = createInitialGameState(1000);
  const state: GameState = {
    ...base,
    hr: 10,
    zenny: 20000,
    codex: {
      ...base.codex,
      zoh_shia: {
        kills: 1,
        highRankKills: 0,
        temperedKills: 0,
        partBreaks: 0,
        tailSevers: 0,
        fastestMs: null,
      },
    },
    ownedWeaponIds: ['hope_longsword', 'arkveld_hr_longsword'],
    equippedWeaponId: 'arkveld_hr_longsword',
    ownedArmorIds: [
      'hope_helm', 'hope_chest', 'hope_arms', 'hope_waist', 'hope_legs',
      'chatacabra_helm', 'chatacabra_chest',
      'arkveld_hr_helm', 'arkveld_hr_chest', 'arkveld_hr_arms', 'arkveld_hr_waist', 'arkveld_hr_legs',
      'charm_botanist',
    ],
    equippedArmor: {
      helm: 'hope_helm',
      chest: 'hope_chest',
      arms: 'hope_arms',
      waist: 'hope_waist',
      legs: 'hope_legs',
      charm: 'charm_botanist',
    },
    ownedDecorations: { deco_defense: 3 },
    materials: {
      ...base.materials,
      machalite_ore: 20,
      monster_bone_s: 20,
      fulgurite_shard: 20,
      dragonite_ore: 20,
      ancient_wyvern_coin: 10,
      frost_crystal: 20,
    },
  };

  // 1. Solver defaults to preferHighestGearLevel=true AND allowCraftableDecorations=true:
  //    Upgrades all 5 armor slots to High Rank R6 Arkveld pieces AND detects craftable skill jewels (e.g. deco_crit_eye / deco_attack)!
  const preview = buildLoadoutForDesiredSkills(state, { critical_eye: 4, attack_boost: 3 });
  expect(preview.equippedArmor.helm).toBe('arkveld_hr_helm');
  expect(preview.equippedArmor.chest).toBe('arkveld_hr_chest');
  expect(preview.equippedArmor.arms).toBe('arkveld_hr_arms');
  expect(preview.equippedArmor.waist).toBe('arkveld_hr_waist');
  expect(preview.equippedArmor.legs).toBe('arkveld_hr_legs');
  expect(preview.equippedArmor.charm).toBe('charm_botanist'); // Never prompts/forces unowned fixed charms!
  const craftTotal = Object.values(preview.craftableDecorations).reduce((a, b) => a + b, 0);
  expect(craftTotal).toBeGreaterThanOrEqual(2);
  expect(preview.craftableDecoTotalCost.zenny).toBeGreaterThan(0);

  // 2. Applying WITHOUT crafting confirmation must NOT spend zenny or craft new jewels
  const noCraft = applyDesiredSkillsLoadout(
    state,
    { critical_eye: 4, attack_boost: 3 },
    { keepWeapon: true, preferHighestGearLevel: true, allowCraftableDecorations: false, craftDecorationsIfNeeded: false }
  );
  expect(noCraft.zenny).toBe(20000);
  expect(noCraft.ownedDecorations.deco_crit_eye ?? 0).toBe(0);
  expect(noCraft.equippedArmor.helm).toBe('arkveld_hr_helm');

  // 3. Applying WITH crafting confirmation atomically crafts those skill jewels, deducts materials, and sockets them!
  const crafted = applyDesiredSkillsLoadout(
    state,
    { critical_eye: 4, attack_boost: 3 },
    { keepWeapon: true, preferHighestGearLevel: true, allowCraftableDecorations: true, craftDecorationsIfNeeded: true }
  );
  expect(crafted.zenny).toBe(20000 - preview.craftableDecoTotalCost.zenny);
  const craftedStats = computeHunterStats(crafted);
  expect((craftedStats.skills.critical_eye ?? 0) + (craftedStats.skills.attack_boost ?? 0)).toBeGreaterThan(
    (computeHunterStats(noCraft).skills.critical_eye ?? 0) + (computeHunterStats(noCraft).skills.attack_boost ?? 0)
  );

  // 4. Matchup diagnosis detects undergeared defense gap + Zoh Shia crystal shell, and reflects jump after upgrading!
  const diagBefore = diagnoseMonsterMatchup(state, 'zoh_shia', 'low');
  const diagAfter = diagnoseMonsterMatchup(crafted, 'zoh_shia', 'low');
  expect(diagBefore.bossShellLabel).toBe('炽白晶壳-24%');
  expect(diagBefore.bottlenecks.some((b) => b.id === 'defense_gap')).toBe(true);
  expect(diagAfter.winChancePct).toBeGreaterThan(diagBefore.winChancePct);
  expect(diagAfter.avgHitTaken).toBeLessThan(diagBefore.avgHitTaken);
});
