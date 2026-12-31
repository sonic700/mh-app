import type { TargetPart } from '../types/game';

export type Threat = 'armor' | 'chain' | 'dive' | 'venom' | 'bind' | 'drain' | 'rage' | 'blast' | 'veil' | 'crystal';
export interface MonsterMove {
  name: string; target: TargetPart; threat: Threat; firstMs: number; castMs: number; hint: string;
}
function move(name: string, target: TargetPart, threat: Threat, first: number, cast: number, hint: string): MonsterMove {
  return { name, target, threat, firstMs: first * 1000, castMs: cast * 1000, hint };
}
export const MOVES_BY_MONSTER: Record<string, MonsterMove> = {
  chatacabra: move('岩腕重砸','break','armor',6,4,'击碎岩腕，解除硬化'),
  quematrice: move('油尾引燃','tail','chain',6,3.6,'压制尾部，阻止连爆'),
  balahara: move('钻沙奇袭','legs','dive',5,3.2,'截击钻地，或留耐翻滚'),
  doshaguma: move('狂暴连扑','legs','rage',7,3.6,'修脚打断，阻止暴走'),
  lala_barina: move('绯绒麻痹','body','bind',6,3.8,'攻击躯干，躲开麻痹绒毛'),
  rey_dau: move('雷角贯穿炮','head','blast',6,3.5,'压制雷角或预留反击'),
  uth_duna: move('再生水膜','break','veil',5,4,'雷属性或集中破膜'),
  rompopolo: move('毒沼喷涌','body','venom',6,4,'攻击腹部，阻止毒雾'),
  ajarakan: move('熔拳连击','break','chain',5,3,'破坏前肢，阻止追击'),
  nu_udra: move('焚油缠绕','legs','bind',5,3.4,'冰属性或压制触腕'),
  hirabami: move('冰刃俯冲','tail','dive',5,2.8,'压制尾刃或保留耐力'),
  jin_dahaad: move('冻峰崩落','break','blast',8,4.5,'击碎冰甲或留耐防御'),
  gore_magala: move('狂龙侵蚀','head','drain',5,4.2,'持续输出，压制触角'),
  arkveld: move('锁链拘束','break','bind',6,3.3,'击碎锁链或相杀'),
  congalala: move('腐气扩散','body','drain',7,4,'攻击腹部，避免损失耐力'),
  gypceros: move('闪光眩晕','head','bind',6,3,'破头封锁闪光'),
  yian_kut_ku: move('火球突进','legs','chain',6,3.2,'压腿阻止突进'),
  rathian: move('剧毒翻尾','tail','venom',6,3.5,'压尾或回避毒刺'),
  nerscylla: move('毒针突刺','break','venom',5,3.3,'破针压制毒素'),
  rathalos: move('空袭火球','head','dive',6,3.6,'击头坠机或回避'),
  gravios: move('灼热胸甲','body','armor',5,4.4,'水属性或集中破胸'),
  blangonga: move('雪崩擒抱','legs','bind',5,3,'修脚避开擒抱'),
  guardian_doshaguma: move('护能暴走','head','rage',5,3,'压制头部阻止狂化'),
  guardian_rathalos: move('龙乳爆炎','break','blast',6,3.6,'破翼或预留防反'),
  guardian_ebony_odogaron: move('连环撕咬','legs','chain',4,2.8,'牵制前脚阻止连咬'),
  guardian_fulgur_anjanath: move('蓄电猛冲','head','rage',6,3.4,'压头打散蓄电'),
  xu_wu: move('暗幕捕食','legs','drain',5,3.4,'攻击触腕或抢先爆发'),
  guardian_arkveld: move('龙乳链爆','break','chain',5,3.6,'破链中断连续爆炸'),
  zoh_shia: move('晶壳重构','break','crystal',6,4.5,'破壳后留爆发，半血转入炽白形态'),
};
export function monsterMove(id: string) { return MOVES_BY_MONSTER[id] ?? MOVES_BY_MONSTER.chatacabra; }
