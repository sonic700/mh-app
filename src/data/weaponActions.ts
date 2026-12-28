import type { BurstTiming, WeaponType } from '../types/game';

export const TIMINGS: Record<BurstTiming, string> = {
  auto: '择机释放', ready: '就绪即放', down: '仅倒地或气绝', wound: '伤口优先', hold: '保留资源',
};
export const BLADES = ['无刃', '白刃', '黄刃', '红刃'];
export const HELM = { yellow: 2.6, follow: 1.8, followLock: 550 };
interface Action {
  name: string;
  motion: number;
  lock: number;
  cost: number;
  tip: string;
  setting?: string;
  levels?: number[];
}
export const MOVES: Record<WeaponType, Action> = {
  longsword: { name: '气刃兜割', motion: 4, lock: 1050, cost: 0, setting: '登龙最低刃色', levels: [3, 2],
    tip: '红刃登龙 ×4，黄刃 ×2.6。每次降一刃，追击再降一刃。居合成功升刃。' },
  greatsword: { name: '真蓄力斩', motion: 2.95, lock: 980, cost: 0, setting: '蓄力段数', levels: [3, 2],
    tip: '三段真蓄破坏部位，二段提前出刀。蓄力被击中会重置。' },
  sns: { name: '精准突击', motion: 1.75, lock: 450, cost: 0,
    tip: '剑盾连击三次后突击，直接受击会断连。精准防御可反击并积累气绝。' },
  dual_blades: { name: '鬼人乱舞', motion: 2.5, lock: 950, cost: 23, setting: '入鬼人最低耐力', levels: [50, 30, 70, 90],
    tip: '鬼人化持续耗耐，乱舞消耗 23 耐力。退鬼人后短暂保留鬼人强化。' },
  hammer: { name: '浑身蓄力猛击', motion: 2.35, lock: 820, cost: 18,
    tip: '蓄力猛击消耗 18 耐力，命中头部大幅提高气绝积累。' },
  hunting_horn: { name: '响音演奏', motion: 1.65, lock: 550, cost: 0,
    tip: '三音后演奏，队伍攻击提高 12%，持续 8 秒。演奏会延迟下一击。' },
  lance: { name: '强力反击突刺', motion: 2, lock: 380, cost: 10,
    tip: '精准格挡后 3.5 秒内可反击，消耗 10 耐力。耐力不足无法格挡。' },
  gunlance: { name: '龙击炮', motion: 1.4, lock: 1300, cost: 0, setting: '全弹装填弹数', levels: [3, 2, 4],
    tip: '满膛后全弹发射或释放龙击炮，炮击无视肉质。龙击炮冷却 12 秒。' },
  switch_axe: { name: '属性解放终结', motion: 3.15, lock: 850, cost: 0,
    tip: '斧击充能，剑击消耗剑槽。解放消耗剩余能量，随后切回斧形态。' },
  charge_blade: { name: '超高出力', motion: 3.6, lock: 1250, cost: 0, setting: '超解最低瓶数', levels: [5, 4, 3],
    tip: '消耗一瓶开启 18 秒红盾，强化格挡。超解威力取决于实际消耗瓶数。' },
  insect_glaive: { name: '飞天螺旋斩', motion: 3.6, lock: 900, cost: 0,
    tip: '三灯提升攻速与防御。螺旋斩消耗全部精华，之后重新采灯。' },
  light_bowgun: { name: '集中速射', motion: 2.45, lock: 650, cost: 0, setting: '剩余几发时速射', levels: [2, 3, 4],
    tip: '速射打空剩余弹药，余弹越多威力越高。空匣后需要装填。' },
  heavy_bowgun: { name: '机关龙弹', motion: .8, lock: 0, cost: 0,
    tip: '满槽启动 6 秒扫射，期间无法使用护盾。结束后重新积累龙热。' },
  bow: { name: '龙之箭', motion: 2.65, lock: 850, cost: 25,
    tip: '标记后逐级蓄力。满弦龙之箭消耗 25 耐力并重置蓄力，滑步消耗 15 耐力。' },
};
