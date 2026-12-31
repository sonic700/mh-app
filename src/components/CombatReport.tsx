import type { HuntReport } from '../types/game';

export function CombatReport({ report: r }: { report?: HuntReport }) {
  if (!r) return null;
  const total = Math.max(1, r.hunter + r.allies + r.rescue + r.environment);
  const segments = [['本人',r.hunter,'#74dbcb'],['队友',r.allies,'#91bafe'],['SOS',r.rescue,'#ffad70'],['环境',r.environment,'#c4b5fd']] as const;
  return <div className="py-2 text-[10px] tabular-nums text-stone-300 leading-5">
    <div className="flex flex-wrap gap-x-2"><b>{r.assisted ? '救援讨伐' : '独立讨伐'}</b>
      {segments.map(([label,n,color]) => n > 0 && <span key={label} style={{color}}>{label} {Math.round(n)}</span>)}
    </div>
    <div className="flex h-1.5 rounded overflow-hidden">{segments.map(([k,n,color]) => <span key={k} style={{background:color,width:n / total * 100 + '%'}}/>)}</div>
    反制 {r.counters} · 打断 {r.interrupts} · 招式命中 {r.missed} · 最高爆发 {Math.round(r.bestBurst)}
  </div>;
}
