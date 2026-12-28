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
};
export function monsterParts(monster: MonsterDefinition) {
  const [head, legs, tail, body, armor, seconds] = anatomy[monster.id];
  const zones: Record<TargetPart, number> = { head, legs, tail, body, break: armor };
  return { zones, seconds, legsName: monster.id === 'nu_udra' ? '支撑触腕' : '腿部' };
}
