import { Clock, Coins, Package, Sparkles, Swords, X } from 'lucide-react';
import { MATERIALS } from '../data/materials';
import { MONSTERS } from '../data/monsters';
import { ZONES } from '../data/zones';
import type { OfflineReport } from '../types/game';

interface OfflineReportModalProps {
  report: OfflineReport;
  onDismiss: () => void;
}

function formatDuration(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}小时 ${m}分`;
  if (m > 0) return `${m}分 ${s}秒`;
  return `${s}秒`;
}

export function OfflineReportModal({ report, onDismiss }: OfflineReportModalProps) {
  const zone = ZONES[report.zoneId];
  const monster = report.targetMonsterId ? MONSTERS[report.targetMonsterId] : null;
  const matEntries = Object.entries(report.materialsGained).sort((a, b) => b[1] - a[1]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="w-full max-w-[368px] guild-card-active rounded-2xl p-4 text-[#efe8d8]">
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#d6a34a]/20">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#f2c97d]">
              <Sparkles className="w-3.5 h-3.5" />
              公会离线狩猎报告
            </div>
            <h3 className="mt-0.5 text-base font-bold text-[#f7ebd1]">
              {report.mode === 'hunt' && monster
                ? `循环讨伐 · ${monster.name}`
                : `区域采集 · ${zone.name}`}
            </h3>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            className="p-1.5 rounded-lg bg-white/5 text-[#9b9589] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
          <div className="p-2.5 rounded-xl bg-black/35 border border-white/5">
            <div className="text-[10px] text-[#9b9589] flex items-center gap-1">
              <Clock className="w-3 h-3 text-[#d6a34a]" />
              离线时长
            </div>
            <div className="mt-0.5 font-bold text-[#f3dfb0] tabular-nums">
              {formatDuration(report.elapsedSec)}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-black/35 border border-white/5">
            <div className="text-[10px] text-[#9b9589] flex items-center gap-1">
              <Coins className="w-3 h-3 text-[#eab85c]" />
              资金与经验
            </div>
            <div className="mt-0.5 font-bold text-[#f3dfb0] tabular-nums">
              +{report.zennyGained.toLocaleString()}z / +{report.expGained} EXP
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-black/35 border border-white/5">
            <div className="text-[10px] text-[#9b9589] flex items-center gap-1">
              <Swords className="w-3 h-3 text-rose-400" />
              讨伐胜场 / 猫车
            </div>
            <div className="mt-0.5 font-bold text-rose-200 tabular-nums">
              {report.kills} 头 {report.carts > 0 ? `/ 猫车 ${report.carts}` : ''}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-black/35 border border-white/5">
            <div className="text-[10px] text-[#9b9589] flex items-center gap-1">
              <Package className="w-3 h-3 text-emerald-400" />
              采集 / 随机事件
            </div>
            <div className="mt-0.5 font-bold text-emerald-200 tabular-nums">
              {report.gatherCycles} 次 / {report.eventsTriggered} 件
            </div>
          </div>
        </div>

        <div className="mt-2 flex justify-between gap-3 text-[11px] tabular-nums text-stone-300">
          <span>讨伐超时 <b className="text-amber-200">{report.timeouts}</b> 次</span>
          <span>野外离场 <b className="text-sky-200">{report.escapes}</b> 次</span>
        </div>
        <div className="mt-3">
          <div className="text-[11px] font-medium text-[#b8b0a1] mb-1.5">
            已自动入库素材（{matEntries.length} 种）
          </div>
          <div className="max-h-36 overflow-y-auto wilds-scroll flex flex-wrap gap-1.5 p-2 rounded-xl bg-black/30 border border-white/5">
            {matEntries.length === 0 ? (
              <span className="text-[11px] text-[#7e786d]">无新增素材</span>
            ) : (
              matEntries.map(([id, qty]) => (
                <span
                  key={id}
                  className="px-2 py-0.5 rounded-md bg-[#22252d] border border-[#d6a34a]/20 text-[11px] text-[#ece3cf] tabular-nums"
                >
                  {MATERIALS[id]?.name ?? id} ×{qty}
                </span>
              ))
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          className="mt-4 w-full py-2.5 rounded-xl bg-gradient-to-r from-[#b8822c] via-[#d6a34a] to-[#b8822c] text-[#141009] font-bold text-sm shadow-lg active:scale-[0.98] transition"
        >
          确认并继续荒野挂机
        </button>
      </div>
    </div>
  );
}
