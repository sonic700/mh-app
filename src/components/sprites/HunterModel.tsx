import { memo } from 'react';
import type { Loadout } from '../../types/game';
import { resolveAppearance } from '../../engine/hunterAppearance';
import { ARMORS, WEAPON_TYPE_META } from '../../data/equipment';
import { WEAPON_HUNTER_IMAGES } from '../../data/visuals';
import { CharmLayer } from './CharmLayer';

const slots = ['helm', 'chest', 'arms', 'waist', 'legs'] as const;

export const HunterModel = memo(function HunterModel({
  loadout,
  previewSet,
  mode = 'armor',
}: {
  loadout: Loadout;
  previewSet?: string;
  mode?: 'armor' | 'weapon';
}) {
  const gear = resolveAppearance(loadout, previewSet);
  const { weapon, finish, enhance } = gear;
  const imgSrc = mode === 'weapon' ? WEAPON_HUNTER_IMAGES[weapon.type] : gear.portrait;
  const imgAlt =
    mode === 'weapon'
      ? `${WEAPON_TYPE_META[weapon.type].name}猎人战斗立绘`
      : `${gear.portraitName}猎人立绘`;
  return <div className="hunter-model">
    <img src={imgSrc} alt={imgAlt} draggable={false} />
    <span className="hunter-weapon" data-rank={weapon.rank} title={weapon.name} style={{
      borderColor: finish.trim, color: finish.light,
      filter: enhance ? `drop-shadow(0 0 ${1 + enhance}px ${finish.trim})` : undefined,
    }}>
      {WEAPON_TYPE_META[weapon.type].name}{weapon.rank === 'high' ? '·上位' : ''}
    </span>
    {gear.charm && <svg className="hunter-charm" viewBox="99 91 42 39" role="img" aria-label={ARMORS[gear.charm].name}>
      <CharmLayer id={gear.charm} />
    </svg>}
    <div className="hunter-trim">
      {slots.map(slot => {
        const piece = ARMORS[loadout.equippedArmor?.[slot] ?? ''];
        return <span key={slot} data-rank={piece?.rank} title={piece?.name}
          style={{
            backgroundColor: gear[slot]?.light,
            boxShadow: piece?.rank === 'high' ? '0 0 4px #f2c97d' : undefined,
          }} />;
      })}
    </div>
    {previewSet && <div className="hunter-caption">
      {mode === 'weapon'
        ? `战斗姿态 · ${WEAPON_TYPE_META[weapon.type].name}`
        : `${previewSet === gear.portraitSet ? '荒野模型' : '参考立绘'} · ${gear.portraitName}`}
    </div>}
  </div>;
}, (a,b) => a.previewSet === b.previewSet && a.mode === b.mode && a.loadout.equippedArmor === b.loadout.equippedArmor &&
  a.loadout.equippedWeaponId === b.loadout.equippedWeaponId && a.loadout.enhanceLevel === b.loadout.enhanceLevel);
