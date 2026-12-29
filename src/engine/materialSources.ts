import { MATERIALS } from '../data/materials';
import { MONSTERS } from '../data/monsters';
import { ZONES } from '../data/zones';
import { DIFFICULTY_META, isDifficultyUnlocked } from './stats';
import type { GameState, HuntDifficulty, ZoneId } from '../types/game';

export type MaterialSourceOption =
  | {
      id: string;
      kind: 'gather';
      zoneId: ZoneId;
      title: string;
      subtitle: string;
      difficulty: HuntDifficulty;
      unlocked: boolean;
      lockReason?: string;
      badge: string;
      priority: number;
    }
  | {
      id: string;
      kind: 'hunt';
      monsterId: string;
      title: string;
      subtitle: string;
      difficulty: HuntDifficulty;
      unlocked: boolean;
      lockReason?: string;
      badge: string;
      priority: number;
    }
  | {
      id: string;
      kind: 'night_parade';
      title: string;
      subtitle: string;
      unlocked: boolean;
      badge: string;
      priority: number;
    };

const NIGHT_PARADE_DROP_MATERIALS = new Set([
  'armor_sphere',
  'armor_sphere_plus',
  'heavy_armor_sphere',
  'orichalcite',
  'artian_part_r8',
  'rey_dau_plate',
  'uth_duna_gem',
  'nu_udra_gem',
  'jin_dahaad_gem',
  'arkveld_gem',
  'zoh_shia_gem',
  'gore_feelers',
]);

function difficultyLockHint(diff: HuntDifficulty): string {
  if (diff === 'high') return '需击败下位白炽龙解锁上位';
  if (diff === 'tempered') return '需击败上位锁刃龙/白炽龙解锁历战';
  return '';
}

/**
 * Resolves all actionable acquisition paths (Gather Zones, Target Monster Hunts, Night Parade)
 * for any material ID in the game so clicking a missing material lets the hunter jump straight to farming it!
 */
export function resolveMaterialSources(
  state: GameState,
  materialId: string
): MaterialSourceOption[] {
  const mat = MATERIALS[materialId];
  const options: MaterialSourceOption[] = [];

  // 1. Gathering Zones
  for (const zone of Object.values(ZONES)) {
    const entries = zone.gatherPool.filter((e) => e.materialId === materialId);
    if (entries.length === 0) continue;
    const best = [...entries].sort((a, b) => b.weight - a.weight)[0];
    const targetDiff: HuntDifficulty = best.lowRankOnly
      ? 'low'
      : best.highRankOnly
        ? state.difficulty === 'tempered'
          ? 'tempered'
          : 'high'
        : state.difficulty;
    const diffUnlocked = isDifficultyUnlocked(state, targetDiff);
    const hrOk = state.hr >= zone.unlockHr;
    const unlocked = hrOk && diffUnlocked;
    const lockReason = !hrOk
      ? `需 HR ${zone.unlockHr} 解锁`
      : !diffUnlocked
        ? difficultyLockHint(targetDiff)
        : undefined;
    const diffLabel = DIFFICULTY_META[targetDiff].shortLabel;
    const switchHint = targetDiff !== state.difficulty ? `（自动切至${diffLabel}）` : '';

    options.push({
      id: `gather_${zone.id}_${targetDiff}`,
      kind: 'gather',
      zoneId: zone.id,
      title: `前往【${zone.name}】挂机采集`,
      subtitle: `${diffLabel}采集 · 每次 ${best.minQty}~${best.maxQty} 个${best.plentyBonus ? ' · 丰饶期加量' : ''}${switchHint}`,
      difficulty: targetDiff,
      unlocked,
      lockReason,
      badge: `${diffLabel}采集`,
      priority: 100 + best.weight,
    });
  }

  // 2. Monster Drops
  for (const monster of Object.values(MONSTERS)) {
    const matching = monster.drops.filter((d) => d.materialId === materialId);
    if (matching.length === 0) continue;
    const primary = [...matching].sort((a, b) => b.chance - a.chance)[0];
    const targetDiff: HuntDifficulty = primary.lowRankOnly
      ? 'low'
      : primary.highRankOnly
        ? state.difficulty === 'tempered'
          ? 'tempered'
          : 'high'
        : state.difficulty;
    const diffUnlocked = isDifficultyUnlocked(state, targetDiff);
    const hrOk = state.hr >= monster.unlockHr;
    const unlocked = hrOk && diffUnlocked;
    const lockReason = !hrOk
      ? `需 HR ${monster.unlockHr} 解锁`
      : !diffUnlocked
        ? difficultyLockHint(targetDiff)
        : undefined;
    const diffLabel = DIFFICULTY_META[targetDiff].shortLabel;
    const switchHint = targetDiff !== state.difficulty ? ` · 自动切${diffLabel}` : '';
    const extraTags: string[] = [];
    if (matching.every((d) => d.partBreakOnly)) extraTags.push('破位掉落');
    else if (matching.some((d) => d.partBreakOnly)) extraTags.push('破位追加');
    if (matching.every((d) => d.tailSeverOnly)) extraTags.push('断尾掉落');
    else if (matching.some((d) => d.tailSeverOnly)) extraTags.push('断尾追加');
    const chancePct = Math.round(primary.chance * 100);

    options.push({
      id: `hunt_${monster.id}_${targetDiff}`,
      kind: 'hunt',
      monsterId: monster.id,
      title: `指定讨伐【${monster.name}】`,
      subtitle: `${ZONES[monster.zoneId].name} · ${diffLabel}掉率 ${chancePct}%${
        extraTags.length > 0 ? ` · ${extraTags.join('/')}` : ''
      }${switchHint}`,
      difficulty: targetDiff,
      unlocked,
      lockReason,
      badge: `${diffLabel}讨伐`,
      priority: 60 + chancePct - monster.rank * 2,
    });
  }

  // 3. Endgame / Special Victory Drops (Armor Spheres, Tempered Badge, R8 Artian Parts, Orichalcite)
  if (materialId === 'tempered_badge' || materialId === 'heavy_armor_sphere' || materialId === 'artian_part_r8') {
    const isArtian = materialId === 'artian_part_r8';
    const targetDiff: HuntDifficulty = isArtian && !isDifficultyUnlocked(state, 'tempered') ? 'high' : 'tempered';
    const diffUnlocked = isDifficultyUnlocked(state, targetDiff);
    const diffLabel = DIFFICULTY_META[targetDiff].shortLabel;
    const apexCandidates = ['rey_dau', 'uth_duna', 'nu_udra', 'arkveld'].filter(
      (id) => MONSTERS[id] && state.hr >= MONSTERS[id].unlockHr
    );
    const pickId = apexCandidates[0] ?? 'rey_dau';
    const pickMonster = MONSTERS[pickId];
    if (pickMonster) {
      options.push({
        id: `special_hunt_${pickId}_${targetDiff}`,
        kind: 'hunt',
        monsterId: pickMonster.id,
        title: `讨伐${diffLabel}霸主【${pickMonster.name}】`,
        subtitle:
          materialId === 'tempered_badge'
            ? '历战讨伐必掉历战狩猎之证（霸主×2）'
            : materialId === 'heavy_armor_sphere'
              ? '历战讨伐必掉重铠玉（霸主×2）'
              : `${diffLabel}霸主/终局龙高概率掉落 R8 机械零件`,
        difficulty: targetDiff,
        unlocked: state.hr >= pickMonster.unlockHr && diffUnlocked,
        lockReason:
          state.hr < pickMonster.unlockHr
            ? `需 HR ${pickMonster.unlockHr} 解锁`
            : !diffUnlocked
              ? difficultyLockHint(targetDiff)
              : undefined,
        badge: `${diffLabel}必掉`,
        priority: 85,
      });
    }
  }

  // 4. Night Parade Roguelike fast-farm shortcut for high-value materials
  if (NIGHT_PARADE_DROP_MATERIALS.has(materialId)) {
    options.push({
      id: `night_parade_${materialId}`,
      kind: 'night_parade',
      title: '挑战「🌙 百兽夜行」速刷',
      subtitle: '90秒割草肉鸽 · 击破精英/BOSS大把发放宝玉、铠玉、七彩矿与R8零件！',
      unlocked: true,
      badge: '肉鸽速刷',
      priority: 72,
    });
  }

  // 5. Fallback via material metadata if somehow no direct pool/drop entry matched
  if (options.length === 0 && mat) {
    if (mat.zoneId && ZONES[mat.zoneId]) {
      const z = ZONES[mat.zoneId];
      const d: HuntDifficulty = mat.highRankOnly ? 'high' : 'low';
      options.push({
        id: `fallback_gather_${z.id}`,
        kind: 'gather',
        zoneId: z.id,
        title: `前往【${z.name}】挂机采集`,
        subtitle: `${DIFFICULTY_META[d].shortLabel}区域探索产出`,
        difficulty: d,
        unlocked: state.hr >= z.unlockHr && isDifficultyUnlocked(state, d),
        lockReason:
          state.hr < z.unlockHr
            ? `需 HR ${z.unlockHr} 解锁`
            : !isDifficultyUnlocked(state, d)
              ? difficultyLockHint(d)
              : undefined,
        badge: '区域采集',
        priority: 50,
      });
    } else if (mat.monsterId && MONSTERS[mat.monsterId]) {
      const m = MONSTERS[mat.monsterId];
      const d: HuntDifficulty = mat.highRankOnly ? 'high' : 'low';
      options.push({
        id: `fallback_hunt_${m.id}`,
        kind: 'hunt',
        monsterId: m.id,
        title: `指定讨伐【${m.name}】`,
        subtitle: `${ZONES[m.zoneId].name} · ${DIFFICULTY_META[d].shortLabel}产出`,
        difficulty: d,
        unlocked: state.hr >= m.unlockHr && isDifficultyUnlocked(state, d),
        lockReason:
          state.hr < m.unlockHr
            ? `需 HR ${m.unlockHr} 解锁`
            : !isDifficultyUnlocked(state, d)
              ? difficultyLockHint(d)
              : undefined,
        badge: '讨伐产出',
        priority: 50,
      });
    }
  }

  // Sort: unlocked first, then priority descending (max 6 clean options)
  return options
    .sort((a, b) => Number(b.unlocked) - Number(a.unlocked) || b.priority - a.priority)
    .slice(0, 6);
}
