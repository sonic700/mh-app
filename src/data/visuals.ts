import { FINISHES } from './equipmentVisuals';
import type { NpcId, WeaponType } from '../types/game';

/**
 * Asset mappings for generated high-craft Monster Hunter Wilds illustrations,
 * 14 weapon combat stance portraits, and 2x2 tribal guild monster emblem sheets.
 */

export const WEAPON_HUNTER_IMAGES: Record<WeaponType, string> = {
  greatsword: '/assets/weapons/greatsword.jpg',
  longsword: '/assets/weapons/longsword.jpg',
  sns: '/assets/weapons/sns.jpg',
  dual_blades: '/assets/weapons/dual_blades.jpg',
  hammer: '/assets/weapons/hammer.jpg',
  hunting_horn: '/assets/weapons/hunting_horn.jpg',
  lance: '/assets/weapons/lance.jpg',
  gunlance: '/assets/weapons/gunlance.jpg',
  switch_axe: '/assets/weapons/switch_axe.jpg',
  charge_blade: '/assets/weapons/charge_blade.jpg',
  insect_glaive: '/assets/weapons/insect_glaive.jpg',
  light_bowgun: '/assets/weapons/light_bowgun.jpg',
  heavy_bowgun: '/assets/weapons/heavy_bowgun.jpg',
  bow: '/assets/weapons/bow.jpg',
};

export const HUNTER_SET_IMAGES = {
  hope: '/assets/hunters/hope.jpg',
  chatacabra: '/assets/hunters/chatacabra.jpg',
  quematrice: '/assets/hunters/quematrice.jpg',
  balahara: '/assets/hunters/balahara.jpg',
  doshaguma: '/assets/hunters/doshaguma.jpg',
  lala_barina: '/assets/hunters/lala_barina.jpg',
  rey_dau: '/assets/hunters/rey_dau.jpg',
  rompopolo: '/assets/hunters/rompopolo.jpg',
  uth_duna: '/assets/hunters/uth_duna.jpg',
  ajarakan: '/assets/hunters/ajarakan.jpg',
  nu_udra: '/assets/hunters/nu_udra.jpg',
  hirabami: '/assets/hunters/hirabami.jpg',
  gore: '/assets/hunters/gore.jpg',
  jin_dahaad: '/assets/hunters/jin_dahaad.jpg',
  arkveld: '/assets/hunters/arkveld.jpg',
  congalala: '/assets/hunters/congalala.jpg',
  gypceros: '/assets/hunters/gypceros.jpg',
  yian_kut_ku: '/assets/hunters/yian_kut_ku.jpg',
  rathian: '/assets/hunters/rathian.jpg',
  nerscylla: '/assets/hunters/nerscylla.jpg',
  rathalos: '/assets/hunters/rathalos.jpg',
  gravios: '/assets/hunters/gravios.jpg',
  blangonga: '/assets/hunters/blangonga.jpg',
  guardian_doshaguma: '/assets/hunters/guardian_doshaguma.jpg',
  guardian_rathalos: '/assets/hunters/guardian_rathalos.jpg',
  guardian_ebony_odogaron: '/assets/hunters/guardian_ebony_odogaron.jpg',
  guardian_fulgur_anjanath: '/assets/hunters/guardian_fulgur_anjanath.jpg',
  xu_wu: '/assets/hunters/xu_wu.jpg',
  guardian_arkveld: '/assets/hunters/guardian_arkveld.jpg',
  zoh_shia: '/assets/hunters/zoh_shia.jpg',
} as const;

export type PortraitSet = keyof typeof HUNTER_SET_IMAGES;

export const ARMOR_MODEL_META: Record<
  PortraitSet,
  { motif: string; modelNotes: string }
> = {
  hope: {
    motif: '调查队制式轻甲',
    modelNotes: '苍蓝猎人风衣、风镜皮带与毛皮护肩，荒野初始制式造型',
  },
  chatacabra: {
    motif: '砂岩蛙皮格斗装',
    modelNotes: '橄榄绿凹凸两栖甲片、砂土斗篷与碎岩护腕，粗犷荒漠佣兵风',
  },
  quematrice: {
    motif: '征服者炎羽钢铠',
    modelNotes: '西班牙征服者莫里翁铁盔配绯黑尾羽饰、金纹钢胸甲与赤羽短披风',
  },
  balahara: {
    motif: '沙海螺旋甲壳装',
    modelNotes: '螺旋壳流线护目面盔、青铜与淡青鳞甲层叠与荒漠游侠披风',
  },
  doshaguma: {
    motif: '辟兽狂野鬃毛重甲',
    modelNotes: '兽首骨颚战盔、厚重赤棕兽鬃披肩与赤纹部落骨甲护胸',
  },
  lala_barina: {
    motif: '刺花蔷薇礼服铠',
    modelNotes: '宽檐蔷薇蕾丝面纱帽、绯白花瓣荷叶领束腰战衣与荆棘剑士靴',
  },
  rey_dau: {
    motif: '煌雷苍角雷晶甲',
    modelNotes: '电击雷角双犄头盔、暗金蓝曜棱甲与缠绕苍雷电弧的锐角护肩',
  },
  rompopolo: {
    motif: '沼喷鸟嘴防化风衣',
    modelNotes: '荒野标志性长喙皮革鸟嘴防毒面具、荧光绿毒囊护肩与炼金药剂风衣',
  },
  uth_duna: {
    motif: '波衣霓虹水幕礼装',
    modelNotes: '绯红鎏金鳞甲与半透明荧光青蓝水幕鳍披肩，绯红森林霸主仪装',
  },
  ajarakan: {
    motif: '赫猿熔岩鬼面武士甲',
    modelNotes: '赤铁熔岩裂纹鬼面兜、熔炉重叠大袖与炽焰光泽武士草摺重铠',
  },
  nu_udra: {
    motif: '狱焰黑曜兜帽死神袍',
    modelNotes: '深黑油光兜帽配白骨面罩、内衬赤橙发光吸盘触手边缘的暗影披风',
  },
  hirabami: {
    motif: '风铗冰纱飘带轻甲',
    modelNotes: '冰蓝翼冠薄纱面罩、环绕周身的半透明寒霜绸带与东方轻盈战袍',
  },
  gore: {
    motif: '黑蚀触角暗影魔铠',
    modelNotes: '紫曜发光触角龙盔、暗黑骨刺鳞甲与残破黑紫龙翼披风',
  },
  jin_dahaad: {
    motif: '冻峰冰脊散热重铠',
    modelNotes: '银钢深蓝散热鳍片式重型圣骑板甲、寒雾护肩与冰裂长摆大衣',
  },
  arkveld: {
    motif: '锁刃白毛链刃圣铠',
    modelNotes: '双角白银圣骑战盔、雪白蓬松毛皮大披风与紫光锁链缠绕臂铠',
  },
  congalala: {
    motif: '桃毛狂野朋克毛装',
    modelNotes: '粉红绿尖刺朋克冠毛盔、蓬松粉毛护肩与狂野兽骨重甲',
  },
  gypceros: {
    motif: '毒怪闪光橡胶重装',
    modelNotes: '额顶发光琥珀闪光晶冠盔、暗蓝灰橡胶垫甲与紫皮铆钉护腕',
  },
  yian_kut_ku: {
    motif: '怪鸟扇耳赤鳞轻铠',
    modelNotes: '标志性张开扇形巨耳红橙头盔与层次分明的珊瑚红鸟龙鳞甲',
  },
  rathian: {
    motif: '雌火翠鳞女王重铠',
    modelNotes: '荆棘王冠翠绿龙盔、鎏金飞龙胸甲与经典女王式装甲战裙',
  },
  nerscylla: {
    motif: '影蛛白紫机甲骑铠',
    modelNotes: '陶瓷白棱角高达风甲壳、暗紫晶刺护肩与猩红发光复眼面罩',
  },
  rathalos: {
    motif: '雄火苍红天空霸主铠',
    modelNotes: '翼角绯红火龙战盔、赤黑重叠龙鳞重铠与烈焰金边护手',
  },
  gravios: {
    motif: '铠龙巨岩熔炉堡甲',
    modelNotes: '厚重灰白岩石壁垒板甲、胸肩暗藏炽热熔岩裂隙与巨盾壁垒风',
  },
  blangonga: {
    motif: '雪狮白鬃雪域战袍',
    modelNotes: '纯白雪狮长鬃毛皮大氅、藏金绯红雪山战袍与弯牙冠盔',
  },
  guardian_doshaguma: {
    motif: '护辟苍白龙乳战铠',
    modelNotes: '苍白兽首骨盔与雪白鬃毛，甲缝流转淡青与紫光龙乳能量脉纹',
  },
  guardian_rathalos: {
    motif: '护火纯白龙乳骑铠',
    modelNotes: '珍珠白化龙鳞配绯红翼缘与发光苍青龙乳缝线的造龙骑士甲',
  },
  guardian_ebony_odogaron: {
    motif: '护凶鬼面暗紫忍甲',
    modelNotes: '银发赤瞳鬼面忍盔、漆黑紧身筋甲配洋红龙脉光纹与绯红忍带',
  },
  guardian_fulgur_anjanath: {
    motif: '护雷苍电角斗士重铠',
    modelNotes: '银灰暗靛虎纹护龙甲配肩背苍青电弧骨帆与毛领角斗士护胸',
  },
  xu_wu: {
    motif: '暗器兜帽黄金刺客袍',
    modelNotes: '深靛蓝连帽刺客斗篷配黄金面具、前臂暗藏弯曲骨刃与飘逸腰袍',
  },
  guardian_arkveld: {
    motif: '护锁白垩苍链圣铠',
    modelNotes: '白垩雪白圣骑战甲、苍青龙乳脉动毛皮披风与发光淡蓝锁链',
  },
  zoh_shia: {
    motif: '白炽圣暗双翼神铠',
    modelNotes: '左翼纯白炽天使羽翼圣光金冠、右翼崩裂黑紫堕龙火翼的终局神装',
  },
};

export function hasPortrait(key: string): key is PortraitSet {
  return Object.hasOwn(HUNTER_SET_IMAGES, key);
}

export const NPC_PORTRAIT_IMAGES: Record<NpcId, { image: string; fixedGearLabel: string }> = {
  olivia: {
    image: '/assets/npcs/olivia.jpg',
    fixedGearLabel: '星之队制式皮甲 · 猩红披风 · 希望大锤',
  },
  alessa: {
    image: '/assets/npcs/alessa.jpg',
    fixedGearLabel: '调查队铁壁钢铠 · 制式长枪与大盾',
  },
  rosso: {
    image: '/assets/npcs/rosso.jpg',
    fixedGearLabel: '沙原侦察风衣 · 护目镜 · 龙热重弩',
  },
  kai: {
    image: '/assets/npcs/kai.jpg',
    fixedGearLabel: '荒野翡翠猎装 · 骨鸣狩猎笛',
  },
  mina: {
    image: '/assets/npcs/mina.jpg',
    fixedGearLabel: '游侠紫罗兰轻甲 · 迅捷单手剑',
  },
};

export interface SpriteCell {
  sheet: string;
  /** CSS background-position for 2x2 grid (background-size: 200% 200%) */
  pos: '0% 0%' | '100% 0%' | '0% 100%' | '100% 100%';
}

export const MONSTER_ICON_SPRITES: Record<string, SpriteCell> = {
  // Sheet 1: Chatacabra, Quematrice, Balahara, Doshaguma
  chatacabra: { sheet: '/assets/monsters/sheet1.jpg', pos: '0% 0%' },
  quematrice: { sheet: '/assets/monsters/sheet1.jpg', pos: '100% 0%' },
  balahara: { sheet: '/assets/monsters/sheet1.jpg', pos: '0% 100%' },
  doshaguma: { sheet: '/assets/monsters/sheet1.jpg', pos: '100% 100%' },

  // Sheet 2: Lala Barina, Rey Dau, Uth Duna, Rompopolo
  lala_barina: { sheet: '/assets/monsters/sheet2.jpg', pos: '0% 0%' },
  rey_dau: { sheet: '/assets/monsters/sheet2.jpg', pos: '100% 0%' },
  uth_duna: { sheet: '/assets/monsters/sheet2.jpg', pos: '0% 100%' },
  rompopolo: { sheet: '/assets/monsters/sheet2.jpg', pos: '100% 100%' },

  // Sheet 3: Ajarakan, Nu Udra, Hirabami, Jin Dahaad
  ajarakan: { sheet: '/assets/monsters/sheet3.jpg', pos: '0% 0%' },
  nu_udra: { sheet: '/assets/monsters/sheet3.jpg', pos: '100% 0%' },
  hirabami: { sheet: '/assets/monsters/sheet3.jpg', pos: '0% 100%' },
  jin_dahaad: { sheet: '/assets/monsters/sheet3.jpg', pos: '100% 100%' },

  // Sheet 4: Gore Magala, Arkveld, Palico, Seikret
  gore_magala: { sheet: '/assets/monsters/sheet4.jpg', pos: '0% 0%' },
  arkveld: { sheet: '/assets/monsters/sheet4.jpg', pos: '100% 0%' },

  // Sheet 5: Congalala, Gypceros, Nerscylla, Yian Kut-Ku
  congalala: { sheet: '/assets/monsters/sheet5.jpg', pos: '0% 0%' },
  gypceros: { sheet: '/assets/monsters/sheet5.jpg', pos: '100% 0%' },
  nerscylla: { sheet: '/assets/monsters/sheet5.jpg', pos: '0% 100%' },
  yian_kut_ku: { sheet: '/assets/monsters/sheet5.jpg', pos: '100% 100%' },

  // Sheet 6: Rathian, Rathalos, Gravios, Blangonga
  rathian: { sheet: '/assets/monsters/sheet6.jpg', pos: '0% 0%' },
  rathalos: { sheet: '/assets/monsters/sheet6.jpg', pos: '100% 0%' },
  gravios: { sheet: '/assets/monsters/sheet6.jpg', pos: '0% 100%' },
  blangonga: { sheet: '/assets/monsters/sheet6.jpg', pos: '100% 100%' },

  // Sheet 7: Guardian Doshaguma, Guardian Rathalos, Guardian Ebony Odogaron, Guardian Fulgur Anjanath
  guardian_doshaguma: { sheet: '/assets/monsters/sheet7.jpg', pos: '0% 0%' },
  guardian_rathalos: { sheet: '/assets/monsters/sheet7.jpg', pos: '100% 0%' },
  guardian_ebony_odogaron: { sheet: '/assets/monsters/sheet7.jpg', pos: '0% 100%' },
  guardian_fulgur_anjanath: { sheet: '/assets/monsters/sheet7.jpg', pos: '100% 100%' },

  // Sheet 8: Xu Wu, Guardian Arkveld, Zoh Shia
  xu_wu: { sheet: '/assets/monsters/sheet8.jpg', pos: '0% 0%' },
  guardian_arkveld: { sheet: '/assets/monsters/sheet8.jpg', pos: '100% 0%' },
  zoh_shia: { sheet: '/assets/monsters/sheet8.jpg', pos: '0% 100%' },
};

export const PALICO_SPRITE: SpriteCell = {
  sheet: '/assets/monsters/sheet4.jpg',
  pos: '0% 100%',
};

export const SEIKRET_SPRITE: SpriteCell = {
  sheet: '/assets/monsters/sheet4.jpg',
  pos: '100% 100%',
};

export const SET_ACCENT_COLOR: Record<string, string> = {
  ...Object.fromEntries(Object.entries(FINISHES).map(([key, f]) => [key, f.light])),
  charm: '#eab85c',
};
