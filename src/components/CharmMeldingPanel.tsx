import { Check, Gem, Lock, Sparkles, Trash2, Unlock } from 'lucide-react';
import { useState } from 'react';
import { DECORATION_LIST, DECORATIONS } from '../data/decorations';
import { MATERIALS } from '../data/materials';
import { SKILLS } from '../data/skills';
import { canAfford } from '../engine/actions';
import {
  CHARM_MELDING_TIERS,
  charmDismantleRefund,
  evaluateCharmGrade,
  MAX_MELDED_CHARMS,
  type CharmMeldingTier,
} from '../engine/charms';
import { availableDecorationCount, isHighRankUnlocked } from '../engine/stats';
import type { GameState, SkillId } from '../types/game';

interface CharmMeldingPanelProps {
  state: GameState;
  onMeldCharms: (tier: CharmMeldingTier, count: 1 | 5) => void;
  onEquipCharm: (charmId: string) => void;
  onAutoBuildAroundCharm: (charmId: string) => void;
  onToggleLock: (charmId: string) => void;
  onDismantleCharm: (charmId: string) => void;
  onDismantleUnlocked: () => void;
  onSocketDecoration: (armorId: string, slotIndex: number, decoId: string | null) => void;
  onInspectMaterial: (materialId: string, neededQty?: number) => void;
}

const SLOT_ICON: Record<1 | 2 | 3, string> = { 1: '①', 2: '②', 3: '③' };
const TIER_ORDER: CharmMeldingTier[] = ['basic', 'high', 'god'];

export function CharmMeldingPanel({
  state,
  onMeldCharms,
  onEquipCharm,
  onAutoBuildAroundCharm,
  onToggleLock,
  onDismantleCharm,
  onDismantleUnlocked,
  onSocketDecoration,
  onInspectMaterial,
}: CharmMeldingPanelProps) {
  const [selectedTier, setSelectedTier] = useState<CharmMeldingTier>(() =>
    isHighRankUnlocked(state) ? 'high' : 'basic'
  );
  const [activeSocket, setActiveSocket] = useState<{ charmId: string; slotIndex: number } | null>(
    null
  );

  const hrUnlocked = isHighRankUnlocked(state);
  const charms = state.meldedCharms ?? [];
  const cfg = CHARM_MELDING_TIERS[selectedTier];
  const tierUnlocked = !cfg.requiresHighRank || hrUnlocked;
  const room = MAX_MELDED_CHARMS - charms.length;

  const canMeld = (n: 1 | 5) => {
    if (!tierUnlocked || room <= 0) return false;
    const actual = Math.min(n, room);
    if (state.guildPoints < cfg.pointCost * actual) return false;
    const mats: Record<string, number> = {};
    for (const [mid, qty] of Object.entries(cfg.materials)) mats[mid] = qty * actual;
    return canAfford(state, { zenny: cfg.zenny * actual, materials: mats });
  };

  const unlockedCount = charms.filter(
    (c) => !c.locked && state.equippedArmor.charm !== c.id
  ).length;

  return (
    <div className="flex flex-col gap-2.5">
      {/* Melding Pot Control Card */}
      <section className="rounded-2xl p-2.5 bg-gradient-to-br from-[#20162c] via-[#151822] to-[#12141a] border border-purple-400/40">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span className="text-xs font-extrabold text-[#f7dca0]">
              神秘护石炼金釜（随机双技能组 + 孔位）
            </span>
          </div>
          <span className="px-1.5 py-0.5 rounded bg-purple-500/20 border border-purple-400/40 text-[9px] font-bold text-purple-200 tabular-nums">
            {charms.length}/{MAX_MELDED_CHARMS} 枚
          </span>
        </div>

        {/* Resource Strip */}
        <div className="grid grid-cols-3 gap-1 text-[9.5px] mb-2 tabular-nums">
          <div className="px-2 py-1 rounded-lg bg-black/45 border border-white/8 flex items-center justify-between">
            <span className="text-sky-300">调查点</span>
            <strong className="text-[#f6ecd7]">{state.guildPoints.toLocaleString()}</strong>
          </div>
          <div className="px-2 py-1 rounded-lg bg-black/45 border border-white/8 flex items-center justify-between">
            <span className="text-amber-300">金钱</span>
            <strong className="text-[#f6ecd7]">{state.zenny.toLocaleString()}z</strong>
          </div>
          <button
            type="button"
            onClick={() => onInspectMaterial('orichalcite', 2)}
            className="px-2 py-1 rounded-lg bg-black/45 border border-cyan-400/25 flex items-center justify-between active:scale-95"
          >
            <span className="text-cyan-200">七彩矿⌕</span>
            <strong className="text-amber-200">{state.materials.orichalcite ?? 0}</strong>
          </button>
        </div>

        {/* 3 Tier Selector */}
        <div className="grid grid-cols-3 gap-1 mb-2">
          {TIER_ORDER.map((tId) => {
            const t = CHARM_MELDING_TIERS[tId];
            const locked = t.requiresHighRank && !hrUnlocked;
            const active = selectedTier === tId;
            return (
              <button
                key={tId}
                type="button"
                onClick={() => setSelectedTier(tId)}
                className={`p-1.5 rounded-xl border text-center transition active:scale-95 ${
                  active ? 'bg-white/12' : 'bg-black/35 border-white/8'
                } ${locked ? 'opacity-65' : ''}`}
                style={{ borderColor: active ? `${t.color}99` : undefined }}
              >
                <div className="text-[10.5px] font-black flex items-center justify-center gap-0.5" style={{ color: t.color }}>
                  {locked && <Lock className="w-2.5 h-2.5" />}
                  {t.name}
                </div>
                <div className="text-[8.5px] text-[#b4aca0] mt-0.5">{t.badge}</div>
              </button>
            );
          })}
        </div>

        {/* Selected Tier Detail + Cost + 1x / 5x Roll Buttons */}
        <div className="p-2 rounded-xl bg-black/45 border border-white/8">
          <p className="text-[10px] text-[#cfc7b8] leading-snug mb-1.5">{cfg.desc}</p>
          <div className="flex flex-wrap gap-1 text-[9.5px] tabular-nums mb-2">
            <span
              className={`px-1.5 py-0.5 rounded ${
                state.guildPoints >= cfg.pointCost
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'bg-rose-500/15 text-rose-300'
              }`}
            >
              {cfg.pointCost} 调查点
            </span>
            <span
              className={`px-1.5 py-0.5 rounded ${
                state.zenny >= cfg.zenny
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'bg-rose-500/15 text-rose-300'
              }`}
            >
              {cfg.zenny}z
            </span>
            {Object.entries(cfg.materials).map(([mid, qty]) => {
              const have = state.materials[mid] ?? 0;
              const lacking = have < qty;
              return (
                <button
                  key={mid}
                  type="button"
                  onClick={() => onInspectMaterial(mid, qty)}
                  className={`px-1.5 py-0.5 rounded border transition active:scale-95 ${
                    lacking
                      ? 'bg-rose-500/15 border-rose-400/45 text-rose-200 underline decoration-dotted'
                      : 'bg-emerald-500/15 border-transparent text-emerald-300'
                  }`}
                >
                  {MATERIALS[mid]?.name ?? mid} {have}/{qty}
                  {lacking ? ' ⌕' : ''}
                </button>
              );
            })}
          </div>

          {!tierUnlocked ? (
            <div className="py-2 rounded-xl bg-amber-950/40 border border-amber-400/35 text-center text-[10px] font-bold text-amber-200">
              🔒 需击败下位最终BOSS【白炽龙】解锁上位任务后开放
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={!canMeld(1)}
                onClick={() => onMeldCharms(selectedTier, 1)}
                className="py-2 rounded-xl bg-gradient-to-r from-[#b8822c] to-[#d6a34a] disabled:opacity-35 text-[#141008] text-[11px] font-black active:scale-95 transition"
              >
                🔮 炼金 ×1
              </button>
              <button
                type="button"
                disabled={!canMeld(5)}
                onClick={() => onMeldCharms(selectedTier, 5)}
                className="py-2 rounded-xl bg-gradient-to-r from-[#d6a34a] via-[#e2b969] to-[#c47dff] disabled:opacity-35 text-[#141008] text-[11px] font-black active:scale-95 transition"
              >
                ⚡ 5连炼金{room < 5 && room > 0 ? `(余${room})` : ''}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Melded Charms Pouch */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <span className="text-[11px] font-extrabold text-[#f4ead6]">
            我的神秘护石箱（S级神护石自动锁定防误分）
          </span>
          {unlockedCount > 0 && (
            <button
              type="button"
              onClick={onDismantleUnlocked}
              className="px-2 py-0.5 rounded-lg bg-rose-500/18 border border-rose-400/45 text-[9.5px] font-bold text-rose-200 active:scale-95"
            >
              ♻ 一键分解未锁({unlockedCount})
            </button>
          )}
        </div>

        {charms.length === 0 ? (
          <div className="guild-card rounded-2xl p-4 text-center text-[11px] text-[#8d867a]">
            尚未炼出神秘护石。点击上方「🔮 炼金 ×1 / ⚡ 5连炼金」刷出你的第一枚双技能神护石吧！
          </div>
        ) : (
          charms.map((charm) => {
            const equipped = state.equippedArmor.charm === charm.id;
            const grade = evaluateCharmGrade(charm);
            const refund = charmDismantleRefund(charm);
            const socketedList = state.armorDecorations?.[charm.id] ?? [];

            return (
              <div
                key={charm.id}
                className={`rounded-2xl p-2.5 border transition ${
                  equipped
                    ? 'bg-gradient-to-br from-[#261e12] via-[#1a1820] to-[#13141a] border-[#f2c97d]/70'
                    : grade.grade === 'S'
                      ? 'bg-gradient-to-br from-[#241b2c] via-[#171720] to-[#121318] border-amber-400/50'
                      : 'guild-card border-white/10'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 flex-wrap">
                      <span
                        className="px-1 py-[1px] rounded text-[9px] font-black border"
                        style={{
                          color: grade.color,
                          borderColor: `${grade.color}66`,
                          backgroundColor: `${grade.color}1c`,
                        }}
                      >
                        R{charm.rarity} · {grade.label}
                      </span>
                      <span className="text-xs font-extrabold text-[#f7edd8] truncate">
                        {charm.name}
                      </span>
                      <span className="text-[9.5px] text-sky-300 font-bold">
                        {charm.decoSlots.length > 0
                          ? charm.decoSlots.map((s) => SLOT_ICON[s]).join('')
                          : '无孔'}
                      </span>
                    </div>

                    {/* Skill Group Badges */}
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {(Object.entries(charm.skills) as Array<[SkillId, number]>).map(
                        ([sid, lv]) => (
                          <span
                            key={sid}
                            className="px-1.5 py-0.5 rounded bg-[#d6a34a]/16 border border-[#d6a34a]/35 text-[10px] font-bold text-[#f6de9d]"
                          >
                            {SKILLS[sid]?.name ?? sid} Lv.{lv}
                          </span>
                        )
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onAutoBuildAroundCharm(charm.id)}
                        title="以此护石为核心自动重配防具与宝珠（防溢出）"
                        className="px-2 py-1 rounded-xl bg-purple-500/22 border border-purple-400/50 text-[9.5px] font-extrabold text-purple-200 active:scale-95"
                      >
                        ✨配装
                      </button>
                      <button
                        type="button"
                        disabled={equipped}
                        onClick={() => onEquipCharm(charm.id)}
                        className={`px-2 py-1 rounded-xl text-[10px] font-extrabold flex items-center gap-0.5 active:scale-95 ${
                          equipped
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/45'
                            : 'bg-[#d6a34a] text-[#141008]'
                        }`}
                      >
                        {equipped ? (
                          <>
                            <Check className="w-3 h-3" />
                            佩戴中
                          </>
                        ) : (
                          '佩戴'
                        )}
                      </button>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onToggleLock(charm.id)}
                        title={charm.locked ? '取消锁定' : '锁定防止误分解'}
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold flex items-center gap-0.5 ${
                          charm.locked
                            ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                            : 'bg-white/8 text-[#a8a194]'
                        }`}
                      >
                        {charm.locked ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
                        {charm.locked ? '已锁' : '锁'}
                      </button>
                      {!equipped && !charm.locked && (
                        <button
                          type="button"
                          onClick={() => onDismantleCharm(charm.id)}
                          title={`分解回收 ${refund.guildPoints} 调查点`}
                          className="px-1.5 py-0.5 rounded bg-rose-500/15 text-[9px] text-rose-300 flex items-center gap-0.5"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                          分
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Decoration Sockets on Melded Charm */}
                {charm.decoSlots.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-white/6">
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className="text-[9.5px] text-sky-300 font-semibold flex items-center gap-0.5">
                        <Gem className="w-2.5 h-2.5" />
                        嵌石
                      </span>
                      {charm.decoSlots.map((slotSize, sIdx) => {
                        const sockId = socketedList[sIdx] ?? null;
                        const sockDeco = sockId ? DECORATIONS[sockId] : null;
                        const isOpen =
                          activeSocket?.charmId === charm.id && activeSocket.slotIndex === sIdx;
                        return (
                          <button
                            key={sIdx}
                            type="button"
                            onClick={() =>
                              setActiveSocket(isOpen ? null : { charmId: charm.id, slotIndex: sIdx })
                            }
                            className={`px-1.5 py-0.5 rounded-lg border text-[9.5px] font-bold transition active:scale-95 ${
                              isOpen
                                ? 'bg-sky-500/25 border-sky-300 text-sky-100'
                                : sockDeco
                                  ? 'bg-amber-500/18 border-amber-400/50 text-[#f8de9a]'
                                  : 'bg-black/40 border-white/15 text-[#9b9589]'
                            }`}
                          >
                            {SLOT_ICON[slotSize]}{' '}
                            {sockDeco
                              ? `${SKILLS[sockDeco.skillId].name}+${sockDeco.skillLevel} (${sockDeco.name.replace(/【\d】/, '')})`
                              : '空孔'}
                          </button>
                        );
                      })}
                    </div>

                    {activeSocket?.charmId === charm.id && (
                      <div className="mt-1.5 p-2 rounded-xl bg-black/60 border border-sky-400/35 text-[9.5px]">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sky-200 font-bold">
                            镶嵌到第 {activeSocket.slotIndex + 1} 孔（最大 {SLOT_ICON[charm.decoSlots[activeSocket.slotIndex]]} 级）：
                          </span>
                          {socketedList[activeSocket.slotIndex] && (
                            <button
                              type="button"
                              onClick={() => {
                                onSocketDecoration(charm.id, activeSocket.slotIndex, null);
                                setActiveSocket(null);
                              }}
                              className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-200 font-bold"
                            >
                              卸下
                            </button>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto wilds-scroll">
                          {DECORATION_LIST.filter(
                            (d) =>
                              d.slotSize <= charm.decoSlots[activeSocket.slotIndex] &&
                              availableDecorationCount(state, d.id) > 0
                          ).map((d) => (
                            <button
                              key={d.id}
                              type="button"
                              onClick={() => {
                                onSocketDecoration(charm.id, activeSocket.slotIndex, d.id);
                                setActiveSocket(null);
                              }}
                              className="px-1.5 py-1 rounded-lg bg-white/8 border border-[#d6a34a]/35 text-[#f6e5bc] font-semibold active:scale-95"
                            >
                              {d.name} · {SKILLS[d.skillId].name}+{d.skillLevel} (余{availableDecorationCount(state, d.id)})
                            </button>
                          ))}
                          {DECORATION_LIST.every(
                            (d) =>
                              d.slotSize > charm.decoSlots[activeSocket.slotIndex] ||
                              availableDecorationCount(state, d.id) === 0
                          ) && (
                            <span className="text-[#9b9589]">暂无可用空闲宝珠，可切至「💎 装饰品制珠」炼金。</span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}
