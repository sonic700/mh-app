import type { ZoneId } from '../types/game';

export interface RandomEventTemplate {
  id: string;
  zones: ZoneId[];
  title: string;
  description: string;
  autoChoiceIndex: 0 | 1;
  choices: [
    {
      id: string;
      label: string;
      hint: string;
    },
    {
      id: string;
      label: string;
      hint: string;
    },
  ];
}

export const RANDOM_EVENT_TEMPLATES: RandomEventTemplate[] = [
  {
    id: 'kunafa_caravan',
    zones: ['windward_plains'],
    title: '风音之村补给车队',
    description: '鹭鹰龙侦测到库纳法村的补给队正在穿越沙丘，车队愿意用珍藏物资与猎人交换情报。',
    autoChoiceIndex: 0,
    choices: [
      { id: 'supplies', label: '领取补给与药草', hint: '恢复药 +3、大地结晶 +3' },
      { id: 'intel', label: '换取调查悬赏金', hint: '获得大量 Zenny 与 HR 经验' },
    ],
  },
  {
    id: 'lightning_vein',
    zones: ['windward_plains'],
    title: '落雷结晶矿脉',
    description: '沙原雷击在岩壁劈出了一道闪耀着苍蓝电弧的富集矿脉，但随时可能引来沙海龙注意。',
    autoChoiceIndex: 0,
    choices: [
      { id: 'mine_safe', label: '稳健开采晶簇', hint: '必得闪电熔岩片 +2 与大地结晶 +3' },
      { id: 'mine_deep', label: '深入挖掘核心', hint: '双倍稀有晶石，但有概率触发遭遇战' },
    ],
  },
  {
    id: 'wudwud_barter',
    zones: ['scarlet_forest'],
    title: '森狸人的神秘以物易物',
    description: '几只举着亮晶晶琥珀的森狸人从红水岸边探出头，叽叽喳喳想和你交换荒野战利品！',
    autoChoiceIndex: 0,
    choices: [
      { id: 'accept_amber', label: '交换绯红琥珀与蜂蜜', hint: '绯红琥珀 +2、蜂蜜 +4' },
      { id: 'ask_shortcut', label: '请森狸人带路寻宝', hint: '燕雀石 +4 与公会点数 +60' },
    ],
  },
  {
    id: 'azuz_forge_ember',
    zones: ['oilwell_basin'],
    title: '阿孜兹火窑余烬秘矿',
    description: '火窑之村的工匠发现一处刚冷却的油泥晶层，其中封存着罕见的阿孜兹燃石。',
    autoChoiceIndex: 0,
    choices: [
      { id: 'collect_core', label: '采集燃石与辉龙石', hint: '阿孜兹燃石 +2、辉龙石 +3' },
      { id: 'sharpen_buff', label: '借火窑淬火整备', hint: '恢复满体力，恢复药 +4、Zenny +450' },
    ],
  },
  {
    id: 'ancient_relic_cache',
    zones: ['iceshard_cliffs'],
    title: '冰封遗迹古代密室',
    description: '风雪吹开了断崖岩缝，露出一座残破的古龙人遗迹石室，石台上散落着硬币与冰晶。',
    autoChoiceIndex: 0,
    choices: [
      { id: 'take_relics', label: '回收古代硬币与冰晶', hint: '古龙人硬币 +2、冰结结晶 +3' },
      { id: 'study_mural', label: '拓印生态壁画上报公会', hint: '大幅提升 HR 经验与公会点数' },
    ],
  },
  {
    id: 'wyveria_dragontorch_pulse',
    zones: ['ruins_of_wyveria'],
    title: '龙都龙乳结晶脉脉冲',
    description: '锡尔德村长指出前方龙灯导管发生共鸣，苍白龙乳凝结出高纯度晶簇，但也吸引了附近护龙的注意！',
    autoChoiceIndex: 0,
    choices: [
      { id: 'collect_milk', label: '稳健采集龙乳结晶与硬币', hint: '龙乳结晶 +2、古龙人硬币 +2' },
      { id: 'study_torch', label: '记录龙灯共振数据上报', hint: '大量 HR 经验与公会点数 +95' },
    ],
  },
  {
    id: 'falling_boulder_ambush',
    zones: ['windward_plains', 'scarlet_forest', 'oilwell_basin', 'iceshard_cliffs', 'ruins_of_wyveria'],
    title: '地形落石伏击良机',
    description: '随从艾露猫发现高处有一块摇摇欲坠的巨岩，下方正好有大型怪物在巡逻！',
    autoChoiceIndex: 1,
    choices: [
      { id: 'trigger_ambush', label: '投射器击落巨岩开战！', hint: '立刻进入遭遇战，且怪物开局损失 28% 血量' },
      { id: 'scavenge_tracks', label: '默默收集遗落物离开', hint: '安全获得当前区域怪物的掉落素材 + 经验' },
    ],
  },
  {
    id: 'palico_plunder',
    zones: ['windward_plains', 'scarlet_forest', 'oilwell_basin', 'iceshard_cliffs', 'ruins_of_wyveria'],
    title: '艾露猫的意外发现',
    description: '你的随从艾露猫举着掠夺刀兴奋跑回营地，它顺手摸到了不少发光的好东西！',
    autoChoiceIndex: 0,
    choices: [
      { id: 'keep_loot', label: '收进素材箱并摸摸头', hint: '获得区域稀有采集品与 Zenny 奖励' },
      { id: 'brew_potions', label: '现场调合便携补给', hint: '恢复药 +5、全员回满体力' },
    ],
  },
  {
    id: 'npc_sparring',
    zones: ['windward_plains', 'scarlet_forest', 'oilwell_basin', 'iceshard_cliffs', 'ruins_of_wyveria'],
    title: '同行支援猎人战术复盘',
    description: '趁着气候平稳的间隙，同行的支援猎人邀请你一起复盘刚才的伤口集中连携。',
    autoChoiceIndex: 0,
    choices: [
      { id: 'train_bond', label: '合练连携动作', hint: '同行 NPC 默契经验大幅提升 + HR 经验' },
      { id: 'check_gear', label: '一起检修装备与补给', hint: '回复体力并获得矿石素材与 Zenny' },
    ],
  },
];
