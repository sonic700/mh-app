import type { WeaponType } from '../types/game';

export interface WeaponMechanicInfo {
  weaponType: WeaponType;
  mechanicName: string;
  gaugeLabel: string;
  shortDesc: string;
  staminaHeavy?: boolean; // e.g. Dual Blades Demon Mode reduces Maximum Might uptime!
}

export interface WeaponBuildGuide {
  id: string;
  weaponType: WeaponType;
  name: string;
  tag: string;
  badgeColor: string;
  coreSkills: string[];
  recommendedGear: string;
  damageSignature: string;
  playstyleTip: string;
}

export const WEAPON_MECHANICS: Record<WeaponType, WeaponMechanicInfo> = {
  greatsword: {
    weaponType: 'greatsword',
    mechanicName: '相杀斩 & 真蓄力斩',
    gaugeLabel: '蓄力段位',
    shortDesc: '每第3刀释放 2.25× 核爆【真蓄力斩】；受击时 28% 概率触发【相杀斩】减伤 55% 并触发逆袭反斩！',
  },
  longsword: {
    weaponType: 'longsword',
    mechanicName: '红刃练气 & 居合见切',
    gaugeLabel: '练气刃色',
    shortDesc: '连斩逐级点亮 白→黄→红刃（红刃伤+20%/攻速+15%）；受击 26% 概率【居合见切】无伤弹反并直跳刃色！',
  },
  sns: {
    weaponType: 'sns',
    mechanicName: '精准防反 & 斩打双修',
    gaugeLabel: '防反架势',
    shortDesc: '受击 38% 触发【精准防御】减伤 65% 并瞬发反击旋风刈；同时具备斩击断尾与盾击气绝双收益！',
  },
  dual_blades: {
    weaponType: 'dual_blades',
    mechanicName: '鬼人化 & 蓝鬼人身法',
    gaugeLabel: '鬼人能量',
    shortDesc: '极速叠满【鬼人化】(攻速+20%/属伤×1.25)；受击 32% 触发【精准回避·蓝鬼人】无伤闪避+10s伤害+20%！（耗耐力，精神抖擞减半）',
    staminaHeavy: true,
  },
  hammer: {
    weaponType: 'hammer',
    mechanicName: '浑身蓄力 & 气绝连锁',
    gaugeLabel: '浑身蓄力',
    shortDesc: '每第3击释放 1.95×【浑身蓄力猛击】并倾泻巨额 KO 值，高频砸晕怪物（倒地全队+20%伤）且打断历战大招！',
  },
  heavy_bowgun: {
    weaponType: 'heavy_bowgun',
    mechanicName: '龙热机关龙弹 & 护盾',
    gaugeLabel: '龙热槽',
    shortDesc: '射击充能【龙热槽】满 100% 开启 6s 高频【机关龙弹扫射】(攻速×1.8)；远程减伤18%+护盾自动格挡，100%吃满精神抖擞！',
  },
  insect_glaive: {
    weaponType: 'insect_glaive',
    mechanicName: '猎虫三灯 & 飞天螺旋斩',
    gaugeLabel: '三灯精华',
    shortDesc: '猎虫自动点亮 红→白→橙 三灯（满灯攻+20%/速+15%/减伤15%），三灯充能满释放 2.4×【飞天螺旋斩】，且空战24%概率跃空闪避地面攻击！',
  },
};

export const WEAPON_BUILD_GUIDES: Record<WeaponType, WeaponBuildGuide[]> = {
  greatsword: [
    {
      id: 'gs_counter',
      weaponType: 'greatsword',
      name: '大剑 · 碰瓷相杀真蓄流',
      tag: '核爆单发 / 高风险高回报',
      badgeColor: '#ff7847',
      coreSkills: ['逆袭 Lv3', '怨恨 Lv5', '集中 Lv3', '挑战者'],
      recommendedGear: '狱焰蛸α 4件 + 冻峰绝寒巨剑 + 逆袭怨恨护石',
      damageSignature: '故意相杀吃招留红血，逆袭+怨恨双触发，真蓄力斩单跳破千！',
      playstyleTip: '搭配阿莱萨或奥莉维亚，自动喝药血线可调至 40% 保留红血吃满怨恨。',
    },
    {
      id: 'gs_crit',
      weaponType: 'greatsword',
      name: '大剑 · 黑蚀集中满暴真蓄流',
      tag: '刀刀暴击 / 极速断尾',
      badgeColor: '#c382ff',
      coreSkills: ['黑蚀龙之力 4件', '无我境界 Lv3', '精神抖擞 Lv3', '超会心 Lv5'],
      recommendedGear: '黑蚀龙α 4件 + 煌雷头α + 痛击超心护石',
      damageSignature: '真蓄力斩稳定 100% 超会心暴击，几乎两轮真蓄即可切掉历战龙尾！',
      playstyleTip: '大剑不持续耗耐，完美吃满精神抖擞 +30% 会心。',
    },
  ],
  longsword: [
    {
      id: 'ls_gore_crit',
      weaponType: 'longsword',
      name: '太刀 · 黑蚀无我红刃满暴流',
      tag: '版本答案 / 满屏红字',
      badgeColor: '#c382ff',
      coreSkills: ['黑蚀龙之力 4件', '精神抖擞 Lv3', '无我境界 Lv3', '超会心 Lv5'],
      recommendedGear: '黑蚀龙α 4件 + 黑蚀黯影太刀 + 痛击超心护石',
      damageSignature: '红刃+20%增伤叠加 100% 超会心，居合见切无伤弹反续红刃，DPS天花板！',
      playstyleTip: '《荒野》终盘物理太刀最正统毕业构筑，通杀锁刃龙与所有历战。',
    },
    {
      id: 'ls_arkveld',
      weaponType: 'longsword',
      name: '太刀 · 锁刃红刃再生刺击流',
      tag: '站撸历战 / 吸血固伤',
      badgeColor: '#e2e8f0',
      coreSkills: ['锁刃龙之饥饿 4件', '锁刃刺击 Lv5', '弱点特效 Lv5', '破坏王'],
      recommendedGear: '锁刃龙α 4件 + 锁刃孤影太刀 + 破王连击护石',
      damageSignature: '红刃高速连斩狂刷加速再生回血，同时高频引爆 280 无视肉质刺击固伤！',
      playstyleTip: '长时间挂机历战最安逸的太刀构筑，几乎不耗恢复药。',
    },
  ],
  sns: [
    {
      id: 'sns_guard_arkveld',
      weaponType: 'sns',
      name: '片手 · 精准防反不死锁刃流',
      tag: '全游最稳 / 历战逃课王',
      badgeColor: '#58d697',
      coreSkills: ['锁刃龙之饥饿 4件', '锁刃刺击 Lv5', '精灵加护 Lv3', '连击'],
      recommendedGear: '锁刃龙α 4件 + 波衣胸/腿 + 刺花蔷薇刺剑',
      damageSignature: '38%精准防御挡下历战必杀并反斩，配合5击吸血+盾击气绝，稳到极致！',
      playstyleTip: '配合阿莱萨或凯，挂机刷历战狩猎之证 0 猫车首选。',
    },
    {
      id: 'sns_burst',
      weaponType: 'sns',
      name: '片手 · 连击弱特全能速攻流',
      tag: '高频连击 / 断尾破头兼顾',
      badgeColor: '#f2c97d',
      coreSkills: ['连击 Lv5', '弱点特效 Lv5', '超会心', '破坏王'],
      recommendedGear: '黑蚀龙α + 锁刃手/腿混搭 + 破王连击护石',
      damageSignature: '极快攻速全程保持连击满层，盾击能晕、剑斩能断尾！',
      playstyleTip: '全能万金油流派，区域挂机遭遇各种怪物都有极高适应力。',
    },
  ],
  dual_blades: [
    {
      id: 'db_elem_blue',
      weaponType: 'dual_blades',
      name: '双剑 · 蓝鬼人属性会心流',
      tag: '属性融化 / 满屏高频跳字',
      badgeColor: '#69c9ff',
      coreSkills: ['煌雷龙之力', '会心击【属性】Lv3', '属性强化 Lv3', '连击 Lv5'],
      recommendedGear: '煌雷龙α 2~4件 + 黑炎双刃/沙海双刃 + 痛击护石',
      damageSignature: '鬼人化属性×1.25 + 蓝鬼人身法闪避增伤，专杀弱火30/弱水30怪物！',
      playstyleTip: '注意：双剑鬼人化耗耐，不要堆精神抖擞，改堆弱特+属性+连击！',
    },
    {
      id: 'db_vamp',
      weaponType: 'dual_blades',
      name: '双剑 · 鬼人加速再生吸血流',
      tag: '秒回吸血 / 疯狂绞肉',
      badgeColor: '#e2e8f0',
      coreSkills: ['锁刃龙之饥饿 4件', '连击 Lv5', '锁刃刺击', '弱点特效'],
      recommendedGear: '锁刃龙α 4件 + 黑炎狱焰双刃 + 破王连击护石',
      damageSignature: '0.6s一刀疯狂触发每5击13%回血，血条像坐电梯般瞬间吸满！',
      playstyleTip: '高攻速下加速再生覆盖率全武器第一，极其适合挂机硬刚！',
    },
  ],
  hammer: [
    {
      id: 'hm_ko_control',
      weaponType: 'hammer',
      name: '大锤 · 双锤气绝浑身破甲流',
      tag: '无限砸晕 / 控场破坏王',
      badgeColor: '#f5a553',
      coreSkills: ['辟兽之力 2/4件', '破坏王 Lv3', '集中 Lv3', '攻击'],
      recommendedGear: '锁刃破界战锤/辟兽重锤 + 锁刃腿 + 奥莉维亚同行',
      damageSignature: '浑身蓄力猛击+奥莉维亚双锤叠加KO，怪物倒地起不来，轻松打断历战大招！',
      playstyleTip: '大锤无法断尾，但对缠蛙/辟兽/冻峰龙的高打击肉质伤害极爆炸！',
    },
    {
      id: 'hm_counter',
      weaponType: 'hammer',
      name: '大锤 · 逆袭怨恨霸体换血流',
      tag: '浑身一锤破千 / 硬汉碰瓷',
      badgeColor: '#ff7847',
      coreSkills: ['狱焰蛸之叛逆', '逆袭 Lv3', '怨恨 Lv5', '挑战者'],
      recommendedGear: '狱焰蛸α 4件 + 辟兽刚颚重锤/锁刃战锤 + 逆袭怨恨护石',
      damageSignature: '硬抗怪物一巴掌触发逆袭+怨恨+辟兽之力，反手浑身蓄力锤出毁天灭地暴击！',
      playstyleTip: '高风险高爆发，建议配带凯(回血泡泡)或罗素(生命粉尘)防暴毙。',
    },
  ],
  heavy_bowgun: [
    {
      id: 'hbg_elem_turret',
      weaponType: 'heavy_bowgun',
      name: '重弩 · 龙热属性贯通炮台流',
      tag: '远程安全 / 属性融化',
      badgeColor: '#69c9ff',
      coreSkills: ['煌雷龙之力', '属性强化 Lv3', '会心击【属性】', '连击'],
      recommendedGear: '波衣激流重弩 + 煌雷龙α 2~4件 + 波衣腿',
      damageSignature: '远程自带18%减伤+护盾格挡，龙热槽满开启机关龙弹属性倾泻！',
      playstyleTip: '专克风铗龙(弹68)、煌雷龙(弹64)、狱焰蛸(水30)等弱弹/弱属目标。',
    },
    {
      id: 'hbg_crit_ignition',
      weaponType: 'heavy_bowgun',
      name: '重弩 · 抖擞黑蚀机关龙弹流',
      tag: '100%满暴机枪 / 站桩输出',
      badgeColor: '#c382ff',
      coreSkills: ['黑蚀龙之力 4件', '精神抖擞 Lv3', '无我境界 Lv3', '超会心 Lv5'],
      recommendedGear: '黑蚀龙α 4件 + 波衣激流重弩 + 痛击超心护石',
      damageSignature: '重弩几乎不耗耐力，100%常驻精神抖擞+30%会心，龙热扫射枪枪红字超会心！',
      playstyleTip: '搭配阿莱萨前排拉仇恨，化身荒野最安逸的满暴移动加特林。',
    },
  ],
  insect_glaive: [
    {
      id: 'ig_spiral_crit',
      weaponType: 'insect_glaive',
      name: '虫棍 · 黑蚀三灯螺旋满暴流',
      tag: '三灯全开 / 飞天螺旋核爆',
      badgeColor: '#c382ff',
      coreSkills: ['黑蚀龙之力 4件', '无我境界 Lv3', '精神抖擞 Lv3', '超会心 Lv5'],
      recommendedGear: '黑蚀龙α 4件 + 黑蚀黯穹操虫棍 + 痛击超心护石',
      damageSignature: '三灯全强化(攻+20%/速+15%)叠加100%暴击，飞天螺旋斩2.4×贯通切尾！',
      playstyleTip: '《荒野》虫棍核心输出循环就是保三灯+疯狂打飞天螺旋斩！',
    },
    {
      id: 'ig_arkveld_aerial',
      weaponType: 'insect_glaive',
      name: '虫棍 · 锁刃苍空连击吸血流',
      tag: '空战闪避 / 吸血断尾破背',
      badgeColor: '#58d697',
      coreSkills: ['锁刃龙之饥饿 4件', '锁刃刺击 Lv5', '连击 Lv5', '破坏王'],
      recommendedGear: '锁刃龙α 4件 + 锁刃苍空操虫棍 + 破王连击护石',
      damageSignature: '橙灯减伤15%+空战跃空闪避24%+每5击回血13%，高空游龙站撸历战！',
      playstyleTip: '既有极高生存容错，又能极速触发伤口集中攻击与断尾剥取。',
    },
  ],
};
