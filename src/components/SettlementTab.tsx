import { useState } from 'react';
import { TentTree, Egg, Users, House, Trees, ChevronsUp } from 'lucide-react';
import type { GameState, NpcId } from '../types/game';
import { SPECIES } from '../data/kinsects';
import { upgrade, upgradeCost } from '../engine/settlement';
import { NpcsTab } from './NpcsTab';
import { ExpeditionPanel } from './ExpeditionPanel';
import { CompanionPanel } from './CompanionPanel';
import { KinsectPanel } from './KinsectPanel';
import { KinsectArt } from './sprites/KinsectArt';

export interface CampProps {
  state: GameState;
  update: (action: (s: GameState) => GameState) => void;
}

export function SettlementTab({
  onSelectNpc,
  openCompanions,
  ...props
}: CampProps & { openCompanions: boolean; onSelectNpc: (id: NpcId) => void }) {
  const [tab, setTab] = useState(openCompanions ? 2 : 0);
  const { state, update } = props,
    h = state.settlement;
  return (
    <div className="text-xs text-stone-200 pb-4">
      <div className="flex items-center gap-3 px-4 pt-4 pb-3">
        <h2 className="text-[15px] font-bold text-[#efc575] mr-auto">调查据点 · Lv.{h.level}</h2>
        <span className="flex items-center gap-1">
          <Trees size={15} />
          木材 {h.timber}
        </span>
        <span className="flex items-center gap-1">
          <Egg size={14} />
          虫卵 {h.eggs}
        </span>
      </div>
      <nav className="grid grid-cols-4 border-y border-white/10 bg-black/20">
        {[TentTree, Egg, Users, House].map((Icon, i) => (
          <button
            key={i}
            aria-pressed={tab === i}
            className="flex items-center gap-1 justify-center py-3 text-stone-400 border-b-2 border-transparent aria-pressed:border-[#efc575] aria-pressed:text-[#efc575]"
            onClick={() => setTab(i)}
          >
            <Icon size={15} />
            {['远征', '生态', '同行', '小屋'][i]}
          </button>
        ))}
      </nav>
      {tab === 0 && <ExpeditionPanel {...props} />}
      {tab === 1 && <KinsectPanel {...props} />}
      {tab === 2 && (
        <>
          <CompanionPanel {...props} />
          <NpcsTab state={state} onSelectNpc={onSelectNpc} />
        </>
      )}
      {tab === 3 && (
        <div className="p-4 space-y-4">
          <div className="flex items-center gap-2">
            <div className="flex-1">
              <b className="text-sm text-amber-100">远征补给库</b>
              <p className="mt-1 text-stone-400">每次配发 {2 + h.level} 瓶药 · 每级 +1</p>
            </div>
            <button
              className="p-3 rounded-lg bg-amber-300/15 text-amber-200 flex items-center gap-1 disabled:opacity-50"
              disabled={h.level >= 5 || h.timber < upgradeCost(h)}
              onClick={() => update(upgrade)}
            >
              <ChevronsUp size={16} />
              {h.level >= 5 ? '已满级' : `升级 · ${upgradeCost(h)} 木材`}
            </button>
          </div>
          <div className="py-3 border-y border-white/10 grid grid-cols-2 gap-3 text-stone-300">
            <span>霸主讨伐 · {h.victories}</span>
            <span>精英归来 · {h.trials}</span>
            <span>虫巢探索 · {h.secrets}</span>
            <span>战技传授 · {h.taught.length} / 5</span>
          </div>
          <h3 className="text-amber-100 font-bold">
            生态标本 · {h.catalog.length} / {SPECIES.length}
          </h3>
          <div className="grid grid-cols-3 gap-4">
            {SPECIES.map((name, i) => (
              <div
                key={name}
                className={
                  'flex flex-col items-center gap-2 ' + (h.catalog.includes(i) ? '' : 'opacity-40 grayscale')
                }
              >
                <KinsectArt species={i} />
                {h.catalog.includes(i) ? name : '未发现'}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
