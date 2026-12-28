import type { ArmorDefinition, SkillId } from '../types/game';
import { HR_MONSTER_MAT_MAP } from './materials';
import { SERIES } from './weaponSeries';

const recipes: [string, string, SkillId, number][] = [
  ['vitality', '体力', 'health_boost', 1], ['fire', '属攻', 'element_boost', 1],
  ['might', '抖擞', 'maximum_might', 1], ['power', '攻击', 'attack_boost', 2],
  ['eye', '达人', 'critical_eye', 2], ['focus', '集中', 'focus', 2],
  ['burst', '连击', 'burst', 2], ['blessing', '加护', 'divine_blessing', 2],
  ['destroy', '破坏', 'partbreaker', 2], ['rage', '怨恨', 'resentment', 3],
  ['element', '属会', 'crit_element', 2], ['cleanse', '无我', 'antivirus', 3],
  ['guard', '铁壁', 'defense_boost', 4], ['wound', '锁刃', 'flayer', 3],
  ['fury', '挑战', 'agitator', 3],
];
const RAW_CHARMS: ArmorDefinition[] = [
  {
    id: 'charm_botanist',
    rank: 'low',
    name: '植生采集护石 II',
    slot: 'charm',
    setName: '护石',
    setKey: 'charm',
    rarity: 2,
    defense: 4,
    elementRes: {},
    skills: { botanist: 2 },
    craftCost: { zenny: 380, materials: { herb: 6, earth_crystal: 3 } },
    unlockHr: 1,
    description: '区域挂机采集专精护石，大幅增加矿石与稀有特产产出。',
  },
  {
    id: 'charm_adapt',
    rank: 'low',
    name: '环境加护护石 II',
    slot: 'charm',
    setName: '护石',
    setKey: 'charm',
    rarity: 3,
    defense: 10,
    elementRes: { fire: 3, ice: 3 },
    skills: { adaptability: 2, divine_blessing: 1 },
    craftCost: { zenny: 1200, materials: { fulgurite_shard: 3, scarlet_amber: 2, machalite_ore: 4 } },
    unlockHr: 3,
    description: '一键免疫涌油谷奔火与冰雾断崖暴风雪掉血，挂机省心神器。',
  },
  {
    id: 'charm_counter',
    rank: 'high',
    name: '逆袭怨恨护石（碰瓷核）',
    slot: 'charm',
    setName: '护石',
    setKey: 'charm',
    rarity: 5,
    defense: 12,
    elementRes: {},
    skills: { counterstrike: 2, resentment: 2 },
    craftCost: { zenny: 2800, materials: { nu_udra_tentacle_hr: 3, doshaguma_fang: 3, fucium_ore: 2 } },
    unlockHr: 5,
    description: '上位碰瓷反击流核心护石！受击留红血即享双高额攻击暴涨！',
  },
  {
    id: 'charm_crit',
    rank: 'high',
    name: '痛击超心护石（满暴核）',
    slot: 'charm',
    setName: '护石',
    setKey: 'charm',
    rarity: 5,
    defense: 12,
    elementRes: {},
    skills: { weakness_exploit: 2, critical_boost: 2 },
    craftCost: { zenny: 3400, materials: { gore_scale_hr: 3, rey_dau_scale_hr: 3, ancient_wyvern_coin: 2 } },
    unlockHr: 6,
    description: '上位满会心超心流毕业护石，把暴击率与暴击倍率直接拉满！',
  },
  {
    id: 'charm_breaker',
    rank: 'high',
    name: '破王连击护石（历战核）',
    slot: 'charm',
    setName: '护石',
    setKey: 'charm',
    rarity: 6,
    defense: 16,
    elementRes: { dragon: 3 },
    skills: { partbreaker: 2, burst: 2, agitator: 1 },
    craftCost: { zenny: 4200, materials: { tempered_badge: 2, ajarakan_carapace_hr: 3, novacrystal: 2 } },
    unlockHr: 7,
    description: '历战狩猎之证炼金成品，断尾、破位与持续爆发全面强化。',
  },
  ...recipes.map(([key, label, skill, level], i): ArmorDefinition => {
    const s = SERIES[Math.min(i + 1, SERIES.length - 1)];
    const isHigh = s.unlockHr >= 4;
    const mainMat = isHigh ? (HR_MONSTER_MAT_MAP[s.main] ?? s.main) : s.main;
    return {
      id: 'charm_' + key, rank: isHigh ? 'high' : 'low', slot: 'charm', name: label + '护石', setName: '护石', setKey: 'charm',
      rarity: s.rarity, defense: s.rarity * 2, elementRes: {}, skills: { [skill]: level },
      craftCost: { zenny: Math.round(s.price * 1.1), materials: { [mainMat]: 3, [s.secondary]: 1 } },
      unlockHr: s.unlockHr, description: `${isHigh ? '上位' : '下位'} · ${s.label}素材制成的${label}护石。`,
    };
  }),
];

export const CHARMS: ArmorDefinition[] = [...RAW_CHARMS].sort(
  (a, b) => a.unlockHr - b.unlockHr || a.rarity - b.rarity || a.defense - b.defense
);
