import { monsterMove } from '../data/monsterMechanics';
import { openingEstimate } from './monsterMechanics';
import { attackProfile } from '../data/monsters';
import { BATTLE_LIMIT_MS } from '../config/gameplay';
import { DECORATIONS } from '../data/decorations';
import { MONSTERS } from '../data/monsters';
import { SUPPORT_NPCS } from '../data/npcs';
import type { ArmorSlot, GameState, HuntDifficulty } from '../types/game';
import { resolveWeapon } from './artian';
import { resolveArmor } from './charms';
import { getMonsterResearchInfo } from './crowns';
import {
  bossWallProfile,
  calculateMonsterHit,
  computeHunterStats,
  DIFFICULTY_META,
  ELEMENT_META,
  elementMatch,
  matchText,
  recommendedDefense,
  targetDps,
} from './stats';
import { computeReactionRates, currentTactics } from './tactics';
import { computeWeaponTalentEffects, getWeaponMasteryProgress } from './weaponTalents';

export type DiagnosisActionTarget =
  | 'forge_armor'
  | 'forge_weapon'
  | 'skill_planner'
  | 'talent_tree'
  | 'npcs';

export interface MatchupBottleneck {
  id: string;
  severity: 'critical' | 'warn' | 'tip';
  title: string;
  detail: string;
  actionLabel: string;
  actionTarget: DiagnosisActionTarget;
}

export interface MatchupDiagnosis {
  monsterId: string;
  monsterName: string;
  difficulty: HuntDifficulty;
  winChancePct: number;
  verdict: 'safe' | 'close' | 'danger';
  verdictLabel: string;
  verdictColor: string;
  scaledHp: number;
  limitSec: number;
  estKillSec: number;
  effectiveDps: number;
  avgHitTaken: number;
  bigHitTaken: number;
  estPotionsNeeded: number;
  recDef: number;
  currentDef: number;
  tierGapMult: number;
  bossShellLabel: string | null;
  bottlenecks: MatchupBottleneck[];
}

export function formatDurationSec(sec: number): string {
  const s = Math.max(1, Math.round(sec));
  if (s < 60) return `${s}秒`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return rem > 0 ? `${m}分${rem}秒` : `${m}分`;
}

import { bookEstimate } from './researchEffects';

export function diagnoseMonsterMatchup(
  state: GameState,
  monsterId: string,
  difficulty: HuntDifficulty
): MatchupDiagnosis {
  const monster = MONSTERS[monsterId] ?? MONSTERS.chatacabra;
  const stats = computeHunterStats(state);
  const weapon = resolveWeapon(state, state.equippedWeaponId);
  const diffMeta = DIFFICULTY_META[difficulty];
  const bossWall = bossWallProfile(monster);
  const rec = state.codex?.[monster.id];
  const research = getMonsterResearchInfo(rec);
  const npc = SUPPORT_NPCS[state.activeNpcId];
  const npcLv = state.npcLevels?.[state.activeNpcId] ?? 1;
  const talents = computeWeaponTalentEffects(state, weapon.type);
  const mastery = getWeaponMasteryProgress(state, weapon.type);
  const hasWindSet = stats.activeSetBonuses.some((s) => s.id === 'hirabami' && s.pieces >= 4);
  const rx = computeReactionRates(state, weapon.type, hasWindSet);

  const move = monsterMove(monster.id);
  const tactics = currentTactics(state, weapon.type);
  const support = state.autoSosOnDanger && state.sosFlares > 0 && state.sosCooldownMs <= 0 &&
    !state.activeInvestigation?.contract.modifiers.includes('no_sos');
  const openings = openingEstimate(monster, tactics, stats, talents.triggers.has('smash'));
  const scaledHp = Math.round(monster.maxHp * diffMeta.hpMult * bossWall.hpBonusMult);
  const limitSec = Math.round(BATTLE_LIMIT_MS.targeted[difficulty] / 1000);
  const recDef = recommendedDefense(monster, difficulty);
  const tierGapMult =
    stats.defense < recDef
      ? 1 + Math.min(0.95, ((recDef - stats.defense) / Math.max(1, recDef)) * 1.25)
      : 1;

  // Player + NPC + Boss Shell adjusted practical DPS (accounting for gauge bursts, focus strikes & part break softening)
  const rawPlayerDps = targetDps(stats, monster) * bookEstimate(tactics.scrolls) * (1.24 + openings * .45) * (tactics.preset === 'safe' ? .8 : 1) * (1 + research.damageBonusPct / 100);
  const shellPenaltyFactor = bossWall.shellDrBeforeBreak > 0 ? 1 - bossWall.shellDrBeforeBreak * 0.35 : 1;
  const npcDps =
    (npc.baseAttack * .78 + state.hr * 4.5 + (npcLv - 1) * 4.8) / (npc.attackIntervalMs / 1000);
  const effectiveDps = Math.max(6, Math.round((rawPlayerDps * shellPenaltyFactor * (support ? 1.12 : 1) + npcDps + 3) * 10) / 10);
  const estKillSec = Math.min(999, Math.max(4, Math.round(scaledHp / effectiveDps)));

  // Expected incoming hits (normal vs enraged big nuke)
  const hitOptsBase = {
    difficulty,
    tailSevered: false,
    partBroken: false,
    npcDamageReductionPct: npc.damageReductionPct ?? 0,
    hasRedHp: false,
    talentDamageReductionPct: talents.dmgReductionPct,
  };
  const avgHitTaken = calculateMonsterHit(
    stats,
    monster,
    { ...hitOptsBase, enraged: false, isBigAttack: false },
    () => 0.5
  ).damage;
  const bigHitTaken = calculateMonsterHit(
    stats,
    monster,
    { ...hitOptsBase, enraged: false, isBigAttack: true },
    () => 0.5
  ).damage;

  // Mitigation from native counter / dodge + blessing
  const avoidFrac = Math.min(0.68, (rx.totalNativePct * 0.9 + rx.dodgePct * 0.72) / 100);
  const controlTime = (move.castMs + openings * 3900) / (move.castMs + 10500);
  const attacksPerSec = (1 - controlTime) * 1000 / Math.max(1000, attackProfile(monster, difficulty).attackIntervalMs);
  // Rough mix: 86% regular attacks + 14% big attacks
  const weightedHit = avgHitTaken * 0.86 + bigHitTaken * 0.14;
  const incomingDps = weightedHit * (1 - avoidFrac) * attacksPerSec;

  // Passive sustain (Palico + NPC heal + talent lifesteal + set regen)
  const palicoHealPerSec = (stats.maxHp * 0.24) / 11;
  const npcHealPerSec = npc.healPctOnSkill ? (stats.maxHp * npc.healPctOnSkill) / (npc.skillCooldownMs / 1000) : 0;
  const lifestealPerSec = effectiveDps * (talents.lifestealPct / 100);
  const setRegenPerSec = stats.activeSetBonuses.some(
    (s) => s.id === 'zoh_shia' || s.id === 'arkveld_hunger' || s.id === 'guardian_arkveld'
  )
    ? stats.maxHp * 0.03
    : 0;
  const passiveHealPerSec = palicoHealPerSec + npcHealPerSec + lifestealPerSec + setRegenPerSec;

  const netDmgPerSec = Math.max(0, incomingDps - passiveHealPerSec);
  const totalNetDmg = netDmgPerSec * Math.min(estKillSec, limitSec);
  const healPerPotion = Math.max(25, stats.maxHp * 0.4);
  const estPotionsNeeded = Math.max(0, Math.ceil(Math.max(0, totalNetDmg - stats.maxHp * 0.65) / healPerPotion));
  const usablePotions = Math.min(16, state.potions + (state.autoBuyPotions && state.zenny >= 120 ? 6 : 0));

  // Compute smooth, sensitive 5..99% win chance so every upgrade shows real combat progress!
  let score = 96;

  // 1. Time limit pressure
  const timeRatio = estKillSec / Math.max(1, limitSec);
  if (timeRatio > 1.25) score -= 45;
  else if (timeRatio > 1.0) score -= 24 + Math.round((timeRatio - 1.0) * 80);
  else if (timeRatio > 0.75) score -= Math.round((timeRatio - 0.75) * 72);

  // 2. Burst one-shot / big-attack pressure (3-cart budget softens isolated hits)
  const bigHitRatio = bigHitTaken / Math.max(1, stats.maxHp);
  if (bigHitRatio >= 1.25) score -= 34;
  else if (bigHitRatio >= 0.85) score -= Math.round((bigHitRatio - 0.65) * 45);
  else if (bigHitRatio >= 0.6) score -= Math.round((bigHitRatio - 0.6) * 28);

  // 3. Sustained incoming damage vs potion/heal throughput
  const potionRateCapPerSec = healPerPotion / (difficulty === 'tempered' ? 3.5 : difficulty === 'high' ? 3.0 : 2.0);
  if (netDmgPerSec > potionRateCapPerSec * 1.25) {
    score -= 26;
  } else if (netDmgPerSec > potionRateCapPerSec * 0.85) {
    score -= 12;
  }
  if (estPotionsNeeded > usablePotions + 2) {
    score -= Math.min(22, (estPotionsNeeded - usablePotions) * 4);
  }

  // 4. Tier gap defense penalty (directly rewards crossing recommendedDefense!)
  if (tierGapMult > 1.02) {
    score -= Math.min(24, Math.round((tierGapMult - 1) * 30));
  }

  // A telegraphed move can be interrupted. Ordinary hits above max HP are the real cart risk.
  const lethal = avgHitTaken / stats.maxHp;
  const rescue = support ? 8 : 0;
  const sustained = Math.max(0, netDmgPerSec / potionRateCapPerSec - 1);
  const shortage = Math.max(0, estPotionsNeeded - usablePotions);
  const survival = 98 - 100 * Math.max(0, lethal - .65) - 26 * sustained - 3 * shortage
    + 20 * (avoidFrac - .4) + 10 * openings + rescue;
  const timing = Math.max(0, timeRatio - .85) * 110;
  const winChancePct = Math.max(1, Math.min(99, Math.round(.25 * score + .75 * survival - timing)));
  const verdict: MatchupDiagnosis['verdict'] =
    winChancePct >= 82 ? 'safe' : winChancePct >= 55 ? 'close' : 'danger';
  const verdictLabel =
    verdict === 'safe' ? '稳过' : verdict === 'close' ? '险胜' : '高危·易猫车';
  const verdictColor =
    verdict === 'safe' ? '#6ad196' : verdict === 'close' ? '#f2c97d' : '#fb7185';

  // ===== Build Actionable Bottleneck Diagnosis Cards =====
  const bottlenecks: MatchupBottleneck[] = [];

  // Bottleneck 1: Defense / Tier Gap Pressure
  if (tierGapMult > 1.08) {
    bottlenecks.push({
      id: 'defense_gap',
      severity: tierGapMult >= 1.3 || bigHitRatio >= 0.82 ? 'critical' : 'warn',
      title: `🛡 防御不足（${stats.defense} / 建议 ${recDef}）`,
      detail: `正承受 ${tierGapMult.toFixed(2)}× 越阶重伤！大招预计掉血 ${bigHitTaken}（满血 ${stats.maxHp}），请强化 5 部位防具或换高阶套！`,
      actionLabel: '去强化防具',
      actionTarget: 'forge_armor',
    });
  }

  // Bottleneck 2: Weapon Element / Matchup
  const elemInfo = elementMatch(monster, weapon.element);
  const weakList = (Object.entries(monster.elemHitzones) as Array<[keyof typeof ELEMENT_META, number]>)
    .filter(([el, val]) => el !== 'none' && val >= 20)
    .sort((a, b) => b[1] - a[1]);
  const weakLabel = weakList.map(([el]) => ELEMENT_META[el].label).join('/') || '纯物理';
  if (weapon.element !== 'none' && elemInfo.multiplier < 1.0) {
    bottlenecks.push({
      id: 'element_resisted',
      severity: elemInfo.multiplier <= 0.6 ? 'critical' : 'warn',
      title: `⚔ 武器属性被抗（${matchText(monster, weapon.element, weapon.status)}）`,
      detail: `【${monster.name}】弱点为【${weakLabel}】，优先尝试同类属性武器或提高部位压制。`,
      actionLabel: '查看同类武器',
      actionTarget: 'forge_weapon',
    });
  } else if (weapon.element === 'none' && (!weapon.status || weapon.status === 'none') && weakList.length > 0 && timeRatio > 0.72) {
    bottlenecks.push({
      id: 'element_tip',
      severity: 'tip',
      title: `⚔ 可切弱点属性提速（目标弱 ${weakLabel}）`,
      detail: `当前为纯物理武器，若选择同类【${weakLabel}】属性武器可享 ×1.30~1.50 克制倍率！`,
      actionLabel: '去看武器',
      actionTarget: 'forge_weapon',
    });
  }

  // Bottleneck 3: DPS / Time limit / Boss Shell
  if (timeRatio > 0.78 || (bossWall.shellDrBeforeBreak > 0 && winChancePct < 85)) {
    bottlenecks.push({
      id: 'dps_shell',
      severity: timeRatio >= 0.95 ? 'critical' : 'warn',
      title: bossWall.shellLabel
        ? `🪨 破壳输出偏慢（预计 ${formatDurationSec(estKillSec)} / 限时 ${formatDurationSec(limitSec)}）`
        : `⏱ 输出接近超时（预计 ${formatDurationSec(estKillSec)} / 限时 ${formatDurationSec(limitSec)}）`,
      detail: bossWall.shellLabel
        ? `【${monster.name}】破位前自带【${bossWall.shellLabel}】护体！建议配出弱特/看破/攻击输出珠并提升武器强化，尽快破壳软化！`
        : `当前实战约 ${effectiveDps.toFixed(0)} DPS，容易拖到限时或喝光药瓶，建议配出核心输出技能与宝珠！`,
      actionLabel: '去配装提伤',
      actionTarget: 'skill_planner',
    });
  }

  // Bottleneck 4: Unspent Weapon Talent Points
  if (mastery.availablePoints > 0) {
    bottlenecks.push({
      id: 'unspent_talents',
      severity: mastery.availablePoints >= 4 ? 'warn' : 'tip',
      title: `🌳 还有 ${mastery.availablePoints} 点武器天赋未点`,
      detail: `天赋树提供免费的高额暴伤、攻速、减伤吸血与流派终极技，点亮后立竿见影！`,
      actionLabel: '去点天赋树',
      actionTarget: 'talent_tree',
    });
  }

  // Bottleneck 5: Empty decoration slots or Defense-only jewels hogging slots
  let totalSlots = 0;
  let emptySlots = 0;
  let defJewels = 0;
  let offenseJewels = 0;
  const checkSlots = (slots: Array<1 | 2 | 3> | undefined, socketed: Array<string | null> | undefined) => {
    if (!slots) return;
    slots.forEach((_, idx) => {
      totalSlots += 1;
      const did = socketed?.[idx] ?? null;
      if (!did) {
        emptySlots += 1;
      } else {
        const d = DECORATIONS[did];
        if (d?.skillId === 'defense_boost') defJewels += 1;
        else if (
          d &&
          ['attack_boost', 'critical_eye', 'weakness_exploit', 'critical_boost', 'element_boost', 'agitator', 'burst', 'flayer'].includes(
            d.skillId
          )
        ) {
          offenseJewels += 1;
        }
      }
    });
  };
  checkSlots(weapon.decoSlots, state.weaponDecorations?.[weapon.id]);
  for (const slot of ['helm', 'chest', 'arms', 'waist', 'legs', 'charm'] as ArmorSlot[]) {
    const piece = resolveArmor(state, state.equippedArmor[slot]);
    if (piece) checkSlots(piece.decoSlots, state.armorDecorations?.[piece.id]);
  }

  if (emptySlots >= 2 || (defJewels >= 3 && offenseJewels === 0 && totalSlots >= 3)) {
    bottlenecks.push({
      id: 'jewels_underused',
      severity: totalSlots >= 4 && offenseJewels === 0 ? 'warn' : 'tip',
      title:
        emptySlots >= 2
          ? `💎 身上还有 ${emptySlots} 个空孔位未插珠`
          : `💎 孔位被 ${defJewels} 颗防御珠占满（0 输出珠）`,
      detail: `打开指定技能配装器可自动算出背包材料够做哪些核心技能珠，一键炼金并插满！`,
      actionLabel: '去配装制珠',
      actionTarget: 'skill_planner',
    });
  }

  // Bottleneck 6: Survival / Support NPC choice
  if (winChancePct < 75 && (state.activeNpcId === 'olivia' || state.activeNpcId === 'rosso')) {
    bottlenecks.push({
      id: 'npc_sustain',
      severity: estPotionsNeeded > usablePotions ? 'warn' : 'tip',
      title: `🤝 续航压力大（预计耗药 ${estPotionsNeeded} 瓶）`,
      detail: `当前同行【${npc.name}】偏输出，面对高压强敌可切换「阿莱萨(长枪盾扛减伤)」或「凯(狩猎笛回血+加防)」大幅提升容错！`,
      actionLabel: '去换队友',
      actionTarget: 'npcs',
    });
  }

  const order = { critical: 0, warn: 1, tip: 2 };
  bottlenecks.sort((a, b) => order[a.severity] - order[b.severity]);

  return {
    monsterId: monster.id,
    monsterName: monster.name,
    difficulty,
    winChancePct,
    verdict,
    verdictLabel,
    verdictColor,
    scaledHp,
    limitSec,
    estKillSec,
    effectiveDps,
    avgHitTaken,
    bigHitTaken,
    estPotionsNeeded,
    recDef,
    currentDef: stats.defense,
    tierGapMult,
    bossShellLabel: bossWall.shellLabel,
    bottlenecks: bottlenecks.slice(0, 4),
  };
}
