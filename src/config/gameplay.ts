export const LIVE_PACE_SCALE = 0.58;
export const WEATHER_DURATION_MS = 95_000;
export const GATHER_DURATION_MS = 5_200;
export const TRACKING_DURATION_MS = 2_200;
export const RESTING_DURATION_MS = 4_000;
export const EVENT_EXPIRE_MS = 28_000;

export const BATTLE_LIMIT_MS = {
  targeted: { low: 110_000, high: 165_000, tempered: 260_000 },
  encounter: { low: 55_000, high: 80_000, tempered: 140_000 },
};
export const PHYSICAL_MATCH = .85;
export const ELEMENT_MATCH = [
  { max: 0, multiplier: .45, label: '高抗减伤' },
  { max: 5, multiplier: .6, label: '强抗减伤' },
  { max: 10, multiplier: .75, label: '抗性减伤' },
  { max: 15, multiplier: .9, label: '略抗' },
  { max: 20, multiplier: 1.1, label: '有效' },
  { max: 25, multiplier: 1.3, label: '弱点' },
  { max: Infinity, multiplier: 1.5, label: '极弱点' },
];

export const OFFLINE_THRESHOLD_SEC = 30;
export const OFFLINE_CAP_SEC = 12 * 3_600;

export const SOS_FLARE_LIMIT = 5;
export const SOS_REGEN_MS = 60_000;
export const SOS_ALLY_DURATION_MS = 28_000;
export const SOS_COOLDOWN_MS = 35_000;

export const POTION = { heal: .4, delay: 800, cooldown: { low: 2000, high: 3000, tempered: 3500 } };
export const ATTACK_SCALE = { low: 1.62, lateLow: 1.90, high: 2.40, tempered: 3.35, apex: 3.15, final: 3.10 };

export const STAMINA = {
  max: 100, recovery: 12, roll: 20, chainRoll: 30, perfect: 10, guard: 15,
  heavyGuard: 35, demonDrain: 6, bowSlide: 15, delayMs: 850, chainMs: 3000, recoverAt: 30,
};
export const TRIP = { durationMs: 4000, resistance: .4, damageBonus: 1.18 };
