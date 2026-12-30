import { Check, Gem, Hammer, Lock, RotateCcw, Sliders, Sparkles, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DECORATION_LIST, DECORATIONS } from '../data/decorations';
import { ARMORS } from '../data/equipment';
import { MATERIALS } from '../data/materials';
import { MONSTERS } from '../data/monsters';
import { SKILLS } from '../data/skills';
import { canAfford } from '../engine/actions';
import { resolveWeapon } from '../engine/artian';
import { resolveArmor } from '../engine/charms';
import {
  buildLoadoutForDesiredSkills,
  type DesiredSkillBuildOptions,
} from '../engine/loadouts';
import { computeHunterStats, targetDps } from '../engine/stats';
import type { ArmorSlot, GameState, SkillId } from '../types/game';

interface SkillBuildPlannerModalProps {
  state: GameState;
  onApplyDesiredBuild: (
    desiredSkills: Partial<Record<SkillId, number>>,
    options: DesiredSkillBuildOptions & { craftCharmIfNeeded?: boolean }
  ) => void;
  onCraftDecoration: (decoId: string) => void;
  onInspectMaterial: (matId: string, neededQty?: number) => void;
  onClose: () => void;
}

const SLOT_ICON: Record<1 | 2 | 3, string> = { 1: '①', 2: '②', 3: '③' };

const ORDERED_SKILLS: SkillId[] = [
  'attack_boost',
  'critical_eye',
  'weakness_exploit',
  'critical_boost',
  'element_boost',
  'crit_element',
  'agitator',
  'burst',
  'maximum_might',
  'flayer',
  'counterstrike',
  'resentment',
  'antivirus',
  'partbreaker',
  'focus',
  'divine_blessing',
  'health_boost',
  'defense_boost',
  'botanist',
  'adaptability',
];

const QUICK_PRESETS: Array<{
  id: string;
  label: string;
  skills: Partial<Record<SkillId, number>>;
}> = [
  {
    id: 'crit_raw',
    label: '攻击+看破+弱特拉满',
    skills: { attack_boost: 5, critical_eye: 5, weakness_exploit: 5 },
  },
  {
    id: 'elem_crit',
    label: '弱特+超心+属性拉满',
    skills: { weakness_exploit: 5, critical_boost: 5, element_boost: 3, crit_element: 3 },
  },
  {
    id: 'wilds_meta',
    label: '挑战+连击+锁刃刺击',
    skills: { agitator: 5, burst: 5, flayer: 5 },
  },
  {
    id: 'tank_safe',
    label: '精灵加护+体力+防御',
    skills: { divine_blessing: 3, health_boost: 3, defense_boost: 5 },
  },
];

const SLOT_SHORT: Record<ArmorSlot, string> = {
  helm: '头',
  chest: '胸',
  arms: '腕',
  waist: '腰',
  legs: '腿',
  charm: '护石',
};

export function SkillBuildPlannerModal({
  state,
  onApplyDesiredBuild,
  onCraftDecoration,
  onInspectMaterial,
  onClose,
}: SkillBuildPlannerModalProps) {
  const [desired, setDesired] = useState<Partial<Record<SkillId, number>>>({
    attack_boost: 5,
    critical_eye: 5,
    weakness_exploit: 5,
  });
  const [keepWeapon, setKeepWeapon] = useState(true);
  const [preferHighestGearLevel, setPreferHighestGearLevel] = useState(true);
  const [lockCurrentCharm, setLockCurrentCharm] = useState(false);
  const [confirmCraftCharmId, setConfirmCraftCharmId] = useState<string | null>(null);

  const selectedEntries = (Object.entries(desired) as Array<[SkillId, number]>).filter(
    ([, lv]) => lv > 0
  );

  const preview = useMemo(() => {
    if (selectedEntries.length === 0) return null;
    return buildLoadoutForDesiredSkills(state, desired, {
      keepWeapon,
      lockCharmId: lockCurrentCharm ? state.equippedArmor.charm : null,
      preferHighestGearLevel,
      allowCraftableCharms: true,
    });
  }, [
    state,
    desired,
    keepWeapon,
    lockCurrentCharm,
    preferHighestGearLevel,
    selectedEntries.length,
  ]);

  const craftableCharm = preview?.craftableCharmId ? ARMORS[preview.craftableCharmId] ?? null : null;

  const previewStats = useMemo(() => {
    if (!preview) return null;
    return computeHunterStats({
      ...state,
      equippedWeaponId: preview.weaponId,
      equippedArmor: preview.equippedArmor,
      armorDecorations: preview.armorDecorations,
      weaponDecorations: preview.weaponDecorations,
    });
  }, [state, preview]);

  const previewSocketSummary = useMemo(() => {
    if (!preview) return [];
    const counts = new Map<string, number>();
    for (const arr of Object.values(preview.armorDecorations)) {
      for (const did of arr) {
        if (did && DECORATIONS[did]) counts.set(did, (counts.get(did) ?? 0) + 1);
      }
    }
    for (const arr of Object.values(preview.weaponDecorations)) {
      for (const did of arr) {
        if (did && DECORATIONS[did]) counts.set(did, (counts.get(did) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries()).map(([id, qty]) => ({ deco: DECORATIONS[id], qty }));
  }, [preview]);

  const previewSlotCounts = useMemo(() => {
    const res: Record<1 | 2 | 3, number> = { 1: 0, 2: 0, 3: 0 };
    if (!preview) return res;
    const w = resolveWeapon(state, preview.weaponId);
    for (const s of w.decoSlots ?? []) res[s] += 1;
    for (const slot of ['helm', 'chest', 'arms', 'waist', 'legs', 'charm'] as const) {
      const p = resolveArmor(state, preview.equippedArmor[slot]);
      for (const s of p?.decoSlots ?? []) res[s] += 1;
    }
    return res;
  }, [state, preview]);

  const recommendedMissingJewels = useMemo(() => {
    if (!preview || preview.missing.length === 0) return [];
    return preview.missing
      .map((m) => {
        const deco = DECORATION_LIST.find((d) => d.skillId === m.skillId);
        if (!deco) return null;
        const shortfall = Math.max(1, m.target - m.current);
        const compatibleSlots =
          (deco.slotSize <= 1 ? previewSlotCounts[1] : 0) +
          (deco.slotSize <= 2 ? previewSlotCounts[2] : 0) +
          previewSlotCounts[3];
        return { deco, shortfall, compatibleSlots };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [preview, previewSlotCounts]);

  const targetMonster = state.combat
    ? MONSTERS[state.combat.monsterId]
    : MONSTERS[state.targetMonsterId] ?? MONSTERS.chatacabra;

  const setSkillLv = (sid: SkillId, nextLv: number) => {
    const cap = SKILLS[sid].maxLevel;
    const clamped = Math.max(0, Math.min(cap, nextLv));
    setDesired((prev) => {
      const next = { ...prev };
      if (clamped <= 0) delete next[sid];
      else next[sid] = clamped;
      return next;
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-xs p-2.5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[392px] max-h-[88dvh] flex flex-col rounded-2xl bg-gradient-to-b from-[#1e1a15] via-[#15171e] to-[#111218] border border-[#f2c97d]/55 shadow-[0_0_30px_rgba(214,163,74,0.3)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 px-3.5 py-2.5 bg-black/35 border-b border-white/10 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-black text-[#fff3d6] flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-[#f2c97d]" />
              🎯 指定技能自动配装器（防溢出 + 自动填孔）
            </div>
            <div className="text-[9.5px] text-[#a8a194] mt-0.5">
              自选目标技能等级，自动从已拥有防具、炼金神护石与宝珠中解出最优混装！
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭技能配装器"
            className="p-1 rounded-lg bg-white/8 text-[#cfc7b8] shrink-0 active:scale-95"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto wilds-scroll p-3 flex flex-col gap-2.5">
          {/* Quick Presets */}
          <div className="flex flex-wrap gap-1">
            {QUICK_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setDesired({ ...p.skills })}
                className="px-2 py-1 rounded-lg bg-[#d6a34a]/16 border border-[#d6a34a]/40 text-[9.5px] font-bold text-[#f7dca0] active:scale-95"
              >
                {p.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setDesired({})}
              className="px-2 py-1 rounded-lg bg-white/8 border border-white/12 text-[9.5px] font-bold text-[#bdb4a4] flex items-center gap-0.5 active:scale-95"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              清空
            </button>
          </div>

          {/* Options */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-[#dfd5c1] px-0.5">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={preferHighestGearLevel}
                onChange={(e) => setPreferHighestGearLevel(e.target.checked)}
              />
              优先最高装等
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={keepWeapon}
                onChange={(e) => setKeepWeapon(e.target.checked)}
              />
              保留当前武器
            </label>
            {state.equippedArmor.charm && (
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={lockCurrentCharm}
                  onChange={(e) => setLockCurrentCharm(e.target.checked)}
                />
                锁定当前护石
              </label>
            )}
          </div>

          {/* 2-Column Skill Target Picker */}
          <div className="grid grid-cols-2 gap-1.5">
            {ORDERED_SKILLS.map((sid) => {
              const def = SKILLS[sid];
              const val = desired[sid] ?? 0;
              const active = val > 0;
              return (
                <div
                  key={sid}
                  className={`p-1.5 rounded-xl border transition ${
                    active
                      ? 'bg-[#d6a34a]/16 border-[#f2c97d]/55'
                      : 'bg-black/35 border-white/8'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span
                      className={`text-[10.5px] font-extrabold truncate ${
                        active ? 'text-[#fff2cf]' : 'text-[#cfc7b8]'
                      }`}
                    >
                      {def.name}
                    </span>
                    <span className="text-[9.5px] font-bold text-amber-300 tabular-nums shrink-0">
                      {val}/{def.maxLevel}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={val <= 0}
                      onClick={() => setSkillLv(sid, val - 1)}
                      className="w-6 h-5 rounded bg-black/50 border border-white/12 text-xs font-black text-[#e7decb] disabled:opacity-30 active:scale-95"
                    >
                      -
                    </button>
                    <button
                      type="button"
                      disabled={val >= def.maxLevel}
                      onClick={() => setSkillLv(sid, val + 1)}
                      className="w-6 h-5 rounded bg-black/50 border border-white/12 text-xs font-black text-[#e7decb] disabled:opacity-30 active:scale-95"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => setSkillLv(sid, val === def.maxLevel ? 0 : def.maxLevel)}
                      className={`flex-1 h-5 rounded text-[9px] font-black transition active:scale-95 ${
                        val === def.maxLevel
                          ? 'bg-amber-400 text-[#171005]'
                          : 'bg-white/10 text-[#f2d699]'
                      }`}
                    >
                      {val === def.maxLevel ? '已拉满' : '拉满'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Live Solved Build Preview */}
          {preview && previewStats && (
            <div className="rounded-xl p-2.5 bg-black/55 border border-purple-400/40 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-1 text-[10.5px]">
                <span className="font-black text-purple-200 flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-300" />
                  实时解算预览
                </span>
                <span className="text-[10px] font-bold text-[#9ddac6] tabular-nums">
                  {targetDps(previewStats, targetMonster)} DPS · 防{previewStats.defense} · 嵌珠{preview.socketedCount}颗
                </span>
              </div>

              {/* Target Skill Fulfillment Pills */}
              <div className="flex flex-wrap gap-1">
                {selectedEntries.map(([sid, want]) => {
                  const got = preview.achieved[sid] ?? 0;
                  const met = got >= want;
                  return (
                    <span
                      key={sid}
                      className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold tabular-nums border ${
                        met
                          ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                          : 'bg-amber-500/18 border-amber-400/50 text-amber-200'
                      }`}
                    >
                      {SKILLS[sid].name} {got}/{want} {met ? '✓' : `差${want - got}`}
                    </span>
                  );
                })}
                {preview.overflowAfter === 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-400/45 text-[9.5px] font-bold text-sky-200">
                    ✓ 0溢出
                  </span>
                )}
              </div>

              {/* 6-Slot Resulting Pieces */}
              <div className="grid grid-cols-3 gap-1 text-[9px]">
                {(['helm', 'chest', 'arms', 'waist', 'legs', 'charm'] as const).map((slot) => {
                  const piece = resolveArmor(state, preview.equippedArmor[slot]);
                  const needsCraft =
                    slot === 'charm' &&
                    Boolean(preview.craftableCharmId && piece?.id === preview.craftableCharmId);
                  return (
                    <div
                      key={slot}
                      className={`px-1.5 py-1 rounded border truncate ${
                        needsCraft
                          ? 'bg-amber-500/18 border-amber-400/60'
                          : 'bg-white/5 border-white/6'
                      }`}
                    >
                      <span className="text-[#9b9589] mr-1">
                        {SLOT_SHORT[slot]}
                        {needsCraft ? '🔨' : ''}
                      </span>
                      <span
                        className={`font-semibold ${
                          needsCraft ? 'text-amber-200' : 'text-[#f4ead6]'
                        }`}
                      >
                        {piece ? piece.name.replace('α', '') : '空'}
                      </span>
                    </div>
                  );
                })}
              </div>

              {craftableCharm && (
                <div className="px-2 py-1.5 rounded-lg bg-amber-500/14 border border-amber-400/45 text-[9.5px] text-amber-100 leading-snug flex items-start gap-1.5">
                  <Hammer className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                  <span>
                    此方案包含未锻造护石 <strong className="text-[#fff2cf]">【{craftableCharm.name}】</strong>
                    （
                    {(Object.entries(craftableCharm.skills) as Array<[SkillId, number]>)
                      .map(([sid, lv]) => `${SKILLS[sid].name}+${lv}`)
                      .join(' · ')}
                    ），背包材料已充足！点击下方应用会弹窗询问是否锻造。
                  </span>
                </div>
              )}

              {/* Socketed Jewels Breakdown (Shows exact skill on each jewel!) */}
              {previewSocketSummary.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-0.5">
                  <span className="text-[9px] text-sky-300 font-bold self-center">已嵌珠技能：</span>
                  {previewSocketSummary.map(({ deco, qty }) => (
                    <span
                      key={deco.id}
                      className="px-1.5 py-0.5 rounded bg-sky-500/14 border border-sky-400/35 text-[9px] text-sky-100 font-semibold tabular-nums"
                    >
                      {SKILLS[deco.skillId].name}+{deco.skillLevel * qty} ({deco.name.replace(/【\d】/, '')}×{qty})
                    </span>
                  ))}
                </div>
              )}

              {/* Recommended Jewels to Craft for Missing Target Skills (with 1-Tap Melding!) */}
              {recommendedMissingJewels.length > 0 && (
                <div className="mt-1 pt-2 border-t border-white/10 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-1 text-[10px]">
                    <span className="font-black text-amber-200 flex items-center gap-1">
                      <Gem className="w-3 h-3 text-amber-300" />
                      推荐炼金补满宝珠（做完即实时重算！）
                    </span>
                    <span className="text-[9px] text-[#9b9589] tabular-nums">
                      孔位 ①×{previewSlotCounts[1]} ②×{previewSlotCounts[2]} ③×{previewSlotCounts[3]}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {recommendedMissingJewels.map(({ deco, shortfall, compatibleSlots }) => {
                      const ownedQty = state.ownedDecorations?.[deco.id] ?? 0;
                      const unlocked = state.hr >= deco.unlockHr;
                      const affordable = canAfford(state, deco.craftCost);
                      return (
                        <div
                          key={deco.id}
                          className="p-2 rounded-xl bg-white/5 border border-amber-400/30 flex flex-col gap-1"
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1 flex-wrap">
                                <span
                                  className="px-1 py-[0.5px] rounded text-[8.5px] font-bold"
                                  style={{ color: deco.color, backgroundColor: `${deco.color}22` }}
                                >
                                  {SLOT_ICON[deco.slotSize]}级孔
                                </span>
                                <span className="text-[10.5px] font-extrabold text-[#fff2cf]">
                                  {deco.name}
                                </span>
                                <span className="text-[9.5px] font-bold text-amber-300">
                                  {SKILLS[deco.skillId].name}+{deco.skillLevel}
                                </span>
                              </div>
                              <div className="text-[9px] text-[#b5ada0] mt-0.5 tabular-nums">
                                目标还差 {shortfall} 级 · 背包已有 {ownedQty} 颗
                                {compatibleSlots === 0 && (
                                  <span className="text-rose-300 ml-1">
                                    (当前装无{SLOT_ICON[deco.slotSize]}级孔)
                                  </span>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={!unlocked || !affordable}
                              onClick={() => onCraftDecoration(deco.id)}
                              className={`px-2 py-1 rounded-lg text-[9.5px] font-black shrink-0 flex items-center gap-0.5 active:scale-95 transition ${
                                !unlocked
                                  ? 'bg-white/6 text-[#857e72]'
                                  : affordable
                                    ? 'bg-gradient-to-r from-[#b8822c] to-[#f2c97d] text-[#141008]'
                                    : 'bg-white/6 border border-white/10 text-[#857e72]'
                              }`}
                            >
                              {!unlocked ? (
                                <>
                                  <Lock className="w-2.5 h-2.5" />
                                  HR{deco.unlockHr}
                                </>
                              ) : (
                                <>
                                  <Gem className="w-2.5 h-2.5" />
                                  炼金×1
                                </>
                              )}
                            </button>
                          </div>
                          {/* Clickable Material Costs */}
                          <div className="flex flex-wrap gap-1 text-[9px] tabular-nums">
                            <span
                              className={`px-1 py-[0.5px] rounded ${
                                state.zenny >= deco.craftCost.zenny
                                  ? 'bg-emerald-500/12 text-emerald-300'
                                  : 'bg-rose-500/15 text-rose-300'
                              }`}
                            >
                              {deco.craftCost.zenny}z
                            </span>
                            {Object.entries(deco.craftCost.materials).map(([matId, need]) => {
                              const have = state.materials[matId] ?? 0;
                              const lacking = have < need;
                              return (
                                <button
                                  key={matId}
                                  type="button"
                                  onClick={() => onInspectMaterial(matId, need)}
                                  className={`px-1 py-[0.5px] rounded border active:scale-95 ${
                                    lacking
                                      ? 'bg-rose-500/15 border-rose-400/45 text-rose-200 underline decoration-dotted'
                                      : 'bg-emerald-500/12 border-transparent text-emerald-300'
                                  }`}
                                >
                                  {MATERIALS[matId]?.name ?? matId} {have}/{need}
                                  {lacking ? ' ⌕' : ''}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Apply CTA */}
        <div className="shrink-0 p-3 bg-black/45 border-t border-white/10">
          <button
            type="button"
            disabled={!preview}
            onClick={() => {
              if (!preview) return;
              if (preview.craftableCharmId && ARMORS[preview.craftableCharmId]) {
                setConfirmCraftCharmId(preview.craftableCharmId);
                return;
              }
              onApplyDesiredBuild(desired, {
                keepWeapon,
                lockCharmId: lockCurrentCharm ? state.equippedArmor.charm : null,
                preferHighestGearLevel,
                allowCraftableCharms: false,
                craftCharmIfNeeded: false,
              });
              onClose();
            }}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#d6a34a] via-[#f2c97d] to-[#c47dff] disabled:opacity-35 text-[#141008] text-xs font-black flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <Check className="w-4 h-4" />
            {selectedEntries.length === 0
              ? '请先选择至少 1 个目标技能'
              : craftableCharm
                ? `🔨 一键应用配装（含待锻造护石：${craftableCharm.name}）`
                : '⚡ 一键应用配装并自动防溢出填孔'}
          </button>
        </div>

        {/* Confirm Crafting Required Charm Modal */}
        {confirmCraftCharmId && ARMORS[confirmCraftCharmId] && (() => {
          const targetCharm = ARMORS[confirmCraftCharmId];
          return (
            <div
              className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-xs p-4"
              onClick={() => setConfirmCraftCharmId(null)}
            >
              <div
                className="w-full max-w-[348px] rounded-2xl bg-gradient-to-b from-[#251d14] via-[#171820] to-[#121319] border border-[#f2c97d]/65 p-4 shadow-[0_0_28px_rgba(242,201,125,0.35)]"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center gap-1.5 text-sm font-black text-[#fff3d6]">
                  <Hammer className="w-4 h-4 text-amber-300 shrink-0" />
                  是否锻造配装所需护石？
                </div>
                <p className="mt-1.5 text-[11px] text-[#dfd5c1] leading-relaxed">
                  当前最优配装需要尚未打造的{' '}
                  <strong className="text-[#f7dca0]">【{targetCharm.name}】</strong>（R{targetCharm.rarity}），你背包里的素材和金钱已足够！是否直接打造并穿上？
                </p>

                <div className="mt-2.5 p-2.5 rounded-xl bg-black/45 border border-white/10 flex flex-col gap-1.5">
                  <div className="flex flex-wrap gap-1">
                    {(Object.entries(targetCharm.skills) as Array<[SkillId, number]>).map(
                      ([sid, lv]) => (
                        <span
                          key={sid}
                          className="px-1.5 py-0.5 rounded bg-[#d6a34a]/20 border border-[#d6a34a]/45 text-[10px] font-bold text-[#fde6a4]"
                        >
                          {SKILLS[sid].name} Lv.{lv}
                        </span>
                      )
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1 text-[10px] tabular-nums">
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-semibold">
                      {targetCharm.craftCost.zenny}z
                    </span>
                    {Object.entries(targetCharm.craftCost.materials).map(([matId, need]) => (
                      <span
                        key={matId}
                        className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-semibold"
                      >
                        {MATERIALS[matId]?.name ?? matId} {state.materials[matId] ?? 0}/{need}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-3 flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onApplyDesiredBuild(desired, {
                        keepWeapon,
                        lockCharmId: lockCurrentCharm ? state.equippedArmor.charm : null,
                        preferHighestGearLevel,
                        allowCraftableCharms: true,
                        craftCharmIfNeeded: true,
                      });
                      setConfirmCraftCharmId(null);
                      onClose();
                    }}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#d6a34a] to-[#f2c97d] text-[#141008] text-xs font-black flex items-center justify-center gap-1.5 active:scale-95 transition"
                  >
                    <Hammer className="w-3.5 h-3.5" />
                    确认锻造【{targetCharm.name}】并应用配装
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onApplyDesiredBuild(desired, {
                        keepWeapon,
                        lockCharmId: lockCurrentCharm ? state.equippedArmor.charm : null,
                        preferHighestGearLevel,
                        allowCraftableCharms: false,
                        craftCharmIfNeeded: false,
                      });
                      setConfirmCraftCharmId(null);
                      onClose();
                    }}
                    className="w-full py-2 rounded-xl bg-white/10 border border-white/15 text-[#eee5d2] text-[11px] font-bold active:scale-95 transition"
                  >
                    暂不锻造（仅用已有装备配装）
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmCraftCharmId(null)}
                    className="w-full py-1.5 rounded-xl text-[#9b9589] text-[11px] font-semibold"
                  >
                    取消
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
