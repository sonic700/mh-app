import { MOVES, TIMINGS } from '../../data/weaponActions';
import { defaultPlan, PRESETS, RULES, TARGETS } from '../../data/tactics';
import type { HunterTactics, WeaponType } from '../../types/game';
import { ARMORS, WEAPONS, WEAPON_TYPE_META } from '../../data/equipment';
import { SKILLS } from '../../data/skills';
import { WEAPON_TALENT_TREES } from '../../data/weaponTalents';
import { DECORATIONS } from '../../data/decorations';
import { RANDOM_EVENT_TEMPLATES } from '../../data/events';
import { MATERIALS } from '../../data/materials';
import { MONSTERS } from '../../data/monsters';
import { ZONES } from '../../data/zones';
import type {
  ArmorSlot,
  ArtianRollType,
  ArtianWeaponInstance,
  ElementType,
  GameState,
  LogEntry,
  MeldedCharmInstance,
  SavedEquipmentLoadout,
  SkillId,
  SosHunterProfile,
} from '../../types/game';
import { MAX_ARTIAN_ROLLS, MAX_ARTIAN_WEAPONS } from '../artian';
import { MAX_MELDED_CHARMS } from '../charms';
import {
  getMasteryLevelForExp,
  getTotalTalentPointsForLevel,
} from '../weaponTalents';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

export function isKnownId<T extends string>(table: Record<T, unknown>, id: unknown): id is T {
  return typeof id === 'string' && Object.hasOwn(table, id);
}

export function count(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : fallback;
}

export function restoreMaterials(value: unknown): GameState['materials'] {
  const result: GameState['materials'] = {};
  if (!isRecord(value)) return result;
  for (const [id, qty] of Object.entries(value)) {
    if (isKnownId(MATERIALS, id)) result[id] = count(qty);
  }
  return result;
}

export function restoreCodex(value: unknown): GameState['codex'] {
  const result: GameState['codex'] = {};
  if (!isRecord(value)) return result;
  for (const [id, entry] of Object.entries(value)) {
    if (!isKnownId(MONSTERS, id) || !isRecord(entry)) continue;
    result[id] = {
      kills: count(entry.kills), highRankKills: count(entry.highRankKills),
      temperedKills: count(entry.temperedKills), partBreaks: count(entry.partBreaks),
      tailSevers: count(entry.tailSevers), fastestMs: count(entry.fastestMs) || null,
      smallestCm: typeof entry.smallestCm === 'number' && Number.isFinite(entry.smallestCm) && entry.smallestCm > 0 ? entry.smallestCm : null,
      largestCm: typeof entry.largestCm === 'number' && Number.isFinite(entry.largestCm) && entry.largestCm > 0 ? entry.largestCm : null,
      hasSmallGold: Boolean(entry.hasSmallGold),
      hasLargeSilver: Boolean(entry.hasLargeSilver),
      hasLargeGold: Boolean(entry.hasLargeGold),
    };
  }
  return result;
}

export function isLog(value: unknown): value is LogEntry {
  return isRecord(value) && typeof value.id === 'string' && typeof value.text === 'string'
    && Number.isFinite(value.timestamp) && typeof value.kind === 'string'
    && ['gather', 'combat', 'crit', 'npc', 'loot', 'event', 'system', 'danger'].includes(value.kind);
}

export function isSosProfile(value: unknown): value is SosHunterProfile {
  return isRecord(value) && typeof value.name === 'string' && isKnownId(WEAPON_TYPE_META, value.weaponType)
    && typeof value.attackIntervalMs === 'number' && value.attackIntervalMs > 0 && Number.isFinite(value.attackIntervalMs)
    && typeof value.powerMult === 'number' && value.powerMult > 0 && Number.isFinite(value.powerMult);
}

export function restoreEvent(event: GameState['activeEvent'] | undefined): GameState['activeEvent'] {
  if (!event || typeof event.id !== 'string' || !isKnownId(ZONES, event.zoneId)
    || !Number.isFinite(event.expiresInMs) || !Number.isFinite(event.maxExpiresMs) || event.maxExpiresMs <= 0) return null;
  const template = RANDOM_EVENT_TEMPLATES.find(t => t.id === event.templateId && t.zones.includes(event.zoneId));
  if (!template) return null;
  return {
    id: event.id, templateId: template.id, zoneId: event.zoneId, title: template.title,
    description: template.description, choices: template.choices, autoChoiceIndex: template.autoChoiceIndex,
    expiresInMs: event.expiresInMs, maxExpiresMs: event.maxExpiresMs,
  };
}

export function restoreReport(report: GameState['pendingOfflineReport'] | undefined): GameState['pendingOfflineReport'] {
  if (!report || !isKnownId(ZONES, report.zoneId) || !isRecord(report.materialsGained)
    || (report.mode !== 'hunt' && report.mode !== 'gather')
    || (report.mode === 'hunt' && !isKnownId(MONSTERS, report.targetMonsterId))
    || !['low', 'high', 'tempered'].includes(report.difficulty)) return null;
  const totals = [report.elapsedSec, report.gatherCycles, report.kills, report.carts,
    report.zennyGained, report.expGained, report.eventsTriggered];
  if (!totals.every(Number.isFinite)) return null;
  return { ...report, timeouts: count(report.timeouts), escapes: count(report.escapes),
    materialsGained: restoreMaterials(report.materialsGained) };
}

function idList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
}

export function restoreGear(base: GameState, parsed: Partial<GameState>) {
  const equippedArmor = { ...base.equippedArmor };
  const armor = new Set(base.ownedArmorIds);
  const weapons = new Set(base.ownedWeaponIds);
  for (const id of idList(parsed.ownedArmorIds)) if (isKnownId(ARMORS, id)) armor.add(id);
  for (const id of idList(parsed.ownedWeaponIds)) if (isKnownId(WEAPONS, id)) weapons.add(id);
  const meldedCharms: MeldedCharmInstance[] = [];
  const meldedCharmMap = new Map<string, MeldedCharmInstance>();
  if (Array.isArray(parsed.meldedCharms)) {
    for (const rawC of parsed.meldedCharms.slice(0, MAX_MELDED_CHARMS)) {
      if (!isRecord(rawC) || typeof rawC.id !== 'string' || !rawC.id.startsWith('mcharm_')) continue;
      if (meldedCharmMap.has(rawC.id)) continue;
      const rarity = rawC.rarity === 8 || rawC.rarity === 7 || rawC.rarity === 6 || rawC.rarity === 5 ? rawC.rarity : 5;
      const cleanSkills: Partial<Record<SkillId, number>> = {};
      if (isRecord(rawC.skills)) {
        for (const [sid, lv] of Object.entries(rawC.skills)) {
          if (isKnownId(SKILLS, sid) && typeof lv === 'number' && Number.isInteger(lv) && lv >= 1) {
            cleanSkills[sid] = Math.min(SKILLS[sid].maxLevel, lv);
          }
        }
      }
      if (Object.keys(cleanSkills).length === 0) continue;
      const decoSlots = Array.isArray(rawC.decoSlots)
        ? rawC.decoSlots.filter((s): s is 1 | 2 | 3 => s === 1 || s === 2 || s === 3).slice(0, 3)
        : [];
      const name = typeof rawC.name === 'string' && rawC.name.trim() ? rawC.name.trim().slice(0, 20) : '神秘护石';
      const inst: MeldedCharmInstance = {
        id: rawC.id.slice(0, 48),
        name,
        rarity,
        skills: cleanSkills,
        decoSlots,
        locked: Boolean(rawC.locked),
        createdAt: count(rawC.createdAt) || Date.now(),
      };
      meldedCharmMap.set(inst.id, inst);
      meldedCharms.push(inst);
    }
  }
  for (const slot of Object.keys(equippedArmor) as ArmorSlot[]) {
    const id = parsed.equippedArmor?.[slot];
    if (id === null) equippedArmor[slot] = null;
    else if (isKnownId(ARMORS, id) && ARMORS[id].slot === slot) {
      equippedArmor[slot] = id;
      armor.add(id);
    } else if (slot === 'charm' && typeof id === 'string' && meldedCharmMap.has(id)) {
      equippedArmor[slot] = id;
    }
  }
  const artianWeapons: ArtianWeaponInstance[] = [];
  const artianIdSet = new Set<string>();
  const validElements = new Set<ElementType>(['none', 'fire', 'water', 'thunder', 'ice', 'dragon']);
  const validStatuses = new Set(['none', 'poison', 'paralysis', 'blast', 'sleep']);
  const validRolls = new Set<ArtianRollType>(['attack', 'affinity', 'element', 'sharpness']);
  if (Array.isArray(parsed.artianWeapons)) {
    for (const rawArt of parsed.artianWeapons.slice(0, MAX_ARTIAN_WEAPONS)) {
      if (!isRecord(rawArt) || typeof rawArt.id !== 'string' || !rawArt.id.startsWith('artian_')) continue;
      if (artianIdSet.has(rawArt.id)) continue;
      if (!isKnownId(WEAPON_TYPE_META, rawArt.type)) continue;
      const element = validElements.has(rawArt.element as ElementType) ? (rawArt.element as ElementType) : 'none';
      const status = validStatuses.has(rawArt.status as string)
        ? (rawArt.status as ArtianWeaponInstance['status'])
        : 'none';
      const basePartBonus = rawArt.basePartBonus === 'affinity' ? 'affinity' : 'attack';
      const rolls = Array.isArray(rawArt.rolls)
        ? rawArt.rolls
            .filter(
              (r): r is ArtianRollType =>
                validRolls.has(r as ArtianRollType) &&
                (element !== 'none' || status !== 'none' || r !== 'element')
            )
            .slice(0, MAX_ARTIAN_ROLLS)
        : [];
      const name = typeof rawArt.name === 'string' && rawArt.name.trim()
        ? rawArt.name.trim().slice(0, 22)
        : `机械${WEAPON_TYPE_META[rawArt.type].name}【R8】`;
      artianIdSet.add(rawArt.id);
      artianWeapons.push({
        id: rawArt.id.slice(0, 48),
        name,
        type: rawArt.type,
        element,
        status,
        basePartBonus,
        rolls,
        createdAt: count(rawArt.createdAt) || Date.now(),
      });
    }
  }
  const id = parsed.equippedWeaponId;
  const equippedWeaponId =
    isKnownId(WEAPONS, id) || (typeof id === 'string' && artianIdSet.has(id))
      ? id
      : base.equippedWeaponId;
  if (isKnownId(WEAPONS, equippedWeaponId)) weapons.add(equippedWeaponId);
  const weaponEnhanceLevels: Record<string, number> = {};
  for (const [key, lv] of Object.entries(parsed.weaponEnhanceLevels ?? {})) {
    if (Object.hasOwn(WEAPONS, key) && Number.isInteger(lv)) weaponEnhanceLevels[key] = Math.max(0, Math.min(5, lv));
  }
  const armorEnhanceLevels: Record<string, number> = {};
  for (const [key, lv] of Object.entries(parsed.armorEnhanceLevels ?? {})) {
    if (Object.hasOwn(ARMORS, key) && ARMORS[key].slot !== 'charm' && Number.isInteger(lv)) {
      armorEnhanceLevels[key] = Math.max(0, Math.min(5, lv));
    }
  }
  const ownedDecorations: Record<string, number> = isRecord(parsed.ownedDecorations)
    ? {}
    : { ...base.ownedDecorations };
  if (isRecord(parsed.ownedDecorations)) {
    for (const [key, qty] of Object.entries(parsed.ownedDecorations)) {
      if (isKnownId(DECORATIONS, key)) {
        const n = count(qty);
        if (n > 0) ownedDecorations[key] = n;
      }
    }
  }
  const armorDecorations: Record<string, Array<string | null>> = {};
  const usedCounts: Record<string, number> = {};
  if (isRecord(parsed.armorDecorations)) {
    for (const [armorId, rawSlots] of Object.entries(parsed.armorDecorations)) {
      if (!Array.isArray(rawSlots)) continue;
      const slotDefs = isKnownId(ARMORS, armorId)
        ? (ARMORS[armorId].decoSlots ?? [])
        : (meldedCharmMap.get(armorId)?.decoSlots ?? []);
      if (slotDefs.length === 0) continue;
      const clean = slotDefs.map((slotSize, idx) => {
        const decoId = rawSlots[idx];
        if (!isKnownId(DECORATIONS, decoId)) return null;
        if (DECORATIONS[decoId].slotSize > slotSize) return null;
        const owned = ownedDecorations[decoId] ?? 0;
        const used = usedCounts[decoId] ?? 0;
        if (used >= owned) return null;
        usedCounts[decoId] = used + 1;
        return decoId;
      });
      if (clean.some(Boolean)) armorDecorations[armorId] = clean;
    }
  }
  const weaponDecorations: Record<string, Array<string | null>> = {};
  if (isRecord(parsed.weaponDecorations)) {
    for (const [weaponId, rawSlots] of Object.entries(parsed.weaponDecorations)) {
      if (!artianIdSet.has(weaponId) || !Array.isArray(rawSlots)) continue;
      const clean = [3, 3, 3].map((slotSize, idx) => {
        const decoId = rawSlots[idx];
        if (!isKnownId(DECORATIONS, decoId)) return null;
        if (DECORATIONS[decoId].slotSize > slotSize) return null;
        const owned = ownedDecorations[decoId] ?? 0;
        const used = usedCounts[decoId] ?? 0;
        if (used >= owned) return null;
        usedCounts[decoId] = used + 1;
        return decoId;
      });
      if (clean.some(Boolean)) weaponDecorations[weaponId] = clean;
    }
  }
  const savedLoadouts: SavedEquipmentLoadout[] = [];
  if (Array.isArray(parsed.savedLoadouts)) {
    for (const entry of parsed.savedLoadouts.slice(0, 8)) {
      if (!isRecord(entry) || typeof entry.id !== 'string' || typeof entry.name !== 'string') continue;
      if (!isKnownId(WEAPONS, entry.weaponId) && !artianIdSet.has(entry.weaponId)) continue;
      const armorMap: Record<ArmorSlot, string | null> = {
        helm: null, chest: null, arms: null, waist: null, legs: null, charm: null,
      };
      if (isRecord(entry.equippedArmor)) {
        for (const slot of Object.keys(armorMap) as ArmorSlot[]) {
          const aid = entry.equippedArmor[slot];
          if (isKnownId(ARMORS, aid) && ARMORS[aid].slot === slot) armorMap[slot] = aid;
          else if (slot === 'charm' && typeof aid === 'string' && meldedCharmMap.has(aid)) armorMap[slot] = aid;
        }
      }
      savedLoadouts.push({
        id: entry.id.slice(0, 40),
        name: entry.name.trim().slice(0, 16) || '自定义配装',
        weaponId: entry.weaponId,
        equippedArmor: armorMap,
      });
    }
  }
  return {
    equippedArmor, equippedWeaponId, ownedWeaponIds: [...weapons], ownedArmorIds: [...armor],
    weaponEnhanceLevels, armorEnhanceLevels, ownedDecorations, armorDecorations,
    artianWeapons, weaponDecorations, meldedCharms, savedLoadouts,
  };
}

import { restoreScrolls } from '../weaponResearch';

export function restoreTactics(raw: unknown): GameState['tactics'] {
  const result: GameState['tactics'] = {};
  if (!isRecord(raw)) return result;
  const percent = (n: unknown) => count(n, 101) <= 100;
  for (const type of Object.keys(WEAPON_TYPE_META) as WeaponType[]) {
    const value = raw[type];
    if (!isRecord(value) || !isRecord(value.weights) || !Array.isArray(value.rules)) continue;
    const t = value as unknown as HunterTactics;
    if (!PRESETS.includes(t.preset) || ![t.dodge, t.counter, t.greed].every(percent)) continue;
    if (!TARGETS.every(k => percent(t.weights[k])) || TARGETS.reduce((n, k) => n + t.weights[k], 0) !== 100) continue;
    if (t.rules.length !== RULES.length || !t.rules.every(r => isRecord(r) && RULES.includes(r.id) && typeof r.enabled === 'boolean')) continue;
    if (new Set(t.rules.map(r => r.id)).size !== RULES.length) continue;
    const plan = defaultPlan(type, t.preset);
    const p = t.plan;
    if (isRecord(p)) {
      if (typeof p.timing === 'string' && Object.hasOwn(TIMINGS, p.timing)) plan.timing = p.timing;
      if (count(p.reserve, 101) <= 50) plan.reserve = p.reserve;
      if (MOVES[type].levels?.includes(p.level)) plan.level = p.level;
      for (const key of ['follow', 'execute', 'redShield', 'keepBottle'] as const) {
        if (typeof p[key] === 'boolean') plan[key] = p[key];
      }
    }
    result[type] = { ...t, plan, ...(t.scrolls ? {scrolls:restoreScrolls(t.scrolls)} : {}) };
  }
  return result;
}

export function restoreWeaponTalents(
  rawExp: unknown,
  rawTalents: unknown
): {
  weaponMasteryExp: Partial<Record<WeaponType, number>>;
  weaponTalents: Partial<Record<WeaponType, string[]>>;
} {
  const weaponMasteryExp: Partial<Record<WeaponType, number>> = {};
  const weaponTalents: Partial<Record<WeaponType, string[]>> = {};
  if (isRecord(rawExp)) {
    for (const type of Object.keys(WEAPON_TYPE_META) as WeaponType[]) {
      const val = count(rawExp[type]);
      if (val > 0) weaponMasteryExp[type] = val;
    }
  }
  if (isRecord(rawTalents)) {
    for (const type of Object.keys(WEAPON_TYPE_META) as WeaponType[]) {
      const list = rawTalents[type];
      if (!Array.isArray(list)) continue;
      const tree = WEAPON_TALENT_TREES[type];
      const nodeById = new Map(tree.nodes.map((n) => [n.id, n]));
      const rootNode = tree.nodes.find((n) => n.tier === 0);
      const maxPoints = getTotalTalentPointsForLevel(
        getMasteryLevelForExp(weaponMasteryExp[type] ?? 0)
      );

      // Deduplicate and sort by tier ascending so cross-branch tier prerequisites validate cleanly
      const uniqueNodes = Array.from(
        new Set(list.filter((id): id is string => typeof id === 'string' && nodeById.has(id)))
      )
        .map((id) => nodeById.get(id)!)
        .sort((a, b) => a.tier - b.tier);

      const clean: string[] = [];
      const usedChoiceGroups = new Set<string>();
      let spent = 0;
      for (const node of uniqueNodes) {
        if (node.tier > 0 && rootNode && !clean.includes(rootNode.id)) continue;
        if (node.tier >= 2) {
          const hasPrev = tree.nodes.some(
            (n) => n.branch === node.branch && n.tier === node.tier - 1 && clean.includes(n.id)
          );
          if (!hasPrev) continue;
        }
        if (node.choiceGroup && usedChoiceGroups.has(node.choiceGroup)) continue;
        if (spent + node.cost > maxPoints) continue;
        clean.push(node.id);
        if (node.choiceGroup) usedChoiceGroups.add(node.choiceGroup);
        spent += node.cost;
      }
      if (clean.length > 0) weaponTalents[type] = clean;
    }
  }
  return { weaponMasteryExp, weaponTalents };
}
