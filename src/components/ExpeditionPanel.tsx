import { useState } from 'react';
import {
  ArrowRight,
  Backpack,
  Compass,
  FlaskConical,
  Gem,
  LogOut,
  Mountain,
  Tent,
  Trees,
  Egg,
  Store,
  Landmark,
} from 'lucide-react';
import { STOPS, routes } from '../data/expeditions';
import { RELICS } from '../data/weaponRelics';
import { SPECIES, TRAITS } from '../data/kinsects';
import { SUPPORT_NPCS } from '../data/npcs';
import { startRun, takeRelic, travel, withdraw } from '../engine/expeditions';
import { resolveWeapon } from '../engine/artian';
import { DIFFICULTY_META } from '../engine/stats';
import { MonsterIcon } from './sprites/ArtSprites';
import type { CampProps } from './SettlementTab';

export function ExpeditionPanel({ state, update }: CampProps) {
  const [leaving, confirm] = useState(false);
  const h = state.settlement,
    r = h.run,
    guide = r ? r.scout : h.colony.find((k) => k.id === h.guide);
  const team = (
    <div className="text-[11px] text-stone-300 space-y-1">
      <p>
        {DIFFICULTY_META[r?.difficulty ?? state.difficulty].shortLabel} ·{' '}
        {resolveWeapon(state, state.equippedWeaponId).name} · {SUPPORT_NPCS[state.activeNpcId].name}
      </p>
      <p className="text-teal-200">
        {guide ? `${SPECIES[guide.species]} · ${TRAITS[guide.trait]}` : '未带向导虫'}
      </p>
    </div>
  );
  const primary =
    'flex justify-center items-center gap-2 py-3 px-4 bg-[#efc575] rounded-lg text-[#191610] font-bold';
  if (!r)
    return (
      <div className="space-y-4 p-4">
        {h.result.length > 0 && (
          <div className="border-l-2 border-teal-400 pl-3 space-y-1 text-stone-400">
            {h.result.map((line, i) => (
              <p key={i} className={i ? '' : 'text-teal-200 font-bold'}>
                {line}
              </p>
            ))}
          </div>
        )}
        <div className="flex items-center gap-3">
          <Compass className="text-[#efc575]" size={35} />
          <div>
            <h2 className="font-bold text-base text-amber-100">禁域远征</h2>
            <p className="text-stone-400">
              随机路线 8 至 15 站 · 最深 {h.best} 站 · 凯旋 {h.victories} 次
            </p>
          </div>
        </div>
        {team}
        <div className="grid grid-cols-4 gap-2 border-y border-white/10 py-4 text-center">
          {(
            [
              ['营地', Tent],
              ['行商', Store],
              ['虫巢', Egg],
              ['遗迹', Landmark],
            ] as const
          ).map(([label, Icon]) => (
            <div key={label}>
              <Icon className="mx-auto mb-1 text-amber-200" size={22} />
              {label}
            </div>
          ))}
        </div>
        <p className="text-stone-300 leading-6">
          自动狩猎 · 独立补给 {2 + h.level + Number(guide?.trait === 2)} 瓶<br />
          体力跨站保留，力尽或超时损失一半行囊。途中可撤离，日常狩猎照常进行。
        </p>
        <button
          className={primary + ' w-full'}
          onClick={() => {
            const seed = Math.floor(Math.random() * 4294967296);
            update((s) => startRun(s, seed));
          }}
        >
          启程 <ArrowRight size={16} />
        </button>
      </div>
    );
  const next = r.depth + 1 < r.length ? routes(r, r.depth + 1) : [];
  return (
    <div className="p-3 space-y-3">
      <div className="flex items-center justify-between">
        <b className="text-sm text-amber-100">
          禁域 · {r.depth} / {r.length} 站
        </b>
        <span className="flex items-center gap-1 text-teal-200">
          <FlaskConical size={14} />
          {r.potions} 瓶 · 体力 {Math.ceil(r.hp * 100)}%
        </span>
      </div>
      <div className="flex gap-1">
        {Array.from({ length: r.length }, (_, i) => (
          <span
            key={i}
            className={
              'h-1.5 flex-1 rounded ' +
              (i < r.depth ? 'bg-teal-400' : i === r.depth ? 'bg-amber-200' : 'bg-white/15')
            }
          />
        ))}
      </div>
      {team}
      <p className="flex gap-2 items-center text-stone-300">
        <Backpack size={15} />
        行囊 · 木材 {r.timber} · 卵 {r.eggs}
      </p>
      {r.journal[0] && <p className="text-teal-200 border-y border-white/10 py-2">{r.journal[0]}</p>}
      {r.offers.length ? (
        <>
          <h3 className="text-amber-200 font-bold">选择一件遗物 · 本次远征有效</h3>
          {r.offers.map((id) => (
            <button
              key={id}
              className="flex gap-3 w-full text-left items-center guild-card rounded-xl p-3"
              onClick={() => update((s) => takeRelic(s, id))}
            >
              <Gem size={20} className="text-amber-200" />
              <div>
                <b>{RELICS[id][0]}</b>
                <p className="text-stone-400 mt-1">{RELICS[id][1]}</p>
              </div>
            </button>
          ))}
        </>
      ) : (
        <>
          <div className="flex gap-2">
            {routes(r).map(({ monster, kind }, index) => {
              const Icon = {
                camp: Tent,
                grove: Trees,
                nest: Egg,
                merchant: Store,
                ruin: Landmark,
                hunt: Mountain,
                elite: Mountain,
                boss: Mountain,
              }[kind];
              const disabled =
                (kind === 'merchant' && r.timber < 2) || (kind === 'ruin' && r.hp <= 0.15 && r.scout?.trait !== 3);
              return (
                <button
                  key={kind}
                  className="flex flex-col justify-center items-center gap-2 py-3 px-1 flex-1 guild-card rounded-xl disabled:opacity-45"
                  disabled={disabled}
                  onClick={() => update((s) => travel(s, index, r.depth))}
                >
                  {monster ? (
                    <MonsterIcon monsterId={monster.id} className="w-14 h-14" />
                  ) : (
                    <Icon size={36} className="text-teal-200 my-2.5" />
                  )}
                  <b className={kind === 'elite' || kind === 'boss' ? 'text-red-300' : 'text-amber-100'}>
                    {monster?.name ?? STOPS[kind][0]}
                  </b>
                  <span className="text-[10px] text-stone-300">
                    {kind === 'ruin' && r.scout?.trait === 3
                      ? '免伤取得遗物'
                      : kind === 'grove' && r.scout?.trait === 0
                        ? '木材 +4'
                        : kind === 'nest' && r.scout?.trait === 1
                          ? '卵 +3 · 发现秘技'
                          : STOPS[kind][1]}
                  </span>
                </button>
              );
            })}
          </div>
          {next.length > 0 && (
            <p className="text-center text-stone-400 text-[11px]">
              下一站 · {next.map((n) => STOPS[n.kind][0]).join(' / ')}
            </p>
          )}
        </>
      )}
      {r.relics.length > 0 && (
        <details className="text-[11px] text-stone-300">
          <summary className="py-1">已携带 · {r.relics.map((i) => RELICS[i][0]).join('、')}</summary>
          {r.relics.map((i) => (
            <p key={i}>{RELICS[i].join(' · ')}</p>
          ))}
        </details>
      )}
      {leaving ? (
        <div className="flex justify-between items-center">
          <button className="p-3" onClick={() => confirm(false)}>
            继续远征
          </button>
          <button
            className={primary}
            onClick={() => {
              confirm(false);
              update(withdraw);
            }}
          >
            确认带回行囊
          </button>
        </div>
      ) : (
        <button className="flex items-center gap-1 py-3 text-stone-300" onClick={() => confirm(true)}>
          <LogOut size={14} />
          提前撤离
        </button>
      )}
    </div>
  );
}
