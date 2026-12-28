import { MOVES } from './weaponActions';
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
  hunting_horn: { weaponType: 'hunting_horn', mechanicName: '四音战歌', gaugeLabel: '音符', shortDesc: MOVES.hunting_horn.tip },
  lance: { weaponType: 'lance', mechanicName: '精准防御', gaugeLabel: '连刺', shortDesc: MOVES.lance.tip },
  gunlance: { weaponType: 'gunlance', mechanicName: '全弹发射', gaugeLabel: '炮膛', shortDesc: MOVES.gunlance.tip },
  switch_axe: { weaponType: 'switch_axe', mechanicName: '变形解放', gaugeLabel: '剑槽', shortDesc: MOVES.switch_axe.tip },
  charge_blade: { weaponType: 'charge_blade', mechanicName: '红盾超解', gaugeLabel: '能量瓶', shortDesc: MOVES.charge_blade.tip },
  light_bowgun: { weaponType: 'light_bowgun', mechanicName: '滑步速射', gaugeLabel: '弹匣', shortDesc: MOVES.light_bowgun.tip },
  bow: { weaponType: 'bow', mechanicName: '追踪龙矢', gaugeLabel: '弓弦', shortDesc: MOVES.bow.tip, staminaHeavy: true },
  greatsword: {
    weaponType: 'greatsword',
    mechanicName: '相杀斩 & 真蓄力斩',
    gaugeLabel: '蓄力段位',
    shortDesc: MOVES.greatsword.tip,
  },
  longsword: {
    weaponType: 'longsword',
    mechanicName: '居合升刃与登龙',
    gaugeLabel: '练气刃色',
    shortDesc: MOVES.longsword.tip,
  },
  sns: {
    weaponType: 'sns',
    mechanicName: '精准防反 & 斩打双修',
    gaugeLabel: '防反架势',
    shortDesc: MOVES.sns.tip,
  },
  dual_blades: {
    weaponType: 'dual_blades',
    mechanicName: '鬼人化 & 蓝鬼人身法',
    gaugeLabel: '鬼人能量',
    shortDesc: MOVES.dual_blades.tip,
    staminaHeavy: true,
  },
  hammer: {
    weaponType: 'hammer',
    mechanicName: '浑身蓄力 & 气绝连锁',
    gaugeLabel: '浑身蓄力',
    shortDesc: MOVES.hammer.tip,
  },
  heavy_bowgun: {
    weaponType: 'heavy_bowgun',
    mechanicName: '龙热机关龙弹 & 护盾',
    gaugeLabel: '龙热槽',
    shortDesc: MOVES.heavy_bowgun.tip,
  },
  insect_glaive: {
    weaponType: 'insect_glaive',
    mechanicName: '猎虫三灯 & 飞天螺旋斩',
    gaugeLabel: '三灯精华',
    shortDesc: MOVES.insect_glaive.tip,
  },
};

export const WEAPON_BUILD_GUIDES: Record<WeaponType, WeaponBuildGuide[]> = {
  hunting_horn: [
    { id: 'hunting_horn_special', weaponType: 'hunting_horn', name: '狩猎笛 · 战歌破甲', tag: '四音战歌', badgeColor: '#77d6ba',
      coreSkills: ['破坏王', '攻击'], recommendedGear: '赫猿兽α 4件 + 破坏护石', damageSignature: '三音后奏响战歌，提升猎人与同伴伤害', playstyleTip: MOVES.hunting_horn.tip },
    { id: 'hunting_horn_crit', weaponType: 'hunting_horn', name: '狩猎笛 · 黑蚀会心', tag: '弱点会心', badgeColor: '#c382ff',
      coreSkills: ['超会心', '无我境界'], recommendedGear: '黑蚀龙α 4件 + 痛击超心护石', damageSignature: '克服狂龙后提高狩猎笛的物理会心输出', playstyleTip: '怪物倒地前续好战歌，别把输出时间都用在演奏上。' },
  ],
  lance: [
    { id: 'lance_special', weaponType: 'lance', name: '长枪 · 铁壁反击', tag: '精准防御', badgeColor: '#77d6ba',
      coreSkills: ['防御', '攻击'], recommendedGear: '波衣龙α 4件 + 铁壁护石', damageSignature: '持盾三连刺，精准防御后强化反击', playstyleTip: MOVES.lance.tip },
    { id: 'lance_crit', weaponType: 'lance', name: '长枪 · 黑蚀会心', tag: '弱点会心', badgeColor: '#c382ff',
      coreSkills: ['超会心', '无我境界'], recommendedGear: '黑蚀龙α 4件 + 痛击超心护石', damageSignature: '克服狂龙后提高长枪的物理会心输出', playstyleTip: '反击突刺也消耗耐力，留足下一次格挡所需的耐力。' },
  ],
  gunlance: [
    { id: 'gunlance_special', weaponType: 'gunlance', name: '铳枪 · 炮击破位', tag: '全弹发射', badgeColor: '#77d6ba',
      coreSkills: ['破坏王', '攻击'], recommendedGear: '赫猿兽α 4件 + 破坏护石', damageSignature: '装填后全弹发射，周期性使用龙击炮', playstyleTip: MOVES.gunlance.tip },
    { id: 'gunlance_crit', weaponType: 'gunlance', name: '铳枪 · 黑蚀会心', tag: '弱点会心', badgeColor: '#c382ff',
      coreSkills: ['超会心', '无我境界'], recommendedGear: '黑蚀龙α 4件 + 痛击超心护石', damageSignature: '克服狂龙后提高铳枪的物理会心输出', playstyleTip: '选择二发装填能更快打出全弹，四发装填提高单轮爆发。' },
  ],
  switch_axe: [
    { id: 'switch_axe_special', weaponType: 'switch_axe', name: '斩斧 · 变形连击', tag: '变形解放', badgeColor: '#77d6ba',
      coreSkills: ['连击', '攻击'], recommendedGear: '刺花蜘蛛α 4件 + 连击护石', damageSignature: '斧形态充能，剑形态引爆属性解放', playstyleTip: MOVES.switch_axe.tip },
    { id: 'switch_axe_crit', weaponType: 'switch_axe', name: '斩斧 · 黑蚀会心', tag: '弱点会心', badgeColor: '#c382ff',
      coreSkills: ['超会心', '无我境界'], recommendedGear: '黑蚀龙α 4件 + 痛击超心护石', damageSignature: '克服狂龙后提高斩斧的物理会心输出', playstyleTip: '优先在倒地时解放，减少硬直受击的风险。' },
  ],
  charge_blade: [
    { id: 'charge_blade_special', weaponType: 'charge_blade', name: '盾斧 · 红盾集中', tag: '红盾超解', badgeColor: '#77d6ba',
      coreSkills: ['集中', '攻击'], recommendedGear: '冻峰龙α 4件 + 集中护石', damageSignature: '蓄瓶强化盾牌，再释放超高出力', playstyleTip: MOVES.charge_blade.tip },
    { id: 'charge_blade_crit', weaponType: 'charge_blade', name: '盾斧 · 黑蚀会心', tag: '弱点会心', badgeColor: '#c382ff',
      coreSkills: ['超会心', '无我境界'], recommendedGear: '黑蚀龙α 4件 + 痛击超心护石', damageSignature: '克服狂龙后提高盾斧的物理会心输出', playstyleTip: '保留一瓶能缩短下次开启红盾的准备时间。' },
  ],
  light_bowgun: [
    { id: 'light_bowgun_special', weaponType: 'light_bowgun', name: '轻弩 · 速射连击', tag: '滑步速射', badgeColor: '#77d6ba',
      coreSkills: ['连击', '攻击'], recommendedGear: '刺花蜘蛛α 4件 + 连击护石', damageSignature: '六发弹匣，集中速射后装填，滑步回避', playstyleTip: MOVES.light_bowgun.tip },
    { id: 'light_bowgun_crit', weaponType: 'light_bowgun', name: '轻弩 · 黑蚀会心', tag: '弱点会心', badgeColor: '#c382ff',
      coreSkills: ['超会心', '无我境界'], recommendedGear: '黑蚀龙α 4件 + 痛击超心护石', damageSignature: '克服狂龙后提高轻弩的物理会心输出', playstyleTip: '弹匣剩余四发就速射，集中爆发后需重新装填。' },
  ],
  bow: [
    { id: 'bow_special', weaponType: 'bow', name: '弓 · 蓄力贯穿', tag: '追踪龙矢', badgeColor: '#77d6ba',
      coreSkills: ['集中', '攻击'], recommendedGear: '风铗龙α 4件 + 集中护石', damageSignature: '以追踪箭标记目标，蓄满射出龙之箭', playstyleTip: MOVES.bow.tip },
    { id: 'bow_crit', weaponType: 'bow', name: '弓 · 黑蚀会心', tag: '弱点会心', badgeColor: '#c382ff',
      coreSkills: ['超会心', '无我境界'], recommendedGear: '黑蚀龙α 4件 + 痛击超心护石', damageSignature: '克服狂龙后提高弓的物理会心输出', playstyleTip: '给滑步留出耐力，耐力不够时维持满弦。' },
  ],
  greatsword: [
    {
      id: 'gs_counter',
      weaponType: 'greatsword',
      name: '大剑 · 碰瓷相杀真蓄流',
      tag: '核爆单发 / 高风险高回报',
      badgeColor: '#ff7847',
      coreSkills: ['逆袭 Lv3', '怨恨 Lv5', '集中 Lv3', '挑战者'],
      recommendedGear: '狱焰蛸α 4件 + 冻峰绝寒巨剑 + 逆袭怨恨护石',
      damageSignature: '相杀承伤触发逆袭与怨恨，寻找真蓄力斩机会。',
      playstyleTip: '怪物出手快时改用二段强蓄，降低蓄力被打断的风险。',
    },
    {
      id: 'gs_crit',
      weaponType: 'greatsword',
      name: '大剑 · 黑蚀集中满暴真蓄流',
      tag: '刀刀暴击 / 极速断尾',
      badgeColor: '#c382ff',
      coreSkills: ['黑蚀龙之力 4件', '无我境界 Lv3', '精神抖擞 Lv3', '超会心 Lv5'],
      recommendedGear: '黑蚀龙α 4件 + 煌雷头α + 痛击超心护石',
      damageSignature: '利用会心与真蓄力斩的部位破坏加成集中断尾。',
      playstyleTip: '用倒地或伤口作为真蓄力斩的释放时机。',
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
      damageSignature: '居合升刃，红刃登龙动作倍率 ×4，落地回到黄刃。',
      playstyleTip: '居合升红刃，倒地登龙；追击会再消耗一级刃色。',
    },
    {
      id: 'ls_arkveld',
      weaponType: 'longsword',
      name: '太刀 · 锁刃红刃再生刺击流',
      tag: '站撸历战 / 吸血固伤',
      badgeColor: '#e2e8f0',
      coreSkills: ['锁刃龙之饥饿 4件', '锁刃刺击 Lv5', '弱点特效 Lv5', '破坏王'],
      recommendedGear: '锁刃龙α 4件 + 锁刃孤影太刀 + 破王连击护石',
      damageSignature: '保持红刃高速连斩，触发加速再生与刺击。',
      playstyleTip: '选择保持红刃，利用高速连斩维持再生。',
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
      damageSignature: '精准防御反击普通攻击，配合持续攻击回血和盾击气绝。',
      playstyleTip: '防反后继续连击，尽量避免直接受击导致断连。',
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
      playstyleTip: '倒地时用精准突击打头，平时用斩击断尾。',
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
      playstyleTip: '蓝鬼人期间抓住倒地窗口乱舞，注意耐力余量。',
    },
    {
      id: 'db_vamp',
      weaponType: 'dual_blades',
      name: '双剑 · 鬼人加速再生吸血流',
      tag: '秒回吸血 / 疯狂绞肉',
      badgeColor: '#e2e8f0',
      coreSkills: ['锁刃龙之饥饿 4件', '连击 Lv5', '锁刃刺击', '弱点特效'],
      recommendedGear: '锁刃龙α 4件 + 黑炎狱焰双刃 + 破王连击护石',
      damageSignature: '持续攻击每满6秒恢复13%体力，配合连击强化属性输出。',
      playstyleTip: '提高鬼人化门槛，至少留一次翻滚的耐力。',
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
      playstyleTip: '提高头部权重，浑身蓄力猛击留给头部。',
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
      playstyleTip: '承伤后注意药品冷却，不要在下一击前用光耐力。',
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
      playstyleTip: '开启扫射后护盾失效，先等怪物攻击结束。',
    },
    {
      id: 'hbg_crit_ignition',
      weaponType: 'heavy_bowgun',
      name: '重弩 · 抖擞黑蚀机关龙弹流',
      tag: '100%满暴机枪 / 站桩输出',
      badgeColor: '#c382ff',
      coreSkills: ['黑蚀龙之力 4件', '精神抖擞 Lv3', '无我境界 Lv3', '超会心 Lv5'],
      recommendedGear: '黑蚀龙α 4件 + 波衣激流重弩 + 痛击超心护石',
      damageSignature: '避免频繁消耗耐力，维持精神抖擞，择机扫射。',
      playstyleTip: '倒地时开启机关龙弹，减少中途被迫翻滚。',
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
      damageSignature: '飞天螺旋斩消耗三灯，动作倍率 ×3.6，强化断尾积累。',
      playstyleTip: '螺旋斩消耗三灯，优先在倒地时释放。',
    },
    {
      id: 'ig_arkveld_aerial',
      weaponType: 'insect_glaive',
      name: '虫棍 · 锁刃苍空连击吸血流',
      tag: '空战闪避 / 吸血断尾破背',
      badgeColor: '#58d697',
      coreSkills: ['锁刃龙之饥饿 4件', '锁刃刺击 Lv5', '连击 Lv5', '破坏王'],
      recommendedGear: '锁刃龙α 4件 + 锁刃苍空操虫棍 + 破王连击护石',
      damageSignature: '保持三灯减伤，利用空中回避与攻击再生维持体力。',
      playstyleTip: '禁用螺旋斩可保留三灯减伤和攻速。',
    },
  ],
};
