import { ArrowLeftRight, Check, GitBranch, Lock, RotateCcw, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import { WEAPON_TYPE_META } from '../data/equipment';
import { WEAPON_TALENT_TREES, type WeaponTalentNode } from '../data/weaponTalents';
import { WEAPON_HUNTER_IMAGES } from '../data/visuals';
import { computeReactionRates } from '../engine/tactics';
import {
  canSwapWeaponTalentChoice,
  canUnlockWeaponTalent,
  computeWeaponTalentEffects,
  getTalentUnlockBlocker,
  getWeaponMasteryProgress,
  MAX_WEAPON_MASTERY_LV,
} from '../engine/weaponTalents';
import type { GameState, WeaponType } from '../types/game';

interface WeaponTalentTreeModalProps {
  state: GameState;
  initialWeaponType: WeaponType;
  onUnlockTalent: (weaponType: WeaponType, nodeId: string) => void;
  onResetTalents: (weaponType: WeaponType) => void;
  onClose: () => void;
}

const CHOICE_TIER_META = {
  2: { title: '第一抉择' },
  3: { title: '第二抉择' },
  4: { title: '第三抉择' },
};

export function WeaponTalentTreeModal({
  state,
  initialWeaponType,
  onUnlockTalent,
  onResetTalents,
  onClose,
}: WeaponTalentTreeModalProps) {
  const [selectedType, setSelectedType] = useState<WeaponType>(initialWeaponType);
  const [activeBranch, setActiveBranch] = useState<'a' | 'b' | 'c'>('a');
  const [focusedNodeId, setFocusedNodeId] = useState<string | null>(null);

  const tree = WEAPON_TALENT_TREES[selectedType];
  const progress = getWeaponMasteryProgress(state, selectedType);
  const computed = computeWeaponTalentEffects(state, selectedType);
  const rx = computeReactionRates(state, selectedType);
  const unlockedSet = new Set(computed.unlockedIds);

  const rootNode = tree.nodes.find((n) => n.branch === 'root')!;
  const branchMetaMap = {
    a: tree.branchA,
    b: tree.branchB,
    c: tree.branchC,
  } as const;
  const activeMeta = branchMetaMap[activeBranch];
  const accent = activeMeta.color;

  const branchSpent = (b: 'a' | 'b' | 'c') =>
    tree.nodes
      .filter((n) => n.branch === b && unlockedSet.has(n.id))
      .reduce((sum, n) => sum + n.cost, 0);

  const t1Node = tree.nodes.find((n) => n.branch === activeBranch && n.tier === 1)!;
  const getChoicePair = (tier: 2 | 3 | 4) => {
    const left = tree.nodes.find(
      (n) => n.branch === activeBranch && n.tier === tier && n.choiceSlot === 'left'
    )!;
    const right = tree.nodes.find(
      (n) => n.branch === activeBranch && n.tier === tier && n.choiceSlot === 'right'
    )!;
    return { left, right };
  };
  const t5Node = tree.nodes.find((n) => n.branch === activeBranch && n.tier === 5)!;

  const activeDetail: WeaponTalentNode =
    tree.nodes.find((n) => n.id === focusedNodeId) ??
    tree.nodes.find((n) => n.branch === activeBranch && canUnlockWeaponTalent(state, selectedType, n.id)) ??
    (!unlockedSet.has(rootNode.id) ? rootNode : t1Node);

  const isFocusedUnlocked = unlockedSet.has(activeDetail.id);
  const isFocusedSwappable = canSwapWeaponTalentChoice(state, selectedType, activeDetail.id);
  const canUnlockFocused = canUnlockWeaponTalent(state, selectedType, activeDetail.id);
  const focusedBlocker = isFocusedUnlocked
    ? null
    : getTalentUnlockBlocker(state, selectedType, activeDetail.id);

  const renderNodeCard = (node: WeaponTalentNode, cardAccent: string, compact = false) => {
    const unlocked = unlockedSet.has(node.id);
    const swappable = canSwapWeaponTalentChoice(state, selectedType, node.id);
    const unlockable = canUnlockWeaponTalent(state, selectedType, node.id);
    const selected = activeDetail.id === node.id;
    const isCapstone = node.tier === 5;
    return (
      <button
        key={node.id}
        type="button"
        onClick={() => setFocusedNodeId(node.id)}
        className={`relative w-full ${compact ? 'p-2' : 'p-2.5'} rounded-xl border text-left transition active:scale-[0.98] ${
          unlocked
            ? isCapstone
              ? 'bg-gradient-to-b from-amber-500/24 via-white/10 to-black/75'
              : 'bg-gradient-to-b from-white/14 to-black/70'
            : swappable
              ? 'bg-black/55 border-dashed opacity-85 hover:opacity-100'
              : unlockable
                ? 'bg-black/55 border-dashed'
                : 'bg-black/35 opacity-85'
        }`}
        style={{
          borderColor: selected
            ? '#f2c97d'
            : unlocked
              ? `${cardAccent}dd`
              : swappable
                ? 'rgba(192,132,252,0.55)'
                : unlockable
                  ? `${cardAccent}80`
                  : 'rgba(255,255,255,0.1)',
          boxShadow: unlocked ? `0 0 ${isCapstone ? 18 : 12}px ${cardAccent}3a` : undefined,
        }}
      >
        <div className="flex items-center justify-between gap-1">
          <span className="text-sm leading-none">{node.icon}</span>
          {unlocked ? (
            <span
              className="px-1.5 py-[1px] rounded text-[8px] font-black text-[#120d05] flex items-center gap-0.5"
              style={{ backgroundColor: cardAccent }}
            >
              <Check className="w-2.5 h-2.5" />
              已选
            </span>
          ) : swappable ? (
            <span className="px-1.5 py-[1px] rounded bg-purple-500/25 border border-purple-400/55 text-[8px] font-bold text-purple-200 flex items-center gap-0.5">
              <ArrowLeftRight className="w-2.5 h-2.5" />
              免费切换
            </span>
          ) : unlockable ? (
            <span className="px-1.5 py-[1px] rounded bg-amber-500/25 border border-amber-400/55 text-[8.5px] font-bold text-amber-200 tabular-nums">
              {node.cost}点
            </span>
          ) : (
            <span className="text-[8px] text-[#7a7469] flex items-center gap-0.5 tabular-nums">
              <Lock className="w-2.5 h-2.5" />
              {node.cost}点
            </span>
          )}
        </div>
        <div className="mt-1 text-[11px] font-extrabold text-[#f7ecd7] leading-tight truncate">
          {node.choiceSlot && <span className={node.choiceSlot === 'left' ? 'text-emerald-300' : 'text-orange-300'}>{node.choiceSlot === 'left' ? '左 · ' : '右 · '}</span>}{node.name}
        </div>
        <div className="mt-0.5 text-[10px] text-[#c7bfb0] leading-snug">
          {node.shortTag}
        </div>
      </button>
    );
  };

  const t1Lit = unlockedSet.has(t1Node.id);
  const pair2 = getChoicePair(2);
  const pair3 = getChoicePair(3);
  const pair4 = getChoicePair(4);
  const t2LeftLit = unlockedSet.has(pair2.left.id);
  const t2RightLit = unlockedSet.has(pair2.right.id);
  const t3LeftLit = unlockedSet.has(pair3.left.id);
  const t3RightLit = unlockedSet.has(pair3.right.id);
  const t4LeftLit = unlockedSet.has(pair4.left.id);
  const t4RightLit = unlockedSet.has(pair4.right.id);
  const t5Lit = unlockedSet.has(t5Node.id);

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
                    {WEAPON_TYPE_META[selectedType].name} · 宽幅二选一天赋树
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
                    ⚡{rx.nativeLabel} {rx.totalNativePct}%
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
                  剩余 {progress.availablePoints} / 总 {progress.totalPoints} 点（已投 {progress.spentPoints} · 同层抉择可免费互换）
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
                洗点
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Wide Diamond Tree */}
        <div className="flex-1 overflow-y-auto wilds-scroll p-2.5 flex flex-col gap-1.5">
          {/* Tier 0: Root Core Node */}
          <div className="w-full">{renderNodeCard(rootNode, '#f2c97d', true)}</div>

          {/* 3 Playstyle Tabs (all 3 can be mixed simultaneously!) */}
          <div className="grid grid-cols-3 gap-1.5 mt-0.5">
            {(['a', 'b', 'c'] as const).map((bKey) => {
              const meta = branchMetaMap[bKey];
              const pts = branchSpent(bKey);
              const isAct = activeBranch === bKey;
              return (
                <button
                  key={bKey}
                  type="button"
                  onClick={() => {
                    setActiveBranch(bKey);
                    setFocusedNodeId(null);
                  }}
                  className={`py-1.5 px-1.5 rounded-xl border text-center transition active:scale-95 ${
                    isAct ? 'shadow-md' : 'opacity-70 bg-black/35 border-white/10'
                  }`}
                  style={
                    isAct
                      ? {
                          color: meta.color,
                          borderColor: `${meta.color}cc`,
                          backgroundColor: `${meta.color}1e`,
                        }
                      : { color: meta.color }
                  }
                >
                  <div className="text-[10.5px] font-black truncate">{meta.name}</div>
                  <div className="text-[8px] text-[#c7bfb0] mt-0.5 tabular-nums">
                    已投 {pts}/10 点
                  </div>
                </button>
              );
            })}
          </div>

          <div className="text-center text-[9px] text-[#a8a194]">
            {selectedType === 'insect_glaive' ? {
              a: '持续滞空 · 追击多动目标　/　蓄力降龙 · 抢倒地爆发',
              b: '反击相杀 · 化解重击　/　地面连斩 · 持续破位',
              c: '粉尘集约 · 破壳引爆　/　猎虫共斗 · 三灯追击',
            }[activeBranch] : activeMeta.tag} · 可免费切换
          </div>

          {/* T1 Opener (Centered) */}
          <div className="max-w-[260px] w-full mx-auto">
            {renderNodeCard(t1Node, accent, true)}
          </div>

          {/* Diamond Split SVG: T1 -> T2 Choice Row */}
          <svg viewBox="0 0 360 22" className="w-full h-5 -my-1 pointer-events-none">
            <path
              d="M180 0 L180 8 L88 8 L88 22"
              fill="none"
              stroke={t2LeftLit ? accent : t1Lit ? `${accent}55` : 'rgba(255,255,255,0.14)'}
              strokeWidth={t2LeftLit ? 2.5 : 1.5}
            />
            <path
              d="M180 0 L180 8 L272 8 L272 22"
              fill="none"
              stroke={t2RightLit ? accent : t1Lit ? `${accent}55` : 'rgba(255,255,255,0.14)'}
              strokeWidth={t2RightLit ? 2.5 : 1.5}
            />
          </svg>

          {/* 3 Wide Diamond Choice Rows (T2, T3, T4) */}
          {([2, 3, 4] as const).map((tier) => {
            const pair = tier === 2 ? pair2 : tier === 3 ? pair3 : pair4;
            const leftLit = unlockedSet.has(pair.left.id);
            const rightLit = unlockedSet.has(pair.right.id);
            const prevLit =
              tier === 2
                ? t1Lit
                : tier === 3
                  ? t2LeftLit || t2RightLit
                  : t3LeftLit || t3RightLit;
            const meta = CHOICE_TIER_META[tier];
            return (
              <div key={tier} className="flex flex-col gap-1">
                {tier > 2 && (
                  <svg viewBox="0 0 360 20" className="w-full h-5 -my-1 pointer-events-none">
                    <path
                      d="M88 0 L88 10 L180 10 L272 10 L272 0"
                      fill="none"
                      stroke={prevLit ? `${accent}88` : 'rgba(255,255,255,0.12)'}
                      strokeWidth={prevLit ? 2 : 1.3}
                    />
                    <path
                      d="M180 10 L88 10 L88 20"
                      fill="none"
                      stroke={leftLit ? accent : prevLit ? `${accent}50` : 'rgba(255,255,255,0.12)'}
                      strokeWidth={leftLit ? 2.5 : 1.4}
                    />
                    <path
                      d="M180 10 L272 10 L272 20"
                      fill="none"
                      stroke={rightLit ? accent : prevLit ? `${accent}50` : 'rgba(255,255,255,0.12)'}
                      strokeWidth={rightLit ? 2.5 : 1.4}
                    />
                  </svg>
                )}
                <div className="flex items-center justify-center gap-1.5">
                  <span
                    className={`px-2 py-[1px] rounded-full border text-[8.5px] font-bold ${
                      leftLit || rightLit
                        ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-200'
                        : prevLit
                          ? 'bg-amber-500/15 border-amber-400/45 text-amber-200'
                          : 'bg-white/5 border-white/10 text-[#8f887b]'
                    }`}
                  >
                    {meta.title} · {pair.left.name} / {pair.right.name}
                  </span>
                </div>
                <div className="relative grid grid-cols-2 gap-2.5 items-stretch">
                  {renderNodeCard(pair.left, '#61d9bc')}
                  {renderNodeCard(pair.right, '#ffaf67')}
                  <span className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-[#13151b] border border-amber-400/45 text-[7.5px] font-black text-amber-200 flex items-center justify-center shadow">
                    或
                  </span>
                </div>
              </div>
            );
          })}

          {/* Diamond Merge SVG: T4 -> T5 Capstone */}
          <svg viewBox="0 0 360 22" className="w-full h-5 -my-1 pointer-events-none">
            <path
              d="M88 0 L88 11 L180 11 L180 22"
              fill="none"
              stroke={t5Lit && t4LeftLit ? accent : t4LeftLit ? `${accent}75` : 'rgba(255,255,255,0.14)'}
              strokeWidth={t5Lit && t4LeftLit ? 2.5 : 1.5}
            />
            <path
              d="M272 0 L272 11 L180 11 L180 22"
              fill="none"
              stroke={t5Lit && t4RightLit ? accent : t4RightLit ? `${accent}75` : 'rgba(255,255,255,0.14)'}
              strokeWidth={t5Lit && t4RightLit ? 2.5 : 1.5}
            />
          </svg>

          {/* T5 Ultimate Capstone (Wide Golden Card) */}
          <div className="flex items-center justify-center">
            <span className="px-2 py-[0.5px] rounded-full bg-amber-500/18 border border-amber-400/45 text-[8.5px] font-black text-amber-200">
              👑 T5 流派终极觉醒
            </span>
          </div>
          <div className="max-w-[290px] w-full mx-auto">
            {renderNodeCard(t5Node, '#f2c97d')}
          </div>
        </div>

        {/* Bottom Selected Node Detail & 1-Tap Unlock / Swap Action */}
        <footer className="shrink-0 p-2.5 bg-[#101218] border-t border-white/10">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-sm">{activeDetail.icon}</span>
                <span className="text-xs font-black text-[#fff3d6] truncate">
                  {activeDetail.name}
                </span>
                <span className="px-1.5 py-[0.5px] rounded bg-white/10 text-[9px] font-bold text-[#f2c97d] shrink-0">
                  {isFocusedSwappable ? '0点切换' : `消耗 ${activeDetail.cost} 点`}
                </span>
              </div>
              <p className="mt-1 text-[10px] text-[#d0c8b8] leading-snug">
                {activeDetail.desc}
              </p>
              {activeDetail.choiceGroup && tree.nodes.filter(n => n.choiceGroup === activeDetail.choiceGroup && n.id !== activeDetail.id).map(n =>
                <p key={n.id} className="mt-1 text-[10px] text-orange-200">互斥 · {n.name}：{n.shortTag}</p>)}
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
                  : isFocusedSwappable
                    ? 'bg-gradient-to-r from-purple-400 to-amber-300 text-[#140e06] shadow-md'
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
              ) : isFocusedSwappable ? (
                <>
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  免费切换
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
