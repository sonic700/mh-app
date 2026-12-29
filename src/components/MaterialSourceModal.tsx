import { Crosshair, Lock, Pickaxe, Sparkles, X } from 'lucide-react';
import { MATERIALS } from '../data/materials';
import { resolveMaterialSources, type MaterialSourceOption } from '../engine/materialSources';
import type { GameState, HuntDifficulty, ZoneId } from '../types/game';

interface MaterialSourceModalProps {
  state: GameState;
  materialId: string;
  neededQty?: number;
  onDispatchGather: (zoneId: ZoneId, difficulty: HuntDifficulty) => void;
  onDispatchHunt: (monsterId: string, difficulty: HuntDifficulty) => void;
  onOpenNightParade: () => void;
  onClose: () => void;
}

export function MaterialSourceModal({
  state,
  materialId,
  neededQty,
  onDispatchGather,
  onDispatchHunt,
  onOpenNightParade,
  onClose,
}: MaterialSourceModalProps) {
  const mat = MATERIALS[materialId];
  const have = state.materials[materialId] ?? 0;
  const sources = resolveMaterialSources(state, materialId);

  const handleSelect = (opt: MaterialSourceOption) => {
    if (!opt.unlocked) return;
    if (opt.kind === 'gather') {
      onDispatchGather(opt.zoneId, opt.difficulty);
    } else if (opt.kind === 'hunt') {
      onDispatchHunt(opt.monsterId, opt.difficulty);
    } else {
      onOpenNightParade();
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[380px] rounded-2xl p-3.5 bg-gradient-to-b from-[#1e1b16] via-[#15171d] to-[#111218] border border-[#f2c97d]/55 shadow-[0_0_28px_rgba(214,163,74,0.28)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-white/10">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-sm font-black text-[#fff3d6]">
                {mat?.highRankOnly ? '[上] ' : ''}
                {mat?.name ?? materialId}
              </span>
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums ${
                  neededQty !== undefined && have < neededQty
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-400/40'
                    : 'bg-emerald-500/18 text-emerald-300 border border-emerald-400/35'
                }`}
              >
                {neededQty !== undefined ? `持有 ${have} / 需 ${neededQty}` : `当前持有 ${have}`}
              </span>
            </div>
            {mat?.description && (
              <p className="mt-1 text-[10px] text-[#a8a194] leading-snug">{mat.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭素材获取弹窗"
            className="p-1 rounded-lg bg-white/8 text-[#cfc7b8] shrink-0 active:scale-95"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Prompt */}
        <div className="mt-2.5 mb-2 text-[11px] font-bold text-[#f2c97d]">
          要去哪里获取【{mat?.name ?? materialId}】？点击立即出发：
        </div>

        {/* Actionable Source Cards */}
        <div className="flex flex-col gap-1.5 max-h-[52vh] overflow-y-auto wilds-scroll">
          {sources.length === 0 ? (
            <div className="py-4 text-center text-[11px] text-[#9b9589]">
              暂无直接挂机采集/讨伐来源，可通过随机事件、生态调查或活动获取。
            </div>
          ) : (
            sources.map((opt) => {
              const isGather = opt.kind === 'gather';
              const isNight = opt.kind === 'night_parade';
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={!opt.unlocked}
                  onClick={() => handleSelect(opt)}
                  className={`w-full p-2.5 rounded-xl border text-left transition flex items-center justify-between gap-2 ${
                    !opt.unlocked
                      ? 'bg-black/30 border-white/6 opacity-55 cursor-not-allowed'
                      : isNight
                        ? 'bg-gradient-to-r from-purple-950/55 to-amber-950/45 border-purple-400/50 active:scale-[0.98]'
                        : isGather
                          ? 'bg-emerald-950/35 border-emerald-400/40 active:scale-[0.98]'
                          : 'bg-amber-950/35 border-amber-400/40 active:scale-[0.98]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#fff4db]">
                      {isGather ? (
                        <Pickaxe className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                      ) : isNight ? (
                        <Sparkles className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                      ) : (
                        <Crosshair className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      )}
                      <span className="truncate">{opt.title}</span>
                    </div>
                    <div className="mt-0.5 text-[10px] text-[#c7bfb0] leading-snug">
                      {opt.subtitle}
                    </div>
                  </div>
                  <div className="shrink-0">
                    {!opt.unlocked ? (
                      <span className="px-1.5 py-1 rounded-lg bg-white/8 text-[9px] font-bold text-[#9b9589] flex items-center gap-0.5">
                        <Lock className="w-2.5 h-2.5" />
                        {'lockReason' in opt && opt.lockReason ? opt.lockReason : '未解锁'}
                      </span>
                    ) : (
                      <span
                        className={`px-2 py-1 rounded-lg text-[10px] font-black ${
                          isNight
                            ? 'bg-purple-400 text-[#190826]'
                            : isGather
                              ? 'bg-emerald-400 text-[#071f12]'
                              : 'bg-[#f2c97d] text-[#171005]'
                        }`}
                      >
                        立即出发 ›
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
