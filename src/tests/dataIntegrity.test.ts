import { describe, expect, it } from 'vitest';
import { ARMOR_LIST, ARMORS, WEAPON_LIST, WEAPONS } from '../data/equipment';
import { MATERIALS } from '../data/materials';
import { MONSTERS } from '../data/monsters';
import { SET_BONUSES, SKILLS } from '../data/skills';
import { WEAPON_MECHANICS } from '../data/weaponBuilds';
import { ZONES } from '../data/zones';
import { createInitialGameState } from '../engine/storage';

describe('game data references', () => {
  it('indexes all generated equipment without duplicate IDs', () => {
    for (const item of WEAPON_LIST) {
      expect(WEAPONS[item.id], item.id).toBe(item);
      expect(WEAPON_MECHANICS[item.type]?.weaponType, item.id).toBe(item.type);
    }
    for (const item of ARMOR_LIST) {
      expect(ARMORS[item.id], item.id).toBe(item);
      if (item.setBonusId) expect(Object.hasOwn(SET_BONUSES, item.setBonusId), item.id).toBe(true);
    }
  });

  it('uses known skills and valid crafting recipes', () => {
    for (const item of [...WEAPON_LIST, ...ARMOR_LIST]) {
      expect(item.craftCost.zenny, item.id).toBeGreaterThanOrEqual(0);
      for (const skill of Object.keys(item.skills)) {
        expect(Object.hasOwn(SKILLS, skill), `${item.id}: ${skill}`).toBe(true);
      }
      for (const [id, qty] of Object.entries(item.craftCost.materials)) {
        expect(Object.hasOwn(MATERIALS, id), `${item.id}: ${id}`).toBe(true);
        expect(Number.isInteger(qty) && qty > 0, `${item.id}: ${id}`).toBe(true);
      }
    }
  });

  it('resolves gathering, encounter and drop tables', () => {
    for (const zone of Object.values(ZONES)) {
      expect(zone.gatherPool.length).toBeGreaterThan(0);
      expect(zone.monsterPool.length).toBeGreaterThan(0);
      for (const { materialId } of zone.gatherPool) expect(MATERIALS[materialId]?.id).toBe(materialId);
      for (const { monsterId } of zone.monsterPool) expect(MONSTERS[monsterId]?.id).toBe(monsterId);
    }
    for (const monster of Object.values(MONSTERS)) {
      expect(ZONES[monster.zoneId]?.id).toBe(monster.zoneId);
      for (const { materialId } of monster.drops) expect(MATERIALS[materialId]?.id).toBe(materialId);
    }
  });

  it('keeps starter equipment usable', () => {
    const state = createInitialGameState(0);
    expect(WEAPONS[state.equippedWeaponId]?.id).toBe(state.equippedWeaponId);
    expect(state.ownedWeaponIds).toContain(state.equippedWeaponId);
    for (const [slot, id] of Object.entries(state.equippedArmor)) {
      if (id === null) continue;
      expect(ARMORS[id]?.slot).toBe(slot);
      expect(state.ownedArmorIds).toContain(id);
    }
  });
});
