import type { MonsterDefinition, TargetPart } from '../types/game';

// 相对原有斩、打、弹弱点肉质的系数；失衡按有效攻击秒计。零表示没有可独立瞄准的该部位。
type Anatomy = [head: number, legs: number, tail: number, body: number, armor: number, seconds: number];
const anatomy: Record<string, Anatomy> = {
  chatacabra: [1, .84, 0, .75, 1, 3.6],
  quematrice: [.95, .78, 1, .74, .92, 4.2],
  balahara: [1, .69, .83, .79, .88, 5.5],
  doshaguma: [.95, .84, 0, 1, .8, 5],
  lala_barina: [.92, .87, 0, 1, .85, 4.7],
  rey_dau: [1, .72, .85, .78, .98, 7],
  uth_duna: [.88, .77, .8, 1, .9, 7.5],
  rompopolo: [.87, .8, .89, 1, .9, 6.4],
  ajarakan: [.91, .82, .75, .78, 1, 7.3],
  nu_udra: [.9, .86, .83, .74, 1, 8.5],
  hirabami: [.93, 0, 0, .78, 1, 0],
  jin_dahaad: [.9, .73, .81, .8, 1, 10],
  gore_magala: [1, .76, .84, .73, .96, 9.5],
  arkveld: [.92, .77, .81, .76, 1, 10.5],
  congalala: [1, .84, 0, .78, .92, 4.4],
  gypceros: [.96, .82, 0, .76, 1, 4.6],
  yian_kut_ku: [1, .8, 0, .76, .95, 5.0],
  rathian: [1, .78, .88, .75, .94, 5.8],
  nerscylla: [.92, .85, 0, .82, 1, 5.6],
  rathalos: [1, .74, .86, .74, .96, 7.2],
  gravios: [.84, .76, .78, 1, 1, 8.6],
  blangonga: [1, .82, 0, .77, .94, 7.0],
  guardian_doshaguma: [.95, .84, 0, 1, .85, 6.8],
  guardian_rathalos: [1, .75, .86, .75, .96, 7.8],
  guardian_ebony_odogaron: [1, .82, .88, .76, .95, 7.6],
  guardian_fulgur_anjanath: [1, .78, .82, .76, .96, 8.2],
  xu_wu: [.92, .86, .84, .78, 1, 8.0],
  guardian_arkveld: [.93, .78, .82, .76, 1, 10.2],
  zoh_shia: [.96, .75, .84, .78, 1, 11.2],
};
export function monsterParts(monster: MonsterDefinition) {
  const [head, legs, tail, body, armor, seconds] = anatomy[monster.id];
  const zones: Record<TargetPart, number> = { head, legs, tail, body, break: armor };
  return {
    zones,
    seconds,
    legsName: monster.id === 'nu_udra' || monster.id === 'xu_wu' ? '支撑触腕' : '腿部',
  };
}

export interface PartHitzoneRow {
  part: TargetPart;
  label: string;
  slash: number;
  blunt: number;
  ammo: number;
  isWeakspot: boolean;
}

/**
 * Classic Monster Hunter per-part Slash / Blunt / Ammo hitzone table.
 * Parts with hitzone >= 45 trigger Weakness Exploit (弱点特效).
 */
export function monsterPartHitzones(monster: MonsterDefinition, softened = false): PartHitzoneRow[] {
  const { zones, legsName } = monsterParts(monster);
  const rows: Array<[TargetPart, string]> = [
    ['head', '头部'],
    ['break', monster.breakablePartName],
    ['body', '躯干'],
    ['legs', legsName],
    ['tail', monster.canSeverTail ? '尾部(可断)' : '尾部'],
  ];
  const out: PartHitzoneRow[] = [];
  for (const [part, label] of rows) {
    const mult = zones[part];
    if (mult <= 0) continue;
    const softMult = softened && part === 'break' ? 1.15 : 1;
    const slash = Math.min(90, Math.round(monster.hitzones.slash * mult * softMult));
    const blunt = Math.min(90, Math.round(monster.hitzones.blunt * mult * softMult));
    const ammo = Math.min(90, Math.round(monster.hitzones.ammo * mult * softMult));
    out.push({
      part,
      label,
      slash,
      blunt,
      ammo,
      isWeakspot: Math.max(slash, blunt, ammo) >= 45,
    });
  }
  return out;
}
