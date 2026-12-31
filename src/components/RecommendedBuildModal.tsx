import { monsterMove } from '../data/monsterMechanics';
import { useMemo, useState } from 'react';
import { X, Check } from 'lucide-react';
import { MONSTERS } from '../data/monsters';
import { MATERIALS } from '../data/materials';
import { resolveWeapon } from '../engine/artian';
import { resolveArmor } from '../engine/charms';
import { diagnoseMonsterMatchup } from '../engine/matchupDiagnosis';
import { gearBill, type GearSource, type WeaponScope } from '../engine/gearAvailability';
import { buildRecommendedLoadout, scoreLoadout, type SmartLoadoutMode, type BuildOptions } from '../engine/loadouts';
import type { GameState, ArmorSlot } from '../types/game';
import type { GearPlan } from '../engine/actions';
import { computeHunterStats } from '../engine/stats';

export function ScopeControls({ scope, source, setScope, setSource }: {
  scope: WeaponScope; source: GearSource; setScope: (value: WeaponScope) => void; setSource: (value: GearSource) => void;
}) {
  return <div className="grid grid-cols-2 gap-2 text-xs my-2">
    <select aria-label="武器范围" className="bg-[#252830] rounded-lg p-2" value={scope} onChange={e => setScope(e.target.value as WeaponScope)}>
      <option value="exact">锁定当前武器</option><option value="type">锁定武器类别</option><option value="all">全部武器</option>
    </select>
    <select aria-label="装备来源" className="bg-[#252830] rounded-lg p-2" value={source} onChange={e => setSource(e.target.value as GearSource)}>
      <option value="owned">仅已拥有</option><option value="craft">已拥有＋可制作</option><option value="ideal">理想配装 · 只预览</option>
    </select>
  </div>;
}

export function GearCost({ state, plan }: { state: GameState; plan: GearPlan }) {
  const { ids, cost } = gearBill(state, plan.weaponId, plan.equippedArmor);
  if (!ids.length) return null;
  return <div className="text-[11px] leading-5 text-amber-200">
    锻造 {ids.map(id => resolveArmor(state, id)?.name ?? resolveWeapon(state, id).name).join('、')} · {cost.zenny}z
    {state.zenny < cost.zenny && '（差 ' + (cost.zenny - state.zenny) + 'z）'}
    <div>{Object.entries(cost.materials).map(([id,n]) => <span className="mr-2" key={id}>{MATERIALS[id]?.name ?? id} ×{n}
      {(state.materials[id] ?? 0) < n && <b className="text-red-300"> 缺{n - (state.materials[id] ?? 0)}</b>}</span>)}</div>
  </div>;
}

const modes = { stable: '稳定讨伐', target_dps: '极限输出', survival: '生存挂机', break: '部位破坏', gather: '采集' };
export function RecommendedBuildModal({ state, initialMode, options, apply, close }: {
  state: GameState; initialMode: SmartLoadoutMode; options?: BuildOptions; apply: (plan: GearPlan) => void; close: () => void;
}) {
  const [mode, setMode] = useState(initialMode);
  const [scope, setScope] = useState<WeaponScope>(options?.keepWeapon ? 'exact' : 'type');
  const [source, setSource] = useState<GearSource>('owned');
  const plan = useMemo(() => buildRecommendedLoadout(state, mode, { scope, source, lockCharmId: options?.lockCharmId }),
    [state, mode, scope, source, options]);
  const next = { ...state, ...plan, equippedWeaponId: plan.weaponId };
  const target = MONSTERS[state.combat?.monsterId ?? state.targetMonsterId];
  const compare = (s: GameState) => {
    const stats = computeHunterStats(s);
    const d = diagnoseMonsterMatchup(s, target.id, state.combat?.difficulty ?? state.difficulty);
    return [d.winChancePct + '%', d.estKillSec + 's', stats.defense, stats.elementRes[target.element],
      Math.round(stats.partBreakMult * 100) + '%', d.effectiveDps, stats.gatherBonusPct + '%'];
  };
  const before = compare(state), after = compare(next);
  const gain = scoreLoadout(next, mode, target) > scoreLoadout(state, mode, target);
  const crafting = gearBill(state, plan.weaponId, plan.equippedArmor).ids.length > 0;
  return <div className="fixed inset-0 z-[60] bg-black/80 flex items-center justify-center p-3">
    <section role="dialog" aria-label="针对配装" className="w-full max-w-sm max-h-[90dvh] overflow-y-auto bg-[#17191f] border border-white/15 rounded-2xl p-4 text-xs text-stone-200">
      <header className="flex items-center justify-between text-base font-bold text-amber-200">{target.name} · 针对配装<button aria-label="关闭" onClick={close}><X size={20}/></button></header>
      <ScopeControls {...{ scope, setScope, source, setSource }} />
      <div className="flex flex-wrap gap-1">{(Object.keys(modes) as SmartLoadoutMode[]).map(id => <button key={id} className={mode === id ? 'py-2 px-1 text-amber-200 border-b border-amber-200' : 'py-2 px-1 text-stone-400'} onClick={() => setMode(id)}>{modes[id]}</button>)}</div>
      <div className="grid grid-cols-3 gap-1.5 py-3 tabular-nums border-b border-white/10"><b>指标</b><b>当前</b><b>推荐</b>
        {['预计胜率','预计用时','防御','目标属性耐性','破位倍率','预计秒伤','采集加成'].map((k,i) => <div key={k} className="contents"><span>{k}</span><span>{before[i]}</span><b className={after[i] === before[i] ? '' : 'text-amber-200'}>{after[i]}</b></div>)}
      </div>
      <p className="my-2 font-bold">{resolveWeapon(state, plan.weaponId).name} · 嵌珠 {plan.socketedCount} 颗</p>
      {(Object.keys(plan.equippedArmor) as ArmorSlot[]).map(slot => <div className="flex justify-between leading-5" key={slot}>
        {resolveArmor(state,plan.equippedArmor[slot])?.name ?? '空位'}<span className="text-stone-400">{plan.equippedArmor[slot] === state.equippedArmor[slot] ? '保留' : '更换'}</span></div>)}
      <p className="text-amber-200 my-2">{monsterMove(target.id).name} · {monsterMove(target.id).hint}</p>
      <GearCost state={state} plan={plan}/>
      <button disabled={source === 'ideal' || !gain} className="mt-3 flex items-center justify-center gap-2 w-full py-3 bg-amber-200 text-black rounded-xl font-bold disabled:opacity-50" onClick={() => { apply(plan); close(); }}>
        <Check size={15}/>{source === 'ideal' ? '理想配装 · 仅供参考' : !gain ? '当前配装已合适' : crafting ? '确认制作并穿戴' : '确认穿戴'}</button>
    </section></div>;
}
