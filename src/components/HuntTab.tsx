import { CombatReport } from './CombatReport';
import { lazy, Suspense, useState } from 'react';
import { computeReactionRates, currentTactics, tripThreshold } from '../engine/tactics';
import { PART_NAMES, PRESET_NAMES } from '../data/tactics';
import { monsterPartHitzones, monsterParts } from '../data/monsterParts';
import {
  SlidersHorizontal,
  AlertTriangle,
  Compass,
  Crosshair,
  Flame,
  Heart,
  Pickaxe,
  Scissors,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Tent,
  Zap,
} from 'lucide-react';
import { DAMAGE_TYPE_META } from '../data/equipment';
import { resolveWeapon } from '../engine/artian';
import { CROWN_META, formatSizeCm, getMonsterResearchInfo } from '../engine/crowns';
import { MATERIALS } from '../data/materials';
import { MONSTERS } from '../data/monsters';
import { SUPPORT_NPCS } from '../data/npcs';
import { cycleStatus } from '../engine/weaponMechanics';
import { WEAPON_MECHANICS } from '../data/weaponBuilds';
import { ZONES } from '../data/zones';
import { INVESTIGATION_MODIFIER_META } from '../engine/investigations';
import {
  diagnoseMonsterMatchup,
  formatDurationSec,
  type DiagnosisActionTarget,
} from '../engine/matchupDiagnosis';
import { DIFFICULTY_META, ELEMENT_META, isDifficultyUnlocked, SHARPNESS_META, STATUS_META, matchText, recommendedDefense, targetDps } from '../engine/stats';
import type {
  EncounterPolicy,
  FinishPolicy,
  FloatingDamage,
  GameState,
  HuntDifficulty,
  HunterDerivedStats,
  HunterTactics,
  LogEntry,
} from '../types/game';
import { BattleStage } from './BattleStage';
import { NpcPortrait } from './sprites/ArtSprites';
import { WEAPON_SHOWCASE } from './sprites/WeaponVfx';

const TacticsPanel = lazy(() => import('./TacticsPanel'));

interface HuntTabProps {
  state: GameState;
  stats: HunterDerivedStats;
  floatingDamages: FloatingDamage[];
  onSetTactics: (tactics: HunterTactics) => void;
  onSetEncounterPolicy: (policy: EncounterPolicy) => void;
  onSetFinishPolicy: (policy: FinishPolicy) => void;
  onSetDifficulty: (diff: HuntDifficulty) => void;
  onUsePotion: () => void;
  onDismissVictory: () => void;
  onDismissDefeat: () => void;
  onDiagnosisAction: (target: DiagnosisActionTarget) => void;
  onFireSos: () => void;
  onToggleAutoSos: () => void;
  onResolveEvent: (choiceIndex: 0 | 1) => void;
  onQuickSwitchMode: () => void;
  onAbandonInvestigation: () => void;
  onOpenNightParade: () => void;
  onOpenZonesTab: () => void;
  onOpenForgeTab: () => void;
}

const LOG_STYLE: Record<LogEntry['kind'], { dot: string; text: string }> = {
  gather: { dot: 'bg-emerald-400', text: 'text-[#d4dfd3]' },
  combat: { dot: 'bg-amber-400', text: 'text-[#eee2c6]' },
  crit: { dot: 'bg-[#f2c97d]', text: 'text-[#f8dc9d] font-medium' },
  npc: { dot: 'bg-sky-400', text: 'text-sky-200' },
  loot: { dot: 'bg-yellow-300', text: 'text-amber-100' },
  event: { dot: 'bg-purple-400', text: 'text-purple-200' },
  danger: { dot: 'bg-rose-500', text: 'text-rose-300 font-medium' },
  system: { dot: 'bg-[#8d867a]', text: 'text-[#a8a194]' },
};

function formatTime(ts: number): string {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function HuntTab({
  state,
  stats,
  floatingDamages,
  onSetTactics,
  onSetEncounterPolicy,
  onSetFinishPolicy,
  onSetDifficulty,
  onUsePotion,
  onDismissVictory,
  onDismissDefeat,
  onDiagnosisAction,
  onFireSos,
  onToggleAutoSos,
  onResolveEvent,
  onQuickSwitchMode,
  onAbandonInvestigation,
  onOpenNightParade,
  onOpenZonesTab,
  onOpenForgeTab,
}: HuntTabProps) {
  const zone = ZONES[state.activeZoneId];
  const weather = state.weatherByZone[state.activeZoneId];
  const wInfo = zone.weatherInfo[weather];
  const npc = SUPPORT_NPCS[state.activeNpcId];
  const npcLv = state.npcLevels[state.activeNpcId] ?? 1;
  const weapon = resolveWeapon(state, state.equippedWeaponId);
  const [showTactics, setShowTactics] = useState(false);
  const [showHitzones, setShowHitzones] = useState(false);
  const [showDiagnosis, setShowDiagnosis] = useState<boolean | null>(null);
  const tactics = currentTactics(state, weapon.type);
  const sharpMeta = SHARPNESS_META[stats.sharpness];

  const combat = state.combat;
  const monster = combat ? MONSTERS[combat.monsterId] : MONSTERS[state.targetMonsterId];
  const diagnosis = monster
    ? diagnoseMonsterMatchup(state, monster.id, combat?.difficulty ?? state.difficulty)
    : null;
  const defeatDiagnosis = state.lastDefeat
    ? diagnoseMonsterMatchup(state, state.lastDefeat.monsterId, state.lastDefeat.difficulty)
    : null;
  const diagnosisExpanded = showDiagnosis ?? (diagnosis?.verdict === 'danger');

  const effectiveDps = monster && (combat || state.mode === 'hunt') ? targetDps(stats, monster) : null;
  const tripLimit = combat ? tripThreshold(monster, combat.trips, DIFFICULTY_META[combat.difficulty].hpMult) : 0;
  const currentPart = combat?.lastTarget;
  const targetName = currentPart === 'weak' ? monster.weakPartName : currentPart === 'break' ? monster.breakablePartName
    : currentPart === 'legs' ? monsterParts(monster).legsName : currentPart ? PART_NAMES[currentPart] : '索敌';
  const hunterHpPct = Math.max(0, Math.min(100, (state.hunterHp / stats.maxHp) * 100));
  const redHpPct = combat
    ? Math.max(0, Math.min(100 - hunterHpPct, (combat.hunterRedHp / stats.maxHp) * 100))
    : 0;
  const phasePct = Math.min(
    100,
    Math.round((state.phaseProgressMs / Math.max(1, state.phaseDurationMs)) * 100)
  );

  const weakElements = monster
    ? (Object.entries(monster.elemHitzones) as Array<[keyof typeof ELEMENT_META, number]>)
        .filter(([el, val]) => el !== 'none' && val >= 18)
        .sort((a, b) => b[1] - a[1])
    : [];

  // Live Weapon-Specific Mechanic Readout
  const weaponMech = WEAPON_MECHANICS[weapon.type];
  const weaponStatus = combat ? cycleStatus(weapon.type, combat)
    : { text: weaponMech.mechanicName, pct: 0, color: '#d6a34a' };

  return (
    <div className="flex flex-col gap-2.5 p-3 pb-4">
      {/* 1. Dispatch Status, Build Archetype & Difficulty Strip */}
      <section className="guild-card rounded-2xl p-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-bold">
              {state.mode === 'gather' ? (
                <span className="flex items-center gap-1 text-[#d6a34a]">
                  <Pickaxe className="w-3.5 h-3.5" />
                  区域采集
                </span>
              ) : (
                <span className="flex items-center gap-1 text-rose-300">
                  <Crosshair className="w-3.5 h-3.5 text-rose-400" />
                  指定讨伐
                </span>
              )}
              <span
                className="px-1.5 py-[1px] rounded text-[9px] font-bold truncate"
                style={{
                  color: stats.archetype.badgeColor,
                  backgroundColor: `${stats.archetype.badgeColor}20`,
                }}
              >
                {stats.archetype.name}
              </span>
            </div>
            <div className="mt-0.5 text-[10px] text-[#9b9589] truncate">
              {zone.name} · {wInfo.name}（{Math.ceil(state.weatherTimerMs / 1000)}s）
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onOpenNightParade}
              className="px-2 py-1.5 rounded-xl bg-gradient-to-r from-purple-600/35 to-amber-500/30 border border-purple-400/60 text-[10px] font-black text-amber-200 active:scale-95 transition shadow-[0_0_12px_rgba(192,132,252,0.28)]"
            >
              🌙百兽夜行
            </button>
            <button
              type="button"
              onClick={onQuickSwitchMode}
              className="px-2 py-1.5 rounded-xl bg-[#d6a34a]/16 border border-[#d6a34a]/40 text-[10px] font-semibold text-[#f4d491] active:scale-95 transition"
            >
              {state.mode === 'gather' ? '切讨伐' : '切采集'}
            </button>
            <button
              type="button"
              onClick={onOpenZonesTab}
              className="p-1.5 rounded-xl bg-white/5 border border-white/10 text-[#b7b0a2] active:scale-95 transition"
              title="切换区域、目标或难度"
            >
              <Compass className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Difficulty Tier Selector (下位 / 上位 / 历战) */}
        <div className="mt-2 pt-2 border-t border-white/5 flex items-center justify-between gap-1.5">
          <span className="text-[10px] text-[#8f887b] shrink-0">狩猎难度</span>
          <div className="grid grid-cols-3 gap-1 flex-1">
            {(['low', 'high', 'tempered'] as const).map((diffId) => {
              const meta = DIFFICULTY_META[diffId];
              const unlocked = isDifficultyUnlocked(state, diffId);
              const active = state.difficulty === diffId;
              const lockHint = diffId === 'high' ? '通白炽龙' : '通上位终局';
              return (
                <button
                  key={diffId}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onSetDifficulty(diffId)}
                  className={`py-1 rounded-lg text-[10px] font-bold transition border ${
                    active
                      ? 'bg-white/10 text-white'
                      : !unlocked
                        ? 'bg-black/25 border-white/5 text-[#5e5950]'
                        : 'bg-black/30 border-white/5 text-[#9a9386]'
                  }`}
                  style={
                    active
                      ? { borderColor: meta.color, color: meta.color, backgroundColor: `${meta.color}1e` }
                      : undefined
                  }
                >
                  {unlocked ? meta.shortLabel : `${meta.shortLabel}(${lockHint})`}
                </button>
              );
            })}
          </div>
        </div>

        {/* Encounter Strategy Toggle (Gather mode) */}
        {state.mode === 'gather' && (
          <div className="mt-2 pt-2 border-t border-white/5 flex items-center justify-between gap-1.5">
            <span className="text-[10px] text-[#8f887b] shrink-0">遭遇策略</span>
            <div className="grid grid-cols-3 gap-1 flex-1">
              {(
                [
                  { id: 'fight_all', label: '全迎战' },
                  { id: 'skip_apex', label: '避霸主' },
                  { id: 'evade_all', label: '纯采集' },
                ] as const
              ).map((opt) => {
                const active = state.encounterPolicy === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSetEncounterPolicy(opt.id)}
                    className={`py-1 rounded-lg text-[10px] font-semibold transition border ${
                      active
                        ? 'bg-[#d6a34a]/22 border-[#d6a34a]/55 text-[#f6d99a]'
                        : 'bg-black/30 border-white/5 text-[#8c8578]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        {/* Idle Dying Finish Policy Toggle (Pure Idle — Zero Manual QTE) */}
        <div className="mt-2 pt-2 border-t border-white/5 flex items-center justify-between gap-1.5">
          <span className="text-[10px] text-[#8f887b] shrink-0">濒死策略</span>
          <div className="grid grid-cols-2 gap-1 flex-1">
            {(
              [
                { id: 'slay', label: '⚔ 自动讨伐剥取' },
                { id: 'capture', label: '🕸 自动设陷捕获' },
              ] as const
            ).map((opt) => {
              const active = (state.finishPolicy ?? 'slay') === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onSetFinishPolicy(opt.id)}
                  className={`py-1 rounded-lg text-[10px] font-semibold transition border ${
                    active
                      ? opt.id === 'capture'
                        ? 'bg-emerald-500/20 border-emerald-400/55 text-emerald-200'
                        : 'bg-[#d6a34a]/22 border-[#d6a34a]/55 text-[#f6d99a]'
                      : 'bg-black/30 border-white/5 text-[#8c8578]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <button className="flex items-center gap-2 w-full mt-2 pt-2 border-t border-white/10 text-[11px] font-semibold text-[#efc779]"
          aria-label="猎人战术" onClick={() => setShowTactics(true)}>
                <SlidersHorizontal size={14}/>猎人战术 · 朱苍双书<span className="ml-auto text-[#e2dac8]">{PRESET_NAMES[tactics.preset]} ›</span>
        </button>
        {combat?.book && <div className="flex items-center gap-2 text-[11px] py-1">
          <b className={combat.book==='red'?'text-red-300':'text-sky-300'}>{combat.book==='red'?'朱之书':'苍之书'}</b>
          <span className="text-teal-200">翔虫 {(combat.silk??2).toFixed(1)} / 2</span>
          <span className="text-stone-400">切换 {combat.swaps??0}</span>
          <span className="ml-auto text-amber-200">{(combat.silkUntil??0)>combat.elapsedMs?combat.silkAction:''}</span>
        </div>}
        {showTactics && <Suspense fallback={<div className="text-xs">载入战术…</div>}><TacticsPanel state={state} key={weapon.type} weapon={weapon} monster={monster} tactics={tactics}
          onClose={() => setShowTactics(false)} onApply={next => { onSetTactics(next); setShowTactics(false); }} /></Suspense>}
      </section>

      {/* 1-B. Active High-Risk Investigation Contract Banner */}
      {state.activeInvestigation && (() => {
        const inv = state.activeInvestigation;
        const c = inv.contract;
        const needsCaptureWarn =
          c.modifiers.includes('capture_bounty') && (state.finishPolicy ?? 'slay') !== 'capture';
        const needsTailWarn =
          c.modifiers.includes('tail_bounty') && weapon.tailSeverPower <= 0;
        return (
          <section className="rounded-2xl p-2.5 bg-gradient-to-r from-purple-950/60 via-[#221b14] to-amber-950/50 border border-amber-400/50">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] font-black text-[#fde6a4] truncate">
                  📜 {c.title}
                  {c.monsterIds.length > 1 && (
                    <span className="ml-1.5 px-1.5 py-[1px] rounded bg-purple-500/30 text-[9px] text-purple-200">
                      第 {inv.stageIndex + 1}/{c.monsterIds.length} 阶段
                    </span>
                  )}
                </div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {c.modifiers.map((mId) => {
                    const meta = INVESTIGATION_MODIFIER_META[mId];
                    return (
                      <span
                        key={mId}
                        className="px-1.5 py-[1px] rounded text-[9px] font-bold border"
                        style={{
                          color: meta.color,
                          borderColor: `${meta.color}55`,
                          backgroundColor: `${meta.color}18`,
                        }}
                      >
                        {meta.short}
                      </span>
                    );
                  })}
                </div>
              </div>
              <button
                type="button"
                onClick={onAbandonInvestigation}
                className="px-2 py-1 rounded-lg bg-white/8 border border-white/15 text-[10px] font-bold text-rose-200 shrink-0 active:scale-95"
              >
                放弃
              </button>
            </div>
            {needsCaptureWarn && (
              <div className="mt-1.5 text-[9px] font-bold text-emerald-300">
                💡 提示：本单含【活捉悬赏】，点击上方「🕸 自动设陷捕获」即可拿双倍稀有宝玉！
              </div>
            )}
            {needsTailWarn && (
              <div className="mt-1.5 text-[9px] font-bold text-amber-300">
                💡 提示：本单含【断尾悬赏】，当前武器无法断尾，建议去工坊换斩击武器！
              </div>
            )}
          </section>
        );
      })()}

      {/* 2. Live Animated Wilds Battle & Exploration Stage */}
      <BattleStage state={state} floatingDamages={floatingDamages} />

      {/* 2-A. QUEST FAILED / CART CAUSE DIAGNOSIS BANNER */}
      {state.lastDefeat && defeatDiagnosis && (
        <section className="rounded-2xl p-3 bg-gradient-to-br from-rose-950/80 via-[#201218] to-[#14141a] border border-rose-400/60 shadow-[0_0_22px_rgba(244,63,94,0.24)]">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[9px] font-black tracking-wider">
                  {state.lastDefeat.reason === 'timeout'
                    ? 'TIME UP · 讨伐超时'
                    : `QUEST FAILED · ${state.lastDefeat.cartsUsed}/${state.lastDefeat.maxCarts}猫力尽`}
                </span>
                <span className="text-[10px] font-bold text-rose-200 tabular-nums">
                  {DIFFICULTY_META[state.lastDefeat.difficulty].shortLabel}·{state.lastDefeat.monsterName} 剩 {state.lastDefeat.remainingHpPct}% 血
                </span>
              </div>
              <CombatReport report={state.lastDefeat.report} />
              <div className="mt-1 text-[10.5px] text-rose-100/95 font-semibold leading-snug">
                {state.lastDefeat.reason === 'timeout'
                  ? `输出未能赶在时限前打完${!state.lastDefeat.partBroken && defeatDiagnosis.bossShellLabel ? `（全程未破壳，吃了${defeatDiagnosis.bossShellLabel}）` : ''}，按下方卡点逐项补强即可反杀：`
                  : `被强敌连续重创力尽回营（预计单下 ${defeatDiagnosis.avgHitTaken} / 大招 ${defeatDiagnosis.bigHitTaken}），核心卡点如下：`}
              </div>
            </div>
            <button
              type="button"
              onClick={onDismissDefeat}
              className="px-1.5 py-0.5 rounded bg-white/10 text-[10px] text-rose-200 shrink-0"
            >
              收起
            </button>
          </div>
          {defeatDiagnosis.bottlenecks.length > 0 && (
            <div className="mt-2 flex flex-col gap-1.5">
              {defeatDiagnosis.bottlenecks.slice(0, 3).map((b) => (
                <div
                  key={b.id}
                  className="p-2 rounded-xl bg-black/45 border border-rose-400/25 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-extrabold text-amber-200">{b.title}</div>
                    <div className="text-[9px] text-[#cfc7b8] leading-snug mt-0.5">{b.detail}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDiagnosisAction(b.actionTarget)}
                    className="px-2 py-1 rounded-lg bg-amber-400 text-[#181004] text-[9.5px] font-black shrink-0 active:scale-95"
                  >
                    {b.actionLabel}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 2-B. Live Matchup Win-Rate & Bottleneck Diagnosis Strip */}
      {diagnosis && (
        <section className="guild-card rounded-2xl p-2.5">
          <button
            type="button"
            onClick={() => setShowDiagnosis(!diagnosisExpanded)}
            className="w-full flex items-center justify-between gap-2 text-left"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap text-[10.5px] tabular-nums">
                <span
                  className="px-1.5 py-[1px] rounded font-black text-[9.5px]"
                  style={{
                    color: diagnosis.verdictColor,
                    backgroundColor: `${diagnosis.verdictColor}22`,
                    border: `1px solid ${diagnosis.verdictColor}55`,
                  }}
                >
                  📊 胜算 {diagnosis.winChancePct}% · {diagnosis.verdictLabel}
                </span>
                <span className="font-bold text-[#f4ead6] truncate">
                  对 {diagnosis.monsterName}
                </span>
                {diagnosis.bossShellLabel && (
                  <span className="px-1 py-[0.5px] rounded bg-purple-500/20 border border-purple-400/40 text-[8.5px] font-bold text-purple-200">
                    🪨 {diagnosis.bossShellLabel}
                  </span>
                )}
              </div>
              <div className="mt-1 flex items-center gap-2 flex-wrap text-[9.5px] text-[#b8b0a2] tabular-nums">
                <span>预计 {formatDurationSec(diagnosis.estKillSec)}/{formatDurationSec(diagnosis.limitSec)}</span>
                <span>·</span>
                <span>挨打 {diagnosis.avgHitTaken} / 大招 {diagnosis.bigHitTaken}</span>
                <span>·</span>
                <span>约耗药 {diagnosis.estPotionsNeeded} 瓶</span>
              </div>
            </div>
            <span className="text-[9.5px] text-[#f2c97d] font-bold shrink-0">
              {diagnosisExpanded
                ? '收起 ▲'
                : diagnosis.bottlenecks.length > 0
                  ? `${diagnosis.bottlenecks.length}项诊断 ▼`
                  : '详情 ▼'}
            </span>
          </button>

          {diagnosisExpanded && (
            <div className="mt-2 pt-2 border-t border-white/8 flex flex-col gap-1.5">
              {diagnosis.bottlenecks.length === 0 ? (
                <div className="text-[10px] text-emerald-300 font-semibold">
                  ✓ 防御、输出、天赋与孔位均已达标，可放心挂机稳刷！
                </div>
              ) : (
                diagnosis.bottlenecks.map((b) => (
                  <div
                    key={b.id}
                    className={`p-2 rounded-xl border flex items-center justify-between gap-2 ${
                      b.severity === 'critical'
                        ? 'bg-rose-950/40 border-rose-400/45'
                        : b.severity === 'warn'
                          ? 'bg-amber-950/35 border-amber-400/40'
                          : 'bg-black/40 border-white/10'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div
                        className={`text-[10px] font-extrabold ${
                          b.severity === 'critical'
                            ? 'text-rose-200'
                            : b.severity === 'warn'
                              ? 'text-amber-200'
                              : 'text-sky-200'
                        }`}
                      >
                        {b.title}
                      </div>
                      <div className="text-[9px] text-[#cfc7b8] leading-snug mt-0.5">{b.detail}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDiagnosisAction(b.actionTarget)}
                      className="px-2 py-1 rounded-lg bg-[#d6a34a]/22 border border-[#d6a34a]/55 text-[#fde6a4] text-[9.5px] font-bold shrink-0 active:scale-95"
                    >
                      {b.actionLabel}
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </section>
      )}

      {/* 2-C. QUEST CLEAR / CAPTURED Highlight Banner */}
      {state.lastVictory && (
        <section className="rounded-2xl p-3 bg-gradient-to-br from-[#2d2312] via-[#1c1813] to-[#15171c] border border-[#f2c97d]/55 shadow-[0_0_20px_rgba(214,163,74,0.2)]">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="px-1.5 py-0.5 rounded bg-[#f2c97d] text-[#171107] text-[9px] font-black tracking-wider">
                  {state.lastVictory.outcome === 'captured' ? 'CAPTURED · 捕获成功' : 'QUEST CLEAR · 讨伐完成'}
                </span>
                {state.lastVictory.isNewRecord && (
                  <span className="px-1.5 py-0.5 rounded bg-rose-500/25 border border-rose-400/60 text-[9px] font-bold text-rose-200">
                    ★ 新纪录
                  </span>
                )}
                {state.lastVictory.newCrownUnlocked && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-400 text-[#1b1104] text-[9px] font-black shadow-[0_0_10px_rgba(251,191,36,0.6)]">
                    👑 解锁{CROWN_META[state.lastVictory.newCrownUnlocked].label}！
                  </span>
                )}
                {state.lastVictory.researchLeveledUp && state.lastVictory.researchLevel && (
                  <span className="px-1.5 py-0.5 rounded bg-sky-500/25 border border-sky-400/60 text-[9px] font-bold text-sky-200">
                    📖 研究 Lv.{state.lastVictory.researchLevel} UP!
                  </span>
                )}
              </div>
              <div className="mt-1 text-xs font-extrabold text-[#fff4db] flex items-center gap-2 flex-wrap tabular-nums">
                <span>
                  {DIFFICULTY_META[state.lastVictory.difficulty].shortLabel}·{state.lastVictory.monsterName}
                </span>
                {state.lastVictory.sizeCm && (
                  <span className="text-[10px] text-[#d6cebf]">
                    {formatSizeCm(state.lastVictory.sizeCm)}
                  </span>
                )}
                <span className="text-[#f2c97d]">
                  {(state.lastVictory.elapsedMs / 1000).toFixed(1)}s
                </span>
                {state.lastVictory.maxSingleHit > 0 && (
                  <span className="text-[10px] text-amber-200">
                    最高单发 {state.lastVictory.maxSingleHit}
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onDismissVictory}
              aria-label="关闭战绩横幅"
              className="px-1.5 py-0.5 rounded bg-white/8 text-[10px] text-[#bdb4a4]"
            >
              收起
            </button>
          </div>

          <CombatReport report={state.lastVictory.report} />
          <div className="mt-1.5 flex flex-wrap gap-1 text-[9px]">
            {state.lastVictory.headBroken && (
              <span className="px-1.5 py-[1px] rounded bg-emerald-500/20 text-emerald-300 font-bold">
                破头 ✓
              </span>
            )}
            {state.lastVictory.partBroken && (
              <span className="px-1.5 py-[1px] rounded bg-emerald-500/20 text-emerald-300 font-bold">
                破位软化 ✓
              </span>
            )}
            {state.lastVictory.tailSevered && (
              <span className="px-1.5 py-[1px] rounded bg-amber-500/20 text-amber-200 font-bold">
                断尾 ✓
              </span>
            )}
            {state.lastVictory.clashesWon > 0 && (
              <span className="px-1.5 py-[1px] rounded bg-yellow-500/20 text-yellow-200 font-bold">
                ⚡角力胜出×{state.lastVictory.clashesWon}
              </span>
            )}
            <span className="px-1.5 py-[1px] rounded bg-white/8 text-[#f2d699] tabular-nums">
              +{state.lastVictory.zennyGained}z / +{state.lastVictory.expGained} HR
            </span>
          </div>

          <div className="mt-1.5 text-[10px] text-[#ded5c3] leading-snug">
            {state.lastVictory.outcome === 'captured' ? '捕获报酬：' : '剥取报酬：'}
            {state.lastVictory.rewards.join(' · ') || '无'}
          </div>
        </section>
      )}

      {/* 3. Main Tactical HUD Card */}
      <section
        className={`relative rounded-2xl p-3 overflow-hidden transition-all ${
          state.phase === 'combat' ? 'guild-card-active' : 'guild-card'
        }`}
      >
        {state.phase === 'combat' && combat && monster ? (
          <div className="relative z-10">
            <div className="mb-2 pb-2 border-b border-white/10 text-[10px]">
              <div className="flex justify-between gap-2 mb-1.5"><b className="text-[#f5d591]">瞄准 · {targetName}</b>
                <span className="text-[#beb9ae]">{combat.lastDefense}</span></div>
              <div className="flex gap-3 tabular-nums">
                <div className="flex-1">{combat.exhausted ? '力竭' : '耐力'} {Math.floor(combat.stamina)} / 100
                  <div className="h-1 bg-white/10 mt-1"><div className="h-full" style={{ width: combat.stamina + '%', backgroundColor: combat.exhausted ? '#fb846d' : '#85d29c' }}/></div>
                </div>
                {tripLimit > 0 && <div className="flex-1">{combat.downMs ? '倒地 ' + (combat.downMs / 1000).toFixed(1) + 's' : '失衡 ' + Math.floor(combat.tripProgress / tripLimit * 100) + '%'}
                  <div className="h-1 bg-white/10 mt-1"><div className="h-full bg-[#ecb45f]" style={{ width: (combat.downMs ? 100 : combat.tripProgress / tripLimit * 100) + '%' }}/></div>
                </div>}
              </div>
              {(() => {
                const hasWind = stats.activeSetBonuses.some((s) => s.id === 'hirabami' && s.pieces >= 4);
                const rx = computeReactionRates(state, weapon.type, hasWind);
                return (
                  <div className="mt-1.5 flex items-center justify-between gap-1.5 flex-wrap text-[9px] tabular-nums">
                    <span className="px-1.5 py-[1px] rounded bg-amber-500/15 border border-amber-400/35 text-amber-200 font-bold">
                      ⚡ {rx.nativeLabel} {rx.totalNativePct}%
                      {rx.talentBonusPct > 0 && (
                        <span className="text-emerald-300 font-normal ml-0.5">
                          (含天赋+{rx.talentBonusPct}%)
                        </span>
                      )}
                    </span>
                    <span className="text-[#b8b0a2]">
                      翻滚 {rx.dodgePct}%
                      {rx.counterDmgMultPct > 100 && (
                        <span className="text-rose-300 font-bold ml-1.5">
                          反伤 {rx.counterDmgMultPct}%
                        </span>
                      )}
                    </span>
                  </div>
                );
              })()}
            </div>
            {/* Monster Header + Hitzones + Carts */}
            {(() => {
              const rec = state.codex?.[monster.id];
              const res = getMonsterResearchInfo(rec);
              return (
                <div className="mb-2 px-2 py-1.5 rounded-xl bg-black/35 border border-white/8 flex items-center justify-between gap-2 text-[9px]">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1 tabular-nums">
                      <span className="font-bold text-sky-300">
                        📖 生态研究 Lv.{res.level}
                        <span className="text-[#b8b0a2] font-normal ml-1">
                          看破+{res.damageBonusPct}% · 掉率+{res.dropBonusPct}%
                        </span>
                      </span>
                      <span className="text-[#8e887b] shrink-0">
                        {res.nextPoints !== null ? `${res.points}/${res.nextPoints}` : 'MAX'}
                      </span>
                    </div>
                    <div className="h-1 mt-1 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-sky-400 to-amber-300 transition-all"
                        style={{ width: `${res.progressPct}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span
                      className={`px-1 py-[1px] rounded text-[8px] font-bold border ${
                        rec?.hasSmallGold
                          ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
                          : 'bg-white/5 border-white/10 text-[#666057]'
                      }`}
                    >
                      👑小
                    </span>
                    <span
                      className={`px-1 py-[1px] rounded text-[8px] font-bold border ${
                        rec?.hasLargeGold
                          ? 'bg-amber-500/25 border-amber-400/60 text-amber-200'
                          : 'bg-white/5 border-white/10 text-[#666057]'
                      }`}
                    >
                      👑大
                    </span>
                  </div>
                </div>
              );
            })()}
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span
                    className="px-1.5 py-0.5 rounded text-[9px] font-extrabold border"
                    style={{
                      color: DIFFICULTY_META[combat.difficulty].color,
                      borderColor: `${DIFFICULTY_META[combat.difficulty].color}55`,
                      backgroundColor: `${DIFFICULTY_META[combat.difficulty].color}18`,
                    }}
                  >
                    {DIFFICULTY_META[combat.difficulty].shortLabel}
                  </span>
                  {combat.enraged && (
                    <span className="px-1.5 py-0.5 rounded bg-rose-500/25 border border-rose-400/60 text-[9px] font-bold text-rose-200">
                      愤怒中
                    </span>
                  )}
                  {combat.actPhase === 'dying' ? (
                    <span className="px-1.5 py-0.5 rounded bg-rose-600/35 border border-rose-300/80 text-[9px] font-black text-rose-100 animate-pulse">
                      💀 濒死死斗
                    </span>
                  ) : combat.actPhase === 'climax' ? (
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-[9px] font-bold text-amber-200">
                      ⚡ 狂暴角力
                    </span>
                  ) : null}
                  <span className="px-1.5 py-0.5 rounded bg-black/45 border border-white/10 text-[9px] text-[#c7bfb0] flex items-center gap-0.5 tabular-nums">
                    <Skull className="w-2.5 h-2.5 text-rose-400" />
                    猫车 {combat.cartsUsed}/{combat.maxCarts}
                  </span>
                </div>

                <div className="mt-1 flex items-baseline gap-2">
                  <h2 className="text-base font-extrabold tracking-tight text-[#fff5df]">
                    {monster.name}
                  </h2>
                  <span className="text-[10px] text-[#9b9589] tabular-nums">
                    斩{monster.hitzones.slash} / 打{monster.hitzones.blunt} / 弹{monster.hitzones.ammo}
                  </span>
                </div>
              </div>

              {/* Exact Elemental Absorption Pills */}
              <div className="flex flex-col items-end gap-1 shrink-0">
                <span className="text-[9px] text-[#9b9589]">属性吸收</span>
                <div className="flex items-center gap-1">
                  {weakElements.length === 0 ? (
                    <span className="px-1.5 py-0.5 rounded text-[10px] bg-white/6 text-[#cfc8ba]">
                      弱物理
                    </span>
                  ) : (
                    weakElements.slice(0, 2).map(([el, val]) => (
                      <span
                        key={el}
                        className="px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums"
                        style={{
                          color: ELEMENT_META[el].color,
                          backgroundColor: ELEMENT_META[el].bg,
                        }}
                      >
                        {ELEMENT_META[el].label}{val}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="mt-1.5 flex flex-wrap justify-between gap-x-2 text-[11px] tabular-nums">
              <span className={effectiveDps === 0 ? 'font-bold text-rose-300' : 'text-stone-300'}>
                {matchText(monster, stats.element, stats.status)}
              </span>
              <span className={effectiveDps === 0 ? 'text-rose-300' : 'text-[#9ddac6]'}>
                {effectiveDps === 0 ? '攻击无效 · 建议换武器' : '预计 ' + effectiveDps + ' DPS'}
              </span>
            </div>

            {stats.defense < recommendedDefense(monster, combat.difficulty) && (
              <div className="mt-1.5 px-2 py-1 rounded-xl bg-rose-950/55 border border-rose-400/45 flex items-center justify-between gap-2 text-[10px]">
                <span className="text-rose-200 font-semibold tabular-nums">
                  ⚠ 防御偏低（当前防 {stats.defense} / 建议 ≥{recommendedDefense(monster, combat.difficulty)}），越阶受创加重
                </span>
                <button
                  type="button"
                  onClick={onOpenForgeTab}
                  className="px-1.5 py-0.5 rounded bg-rose-500/30 border border-rose-300/50 text-rose-100 font-bold shrink-0 active:scale-95"
                >
                  去换装 ›
                </button>
              </div>
            )}

            {/* Monster HP Bar */}
            <div className="mt-2">
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="text-[#c5bdb0] font-medium">怪物生命</span>
                <span className="font-bold text-rose-200 tabular-nums">
                  {Math.ceil(combat.monsterHp).toLocaleString()} / {combat.monsterMaxHp.toLocaleString()}
                </span>
              </div>
              <div className="h-3 rounded-full bg-black/60 border border-rose-500/25 overflow-hidden p-[2px]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#8f1d28] via-[#d9434e] to-[#f27c63] transition-all duration-150"
                  style={{
                    width: `${Math.max(0, Math.min(100, (combat.monsterHp / combat.monsterMaxHp) * 100))}%`,
                  }}
                />
              </div>
            </div>

            {/* Tactical 3-Gauge Row: Part Break + Wound + Tail Sever / KO */}
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {/* Part Break */}
              <div className="p-1.5 rounded-xl bg-black/35 border border-white/5">
                <div className="flex items-center justify-between text-[9px] mb-1">
                  <span className="text-[#b6afa0] truncate">破位</span>
                  <span className={`font-bold tabular-nums ${combat.partBroken ? 'text-emerald-400' : 'text-amber-300'}`}>
                    {combat.partBroken
                      ? '已破'
                      : `${Math.min(100, Math.round((combat.partBreakProgress / (monster.partBreakThreshold * (1 + (DIFFICULTY_META[combat.difficulty].hpMult - 1) * 0.45))) * 100))}%`}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-black/60 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${combat.partBroken ? 'bg-emerald-400' : 'bg-amber-400'}`}
                    style={{
                      width: `${combat.partBroken ? 100 : Math.min(100, (combat.partBreakProgress / (monster.partBreakThreshold * (1 + (DIFFICULTY_META[combat.difficulty].hpMult - 1) * 0.45))) * 100)}%`,
                    }}
                  />
                </div>
              </div>

              {/* Wound / Focus Strike */}
              <div className="p-1.5 rounded-xl bg-black/35 border border-white/5">
                <div className="flex items-center justify-between text-[9px] mb-1">
                  <span className="text-[#b6afa0] flex items-center gap-0.5">
                    <Flame className="w-2.5 h-2.5 text-rose-400" />
                    伤口
                  </span>
                  <span className="font-bold text-rose-300 tabular-nums">
                    {Math.min(100, Math.round((combat.woundProgress / monster.woundThreshold) * 100))}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-black/60 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-rose-600 to-amber-300"
                    style={{ width: `${Math.min(100, (combat.woundProgress / monster.woundThreshold) * 100)}%` }}
                  />
                </div>
              </div>

              {/* Tail Sever (for Slash) OR KO Stun (for Blunt) */}
              {weapon.damageType === 'blunt' ? (
                <div className="p-1.5 rounded-xl bg-black/35 border border-white/5">
                  <div className="flex items-center justify-between text-[9px] mb-1">
                    <span className="text-orange-200">💫气绝KO</span>
                    <span className="font-bold text-yellow-300 tabular-nums">
                      {combat.stunRemainingMs > 0
                        ? `${(combat.stunRemainingMs / 1000).toFixed(1)}s`
                        : `${Math.min(100, Math.round((combat.koProgress / (monster.koThreshold * DIFFICULTY_META[combat.difficulty].hpMult * 0.72)) * 100))}%`}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-black/60 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-yellow-400"
                      style={{
                        width: `${combat.stunRemainingMs > 0 ? 100 : Math.min(100, (combat.koProgress / (monster.koThreshold * DIFFICULTY_META[combat.difficulty].hpMult * 0.72)) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ) : (
                <div className="p-1.5 rounded-xl bg-black/35 border border-white/5">
                  <div className="flex items-center justify-between text-[9px] mb-1">
                    <span className="text-[#b6afa0] flex items-center gap-0.5">
                      <Scissors className="w-2.5 h-2.5 text-amber-300" />
                      断尾
                    </span>
                    <span className={`font-bold tabular-nums ${combat.tailSevered ? 'text-emerald-400' : 'text-amber-200'}`}>
                      {!monster.canSeverTail
                        ? '不可'
                        : combat.tailSevered
                          ? '已断'
                          : weapon.tailSeverPower <= 0
                            ? '需斩击'
                            : `${Math.min(100, Math.round((combat.tailSeverProgress / (monster.tailSeverThreshold * (1 + (DIFFICULTY_META[combat.difficulty].hpMult - 1) * 0.45))) * 100))}%`}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-black/60 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${combat.tailSevered ? 'bg-emerald-400' : 'bg-amber-300'}`}
                      style={{
                        width: `${
                          !monster.canSeverTail
                            ? 0
                            : combat.tailSevered
                              ? 100
                              : Math.min(100, (combat.tailSeverProgress / (monster.tailSeverThreshold * (1 + (DIFFICULTY_META[combat.difficulty].hpMult - 1) * 0.45))) * 100)
                        }%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Classic MH Multi-Part Break Status & Expandable Per-Part Hitzone Table */}
            <div className="mt-2 rounded-xl bg-black/35 border border-white/6 px-2 py-1.5 text-[10px]">
              <div className="flex items-center justify-between gap-1.5 flex-wrap">
                <div className="flex items-center gap-1 flex-wrap">
                  <span
                    className={`px-1.5 py-[1px] rounded font-bold ${
                      combat.headBroken
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-white/6 text-[#b6afa0]'
                    }`}
                  >
                    破头{combat.headBroken ? ' ✓' : ` ${Math.min(100, Math.round(((combat.headBreakProgress ?? 0) / (monster.partBreakThreshold * 0.85 * (1 + (DIFFICULTY_META[combat.difficulty].hpMult - 1) * 0.45))) * 100))}%`}
                  </span>
                  <span
                    className={`px-1.5 py-[1px] rounded font-bold ${
                      combat.partBroken
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-white/6 text-[#b6afa0]'
                    }`}
                  >
                    {monster.breakablePartName}{combat.partBroken ? ' · 肉质软化+15%' : ''}
                  </span>
                  {monster.canSeverTail && (
                    <span
                      className={`px-1.5 py-[1px] rounded font-bold ${
                        combat.tailSevered
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-white/6 text-[#b6afa0]'
                      }`}
                    >
                      断尾{combat.tailSevered ? ' · 怪攻-12%' : ''}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setShowHitzones((v) => !v)}
                  className="text-[10px] font-semibold text-[#efc779] shrink-0"
                >
                  {showHitzones ? '收起肉质 ▲' : '部位肉质 ▼'}
                </button>
              </div>
              {showHitzones && (
                <div className="mt-1.5 pt-1.5 border-t border-white/8 flex flex-col gap-1 tabular-nums">
                  <div className="grid grid-cols-[1fr_36px_36px_36px] text-[9px] text-[#8f887b]">
                    <span>部位（≥45触发弱特）</span>
                    <span className="text-right">斩击</span>
                    <span className="text-right">打击</span>
                    <span className="text-right">弹药</span>
                  </div>
                  {monsterPartHitzones(monster, combat.partBroken).map((row) => (
                    <div
                      key={row.part}
                      className="grid grid-cols-[1fr_36px_36px_36px] text-[10px] items-center"
                    >
                      <span className="text-[#e7decb] truncate">
                        {row.label}
                        {row.part === 'break' && combat.partBroken ? ' (软化)' : ''}
                      </span>
                      <span className={`text-right font-bold ${row.slash >= 45 ? 'text-[#f6d99a]' : 'text-[#9b9589]'}`}>
                        {row.slash}
                      </span>
                      <span className={`text-right font-bold ${row.blunt >= 45 ? 'text-[#f6d99a]' : 'text-[#9b9589]'}`}>
                        {row.blunt}
                      </span>
                      <span className={`text-right font-bold ${row.ammo >= 45 ? 'text-[#f6d99a]' : 'text-[#9b9589]'}`}>
                        {row.ammo}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {/* Status Ailment Live Buildup & Active Effect Bar (毒 / 麻痹 / 爆破 / 睡眠) */}
            {(stats.status !== 'none' ||
              (combat.poisonRemainingMs ?? 0) > 0 ||
              combat.paralyzeRemainingMs > 0 ||
              (combat.sleepRemainingMs ?? 0) > 0) &&
              (() => {
                const activeStatus =
                  (combat.sleepRemainingMs ?? 0) > 0
                    ? 'sleep'
                    : combat.paralyzeRemainingMs > 0
                      ? 'paralysis'
                      : (combat.poisonRemainingMs ?? 0) > 0
                        ? 'poison'
                        : stats.status;
                const sMeta = STATUS_META[activeStatus];
                const isSleeping = (combat.sleepRemainingMs ?? 0) > 0;
                const isParalyzed = combat.paralyzeRemainingMs > 0;
                const isPoisoned = (combat.poisonRemainingMs ?? 0) > 0;
                const threshold = Math.max(1, combat.statusThreshold ?? 120);
                const buildPct = Math.min(100, Math.round(((combat.statusProgress ?? 0) / threshold) * 100));
                const barPct = isSleeping
                  ? Math.min(100, ((combat.sleepRemainingMs ?? 0) / 5500) * 100)
                  : isParalyzed
                    ? Math.min(100, (combat.paralyzeRemainingMs / 4800) * 100)
                    : isPoisoned
                      ? Math.min(100, ((combat.poisonRemainingMs ?? 0) / 18000) * 100)
                      : buildPct;
                const statusRightText = isSleeping
                  ? `昏睡 ${((combat.sleepRemainingMs ?? 0) / 1000).toFixed(1)}s · 下一击2×眠斩!`
                  : isParalyzed
                    ? `麻痹僵直 ${(combat.paralyzeRemainingMs / 1000).toFixed(1)}s (+12%伤)`
                    : isPoisoned
                      ? `剧毒真伤 ${((combat.poisonRemainingMs ?? 0) / 1000).toFixed(1)}s`
                      : `积蓄 ${buildPct}%${(combat.statusProcs ?? 0) > 0 ? ` · 已触发${combat.statusProcs}次` : ''}`;
                return (
                  <div
                    className="mt-2 px-2 py-1.5 rounded-xl border"
                    style={{
                      backgroundColor: sMeta.bg,
                      borderColor: `${sMeta.color}55`,
                    }}
                  >
                    <div className="flex items-center justify-between text-[9.5px] mb-1 gap-1 tabular-nums">
                      <span className="font-extrabold truncate" style={{ color: sMeta.color }}>
                        {sMeta.icon} {sMeta.label}异常
                        {stats.status !== 'none' && stats.statusValue > 0 ? ` (${stats.statusValue})` : ''}
                      </span>
                      <span className="font-bold text-[#fff3d6] shrink-0">{statusRightText}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-black/60 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-150"
                        style={{ width: `${barPct}%`, backgroundColor: sMeta.color }}
                      />
                    </div>
                  </div>
                );
              })()}

            {/* Weapon-Specific Live Mechanic Bar + Signature Coolness Tagline */}
            <div className="mt-2 px-2 py-1.5 rounded-xl bg-black/40 border border-white/6 flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between text-[9px] mb-1 gap-1">
                  <span className="font-semibold truncate" style={{ color: WEAPON_SHOWCASE[weapon.type].accent }}>
                    {weaponMech.gaugeLabel} · {WEAPON_SHOWCASE[weapon.type].signatureTagline}
                  </span>
                  <span className="font-bold shrink-0" style={{ color: weaponStatus.color }}>
                    {weaponStatus.text}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-black/60 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-150"
                    style={{ width: `${weaponStatus.pct}%`, backgroundColor: weaponStatus.color }}
                  />
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* NON-COMBAT STAGE */
          <div className="relative z-10 py-0.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-[#25211a] border border-[#d6a34a]/35 flex items-center justify-center shrink-0">
                  {state.phase === 'resting' ? (
                    <Tent className="w-4 h-4 text-emerald-400 animate-pulse-soft" />
                  ) : state.phase === 'tracking' ? (
                    <Swords className="w-4 h-4 text-rose-400 animate-pulse-soft" />
                  ) : (
                    <Pickaxe className="w-4 h-4 text-[#f2c97d] animate-pulse-soft" />
                  )}
                </div>
                <div>
                  <div className="text-xs font-bold text-[#f6ecd7]">
                    {state.phase === 'resting'
                      ? '大本营紧急休整中...'
                      : state.phase === 'tracking'
                        ? `鹭鹰龙寻迹：${DIFFICULTY_META[state.difficulty].shortLabel}·${MONSTERS[state.targetMonsterId]?.name ?? ''}`
                        : `正在【${zone.name}】巡逻采集...`}
                  </div>
                  <div className="text-[10px] text-[#9b9589]">
                    {state.phase === 'gathering'
                      ? `采集加成 +${stats.gatherBonusPct}% · 含遭遇战与随机事件`
                      : '准备完毕后自动无缝衔接下一轮狩猎'}
                  </div>
                </div>
              </div>
              <span className="text-xs font-bold text-[#f2c97d] tabular-nums">{phasePct}%</span>
            </div>

            <div className="mt-2.5 h-2 rounded-full bg-black/55 border border-[#d6a34a]/20 overflow-hidden p-[2px]">
              <div
                className={`h-full rounded-full transition-all duration-100 ${
                  state.phase === 'resting'
                    ? 'bg-emerald-400'
                    : state.phase === 'tracking'
                      ? 'bg-gradient-to-r from-rose-600 to-amber-400'
                      : 'bg-gradient-to-r from-[#a67222] to-[#f2c97d]'
                }`}
                style={{ width: `${phasePct}%` }}
              />
            </div>

            {state.phase === 'gathering' && (
              <div className="mt-2 flex items-center gap-1 flex-wrap">
                {zone.gatherPool
                  .filter((g) => (state.difficulty === 'low' ? !g.highRankOnly : !g.lowRankOnly))
                  .map((g) => (
                    <span
                      key={g.materialId}
                      className={`px-1.5 py-0.5 rounded-md bg-black/35 border text-[9px] text-[#d6cebf] ${
                        g.highRankOnly ? 'border-amber-400/35' : 'border-white/8'
                      }`}
                    >
                      {g.highRankOnly ? '[上]' : ''}
                      {MATERIALS[g.materialId]?.name ?? g.materialId}
                    </span>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* Hunter HP (with Visible Red Recoverable HP for 怨恨/碰瓷流!) + Potion */}
        <div className="relative z-10 mt-2.5 pt-2.5 border-t border-white/8 grid grid-cols-12 gap-2 items-center">
          <div className="col-span-7">
            <div className="flex items-center justify-between text-[10px] mb-1">
              <span className="flex items-center gap-1 text-[#dfd6c5] font-semibold truncate">
                <Heart className="w-3 h-3 text-emerald-400 shrink-0" />
                <span className="truncate max-w-[72px]">{state.hunterName}</span>
                <span
                  className="px-1 rounded text-[9px] font-bold shrink-0"
                  style={{ color: sharpMeta.color, backgroundColor: 'rgba(255,255,255,0.06)' }}
                >
                  {sharpMeta.label}
                </span>
                <span className="text-[9px] text-[#b4aca0] shrink-0">
                  {DAMAGE_TYPE_META[weapon.damageType].label}
                </span>
              </span>
              <span className="font-bold text-emerald-300 tabular-nums">
                {Math.ceil(state.hunterHp)}/{stats.maxHp}
              </span>
            </div>
            {/* Green HP + Red Recoverable HP Bar */}
            <div className="h-2.5 rounded-full bg-black/65 overflow-hidden border border-white/8 flex">
              <div
                className={`h-full transition-all duration-150 ${
                  hunterHpPct < 35
                    ? 'bg-gradient-to-r from-rose-600 to-orange-400'
                    : 'bg-gradient-to-r from-emerald-600 to-emerald-400'
                }`}
                style={{ width: `${hunterHpPct}%` }}
              />
              {redHpPct > 0 && (
                <div
                  className="h-full bg-rose-500/80 animate-pulse transition-all duration-150"
                  style={{ width: `${redHpPct}%` }}
                  title="红血可恢复槽（触发怨恨！）"
                />
              )}
            </div>
            <div className="mt-1 flex items-center justify-between text-[10px] text-[#9c9485]">
              <span className="truncate">
                防{stats.defense} · {weapon.name}
              </span>
              <span className="tabular-nums text-[#f2c97d] font-semibold">
                {effectiveDps ?? stats.estimatedDps} DPS
              </span>
            </div>
          </div>

          <div className="col-span-5 flex flex-col gap-1">
            <button
              type="button"
              onClick={onUsePotion}
              disabled={state.potions <= 0 || state.hunterHp >= stats.maxHp || !!combat?.potionCooldownMs || state.phase === 'resting'}
              className="w-full py-1.5 px-2 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-[11px] font-semibold text-emerald-200 flex items-center justify-between disabled:opacity-45 active:scale-95 transition"
            >
              <span>{combat?.potionCooldownMs ? (Math.ceil(combat.potionCooldownMs / 100) / 10) + 's' : '恢复药'}</span>
              <span className="tabular-nums font-bold">×{state.potions}</span>
            </button>
            <div className="text-[9px] text-center text-[#8d867a]">
              自动喝药 ≤{Math.round(state.autoPotionThreshold * 100)}%
            </div>
          </div>
        </div>

        {/* Fixed-State Support NPC Strip with AAA Portrait */}
        <div className="relative z-10 mt-2.5 p-2 rounded-xl bg-black/35 border border-white/6 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <NpcPortrait npcId={state.activeNpcId} animClass="" className="w-8 h-8 rounded-lg" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-bold text-[#f2eadb]">{npc.name}</span>
                <span className="text-[9px] px-1 rounded bg-sky-500/18 text-sky-200">
                  {npc.weaponLabel}
                </span>
                <span className="text-[9px] text-[#c9c1b2]">Lv.{npcLv}</span>
              </div>
              <div className="text-[10px] text-[#9b9589] truncate flex items-center gap-1">
                <Shield className="w-2.5 h-2.5 text-[#d6a34a] shrink-0" />
                {combat ? (
                  <span>
                    {npc.skillName.split(' ')[0]} ·{' '}
                    {combat.npcSkillCooldownMs <= 1000
                      ? '即将发动!'
                      : `${Math.ceil(combat.npcSkillCooldownMs / 1000)}s`}
                  </span>
                ) : (
                  <span>{npc.roleTag}</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {combat && combat.kaiBuffRemainingMs > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-[9px] font-bold text-emerald-200 flex items-center gap-0.5">
                <Zap className="w-2.5 h-2.5" />
                旋律
              </span>
            )}
            {combat && combat.minaBuffRemainingMs > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-purple-500/20 border border-purple-400/40 text-[9px] font-bold text-purple-200">
                鬼人
              </span>
            )}
            <span className="px-1.5 py-0.5 rounded bg-amber-500/12 border border-amber-500/25 text-[9px] text-amber-200">
              猫车 {state.totalCarts}
            </span>
          </div>
        </div>

        {/* SOS Flare (救难信号烟火 · 摇猛男助战!) Action Bar */}
        <div className="relative z-10 mt-2 flex items-center gap-1.5">
          <button
            type="button"
            disabled={
              state.phase !== 'combat' ||
              !combat ||
              Boolean(combat.sosAlly) ||
              state.sosFlares <= 0 ||
              state.sosCooldownMs > 0
            }
            onClick={onFireSos}
            className={`flex-1 py-2 px-2.5 rounded-xl text-[11px] font-extrabold flex items-center justify-between gap-1.5 border transition active:scale-[0.98] ${
              combat?.sosAlly
                ? 'bg-amber-500/22 border-amber-300/60 text-amber-100'
                : state.phase === 'combat' && state.sosFlares > 0 && state.sosCooldownMs <= 0
                  ? 'bg-gradient-to-r from-[#b84a27] via-[#d97b29] to-[#c9952c] border-amber-200/60 text-[#180d05] shadow-md'
                  : 'bg-black/35 border-white/10 text-[#8c8578] disabled:opacity-60'
            }`}
          >
            <span className="truncate">
              {combat?.sosAlly
                ? `🎆 猛男助战中：${combat.sosAlly.name}`
                : state.sosCooldownMs > 0
                  ? `🎆 救难烟火冷却中 (${Math.ceil(state.sosCooldownMs / 1000)}s)`
                  : '🎆 发射救难信号 · 摇猛男帮砍'}
            </span>
            <span className="tabular-nums shrink-0 text-[10px] font-black">
              {combat?.sosAlly
                ? `${Math.ceil(combat.sosAlly.remainingMs / 1000)}s`
                : `×${state.sosFlares}`}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleAutoSos}
            className={`px-2 py-2 rounded-xl border text-[10px] font-bold shrink-0 transition active:scale-95 ${
              state.autoSosOnDanger
                ? 'bg-emerald-500/18 border-emerald-400/45 text-emerald-200'
                : 'bg-black/35 border-white/10 text-[#8a8377]'
            }`}
            title="历战、已猫车或危急残血时自动发射救难信号烟火摇猛男救场"
          >
            危急自放:{state.autoSosOnDanger ? '开' : '关'}
          </button>
        </div>
      </section>

      {/* 4. Interactive Random Event Card */}
      {state.activeEvent && (
        <section className="rounded-2xl p-3 bg-gradient-to-br from-[#281e34] via-[#1c1a27] to-[#15161c] border border-purple-400/45 shadow-lg">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-purple-200">
              <Sparkles className="w-3.5 h-3.5 text-purple-300" />
              随机事件 · {state.activeEvent.title}
            </div>
            <span className="text-[10px] font-semibold text-purple-300 tabular-nums">
              {Math.ceil(state.activeEvent.expiresInMs / 1000)}s 后自动处理
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-[#d7d0df]">
            {state.activeEvent.description}
          </p>
          <div className="mt-2 h-1 rounded-full bg-black/50 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-purple-500 to-amber-300 transition-all duration-150"
              style={{
                width: `${Math.max(
                  0,
                  (state.activeEvent.expiresInMs / state.activeEvent.maxExpiresMs) * 100
                )}%`,
              }}
            />
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {state.activeEvent.choices.map((ch, idx) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => onResolveEvent(idx as 0 | 1)}
                className={`p-2 rounded-xl text-left border transition active:scale-[0.98] ${
                  idx === state.activeEvent?.autoChoiceIndex
                    ? 'bg-purple-500/20 border-purple-300/50 text-purple-100'
                    : 'bg-black/35 border-white/12 text-[#e6dfd2]'
                }`}
              >
                <div className="text-[11px] font-bold flex items-center justify-between">
                  <span className="truncate">{ch.label}</span>
                  {idx === state.activeEvent?.autoChoiceIndex && (
                    <span className="text-[9px] px-1 rounded bg-purple-400/25 text-purple-200 shrink-0 ml-1">
                      默认
                    </span>
                  )}
                </div>
                <div className="mt-0.5 text-[10px] text-[#b4acc0] leading-snug">{ch.hint}</div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 5. Live Hunting Log Terminal */}
      <section className="guild-card rounded-2xl p-3 flex flex-col">
        <div className="flex items-center justify-between pb-2 border-b border-white/6">
          <span className="text-xs font-bold text-[#e8d9bc] flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-[#d6a34a]" />
            实时狩猎战报
          </span>
          <span className="text-[10px] text-[#8d867a] tabular-nums">
            讨伐 {state.totalKills} · 采集 {state.totalGathers}
          </span>
        </div>

        <div className="mt-2 max-h-48 overflow-y-auto wilds-scroll flex flex-col gap-1.5 pr-1">
          {state.logs.slice(0, 32).map((log) => {
            const st = LOG_STYLE[log.kind];
            return (
              <div key={log.id} className="flex items-start gap-2 text-[11px] leading-snug">
                <span className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${st.dot}`} />
                <span className="text-[10px] text-[#736d62] tabular-nums shrink-0 mt-[1px]">
                  {formatTime(log.timestamp)}
                </span>
                <span className={`flex-1 break-words ${st.text}`}>{log.text}</span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
