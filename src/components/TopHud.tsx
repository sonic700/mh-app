import { CloudLightning, Coins, FastForward, Flame, Pause, Pencil, Play, Shield, Snowflake, Sun, Wind } from 'lucide-react';
import { ZONES } from '../data/zones';
import { hrExpNeeded } from '../engine/stats';
import type { GameState, WeatherPhase } from '../types/game';

interface TopHudProps {
  state: GameState;
  paused: boolean;
  onTogglePause: () => void;
  onToggleSpeed: () => void;
  onOpenRename: () => void;
}

function WeatherIcon({ phase, hazard }: { phase: WeatherPhase; hazard: 'none' | 'heat' | 'cold' }) {
  if (phase === 'plenty') return <Sun className="w-3.5 h-3.5 text-emerald-400" />;
  if (phase === 'fallow') return <Wind className="w-3.5 h-3.5 text-amber-300" />;
  if (hazard === 'heat') return <Flame className="w-3.5 h-3.5 text-orange-400" />;
  if (hazard === 'cold') return <Snowflake className="w-3.5 h-3.5 text-sky-300" />;
  return <CloudLightning className="w-3.5 h-3.5 text-amber-400" />;
}

export function TopHud({ state, paused, onTogglePause, onToggleSpeed, onOpenRename }: TopHudProps) {
  const zone = ZONES[state.activeZoneId];
  const weather = state.weatherByZone[state.activeZoneId];
  const wInfo = zone.weatherInfo[weather];
  const needed = hrExpNeeded(state.hr);
  const hrPct = Math.min(100, Math.round((state.hrExp / needed) * 100));

  const weatherChipStyle =
    weather === 'inclemency'
      ? 'border-orange-500/40 bg-orange-500/15 text-orange-200'
      : weather === 'plenty'
        ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-200'
        : 'border-amber-500/30 bg-amber-500/10 text-amber-200';

  return (
    <header
      className="shrink-0 px-3 pb-2.5 border-b border-[#d6a34a]/18 bg-gradient-to-b from-[#17191f] to-[#101216]"
      style={{ paddingTop: 'max(var(--safe-top), 12px)' }}
    >
      <div className="flex items-center justify-between gap-2">
        {/* Hunter Rank Crest */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#3b2d18] to-[#1a150e] border border-[#d6a34a]/45 flex flex-col items-center justify-center shadow-inner shrink-0">
            <span className="text-[9px] leading-none tracking-wider text-[#d6a34a] font-semibold">
              HR
            </span>
            <span className="text-sm leading-tight font-bold text-[#f6d99a] tabular-nums">
              {state.hr}
            </span>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[13px] font-semibold text-[#f1eadc] truncate">
                {zone.name}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[10px] font-medium shrink-0 ${weatherChipStyle}`}
              >
                <WeatherIcon phase={weather} hazard={zone.ambientHazard} />
                {weather === 'inclemency' ? zone.inclemencyName : wInfo.name}
              </span>
            </div>
            {/* HR EXP mini bar */}
            <div className="mt-1 flex items-center gap-1.5">
              <div className="w-24 h-1.5 rounded-full bg-black/50 overflow-hidden border border-white/5">
                <div
                  className="h-full bg-gradient-to-r from-[#b5812b] to-[#f2c97d] transition-all duration-300"
                  style={{ width: `${hrPct}%` }}
                />
              </div>
              <span className="text-[10px] text-[#9c9485] tabular-nums">
                {state.hrExp}/{needed}
              </span>
            </div>
          </div>
        </div>

        {/* Zenny, Pause & Speed */}
        <div className="flex items-center gap-1 shrink-0">
          <div className="px-1.5 py-1 rounded-lg bg-black/40 border border-[#d6a34a]/20 flex items-center gap-1">
            <Coins className="w-3 h-3 text-[#eab85c]" />
            <span className="text-[11px] font-semibold text-[#f3dfb0] tabular-nums">
              {state.zenny.toLocaleString()}
            </span>
          </div>
          <button
            type="button"
            onClick={onTogglePause}
            aria-label={paused ? '继续挂机' : '暂停挂机'}
            className={`px-1.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-0.5 transition active:scale-95 ${
              paused
                ? 'bg-amber-500/25 border-amber-400/70 text-amber-200 animate-pulse'
                : 'bg-white/5 border-white/10 text-[#a59f93]'
            }`}
            title={paused ? '点击恢复挂机' : '点击暂停当前行动'}
          >
            {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
          </button>
          <button
            type="button"
            onClick={onToggleSpeed}
            className={`px-1.5 py-1 rounded-lg border text-[11px] font-bold tabular-nums flex items-center gap-0.5 transition active:scale-95 ${
              state.gameSpeed === 2
                ? 'bg-[#d6a34a]/22 border-[#f2c97d]/60 text-[#f6d99a]'
                : state.gameSpeed === 0.5
                  ? 'bg-emerald-500/20 border-emerald-400/55 text-emerald-200'
                  : 'bg-white/5 border-white/10 text-[#a59f93]'
            }`}
            title="切换倍速（1x 舒缓 → 0.5x 慢速 → 2x 疾速）"
          >
            <FastForward className="w-3 h-3" />
            {state.gameSpeed}x
          </button>
        </div>
      </div>

      {/* Tiny Guild Status & Custom Hunter Name line */}
      <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#8d867a] gap-2">
        <button
          type="button"
          onClick={onOpenRename}
          className="flex items-center gap-1 text-[#d9ccb2] hover:text-[#f6d99a] active:scale-95 transition truncate"
          title="点击自定义猎人名与艾露猫名"
        >
          <Shield className="w-3 h-3 text-[#d6a34a]/85 shrink-0" />
          <span className="font-semibold truncate">{state.hunterName}</span>
          <Pencil className="w-2.5 h-2.5 text-[#d6a34a]/75 shrink-0" />
        </button>
        <span className="tabular-nums shrink-0">
          调查点数 {state.guildPoints.toLocaleString()} pts
        </span>
      </div>
    </header>
  );
}
