import { useEffect, useRef } from 'react';
import { X, Check } from 'lucide-react';
import type { GameState, HunterDerivedStats } from '../types/game';
import { ARMORS, WEAPONS } from '../data/equipment';
import { SET_BONUSES, SKILLS } from '../data/skills';
import { canAfford } from '../engine/actions';
import { computeHunterStats } from '../engine/stats';
import { currentLoadout } from '../engine/hunterAppearance';
import { HunterModel } from './sprites/HunterModel';

interface Props {
  state: GameState;
  stats: HunterDerivedStats;
  id: string;
  onClose: () => void;
  onEquip: () => void;
}

export function EquipmentPreview({ state, stats, id, onClose, onEquip }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  const armor = ARMORS[id];
  const item = armor ?? WEAPONS[id];
  const next = armor ? { ...state, equippedArmor: { ...state.equippedArmor, [armor.slot]: id } }
    : { ...state, equippedWeaponId: id };
  const after = computeHunterStats(next);
  const owned = (armor ? state.ownedArmorIds : state.ownedWeaponIds).includes(id);
  const equipped = (armor ? state.equippedArmor[armor.slot] : state.equippedWeaponId) === id;
  const locked = state.hr < item.unlockHr;
  const disabled = locked || (!owned && !canAfford(state, item.craftCost)) || equipped;
  const bonus = armor?.setBonusId && SET_BONUSES[armor.setBonusId];
  const metrics = [ ['参考 DPS', 'estimatedDps'], ['攻击', 'trueRaw'], ['防御', 'defense'],
    ['体力', 'maxHp'], ['弱点会心 %', 'weaknessAffinity'], ['属性值', 'elementValue'] ] as const;
  return <dialog ref={dialog} onCancel={onClose} aria-label="装备试穿" className="fitting-room">
    <div className="flex items-center justify-between text-sm font-bold">
      试穿 · {item.name}
      <button aria-label="取消试穿" className="p-2" onClick={onClose}><X size={18}/></button>
    </div>
    <div className="h-[min(39dvh,330px)] overflow-hidden rounded-lg">
      <HunterModel loadout={currentLoadout(next)} previewSet={armor?.setKey ?? WEAPONS[id].series} />
    </div>
    <div className="grid grid-cols-3 gap-2 my-3 text-xs tabular-nums">
      {metrics.map(([label,key]) => <div key={key}>
        <div className="text-[#aba59c] text-[10px]">{label}</div>
        {stats[key]} → <strong style={{ color: after[key] === stats[key] ? '#f1e4ce' : after[key] > stats[key] ? '#75ddb1' : '#ff946f' }}>{after[key]}</strong>
      </div>)}
    </div>
    <div className="text-xs text-[#f4d189]">{Object.entries(item.skills).map(([k,v]) => SKILLS[k as keyof typeof SKILLS].name + ' Lv.' + v).join(' · ')}</div>
    {bonus && <div className="mt-2 text-xs leading-relaxed text-stone-300">
      <b>{bonus.name} · {after.activeSetBonuses.find(b => b.id === bonus.id)?.pieces ?? 1}/5</b>
      <p>{bonus.twoPieceDesc}</p><p>{bonus.fourPieceDesc}</p>
    </div>}
    <button disabled={disabled} className="mt-3 flex items-center justify-center gap-1 w-full p-3 rounded-lg bg-[#efc575] disabled:bg-stone-500 font-bold text-xs text-black" onClick={onEquip}>
      {!disabled && <Check size={15}/>}
      {equipped ? '当前装备' : locked ? 'HR' + item.unlockHr + ' 解锁' : owned ? '确认装备' : disabled ? '素材或金钱不足' : '锻造并装备 · ' + item.craftCost.zenny + 'z'}
    </button>
  </dialog>;
}
