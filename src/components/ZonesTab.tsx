import { monsterMove } from '../data/monsterMechanics';
import {
  CloudLightning,
  Crosshair,
  Crown,
  Flame,
  Lock,
  MapPin,
  Pickaxe,
  RefreshCw,
  Scissors,
  ScrollText,
  ShieldAlert,
  Sun,
  Wind,
} from 'lucide-react';
import { useState } from 'react';
import { MATERIALS } from '../data/materials';
import { BATTLE_LIMIT_MS } from '../config/gameplay';
import { immuneElements, MONSTER_LIST, MONSTERS } from '../data/monsters';
import { monsterPartHitzones } from '../data/monsterParts';
import { ZONE_ORDER, ZONES } from '../data/zones';
import { resolveWeapon } from '../engine/artian';
import { computeCrownSummary, getMonsterResearchInfo } from '../engine/crowns';
import { INVESTIGATION_MODIFIER_META, INVESTIGATION_REFRESH_COST } from '../engine/investigations';
import { diagnoseMonsterMatchup, formatDurationSec } from '../engine/matchupDiagnosis';
import { bossWallProfile, computeHunterStats, DIFFICULTY_META, ELEMENT_META, isDifficultyUnlocked, matchText, recommendedDefense } from '../engine/stats';
import type { GameState, HuntDifficulty, ZoneId } from '../types/game';
import { MonsterIcon } from './sprites/ArtSprites';

interface ZonesTabProps {
  state: GameState;
  onDispatchGather: (zoneId: ZoneId) => void;
  onDispatchHunt: (monsterId: string) => void;
  onSetDifficulty: (diff: HuntDifficulty) => void;
  onAcceptInvestigation: (contractId: string) => void;
  onRefreshInvestigations: () => void;
  onOpenNightParade: () => void;
}

export function ZonesTab({
  state,
  onDispatchGather,
  onDispatchHunt,
  onSetDifficulty,
  onAcceptInvestigation,
  onRefreshInvestigations,
  onOpenNightParade,
}: ZonesTabProps) {
  const [selectedZone, setSelectedZone] = useState<ZoneId>(state.activeZoneId);
  const [showInvestigations, setShowInvestigations] = useState(true);
  const [showCrownWall, setShowCrownWall] = useState(false);
  const crownSummary = computeCrownSummary(state.codex);
  const zone = ZONES[selectedZone];
  const weather = state.weatherByZone[selectedZone];
  const wInfo = zone.weatherInfo[weather];
  const zoneUnlocked = state.hr >= zone.unlockHr;
  const isGatheringHere = state.mode === 'gather' && state.activeZoneId === selectedZone;
  const diffMeta = DIFFICULTY_META[state.difficulty];
  const weapon = resolveWeapon(state, state.equippedWeaponId);
  const stats = computeHunterStats(state);

  const zoneMonsters = MONSTER_LIST.filter((m) => m.zoneId === selectedZone);

  return (
    <div className="flex flex-col gap-3 p-3 pb-4">
      {/* Difficulty Rank Switcher */}
      <section className="guild-card rounded-2xl p-2.5">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[11px] font-bold text-[#f3dfb0] flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            任务阶位与通关难度（3猫力尽即任务失败）
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {(['low', 'high', 'tempered'] as const).map((diffId) => {
            const meta = DIFFICULTY_META[diffId];
            const unlocked = isDifficultyUnlocked(state, diffId);
            const active = state.difficulty === diffId;
            const lockHint = diffId === 'high' ? '通关下位白炽龙' : '通关上位终局';
            return (
              <button
                key={diffId}
                type="button"
                disabled={!unlocked}
                onClick={() => onSetDifficulty(diffId)}
                className={`p-2 rounded-xl border text-center transition ${
                  !unlocked ? 'opacity-45 bg-black/30 border-white/5' : 'bg-black/35 border-white/8'
                }`}
                style={
                  active
                    ? { borderColor: meta.color, backgroundColor: `${meta.color}1c` }
                    : undefined
                }
              >
                <div className="text-xs font-extrabold" style={{ color: unlocked ? meta.color : '#888' }}>
                  {meta.shortLabel}
                </div>
                <div className="text-[9px] text-[#9b9589] mt-0.5 tabular-nums">
                  {unlocked ? `攻×${meta.atkMult} 奖×${meta.rewardMult}` : lockHint}
                </div>
              </button>
            );
          })}
        </div>
        <div className="mt-1.5 text-[10px] text-[#9b9589]">{diffMeta.desc}</div>
      </section>

      {/* 29-Monster Gold Crown Wall & Ecological Research Permanent Buffs */}
      <section className="rounded-2xl p-2.5 bg-gradient-to-br from-[#231d12] via-[#171619] to-[#13141a] border border-[#f2c97d]/40">
        <button
          type="button"
          onClick={() => setShowCrownWall((v) => !v)}
          className="w-full flex items-center justify-between gap-2 text-left"
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <Crown className="w-4 h-4 text-[#f2c97d] shrink-0" />
            <span className="text-xs font-extrabold text-[#f7dca0] truncate">
              大小金冠陈列墙 · {crownSummary.totalGoldCount}/{crownSummary.totalPossible}
            </span>
            <span className="px-1.5 py-[1px] rounded bg-amber-500/20 border border-amber-400/45 text-[9px] font-bold text-amber-200 shrink-0">
              {crownSummary.title}
            </span>
          </div>
          <span className="text-[10px] text-[#b4aca0] shrink-0">
            {showCrownWall ? '收起 ▲' : '展开29怪 ▼'}
          </span>
        </button>

        <div className="mt-1.5 flex flex-wrap gap-x-2.5 gap-y-0.5 text-[10px] tabular-nums">
          <span className="text-amber-200 font-bold">全队永久攻 +{crownSummary.attackPctBonus}%</span>
          {crownSummary.affinityBonus > 0 && (
            <span className="text-rose-300 font-bold">会心 +{crownSummary.affinityBonus}%</span>
          )}
          {crownSummary.defenseBonus > 0 && (
            <span className="text-emerald-300 font-bold">防御 +{crownSummary.defenseBonus}</span>
          )}
          <span className="text-sky-300 font-bold">稀世掉率 +{crownSummary.rareDropPctBonus}%</span>
        </div>

        {crownSummary.nextMilestone && (
          <div className="mt-1.5 text-[9px] text-[#b4aca0] flex items-center justify-between gap-2 tabular-nums">
            <span className="truncate">
              下一里程碑({crownSummary.nextMilestone.count}金冠 · {crownSummary.nextMilestone.title})：{crownSummary.nextMilestone.rewardDesc}
            </span>
            <span className="text-[#f2c97d] font-bold shrink-0">
              {crownSummary.totalGoldCount}/{crownSummary.nextMilestone.count}
            </span>
          </div>
        )}

        {showCrownWall && (
          <div className="mt-2 pt-2 border-t border-white/10 grid grid-cols-3 gap-1.5">
            {MONSTER_LIST.map((m) => {
              const rec = state.codex?.[m.id];
              const res = getMonsterResearchInfo(rec);
              const unlocked = state.hr >= m.unlockHr;
              const bothGold = Boolean(rec?.hasSmallGold && rec?.hasLargeGold);
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onDispatchHunt(m.id)}
                  className={`p-1.5 rounded-xl border text-left transition active:scale-95 ${
                    !unlocked
                      ? 'opacity-40 bg-black/25 border-white/5'
                      : bothGold
                        ? 'bg-amber-500/15 border-amber-400/60'
                        : 'bg-black/40 border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <MonsterIcon monsterId={m.id} className="w-7 h-7 rounded-lg shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-[9px] font-bold text-[#f4ead6] truncate">{m.name}</div>
                      <div className="text-[8px] text-sky-300 tabular-nums">研究Lv.{res.level}</div>
                    </div>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[8px]">
                    <span className={rec?.hasSmallGold ? 'text-emerald-300 font-black' : 'text-[#5b564e]'}>
                      👑小
                    </span>
                    <span className={rec?.hasLargeGold ? 'text-amber-300 font-black' : 'text-[#5b564e]'}>
                      👑大
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* 百兽夜行 Roguelike Mini-Game Entry Banner */}
      <section className="rounded-2xl p-2.5 bg-gradient-to-r from-[#241634] via-[#1c1626] to-[#291f12] border border-purple-400/50 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-black text-amber-200 flex items-center gap-1">
            🌙 百兽夜行 · 弹幕肉鸽突围
            <span className="px-1.5 py-[1px] rounded bg-purple-500/30 border border-purple-300/50 text-[8px] text-purple-100">
              90s割草
            </span>
          </div>
          <div className="mt-0.5 text-[9px] text-[#cfc7b8] leading-snug">
            单手走位自动射击 + 6系怪猎技能三选一！保底掉霸主宝玉、高阶宝珠、重铠玉与R8机械零件！
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenNightParade}
          className="px-3 py-2 rounded-xl bg-gradient-to-r from-[#d6a34a] to-[#c47dff] text-[#140e06] text-[11px] font-black shrink-0 active:scale-95 shadow-md"
        >
          立即开战
        </button>
      </section>

      {/* Field Investigation Contracts Board (High-Risk Modifiers / 1-Cart Gambles / 2-Monster Gauntlets) */}
      <section className="guild-card-active rounded-2xl p-2.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowInvestigations((v) => !v)}
            className="flex items-center gap-1.5 text-xs font-extrabold text-[#f7dfb0]"
          >
            <ScrollText className="w-3.5 h-3.5 text-[#f2c97d]" />
            生态高危调查任务
            <span className="text-[10px] text-[#a8a194] font-semibold">
              ({state.investigations?.length ?? 0}) {showInvestigations ? '▲' : '▼'}
            </span>
          </button>
          <button
            type="button"
            disabled={state.guildPoints < INVESTIGATION_REFRESH_COST}
            onClick={onRefreshInvestigations}
            className="px-2 py-1 rounded-lg bg-[#d6a34a]/18 border border-[#d6a34a]/45 disabled:opacity-40 text-[10px] font-bold text-[#f6d99a] flex items-center gap-1 active:scale-95"
          >
            <RefreshCw className="w-3 h-3" />
            刷新({INVESTIGATION_REFRESH_COST}点)
          </button>
        </div>

        {showInvestigations && (
          <div className="mt-2 flex flex-col gap-2">
            {(state.investigations ?? []).length === 0 ? (
              <div className="py-2 text-center text-[10px] text-[#9b9589]">
                正在生成生态调查契约...
              </div>
            ) : (
              state.investigations.map((c) => {
                const isRunning = state.activeInvestigation?.contract.id === c.id;
                const diffUnlocked = isDifficultyUnlocked(state, c.difficulty);
                const canAffordPts = state.guildPoints >= c.pointCost;
                const firstM = MONSTERS[c.monsterIds[0]];
                const unlocked = diffUnlocked && Boolean(firstM) && state.hr >= (firstM?.unlockHr ?? 1);
                const cDiff = DIFFICULTY_META[c.difficulty];
                const tierBorder =
                  c.tier === 'gauntlet'
                    ? 'border-purple-400/50 bg-purple-950/20'
                    : c.tier === 'risk'
                      ? 'border-amber-400/40 bg-amber-950/15'
                      : 'border-white/10 bg-black/35';

                return (
                  <div key={c.id} className={`rounded-xl p-2 border ${tierBorder}`}>
                    <div className="flex items-start gap-2">
                      {/* Single or Dual Monster Icons */}
                      <div className="flex items-center gap-0.5 shrink-0">
                        {c.monsterIds.map((mid, idx) => (
                          <MonsterIcon
                            key={`${mid}_${idx}`}
                            monsterId={mid}
                            tempered={c.difficulty === 'tempered'}
                            className={c.monsterIds.length > 1 ? 'w-9 h-9 rounded-lg' : 'w-11 h-11 rounded-xl'}
                          />
                        ))}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <div className="text-[11px] font-extrabold text-[#fff2d6] truncate">
                            {c.title}
                          </div>
                          <span
                            className="px-1 py-[0.5px] rounded text-[9px] font-bold shrink-0"
                            style={{ color: cDiff.color, backgroundColor: `${cDiff.color}20` }}
                          >
                            {cDiff.shortLabel} · ×{c.rewardMult.toFixed(1)}
                          </span>
                        </div>

                        {/* Risk Modifier Pills */}
                        <div className="mt-1 flex flex-wrap gap-1">
                          {c.monsterIds.length > 1 && (
                            <span className="px-1.5 py-[1px] rounded bg-purple-500/25 border border-purple-400/50 text-[9px] font-bold text-purple-200">
                              ⚔双怪车轮
                            </span>
                          )}
                          {c.modifiers.map((mId) => {
                            const meta = INVESTIGATION_MODIFIER_META[mId];
                            return (
                              <span
                                key={mId}
                                title={meta.desc}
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

                        {/* Guaranteed Jackpot Preview */}
                        <div className="mt-1 text-[9px] text-[#e8d9b8] leading-snug">
                          保底：
                          {Object.entries(c.bonusMaterials)
                            .map(([mid, qty]) => `${MATERIALS[mid]?.name ?? mid}×${qty}`)
                            .join(' · ')}
                          {c.guaranteedDecoCount
                            ? ` · 💎${c.guaranteedDecoTier}级珠×${c.guaranteedDecoCount}`
                            : ''}
                        </div>

                        <div className="mt-1.5 flex items-center justify-between gap-2">
                          <span className="text-[9px] text-[#9b9589] tabular-nums">
                            剩余 {c.usesLeft}/{c.maxUses} 次 · {c.pointCost > 0 ? `${c.pointCost} 调查点` : '免费承接'}
                          </span>
                          <button
                            type="button"
                            disabled={!unlocked || !canAffordPts || isRunning}
                            onClick={() => onAcceptInvestigation(c.id)}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold active:scale-95 transition ${
                              isRunning
                                ? 'bg-emerald-500/25 border border-emerald-400/50 text-emerald-200'
                                : unlocked && canAffordPts
                                  ? 'bg-gradient-to-r from-[#b8822c] to-[#d6a34a] text-[#141008]'
                                  : 'bg-white/6 text-[#757067]'
                            }`}
                          >
                            {isRunning ? '执行中' : !unlocked ? '未解锁' : !canAffordPts ? '点数不足' : '接单出击'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </section>

      {/* 4 Wilds Region Selector Grid */}
      <section className="grid grid-cols-2 gap-2">
        {ZONE_ORDER.map((zid) => {
          const z = ZONES[zid];
          const w = state.weatherByZone[zid];
          const unlocked = state.hr >= z.unlockHr;
          const isSelected = selectedZone === zid;
          const isActive = state.activeZoneId === zid;

          return (
            <button
              key={zid}
              type="button"
              onClick={() => setSelectedZone(zid)}
              className={`relative p-2.5 rounded-2xl text-left transition active:scale-[0.98] ${
                isSelected ? 'guild-card-active' : 'guild-card'
              } ${!unlocked ? 'opacity-65' : ''}`}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className="text-xs font-extrabold tracking-tight"
                  style={{ color: unlocked ? z.accentColor : '#8e887d' }}
                >
                  {z.name}
                </span>
                {!unlocked ? (
                  <span className="inline-flex items-center gap-0.5 text-[9px] px-1.5 py-0.5 rounded bg-black/50 text-[#9c9588]">
                    <Lock className="w-2.5 h-2.5" />
                    HR{z.unlockHr}
                  </span>
                ) : isActive ? (
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#d6a34a]/25 text-[#f6d99a] font-bold">
                    挂机中
                  </span>
                ) : null}
              </div>

              <div className="mt-1 text-[10px] text-[#9b9589] truncate">{z.village}</div>
              <div className="mt-1.5 flex items-center gap-1 text-[10px]">
                {w === 'plenty' ? (
                  <Sun className="w-3 h-3 text-emerald-400" />
                ) : w === 'fallow' ? (
                  <Wind className="w-3 h-3 text-amber-300" />
                ) : (
                  <CloudLightning className="w-3 h-3 text-orange-400" />
                )}
                <span
                  className={
                    w === 'inclemency'
                      ? 'text-orange-300 font-semibold'
                      : w === 'plenty'
                        ? 'text-emerald-300'
                        : 'text-[#c4bcb0]'
                  }
                >
                  {w === 'inclemency' ? z.inclemencyName : z.weatherInfo[w].name}
                </span>
              </div>
            </button>
          );
        })}
      </section>

      {/* Selected Zone Briefing & Gather Dispatch */}
      <section className="guild-card rounded-2xl p-3">
        <div className="flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5" style={{ color: zone.accentColor }} />
          <h2 className="text-sm font-extrabold text-[#f7ebd1]">{zone.name}</h2>
          <span className="text-[10px] text-[#8d867a]">{zone.enName}</span>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-[#aca598]">{zone.description}</p>

        <div className="mt-2 p-2 rounded-xl bg-black/35 border border-white/6 text-[11px]">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#f0d69c]">当前气候：{wInfo.name}</span>
            <span className="text-[10px] text-emerald-300 tabular-nums">
              采集倍率 {Math.round(wInfo.gatherMultiplier * 100)}%
            </span>
          </div>
          <div className="mt-0.5 text-[10px] text-[#9b9589]">{wInfo.desc}</div>
        </div>

        <div className="mt-2 flex flex-wrap gap-1.5">
          {zone.gatherPool
            .filter((item) => (state.difficulty === 'low' ? !item.highRankOnly : !item.lowRankOnly))
            .map((item) => (
              <span
                key={item.materialId}
                className={`px-2 py-0.5 rounded-lg bg-[#20232b] border text-[10px] text-[#e7decb] ${
                  item.highRankOnly ? 'border-amber-400/40' : 'border-[#d6a34a]/18'
                }`}
              >
                {item.highRankOnly && <span className="text-amber-300 font-bold mr-0.5">[上]</span>}
                {MATERIALS[item.materialId]?.name ?? item.materialId}
                <span className="ml-1 text-[#9b9589] tabular-nums">
                  ({state.materials[item.materialId] ?? 0})
                </span>
              </span>
            ))}
        </div>

        <button
          type="button"
          disabled={!zoneUnlocked}
          onClick={() => onDispatchGather(selectedZone)}
          className={`mt-2.5 w-full py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition active:scale-[0.98] ${
            !zoneUnlocked
              ? 'bg-white/5 text-[#757067] cursor-not-allowed'
              : isGatheringHere
                ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200'
                : 'bg-gradient-to-r from-[#b57f2a] via-[#d6a34a] to-[#b57f2a] text-[#141008] shadow-md'
          }`}
        >
          <Pickaxe className="w-4 h-4" />
          {!zoneUnlocked
            ? `需要猎人等级 HR ${zone.unlockHr} 解锁`
            : isGatheringHere
              ? `正在【${zone.name}】挂机采集中`
              : `指派前往【${zone.name}】挂机采集`}
        </button>
      </section>

      {/* Targeted Monster Hunt List with Official-Style Tribal Guild Icons & Exact Hitzones */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-bold text-[#f0dec0] flex items-center gap-1.5">
            <Crosshair className="w-3.5 h-3.5 text-rose-400" />
            {zone.name} · 指定讨伐（{diffMeta.shortLabel} · {BATTLE_LIMIT_MS.targeted[state.difficulty] / 1000} 秒）
          </h3>
          <span className="text-[10px] text-[#8d867a]">肉质：斩/打/弹</span>
        </div>

        {zoneMonsters.map((m) => {
          const unlocked = state.hr >= m.unlockHr;
          const isHuntingThis = state.mode === 'hunt' && state.targetMonsterId === m.id;
          const kills = state.codex[m.id]?.kills ?? 0;
          const weakList = (
            Object.entries(m.elemHitzones) as Array<[keyof typeof ELEMENT_META, number]>
          )
            .filter(([el, val]) => el !== 'none' && val >= 18)
            .sort((a, b) => b[1] - a[1]);

          const immunities = immuneElements(m);
          const resisted = weapon.element !== 'none' && (m.elemHitzones[weapon.element] ?? 0) === 0;
          const bossWall = bossWallProfile(m);
          const scaledHp = Math.round(m.maxHp * diffMeta.hpMult * bossWall.hpBonusMult);
          const scaledZenny = Math.round(m.zennyReward * diffMeta.rewardMult);
          const recDef = recommendedDefense(m, state.difficulty);
          const underGeared = stats.defense < recDef;
          const diag = diagnoseMonsterMatchup(state, m.id, state.difficulty);

          return (
            <div
              key={m.id}
              className={`rounded-2xl p-2.5 transition ${
                isHuntingThis ? 'guild-card-active' : 'guild-card'
              } ${!unlocked ? 'opacity-65' : ''}`}
            >
              <div className="flex items-start gap-2.5">
                <MonsterIcon
                  monsterId={m.id}
                  tempered={state.difficulty === 'tempered'}
                  className="w-14 h-14 rounded-xl shrink-0"
                />

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-sm font-extrabold text-[#f7edd8]">{m.name}</span>
                      {m.isApex && (
                        <span className="px-1 py-[1px] rounded bg-amber-500/20 border border-amber-400/40 text-[9px] font-bold text-amber-200">
                          霸主
                        </span>
                      )}
                      {m.canSeverTail && (
                        <span className="px-1 py-[1px] rounded bg-white/8 text-[9px] text-[#e3d9c3] flex items-center gap-0.5">
                          <Scissors className="w-2.5 h-2.5 text-amber-300" />
                          可断尾
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-[#eab85c] font-bold tabular-nums shrink-0">
                      +{scaledZenny}z
                    </span>
                  </div>

                  <p className="mt-1 text-[10px] text-amber-200">{monsterMove(m.id).name} · {monsterMove(m.id).hint}</p>
                  {/* Live Win-Rate + Estimated Kill Time + Boss Shell Pill */}
                  <div className="mt-1 flex items-center gap-1.5 flex-wrap text-[9.5px] tabular-nums">
                    <span
                      className="px-1.5 py-[1px] rounded font-black"
                      style={{
                        color: diag.verdictColor,
                        backgroundColor: `${diag.verdictColor}20`,
                        border: `1px solid ${diag.verdictColor}50`,
                      }}
                    >
                      胜算 {diag.winChancePct}% · {diag.verdictLabel}
                    </span>
                    <span className="text-[#c5bdb0]">
                      预计 {formatDurationSec(diag.estKillSec)} · 挨打 {diag.avgHitTaken}
                    </span>
                    {bossWall.shellLabel && (
                      <span className="px-1 py-[0.5px] rounded bg-purple-500/20 text-purple-200 font-bold text-[8.5px]">
                        🪨 破位前{bossWall.shellLabel}
                      </span>
                    )}
                  </div>

                  {/* Exact Datamined Physical & Per-Part Hitzones */}
                  <div className="mt-1 flex items-center gap-1.5 flex-wrap text-[10px] tabular-nums">
                    <span className="text-[#c5bdb0]">
                      HP {scaledHp.toLocaleString()}
                    </span>
                    <span className="text-[#6d685e]">|</span>
                    <span className="text-[#f2d699]">
                      斩{m.hitzones.slash} 打{m.hitzones.blunt} 弹{m.hitzones.ammo}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[9px] text-[#a8a194] leading-snug tabular-nums">
                    弱点「{m.weakPartName}」· 破位「{m.breakablePartName}」(软化+15%)
                    {' · '}
                    {monsterPartHitzones(m)
                      .slice(0, 3)
                      .map((r) => `${r.label} ${r.slash}/${r.blunt}/${r.ammo}`)
                      .join(' · ')}
                  </div>

                  <div className="mt-1 flex flex-wrap gap-x-2 text-[10px]">
                    <span className={resisted ? 'font-bold text-amber-300' : 'text-stone-300'}>
                      当前 · {matchText(m, weapon.element)}
                    </span>
                    {!resisted && immunities.length > 0 && <span className="text-amber-300/85">
                      高抗：{immunities.map(el => ELEMENT_META[el].label).join('、')}
                    </span>}
                  </div>
                  {underGeared && (
                    <div className="mt-1 px-1.5 py-0.5 rounded-lg bg-rose-950/50 border border-rose-400/40 text-[9px] font-semibold text-rose-200 tabular-nums">
                      ⚠ 越阶预警：建议防御 ≥{recDef}（当前 {stats.defense}），未强化易猫车
                    </div>
                  )}
                  <div className="mt-1.5 flex items-center justify-between gap-1.5 flex-wrap">
                    <div className="flex items-center gap-1 flex-wrap">
                      {weakList.length === 0 ? (
                        <span className="px-1.5 py-0.5 rounded bg-white/6 text-[9px] text-[#cbc3b4]">
                          弱物理
                        </span>
                      ) : (
                        weakList.slice(0, 2).map(([el, val]) => (
                          <span
                            key={el}
                            className="px-1.5 py-0.5 rounded text-[9px] font-bold tabular-nums"
                            style={{
                              color: ELEMENT_META[el].color,
                              backgroundColor: ELEMENT_META[el].bg,
                            }}
                          >
                            {ELEMENT_META[el].label}{val}
                          </span>
                        ))
                      )}
                      {kills > 0 && (
                        <span className="text-[9px] text-sky-300 tabular-nums">
                          研究Lv.{getMonsterResearchInfo(state.codex[m.id]).level} · 讨伐{kills}
                        </span>
                      )}
                      {state.codex[m.id]?.hasSmallGold && (
                        <span className="px-1 py-[0.5px] rounded bg-emerald-500/20 text-[8px] font-bold text-emerald-300">
                          👑小
                        </span>
                      )}
                      {state.codex[m.id]?.hasLargeGold && (
                        <span className="px-1 py-[0.5px] rounded bg-amber-500/20 text-[8px] font-bold text-amber-200">
                          👑大
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={!unlocked}
                      onClick={() => onDispatchHunt(m.id)}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 transition active:scale-95 ${
                        !unlocked
                          ? 'bg-white/5 text-[#757067]'
                          : isHuntingThis
                            ? 'bg-rose-500/25 border border-rose-400/60 text-rose-100'
                            : 'bg-rose-500/18 border border-rose-400/40 text-rose-200 hover:bg-rose-500/28'
                      }`}
                    >
                      {!unlocked ? (
                        <>
                          <Lock className="w-3 h-3" />
                          HR{m.unlockHr}
                        </>
                      ) : isHuntingThis ? (
                        <>
                          <ShieldAlert className="w-3 h-3" />
                          讨伐中
                        </>
                      ) : (
                        <>
                          <Crosshair className="w-3 h-3" />
                          指定讨伐
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
