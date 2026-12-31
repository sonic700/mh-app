import type { GameState, Kinsect } from '../types/game';
import { SPECIES, TRAITS, CAPACITY } from '../data/kinsects';
import { seeded } from '../data/expeditions';

export function hatch(state: GameState, seed: number, parents?: [number, number]) {
  const home = state.settlement;
  const [a, b] = parents?.map((id) => home.colony.find((k) => k.id === id)) ?? [];
  if (home.colony.length >= CAPACITY || (parents ? !a || !b || a === b || home.timber < 3 : !home.eggs))
    return state;
  const rand = seeded(seed);
  const child: Kinsect = {
    id: home.nextId,
    species: a ? a.species : Math.floor(rand() * SPECIES.length),
    trait: b && rand() > 0.15 ? b.trait : Math.floor(rand() * TRAITS.length),
    generation: 1 + Math.max(a?.generation ?? 0, b?.generation ?? 0),
    rare: rand() < (a?.rare || b?.rare ? 0.25 : 0.055),
  };
  return {
    ...state,
    settlement: {
      ...home,
      eggs: home.eggs - (parents ? 0 : 1),
      timber: home.timber - (parents ? 3 : 0),
      nextId: child.id + 1,
      colony: [child, ...home.colony],
      catalog: [...new Set([...home.catalog, child.species])],
      guide: home.guide ?? child.id,
    },
  };
}

export function manageBug(state: GameState, id: number, release = false) {
  const h = state.settlement;
  if (!h.colony.some((k) => k.id === id)) return state;
  return {
    ...state,
    settlement: release
      ? { ...h, colony: h.colony.filter((k) => k.id !== id), guide: h.guide === id ? undefined : h.guide }
      : { ...h, guide: id },
  };
}
