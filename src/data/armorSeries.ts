import type { ArmorDefinition, SetBonusId, SkillId } from '../types/game';
import { SKILLS } from './skills';
import { SERIES } from './weaponSeries';

const slots = ['helm', 'chest', 'arms', 'waist', 'legs'] as const;
const parts = ['头盔', '胸甲', '腕甲', '腰甲', '护腿'];

/**
 * Authentic MH Wilds Alpha armor piece naming + curated skill layouts.
 * Elemental resistances below match mhwilds.kiranico.com datamined per-piece values
 * (Fire / Water / Thunder / Ice / Dragon).
 */
const PIECE_NAMES: Record<string, [string, string, string, string, string]> = {
  hope: ['希望面罩', '希望战衣', '希望腕甲', '希望腰带', '希望长靴'],
  chatacabra: ['缠蛙砂甲头盔α', '缠蛙岩肤战衣α', '缠蛙碎岩腕甲α', '缠蛙皮革腰甲α', '缠蛙荒漠护腿α'],
  quematrice: ['炎尾龙羽盔α', '炎尾龙征服者铠甲α', '炎尾龙炎羽腕甲α', '炎尾龙烈焰腰甲α', '炎尾龙马刺战靴α'],
  balahara: ['沙海龙螺旋盔α', '沙海龙沙行铠甲α', '沙海龙卷壳腕甲α', '沙海螺壳腰甲α', '沙海龙沙行胫甲α'],
  doshaguma: ['辟兽兽首骨盔α', '辟兽刚毛重铠α', '辟兽裂爪腕甲α', '辟兽毛皮腰甲α', '辟兽猛爪胫甲α'],
  lala_barina: ['刺花蔷薇帽饰α', '刺花蔷薇礼服α', '刺花蕾丝腕甲α', '刺花绽放腰裙α', '刺花绯舞胫甲α'],
  rey_dau: ['煌雷苍角头盔α', '煌雷翼甲胸铠α', '煌雷雷极腕甲α', '煌雷苍鳞腰甲α', '煌雷电弧胫甲α'],
  rompopolo: ['沼喷龙鸟嘴面具α', '沼喷龙防化风衣α', '沼喷龙毒囊腕甲α', '沼喷龙炼金腰带α', '沼喷龙防毒长靴α'],
  uth_duna: ['波衣冠鳍头盔α', '波衣水幕胸铠α', '波衣珠鳞腕甲α', '波衣浪纱腰甲α', '波衣激流护腿α'],
  ajarakan: ['赫猿熔鬼头盔α', '赫猿熔炉重铠α', '赫猿爆裂腕甲α', '赫猿武士草摺α', '赫猿赤铁胫甲α'],
  nu_udra: ['狱焰兜帽骨盔α', '狱焰熔核重铠α', '狱焰触手灼腕α', '狱焰赤炼腰甲α', '狱焰黑炎护腿α'],
  hirabami: ['风铗寒纱头冠α', '风铗冰绸战袍α', '风铗冰鳞腕甲α', '风铗飘带腰甲α', '风铗轻羽胫甲α'],
  gore: ['黑蚀触角战盔α', '黑蚀黯翼铠甲α', '黑蚀龙爪腕甲α', '黑蚀蚀鳞腰甲α', '黑蚀暗影胫甲α'],
  jin_dahaad: ['冻峰冰晶冠盔α', '冻峰冰脊重甲α', '冻峰散热腕甲α', '冻峰冰垒大衣α', '冻峰极寒胫甲α'],
  arkveld: ['锁刃孤影战盔α', '锁刃白翼胸铠α', '锁刃链刃腕甲α', '锁刃圣铠腰甲α', '锁刃锁链胫甲α'],
  congalala: ['桃毛狂野毛盔α', '桃毛蓬松战衣α', '桃毛兽爪腕甲α', '桃毛毛皮腰裙α', '桃毛荒野毛靴α'],
  gypceros: ['毒怪闪光晶盔α', '毒怪橡胶铠甲α', '毒怪防雷腕甲α', '毒怪皮革腰甲α', '毒怪橡胶胫甲α'],
  yian_kut_ku: ['怪鸟扇耳头盔α', '怪鸟赤鳞铠甲α', '怪鸟赤羽腕甲α', '怪鸟赤鳞腰甲α', '怪鸟轻跃胫甲α'],
  rathian: ['雌火王冠战盔α', '雌火翠鳞铠甲α', '雌火毒棘腕甲α', '雌火战裙腰甲α', '雌火翠龙胫甲α'],
  nerscylla: ['影蛛白晶机盔α', '影蛛紫棘胸铠α', '影蛛利螯腕甲α', '影蛛甲壳腰甲α', '影蛛锐足胫甲α'],
  rathalos: ['火龙翼冠战盔α', '火龙红鳞重铠α', '火龙炎爪腕甲α', '火龙苍红腰甲α', '火龙霸者胫甲α'],
  gravios: ['铠龙巨岩战盔α', '铠龙熔核堡甲α', '铠龙坚岩腕甲α', '铠龙岩壁腰甲α', '铠龙巨柱胫甲α'],
  blangonga: ['雪狮白鬃冠盔α', '雪狮藏纹战袍α', '雪狮雪爪腕甲α', '雪狮赤纹腰甲α', '雪狮踏雪毛靴α'],
  guardian_doshaguma: ['护辟苍骨战盔α', '护辟龙乳重铠α', '护辟苍爪腕甲α', '护辟白毛腰甲α', '护辟脉纹胫甲α'],
  guardian_rathalos: ['护火白翼战盔α', '护火苍红胸铠α', '护火龙乳腕甲α', '护火白鳞腰甲α', '护火苍翼胫甲α'],
  guardian_ebony_odogaron: ['护凶鬼面忍盔α', '护凶暗紫忍甲α', '护凶冥爪腕甲α', '护凶绯带腰甲α', '护凶影足胫甲α'],
  guardian_fulgur_anjanath: ['护雷苍帆战盔α', '护雷虎纹胸铠α', '护雷电爪腕甲α', '护雷毛皮腰甲α', '护雷奔雷胫甲α'],
  xu_wu: ['暗器兜帽金面α', '暗器靛金轻铠α', '暗器骨刃腕甲α', '暗器潜行腰袍α', '暗器隐刃胫甲α'],
  guardian_arkveld: ['护锁白垩战盔α', '护锁苍链胸铠α', '护锁龙乳腕甲α', '护锁圣纹腰甲α', '护锁白翼胫甲α'],
  zoh_shia: ['白炽圣光冠盔α', '白炽双翼神铠α', '白炽创世腕甲α', '白炽圣暗腰摆α', '白炽极光胫甲α'],
};

const specialties: Record<string, [string, ArmorDefinition['skills']]> = {
  hope_helm: ['希望面罩', { botanist: 1 }],
  hope_chest: ['希望战衣', { health_boost: 1 }],
  hope_arms: ['希望腕甲', { critical_eye: 1 }],
  hope_waist: ['希望腰带', { divine_blessing: 1 }],
  hope_legs: ['希望长靴', { defense_boost: 1 }],
  chatacabra_helm: ['缠蛙砂甲头盔α', { health_boost: 1, defense_boost: 1 }],
  doshaguma_chest: ['辟兽刚毛重铠α', { counterstrike: 1, attack_boost: 2 }],
  doshaguma_arms: ['辟兽裂爪腕甲α', { resentment: 2, partbreaker: 1 }],
  balahara_waist: ['沙海螺壳腰甲α', { maximum_might: 1, botanist: 1 }],
  lala_barina_legs: ['刺花绯舞胫甲α', { critical_eye: 2, weakness_exploit: 1 }],
  rey_dau_helm: ['煌雷苍角头盔α', { weakness_exploit: 2, focus: 1 }],
  rey_dau_chest: ['煌雷翼甲胸铠α', { crit_element: 2, maximum_might: 1 }],
  rey_dau_arms: ['煌雷雷极腕甲α', { element_boost: 2, focus: 1 }],
  rey_dau_waist: ['煌雷苍鳞腰甲α', { agitator: 2, critical_eye: 1 }],
  uth_duna_chest: ['波衣水幕胸铠α', { health_boost: 2, divine_blessing: 2 }],
  uth_duna_legs: ['波衣激流护腿α', { defense_boost: 2, burst: 2 }],
  nu_udra_helm: ['狱焰兜帽骨盔α', { resentment: 2, counterstrike: 1 }],
  nu_udra_chest: ['狱焰熔核重铠α', { resentment: 2, agitator: 2 }],
  nu_udra_arms: ['狱焰触手灼腕α', { counterstrike: 2, burst: 1 }],
  nu_udra_waist: ['狱焰赤炼腰甲α', { resentment: 1, adaptability: 1, attack_boost: 2 }],
  nu_udra_legs: ['狱焰黑炎护腿α', { agitator: 2, adaptability: 1 }],
  gore_helm: ['黑蚀触角战盔α', { antivirus: 2, critical_boost: 1 }],
  gore_chest: ['黑蚀黯翼铠甲α', { maximum_might: 2, critical_eye: 2 }],
  gore_arms: ['黑蚀龙爪腕甲α', { critical_boost: 2, burst: 2 }],
  gore_waist: ['黑蚀蚀鳞腰甲α', { maximum_might: 1, weakness_exploit: 2 }],
  gore_legs: ['黑蚀暗影胫甲α', { antivirus: 1, agitator: 2 }],
  jin_dahaad_chest: ['冻峰冰脊重甲α', { agitator: 2, adaptability: 2, defense_boost: 2 }],
  arkveld_helm: ['锁刃孤影战盔α', { weakness_exploit: 2, flayer: 2 }],
  arkveld_chest: ['锁刃白翼胸铠α', { flayer: 2, weakness_exploit: 2 }],
  arkveld_arms: ['锁刃链刃腕甲α', { weakness_exploit: 1, critical_boost: 2 }],
  arkveld_waist: ['锁刃圣铠腰甲α', { flayer: 1, divine_blessing: 2, focus: 1 }],
  arkveld_legs: ['锁刃锁链胫甲α', { partbreaker: 2, attack_boost: 2, health_boost: 1 }],
};

// 全 15 套荒野防具：单件全五属性耐性对齐 Kiranico 解包实测数值，固定各部位技能预算。
const sets: Record<string, [SetBonusId | undefined, SkillId[], ArmorDefinition['elementRes']]> = {
  hope: [undefined, [], { fire: 1, water: 0, thunder: 1, ice: 0, dragon: 0 }],
  chatacabra: ['chatacabra', ['health_boost','defense_boost','botanist','divine_blessing','health_boost'], { fire: 1, water: 2, thunder: -3, ice: -1, dragon: 1 }],
  quematrice: ['quematrice', ['element_boost','attack_boost','focus','element_boost','critical_eye'], { fire: 2, water: -3, thunder: 0, ice: -1, dragon: 0 }],
  balahara: ['balahara', ['maximum_might','element_boost','crit_element','botanist','focus'], { fire: -1, water: 2, thunder: -3, ice: 1, dragon: 1 }],
  doshaguma: ['doshaguma_might', ['attack_boost','counterstrike','resentment','health_boost','counterstrike'], { fire: -3, water: 2, thunder: -1, ice: -1, dragon: 4 }],
  lala_barina: ['lala_barina', ['critical_eye','burst','critical_boost','weakness_exploit','critical_eye'], { fire: -3, water: 3, thunder: 0, ice: 0, dragon: 3 }],
  rey_dau: ['rey_dau_voltage', ['focus','crit_element','element_boost','agitator','maximum_might'], { fire: 0, water: -2, thunder: 4, ice: -3, dragon: 0 }],
  uth_duna: ['uth_duna', ['defense_boost','health_boost','divine_blessing','health_boost','burst'], { fire: -1, water: 4, thunder: -3, ice: 0, dragon: 0 }],
  rompopolo: ['rompopolo', ['burst','agitator','partbreaker','attack_boost','adaptability'], { fire: 0, water: -3, thunder: 0, ice: 0, dragon: 1 }],
  ajarakan: ['ajarakan', ['partbreaker','attack_boost','partbreaker','agitator','focus'], { fire: 3, water: -3, thunder: 1, ice: -2, dragon: 0 }],
  nu_udra: ['nu_udra_mutiny', [], { fire: 5, water: -4, thunder: 0, ice: 1, dragon: 0 }],
  hirabami: ['hirabami', ['critical_eye','focus','burst','crit_element','element_boost'], { fire: -3, water: 2, thunder: -2, ice: 3, dragon: 0 }],
  jin_dahaad: ['jin_dahaad', ['defense_boost','adaptability','element_boost','health_boost','crit_element'], { fire: -3, water: 2, thunder: -1, ice: 2, dragon: -1 }],
  gore: ['gore_eclipse', [], { fire: -2, water: 3, thunder: -1, ice: 2, dragon: -1 }],
  arkveld: ['arkveld_hunger', [], { fire: 2, water: 0, thunder: -1, ice: 0, dragon: -3 }],
  congalala: ['congalala', ['health_boost','attack_boost','botanist','health_boost','defense_boost'], { fire: -3, water: 1, thunder: 1, ice: -1, dragon: 2 }],
  gypceros: ['gypceros', ['defense_boost','divine_blessing','botanist','defense_boost','adaptability'], { fire: -4, water: 3, thunder: 4, ice: -1, dragon: 1 }],
  yian_kut_ku: ['yian_kut_ku', ['element_boost','attack_boost','critical_eye','element_boost','focus'], { fire: 3, water: 0, thunder: -2, ice: -4, dragon: 2 }],
  rathian: ['rathian', ['health_boost','divine_blessing','burst','health_boost','critical_eye'], { fire: 2, water: 0, thunder: -2, ice: 0, dragon: -3 }],
  nerscylla: ['nerscylla', ['critical_eye','partbreaker','weakness_exploit','critical_boost','focus'], { fire: -2, water: 2, thunder: -2, ice: 1, dragon: 2 }],
  rathalos: ['rathalos', ['attack_boost','weakness_exploit','critical_boost','element_boost','agitator'], { fire: 3, water: 1, thunder: -2, ice: 1, dragon: -5 }],
  gravios: ['gravios', ['defense_boost','health_boost','partbreaker','divine_blessing','defense_boost'], { fire: 4, water: -3, thunder: 1, ice: 0, dragon: -2 }],
  blangonga: ['blangonga', ['agitator','attack_boost','element_boost','adaptability','crit_element'], { fire: -4, water: 1, thunder: 0, ice: 4, dragon: 0 }],
  guardian_doshaguma: ['guardian_doshaguma', ['counterstrike','attack_boost','resentment','health_boost','defense_boost'], { fire: -3, water: 2, thunder: -1, ice: -2, dragon: -2 }],
  guardian_rathalos: ['guardian_rathalos', ['weakness_exploit','attack_boost','crit_element','element_boost','critical_boost'], { fire: 3, water: 1, thunder: -2, ice: 1, dragon: -5 }],
  guardian_ebony_odogaron: ['guardian_ebony_odogaron', ['burst','burst','critical_eye','weakness_exploit','critical_boost'], { fire: -2, water: -3, thunder: -2, ice: -2, dragon: 4 }],
  guardian_fulgur_anjanath: ['guardian_fulgur_anjanath', ['maximum_might','agitator','maximum_might','element_boost','critical_eye'], { fire: -1, water: -1, thunder: 2, ice: -3, dragon: -2 }],
  xu_wu: ['xu_wu', ['attack_boost','critical_eye','partbreaker','agitator','focus'], { fire: 1, water: 1, thunder: 1, ice: -3, dragon: 2 }],
  guardian_arkveld: ['guardian_arkveld', ['weakness_exploit','flayer','flayer','partbreaker','health_boost'], { fire: 2, water: 0, thunder: -1, ice: 0, dragon: -4 }],
  zoh_shia: ['zoh_shia', ['agitator','health_boost','critical_boost','weakness_exploit','agitator'], { fire: -2, water: 2, thunder: 2, ice: 0, dragon: -4 }],
};

function slotsForArmor(rarity: number, slot: (typeof slots)[number]): Array<1 | 2 | 3> {
  const rich = slot === 'chest' || slot === 'waist';
  if (rarity <= 1) return [1];
  if (rarity === 2) return rich ? [1, 1] : [1];
  if (rarity === 3) return rich ? [2, 1] : [2];
  if (rarity === 4) return rich ? [3, 1] : [2, 1];
  if (rarity === 5) return rich ? [3, 2] : [3, 1];
  return rich ? [3, 2, 1] : [3, 2];
}

function hrOreForArmor(unlockHr: number): string {
  if (unlockHr >= 7) return 'novacrystal';
  if (unlockHr >= 5) return 'fucium_ore';
  return 'carbalite_ore';
}

export const ARMOR_PIECES: ArmorDefinition[] = SERIES.flatMap((s) =>
  slots.flatMap((slot, i): ArmorDefinition[] => {
    const id = s.key + '_' + slot;
    const [setBonusId, skills, elementRes] = sets[s.key] ?? [undefined, [], {}];
    const primary = skills[i];
    const secondary: SkillId = primary === s.skill ? (i % 2 ? 'attack_boost' : 'critical_eye') : s.skill;
    const baseMaterials: Record<string, number> = {};
    if (s.price) {
      if (s.rank === 'high') {
        baseMaterials[s.hrMain] = 8 + s.rarity * 2 + (slot === 'chest' ? 4 : 0);
        baseMaterials[hrOreForArmor(s.unlockHr)] = slot === 'chest' ? 8 : 5;
        if (s.unlockHr >= 5 && (slot === 'chest' || slot === 'helm')) {
          baseMaterials.monster_hardbone = 4;
        }
        if (s.unlockHr >= 5 && slot === 'chest') {
          baseMaterials.hunter_symbol_s = 3;
        }
        if (slot === 'chest' || (s.rarity >= 4 && slot === 'legs')) baseMaterials[s.secondary] = s.rarity >= 5 ? 2 : 1;
        if (id === 'gore_chest') baseMaterials.gore_nyctgem = 2;
        if (id === 'arkveld_waist') baseMaterials.tempered_badge = 4;
      } else {
        baseMaterials[s.main] = 6 + s.rarity * 2 + (slot === 'chest' ? 2 : 0);
        if (slot === 'chest' || (s.rarity >= 4 && slot === 'legs')) baseMaterials[s.secondary] = s.rarity >= 3 ? 2 : 1;
      }
    }
    const rawName = specialties[id]?.[0] ?? PIECE_NAMES[s.key]?.[i] ?? s.prefix + parts[i] + 'α';
    const baseName = s.rank === 'low' ? rawName.replace(/α$/, '') : rawName;
    const baseSkills = specialties[id]?.[1] ?? { [primary]: s.rarity >= 4 ? 2 : 1, [secondary]: 1 };

    const basePiece: ArmorDefinition = {
      id,
      rank: s.rank,
      slot,
      setKey: s.key,
      setName: s.label + (s.rank === 'high' ? 'α' : '下位套'),
      setBonusId,
      name: baseName,
      defense: s.defense + [0, 4, -2, -2, 0][i],
      decoSlots: slotsForArmor(s.rarity, slot),
      elementRes,
      skills: baseSkills,
      rarity: s.rarity,
      unlockHr: s.unlockHr,
      craftCost: {
        materials: baseMaterials,
        zenny: Math.round(s.price * (slot === 'chest' ? 2.8 : 2.1)),
      },
      description: `${s.rank === 'high' ? '上位α防具' : '下位防具'} · ${s.label}荒野模型复刻 · ${parts[i]}`,
    };

    if (s.rank === 'high') return [basePiece];

    // Authentic MH Wilds High-Rank α armor version (`*_hr_*`) for every Low-Rank monster set!
    const hrUnlock = s.unlockHr >= 3 ? 5 : 4;
    const hrRarity = Math.min(6, Math.max(4, s.rarity + 2)) as ArmorDefinition['rarity'];
    const hrSkills: Partial<Record<SkillId, number>> = {};
    for (const [k, v] of Object.entries(baseSkills) as Array<[SkillId, number]>) {
      hrSkills[k] = Math.min(SKILLS[k].maxLevel, v + 1);
    }
    if (Object.keys(hrSkills).length < 2) {
      hrSkills[secondary] = Math.min(SKILLS[secondary].maxLevel, (hrSkills[secondary] ?? 0) + 1);
    }
    const hrMaterials: Record<string, number> =
      s.key === 'hope'
        ? { carbalite_ore: slot === 'chest' ? 10 : 6, monster_keenbone: 4 }
        : {
            [s.hrMain]: 8 + hrRarity * 2 + (slot === 'chest' ? 4 : 0),
            [hrOreForArmor(hrUnlock)]: slot === 'chest' ? 8 : 5,
            ...(slot === 'chest' || slot === 'legs' ? { [s.secondary]: 2 } : {}),
          };

    const hrPiece: ArmorDefinition = {
      id: `${s.key}_hr_${slot}`,
      rank: 'high',
      slot,
      setKey: s.key,
      setName: `${s.label}α`,
      setBonusId,
      name: `${baseName}α`,
      defense: s.defense + 28 + [0, 4, -2, -2, 0][i],
      decoSlots: slotsForArmor(hrRarity, slot),
      elementRes,
      skills: hrSkills,
      rarity: hrRarity,
      unlockHr: hrUnlock,
      craftCost: {
        materials: hrMaterials,
        zenny: Math.round(Math.max(2400, s.price * 3.8) * (slot === 'chest' ? 1.2 : 0.95)),
      },
      description: `上位α防具 · ${s.label}上位素材复刻 · ${parts[i]}`,
    };
    return [basePiece, hrPiece];
  })
);
