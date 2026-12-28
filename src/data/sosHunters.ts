import { currentLoadout } from '../engine/hunterAppearance';
import type { GameState, SosHunterProfile } from '../types/game';
import { WEAPONS } from './equipment';
import { computeHunterStats, getDominantHunterVisualSet } from '../engine/stats';

/**
 * Built-in Legendary Wilds SOS Chads (默认救难猛男库 — 断网/无真人接单时秒空降帮砍!)
 */
export const DEFAULT_SOS_HUNTERS: SosHunterProfile[] = [
  {
    id: 'chad_arkveld_gs',
    name: 'MR999·真蓄劈山佬',
    title: '白之孤影斩首官',
    hr: 999,
    setKey: 'arkveld',
    weaponName: '冻峰绝寒巨剑 +5',
    weaponType: 'greatsword',
    damageType: 'slash',
    archetypeTag: '碰瓷相杀真蓄流',
    entryQuote: '「救难烟火看到了！别慌，这刀满暴真蓄帮你劈开它！」',
    leaveQuote: '「漂亮，收工！下只历战随时放烟火摇我！」',
    attackIntervalMs: 1650,
    powerMult: 1.55,
  },
  {
    id: 'chad_gore_ls',
    name: '无伤居合·太刀猛男',
    title: '黑蚀红刃剑圣',
    hr: 688,
    setKey: 'gore',
    weaponName: '黑蚀黯影太刀 +5',
    weaponType: 'longsword',
    damageType: 'slash',
    archetypeTag: '黑蚀无我满暴流',
    entryQuote: '「叮！红刃居合就位，满屏超会心红字交给我了！」',
    leaveQuote: '「收刀入鞘，帅就完事了，告辞！」',
    attackIntervalMs: 1050,
    powerMult: 1.12,
  },
  {
    id: 'chad_arkveld_ig',
    name: '苍空三灯·虫棍巨佬',
    title: '制空螺旋大师',
    hr: 520,
    setKey: 'arkveld',
    weaponName: '锁刃苍空操虫棍 +5',
    weaponType: 'insect_glaive',
    damageType: 'slash',
    archetypeTag: '三灯飞天螺旋流',
    entryQuote: '「三灯已满！空中切尾巴破背看我飞天螺旋斩！」',
    leaveQuote: '「空战打卡下班，记得剥取断尾素材！」',
    attackIntervalMs: 1080,
    powerMult: 1.15,
  },
  {
    id: 'chad_nu_db',
    name: '黑炎蓝鬼·双剑战神',
    title: '涌油谷切片机',
    hr: 455,
    setKey: 'nu_udra',
    weaponName: '黑炎狱焰双刃 +5',
    weaponType: 'dual_blades',
    damageType: 'slash',
    archetypeTag: '蓝鬼人属性会心流',
    entryQuote: '「蓝鬼人身法全开，十秒内把这只龙削成生鱼片！」',
    leaveQuote: '「鬼人槽烧干了，回营地喝强走药去！」',
    attackIntervalMs: 740,
    powerMult: 0.86,
  },
  {
    id: 'chad_rey_hbg',
    name: '重炮加特林·龙热佬',
    title: '沙原雷炮炮台',
    hr: 612,
    setKey: 'rey_dau',
    weaponName: '波衣激流重弩 +5',
    weaponType: 'heavy_bowgun',
    damageType: 'ammo',
    archetypeTag: '抖擞龙热炮台流',
    entryQuote: '「龙热机关龙弹装填完毕，远程火力覆盖开始！」',
    leaveQuote: '「弹药打光，火力支援撤离！」',
    attackIntervalMs: 860,
    powerMult: 0.98,
  },
  {
    id: 'chad_uth_hammer',
    name: '敲头专业户·重锤猛男',
    title: '气绝控场之王',
    hr: 777,
    setKey: 'uth_duna',
    weaponName: '锁刃破界战锤 +5',
    weaponType: 'hammer',
    damageType: 'blunt',
    archetypeTag: '双锤气绝浑身流',
    entryQuote: '「怪物的头交给我砸，三秒后它就得躺地上起不来！」',
    leaveQuote: '「砸晕收工，打完记得回营地猫饭！」',
    attackIntervalMs: 1450,
    powerMult: 1.42,
  },
];

/**
 * Generates the current player's shareable SOS Hunter Card JSON
 * so friends / community can put it into app/sos_hunters.json for async multiplayer!
 */
export function buildMySosCard(state: GameState): SosHunterProfile {
  const stats = computeHunterStats(state);
  const weapon = WEAPONS[state.equippedWeaponId] ?? WEAPONS.hope_longsword;
  const enh = state.weaponEnhanceLevels[weapon.id] ?? 0;
  return {
    id: `player_${state.hunterName}_${state.hr}`,
    name: state.hunterName,
    title: `HR${state.hr} 封禁之地猎人`,
    hr: state.hr,
    loadout: currentLoadout(state),
    setKey: getDominantHunterVisualSet(state.equippedArmor),
    weaponName: `${weapon.name}${enh > 0 ? ` +${enh}` : ''}`,
    weaponType: weapon.type,
    damageType: weapon.damageType,
    archetypeTag: stats.archetype.name,
    entryQuote: `「${state.hunterName} 响应救难信号空降！带好武器一起砍！」`,
    leaveQuote: `「${state.hunterName} 支援完成，祝出逆鳞宝玉！」`,
    attackIntervalMs: Math.max(720, Math.min(1700, stats.attackIntervalMs)),
    powerMult: Math.max(0.9, Math.min(1.85, stats.estimatedDps / 55)),
    isFromCloud: true,
  };
}

export async function fetchCloudSosPool(sourceRepo: string): Promise<{
  success: boolean;
  hunters: SosHunterProfile[];
  message: string;
}> {
  const clean = (sourceRepo || 'sonic700/mh-app').trim();
  const urls = clean.startsWith('http')
    ? [clean.endsWith('.json') ? clean : `${clean.replace(/\/+$/, '')}/app/sos_hunters.json`]
    : [
        `https://raw.githubusercontent.com/${clean}/main/app/sos_hunters.json`,
        `https://cdn.jsdelivr.net/gh/${clean}@main/app/sos_hunters.json`,
      ];

  for (const url of urls) {
    try {
      const resp = await fetch(url, { cache: 'no-store' });
      if (!resp.ok) continue;
      const data = (await resp.json()) as unknown;
      if (Array.isArray(data) && data.length > 0) {
        const valid = (data as SosHunterProfile[])
          .filter((x) => x && typeof x.name === 'string' && typeof x.weaponType === 'string')
          .map((x) => ({ ...x, isFromCloud: true }));
        if (valid.length > 0) {
          return {
            success: true,
            hunters: valid,
            message: `已同步 ${valid.length} 位云端好友猛男名片！`,
          };
        }
      }
    } catch {
      // try next mirror
    }
  }
  return {
    success: false,
    hunters: [],
    message: '暂未检测到远端 app/sos_hunters.json，将继续默认使用内置 6 位传说猛男库。',
  };
}
