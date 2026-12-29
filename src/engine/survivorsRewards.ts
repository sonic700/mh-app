import { DECORATIONS, DECORATION_POOL_BY_TIER } from '../data/decorations';
import { MATERIALS } from '../data/materials';
import type { GameState } from '../types/game';
import { isHighRankUnlocked, isTemperedUnlocked } from './stats';

export interface SurvivorsRunSummary {
  survivedSec: number;
  kills: number;
  elitesKilled: number;
  bossKilled: boolean;
  victory: boolean;
  maxLevel: number;
}

export interface SurvivorsRewardBundle {
  grade: 'S' | 'A' | 'B' | 'C';
  zenny: number;
  guildPoints: number;
  materials: Record<string, number>;
  decorations: string[];
  displayItems: Array<{ label: string; highlight: boolean }>;
}

const APEX_GEMS_LOW = ['rey_dau_plate', 'uth_duna_gem', 'nu_udra_gem', 'jin_dahaad_gem'];
const APEX_GEMS_HIGH = [
  'rey_dau_plate',
  'uth_duna_gem',
  'nu_udra_gem',
  'jin_dahaad_gem',
  'gore_nyctgem',
  'arkveld_gem',
  'zoh_shia_gem',
];

function pick<T>(arr: T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

function addMat(bag: Record<string, number>, id: string, qty: number) {
  if (qty <= 0) return;
  bag[id] = (bag[id] ?? 0) + qty;
}

export function computeSurvivorsReward(
  state: GameState,
  summary: SurvivorsRunSummary,
  rng: () => number = Math.random
): SurvivorsRewardBundle {
  const hrUnlocked = isHighRankUnlocked(state);
  const tempUnlocked = isTemperedUnlocked(state);
  const sec = Math.max(0, Math.min(120, Math.floor(summary.survivedSec)));
  const kills = Math.max(0, Math.floor(summary.kills));
  const elites = Math.max(0, Math.floor(summary.elitesKilled));

  const grade: SurvivorsRewardBundle['grade'] =
    summary.victory || summary.bossKilled
      ? 'S'
      : sec >= 60 || elites >= 2
        ? 'A'
        : sec >= 30 || kills >= 35
          ? 'B'
          : 'C';

  const tierScale = tempUnlocked ? 2.4 : hrUnlocked ? 1.65 : 1;
  const zenny = Math.round((320 + sec * 18 + kills * 7 + elites * 350 + (summary.bossKilled ? 1200 : 0)) * tierScale);
  const guildPoints = Math.round((25 + Math.floor(sec * 1.1) + elites * 35 + (summary.bossKilled ? 90 : 0)) * (hrUnlocked ? 1.3 : 1));

  const materials: Record<string, number> = {};
  const decorations: string[] = [];
  const displayItems: Array<{ label: string; highlight: boolean }> = [];

  // 1. Guaranteed Armor Spheres (scales with rank & performance!)
  const sphereId = tempUnlocked
    ? 'heavy_armor_sphere'
    : hrUnlocked
      ? 'armor_sphere_plus'
      : 'armor_sphere';
  const sphereQty = Math.max(1, Math.floor(sec / 20) + elites + (summary.bossKilled ? 2 : 0));
  addMat(materials, sphereId, sphereQty);
  displayItems.push({ label: `${MATERIALS[sphereId].name} ×${sphereQty}`, highlight: tempUnlocked });

  // 2. High-Value Ores / Rare Regional Materials
  if (sec >= 15 || kills >= 15) {
    if (hrUnlocked) {
      const oriQty = Math.max(2, Math.floor(sec / 18) + elites + (summary.bossKilled ? 3 : 0));
      addMat(materials, 'orichalcite', oriQty);
      displayItems.push({ label: `🌈 七彩矿石 ×${oriQty}`, highlight: true });

      const hrOreId = tempUnlocked
        ? pick(['novacrystal', 'monster_hardbone', 'hunter_symbol_s'], rng)
        : pick(['carbalite_ore', 'fucium_ore', 'monster_keenbone', 'hunter_symbol_s'], rng);
      const hrOreQty = Math.max(2, 2 + elites + (summary.victory ? 2 : 0));
      addMat(materials, hrOreId, hrOreQty);
      displayItems.push({ label: `${MATERIALS[hrOreId].name} ×${hrOreQty}`, highlight: false });
    } else {
      const rareLowId = pick(
        ['fulgurite_shard', 'scarlet_amber', 'oil_sludge_core', 'frost_crystal', 'ancient_wyvern_coin'],
        rng
      );
      const rareLowQty = Math.max(2, 1 + Math.floor(sec / 25) + elites);
      addMat(materials, rareLowId, rareLowQty);
      displayItems.push({ label: `✨ ${MATERIALS[rareLowId].name} ×${rareLowQty}`, highlight: true });
    }
  }

  // 3. Elite / 60s+ / Boss Clear JACKPOTS: Apex Gems + R8 Artian Parts!
  if (elites >= 1 || sec >= 45 || summary.victory) {
    const gemPool = hrUnlocked ? APEX_GEMS_HIGH : APEX_GEMS_LOW;
    const gemCount = summary.bossKilled ? 2 : 1;
    for (let i = 0; i < gemCount; i++) {
      const gemId = pick(gemPool, rng);
      addMat(materials, gemId, 1);
      displayItems.push({
        label: `👑 ${MATERIALS[gemId]?.name ?? gemId} ×1`,
        highlight: true,
      });
    }
  }

  if (hrUnlocked && (elites >= 1 || sec >= 50 || summary.victory)) {
    const partQty = summary.bossKilled ? (tempUnlocked ? 3 : 2) : 1;
    addMat(materials, 'artian_part_r8', partQty);
    displayItems.push({
      label: `⚙ 古代机械零件(R8) ×${partQty}`,
      highlight: true,
    });
  }

  // 4. Guaranteed Appraisal Decorations (30s+ -> 1 jewel; S-Rank Boss clear -> 2 jewels!)
  const decoCount = summary.bossKilled || summary.victory ? 2 : sec >= 30 || elites >= 1 ? 1 : 0;
  for (let d = 0; d < decoCount; d++) {
    const tier: 1 | 2 | 3 = tempUnlocked
      ? d === 0 || rng() < 0.65
        ? 3
        : 2
      : hrUnlocked
        ? d === 0 || rng() < 0.65
          ? 2
          : 1
        : 1;
    const decoId = pick(DECORATION_POOL_BY_TIER[tier], rng);
    if (decoId && DECORATIONS[decoId]) {
      decorations.push(decoId);
      displayItems.push({
        label: `💎 ${DECORATIONS[decoId].name}`,
        highlight: tier >= 2,
      });
    }
  }

  return {
    grade,
    zenny,
    guildPoints,
    materials,
    decorations,
    displayItems,
  };
}
