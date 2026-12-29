import { useEffect, useRef, useState } from 'react';
import { DAMAGE_TYPE_META } from '../data/equipment';
import { resolveWeapon } from '../engine/artian';
import { CROWN_META, formatSizeCm } from '../engine/crowns';
import { MONSTERS } from '../data/monsters';
import { SUPPORT_NPCS } from '../data/npcs';
import { ZONES } from '../data/zones';
import { currentLoadout } from '../engine/hunterAppearance';
import { DIFFICULTY_META } from '../engine/stats';
import type { FloatingDamage, GameState, WeaponType } from '../types/game';
import {
  HunterPortrait,
  MonsterIcon,
  NpcPortrait,
  PalicoIcon,
  SeikretIcon,
} from './sprites/ArtSprites';
import {
  HunterWeaponAura,
  MonsterWeaponImpactVfx,
  StageWideWeaponVfx,
  weaponAttackAnimClass,
  WeaponCutInBanner,
} from './sprites/WeaponVfx';

interface BattleStageProps {
  state: GameState;
  floatingDamages: FloatingDamage[];
}

const ZONE_PALETTE = {
  windward_plains: {
    skyTop: '#241b12',
    skyBottom: '#3b2b1a',
    hillFar: '#543c24',
    ground: '#241a12',
    accent: '#e0a94f',
  },
  scarlet_forest: {
    skyTop: '#161f1c',
    skyBottom: '#2d2024',
    hillFar: '#3d2129',
    ground: '#1b1518',
    accent: '#d95d67',
  },
  oilwell_basin: {
    skyTop: '#1c1210',
    skyBottom: '#381b14',
    hillFar: '#472116',
    ground: '#181111',
    accent: '#e87838',
  },
  iceshard_cliffs: {
    skyTop: '#101b29',
    skyBottom: '#1c324a',
    hillFar: '#284563',
    ground: '#131e2c',
    accent: '#66b9f0',
  },
  ruins_of_wyveria: {
    skyTop: '#181426',
    skyBottom: '#2d2247',
    hillFar: '#403263',
    ground: '#171321',
    accent: '#b794f4',
  },
};

export function BattleStage({ state, floatingDamages }: BattleStageProps) {
  const [hunterAnim, setHunterAnim] = useState<'idle' | 'attack' | 'special' | 'hurt' | 'roll' | 'guard'>('idle');
  const [npcAnim, setNpcAnim] = useState<'idle' | 'attack' | 'skill'>('idle');
  const [sosAnim, setSosAnim] = useState<'idle' | 'attack'>('idle');
  const [monsterAnim, setMonsterAnim] = useState<'idle' | 'hurt' | 'attack'>('idle');
  const [stageShake, setStageShake] = useState(false);
  const [cutIn, setCutIn] = useState<{ id: string; weaponType: WeaponType; moveName: string } | null>(null);
  const [slashVfx, setSlashVfx] = useState<{
    id: string;
    focus: boolean;
    flayer: boolean;
    weaponType: WeaponType;
    moveLabel?: string;
  } | null>(null);

  const seenIdsRef = useRef<Set<string>>(new Set());

  const zone = ZONES[state.activeZoneId];
  const weather = state.weatherByZone[state.activeZoneId];
  const pal = ZONE_PALETTE[state.activeZoneId];
  const weapon = resolveWeapon(state, state.equippedWeaponId);
  const enhanceLv = state.weaponEnhanceLevels[weapon.id] ?? 0;
  const npc = SUPPORT_NPCS[state.activeNpcId];
  const combat = state.combat;
  const monster = combat ? MONSTERS[combat.monsterId] : null;
  const diffMeta = DIFFICULTY_META[state.difficulty];
  const seconds = combat ? Math.max(0, Math.ceil((combat.limitMs - combat.elapsedMs) / 1000)) : 0;
  const clock = String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');

  useEffect(() => {
    const timers: number[] = [];
    for (const fd of floatingDamages) {
      if (seenIdsRef.current.has(fd.id)) continue;
      seenIdsRef.current.add(fd.id);
      if (seenIdsRef.current.size > 60) {
        seenIdsRef.current = new Set(Array.from(seenIdsRef.current).slice(-30));
      }

      if (fd.isIncoming || fd.defense) {
        setMonsterAnim('attack');
        setHunterAnim(fd.defense ?? 'hurt');
        timers.push(
          window.setTimeout(() => {
            setMonsterAnim('idle');
            setHunterAnim('idle');
          }, 420)
        );
      } else if (fd.isSos) {
        setSosAnim('attack');
        setMonsterAnim('hurt');
        timers.push(
          window.setTimeout(() => {
            setSosAnim('idle');
            setMonsterAnim('idle');
          }, 360)
        );
      } else if (fd.isNpc) {
        setNpcAnim(fd.isCrit ? 'skill' : 'attack');
        setMonsterAnim('hurt');
        timers.push(
          window.setTimeout(() => {
            setNpcAnim('idle');
            setMonsterAnim('idle');
          }, 420)
        );
      } else if (!fd.isHeal) {
        const wType = fd.weaponType ?? weapon.type;
        const isSpec = Boolean(fd.isFocusStrike || fd.signatureMove);
        setHunterAnim(isSpec ? 'special' : 'attack');
        setMonsterAnim('hurt');
        if (isSpec || fd.isFlayerPop) {
          setStageShake(true);
          timers.push(window.setTimeout(() => setStageShake(false), 380));
        }
        if (fd.signatureMove) {
          setCutIn({ id: fd.id, weaponType: wType, moveName: fd.signatureMove });
          timers.push(window.setTimeout(() => setCutIn(null), 1150));
        }
        setSlashVfx({
          id: fd.id,
          focus: isSpec,
          flayer: Boolean(fd.isFlayerPop),
          weaponType: wType,
          moveLabel: fd.signatureMove ?? fd.label,
        });
        timers.push(
          window.setTimeout(() => {
            setHunterAnim('idle');
            setMonsterAnim('idle');
            setSlashVfx(null);
          }, isSpec ? 540 : 420)
        );
      }
    }
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [floatingDamages, weapon.type]);

  const hunterAnimClass =
    state.phase === 'combat'
      ? hunterAnim === 'roll' ? 'tactic-roll'
        : hunterAnim === 'guard' ? 'tactic-guard'
        : hunterAnim === 'special'
        ? weaponAttackAnimClass(weapon.type, true, slashVfx?.moveLabel)
        : hunterAnim === 'attack'
        ? weaponAttackAnimClass(weapon.type, false, slashVfx?.moveLabel)
        : hunterAnim === 'hurt'
          ? 'animate-mh-hurt'
          : 'animate-mh-breathe'
      : state.phase === 'gathering'
        ? 'animate-mh-gather'
        : state.phase === 'tracking'
          ? 'animate-mh-dash'
          : 'animate-mh-breathe';

  const npcAnimClass =
    npcAnim === 'skill' || npcAnim === 'attack' ? 'animate-mh-lunge' : 'animate-mh-breathe';

  const monsterAnimClass =
    combat?.downMs ? 'tactic-down' : monsterAnim === 'hurt'
      ? 'animate-monster-hurt'
      : monsterAnim === 'attack'
        ? 'animate-monster-attack'
        : 'animate-monster-idle';

  const woundRatio =
    combat && monster ? Math.min(1, combat.woundProgress / Math.max(1, monster.woundThreshold)) : 0;
  const streak = state.huntStreak ?? 0;
  const feverActive = streak >= 5;
  const crown = combat?.monsterCrown ?? 'none';
  const crownMeta = CROWN_META[crown];
  const turfWar =
    combat?.turfWar && state.lastSavedAt - combat.turfWar.triggeredAt < 5500
      ? combat.turfWar
      : null;

  return (
    <div
      className={`relative w-full h-[184px] rounded-2xl overflow-hidden border shadow-lg transition-all ${
        combat?.actPhase === 'dying'
          ? 'border-rose-400/80 shadow-[0_0_20px_rgba(244,63,94,0.35)]'
          : feverActive
            ? 'border-amber-400/75 shadow-[0_0_22px_rgba(245,158,11,0.32)]'
            : 'border-[#d6a34a]/28'
      } ${stageShake ? 'animate-stage-shake' : ''}`}
      style={{
        background: `linear-gradient(180deg, ${pal.skyTop} 0%, ${pal.skyBottom} 66%, ${pal.ground} 100%)`,
      }}
    >
      {/* Distant Wilds Parallax Terrain */}
      <svg
        viewBox="0 0 400 184"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none"
      >
        <circle
          cx="320"
          cy="34"
          r={weather === 'inclemency' ? 40 : 24}
          fill={pal.accent}
          opacity={weather === 'plenty' ? 0.25 : 0.14}
        />
        {state.activeZoneId === 'windward_plains' && (
          <path d="M0 124 Q80 86 175 112 T340 94 L400 112 L400 184 L0 184 Z" fill={pal.hillFar} opacity="0.65" />
        )}
        {state.activeZoneId === 'scarlet_forest' && (
          <g fill={pal.hillFar} opacity="0.72">
            <path d="M0 130 L24 62 L52 130 Z M66 130 L102 48 L138 130 Z M255 130 L292 52 L330 130 Z M336 130 L368 64 L400 130 Z" />
            <rect x="0" y="134" width="400" height="50" fill="#4f1c25" opacity="0.4" />
          </g>
        )}
        {state.activeZoneId === 'oilwell_basin' && (
          <path d="M0 128 L45 80 L98 116 L176 76 L245 120 L322 70 L400 120 L400 184 L0 184 Z" fill={pal.hillFar} opacity="0.75" />
        )}
        {state.activeZoneId === 'iceshard_cliffs' && (
          <path
            d="M0 130 L36 64 L76 122 L128 50 L184 118 L268 44 L338 110 L382 56 L400 130 L400 184 L0 184 Z"
            fill={pal.hillFar}
            opacity="0.72"
          />
        )}
        {state.activeZoneId === 'ruins_of_wyveria' && (
          <g fill={pal.hillFar} opacity="0.74">
            <path d="M0 132 L28 132 L34 62 L58 62 L64 132 L110 132 L122 42 L152 42 L164 132 L245 132 L258 50 L292 50 L305 132 L344 132 L354 74 L382 74 L392 132 L400 132 L400 184 L0 184 Z" />
            <circle cx="137" cy="48" r="7" fill="#d6bcfa" opacity="0.55" />
            <circle cx="275" cy="56" r="6" fill="#90cdf4" opacity="0.5" />
          </g>
        )}
        <rect x="0" y="140" width="400" height="44" fill={pal.ground} />
        <line x1="0" y1="140" x2="400" y2="140" stroke={pal.accent} strokeOpacity="0.28" strokeWidth="1" />
      </svg>

      {/* Dynamic Weather Particle Layer */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {weather === 'inclemency' && state.activeZoneId === 'oilwell_basin' && (
          <>
            {[15, 35, 55, 72, 88].map((left, idx) => (
              <span
                key={left}
                className="animate-ember-rise absolute bottom-4 w-1.5 h-1.5 rounded-full bg-orange-400 shadow-[0_0_6px_#ff7b3b]"
                style={{ left: `${left}%`, animationDelay: `${idx * 0.4}s` }}
              />
            ))}
          </>
        )}
        {weather === 'inclemency' && state.activeZoneId !== 'oilwell_basin' && (
          <>
            {[12, 28, 44, 60, 76, 90].map((left, idx) => (
              <span
                key={left}
                className={`animate-weather-fall absolute top-0 ${
                  state.activeZoneId === 'iceshard_cliffs'
                    ? 'w-1.5 h-1.5 rounded-full bg-sky-100/80'
                    : state.activeZoneId === 'scarlet_forest'
                      ? 'w-[1.5px] h-5 bg-sky-300/65 rotate-12'
                      : 'w-4 h-[1.5px] bg-amber-300/60 rotate-12'
                }`}
                style={{ left: `${left}%`, animationDelay: `${idx * 0.22}s` }}
              />
            ))}
          </>
        )}
      </div>

      {/* Top Strip Badges */}
      <div className="absolute top-2 left-2.5 right-2.5 z-10 flex items-center justify-between gap-1">
        <div className="flex items-center gap-1">
          <span
            className="px-1.5 py-0.5 rounded bg-black/65 border text-[9px] font-bold backdrop-blur-xs"
            style={{ color: diffMeta.color, borderColor: `${diffMeta.color}55` }}
          >
            {diffMeta.shortLabel}
          </span>
          {combat ? (
            <span role="timer" className={`rounded border px-1.5 py-0.5 text-[11px] font-bold tabular-nums whitespace-nowrap ${
              seconds <= 10 ? 'border-rose-400 bg-rose-950 text-rose-100' : seconds <= 30
                ? 'border-amber-400/60 bg-black/80 text-amber-200' : 'border-white/20 bg-black/70 text-white'
            }`}>
              {combat.source === 'targeted' ? '讨伐剩余' : seconds <= 10 ? '即将离场' : '野外离场'} {clock}
            </span>
          ) : (
            <span className="px-1.5 py-0.5 rounded bg-black/55 border border-white/10 text-[9px] font-semibold text-[#e6dcc8]">
              {zone.name} · {weather === 'inclemency' ? zone.inclemencyName : zone.weatherInfo[weather].name}
            </span>
          )}
        </div>

        {/* Live Synergy Pills */}
        <div className="flex items-center gap-1">
          {streak >= 2 && (
            <span
              className={`px-1.5 py-0.5 rounded text-[8px] font-black tabular-nums ${
                feverActive
                  ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-[#180d02] shadow-[0_0_10px_rgba(245,158,11,0.65)] animate-pulse'
                  : 'bg-amber-500/25 border border-amber-400/50 text-amber-200'
              }`}
            >
              🔥{streak}连{feverActive ? '·狂热' : ''}
            </span>
          )}
          {combat && combat.frenzyStage === 'overcome' && (
            <span className="px-1.5 py-0.5 rounded bg-purple-600/80 text-[8px] font-bold text-purple-100">
              狂龙克服
            </span>
          )}
          {combat && combat.counterstrikeRemainingMs > 0 && (
            <span className="px-1.5 py-0.5 rounded bg-orange-600/80 text-[8px] font-bold text-orange-100">
              逆袭+攻
            </span>
          )}
          {combat && combat.hunterRedHp > 1 && (
            <span className="px-1.5 py-0.5 rounded bg-rose-600/80 text-[8px] font-bold text-rose-100">
              红血怨恨
            </span>
          )}
        </div>
      </div>

      {/* Tempered Lethal Ultimate Charge Alert Banner */}
      {combat && combat.bigAttackChargeMs > 0 && (
        <div className="absolute top-8 inset-x-4 z-20 px-2 py-1 rounded-lg bg-rose-950/90 border border-rose-400/80 text-center text-[10px] font-extrabold text-rose-200 animate-pulse shadow-lg">
          ⚠ 历战必杀蓄力中（{(combat.bigAttackChargeMs / 1000).toFixed(1)}s）· 气绝/破伤口可打断！
        </div>
      )}

      {/* Ecological Turf War Intruder Clash Banner */}
      {turfWar && (
        <div className="absolute top-8 inset-x-3 z-20 px-2 py-1 rounded-xl bg-gradient-to-r from-amber-950/95 via-purple-950/95 to-amber-950/95 border border-amber-300/80 flex items-center gap-2 shadow-[0_0_18px_rgba(245,158,11,0.5)]">
          <MonsterIcon monsterId={turfWar.intruderId} className="w-7 h-7 rounded-lg shrink-0" />
          <div className="min-w-0 flex-1 text-[9px] leading-tight">
            <div className="font-black text-amber-200 truncate">
              ⚡ 地盘争夺！{turfWar.intruderName} 空降重创 -{turfWar.damage}
            </div>
            <div className="text-emerald-300 font-bold truncate">
              ✨ 震落闪光掉落：{turfWar.bonusLootText}（已自动入包）
            </div>
          </div>
        </div>
      )}

      {/* 14-Weapon Signature Anime Cut-In Ribbon */}
      {cutIn && !turfWar && !(combat && combat.bigAttackChargeMs > 0) && (
        <WeaponCutInBanner key={cutIn.id} weaponType={cutIn.weaponType} moveName={cutIn.moveName} />
      )}

      {/* Full-Stage Cross-Battlefield Weapon VFX (Dragon Piercer, Wyvernheart Gatling, SAED Phials, Wyvern's Fire, Echo Waves) */}
      {state.phase === 'combat' && slashVfx && (
        <StageWideWeaponVfx
          id={slashVfx.id}
          weaponType={slashVfx.weaponType}
          isSpecial={slashVfx.focus}
        />
      )}

      {/* ===== ACTORS LAYER ===== */}
      <div className="relative z-10 w-full h-full flex items-end justify-between px-3 pb-2.5">
        {/* LEFT: Fixed-state Support NPC + Dynamic-Armor Hunter + Palico */}
        <div className="flex items-end gap-1.5">
          {/* Canonical Fixed-State Support NPC */}
          <div className="flex flex-col items-center">
            <NpcPortrait
              npcId={state.activeNpcId}
              animClass={npcAnimClass}
              skillActive={npcAnim === 'skill'}
              className="w-[62px] h-[62px]"
            />
            <span className="mt-0.5 px-1.5 py-[1px] rounded bg-black/75 border border-sky-400/35 text-[8px] font-bold text-sky-200">
              {npc.name}·固定态
            </span>
          </div>

          {/* Player Hunter (High-craft illustration reflecting equipped armor set + Live 14-Weapon Aura!) */}
          <div className="relative flex flex-col items-center">
            {combat && <HunterWeaponAura weaponType={weapon.type} combat={combat} />}
            {!!combat?.actionLockMs && <span className="absolute bottom-5 z-20 whitespace-nowrap rounded border border-orange-300/40 bg-black/85 px-1.5 py-0.5 text-[9px] text-orange-200">
              {combat.actionName.split(' · ')[0]} · 硬直 {(Math.ceil(combat.actionLockMs / 100) / 10).toFixed(1)}s
            </span>}
            <HunterPortrait
              loadout={currentLoadout(state)}
              battleWeaponArt
              animClass={hunterAnimClass}
              enhanceLevel={enhanceLv}
              redHpActive={Boolean(combat && combat.hunterRedHp > 1)}
              frenzyOvercome={Boolean(combat && combat.frenzyStage === 'overcome')}
              className="w-[96px] h-[96px]"
            />
            <div className="mt-0.5 flex items-center gap-1">
              <span className="px-1.5 py-[1px] rounded bg-[#211b12]/90 border border-[#d6a34a]/50 text-[8px] font-bold text-[#f6d99a] max-w-[104px] truncate">
                {state.hunterName} · {DAMAGE_TYPE_META[weapon.damageType].label}
              </span>
            </div>
          </div>

          {/* Palico Companion OR Active SOS Chad Hunter */}
          {combat?.sosAlly ? (
            <div className="flex flex-col items-center -ml-1">
              <div className="relative">
                <HunterPortrait
                  setKey={combat.sosAlly.setKey}
                  loadout={combat.sosAlly.loadout}
                  animClass={sosAnim === 'attack' ? 'animate-mh-lunge' : 'animate-mh-breathe'}
                  frenzyOvercome
                  className="w-[64px] h-[64px] ring-2 ring-amber-300/85 shadow-[0_0_16px_rgba(251,191,36,0.55)]"
                />
                <span className="absolute -top-1.5 -right-1 px-1 py-[1px] rounded bg-amber-400 text-[#1a1204] text-[7px] font-black tabular-nums">
                  {Math.ceil(combat.sosAlly.remainingMs / 1000)}s
                </span>
              </div>
              <span className="mt-0.5 px-1 py-[1px] rounded bg-amber-500/25 border border-amber-300/60 text-[8px] font-extrabold text-amber-200 max-w-[70px] truncate">
                🎆{combat.sosAlly.name.slice(0, 6)}
              </span>
            </div>
          ) : (
            <div className="mb-3 -ml-1">
              <PalicoIcon className="w-9 h-9 animate-mh-breathe" />
            </div>
          )}
        </div>

        {/* RIGHT: Official-Style MH Wilds Tribal Guild Monster Icon / Tracking Seikret / Gathering Node */}
        <div className="relative flex items-end justify-center min-w-[110px]">
          {state.phase === 'combat' && combat && monster ? (
            <div className="relative flex flex-col items-center">
              {crown !== 'none' && (
                <span
                  className="mb-0.5 px-1.5 py-[1px] rounded-md text-[8px] font-black whitespace-nowrap shadow-md z-20 animate-pulse"
                  style={{
                    color: crown === 'gold_large' ? '#1c1204' : '#091712',
                    backgroundColor: crownMeta.color,
                  }}
                >
                  {crownMeta.short} {combat.monsterSizeCm ? formatSizeCm(combat.monsterSizeCm) : ''}
                </span>
              )}
              <div
                className={`transition-transform duration-300 origin-bottom ${crownMeta.scaleClass} ${
                  crown === 'gold_large'
                    ? 'drop-shadow-[0_0_14px_rgba(242,201,125,0.75)]'
                    : crown === 'gold_small'
                      ? 'drop-shadow-[0_0_12px_rgba(52,211,153,0.75)]'
                      : ''
                }`}
              >
                <MonsterIcon
                  monsterId={monster.id}
                  tempered={combat.difficulty === 'tempered'}
                  enraged={combat.enraged}
                  dying={combat.actPhase === 'dying'}
                  stunned={combat.stunRemainingMs > 0}
                  paralyzed={combat.paralyzeRemainingMs > 0}
                  poisoned={Boolean(combat.poisonRemainingMs && combat.poisonRemainingMs > 0)}
                  sleeping={Boolean(combat.sleepRemainingMs && combat.sleepRemainingMs > 0)}
                  woundRatio={woundRatio}
                  partBroken={combat.partBroken}
                  tailSevered={combat.tailSevered}
                  animClass={monsterAnimClass}
                  className="w-[104px] h-[104px]"
                />
              </div>
              <span className="mt-0.5 px-2 py-[1px] rounded bg-black/75 border border-white/12 text-[9px] font-extrabold text-[#f7ecd7] tabular-nums">
                {combat.difficulty === 'tempered' ? '历战·' : ''}
                {monster.name}
                {crown === 'none' && combat.monsterSizeCm ? ` · ${Math.round(combat.monsterSizeCm)}cm` : ''}
              </span>

              {/* 14-Weapon Bespoke Signature Impact VFX */}
              {slashVfx && (
                <MonsterWeaponImpactVfx
                  id={slashVfx.id}
                  weaponType={slashVfx.weaponType}
                  isSpecial={slashVfx.focus}
                  isFlayer={slashVfx.flayer}
                  moveLabel={slashVfx.moveLabel}
                />
              )}
            </div>
          ) : state.phase === 'resting' ? (
            <div className="flex flex-col items-center">
              <div className="w-20 h-20 rounded-2xl bg-black/55 border border-emerald-400/35 flex items-center justify-center">
                <svg viewBox="0 0 90 80" className="w-16 h-16">
                  <polygon points="45,12 12,68 78,68" fill="#544536" stroke="#c9a66b" strokeWidth="2" />
                  <polygon points="45,28 32,68 58,68" fill="#1c1612" />
                  <path d="M18 68 Q15 54 22 48 Q29 56 24 68 Z" fill="#ff8438" className="animate-pulse" />
                </svg>
              </div>
              <span className="mt-1 text-[9px] font-bold text-emerald-300">大本营休整</span>
            </div>
          ) : state.phase === 'tracking' ? (
            <div className="flex flex-col items-center">
              <SeikretIcon className="w-20 h-20 animate-mh-dash" />
              <span className="mt-1 text-[9px] font-bold text-emerald-300">鹭鹰龙寻迹中</span>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <div className="w-20 h-20 rounded-2xl bg-black/50 border border-[#d6a34a]/35 flex items-center justify-center">
                <svg viewBox="0 0 90 80" className="w-16 h-16">
                  <polygon points="24,68 34,34 48,68" fill={pal.accent} opacity="0.88" stroke="#1b1815" strokeWidth="1.5" />
                  <polygon points="40,68 54,20 68,68" fill="#f7e2a8" opacity="0.95" stroke="#1b1815" strokeWidth="1.5" />
                  <circle cx="54" cy="20" r="4" fill="#fff8d6" className="animate-pulse" />
                </svg>
              </div>
              <span className="mt-1 text-[9px] font-bold text-[#f2c97d]">荒野采集脉</span>
            </div>
          )}
        </div>
      </div>

      {/* Floating Combat Numbers Layer (z-30 cleanly above badges, staggered vertically) */}
      <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
        {floatingDamages.map((fd, idx) => (
          <div
            key={fd.id}
            className="animate-dmg-float absolute flex flex-col items-center"
            style={{
              top: `${32 + (idx % 3) * 11}%`,
              left: fd.isIncoming || fd.isHeal ? '36%' : `${Math.max(58, Math.min(86, fd.xPct))}%`,
            }}
          >
            {fd.label && (
              <span
                className={`text-[9px] font-bold px-1 rounded whitespace-nowrap ${
                  fd.isFocusStrike
                    ? 'bg-rose-600/95 text-amber-100'
                    : fd.isFlayerPop
                      ? 'bg-purple-600/95 text-purple-100'
                      : fd.isBigAttack
                        ? 'bg-rose-700 text-white'
                        : fd.isHeal
                          ? 'text-emerald-300'
                          : fd.isSos
                            ? 'bg-amber-400/90 text-[#180f03]'
                            : fd.isNpc
                              ? 'text-sky-300'
                              : 'text-amber-200'
                }`}
              >
                {fd.label}
              </span>
            )}
            <span
              className={`font-black tabular-nums drop-shadow-[0_2px_5px_rgba(0,0,0,0.95)] ${
                fd.isFocusStrike || fd.isFlayerPop
                  ? 'text-2xl text-[#ffdf7e]'
                  : fd.isSos
                    ? 'text-lg text-[#ffe082]'
                    : fd.isBigAttack
                    ? 'text-xl text-rose-400'
                    : fd.isHeal
                      ? 'text-sm text-emerald-400'
                      : fd.isIncoming
                        ? 'text-sm text-rose-400'
                        : fd.isNpc
                          ? 'text-sm text-sky-300'
                          : fd.isCrit
                            ? 'text-lg text-[#f7cf6a]'
                            : 'text-sm text-[#fff6e3]'
              }`}
            >
              {fd.value}
              {fd.isCrit && !fd.isFocusStrike && !fd.isFlayerPop ? '!' : ''}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
