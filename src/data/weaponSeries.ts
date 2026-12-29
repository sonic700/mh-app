import type { ElementType, DamageType, SkillId, StatusType, WeaponDefinition, WeaponType } from '../types/game';
import { HR_MONSTER_MAT_MAP } from './materials';
import { MONSTERS } from './monsters';

export const WEAPON_TYPE_META: Record<
  WeaponType,
  { name: string; damageType: DamageType; tag: string; styleDesc: string }
> = {
  greatsword: {
    name: '大剑',
    damageType: 'slash',
    tag: '斩击·蓄力断尾',
    styleDesc: '极高单发动作值，蓄力重斩极易断尾与撕开伤口',
  },
  longsword: {
    name: '太刀',
    damageType: 'slash',
    tag: '斩击·居合登龙',
    styleDesc: '居合升刃，登龙降刃。保红刃持续连斩或在倒地时集中爆发。',
  },
  sns: {
    name: '单手剑',
    damageType: 'slash',
    tag: '斩击·攻守兼备',
    styleDesc: '出手极快兼顾防御，适合连击/锁刃刺击/盾反稳挂',
  },
  dual_blades: {
    name: '双剑',
    damageType: 'slash',
    tag: '斩击·属性极速',
    styleDesc: '超高频连击触发属性强化、会心击【属性】与加速再生',
  },
  hammer: {
    name: '大锤',
    damageType: 'blunt',
    tag: '打击·气绝破甲',
    styleDesc: '专精打击肉质与头部气绝(KO)，频繁将怪物砸晕倒地',
  },
  heavy_bowgun: {
    name: '重弩',
    damageType: 'ammo',
    tag: '弹药·远程压制',
    styleDesc: '远程减免怪物近战伤害18%，专打弹肉质与属性贯通',
  },
  insect_glaive: {
    name: '操虫棍',
    damageType: 'slash',
    tag: '斩击·三灯飞天螺旋',
    styleDesc: '猎虫采集红/白/橙三灯全面强化，满灯释放飞天螺旋斩并闪避地面攻势',
  },
  hunting_horn: { name: '狩猎笛', damageType: 'blunt', tag: '演奏', styleDesc: '四音奏响战歌，提升猎人与同伴伤害' },
  lance: { name: '长枪', damageType: 'slash', tag: '精准格挡', styleDesc: '持盾三连刺，精准防御后强化反击' },
  gunlance: { name: '铳枪', damageType: 'slash', tag: '炮击', styleDesc: '装填后全弹发射，周期性使用龙击炮' },
  switch_axe: { name: '斩斧', damageType: 'slash', tag: '剑斧变形', styleDesc: '斧形态充能，剑形态引爆属性解放' },
  charge_blade: { name: '盾斧', damageType: 'slash', tag: '蓄瓶', styleDesc: '蓄瓶强化盾牌，再释放超高出力' },
  light_bowgun: { name: '轻弩', damageType: 'ammo', tag: '速射', styleDesc: '四发弹匣，末弹速射后装填，滑步回避' },
  bow: { name: '弓', damageType: 'ammo', tag: '蓄力', styleDesc: '以追踪箭标记目标，蓄满射出龙之箭' },
};

// 三轨数值预算（对齐《怪猎》正统取舍）：
// 1. 纯物理（缠蛙/辟兽/护辟/暗器蛸）：同阶最高面板(+20~+38 Raw)，无抗性短板；
// 2. 异常状态（毒/麻痹/爆破/睡眠）：牺牲基础面板(-12~-24 Raw)换取控场/固伤/2×眠斩；
// 3. 五属性（火/水/雷/冰/龙）：中高面板+属性特化，克制弱点倍率爆发、打高抗吃亏。
type Series = [prefix: string, raw: number, affinity: number, element: ElementType, value: number,
  main: string, secondary: string, skill: SkillId, defense: number];
const series: Record<string, Series> = {
  hope: ['希望', 88, 0, 'none', 0, 'earth_crystal', 'monster_bone_s', 'attack_boost', 6],
  chatacabra: ['缠蛙砂岩', 124, 0, 'none', 0, 'chatacabra_hide', 'chatacabra_jaw', 'defense_boost', 18],
  quematrice: ['炎尾烈焰', 114, 5, 'fire', 160, 'quematrice_scale', 'quematrice_igniter', 'attack_boost', 22],
  balahara: ['沙海涡流', 126, 5, 'water', 195, 'balahara_shell', 'balahara_pearl', 'element_boost', 28],
  doshaguma: ['辟兽刚颚', 158, -5, 'none', 0, 'doshaguma_fur', 'doshaguma_fang', 'counterstrike', 36],
  lala_barina: ['刺花蔷薇', 120, 20, 'none', 0, 'lala_barina_floret', 'scarlet_amber', 'critical_eye', 34],
  rey_dau: ['煌雷苍鸣', 152, 10, 'thunder', 260, 'rey_dau_scale', 'rey_dau_plate', 'crit_element', 44],
  rompopolo: ['沼喷蚀雾', 148, 5, 'none', 0, 'rompopolo_hide', 'dragonite_ore', 'burst', 46],
  uth_duna: ['波衣激流', 158, 5, 'water', 290, 'uth_duna_scale', 'uth_duna_gem', 'element_boost', 50],
  ajarakan: ['赫猿熔拳', 156, 5, 'none', 0, 'ajarakan_carapace', 'oil_sludge_core', 'partbreaker', 52],
  nu_udra: ['狱焰黑炎', 168, 5, 'fire', 330, 'nu_udra_tentacle', 'nu_udra_gem', 'resentment', 55],
  hirabami: ['风铗寒羽', 170, 15, 'ice', 270, 'hirabami_membrane', 'frost_crystal', 'focus', 56],
  gore: ['黑蚀黯影', 178, 25, 'dragon', 280, 'gore_scale', 'gore_feeler', 'critical_boost', 59],
  jin_dahaad: ['冻峰绝寒', 186, 0, 'ice', 360, 'jin_dahaad_plate', 'jin_dahaad_gem', 'agitator', 63],
  arkveld: ['锁刃孤影', 192, 5, 'dragon', 320, 'arkveld_chainblade', 'arkveld_gem', 'flayer', 65],
  congalala: ['桃毛狂野', 116, 5, 'none', 0, 'congalala_pelt', 'congalala_claw', 'health_boost', 26],
  gypceros: ['毒怪闪光', 118, 5, 'none', 0, 'gypceros_hide', 'gypceros_crest', 'defense_boost', 28],
  yian_kut_ku: ['怪鸟烈焰', 136, 5, 'fire', 200, 'kut_ku_scale', 'kut_ku_ear', 'element_boost', 34],
  rathian: ['雌火翠毒', 132, 10, 'none', 0, 'rathian_scale', 'rathian_spike', 'health_boost', 38],
  nerscylla: ['影蛛寒螯', 138, 20, 'none', 0, 'nerscylla_shell', 'nerscylla_claw', 'critical_eye', 42],
  rathalos: ['火龙苍炎', 166, 15, 'fire', 300, 'rathalos_scale', 'rathalos_ruby', 'critical_boost', 52],
  gravios: ['铠龙熔岩', 166, -10, 'none', 0, 'gravios_carapace', 'gravios_medulla', 'defense_boost', 58],
  blangonga: ['雪狮冰牙', 172, 5, 'ice', 310, 'blangonga_pelt', 'blangonga_fang', 'agitator', 55],
  guardian_doshaguma: ['护辟苍力', 186, -5, 'none', 0, 'g_doshaguma_fur', 'g_doshaguma_fang', 'counterstrike', 52],
  guardian_rathalos: ['护火白炎', 172, 15, 'fire', 320, 'g_rathalos_scale', 'g_rathalos_plate', 'weakness_exploit', 56],
  guardian_ebony_odogaron: ['护凶暗爪', 176, 20, 'dragon', 300, 'g_ebony_sinew', 'g_ebony_gem', 'burst', 58],
  guardian_fulgur_anjanath: ['护雷苍颚', 180, 15, 'thunder', 320, 'g_fulgur_pelt', 'g_fulgur_gem', 'maximum_might', 60],
  xu_wu: ['暗器金刃', 202, 15, 'none', 0, 'xu_wu_hide', 'xu_wu_fang', 'attack_boost', 60],
  guardian_arkveld: ['护锁白垩', 190, 5, 'dragon', 340, 'g_arkveld_scale', 'g_arkveld_gem', 'flayer', 64],
  zoh_shia: ['白炽圣光', 198, 10, 'dragon', 360, 'zoh_shia_crystal', 'zoh_shia_gem', 'agitator', 68],
};

/** Authentic MH Wilds Status Ailment Weapon Lines (Poison / Paralysis / Blast / Sleep) */
const SERIES_STATUS: Partial<Record<string, [StatusType, number]>> = {
  lala_barina: ['paralysis', 240],
  gypceros: ['poison', 240],
  rompopolo: ['poison', 280],
  rathian: ['poison', 260],
  congalala: ['blast', 200],
  ajarakan: ['blast', 300],
  gravios: ['blast', 290],
  nerscylla: ['sleep', 250],
};

export const SERIES = Object.entries(series)
  .map(([key, row]) => {
    const [prefix, trueRaw, affinity, element, elementValue, main, secondary, skill, defense] = row;
    const statusEntry = SERIES_STATUS[key];
    const status: StatusType = statusEntry?.[0] ?? 'none';
    const statusValue = statusEntry?.[1] ?? 0;
    const monster = MONSTERS[key === 'gore' ? 'gore_magala' : key];
    const unlockHr = monster?.unlockHr ?? 1;
    const hrMain = HR_MONSTER_MAT_MAP[main] ?? 'carbalite_ore';
    const rarity: WeaponDefinition['rarity'] = !monster ? 1 : unlockHr === 1 ? 2 : unlockHr <= 3 ? 3 : unlockHr <= 5 ? 4 : unlockHr <= 7 ? 5 : 6;
    const price = monster?.zennyReward ?? 0;
    return { key, prefix, trueRaw, affinity, element, elementValue, status, statusValue, main, hrMain, secondary, skill, defense,
      price, rarity, unlockHr, label: monster?.name ?? '希望' };
  })
  .sort((a, b) => a.unlockHr - b.unlockHr || a.defense - b.defense || a.trueRaw - b.trueRaw);

function hrOreForUnlock(unlockHr: number): string {
  if (unlockHr >= 7) return 'novacrystal';
  if (unlockHr >= 5) return 'fucium_ore';
  return 'carbalite_ore';
}

// 动作值按完整循环校准，破坏和断尾积蓄按攻击间隔折算。
type Profile = [suffix: string, ms: number, motion: number, wound: number, part: number, ko: number, tail: number, skill: SkillId];
const profiles: Record<WeaponType, Profile> = {
  longsword: ['ls', 1400, 35, 14, 13, 0, 19, 'critical_eye'],
  greatsword: ['gs', 2380, 55, 16, 19, 0, 20, 'focus'],
  sns: ['sns', 980, 30, 14, 12, 8, 14, 'burst'],
  dual_blades: ['db', 780, 19, 12, 11, 0, 15, 'burst'],
  hammer: ['hammer', 1950, 47, 14, 18, 23, 0, 'partbreaker'],
  hunting_horn: ['horn', 1710, 52, 13, 14, 18, 0, 'divine_blessing'],
  lance: ['lance', 1280, 35, 13, 14, 0, 16, 'defense_boost'],
  gunlance: ['gunlance', 1650, 42, 14, 19, 0, 11, 'partbreaker'],
  switch_axe: ['sa', 1450, 39, 15, 15, 0, 17, 'burst'],
  charge_blade: ['cb', 1520, 39, 14, 16, 8, 15, 'focus'],
  insect_glaive: ['glaive', 1150, 23, 13, 12, 0, 14, 'critical_eye'],
  light_bowgun: ['lbg', 850, 30, 14, 12, 0, 0, 'burst'],
  heavy_bowgun: ['hbg', 1580, 51, 15, 17, 0, 0, 'maximum_might'],
  bow: ['bow', 1180, 32, 16, 12, 0, 0, 'focus'],
};

const signature: Record<string, [string, WeaponDefinition['skills']]> = {
  hope_longsword: ['希望之刀 I', { critical_eye: 1 }],
  hope_greatsword: ['希望大剑 I', { focus: 1 }],
  hope_sns: ['希望之剑 I', { defense_boost: 1, botanist: 1 }],
  hope_dual_blades: ['希望双刃 I', { critical_eye: 1, burst: 1 }],
  hope_hammer: ['希望大锤 I', { partbreaker: 1 }],
  hope_hbg: ['希望重弩 I', { attack_boost: 1 }],
  hope_glaive: ['希望长棍 I', { critical_eye: 1, focus: 1 }],
  quematrice_gs: ['炎尾烈焰大剑', { focus: 1, attack_boost: 1 }],
  balahara_db: ['沙海螺旋水双刃', { element_boost: 1, crit_element: 1 }],
  lala_barina_sns: ['刺花蔷薇刺剑', { critical_eye: 2, critical_boost: 1 }],
  doshaguma_hammer: ['辟兽刚颚重锤', { counterstrike: 1, partbreaker: 1 }],
  rey_dau_ls: ['煌雷苍鸣太刀', { crit_element: 2, focus: 1 }],
  uth_duna_hbg: ['波衣激流重弩', { element_boost: 2, burst: 1 }],
  nu_udra_db: ['黑炎狱焰双刃', { resentment: 2, crit_element: 1 }],
  gore_ls: ['黑蚀黯影太刀', { critical_boost: 2, antivirus: 1 }],
  jin_dahaad_gs: ['冻峰绝寒巨剑', { focus: 2, counterstrike: 1 }],
  arkveld_ls: ['锁刃孤影太刀', { flayer: 2, critical_boost: 2 }],
  arkveld_hammer: ['锁刃破界战锤', { partbreaker: 2, attack_boost: 2 }],
  lala_barina_glaive: ['刺花蔷薇虫棍', { burst: 2, critical_eye: 2 }],
  gore_glaive: ['黑蚀黯穹操虫棍', { critical_boost: 2, antivirus: 1 }],
  arkveld_glaive: ['锁刃苍空操虫棍', { flayer: 2, partbreaker: 2 }],
};

export const WEAPON_LIST: WeaponDefinition[] = SERIES.flatMap((s) =>
  (Object.keys(profiles) as WeaponType[]).flatMap((type): WeaponDefinition[] => {
    const [suffix, attackIntervalMs, motionValue, wound, part, ko, tail, skill] = profiles[type];
    const meta = WEAPON_TYPE_META[type];
    const initial = s.key === 'hope';
    const id = s.key + '_' + (initial && ['ls', 'db', 'gs'].includes(suffix) ? type : suffix);
    const power = (rate: number, rarityVal: number) =>
      Math.round(rate * attackIntervalMs / 1000 * (1 + (rarityVal - 1) * .09));
    const lowSkills: Partial<Record<SkillId, number>> = { [s.skill]: s.rarity >= 4 ? 2 : 1 };
    if (s.rarity >= 3) lowSkills[skill] = (lowSkills[skill] ?? 0) + 1;

    // 1. Low-Rank weapon (forged strictly from Low-Rank materials during the Low-Rank campaign!)
    const lowCost = initial
      ? { zenny: 0, materials: {} }
      : {
          zenny: Math.round(s.price * 3.0),
          materials: { [s.main]: 8 + s.rarity * 2, [s.secondary]: s.rarity >= 3 ? 2 : 1 },
        };
    const lowWeapon: WeaponDefinition = {
      id,
      type,
      series: s.key,
      rank: 'low',
      damageType: meta.damageType,
      name: signature[id]?.[0] ?? s.prefix + meta.name,
      trueRaw: s.trueRaw,
      affinity: s.affinity,
      element: s.element,
      elementValue: s.elementValue,
      status: s.status,
      statusValue: s.statusValue,
      rarity: s.rarity,
      unlockHr: s.unlockHr,
      sharpness: s.rarity >= 5 ? 'blue' : 'green',
      motionValue,
      attackIntervalMs,
      woundPower: power(wound, s.rarity),
      partBreakPower: power(part, s.rarity),
      koPower: power(ko, s.rarity),
      tailSeverPower: power(tail, s.rarity),
      skills: signature[id]?.[1] ?? lowSkills,
      craftCost: lowCost,
      description: `下位 · ${s.label}系列 · ${meta.styleDesc}`,
    };

    // 2. High-Rank weapon (`*_hr_*`, unlocked upon clearing Low-Rank final boss Zoh Shia!)
    const hrUnlock = Math.max(4, s.unlockHr);
    const hrRarity = Math.min(6, Math.max(4, s.rarity + 1)) as WeaponDefinition['rarity'];
    const hrSkills: Partial<Record<SkillId, number>> = {
      ...(signature[id]?.[1] ?? lowSkills),
    };
    hrSkills[s.skill] = Math.min(3, Math.max(2, hrSkills[s.skill] ?? 2));
    if (!hrSkills[skill]) hrSkills[skill] = hrRarity >= 5 ? 2 : 1;

    const hrMaterials: Record<string, number> = initial
      ? { carbalite_ore: 12, monster_keenbone: 8 }
      : {
          [s.hrMain]: 12 + hrRarity * 3,
          [hrOreForUnlock(hrUnlock)]: 8 + hrRarity,
          ...(hrUnlock >= 5 ? { monster_hardbone: 6, hunter_symbol_s: 3 } : { monster_keenbone: 8 }),
          [s.secondary]: hrRarity >= 5 ? 3 : 2,
        };
    const hrCost: WeaponDefinition['craftCost'] = {
      zenny: initial ? 3600 : Math.round(Math.max(3200, s.price * 4.2)),
      materials: hrMaterials,
    };
    const hrWeapon: WeaponDefinition = {
      id: `${s.key}_hr_${suffix}`,
      type,
      series: s.key,
      rank: 'high',
      damageType: meta.damageType,
      name: `${lowWeapon.name.replace(/ I$/, '')}·上位`,
      trueRaw: initial ? 158 : s.trueRaw + 40,
      affinity: Math.min(35, s.affinity + 5),
      element: s.element,
      elementValue: s.elementValue > 0 ? s.elementValue + 75 : 0,
      status: s.status,
      statusValue: s.statusValue > 0 ? s.statusValue + 75 : 0,
      rarity: hrRarity,
      unlockHr: hrUnlock,
      sharpness: hrRarity >= 6 ? 'white' : 'blue',
      motionValue,
      attackIntervalMs,
      woundPower: power(wound, hrRarity),
      partBreakPower: power(part, hrRarity),
      koPower: power(ko, hrRarity),
      tailSeverPower: power(tail, hrRarity),
      skills: hrSkills,
      craftCost: hrCost,
      description: `上位进阶 · ${s.label}上位素材锻造 · ${meta.styleDesc}`,
    };
    return [lowWeapon, hrWeapon];
  })
);
