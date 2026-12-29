import { Check, Cog, Eye, Gem, Lock, RefreshCw, Sparkles, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { DECORATION_LIST, DECORATIONS } from '../data/decorations';
import { WEAPON_TYPE_META } from '../data/equipment';
import { MATERIALS } from '../data/materials';
import { MONSTERS } from '../data/monsters';
import { SKILLS } from '../data/skills';
import { WEAPON_HUNTER_IMAGES } from '../data/visuals';
import { canAfford } from '../engine/actions';
import {
  ARTIAN_TRAIT_CONFIG,
  ARTIAN_ROLL_META,
  artianCraftCost,
  artianReinforceCost,
  artianResetCost,
  artianToWeaponDefinition,
  evaluateArtianGrade,
  MAX_ARTIAN_ROLLS,
  MAX_ARTIAN_WEAPONS,
  type ArtianAffinityTrait,
} from '../engine/artian';
import {
  availableDecorationCount,
  computeHunterStats,
  ELEMENT_META,
  isHighRankUnlocked,
  matchText,
  SHARPNESS_META,
  STATUS_META,
  targetDps,
} from '../engine/stats';
import type { GameState, WeaponType } from '../types/game';

interface ArtianForgePanelProps {
  state: GameState;
  defaultWeaponType: WeaponType;
  onCraftArtian: (
    type: WeaponType,
    trait: ArtianAffinityTrait,
    basePartBonus: 'attack' | 'affinity',
    customName?: string
  ) => void;
  onReinforceArtian: (artianId: string) => void;
  onResetArtianRolls: (artianId: string) => void;
  onDismantleArtian: (artianId: string) => void;
  onEquipWeapon: (weaponId: string) => void;
  onSocketWeaponDecoration: (weaponId: string, slotIndex: number, decoId: string | null) => void;
  onPreviewWeapon: (weaponId: string) => void;
  onInspectMaterial: (materialId: string, neededQty?: number) => void;
}

const TRAIT_ORDER: ArtianAffinityTrait[] = [
  'fire',
  'water',
  'thunder',
  'ice',
  'dragon',
  'paralysis',
  'poison',
  'blast',
  'sleep',
  'none',
];
const GEM_DISPLAY_ORDER: ArtianAffinityTrait[] = ['fire', 'water', 'thunder', 'ice', 'dragon', 'none'];

export function ArtianForgePanel({
  state,
  defaultWeaponType,
  onCraftArtian,
  onReinforceArtian,
  onResetArtianRolls,
  onDismantleArtian,
  onEquipWeapon,
  onSocketWeaponDecoration,
  onPreviewWeapon,
  onInspectMaterial,
}: ArtianForgePanelProps) {
  const [selectedType, setSelectedType] = useState<WeaponType>(defaultWeaponType);
  const [selectedTrait, setSelectedTrait] = useState<ArtianAffinityTrait>('thunder');
  const [partBonus, setPartBonus] = useState<'attack' | 'affinity'>('attack');
  const [customName, setCustomName] = useState('');
  const [activeSocket, setActiveSocket] = useState<{ weaponId: string; slotIndex: number } | null>(
    null
  );

  const highRankUnlocked = isHighRankUnlocked(state);
  const artians = state.artianWeapons ?? [];
  const craftCost = artianCraftCost(selectedTrait);
  const affordable = highRankUnlocked && artians.length < MAX_ARTIAN_WEAPONS && canAfford(state, craftCost);
  const traitCfg = ARTIAN_TRAIT_CONFIG[selectedTrait];
  const target = state.combat
    ? MONSTERS[state.combat.monsterId]
    : state.mode === 'hunt'
      ? MONSTERS[state.targetMonsterId]
      : null;

  const previewBaseRaw =
    220 + (partBonus === 'attack' ? 15 : 0) + (selectedTrait === 'none' ? 12 : 0);
  const previewBaseAff = 5 + (partBonus === 'affinity' ? 15 : 0);
  const previewBaseElem = traitCfg.element === 'none' ? 0 : 340;
  const previewBaseStatus = traitCfg.status === 'none' ? 0 : 280;

  return (
    <div className="flex flex-col gap-2.5">
      {/* Resource & Apex Gem Overview */}
      <section className="rounded-2xl p-2.5 bg-gradient-to-br from-[#1d172a] via-[#151822] to-[#12141a] border border-purple-400/35">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-1.5">
            <Cog className="w-4 h-4 text-amber-300" />
            <span className="text-xs font-extrabold text-[#f7dca0]">
              R8 古代机械武器工坊（Artian）
            </span>
          </div>
          <span className="px-1.5 py-0.5 rounded bg-purple-500/20 border border-purple-400/40 text-[9px] font-bold text-purple-200 tabular-nums">
            {artians.length}/{MAX_ARTIAN_WEAPONS} 把
          </span>
        </div>
        <p className="text-[10px] text-[#b4aca0] leading-snug mb-2">
          讨伐上位/历战生态霸主与高危调查掉落「古代机械零件(R8)」「霸主宝玉」「七彩矿石」。组装即享{' '}
          <strong className="text-[#f4d189]">3×③级全能孔位</strong> 与{' '}
          <strong className="text-purple-200">5 词条复原强化</strong>（1条斩味即晋升白斩，追梦4攻1斩毕业胚！）。
        </p>

        <div className="grid grid-cols-2 gap-1.5 text-[10px] mb-1.5">
          <button
            type="button"
            onClick={() => onInspectMaterial('artian_part_r8')}
            className="px-2 py-1 rounded-xl bg-black/45 border border-purple-400/25 flex items-center justify-between active:scale-95 transition"
          >
            <span className="text-purple-200">⚙ 古代机械零件(R8) ⌕</span>
            <strong className="text-amber-200 tabular-nums">
              {state.materials.artian_part_r8 ?? 0}
            </strong>
          </button>
          <button
            type="button"
            onClick={() => onInspectMaterial('orichalcite')}
            className="px-2 py-1 rounded-xl bg-black/45 border border-cyan-400/25 flex items-center justify-between active:scale-95 transition"
          >
            <span className="text-cyan-200">🌈 七彩矿石 ⌕</span>
            <strong className="text-amber-200 tabular-nums">
              {state.materials.orichalcite ?? 0}
            </strong>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1 text-[9px]">
          {GEM_DISPLAY_ORDER.map((el) => {
            const cfg = ARTIAN_TRAIT_CONFIG[el];
            const qty = state.materials[cfg.gemId] ?? 0;
            return (
              <button
                key={el}
                type="button"
                onClick={() => onInspectMaterial(cfg.gemId)}
                className="px-1.5 py-1 rounded-lg bg-black/35 border border-white/6 flex items-center justify-between gap-1 active:scale-95 transition"
              >
                <span className="truncate" style={{ color: cfg.color }}>
                  {MATERIALS[cfg.gemId]?.name.replace(/的.+/, '玉') ?? cfg.prefix}
                </span>
                <span
                  className={`font-bold tabular-nums ${qty > 0 ? 'text-emerald-300' : 'text-[#6e695f]'}`}
                >
                  ×{qty}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Lock Banner if Low Rank */}
      {!highRankUnlocked && (
        <div className="rounded-2xl p-2.5 bg-amber-950/35 border border-amber-400/35 text-[10px] text-amber-200 flex items-center gap-2">
          <Lock className="w-4 h-4 shrink-0 text-amber-300" />
          <span>
            需先推进下位主线并击败最终BOSS【白炽龙】解锁上位任务，即可获取 R8 零件并正式组装机械武器！
          </span>
        </div>
      )}

      {/* Assembly Workbench */}
      <section className="guild-card rounded-2xl p-2.5 flex flex-col gap-2">
        <div className="text-[11px] font-extrabold text-[#f4ead6] flex items-center justify-between">
          <span>① 组装新 R8 机械武器（融入霸主宝玉）</span>
          <span className="text-[10px] text-[#f2c97d]">固定 ③ ③ ③ 孔</span>
        </div>

        {/* 14 Weapon Type Picker */}
        <div className="flex gap-1 overflow-x-auto pb-1 wilds-scroll">
          {(Object.keys(WEAPON_TYPE_META) as WeaponType[]).map((wt) => (
            <button
              key={wt}
              type="button"
              onClick={() => setSelectedType(wt)}
              className={`px-2 py-1 rounded-lg text-[10px] font-bold shrink-0 border transition ${
                selectedType === wt
                  ? 'bg-[#d6a34a]/22 border-[#d6a34a]/60 text-[#f7dca0]'
                  : 'bg-black/35 border-white/8 text-[#9c9588]'
              }`}
            >
              {WEAPON_TYPE_META[wt].name}
            </button>
          ))}
        </div>

        {/* 10 Element + 4 Status Ailment + Apex Gem Picker */}
        <div className="grid grid-cols-5 gap-1">
          {TRAIT_ORDER.map((tr) => {
            const cfg = ARTIAN_TRAIT_CONFIG[tr];
            const gemQty = state.materials[cfg.gemId] ?? 0;
            const active = selectedTrait === tr;
            return (
              <button
                key={tr}
                type="button"
                onClick={() => setSelectedTrait(tr)}
                className={`p-1.5 rounded-xl border text-center transition active:scale-95 ${
                  active ? 'bg-white/12' : 'bg-black/30 border-white/8'
                }`}
                style={{
                  borderColor: active ? `${cfg.color}95` : undefined,
                }}
              >
                <div className="text-[10px] font-extrabold truncate" style={{ color: cfg.color }}>
                  {cfg.label.replace('(+12攻)', '').replace('属性', '')}
                </div>
                <div
                  className={`text-[8px] font-bold tabular-nums mt-0.5 ${gemQty > 0 ? 'text-emerald-300' : 'text-rose-300'}`}
                >
                  玉{gemQty}
                </div>
              </button>
            );
          })}
        </div>

        {/* 3-Part Base Focus */}
        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              { id: 'attack', label: '3× 攻击零件底座', desc: '基础攻击 +15（物理/爆发推荐）' },
              { id: 'affinity', label: '3× 会心零件底座', desc: '基础会心 +15%（满暴/属会推荐）' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPartBonus(opt.id)}
              className={`p-1.5 rounded-xl border text-left transition ${
                partBonus === opt.id
                  ? 'bg-amber-500/16 border-amber-400/55 text-[#f7dca0]'
                  : 'bg-black/30 border-white/8 text-[#9b9589]'
              }`}
            >
              <div className="text-[10px] font-bold">{opt.label}</div>
              <div className="text-[9px] opacity-80">{opt.desc}</div>
            </button>
          ))}
        </div>

        {/* Preview + Name + Craft Action */}
        <div className="p-2 rounded-xl bg-black/45 border border-white/8 flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <img
              src={WEAPON_HUNTER_IMAGES[selectedType]}
              alt={WEAPON_TYPE_META[selectedType].name}
              className="w-10 h-10 rounded-lg object-cover border border-purple-400/45 shrink-0"
              draggable={false}
            />
            <div className="min-w-0 flex-1">
              <input
                type="text"
                maxLength={20}
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder={`机械${WEAPON_TYPE_META[selectedType].name}·${traitCfg.prefix}（可自定义命名）`}
                className="w-full px-2 py-1 rounded-lg bg-[#111318] border border-white/12 text-[11px] font-bold text-[#f6ecd7] placeholder:text-[#6f695e] focus:outline-none focus:border-amber-400/50"
              />
              <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-[9px] text-[#cfc7b8] tabular-nums">
                <span>初始攻 {previewBaseRaw}</span>
                <span>会心 {previewBaseAff}%</span>
                {previewBaseStatus > 0 ? (
                  <span className="font-bold" style={{ color: STATUS_META[traitCfg.status].color }}>
                    {STATUS_META[traitCfg.status].icon}
                    {STATUS_META[traitCfg.status].label}
                    {previewBaseStatus}
                  </span>
                ) : (
                  <span style={{ color: ELEMENT_META[traitCfg.element].color }}>
                    {previewBaseElem > 0
                      ? `${ELEMENT_META[traitCfg.element].label}${previewBaseElem}`
                      : '纯物理'}
                  </span>
                )}
                <span className="text-sky-300">蓝斩(1斩升白斩)</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-1 text-[9px] tabular-nums">
            <span
              className={`px-1.5 py-0.5 rounded bg-black/45 ${
                state.zenny >= craftCost.zenny ? 'text-[#e5d5b3]' : 'text-rose-400'
              }`}
            >
              {craftCost.zenny}z
            </span>
            {Object.entries(craftCost.materials).map(([mid, qty]) => {
              const have = state.materials[mid] ?? 0;
              const lacking = have < qty;
              return (
                <button
                  key={mid}
                  type="button"
                  onClick={() => onInspectMaterial(mid, qty)}
                  className={`px-1.5 py-0.5 rounded bg-black/45 border transition active:scale-95 ${
                    lacking
                      ? 'border-rose-400/45 text-rose-300 underline decoration-dotted'
                      : 'border-transparent text-emerald-300'
                  }`}
                >
                  {MATERIALS[mid]?.name ?? mid} {have}/{qty}
                  {lacking ? ' ⌕' : ''}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={!affordable}
            onClick={() => {
              onCraftArtian(selectedType, selectedTrait, partBonus, customName);
              setCustomName('');
            }}
            className="w-full py-2 rounded-xl bg-gradient-to-r from-[#d6a34a] via-[#e2b969] to-[#c47dff] disabled:opacity-35 text-[#141008] text-xs font-black flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <Cog className="w-3.5 h-3.5" />
            {artians.length >= MAX_ARTIAN_WEAPONS
              ? `机械武器库已满 (${MAX_ARTIAN_WEAPONS}/${MAX_ARTIAN_WEAPONS})`
              : highRankUnlocked
                ? '组装 R8 机械武器并装备'
                : '需解锁上位任务'}
          </button>
        </div>
      </section>

      {/* Crafted Artian Weapons Roster + 5-Roll Reinforcement + 3x Lv3 Sockets */}
      <section className="flex flex-col gap-2">
        <div className="text-[11px] font-extrabold text-[#f4ead6] px-0.5 flex items-center justify-between">
          <span>② 我的 R8 机械武器 · 5 词条复原与 3×③级嵌石</span>
          <span className="text-[9px] text-[#9b9589]">复原可随时重置洗练</span>
        </div>

        {artians.length === 0 ? (
          <div className="guild-card rounded-2xl p-4 text-center text-[11px] text-[#8d867a]">
            尚未组装 R8 机械武器。讨伐上位/历战生态霸主或承接高危调查收集零件与霸主宝玉吧！
          </div>
        ) : (
          artians.map((inst) => {
            const def = artianToWeaponDefinition(inst);
            const equipped = state.equippedWeaponId === inst.id;
            const grade = evaluateArtianGrade(inst);
            const canRollMore = inst.rolls.length < MAX_ARTIAN_ROLLS;
            const rollCost = artianReinforceCost(inst.rolls.length);
            const canAffordRoll = canRollMore && canAfford(state, rollCost);
            const resetCost = artianResetCost();
            const canAffordReset = inst.rolls.length > 0 && canAfford(state, resetCost);
            const socketedList = state.weaponDecorations?.[inst.id] ?? [];
            const candStats = computeHunterStats({ ...state, equippedWeaponId: inst.id });

            return (
              <div
                key={inst.id}
                className={`rounded-2xl p-2.5 border transition ${
                  equipped
                    ? 'bg-gradient-to-br from-[#231b2e] via-[#191620] to-[#13141a] border-[#d6a34a]/70'
                    : 'guild-card border-purple-400/25'
                }`}
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <img
                      src={WEAPON_HUNTER_IMAGES[inst.type]}
                      alt={inst.name}
                      className="w-10 h-10 rounded-lg object-cover border border-[#d6a34a]/40 shrink-0"
                      draggable={false}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 flex-wrap">
                        <span className="text-xs font-extrabold text-[#f7dca0] truncate">
                          {inst.name}
                        </span>
                        <span className="px-1 py-[1px] rounded bg-purple-500/25 border border-purple-400/50 text-[9px] font-black text-purple-200">
                          R8
                        </span>
                        <span
                          className="px-1.5 py-[1px] rounded text-[9px] font-bold"
                          style={{
                            color: grade.color,
                            backgroundColor: `${grade.color}1c`,
                          }}
                        >
                          {grade.label}
                        </span>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[10px] tabular-nums">
                        <span className="text-[#eee5d2] font-bold">攻 {def.trueRaw}</span>
                        <span className="text-amber-300">会 {def.affinity}%</span>
                        {def.status && def.status !== 'none' && def.statusValue ? (
                          <span
                            className="font-bold"
                            style={{ color: STATUS_META[def.status].color }}
                          >
                            {STATUS_META[def.status].icon}
                            {STATUS_META[def.status].label}
                            {def.statusValue}
                          </span>
                        ) : (
                          <span style={{ color: ELEMENT_META[def.element].color }}>
                            {def.elementValue > 0
                              ? `${ELEMENT_META[def.element].label}${def.elementValue}`
                              : '纯物理'}
                          </span>
                        )}
                        <span style={{ color: SHARPNESS_META[def.sharpness].color }}>
                          {SHARPNESS_META[def.sharpness].label}
                        </span>
                        <span className="text-[#9b9589]">
                          {WEAPON_TYPE_META[inst.type].name}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={equipped}
                      onClick={() => onEquipWeapon(inst.id)}
                      className={`px-2.5 py-1 rounded-xl text-[10px] font-extrabold flex items-center gap-1 active:scale-95 ${
                        equipped
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                          : 'bg-[#d6a34a] text-[#141008]'
                      }`}
                    >
                      {equipped ? (
                        <>
                          <Check className="w-3 h-3" />
                          装备中
                        </>
                      ) : (
                        '装备'
                      )}
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onPreviewWeapon(inst.id)}
                        className="px-1.5 py-0.5 rounded bg-white/8 text-[9px] text-[#f4d38e] flex items-center gap-0.5"
                      >
                        <Eye className="w-2.5 h-2.5" />
                        试穿
                      </button>
                      {!equipped && (
                        <button
                          type="button"
                          onClick={() => onDismantleArtian(inst.id)}
                          title="拆解回收零件与70%七彩矿石"
                          className="px-1.5 py-0.5 rounded bg-rose-500/15 text-[9px] text-rose-300 flex items-center gap-0.5"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                          拆解
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {target && (
                  <div className="mt-1 text-[9px] text-[#9ddac6] tabular-nums">
                    对 {target.name}：{matchText(target, def.element, def.status)} · 预计{' '}
                    {targetDps(candStats, target)} DPS
                  </div>
                )}

                {/* 5 Reinforcement Roll Slots */}
                <div className="mt-2 pt-2 border-t border-white/8">
                  <div className="flex items-center justify-between text-[9px] text-[#a8a194] mb-1">
                    <span>复原强化词条 ({inst.rolls.length}/{MAX_ARTIAN_ROLLS})</span>
                    <span>
                      底座：{inst.basePartBonus === 'attack' ? '3×攻零件(+15)' : '3×会心零件(+15%)'}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {Array.from({ length: MAX_ARTIAN_ROLLS }).map((_, idx) => {
                      const roll = inst.rolls[idx];
                      if (!roll) {
                        return (
                          <div
                            key={idx}
                            className="py-1 rounded-lg border border-dashed border-white/15 bg-black/25 text-center text-[9px] text-[#6d675c]"
                          >
                            +{idx + 1}
                          </div>
                        );
                      }
                      const meta = ARTIAN_ROLL_META[roll];
                      return (
                        <div
                          key={idx}
                          className="py-1 px-0.5 rounded-lg border text-center text-[9px] font-bold truncate"
                          style={{
                            color: meta.color,
                            borderColor: `${meta.color}55`,
                            backgroundColor: `${meta.color}1a`,
                          }}
                        >
                          {meta.short}
                        </div>
                      );
                    })}
                  </div>

                  {/* Reinforce / Reset Buttons */}
                  <div className="mt-1.5 flex items-center gap-1.5">
                    {canRollMore ? (
                      <button
                        type="button"
                        disabled={!canAffordRoll}
                        onClick={() => onReinforceArtian(inst.id)}
                        className="flex-1 py-1.5 px-2 rounded-xl bg-amber-500/20 border border-amber-400/50 disabled:opacity-35 text-[10px] font-extrabold text-amber-200 flex items-center justify-center gap-1 active:scale-95"
                      >
                        <Sparkles className="w-3 h-3" />
                        复原抽取 ({rollCost.materials.orichalcite}七彩矿 · {rollCost.zenny}z)
                      </button>
                    ) : (
                      <div className="flex-1 py-1.5 px-2 rounded-xl bg-emerald-500/12 border border-emerald-400/30 text-[10px] font-bold text-emerald-300 text-center">
                        ✓ 已复原满 5 词条
                      </div>
                    )}
                    {inst.rolls.length > 0 && (
                      <button
                        type="button"
                        disabled={!canAffordReset}
                        onClick={() => onResetArtianRolls(inst.id)}
                        className="py-1.5 px-2 rounded-xl bg-purple-500/18 border border-purple-400/45 disabled:opacity-35 text-[10px] font-bold text-purple-200 flex items-center gap-1 shrink-0 active:scale-95"
                      >
                        <RefreshCw className="w-3 h-3" />
                        洗练({resetCost.materials.orichalcite}矿)
                      </button>
                    )}
                  </div>
                </div>

                {/* 3x Lv3 Decoration Slots */}
                <div className="mt-2 pt-2 border-t border-white/8">
                  <div className="text-[9px] text-[#a8a194] mb-1 flex items-center gap-1">
                    <Gem className="w-3 h-3 text-sky-300" />
                    R8 专属 3×③级装饰品孔位（点孔位自由嵌石）
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {[0, 1, 2].map((slotIdx) => {
                      const decoId = socketedList[slotIdx] ?? null;
                      const deco = decoId ? DECORATIONS[decoId] : null;
                      const isOpen =
                        activeSocket?.weaponId === inst.id && activeSocket.slotIndex === slotIdx;
                      return (
                        <button
                          key={slotIdx}
                          type="button"
                          onClick={() =>
                            setActiveSocket(isOpen ? null : { weaponId: inst.id, slotIndex: slotIdx })
                          }
                          className={`py-1 px-1.5 rounded-lg border text-[9px] font-bold truncate transition active:scale-95 ${
                            isOpen
                              ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                              : deco
                                ? 'bg-amber-500/15 border-amber-400/45 text-[#f6d99a]'
                                : 'bg-black/35 border-white/12 text-[#8d867a]'
                          }`}
                        >
                          {deco
                            ? `③ ${SKILLS[deco.skillId].name}+${deco.skillLevel}`
                            : '③ 空孔位'}
                        </button>
                      );
                    })}
                  </div>

                  {/* Inline Decoration Picker Drawer */}
                  {activeSocket?.weaponId === inst.id && (
                    <div className="mt-1.5 p-2 rounded-xl bg-[#0e1016] border border-sky-400/40">
                      <div className="flex items-center justify-between text-[9px] text-sky-200 mb-1.5">
                        <span>选择要镶嵌到第 {activeSocket.slotIndex + 1} 个 ③级孔的宝珠：</span>
                        {socketedList[activeSocket.slotIndex] && (
                          <button
                            type="button"
                            onClick={() => {
                              onSocketWeaponDecoration(inst.id, activeSocket.slotIndex, null);
                              setActiveSocket(null);
                            }}
                            className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-bold"
                          >
                            卸下
                          </button>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1 max-h-28 overflow-y-auto wilds-scroll">
                        {DECORATION_LIST.filter((d) => availableDecorationCount(state, d.id) > 0).map(
                          (d) => (
                            <button
                              key={d.id}
                              type="button"
                              onClick={() => {
                                onSocketWeaponDecoration(inst.id, activeSocket.slotIndex, d.id);
                                setActiveSocket(null);
                              }}
                              className="px-1.5 py-1 rounded-lg bg-white/8 border border-white/12 text-[9px] text-[#f4ead6] hover:border-amber-400/50 active:scale-95"
                            >
                              {d.name} · {SKILLS[d.skillId].name}+{d.skillLevel} (余{availableDecorationCount(state, d.id)})
                            </button>
                          )
                        )}
                        {DECORATION_LIST.every((d) => availableDecorationCount(state, d.id) === 0) && (
                          <span className="text-[9px] text-[#8d867a]">
                            暂无空闲宝珠，可前往「💎炼金」制作或在狩猎/高危调查中掉落。
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}
