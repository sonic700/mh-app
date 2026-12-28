import { FINISHES } from './equipmentVisuals';
import type { NpcId } from '../types/game';

/**
 * Asset mappings for generated high-craft Monster Hunter Wilds illustrations
 * and 2x2 tribal guild monster emblem sheets.
 */

export const HUNTER_SET_IMAGES = {
  hope: '/assets/hunters/hope.jpg',
  rey_dau: '/assets/hunters/rey_dau.jpg',
  uth_duna: '/assets/hunters/uth_duna.jpg',
  nu_udra: '/assets/hunters/nu_udra.jpg',
  gore: '/assets/hunters/gore.jpg',
  arkveld: '/assets/hunters/arkveld.jpg',
} as const;

export type PortraitSet = keyof typeof HUNTER_SET_IMAGES;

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
