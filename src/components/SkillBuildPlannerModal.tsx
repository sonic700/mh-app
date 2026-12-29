import { Check, RotateCcw, Sliders, Sparkles, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { MONSTERS } from '../data/monsters';
import { SKILLS } from '../data/skills';
import { resolveArmor } from '../engine/charms';
import { buildLoadoutForDesiredSkills } from '../engine/loadouts';
import { computeHunterStats, targetDps } from '../engine/stats';
import type { ArmorSlot, GameState, SkillId } from '../types/game';

interface SkillBuildPlannerModalProps {
  state: GameState;
  onApplyDesiredBuild: (
    desiredSkills: Partial<Record<SkillId, number>>,
    options: { keepWeapon: boolean; lockCharmId: string | null }
  ) => void;
  onClose: () => void;
}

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
  onClose,
}: SkillBuildPlannerModalProps) {
  const [desired, setDesired] = useState<Partial<Record<SkillId, number>>>({
    attack_boost: 5,
    critical_eye: 5,
    weakness_exploit: 5,
  });
  const [keepWeapon, setKeepWeapon] = useState(true);
  const [lockCurrentCharm, setLockCurrentCharm] = useState(false);

  const selectedEntries = (Object.entries(desired) as Array<[SkillId, number]>).filter(
    ([, lv]) => lv > 0
  );

  const preview = useMemo(() => {
    if (selectedEntries.length === 0) return null;
    return buildLoadoutForDesiredSkills(state, desired, {
      keepWeapon,
      lockCharmId: lockCurrentCharm ? state.equippedArmor.charm : null,
    });
  }, [state, desired, keepWeapon, lockCurrentCharm, selectedEntries.length]);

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
          <div className="flex items-center gap-3 text-[10px] text-[#dfd5c1] px-0.5">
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
                  return (
                    <div
                      key={slot}
                      className="px-1.5 py-1 rounded bg-white/5 border border-white/6 truncate"
                    >
                      <span className="text-[#9b9589] mr-1">{SLOT_SHORT[slot]}</span>
                      <span className="text-[#f4ead6] font-semibold">
                        {piece ? piece.name.replace('α', '') : '空'}
                      </span>
                    </div>
                  );
                })}
              </div>

              {!preview.allMet && (
                <div className="text-[9.5px] text-amber-200/90 leading-snug">
                  💡 已从你当前拥有的防具、炼金护石与宝珠中配出最接近方案；差值部分可继续锻造防具、炼金护石或制珠补满！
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
              onApplyDesiredBuild(desired, {
                keepWeapon,
                lockCharmId: lockCurrentCharm ? state.equippedArmor.charm : null,
              });
              onClose();
            }}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#d6a34a] via-[#f2c97d] to-[#c47dff] disabled:opacity-35 text-[#141008] text-xs font-black flex items-center justify-center gap-1.5 active:scale-95 transition"
          >
            <Check className="w-4 h-4" />
            {selectedEntries.length === 0
              ? '请先选择至少 1 个目标技能'
              : '⚡ 一键应用配装并自动防溢出填孔'}
          </button>
        </div>
      </div>
    </div>
  );
}
