import { BATTLE_LIMIT_MS, POTION } from '../config/gameplay';
import { PRESET_NAMES } from '../data/tactics';
import type { HunterTactics } from '../types/game';
import {
  POTION_CRAFT_QTY, POTION_HERB_COST, POTION_PACK_COST, POTION_PACK_QTY, SOS_FLARE_POINT_COST,
} from '../config/economy';
import {
  GATHER_DURATION_MS, SOS_ALLY_DURATION_MS, SOS_COOLDOWN_MS, SOS_FLARE_LIMIT, TRACKING_DURATION_MS,
} from '../config/gameplay';
import { ARMORS, WEAPONS } from '../data/equipment';
import { DECORATIONS } from '../data/decorations';
import { MATERIALS } from '../data/materials';
import { MONSTERS } from '../data/monsters';
import { SUPPORT_NPCS } from '../data/npcs';
import { DEFAULT_SOS_HUNTERS } from '../data/sosHunters';
import { ZONES } from '../data/zones';
import type {
  ActiveSosAlly,
  ArmorSlot,
  EncounterPolicy,
  GameState,
  HuntDifficulty,
  NpcId,
  SosHunterProfile,
  ZoneId,
} from '../types/game';
import {
  armorDefenseBonus,
  armorEnhanceCost,
  availableDecorationCount,
  computeHunterStats,
  DIFFICULTY_META,
  matchText,
  weaponEnhanceCost,
} from './stats';

function appendLog(
  state: GameState,
  kind: GameState['logs'][number]['kind'],
  text: string
): GameState['logs'] {
  const entry = {
    id: `act_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: Date.now(),
    kind,
    text,
  };
  return [entry, ...state.logs].slice(0, 70);
}

export function canAfford(
  state: GameState,
  cost: { zenny: number; materials: Record<string, number> }
): boolean {
  if (state.zenny < cost.zenny) return false;
  for (const [matId, qty] of Object.entries(cost.materials)) {
    if ((state.materials[matId] ?? 0) < qty) return false;
  }
  return true;
}

function deductCost(
  state: GameState,
  cost: { zenny: number; materials: Record<string, number> }
): { zenny: number; materials: Record<string, number> } {
  const nextMat = { ...state.materials };
  for (const [matId, qty] of Object.entries(cost.materials)) {
    nextMat[matId] = Math.max(0, (nextMat[matId] ?? 0) - qty);
  }
  return { zenny: state.zenny - cost.zenny, materials: nextMat };
}

export function setHuntDifficulty(state: GameState, difficulty: HuntDifficulty): GameState {
  const meta = DIFFICULTY_META[difficulty];
  if (state.hr < meta.unlockHr) return state;
  return {
    ...state,
    difficulty,
    combat: null,
    phase: state.mode === 'hunt' ? 'tracking' : 'gathering',
    phaseProgressMs: 0,
    logs: appendLog(
      state,
      difficulty === 'tempered' ? 'danger' : 'system',
      `⚔ 任务难度已切换至【${meta.label}】（怪物血量×${meta.hpMult} / 攻击×${meta.atkMult} / 奖励×${meta.rewardMult}）`
    ),
  };
}

export function dispatchGatherZone(state: GameState, zoneId: ZoneId): GameState {
  const zone = ZONES[zoneId];
  if (!zone || state.hr < zone.unlockHr) return state;
  return {
    ...state,
    mode: 'gather',
    activeZoneId: zoneId,
    phase: 'gathering',
    phaseProgressMs: 0,
    phaseDurationMs: GATHER_DURATION_MS,
    combat: null,
    logs: appendLog(
      state,
      'system',
      `🧭 已指派前往【${zone.name}】(${DIFFICULTY_META[state.difficulty].shortLabel})挂机采集`
    ),
  };
}

export function dispatchTargetHunt(state: GameState, monsterId: string): GameState {
  const monster = MONSTERS[monsterId];
  if (!monster || state.hr < monster.unlockHr) return state;
  return {
    ...state,
    mode: 'hunt',
    activeZoneId: monster.zoneId,
    targetMonsterId: monster.id,
    phase: 'tracking',
    phaseProgressMs: 0,
    phaseDurationMs: TRACKING_DURATION_MS,
    combat: null,
    logs: appendLog(
      state,
      'combat',
      `🎯 指定循环讨伐【${DIFFICULTY_META[state.difficulty].shortLabel}·${monster.name}】（${ZONES[monster.zoneId].name}）· 限时 ${BATTLE_LIMIT_MS.targeted[state.difficulty] / 1000} 秒 · ${matchText(monster, WEAPONS[state.equippedWeaponId].element)}！`
    ),
  };
}

export function setEncounterPolicy(state: GameState, policy: EncounterPolicy): GameState {
  const labels: Record<EncounterPolicy, string> = {
    fight_all: '遭遇全迎战',
    skip_apex: '避开生态霸主',
    evade_all: '鹭鹰龙撤离（纯采集）',
  };
  return {
    ...state,
    encounterPolicy: policy,
    logs: appendLog(state, 'system', `⚙ 遭遇战策略已切换为【${labels[policy]}】`),
  };
}

export function setHunterTactics(state: GameState, tactics: HunterTactics): GameState {
  const weapon = WEAPONS[state.equippedWeaponId];
  return { ...state, tactics: { ...state.tactics, [weapon.type]: tactics },
    logs: appendLog(state, 'system', weapon.name + ' · 战术已更新为「' + PRESET_NAMES[tactics.preset] + '」') };
}

export function craftOrEquipWeapon(state: GameState, weaponId: string): GameState {
  const weapon = WEAPONS[weaponId];
  if (!weapon || state.hr < weapon.unlockHr) return state;

  if (state.equippedWeaponId === weaponId) return state;
  const combat = state.combat && { ...state.combat, weaponGauge: 0, weaponStage: 0,
    weaponSpecialBuffMs: 0, weaponCooldownMs: 0, hitComboCount: 0, burstRemainingMs: 0,
    hunterNextAttackMs: Math.max(state.combat.hunterNextAttackMs, weapon.attackIntervalMs) };
  const matchup = combat ? ' · ' + matchText(MONSTERS[combat.monsterId], weapon.element) : '';
  if (state.ownedWeaponIds.includes(weaponId)) {
    return {
      ...state,
      equippedWeaponId: weaponId, combat,
      logs: appendLog(state, 'system', `⚔ 已换装武器【${weapon.name}】${matchup}`),
    };
  }

  if (!canAfford(state, weapon.craftCost)) return state;
  const paid = deductCost(state, weapon.craftCost);
  return {
    ...state,
    ...paid,
    ownedWeaponIds: [...state.ownedWeaponIds, weaponId],
    equippedWeaponId: weaponId, combat,
    logs: appendLog(state, 'loot', `🔨 工坊锻造完成！已装备新武器【${weapon.name}】${matchup}`),
  };
}

export function enhanceEquippedWeapon(state: GameState, weaponId: string): GameState {
  const weapon = WEAPONS[weaponId];
  if (!weapon || !state.ownedWeaponIds.includes(weaponId)) return state;
  const curLv = state.weaponEnhanceLevels[weaponId] ?? 0;
  if (curLv >= 5) return state;

  const cost = weaponEnhanceCost(curLv, weapon.rarity);
  if (state.zenny < cost.zenny || (state.materials[cost.oreId] ?? 0) < cost.oreQty) {
    return state;
  }

  const nextLv = curLv + 1;
  return {
    ...state,
    zenny: state.zenny - cost.zenny,
    materials: {
      ...state.materials,
      [cost.oreId]: (state.materials[cost.oreId] ?? 0) - cost.oreQty,
    },
    weaponEnhanceLevels: { ...state.weaponEnhanceLevels, [weaponId]: nextLv },
    logs: appendLog(state, 'loot', `✨ 【${weapon.name}】强化至 +${nextLv}！`),
  };
}

export function enhanceArmor(state: GameState, armorId: string): GameState {
  const armor = ARMORS[armorId];
  if (!armor || armor.slot === 'charm' || !state.ownedArmorIds.includes(armorId)) return state;
  const curLv = state.armorEnhanceLevels?.[armorId] ?? 0;
  if (curLv >= 5) return state;

  const cost = armorEnhanceCost(curLv, armor.rarity);
  if (state.zenny < cost.zenny || (state.materials[cost.sphereId] ?? 0) < cost.sphereQty) {
    return state;
  }

  const nextLv = curLv + 1;
  const totalDef = armor.defense + armorDefenseBonus(armor.rarity, nextLv);
  return {
    ...state,
    zenny: state.zenny - cost.zenny,
    materials: {
      ...state.materials,
      [cost.sphereId]: (state.materials[cost.sphereId] ?? 0) - cost.sphereQty,
    },
    armorEnhanceLevels: { ...state.armorEnhanceLevels, [armorId]: nextLv },
    logs: appendLog(state, 'loot', `🛡 【${armor.name}】铠玉强化至 +${nextLv}（防御 ${totalDef}）！`),
  };
}

export function craftDecoration(state: GameState, decoId: string): GameState {
  const deco = DECORATIONS[decoId];
  if (!deco || state.hr < deco.unlockHr) return state;
  if (!canAfford(state, deco.craftCost)) return state;
  const paid = deductCost(state, deco.craftCost);
  return {
    ...state,
    ...paid,
    ownedDecorations: {
      ...state.ownedDecorations,
      [decoId]: (state.ownedDecorations?.[decoId] ?? 0) + 1,
    },
    logs: appendLog(state, 'loot', `💎 炼金制珠完成！获得【${deco.name}】×1`),
  };
}

export function socketDecoration(
  state: GameState,
  armorId: string,
  slotIndex: number,
  decoId: string | null
): GameState {
  const armor = ARMORS[armorId];
  const slotDefs = armor?.decoSlots ?? [];
  if (!armor || !state.ownedArmorIds.includes(armorId) || slotIndex < 0 || slotIndex >= slotDefs.length) {
    return state;
  }

  const currentSlots = slotDefs.map((_, idx) => state.armorDecorations?.[armorId]?.[idx] ?? null);
  const existing = currentSlots[slotIndex];
  if (existing === decoId) return state;

  if (decoId !== null) {
    const deco = DECORATIONS[decoId];
    if (!deco || deco.slotSize > slotDefs[slotIndex]) return state;
    if (availableDecorationCount(state, decoId) <= 0) return state;
  }

  const nextSlots = [...currentSlots];
  nextSlots[slotIndex] = decoId;
  const nextMap = { ...state.armorDecorations };
  if (nextSlots.some(Boolean)) nextMap[armorId] = nextSlots;
  else delete nextMap[armorId];

  const msg = decoId
    ? `💎 已将【${DECORATIONS[decoId].name}】镶嵌至【${armor.name}】第 ${slotIndex + 1} 孔`
    : `💎 已从【${armor.name}】第 ${slotIndex + 1} 孔卸下【${existing ? DECORATIONS[existing]?.name : '装饰品'}】`;

  const nextState: GameState = {
    ...state,
    armorDecorations: nextMap,
    logs: appendLog(state, 'system', msg),
  };
  const stats = computeHunterStats(nextState);
  nextState.hunterHp = Math.min(nextState.hunterHp, stats.maxHp);
  return nextState;
}

export function craftOrEquipArmor(state: GameState, armorId: string): GameState {
  const armor = ARMORS[armorId];
  if (!armor || state.hr < armor.unlockHr || state.equippedArmor[armor.slot] === armorId) return state;

  if (state.ownedArmorIds.includes(armorId)) {
    const nextState: GameState = {
      ...state,
      equippedArmor: { ...state.equippedArmor, [armor.slot]: armorId },
      logs: appendLog(state, 'system', `🛡 已穿戴【${armor.name}】`),
    };
    const stats = computeHunterStats(nextState);
    nextState.hunterHp = Math.min(nextState.hunterHp, stats.maxHp);
    return nextState;
  }

  if (!canAfford(state, armor.craftCost)) return state;
  const paid = deductCost(state, armor.craftCost);
  const nextState: GameState = {
    ...state,
    ...paid,
    ownedArmorIds: [...state.ownedArmorIds, armorId],
    equippedArmor: { ...state.equippedArmor, [armor.slot]: armorId },
    logs: appendLog(state, 'loot', `🔨 工坊锻造完成！已穿戴【${armor.name}】`),
  };
  const stats = computeHunterStats(nextState);
  nextState.hunterHp = Math.min(stats.maxHp, nextState.hunterHp + 15);
  return nextState;
}

export function unequipArmorSlot(state: GameState, slot: ArmorSlot): GameState {
  const next = { ...state, equippedArmor: { ...state.equippedArmor, [slot]: null } };
  return { ...next, hunterHp: Math.min(next.hunterHp, computeHunterStats(next).maxHp) };
}

export function selectSupportNpc(state: GameState, npcId: NpcId): GameState {
  const npc = SUPPORT_NPCS[npcId];
  if (!npc || state.hr < npc.unlockHr) return state;
  return {
    ...state,
    activeNpcId: npcId,
    logs: appendLog(state, 'npc', `🤝 固定荒野态支援猎人【${npc.name}（${npc.weaponLabel}）】已随行出击！`),
  };
}

export function craftPotionsFromHerbs(state: GameState): GameState {
  if ((state.materials.herb ?? 0) < POTION_HERB_COST) return state;
  const honeyBonus = (state.materials.honey ?? 0) >= 1 ? 1 : 0;
  const nextMat = {
    ...state.materials,
    herb: (state.materials.herb ?? 0) - POTION_HERB_COST,
    ...(honeyBonus ? { honey: (state.materials.honey ?? 0) - 1 } : {}),
  };
  const gain = POTION_CRAFT_QTY + honeyBonus;
  return {
    ...state,
    materials: nextMat,
    potions: state.potions + gain,
    logs: appendLog(state, 'system', `🧪 调合成功：获得 恢复药 ×${gain}`),
  };
}

export function buyPotionPack(state: GameState): GameState {
  if (state.zenny < POTION_PACK_COST) return state;
  return {
    ...state,
    zenny: state.zenny - POTION_PACK_COST,
    potions: state.potions + POTION_PACK_QTY,
    logs: appendLog(state, 'system', `🧪 公会补给站购入 恢复药×${POTION_PACK_QTY}（-${POTION_PACK_COST}z）`),
  };
}

export function potionDelay(c: NonNullable<GameState['combat']>) {
  c.potionCooldownMs = POTION.cooldown[c.difficulty];
  c.hunterNextAttackMs = Math.max(0, c.hunterNextAttackMs) + POTION.delay;
}

export function manualUsePotion(state: GameState): GameState {
  const stats = computeHunterStats(state);
  if (state.potions <= 0 || state.hunterHp >= stats.maxHp || state.combat?.potionCooldownMs || state.phase === 'resting') return state;
  const heal = Math.round(stats.maxHp * POTION.heal);
  const combat = state.combat && { ...state.combat, hunterRedHp: Math.max(0, state.combat.hunterRedHp - heal * .5) };
  if (combat) potionDelay(combat);
  return {
    ...state, combat,
    potions: state.potions - 1,
    hunterHp: Math.min(stats.maxHp, state.hunterHp + heal),
    logs: appendLog(state, 'system', `🧪 手动饮用恢复药，回复 ${heal} 点体力。`),
  };
}

export function sellMaterial(state: GameState, matId: string, qty: number): GameState {
  const mat = MATERIALS[matId];
  const owned = state.materials[matId] ?? 0;
  const sellQty = Math.min(owned, Math.max(0, qty));
  if (!mat || sellQty <= 0) return state;
  const earned = sellQty * mat.sellPrice;
  return {
    ...state,
    zenny: state.zenny + earned,
    materials: { ...state.materials, [matId]: owned - sellQty },
    logs: appendLog(state, 'loot', `💰 出售 ${mat.name}×${sellQty}，获得 ${earned}z。`),
  };
}

export { SOS_ALLY_DURATION_MS, SOS_COOLDOWN_MS };

export function pickSosHunterProfile(
  cloudPool: SosHunterProfile[],
  rng: () => number = Math.random
): SosHunterProfile {
  if (cloudPool.length > 0 && rng() < 0.6) {
    return cloudPool[Math.floor(rng() * cloudPool.length)];
  }
  return DEFAULT_SOS_HUNTERS[Math.floor(rng() * DEFAULT_SOS_HUNTERS.length)];
}

export function fireSosFlare(
  state: GameState,
  rng: () => number = Math.random,
  isAuto = false
): GameState {
  if (state.phase !== 'combat' || !state.combat) return state;
  if (state.combat.sosAlly) return state;
  if (state.sosFlares <= 0 || state.sosCooldownMs > 0) return state;

  const stats = computeHunterStats(state);
  const profile = pickSosHunterProfile(state.cloudSosPool ?? [], rng);
  const ally: ActiveSosAlly = {
    ...profile,
    remainingMs: SOS_ALLY_DURATION_MS,
    maxDurationMs: SOS_ALLY_DURATION_MS,
    nextAttackMs: 450,
  };

  // Arrival wide-range life powder heals hunter +25% HP!
  const healAmt = Math.round(stats.maxHp * 0.25);
  const nextHp = Math.min(stats.maxHp, state.hunterHp + healAmt);

  return {
    ...state,
    hunterHp: nextHp,
    sosFlares: state.sosFlares - 1,
    sosCooldownMs: SOS_COOLDOWN_MS,
    combat: {
      ...state.combat,
      sosAlly: ally,
    },
    logs: appendLog(
      state,
      'crit',
      `🎆 ${isAuto ? '[危急自动求救] ' : ''}发射救难信号烟火！${
        ally.isFromCloud ? '云端好友猛男' : '荒野传说猛男'
      }【${ally.name}】(HR${ally.hr}·${ally.archetypeTag}) 空降参战 ${SOS_ALLY_DURATION_MS / 1000}s 并撒出广域生命粉尘(+${healAmt}HP)！${ally.entryQuote}`
    ),
  };
}

export function exchangeSosFlare(state: GameState): GameState {
  if (state.sosFlares >= SOS_FLARE_LIMIT || state.guildPoints < SOS_FLARE_POINT_COST) return state;
  return {
    ...state,
    guildPoints: state.guildPoints - SOS_FLARE_POINT_COST,
    sosFlares: Math.min(SOS_FLARE_LIMIT, state.sosFlares + 1),
    logs: appendLog(state, 'system', `🎆 消耗 ${SOS_FLARE_POINT_COST} 调查点数兑换了 1 发【救难信号烟火】！`),
  };
}
