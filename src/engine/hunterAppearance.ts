import type { ArmorSlot, GameState, Loadout } from '../types/game';
import { ARMORS, WEAPONS } from '../data/equipment';
import { FINISHES } from '../data/equipmentVisuals';
import { hasPortrait, HUNTER_SET_IMAGES, type PortraitSet } from '../data/visuals';
import { resolveWeapon } from './artian';
import { getDominantHunterVisualSet } from './stats';

export function currentLoadout(state: GameState): Loadout {
  return {
    equippedArmor: state.equippedArmor,
    equippedWeaponId: state.equippedWeaponId,
    enhanceLevel: state.weaponEnhanceLevels[state.equippedWeaponId] ?? 0,
    artianWeapon: state.artianWeapons?.find((w) => w.id === state.equippedWeaponId),
  };
}

export function resolveAppearance(loadout: Loadout, previewSet?: string) {
  const id = loadout.equippedWeaponId;
  const weapon = loadout.artianWeapon
    ? resolveWeapon({ artianWeapons: [loadout.artianWeapon] }, id)
    : Object.hasOwn(WEAPONS, id)
      ? WEAPONS[id]
      : WEAPONS.hope_longsword;
  const piece = (slot: ArmorSlot) => {
    const key = loadout.equippedArmor?.[slot];
    const item = key ? ARMORS[key] : null;
    return item?.slot === slot ? item : null;
  };
  const layer = (slot: ArmorSlot) => FINISHES[piece(slot)?.setKey ?? ''];
  const dominant = getDominantHunterVisualSet(loadout.equippedArmor ?? {});
  // 未绘制的套装优先沿用混搭中的胸甲，再参考武器系列。
  const portraitSet = [previewSet, dominant, piece('chest')?.setKey, weapon.series]
    .find((key): key is PortraitSet => key !== undefined && hasPortrait(key)) ?? 'hope';
  return { weapon, finish: FINISHES[weapon.series], enhance: loadout.enhanceLevel,
    portrait: HUNTER_SET_IMAGES[portraitSet], portraitSet,
    portraitName: ARMORS[portraitSet + '_chest'].setName,
    helm: layer('helm'), chest: layer('chest'), arms: layer('arms'), waist: layer('waist'),
    legs: layer('legs'), charm: piece('charm')?.id };
}
export type Appearance = ReturnType<typeof resolveAppearance>;
