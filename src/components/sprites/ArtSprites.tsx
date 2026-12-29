import {
  hasPortrait,
  HUNTER_SET_IMAGES,
  MONSTER_ICON_SPRITES,
  NPC_PORTRAIT_IMAGES,
  PALICO_SPRITE,
  SEIKRET_SPRITE,
  type SpriteCell,
} from '../../data/visuals';
import { HunterModel } from './HunterModel';
import type { Loadout, NpcId } from '../../types/game';

interface SpriteBoxProps {
  sprite: SpriteCell;
  className?: string;
  alt?: string;
}

function SpriteQuad({ sprite, className = 'w-12 h-12', alt }: SpriteBoxProps) {
  return (
    <div
      role="img"
      aria-label={alt}
      className={`${className} bg-no-repeat shrink-0`}
      style={{
        backgroundImage: `url(${sprite.sheet})`,
        backgroundSize: '200% 200%',
        backgroundPosition: sprite.pos,
      }}
    />
  );
}

interface MonsterIconProps {
  monsterId: string;
  className?: string;
  tempered?: boolean;
  enraged?: boolean;
  dying?: boolean;
  stunned?: boolean;
  paralyzed?: boolean;
  poisoned?: boolean;
  sleeping?: boolean;
  woundRatio?: number;
  partBroken?: boolean;
  tailSevered?: boolean;
  animClass?: string;
}

/**
 * Monster Hunter Wilds Tribal Guild Monster Emblem Icon
 */
export function MonsterIcon({
  monsterId,
  className = 'w-24 h-24',
  tempered = false,
  enraged = false,
  dying = false,
  stunned = false,
  paralyzed = false,
  poisoned = false,
  sleeping = false,
  woundRatio = 0,
  partBroken = false,
  tailSevered = false,
  animClass = '',
}: MonsterIconProps) {
  const sprite = MONSTER_ICON_SPRITES[monsterId] ?? MONSTER_ICON_SPRITES.chatacabra;

  const frameBorder = tempered
    ? 'border-purple-400/80 shadow-[0_0_20px_rgba(192,132,252,0.45)]'
    : enraged
      ? 'border-rose-500/85 shadow-[0_0_18px_rgba(244,63,94,0.45)]'
      : 'border-[#d6a34a]/50 shadow-[0_6px_16px_rgba(0,0,0,0.55)]';

  return (
    <div
      className={`relative rounded-2xl overflow-hidden border-2 bg-[#101217] ${frameBorder} ${className} ${animClass} select-none`}
    >
      <SpriteQuad sprite={sprite} className="w-full h-full" alt={monsterId} />

      {/* Tempered Metallic Violet Sheen */}
      {tempered && (
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-purple-600/20 via-transparent to-fuchsia-400/20" />
      )}

      {/* Enrage Red Pulse Rim */}
      {enraged && (
        <div className="pointer-events-none absolute inset-0 ring-2 ring-inset ring-rose-500/70 animate-pulse" />
      )}

      {/* Status Ailment Visual Tints */}
      {poisoned && (
        <div className="pointer-events-none absolute inset-0 bg-purple-600/20 ring-2 ring-inset ring-purple-400/75" />
      )}
      {paralyzed && (
        <div className="pointer-events-none absolute inset-0 bg-yellow-400/20 ring-2 ring-inset ring-yellow-300/85 animate-pulse" />
      )}
      {sleeping && (
        <div className="pointer-events-none absolute inset-0 bg-sky-500/22 ring-2 ring-inset ring-sky-300/80" />
      )}

      {/* Classic MH Dying Skull Badge (<=20% HP) */}
      {dying && (
        <span className="pointer-events-none absolute top-1 right-1 px-1 py-[1px] rounded bg-rose-950/90 border border-rose-400/80 text-[8px] font-black text-rose-200 animate-pulse shadow">
          💀濒死
        </span>
      )}

      {/* MH Wilds Glowing Red Wound Mark */}
      {woundRatio > 0.3 && (
        <div
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
          style={{ opacity: Math.min(0.95, woundRatio) }}
        >
          <div className="w-7 h-7 rounded-full bg-rose-500/35 blur-xs flex items-center justify-center">
            <span className="text-rose-400 font-black text-base drop-shadow-[0_0_6px_#ff2a4b]">✕</span>
          </div>
        </div>
      )}

      {/* Status Badges Overlay */}
      <div className="pointer-events-none absolute bottom-1 inset-x-1 flex items-center justify-center gap-0.5 flex-wrap">
        {stunned && (
          <span className="px-1 py-[1px] rounded bg-yellow-400/90 text-[#1c1403] text-[8px] font-black">
            KO气绝
          </span>
        )}
        {paralyzed && (
          <span className="px-1 py-[1px] rounded bg-amber-300/95 text-[#1a1102] text-[8px] font-black">
            ⚡麻痹
          </span>
        )}
        {poisoned && (
          <span className="px-1 py-[1px] rounded bg-purple-400/95 text-[#180a26] text-[8px] font-black">
            ☠剧毒
          </span>
        )}
        {sleeping && (
          <span className="px-1 py-[1px] rounded bg-sky-300/95 text-[#081726] text-[8px] font-black">
            💤2×眠斩
          </span>
        )}
        {tailSevered && (
          <span className="px-1 py-[1px] rounded bg-amber-400/90 text-[#1a1203] text-[8px] font-black">
            已断尾
          </span>
        )}
        {partBroken && (
          <span className="px-1 py-[1px] rounded bg-emerald-400/90 text-[#071f12] text-[8px] font-black">
            已破位
          </span>
        )}
      </div>
    </div>
  );
}

export function PalicoIcon({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <div
      className={`rounded-xl overflow-hidden border border-amber-400/45 bg-[#101217] ${className} shrink-0`}
    >
      <SpriteQuad sprite={PALICO_SPRITE} className="w-full h-full" alt="随从艾露猫" />
    </div>
  );
}

export function SeikretIcon({ className = 'w-16 h-16' }: { className?: string }) {
  return (
    <div
      className={`rounded-2xl overflow-hidden border border-emerald-400/45 bg-[#101217] shadow-lg ${className} shrink-0`}
    >
      <SpriteQuad sprite={SEIKRET_SPRITE} className="w-full h-full" alt="鹭鹰龙" />
    </div>
  );
}

interface HunterPortraitProps {
  setKey?: string;
  loadout?: Loadout;
  battleWeaponArt?: boolean;
  animClass?: string;
  className?: string;
  enhanceLevel?: number;
  redHpActive?: boolean;
  frenzyOvercome?: boolean;
}

/**
 * High-craft Monster Hunter Wilds full-body Hunter illustration reflecting equipped armor set
 * (or 14-class weapon combat stance portrait when `battleWeaponArt` is true on BattleStage).
 */
export function HunterPortrait({
  setKey = 'hope',
  loadout,
  battleWeaponArt = false,
  animClass = 'animate-mh-breathe',
  className = 'w-28 h-28',
  enhanceLevel = 0,
  redHpActive = false,
  frenzyOvercome = false,
}: HunterPortraitProps) {
  const src = HUNTER_SET_IMAGES[hasPortrait(setKey) ? setKey : 'hope'];
  const ringStyle = frenzyOvercome
    ? 'ring-2 ring-purple-400/70 shadow-[0_0_16px_rgba(192,132,252,0.45)]'
    : redHpActive
      ? 'ring-2 ring-orange-500/70 shadow-[0_0_16px_rgba(249,115,22,0.45)]'
      : 'ring-1 ring-[#d6a34a]/40';

  return (
    <div
      className={`relative rounded-2xl overflow-hidden bg-[#101217] ${ringStyle} ${className} ${animClass} select-none shrink-0`}
    >
      {loadout ? <HunterModel loadout={loadout} mode={battleWeaponArt ? 'weapon' : 'armor'} /> : <img
        src={src}
        alt="支援猎人立绘"
        className="w-full h-full object-cover object-top"
        draggable={false}
      />}
      {enhanceLevel > 0 && (
        <span className="absolute top-1 right-1 px-1 py-[1px] rounded bg-black/75 border border-[#f2c97d]/50 text-[8px] font-black text-[#ffe082]">
          +{enhanceLevel}
        </span>
      )}
    </div>
  );
}

interface NpcPortraitProps {
  npcId: NpcId;
  animClass?: string;
  className?: string;
  skillActive?: boolean;
}

/**
 * Canonical fixed-state Monster Hunter Wilds Support Hunter illustration.
 */
export function NpcPortrait({
  npcId,
  animClass = 'animate-mh-breathe',
  className = 'w-16 h-16',
  skillActive = false,
}: NpcPortraitProps) {
  const info = NPC_PORTRAIT_IMAGES[npcId];
  return (
    <div
      className={`relative rounded-2xl overflow-hidden bg-[#101217] border ${
        skillActive
          ? 'border-sky-300 shadow-[0_0_18px_rgba(125,211,252,0.65)]'
          : 'border-sky-400/35'
      } ${className} ${animClass} select-none shrink-0`}
    >
      <img
        src={info.image}
        alt={npcId}
        className="w-full h-full object-cover object-top"
        draggable={false}
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-4 bg-gradient-to-t from-black/75 to-transparent" />
    </div>
  );
}
