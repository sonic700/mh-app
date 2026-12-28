import type { WeaponType } from '../types/game';

type Point = [number, number];
export interface Stance { left: Point; right: Point; lean: number }
export const STANCES: Record<WeaponType, Stance> = {
  longsword: { left: [61, 159], right: [161, 147], lean: -5 },
  greatsword: { left: [58, 142], right: [154, 101], lean: 5 },
  sns: { left: [67, 147], right: [171, 159], lean: 0 },
  dual_blades: { left: [54, 152], right: [185, 147], lean: 6 },
  hammer: { left: [80, 162], right: [155, 134], lean: -5 },
  hunting_horn: { left: [67, 141], right: [167, 159], lean: 3 },
  lance: { left: [63, 142], right: [174, 163], lean: -4 },
  gunlance: { left: [67, 140], right: [179, 157], lean: 4 },
  switch_axe: { left: [73, 169], right: [160, 150], lean: 3 },
  charge_blade: { left: [64, 145], right: [171, 165], lean: -2 },
  insect_glaive: { left: [65, 133], right: [171, 160], lean: -5 },
  light_bowgun: { left: [76, 136], right: [157, 151], lean: -4 },
  heavy_bowgun: { left: [70, 148], right: [157, 155], lean: -2 },
  bow: { left: [57, 130], right: [151, 123], lean: 5 },
};

// 铠片底色、亮面、镶边、冠饰轮廓。轮廓同时用于武器的背棱。
export interface Finish { base: string; light: string; trim: string; crest: string }
const styles: Record<string, [string, string, string, string]> = {
  hope: ['#385666','#afc7cd','#df9c49','M-15 0L-8 -7L0 -13L8 -7L15 0L0 6Z'],
  chatacabra: ['#536143','#c4c17e','#e99848','M-18 1L-17 -8L-7 -10L0 -5L7 -10L17 -8L18 1L0 7Z'],
  quematrice: ['#9e3933','#fd8954','#ffda6a','M-15 2L-22 -18L-6 -7L-2 -27L7 -6L18 -14L12 4L0 7Z'],
  balahara: ['#514139','#d69f75','#9ef0de','M-16 1Q-23 -20 0 -13Q20 -21 16 1L6 -5L0 7L-6 -5Z'],
  doshaguma: ['#66342b','#da9049','#ffe4af','M-14 2L-24 -23L-9 -7L-6 -13L0 -5L10 -11L21 -22L14 3L0 8Z'],
  lala_barina: ['#a94655','#fff0dc','#ff6f90','M0 7Q-28 -8 -19 -15L-6 -10Q-6 -23 0 -22Q7 -20 7 -9L18 -15Q26 -6 0 7Z'],
  rey_dau: ['#816324','#ffd667','#91f6ff','M0 6L-17 -1L-32 -21L-13 -12L-15 -20L0 -9L14 -19L11 -10L32 -21L15 1Z'],
  rompopolo: ['#372939','#aa8397','#c9f54d','M-14 1Q-24 -16 -9 -10Q0 -32 9 -10Q25 -16 14 2L0 9Z'],
  uth_duna: ['#135e73','#71e3dc','#ffa196','M-14 3Q-25 -4 -25 -19Q-13 -17 -4 -8L0 -18L5 -8Q12 -17 25 -19Q26 -4 12 4L0 8Z'],
  ajarakan: ['#6b3022','#ee6134','#ffda74','M-15 1L-27 -12L-13 -12L-10 -19L0 -12L12 -19L14 -10L24 -8L13 3L0 5Z'],
  nu_udra: ['#3f2025','#d44221','#ffac37','M-15 3Q-33 -14 -17 -25Q-21 -13 -7 -9L0 -22L7 -9Q21 -13 17 -25Q33 -14 15 3L0 9Z'],
  hirabami: ['#415c83','#91c7e5','#f4eac7','M-14 2L-26 -21L-9 -12L-13 -28L0 -8L14 -28L10 -12L27 -21L13 3L0 7Z'],
  gore: ['#33234e','#9467cb','#ed91ff','M-15 4L-25 -31L-10 -16L-14 -29L0 -10L14 -29L10 -16L25 -31L15 4L0 10Z'],
  jin_dahaad: ['#31536f','#c6e7fc','#76fafa','M-16 2L-22 -20L-10 -14L0 -32L10 -14L22 -20L16 2L0 10Z'],
  arkveld: ['#635d73','#f1ebdf','#70ebed','M0 8L-18 1L-30 -29L-13 -12L-7 -23L0 -13L7 -23L13 -12L30 -29L18 1Z'],
};
export const FINISHES: Record<string, Finish> = Object.fromEntries(Object.entries(styles).map(
  ([key, [base, light, trim, crest]]) => [key, { base, light, trim, crest }]
));
