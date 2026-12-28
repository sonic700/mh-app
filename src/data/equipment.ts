import type { ArmorDefinition, DamageType, WeaponDefinition } from '../types/game';
import { ARMOR_PIECES } from './armorSeries';
import { CHARMS } from './charms';
import { WEAPON_LIST } from './weaponSeries';
export { WEAPON_TYPE_META, WEAPON_LIST } from './weaponSeries';

export const DAMAGE_TYPE_META: Record<
  DamageType,
  { label: string; color: string; feature: string }
> = {
  slash: { label: '斩击', color: '#f2c97d', feature: '可切断怪物尾巴，削弱攻击并掉落断尾稀有素材' },
  blunt: { label: '打击', color: '#f09459', feature: '高额气绝值积蓄，打晕怪物倒地并大幅增伤' },
  ammo: { label: '弹药', color: '#78c5f5', feature: '远程安全距离减伤18%，高频属性贯通压制' },
};

export const WEAPONS: Record<string, WeaponDefinition> = Object.fromEntries(WEAPON_LIST.map(w => [w.id, w]));
export const ARMOR_LIST = [...ARMOR_PIECES, ...CHARMS];
export const ARMORS: Record<string, ArmorDefinition> = Object.fromEntries(ARMOR_LIST.map(a => [a.id, a]));
