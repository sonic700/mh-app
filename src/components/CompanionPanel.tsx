import { Gift, ScrollText } from 'lucide-react';
import { SUPPORT_NPCS } from '../data/npcs';
import { LESSONS } from '../data/companionStories';
import { lesson } from '../engine/companions';
import type { CampProps } from './SettlementTab';
import { NpcPortrait } from './sprites/ArtSprites';

export function CompanionPanel({ state, update }: CampProps) {
  const id = state.activeNpcId,
    h = state.settlement,
    done = h.taught.includes(id);
  return (
    <section className="flex gap-3 border-b border-white/10 p-3">
      <NpcPortrait npcId={id} className="w-16 h-20" />
      <div className="flex-1 space-y-2">
        <b className="text-amber-200">
          {SUPPORT_NPCS[id].name} · {LESSONS[id][0]} · 默契 Lv.{state.npcLevels[id]}
        </b>
        <p className="text-stone-300">
          {done ? `「${LESSONS[id][1]}」` : '默契 Lv.2 可请教。首次传授解锁全武器第三种虫防，每位导师赠一枚卵。'}
        </p>
        <div className="flex gap-2">
          <button
            className="flex gap-1 items-center p-2 bg-white/10 rounded-md disabled:opacity-40"
            disabled={h.timber < 2}
            onClick={() => update((s) => lesson(s, true))}
          >
            <Gift size={14} />
            赠礼 · 2 木材
          </button>
          <button
            className="flex gap-1 items-center p-2 bg-amber-300/15 text-amber-200 rounded-md disabled:opacity-40"
            disabled={done || state.npcLevels[id] < 2}
            onClick={() => update((s) => lesson(s))}
          >
            <ScrollText size={14} />
            {done ? '已传授' : '请教战技'}
          </button>
        </div>
      </div>
    </section>
  );
}
