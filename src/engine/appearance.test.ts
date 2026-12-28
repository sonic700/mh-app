import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { HunterModel } from '../components/sprites/HunterModel';
import { HunterPortrait } from '../components/sprites/ArtSprites';
import { HUNTER_SET_IMAGES, WEAPON_HUNTER_IMAGES } from '../data/visuals';
import { ARMOR_LIST, WEAPON_LIST, WEAPON_TYPE_META } from '../data/equipment';
import { buildMySosCard } from '../data/sosHunters';
import { currentLoadout, resolveAppearance } from './hunterAppearance';
import { createInitialGameState, exportSaveCode, importSaveCode } from './storage';
import { unequipArmorSlot } from './actions';
import type { Loadout } from '../types/game';

const initial = createInitialGameState(1);
const gear = currentLoadout(initial);
function model(loadout: Loadout) {
  return renderToStaticMarkup(createElement(HunterModel, { loadout })).replace(/ (aria-label|title)="[^"]*"/g, '');
}

it('全部三十套荒野防具与旧版 SOS 名片均加载对应的完整立绘', () => {
  expect(Object.keys(HUNTER_SET_IMAGES)).toHaveLength(30);
  for (const [setKey, src] of Object.entries(HUNTER_SET_IMAGES)) {
    const equippedArmor = { ...gear.equippedArmor, helm: setKey + '_helm', chest: setKey + '_chest', arms: setKey + '_arms' };
    const player = model({ ...gear, equippedArmor });
    expect(player).toContain(`<img src="${src}"`);
    expect(player).not.toContain('viewBox="0 0 240 300"');
    expect(renderToStaticMarkup(createElement(HunterPortrait, { setKey }))).toContain(`<img src="${src}"`);
  }
});

it('试穿优先显示目标套装，未知系列按胸甲、武器、希望套回退', () => {
  expect(resolveAppearance(gear, 'gore').portrait).toBe(HUNTER_SET_IMAGES.gore);
  expect(resolveAppearance(gear, 'lala_barina').portrait).toBe(HUNTER_SET_IMAGES.lala_barina);
  expect(resolveAppearance(gear, 'rompopolo').portrait).toBe(HUNTER_SET_IMAGES.rompopolo);
  expect(resolveAppearance(gear, 'jin_dahaad').portrait).toBe(HUNTER_SET_IMAGES.jin_dahaad);
  const equippedArmor = { ...gear.equippedArmor, helm: 'jin_dahaad_helm', chest: 'arkveld_chest',
    arms: 'jin_dahaad_arms', legs: 'jin_dahaad_legs' };
  const mixed = { ...gear, equippedArmor, equippedWeaponId: 'rey_dau_ls' };
  expect(resolveAppearance(mixed, 'jin_dahaad').portraitSet).toBe('jin_dahaad');
  expect(resolveAppearance({ ...gear, equippedArmor: { ...gear.equippedArmor, helm: null, chest: null, arms: null, waist: null, legs: null }, equippedWeaponId: 'unknown' }, 'unknown_set').portraitSet).toBe('hope');
  expect(resolveAppearance(gear).portraitSet).toBe('hope');
});

it('840 把下位/上位武器的类别、阶位与系列标识可区分，且战斗模式加载全14类武器专属立绘', () => {
  const models = WEAPON_LIST.map(w => model({ ...gear, equippedWeaponId: w.id }));
  expect(new Set(models).size).toBe(840);
  expect(model({ ...gear, enhanceLevel: 5 })).toContain('drop-shadow');
  for (const wType of Object.keys(WEAPON_TYPE_META) as Array<keyof typeof WEAPON_TYPE_META>) {
    const sample = WEAPON_LIST.find((w) => w.type === wType)!;
    const html = renderToStaticMarkup(
      createElement(HunterModel, { loadout: { ...gear, equippedWeaponId: sample.id }, mode: 'weapon' })
    );
    expect(html, wType).toContain(`<img src="${WEAPON_HUNTER_IMAGES[wType]}"`);
  }
});

it('单件装备独立呈现，卸下后不残留', () => {
  for (const slot of ['helm','chest','arms','waist','legs','charm'] as const) {
    const empty = currentLoadout(unequipArmorSlot(initial, slot));
    const variants = ARMOR_LIST.filter(a => a.slot === slot).map(a => {
      const loadout = { ...gear, equippedArmor: { ...gear.equippedArmor, [slot]: a.id } };
      expect(resolveAppearance(loadout)[slot]).toBeDefined();
      return model(loadout);
    });
    expect(resolveAppearance(empty)[slot]).toBeUndefined();
    expect(new Set([model(empty), ...variants]).size).toBe(variants.length + 1);
  }
});

it('混搭存档与 SOS 名片使用同一套外观', () => {
  const state = { ...initial, hr: 8, equippedWeaponId: 'rey_dau_ls', equippedArmor: {
    helm: 'gore_helm', chest: 'arkveld_chest', arms: 'nu_udra_arms', waist: 'rey_dau_waist',
    legs: 'jin_dahaad_legs', charm: 'charm_crit',
  } };
  const restored = importSaveCode(exportSaveCode(state))!;
  expect(model(currentLoadout(restored))).toBe(model(currentLoadout(state)));
  expect(buildMySosCard(state).loadout).toEqual(currentLoadout(state));
});
