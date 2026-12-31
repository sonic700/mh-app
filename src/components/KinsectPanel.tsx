import { useState } from 'react';
import { Egg, Dna, Feather } from 'lucide-react';
import { CAPACITY, SPECIES, TRAITS } from '../data/kinsects';
import { hatch, manageBug } from '../engine/kinsects';
import type { CampProps } from './SettlementTab';
import { KinsectArt } from './sprites/KinsectArt';

export function KinsectPanel({ state, update }: CampProps) {
  const h = state.settlement;
  const [parents, pick] = useState<number[]>([]);
  const [release, ask] = useState<number>();
  const spawn = (pair?: [number, number]) => {
    const seed = Math.floor(Math.random() * 4294967296);
    update((s) => hatch(s, seed, pair));
    pick([]);
  };
  const full = h.colony.length >= CAPACITY;
  return (
    <div className="p-3 space-y-3">
      <div className="flex items-center justify-between">
        <b className="text-amber-100 text-sm">
          生态培育室 · {h.colony.length}/{CAPACITY}
        </b>
        <button
          className="flex gap-1 items-center rounded-lg py-2 px-3 bg-amber-200 text-stone-950 disabled:opacity-40"
          disabled={full || !h.eggs}
          onClick={() => spawn()}
        >
          <Egg size={15} />
          孵化 · {h.eggs} 枚
        </button>
      </div>
      <p className="text-stone-300">{full ? '虫舍已满，请先放归。' : '全武器共用 · 向导特性下次远征生效'}</p>
      {h.colony.length >= 2 && (
        <div className="flex items-center gap-2 py-2 border-y border-white/10">
          <div className="flex-1 text-[11px] leading-5 text-stone-300">
            {parents.map((id) => '#' + id).join(' × ') || '选择两只亲本'} · 第一只传虫种，第二只传特性，有 15%
            概率重掷特性。
          </div>
          <button
            className="flex items-center gap-1 p-2 rounded-lg bg-teal-300/15 text-teal-200 disabled:opacity-40"
            disabled={full || parents.length !== 2 || h.timber < 3}
            onClick={() => spawn([parents[0], parents[1]])}
          >
            <Dna size={16} />
            繁育 · 3 木材
          </button>
        </div>
      )}
      {!h.colony.length && (
        <div className="flex justify-around py-4">
          {[0, 1, 2, 3].map((i) => (
            <KinsectArt key={i} species={i} />
          ))}
        </div>
      )}
      {h.colony.map((k) => (
        <div key={k.id} className="flex gap-2 items-center border-b border-white/10 pb-2">
          <KinsectArt species={k.species} rare={k.rare} />
          <div className="flex-1">
            <b className={k.rare ? 'text-amber-200' : 'text-stone-100'}>
              #{k.id} {k.rare ? '异色 ' : ''}
              {SPECIES[k.species]} · 第 {k.generation} 代
            </b>
            <p className="text-teal-200 text-[11px] mt-1">{TRAITS[k.trait]}</p>
            <div className="flex gap-3 mt-1 items-center text-[11px]">
              <button
                className="py-2 flex gap-1 items-center text-amber-200"
                disabled={h.guide === k.id}
                onClick={() => update((s) => manageBug(s, k.id))}
              >
                <Feather size={13} />
                {h.guide === k.id ? '向导' : '设为向导'}
              </button>
              <button
                className="py-2 aria-pressed:text-teal-200"
                aria-pressed={parents.includes(k.id)}
                onClick={() =>
                  pick(parents.includes(k.id) ? parents.filter((v) => v !== k.id) : [...parents.slice(-1), k.id])
                }
              >
                {parents.includes(k.id) ? '亲本 ' + (parents.indexOf(k.id) + 1) : '选作亲本'}
              </button>
              <button
                className="ml-auto py-2 text-stone-400"
                onClick={() => {
                  if (release === k.id) {
                    update((s) => manageBug(s, k.id, true));
                    pick([]);
                    ask(undefined);
                  } else ask(k.id);
                }}
              >
                {release === k.id ? '确认放归' : '放归'}
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
