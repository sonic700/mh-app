import type { ArmorDefinition, SetBonusId, SkillId } from '../types/game';
import { SERIES } from './weaponSeries';

const slots = ['helm', 'chest', 'arms', 'waist', 'legs'] as const;
const parts = ['头盔', '胸甲', '腕甲', '腰甲', '护腿'];
const specialties: Record<string, [string, ArmorDefinition['skills']]> = {
  hope_helm: ['希望头盔', { botanist: 1 }],
  hope_chest: ['希望战衣', { health_boost: 1 }],
  hope_arms: ['希望腕甲', { critical_eye: 1 }],
  hope_waist: ['希望腰带', { divine_blessing: 1 }],
  hope_legs: ['希望长靴', { defense_boost: 1 }],
  chatacabra_helm: ['缠蛙砂甲头盔', { health_boost: 1, defense_boost: 1 }],
  doshaguma_chest: ['辟兽刚毛重铠', { counterstrike: 1, attack_boost: 2 }],
  doshaguma_arms: ['辟兽裂爪腕甲', { resentment: 2, partbreaker: 1 }],
  balahara_waist: ['沙海螺壳腰甲', { maximum_might: 1, botanist: 1 }],
  lala_barina_legs: ['刺花绯舞胫甲', { critical_eye: 2, weakness_exploit: 1 }],
  rey_dau_helm: ['煌雷苍角头盔α', { weakness_exploit: 2, focus: 1 }],
  rey_dau_chest: ['煌雷翼甲胸铠α', { crit_element: 2, maximum_might: 1 }],
  rey_dau_arms: ['煌雷雷极腕甲α', { element_boost: 2, focus: 1 }],
  rey_dau_waist: ['煌雷苍鳞腰甲α', { agitator: 2, critical_eye: 1 }],
  uth_duna_chest: ['波衣水幕胸铠α', { health_boost: 2, divine_blessing: 2 }],
  uth_duna_legs: ['波衣激流护腿α', { defense_boost: 2, burst: 2 }],
  nu_udra_helm: ['狱焰黑炎面盔α', { resentment: 2, counterstrike: 1 }],
  nu_udra_chest: ['狱焰熔核重铠α', { resentment: 2, agitator: 2 }],
  nu_udra_arms: ['狱焰灼腕α', { counterstrike: 2, burst: 1 }],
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

// 固定各部位的技能预算，散搭同样可以获得副技能。
const sets: Record<string, [SetBonusId, SkillId[], ArmorDefinition['elementRes']]> = {
  chatacabra: ['chatacabra', ['health_boost','defense_boost','botanist','divine_blessing','health_boost'], { water: 2, thunder: -2 }],
  quematrice: ['quematrice', ['element_boost','attack_boost','focus','element_boost','critical_eye'], { fire: 3, water: -2 }],
  balahara: ['balahara', ['maximum_might','element_boost','crit_element','botanist','focus'], { water: 3, thunder: -2 }],
  doshaguma: ['doshaguma_might', ['attack_boost','counterstrike','resentment','health_boost','counterstrike'], { ice: 3, fire: -2 }],
  lala_barina: ['lala_barina', ['critical_eye','burst','critical_boost','weakness_exploit','critical_eye'], { thunder: 2, fire: -2 }],
  rey_dau: ['rey_dau_voltage', ['focus','crit_element','element_boost','agitator','maximum_might'], { thunder: 4, ice: -3 }],
  uth_duna: ['uth_duna', ['defense_boost','health_boost','divine_blessing','health_boost','burst'], { water: 4, thunder: -3 }],
  rompopolo: ['rompopolo', ['burst','agitator','partbreaker','attack_boost','adaptability'], { fire: 2, water: -2 }],
  ajarakan: ['ajarakan', ['partbreaker','attack_boost','partbreaker','agitator','focus'], { fire: 3, ice: -2 }],
  nu_udra: ['nu_udra_mutiny', [], { fire: 4, water: -3 }],
  hirabami: ['hirabami', ['critical_eye','focus','burst','crit_element','element_boost'], { ice: 3, fire: -3 }],
  jin_dahaad: ['jin_dahaad', ['defense_boost','adaptability','element_boost','health_boost','crit_element'], { ice: 4, fire: -3 }],
  gore: ['gore_eclipse', [], { dragon: 2, fire: -3 }],
  arkveld: ['arkveld_hunger', [], { dragon: -2, ice: 2 }],
};

export const ARMOR_PIECES = SERIES.flatMap((s) => slots.map((slot, i): ArmorDefinition => {
  const id = s.key + '_' + slot;
  const [setBonusId, skills, elementRes] = sets[s.key] ?? [undefined, [], {}];
  const primary = skills[i];
  const secondary: SkillId = primary === s.skill ? (i % 2 ? 'attack_boost' : 'critical_eye') : s.skill;
  const materials: Record<string, number> = {};
  if (s.price) {
    materials[s.main] = 2 + Math.floor(s.rarity / 2) + (slot === 'chest' ? 1 : 0);
    if (slot === 'chest' || (s.rarity >= 4 && slot === 'legs')) materials[s.secondary] = 1;
    if (id === 'gore_chest') materials.gore_nyctgem = 1;
    if (id === 'arkveld_waist') materials.tempered_badge = 1;
  }
  return {
    id, slot, setKey: s.key, setName: s.label + (s.price ? 'α' : '套'), setBonusId,
    name: specialties[id]?.[0] ?? s.prefix + parts[i] + 'α',
    defense: s.defense + [0, 4, -2, -2, 0][i], elementRes,
    skills: specialties[id]?.[1] ?? { [primary]: s.rarity >= 4 ? 2 : 1, [secondary]: 1 },
    rarity: s.rarity, unlockHr: s.unlockHr, craftCost: { materials, zenny: Math.round(s.price * (slot === 'chest' ? 1.2 : .95)) },
    description: s.label + '系列 · ' + parts[i],
  };
}));
