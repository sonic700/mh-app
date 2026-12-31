import type { GameState } from '../types/game';
import { npcExpNeeded } from './stats';

export function lesson(state: GameState, gift = false): GameState {
  const id = state.activeNpcId,
    h = state.settlement,
    lv = state.npcLevels[id];
  if (gift) {
    if (h.timber < 2) return state;
    const exp = state.npcExp[id] + 350,
      need = npcExpNeeded(lv);
    return {
      ...state,
      settlement: { ...h, timber: h.timber - 2 },
      npcLevels: { ...state.npcLevels, [id]: lv + Number(exp >= need) },
      npcExp: { ...state.npcExp, [id]: exp >= need ? exp - need : exp },
    };
  }
  if (lv < 2 || h.taught.includes(id)) return state;
  return { ...state, settlement: { ...h, taught: [...h.taught, id], eggs: h.eggs + 1 } };
}
