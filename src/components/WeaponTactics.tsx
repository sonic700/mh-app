import { BLADES, HELM, MOVES, TIMINGS } from '../data/weaponActions';
import type { BurstTiming, WeaponPlan, WeaponType } from '../types/game';

interface Props {
  type: WeaponType;
  plan: WeaponPlan;
  change: (plan: WeaponPlan) => void;
}

export default function WeaponTactics({ type, plan, change }: Props) {
  const move = MOVES[type];
  const sword = type === 'longsword';
  const update = (patch: Partial<WeaponPlan>) => change({ ...plan, ...patch });
  const toggle = (key: 'execute' | 'follow' | 'redShield' | 'keepBottle', label: string) => (
    <label className="flex items-center gap-2 py-2.5">
      <input type="checkbox" checked={plan[key]} onChange={e => update({ [key]: e.target.checked })}/>{label}
    </label>
  );
  const menu = 'rounded-lg border border-white/15 bg-[#24262c] py-2 px-3 text-[#f4deab]';
  const lock = move.lock + (sword && plan.follow ? HELM.followLock : 0);
  return <div className="px-1 pt-1">
    <div className="flex justify-between items-center font-bold text-[#efc779]">
      <span>{move.name}{sword && ' · 登龙'}</span>
      {lock > 0 && <span className="font-normal text-stone-400">硬直 {lock / 1000} 秒</span>}
    </div>
    <p className="text-stone-300 text-[11px] leading-5 py-2">{move.tip}</p>
    <label className="flex justify-between items-center py-1">释放时机
      <select className={menu} value={plan.timing} onChange={e => update({ timing: e.target.value as BurstTiming })}>
        {Object.entries(TIMINGS).map(([id, title]) => <option key={id} value={id}>
          {sword && id === 'hold' ? '保持红刃' : id === 'hold' ? '禁用此招' : title}
        </option>)}
      </select>
    </label>
    {move.levels && <label className="flex justify-between items-center py-1">{move.setting}
      <select className={menu} value={plan.level} onChange={e => update({ level: Number(e.target.value) })}>
        {move.levels.map(n => <option key={n} value={n}>{sword ? BLADES[n] : n}</option>)}
      </select>
    </label>}
    {sword && <fieldset disabled={plan.timing === 'hold'} className="disabled:opacity-50">
      {toggle('execute', '目标低于 15% 体力时允许黄刃登龙')}
      {toggle('follow', '登龙追击 · 追加 ×1.8，再降一刃')}
      <div className="pt-1 text-[#9ddac6]">{plan.timing === 'hold' ? '维持红刃连斩' :
        BLADES[plan.level] + ' → ' + BLADES[plan.level - (plan.follow ? 2 : 1)] + ' · 总动作倍率 ×' +
        ((plan.level === 3 ? move.motion : HELM.yellow) + (plan.follow ? HELM.follow : 0)).toFixed(1)}</div>
    </fieldset>}
    {type === 'charge_blade' && <>{toggle('redShield', '优先开启红盾')}{toggle('keepBottle', '超解保留一瓶')}</>}
    {move.cost > 0 && <label className="tactic-slider">保留耐力
      <input type="range" min={0} max={50} step={5} value={plan.reserve}
        onChange={e => update({ reserve: e.target.valueAsNumber })}/><output>{plan.reserve}</output>
    </label>}
  </div>;
}
