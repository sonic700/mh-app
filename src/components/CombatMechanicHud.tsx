import { Crosshair, Zap } from 'lucide-react';
import type { ActiveCombatState } from '../types/game';
import { signatureMove } from '../engine/monsterMechanics';
import { PART_NAMES } from '../data/tactics';

export function CombatMechanicHud({ combat: c }: { combat: ActiveCombatState }) {
  const m = signatureMove(c);
  const label = (c.procUntil ?? 0) > c.elapsedMs && c.lastProc;
  const opening = Math.max(c.openingMs ?? 0, c.downMs, c.stunRemainingMs);
  const pct = Math.min(100, Math.round((c.pressure ?? 0) * 100));
  if (!c.bigAttackChargeMs && !opening && !label && !c.hazardMs) return null;
  return <div className="absolute top-8 inset-x-4 z-20 pointer-events-none text-center font-bold text-[11px] tabular-nums">
    {c.bigAttackChargeMs > 0 ? <div className="bg-[#341922]/95 px-2 py-1 text-rose-100 border-y border-rose-400/70">
      <div className="flex items-center justify-center gap-2"><Crosshair size={13}/>{m.name} · {(c.bigAttackChargeMs / 1000).toFixed(1)}s · {PART_NAMES[m.target]}压制 {pct}%</div>
      <div className="h-1 mt-1 bg-rose-950"><div className="h-full bg-amber-300" style={{width: pct + '%'}}/></div>
    </div> : opening > 0 ? <div className="bg-teal-950/90 py-1 text-teal-100 flex justify-center items-center gap-2 border-y border-teal-400">
      <Zap size={13}/>{label || '倒地追击'} · {(opening / 1000).toFixed(1)}s · 累计 {Math.round(c.report?.burst ?? 0)}
    </div> : <span className="bg-black/80 text-amber-100 py-1 px-3">{label || m.name + ' · 持续中'}</span>}
  </div>;
}
