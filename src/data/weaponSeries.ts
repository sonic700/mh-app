import type { ElementType, DamageType, GearRank, SkillId, WeaponDefinition, WeaponType } from '../types/game';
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

// 每一行代表同一批素材可打造的装备，装备解锁不能早于素材来源。
type Series = [prefix: string, raw: number, affinity: number, element: ElementType, value: number,
  main: string, secondary: string, skill: SkillId, defense: number];
const series: Record<string, Series> = {
  hope: ['希望', 88, 0, 'none', 0, 'earth_crystal', 'monster_bone_s', 'attack_boost', 6],
  chatacabra: ['缠蛙砂岩', 116, 0, 'none', 0, 'chatacabra_hide', 'chatacabra_jaw', 'defense_boost', 18],
  quematrice: ['炎尾烈焰', 114, 5, 'fire', 160, 'quematrice_scale', 'quematrice_igniter', 'attack_boost', 22],
  balahara: ['沙海涡流', 126, 5, 'water', 195, 'balahara_shell', 'balahara_pearl', 'element_boost', 28],
  doshaguma: ['辟兽刚颚', 142, 0, 'none', 0, 'doshaguma_fur', 'doshaguma_fang', 'counterstrike', 36],
  lala_barina: ['刺花蔷薇', 128, 20, 'none', 0, 'lala_barina_floret', 'scarlet_amber', 'critical_eye', 34],
  rey_dau: ['煌雷苍鸣', 156, 10, 'thunder', 290, 'rey_dau_scale', 'rey_dau_plate', 'crit_element', 59],
  rompopolo: ['沼喷蚀雾', 176, 5, 'none', 0, 'rompopolo_hide', 'dragonite_ore', 'burst', 62],
  uth_duna: ['波衣激流', 168, 5, 'water', 320, 'uth_duna_scale', 'uth_duna_gem', 'element_boost', 71],
  ajarakan: ['赫猿熔拳', 185, 0, 'fire', 240, 'ajarakan_carapace', 'oil_sludge_core', 'partbreaker', 75],
  nu_udra: ['狱焰黑炎', 181, 5, 'fire', 370, 'nu_udra_tentacle', 'nu_udra_gem', 'resentment', 80],
  hirabami: ['风铗寒羽', 183, 15, 'ice', 300, 'hirabami_membrane', 'frost_crystal', 'focus', 82],
  gore: ['黑蚀黯影', 194, 25, 'dragon', 310, 'gore_scale', 'gore_feeler', 'critical_boost', 87],
  jin_dahaad: ['冻峰绝寒', 209, 0, 'ice', 420, 'jin_dahaad_plate', 'jin_dahaad_gem', 'agitator', 96],
  arkveld: ['锁刃孤影', 218, 5, 'dragon', 360, 'arkveld_chainblade', 'arkveld_gem', 'flayer', 97],
  congalala: ['桃毛狂野', 130, 5, 'none', 0, 'congalala_pelt', 'congalala_claw', 'health_boost', 34],
  gypceros: ['毒怪闪光', 134, 5, 'none', 0, 'gypceros_hide', 'gypceros_crest', 'defense_boost', 36],
  yian_kut_ku: ['怪鸟烈焰', 142, 5, 'fire', 220, 'kut_ku_scale', 'kut_ku_ear', 'element_boost', 42],
  rathian: ['雌火翠毒', 148, 10, 'fire', 210, 'rathian_scale', 'rathian_spike', 'health_boost', 46],
  nerscylla: ['影蛛寒螯', 154, 20, 'none', 0, 'nerscylla_shell', 'nerscylla_claw', 'critical_eye', 50],
  rathalos: ['火龙苍炎', 178, 15, 'fire', 340, 'rathalos_scale', 'rathalos_ruby', 'critical_boost', 70],
  gravios: ['铠龙熔岩', 190, -5, 'fire', 290, 'gravios_carapace', 'gravios_medulla', 'defense_boost', 82],
  blangonga: ['雪狮冰牙', 186, 5, 'ice', 350, 'blangonga_pelt', 'blangonga_fang', 'agitator', 78],
  guardian_doshaguma: ['护辟苍力', 174, 0, 'none', 0, 'g_doshaguma_fur', 'g_doshaguma_fang', 'counterstrike', 72],
  guardian_rathalos: ['护火白炎', 188, 15, 'fire', 360, 'g_rathalos_scale', 'g_rathalos_plate', 'weakness_exploit', 78],
  guardian_ebony_odogaron: ['护凶暗爪', 192, 20, 'dragon', 330, 'g_ebony_sinew', 'g_ebony_gem', 'burst', 84],
  guardian_fulgur_anjanath: ['护雷苍颚', 196, 15, 'thunder', 360, 'g_fulgur_pelt', 'g_fulgur_gem', 'maximum_might', 86],
  xu_wu: ['暗器金刃', 200, 15, 'none', 0, 'xu_wu_hide', 'xu_wu_fang', 'attack_boost', 86],
  guardian_arkveld: ['护锁白垩', 214, 5, 'dragon', 390, 'g_arkveld_scale', 'g_arkveld_gem', 'flayer', 95],
  zoh_shia: ['白炽圣光', 224, 10, 'dragon', 410, 'zoh_shia_crystal', 'zoh_shia_gem', 'agitator', 100],
};

export const SERIES = Object.entries(series).map(([key, row]) => {
  const [prefix, trueRaw, affinity, element, elementValue, main, secondary, skill, defense] = row;
  const monster = MONSTERS[key === 'gore' ? 'gore_magala' : key];
  const unlockHr = monster?.unlockHr ?? 1;
  const rank: GearRank = unlockHr >= 4 ? 'high' : 'low';
  const hrMain = HR_MONSTER_MAT_MAP[main] ?? 'carbalite_ore';
  const rarity: WeaponDefinition['rarity'] = !monster ? 1 : unlockHr === 1 ? 2 : unlockHr === 2 ? 3 : unlockHr <= 4 ? 4 : unlockHr === 5 ? 5 : 6;
  const price = monster?.zennyReward ?? 0;
  return { key, prefix, trueRaw, affinity, element, elementValue, main, hrMain, secondary, skill, defense,
    price, rarity, unlockHr, rank, label: monster?.name ?? '希望' };
});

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
    const skills = { [s.skill]: s.rarity >= 4 ? 2 : 1 };
    if (s.rarity >= 3) skills[skill] = (skills[skill] ?? 0) + 1;

    const baseCost = initial
      ? { zenny: 0, materials: {} }
      : s.rank === 'high'
        ? {
            zenny: Math.round(s.price * 4.2),
            materials: {
              [s.hrMain]: 12 + s.rarity * 3,
              [hrOreForUnlock(s.unlockHr)]: 8 + s.rarity,
              ...(s.unlockHr >= 5 ? { monster_hardbone: 6, hunter_symbol_s: 3 } : { monster_keenbone: 8 }),
              [s.secondary]: s.rarity >= 5 ? 3 : 2,
            },
          }
        : {
            zenny: Math.round(s.price * 3.2),
            materials: { [s.main]: 8 + s.rarity * 2, [s.secondary]: s.rarity >= 3 ? 2 : 1 },
          };

    const baseWeapon: WeaponDefinition = {
      id,
      type,
      series: s.key,
      rank: s.rank,
      damageType: meta.damageType,
      name: signature[id]?.[0] ?? s.prefix + meta.name,
      trueRaw: s.trueRaw,
      affinity: s.affinity,
      element: s.element,
      elementValue: s.elementValue,
      rarity: s.rarity,
      unlockHr: s.unlockHr,
      sharpness: s.rarity >= 6 ? 'white' : s.rarity >= 4 ? 'blue' : 'green',
      motionValue,
      attackIntervalMs,
      woundPower: power(wound, s.rarity),
      partBreakPower: power(part, s.rarity),
      koPower: power(ko, s.rarity),
      tailSeverPower: power(tail, s.rarity),
      skills: signature[id]?.[1] ?? skills,
      craftCost: baseCost,
      description: `${s.rank === 'high' ? '上位' : '下位'} · ${s.label}系列 · ${meta.styleDesc}`,
    };

    if (s.rank === 'high') return [baseWeapon];

    // Authentic MH Wilds: every Low-Rank weapon series also has a High-Rank upgraded variant (`*_hr_*`)
    // forged strictly from High-Rank ores/bones & High-Rank monster materials (unlocks at HR 4+).
    const hrUnlock = s.unlockHr >= 3 ? 5 : 4;
    const hrRarity = Math.min(6, Math.max(4, s.rarity + 2)) as WeaponDefinition['rarity'];
    const hrSkills: Partial<Record<SkillId, number>> = {
      [s.skill]: 2,
      [skill]: hrRarity >= 5 ? 2 : 1,
    };
    const hrCost = initial
      ? { zenny: 3600, materials: { carbalite_ore: 12, monster_keenbone: 8 } }
      : {
          zenny: Math.round(Math.max(3200, s.price * 4.5)),
          materials: {
            [s.hrMain]: 14 + s.rarity * 3,
            [hrOreForUnlock(hrUnlock)]: 8,
            [s.secondary]: 2,
          },
        };
    const hrWeapon: WeaponDefinition = {
      id: `${s.key}_hr_${suffix}`,
      type,
      series: s.key,
      rank: 'high',
      damageType: meta.damageType,
      name: `${baseWeapon.name.replace(/ I$/, '')}·上位`,
      trueRaw: initial ? 158 : s.trueRaw + 36,
      affinity: Math.min(35, s.affinity + (initial ? 5 : 5)),
      element: s.element,
      elementValue: s.elementValue > 0 ? s.elementValue + 70 : 0,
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
    return [baseWeapon, hrWeapon];
  })
);
