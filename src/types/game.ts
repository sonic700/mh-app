export type ElementType = 'none' | 'fire' | 'water' | 'thunder' | 'ice' | 'dragon';

export type StatusType = 'none' | 'poison' | 'paralysis' | 'blast' | 'sleep';

export type DamageType = 'slash' | 'blunt' | 'ammo';

export type HuntDifficulty = 'low' | 'high' | 'tempered';

export type GearRank = 'low' | 'high';

export type WeatherPhase = 'plenty' | 'fallow' | 'inclemency';

export type ZoneId =
  | 'windward_plains'
  | 'scarlet_forest'
  | 'oilwell_basin'
  | 'iceshard_cliffs'
  | 'ruins_of_wyveria';

export type WeaponType =
  | 'greatsword'
  | 'longsword'
  | 'sns'
  | 'dual_blades'
  | 'hammer'
  | 'heavy_bowgun'
  | 'insect_glaive'
  | 'hunting_horn'
  | 'lance'
  | 'gunlance'
  | 'switch_axe'
  | 'charge_blade'
  | 'light_bowgun'
  | 'bow';

export type SharpnessColor = 'yellow' | 'green' | 'blue' | 'white';

export type SkillId =
  | 'attack_boost'
  | 'critical_eye'
  | 'weakness_exploit'
  | 'critical_boost'
  | 'maximum_might'
  | 'antivirus'
  | 'agitator'
  | 'counterstrike'
  | 'resentment'
  | 'burst'
  | 'flayer'
  | 'element_boost'
  | 'crit_element'
  | 'partbreaker'
  | 'focus'
  | 'health_boost'
  | 'defense_boost'
  | 'divine_blessing'
  | 'botanist'
  | 'adaptability';

export type SetBonusId =
  | 'gore_eclipse'
  | 'arkveld_hunger'
  | 'rey_dau_voltage'
  | 'nu_udra_mutiny'
  | 'doshaguma_might'
  | 'chatacabra'
  | 'quematrice'
  | 'balahara'
  | 'lala_barina'
  | 'uth_duna'
  | 'rompopolo'
  | 'ajarakan'
  | 'hirabami'
  | 'jin_dahaad'
  | 'congalala'
  | 'gypceros'
  | 'yian_kut_ku'
  | 'rathian'
  | 'nerscylla'
  | 'rathalos'
  | 'gravios'
  | 'blangonga'
  | 'guardian_doshaguma'
  | 'guardian_rathalos'
  | 'guardian_ebony_odogaron'
  | 'guardian_fulgur_anjanath'
  | 'xu_wu'
  | 'guardian_arkveld'
  | 'zoh_shia';

/** True 5-piece MH armor slots + Charm */
export type ArmorSlot = 'helm' | 'chest' | 'arms' | 'waist' | 'legs' | 'charm';

export type NpcId = 'olivia' | 'alessa' | 'rosso' | 'kai' | 'mina';

export type HuntMode = 'gather' | 'hunt';

export type TargetPart = 'head' | 'legs' | 'tail' | 'body' | 'break';
export type TacticRule = 'down' | 'danger' | 'rage' | 'heal' | 'severed' | 'wound' | 'finish' | 'recover';
export type TacticPreset = 'balanced' | 'trip' | 'sever' | 'ko' | 'counter' | 'guard' | 'tank' | 'rush' | 'safe' | 'custom';
export type BurstTiming = 'auto' | 'ready' | 'down' | 'wound' | 'hold';
export interface WeaponPlan {
  timing: BurstTiming;
  reserve: number;
  level: number;
  follow: boolean;
  execute: boolean;
  redShield: boolean;
  keepBottle: boolean;
}
export type Book = 'red' | 'blue';
export type SwapCondition = 'danger' | 'down' | 'tired' | 'rage' | 'finish';
export interface ScrollPlan {
  red: number[];
  blue: number[];
  opening: Book;
  when: Record<SwapCondition, Book | 'skip'>;
  style: 'rush' | 'balanced' | 'guard' | 'wait';
}
export interface HunterTactics {
  scrolls?: ScrollPlan;
  plan: WeaponPlan;
  preset: TacticPreset;
  weights: Record<TargetPart, number>;
  dodge: number;
  counter: number;
  greed: number;
  rules: { id: TacticRule; enabled: boolean }[];
}

export type EncounterPolicy = 'fight_all' | 'skip_apex' | 'evade_all';

export type FinishPolicy = 'slay' | 'capture';

export type InvestigationModifierId =
  | 'one_cart'
  | 'tight_timer'
  | 'frenzied_atk'
  | 'iron_shell'
  | 'no_sos'
  | 'capture_bounty'
  | 'tail_bounty';

export interface InvestigationContract {
  id: string;
  title: string;
  tier: 'standard' | 'risk' | 'gauntlet';
  difficulty: HuntDifficulty;
  zoneId: ZoneId;
  monsterIds: string[];
  modifiers: InvestigationModifierId[];
  usesLeft: number;
  maxUses: number;
  pointCost: number;
  rewardMult: number;
  bonusMaterials: Record<string, number>;
  guaranteedDecoTier?: 1 | 2 | 3;
  guaranteedDecoCount?: number;
}

export interface ActiveInvestigationState {
  contract: InvestigationContract;
  stageIndex: number;
  cartsUsed: number;
  bountySatisfied: boolean;
}

export type ActivityPhase = 'gathering' | 'tracking' | 'combat' | 'resting';

export interface SkillDefinition {
  id: SkillId;
  name: string;
  maxLevel: number;
  category: 'offense' | 'meta' | 'defense' | 'utility';
  shortDesc: string;
  levelDescriptions: string[];
}

export interface SetBonusDefinition {
  id: SetBonusId;
  name: string;
  setName: string;
  twoPieceDesc: string;
  fourPieceDesc: string;
}

export interface MaterialItem {
  id: string;
  name: string;
  category: 'ore' | 'herb' | 'bone' | 'monster' | 'rare';
  rarity: 1 | 2 | 3 | 4 | 5 | 6;
  sellPrice: number;
  zoneId?: ZoneId;
  monsterId?: string;
  highRankOnly?: boolean;
  description: string;
}

export interface ZoneWeatherInfo {
  name: string;
  desc: string;
  gatherMultiplier: number;
  encounterRateBonus: number;
  envDamagePerTick: number;
}

export interface ZoneDefinition {
  id: ZoneId;
  name: string;
  enName: string;
  village: string;
  unlockHr: number;
  accentColor: string;
  badgeColor: string;
  ambientHazard: 'none' | 'heat' | 'cold';
  inclemencyName: string;
  weatherInfo: Record<WeatherPhase, ZoneWeatherInfo>;
  gatherPool: Array<{
    materialId: string;
    weight: number;
    minQty: number;
    maxQty: number;
    plentyBonus?: boolean;
    highRankOnly?: boolean;
    lowRankOnly?: boolean;
  }>;
  monsterPool: Array<{
    monsterId: string;
    weight: number;
    inclemencyBoost?: number;
  }>;
  description: string;
}

export interface MonsterDrop {
  materialId: string;
  chance: number;
  minQty: number;
  maxQty: number;
  partBreakOnly?: boolean;
  tailSeverOnly?: boolean;
  highRankOnly?: boolean;
  lowRankOnly?: boolean;
}

export interface MonsterDefinition {
  id: string;
  name: string;
  enName: string;
  species: string;
  zoneId: ZoneId;
  rank: 1 | 2 | 3 | 4 | 5 | 6;
  isApex?: boolean;
  unlockHr: number;
  maxHp: number;
  attack: number;
  attackIntervalMs: number;
  element: ElementType;
  /** Authentic MH Wilds hitzones (0..80, representing % physical intake) */
  hitzones: Record<DamageType, number>;
  /** Authentic MH Wilds elemental hitzones (0..35) */
  elemHitzones: Record<ElementType, number>;
  weakPartName: string;
  breakablePartName: string;
  partBreakThreshold: number;
  canSeverTail: boolean;
  tailSeverThreshold: number;
  koThreshold: number;
  woundThreshold: number;
  zennyReward: number;
  hrExpReward: number;
  drops: MonsterDrop[];
  flavor: string;
}

export type ArtianRollType = 'attack' | 'affinity' | 'element' | 'sharpness';

export interface ArtianWeaponInstance {
  id: string;
  name: string;
  type: WeaponType;
  element: ElementType;
  status?: StatusType;
  basePartBonus: 'attack' | 'affinity';
  rolls: ArtianRollType[];
  createdAt: number;
}

export interface MeldedCharmInstance {
  id: string;
  name: string;
  rarity: 5 | 6 | 7 | 8;
  skills: Partial<Record<SkillId, number>>;
  decoSlots: Array<1 | 2 | 3>;
  locked?: boolean;
  createdAt: number;
}

export interface WeaponDefinition {
  series: string;
  id: string;
  name: string;
  rank: GearRank;
  type: WeaponType;
  damageType: DamageType;
  rarity: 1 | 2 | 3 | 4 | 5 | 6 | 8;
  /** Authentic MH Wilds decoration slots (R8 Artian weapons have [3, 3, 3]!) */
  decoSlots?: Array<1 | 2 | 3>;
  isArtian?: boolean;
  /** Authentic MH Wilds True Raw (e.g. 100..235) */
  trueRaw: number;
  affinity: number;
  element: ElementType;
  /** Authentic MH Wilds Element value (e.g. 150..420) */
  elementValue: number;
  /** Authentic MH Wilds Status Ailment (Poison / Paralysis / Blast / Sleep) */
  status?: StatusType;
  statusValue?: number;
  sharpness: SharpnessColor;
  /** Average motion value % per hit */
  motionValue: number;
  attackIntervalMs: number;
  woundPower: number;
  partBreakPower: number;
  koPower: number;
  tailSeverPower: number;
  skills: Partial<Record<SkillId, number>>;
  craftCost: {
    zenny: number;
    materials: Record<string, number>;
  };
  unlockHr: number;
  description: string;
}

export interface ArmorDefinition {
  id: string;
  name: string;
  rank: GearRank;
  slot: ArmorSlot;
  setName: string;
  setKey: string;
  setBonusId?: SetBonusId;
  rarity: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  defense: number;
  /** Authentic MH Wilds decoration slot sizes (e.g. [3, 2, 1]); charms have [] */
  decoSlots?: Array<1 | 2 | 3>;
  elementRes: Partial<Record<ElementType, number>>;
  skills: Partial<Record<SkillId, number>>;
  craftCost: {
    zenny: number;
    materials: Record<string, number>;
  };
  unlockHr: number;
  description: string;
}

export interface SupportNpcDefinition {
  id: NpcId;
  name: string;
  enName: string;
  title: string;
  weaponLabel: string;
  damageType: DamageType;
  roleTag: string;
  unlockHr: number;
  baseAttack: number;
  attackIntervalMs: number;
  skillCooldownMs: number;
  skillName: string;
  skillDesc: string;
  passiveName: string;
  passiveDesc: string;
  accentColor: string;
  battleQuotes: string[];
  damageReductionPct?: number;
  atkBonusPct?: number;
  affinityBonusPct?: number;
  partBreakBonusPct?: number;
  healPctOnSkill?: number;
  stunDurationMs?: number;
  paralyzeDurationMs?: number;
}

export interface BuildArchetypeInfo {
  id: string;
  weaponType: WeaponType;
  name: string;
  badgeColor: string;
  damageSignature: string;
  summary: string;
}

export interface HunterDerivedStats {
  maxHp: number;
  trueRaw: number;
  damageType: DamageType;
  motionValue: number;
  element: ElementType;
  elementValue: number;
  status: StatusType;
  statusValue: number;
  affinity: number;
  mightAffinity: number;
  weaknessAffinity: number;
  woundAffinity: number;
  critMultiplier: number;
  critElementMult: number;
  sharpness: SharpnessColor;
  sharpnessRawMult: number;
  sharpnessElemMult: number;
  defense: number;
  elementRes: Record<ElementType, number>;
  attackIntervalMs: number;
  partBreakMult: number;
  woundGainMult: number;
  gatherBonusPct: number;
  divineBlessingChance: number;
  divineBlessingReduction: number;
  adaptabilityLevel: number;
  skills: Partial<Record<SkillId, number>>;
  /** Wasted skill levels exceeding maxLevel (e.g. Weakness Exploit 7/5 -> +2 overflow) */
  skillOverflows?: Partial<Record<SkillId, number>>;
  activeSetBonuses: Array<{ id: SetBonusId; pieces: number }>;
  archetype: BuildArchetypeInfo;
  estimatedDps: number;
}

export interface FloatingDamage {
  defense?: 'roll' | 'guard';
  id: string;
  value: number | string;
  weaponType?: WeaponType;
  signatureMove?: string;
  isCrit?: boolean;
  isWeak?: boolean;
  isFocusStrike?: boolean;
  isFlayerPop?: boolean;
  isHeal?: boolean;
  isNpc?: boolean;
  isSos?: boolean;
  isIncoming?: boolean;
  isBigAttack?: boolean;
  label?: string;
  xPct: number;
  createdAt: number;
}

export interface Loadout {
  equippedWeaponId: string;
  equippedArmor: Record<ArmorSlot, string | null>;
  enhanceLevel: number;
  artianWeapon?: ArtianWeaponInstance;
}

export interface SavedEquipmentLoadout {
  id: string;
  name: string;
  weaponId: string;
  equippedArmor: Record<ArmorSlot, string | null>;
}

export interface SosHunterProfile {
  loadout?: Loadout;
  id: string;
  name: string;
  title: string;
  hr: number;
  setKey: string;
  weaponName: string;
  weaponType: WeaponType;
  damageType: DamageType;
  archetypeTag: string;
  entryQuote: string;
  leaveQuote: string;
  attackIntervalMs: number;
  powerMult: number;
  isFromCloud?: boolean;
}

export interface ActiveSosAlly {
  loadout?: Loadout;
  id: string;
  name: string;
  title: string;
  hr: number;
  setKey: string;
  weaponName: string;
  weaponType: WeaponType;
  damageType: DamageType;
  archetypeTag: string;
  entryQuote: string;
  leaveQuote: string;
  remainingMs: number;
  maxDurationMs: number;
  nextAttackMs: number;
  attackIntervalMs: number;
  powerMult: number;
  isFromCloud?: boolean;
}

export type CombatActPhase = 'opening' | 'climax' | 'dying';

export type MonsterCrownType = 'none' | 'silver_large' | 'gold_small' | 'gold_large';

export interface DefeatReport {
  report?: HuntReport;
  id: string;
  monsterId: string;
  monsterName: string;
  difficulty: HuntDifficulty;
  reason: 'carts' | 'timeout';
  elapsedMs: number;
  remainingHpPct: number;
  cartsUsed: number;
  maxCarts: number;
  partBroken: boolean;
}

export interface HuntReport {
  hunter: number; allies: number; rescue: number; environment: number; assisted: boolean;
  counters: number; interrupts: number; missed: number; bestBurst: number; burst: number;
}

export interface VictoryHighlight {
  report?: HuntReport;
  id: string;
  monsterId: string;
  monsterName: string;
  difficulty: HuntDifficulty;
  outcome: 'slain' | 'captured';
  elapsedMs: number;
  isNewRecord: boolean;
  maxSingleHit: number;
  headBroken: boolean;
  partBroken: boolean;
  tailSevered: boolean;
  clashesWon: number;
  zennyGained: number;
  expGained: number;
  rewards: string[];
  createdAt: number;
  sizeCm?: number;
  crown?: MonsterCrownType;
  newCrownUnlocked?: 'gold_small' | 'gold_large' | 'silver_large' | null;
  newSizeRecord?: 'smallest' | 'largest' | null;
  researchLevel?: number;
  researchLeveledUp?: boolean;
}

export interface TurfWarEvent {
  intruderId: string;
  intruderName: string;
  damage: number;
  bonusLootText: string;
  triggeredAt: number;
}

export interface ActiveCombatState {
  book?: Book;
  swaps?: number;
  silk?: number;
  silkAction?: string;
  silkUntil?: number;
  scrollHits?: number;
  expeditionBuffs?: number[];
  stamina: number;
  recoveryDelayMs: number;
  rollChainMs: number;
  exhausted: boolean;
  tripProgress: number;
  trips: number;
  downMs: number;
  lastTarget?: TargetPart | 'weak';
  lastDefense?: string;
  monsterId: string;
  difficulty: HuntDifficulty;
  source: 'encounter' | 'targeted';
  monsterHp: number;
  monsterMaxHp: number;
  enraged: boolean;
  headBreakProgress?: number;
  headBroken?: boolean;
  partBreakProgress: number;
  partBroken: boolean;
  tailSeverProgress: number;
  tailSevered: boolean;
  koProgress: number;
  woundProgress: number;
  flayerProgress: number;
  venomMs?: number;
  regenMs?: number;
  hitComboCount: number;
  /** Red recoverable HP gauge for 怨恨 (Resentment) & 碰瓷流! */
  hunterRedHp: number;
  /** Active conditional buff timers (ms) */
  counterstrikeRemainingMs: number;
  doshagumaMightRemainingMs: number;
  burstRemainingMs: number;
  /** Frenzy (黑蚀龙狂龙症): infected -> overcome (+15% crit + 无我境界) */
  frenzyStage: 'none' | 'infected' | 'overcome';
  frenzyProgress: number;
  frenzyTimerMs: number;
  /** Weapon-specific live mechanic state (真蓄/红刃/蓝鬼人/精准防反/浑身蓄力/龙热机关龙弹) */
  potionCooldownMs: number;
  actionLockMs: number;
  actionName: string;
  weaponCooldownMs: number;
  weaponGauge: number; // 0..100 (HBG 龙热槽 / DB 鬼人槽 / LS 气刃进度)
  weaponStage: number; // LS 刃色 0..3 | GS/Hammer 蓄力段 0..2 | DB 0普通/1鬼人 | HBG 0普通/1龙热扫射
  weaponSpecialBuffMs: number; // DB 蓝鬼人身法 / HBG 龙热机关龙弹剩余 / GS 相杀霸体
  /** Tempered boss charged ultimate warning */
  bigAttackChargeMs: number;
  nextMoveMs?: number;
  pressure?: number;
  hazardMs?: number;
  openingMs?: number;
  report?: HuntReport;
  storedHits?: number;
  talentHits?: number;
  talentChain?: number;
  powder?: number;
  riposteMs?: number;
  lastProc?: string;
  procUntil?: number;
  stunRemainingMs: number;
  paralyzeRemainingMs: number;
  /** Authentic MH Status Ailment Buildup & Active States (Poison / Paralysis / Blast / Sleep) */
  statusProgress?: number;
  statusThreshold?: number;
  statusProcs?: number;
  poisonRemainingMs?: number;
  poisonTickMs?: number;
  sleepRemainingMs?: number;
  hunterNextAttackMs: number;
  monsterNextAttackMs: number;
  npcNextAttackMs: number;
  npcSkillCooldownMs: number;
  palicoCooldownMs: number;
  kaiBuffRemainingMs: number;
  minaBuffRemainingMs: number;
  sosAlly: ActiveSosAlly | null;
  cartsUsed: number;
  maxCarts: number;
  elapsedMs: number;
  limitMs: number;
  /** 3-Act Climax Combat Drama fields (100% pure idle auto-resolved) */
  actPhase?: CombatActPhase;
  roarDone?: boolean;
  clashTriggered?: boolean;
  clashesWon?: number;
  dyingAnnounced?: boolean;
  dyingTimerMs?: number;
  finalStrikeUsed?: boolean;
  maxSingleHit?: number;
  /** Authentic MH Wilds Monster Size & Crown encounter */
  monsterSizeCm?: number;
  monsterCrown?: MonsterCrownType;
  /** Live Turf War intruder clash */
  turfWar?: TurfWarEvent | null;
  turfWarChecked?: boolean;
  /** Insect Glaive 空战升虫流 per-round aerial stacking (0..5) */
  aerialStacks?: number;
}

export interface RandomEventChoice {
  id: string;
  label: string;
  hint: string;
}

export interface ActiveRandomEvent {
  id: string;
  templateId: string;
  title: string;
  description: string;
  zoneId: ZoneId;
  choices: [RandomEventChoice, RandomEventChoice];
  autoChoiceIndex: 0 | 1;
  expiresInMs: number;
  maxExpiresMs: number;
}

export interface LogEntry {
  id: string;
  timestamp: number;
  kind: 'gather' | 'combat' | 'crit' | 'npc' | 'loot' | 'event' | 'system' | 'danger';
  text: string;
}

export interface MonsterCodexRecord {
  kills: number;
  highRankKills: number;
  temperedKills: number;
  partBreaks: number;
  tailSevers: number;
  fastestMs: number | null;
  smallestCm?: number | null;
  largestCm?: number | null;
  hasSmallGold?: boolean;
  hasLargeSilver?: boolean;
  hasLargeGold?: boolean;
}

export interface OfflineReport {
  elapsedSec: number;
  mode: HuntMode;
  difficulty: HuntDifficulty;
  zoneId: ZoneId;
  targetMonsterId: string | null;
  gatherCycles: number;
  kills: number;
  carts: number;
  timeouts: number;
  escapes: number;
  zennyGained: number;
  expGained: number;
  materialsGained: Record<string, number>;
  eventsTriggered: number;
}

export interface Kinsect {
  id: number;
  species: number;
  trait: number;
  generation: number;
  rare: boolean;
}
export interface Expedition {
  seed: number;
  depth: number;
  length: number;
  difficulty: HuntDifficulty;
  hr: number;
  hp: number;
  potions: number;
  timber: number;
  eggs: number;
  relics: number[];
  offers: number[];
  journal: string[];
  secret: boolean;
  elite: boolean;
  scout?: Kinsect;
}
export interface Settlement {
  timber: number;
  eggs: number;
  level: number;
  victories: number;
  best: number;
  secrets: number;
  trials: number;
  taught: NpcId[];
  colony: Kinsect[];
  catalog: number[];
  nextId: number;
  guide?: number;
  run: Expedition | null;
  result: string[];
}
export interface GameState {
  settlement: Settlement;
  version: number;
  lastSavedAt: number;
  hunterName: string;
  hr: number;
  hrExp: number;
  zenny: number;
  guildPoints: number;
  hunterHp: number;
  potions: number;
  autoPotionThreshold: number;
  autoBuyPotions: boolean;
  sosFlares: number;
  sosFlareRegenMs: number;
  sosCooldownMs: number;
  autoSosOnDanger: boolean;
  cloudSosPool: SosHunterProfile[];
  gameSpeed: 0.5 | 1 | 2;

  mode: HuntMode;
  difficulty: HuntDifficulty;
  activeZoneId: ZoneId;
  targetMonsterId: string;
  encounterPolicy: EncounterPolicy;
  finishPolicy: FinishPolicy;
  tactics: Partial<Record<WeaponType, HunterTactics>>;
  phase: ActivityPhase;
  phaseProgressMs: number;
  phaseDurationMs: number;

  weatherByZone: Record<ZoneId, WeatherPhase>;
  weatherTimerMs: number;

  equippedWeaponId: string;
  equippedArmor: Record<ArmorSlot, string | null>;
  ownedWeaponIds: string[];
  ownedArmorIds: string[];
  weaponEnhanceLevels: Record<string, number>;
  armorEnhanceLevels: Record<string, number>;
  ownedDecorations: Record<string, number>;
  armorDecorations: Record<string, Array<string | null>>;
  artianWeapons: ArtianWeaponInstance[];
  weaponDecorations: Record<string, Array<string | null>>;
  meldedCharms: MeldedCharmInstance[];
  savedLoadouts: SavedEquipmentLoadout[];

  activeNpcId: NpcId;
  npcLevels: Record<NpcId, number>;
  npcExp: Record<NpcId, number>;
  palicoName: string;
  palicoLevel: number;

  materials: Record<string, number>;
  codex: Record<string, MonsterCodexRecord>;
  totalGathers: number;
  totalEvents: number;
  totalKills: number;
  totalCarts: number;

  combat: ActiveCombatState | null;
  investigations: InvestigationContract[];
  activeInvestigation: ActiveInvestigationState | null;
  activeEvent: ActiveRandomEvent | null;
  logs: LogEntry[];
  pendingOfflineReport: OfflineReport | null;
  lastVictory?: VictoryHighlight | null;
  lastDefeat?: DefeatReport | null;
  /** Zero-Click Juicy Idle Progression Hooks (v2.1.0) */
  huntStreak: number;
  bestHuntStreak: number;
  soundEnabled: boolean;
  /** 14-Weapon Branching Talent Trees & Mastery EXP (v2.3.0) */
  weaponMasteryExp: Partial<Record<WeaponType, number>>;
  weaponTalents: Partial<Record<WeaponType, string[]>>;
}
