import type { SkillId } from '../types/game';

export type DecoSlotSize = 1 | 2 | 3;

export interface DecorationDefinition {
  id: string;
  name: string;
  slotSize: DecoSlotSize;
  skillId: SkillId;
  skillLevel: number;
  rarity: 1 | 2 | 3 | 4 | 5 | 6;
  unlockHr: number;
  craftCost: {
    zenny: number;
    materials: Record<string, number>;
  };
  color: string;
  description: string;
}

/**
 * Authentic Monster Hunter Wilds Decoration Jewels (1/2/3-slot jewels)
 * covering all 20 core skills. A slot of size S accepts any jewel with slotSize <= S.
 */
export const DECORATIONS: Record<string, DecorationDefinition> = {
  // ===== 1 级装饰品（生存 / 辅助 / 抗狂龙）=====
  deco_health: {
    id: 'deco_health',
    name: '体力珠【1】',
    slotSize: 1,
    skillId: 'health_boost',
    skillLevel: 1,
    rarity: 2,
    unlockHr: 1,
    craftCost: { zenny: 260, materials: { herb: 3, earth_crystal: 2 } },
    color: '#58c97a',
    description: '镶嵌于 1 级以上孔位，提升最大体力上限。',
  },
  deco_defense: {
    id: 'deco_defense',
    name: '防御珠【1】',
    slotSize: 1,
    skillId: 'defense_boost',
    skillLevel: 1,
    rarity: 2,
    unlockHr: 1,
    craftCost: { zenny: 260, materials: { earth_crystal: 3 } },
    color: '#93c5fd',
    description: '镶嵌于 1 级以上孔位，提高基础防御与全属性耐性。',
  },
  deco_blessing: {
    id: 'deco_blessing',
    name: '加护珠【1】',
    slotSize: 1,
    skillId: 'divine_blessing',
    skillLevel: 1,
    rarity: 3,
    unlockHr: 2,
    craftCost: { zenny: 420, materials: { machalite_ore: 2, honey: 2 } },
    color: '#fde047',
    description: '镶嵌于 1 级以上孔位，受击概率触发精灵加护减伤。',
  },
  deco_botanist: {
    id: 'deco_botanist',
    name: '植学珠【1】',
    slotSize: 1,
    skillId: 'botanist',
    skillLevel: 1,
    rarity: 2,
    unlockHr: 1,
    craftCost: { zenny: 240, materials: { herb: 4 } },
    color: '#4ade80',
    description: '镶嵌于 1 级以上孔位，提高原野挂机采集收益。',
  },
  deco_adapt: {
    id: 'deco_adapt',
    name: '适应珠【1】',
    slotSize: 1,
    skillId: 'adaptability',
    skillLevel: 1,
    rarity: 3,
    unlockHr: 4,
    craftCost: { zenny: 520, materials: { dragonite_ore: 2 } },
    color: '#38bdf8',
    description: '镶嵌于 1 级以上孔位，抵御涌油谷酷热与冰崖严寒掉血。',
  },
  deco_antivirus: {
    id: 'deco_antivirus',
    name: '抗狂珠【1】',
    slotSize: 1,
    skillId: 'antivirus',
    skillLevel: 1,
    rarity: 4,
    unlockHr: 5,
    craftCost: { zenny: 680, materials: { dragonite_ore: 2, frost_crystal: 1 } },
    color: '#c084fc',
    description: '黑蚀狂龙流核心 1 级珠，加速克服狂龙症并追加会心率。',
  },

  // ===== 2 级装饰品（核心输出 / 碰瓷 / 破位）=====
  deco_crit_eye: {
    id: 'deco_crit_eye',
    name: '达人珠【2】',
    slotSize: 2,
    skillId: 'critical_eye',
    skillLevel: 1,
    rarity: 3,
    unlockHr: 2,
    craftCost: { zenny: 680, materials: { machalite_ore: 3, monster_bone_s: 2 } },
    color: '#f59e0b',
    description: '镶嵌于 2 级以上孔位，常驻提升会心率 +4%。',
  },
  deco_attack: {
    id: 'deco_attack',
    name: '攻击珠【2】',
    slotSize: 2,
    skillId: 'attack_boost',
    skillLevel: 1,
    rarity: 4,
    unlockHr: 3,
    craftCost: { zenny: 820, materials: { machalite_ore: 3, fulgurite_shard: 2 } },
    color: '#ef4444',
    description: '经典稀有攻击珠！镶嵌于 2 级以上孔位直接提升真实面板。',
  },
  deco_might: {
    id: 'deco_might',
    name: '浑身珠【2】',
    slotSize: 2,
    skillId: 'maximum_might',
    skillLevel: 1,
    rarity: 4,
    unlockHr: 3,
    craftCost: { zenny: 780, materials: { machalite_ore: 3, scarlet_amber: 1 } },
    color: '#fbbf24',
    description: '满会心流神器！耐力充沛时每级 +10% 会心率。',
  },
  deco_counter: {
    id: 'deco_counter',
    name: '逆袭珠【2】',
    slotSize: 2,
    skillId: 'counterstrike',
    skillLevel: 1,
    rarity: 4,
    unlockHr: 4,
    craftCost: { zenny: 860, materials: { dragonite_ore: 2, oil_sludge_core: 1 } },
    color: '#fb923c',
    description: '碰瓷反击流核心珠，受击后 35 秒内基础攻击暴涨。',
  },
  deco_resentment: {
    id: 'deco_resentment',
    name: '逆上珠【2】',
    slotSize: 2,
    skillId: 'resentment',
    skillLevel: 1,
    rarity: 4,
    unlockHr: 4,
    craftCost: { zenny: 860, materials: { dragonite_ore: 2, oil_sludge_core: 1 } },
    color: '#f43f5e',
    description: '红血怨恨流核心珠，体力存在红色可恢复部分时大幅加攻。',
  },
  deco_partbreaker: {
    id: 'deco_partbreaker',
    name: '重击珠【2】',
    slotSize: 2,
    skillId: 'partbreaker',
    skillLevel: 1,
    rarity: 3,
    unlockHr: 2,
    craftCost: { zenny: 650, materials: { machalite_ore: 2, fulgurite_shard: 1 } },
    color: '#eab308',
    description: '大幅提升破头/破位/断尾积蓄与集中弱点攻击伤害。',
  },
  deco_focus: {
    id: 'deco_focus',
    name: '短缩珠【2】',
    slotSize: 2,
    skillId: 'focus',
    skillLevel: 1,
    rarity: 3,
    unlockHr: 3,
    craftCost: { zenny: 720, materials: { machalite_ore: 3, scarlet_amber: 1 } },
    color: '#60a5fa',
    description: '加快伤口积蓄与武器出招攻速。',
  },
  deco_element: {
    id: 'deco_element',
    name: '属强珠【2】',
    slotSize: 2,
    skillId: 'element_boost',
    skillLevel: 1,
    rarity: 3,
    unlockHr: 3,
    craftCost: { zenny: 740, materials: { machalite_ore: 2, fulgurite_shard: 2 } },
    color: '#2dd4bf',
    description: '按百分比与固定值全面强化武器属性攻击力。',
  },

  // ===== 3 级装饰品（终局毕业核心珠）=====
  deco_wex: {
    id: 'deco_wex',
    name: '痛击珠【3】',
    slotSize: 3,
    skillId: 'weakness_exploit',
    skillLevel: 1,
    rarity: 5,
    unlockHr: 5,
    craftCost: { zenny: 1650, materials: { dragonite_ore: 3, ancient_wyvern_coin: 1 } },
    color: '#f97316',
    description: '命中肉质≥45弱点与伤口时大幅暴涨会心率的毕业 3 级珠！',
  },
  deco_crit_boost: {
    id: 'deco_crit_boost',
    name: '超心珠【3】',
    slotSize: 3,
    skillId: 'critical_boost',
    skillLevel: 1,
    rarity: 6,
    unlockHr: 6,
    craftCost: { zenny: 1950, materials: { frost_crystal: 3, ancient_wyvern_coin: 1 } },
    color: '#e879f9',
    description: '提升会心伤害倍率（最高 1.40×）的终局顶级 3 级珠！',
  },
  deco_agitator: {
    id: 'deco_agitator',
    name: '挑战珠【3】',
    slotSize: 3,
    skillId: 'agitator',
    skillLevel: 1,
    rarity: 5,
    unlockHr: 5,
    craftCost: { zenny: 1600, materials: { dragonite_ore: 3, oil_sludge_core: 2 } },
    color: '#fb7185',
    description: '上位/历战怪物发怒时同步提供高额面板攻击与会心率。',
  },
  deco_burst: {
    id: 'deco_burst',
    name: '连击珠【3】',
    slotSize: 3,
    skillId: 'burst',
    skillLevel: 1,
    rarity: 5,
    unlockHr: 5,
    craftCost: { zenny: 1650, materials: { dragonite_ore: 3, wyvern_milk_crystal: 1 } },
    color: '#facc15',
    description: '连续命中后触发物理与属性双重强化的高阶 3 级珠。',
  },
  deco_flayer: {
    id: 'deco_flayer',
    name: '锁刃珠【3】',
    slotSize: 3,
    skillId: 'flayer',
    skillLevel: 1,
    rarity: 6,
    unlockHr: 7,
    craftCost: { zenny: 2100, materials: { wyvern_milk_crystal: 2, ancient_wyvern_coin: 2 } },
    color: '#a78bfa',
    description: '加速制造伤口并积蓄锁刃刺击爆破固伤的毕业 3 级珠！',
  },
  deco_crit_elem: {
    id: 'deco_crit_elem',
    name: '属会珠【3】',
    slotSize: 3,
    skillId: 'crit_element',
    skillLevel: 1,
    rarity: 5,
    unlockHr: 5,
    craftCost: { zenny: 1550, materials: { frost_crystal: 2, fulgurite_shard: 2 } },
    color: '#38bdf8',
    description: '会心一击时同步放大属性伤害倍率的属性流核心 3 级珠。',
  },
};

export const DECORATION_LIST: DecorationDefinition[] = Object.values(DECORATIONS);

export const DECORATION_POOL_BY_TIER: Record<1 | 2 | 3, string[]> = {
  1: DECORATION_LIST.filter((d) => d.slotSize === 1).map((d) => d.id),
  2: DECORATION_LIST.filter((d) => d.slotSize === 2).map((d) => d.id),
  3: DECORATION_LIST.filter((d) => d.slotSize === 3).map((d) => d.id),
};
