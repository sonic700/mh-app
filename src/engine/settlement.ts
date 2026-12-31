import type { GameState, Settlement, Expedition, Kinsect } from '../types/game';
import { NPC_ORDER } from '../data/npcs';
import { CAPACITY, SPECIES, TRAITS } from '../data/kinsects';
import { RELICS } from '../data/weaponRelics';

export function newSettlement(): Settlement {
  return {
    timber: 0,
    eggs: 2,
    level: 1,
    victories: 0,
    best: 0,
    secrets: 0,
    trials: 0,
    taught: [],
    colony: [],
    catalog: [],
    nextId: 1,
    run: null,
    result: [],
  };
}

export const upgradeCost = (h: Settlement) => h.level * 6;
export function upgrade(state: GameState) {
  const h = state.settlement,
    cost = upgradeCost(h);
  if (h.level >= 5 || h.timber < cost) return state;
  return { ...state, settlement: { ...h, timber: h.timber - cost, level: h.level + 1 } };
}

const valid = (n: number, max = 1e8, min = 0) => Number.isSafeInteger(n) && n >= min && n <= max;
const bug = (k: Kinsect) =>
  !!k &&
  valid(k.id, 1e8, 1) &&
  valid(k.species, SPECIES.length - 1) &&
  valid(k.trait, TRAITS.length - 1) &&
  valid(k.generation, 1e8, 1) &&
  typeof k.rare === 'boolean';
const texts = (v: string[], max: number) =>
  Array.isArray(v)
    ? v
        .filter((s) => typeof s === 'string')
        .slice(0, max)
        .map((s) => s.slice(0, 128))
    : [];
function restoreRun(r: Expedition | null, hr: number) {
  if (
    !r ||
    !valid(r.seed, 0xffffffff) ||
    !valid(r.length, 15, 8) ||
    !valid(r.depth, r.length - 1) ||
    !valid(r.hr, hr, 1) ||
    !['low', 'high', 'tempered'].includes(r.difficulty) ||
    !Number.isFinite(r.hp) ||
    r.hp <= 0 ||
    r.hp > 1 ||
    !valid(r.potions, 50) ||
    !valid(r.timber, 200) ||
    !valid(r.eggs, 60) ||
    !Array.isArray(r.offers) ||
    !Array.isArray(r.relics) ||
    r.offers.length > 3 ||
    r.relics.length > r.depth
  )
    return null;
  const ids = [...r.offers, ...r.relics];
  if (ids.some((i) => !valid(i, RELICS.length - 1)) || new Set(ids).size !== ids.length) return null;
  return {
    ...r,
    journal: texts(r.journal, 15),
    scout: r.scout && bug(r.scout) ? r.scout : undefined,
    secret: r.secret === true,
    elite: r.elite === true,
  };
}

export function restoreSettlement(raw: Settlement | undefined, hr: number) {
  const h = newSettlement();
  if (!raw) return h;
  for (const key of ['eggs', 'timber', 'victories', 'best', 'secrets', 'trials'] as const)
    if (valid(raw[key])) h[key] = raw[key];
  if (valid(raw.level, 5, 1)) h.level = raw.level;
  h.taught = NPC_ORDER.filter((id) => Array.isArray(raw.taught) && raw.taught.includes(id));
  if (Array.isArray(raw.colony)) {
    for (const k of raw.colony.slice(0, CAPACITY))
      if (bug(k) && !h.colony.some((b) => b.id === k.id)) h.colony.push(k);
  }
  h.nextId = Math.max(valid(raw.nextId) ? raw.nextId : 1, ...h.colony.map((k) => k.id + 1));
  h.catalog = SPECIES.map((_, i) => i).filter(
    (i) => (Array.isArray(raw.catalog) && raw.catalog.includes(i)) || h.colony.some((b) => b.species === i),
  );
  h.guide = h.colony.find((b) => b.id === raw.guide)?.id;
  h.result = texts(raw.result, 5);
  h.run = restoreRun(raw.run, hr);
  return h;
}
