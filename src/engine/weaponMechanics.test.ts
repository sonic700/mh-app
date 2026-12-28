import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { MonsterWeaponImpactVfx, StageWideWeaponVfx, WEAPON_SHOWCASE, WeaponCutInBanner } from '../components/sprites/WeaponVfx';
import { presetFor } from '../data/tactics';
import { MOVES } from '../data/weaponActions';
import { advance, startHunt } from '../tests/helpers';
import type { WeaponType } from '../types/game';
import { advanceCycle, interruptWeapon } from './weaponMechanics';
import { stepGameState } from './simulation';

const fight = () => advance(startHunt({ hr: 8, targetMonsterId: 'arkveld' }), 6);

it.each(Object.keys(MOVES) as WeaponType[])('%s 有可达的招式，保留模式不消耗大招', type => {
  const c = fight().combat!;
  const plan = presetFor(type).plan;
  if (type === 'lance') c.weaponSpecialBuffMs = 3000;
  for (let i = 0; i < 16; i++) expect(advanceCycle(type, c, plan, false).special).toBe(false);
  let fired = false;
  for (let i = 0; i < 16 && !fired; i++) fired = advanceCycle(type, c, plan, true).special;
  expect(fired).toBe(true);
  expect(c.actionLockMs).toBe(MOVES[type].lock);
});

it.each([[3, false, 4, 2], [3, true, 5.8, 1], [2, false, 2.6, 1], [2, true, 4.4, 0]] as const)(
  '刃色 %i，追击 %s，倍率 %f，结算剩余 %i', (n, follow, motion, left) => {
    const c = { ...fight().combat!, weaponStage: n, weaponGauge: 90 };
    const plan = { ...presetFor('longsword').plan, level: 2, follow };
    expect(advanceCycle('longsword', c, plan, true).motion).toBeCloseTo(motion);
    expect(c).toMatchObject({ weaponStage: left, weaponGauge: 0, actionLockMs: follow ? 1600 : 1050 });
    expect(advanceCycle('longsword', c, { ...plan, level: 3 }, true).special).toBe(false);
  });

it('修脚时保留红刃，倒地登龙，硬直期间不能见切', () => {
  const s = fight();
  s.tactics.longsword = presetFor('longsword', 'trip');
  const c = s.combat!;
  Object.assign(c, { weaponStage: 3, hunterNextAttackMs: 0 });
  const kept = advance(s, 1, 100);
  expect(kept.combat?.weaponStage).toBe(3);
  c.downMs = 300;
  const used = advance(s, 1, 100);
  expect(used.combat).toMatchObject({ weaponStage: 2, actionLockMs: 1050, lastTarget: 'weak' });
  expect(used.combat!.monsterHp).toBeLessThan(kept.combat!.monsterHp);
  used.combat!.monsterNextAttackMs = 0;
  const hit = stepGameState(used, 250, () => 0).state;
  expect(hit.combat?.lastDefense).toBe('硬抗');
  expect(hit.combat?.weaponStage).toBe(2);
});

it('黄刃斩杀只在低于 15% 时放宽最低刃色', () => {
  const c = { ...fight().combat!, weaponStage: 2, monsterHp: 15, monsterMaxHp: 100 };
  const plan = presetFor('longsword').plan;
  expect(advanceCycle('longsword', c, plan, true).special).toBe(false);
  c.monsterHp--;
  expect(advanceCycle('longsword', c, plan, true).special).toBe(true);
});

it('超解按消耗瓶数结算，三灯螺旋重置精华', () => {
  const c = { ...fight().combat!, weaponStage: 5, weaponSpecialBuffMs: 1000 };
  const plan = presetFor('charge_blade').plan;
  const full = advanceCycle('charge_blade', { ...c }, plan, true);
  expect(advanceCycle('charge_blade', c, { ...plan, keepBottle: true }, true).motion).toBeLessThan(full.motion);
  expect(c.weaponStage).toBe(1);
  c.weaponStage = 3;
  advanceCycle('insect_glaive', c, presetFor('insect_glaive').plan, true);
  expect(c).toMatchObject({ weaponStage: 0, weaponGauge: 0 });
});

it('斩斧留能等待空档，大剑和片手剑受击重置', () => {
  const c = { ...fight().combat!, weaponStage: 1, weaponGauge: 25 };
  const p = presetFor('switch_axe').plan;
  advanceCycle('switch_axe', c, p, false);
  expect(c.weaponGauge).toBe(25);
  expect(advanceCycle('switch_axe', c, p, true).special).toBe(true);
  for (const type of ['greatsword', 'sns'] as const) {
    advanceCycle(type, c, presetFor(type).plan, false);
    interruptWeapon(type, c);
    expect(c).toMatchObject({ weaponStage: 0, weaponGauge: 0 });
  }
});

it('全14类武器均有独立招牌演出配置、特写横幅与专属SVG特效渲染', () => {
  for (const type of Object.keys(MOVES) as WeaponType[]) {
    const meta = WEAPON_SHOWCASE[type];
    expect(meta.signatureTagline.length, type).toBeGreaterThan(4);
    const impactHtml = renderToStaticMarkup(
      createElement(MonsterWeaponImpactVfx, { id: type, weaponType: type, isSpecial: true, isFlayer: false, moveLabel: MOVES[type].name })
    );
    expect(impactHtml, type).toContain('<svg');
    const cutInHtml = renderToStaticMarkup(
      createElement(WeaponCutInBanner, { weaponType: type, moveName: MOVES[type].name })
    );
    expect(cutInHtml, type).toContain(MOVES[type].name);
    // Stage-wide VFX renders cleanly without throwing for all 14 weapons
    renderToStaticMarkup(createElement(StageWideWeaponVfx, { id: type, weaponType: type, isSpecial: true }));
  }
});
