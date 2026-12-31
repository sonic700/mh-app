import type { NpcId } from '../types/game';

export const LESSONS: Record<NpcId, [string, string]> = {
  olivia: ['锤下余音', '听见锤声再躲就晚了。看它肩膀，发力前总会先沉一下。'],
  alessa: ['盾后的呼吸', '盾沿贴着前臂。挡下冲击时呼气，下一步才站得稳。'],
  rosso: ['峡谷回声', '回声会骗人。第一声落下之前，脚下的碎石已经动了。'],
  kai: ['合拍', '把脚步交给鼓点，留一拍给自己。那一拍能救命。'],
  mina: ['风中草叶', '草叶倒向哪边，你就往另一边走。别跟风抢路。'],
};
