import { memo } from 'react';
import type { Loadout } from '../../types/game';
import { resolveAppearance } from '../../engine/hunterAppearance';
import { ARMORS, WEAPON_TYPE_META } from '../../data/equipment';
import { CharmLayer } from './CharmLayer';
import { WeaponArt } from './WeaponArt';

const slots = ['helm', 'chest', 'arms', 'waist', 'legs'] as const;

export const HunterModel = memo(function HunterModel({ loadout, previewSet }: { loadout: Loadout; previewSet?: string }) {
  const gear = resolveAppearance(loadout, previewSet);
  const { weapon, finish, enhance } = gear;
  return <div className="hunter-model">
    <img src={gear.portrait} alt={`${gear.portraitName}猎人立绘`} draggable={false} />
    <WeaponArt weapon={weapon} finish={finish} enhance={enhance} />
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
      {previewSet === gear.portraitSet ? '荒野模型' : '参考立绘'} · {gear.portraitName}
    </div>}
  </div>;
}, (a,b) => a.previewSet === b.previewSet && a.loadout.equippedArmor === b.loadout.equippedArmor &&
  a.loadout.equippedWeaponId === b.loadout.equippedWeaponId && a.loadout.enhanceLevel === b.loadout.enhanceLevel);
