import { Check, GitBranch, Lock, RotateCcw, Sparkles, X } from 'lucide-react';
import { Fragment, useState } from 'react';
import { WEAPON_TYPE_META } from '../data/equipment';
import { WEAPON_TALENT_TREES, type WeaponTalentNode } from '../data/weaponTalents';
import { WEAPON_HUNTER_IMAGES } from '../data/visuals';
import { computeReactionRates } from '../engine/tactics';
import {
  canUnlockWeaponTalent,
  computeWeaponTalentEffects,
  getTalentUnlockBlocker,
  getWeaponMasteryProgress,
  MAX_WEAPON_MASTERY_LV,
  TIER_SPENT_REQUIREMENTS,
} from '../engine/weaponTalents';
import type { GameState, WeaponType } from '../types/game';

interface WeaponTalentTreeModalProps {
  state: GameState;
  initialWeaponType: WeaponType;
  onUnlockTalent: (weaponType: WeaponType, nodeId: string) => void;
  onResetTalents: (weaponType: WeaponType) => void;
  onClose: () => void;
}

const TIER_LABELS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'T1 启蒙',
  2: 'T2 流派核心',
  3: 'T3 机制进阶',
  4: 'T4 霸者突破',
  5: 'T5 终极觉醒',
};

export function WeaponTalentTreeModal({
  state,
  initialWeaponType,
  onUnlockTalent,
  onResetTalents,
  onClose,
}: WeaponTalentTreeModalProps) {
  const [selectedType, setSelectedType] = useState<WeaponType>(initialWeaponType);
  const [focusedNodeId, setFocusedNodeId] = useState<string | null>(null);

  const tree = WEAPON_TALENT_TREES[selectedType];
  const progress = getWeaponMasteryProgress(state, selectedType);
  const computed = computeWeaponTalentEffects(state, selectedType);
  const rx = computeReactionRates(state, selectedType);
  const unlockedSet = new Set(computed.unlockedIds);

  const rootNode = tree.nodes.find((n) => n.branch === 'root')!;
  const getNode = (branch: 'a' | 'b' | 'c', tier: 1 | 2 | 3 | 4 | 5) =>
    tree.nodes.find((n) => n.branch === branch && n.tier === tier)!;

  const activeDetail: WeaponTalentNode =
    tree.nodes.find((n) => n.id === focusedNodeId) ??
    tree.nodes.find((n) => canUnlockWeaponTalent(state, selectedType, n.id)) ??
    rootNode;

  const canUnlockFocused = canUnlockWeaponTalent(state, selectedType, activeDetail.id);
  const isFocusedUnlocked = unlockedSet.has(activeDetail.id);
  const focusedBlocker = isFocusedUnlocked
    ? null
    : getTalentUnlockBlocker(state, selectedType, activeDetail.id);
  const rootUnlocked = unlockedSet.has(rootNode.id);

  const renderNodeCard = (node: WeaponTalentNode, accent: string) => {
    const unlocked = unlockedSet.has(node.id);
    const unlockable = canUnlockWeaponTalent(state, selectedType, node.id);
    const selected = activeDetail.id === node.id;
    const isCapstone = node.tier === 5;
    return (
      <button
        key={node.id}
        type="button"
        onClick={() => setFocusedNodeId(node.id)}
        className={`relative w-full p-1.5 rounded-xl border text-left transition active:scale-95 ${
          unlocked
            ? isCapstone
              ? 'bg-gradient-to-b from-amber-500/20 via-white/10 to-black/70'
              : 'bg-gradient-to-b from-white/12 to-black/65'
            : unlockable
              ? 'bg-black/55 border-dashed'
              : 'bg-black/35 opacity-60'
        }`}
        style={{
          borderColor: selected
            ? '#f2c97d'
            : unlocked
              ? `${accent}cc`
              : unlockable
                ? `${accent}75`
                : 'rgba(255,255,255,0.1)',
          boxShadow: unlocked ? `0 0 ${isCapstone ? 16 : 10}px ${accent}38` : undefined,
        }}
      >
        <div className="flex items-center justify-between gap-1">
          <span className="text-xs leading-none">{node.icon}</span>
          {unlocked ? (
            <span
              className="px-1 py-[0.5px] rounded text-[7px] font-black text-[#120d05] flex items-center gap-0.5"
              style={{ backgroundColor: accent }}
            >
              <Check className="w-2 h-2" />
              激活
            </span>
          ) : unlockable ? (
            <span className="px-1 py-[0.5px] rounded bg-amber-500/25 border border-amber-400/55 text-[8px] font-bold text-amber-200 tabular-nums">
              {node.cost}点
            </span>
          ) : (
            <span className="text-[7px] text-[#7a7469] flex items-center gap-0.5 tabular-nums">
              <Lock className="w-2 h-2" />
              {node.cost}点
            </span>
          )}
        </div>
        <div className="mt-1 text-[9.5px] font-extrabold text-[#f7ecd7] leading-tight truncate">
          {node.name}
        </div>
        <div className="mt-0.5 text-[7.5px] text-[#b8b0a2] leading-tight line-clamp-2">
          {node.shortTag}
        </div>
      </button>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xs p-2">
      <div className="w-full max-w-[396px] max-h-[94dvh] flex flex-col rounded-2xl bg-[#13151b] border border-[#d6a34a]/50 shadow-[0_0_32px_rgba(214,163,74,0.22)] overflow-hidden">
        {/* Header */}
        <header className="shrink-0 p-2.5 bg-gradient-to-r from-[#211b12] via-[#171820] to-[#1d1629] border-b border-white/10">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <img
                src={WEAPON_HUNTER_IMAGES[selectedType]}
                alt={WEAPON_TYPE_META[selectedType].name}
                className="w-8 h-8 rounded-xl object-cover border border-[#d6a34a]/50 shrink-0"
                draggable={false}
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <GitBranch className="w-3.5 h-3.5 text-[#f2c97d] shrink-0" />
                  <span className="text-xs font-black text-[#fff3d6] truncate">
                    {WEAPON_TYPE_META[selectedType].name} · 自由三列天赋树
                  </span>
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 text-[9px] tabular-nums">
                  <span
                    className="px-1.5 py-[0.5px] rounded font-bold"
                    style={{
                      color: computed.styleColor,
                      backgroundColor: `${computed.styleColor}20`,
                    }}
                  >
                    {computed.styleName}
                  </span>
                  <span className="text-[#b4aca0]">
                    熟练 Lv.{progress.level}/{MAX_WEAPON_MASTERY_LV}
                  </span>
                  <span className="px-1.5 py-[0.5px] rounded bg-amber-500/18 border border-amber-400/40 text-amber-200 font-bold">
                    ⚡{rx.nativeLabel} {rx.totalNativePct}%{rx.counterDmgMultPct > 100 ? ` · 反伤${rx.counterDmgMultPct}%` : ''}
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭天赋树"
              className="p-1.5 rounded-xl bg-white/8 text-[#cfc7b8] active:scale-95"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 14-Weapon Quick Switcher Strip */}
          <div className="mt-2 flex gap-1 overflow-x-auto pb-0.5 wilds-scroll">
            {(Object.keys(WEAPON_TYPE_META) as WeaponType[]).map((wt) => {
              const mp = getWeaponMasteryProgress(state, wt);
              const active = selectedType === wt;
              return (
                <button
                  key={wt}
                  type="button"
                  onClick={() => {
                    setSelectedType(wt);
                    setFocusedNodeId(null);
                  }}
                  className={`px-2 py-1 rounded-lg text-[9px] font-bold shrink-0 border transition ${
                    active
                      ? 'bg-[#d6a34a]/25 border-[#d6a34a]/70 text-[#fff0c4]'
                      : 'bg-black/35 border-white/8 text-[#9c9588]'
                  }`}
                >
                  {WEAPON_TYPE_META[wt].name}
                  {mp.availablePoints > 0 && (
                    <span className="ml-1 text-amber-300">+{mp.availablePoints}</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Mastery EXP & Talent Points Bar */}
          <div className="mt-2 px-2.5 py-1.5 rounded-xl bg-black/45 border border-white/8 flex items-center justify-between gap-2 text-[10px] tabular-nums">
            <div className="flex-1 min-w-0">
              <div className="flex justify-between text-[9px] mb-1">
                <span className="text-amber-200 font-bold">
                  剩余 {progress.availablePoints} / 总 {progress.totalPoints} 点（已投 {progress.spentPoints} · 3列跨支自由混点）
                </span>
                <span className="text-[#9b9589]">
                  {progress.nextExp !== null ? `${progress.exp}/${progress.nextExp}` : 'MAX'}
                </span>
              </div>
              <div className="h-1 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#d6a34a] to-[#c47dff]"
                  style={{ width: `${progress.progressPct}%` }}
                />
              </div>
            </div>
            {progress.spentPoints > 0 && (
              <button
                type="button"
                onClick={() => onResetTalents(selectedType)}
                className="px-2 py-1 rounded-lg bg-purple-500/20 border border-purple-400/45 text-[9px] font-bold text-purple-200 flex items-center gap-0.5 shrink-0 active:scale-95"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                免费洗点
              </button>
            )}
          </div>
        </header>

        {/* Scrollable 5-Tier x 3-Branch SVG Visual Skill Tree */}
        <div className="flex-1 overflow-y-auto wilds-scroll p-2.5 flex flex-col gap-1.5">
          {/* Tier 0: Centered Root Node */}
          <div className="max-w-[205px] w-full mx-auto">
            {renderNodeCard(rootNode, '#f2c97d')}
          </div>

          {/* 3-Way SVG Branching Connector Root -> T1 */}
          <svg viewBox="0 0 360 22" className="w-full h-5 -my-1 pointer-events-none">
            <path
              d="M180 0 L180 10 L58 10 L58 22"
              fill="none"
              stroke={unlockedSet.has(getNode('a', 1).id) ? tree.branchA.color : 'rgba(255,255,255,0.16)'}
              strokeWidth={unlockedSet.has(getNode('a', 1).id) ? 2.5 : 1.5}
            />
            <path
              d="M180 0 L180 22"
              fill="none"
              stroke={unlockedSet.has(getNode('b', 1).id) ? tree.branchB.color : 'rgba(255,255,255,0.16)'}
              strokeWidth={unlockedSet.has(getNode('b', 1).id) ? 2.5 : 1.5}
            />
            <path
              d="M180 0 L180 10 L302 10 L302 22"
              fill="none"
              stroke={unlockedSet.has(getNode('c', 1).id) ? tree.branchC.color : 'rgba(255,255,255,0.16)'}
              strokeWidth={unlockedSet.has(getNode('c', 1).id) ? 2.5 : 1.5}
            />
          </svg>

          {/* Sticky 3 Branch Headers */}
          <div className="grid grid-cols-3 gap-1.5 text-center">
            {[tree.branchA, tree.branchB, tree.branchC].map((b) => (
              <div
                key={b.name}
                className="py-1 px-1 rounded-lg border text-[9px] font-black truncate"
                style={{
                  color: b.color,
                  borderColor: `${b.color}45`,
                  backgroundColor: `${b.color}14`,
                }}
              >
                {b.name}
              </div>
            ))}
          </div>

          {/* 5 Deep Cross-Branch Tiers (T1 -> T5): Unlock by total points invested across ANY of the 3 columns! */}
          {([1, 2, 3, 4, 5] as const).map((tier) => {
            const na = getNode('a', tier);
            const nb = getNode('b', tier);
            const nc = getNode('c', tier);
            const reqSpent = TIER_SPENT_REQUIREMENTS[tier];
            const tierOpen = rootUnlocked && progress.spentPoints >= reqSpent;
            const needMore = Math.max(0, reqSpent - progress.spentPoints);
            return (
              <Fragment key={tier}>
                <div className="mt-1 flex items-center gap-1.5">
                  <div
                    className={`h-[1px] flex-1 ${
                      tierOpen ? 'bg-emerald-400/40' : 'bg-white/10'
                    }`}
                  />
                  <span
                    className={`px-2 py-[1px] rounded-full border text-[8px] font-bold tabular-nums shrink-0 ${
                      tierOpen
                        ? 'bg-emerald-500/16 border-emerald-400/45 text-emerald-200'
                        : 'bg-white/5 border-white/12 text-[#9c9588]'
                    }`}
                  >
                    {TIER_LABELS[tier]} ·{' '}
                    {tierOpen
                      ? '✓ 全3列已开放'
                      : !rootUnlocked
                        ? '先点亮顶部核心'
                        : `任意分支共投 ${reqSpent} 点开放(差${needMore})`}
                  </span>
                  <div
                    className={`h-[1px] flex-1 ${
                      tierOpen ? 'bg-emerald-400/40' : 'bg-white/10'
                    }`}
                  />
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {renderNodeCard(na, tree.branchA.color)}
                  {renderNodeCard(nb, tree.branchB.color)}
                  {renderNodeCard(nc, tree.branchC.color)}
                </div>
              </Fragment>
            );
          })}
        </div>

        {/* Bottom Selected Node Detail & 1-Tap Unlock Action */}
        <footer className="shrink-0 p-2.5 bg-[#101218] border-t border-white/10">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-sm">{activeDetail.icon}</span>
                <span className="text-xs font-black text-[#fff3d6] truncate">
                  {activeDetail.name}
                </span>
                <span className="px-1.5 py-[0.5px] rounded bg-white/10 text-[9px] font-bold text-[#f2c97d]">
                  消耗 {activeDetail.cost} 点
                </span>
              </div>
              <p className="mt-1 text-[10px] text-[#d0c8b8] leading-snug">
                {activeDetail.desc}
              </p>
              {focusedBlocker && (
                <p className="mt-1 text-[9px] text-amber-300/90 font-semibold leading-snug">
                  🔒 {focusedBlocker}
                </p>
              )}
            </div>
            <button
              type="button"
              disabled={!canUnlockFocused}
              onClick={() => onUnlockTalent(selectedType, activeDetail.id)}
              className={`px-3 py-2 rounded-xl text-[11px] font-black shrink-0 flex items-center gap-1 active:scale-95 transition ${
                isFocusedUnlocked
                  ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300'
                  : canUnlockFocused
                    ? 'bg-gradient-to-r from-[#d6a34a] to-[#c47dff] text-[#140e06] shadow-md'
                    : 'bg-white/8 text-[#726c62]'
              }`}
            >
              {isFocusedUnlocked ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  已点亮
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  点亮天赋
                </>
              )}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
