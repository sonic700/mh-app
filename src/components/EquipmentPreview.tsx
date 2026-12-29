import { useEffect, useRef } from 'react';
import { X, Check } from 'lucide-react';
import type { GameState, HunterDerivedStats } from '../types/game';
import { ARMORS } from '../data/equipment';
import { resolveWeapon } from '../engine/artian';
import { SET_BONUSES, SKILLS } from '../data/skills';
import { ARMOR_MODEL_META, hasPortrait } from '../data/visuals';
import { canAfford } from '../engine/actions';
import { WEAPON_SHOWCASE } from './sprites/WeaponVfx';
import { computeHunterStats, isHighRankUnlocked, STATUS_META } from '../engine/stats';
import { currentLoadout } from '../engine/hunterAppearance';
import { HunterModel } from './sprites/HunterModel';

const RES_LABELS = [
  ['fire', '火'],
  ['water', '水'],
  ['thunder', '雷'],
  ['ice', '冰'],
  ['dragon', '龙'],
] as const;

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
  const weapon = !armor ? resolveWeapon(state, id) : null;
  const item = armor ?? weapon!;
  const next = armor ? { ...state, equippedArmor: { ...state.equippedArmor, [armor.slot]: id } }
    : { ...state, equippedWeaponId: id };
  const after = computeHunterStats(next);
  const owned = armor
    ? state.ownedArmorIds.includes(id)
    : state.ownedWeaponIds.includes(id) || Boolean(state.artianWeapons?.some((w) => w.id === id));
  const equipped = (armor ? state.equippedArmor[armor.slot] : state.equippedWeaponId) === id;
  const locked = state.hr < item.unlockHr || (item.rank === 'high' && !isHighRankUnlocked(state) && !owned);
  const disabled = locked || (!owned && !canAfford(state, item.craftCost)) || equipped;
  const bonus = armor?.setBonusId && SET_BONUSES[armor.setBonusId];
  const previewSetKey = armor?.setKey ?? weapon!.series;
  const modelMeta = armor && hasPortrait(previewSetKey) ? ARMOR_MODEL_META[previewSetKey] : null;
  const weaponShowcase = weapon ? WEAPON_SHOWCASE[weapon.type] : null;
  const metrics = [ ['参考 DPS', 'estimatedDps'], ['攻击', 'trueRaw'], ['防御', 'defense'],
    ['体力', 'maxHp'], ['弱点会心 %', 'weaknessAffinity'], ['属性值', 'elementValue'] ] as const;
  return <dialog ref={dialog} onCancel={onClose} aria-label="装备试穿" className="fitting-room">
    <div className="flex items-center justify-between text-sm font-bold">
      试穿 · {item.name}
      <button aria-label="取消试穿" className="p-2" onClick={onClose}><X size={18}/></button>
    </div>
    <div className="h-[min(39dvh,330px)] overflow-hidden rounded-lg">
      <HunterModel loadout={currentLoadout(next)} previewSet={previewSetKey} mode={armor ? 'armor' : 'weapon'} />
    </div>
    {modelMeta && <div className="mt-2 px-2.5 py-1.5 rounded-lg bg-black/40 border border-[#d6a34a]/25 text-[11px] leading-snug">
      <span className="font-bold text-[#f4d189]">荒野外观复刻 · {modelMeta.motif}：</span>
      <span className="text-stone-300">{modelMeta.modelNotes}</span>
    </div>}
    {weapon?.status && weapon.status !== 'none' && weapon.statusValue && (
      <div
        className="mt-2 px-2.5 py-1.5 rounded-lg border text-[11px] leading-snug"
        style={{
          backgroundColor: STATUS_META[weapon.status].bg,
          borderColor: `${STATUS_META[weapon.status].color}55`,
          color: STATUS_META[weapon.status].color,
        }}
      >
        <span className="font-bold">
          {STATUS_META[weapon.status].icon} 异常状态 · {STATUS_META[weapon.status].label}
          {weapon.statusValue}：
        </span>
        <span className="text-stone-200">{STATUS_META[weapon.status].desc}</span>
      </div>
    )}
    {weaponShowcase && <div className="mt-2 px-2.5 py-1.5 rounded-lg bg-black/40 border border-[#d6a34a]/25 text-[11px] leading-snug">
      <span className="font-bold" style={{ color: weaponShowcase.accent }}>招牌战斗演出：</span>
      <span className="text-stone-200">{weaponShowcase.signatureTagline}</span>
    </div>}
    {armor && Object.keys(armor.elementRes).length > 0 && <div className="mt-2 grid grid-cols-5 gap-1 text-center text-[10px] tabular-nums">
      {RES_LABELS.map(([k, label]) => {
        const val = armor.elementRes[k] ?? 0;
        return <div key={k} className="rounded bg-black/35 py-1 border border-white/6">
          <div className="text-[#9b9589]">{label}耐</div>
          <div className={`font-bold ${val > 0 ? 'text-emerald-300' : val < 0 ? 'text-rose-300' : 'text-stone-400'}`}>
            {val > 0 ? `+${val}` : val}
          </div>
        </div>;
      })}
    </div>}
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
