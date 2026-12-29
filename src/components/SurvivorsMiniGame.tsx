import { Flame, RotateCcw, Shield, Skull, Sparkles, Swords, Trophy, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { MONSTER_ICON_SPRITES, WEAPON_HUNTER_IMAGES } from '../data/visuals';
import { resolveWeapon } from '../engine/artian';
import { playBountyClaim, playCrownChime, playLootFanfare } from '../engine/soundFx';
import { STATUS_META } from '../engine/stats';
import type { SurvivorsRewardBundle, SurvivorsRunSummary } from '../engine/survivorsRewards';
import type { GameState, HunterDerivedStats, StatusType, WeaponType } from '../types/game';

interface SurvivorsMiniGameProps {
  state: GameState;
  stats: HunterDerivedStats;
  onFinishRun: (summary: SurvivorsRunSummary) => SurvivorsRewardBundle;
  onClose: () => void;
}

type SkillKey =
  | 'bowgun'
  | 'kinsect'
  | 'lightning'
  | 'fire_nova'
  | 'chainblade'
  | 'magnet_vitality';

interface SkillMeta {
  id: SkillKey;
  icon: string;
  name: string;
  evoName: string;
  color: string;
  maxLv: number;
  desc: (nextLv: number) => string;
}

const SURVIVOR_SKILLS: Record<SkillKey, SkillMeta> = {
  bowgun: {
    id: 'bowgun',
    icon: '🔫',
    name: '主武连射·贯通弹幕',
    evoName: '🔥 龙热机关龙弹·加特林',
    color: '#fbbf24',
    maxLv: 6,
    desc: (lv) =>
      lv === 2
        ? '双联发弹幕 + 攻速提升'
        : lv === 3
          ? '三联扇形弹幕 + 穿透+1'
          : lv === 4
            ? '四联高速齐射 + 伤害+30%'
            : lv === 5
              ? '五联贯通风暴，割草提速！'
              : '★超武觉醒：龙热加特林六联狂扫，极速穿透清屏！',
  },
  kinsect: {
    id: 'kinsect',
    icon: '🦟',
    name: '三灯追击猎虫',
    evoName: '🦋 苍空爆破粉尘风暴',
    color: '#34d399',
    maxLv: 6,
    desc: (lv) =>
      lv === 1
        ? '放出 2 只三灯猎虫自动满场索敌追击怪物（继承异常特效）'
        : lv < 6
          ? `猎虫增至 ${lv + 1} 只，满场高速扑杀且伤害大涨`
          : '★超武觉醒：7只疾风猎虫全屏高速索敌，每次撞击引爆爆破粉尘！',
  },
  lightning: {
    id: 'lightning',
    icon: '⚡',
    name: '煌雷苍雷天罚',
    evoName: '🌩 煌雷灭世天罚雷狱',
    color: '#fde047',
    maxLv: 6,
    desc: (lv) =>
      lv === 1
        ? '周期降下苍雷劈杀随机怪群（范围爆炸）'
        : lv < 6
          ? `同时劈下 ${lv + 1} 道苍雷，雷暴范围扩大`
          : '★超武觉醒：0.7s高频降下7道巨型苍雷雷狱，全屏雷暴！',
  },
  fire_nova: {
    id: 'fire_nova',
    icon: '🔥',
    name: '狱焰爆破火环',
    evoName: '🌋 狱焰灭尽炼狱火海',
    color: '#f97316',
    maxLv: 6,
    desc: (lv) =>
      lv === 1
        ? '周期向四周引爆深渊火环，强力击退并灼烧怪群'
        : lv < 6
          ? `火环冷却缩短、爆破半径与灼伤大幅提升 (Lv.${lv})`
          : '★超武觉醒：超巨型205px炼狱火环高速爆发，强力击退清场！',
  },
  chainblade: {
    id: 'chainblade',
    icon: '🗡',
    name: '锁刃回旋链刃',
    evoName: '⛓ 锁刃灭绝全屏风暴',
    color: '#c084fc',
    maxLv: 6,
    desc: (lv) =>
      lv === 1
        ? '投掷穿透回旋锁刃，往返收割整条直线兽潮'
        : lv < 6
          ? `同时投出 ${Math.min(4, lv)} 道高速巨型锁刃回旋切割`
          : '★超武觉醒：6道巨型紫金锁刃全屏旋转往返，无死角绞杀！',
  },
  magnet_vitality: {
    id: 'magnet_vitality',
    icon: '🧲',
    name: '艾露磁铁·疾走',
    evoName: '👑 艾露皇冠·永恒磁盾',
    color: '#38bdf8',
    maxLv: 6,
    desc: (lv) =>
      lv < 6
        ? `经验吸附范围 +45%、移速 +12%、立刻回血 35% (Lv.${lv})`
        : '★超武觉醒：超大磁吸光环 + 每2.5s自动回复生命 + 极速疾走！',
  },
};

interface WeaponSynergySpec {
  badge: string;
  startBonus?: Partial<Record<SkillKey, number>>;
  primaryStyle: 'bolt' | 'slash_arc' | 'heavy_wave';
  primaryColor?: string;
}

const WEAPON_NIGHT_SYNERGY: Record<WeaponType, WeaponSynergySpec> = {
  insect_glaive: { badge: '🦟虫棍·开局2猎虫', startBonus: { kinsect: 1 }, primaryStyle: 'bolt' },
  longsword: { badge: '⚔太刀·居合月牙斩', primaryStyle: 'slash_arc', primaryColor: '#fb7185' },
  greatsword: { badge: '🗡大剑·真蓄裂地剑气', primaryStyle: 'heavy_wave', primaryColor: '#f59e0b' },
  hammer: { badge: '🔨大锤·震地冲击波', primaryStyle: 'heavy_wave', primaryColor: '#fb923c' },
  dual_blades: { badge: '⚡双剑·开局鬼人链刃', startBonus: { chainblade: 1 }, primaryStyle: 'slash_arc', primaryColor: '#38bdf8' },
  sns: { badge: '🛡片手·开局回旋刃', startBonus: { chainblade: 1 }, primaryStyle: 'slash_arc', primaryColor: '#34d399' },
  switch_axe: { badge: '🔥斩斧·开局属性火环', startBonus: { fire_nova: 1 }, primaryStyle: 'slash_arc', primaryColor: '#f97316' },
  charge_blade: { badge: '⚡盾斧·开局超解火环', startBonus: { fire_nova: 1 }, primaryStyle: 'heavy_wave', primaryColor: '#fbbf24' },
  gunlance: { badge: '💥铳枪·开局龙击火环', startBonus: { fire_nova: 1 }, primaryStyle: 'heavy_wave', primaryColor: '#f97316' },
  lance: { badge: '⚡长枪·开局雷鸣突刺', startBonus: { lightning: 1 }, primaryStyle: 'bolt', primaryColor: '#fde047' },
  hunting_horn: { badge: '🎵狩猎笛·开局响玉雷击', startBonus: { lightning: 1 }, primaryStyle: 'heavy_wave', primaryColor: '#a78bfa' },
  heavy_bowgun: { badge: '🔫重弩·开局双联贯通', startBonus: { bowgun: 2 }, primaryStyle: 'bolt', primaryColor: '#fbbf24' },
  light_bowgun: { badge: '🔫轻弩·开局双联速射', startBonus: { bowgun: 2 }, primaryStyle: 'bolt', primaryColor: '#38bdf8' },
  bow: { badge: '🏹弓·开局双发龙之箭', startBonus: { bowgun: 2 }, primaryStyle: 'bolt', primaryColor: '#34d399' },
};

const SKILL_KEYS = Object.keys(SURVIVOR_SKILLS) as SkillKey[];
const RUN_DURATION_SEC = 90;

interface Enemy {
  id: number;
  kind: 'swarm' | 'shooter' | 'elite_dosha' | 'elite_rey' | 'boss_arkveld';
  monsterId: string;
  name: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  radius: number;
  damage: number;
  color: string;
  hitFlash: number;
  shootCd: number;
  xpValue: number;
  phase: number;
  paraTimer: number;
  poisonTimer: number;
  poisonTick: number;
  sleepTimer: number;
  blastBuild: number;
}

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  pierce: number;
  radius: number;
  color: string;
  life: number;
  kind: 'bolt' | 'slash_arc' | 'heavy_wave' | 'chainblade';
  age: number;
  hitSet: Set<number>;
  evolved?: boolean;
}

interface ArenaPickup {
  id: number;
  kind: 'vigorwasp' | 'barrel_bomb' | 'gold_magnet';
  x: number;
  y: number;
  life: number;
}

interface KinsectUnit {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  color: string;
  targetId: number | null;
  hitCd: number;
  trail: Array<{ x: number; y: number }>;
}

interface EnemyOrb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  radius: number;
  color: string;
  life: number;
  style: 'flame' | 'bolt' | 'chain';
}

interface XpGem {
  x: number;
  y: number;
  value: number;
  mega?: boolean;
  magnetAll?: boolean;
}

interface FxRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  life: number;
  maxLife: number;
  kind: 'nova' | 'lightning' | 'hit';
}

interface FloatNum {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

interface HudSnapshot {
  timeLeft: number;
  hp: number;
  maxHp: number;
  kills: number;
  elitesKilled: number;
  level: number;
  xp: number;
  xpNeed: number;
  bossName: string | null;
  bossHpRatio: number;
  skills: Record<SkillKey, number>;
  alertText: string | null;
}

export function SurvivorsMiniGame({
  state,
  stats,
  onFinishRun,
  onClose,
}: SurvivorsMiniGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [runSeed, setRunSeed] = useState(1);
  const [levelUpChoices, setLevelUpChoices] = useState<SkillKey[] | null>(null);
  const [result, setResult] = useState<{
    summary: SurvivorsRunSummary;
    bundle: SurvivorsRewardBundle;
  } | null>(null);

  const [hud, setHud] = useState<HudSnapshot>({
    timeLeft: RUN_DURATION_SEC,
    hp: 100,
    maxHp: 100,
    kills: 0,
    elitesKilled: 0,
    level: 1,
    xp: 0,
    xpNeed: 18,
    bossName: null,
    bossHpRatio: 0,
    skills: {
      bowgun: 1,
      kinsect: 0,
      lightning: 0,
      fire_nova: 0,
      chainblade: 0,
      magnet_vitality: 0,
    },
    alertText: null,
  });

  // Mutable engine ref so 60fps rAF loop never triggers React re-renders except throttled HUD & modals
  const engineRef = useRef<{
    paused: boolean;
    ended: boolean;
    finishNow: (victory: boolean) => void;
    pickSkill: (key: SkillKey) => void;
  } | null>(null);

  // Gear synergy multiplier from main idle hunter stats (snapshotted cleanly per run via refs!)
  const powerBonus = 1 + Math.min(1.6, Math.max(0, (stats.trueRaw - 90) / 170));
  const critChance = Math.min(0.65, 0.1 + stats.weaknessAffinity / 180);
  const playerMaxHpBase = Math.round(110 + Math.min(140, stats.defense * 0.28));
  const weaponType = resolveWeapon(state, state.equippedWeaponId).type;
  const weaponStatus: StatusType = stats.status;
  const synergySpec = WEAPON_NIGHT_SYNERGY[weaponType];

  const latestPropsRef = useRef({
    onFinishRun,
    soundEnabled: state.soundEnabled,
    powerBonus,
    critChance,
    playerMaxHpBase,
    weaponType,
    weaponStatus,
  });
  useEffect(() => {
    latestPropsRef.current = {
      onFinishRun,
      soundEnabled: state.soundEnabled,
      powerBonus,
      critChance,
      playerMaxHpBase,
      weaponType,
      weaponStatus,
    };
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const runPowerBonus = latestPropsRef.current.powerBonus;
    const runCritChance = latestPropsRef.current.critChance;
    const runMaxHpBase = latestPropsRef.current.playerMaxHpBase;
    const runWeaponType = latestPropsRef.current.weaponType;
    const runStatus = latestPropsRef.current.weaponStatus;
    const runSynergy = WEAPON_NIGHT_SYNERGY[runWeaponType];

    // Preload real MH Wilds Hunter Weapon Portrait & Monster 2x2 Emblem Sheets (0 extra APK bytes!)
    const imgCache: Record<string, HTMLImageElement> = {};
    const loadImg = (src: string) => {
      if (imgCache[src]) return imgCache[src];
      const img = new Image();
      img.src = src;
      imgCache[src] = img;
      return img;
    };
    const hunterImg = loadImg(WEAPON_HUNTER_IMAGES[runWeaponType]);
    for (const mId of ['chatacabra', 'lala_barina', 'quematrice', 'doshaguma', 'rey_dau', 'arkveld']) {
      const sp = MONSTER_ICON_SPRITES[mId];
      if (sp) loadImg(sp.sheet);
    }

    const drawPolygonPath = (cx: number, cy: number, r: number, sides: number, rot = 0) => {
      ctx.beginPath();
      for (let i = 0; i < sides; i++) {
        const a = rot + (i * Math.PI * 2) / sides;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };

    const drawStarPath = (cx: number, cy: number, outerR: number, innerR: number, points: number, rot = 0) => {
      ctx.beginPath();
      for (let i = 0; i < points * 2; i++) {
        const rad = i % 2 === 0 ? outerR : innerR;
        const a = rot + (i * Math.PI) / points;
        const px = cx + Math.cos(a) * rad;
        const py = cy + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };

    const drawMonsterSpriteInClip = (monsterId: string, cx: number, cy: number, size: number) => {
      const sp = MONSTER_ICON_SPRITES[monsterId];
      if (!sp) return false;
      const img = imgCache[sp.sheet];
      if (!img || !img.complete || img.naturalWidth === 0) return false;
      const halfW = img.naturalWidth / 2;
      const halfH = img.naturalHeight / 2;
      const sx = sp.pos.startsWith('100%') ? halfW : 0;
      const sy = sp.pos.endsWith('100%') ? halfH : 0;
      // Crop slightly inward (6%) to trim sheet edge borders cleanly
      const padX = halfW * 0.06;
      const padY = halfH * 0.06;
      ctx.drawImage(
        img,
        sx + padX,
        sy + padY,
        halfW - padX * 2,
        halfH - padY * 2,
        cx - size,
        cy - size,
        size * 2,
        size * 2
      );
      return true;
    };

    let W = 390;
    let H = 640;
    let canvasLeft = 0;
    let canvasTop = 0;
    const syncRect = () => {
      const rect = canvas.getBoundingClientRect();
      canvasLeft = rect.left;
      canvasTop = rect.top;
      return rect;
    };
    const resize = () => {
      const rect = syncRect();
      W = Math.max(300, Math.floor(rect.width));
      H = Math.max(380, Math.floor(rect.height));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let nextId = 1;
    let elapsed = 0;
    let kills = 0;
    let elitesKilled = 0;
    let bossKilled = false;
    let level = 1;
    let xp = 0;
    let xpNeed = 14;
    let shake = 0;
    const statusHint =
      runStatus !== 'none'
        ? ` + ${STATUS_META[runStatus].icon}${STATUS_META[runStatus].label}特效弹`
        : '';
    let alertText: string | null = `🌙 ${runSynergy.badge}${statusHint}已激活！捡蜜虫/爆桶/磁铁，满级解锁超武！`;
    let alertTimer = 3.2;

    const skills: Record<SkillKey, number> = {
      bowgun: 1,
      kinsect: 0,
      lightning: 0,
      fire_nova: 0,
      chainblade: 0,
      magnet_vitality: 0,
      ...(runSynergy.startBonus ?? {}),
    };

    const player = {
      x: W / 2,
      y: H * 0.56,
      hp: runMaxHpBase,
      maxHp: runMaxHpBase,
      invuln: 0,
      orbitAngle: 0,
      aimAngle: -Math.PI / 2,
      walkPhase: 0,
    };

    const dustMotes = Array.from({ length: 22 }, (_, i) => ({
      x: ((i * 73) % 390),
      y: ((i * 119) % 640),
      vy: 8 + (i % 5) * 4,
      sz: 1.2 + (i % 3) * 0.8,
      alpha: 0.16 + (i % 4) * 0.08,
    }));

    const enemies: Enemy[] = [];
    const bullets: Bullet[] = [];
    const enemyOrbs: EnemyOrb[] = [];
    const gems: XpGem[] = [];
    const pickups: ArenaPickup[] = [];
    const kinsects: KinsectUnit[] = [];
    const fxRings: FxRing[] = [];
    const floatNums: FloatNum[] = [];

    let spawnTimer = 0.2;
    let pickupTimer = 7.5;
    let magnetHealCd = 2.5;
    let bowgunCd = 0.1;
    let lightningCd = 1.6;
    let novaCd = 2.2;
    let chainCd = 1.4;
    let elite30Spawned = false;
    let elite60Spawned = false;
    let boss75Spawned = false;
    let hudSyncTimer = 0;
    let magnetVacuumTimer = 0;

    // Input state (zero-latency native touch + mouse pointer joystick + keyboard)
    const keys = new Set<string>();
    const joy = {
      active: false,
      pointerId: -1,
      touchId: -1,
      originX: 0,
      originY: 0,
      curX: 0,
      curY: 0,
      dx: 0,
      dy: 0,
    };

    const resetJoy = () => {
      joy.active = false;
      joy.pointerId = -1;
      joy.touchId = -1;
      joy.dx = 0;
      joy.dy = 0;
    };

    const updateJoyVector = (x: number, y: number) => {
      joy.curX = x;
      joy.curY = y;
      let vx = x - joy.originX;
      let vy = y - joy.originY;
      const len = Math.hypot(vx, vy);
      // Dynamic floating origin follow: keeps stick crisp so reversing direction has zero dead-travel delay!
      const followRadius = 48;
      if (len > followRadius) {
        joy.originX = x - (vx / len) * followRadius;
        joy.originY = y - (vy / len) * followRadius;
        vx = x - joy.originX;
        vy = y - joy.originY;
      }
      const nextLen = Math.hypot(vx, vy);
      if (nextLen > 4) {
        const clamped = Math.min(1, nextLen / 38);
        joy.dx = (vx / nextLen) * clamped;
        joy.dy = (vy / nextLen) * clamped;
      } else {
        joy.dx = 0;
        joy.dy = 0;
      }
    };

    // Native Touch handlers (zero-reflow, instant stop on touchend/touchcancel in Android WebView!)
    const onTouchStart = (e: TouchEvent) => {
      e.preventDefault();
      if (joy.active || e.changedTouches.length === 0) return;
      syncRect();
      const t = e.changedTouches[0];
      joy.active = true;
      joy.touchId = t.identifier;
      joy.pointerId = -1;
      joy.originX = t.clientX - canvasLeft;
      joy.originY = t.clientY - canvasTop;
      joy.curX = joy.originX;
      joy.curY = joy.originY;
      joy.dx = 0;
      joy.dy = 0;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!joy.active || joy.touchId === -1) return;
      e.preventDefault();
      if (e.touches.length === 0) {
        resetJoy();
        return;
      }
      for (let i = 0; i < e.touches.length; i++) {
        const t = e.touches[i];
        if (t.identifier === joy.touchId) {
          updateJoyVector(t.clientX - canvasLeft, t.clientY - canvasTop);
          return;
        }
      }
      resetJoy();
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (!joy.active || joy.touchId === -1) return;
      if (e.touches.length === 0) {
        resetJoy();
        return;
      }
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === joy.touchId) {
          resetJoy();
          return;
        }
      }
    };

    // Pointer handlers for mouse / stylus (touch is handled natively above to avoid WebView synthetic delay)
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || joy.active) return;
      syncRect();
      joy.active = true;
      joy.pointerId = e.pointerId;
      joy.touchId = -1;
      joy.originX = e.clientX - canvasLeft;
      joy.originY = e.clientY - canvasTop;
      joy.curX = joy.originX;
      joy.curY = joy.originY;
      joy.dx = 0;
      joy.dy = 0;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || !joy.active || e.pointerId !== joy.pointerId) return;
      if (e.pointerType === 'mouse' && e.buttons === 0) {
        resetJoy();
        return;
      }
      updateJoyVector(e.clientX - canvasLeft, e.clientY - canvasTop);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      if (e.pointerId === joy.pointerId || !joy.active) {
        resetJoy();
      }
    };
    const onBlurOrHide = () => {
      resetJoy();
      keys.clear();
    };

    const onKeyDown = (e: KeyboardEvent) => keys.add(e.key.toLowerCase());
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());

    canvas.addEventListener('touchstart', onTouchStart, { passive: false });
    canvas.addEventListener('touchmove', onTouchMove, { passive: false });
    canvas.addEventListener('touchend', onTouchEnd, { passive: false });
    canvas.addEventListener('touchcancel', onTouchEnd, { passive: false });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchEnd, { passive: true });
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('lostpointercapture', onPointerUp);
    window.addEventListener('blur', onBlurOrHide);
    document.addEventListener('visibilitychange', onBlurOrHide);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const api = {
      paused: false,
      ended: false,
      finishNow(victory: boolean) {
        if (api.ended) return;
        api.ended = true;
        api.paused = true;
        resetJoy();
        keys.clear();
        const summary: SurvivorsRunSummary = {
          survivedSec: Math.min(RUN_DURATION_SEC, elapsed),
          kills,
          elitesKilled,
          bossKilled,
          victory: victory || bossKilled,
          maxLevel: level,
        };
        const bundle = latestPropsRef.current.onFinishRun(summary);
        if (bundle.grade === 'S' || bundle.grade === 'A') {
          playCrownChime(latestPropsRef.current.soundEnabled);
        } else {
          playLootFanfare(true, latestPropsRef.current.soundEnabled);
        }
        setLevelUpChoices(null);
        setResult({ summary, bundle });
      },
      pickSkill(key: SkillKey) {
        if (skills[key] < SURVIVOR_SKILLS[key].maxLv) {
          skills[key] += 1;
        }
        if (skills[key] === 6) {
          alertText = `🌟 【超武进化觉醒！】${SURVIVOR_SKILLS[key].evoName} 已降临战场！`;
          alertTimer = 3.2;
          shake = Math.max(shake, 6);
          playCrownChime(latestPropsRef.current.soundEnabled);
        } else {
          playBountyClaim(latestPropsRef.current.soundEnabled);
        }
        if (key === 'magnet_vitality') {
          player.maxHp += 18;
          player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.35));
        }
        resetJoy();
        setLevelUpChoices(null);
        api.paused = false;
      },
    };
    engineRef.current = api;

    const spawnEdgePos = () => {
      const side = Math.floor(Math.random() * 4);
      const pad = 22;
      if (side === 0) return { x: Math.random() * W, y: -pad };
      if (side === 1) return { x: W + pad, y: Math.random() * H };
      if (side === 2) return { x: Math.random() * W, y: H + pad };
      return { x: -pad, y: Math.random() * H };
    };

    const baseEnemyStatus = {
      paraTimer: 0,
      poisonTimer: 0,
      poisonTick: 0.65,
      sleepTimer: 0,
      blastBuild: 0,
    };

    const spawnEnemy = (kind: Enemy['kind']) => {
      const pos = spawnEdgePos();
      const waveMult = 1 + elapsed / 52;
      const phase = Math.random() * Math.PI * 2;
      if (kind === 'elite_dosha') {
        enemies.push({
          id: nextId++,
          kind,
          monsterId: 'doshaguma',
          name: '精英·辟兽',
          x: pos.x,
          y: pos.y,
          hp: Math.round(280 * runPowerBonus),
          maxHp: Math.round(280 * runPowerBonus),
          speed: 74,
          radius: 23,
          damage: 18,
          color: '#f59e0b',
          hitFlash: 0,
          shootCd: 99,
          xpValue: 26,
          phase,
          ...baseEnemyStatus,
        });
        alertText = '⚠ 30s 精英【辟兽】冲锋来袭！击破掉落全屏磁铁！';
        alertTimer = 3.0;
        return;
      }
      if (kind === 'elite_rey') {
        enemies.push({
          id: nextId++,
          kind,
          monsterId: 'rey_dau',
          name: '精英·煌雷龙',
          x: pos.x,
          y: pos.y,
          hp: Math.round(520 * runPowerBonus),
          maxHp: Math.round(520 * runPowerBonus),
          speed: 62,
          radius: 26,
          damage: 22,
          color: '#fde047',
          hitFlash: 0,
          shootCd: 1.8,
          xpValue: 40,
          phase,
          ...baseEnemyStatus,
        });
        alertText = '⚡ 60s 霸主【煌雷龙】降临！注意躲避苍雷弹幕！';
        alertTimer = 3.2;
        return;
      }
      if (kind === 'boss_arkveld') {
        enemies.push({
          id: nextId++,
          kind,
          monsterId: 'arkveld',
          name: '终局BOSS·锁刃龙',
          x: W / 2,
          y: -28,
          hp: Math.round(1100 * runPowerBonus),
          maxHp: Math.round(1100 * runPowerBonus),
          speed: 58,
          radius: 32,
          damage: 26,
          color: '#c084fc',
          hitFlash: 0,
          shootCd: 1.7,
          xpValue: 80,
          phase,
          ...baseEnemyStatus,
        });
        alertText = '👑 终局 BOSS【锁刃龙】降临！击破或撑满 90s 拿 S 级宝玉大奖！';
        alertTimer = 3.8;
        shake = 8;
        return;
      }
      if (kind === 'shooter') {
        enemies.push({
          id: nextId++,
          kind,
          monsterId: 'quematrice',
          name: '炎尾龙',
          x: pos.x,
          y: pos.y,
          hp: Math.round(42 * waveMult * runPowerBonus),
          maxHp: Math.round(42 * waveMult * runPowerBonus),
          speed: 48,
          radius: 15,
          damage: 12,
          color: '#fb7185',
          hitFlash: 0,
          shootCd: 2.2 + Math.random(),
          xpValue: 6,
          phase,
          ...baseEnemyStatus,
        });
        return;
      }
      const isSpiderWave = elapsed >= 35;
      enemies.push({
        id: nextId++,
        kind: 'swarm',
        monsterId: isSpiderWave ? 'lala_barina' : 'chatacabra',
        name: isSpiderWave ? '刺花蛛群' : '缠蛙群',
        x: pos.x,
        y: pos.y,
        hp: Math.round(28 * waveMult * runPowerBonus),
        maxHp: Math.round(28 * waveMult * runPowerBonus),
        speed: 58 + Math.random() * 24 + elapsed * 0.25,
        radius: 13,
        damage: 10,
        color: isSpiderWave ? '#f43f5e' : '#4ade80',
        hitFlash: 0,
        shootCd: 99,
        xpValue: 4,
        phase,
        ...baseEnemyStatus,
      });
    };

    const damageEnemy = (
      e: Enemy,
      baseDmg: number,
      knockX = 0,
      knockY = 0,
      opts?: { applyStatus?: boolean; isChainBlast?: boolean; labelColor?: string }
    ) => {
      if (e.hp <= 0) return;
      const isWakeUp = e.sleepTimer > 0 && !opts?.isChainBlast;
      const paraBonus = e.paraTimer > 0 ? 1.2 : 1;
      const isCrit = isWakeUp || Math.random() < runCritChance;
      const dmg = Math.max(
        1,
        Math.round(baseDmg * paraBonus * (isWakeUp ? 2.0 : isCrit ? 1.55 : 1))
      );
      if (isWakeUp) e.sleepTimer = 0;
      e.hp -= dmg;
      e.hitFlash = 0.12;
      if (e.kind === 'swarm' || e.kind === 'shooter') {
        e.x += knockX;
        e.y += knockY;
      }
      if (floatNums.length < 34) {
        floatNums.push({
          x: e.x + (Math.random() - 0.5) * 14,
          y: e.y - e.radius,
          text: isWakeUp ? `💤2×${dmg}!` : isCrit ? `${dmg}!` : `${dmg}`,
          color: opts?.labelColor ?? (isWakeUp ? '#93c5fd' : isCrit ? '#fde047' : '#f8fafc'),
          life: isWakeUp ? 0.65 : 0.45,
        });
      }

      // Inherit Equipped Main-Weapon Status Ailment (麻痹定身 / 毒传染 / 爆破连锁 / 睡眠2×眠斩!)
      if (opts?.applyStatus && runStatus !== 'none' && e.hp > 0) {
        const isBossOrElite = e.kind !== 'swarm' && e.kind !== 'shooter';
        if (runStatus === 'paralysis' && e.paraTimer <= 0) {
          if (Math.random() < (isBossOrElite ? 0.1 : 0.28)) {
            e.paraTimer = isBossOrElite ? 1.1 : 1.85;
            if (floatNums.length < 34) {
              floatNums.push({ x: e.x, y: e.y - e.radius - 10, text: '⚡麻痹!', color: '#facc15', life: 0.55 });
            }
          }
        } else if (runStatus === 'poison') {
          if (Math.random() < 0.46) {
            e.poisonTimer = 5.0;
          }
        } else if (runStatus === 'sleep' && e.sleepTimer <= 0 && !isWakeUp) {
          if (Math.random() < (isBossOrElite ? 0.08 : 0.22)) {
            e.sleepTimer = isBossOrElite ? 1.4 : 2.5;
            if (floatNums.length < 34) {
              floatNums.push({ x: e.x, y: e.y - e.radius - 10, text: '💤昏睡', color: '#60a5fa', life: 0.55 });
            }
          }
        } else if (runStatus === 'blast' && !opts?.isChainBlast) {
          e.blastBuild += isBossOrElite ? 22 : 42;
          if (e.blastBuild >= 100) {
            e.blastBuild = 0;
            const blastR = 64;
            const blastDmg = Math.round(baseDmg * 0.95);
            fxRings.push({
              x: e.x,
              y: e.y,
              r: 10,
              maxR: blastR,
              color: '#fb923c',
              life: 0.26,
              maxLife: 0.26,
              kind: 'nova',
            });
            shake = Math.max(shake, 2.8);
            if (floatNums.length < 34) {
              floatNums.push({ x: e.x, y: e.y - e.radius - 12, text: `💥${blastDmg}!`, color: '#fb923c', life: 0.6 });
            }
            for (const other of enemies) {
              if (other.hp > 0 && Math.hypot(other.x - e.x, other.y - e.y) <= blastR + other.radius) {
                damageEnemy(other, blastDmg, 0, 0, { isChainBlast: true, labelColor: '#fb923c' });
              }
            }
          }
        }
      }

      if (e.hp <= 0) {
        kills += 1;
        // Poison Death Contagion (☠剧毒传染扩散!)
        if (e.poisonTimer > 0) {
          const spreadR = 72;
          fxRings.push({
            x: e.x,
            y: e.y,
            r: 8,
            maxR: spreadR,
            color: '#c084fc',
            life: 0.3,
            maxLife: 0.3,
            kind: 'nova',
          });
          for (const other of enemies) {
            if (other.id !== e.id && other.hp > 0 && Math.hypot(other.x - e.x, other.y - e.y) <= spreadR) {
              other.poisonTimer = Math.max(other.poisonTimer, 4.5);
            }
          }
        }
        const isElite = e.kind === 'elite_dosha' || e.kind === 'elite_rey';
        const isBoss = e.kind === 'boss_arkveld';
        if (isElite) {
          elitesKilled += 1;
          shake = 6;
          gems.push({ x: e.x, y: e.y, value: e.xpValue, mega: true, magnetAll: true });
          alertText = `🏆 击破【${e.name}】！已锁定霸主宝玉与稀有材料奖励！`;
          alertTimer = 2.6;
        } else if (isBoss) {
          bossKilled = true;
          elitesKilled += 1;
          shake = 10;
          api.finishNow(true);
        } else {
          gems.push({ x: e.x, y: e.y, value: e.xpValue });
        }
      }
    };

    const openLevelUp = () => {
      const available = SKILL_KEYS.filter((k) => skills[k] < SURVIVOR_SKILLS[k].maxLv);
      if (available.length === 0) {
        player.hp = Math.min(player.maxHp, player.hp + 20);
        return;
      }
      const shuffled = [...available].sort(() => Math.random() - 0.5);
      resetJoy();
      api.paused = true;
      setLevelUpChoices(shuffled.slice(0, 3));
    };

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      rafId = window.requestAnimationFrame(frame);
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      if (!api.paused && !api.ended) {
        elapsed += dt;
        if (elapsed >= RUN_DURATION_SEC) {
          api.finishNow(true);
          return;
        }
        if (alertTimer > 0) {
          alertTimer -= dt;
          if (alertTimer <= 0) alertText = null;
        }
        if (shake > 0) shake = Math.max(0, shake - dt * 22);
        if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
        if (magnetVacuumTimer > 0) magnetVacuumTimer = Math.max(0, magnetVacuumTimer - dt);

        // 1. Move Player (Instant dead-stop when finger lifts!)
        let mx = joy.active ? joy.dx : 0;
        let my = joy.active ? joy.dy : 0;
        if (!joy.active) {
          if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
          if (keys.has('d') || keys.has('arrowright')) mx += 1;
          if (keys.has('w') || keys.has('arrowup')) my -= 1;
          if (keys.has('s') || keys.has('arrowdown')) my += 1;
          const kLen = Math.hypot(mx, my);
          if (kLen > 1) {
            mx /= kLen;
            my /= kLen;
          }
        }
        const moveSpeed = 165 * (1 + skills.magnet_vitality * 0.12);
        player.x = Math.max(18, Math.min(W - 18, player.x + mx * moveSpeed * dt));
        player.y = Math.max(54, Math.min(H - 22, player.y + my * moveSpeed * dt));
        if (Math.hypot(mx, my) > 0.1) {
          player.walkPhase += dt * 13;
        }
        for (const m of dustMotes) {
          m.y = (m.y + m.vy * dt) % H;
        }

        // 2. Wave Spawner
        spawnTimer -= dt;
        if (spawnTimer <= 0 && enemies.length < 65) {
          const interval = Math.max(0.24, 0.72 - elapsed * 0.0055);
          spawnTimer = interval;
          const burst = elapsed > 55 ? 3 : elapsed > 25 ? 2 : 1;
          for (let b = 0; b < burst; b++) {
            spawnEnemy(elapsed > 25 && Math.random() < 0.22 ? 'shooter' : 'swarm');
          }
        }
        if (!elite30Spawned && elapsed >= 30) {
          elite30Spawned = true;
          spawnEnemy('elite_dosha');
        }
        if (!elite60Spawned && elapsed >= 60) {
          elite60Spawned = true;
          spawnEnemy('elite_rey');
        }
        if (!boss75Spawned && elapsed >= 75) {
          boss75Spawned = true;
          spawnEnemy('boss_arkveld');
        }

        // 2-B. Arena Random Pickups Spawner (💚回复蜜虫 / 💣大爆弹桶G / 🧲黄金磁铁)
        pickupTimer -= dt;
        if (pickupTimer <= 0 && pickups.length < 3) {
          pickupTimer = 10.5;
          const roll = Math.random();
          const kind: ArenaPickup['kind'] =
            player.hp < player.maxHp * 0.65 && roll < 0.5
              ? 'vigorwasp'
              : roll < 0.36
                ? 'vigorwasp'
                : roll < 0.72
                  ? 'barrel_bomb'
                  : 'gold_magnet';
          pickups.push({
            id: nextId++,
            kind,
            x: 42 + Math.random() * Math.max(40, W - 84),
            y: 86 + Math.random() * Math.max(80, H - 172),
            life: 24,
          });
        }

        // Lv.6 Evolved Magnet Vitality: Eternal Shield Auto-Heal!
        if (skills.magnet_vitality >= 6) {
          magnetHealCd -= dt;
          if (magnetHealCd <= 0) {
            magnetHealCd = 2.5;
            const healAmt = Math.max(6, Math.round(player.maxHp * 0.05));
            player.hp = Math.min(player.maxHp, player.hp + healAmt);
          }
        }

        // 3. Auto-Fire Weapon Skills (with Lv.6 Super-Weapon Evolutions & Main-Weapon Style!)
        // 3A. Primary Attack (Bowgun Gatling / Longsword Iai Crescent / Greatsword-Hammer Cleave Wave)
        bowgunCd -= dt;
        if (bowgunCd <= 0 && enemies.length > 0) {
          const lv = skills.bowgun;
          const isEvo = lv >= 6;
          bowgunCd = isEvo ? 0.13 : Math.max(0.22, 0.54 - (lv - 1) * 0.075);
          let nearest = enemies[0];
          let minD = Infinity;
          for (const e of enemies) {
            const d = Math.hypot(e.x - player.x, e.y - player.y);
            if (d < minD) {
              minD = d;
              nearest = e;
            }
          }
          const baseAng = Math.atan2(nearest.y - player.y, nearest.x - player.x);
          player.aimAngle = baseAng;
          const count = isEvo ? 6 : lv;
          const spread = count === 1 ? 0 : isEvo ? 0.11 : 0.14;
          const pStyle = runSynergy.primaryStyle;
          const baseColor =
            runStatus !== 'none'
              ? STATUS_META[runStatus].color
              : isEvo
                ? '#fb923c'
                : (runSynergy.primaryColor ?? (lv >= 5 ? '#f97316' : '#fbbf24'));
          for (let i = 0; i < count; i++) {
            const ang = baseAng + (i - (count - 1) / 2) * spread + (isEvo ? (Math.random() - 0.5) * 0.05 : 0);
            const speed = pStyle === 'heavy_wave' ? 350 : pStyle === 'slash_arc' ? 390 : isEvo ? 480 : 420;
            bullets.push({
              x: player.x,
              y: player.y,
              vx: Math.cos(ang) * speed,
              vy: Math.sin(ang) * speed,
              damage: Math.round((24 + lv * 7.5 + (isEvo ? 10 : 0)) * runPowerBonus),
              pierce: isEvo ? 4 : pStyle !== 'bolt' ? Math.max(2, lv >= 3 ? 3 : 2) : lv >= 3 ? 2 : 1,
              radius: pStyle === 'heavy_wave' ? 11 : pStyle === 'slash_arc' ? 9 : isEvo ? 6.5 : 5,
              color: baseColor,
              life: 1.5,
              kind: pStyle,
              age: 0,
              hitSet: new Set(),
              evolved: isEvo,
            });
          }
        }

        // 3B. Autonomous Hunter-Killer Kinsects (Full-Arena Target-Seeking & Diving Strikes!)
        if (skills.kinsect > 0) {
          const kLv = skills.kinsect;
          const isEvo = kLv >= 6;
          const desiredCount = isEvo ? 7 : kLv + 1;
          while (kinsects.length < desiredCount) {
            const idx = kinsects.length;
            const spawnAng = (idx * Math.PI * 2) / desiredCount;
            kinsects.push({
              id: nextId++,
              x: player.x + Math.cos(spawnAng) * 26,
              y: player.y + Math.sin(spawnAng) * 26,
              vx: Math.cos(spawnAng) * 180,
              vy: Math.sin(spawnAng) * 180,
              angle: spawnAng,
              color: idx % 3 === 0 ? '#fb7185' : idx % 3 === 1 ? '#f8fafc' : '#34d399',
              targetId: null,
              hitCd: 0,
              trail: [],
            });
          }

          const kSpeed = isEvo ? 430 : 255 + kLv * 28;
          const steerRate = isEvo ? 11.5 : 8.5;
          const assignedIds = new Set<number>();
          for (const k of kinsects) {
            if (k.targetId !== null) {
              const curT = enemies.find((e) => e.id === k.targetId && e.hp > 0);
              if (curT) assignedIds.add(curT.id);
              else k.targetId = null;
            }
          }

          for (const k of kinsects) {
            if (k.hitCd > 0) k.hitCd = Math.max(0, k.hitCd - dt);

            // Pick a live monster to hunt (spread across targets so Kinsects swarm the field!)
            let target = k.targetId !== null ? enemies.find((e) => e.id === k.targetId && e.hp > 0) : undefined;
            if (!target && enemies.length > 0) {
              let best: Enemy | undefined;
              let bestScore = Infinity;
              for (const e of enemies) {
                if (e.hp <= 0) continue;
                const d = Math.hypot(e.x - k.x, e.y - k.y);
                const crowdPenalty = assignedIds.has(e.id) ? 140 : 0;
                const bossBonus = e.kind === 'boss_arkveld' || e.kind === 'elite_rey' || e.kind === 'elite_dosha' ? -70 : 0;
                const sc = d + crowdPenalty + bossBonus;
                if (sc < bestScore) {
                  bestScore = sc;
                  best = e;
                }
              }
              if (best) {
                target = best;
                k.targetId = best.id;
                assignedIds.add(best.id);
              }
            }

            // Fly toward target monster (or rally back near hunter when arena is clear)
            const goalX = target ? target.x : player.x + Math.cos(elapsed * 2.5 + k.id) * 44;
            const goalY = target ? target.y : player.y + Math.sin(elapsed * 2.5 + k.id) * 44;
            const dx = goalX - k.x;
            const dy = goalY - k.y;
            const dist = Math.hypot(dx, dy) || 1;
            const desVx = (dx / dist) * kSpeed;
            const desVy = (dy / dist) * kSpeed;
            const blend = Math.min(1, dt * steerRate);
            k.vx += (desVx - k.vx) * blend;
            k.vy += (desVy - k.vy) * blend;
            k.x = Math.max(8, Math.min(W - 8, k.x + k.vx * dt));
            k.y = Math.max(46, Math.min(H - 12, k.y + k.vy * dt));
            k.angle = Math.atan2(k.vy, k.vx);

            // Record sleek flight trail
            k.trail.push({ x: k.x, y: k.y });
            if (k.trail.length > 6) k.trail.shift();

            // Strike any enemy collided with on the dive!
            if (k.hitCd <= 0) {
              for (const e of enemies) {
                if (e.hp > 0 && Math.hypot(e.x - k.x, e.y - k.y) < e.radius + (isEvo ? 15 : 12)) {
                  k.hitCd = isEvo ? 0.16 : 0.24;
                  const kDmg = Math.round((20 + kLv * 9 + (isEvo ? 14 : 0)) * runPowerBonus);
                  const pushAng = Math.atan2(k.vy, k.vx);
                  damageEnemy(e, kDmg, Math.cos(pushAng) * 14, Math.sin(pushAng) * 14, { applyStatus: true });
                  // Swoop bounce slightly past target & switch if target died
                  k.vx = Math.cos(pushAng + 0.55) * kSpeed * 0.9;
                  k.vy = Math.sin(pushAng + 0.55) * kSpeed * 0.9;
                  if (e.hp <= 0) k.targetId = null;

                  if (isEvo) {
                    fxRings.push({
                      x: k.x,
                      y: k.y,
                      r: 6,
                      maxR: 52,
                      color: '#34d399',
                      life: 0.22,
                      maxLife: 0.22,
                      kind: 'nova',
                    });
                    for (const splash of enemies) {
                      if (splash.id !== e.id && splash.hp > 0 && Math.hypot(splash.x - k.x, splash.y - k.y) <= 52) {
                        damageEnemy(splash, Math.round(kDmg * 0.65), 0, 0, { isChainBlast: true, labelColor: '#34d399' });
                      }
                    }
                  }
                  break;
                }
              }
            }
          }
        }

        // 3C. Rey Dau Thunder Strikes (Lv.6 Evolved: 7 Massive Sky-Bolts every 0.7s!)
        if (skills.lightning > 0) {
          lightningCd -= dt;
          if (lightningCd <= 0 && enemies.length > 0) {
            const lLv = skills.lightning;
            const isEvo = lLv >= 6;
            lightningCd = isEvo ? 0.68 : Math.max(0.85, 2.0 - lLv * 0.22);
            const strikes = isEvo ? 7 : lLv + 1;
            const aoeR = isEvo ? 92 : 46 + lLv * 7;
            for (let s = 0; s < strikes; s++) {
              const target = enemies[Math.floor(Math.random() * enemies.length)];
              if (!target) break;
              fxRings.push({
                x: target.x,
                y: target.y,
                r: 8,
                maxR: aoeR,
                color: isEvo ? '#67e8f9' : '#fde047',
                life: 0.3,
                maxLife: 0.3,
                kind: 'lightning',
              });
              for (const e of enemies) {
                if (e.hp > 0 && Math.hypot(e.x - target.x, e.y - target.y) <= aoeR + e.radius) {
                  damageEnemy(e, Math.round((34 + lLv * 12 + (isEvo ? 18 : 0)) * runPowerBonus));
                }
              }
            }
          }
        }

        // 3D. Nu Udra Fire Nova (Lv.6 Evolved: 205px Hellfire Ring!)
        if (skills.fire_nova > 0) {
          novaCd -= dt;
          if (novaCd <= 0) {
            const fLv = skills.fire_nova;
            const isEvo = fLv >= 6;
            novaCd = isEvo ? 1.05 : Math.max(1.3, 3.0 - fLv * 0.34);
            const maxR = isEvo ? 205 : 88 + fLv * 18;
            fxRings.push({
              x: player.x,
              y: player.y,
              r: 16,
              maxR,
              color: isEvo ? '#ef4444' : '#f97316',
              life: 0.38,
              maxLife: 0.38,
              kind: 'nova',
            });
            shake = Math.max(shake, isEvo ? 5.5 : 3.5);
            for (const e of enemies) {
              const dist = Math.hypot(e.x - player.x, e.y - player.y);
              if (e.hp > 0 && dist <= maxR + e.radius) {
                const ang = Math.atan2(e.y - player.y, e.x - player.x);
                damageEnemy(
                  e,
                  Math.round((28 + fLv * 11 + (isEvo ? 18 : 0)) * runPowerBonus),
                  Math.cos(ang) * (isEvo ? 36 : 26),
                  Math.sin(ang) * (isEvo ? 36 : 26)
                );
              }
            }
          }
        }

        // 3E. Arkveld Boomerang Chainblades (Lv.6 Evolved: 6 Giant Full-Screen Scythes!)
        if (skills.chainblade > 0) {
          chainCd -= dt;
          if (chainCd <= 0) {
            const cLv = skills.chainblade;
            const isEvo = cLv >= 6;
            chainCd = isEvo ? 0.65 : Math.max(0.8, 1.85 - cLv * 0.2);
            const count = isEvo ? 6 : Math.min(4, cLv);
            for (let i = 0; i < count; i++) {
              const ang = (Math.PI * 2 * i) / count + elapsed * 1.4;
              bullets.push({
                x: player.x,
                y: player.y,
                vx: Math.cos(ang) * (isEvo ? 390 : 320),
                vy: Math.sin(ang) * (isEvo ? 390 : 320),
                damage: Math.round((30 + cLv * 10 + (isEvo ? 18 : 0)) * runPowerBonus),
                pierce: 99,
                radius: isEvo ? 15 : 10,
                color: isEvo ? '#f0abfc' : '#c084fc',
                life: isEvo ? 1.85 : 1.5,
                kind: 'chainblade',
                age: 0,
                hitSet: new Set(),
                evolved: isEvo,
              });
            }
          }
        }

        // 4. Update Bullets
        for (let i = bullets.length - 1; i >= 0; i--) {
          const b = bullets[i];
          b.life -= dt;
          b.age += dt;
          if (b.kind === 'chainblade' && b.age > 0.45) {
            const ang = Math.atan2(player.y - b.y, player.x - b.x);
            b.vx += Math.cos(ang) * 980 * dt;
            b.vy += Math.sin(ang) * 980 * dt;
          }
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          let remove = b.life <= 0 || b.x < -40 || b.x > W + 40 || b.y < -40 || b.y > H + 40;
          if (!remove) {
            for (const e of enemies) {
              if (e.hp <= 0 || b.hitSet.has(e.id)) continue;
              if (Math.hypot(e.x - b.x, e.y - b.y) < e.radius + b.radius) {
                b.hitSet.add(e.id);
                damageEnemy(e, b.damage, b.vx * 0.015, b.vy * 0.015, { applyStatus: true });
                b.pierce -= 1;
                if (b.pierce <= 0) {
                  remove = true;
                  break;
                }
              }
            }
          }
          if (remove) bullets.splice(i, 1);
        }

        // 5. Update Enemies & Enemy Projectiles
        for (let i = enemies.length - 1; i >= 0; i--) {
          const e = enemies[i];
          if (e.hp <= 0) {
            enemies.splice(i, 1);
            continue;
          }
          if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
          if (e.paraTimer > 0) e.paraTimer = Math.max(0, e.paraTimer - dt);
          if (e.sleepTimer > 0) e.sleepTimer = Math.max(0, e.sleepTimer - dt);
          if (e.poisonTimer > 0) {
            e.poisonTimer = Math.max(0, e.poisonTimer - dt);
            e.poisonTick -= dt;
            if (e.poisonTick <= 0 && e.hp > 0) {
              e.poisonTick = 0.65;
              const pDmg = Math.max(8, Math.round(14 * runPowerBonus));
              damageEnemy(e, pDmg, 0, 0, { isChainBlast: true, labelColor: '#c084fc' });
              if (e.hp <= 0) {
                enemies.splice(i, 1);
                continue;
              }
            }
          }
          const immobilized = e.paraTimer > 0 || e.sleepTimer > 0;
          const ang = Math.atan2(player.y - e.y, player.x - e.x);
          if (!immobilized) {
            e.x += Math.cos(ang) * e.speed * dt;
            e.y += Math.sin(ang) * e.speed * dt;
          }

          // Ranged enemies / Bosses fire dodgeable orbs (paused while Paralyzed or Sleeping!)
          if (!immobilized && e.shootCd < 50) {
            e.shootCd -= dt;
            if (e.shootCd <= 0) {
              if (e.kind === 'boss_arkveld') {
                e.shootCd = 2.1;
                for (let k = 0; k < 6; k++) {
                  const a = ang + (k * Math.PI * 2) / 6;
                  enemyOrbs.push({
                    x: e.x,
                    y: e.y,
                    vx: Math.cos(a) * 145,
                    vy: Math.sin(a) * 145,
                    damage: 16,
                    radius: 6,
                    color: '#d8b4fe',
                    life: 3.2,
                    style: 'chain',
                  });
                }
              } else if (e.kind === 'elite_rey') {
                e.shootCd = 2.2;
                for (const offset of [-0.28, 0, 0.28]) {
                  enemyOrbs.push({
                    x: e.x,
                    y: e.y,
                    vx: Math.cos(ang + offset) * 165,
                    vy: Math.sin(ang + offset) * 165,
                    damage: 14,
                    radius: 5,
                    color: '#fde047',
                    life: 2.8,
                    style: 'bolt',
                  });
                }
              } else {
                e.shootCd = 2.8;
                enemyOrbs.push({
                  x: e.x,
                  y: e.y,
                  vx: Math.cos(ang) * 135,
                  vy: Math.sin(ang) * 135,
                  damage: 11,
                  radius: 5,
                  color: '#fb7185',
                  life: 2.6,
                  style: 'flame',
                });
              }
            }
          }

          // Contact damage
          if (player.invuln <= 0 && Math.hypot(e.x - player.x, e.y - player.y) < e.radius + 13) {
            player.hp = Math.max(0, player.hp - e.damage);
            player.invuln = 0.55;
            shake = 5;
            if (player.hp <= 0) {
              api.finishNow(false);
              return;
            }
          }
        }

        for (let i = enemyOrbs.length - 1; i >= 0; i--) {
          const o = enemyOrbs[i];
          o.life -= dt;
          o.x += o.vx * dt;
          o.y += o.vy * dt;
          if (o.life <= 0 || o.x < -20 || o.x > W + 20 || o.y < -20 || o.y > H + 20) {
            enemyOrbs.splice(i, 1);
            continue;
          }
          if (player.invuln <= 0 && Math.hypot(o.x - player.x, o.y - player.y) < o.radius + 11) {
            player.hp = Math.max(0, player.hp - o.damage);
            player.invuln = 0.5;
            shake = 4.5;
            enemyOrbs.splice(i, 1);
            if (player.hp <= 0) {
              api.finishNow(false);
              return;
            }
          }
        }

        // 6-B. Arena Random Pickups Interaction (💚回复蜜虫 / 💣大爆弹桶G / 🧲黄金磁铁)
        for (let i = pickups.length - 1; i >= 0; i--) {
          const p = pickups[i];
          p.life -= dt;
          if (p.life <= 0) {
            pickups.splice(i, 1);
            continue;
          }
          if (Math.hypot(player.x - p.x, player.y - p.y) < 28) {
            pickups.splice(i, 1);
            if (p.kind === 'vigorwasp') {
              const heal = Math.round(player.maxHp * 0.35);
              player.hp = Math.min(player.maxHp, player.hp + heal);
              player.invuln = Math.max(player.invuln, 0.8);
              fxRings.push({ x: p.x, y: p.y, r: 8, maxR: 52, color: '#34d399', life: 0.3, maxLife: 0.3, kind: 'nova' });
              floatNums.push({ x: player.x, y: player.y - 22, text: `💚+${heal}`, color: '#34d399', life: 0.8 });
              alertText = `💚 采破【回复蜜虫】！瞬间回复 ${heal} 体力！`;
              alertTimer = 2.0;
              playBountyClaim(latestPropsRef.current.soundEnabled);
            } else if (p.kind === 'barrel_bomb') {
              const bombR = 155;
              const bombDmg = Math.round(145 * runPowerBonus);
              fxRings.push({ x: p.x, y: p.y, r: 16, maxR: bombR, color: '#fb923c', life: 0.45, maxLife: 0.45, kind: 'nova' });
              shake = 9;
              for (const e of enemies) {
                if (e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) <= bombR + e.radius) {
                  const ang = Math.atan2(e.y - p.y, e.x - p.x);
                  damageEnemy(e, bombDmg, Math.cos(ang) * 32, Math.sin(ang) * 32, { isChainBlast: true, labelColor: '#fb923c' });
                }
              }
              alertText = '💣 引爆【大爆弹桶G】！巨型爆风横扫全场兽潮！';
              alertTimer = 2.2;
              playCrownChime(latestPropsRef.current.soundEnabled);
            } else {
              magnetVacuumTimer = 3.8;
              fxRings.push({ x: p.x, y: p.y, r: 10, maxR: 78, color: '#fde047', life: 0.35, maxLife: 0.35, kind: 'nova' });
              alertText = '🧲 拾取【艾露黄金磁铁】！全屏龙脉结晶疯狂吸入！';
              alertTimer = 2.2;
              playBountyClaim(latestPropsRef.current.soundEnabled);
            }
          }
        }

        // 6. XP Gems & Magnet Vacuum
        const pickupR = magnetVacuumTimer > 0 ? 600 : 62 * (1 + skills.magnet_vitality * 0.45);
        for (let i = gems.length - 1; i >= 0; i--) {
          const g = gems[i];
          const dist = Math.hypot(player.x - g.x, player.y - g.y);
          if (dist < pickupR) {
            const pull = dist < 16 ? 1 : (magnetVacuumTimer > 0 ? 520 : 290) * dt / Math.max(1, dist);
            g.x += (player.x - g.x) * Math.min(1, pull);
            g.y += (player.y - g.y) * Math.min(1, pull);
          }
          if (Math.hypot(player.x - g.x, player.y - g.y) < 16) {
            xp += g.value;
            if (g.magnetAll) magnetVacuumTimer = 2.2;
            gems.splice(i, 1);
            if (xp >= xpNeed) {
              xp -= xpNeed;
              level += 1;
              xpNeed = Math.round(xpNeed * 1.26 + 5);
              openLevelUp();
              break;
            }
          }
        }

        // 7. FX & Floating Damage Cleanup
        for (let i = fxRings.length - 1; i >= 0; i--) {
          const f = fxRings[i];
          f.life -= dt;
          f.r = f.maxR * (1 - Math.max(0, f.life) / f.maxLife);
          if (f.life <= 0) fxRings.splice(i, 1);
        }
        for (let i = floatNums.length - 1; i >= 0; i--) {
          const fn = floatNums[i];
          fn.life -= dt;
          fn.y -= 28 * dt;
          if (fn.life <= 0) floatNums.splice(i, 1);
        }

        // Sync React HUD at ~10Hz
        hudSyncTimer += dt;
        if (hudSyncTimer >= 0.1) {
          hudSyncTimer = 0;
          const activeBoss = enemies.find(
            (e) => e.kind === 'boss_arkveld' || e.kind === 'elite_rey' || e.kind === 'elite_dosha'
          );
          setHud({
            timeLeft: Math.max(0, RUN_DURATION_SEC - elapsed),
            hp: Math.ceil(player.hp),
            maxHp: player.maxHp,
            kills,
            elitesKilled,
            level,
            xp,
            xpNeed,
            bossName: activeBoss ? activeBoss.name : null,
            bossHpRatio: activeBoss ? Math.max(0, activeBoss.hp / activeBoss.maxHp) : 0,
            skills: { ...skills },
            alertText,
          });
        }
      }

      // ===== RENDER 60FPS CANVAS =====
      ctx.save();
      if (shake > 0) {
        ctx.translate((Math.random() - 0.5) * shake * 2, (Math.random() - 0.5) * shake * 2);
      }

      // Arena Background (Moonlit Wilds Ruins Floor)
      const bossPresent = enemies.some((e) => e.kind === 'boss_arkveld');
      const bg = ctx.createRadialGradient(W / 2, H / 2, 36, W / 2, H / 2, Math.max(W, H) * 0.78);
      bg.addColorStop(0, bossPresent ? '#261830' : '#1f1c26');
      bg.addColorStop(0.65, '#13131b');
      bg.addColorStop(1, '#0a0b10');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle weathered Guild Stone Tiles + Center Compass Crest
      ctx.strokeStyle = 'rgba(214, 163, 74, 0.06)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < W; gx += 44) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, H);
        ctx.stroke();
      }
      for (let gy = 0; gy < H; gy += 44) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(W, gy);
        ctx.stroke();
      }
      // Ancient Guild Octagon Seal on Arena Floor
      ctx.save();
      ctx.strokeStyle = bossPresent ? 'rgba(192,132,252,0.14)' : 'rgba(214,163,74,0.11)';
      ctx.lineWidth = 1.5;
      drawPolygonPath(W / 2, H * 0.52, 86, 8, Math.PI / 8);
      ctx.stroke();
      drawPolygonPath(W / 2, H * 0.52, 62, 4, 0);
      ctx.stroke();
      ctx.restore();

      // Ambient drifting moonlit embers / wyvern milk motes
      for (const m of dustMotes) {
        ctx.fillStyle = bossPresent
          ? `rgba(216,180,254,${m.alpha})`
          : `rgba(242,201,125,${m.alpha})`;
        ctx.fillRect(m.x % W, m.y, m.sz, m.sz * 1.8);
      }

      // FX Rings (Jagged Fire Nova & Forked Rey Dau Lightning Strikes)
      for (const f of fxRings) {
        const alpha = Math.max(0, f.life / f.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = f.color;
        if (f.kind === 'nova') {
          // Jagged flaming shockwave crown
          ctx.lineWidth = 3.5;
          drawStarPath(f.x, f.y, f.r, f.r * 0.84, 16, elapsed * 3);
          ctx.stroke();
          ctx.fillStyle = 'rgba(249,115,22,0.12)';
          ctx.fill();
        } else {
          // Forked蒼雷天罰 bolt + impact starburst
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(f.x - 14, 0);
          ctx.lineTo(f.x + 12, f.y * 0.32);
          ctx.lineTo(f.x - 10, f.y * 0.64);
          ctx.lineTo(f.x + 6, f.y * 0.82);
          ctx.lineTo(f.x, f.y);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          drawStarPath(f.x, f.y, f.r, f.r * 0.45, 8, elapsed * 5);
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.restore();
      }

      // XP Crystals (Faceted 6-sided Dragonvein Crystals & Golden Wyvern Gems)
      for (const g of gems) {
        ctx.save();
        ctx.translate(g.x, g.y);
        if (g.mega) {
          // Pulsing Golden Wyvern Gem Star
          const pulse = 1 + Math.sin(elapsed * 10) * 0.14;
          ctx.scale(pulse, pulse);
          drawStarPath(0, 0, 10, 4.8, 6, elapsed * 2);
          ctx.fillStyle = '#fde047';
          ctx.fill();
          ctx.strokeStyle = '#fffbeb';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        } else {
          // Faceted Hex Crystal Shard
          ctx.beginPath();
          ctx.moveTo(0, -6.5);
          ctx.lineTo(4.2, -2);
          ctx.lineTo(4.2, 2.5);
          ctx.lineTo(0, 6.5);
          ctx.lineTo(-4.2, 2.5);
          ctx.lineTo(-4.2, -2);
          ctx.closePath();
          ctx.fillStyle = '#38bdf8';
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.55)';
          ctx.beginPath();
          ctx.moveTo(0, -5.5);
          ctx.lineTo(2.4, -1.5);
          ctx.lineTo(0, 0.5);
          ctx.lineTo(-2.4, -1.5);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Arena Random Pickups (💚回复蜜虫 / 💣大爆弹桶G / 🧲黄金磁铁)
      for (const p of pickups) {
        const pulse = 1 + Math.sin(elapsed * 7 + p.id) * 0.12;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.scale(pulse, pulse);
        // Glowing diamond beacon underneath
        const pCol =
          p.kind === 'vigorwasp' ? '#34d399' : p.kind === 'barrel_bomb' ? '#fb923c' : '#fde047';
        drawPolygonPath(0, 0, 17, 4, Math.PI / 4);
        ctx.fillStyle = `${pCol}26`;
        ctx.fill();
        ctx.strokeStyle = pCol;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        if (p.kind === 'vigorwasp') {
          // Winged Emerald Vigorwasp Honey-Sac Silhouette
          ctx.fillStyle = 'rgba(255,255,255,0.65)';
          ctx.beginPath();
          ctx.ellipse(-7, -5, 6, 2.8, -0.5, 0, Math.PI * 2);
          ctx.ellipse(7, -5, 6, 2.8, 0.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#34d399';
          ctx.beginPath();
          ctx.moveTo(0, -8);
          ctx.lineTo(6.5, 1);
          ctx.lineTo(0, 9);
          ctx.lineTo(-6.5, 1);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ecfdf5';
          ctx.fillRect(-1.2, -3, 2.4, 6);
          ctx.fillRect(-3.5, -0.8, 7, 2.2);
        } else if (p.kind === 'barrel_bomb') {
          // Classic MH Mega Barrel Bomb G with yellow/red bands & spark fuse
          ctx.fillStyle = '#b45309';
          ctx.fillRect(-8, -8, 16, 16);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(-8, -3, 16, 6);
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 1.8;
          ctx.strokeRect(-8, -8, 16, 16);
          // Sparking fuse
          ctx.strokeStyle = '#fffbeb';
          ctx.beginPath();
          ctx.moveTo(0, -8);
          ctx.quadraticCurveTo(5, -13, 8, -11);
          ctx.stroke();
          drawStarPath(8, -11, 4, 1.8, 5, elapsed * 14);
          ctx.fillStyle = '#fde047';
          ctx.fill();
        } else {
          // Golden U-shaped Horseshoe Magnet
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, -1, 7, Math.PI, 0, false);
          ctx.lineTo(7, 7);
          ctx.moveTo(-7, -1);
          ctx.lineTo(-7, 7);
          ctx.stroke();
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(-9.5, 4, 5, 4);
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(4.5, 4, 5, 4);
        }
        ctx.restore();
      }

      // Enemies (Real MH Wilds Tribal Monster Emblems inside Custom Crest Silhouettes!)
      for (const e of enemies) {
        ctx.save();
        const bob = Math.sin(elapsed * 7 + e.phase) * (e.kind === 'swarm' ? 1.8 : 2.5);
        const cx = e.x;
        const cy = e.y + bob;

        // Ground shadow ellipse
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        ctx.beginPath();
        ctx.ellipse(e.x, e.y + e.radius * 0.85, e.radius * 0.8, e.radius * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();

        // Boss Arkveld swirling twin chain-whip aura behind crest
        if (e.kind === 'boss_arkveld') {
          ctx.save();
          ctx.strokeStyle = 'rgba(216,180,254,0.75)';
          ctx.lineWidth = 2.5;
          drawStarPath(cx, cy, e.radius + 9, e.radius + 2, 10, elapsed * 1.8);
          ctx.stroke();
          ctx.restore();
        } else if (e.kind === 'elite_rey') {
          // Rey Dau crackling electric horns aura
          ctx.save();
          ctx.strokeStyle = 'rgba(253,224,71,0.8)';
          ctx.lineWidth = 2;
          drawStarPath(cx, cy, e.radius + 7, e.radius + 1, 8, -elapsed * 2.5);
          ctx.stroke();
          ctx.restore();
        }

        // Distinct non-circle crest frame per monster tier!
        const defineEnemyShape = () => {
          if (e.kind === 'boss_arkveld') {
            drawPolygonPath(cx, cy, e.radius + 2, 8, Math.PI / 8);
          } else if (e.kind === 'elite_rey' || e.kind === 'elite_dosha') {
            drawPolygonPath(cx, cy, e.radius + 1, 6, -Math.PI / 2);
          } else if (e.kind === 'shooter') {
            // Angular flame diamond-shield
            drawPolygonPath(cx, cy, e.radius + 2, 5, -Math.PI / 2);
          } else {
            // Rounded square tribal guild tile
            const s = e.radius;
            const r = 4.5;
            ctx.beginPath();
            ctx.moveTo(cx - s + r, cy - s);
            ctx.lineTo(cx + s - r, cy - s);
            ctx.quadraticCurveTo(cx + s, cy - s, cx + s, cy - s + r);
            ctx.lineTo(cx + s, cy + s - r);
            ctx.quadraticCurveTo(cx + s, cy + s, cx + s - r, cy + s);
            ctx.lineTo(cx - s + r, cy + s);
            ctx.quadraticCurveTo(cx - s, cy + s, cx - s, cy + s - r);
            ctx.lineTo(cx - s, cy - s + r);
            ctx.quadraticCurveTo(cx - s, cy - s, cx - s + r, cy - s);
            ctx.closePath();
          }
        };

        // Clipped Monster Portrait
        ctx.save();
        defineEnemyShape();
        ctx.fillStyle = '#12131a';
        ctx.fill();
        ctx.clip();
        const drewSprite = drawMonsterSpriteInClip(e.monsterId, cx, cy, e.radius + 2);
        if (!drewSprite) {
          // Crisp geometric monster fangs fallback if image still loading
          ctx.fillStyle = e.color;
          ctx.fill();
        }
        if (e.hitFlash > 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.72)';
          ctx.fillRect(cx - e.radius - 4, cy - e.radius - 4, (e.radius + 4) * 2, (e.radius + 4) * 2);
        }
        ctx.restore();

        // Crisp colored border frame (tint by active status ailment!)
        defineEnemyShape();
        ctx.strokeStyle =
          e.hitFlash > 0
            ? '#ffffff'
            : e.paraTimer > 0
              ? '#facc15'
              : e.sleepTimer > 0
                ? '#60a5fa'
                : e.poisonTimer > 0
                  ? '#c084fc'
                  : e.kind === 'boss_arkveld'
                    ? '#e879f9'
                    : e.kind === 'elite_rey'
                      ? '#fde047'
                      : e.kind === 'elite_dosha'
                        ? '#f59e0b'
                        : e.kind === 'shooter'
                          ? '#fb7185'
                          : e.color;
        ctx.lineWidth = e.kind === 'boss_arkveld' ? 3 : e.kind === 'swarm' ? 1.8 : 2.4;
        ctx.stroke();

        // Active Status Ailment Indicator above enemy (⚡麻痹 / ☠毒 / 💤Zzz)
        if (e.paraTimer > 0) {
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(cx - e.radius, cy - 4);
          ctx.lineTo(cx - 2, cy - e.radius * 0.6);
          ctx.lineTo(cx + 3, cy + 2);
          ctx.lineTo(cx + e.radius, cy - 5);
          ctx.stroke();
        } else if (e.sleepTimer > 0) {
          ctx.font = 'bold 10px system-ui, sans-serif';
          ctx.fillStyle = '#93c5fd';
          ctx.textAlign = 'center';
          ctx.fillText('Zzz', cx + e.radius * 0.6, cy - e.radius - 2);
        } else if (e.poisonTimer > 0) {
          ctx.fillStyle = 'rgba(192,132,252,0.85)';
          ctx.fillRect(cx - 3, cy - e.radius - 5, 3, 3);
          ctx.fillRect(cx + 2, cy - e.radius - 8, 2.5, 2.5);
        }

        // Elite / Boss crown tag + HP bar
        if (e.kind !== 'swarm') {
          const bw = e.radius * 2.1;
          ctx.fillStyle = 'rgba(0,0,0,0.72)';
          ctx.fillRect(cx - bw / 2, cy - e.radius - 10, bw, 4.5);
          ctx.fillStyle = e.kind === 'boss_arkveld' ? '#e879f9' : '#fbbf24';
          ctx.fillRect(cx - bw / 2, cy - e.radius - 10, bw * Math.max(0, e.hp / e.maxHp), 4.5);
        }
        ctx.restore();
      }

      // Autonomous Hunter-Killer Kinsects (Winged MH Beetle/Dragonfly Silhouettes + Essence Trail!)
      for (const k of kinsects) {
        // Glowing flight trail
        if (k.trail.length > 1) {
          ctx.save();
          ctx.strokeStyle = k.color;
          ctx.lineCap = 'round';
          for (let t = 1; t < k.trail.length; t++) {
            ctx.globalAlpha = (t / k.trail.length) * 0.48;
            ctx.lineWidth = (t / k.trail.length) * 3.5;
            ctx.beginPath();
            ctx.moveTo(k.trail[t - 1].x, k.trail[t - 1].y);
            ctx.lineTo(k.trail[t].x, k.trail[t].y);
            ctx.stroke();
          }
          ctx.restore();
        }
        const flap = Math.sin(elapsed * 32 + k.id) * 0.32;
        ctx.save();
        ctx.translate(k.x, k.y);
        ctx.rotate(k.angle + Math.PI / 2);
        // Translucent Kinsect Wings
        ctx.fillStyle = 'rgba(255,255,255,0.62)';
        ctx.beginPath();
        ctx.ellipse(-6.5, -1, 6.8, 2.7, -0.45 + flap, 0, Math.PI * 2);
        ctx.ellipse(6.5, -1, 6.8, 2.7, 0.45 - flap, 0, Math.PI * 2);
        ctx.fill();
        // Pointed Insect Carapace Body
        ctx.fillStyle = k.color;
        ctx.beginPath();
        ctx.moveTo(0, -10.5);
        ctx.lineTo(4.4, 0);
        ctx.lineTo(0, 8.5);
        ctx.lineTo(-4.4, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.restore();
      }

      // Player Hunter (Real Equipped Weapon Hunter Art inside Golden Octagonal Guild Emblem + Aim Chevron!)
      ctx.save();
      const hBob = Math.sin(player.walkPhase) * 2;
      const hx = player.x;
      const hy = player.y + hBob;
      const hR = 19;
      ctx.globalAlpha = player.invuln > 0 ? 0.55 : 1;

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.beginPath();
      ctx.ellipse(player.x, player.y + hR * 0.88, 15, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Aiming Directional Chevron pointing toward nearest monster!
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(player.aimAngle);
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(hR + 10, 0);
      ctx.lineTo(hR + 2, -5.5);
      ctx.lineTo(hR + 4.5, 0);
      ctx.lineTo(hR + 2, 5.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Warm Golden Spotlight Aura so Hunter always stands out clearly in dense swarms
      const halo = ctx.createRadialGradient(hx, hy, hR * 0.4, hx, hy, hR + 14);
      halo.addColorStop(0, 'rgba(253, 224, 71, 0.42)');
      halo.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(hx, hy, hR + 14, 0, Math.PI * 2);
      ctx.fill();

      // Clipped Hunter Weapon Portrait in Octagonal Crest (tight upper-body zoom for crisp visibility)
      ctx.save();
      drawPolygonPath(hx, hy, hR, 8, Math.PI / 8);
      ctx.fillStyle = '#261e12';
      ctx.fill();
      ctx.clip();
      if (hunterImg.complete && hunterImg.naturalWidth > 0) {
        const iw = hunterImg.naturalWidth;
        const ih = hunterImg.naturalHeight;
        const cropSize = Math.min(iw, ih) * 0.72;
        const sx = (iw - cropSize) * 0.5;
        const sy = Math.max(0, (ih - cropSize) * 0.22);
        ctx.drawImage(hunterImg, sx, sy, cropSize, cropSize, hx - hR, hy - hR, hR * 2, hR * 2);
      } else {
        ctx.fillStyle = '#d6a34a';
        ctx.fill();
      }
      ctx.restore();

      // Double Guild Gold Bevel Border
      drawPolygonPath(hx, hy, hR, 8, Math.PI / 8);
      ctx.strokeStyle = player.invuln > 0 ? '#fb7185' : '#fde047';
      ctx.lineWidth = 2.8;
      ctx.stroke();
      ctx.restore();

      // Player Bullets (Piercing Bolts, Iai Crescent Slash Arcs, Heavy Golden Waves & Spinning Chainblades!)
      for (const b of bullets) {
        ctx.save();
        ctx.translate(b.x, b.y);
        if (b.kind === 'chainblade') {
          // Spinning twin-crescent Arkveld Chainblade shuriken
          const sc = b.evolved ? 1.45 : 1;
          ctx.scale(sc, sc);
          ctx.rotate(b.age * 16);
          ctx.fillStyle = b.color;
          ctx.strokeStyle = '#f5d0fe';
          ctx.lineWidth = 1.6;
          for (let side = 0; side < 2; side++) {
            ctx.rotate(Math.PI);
            ctx.beginPath();
            ctx.moveTo(0, -3);
            ctx.quadraticCurveTo(13, -12, 15, 2);
            ctx.quadraticCurveTo(6, -2, 0, 3);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
          ctx.fillStyle = '#fff';
          drawPolygonPath(0, 0, 3.2, 4, Math.PI / 4);
          ctx.fill();
        } else if (b.kind === 'slash_arc' || b.kind === 'heavy_wave') {
          // Wide Crescent Iai Slash Wave / Greatsword Cleave Arc!
          const ang = Math.atan2(b.vy, b.vx);
          ctx.rotate(ang);
          const arcR = b.kind === 'heavy_wave' ? (b.evolved ? 17 : 13) : (b.evolved ? 14 : 11);
          ctx.fillStyle = b.color;
          ctx.beginPath();
          ctx.arc(0, 0, arcR, -Math.PI * 0.42, Math.PI * 0.42, false);
          ctx.quadraticCurveTo(arcR * 0.15, 0, Math.cos(-Math.PI * 0.42) * arcR, Math.sin(-Math.PI * 0.42) * arcR);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        } else {
          // Elongated Piercing Bowgun Bolt with Glowing Tail
          const ang = Math.atan2(b.vy, b.vx);
          ctx.rotate(ang);
          const len = b.evolved ? 22 : 16;
          const grad = ctx.createLinearGradient(-len, 0, 10, 0);
          grad.addColorStop(0, 'rgba(251,191,36,0)');
          grad.addColorStop(0.55, b.color);
          grad.addColorStop(1, '#ffffff');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(11, 0);
          ctx.lineTo(1, b.evolved ? -4.4 : -3.6);
          ctx.lineTo(-len, 0);
          ctx.lineTo(1, b.evolved ? 4.4 : 3.6);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Enemy Projectiles (Flame Arrowheads, Jagged Thunder Shards, Violet Chain-Daggers!)
      for (const o of enemyOrbs) {
        ctx.save();
        ctx.translate(o.x, o.y);
        ctx.rotate(Math.atan2(o.vy, o.vx));
        ctx.fillStyle = o.color;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.1;
        if (o.style === 'chain') {
          // Arkveld violet diamond dagger
          ctx.beginPath();
          ctx.moveTo(9, 0);
          ctx.lineTo(0, -4.5);
          ctx.lineTo(-8, 0);
          ctx.lineTo(0, 4.5);
          ctx.closePath();
        } else if (o.style === 'bolt') {
          // Rey Dau zigzag lightning spear
          ctx.beginPath();
          ctx.moveTo(10, 0);
          ctx.lineTo(1, -4.5);
          ctx.lineTo(2, -1);
          ctx.lineTo(-9, -3);
          ctx.lineTo(-2, 1);
          ctx.lineTo(-9, 4);
          ctx.lineTo(2, 3.5);
          ctx.closePath();
        } else {
          // Quematrice flame teardrop dart
          ctx.beginPath();
          ctx.moveTo(8, 0);
          ctx.lineTo(-2, -4.2);
          ctx.lineTo(-8, 0);
          ctx.lineTo(-2, 4.2);
          ctx.closePath();
        }
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Floating Damage Numbers
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      for (const fn of floatNums) {
        ctx.fillStyle = fn.color;
        ctx.fillText(fn.text, fn.x, fn.y);
      }

      // Floating Touch Joystick Ring
      if (joy.active) {
        ctx.save();
        ctx.strokeStyle = 'rgba(242, 201, 125, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(joy.originX, joy.originY, 40, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(242, 201, 125, 0.7)';
        ctx.beginPath();
        ctx.arc(joy.originX + joy.dx * 34, joy.originY + joy.dy * 34, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchmove', onTouchMove);
      canvas.removeEventListener('touchend', onTouchEnd);
      canvas.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('lostpointercapture', onPointerUp);
      window.removeEventListener('blur', onBlurOrHide);
      document.removeEventListener('visibilitychange', onBlurOrHide);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [runSeed]);

  const mins = Math.floor(hud.timeLeft / 60);
  const secs = Math.floor(hud.timeLeft % 60);
  const clockStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95">
      <div className="relative w-full max-w-[420px] h-full max-h-[900px] flex flex-col bg-[#0d0e11] border-x border-[#d6a34a]/30 overflow-hidden select-none">
        {/* Top Arcade HUD */}
        <header className="shrink-0 px-3 py-2 bg-[#14161c] border-b border-[#d6a34a]/30 flex flex-col gap-1.5 z-20">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="px-1.5 py-0.5 rounded-lg bg-purple-500/25 border border-purple-400/50 text-[10px] font-black text-purple-200">
                🌙 百兽夜行
              </span>
              <span className="px-2 py-0.5 rounded-lg bg-amber-500/20 border border-amber-400/50 text-xs font-black text-amber-200 tabular-nums">
                ⏱ {clockStr}
              </span>
              <span className="text-[11px] font-bold text-rose-300 flex items-center gap-0.5 tabular-nums">
                <Skull className="w-3.5 h-3.5" />
                {hud.kills}
              </span>
              <span className="text-[10px] font-bold text-sky-300 tabular-nums">
                Lv.{hud.level}
              </span>
            </div>

            <button
              type="button"
              onClick={() => engineRef.current?.finishNow(false)}
              className="px-2 py-1 rounded-lg bg-white/8 border border-white/15 text-[10px] font-bold text-[#e7decb] flex items-center gap-1 active:scale-95"
            >
              <X className="w-3 h-3" />
              撤离结算
            </button>
          </div>

          {/* HP + XP Bars */}
          <div className="grid grid-cols-2 gap-2 text-[9px] tabular-nums">
            <div>
              <div className="flex justify-between text-emerald-300 font-bold mb-0.5">
                <span className="flex items-center gap-0.5">
                  <Shield className="w-2.5 h-2.5" />
                  体力
                </span>
                <span>
                  {hud.hp}/{hud.maxHp}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-emerald-400 transition-all"
                  style={{ width: `${Math.max(0, (hud.hp / Math.max(1, hud.maxHp)) * 100)}%` }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sky-300 font-bold mb-0.5">
                <span className="flex items-center gap-0.5">
                  <Sparkles className="w-2.5 h-2.5" />
                  肉鸽升级
                </span>
                <span>
                  {hud.xp}/{hud.xpNeed}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-sky-400 transition-all"
                  style={{ width: `${Math.min(100, (hud.xp / Math.max(1, hud.xpNeed)) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Active Skills & Main-Weapon/Status Synergy Strip */}
          <div className="flex items-center gap-1 overflow-x-auto">
            <span className="px-1.5 py-[1px] rounded bg-amber-500/18 border border-amber-400/45 text-[9px] font-extrabold text-amber-200 shrink-0">
              {synergySpec.badge}
            </span>
            {weaponStatus !== 'none' && (
              <span
                className="px-1.5 py-[1px] rounded border text-[9px] font-extrabold shrink-0"
                style={{
                  color: STATUS_META[weaponStatus].color,
                  borderColor: `${STATUS_META[weaponStatus].color}66`,
                  backgroundColor: STATUS_META[weaponStatus].bg,
                }}
              >
                {STATUS_META[weaponStatus].icon}
                {STATUS_META[weaponStatus].label}弹
              </span>
            )}
            {SKILL_KEYS.filter((k) => hud.skills[k] > 0).map((k) => {
              const lv = hud.skills[k];
              const isEvo = lv >= 6;
              return (
                <span
                  key={k}
                  className={`px-1.5 py-[1px] rounded border text-[9px] font-bold shrink-0 tabular-nums ${
                    isEvo ? 'bg-gradient-to-r from-amber-500/35 to-purple-500/35 animate-pulse' : 'bg-black/50'
                  }`}
                  style={{
                    color: isEvo ? '#fde047' : SURVIVOR_SKILLS[k].color,
                    borderColor: isEvo ? '#fde047' : `${SURVIVOR_SKILLS[k].color}55`,
                  }}
                >
                  {SURVIVOR_SKILLS[k].icon}
                  {isEvo ? '★超武' : `Lv.${lv}`}
                </span>
              );
            })}
            <span className="ml-auto text-[9px] text-[#9b9589] shrink-0">
              ×{powerBonus.toFixed(2)}
            </span>
          </div>
        </header>

        {/* Full Vertical 60fps Canvas Arena */}
        <div className="relative flex-1 w-full overflow-hidden">
          <canvas
            ref={canvasRef}
            className="w-full h-full block touch-none cursor-crosshair"
          />

          {/* Boss HP Bar Overlay */}
          {hud.bossName && (
            <div className="pointer-events-none absolute top-2 inset-x-4 z-10 px-2.5 py-1.5 rounded-xl bg-black/80 border border-purple-400/60">
              <div className="flex justify-between text-[10px] font-black text-purple-200 mb-1">
                <span>👑 {hud.bossName}</span>
                <span>{Math.ceil(hud.bossHpRatio * 100)}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-purple-400 to-amber-300"
                  style={{ width: `${hud.bossHpRatio * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* Live Wave Alert Toast */}
          {hud.alertText && !levelUpChoices && !result && (
            <div className="pointer-events-none absolute bottom-4 inset-x-4 z-10 px-3 py-1.5 rounded-xl bg-black/80 border border-[#f2c97d]/55 text-center text-[10px] font-bold text-[#f7dca0]">
              {hud.alertText}
            </div>
          )}

          {/* Roguelike 3-Choice Level-Up Modal */}
          {levelUpChoices && !result && (
            <div className="absolute inset-0 z-30 bg-black/80 backdrop-blur-xs flex flex-col items-center justify-center p-4">
              <div className="w-full rounded-2xl p-3.5 bg-[#171922] border border-[#f2c97d]/60 shadow-[0_0_28px_rgba(242,201,125,0.3)]">
                <div className="text-center mb-3">
                  <div className="text-[10px] font-black tracking-widest text-amber-300">
                    LEVEL UP · Lv.{hud.level}
                  </div>
                  <div className="text-sm font-black text-[#fff4db]">
                    三选一进化你的《荒野》弹幕技能！
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  {levelUpChoices.map((k) => {
                    const meta = SURVIVOR_SKILLS[k];
                    const nextLv = (hud.skills[k] ?? 0) + 1;
                    const isEvo = nextLv >= 6;
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => engineRef.current?.pickSkill(k)}
                        className={`w-full p-2.5 rounded-xl border text-left transition active:scale-95 hover:bg-white/5 ${
                          isEvo
                            ? 'bg-gradient-to-r from-amber-950/80 via-purple-950/75 to-amber-950/80 shadow-[0_0_16px_rgba(253,224,71,0.35)]'
                            : 'bg-black/50'
                        }`}
                        style={{ borderColor: isEvo ? '#fde047' : `${meta.color}66` }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="text-xs font-black"
                            style={{ color: isEvo ? '#fde047' : meta.color }}
                          >
                            {isEvo ? meta.evoName : `${meta.icon} ${meta.name}`}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-black ${
                              isEvo
                                ? 'bg-amber-400 text-[#180f02]'
                                : 'bg-white/10 text-[#f6ecd7]'
                            }`}
                          >
                            {isEvo ? '★超武进化!' : nextLv === 1 ? 'NEW!' : `Lv.${nextLv}`}
                          </span>
                        </div>
                        <div className="mt-1 text-[10px] text-[#cfc7b8] leading-snug">
                          {meta.desc(nextLv)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Run Summary & Rare Material Reward Modal */}
          {result && (
            <div className="absolute inset-0 z-40 bg-black/85 backdrop-blur-xs flex flex-col items-center justify-center p-4">
              <div className="w-full rounded-2xl p-4 bg-gradient-to-b from-[#231d14] via-[#171820] to-[#121318] border border-[#f2c97d]/65 shadow-[0_0_30px_rgba(214,163,74,0.3)]">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div>
                    <div className="text-[10px] font-black tracking-wider text-amber-300 flex items-center gap-1">
                      <Trophy className="w-3.5 h-3.5" />
                      {result.summary.victory ? '百兽夜行 · 完美突围！' : '百兽夜行 · 战利品结算'}
                    </div>
                    <div className="text-sm font-black text-[#fff4db] mt-0.5">
                      存活 {Math.floor(result.summary.survivedSec)}s · 击破 {result.summary.kills} 只
                    </div>
                  </div>
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-purple-500 text-[#140e04] font-black text-xl flex items-center justify-center shadow-lg">
                    {result.bundle.grade}
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-black/50 border border-white/10 mb-3">
                  <div className="text-[10px] font-bold text-[#a8a194] mb-1.5 flex items-center gap-1">
                    <Flame className="w-3 h-3 text-amber-400" />
                    以下稀有战利品已自动存入主游戏行囊：
                  </div>
                  <div className="flex flex-wrap gap-1.5 mb-2 text-[10px] tabular-nums">
                    <span className="px-2 py-0.5 rounded-lg bg-amber-500/18 text-amber-200 font-bold">
                      +{result.bundle.zenny.toLocaleString()}z
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-sky-500/18 text-sky-200 font-bold">
                      +{result.bundle.guildPoints} 调查点
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    {result.bundle.displayItems.map((it, idx) => (
                      <div
                        key={idx}
                        className={`px-2 py-1 rounded-lg text-[11px] font-extrabold ${
                          it.highlight
                            ? 'bg-gradient-to-r from-amber-500/20 to-purple-500/20 border border-amber-400/45 text-[#fff0c4]'
                            : 'bg-white/6 text-[#ddd5c5]'
                        }`}
                      >
                        {it.label}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setResult(null);
                      setLevelUpChoices(null);
                      setRunSeed((n) => n + 1);
                    }}
                    className="py-2.5 rounded-xl bg-gradient-to-r from-[#d6a34a] to-[#c47dff] text-[#141008] text-xs font-black flex items-center justify-center gap-1 active:scale-95"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    再来一局
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="py-2.5 rounded-xl bg-white/10 border border-white/15 text-[#f4ead6] text-xs font-bold flex items-center justify-center gap-1 active:scale-95"
                  >
                    <Swords className="w-3.5 h-3.5" />
                    返回挂机
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
