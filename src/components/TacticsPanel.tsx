import { monsterMove } from '../data/monsterMechanics';
import WeaponTactics from './WeaponTactics';
import { WeaponResearchEditor } from './WeaponResearchEditor';
import type { GameState } from '../types/game';
import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Check, RotateCcw, X } from 'lucide-react';
import { WEAPON_TYPE_META } from '../data/equipment';
import { PART_NAMES, PRESETS, PRESET_NAMES, TARGETS, presetFor, redistribute } from '../data/tactics';
import { monsterParts } from '../data/monsterParts';
import { REACTIONS } from '../engine/weaponMechanics';
import { viableWeights } from '../engine/tactics';
import type { HunterTactics, MonsterDefinition, TacticRule, WeaponDefinition } from '../types/game';

const RULE_NAMES: Record<TacticRule, string> = {
  heal: '体力低于 30% · 停手喝药', danger: '大招蓄力 · 优先保命', recover: '耐力低于 20 · 减少翻滚',
  down: '怪物倒地 · 集火弱点', wound: '出现伤口 · 集中攻击', rage: '怪物愤怒 · 减少贪刀',
  severed: '断尾之后 · 转攻腿部', finish: '怪物濒死 · 全力输出',
};

interface Props {
  state: GameState;
  weapon: WeaponDefinition;
  monster: MonsterDefinition;
  tactics: HunterTactics;
  onApply: (settings: HunterTactics) => void;
  onClose: () => void;
}

function Slider({ label, value, change, disabled = false }: {
  label: string; value: number; change: (n: number) => void; disabled?: boolean;
}) {
  return <label className="tactic-slider">
    {label}
    <input aria-label={label} type="range" min={0} max={100} value={value} disabled={disabled}
      onChange={e => change(e.currentTarget.valueAsNumber)} />
    <output>{disabled ? '无' : value + '%'}</output>
  </label>;
}

export default function TacticsPanel({ state, weapon, monster, tactics, onApply, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(tactics);
  const [tab, setTab] = useState('攻击部位');
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  const update = (patch: Partial<HunterTactics>) => setDraft(prev => ({ ...prev, ...patch, preset: 'custom' }));
  const { type } = weapon;
  const reaction = REACTIONS[type];
  const actual = viableWeights(draft, monster, weapon);
  const anatomy = monsterParts(monster);
  const move = (index: number, to: number) => {
    const rules = [...draft.rules];
    [rules[index], rules[to]] = [rules[to], rules[index]];
    update({ rules });
  };
  return <dialog className="fitting-room tactic-panel" ref={ref} aria-label="猎人战术" onCancel={onClose}>
    <div className="flex items-center justify-between">
      <h2 className="text-sm font-bold">猎人战术 <span className="text-[#efc779]">· {WEAPON_TYPE_META[type].name}</span></h2>
      <button title="关闭战术" aria-label="关闭战术" className="p-2" onClick={onClose}><X size={18}/></button>
    </div>
    <p className="text-[11px] text-amber-200">{monsterMove(monster.id).name} · {monsterMove(monster.id).hint}</p>
    <div className="flex items-center gap-3 py-3">
      <label htmlFor="tactic-preset">预设</label>
      <select id="tactic-preset" className="flex-1 rounded-lg border border-white/15 bg-[#24262c] p-2.5"
        value={draft.preset} onChange={e => {
          const chosen = PRESETS.find(id => id === e.target.value)!;
          if (chosen === 'custom') update({});
          else setDraft({ ...presetFor(type, chosen), scrolls:draft.scrolls });
        }}>
        {PRESETS.map(id => <option key={id} value={id}
          disabled={(id === 'guard' && !reaction.shield) || (id === 'counter' && (!reaction.rate || reaction.evade)) ||
            (id === 'ko' && !weapon.koPower) || (id === 'sever' && !weapon.tailSeverPower)}>{PRESET_NAMES[id]}</option>)}
      </select>
      <button aria-label="恢复均衡狩猎" title="恢复均衡狩猎" className="p-2" onClick={() => setDraft(presetFor(type))}><RotateCcw size={16}/></button>
    </div>
    <div className="grid grid-cols-5 border-b border-white/10 mb-2 text-[11px]">
      {['攻击部位','防御倾向','专属招式','朱苍双书','条件规则'].map(name => <button key={name} onClick={() => {setTab(name);ref.current?.querySelector('.tactic-content')?.scrollTo(0,0);}} aria-pressed={tab === name}
        className="py-3 text-stone-400 aria-pressed:text-[#efc779] aria-pressed:border-b-2">{name}</button>)}
    </div>
    <div className="tactic-content wilds-scroll" style={tab==='朱苍双书'?{maxHeight:'min(52dvh, 480px)'}:undefined}>
      {tab === '朱苍双书' && <WeaponResearchEditor type={type} state={state} plan={draft.scrolls} change={scrolls=>setDraft({...draft,scrolls})}/>}
      {tab === '专属招式' && <WeaponTactics type={type} plan={draft.plan} change={plan => update({ plan })}/>}
      {tab === '攻击部位' && <>
        {TARGETS.map(k => <Slider key={k} label={PART_NAMES[k]} value={draft.weights[k]}
          change={n => update({ weights: redistribute(draft.weights, k, n) })} />)}
        <div className="pt-3 text-[#88d9be]">{monster.name} · 开场目标分布</div>
        <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2 text-stone-300 text-[11px]">
          {TARGETS.filter(k => actual[k] > 0).map(k => <span key={k}>{k === 'break' ? monster.breakablePartName : k === 'legs' ? anatomy.legsName : PART_NAMES[k]} {Math.round(actual[k] * 100)}%</span>)}
        </div>
      </>}
      {tab === '防御倾向' && <>
        <Slider label="翻滚回避" value={draft.dodge} change={dodge => update({ dodge })} />
        <Slider label={reaction.shield ? '格挡防反' : '精准防反'} value={draft.counter} disabled={!reaction.rate || reaction.evade} change={counter => update({ counter })} />
        <Slider label="贪刀程度" value={draft.greed} change={greed => update({ greed })} />
        <dl className="grid grid-cols-2 gap-y-3 pt-4 text-stone-400">
          <dt>翻滚 / 连续翻滚</dt><dd>{type === 'bow' ? 15 : 20} / 30 耐力</dd>
          {reaction.shield && <><dt>格挡 / 重格挡</dt><dd>{type === 'lance' || type === 'sns' ? 10 : 15} / 35 耐力</dd></>}
          <dt>普通攻击间隔</dt><dd>{Math.round((1 - (draft.greed - 50) * .002) * 100)}% 基准</dd>
          <dt>耐力恢复</dt><dd>12 / 秒</dd>
        </dl>
      </>}
      {tab === '条件规则' && draft.rules.map(({ id, enabled }, i) => <div className="flex items-center gap-1 border-b border-white/5" key={id}>
        <label className="flex flex-1 gap-2 items-center py-3"><input type="checkbox" checked={enabled}
          onChange={() => update({ rules: draft.rules.map(r => r.id === id ? { ...r, enabled: !enabled } : r) })} />{RULE_NAMES[id]}</label>
        <button title="提高优先级" aria-label={'上移' + RULE_NAMES[id]} disabled={!i} onClick={() => move(i, i - 1)}><ArrowUp size={15}/></button>
        <button title="降低优先级" aria-label={'下移' + RULE_NAMES[id]} disabled={i === draft.rules.length - 1} onClick={() => move(i, i + 1)}><ArrowDown size={15}/></button>
      </div>)}
    </div>
    <button className="mt-4 flex items-center justify-center gap-2 w-full p-3 rounded-lg bg-[#efc575] text-[#191610] font-bold"
      onClick={() => onApply(draft)}><Check size={16}/>保存战术</button>
  </dialog>;
}
