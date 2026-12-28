import { CheckCircle2, HeartHandshake, Lock, Shield, Sparkles, Swords } from 'lucide-react';
import { NPC_ORDER, SUPPORT_NPCS } from '../data/npcs';
import { NPC_PORTRAIT_IMAGES } from '../data/visuals';
import { npcExpNeeded } from '../engine/stats';
import type { GameState, NpcId } from '../types/game';
import { NpcPortrait, PalicoIcon } from './sprites/ArtSprites';

interface NpcsTabProps {
  state: GameState;
  onSelectNpc: (npcId: NpcId) => void;
}

export function NpcsTab({ state, onSelectNpc }: NpcsTabProps) {
  return (
    <div className="flex flex-col gap-3 p-3 pb-4">
      <section className="guild-card rounded-2xl p-3">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#f5d896]">
          <HeartHandshake className="w-4 h-4" />
          封禁之地调查队 · 固定态支援猎人
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-[#a8a194]">
          还原《怪物猎人：荒野》支援猎人：每位 NPC 保持官方固定外观与制式武器（不随玩家换装改变），可针对不同流派与历战难度灵活带队（如高难历战带阿莱萨抗伤、大锤带奥莉维亚双晕控场）。
        </p>
      </section>

      {/* Palico Companion Card */}
      <section className="rounded-2xl p-3 bg-gradient-to-r from-[#242018] to-[#17191f] border border-amber-400/30 flex items-center gap-3">
        <PalicoIcon className="w-12 h-12" />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-extrabold text-[#f7e7c2]">
              随从艾露猫 · {state.palicoName}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-[9px] font-bold text-emerald-300">
              常驻同行
            </span>
          </div>
          <div className="mt-0.5 text-[10px] text-[#b4aca0]">
            战斗中自动投放【回复蜜虫】回血，或发动【掠夺刀】偷取额外怪物素材！
          </div>
        </div>
      </section>

      {/* 5 Support Hunter NPC Cards with AAA Fixed-State Portraits */}
      <section className="flex flex-col gap-2.5">
        {NPC_ORDER.map((id) => {
          const npc = SUPPORT_NPCS[id];
          const portraitMeta = NPC_PORTRAIT_IMAGES[id];
          const unlocked = state.hr >= npc.unlockHr;
          const active = state.activeNpcId === id;
          const lv = state.npcLevels[id] ?? 1;
          const exp = state.npcExp[id] ?? 0;
          const need = npcExpNeeded(lv);
          const pct = Math.min(100, Math.round((exp / need) * 100));

          return (
            <div
              key={id}
              className={`rounded-2xl p-3 transition ${
                active ? 'guild-card-active' : 'guild-card'
              } ${!unlocked ? 'opacity-65' : ''}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <NpcPortrait npcId={id} animClass="" className="w-16 h-16 rounded-2xl" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-sm font-extrabold text-[#f8eed9]">{npc.name}</span>
                      <span className="px-1.5 py-0.5 rounded bg-sky-500/18 border border-sky-400/35 text-[9px] font-bold text-sky-200">
                        荒野固定态
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-white/8 text-[10px] font-semibold text-[#f2d699] tabular-nums">
                        默契 Lv.{lv}
                      </span>
                    </div>
                    <div className="text-[10px] text-[#b8b0a1] mt-0.5">
                      {npc.title} · {npc.roleTag}
                    </div>
                    <div className="text-[9px] text-[#8f9fb5] mt-0.5 truncate">
                      {portraitMeta.fixedGearLabel}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!unlocked || active}
                  onClick={() => onSelectNpc(id)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold shrink-0 flex items-center gap-1 transition active:scale-95 ${
                    active
                      ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200'
                      : !unlocked
                        ? 'bg-white/5 text-[#757067]'
                        : 'bg-gradient-to-r from-[#b8822c] to-[#d6a34a] text-[#141008]'
                  }`}
                >
                  {active ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      随行中
                    </>
                  ) : !unlocked ? (
                    <>
                      <Lock className="w-3 h-3" />
                      HR {npc.unlockHr}
                    </>
                  ) : (
                    '同行出击'
                  )}
                </button>
              </div>

              <div className="mt-2.5 flex items-center gap-2">
                <div className="flex-1 h-1.5 rounded-full bg-black/50 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${pct}%`, backgroundColor: npc.accentColor }}
                  />
                </div>
                <span className="text-[9px] text-[#9b9589] tabular-nums">
                  {exp}/{need} EXP
                </span>
              </div>

              <div className="mt-2 grid grid-cols-1 gap-1.5 text-[11px]">
                <div className="p-2 rounded-xl bg-black/35 border border-white/5">
                  <div className="flex items-center justify-between text-[#f3dca8] font-bold text-[10px]">
                    <span className="flex items-center gap-1">
                      <Swords className="w-3 h-3" />
                      主动协同：{npc.skillName}
                    </span>
                    <span className="text-[#9b9589] tabular-nums">
                      CD {(npc.skillCooldownMs / 1000).toFixed(1)}s
                    </span>
                  </div>
                  <div className="mt-0.5 text-[10px] text-[#c3bbb0] leading-snug">
                    {npc.skillDesc}
                  </div>
                </div>

                <div className="p-2 rounded-xl bg-black/30 border border-white/5">
                  <div className="flex items-center gap-1 text-sky-300 font-bold text-[10px]">
                    <Shield className="w-3 h-3" />
                    同行光环：{npc.passiveName}
                  </div>
                  <div className="mt-0.5 text-[10px] text-[#b4aca0] leading-snug">
                    {npc.passiveDesc}
                  </div>
                </div>
              </div>

              <div className="mt-1.5 text-[10px] italic text-[#8f887b] flex items-center gap-1">
                <Sparkles className="w-3 h-3 shrink-0 text-[#d6a34a]/70" />
                {npc.battleQuotes[0]}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
