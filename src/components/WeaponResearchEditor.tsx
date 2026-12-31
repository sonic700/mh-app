import { useState } from 'react';
import { LockKeyhole, BookOpen } from 'lucide-react';
import { ARTS, SLOTS, CONDITIONS, COSTS, STYLES, SILK_LINK, defaultScrolls } from '../data/weaponResearch';
import { learned, REQUIREMENTS, SKILL_HINTS } from '../engine/weaponResearch';
import type { Book, GameState, ScrollPlan, WeaponType } from '../types/game';

export function WeaponResearchEditor({
  state,
  type,
  plan = defaultScrolls(),
  change,
}: {
  state: GameState;
  type: WeaponType;
  plan?: ScrollPlan;
  change: (p: ScrollPlan) => void;
}) {
  const [tab, setTab] = useState<Book | 'auto'>('red');
  const keys = learned(state, type);
  const select = 'rounded-md bg-[#26292e] border border-white/15 p-2 text-stone-100';
  return (
    <div className="space-y-2 pb-2 text-xs">
      <div className="flex gap-1 sticky top-0 z-10 bg-[#191a1f]">
        {(['red', 'blue', 'auto'] as const).map((key, i) => (
          <button
            key={key}
            type="button"
            aria-pressed={tab === key}
            className="flex flex-1 items-center justify-center gap-1 rounded-md aria-pressed:bg-white/10"
            style={{ color: ['#ff998b', '#8ddaff', '#f1d092'][i] }}
            onClick={() => setTab(key)}
          >
            <BookOpen size={13} />
            {['朱之书', '苍之书', '自动切换'][i]}
          </button>
        ))}
      </div>
      {tab === 'auto' ? (
        <>
          <label className="flex items-center justify-between">
            开场 / 常态
            <select
              value={plan.opening}
              className={select}
              onChange={(e) => change({ ...plan, opening: e.target.value as Book })}
            >
              <option value="red">朱之书</option>
              <option value="blue">苍之书</option>
            </select>
          </label>
          <div className="text-stone-400 text-[11px]">从上至下优先匹配，条件结束自动回常态</div>
          {CONDITIONS.map(([key, label]) => (
            <label key={key} className="flex items-center justify-between">
              {label}
              <select
                className={select}
                value={plan.when[key]}
                onChange={(e) => change({ ...plan, when: { ...plan.when, [key]: e.target.value } })}
              >
                <option value="skip">忽略</option>
                <option value="red">朱之书</option>
                <option value="blue">苍之书</option>
              </select>
            </label>
          ))}
          <label className="flex items-center justify-between">
            翔虫策略
            <select
              value={plan.style}
              className={select}
              onChange={(e) => change({ ...plan, style: e.target.value as ScrollPlan['style'] })}
            >
              {Object.entries(STYLES).map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <p className="text-teal-200">{COSTS[plan.style]} · 每 10.5 秒回复一只</p>
        </>
      ) : (
        SLOTS.map((slot, i) => (
          <div key={slot} className="border-b border-white/10 pb-2">
            <div className="grid grid-cols-[30px_1fr_1fr_1fr] items-center gap-1">
              <b className="text-stone-400">{slot}</b>
              {ARTS[type][i].map((name, j) => (
                <button
                  type="button"
                  key={name}
                  disabled={j === 2 && !keys[i]}
                  aria-pressed={plan[tab][i] === j}
                  className={
                    'rounded-md text-[11px] ' +
                    (tab === 'red' ? 'aria-pressed:bg-red-400/20' : 'aria-pressed:bg-sky-400/20')
                  }
                  onClick={() => change({ ...plan, [tab]: plan[tab].map((old, k) => (k === i ? j : old)) })}
                >
                  {j === 2 && !keys[i] && <LockKeyhole className="inline" size={10} />}
                  {name}
                </button>
              ))}
            </div>
            <p className="ml-9 text-[11px] text-stone-300">{SKILL_HINTS[i][plan[tab][i]]}</p>
            {i === 4 && <p className="ml-9 text-[11px] text-teal-200">{SILK_LINK[type]}</p>}
            {!keys[i] && (
              <p className="ml-9 text-[10px] text-stone-400">
                解锁 {ARTS[type][i][2]}：{REQUIREMENTS[i]}
              </p>
            )}
          </div>
        ))
      )}
    </div>
  );
}
