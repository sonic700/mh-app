import type { SetBonusDefinition, SetBonusId, SkillDefinition, SkillId } from '../types/game';

/**
 * Authentic Monster Hunter Wilds datamined skill tiers & numbers
 */
export const SKILLS: Record<SkillId, SkillDefinition> = {
  attack_boost: {
    id: 'attack_boost',
    name: '攻击',
    maxLevel: 5,
    category: 'offense',
    shortDesc: '提升武器真实基础攻击力，Lv4起额外按百分比加成',
    levelDescriptions: [
      '基础攻击 +3',
      '基础攻击 +5',
      '基础攻击 +7',
      '基础攻击 +8，且攻击 +2%',
      '基础攻击 +9，且攻击 +4%',
    ],
  },
  critical_eye: {
    id: 'critical_eye',
    name: '看破',
    maxLevel: 5,
    category: 'offense',
    shortDesc: '常驻提升武器会心率（解包值每级+4%）',
    levelDescriptions: ['会心率 +4%', '会心率 +8%', '会心率 +12%', '会心率 +16%', '会心率 +20%'],
  },
  weakness_exploit: {
    id: 'weakness_exploit',
    name: '弱点特效',
    maxLevel: 5,
    category: 'meta',
    shortDesc: '荒野5级解包：命中弱点大幅提升会心，命中伤口追加额外会心',
    levelDescriptions: [
      '弱点会心 +5%（伤口额外 +3%）',
      '弱点会心 +10%（伤口额外 +5%）',
      '弱点会心 +15%（伤口额外 +10%）',
      '弱点会心 +20%（伤口额外 +15%）',
      '弱点会心 +30%（伤口额外 +20%，合计+50%）',
    ],
  },
  critical_boost: {
    id: 'critical_boost',
    name: '超会心',
    maxLevel: 5,
    category: 'meta',
    shortDesc: '荒野5级解包：将会心倍率从 1.25x 提升至最高 1.40x',
    levelDescriptions: [
      '会心倍率 1.28x',
      '会心倍率 1.31x',
      '会心倍率 1.34x',
      '会心倍率 1.37x',
      '会心倍率 1.40x',
    ],
  },
  maximum_might: {
    id: 'maximum_might',
    name: '精神抖擞',
    maxLevel: 3,
    category: 'meta',
    shortDesc: '满会心流核心！耐力保持充沛时常驻高额会心率',
    levelDescriptions: ['会心率 +10%', '会心率 +20%', '会心率 +30%'],
  },
  antivirus: {
    id: 'antivirus',
    name: '无我境界',
    maxLevel: 3,
    category: 'meta',
    shortDesc: '黑蚀龙狂龙流核心：更容易克服狂龙症，克服后额外提升会心率',
    levelDescriptions: ['克服狂龙症时 会心率额外 +3%', '克服狂龙症时 会心率额外 +6%', '克服狂龙症时 会心率额外 +10%'],
  },
  agitator: {
    id: 'agitator',
    name: '挑战者',
    maxLevel: 5,
    category: 'meta',
    shortDesc: '上位/历战怪物进入愤怒状态时爆发高额攻击与会心',
    levelDescriptions: [
      '怪物发怒时 基础攻 +4、会心 +3%',
      '怪物发怒时 基础攻 +8、会心 +5%',
      '怪物发怒时 基础攻 +12、会心 +7%',
      '怪物发怒时 基础攻 +16、会心 +10%',
      '怪物发怒时 基础攻 +20、会心 +15%',
    ],
  },
  counterstrike: {
    id: 'counterstrike',
    name: '逆袭',
    maxLevel: 3,
    category: 'meta',
    shortDesc: '碰瓷反击流核心！受到怪物攻击后 35 秒内基础攻击暴涨',
    levelDescriptions: [
      '受击后 35s 基础攻击 +10',
      '受击后 35s 基础攻击 +15',
      '受击后 35s 基础攻击 +25',
    ],
  },
  resentment: {
    id: 'resentment',
    name: '怨恨',
    maxLevel: 5,
    category: 'meta',
    shortDesc: '碰瓷红血流核心！体力槽存在红色可恢复部分时大幅提高攻击',
    levelDescriptions: [
      '红血期间 基础攻击 +5',
      '红血期间 基础攻击 +10',
      '红血期间 基础攻击 +15',
      '红血期间 基础攻击 +20',
      '红血期间 基础攻击 +25',
    ],
  },
  burst: {
    id: 'burst',
    name: '连击',
    maxLevel: 5,
    category: 'offense',
    shortDesc: '连续命中 5 次后触发面板与属性双重强化',
    levelDescriptions: [
      '连击触发：基础攻 +8、属性 +20',
      '连击触发：基础攻 +10、属性 +30',
      '连击触发：基础攻 +12、属性 +40',
      '连击触发：基础攻 +15、属性 +50',
      '连击触发：基础攻 +18、属性 +60',
    ],
  },
  flayer: {
    id: 'flayer',
    name: '锁刃刺击',
    maxLevel: 5,
    category: 'meta',
    shortDesc: '解包机制：34%概率加速伤口并积蓄刺击值，满槽引爆无视肉质固伤',
    levelDescriptions: [
      '伤口积蓄×1.05，刺击引爆 140 固伤',
      '伤口积蓄×1.10，刺击引爆 175 固伤',
      '伤口积蓄×1.15，刺击引爆 210 固伤',
      '伤口积蓄×1.22，刺击引爆 245 固伤',
      '伤口积蓄×1.30，刺击引爆 280 固伤',
    ],
  },
  element_boost: {
    id: 'element_boost',
    name: '属性强化',
    maxLevel: 3,
    category: 'offense',
    shortDesc: '大幅强化火/水/雷/冰/龙属性数值，专克高属性吸收怪物',
    levelDescriptions: ['属性攻击 +10%', '属性攻击 +20% (+20)', '属性攻击 +30% (+40)'],
  },
  crit_element: {
    id: 'crit_element',
    name: '会心击【属性】',
    maxLevel: 3,
    category: 'meta',
    shortDesc: '触发会心一击时同步放大属性伤害倍率',
    levelDescriptions: ['会心属性伤害 ×1.15', '会心属性伤害 ×1.25', '会心属性伤害 ×1.35'],
  },
  partbreaker: {
    id: 'partbreaker',
    name: '破坏王',
    maxLevel: 3,
    category: 'offense',
    shortDesc: '提高部位破坏、斩击断尾效率与集中弱点攻击伤害',
    levelDescriptions: [
      '破位/断尾 +10%，集中弱点伤害 +10%',
      '破位/断尾 +20%，集中弱点伤害 +20%',
      '破位/断尾 +30%，集中弱点伤害 +30%',
    ],
  },
  focus: {
    id: 'focus',
    name: '集中',
    maxLevel: 3,
    category: 'offense',
    shortDesc: '加快伤口积蓄速度并缩短武器攻击循环间隔',
    levelDescriptions: ['伤口积蓄 +15%，攻速 +4%', '伤口积蓄 +30%，攻速 +8%', '伤口积蓄 +45%，攻速 +12%'],
  },
  health_boost: {
    id: 'health_boost',
    name: '体力增强',
    maxLevel: 3,
    category: 'defense',
    shortDesc: '提升最大体力上限，应对历战大招必备防暴毙保障',
    levelDescriptions: ['最大体力 +25', '最大体力 +50', '最大体力 +85'],
  },
  defense_boost: {
    id: 'defense_boost',
    name: '防御强化',
    maxLevel: 5,
    category: 'defense',
    shortDesc: '提升基础防御力与全属性耐性，显著降低历战伤害',
    levelDescriptions: [
      '防御 +15',
      '防御 +30，全耐性 +2',
      '防御 +48，全耐性 +4',
      '防御 +70，全耐性 +6',
      '防御 +95，全耐性 +10',
    ],
  },
  divine_blessing: {
    id: 'divine_blessing',
    name: '精灵加护',
    maxLevel: 3,
    category: 'defense',
    shortDesc: '受击时概率触发神佑大幅减伤（对抗历战致命技神器）',
    levelDescriptions: ['25%概率减伤 25%', '30%概率减伤 38%', '35%概率减伤 50%'],
  },
  botanist: {
    id: 'botanist',
    name: '采集达人',
    maxLevel: 3,
    category: 'utility',
    shortDesc: '提高区域挂机采集素材数量与稀有矿脉产出',
    levelDescriptions: ['采集收益 +25%', '采集收益 +55%', '采集收益 +90%'],
  },
  adaptability: {
    id: 'adaptability',
    name: '环境适应',
    maxLevel: 2,
    category: 'utility',
    shortDesc: '抵御涌油谷酷热、冰雾断崖严寒及极端天气掉血',
    levelDescriptions: ['环境与极端气候伤害 -60%', '完全免疫环境与极端气候掉血'],
  },
};

export const SET_BONUSES: Record<SetBonusId, SetBonusDefinition> = {
  chatacabra: {
    id: 'chatacabra', name: '缠蛙之岩肤', setName: '缠蛙α',
    twoPieceDesc: '【2件】防御 +18', fourPieceDesc: '【4件】体力上限 +20',
  },
  quematrice: {
    id: 'quematrice', name: '炎尾龙之引燃', setName: '炎尾龙α',
    twoPieceDesc: '【2件】火属性值 +18%', fourPieceDesc: '【4件】火属性武器基础攻 +8%',
  },
  balahara: {
    id: 'balahara', name: '沙海龙之逐浪', setName: '沙海龙α',
    twoPieceDesc: '【2件】水属性值 +18%', fourPieceDesc: '【4件】精神抖擞的耐力惩罚取消，额外会心 +6%',
  },
  lala_barina: {
    id: 'lala_barina', name: '刺花蜘蛛之盛放', setName: '刺花蜘蛛α',
    twoPieceDesc: '【2件】会心 +6%', fourPieceDesc: '【4件】连击期间物理伤害 +9%',
  },
  uth_duna: {
    id: 'uth_duna', name: '波衣龙之水幕', setName: '波衣龙α',
    twoPieceDesc: '【2件】体力上限 +18', fourPieceDesc: '【4件】受到伤害减少 12%',
  },
  rompopolo: {
    id: 'rompopolo', name: '沼喷龙之毒雾', setName: '沼喷龙α',
    twoPieceDesc: '【2件】命中后施毒 4 秒，每秒造成基础攻 4% 的伤害', fourPieceDesc: '【4件】毒雾伤害提升到每秒基础攻的 8%',
  },
  ajarakan: {
    id: 'ajarakan', name: '赫猿兽之崩裂', setName: '赫猿兽α',
    twoPieceDesc: '【2件】部位破坏积蓄 +20%', fourPieceDesc: '【4件】破位后物理伤害 +15%',
  },
  hirabami: {
    id: 'hirabami', name: '风铗龙之轻羽', setName: '风铗龙α',
    twoPieceDesc: '【2件】攻击间隔缩短 5%', fourPieceDesc: '【4件】普通攻击有 12% 概率被回避',
  },
  jin_dahaad: {
    id: 'jin_dahaad', name: '冻峰龙之冰垒', setName: '冻峰龙α',
    twoPieceDesc: '【2件】防御 +35', fourPieceDesc: '【4件】冰属性值 +25%，受到伤害减少 8%',
  },
  gore_eclipse: {
    id: 'gore_eclipse',
    name: '黑蚀龙之力',
    setName: '黑蚀龙α',
    twoPieceDesc: '【2件】遇怪感染狂龙症，攻击克服后 60s 内会心率 +15%',
    fourPieceDesc: '【4件】狂龙期间基础攻 +10，克服后再额外 +15 攻击（配合无我境界轻松满会心）',
  },
  arkveld_hunger: {
    id: 'arkveld_hunger',
    name: '锁刃龙之饥饿',
    setName: '锁刃龙α',
    twoPieceDesc: '【2件】加速再生 I：持续命中每满 6 秒恢复 6% 最大体力',
    fourPieceDesc: '【4件】加速再生 II：持续命中每满 6 秒恢复 13% 最大体力',
  },
  rey_dau_voltage: {
    id: 'rey_dau_voltage',
    name: '煌雷龙之力',
    setName: '煌雷龙α',
    twoPieceDesc: '【2件】武器属性伤害 +14%，基础会心 +6%',
    fourPieceDesc: '【4件】触发集中弱点攻击时附加 180 点高压雷极爆伤',
  },
  nu_udra_mutiny: {
    id: 'nu_udra_mutiny',
    name: '狱焰蛸之叛逆',
    setName: '狱焰蛸α',
    twoPieceDesc: '【2件】怨恨红血生效时，按招式周期附带黑炎灼伤（每秒约 24 点）',
    fourPieceDesc: '【4件】红血期间基础攻额外 +12%，且受击伤害降低 15%（碰瓷流核心）',
  },
  doshaguma_might: {
    id: 'doshaguma_might',
    name: '辟兽之力',
    setName: '辟兽α',
    twoPieceDesc: '【2件】受击或打晕怪物后 20s 内基础攻击 +12',
    fourPieceDesc: '【4件】受击或打晕怪物后 25s 内基础攻击 +24 且气绝效率 +25%',
  },
  congalala: {
    id: 'congalala', name: '桃毛兽王之野性', setName: '桃毛兽王α',
    twoPieceDesc: '【2件】体力上限 +16', fourPieceDesc: '【4件】基础攻击 +6%',
  },
  gypceros: {
    id: 'gypceros', name: '毒怪鸟之韧皮', setName: '毒怪鸟α',
    twoPieceDesc: '【2件】防御 +20', fourPieceDesc: '【4件】受到伤害减少 8%',
  },
  yian_kut_ku: {
    id: 'yian_kut_ku', name: '大怪鸟之炽羽', setName: '大怪鸟α',
    twoPieceDesc: '【2件】火属性值 +16%', fourPieceDesc: '【4件】基础会心率 +8%',
  },
  rathian: {
    id: 'rathian', name: '雌火龙之毒棘', setName: '雌火龙α',
    twoPieceDesc: '【2件】命中施毒 4 秒，每秒造成基础攻 5% 的伤害', fourPieceDesc: '【4件】体力上限 +24，且毒伤提升至每秒基础攻 9%',
  },
  nerscylla: {
    id: 'nerscylla', name: '影蜘蛛之冷螯', setName: '影蜘蛛α',
    twoPieceDesc: '【2件】基础会心率 +8%', fourPieceDesc: '【4件】部位破坏积蓄 +25%',
  },
  rathalos: {
    id: 'rathalos', name: '火龙之力', setName: '雄火龙α',
    twoPieceDesc: '【2件】火属性值 +22%，基础会心 +5%', fourPieceDesc: '【4件】基础攻击 +7%，命中附带灼烧（每秒 6% 基础攻）',
  },
  gravios: {
    id: 'gravios', name: '铠龙之壁垒', setName: '铠龙α',
    twoPieceDesc: '【2件】防御 +40', fourPieceDesc: '【4件】受到伤害减少 14%',
  },
  blangonga: {
    id: 'blangonga', name: '雪狮子王之斗魂', setName: '雪狮子王α',
    twoPieceDesc: '【2件】基础攻击 +6%', fourPieceDesc: '【4件】冰属性值 +24%，基础会心 +8%',
  },
  guardian_doshaguma: {
    id: 'guardian_doshaguma', name: '护辟兽之力', setName: '护辟兽α',
    twoPieceDesc: '【2件】受击或打晕后 20s 内基础攻击 +14', fourPieceDesc: '【4件】防御 +28，受击或打晕后 25s 基础攻 +24',
  },
  guardian_rathalos: {
    id: 'guardian_rathalos', name: '护火龙之灼翼', setName: '护火龙α',
    twoPieceDesc: '【2件】火属性值 +24%，基础会心 +6%', fourPieceDesc: '【4件】基础攻击 +8%，命中附带苍炎灼伤（每秒 7% 基础攻）',
  },
  guardian_ebony_odogaron: {
    id: 'guardian_ebony_odogaron', name: '护凶爪龙之力', setName: '护凶爪龙α',
    twoPieceDesc: '【2件】龙属性值 +20%，基础会心 +6%', fourPieceDesc: '【4件】攻击间隔缩短 5%，连击期间物理伤害 +12%',
  },
  guardian_fulgur_anjanath: {
    id: 'guardian_fulgur_anjanath', name: '护雷颚龙之力', setName: '护雷颚龙α',
    twoPieceDesc: '【2件】雷属性值 +22%，取消精神抖擞的耐力惩罚', fourPieceDesc: '【4件】基础会心 +10%，雷属性武器基础攻 +8%',
  },
  xu_wu: {
    id: 'xu_wu', name: '暗器蛸之力', setName: '暗器蛸α',
    twoPieceDesc: '【2件】基础会心 +8%，攻击间隔缩短 4%', fourPieceDesc: '【4件】基础攻击 +10%，部位破坏积蓄 +25%',
  },
  guardian_arkveld: {
    id: 'guardian_arkveld', name: '护锁刃龙之命脉', setName: '护锁刃龙α',
    twoPieceDesc: '【2件】护龙再生 I：持续命中每 6 秒恢复 7% 最大体力', fourPieceDesc: '【4件】护龙再生 II：每 6 秒恢复 14% 体力且基础攻 +6%',
  },
  zoh_shia: {
    id: 'zoh_shia', name: '白炽龙之脉动', setName: '白炽龙α',
    twoPieceDesc: '【2件】超恢复力 I：每 6 秒恢复 8% 最大体力，防御 +25', fourPieceDesc: '【4件】超恢复力 II：每 6 秒恢复 15% 体力，全属性 +18% 且受击减伤 10%',
  },
};

export const SKILL_LIST: SkillDefinition[] = Object.values(SKILLS);
