import { artianReady, bestAvailable, gearStatus } from '../engine/gearAvailability';
import { EquipmentPreview } from './EquipmentPreview';
import { ArtianForgePanel } from './ArtianForgePanel';
import { CharmMeldingPanel } from './CharmMeldingPanel';
import { currentLoadout } from '../engine/hunterAppearance';
import { SERIES } from '../data/weaponSeries';
import { Eye, ArrowUpCircle, BookOpen, Bookmark, Check, Cog, Crown, Gem, GitBranch, Hammer, Lock, Save, Shield, Sparkles, Swords, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  ARMOR_LIST,
  ARMORS,
  DAMAGE_TYPE_META,
  WEAPON_LIST,
  WEAPON_TYPE_META,
} from '../data/equipment';
import { DECORATION_LIST, DECORATIONS } from '../data/decorations';
import { MONSTERS } from '../data/monsters';
import { MATERIALS } from '../data/materials';
import { SET_BONUSES, SKILLS } from '../data/skills';
import { SET_ACCENT_COLOR, WEAPON_HUNTER_IMAGES } from '../data/visuals';
import { WEAPON_BUILD_GUIDES, WEAPON_MECHANICS } from '../data/weaponBuilds';
import { canAfford } from '../engine/actions';
import { resolveWeapon, type ArtianAffinityTrait } from '../engine/artian';
import { resolveArmor, type CharmMeldingTier } from '../engine/charms';
import { computeReactionRates } from '../engine/tactics';
import { computeWeaponTalentEffects, getWeaponMasteryProgress } from '../engine/weaponTalents';
import { META_BUILD_TEMPLATES, type SmartLoadoutMode } from '../engine/loadouts';
import {
  armorDefenseBonus,
  armorEnhanceCost,
  availableDecorationCount,
  computeHunterStats, ELEMENT_META, isHighRankUnlocked, matchText, targetDps,
  SHARPNESS_META,
  STATUS_META,
  weaponEnhanceCost,
} from '../engine/stats';
import type { ArmorSlot, GameState, GearRank, HunterDerivedStats, SkillId, WeaponType } from '../types/game';
import { HunterPortrait } from './sprites/ArtSprites';
import { WEAPON_SHOWCASE } from './sprites/WeaponVfx';

interface ForgeTabProps {
  state: GameState;
  stats: HunterDerivedStats;
  onCraftOrEquipWeapon: (weaponId: string) => void;
  onEnhanceWeapon: (weaponId: string) => void;
  onEnhanceArmor: (armorId: string) => void;
  onCraftDecoration: (decoId: string) => void;
  onSocketDecoration: (armorId: string, slotIndex: number, decoId: string | null) => void;
  onUnequip: (slot: ArmorSlot) => void;
  onCraftOrEquipArmor: (armorId: string) => void;
  onSaveLoadout: (name: string, overwriteId?: string) => void;
  onApplyLoadout: (loadoutId: string) => void;
  onDeleteLoadout: (loadoutId: string) => void;
  onApplyRecommended: (
    mode: SmartLoadoutMode,
    options?: { lockCharmId?: string | null; keepWeapon?: boolean }
  ) => void;
  onAutoSocketDecorations: () => void;
  onOpenSkillPlanner: () => void;
  onApplyMetaTemplate: (templateId: string) => void;
  onCraftArtian: (
    type: WeaponType,
    trait: ArtianAffinityTrait,
    basePartBonus: 'attack' | 'affinity',
    customName?: string
  ) => void;
  onReinforceArtian: (artianId: string) => void;
  onResetArtianRolls: (artianId: string) => void;
  onDismantleArtian: (artianId: string) => void;
  onSocketWeaponDecoration: (weaponId: string, slotIndex: number, decoId: string | null) => void;
  onMeldCharms: (tier: CharmMeldingTier, count: 1 | 5) => void;
  onToggleCharmLock: (charmId: string) => void;
  onDismantleCharm: (charmId: string) => void;
  onDismantleUnlockedCharms: () => void;
  onOpenTalentTree: (weaponType: WeaponType) => void;
  onInspectMaterial: (materialId: string, neededQty?: number) => void;
}

const SLOT_LABELS: Record<ArmorSlot, string> = {
  helm: '头部',
  chest: '胸甲',
  arms: '腕甲',
  waist: '腰甲',
  legs: '腿甲',
  charm: '护石',
};

const SLOT_ICON: Record<1 | 2 | 3, string> = { 1: '①', 2: '②', 3: '③' };

type RarityTierFilter = 'all' | 'r12' | 'r3' | 'r4' | 'r5' | 'r6';

const RARITY_COLOR: Record<number, string> = {
  1: '#cbd5e1',
  2: '#86efac',
  3: '#60a5fa',
  4: '#2dd4bf',
  5: '#fbbf24',
  6: '#c084fc',
  7: '#f472b6',
  8: '#fde047',
};

function matchesRarityTier(rarity: number, tier: RarityTierFilter): boolean {
  if (tier === 'all') return true;
  if (tier === 'r12') return rarity <= 2;
  if (tier === 'r3') return rarity === 3;
  if (tier === 'r4') return rarity === 4;
  if (tier === 'r5') return rarity === 5;
  return rarity >= 6;
}

function rarityToTier(rarity: number): RarityTierFilter {
  if (rarity >= 6) return 'r6';
  if (rarity === 5) return 'r5';
  if (rarity === 4) return 'r4';
  if (rarity === 3) return 'r3';
  return 'r12';
}

export function ForgeTab({
  state,
  stats,
  onCraftOrEquipWeapon,
  onEnhanceWeapon,
  onEnhanceArmor,
  onCraftDecoration,
  onSocketDecoration,
  onUnequip,
  onCraftOrEquipArmor,
  onSaveLoadout,
  onApplyLoadout,
  onDeleteLoadout,
  onApplyRecommended,
  onAutoSocketDecorations,
  onOpenSkillPlanner,
  onApplyMetaTemplate,
  onCraftArtian,
  onReinforceArtian,
  onResetArtianRolls,
  onDismantleArtian,
  onSocketWeaponDecoration,
  onMeldCharms,
  onToggleCharmLock,
  onDismantleCharm,
  onDismantleUnlockedCharms,
  onOpenTalentTree,
  onInspectMaterial,
}: ForgeTabProps) {
  const [subTab, setSubTab] = useState<'weapons' | 'armors' | 'artian' | 'decorations'>('armors');
  const [alchemySubTab, setAlchemySubTab] = useState<'charms' | 'decos'>('charms');
  const [weaponFilter, setWeaponFilter] = useState<WeaponType>(
    () => resolveWeapon(state, state.equippedWeaponId).type
  );
  const [armorFilter, setArmorFilter] = useState<ArmorSlot>('helm');
  const [decoTierFilter, setDecoTierFilter] = useState<0 | 1 | 2 | 3>(0);
  const [activeSocket, setActiveSocket] = useState<{ armorId: string; slotIndex: number } | null>(null);
  const [selectedSkill, setSelectedSkill] = useState<SkillId | null>(null);
  const [showBuildGuides, setShowBuildGuides] = useState(false);
  const [portraitView, setPortraitView] = useState<'auto' | 'weapon' | 'armor'>('auto');
  const showWeaponPose =
    portraitView === 'weapon' ||
    (portraitView === 'auto' && (subTab === 'weapons' || subTab === 'artian'));
  const [showLoadoutDrawer, setShowLoadoutDrawer] = useState(false);
  const [loadoutTab, setLoadoutTab] = useState<'saved' | 'meta'>('saved');
  const [draftLoadoutName, setDraftLoadoutName] = useState('');

  const [preview, setPreview] = useState<string | null>(null);
  const [series, setSeries] = useState('all');
  const highRankUnlocked = isHighRankUnlocked(state);
  const [manualRank, setManualRank] = useState<GearRank | null>(null);
  const [craftOnly, setCraftOnly] = useState(false);
  const [manualRarityTier, setManualRarityTier] = useState<RarityTierFilter | null>(null);
  const [ownedOnly, setOwnedOnly] = useState(false);
  const [limit, setLimit] = useState(30);
  const activeSkills = (Object.entries(stats.skills) as Array<[SkillId, number]>).filter(
    ([, lv]) => lv > 0
  );

  const eligible = (item: (typeof WEAPON_LIST)[number] | (typeof ARMOR_LIST)[number]) => {
    const status = gearStatus(state, item);
    return ownedOnly ? status === 'owned' : !craftOnly || status === 'craft';
  };
  const weapons = WEAPON_LIST.filter(w => w.type === weaponFilter && (series === 'all' || series === w.series) && eligible(w));
  const armors = ARMOR_LIST.filter(a => a.slot === armorFilter && (series === 'all' || series === a.setKey) && eligible(a));
  const availableGear = bestAvailable(state, subTab === 'weapons' ? weapons : armors, manualRank);
  const effectiveRank = manualRank ?? availableGear?.rank ?? 'low';
  const baseRankWeapons = weapons.filter(w => w.rank === effectiveRank);
  const baseRankArmors = armors.filter(a => a.rank === effectiveRank);
  const tierSourceList = subTab === 'weapons' ? baseRankWeapons : baseRankArmors;
  const autoRarityTier = availableGear ? rarityToTier(availableGear.rarity) : 'all';
  const rarityTier: RarityTierFilter = manualRarityTier ?? autoRarityTier;

  const sortGearTopUnlocked = <T extends (typeof WEAPON_LIST)[number] | (typeof ARMOR_LIST)[number]>(
    list: T[],
    tiePower: (item: T) => number
  ): T[] =>
    [...list].sort((a, b) => {
      const order = { craft: 0, owned: 1, missing: 2, locked: 3 };
      const diff = order[gearStatus(state, a)] - order[gearStatus(state, b)];
      if (diff) return diff;
      const aUnlocked = state.hr >= a.unlockHr;
      const bUnlocked = state.hr >= b.unlockHr;
      if (aUnlocked !== bUnlocked) return aUnlocked ? -1 : 1;
      if (aUnlocked) {
        return b.rarity - a.rarity || b.unlockHr - a.unlockHr || tiePower(b) - tiePower(a);
      }
      return a.unlockHr - b.unlockHr || a.rarity - b.rarity || tiePower(a) - tiePower(b);
    });

  const filteredWeapons = sortGearTopUnlocked(
    baseRankWeapons.filter(w => matchesRarityTier(w.rarity, rarityTier)),
    w => w.trueRaw
  );
  const filteredArmors = sortGearTopUnlocked(
    baseRankArmors.filter(a => matchesRarityTier(a.rarity, rarityTier)),
    a => a.defense
  );
  const rarityTierOptions: Array<{ id: RarityTierFilter; label: string; color: string }> =
    effectiveRank === 'high'
      ? [
          { id: 'r6', label: 'R6 终局', color: RARITY_COLOR[6] },
          { id: 'r5', label: 'R5 进阶', color: RARITY_COLOR[5] },
          { id: 'r4', label: 'R4 初阶', color: RARITY_COLOR[4] },
          { id: 'all', label: '全部', color: '#f6d99a' },
        ]
      : [
          { id: 'r6', label: 'R6', color: RARITY_COLOR[6] },
          { id: 'r5', label: 'R5', color: RARITY_COLOR[5] },
          { id: 'r4', label: 'R4', color: RARITY_COLOR[4] },
          { id: 'r3', label: 'R3', color: RARITY_COLOR[3] },
          { id: 'r12', label: 'R1-2', color: RARITY_COLOR[2] },
          { id: 'all', label: '全部', color: '#f6d99a' },
        ];
  const filteredDecos = DECORATION_LIST.filter(
    (d) => (decoTierFilter === 0 || d.slotSize === decoTierFilter) && (!ownedOnly || (state.ownedDecorations?.[d.id] ?? 0) > 0)
  );
  const count =
    subTab === 'weapons'
      ? filteredWeapons.length
      : subTab === 'armors'
        ? filteredArmors.length
        : filteredDecos.length;
  const tryOn = (id: string) => <button type="button" onClick={() => setPreview(id)}
    className="flex items-center gap-1 mt-1 px-2 py-1.5 text-xs text-[#f4d38e]">
    <Eye size={14} />试穿
  </button>;
  const equippedWeapon = resolveWeapon(state, state.equippedWeaponId);
  const enhanceLv = state.weaponEnhanceLevels[equippedWeapon.id] ?? 0;
  const target = state.combat ? MONSTERS[state.combat.monsterId] : state.mode === 'hunt' ? MONSTERS[state.targetMonsterId] : null;
  const best = target && WEAPON_LIST.filter(w => w.type === equippedWeapon.type &&
    ['owned', 'craft'].includes(gearStatus(state, w)))
    .map(w => ({ weapon: w, dps: targetDps(computeHunterStats({ ...state, equippedWeaponId: w.id }), target) }))
    .sort((a, b) => b.dps - a.dps)[0];
  const weaponMech = WEAPON_MECHANICS[equippedWeapon.type];
  const weaponGuides = WEAPON_BUILD_GUIDES[equippedWeapon.type];
  const weaponMastery = getWeaponMasteryProgress(state, equippedWeapon.type);
  const weaponTalentInfo = computeWeaponTalentEffects(state, equippedWeapon.type);
  const hasWindSet = stats.activeSetBonuses.some((s) => s.id === 'hirabami' && s.pieces >= 4);
  const reactionRates = computeReactionRates(state, equippedWeapon.type, hasWindSet);

  const summarizeDecoSkills = (decoIds: Array<string | null> | undefined): string[] => {
    if (!decoIds || decoIds.length === 0) return [];
    const counts = new Map<string, number>();
    for (const did of decoIds) {
      if (!did) continue;
      const d = DECORATIONS[did];
      if (!d) continue;
      const skName = SKILLS[d.skillId]?.name ?? d.name;
      counts.set(skName, (counts.get(skName) ?? 0) + d.skillLevel);
    }
    return Array.from(counts.entries()).map(([name, lv]) => `${name}+${lv}`);
  };

  const equippedWeaponDecoSkills = summarizeDecoSkills(state.weaponDecorations?.[equippedWeapon.id]);

  const renderSlotChip = (slot: ArmorSlot) => {
    const id = state.equippedArmor[slot];
    const item = resolveArmor(state, id);
    const armEnh = item && item.slot !== 'charm' ? (state.armorEnhanceLevels?.[item.id] ?? 0) : 0;
    const totalDef = item ? item.defense + (item.slot !== 'charm' ? armorDefenseBonus(item.rarity, armEnh) : 0) : 0;
    const socketSkills = item ? summarizeDecoSkills(state.armorDecorations?.[item.id]) : [];
    const accent = item ? (SET_ACCENT_COLOR[item.setKey] ?? '#d6a34a') : '#524e47';
    return (
      <button
        key={slot}
        type="button"
        onClick={() => {
          setSubTab('armors'); setManualRarityTier(null);
          setArmorFilter(slot); setManualRarityTier(null);
          setSeries('all');
          setLimit(15);
        }}
        className="w-full p-1.5 rounded-xl bg-black/45 border text-left transition active:scale-95"
        style={{ borderColor: `${accent}55` }}
      >
        <div className="flex items-center justify-between text-[9px]">
          <span className="font-bold" style={{ color: accent }}>
            {SLOT_LABELS[slot]}
            {armEnh > 0 ? `+${armEnh}` : ''}
          </span>
          <span className="text-[#8e887b] tabular-nums">
            {item ? `防${totalDef}` : '--'}
          </span>
        </div>
        <div className="text-[10px] font-semibold text-[#eee5d2] truncate mt-0.5">
          {item ? item.name.replace('α', '') : '未穿戴'}
        </div>
        {socketSkills.length > 0 && (
          <div
            className="text-[8px] font-bold text-sky-300 truncate mt-0.5 leading-tight"
            title={`已嵌技能：${socketSkills.join(' · ')}`}
          >
            💎 {socketSkills.join('·')}
          </div>
        )}
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-3 p-3 pb-4">
      {/* AAA 5-Slot MH Wilds Equipment Paper-Doll & Active Build Archetype */}
      <section className="guild-card-active rounded-2xl p-3">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span
            className="px-2 py-0.5 rounded-lg text-[10px] font-extrabold flex items-center gap-1"
            style={{
              color: stats.archetype.badgeColor,
              backgroundColor: `${stats.archetype.badgeColor}20`,
              border: `1px solid ${stats.archetype.badgeColor}55`,
            }}
          >
            <Crown className="w-3 h-3" />
            {stats.archetype.name}
          </span>
          <span className="text-xs font-black text-[#f2c97d] tabular-nums">
            {target ? targetDps(stats, target) : stats.estimatedDps} DPS
          </span>
        </div>

        <p className="text-[10px] text-[#b4aca0] mb-1 leading-snug">
          {stats.archetype.summary}
          {target && <span className="mt-1 block text-[11px] leading-5 text-[#efc779]">
            {target.name} · {matchText(target, equippedWeapon.element, equippedWeapon.status)}
            {best && best.dps > targetDps(stats, target) && <span className="block text-[#9ddac6]">
              同类推荐：{best.weapon.name} · {best.dps} DPS{!state.ownedWeaponIds.includes(best.weapon.id) && '（可锻造）'}
            </span>}
          </span>}
        </p>

        {/* Equipped Weapon Exclusive Mechanic + Build Guides Drawer Toggle */}
        <div className="mb-2.5 p-2 rounded-xl bg-black/40 border border-[#d6a34a]/22">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] font-extrabold text-[#f5d896] truncate flex items-center gap-1.5">
                <span className="truncate">{WEAPON_TYPE_META[equippedWeapon.type].name}：{weaponMech.mechanicName}</span>
                <span
                  className="px-1.5 py-[0.5px] rounded text-[8px] font-black shrink-0"
                  style={{
                    color: weaponTalentInfo.styleColor,
                    backgroundColor: `${weaponTalentInfo.styleColor}22`,
                  }}
                >
                  {weaponTalentInfo.styleName}
                </span>
              </div>
              <div className="text-[9px] text-[#a8a194] truncate mt-0.5">
                武器奥义：<span style={{ color: WEAPON_SHOWCASE[equippedWeapon.type].accent }}>{WEAPON_SHOWCASE[equippedWeapon.type].signatureTagline}</span>
              </div>
              <div className="mt-1 flex items-center gap-1.5 flex-wrap text-[8.5px] tabular-nums">
                <span className="px-1.5 py-[0.5px] rounded bg-amber-500/15 border border-amber-400/35 text-amber-200 font-bold">
                  ⚡{reactionRates.nativeLabel} {reactionRates.totalNativePct}%
                </span>
                <span className="text-[#9b9589]">翻滚 {reactionRates.dodgePct}%</span>
                {reactionRates.counterDmgMultPct > 100 && (
                  <span className="text-rose-300 font-bold">反伤 {reactionRates.counterDmgMultPct}%</span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => onOpenTalentTree(equippedWeapon.type)}
                className="px-2 py-1 rounded-lg bg-gradient-to-r from-emerald-500/25 to-purple-500/25 border border-emerald-400/55 text-[10px] font-extrabold text-emerald-200 flex items-center gap-1 active:scale-95"
              >
                <GitBranch className="w-3 h-3" />
                天赋树
                {weaponMastery.availablePoints > 0 && (
                  <span className="px-1 rounded bg-amber-400 text-[#181004] text-[8px] font-black">
                    +{weaponMastery.availablePoints}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowBuildGuides((v) => !v)}
                className="px-2 py-1 rounded-lg bg-[#d6a34a]/20 border border-[#d6a34a]/45 text-[10px] font-bold text-[#f6d99a] flex items-center gap-1 active:scale-95"
              >
                <BookOpen className="w-3 h-3" />
                {showBuildGuides ? '收起' : '攻略'}
              </button>
            </div>
          </div>

          {showBuildGuides && (
            <div className="mt-2 pt-2 border-t border-white/8 flex flex-col gap-2">
              <div className="text-[10px] text-[#cfc7b8] leading-snug">{weaponMech.shortDesc}</div>
              {weaponGuides.map((guide) => (
                <div
                  key={guide.id}
                  className="p-2 rounded-xl bg-[#15171e] border text-[10px]"
                  style={{ borderColor: `${guide.badgeColor}45` }}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-extrabold" style={{ color: guide.badgeColor }}>
                      {guide.name}
                    </span>
                    <span className="text-[9px] text-[#9b9589]">{guide.tag}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {guide.coreSkills.map((sk) => (
                      <span
                        key={sk}
                        className="px-1.5 py-[1px] rounded bg-white/8 text-[9px] text-[#eee5d2]"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                  <div className="mt-1 text-[9px] text-[#dfd5c1]">
                    推荐配装：{guide.recommendedGear}
                  </div>
                  <div className="mt-0.5 text-[9px] text-[#9c9588] leading-snug">
                    {guide.damageSignature}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 5-Slot Anatomical Equipment Showcase around High-Craft Hunter Illustration */}
        <div className="grid grid-cols-[1fr_42%_1fr] gap-1.5 items-center mb-2.5">
          {/* Left Anatomical Column: Helm / Chest / Arms */}
          <div className="min-w-0 flex flex-col gap-1.5">
            {renderSlotChip('helm')}
            {renderSlotChip('chest')}
            {renderSlotChip('arms')}
          </div>

          {/* Center: Dynamic Hunter Portrait (Auto-switches to Weapon Pose in Weapon Forge, Armor Model in Armor Forge) */}
          <div className="min-w-0 flex flex-col items-center">
            <div className="relative w-full">
              <HunterPortrait
                loadout={currentLoadout(state)}
                battleWeaponArt={showWeaponPose}
                enhanceLevel={enhanceLv}
                className="w-full aspect-[4/5]"
              />
              <button
                type="button"
                onClick={() => setPortraitView(showWeaponPose ? 'armor' : 'weapon')}
                className="absolute top-1 left-1 px-1.5 py-[1px] rounded bg-black/75 border border-white/15 text-[8px] font-bold text-[#e7decb] active:scale-95"
              >
                {showWeaponPose ? '切防具' : '切武器'}
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                if (equippedWeapon.isArtian) {
                  setSubTab('artian'); setManualRarityTier(null);
                } else {
                  setSubTab('weapons'); setManualRarityTier(null);
                  setWeaponFilter(equippedWeapon.type); setManualRarityTier(null);
                  setLimit(15);
                }
              }}
              className="mt-1.5 w-full p-1 rounded-xl bg-black/55 border border-[#d6a34a]/45 flex items-center gap-1.5 text-left active:scale-95 transition"
            >
              <img
                src={WEAPON_HUNTER_IMAGES[equippedWeapon.type]}
                alt={equippedWeapon.name}
                className="w-7 h-7 rounded-lg object-cover border border-[#d6a34a]/35 shrink-0"
                draggable={false}
              />
              <div className="min-w-0 flex-1">
                <div className="text-[9px] font-extrabold text-[#f6d99a] truncate leading-tight">
                  {equippedWeapon.isArtian ? `⚙ ${equippedWeapon.name}` : equippedWeapon.name}
                </div>
                <div className="text-[8px] text-[#a8a194] truncate leading-tight">
                  {equippedWeapon.isArtian ? 'R8机械' : WEAPON_TYPE_META[equippedWeapon.type].name} · {SHARPNESS_META[equippedWeapon.sharpness].label}
                </div>
                {equippedWeaponDecoSkills.length > 0 && (
                  <div
                    className="text-[7.5px] font-bold text-sky-300 truncate leading-tight mt-0.5"
                    title={`武器嵌石技能：${equippedWeaponDecoSkills.join(' · ')}`}
                  >
                    💎 {equippedWeaponDecoSkills.join('·')}
                  </div>
                )}
              </div>
            </button>
          </div>

          {/* Right Anatomical Column: Waist / Legs / Charm */}
          <div className="min-w-0 flex flex-col gap-1.5">
            {renderSlotChip('waist')}
            {renderSlotChip('legs')}
            {renderSlotChip('charm')}
          </div>
        </div>

        {/* Datamined Core Stats Strip */}
        <div className="grid grid-cols-4 gap-1.5 text-center">
          <div className="p-1.5 rounded-xl bg-black/40 border border-white/5">
            <div className="text-[9px] text-[#9b9589]">真实面板</div>
            <div className="text-xs font-bold text-[#f4ead6] tabular-nums">{stats.trueRaw}</div>
          </div>
          <div className="p-1.5 rounded-xl bg-black/40 border border-white/5">
            <div className="text-[9px] text-[#9b9589]">属性/异常</div>
            <div
              className="text-xs font-bold tabular-nums"
              style={{
                color:
                  stats.status !== 'none' && stats.statusValue > 0
                    ? STATUS_META[stats.status].color
                    : ELEMENT_META[stats.element].color,
              }}
            >
              {stats.status !== 'none' && stats.statusValue > 0
                ? `${STATUS_META[stats.status].icon}${STATUS_META[stats.status].label}${stats.statusValue}`
                : stats.elementValue > 0
                  ? `${ELEMENT_META[stats.element].label}${stats.elementValue}`
                  : `${stats.critMultiplier.toFixed(2)}x`}
            </div>
          </div>
          <div className="p-1.5 rounded-xl bg-black/40 border border-white/5">
            <div className="text-[9px] text-[#9b9589]">常驻/弱点暴</div>
            <div className="text-xs font-bold text-amber-300 tabular-nums">
              {stats.affinity}%/{stats.weaknessAffinity}%
            </div>
          </div>
          <div className="p-1.5 rounded-xl bg-black/40 border border-white/5">
            <div className="text-[9px] text-[#9b9589]">防御 / 体力</div>
            <div className="text-xs font-bold text-emerald-300 tabular-nums">
              {stats.defense}/{stats.maxHp}
            </div>
          </div>
        </div>

        {/* Active Set Bonuses (系列技能) */}
        {stats.activeSetBonuses.length > 0 && (
          <div className="mt-2 flex flex-col gap-1">
            {stats.activeSetBonuses.map((sb) => {
              const def = SET_BONUSES[sb.id];
              return (
                <div
                  key={sb.id}
                  className="px-2 py-1.5 rounded-xl bg-purple-500/12 border border-purple-400/35 text-[10px]"
                >
                  <div className="font-bold text-purple-200 flex items-center justify-between">
                    <span>★ 系列技能：{def.name}</span>
                    <span className="tabular-nums">{sb.pieces} 件已发动</span>
                  </div>
                  <div className="text-[#d4c8e3] mt-0.5 leading-snug">
                    {sb.pieces >= 4 ? def.fourPieceDesc : def.twoPieceDesc}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Active Skills Pips (with overflow indicator!) */}
        <div className="mt-2 flex flex-wrap gap-1">
          {activeSkills.map(([sid, lv]) => {
            const def = SKILLS[sid];
            const isSel = selectedSkill === sid;
            const ov = stats.skillOverflows?.[sid] ?? 0;
            return (
              <button
                key={sid}
                type="button"
                onClick={() => setSelectedSkill(isSel ? null : sid)}
                className={`px-1.5 py-0.5 rounded-lg border text-[10px] flex items-center gap-1 transition ${
                  isSel
                    ? 'bg-[#d6a34a]/25 border-[#f2c97d]/60 text-[#fff0c4]'
                    : ov > 0
                      ? 'bg-orange-500/15 border-orange-400/50 text-orange-100'
                      : 'bg-black/35 border-[#d6a34a]/20 text-[#e4dbc9]'
                }`}
              >
                <span className="font-semibold">{def.name}</span>
                <span className="flex items-center gap-0.5">
                  {Array.from({ length: def.maxLevel }).map((_, i) => (
                    <span
                      key={i}
                      className={`w-1.5 h-1.5 rounded-[2px] ${
                        i < lv ? 'bg-[#f2c97d]' : 'bg-white/15'
                      }`}
                    />
                  ))}
                </span>
                {ov > 0 && (
                  <span className="text-[8.5px] font-black text-orange-300">+{ov}溢</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Live Skill Overflow Warning + 1-Tap Anti-Overflow Rebalance */}
        {(() => {
          const ovEntries = (Object.entries(stats.skillOverflows ?? {}) as Array<[SkillId, number]>).filter(
            ([, n]) => n > 0
          );
          if (ovEntries.length === 0) return null;
          return (
            <div className="mt-2 p-2 rounded-xl bg-orange-950/45 border border-orange-400/45 flex flex-col gap-1.5 text-[10px]">
              <div className="text-orange-200 font-bold leading-snug">
                ⚠ 技能溢出（
                {ovEntries.map(([sid, n]) => `${SKILLS[sid].name}+${n}`).join('、')}
                ）：可一键围绕当前护石防溢出混装或重填宝珠！
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onApplyRecommended('target_dps', {
                      lockCharmId: state.equippedArmor.charm,
                      keepWeapon: true,
                    })
                  }
                  className="py-1 px-2 rounded-lg bg-amber-400/22 border border-amber-400/55 text-amber-200 font-extrabold active:scale-95"
                >
                  ✨ 围绕护石防溢出重配
                </button>
                <button
                  type="button"
                  onClick={onAutoSocketDecorations}
                  className="py-1 px-2 rounded-lg bg-sky-500/20 border border-sky-400/50 text-sky-200 font-extrabold active:scale-95"
                >
                  💎 仅重嵌防溢出珠子
                </button>
              </div>
            </div>
          );
        })()}

        {selectedSkill && (
          <div className="mt-2 p-2 rounded-xl bg-black/45 border border-[#d6a34a]/30 text-[10px] text-[#dfd5c1]">
            <span className="font-bold text-[#f2c97d]">
              {SKILLS[selectedSkill].name} Lv.{stats.skills[selectedSkill] ?? 0}/
              {SKILLS[selectedSkill].maxLevel}：
            </span>
            {
              SKILLS[selectedSkill].levelDescriptions[
                Math.max(0, (stats.skills[selectedSkill] ?? 1) - 1)
              ]
            }
          </div>
        )}
      </section>

      {/* Loadout Presets & Smart Recommended Builds Panel */}
      <section className="guild-card rounded-2xl p-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#f5dfb2]">
            <Bookmark className="w-3.5 h-3.5 text-[#f2c97d]" />
            配装列表 & 一键推荐配装
          </div>
          <button
            type="button"
            onClick={() => setShowLoadoutDrawer((v) => !v)}
            className="px-2 py-0.5 rounded-lg bg-white/8 border border-white/12 text-[10px] font-bold text-[#e7decb] active:scale-95"
          >
            {showLoadoutDrawer
              ? '收起面板 ▲'
              : `展开 (${state.savedLoadouts?.length ?? 0}/8) ▼`}
          </button>
        </div>

        {/* Prominent Desired-Skill Auto-Builder CTA */}
        <button
          type="button"
          onClick={onOpenSkillPlanner}
          className="mt-2 w-full py-2 px-3 rounded-xl bg-gradient-to-r from-[#d6a34a]/28 via-purple-500/25 to-[#d6a34a]/28 border border-[#f2c97d]/60 text-[11px] font-black text-[#fff1cb] flex items-center justify-between gap-2 active:scale-[0.98] transition"
        >
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            🎯 指定技能自动配装（自选技能 + 推荐缺珠炼金）
          </span>
          <span className="text-[10px] text-amber-200 shrink-0">打开 ›</span>
        </button>

        {/* 1-Tap Smart Recommended Builds (auto-packs non-overflowing jewels!) */}
        <div className="mt-1.5 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => onApplyRecommended('stable')}
            className="py-1.5 px-1.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-[10px] font-bold text-amber-200 active:scale-95 transition"
          >
            ⚔ 针对当前怪 · 稳定讨伐
          </button>
          <button
            type="button"
            onClick={onAutoSocketDecorations}
            className="py-1.5 px-1.5 rounded-xl bg-purple-500/16 border border-purple-400/45 text-[10px] font-bold text-purple-200 active:scale-95 transition"
          >
            💎 仅重填防溢出宝珠
          </button>
          <button
            type="button"
            onClick={() => onApplyRecommended('survival')}
            className="py-1.5 px-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-[10px] font-bold text-emerald-200 active:scale-95 transition"
          >
            🛡 防猫车高防
          </button>
          <button
            type="button"
            onClick={() => onApplyRecommended('gather')}
            className="py-1.5 px-1.5 rounded-xl bg-sky-500/15 border border-sky-400/40 text-[10px] font-bold text-sky-200 active:scale-95 transition"
          >
            ⛏ 采集专精
          </button>
        </div>
        <div className="mt-1.5 px-2 py-1 rounded-lg bg-black/35 border border-white/6 text-[9px] text-[#a8a194] leading-snug">
          💡 <span className="text-[#f5dfb2] font-bold">指定技能配装</span>：优先满足技能目标并推荐缺啥珠子；
          <span className="text-amber-200 font-bold">针对当前怪</span>：默认保留武器种类，确认后换装。
        </div>

        {showLoadoutDrawer && (
          <div className="mt-2.5 pt-2 border-t border-white/8 flex flex-col gap-2">
            <div className="grid grid-cols-2 gap-1 p-0.5 rounded-xl bg-black/40 border border-white/6">
              <button
                type="button"
                onClick={() => setLoadoutTab('saved')}
                className={`py-1 rounded-lg text-[10px] font-bold transition ${
                  loadoutTab === 'saved'
                    ? 'bg-[#d6a34a]/25 text-[#f6d99a]'
                    : 'text-[#8e877a]'
                }`}
              >
                我的配装 ({state.savedLoadouts?.length ?? 0}/8)
              </button>
              <button
                type="button"
                onClick={() => setLoadoutTab('meta')}
                className={`py-1 rounded-lg text-[10px] font-bold transition ${
                  loadoutTab === 'meta'
                    ? 'bg-[#d6a34a]/25 text-[#f6d99a]'
                    : 'text-[#8e877a]'
                }`}
              >
                毕业流派推荐 (4)
              </button>
            </div>

            {loadoutTab === 'saved' ? (
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    maxLength={16}
                    value={draftLoadoutName}
                    onChange={(e) => setDraftLoadoutName(e.target.value)}
                    placeholder={`方案名（如：雷属性打波衣）`}
                    className="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl bg-black/45 border border-white/12 text-[11px] text-[#f4ead6] focus:outline-none focus:border-[#f2c97d]"
                  />
                  <button
                    type="button"
                    disabled={(state.savedLoadouts?.length ?? 0) >= 8}
                    onClick={() => {
                      onSaveLoadout(draftLoadoutName || stats.archetype.name.slice(0, 12));
                      setDraftLoadoutName('');
                    }}
                    className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-[#b8822c] to-[#d6a34a] disabled:opacity-40 text-[#141008] text-[10px] font-extrabold flex items-center gap-1 shrink-0 active:scale-95"
                  >
                    <Save className="w-3 h-3" />
                    保存当前
                  </button>
                </div>

                {(state.savedLoadouts?.length ?? 0) === 0 ? (
                  <div className="py-3 text-center text-[10px] text-[#8d867a]">
                    尚未保存自定义配装。搭配好武器与5部位防具后点【保存当前】，日后一键切换！
                  </div>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {state.savedLoadouts.map((lo) => {
                      const loWeapon = resolveWeapon(state, lo.weaponId);
                      const loStats = computeHunterStats({
                        ...state,
                        equippedWeaponId: lo.weaponId,
                        equippedArmor: lo.equippedArmor,
                      });
                      return (
                        <div
                          key={lo.id}
                          className="p-2 rounded-xl bg-black/40 border border-white/8 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-[11px] font-bold text-[#f6ecd7] truncate">
                              {lo.name}
                            </div>
                            <div className="text-[9px] text-[#9b9589] truncate tabular-nums">
                              {loWeapon?.name ?? '武器'} · 防{loStats.defense} · {loStats.estimatedDps} DPS
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => onApplyLoadout(lo.id)}
                              className="px-2 py-1 rounded-lg bg-[#d6a34a]/22 border border-[#d6a34a]/50 text-[10px] font-bold text-[#f6d99a] active:scale-95"
                            >
                              穿戴
                            </button>
                            <button
                              type="button"
                              onClick={() => onSaveLoadout(lo.name, lo.id)}
                              title="用当前装备覆盖此方案"
                              className="px-1.5 py-1 rounded-lg bg-white/8 text-[10px] text-[#cfc7b8] active:scale-95"
                            >
                              覆盖
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteLoadout(lo.id)}
                              aria-label="删除配装"
                              className="p-1 rounded-lg bg-rose-500/15 text-rose-300 active:scale-95"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                {META_BUILD_TEMPLATES.map((tpl) => {
                  const slotIds = Object.values(tpl.armor);
                  const ownedCnt = slotIds.filter((id) => state.ownedArmorIds.includes(id)).length;
                  return (
                    <div
                      key={tpl.id}
                      className="p-2 rounded-xl bg-black/40 border text-[10px]"
                      style={{ borderColor: `${tpl.accentColor}40` }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-extrabold" style={{ color: tpl.accentColor }}>
                              {tpl.name}
                            </span>
                            <span className="px-1 py-[1px] rounded bg-white/8 text-[9px] text-[#d6cebf]">
                              {tpl.tag}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[9px] text-[#a8a194] leading-snug">
                            {tpl.summary}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={ownedCnt === 0}
                          onClick={() => onApplyMetaTemplate(tpl.id)}
                          className="px-2 py-1 rounded-lg bg-[#d6a34a]/22 border border-[#d6a34a]/50 disabled:opacity-40 text-[10px] font-bold text-[#f6d99a] shrink-0 active:scale-95"
                        >
                          {ownedCnt > 0 ? `穿戴(${ownedCnt}/6)` : '未锻造'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Main Sub-tab Switcher */}
      <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl bg-[#14161b] border border-white/6">
        <button
          type="button"
          onClick={() => { setSubTab('armors'); setManualRarityTier(null); }}
          className={`py-2 rounded-xl text-[10px] font-bold flex items-center justify-center gap-1 transition ${
            subTab === 'armors'
              ? 'bg-[#d6a34a]/22 text-[#f6d99a] border border-[#d6a34a]/45'
              : 'text-[#8e877a]'
          }`}
        >
          <Shield className="w-3 h-3" />
          防具
        </button>
        <button
          type="button"
          onClick={() => { setSubTab('weapons'); setManualRarityTier(null); }}
          className={`py-2 rounded-xl text-[10px] font-bold flex items-center justify-center gap-1 transition ${
            subTab === 'weapons'
              ? 'bg-[#d6a34a]/22 text-[#f6d99a] border border-[#d6a34a]/45'
              : 'text-[#8e877a]'
          }`}
        >
          <Swords className="w-3 h-3" />
          武器
        </button>
        <button
          type="button"
          onClick={() => setSubTab('artian')}
          className={`py-2 rounded-xl text-[10px] font-bold flex items-center justify-center gap-1 transition ${
            subTab === 'artian'
              ? 'bg-purple-500/25 text-amber-200 border border-purple-400/55'
              : 'text-purple-300/80'
          }`}
        >
          <Cog className="w-3 h-3" />
          机械R8{artianReady(state) && <span className="text-emerald-300"> · 就绪</span>}
        </button>
        <button
          type="button"
          onClick={() => setSubTab('decorations')}
          className={`py-2 rounded-xl text-[10px] font-bold flex items-center justify-center gap-1 transition ${
            subTab === 'decorations'
              ? 'bg-[#d6a34a]/22 text-[#f6d99a] border border-[#d6a34a]/45'
              : 'text-[#8e877a]'
          }`}
        >
          <Gem className="w-3 h-3" />
          炼金
        </button>
      </div>

      {subTab !== 'decorations' && subTab !== 'artian' && (
        <div className="flex flex-col gap-1.5">
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                { id: 'low', label: '下位装备' },
                { id: 'high', label: highRankUnlocked ? '上位装备 (α)' : '上位装备 (通关白炽龙解锁)' },
              ] as const
            ).map((opt) => {
              const locked = opt.id === 'high' && !highRankUnlocked;
              const active = effectiveRank === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={locked}
                  onClick={() => {
                    setManualRank(opt.id);
                    setManualRarityTier(null);
                    setLimit(30);
                  }}
                  className={`py-1.5 rounded-lg text-[11px] font-bold border transition flex items-center justify-center gap-1 ${
                    locked
                      ? 'bg-black/25 border-white/5 text-[#5e5950]'
                      : active
                        ? opt.id === 'high'
                          ? 'bg-amber-500/20 border-amber-400/55 text-amber-200'
                          : 'bg-emerald-500/20 border-emerald-400/55 text-emerald-200'
                        : 'bg-black/30 border-white/6 text-[#9b9589]'
                  }`}
                >
                  {locked && <Lock className="w-3 h-3" />}
                  {opt.label}
                </button>
              );
            })}
          </div>
          {/* Rarity Tier Filter Strip (R1-2 / R3 / R4 / R5 / R6) */}
          <div className={`grid gap-1 ${effectiveRank === 'high' ? 'grid-cols-4' : 'grid-cols-6'}`}>
            {rarityTierOptions.map((opt) => {
              const active = rarityTier === opt.id;
              const n = tierSourceList.filter((it) => matchesRarityTier(it.rarity, opt.id)).length;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setManualRank(effectiveRank);
                    setManualRarityTier(opt.id);
                    setLimit(30);
                  }}
                  className={`py-1 px-0.5 rounded-lg text-[10px] font-bold border transition tabular-nums truncate active:scale-95 ${
                    active
                      ? 'bg-white/12'
                      : 'bg-black/30 border-white/6 text-[#9b9589]'
                  }`}
                  style={
                    active
                      ? { color: opt.color, borderColor: `${opt.color}88`, backgroundColor: `${opt.color}1c` }
                      : undefined
                  }
                >
                  {opt.label}
                  <span className="opacity-70 ml-0.5 text-[8.5px]">({n})</span>
                </button>
              );
            })}
          </div>
          <div className="flex gap-3 items-center text-xs">
            <select className="rounded-md border border-white/15 bg-[#202228] p-2" aria-label="系列筛选"
              value={series} onChange={e => { setSeries(e.target.value); setManualRarityTier(null); setLimit(30); }}>
              <option value="all">全部系列</option>
              {SERIES.map(s => <option value={s.key} key={s.key}>{s.label}</option>)}
            </select>
            <label className="flex gap-1.5 items-center"><input type="checkbox" checked={ownedOnly}
              onChange={e => { setOwnedOnly(e.target.checked); setCraftOnly(false); setManualRarityTier(null); setLimit(30); }} />已拥有</label>
            <label className="flex gap-1 items-center"><input type="checkbox" checked={craftOnly}
              onChange={e => { setCraftOnly(e.target.checked); setOwnedOnly(false); setManualRarityTier(null); setLimit(30); }} />仅可制作</label>
            <button className="ml-auto text-amber-200" onClick={() => { setManualRank(null); setManualRarityTier(null); }}>自动</button>
          </div>
        </div>
      )}
      {preview && <EquipmentPreview state={state} stats={stats} id={preview} onClose={() => setPreview(null)}
        onEquip={() => {
          if (ARMORS[preview]) onCraftOrEquipArmor(preview);
          else onCraftOrEquipWeapon(preview);
          setPreview(null);
        }} />}
      {/* R8 ARTIAN FORGE VIEW */}
      {subTab === 'artian' && (
        <ArtianForgePanel
          state={state}
          defaultWeaponType={equippedWeapon.type}
          onCraftArtian={onCraftArtian}
          onReinforceArtian={onReinforceArtian}
          onResetArtianRolls={onResetArtianRolls}
          onDismantleArtian={onDismantleArtian}
          onEquipWeapon={onCraftOrEquipWeapon}
          onSocketWeaponDecoration={onSocketWeaponDecoration}
          onPreviewWeapon={(wid) => setPreview(wid)}
          onInspectMaterial={onInspectMaterial}
        />
      )}
      {/* WEAPONS VIEW */}
      {subTab === 'weapons' && (
        <>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 wilds-scroll">
            {(Object.keys(WEAPON_TYPE_META) as WeaponType[]).map((wt) => (
              <button
                key={wt}
                type="button"
                onClick={() => { setWeaponFilter(wt); setManualRarityTier(null); setLimit(15); }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 border ${
                  weaponFilter === wt
                    ? 'bg-[#d6a34a]/22 border-[#d6a34a]/50 text-[#f6d99a]'
                    : 'bg-white/5 border-white/5 text-[#9b9589]'
                }`}
              >
                {WEAPON_TYPE_META[wt].name}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2">
            {filteredWeapons.slice(0, limit).map((w) => {
              const owned = state.ownedWeaponIds.includes(w.id);
              const equipped = state.equippedWeaponId === w.id;
              const unlocked = state.hr >= w.unlockHr;
              const affordable = canAfford(state, w.craftCost);
              const enhLv = state.weaponEnhanceLevels[w.id] ?? 0;
              const enhCost = weaponEnhanceCost(enhLv, w.rarity);
              const canEnh =
                owned &&
                enhLv < 5 &&
                state.zenny >= enhCost.zenny &&
                (state.materials[enhCost.oreId] ?? 0) >= enhCost.oreQty;
              const sharp = SHARPNESS_META[w.sharpness];
              const dmgMeta = DAMAGE_TYPE_META[w.damageType];

              return (
                <div
                  key={w.id}
                  className={`rounded-2xl p-3 ${equipped ? 'guild-card-active' : 'guild-card'} ${
                    !unlocked ? 'opacity-60' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`px-1.5 py-[1px] rounded text-[9px] font-extrabold ${
                            w.rank === 'high'
                              ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                              : 'bg-emerald-500/18 text-emerald-200 border border-emerald-400/35'
                          }`}
                        >
                          {w.rank === 'high' ? '上位' : '下位'}
                        </span>
                        <span
                          className="px-1 py-[1px] rounded text-[9px] font-black border"
                          style={{
                            color: RARITY_COLOR[w.rarity] ?? '#f2c97d',
                            borderColor: `${RARITY_COLOR[w.rarity] ?? '#f2c97d'}55`,
                            backgroundColor: `${RARITY_COLOR[w.rarity] ?? '#f2c97d'}18`,
                          }}
                        >
                          R{w.rarity}
                        </span>
                        <span className="text-sm font-extrabold text-[#f7edd8]">
                          {w.name}
                          {enhLv > 0 && <span className="ml-1 text-xs text-[#f2c97d]">+{enhLv}</span>}
                        </span>
                        <span
                          className="px-1.5 py-0.5 rounded text-[9px] font-bold"
                          style={{ color: dmgMeta.color, backgroundColor: `${dmgMeta.color}1e` }}
                        >
                          {dmgMeta.label}·{WEAPON_TYPE_META[w.type].name}
                        </span>
                        <span
                          className="px-1.5 py-0.5 rounded text-[9px] font-bold"
                          style={{ color: sharp.color, backgroundColor: 'rgba(255,255,255,0.06)' }}
                        >
                          {sharp.label}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-[11px] text-[#cfc7b8] tabular-nums flex-wrap">
                        <span>攻 {Math.round(w.trueRaw * (1 + enhLv * 0.035))}</span>
                        <span>动作值 {w.motionValue}</span>
                        <span>会心 {w.affinity}%</span>
                        {w.status && w.status !== 'none' && w.statusValue ? (
                          <span
                            className="px-1.5 py-[0.5px] rounded font-bold text-[10px]"
                            style={{
                              color: STATUS_META[w.status].color,
                              backgroundColor: STATUS_META[w.status].bg,
                            }}
                          >
                            {STATUS_META[w.status].icon}
                            {STATUS_META[w.status].label}
                            {Math.round(w.statusValue * (1 + enhLv * 0.04))}
                          </span>
                        ) : (
                          <span style={{ color: ELEMENT_META[w.element].color }}>
                            {w.element === 'none'
                              ? '纯物理'
                              : `${ELEMENT_META[w.element].label}${Math.round(
                                  w.elementValue * (1 + enhLv * 0.05)
                                )}`}
                          </span>
                        )}
                      </div>
                      {w.status && w.status !== 'none' && (
                        <div className="mt-0.5 text-[9.5px]" style={{ color: STATUS_META[w.status].color }}>
                          特效：{STATUS_META[w.status].desc}
                        </div>
                      )}
                      <div className="mt-0.5 text-[10px] text-[#9b9589]">{w.description}</div>
                      {target && <div className="mt-1 text-[10px] text-[#efc779]">
                        {target.name} · {matchText(target, w.element, w.status)} · {targetDps(computeHunterStats({ ...state, equippedWeaponId: w.id }), target)} DPS
                      </div>}
                      {tryOn(w.id)}
                    </div>

                    <button
                      type="button"
                      disabled={!unlocked || (!owned && !affordable)}
                      onClick={() => onCraftOrEquipWeapon(w.id)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold shrink-0 flex items-center gap-1 transition active:scale-95 ${
                        equipped
                          ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200'
                          : owned
                            ? 'bg-[#d6a34a]/22 border border-[#d6a34a]/50 text-[#f6d99a]'
                            : !unlocked
                              ? 'bg-white/5 text-[#757067]'
                              : affordable
                                ? 'bg-gradient-to-r from-[#b8822c] to-[#d6a34a] text-[#141008]'
                                : 'bg-white/5 border border-white/10 text-[#857e72]'
                      }`}
                    >
                      {equipped ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          已装
                        </>
                      ) : owned ? (
                        '装备'
                      ) : !unlocked ? (
                        <>
                          <Lock className="w-3 h-3" />
                          HR{w.unlockHr}
                        </>
                      ) : (
                        <>
                          <Hammer className="w-3.5 h-3.5" />
                          锻造
                        </>
                      )}
                    </button>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-1">
                    {(Object.entries(w.skills) as Array<[SkillId, number]>).map(([sid, lv]) => (
                      <span
                        key={sid}
                        className="px-1.5 py-0.5 rounded bg-[#d6a34a]/14 border border-[#d6a34a]/25 text-[10px] text-[#f2d699]"
                      >
                        {SKILLS[sid].name} Lv.{lv}
                      </span>
                    ))}
                  </div>

                  {!owned ? (
                    <div className="mt-2 pt-2 border-t border-white/5 flex flex-wrap gap-1.5 text-[10px]">
                      <span
                        className={`px-1.5 py-0.5 rounded tabular-nums ${
                          state.zenny >= w.craftCost.zenny
                            ? 'bg-emerald-500/12 text-emerald-300'
                            : 'bg-rose-500/12 text-rose-300'
                        }`}
                      >
                        {w.craftCost.zenny}z
                      </span>
                      {Object.entries(w.craftCost.materials).map(([matId, need]) => {
                        const have = state.materials[matId] ?? 0;
                        const mat = MATERIALS[matId];
                        const lacking = have < need;
                        return (
                          <button
                            key={matId}
                            type="button"
                            onClick={() => onInspectMaterial(matId, need)}
                            title="点击查看采集/讨伐获取途径"
                            className={`px-1.5 py-0.5 rounded tabular-nums border transition active:scale-95 ${
                              lacking
                                ? 'bg-rose-500/15 border-rose-400/45 text-rose-200 underline decoration-dotted underline-offset-2'
                                : 'bg-emerald-500/12 border-transparent text-emerald-300'
                            }`}
                          >
                            {mat?.highRankOnly ? '[上]' : ''}
                            {mat?.name ?? matId} {have}/{need}
                            {lacking ? ' ⌕' : ''}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="mt-2 pt-2 border-t border-white/5 flex items-center justify-between gap-2 text-[10px]">
                      {enhLv >= 5 ? (
                        <span className="text-[#f2c97d] font-semibold">★ 已强化至满级 (+5)</span>
                      ) : (
                        <>
                          <div className="flex items-center gap-1 flex-wrap text-[#9b9589] tabular-nums">
                            <span>强化 +{enhLv + 1}：{enhCost.zenny}z ·</span>
                            <button
                              type="button"
                              onClick={() => onInspectMaterial(enhCost.oreId, enhCost.oreQty)}
                              className={`px-1 py-[1px] rounded border transition active:scale-95 ${
                                (state.materials[enhCost.oreId] ?? 0) < enhCost.oreQty
                                  ? 'bg-rose-500/15 border-rose-400/45 text-rose-200 underline decoration-dotted'
                                  : 'bg-emerald-500/12 border-transparent text-emerald-300'
                              }`}
                            >
                              {MATERIALS[enhCost.oreId]?.name} {state.materials[enhCost.oreId] ?? 0}/{enhCost.oreQty}
                              {(state.materials[enhCost.oreId] ?? 0) < enhCost.oreQty ? ' ⌕' : ''}
                            </button>
                          </div>
                          <button
                            type="button"
                            disabled={!canEnh}
                            onClick={() => onEnhanceWeapon(w.id)}
                            className="px-2 py-1 rounded-lg bg-[#d6a34a]/20 border border-[#d6a34a]/45 text-[#f6d99a] font-bold flex items-center gap-1 disabled:opacity-35 active:scale-95 transition shrink-0"
                          >
                            <ArrowUpCircle className="w-3 h-3" />
                            强化
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* 5-SLOT ARMORS & CHARMS VIEW (separated by slot, no mixed 'all' list) */}
      {subTab === 'armors' && (
        <>
          <div className="grid grid-cols-6 gap-1">
            {(['helm', 'chest', 'arms', 'waist', 'legs', 'charm'] as const).map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => { setArmorFilter(slot); setManualRarityTier(null); setLimit(15); if (slot === 'charm') setSeries('all'); }}
                className={`py-1.5 rounded-lg text-[11px] font-semibold text-center border transition ${
                  armorFilter === slot
                    ? 'bg-[#d6a34a]/22 border-[#d6a34a]/50 text-[#f6d99a]'
                    : 'bg-white/5 border-white/5 text-[#9b9589]'
                }`}
              >
                {SLOT_LABELS[slot]}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2">
            {armorFilter === 'charm' && (
              <button
                type="button"
                onClick={() => {
                  setSubTab('decorations'); setManualRarityTier(null);
                  setAlchemySubTab('charms');
                }}
                className="w-full p-2.5 rounded-2xl bg-gradient-to-r from-purple-950/65 via-[#221a2e] to-amber-950/50 border border-purple-400/55 flex items-center justify-between gap-2 text-left active:scale-[0.98] transition"
              >
                <div className="min-w-0">
                  <div className="text-xs font-black text-[#fde6a4] flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-purple-300 shrink-0" />
                    🔮 神秘护石炼金釜（随机双技能组 + 孔位）
                  </div>
                  <div className="text-[10px] text-[#cfc7b8] mt-0.5">
                    已炼出 {state.meldedCharms?.length ?? 0} 枚神秘护石 · 支持 5 连炼金刷 R8 神护石！
                  </div>
                </div>
                <span className="px-2 py-1 rounded-xl bg-purple-400 text-[#190826] text-[10px] font-black shrink-0">
                  去炼金 ›
                </span>
              </button>
            )}
            {filteredArmors.slice(0, limit).map((a) => {
              const owned = state.ownedArmorIds.includes(a.id);
              const equipped = state.equippedArmor[a.slot] === a.id;
              const unlocked = state.hr >= a.unlockHr;
              const affordable = canAfford(state, a.craftCost);
              const accent = SET_ACCENT_COLOR[a.setKey] ?? '#d6a34a';
              const armEnhLv = a.slot !== 'charm' ? (state.armorEnhanceLevels?.[a.id] ?? 0) : 0;
              const armTotalDef = a.defense + (a.slot !== 'charm' ? armorDefenseBonus(a.rarity, armEnhLv) : 0);
              const armEnhCost = armorEnhanceCost(armEnhLv, a.rarity);
              const canEnhArmor =
                owned &&
                a.slot !== 'charm' &&
                armEnhLv < 5 &&
                state.zenny >= armEnhCost.zenny &&
                (state.materials[armEnhCost.sphereId] ?? 0) >= armEnhCost.sphereQty;
              const decoSlots = a.decoSlots ?? [];
              const socketedList = state.armorDecorations?.[a.id] ?? [];

              return (
                <div
                  key={a.id}
                  className={`rounded-2xl p-3 ${equipped ? 'guild-card-active' : 'guild-card'} ${
                    !unlocked ? 'opacity-60' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`px-1.5 py-[1px] rounded text-[9px] font-extrabold ${
                            a.rank === 'high'
                              ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                              : 'bg-emerald-500/18 text-emerald-200 border border-emerald-400/35'
                          }`}
                        >
                          {a.rank === 'high' ? '上位' : '下位'}
                        </span>
                        <span
                          className="px-1 py-[1px] rounded text-[9px] font-black border"
                          style={{
                            color: RARITY_COLOR[a.rarity] ?? '#f2c97d',
                            borderColor: `${RARITY_COLOR[a.rarity] ?? '#f2c97d'}55`,
                            backgroundColor: `${RARITY_COLOR[a.rarity] ?? '#f2c97d'}18`,
                          }}
                        >
                          R{a.rarity}
                        </span>
                        <span
                          className="px-1.5 py-0.5 rounded text-[9px] font-bold"
                          style={{ color: accent, backgroundColor: `${accent}20` }}
                        >
                          {SLOT_LABELS[a.slot]}
                        </span>
                        <span className="text-sm font-extrabold text-[#f7edd8]">
                          {a.name}
                          {armEnhLv > 0 && <span className="ml-1 text-xs text-[#f2c97d]">+{armEnhLv}</span>}
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] text-[#b4aca0] tabular-nums flex items-center gap-2 flex-wrap">
                        <span>防御 +{armTotalDef}</span>
                        {decoSlots.length > 0 && (
                          <span className="text-[10px] text-sky-300 font-semibold">
                            孔位 {decoSlots.map((s) => SLOT_ICON[s]).join('')}
                          </span>
                        )}
                        {a.setBonusId && (
                          <span className="text-[10px] text-purple-300 flex items-center gap-0.5">
                            <Sparkles className="w-2.5 h-2.5" />
                            {SET_BONUSES[a.setBonusId].name}
                          </span>
                        )}
                      </div>
                      {Object.keys(a.elementRes).length > 0 && (
                        <div className="mt-1 flex items-center gap-1.5 text-[9px] tabular-nums flex-wrap">
                          {([
                            ['fire', '火'],
                            ['water', '水'],
                            ['thunder', '雷'],
                            ['ice', '冰'],
                            ['dragon', '龙'],
                          ] as const).map(([ek, elabel]) => {
                            const rv = a.elementRes[ek] ?? 0;
                            if (rv === 0) return null;
                            return (
                              <span
                                key={ek}
                                className={`px-1 py-[1px] rounded ${
                                  rv > 0 ? 'bg-emerald-500/12 text-emerald-300' : 'bg-rose-500/12 text-rose-300'
                                }`}
                              >
                                {elabel}{rv > 0 ? `+${rv}` : rv}
                              </span>
                            );
                          })}
                        </div>
                      )}
                      <div className="mt-0.5 text-[10px] text-[#9b9589]">{a.description}</div>
                      <div className="flex items-center gap-3">
                        {tryOn(a.id)}
                        {equipped && <button type="button" className="text-xs text-stone-300 p-1.5" onClick={() => onUnequip(a.slot)}>卸下</button>}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!unlocked || (!owned && !affordable)}
                      onClick={() => onCraftOrEquipArmor(a.id)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold shrink-0 flex items-center gap-1 transition active:scale-95 ${
                        equipped
                          ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200'
                          : owned
                            ? 'bg-[#d6a34a]/22 border border-[#d6a34a]/50 text-[#f6d99a]'
                            : !unlocked
                              ? 'bg-white/5 text-[#757067]'
                              : affordable
                                ? 'bg-gradient-to-r from-[#b8822c] to-[#d6a34a] text-[#141008]'
                                : 'bg-white/5 border border-white/10 text-[#857e72]'
                      }`}
                    >
                      {equipped ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          穿戴中
                        </>
                      ) : owned ? (
                        '穿戴'
                      ) : !unlocked ? (
                        <>
                          <Lock className="w-3 h-3" />
                          HR{a.unlockHr}
                        </>
                      ) : (
                        <>
                          <Hammer className="w-3.5 h-3.5" />
                          锻造
                        </>
                      )}
                    </button>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-1">
                    {(Object.entries(a.skills) as Array<[SkillId, number]>).map(([sid, lv]) => (
                      <span
                        key={sid}
                        className="px-1.5 py-0.5 rounded bg-[#d6a34a]/14 border border-[#d6a34a]/25 text-[10px] text-[#f2d699]"
                      >
                        {SKILLS[sid].name} Lv.{lv}
                      </span>
                    ))}
                  </div>

                  {/* Classic MH Decoration Sockets on owned armor */}
                  {owned && decoSlots.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-white/5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] text-sky-300 font-semibold flex items-center gap-0.5">
                          <Gem className="w-3 h-3" />
                          嵌石
                        </span>
                        {decoSlots.map((slotSize, sIdx) => {
                          const sockId = socketedList[sIdx] ?? null;
                          const sockDeco = sockId ? DECORATIONS[sockId] : null;
                          const isOpen =
                            activeSocket?.armorId === a.id && activeSocket?.slotIndex === sIdx;
                          return (
                            <button
                              key={sIdx}
                              type="button"
                              onClick={() =>
                                setActiveSocket(isOpen ? null : { armorId: a.id, slotIndex: sIdx })
                              }
                              className={`px-2 py-0.5 rounded-lg border text-[10px] font-semibold transition active:scale-95 ${
                                isOpen
                                  ? 'bg-sky-500/25 border-sky-300 text-sky-100'
                                  : sockDeco
                                    ? 'bg-amber-500/18 border-amber-400/50 text-[#f8de9a]'
                                    : 'bg-black/40 border-white/15 text-[#9b9589]'
                              }`}
                            >
                              {SLOT_ICON[slotSize]}{' '}
                              {sockDeco
                                ? `${SKILLS[sockDeco.skillId].name}+${sockDeco.skillLevel} (${sockDeco.name.replace(/【\d】/, '')})`
                                : '空孔位'}
                            </button>
                          );
                        })}
                      </div>

                      {activeSocket?.armorId === a.id && (
                        <div className="mt-2 p-2 rounded-xl bg-black/55 border border-sky-400/35 text-[10px]">
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="font-bold text-sky-200">
                              选择装饰品（第 {activeSocket.slotIndex + 1} 孔 · 最大 {SLOT_ICON[decoSlots[activeSocket.slotIndex]]} 级）
                            </span>
                            {socketedList[activeSocket.slotIndex] && (
                              <button
                                type="button"
                                onClick={() => {
                                  onSocketDecoration(a.id, activeSocket.slotIndex, null);
                                  setActiveSocket(null);
                                }}
                                className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/40 text-rose-200 font-bold"
                              >
                                卸下珠子
                              </button>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {DECORATION_LIST.filter(
                              (d) =>
                                d.slotSize <= decoSlots[activeSocket.slotIndex] &&
                                availableDecorationCount(state, d.id) > 0
                            ).map((d) => {
                              const avail = availableDecorationCount(state, d.id);
                              return (
                                <button
                                  key={d.id}
                                  type="button"
                                  onClick={() => {
                                    onSocketDecoration(a.id, activeSocket.slotIndex, d.id);
                                    setActiveSocket(null);
                                  }}
                                  className="px-2 py-1 rounded-lg bg-white/8 border border-[#d6a34a]/35 text-[#f6e5bc] font-semibold active:scale-95"
                                >
                                  {d.name} · {SKILLS[d.skillId].name}+1 (余{avail})
                                </button>
                              );
                            })}
                            {DECORATION_LIST.filter(
                              (d) =>
                                d.slotSize <= decoSlots[activeSocket.slotIndex] &&
                                availableDecorationCount(state, d.id) > 0
                            ).length === 0 && (
                              <span className="text-[#9b9589]">
                                暂无可用兼容珠子，可前往「装饰品炼金」制珠或狩猎掉落。
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Armor Sphere Upgrade row on owned non-charm armor */}
                  {owned && a.slot !== 'charm' && (
                    <div className="mt-2 pt-2 border-t border-white/5 flex items-center justify-between gap-2 text-[10px]">
                      {armEnhLv >= 5 ? (
                        <span className="text-[#f2c97d] font-semibold">★ 铠玉已强化至满级 (+5)</span>
                      ) : (
                        <>
                          <div className="flex items-center gap-1 flex-wrap text-[#9b9589] tabular-nums">
                            <span>铠玉强化 +{armEnhLv + 1}：{armEnhCost.zenny}z ·</span>
                            <button
                              type="button"
                              onClick={() => onInspectMaterial(armEnhCost.sphereId, armEnhCost.sphereQty)}
                              className={`px-1 py-[1px] rounded border transition active:scale-95 ${
                                (state.materials[armEnhCost.sphereId] ?? 0) < armEnhCost.sphereQty
                                  ? 'bg-rose-500/15 border-rose-400/45 text-rose-200 underline decoration-dotted'
                                  : 'bg-emerald-500/12 border-transparent text-emerald-300'
                              }`}
                            >
                              {MATERIALS[armEnhCost.sphereId]?.name} {state.materials[armEnhCost.sphereId] ?? 0}/{armEnhCost.sphereQty}
                              {(state.materials[armEnhCost.sphereId] ?? 0) < armEnhCost.sphereQty ? ' ⌕' : ''}
                            </button>
                          </div>
                          <button
                            type="button"
                            disabled={!canEnhArmor}
                            onClick={() => onEnhanceArmor(a.id)}
                            className="px-2 py-1 rounded-lg bg-[#d6a34a]/20 border border-[#d6a34a]/45 text-[#f6d99a] font-bold flex items-center gap-1 disabled:opacity-35 active:scale-95 transition shrink-0"
                          >
                            <ArrowUpCircle className="w-3 h-3" />
                            强化
                          </button>
                        </>
                      )}
                    </div>
                  )}

                  {!owned && (
                    <div className="mt-2 pt-2 border-t border-white/5 flex flex-wrap gap-1.5 text-[10px]">
                      <span
                        className={`px-1.5 py-0.5 rounded tabular-nums ${
                          state.zenny >= a.craftCost.zenny
                            ? 'bg-emerald-500/12 text-emerald-300'
                            : 'bg-rose-500/12 text-rose-300'
                        }`}
                      >
                        {a.craftCost.zenny}z
                      </span>
                      {Object.entries(a.craftCost.materials).map(([matId, need]) => {
                        const have = state.materials[matId] ?? 0;
                        const mat = MATERIALS[matId];
                        const lacking = have < need;
                        return (
                          <button
                            key={matId}
                            type="button"
                            onClick={() => onInspectMaterial(matId, need)}
                            title="点击查看采集/讨伐获取途径"
                            className={`px-1.5 py-0.5 rounded tabular-nums border transition active:scale-95 ${
                              lacking
                                ? 'bg-rose-500/15 border-rose-400/45 text-rose-200 underline decoration-dotted underline-offset-2'
                                : 'bg-emerald-500/12 border-transparent text-emerald-300'
                            }`}
                          >
                            {mat?.highRankOnly ? '[上]' : ''}
                            {mat?.name ?? matId} {have}/{need}
                            {lacking ? ' ⌕' : ''}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* ALCHEMY VIEW: MYSTERIOUS TALISMAN MELDING + DECORATION CRAFTING */}
      {subTab === 'decorations' && (
        <>
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#14161b] border border-purple-400/25">
            <button
              type="button"
              onClick={() => setAlchemySubTab('charms')}
              className={`py-1.5 rounded-xl text-[11px] font-extrabold transition ${
                alchemySubTab === 'charms'
                  ? 'bg-purple-500/25 text-amber-200 border border-purple-400/55'
                  : 'text-[#9b9589]'
              }`}
            >
              🔮 神秘护石炼金 ({state.meldedCharms?.length ?? 0})
            </button>
            <button
              type="button"
              onClick={() => setAlchemySubTab('decos')}
              className={`py-1.5 rounded-xl text-[11px] font-extrabold transition ${
                alchemySubTab === 'decos'
                  ? 'bg-[#d6a34a]/22 text-[#f6d99a] border border-[#d6a34a]/50'
                  : 'text-[#9b9589]'
              }`}
            >
              💎 装饰品制珠
            </button>
          </div>

          {alchemySubTab === 'charms' ? (
            <CharmMeldingPanel
              state={state}
              onMeldCharms={onMeldCharms}
              onEquipCharm={onCraftOrEquipArmor}
              onAutoBuildAroundCharm={(cid) =>
                onApplyRecommended('target_dps', { lockCharmId: cid, keepWeapon: true })
              }
              onToggleLock={onToggleCharmLock}
              onDismantleCharm={onDismantleCharm}
              onDismantleUnlocked={onDismantleUnlockedCharms}
              onSocketDecoration={onSocketDecoration}
              onInspectMaterial={onInspectMaterial}
            />
          ) : (
            <>
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1">
                  {([0, 1, 2, 3] as const).map((tier) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => setDecoTierFilter(tier)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                        decoTierFilter === tier
                          ? 'bg-[#d6a34a]/22 border-[#d6a34a]/50 text-[#f6d99a]'
                          : 'bg-white/5 border-white/5 text-[#9b9589]'
                      }`}
                    >
                      {tier === 0 ? '全部珠子' : `${SLOT_ICON[tier]}级珠`}
                    </button>
                  ))}
                </div>
                <span className="text-stone-400">{filteredDecos.length} 种</span>
              </div>

              <div className="flex flex-col gap-2">
                {filteredDecos.map((d) => {
                  const ownedQty = state.ownedDecorations?.[d.id] ?? 0;
                  const availQty = availableDecorationCount(state, d.id);
                  const unlocked = state.hr >= d.unlockHr;
                  const affordable = canAfford(state, d.craftCost);

                  return (
                    <div
                      key={d.id}
                      className={`rounded-2xl p-3 guild-card ${!unlocked ? 'opacity-60' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className="px-1.5 py-0.5 rounded text-[9px] font-bold"
                              style={{ color: d.color, backgroundColor: `${d.color}22` }}
                            >
                              {SLOT_ICON[d.slotSize]}级孔
                            </span>
                            <span className="text-sm font-extrabold text-[#f7edd8]">{d.name}</span>
                            <span className="text-[10px] text-emerald-300 tabular-nums">
                              持有 {ownedQty}（余 {availQty}）
                            </span>
                          </div>
                          <div className="mt-1 text-[11px] text-[#f2d699] font-semibold">
                            技能：{SKILLS[d.skillId].name} Lv.+{d.skillLevel}
                          </div>
                          <div className="mt-0.5 text-[10px] text-[#9b9589]">{d.description}</div>
                        </div>

                        <button
                          type="button"
                          disabled={!unlocked || !affordable}
                          onClick={() => onCraftDecoration(d.id)}
                          className={`px-3 py-1.5 rounded-xl text-[11px] font-bold shrink-0 flex items-center gap-1 transition active:scale-95 ${
                            !unlocked
                              ? 'bg-white/5 text-[#757067]'
                              : affordable
                                ? 'bg-gradient-to-r from-[#b8822c] to-[#d6a34a] text-[#141008]'
                                : 'bg-white/5 border border-white/10 text-[#857e72]'
                          }`}
                        >
                          {!unlocked ? (
                            <>
                              <Lock className="w-3 h-3" />
                              HR{d.unlockHr}
                            </>
                          ) : (
                            <>
                              <Gem className="w-3.5 h-3.5" />
                              炼金
                            </>
                          )}
                        </button>
                      </div>

                      <div className="mt-2 pt-2 border-t border-white/5 flex flex-wrap gap-1.5 text-[10px]">
                        <span
                          className={`px-1.5 py-0.5 rounded tabular-nums ${
                            state.zenny >= d.craftCost.zenny
                              ? 'bg-emerald-500/12 text-emerald-300'
                              : 'bg-rose-500/12 text-rose-300'
                          }`}
                        >
                          {d.craftCost.zenny}z
                        </span>
                        {Object.entries(d.craftCost.materials).map(([matId, need]) => {
                          const have = state.materials[matId] ?? 0;
                          const lacking = have < need;
                          return (
                            <button
                              key={matId}
                              type="button"
                              onClick={() => onInspectMaterial(matId, need)}
                              title="点击查看采集/讨伐获取途径"
                              className={`px-1.5 py-0.5 rounded tabular-nums border transition active:scale-95 ${
                                lacking
                                  ? 'bg-rose-500/15 border-rose-400/45 text-rose-200 underline decoration-dotted underline-offset-2'
                                  : 'bg-emerald-500/12 border-transparent text-emerald-300'
                              }`}
                            >
                              {MATERIALS[matId]?.name ?? matId} {have}/{need}
                              {lacking ? ' ⌕' : ''}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}
      {subTab !== 'decorations' && subTab !== 'artian' && count === 0 && <div className="p-4 text-center text-xs text-stone-400">暂无符合条件的装备</div>}
      {subTab !== 'decorations' && subTab !== 'artian' && count > limit && <button type="button" className="py-3 text-xs text-[#f2c97d]" onClick={() => setLimit(n => n + 15)}>更多装备 · {limit}/{count}</button>}
    </div>
  );
}
