import type { GameState, WeaponDefinition, ArmorDefinition, GearRank } from '../types/game';
import { ARMORS, WEAPONS } from '../data/equipment';
import { isHighRankUnlocked } from './stats';
import { ARTIAN_TRAIT_CONFIG, artianCraftCost, MAX_ARTIAN_WEAPONS, type ArtianAffinityTrait } from './artian';

type Gear = WeaponDefinition | ArmorDefinition;
export type Cost = Gear['craftCost'];
export type GearSource = 'owned' | 'craft' | 'ideal';
export type WeaponScope = 'exact' | 'type' | 'all';

export function affordable(state: Pick<GameState, 'zenny' | 'materials'>, cost: Cost) {
  return state.zenny >= cost.zenny && Object.entries(cost.materials).every(([id, qty]) => (state.materials[id] ?? 0) >= qty);
}

export function gearStatus(state: GameState, item: Gear) {
  if (('slot' in item ? state.ownedArmorIds : state.ownedWeaponIds).includes(item.id)) return 'owned';
  if (state.hr < item.unlockHr || (item.rank === 'high' && !isHighRankUnlocked(state))) return 'locked';
  return affordable(state, item.craftCost) ? 'craft' : 'missing';
}

export function bestAvailable(state: GameState, items: Gear[], rank: GearRank | null = null) {
  let best: Gear | undefined;
  for (const item of items) {
    if (rank && item.rank !== rank) continue;
    const status = gearStatus(state, item);
    if (status !== 'owned' && status !== 'craft') continue;
    if (!best || item.rarity > best.rarity || (item.rarity === best.rarity && item.rank === 'high')) best = item;
  }
  return best;
}

export function artianReady(state: GameState) {
  return state.artianWeapons.length > 0 || (isHighRankUnlocked(state) && state.artianWeapons.length < MAX_ARTIAN_WEAPONS &&
    (Object.keys(ARTIAN_TRAIT_CONFIG) as ArtianAffinityTrait[]).some(t => affordable(state, artianCraftCost(t))));
}

export function addCost(total: Cost, cost: Cost, count = 1) {
  total.zenny += cost.zenny * count;
  for (const [id, qty] of Object.entries(cost.materials)) total.materials[id] = (total.materials[id] ?? 0) + qty * count;
}

export function gearBill(state: GameState, weaponId: string, armor: GameState['equippedArmor']) {
  const cost: Cost = { zenny: 0, materials: {} };
  const ids: string[] = [];
  for (const id of [weaponId, ...Object.values(armor)]) {
    if (!id) continue;
    const item = WEAPONS[id] ?? ARMORS[id];
    if (item && gearStatus(state, item) !== 'owned') {
      ids.push(id);
      addCost(cost, item.craftCost);
    }
  }
  return { cost, ids };
}
