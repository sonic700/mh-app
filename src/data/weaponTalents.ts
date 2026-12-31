import type { WeaponType } from '../types/game';

export type TalentBranchId = 'root' | 'a' | 'b' | 'c';

export type TalentSignatureEffect =
  | 'ig_aerial_stack'
  | 'ig_ground_offset'
  | 'ig_powder_kinsect'
  | 'ls_iai_suigetsu'
  | 'ls_sakura_followup'
  | 'ls_harvest_moon'
  | 'gs_tcs_overdrive'
  | 'gs_offset_brawler'
  | 'gs_surge_slash'
  | 'db_blue_demon_ext'
  | 'db_spiral_shred'
  | 'db_feral_aerial'
  | 'sns_shoryugeki_ko'
  | 'sns_windmill_guard'
  | 'sns_shield_bash'
  | 'hm_impact_crater'
  | 'hm_courage_break'
  | 'hm_water_strike'
  | 'hh_earthshaker'
  | 'hh_melody_sustain'
  | 'hh_slide_beat'
  | 'ln_anchor_rage'
  | 'ln_spiral_thrust'
  | 'ln_shield_tackle'
  | 'gl_wyvern_overload'
  | 'gl_blast_dash'
  | 'gl_guard_edge'
  | 'sa_element_counter'
  | 'sa_soaring_zsd'
  | 'sa_rapid_morph'
  | 'cb_cpp_saed'
  | 'cb_savage_axe'
  | 'cb_air_hopper'
  | 'lbg_rapid_elem'
  | 'lbg_fanning_dodge'
  | 'lbg_wyvern_blast'
  | 'hbg_wyvernheart'
  | 'hbg_counter_shield'
  | 'hbg_setting_sun'
  | 'bow_dodgebolt'
  | 'bow_dragon_piercer'
  | 'bow_aerial_aim';

export interface WeaponTalentModifiers {
  rawPct?: number;
  elemPct?: number;
  critBonus?: number;
  critDmgPct?: number;
  speedPct?: number;
  finisherPct?: number;
  gaugeGainPct?: number;
  counterChanceBonus?: number;
  counterDmgPct?: number;
  partBreakPct?: number;
  koPct?: number;
  woundPct?: number;
  woundBurstPct?: number;
  shellPct?: number;
  dmgReductionPct?: number;
  flatDefBonus?: number;
  lifestealPct?: number;
  enrageAtkPct?: number;
  executePct?: number;
  maxAerialStacksBonus?: number;
  signature?: TalentSignatureEffect;
}

export interface WeaponTalentNode {
  id: string;
  branch: TalentBranchId;
  tier: 0 | 1 | 2 | 3 | 4 | 5;
  requires?: string;
  trigger?: TalentProc;
  choiceGroup?: string;
  choiceSlot?: 'left' | 'right';
  cost: number;
  icon: string;
  name: string;
  shortTag: string;
  desc: string;
  mods: WeaponTalentModifiers;
}

export interface TalentBranchMeta {
  name: string;
  tag: string;
  color: string;
}

export interface WeaponTalentTreeDef {
  weaponType: WeaponType;
  branchA: TalentBranchMeta;
  branchB: TalentBranchMeta;
  branchC: TalentBranchMeta;
  nodes: WeaponTalentNode[];
}

type NodeInput = Omit<WeaponTalentNode, 'id' | 'branch' | 'tier' | 'requires' | 'cost'>;
type FiveTierBranch = [NodeInput, NodeInput, NodeInput, NodeInput, NodeInput];

// Exact 5-tier cost curve: T1(1) + T2(2) + T3(2) + T4(2) + T5(3) = 10 pts per branch!
// Root + two complete branches cost 21 points.
const TIER_COSTS = [1, 2, 2, 2, 3] as const;

export const PROC_TEXT = {
  flight: '普攻滞空叠层，必杀保留浮空',
  evade: '回避后下次攻击追加追击',
  dance: '连续攻击逐步加速，挨打重置',
  lift: '每击蓄势，降龙消耗层数',
  plunge: '倒地时三灯立即俯冲',
  sacrifice: '降龙耗尽三灯，换取重击',
  brace: '蓄力警告时缩短硬直，准备反击',
  reflect: '化解攻击后借怪物威力追击',
  parry: '反制重击延长失衡，反击可打断',
  four: '每四击追加一次同部位追击',
  focus: '连续命中同部位加速破坏',
  lights: '三灯爆发后保留两灯并快速补灯',
  dust: '每击散布粉尘，四层引爆',
  cloud: '集约粉尘，在第三击提前引爆',
  chainDust: '部位破坏或倒地时引发连爆',
  bug: '每次命中猎虫协同攻击',
  extract: '猎虫每隔一击补充精华',
  pierce: '三灯时猎虫追加贯穿伤害',
  rapid: '每三次普攻触发快速连击',
  cut: '每三击撕开伤口并积累破坏',
  burst: '连续攻击蓄势，必杀释放并重置',
  mark: '每五击引爆标记并压制蓄力',
  recharge: '必杀后缩短下一轮动作冷却',
  store: '每次普攻击中为下次重击蓄力',
  smash: '击中硬甲或蓄力部位时追加破坏',
  dive: '倒地时重击追打，延长破绽',
  stamina: '每三击恢复耐力，解除疲劳',
  heal: '每四击发动一次回复',
  stun: '命中头部时追加气绝积蓄',
  song: '每三击提前队友攻击和技能',
  shell: '每三击追加无视肉质的爆破',
};
export type TalentProc = keyof typeof PROC_TEXT;
type RouteNode = [string, TalentProc];
type Route = [RouteNode, RouteNode, RouteNode, RouteNode, RouteNode, RouteNode];
// Each branch lists T2–4 on the left, then T2–4 on the right. IDs remain save-compatible.
const routes: Record<WeaponType, [Route, Route, Route]> = {
  insect_glaive: [
    [['飞燕连舞', 'flight'], ['踏空再起', 'evade'], ['永舞之风', 'dance'], ['升虫蓄势', 'lift'], ['苍穹俯冲', 'plunge'], ['孤注一掷', 'sacrifice']],
    [['迎击架势', 'brace'], ['借力打力', 'reflect'], ['绝境相杀', 'parry'], ['四连印斩', 'four'], ['连斩追击', 'focus'], ['三灯永动', 'lights']],
    [['粉尘散布', 'dust'], ['粉尘集约', 'cloud'], ['连锁爆破', 'chainDust'], ['同步共击', 'bug'], ['精准采集', 'extract'], ['共鸣突袭', 'pierce']],
  ],
  longsword: [
    [['迎刃', 'brace'], ['水月', 'reflect'], ['再纳', 'parry'], ['拔刀连斩', 'four'], ['追刃', 'focus'], ['回气', 'recharge']],
    [['花舞', 'rapid'], ['樱斩', 'cut'], ['威合', 'burst'], ['落樱', 'evade'], ['花返', 'reflect'], ['樱雨', 'mark']],
    [['圆月', 'mark'], ['升龙', 'dive'], ['天落', 'burst'], ['月影', 'evade'], ['回刃', 'recharge'], ['弧光', 'cut']],
  ],
  greatsword: [
    [['蓄势', 'store'], ['断岳', 'smash'], ['真蓄', 'dive'], ['拔刀', 'rapid'], ['追身', 'evade'], ['速蓄', 'recharge']],
    [['肩撞', 'brace'], ['逆刃', 'reflect'], ['激昂', 'parry'], ['破岩', 'smash'], ['断筋', 'cut'], ['摧城', 'burst']],
    [['流刃', 'four'], ['追斩', 'focus'], ['横扫', 'cut'], ['铁壁', 'brace'], ['强蓄', 'store'], ['地裂', 'dive']],
  ],
  dual_blades: [
    [['胧影', 'evade'], ['乱舞', 'rapid'], ['回旋', 'stamina'], ['双刃印', 'mark'], ['螺旋', 'focus'], ['鬼人决', 'burst']],
    [['乱刃', 'rapid'], ['旋钻', 'cut'], ['双旋', 'dive'], ['逐风', 'evade'], ['回身刺', 'reflect'], ['再舞', 'stamina']],
    [['空舞', 'evade'], ['猛进', 'four'], ['兽爪', 'cut'], ['狂牙', 'focus'], ['啮血', 'heal'], ['终舞', 'burst']],
  ],
  sns: [
    [['盾反', 'brace'], ['升龙', 'stun'], ['回击', 'reflect'], ['盾突', 'smash'], ['三连', 'rapid'], ['裂甲', 'cut']],
    [['风轮', 'rapid'], ['旋步', 'evade'], ['风车', 'four'], ['蓄刃', 'store'], ['跃击', 'dive'], ['回旋刃', 'burst']],
    [['破盾', 'smash'], ['追盾', 'focus'], ['盾砸', 'stun'], ['疾刃', 'rapid'], ['应急药', 'heal'], ['夺气', 'stamina']],
  ],
  hammer: [
    [['冲撞', 'stun'], ['重砸', 'smash'], ['陨击', 'dive'], ['横旋', 'rapid'], ['旋进', 'stamina'], ['回转', 'four']],
    [['连蓄', 'rapid'], ['破岩', 'cut'], ['重锤', 'stun'], ['蓄势', 'store'], ['精准砸', 'focus'], ['地鸣', 'burst']],
    [['水上打', 'brace'], ['还击', 'reflect'], ['反震', 'parry'], ['震荡', 'stun'], ['冲击', 'smash'], ['吸血', 'heal']],
  ],
  hunting_horn: [
    [['响玉', 'mark'], ['震地', 'stun'], ['终演', 'burst'], ['战鼓', 'song'], ['共鸣', 'heal'], ['回音', 'four']],
    [['治愈曲', 'heal'], ['奏鸣', 'song'], ['耐力曲', 'stamina'], ['破音', 'smash'], ['共振', 'mark'], ['强奏', 'burst']],
    [['滑弦', 'evade'], ['快奏', 'rapid'], ['连音', 'four'], ['重音', 'stun'], ['蓄音', 'store'], ['震击', 'dive']],
  ],
  lance: [
    [['架盾', 'brace'], ['还刺', 'reflect'], ['锚泊', 'parry'], ['贯刺', 'focus'], ['穿甲', 'cut'], ['连突', 'rapid']],
    [['流转', 'evade'], ['突刺', 'rapid'], ['追枪', 'four'], ['铁阵', 'brace'], ['回枪', 'reflect'], ['蓄刺', 'store']],
    [['盾击', 'stun'], ['盾冲', 'smash'], ['盾反', 'brace'], ['蓄枪', 'store'], ['三突', 'rapid'], ['穿心', 'burst']],
  ],
  gunlance: [
    [['装填', 'recharge'], ['炮击', 'shell'], ['龙击', 'burst'], ['龙杭', 'mark'], ['突刺', 'focus'], ['破甲', 'cut']],
    [['喷射', 'evade'], ['速装', 'recharge'], ['连炮', 'shell'], ['架炮', 'store'], ['灼痕', 'mark'], ['全弹', 'dive']],
    [['防锋', 'brace'], ['反斩', 'reflect'], ['杭爆', 'parry'], ['刺入', 'focus'], ['穿壳', 'smash'], ['延爆', 'shell']],
  ],
  switch_axe: [
    [['充能', 'brace'], ['反斧', 'reflect'], ['满充', 'recharge'], ['剑舞', 'rapid'], ['剑痕', 'cut'], ['连斩', 'four']],
    [['飞翔', 'evade'], ['零解', 'mark'], ['解放', 'burst'], ['劈斩', 'smash'], ['追斧', 'focus'], ['重落', 'dive']],
    [['变形', 'rapid'], ['剑斧', 'four'], ['续航', 'stamina'], ['裂甲', 'cut'], ['蓄瓶', 'store'], ['斧爆', 'shell']],
  ],
  charge_blade: [
    [['GP', 'brace'], ['回瓶', 'recharge'], ['超解', 'burst'], ['红斧', 'four'], ['斧痕', 'cut'], ['定点', 'focus']],
    [['电锯', 'rapid'], ['锯痕', 'focus'], ['追锯', 'cut'], ['盾突', 'brace'], ['盾击', 'stun'], ['瓶爆', 'shell']],
    [['斧跳', 'evade'], ['开瓶', 'shell'], ['落斧', 'dive'], ['充瓶', 'recharge'], ['架势', 'store'], ['终解', 'burst']],
  ],
  light_bowgun: [
    [['速射', 'rapid'], ['追弹', 'four'], ['穿刺', 'cut'], ['精瞄', 'focus'], ['标靶', 'mark'], ['爆弹', 'shell']],
    [['滑步', 'evade'], ['轻装', 'stamina'], ['追射', 'reflect'], ['定点', 'focus'], ['穿甲', 'smash'], ['装填', 'recharge']],
    [['布雷', 'mark'], ['起爆', 'shell'], ['连爆', 'burst'], ['散射', 'rapid'], ['黏着', 'stun'], ['裂伤', 'cut']],
  ],
  heavy_bowgun: [
    [['龙热', 'rapid'], ['连射', 'four'], ['过热', 'burst'], ['架炮', 'store'], ['破壳', 'smash'], ['狙击', 'dive']],
    [['重盾', 'brace'], ['反炮', 'reflect'], ['盾震', 'parry'], ['贯甲', 'cut'], ['装填', 'recharge'], ['榴弹', 'stun']],
    [['圆环', 'mark'], ['贯通', 'focus'], ['穿甲', 'cut'], ['弹幕', 'four'], ['散弹', 'rapid'], ['爆破', 'shell']],
  ],
  bow: [
    [['躲闪', 'evade'], ['还射', 'reflect'], ['刚射', 'rapid'], ['定身', 'focus'], ['强弓', 'store'], ['穿云', 'burst']],
    [['千裂', 'cut'], ['蓄箭', 'store'], ['龙箭', 'dive'], ['连矢', 'four'], ['速射', 'rapid'], ['呼吸', 'stamina']],
    [['飞翔', 'evade'], ['曲射', 'stun'], ['回春', 'heal'], ['瞄准', 'focus'], ['引导', 'mark'], ['贯日', 'burst']],
  ],
};

function choice(input: NodeInput, route: RouteNode, alt: boolean): NodeInput {
  const [name, trigger] = route;
  const shortTag = PROC_TEXT[trigger];
  return { icon: alt ? '◆' : input.icon, name, trigger, shortTag,
    desc: alt ? shortTag : shortTag + '。' + input.shortTag,
    mods: alt ? { rawPct: 6, ...(trigger === 'lift' ? { finisherPct: 28 } : {}) } : input.mods };
}

function makeDeepTree(
  weaponType: WeaponType,
  branchA: TalentBranchMeta,
  branchB: TalentBranchMeta,
  branchC: TalentBranchMeta,
  root: NodeInput,
  aNodes: FiveTierBranch,
  bNodes: FiveTierBranch,
  cNodes: FiveTierBranch
): WeaponTalentTreeDef {
  const rId = `${weaponType}_root`;
  const nodes: WeaponTalentNode[] = [
    { id: rId, branch: 'root', tier: 0, cost: 1, ...root },
  ];

  const appendBranch = (branch: 'a' | 'b' | 'c', list: FiveTierBranch) => {
    const route = routes[weaponType][branch === 'a' ? 0 : branch === 'b' ? 1 : 2];
    let prevId = rId;
    for (let i = 0; i < 5; i++) {
      const tier = (i + 1) as 1 | 2 | 3 | 4 | 5;
      const id = `${weaponType}_${branch}${tier}`;
      if (tier === 2 || tier === 3 || tier === 4) {
        const groupId = `${weaponType}_${branch}_t${tier}`;
        nodes.push({
          id,
          branch,
          tier,
          requires: prevId,
          choiceGroup: groupId,
          choiceSlot: 'left',
          cost: TIER_COSTS[i],
          ...choice(list[i], route[i - 1], false),
        });
        const alt = choice(list[i], route[i + 2], true);
        nodes.push({
          id: `${id}_alt`,
          branch,
          tier,
          requires: prevId,
          choiceGroup: groupId,
          choiceSlot: 'right',
          cost: TIER_COSTS[i],
          ...alt,
        });
      } else {
        nodes.push({
          id,
          branch,
          tier,
          requires: prevId,
          cost: TIER_COSTS[i],
          ...list[i],
        });
      }
      prevId = id;
    }
  };

  appendBranch('a', aNodes);
  appendBranch('b', bNodes);
  appendBranch('c', cNodes);

  return { weaponType, branchA, branchB, branchC, nodes };
}

/**
 * Generates a rich 5-tier branch (T1 stat opener -> T2 core signature mechanic ->
 * T3 tactical synergy -> T4 powerhouse stat break -> T5 awakening capstone)
 * from concise high-craft theme specs so all 14 weapons x 3 branches = 224 nodes stay deep & distinctive!
 */
interface BranchSpec {
  meta: TalentBranchMeta;
  t1: NodeInput;
  t2: NodeInput;
  t3: NodeInput;
  t4: NodeInput;
  t5: NodeInput;
}

function buildFromSpecs(
  weaponType: WeaponType,
  root: NodeInput,
  a: BranchSpec,
  b: BranchSpec,
  c: BranchSpec
): WeaponTalentTreeDef {
  return makeDeepTree(
    weaponType,
    a.meta,
    b.meta,
    c.meta,
    root,
    [a.t1, a.t2, a.t3, a.t4, a.t5],
    [b.t1, b.t2, b.t3, b.t4, b.t5],
    [c.t1, c.t2, c.t3, c.t4, c.t5]
  );
}

export const WEAPON_TALENT_TREES: Record<WeaponType, WeaponTalentTreeDef> = {
  // ===== 1. 操虫棍 (Insect Glaive) =====
  insect_glaive: buildFromSpecs(
    'insect_glaive',
    {
      icon: '🦟',
      name: '猎虫共鸣根基',
      shortTag: '采灯+25% · 攻+8% · 会+4%',
      desc: '精进猎虫联动基础：三灯精华积蓄 +25%，面板攻击 +8%，会心率 +4%。',
      mods: { gaugeGainPct: 25, rawPct: 8, critBonus: 4 },
    },
    {
      meta: { name: '空战降龙流', tag: '滞空叠升虫·8层降龙爆伤', color: '#34d399' },
      t1: {
        icon: '🌪',
        name: '撑杆跃空步法',
        shortTag: '攻+10% · 闪避+12% · 速+6%',
        desc: '强化撑杆起跳连舞：攻击 +10%，跃空闪避率 +12%，攻速 +6%。',
        mods: { rawPct: 10, counterChanceBonus: 12, speedPct: 6 },
      },
      t2: {
        icon: '🌀',
        name: '舞踏升虫威能',
        shortTag: '每轮叠升虫伤(5层) · 属+16%',
        desc: '【空战核心】每轮攻击自动叠加 1 层「升虫威能」(上限5层)，飞天螺旋斩按层数引爆升虫巨伤！',
        mods: { elemPct: 16, finisherPct: 28, signature: 'ig_aerial_stack' },
      },
      t3: {
        icon: '🦅',
        name: '滞空铁壁回旋',
        shortTag: '空中减伤12% · 伤口爆伤+35%',
        desc: '高空规避地面重击并俯冲撕裂伤口：减伤 12%、防御 +28、集中弱点爆伤 +35%。',
        mods: { dmgReductionPct: 12, flatDefBonus: 28, woundBurstPct: 35 },
      },
      t4: {
        icon: '⚡',
        name: '苍空暴击风暴',
        shortTag: '会心+14% · 暴伤+14% · 斩杀+18%',
        desc: '对低血量猎物展开致命空中收割：会心 +14%、暴击伤害 +14%、斩杀(<35%血)增伤 +18%！',
        mods: { critBonus: 14, critDmgPct: 14, executePct: 18 },
      },
      t5: {
        icon: '🐉',
        name: '真·苍空降龙升虫奥义',
        shortTag: '升虫上限8层 · 必杀+75% · 吸血4%',
        desc: '【终极觉醒】升虫威能上限突破至 8 层！飞天螺旋升虫斩伤害 +75%、攻 +16%、附带 4% 吸血！',
        mods: { maxAerialStacksBonus: 3, finisherPct: 75, rawPct: 16, lifestealPct: 4 },
      },
    },
    {
      meta: { name: '走地相杀流', tag: '四连急袭·相杀反击·三灯永动', color: '#f59e0b' },
      t1: {
        icon: '⚔',
        name: '走地四连印斩',
        shortTag: '攻速+12% · 攻+8% · 破位+15%',
        desc: '放弃滞空专注地面高速连斩：攻速 +12%、基础攻击 +8%、部位破坏 +15%。',
        mods: { speedPct: 12, rawPct: 8, partBreakPct: 15 },
      },
      t2: {
        icon: '🛡',
        name: '急袭相杀反击',
        shortTag: '相杀率+20% · 反伤+50%',
        desc: '【走地核心】地面受击触发「⚔急袭相杀斩」，减伤 60% 并留红血触发逆袭，反斩 +50%！',
        mods: { counterChanceBonus: 20, counterDmgPct: 50, signature: 'ig_ground_offset' },
      },
      t3: {
        icon: '🔥',
        name: '怒斗破甲连舞',
        shortTag: '怒态攻+18% · 破位+30% · 防+32',
        desc: '越打愤怒怪物越猛：怪怒时攻击 +18%、破位断尾 +30%、防御 +32！',
        mods: { enrageAtkPct: 18, partBreakPct: 30, flatDefBonus: 32 },
      },
      t4: {
        icon: '💥',
        name: '急袭暴怒连斩',
        shortTag: '攻+18% · 会心+12% · 减伤10%',
        desc: '贴脸站撸压制力全开：基础攻击 +18%、会心 +12%、减伤 10%！',
        mods: { rawPct: 18, critBonus: 12, dmgReductionPct: 10 },
      },
      t5: {
        icon: '👑',
        name: '真·三灯永动急袭极意',
        shortTag: '奥义留双灯 · 反伤+45% · 暴伤+18%',
        desc: '【终极觉醒】释放奥义保留双灯极速满灯！相杀反伤再 +45%、暴伤 +18%、攻速 +10%！',
        mods: { counterDmgPct: 45, critDmgPct: 18, speedPct: 10, gaugeGainPct: 40 },
      },
    },
    {
      meta: { name: '粉尘共斗流', tag: '爆破粉尘真伤·属性治愈', color: '#c084fc' },
      t1: {
        icon: '🌸',
        name: '猎虫粉尘播撒',
        shortTag: '属+16% · 伤口+20% · 采灯+20%',
        desc: '加速猎虫自动播撒属性粉尘：属性 +16%、伤口 +20%、采灯 +20%。',
        mods: { elemPct: 16, woundPct: 20, gaugeGainPct: 20 },
      },
      t2: {
        icon: '✨',
        name: '爆破粉尘引爆',
        shortTag: '攻击追爆破粉尘真伤 · 爆伤+35%',
        desc: '【粉尘核心】攻击联动猎虫引爆「✨爆破粉尘」造成无视肉质高额爆伤，爆破倍率 +35%！',
        mods: { shellPct: 35, elemPct: 18, signature: 'ig_powder_kinsect' },
      },
      t3: {
        icon: '💚',
        name: '回复粉尘雾幕',
        shortTag: '吸血+5% · 减伤10% · 防+35',
        desc: '爆破与回复粉尘同频绽放：常驻 5% 吸血、减伤 10%、防御 +35！',
        mods: { lifestealPct: 5, dmgReductionPct: 10, flatDefBonus: 35 },
      },
      t4: {
        icon: '🌩',
        name: '共斗属性共振',
        shortTag: '属+28% · 伤口爆伤+40% · 会+10%',
        desc: '共斗猎虫穿透弱点属性：属性 +28%、集中伤口爆伤 +40%、会心 +10%！',
        mods: { elemPct: 28, woundBurstPct: 40, critBonus: 10 },
      },
      t5: {
        icon: '☄',
        name: '真·粉尘集结大爆破',
        shortTag: '粉尘真伤+60% · 吸血+5% · 攻+18%',
        desc: '【终极觉醒】粉尘集结瞬间引爆全屏爆破与治愈：粉尘爆伤 +60%、吸血再 +5%、攻 +18%！',
        mods: { shellPct: 60, lifestealPct: 5, rawPct: 18, dmgReductionPct: 10 },
      },
    }
  ),

  // ===== 2. 太刀 (Long Sword) =====
  longsword: buildFromSpecs(
    'longsword',
    {
      icon: '⚔',
      name: '气刃心眼根基',
      shortTag: '炼气+25% · 攻+8% · 会+5%',
      desc: '精进拔刀炼气呼吸法：气刃槽积蓄 +25%、基础攻击 +8%、会心 +5%。',
      mods: { gaugeGainPct: 25, rawPct: 8, critBonus: 5 },
    },
    {
      meta: { name: '居合水月流', tag: '无伤弹反·红刃水月绝杀', color: '#38bdf8' },
      t1: {
        icon: '⚡',
        name: '特殊纳刀架势',
        shortTag: '居合率+14% · 反伤+25% · 速+6%',
        desc: '极速收刀衔接居合拔刀气刃斩：居合触发率 +14%、反斩伤害 +25%、攻速 +6%。',
        mods: { counterChanceBonus: 14, counterDmgPct: 25, speedPct: 6 },
      },
      t2: {
        icon: '🌊',
        name: '水月居合绝杀',
        shortTag: '红刃触发水月绝杀 · 反伤+45%',
        desc: '【居合核心】居合见切弹反在红刃时派生「🌊水月居合绝杀」爆发恐怖无伤斩击！',
        mods: { counterDmgPct: 45, critBonus: 10, signature: 'ls_iai_suigetsu' },
      },
      t3: {
        icon: '🛡',
        name: '见切残影心眼',
        shortTag: '居合再+12% · 减伤12% · 防+30',
        desc: '大幅放宽见切无伤判定窗口：居合率再 +12%、常驻减伤 12%、防御 +30！',
        mods: { counterChanceBonus: 12, dmgReductionPct: 12, flatDefBonus: 30 },
      },
      t4: {
        icon: '💎',
        name: '镜花水月暴斩',
        shortTag: '暴伤+18% · 怒态攻+18% · 会+10%',
        desc: '怪越狂暴居合反斩越致命：暴击伤害 +18%、怪怒时攻 +18%、会心 +10%！',
        mods: { critDmgPct: 18, enrageAtkPct: 18, critBonus: 10 },
      },
      t5: {
        icon: '✨',
        name: '真·明镜止水居合奥义',
        shortTag: '居合+12% · 反伤+65% · 攻+22%',
        desc: '【终极觉醒】化境无伤宗师：居合率再 +12%、反斩伤害 +65%、攻击 +22%、吸血 4%！',
        mods: { counterChanceBonus: 12, counterDmgPct: 65, rawPct: 22, lifestealPct: 4 },
      },
    },
    {
      meta: { name: '樱花威合流', tag: '樱花派生连斩·极速红刃', color: '#fb7185' },
      t1: {
        icon: '🌸',
        name: '疾风炼气连斩',
        shortTag: '炼气+35% · 攻速+10% · 属+12%',
        desc: '飞速叠满红刃气槽：气刃积蓄 +35%、攻速 +10%、属性 +12%。',
        mods: { gaugeGainPct: 35, speedPct: 10, elemPct: 12 },
      },
      t2: {
        icon: '🌺',
        name: '樱花气刃斩派生',
        shortTag: '升刃自动派生樱花斩 · 伤口+35%',
        desc: '【樱花核心】每次升刃自动追加「🌸樱花气刃斩」多段追击并疯狂撕裂伤口！',
        mods: { woundPct: 35, elemPct: 20, signature: 'ls_sakura_followup' },
      },
      t3: {
        icon: '🩸',
        name: '落樱伤口爆破',
        shortTag: '伤口爆伤+45% · 断尾+30%',
        desc: '樱花斩撕开的伤口一触即爆：集中伤口爆伤 +45%、断尾破位 +30%！',
        mods: { woundBurstPct: 45, partBreakPct: 30, rawPct: 10 },
      },
      t4: {
        icon: '🔥',
        name: '神威威合蓄力',
        shortTag: '必杀+45% · 斩杀+22% · 会+12%',
        desc: '蓄满红刃释放神威威合斩收割残血：必杀 +45%、低血斩杀 +22%、会心 +12%！',
        mods: { finisherPct: 45, executePct: 22, critBonus: 12 },
      },
      t5: {
        icon: '👑',
        name: '真·樱花乱舞威合极意',
        shortTag: '必杀+60% · 属+28% · 攻速+12%',
        desc: '【终极觉醒】樱花开刃接无限威合爆发：必杀再 +60%、属性 +28%、攻速 +12%！',
        mods: { finisherPct: 60, elemPct: 28, speedPct: 12, rawPct: 14 },
      },
    },
    {
      meta: { name: '圆月登龙流', tag: '圆月剑域·苍穹兜割核爆', color: '#f2c97d' },
      t1: {
        icon: '🌙',
        name: '赤刃解放入门',
        shortTag: '攻+12% · 会心+8% · 断尾+18%',
        desc: '强化红刃斩击压迫感：基础攻击 +12%、会心 +8%、断尾 +18%。',
        mods: { rawPct: 12, critBonus: 8, partBreakPct: 18 },
      },
      t2: {
        icon: '🌕',
        name: '圆月剑域追击',
        shortTag: '登龙变圆月兜割 · 必杀+40%',
        desc: '【圆月核心】展开圆月剑域，登龙兜割进化为「🌕圆月登龙兜割」附带追加爆发（+40%）！',
        mods: { finisherPct: 40, critBonus: 10, signature: 'ls_harvest_moon' },
      },
      t3: {
        icon: '💥',
        name: '天翔兜割破甲',
        shortTag: '暴伤+16% · 破位+30% · 怒攻+15%',
        desc: '一刀劈裂怪物坚甲：暴击伤害 +16%、部位破坏 +30%、怒态攻击 +15%！',
        mods: { critDmgPct: 16, partBreakPct: 30, enrageAtkPct: 15 },
      },
      t4: {
        icon: '⚡',
        name: '苍穹赤刃威压',
        shortTag: '攻+20% · 必杀+40% · 防+25',
        desc: '将赤刃威力推至极限：基础攻击 +20%、必杀再 +40%、防御 +25！',
        mods: { rawPct: 20, finisherPct: 40, flatDefBonus: 25 },
      },
      t5: {
        icon: '🐉',
        name: '真·圆月登龙绝灭斩',
        shortTag: '兜割+70% · 暴伤+20% · 斩杀+25%',
        desc: '【终极觉醒】满月下的一闪登龙绝灭：兜割必杀 +70%、暴伤 +20%、斩杀 +25%！',
        mods: { finisherPct: 70, critDmgPct: 20, executePct: 25, rawPct: 12 },
      },
    }
  ),

  // ===== 3. 大剑 (Great Sword) =====
  greatsword: buildFromSpecs(
    'greatsword',
    {
      icon: '🗡',
      name: '重剑无锋根基',
      shortTag: '蓄力+22% · 攻+9% · 破位+15%',
      desc: '锤炼巨剑重心：蓄力积蓄 +22%、基础攻击 +9%、部位破坏 +15%。',
      mods: { gaugeGainPct: 22, rawPct: 9, partBreakPct: 15 },
    },
    {
      meta: { name: '威丝真蓄流', tag: '极限蓄力·毁天灭地一刀', color: '#f97316' },
      t1: { icon: '⏱', name: '集中拔刀蓄力', shortTag: '攻速+10% · 会心+10%', desc: '大幅缩短三段蓄力前摇：攻速 +10%、会心 +10%。', mods: { speedPct: 10, critBonus: 10 } },
      t2: { icon: '💥', name: '威丝架势真蓄', shortTag: '真蓄+50% · 破位+25%', desc: '【威丝核心】极速切入满蓄真蓄力斩，终结爆发 +50%、断尾破位 +25%！', mods: { finisherPct: 50, partBreakPct: 25, signature: 'gs_tcs_overdrive' } },
      t3: { icon: '🎯', name: '弱点断骨重劈', shortTag: '暴伤+18% · 伤口爆伤+45%', desc: '真蓄精准落点暴击翻倍：暴击伤害 +18%、集中伤口爆伤 +45%！', mods: { critDmgPct: 18, woundBurstPct: 45 } },
      t4: { icon: '🔥', name: '怒涛裂地剑威', shortTag: '攻+20% · 怒态攻+18% · 斩杀+20%', desc: '压倒性单发数字：攻击 +20%、怒态攻击 +18%、低血斩杀 +20%！', mods: { rawPct: 20, enrageAtkPct: 18, executePct: 20 } },
      t5: { icon: '☄', name: '真·一刀断岳核爆', shortTag: '真蓄+80% · 会+14% · 暴伤+18%', desc: '【终极觉醒】单发数字全游戏天花板：真蓄再 +80%、会心 +14%、暴伤 +18%！', mods: { finisherPct: 80, critBonus: 14, critDmgPct: 18 } },
    },
    {
      meta: { name: '激昂相杀流', tag: '铁山霸体·逆袭硬撼反劈', color: '#ef4444' },
      t1: { icon: '🛡', name: '铁山靠金刚身', shortTag: '减伤10% · 防+35 · 相杀+12%', desc: '强化铁山靠抗打能力：减伤 10%、防御 +35、相杀率 +12%。', mods: { dmgReductionPct: 10, flatDefBonus: 35, counterChanceBonus: 12 } },
      t2: { icon: '🔥', name: '激昂相杀反劈', shortTag: '相杀+16% · 反伤+60%', desc: '【激昂核心】相杀斩触发率 +16%、反击爆伤 +60%，完美引爆逆袭怨恨！', mods: { counterChanceBonus: 16, counterDmgPct: 60, signature: 'gs_offset_brawler' } },
      t3: { icon: '🩸', name: '嗜血狂战霸体', shortTag: '吸血+5% · 怒态攻+20%', desc: '以伤换伤越打血越多：常驻 5% 吸血、怪怒攻击 +20%、减伤再 +8%！', mods: { lifestealPct: 5, enrageAtkPct: 20, dmgReductionPct: 8 } },
      t4: { icon: '⚔', name: '重剑反震碾压', shortTag: '攻+22% · 防+45 · 破位+30%', desc: '移动装甲巨剑：攻击 +22%、防御 +45、部位破坏 +30%！', mods: { rawPct: 22, flatDefBonus: 45, partBreakPct: 30 } },
      t5: { icon: '👹', name: '真·不屈激昂狂战神', shortTag: '反伤+75% · 减伤14% · 吸血+5%', desc: '【终极觉醒】硬撼历战大招反手核爆：相杀反伤 +75%、减伤 14%、吸血再 +5%！', mods: { counterDmgPct: 75, dmgReductionPct: 14, lifestealPct: 5, rawPct: 16 } },
    },
    {
      meta: { name: '流斩属性流', tag: '高速三连·属性狂风大剑', color: '#38bdf8' },
      t1: { icon: '⚡', name: '轻盈流斩起手', shortTag: '攻速+14% · 属+18%', desc: '彻底解放笨重大剑手感：攻速 +14%、属性 +18%。', mods: { speedPct: 14, elemPct: 18 } },
      t2: { icon: '🌪', name: '流斩高速三连', shortTag: '属+24% · 伤口+35% · 速+8%', desc: '【流斩核心】行云流水的三段流斩连击：属性 +24%、伤口 +35%、攻速 +8%！', mods: { elemPct: 24, woundPct: 35, speedPct: 8, signature: 'gs_surge_slash' } },
      t3: { icon: '💠', name: '属性贯穿剑风', shortTag: '会心+14% · 伤口爆伤+40%', desc: '属性会心刀刀入肉：会心 +14%、集中伤口爆伤 +40%、破位 +25%！', mods: { critBonus: 14, woundBurstPct: 40, partBreakPct: 25 } },
      t4: { icon: '🌊', name: '旋风流斩连舞', shortTag: '属+30% · 攻+16% · 斩杀+20%', desc: '高速属性大剑持续压制：属性再 +30%、攻 +16%、斩杀 +20%！', mods: { elemPct: 30, rawPct: 16, executePct: 20 } },
      t5: { icon: '✨', name: '真·流斩属性飓风', shortTag: '攻速+12% · 属+35% · 暴伤+20%', desc: '【终极觉醒】大剑化作属性狂风：攻速再 +12%、属性 +35%、暴伤 +20%、会心 +12%！', mods: { speedPct: 12, elemPct: 35, critDmgPct: 20, critBonus: 12 } },
    }
  ),

  // ===== 4. 双剑 (Dual Blades) =====
  dual_blades: buildFromSpecs(
    'dual_blades',
    {
      icon: '⚔',
      name: '鬼人步伐根基',
      shortTag: '攻速+8% · 属+12% · 会+5%',
      desc: '双刃极速舞步：攻速 +8%、属性值 +12%、会心 +5%。',
      mods: { speedPct: 8, elemPct: 12, critBonus: 5 },
    },
    {
      meta: { name: '胧翔蓝鬼流', tag: '无伤弹反·14s蓝焰风暴', color: '#38bdf8' },
      t1: { icon: '💨', name: '鬼人身法窗口', shortTag: '回避+14% · 反伤+25% · 速+6%', desc: '扩大精准回避判定：蓝鬼回避率 +14%、反击 +25%、攻速 +6%。', mods: { counterChanceBonus: 14, counterDmgPct: 25, speedPct: 6 } },
      t2: { icon: '💠', name: '胧翔蓝鬼延伸', shortTag: '蓝鬼14s · 反伤+50% · 属+20%', desc: '【胧翔核心】精准回避触发 14s 蓝鬼人身法，属性 +20%、反斩 +50%！', mods: { counterDmgPct: 50, elemPct: 20, signature: 'db_blue_demon_ext' } },
      t3: { icon: '🛡', name: '幻影残像闪避', shortTag: '回避再+14% · 减伤12% · 防+26', desc: '高难怪群中游刃有余：回避率再 +14%、减伤 12%、防御 +26！', mods: { counterChanceBonus: 14, dmgReductionPct: 12, flatDefBonus: 26 } },
      t4: { icon: '⚡', name: '蓝焰暴击乱舞', shortTag: '会心+16% · 暴伤+16% · 必杀+35%', desc: '蓝鬼人下刀刀烈火暴击：会心 +16%、暴伤 +16%、乱舞 +35%！', mods: { critBonus: 16, critDmgPct: 16, finisherPct: 35 } },
      t5: { icon: '✨', name: '真·无影胧翔幻步', shortTag: '反伤+70% · 必杀+55% · 属+26%', desc: '【终极觉醒】无伤幻影收割机：反击 +70%、鬼人乱舞 +55%、属性 +26%！', mods: { counterDmgPct: 70, finisherPct: 55, elemPct: 26, rawPct: 12 } },
    },
    {
      meta: { name: '螺旋属性流', tag: '钻弱点·极致属性融化', color: '#fb7185' },
      t1: { icon: '🔥', name: '鬼人槽极速充能', shortTag: '充能+35% · 属+18%', desc: '瞬间满鬼人强化：充能 +35%、属性 +18%。', mods: { gaugeGainPct: 35, elemPct: 18 } },
      t2: { icon: '🌪', name: '螺旋斩弱点贯钻', shortTag: '属+28% · 伤口+35% · 破位+20%', desc: '【螺旋核心】专钻怪物属性弱点：属性 +28%、伤口 +35%、破位 +20%！', mods: { elemPct: 28, woundPct: 35, partBreakPct: 20, signature: 'db_spiral_shred' } },
      t3: { icon: '💥', name: '属性伤口引爆', shortTag: '伤口爆伤+50% · 会+10%', desc: '高频引爆属性伤口大爆发：集中伤口爆伤 +50%、会心 +10%！', mods: { woundBurstPct: 50, critBonus: 10 } },
      t4: { icon: '⚡', name: '十连属性狂潮', shortTag: '攻速+12% · 属+32% · 斩杀+20%', desc: '极速属性连击融化血条：攻速 +12%、属性 +32%、斩杀 +20%！', mods: { speedPct: 12, elemPct: 32, executePct: 20 } },
      t5: { icon: '☄', name: '真·螺旋属性绝灭舞', shortTag: '必杀+75% · 属+35% · 暴伤+18%', desc: '【终极觉醒】属性输出登峰造极：鬼人乱舞 +75%、属性再 +35%、暴伤 +18%！', mods: { finisherPct: 75, elemPct: 35, critDmgPct: 18 } },
    },
    {
      meta: { name: '空舞兽化流', tag: '鬼人兽化·物理吸血站撸', color: '#f59e0b' },
      t1: { icon: '👹', name: '鬼人化【兽】觉醒', shortTag: '物理攻+14% · 破位+20%', desc: '暴力物理双剑路线：基础攻击 +14%、部位破坏 +20%。', mods: { rawPct: 14, partBreakPct: 20 } },
      t2: { icon: '🩸', name: '血战空舞连斩', shortTag: '吸血+4% · 攻+14% · 速+8%', desc: '【兽化核心】贴脸疯狂吸血换血：常驻 4% 吸血、攻 +14%、攻速 +8%！', mods: { lifestealPct: 4, rawPct: 14, speedPct: 8, signature: 'db_feral_aerial' } },
      t3: { icon: '🛡', name: '狂兽铁肤减伤', shortTag: '减伤12% · 防+36 · 怒攻+18%', desc: '硬顶怪招持续狂砍：减伤 12%、防御 +36、怪怒攻击 +18%！', mods: { dmgReductionPct: 12, flatDefBonus: 36, enrageAtkPct: 18 } },
      t4: { icon: '💥', name: '兽爪撕裂重击', shortTag: '攻+20% · 会心+14% · 断尾+30%', desc: '物理暴击撕碎巨兽：攻击 +20%、会心 +14%、断尾破位 +30%！', mods: { rawPct: 20, critBonus: 14, partBreakPct: 30 } },
      t5: { icon: '👑', name: '真·不灭狂兽鬼人舞', shortTag: '吸血+6% · 攻+24% · 暴伤+20%', desc: '【终极觉醒】不死战神双刀：吸血再 +6%、攻击 +24%、暴伤 +20%、减伤 10%！', mods: { lifestealPct: 6, rawPct: 24, critDmgPct: 20, dmgReductionPct: 10 } },
    }
  ),

  // ===== 5. 单手剑 (Sword & Shield) =====
  sns: buildFromSpecs(
    'sns',
    { icon: '🛡', name: '全能片手根基', shortTag: '攻+8% · 减伤6% · 防+18', desc: '攻防一体基本功：攻击 +8%、减伤 6%、防御 +18。', mods: { rawPct: 8, dmgReductionPct: 6, flatDefBonus: 18 } },
    {
      meta: { name: '灭升龙KO流', tag: '盾反升龙·暴打气绝铁壁', color: '#fbbf24' },
      t1: { icon: '🔰', name: '圆盾精防入门', shortTag: '防反+14% · KO+25% · 防+24', desc: '强化圆盾精准防御：防反 +14%、气绝 +25%、防御 +24。', mods: { counterChanceBonus: 14, koPct: 25, flatDefBonus: 24 } },
      t2: { icon: '💫', name: '灭·升龙盾反', shortTag: '反伤+55% · KO+45%', desc: '【升龙核心】精准防反派生「灭·升龙盾反」，反伤 +55%、气绝 +45%！', mods: { counterDmgPct: 55, koPct: 45, signature: 'sns_shoryugeki_ko' } },
      t3: { icon: '🏰', name: '不动明王盾墙', shortTag: '减伤14% · 防+45 · 怒攻+16%', desc: '1猫高危调查最稳壁垒：减伤 14%、防御 +45、怒态攻 +16%！', mods: { dmgReductionPct: 14, flatDefBonus: 45, enrageAtkPct: 16 } },
      t4: { icon: '💥', name: '升龙砸头处决', shortTag: '攻+18% · 暴伤+18% · KO+35%', desc: '砸晕怪物瞬间爆发重创：攻 +18%、暴伤 +18%、KO 再 +35%！', mods: { rawPct: 18, critDmgPct: 18, koPct: 35 } },
      t5: { icon: '👑', name: '真·苍天灭升龙奥义', shortTag: '反伤+75% · 吸血5% · 减伤12%', desc: '【终极觉醒】攻守无双片手神：盾反再 +75%、吸血 5%、减伤 12%、攻 +18%！', mods: { counterDmgPct: 75, lifestealPct: 5, dmgReductionPct: 12, rawPct: 18 } },
    },
    {
      meta: { name: '风车旋风流', tag: '无敌风车·属性高频连舞', color: '#34d399' },
      t1: { icon: '⚡', name: '旋风刈极速化', shortTag: '攻速+12% · 属+16%', desc: '丝滑连斩节奏：攻速 +12%、属性 +16%。', mods: { speedPct: 12, elemPct: 16 } },
      t2: { icon: '🌪', name: '风车无敌剑舞', shortTag: '属+26% · 减伤10% · 必杀+35%', desc: '【风车核心】高速风车连斩免伤清场：属性 +26%、减伤 10%、必杀 +35%！', mods: { elemPct: 26, dmgReductionPct: 10, finisherPct: 35, signature: 'sns_windmill_guard' } },
      t3: { icon: '✨', name: '风刃伤口撕裂', shortTag: '伤口+35% · 伤口爆伤+45%', desc: '高频撕开并引爆怪物伤口：伤口 +35%、伤口爆伤 +45%！', mods: { woundPct: 35, woundBurstPct: 45 } },
      t4: { icon: '💎', name: '剑舞属性暴击', shortTag: '会心+16% · 属+28% · 斩杀+20%', desc: '高频属性会心收割：会心 +16%、属性再 +28%、斩杀 +20%！', mods: { critBonus: 16, elemPct: 28, executePct: 20 } },
      t5: { icon: '🐉', name: '真·无限旋风剑风暴', shortTag: '必杀+70% · 攻速+12% · 吸血5%', desc: '【终极觉醒】永不停歇的旋风连击：必杀 +70%、攻速再 +12%、吸血 5%、暴伤 +16%！', mods: { finisherPct: 70, speedPct: 12, lifestealPct: 5, critDmgPct: 16 } },
    },
    {
      meta: { name: '盾冲破甲流', tag: '重盾猛冲·致命连击处决', color: '#f97316' },
      t1: { icon: '🔰', name: '重盾冲撞架势', shortTag: '破位+25% · 攻+10%', desc: '用圆盾硬撞破坏坚甲：部位破坏 +25%、基础攻击 +10%。', mods: { partBreakPct: 25, rawPct: 10 } },
      t2: { icon: '💥', name: '盾击猛冲破甲', shortTag: '破位+40% · 伤口+35% · 防+25', desc: '【盾冲核心】重盾连续冲锋极速软化肉质并制造大伤口！', mods: { partBreakPct: 40, woundPct: 35, flatDefBonus: 25, signature: 'sns_shield_bash' } },
      t3: { icon: '⚔', name: '精准致命突刺', shortTag: '必杀+40% · 暴伤+16%', desc: '软化部位后致命连击核爆：必杀 +40%、暴击伤害 +16%！', mods: { finisherPct: 40, critDmgPct: 16 } },
      t4: { icon: '🔥', name: '破甲狂怒碾压', shortTag: '攻+20% · 怒态攻+18% · 会+12%', desc: '压倒性物理输出：攻击 +20%、怒态攻 +18%、会心 +12%！', mods: { rawPct: 20, enrageAtkPct: 18, critBonus: 12 } },
      t5: { icon: '☄', name: '真·致命连击绝杀', shortTag: '必杀+75% · 斩杀+28% · 攻+16%', desc: '【终极觉醒】完美处决一切破甲巨兽：必杀再 +75%、斩杀 +28%、攻 +16%！', mods: { finisherPct: 75, executePct: 28, rawPct: 16 } },
    }
  ),

  // ===== 6. 大锤 (Hammer) =====
  hammer: buildFromSpecs(
    'hammer',
    { icon: '🔨', name: '碎岩之力根基', shortTag: 'KO+22% · 攻+9% · 破位+15%', desc: '重锤直击要害：气绝值 +22%、基础攻击 +9%、破位 +15%。', mods: { koPct: 22, rawPct: 9, partBreakPct: 15 } },
    {
      meta: { name: '天地冲撞KO流', tag: '浑身蓄力·无限砸晕核爆', color: '#f59e0b' },
      t1: { icon: '⚡', name: '浑身蓄力加速', shortTag: '蓄力+30% · KO+25%', desc: '极速攒满浑身蓄力段数：蓄力 +30%、头部气绝 +25%。', mods: { gaugeGainPct: 30, koPct: 25 } },
      t2: { icon: '💫', name: '天地流星冲撞', shortTag: '必杀+50% · KO+45%', desc: '【天地核心】浑身敲打砸出流星冲击，必杀 +50%、气绝 +45%！', mods: { finisherPct: 50, koPct: 45, signature: 'hm_impact_crater' } },
      t3: { icon: '💥', name: '眩晕追击破颅', shortTag: '暴伤+20% · 伤口爆伤+45%', desc: '怪物倒地晕眩期毁灭输出：暴击伤害 +20%、伤口爆伤 +45%！', mods: { critDmgPct: 20, woundBurstPct: 45 } },
      t4: { icon: '🔥', name: '霸锤碎天威压', shortTag: '攻+20% · 会心+14% · 怒攻+18%', desc: '每一锤都震天动地：攻击 +20%、会心 +14%、怒态攻 +18%！', mods: { rawPct: 20, critBonus: 14, enrageAtkPct: 18 } },
      t5: { icon: '👑', name: '真·大地粉碎流星锤', shortTag: '必杀+75% · KO+50% · 斩杀+25%', desc: '【终极觉醒】一锤定音碎颅王者：必杀再 +75%、KO +50%、斩杀 +25%！', mods: { finisherPct: 75, koPct: 50, executePct: 25, rawPct: 14 } },
    },
    {
      meta: { name: '勇气连蓄流', tag: '三连快蓄·属性碎壳连打', color: '#ef4444' },
      t1: { icon: '🌀', name: '勇气快蓄节奏', shortTag: '攻速+12% · 属+18%', desc: '《曙光》勇气属性锤起步：攻速 +12%、属性 +18%。', mods: { speedPct: 12, elemPct: 18 } },
      t2: { icon: '🪨', name: '勇气三连碎甲', shortTag: '破位+45% · 属+26% · 伤口+30%', desc: '【勇气核心】三连快蓄极速轰碎硬化外壳，属性 +26%、破位 +45%！', mods: { partBreakPct: 45, elemPct: 26, woundPct: 30, signature: 'hm_courage_break' } },
      t3: { icon: '⚡', name: '旋风压迫连击', shortTag: '攻速+10% · 会心+12% · 破位+25%', desc: '无缝衔接旋风大锤：攻速再 +10%、会心 +12%、破位再 +25%！', mods: { speedPct: 10, critBonus: 12, partBreakPct: 25 } },
      t4: { icon: '🔥', name: '属性爆锤风暴', shortTag: '属+32% · 攻+16% · 暴伤+16%', desc: '高频属性重锤爆裂输出：属性再 +32%、攻 +16%、暴伤 +16%！', mods: { elemPct: 32, rawPct: 16, critDmgPct: 16 } },
      t5: { icon: '☄', name: '真·勇气狂岚破界锤', shortTag: '必杀+65% · 属+32% · 伤口爆+50%', desc: '【终极觉醒】把任何坚甲敲成粉末：必杀 +65%、属性 +32%、伤口爆伤 +50%！', mods: { finisherPct: 65, elemPct: 32, woundBurstPct: 50 } },
    },
    {
      meta: { name: '水上打反击流', tag: '精准弹反·狂怒霸体吸血', color: '#38bdf8' },
      t1: { icon: '🌊', name: '水上打架势', shortTag: '弹反+14% · 减伤10% · 防+28', desc: '看穿怪物攻势瞬间卸力：弹反率 +14%、减伤 10%、防御 +28。', mods: { counterChanceBonus: 14, dmgReductionPct: 10, flatDefBonus: 28 } },
      t2: { icon: '🛡', name: '水上打重锤反砸', shortTag: '弹反+14% · 反伤+60%', desc: '【水上打核心】精准弹开猛攻并反手砸出 +60% 重锤反击！', mods: { counterChanceBonus: 14, counterDmgPct: 60, signature: 'hm_water_strike' } },
      t3: { icon: '🩸', name: '狂战霸体回血', shortTag: '吸血+5% · 防+42 · 减伤10%', desc: '以战养战站桩硬锤：常驻 5% 吸血、防御 +42、再减伤 10%！', mods: { lifestealPct: 5, flatDefBonus: 42, dmgReductionPct: 10 } },
      t4: { icon: '💥', name: '狂怒铁壁重击', shortTag: '攻+22% · 怒态攻+20% · 会+10%', desc: '越挨打越狂暴：攻 +22%、怪怒攻 +20%、会心 +10%！', mods: { rawPct: 22, enrageAtkPct: 20, critBonus: 10 } },
      t5: { icon: '👹', name: '真·怒涛水上霸王锤', shortTag: '反伤+75% · 吸血+6% · 攻+20%', desc: '【终极觉醒】不死反击大锤宗师：反击 +75%、吸血再 +6%、攻击 +20%！', mods: { counterDmgPct: 75, lifestealPct: 6, rawPct: 20, dmgReductionPct: 10 } },
    }
  ),

  // ===== 7. 狩猎笛 (Hunting Horn) =====
  hunting_horn: buildFromSpecs(
    'hunting_horn',
    { icon: '🎵', name: '笛音精通根基', shortTag: '奏音+25% · 攻+8% · KO+15%', desc: '更快奏响四音战歌：音符积蓄 +25%、攻 +8%、KO +15%。', mods: { gaugeGainPct: 25, rawPct: 8, koPct: 15 } },
    {
      meta: { name: '震打响玉流', tag: '无视肉质·全屏音波爆破', color: '#f2c97d' },
      t1: { icon: '💥', name: '响玉共鸣放大', shortTag: '音波+25% · 必杀+25%', desc: '放大演奏音波冲击：音波伤害 +25%、演奏必杀 +25%。', mods: { shellPct: 25, finisherPct: 25 } },
      t2: { icon: '⚡', name: '震打音爆响玉', shortTag: '音波+45% · KO+35% · 破位+25%', desc: '【震打核心】演奏爆发附带毁灭无视肉质音波 +45% 与强力震荡气绝！', mods: { shellPct: 45, koPct: 35, partBreakPct: 25, signature: 'hh_earthshaker' } },
      t3: { icon: '🔥', name: '超频音浪裂甲', shortTag: '伤口爆伤+45% · 攻+14%', desc: '音浪直接震碎伤口：伤口爆伤 +45%、基础攻击 +14%！', mods: { woundBurstPct: 45, rawPct: 14 } },
      t4: { icon: '👑', name: '重低音毁灭强音', shortTag: '必杀+45% · 怒态攻+20% · 音波+30%', desc: '暴力输出笛中坚：必杀 +45%、怒态攻 +20%、音波再 +30%！', mods: { finisherPct: 45, enrageAtkPct: 20, shellPct: 30 } },
      t5: { icon: '🌟', name: '真·交响毁灭终章', shortTag: '必杀+75% · 音波+55% · 攻+20%', desc: '【终极觉醒】一曲震裂天地：必杀 +75%、无视肉质音波 +55%、攻击 +20%！', mods: { finisherPct: 75, shellPct: 55, rawPct: 20 } },
    },
    {
      meta: { name: '战歌治愈流', tag: '生命旋律·不死铁壁光环', color: '#34d399' },
      t1: { icon: '💚', name: '回复旋律入门', shortTag: '吸血+4% · 防+28 · 减伤8%', desc: '挥笛伴随持续生命波动：4% 吸血、防御 +28、减伤 8%。', mods: { lifestealPct: 4, flatDefBonus: 28, dmgReductionPct: 8 } },
      t2: { icon: '🛡', name: '精灵加护圣歌', shortTag: '减伤14% · 吸血+4% · 防+35', desc: '【治愈核心】全自动常驻高额护盾旋律，稳过历战与 1 猫调查！', mods: { dmgReductionPct: 14, lifestealPct: 4, flatDefBonus: 35, signature: 'hh_melody_sustain' } },
      t3: { icon: '🎶', name: '振奋战意光环', shortTag: '攻+14% · 攻速+10% · 会+8%', desc: '高唱战歌全面增益输出节奏：攻 +14%、攻速 +10%、会心 +8%！', mods: { rawPct: 14, speedPct: 10, critBonus: 8 } },
      t4: { icon: '✨', name: '不灭生命共鸣', shortTag: '吸血+5% · 防+48 · 怒攻+18%', desc: '越是危局越坚不可摧：吸血再 +5%、防御 +48、怒攻 +18%！', mods: { lifestealPct: 5, flatDefBonus: 48, enrageAtkPct: 18 } },
      t5: { icon: '👑', name: '真·苍蓝星永恒圣歌', shortTag: '减伤14% · 攻+22% · 吸血+6%', desc: '【终极觉醒】不死神笛降临：再减伤 14%、攻 +22%、吸血 +6%、会心 +12%！', mods: { dmgReductionPct: 14, rawPct: 22, lifestealPct: 6, critBonus: 12 } },
    },
    {
      meta: { name: '三音滑弦流', tag: '极速演奏·高频属性暴击', color: '#c084fc' },
      t1: { icon: '⚡', name: '滑弦轻快节拍', shortTag: '攻速+12% · 属+16%', desc: '提速挥笛连奏：攻速 +12%、属性 +16%。', mods: { speedPct: 12, elemPct: 16 } },
      t2: { icon: '🎵', name: '三音滑弦连奏', shortTag: '奏音+35% · 属+26% · 会+10%', desc: '【滑弦核心】极速轮转三音演奏，属性 +26%、会心 +10%！', mods: { gaugeGainPct: 35, elemPct: 26, critBonus: 10, signature: 'hh_slide_beat' } },
      t3: { icon: '🌪', name: '音符狂想撕裂', shortTag: '伤口+35% · 暴伤+18%', desc: '高频重音连打暴击：伤口 +35%、暴击伤害 +18%、攻速 +8%！', mods: { woundPct: 35, critDmgPct: 18, speedPct: 8 } },
      t4: { icon: '💎', name: '共鸣属性风暴', shortTag: '属+32% · 会心+14% · 斩杀+20%', desc: '属性演奏风暴席卷战场：属性 +32%、会心 +14%、斩杀 +20%！', mods: { elemPct: 32, critBonus: 14, executePct: 20 } },
      t5: { icon: '☄', name: '真·狂想曲极速奏鸣', shortTag: '攻速+12% · 必杀+65% · 暴伤+20%', desc: '【终极觉醒】极速属性暴击演奏大师：攻速再 +12%、必杀 +65%、暴伤 +20%！', mods: { speedPct: 12, finisherPct: 65, critDmgPct: 20, elemPct: 24 } },
    }
  ),

  // ===== 8. 长枪 (Lance) =====
  lance: buildFromSpecs(
    'lance',
    { icon: '🛡', name: '骑士盾枪根基', shortTag: '减伤8% · 防+24 · 攻+7%', desc: '稳如泰山的骑士枪术：减伤 8%、防御 +24、攻击 +7%。', mods: { dmgReductionPct: 8, flatDefBonus: 24, rawPct: 7 } },
    {
      meta: { name: '锚泊精防流', tag: '越防越猛·反刺必暴', color: '#38bdf8' },
      t1: { icon: '🔰', name: '精准格挡修习', shortTag: '精防+16% · 反伤+25% · 防+26', desc: '强化举盾瞬间格挡：精防 +16%、反击 +25%、防御 +26。', mods: { counterChanceBonus: 16, counterDmgPct: 25, flatDefBonus: 26 } },
      t2: { icon: '⚡', name: '锚泊蓄能反刺', shortTag: '精防+14% · 反伤+60% · 减伤10%', desc: '【锚泊核心】吸收怪物重击转化为恐怖反刺伤害（+60%）！', mods: { counterChanceBonus: 14, counterDmgPct: 60, dmgReductionPct: 10, signature: 'ln_anchor_rage' } },
      t3: { icon: '💎', name: '绝壁必暴反击', shortTag: '会心+16% · 暴伤+18%', desc: '每次盾反直刺要害必爆巨伤：会心 +16%、暴伤 +18%！', mods: { critBonus: 16, critDmgPct: 18 } },
      t4: { icon: '🔥', name: '骑士怒反枪威', shortTag: '攻+20% · 怒态攻+20% · 防+40', desc: '怪物越疯狂反刺越毁灭：攻 +20%、怒攻 +20%、防御 +40！', mods: { rawPct: 20, enrageAtkPct: 20, flatDefBonus: 40 } },
      t5: { icon: '🏰', name: '真·圣枪绝对防御', shortTag: '反伤+75% · 减伤14% · 攻+20%', desc: '【终极觉醒】攻守合一最强圣枪：反刺 +75%、减伤 14%、攻 +20%、吸血 4%！', mods: { counterDmgPct: 75, dmgReductionPct: 14, rawPct: 20, lifestealPct: 4 } },
    },
    {
      meta: { name: '流转突进流', tag: '极速三连·音爆穿刺', color: '#f59e0b' },
      t1: { icon: '💨', name: '三连急刺提速', shortTag: '攻速+12% · 伤口+20%', desc: '取消后摇疯狂戳弱点：攻速 +12%、伤口 +20%。', mods: { speedPct: 12, woundPct: 20 } },
      t2: { icon: '🔥', name: '流转音爆穿刺', shortTag: '必杀+48% · 属+22% · 破位+25%', desc: '【流转核心】高速突进音爆穿刺：必杀 +48%、属性 +22%、破位 +25%！', mods: { finisherPct: 48, elemPct: 22, partBreakPct: 25, signature: 'ln_spiral_thrust' } },
      t3: { icon: '🎯', name: '弱点连续穿心', shortTag: '伤口爆伤+45% · 会+12%', desc: '锁死弱点狂戳引爆伤口：伤口爆伤 +45%、会心 +12%、攻速 +8%！', mods: { woundBurstPct: 45, critBonus: 12, speedPct: 8 } },
      t4: { icon: '⚡', name: '龙枪贯破风暴', shortTag: '攻+18% · 属+28% · 斩杀+22%', desc: '持续高额贴脸 DPS：攻 +18%、属性 +28%、斩杀 +22%！', mods: { rawPct: 18, elemPct: 28, executePct: 22 } },
      t5: { icon: '⚔', name: '真·贯空龙枪极意', shortTag: '必杀+75% · 暴伤+20% · 攻+18%', desc: '【终极觉醒】一枪贯天穿地：终结突刺 +75%、暴伤 +20%、攻击 +18%！', mods: { finisherPct: 75, critDmgPct: 20, rawPct: 18 } },
    },
    {
      meta: { name: '盾冲KO流', tag: '重盾砸晕·不破铁壁吸血', color: '#34d399' },
      t1: { icon: '🛡', name: '重盾装甲强化', shortTag: '防+38 · 减伤10% · KO+25%', desc: '强化重盾冲锋护甲：防御 +38、减伤 10%、气绝 +25%。', mods: { flatDefBonus: 38, dmgReductionPct: 10, koPct: 25 } },
      t2: { icon: '💫', name: '盾牌冲锋气绝', shortTag: 'KO+50% · 破位+40% · 减伤10%', desc: '【盾冲核心】无伤盾冲砸晕怪物并撞碎硬壳：KO +50%、破位 +40%！', mods: { koPct: 50, partBreakPct: 40, dmgReductionPct: 10, signature: 'ln_shield_tackle' } },
      t3: { icon: '🩸', name: '铁壁战意回复', shortTag: '吸血+5% · 防+45', desc: '硬顶历战连招稳稳回血：常驻 5% 吸血、防御 +45！', mods: { lifestealPct: 5, flatDefBonus: 45 } },
      t4: { icon: '💥', name: '破城重盾压制', shortTag: '攻+20% · 破位+35% · KO+35%', desc: '碾压一切高防猛兽：攻 +20%、破位 +35%、KO 再 +35%！', mods: { rawPct: 20, partBreakPct: 35, koPct: 35 } },
      t5: { icon: '👑', name: '真·不破要塞圣盾枪', shortTag: '减伤16% · 吸血+6% · 攻+22%', desc: '【终极觉醒】1猫高危调查零死亡神话：再减伤 16%、吸血 +6%、攻击 +22%！', mods: { dmgReductionPct: 16, lifestealPct: 6, rawPct: 22 } },
    }
  ),

  // ===== 9. 铳枪 (Gunlance) =====
  gunlance: buildFromSpecs(
    'gunlance',
    { icon: '💣', name: '火药增压根基', shortTag: '炮击+20% · 减伤6% · 防+20', desc: '改良炮膛装药：无视肉质炮击 +20%、减伤 6%、防御 +20。', mods: { shellPct: 20, dmgReductionPct: 6, flatDefBonus: 20 } },
    {
      meta: { name: '全弹龙击流', tag: '无视肉质·双发苍炎核爆', color: '#f97316' },
      t1: { icon: '🔥', name: '全弹扩容炮膛', shortTag: '炮击+25% · 充能+25%', desc: '扩大装弹量与炮击威力：炮击 +25%、龙击充能 +25%。', mods: { shellPct: 25, gaugeGainPct: 25 } },
      t2: { icon: '☄', name: '爆杭超载龙击炮', shortTag: '龙击炮+55% · 炮击+35%', desc: '【龙击核心】无视肉质全弹与龙击炮轰炸倍率狂飙！', mods: { finisherPct: 55, shellPct: 35, signature: 'gl_wyvern_overload' } },
      t3: { icon: '🛡', name: '炮盾防爆装甲', shortTag: '减伤14% · 防+42 · 破位+25%', desc: '举盾硬抗贴脸轰炮：减伤 14%、防御 +42、破位 +25%！', mods: { dmgReductionPct: 14, flatDefBonus: 42, partBreakPct: 25 } },
      t4: { icon: '💥', name: '炼狱爆破炮火', shortTag: '炮击+40% · 攻+16% · 怒攻+18%', desc: '无视肉质火炮压制：炮击再 +40%、攻 +16%、怒攻 +18%！', mods: { shellPct: 40, rawPct: 16, enrageAtkPct: 18 } },
      t5: { icon: '🌋', name: '真·双发苍炎龙击炮', shortTag: '必杀+80% · 炮击+50% · 斩杀+25%', desc: '【终极觉醒】终局无视肉质爆破王者：龙击炮再 +80%、炮击 +50%、斩杀 +25%！', mods: { finisherPct: 80, shellPct: 50, executePct: 25 } },
    },
    {
      meta: { name: '爆风喷射流', tag: '火箭突进·高频炮击狂潮', color: '#fbbf24' },
      t1: { icon: '🚀', name: '喷射装填提速', shortTag: '攻速+14% · 充能+25%', desc: '喷射冲刺极速装填：攻速 +14%、充能 +25%。', mods: { speedPct: 14, gaugeGainPct: 25 } },
      t2: { icon: '🔥', name: '爆风连发炮击', shortTag: '炮击+30% · 破位+40% · 速+8%', desc: '【喷射核心】火箭突脸高频炮击撕碎硬壳：炮击 +30%、破位 +40%！', mods: { shellPct: 30, partBreakPct: 40, speedPct: 8, signature: 'gl_blast_dash' } },
      t3: { icon: '⚡', name: '热能伤口爆裂', shortTag: '伤口+35% · 伤口爆伤+45%', desc: '高温炮口高频撕裂并引爆伤口：伤口 +35%、伤口爆伤 +45%！', mods: { woundPct: 35, woundBurstPct: 45 } },
      t4: { icon: '💥', name: '连装全弹风暴', shortTag: '攻+18% · 会心+14% · 炮击+30%', desc: '敲打全弹无缝衔接：攻 +18%、会心 +14%、炮击再 +30%！', mods: { rawPct: 18, critBonus: 14, shellPct: 30 } },
      t5: { icon: '☄', name: '真·无限喷射炮火风暴', shortTag: '攻速+14% · 必杀+65% · 暴伤+18%', desc: '【终极觉醒】空中喷射轰炸机：攻速再 +14%、必杀 +65%、暴伤 +18%！', mods: { speedPct: 14, finisherPct: 65, critDmgPct: 18 } },
    },
    {
      meta: { name: '防锋龙杭流', tag: '精防反斩·龙杭插爆吸血', color: '#38bdf8' },
      t1: { icon: '🛡', name: '防御锋刃架势', shortTag: '精防+16% · 防+32 · 减伤8%', desc: '强化盾枪防反锋刃：精防 +16%、防御 +32、减伤 8%。', mods: { counterChanceBonus: 16, flatDefBonus: 32, dmgReductionPct: 8 } },
      t2: { icon: '🗡', name: '防御锋刃龙杭', shortTag: '减伤12% · 破位+40% · 反伤+50%', desc: '【防锋核心】精准格挡免伤并反手猛插龙杭炮：破位 +40%、反伤 +50%！', mods: { dmgReductionPct: 12, partBreakPct: 40, counterDmgPct: 50, signature: 'gl_guard_edge' } },
      t3: { icon: '🩸', name: '炽热战意回复', shortTag: '吸血+5% · 防+44', desc: '贴脸龙杭吸血续航：常驻 5% 吸血、防御 +44！', mods: { lifestealPct: 5, flatDefBonus: 44 } },
      t4: { icon: '⚔', name: '霸主斩击枪术', shortTag: '攻+22% · 会心+16% · 暴伤+16%', desc: '把物理斩击拉到极致：攻击 +22%、会心 +16%、暴伤 +16%！', mods: { rawPct: 22, critBonus: 16, critDmgPct: 16 } },
      t5: { icon: '👑', name: '真·龙杭绝壁霸主', shortTag: '攻+22% · 减伤14% · 吸血+5%', desc: '【终极觉醒】斩炮双修不倒铁壁：攻再 +22%、减伤 14%、吸血 +5%、炮击 +30%！', mods: { rawPct: 22, dmgReductionPct: 14, lifestealPct: 5, shellPct: 30 } },
    }
  ),

  // ===== 10. 斩斧 (Switch Axe) =====
  switch_axe: buildFromSpecs(
    'switch_axe',
    { icon: '⚡', name: '瓶能量增幅根基', shortTag: '充能+25% · 攻+8% · 属+10%', desc: '加速觉醒高出力剑：充能 +25%、攻 +8%、属性 +10%。', mods: { gaugeGainPct: 25, rawPct: 8, elemPct: 10 } },
    {
      meta: { name: '充填反击流', tag: '瞬满高出力·霸气反斩', color: '#c084fc' },
      t1: { icon: '🛡', name: '反击架势预备', shortTag: '反击+14% · 充能+25% · 减伤8%', desc: '随时待命属性充填反击：反击率 +14%、充能 +25%、减伤 8%。', mods: { counterChanceBonus: 14, gaugeGainPct: 25, dmgReductionPct: 8 } },
      t2: { icon: '⚡', name: '属性充填反击', shortTag: '反击+14% · 反伤+60% · 属+20%', desc: '【充填核心】《曙光》最强斩斧神技！硬顶反斩 +60% 并瞬间拉满高出力！', mods: { counterChanceBonus: 14, counterDmgPct: 60, elemPct: 20, signature: 'sa_element_counter' } },
      t3: { icon: '🔥', name: '高出力怒斩威压', shortTag: '怒态攻+20% · 防+34 · 会+10%', desc: '高出力下越战越勇：怒态攻击 +20%、防御 +34、会心 +10%！', mods: { enrageAtkPct: 20, flatDefBonus: 34, critBonus: 10 } },
      t4: { icon: '💥', name: '剑魂过载斩击', shortTag: '攻+20% · 暴伤+18% · 减伤10%', desc: '常驻高出力压制输出：攻 +20%、暴伤 +18%、减伤 10%！', mods: { rawPct: 20, critDmgPct: 18, dmgReductionPct: 10 } },
      t5: { icon: '👑', name: '真·充填逆转剑极意', shortTag: '反伤+75% · 攻+22% · 吸血5%', desc: '【终极觉醒】一剑逆转乾坤：反击再 +75%、攻 +22%、吸血 5%、必杀 +45%！', mods: { counterDmgPct: 75, rawPct: 22, lifestealPct: 5, finisherPct: 45 } },
    },
    {
      meta: { name: '飞翔零解流', tag: '零距离全释·属性核弹', color: '#f97316' },
      t1: { icon: '🔥', name: '高出力速觉', shortTag: '充能+35% · 属+18%', desc: '极速进入剑高出力态：充能 +35%、属性 +18%。', mods: { gaugeGainPct: 35, elemPct: 18 } },
      t2: { icon: '💥', name: '飞翔龙剑全释', shortTag: '全释+55% · 属+26%', desc: '【零解核心】全释属性解放接飞翔龙剑爆破：必杀 +55%、属性 +26%！', mods: { finisherPct: 55, elemPct: 26, signature: 'sa_soaring_zsd' } },
      t3: { icon: '🩸', name: '贴脸零解吸星', shortTag: '吸血+5% · 伤口爆伤+45%', desc: '插在怪身上零解吸血硬扛：吸血 5%、集中伤口爆伤 +45%！', mods: { lifestealPct: 5, woundBurstPct: 45 } },
      t4: { icon: '🌩', name: '压缩属性爆瓶', shortTag: '属+32% · 暴伤+18% · 斩杀+22%', desc: '属性瓶爆倾泻核爆：属性再 +32%、暴伤 +18%、斩杀 +22%！', mods: { elemPct: 32, critDmgPct: 18, executePct: 22 } },
      t5: { icon: '☄', name: '真·终末压缩解放', shortTag: '必杀+80% · 属+32% · 吸血+5%', desc: '【终极觉醒】毁天灭地的零解核弹：必杀再 +80%、属性 +32%、吸血 +5%！', mods: { finisherPct: 80, elemPct: 32, lifestealPct: 5 } },
    },
    {
      meta: { name: '高速变形流', tag: '斧剑无缝连斩·极速破甲', color: '#f59e0b' },
      t1: { icon: '🪓', name: '高速变形入门', shortTag: '攻速+12% · 破位+22%', desc: '加快斧剑变形斩速度：攻速 +12%、部位破坏 +22%。', mods: { speedPct: 12, partBreakPct: 22 } },
      t2: { icon: '⚔', name: '斧剑变形连舞', shortTag: '攻速+10% · 破位+35% · 伤口+30%', desc: '【变形核心】斧强化变形斩无限连段极速破甲撕伤口！', mods: { speedPct: 10, partBreakPct: 35, woundPct: 30, signature: 'sa_rapid_morph' } },
      t3: { icon: '💎', name: '变形弱点会心', shortTag: '会心+16% · 攻+14%', desc: '每一刀变形斩都精准暴击：会心 +16%、攻击 +14%！', mods: { critBonus: 16, rawPct: 14 } },
      t4: { icon: '🔥', name: '斧剑狂岚碾压', shortTag: '攻+20% · 破位+35% · 怒攻+18%', desc: '物理变形斩暴力碾压：攻击 +20%、破位 +35%、怒态攻 +18%！', mods: { rawPct: 20, partBreakPct: 35, enrageAtkPct: 18 } },
      t5: { icon: '🌪', name: '真·永动变形斩风暴', shortTag: '攻速+12% · 暴伤+22% · 攻+22%', desc: '【终极觉醒】行云流水刀刀核爆：攻速再 +12%、暴伤 +22%、攻击 +22%！', mods: { speedPct: 12, critDmgPct: 22, rawPct: 22 } },
    }
  ),

  // ===== 11. 盾斧 (Charge Blade) =====
  charge_blade: buildFromSpecs(
    'charge_blade',
    { icon: '🛡', name: '充能瓶精通根基', shortTag: '蓄瓶+25% · 减伤6% · 防+20', desc: '高速蓄满能量瓶：蓄瓶 +25%、减伤 6%、防御 +20。', mods: { gaugeGainPct: 25, dmgReductionPct: 6, flatDefBonus: 20 } },
    {
      meta: { name: '防反超解流', tag: 'GP满瓶·五柱超解核爆', color: '#f59e0b' },
      t1: { icon: '⚡', name: '红盾过载充能', shortTag: '瓶爆+25% · 蓄瓶+30%', desc: '红盾强化瓶爆输出：无视肉质瓶爆 +25%、蓄瓶 +30%。', mods: { shellPct: 25, gaugeGainPct: 30 } },
      t2: { icon: '💥', name: '反击全填充超解', shortTag: '精防+18% · 超解+55% · 瓶+30%', desc: '【超解核心】GP 格挡瞬间全瓶填充，超解五柱光爆 +55%！', mods: { counterChanceBonus: 18, finisherPct: 55, shellPct: 30, signature: 'cb_cpp_saed' } },
      t3: { icon: '🏰', name: '红盾铁壁装甲', shortTag: '减伤14% · 防+45 · 反伤+40%', desc: '稳接历战大招反手超解：减伤 14%、防御 +45、反伤 +40%！', mods: { dmgReductionPct: 14, flatDefBonus: 45, counterDmgPct: 40 } },
      t4: { icon: '🔥', name: '五柱炼狱瓶爆', shortTag: '瓶爆+40% · 攻+18% · 怒攻+18%', desc: '毁天灭地的无视肉质瓶爆：瓶爆再 +40%、攻 +18%、怒攻 +18%！', mods: { shellPct: 40, rawPct: 18, enrageAtkPct: 18 } },
      t5: { icon: '👑', name: '真·红盾过载终极超解', shortTag: '超解+80% · 瓶爆+50% · 吸血4%', desc: '【终极觉醒】一发超解清空半管血：超解再 +80%、瓶爆 +50%、吸血 4%！', mods: { finisherPct: 80, shellPct: 50, lifestealPct: 4 } },
    },
    {
      meta: { name: '电锯红斧流', tag: '高速电锯·多段暴击撕裂', color: '#fb7185' },
      t1: { icon: '🪚', name: '电锯斧启动', shortTag: '攻速+10% · 伤口+25% · 会+6%', desc: '开启旋转斧刃多段切割：攻速 +10%、伤口 +25%、会心 +6%。', mods: { speedPct: 10, woundPct: 25, critBonus: 6 } },
      t2: { icon: '🩸', name: '无限电锯红斧', shortTag: '会心+14% · 破位+40% · 暴伤+14%', desc: '【电锯核心】多段电锯狂暴会心持续撕碎甲壳与伤口！', mods: { critBonus: 14, partBreakPct: 40, critDmgPct: 14, signature: 'cb_savage_axe' } },
      t3: { icon: '💥', name: '锯齿伤口爆破', shortTag: '伤口爆伤+50% · 吸血+4%', desc: '电锯引爆伤口并汲取体力：伤口爆伤 +50%、吸血 4%！', mods: { woundBurstPct: 50, lifestealPct: 4 } },
      t4: { icon: '🔥', name: '红斧狂岚碾压', shortTag: '攻+22% · 攻速+10% · 斩杀+22%', desc: '电锯转速拉满疯狂处决：攻 +22%、攻速 +10%、斩杀 +22%！', mods: { rawPct: 22, speedPct: 10, executePct: 22 } },
      t5: { icon: '☄', name: '真·苍穹电锯处决斧', shortTag: '暴伤+24% · 攻+24% · 吸血+5%', desc: '【终极觉醒】把巨龙骨甲锯成粉尘：暴伤 +24%、攻 +24%、吸血再 +5%！', mods: { critDmgPct: 24, rawPct: 24, lifestealPct: 5 } },
    },
    {
      meta: { name: '空解斧跳流', tag: '空中瓶爆·属性极限狂轰', color: '#38bdf8' },
      t1: { icon: '⚡', name: '属性瓶共鸣', shortTag: '属+20% · 蓄瓶+25%', desc: '专注强属性瓶爆发：属性 +20%、蓄瓶 +25%。', mods: { elemPct: 20, gaugeGainPct: 25 } },
      t2: { icon: '🚀', name: '空中属性斧跳', shortTag: '属+30% · 瓶爆+35% · 必杀+35%', desc: '【空解核心】腾空高频下砸属性超解：属性 +30%、瓶伤 +35%、必杀 +35%！', mods: { elemPct: 30, shellPct: 35, finisherPct: 35, signature: 'cb_air_hopper' } },
      t3: { icon: '🌪', name: '空舞减伤灵动', shortTag: '减伤12% · 防+30 · 会+10%', desc: '滞空躲避地面攻击并精准砸头：减伤 12%、防御 +30、会心 +10%！', mods: { dmgReductionPct: 12, flatDefBonus: 30, critBonus: 10 } },
      t4: { icon: '🌩', name: '属性超频雷暴', shortTag: '属+35% · 必杀+40% · 伤口爆+35%', desc: '把属性伤害堆至天文数字：属性再 +35%、必杀 +40%、伤口爆 +35%！', mods: { elemPct: 35, finisherPct: 40, woundBurstPct: 35 } },
      t5: { icon: '✨', name: '真·苍穹属性天降', shortTag: '属+40% · 必杀+65% · 瓶爆+45%', desc: '【终极觉醒】全属性克制天降核爆：属性 +40%、必杀 +65%、瓶爆 +45%！', mods: { elemPct: 40, finisherPct: 65, shellPct: 45 } },
    }
  ),

  // ===== 12. 轻弩 (Light Bowgun) =====
  light_bowgun: buildFromSpecs(
    'light_bowgun',
    { icon: '🔫', name: '轻弩调校根基', shortTag: '射速+8% · 属+12% · 会+5%', desc: '轻量化精密调校：射速 +8%、属性弹 +12%、会心 +5%。', mods: { speedPct: 8, elemPct: 12, critBonus: 5 } },
    {
      meta: { name: '速射属性流', tag: '三联速射·属性暴雨', color: '#38bdf8' },
      t1: { icon: '⚡', name: '速射能源增压', shortTag: '充能+35% · 属+18%', desc: '高频切入速射连发：充能 +35%、属性弹 +18%。', mods: { gaugeGainPct: 35, elemPct: 18 } },
      t2: { icon: '🔥', name: '三联贯通速射', shortTag: '属+28% · 速射必杀+48%', desc: '【速射核心】三联属性贯通弹如暴雨倾泻：属性 +28%、速射 +48%！', mods: { elemPct: 28, finisherPct: 48, signature: 'lbg_rapid_elem' } },
      t3: { icon: '🎯', name: '弹幕弱点会心', shortTag: '会心+16% · 伤口爆伤+40%', desc: '密集弹雨锁死弱点：会心 +16%、伤口爆伤 +40%！', mods: { critBonus: 16, woundBurstPct: 40 } },
      t4: { icon: '🌩', name: '属性暴雨超频', shortTag: '射速+12% · 属+32% · 斩杀+20%', desc: '高速属性倾泻压制：射速 +12%、属性 +32%、斩杀 +20%！', mods: { speedPct: 12, elemPct: 32, executePct: 20 } },
      t5: { icon: '☄', name: '真·无限弹雨属性风暴', shortTag: '必杀+70% · 属+36% · 暴伤+18%', desc: '【终极觉醒】永不停火的速射神弩：必杀 +70%、属性 +36%、暴伤 +18%！', mods: { finisherPct: 70, elemPct: 36, critDmgPct: 18 } },
    },
    {
      meta: { name: '滑步风筝流', tag: '扇旋闪避·零伤走射大师', color: '#34d399' },
      t1: { icon: '💨', name: '滑步装填修习', shortTag: '滑步+16% · 射速+8% · 防+22', desc: '轻盈走位边躲边射：滑步率 +16%、射速 +8%、防御 +22。', mods: { counterChanceBonus: 16, speedPct: 8, flatDefBonus: 22 } },
      t2: { icon: '🎯', name: '扇旋滑步风筝', shortTag: '滑步+16% · 减伤12% · 伤口+35%', desc: '【风筝核心】扇旋滑步自动上弹零硬直走射，远程减伤 +12%！', mods: { counterChanceBonus: 16, dmgReductionPct: 12, woundPct: 35, signature: 'lbg_fanning_dodge' } },
      t3: { icon: '🛡', name: '幻影走射护身', shortTag: '防+36 · 减伤10% · 会+12%', desc: '高危调查零猫车走射大师：防御 +36、减伤 10%、会心 +12%！', mods: { flatDefBonus: 36, dmgReductionPct: 10, critBonus: 12 } },
      t4: { icon: '⚡', name: '游击狙击重弹', shortTag: '攻+22% · 暴伤+18% · 怒攻+18%', desc: '移动中精准点爆要害：攻 +22%、暴伤 +18%、怒态攻 +18%！', mods: { rawPct: 22, critDmgPct: 18, enrageAtkPct: 18 } },
      t5: { icon: '👑', name: '真·幽灵狙击轻弩神', shortTag: '攻+24% · 滑步+16% · 吸血5%', desc: '【终极觉醒】摸不到的远程幽灵：攻 +24%、滑步再 +16%、吸血 5%、射速 +10%！', mods: { rawPct: 24, counterChanceBonus: 16, lifestealPct: 5, speedPct: 10 } },
    },
    {
      meta: { name: '起爆龙弹流', tag: '反击爆破·无视肉质轰炸', color: '#f97316' },
      t1: { icon: '💣', name: '爆破弹药扩容', shortTag: '爆破+25% · 破位+25%', desc: '强化起爆龙弹装药：爆破真伤 +25%、破位 +25%。', mods: { shellPct: 25, partBreakPct: 25 } },
      t2: { icon: '🔥', name: '起爆龙弹连爆', shortTag: '爆破+45% · 破位+35% · KO+30%', desc: '【起爆核心】弹幕高频引爆起爆龙弹，无视肉质狂炸并破甲砸晕！', mods: { shellPct: 45, partBreakPct: 35, koPct: 30, signature: 'lbg_wyvern_blast' } },
      t3: { icon: '💥', name: '彻甲震荡弹幕', shortTag: 'KO+40% · 伤口爆伤+45%', desc: '彻甲榴弹与起爆共振：气绝 +40%、伤口爆伤 +45%！', mods: { koPct: 40, woundBurstPct: 45 } },
      t4: { icon: '🌋', name: '爆风轰炸压制', shortTag: '攻+18% · 爆破+40% · 必杀+40%', desc: '专治高肉质高抗怪物：攻 +18%、爆破再 +40%、必杀 +40%！', mods: { rawPct: 18, shellPct: 40, finisherPct: 40 } },
      t5: { icon: '☄', name: '真·反击龙弹大轰炸', shortTag: '必杀+75% · 爆破+55% · 斩杀+25%', desc: '【终极觉醒】全场化为爆破火海：必杀再 +75%、爆破 +55%、斩杀 +25%！', mods: { finisherPct: 75, shellPct: 55, executePct: 25 } },
    }
  ),

  // ===== 13. 重弩 (Heavy Bowgun) =====
  heavy_bowgun: buildFromSpecs(
    'heavy_bowgun',
    { icon: '🔥', name: '重型炮管根基', shortTag: '攻+9% · 龙热+25% · 防+18', desc: '加厚重弩枪管：攻 +9%、龙热积蓄 +25%、防御 +18。', mods: { rawPct: 9, gaugeGainPct: 25, flatDefBonus: 18 } },
    {
      meta: { name: '龙热加特林流', tag: '机关龙弹·毁灭弹雨倾泻', color: '#f97316' },
      t1: { icon: '⚡', name: '龙热核心加速', shortTag: '龙热+40% · 射速+10%', desc: '极速点亮龙热机关模式：龙热 +40%、射速 +10%。', mods: { gaugeGainPct: 40, speedPct: 10 } },
      t2: { icon: '💥', name: '机关龙弹风暴', shortTag: '龙热扫射+55% · 伤口+35%', desc: '【龙热核心】机关龙弹连射倾泻毁灭弹雨，疯狂撕开伤口！', mods: { finisherPct: 55, woundPct: 35, signature: 'hbg_wyvernheart' } },
      t3: { icon: '🎯', name: '炙热弹道压制', shortTag: '会心+14% · 伤口爆伤+45%', desc: '高热弹雨锁死弱点暴击：会心 +14%、伤口爆伤 +45%！', mods: { critBonus: 14, woundBurstPct: 45 } },
      t4: { icon: '🔥', name: '狂热加特林超频', shortTag: '攻+20% · 暴伤+18% · 斩杀+22%', desc: '残血怪物在加特林前瞬间蒸发：攻 +20%、暴伤 +18%、斩杀 +22%！', mods: { rawPct: 20, critDmgPct: 18, executePct: 22 } },
      t5: { icon: '☄', name: '真·过载机关龙弹奥义', shortTag: '必杀+80% · 射速+12% · 攻+18%', desc: '【终极觉醒】荒野最强加特林火力：龙热扫射再 +80%、射速 +12%、攻 +18%！', mods: { finisherPct: 80, speedPct: 12, rawPct: 18 } },
    },
    {
      meta: { name: '铁壁重盾流', tag: '自动架盾·不死要塞炮台', color: '#94a3b8' },
      t1: { icon: '🛡', name: '重弩自动护盾', shortTag: '减伤12% · 防+38 · 精防+14%', desc: '加装重型盾牌模组：减伤 12%、防御 +38、格挡 +14%。', mods: { dmgReductionPct: 12, flatDefBonus: 38, counterChanceBonus: 14 } },
      t2: { icon: '🔰', name: '反击重盾堡垒', shortTag: '减伤12% · 破位+40% · 反伤+50%', desc: '【重盾核心】稳如移动要塞，硬抗大招并重炮轰碎硬壳！', mods: { dmgReductionPct: 12, partBreakPct: 40, counterDmgPct: 50, signature: 'hbg_counter_shield' } },
      t3: { icon: '🩸', name: '装甲战备自愈', shortTag: '吸血+5% · 防+48', desc: '炮台稳站不动自动吸血：常驻 5% 吸血、防御 +48！', mods: { lifestealPct: 5, flatDefBonus: 48 } },
      t4: { icon: '💣', name: '重炮怒反火力', shortTag: '攻+22% · 怒态攻+20% · 破位+30%', desc: '不动如山火力全开：攻 +22%、怒态攻 +20%、破位 +30%！', mods: { rawPct: 22, enrageAtkPct: 20, partBreakPct: 30 } },
      t5: { icon: '🏰', name: '真·要塞歼灭重盾炮台', shortTag: '减伤14% · 吸血+6% · 攻+22%', desc: '【终极觉醒】历战 1 猫最安逸挂机之王：再减伤 14%、吸血 +6%、攻 +22%！', mods: { dmgReductionPct: 14, lifestealPct: 6, rawPct: 22 } },
    },
    {
      meta: { name: '圆环贯通流', tag: '铁虫丝圆环·超远穿星狙击', color: '#c084fc' },
      t1: { icon: '⚡', name: '贯通弹药精炼', shortTag: '属+20% · 会心+10%', desc: '提升属性贯通弹威力：属性 +20%、会心 +10%。', mods: { elemPct: 20, critBonus: 10 } },
      t2: { icon: '🌀', name: '铁虫丝圆环增幅', shortTag: '属+30% · 伤口+35% · 暴伤+14%', desc: '【圆环核心】《曙光》招牌圆环减速穿甲，贯通段数与属性暴涨！', mods: { elemPct: 30, woundPct: 35, critDmgPct: 14, signature: 'hbg_setting_sun' } },
      t3: { icon: '🎯', name: '超视距弱点贯穿', shortTag: '破位+40% · 伤口爆伤+45%', desc: '一枪贯穿头尾破位引爆：破位 +40%、伤口爆伤 +45%！', mods: { partBreakPct: 40, woundBurstPct: 45 } },
      t4: { icon: '🌩', name: '穿星属性重狙', shortTag: '攻+18% · 属+34% · 会+14%', desc: '巨型怪与大金冠的克星：攻 +18%、属性 +34%、会心 +14%！', mods: { rawPct: 18, elemPct: 34, critBonus: 14 } },
      t5: { icon: '🐉', name: '真·苍星圆环贯灭炮', shortTag: '属+38% · 暴伤+22% · 攻+22%', desc: '【终极觉醒】一炮贯星破甲秒怪：属性 +38%、暴伤 +22%、攻 +22%！', mods: { elemPct: 38, critDmgPct: 22, rawPct: 22 } },
    }
  ),

  // ===== 14. 弓 (Bow) =====
  bow: buildFromSpecs(
    'bow',
    { icon: '🏹', name: '苍弓拉弦根基', shortTag: '会心+8% · 属+12% · 速+6%', desc: '精进荒野弓术基础：会心 +8%、属性箭 +12%、射速 +6%。', mods: { critBonus: 8, elemPct: 12, speedPct: 6 } },
    {
      meta: { name: '身躲刚射流', tag: '滑步箭斩·极限属性刚连射', color: '#34d399' },
      t1: { icon: '💨', name: '滑步体术精通', shortTag: '滑步+16% · 射速+10%', desc: '极致滑步刚射节奏：滑步回避 +16%、射速 +10%。', mods: { counterChanceBonus: 16, speedPct: 10 } },
      t2: { icon: '🎯', name: '身躲箭斩刚射', shortTag: '属+28% · 会心+14% · 滑步+12%', desc: '【身躲核心】《曙光》招牌身躲滑步刚连射，属性箭暴雨倾泻！', mods: { elemPct: 28, critBonus: 14, counterChanceBonus: 12, signature: 'bow_dodgebolt' } },
      t3: { icon: '✨', name: '追踪箭弱点锁死', shortTag: '伤口+35% · 伤口爆伤+45%', desc: '追踪箭精准钉死弱点引爆：伤口 +35%、伤口爆伤 +45%！', mods: { woundPct: 35, woundBurstPct: 45 } },
      t4: { icon: '🌪', name: '风神刚连射风暴', shortTag: '属+32% · 射速+12% · 暴伤+16%', desc: '水银泻地的属性连射：属性 +32%、射速 +12%、暴伤 +16%！', mods: { elemPct: 32, speedPct: 12, critDmgPct: 16 } },
      t5: { icon: '👑', name: '真·苍风神弓极意', shortTag: '属+38% · 会心+16% · 攻+18%', desc: '【终极觉醒】属性弓输出封神：属性 +38%、会心 +16%、攻击 +18%、减伤 10%！', mods: { elemPct: 38, critBonus: 16, rawPct: 18, dmgReductionPct: 10 } },
    },
    {
      meta: { name: '千裂龙箭流', tag: '贯通龙之箭·巨额破位狙杀', color: '#f2c97d' },
      t1: { icon: '⚡', name: '龙箭蓄能加速', shortTag: '蓄能+35% · 破位+25%', desc: '飞快攒出贯通龙之箭：蓄能 +35%、破位 +25%。', mods: { gaugeGainPct: 35, partBreakPct: 25 } },
      t2: { icon: '🐉', name: '贯通龙之箭强化', shortTag: '龙之箭+60% · 破位+35%', desc: '【龙箭核心】龙之箭多段贯穿巨兽全身造成核爆伤害！', mods: { finisherPct: 60, partBreakPct: 35, signature: 'bow_dragon_piercer' } },
      t3: { icon: '💥', name: '裂空穿甲箭锋', shortTag: '暴伤+20% · 怒态攻+20%', desc: '箭锋撕裂龙鳞：暴击伤害 +20%、怪怒攻击 +20%！', mods: { critDmgPct: 20, enrageAtkPct: 20 } },
      t4: { icon: '🔥', name: '拔刀龙箭狙杀', shortTag: '攻+22% · 会心+14% · 斩杀+25%', desc: '残血一箭送走：攻 +22%、会心 +14%、斩杀 +25%！', mods: { rawPct: 22, critBonus: 14, executePct: 25 } },
      t5: { icon: '☄', name: '真·千裂贯星龙之箭', shortTag: '龙箭+85% · 暴伤+22% · 攻+18%', desc: '【终极觉醒】贯穿大金冠巨龙的灭世一箭：龙箭再 +85%、暴伤 +22%、攻 +18%！', mods: { finisherPct: 85, critDmgPct: 22, rawPct: 18 } },
    },
    {
      meta: { name: '飞翔瞪射流', tag: '凌空曲射·晕眩吸血控场', color: '#38bdf8' },
      t1: { icon: '🦅', name: '凌空瞪射起跳', shortTag: '伤口+25% · KO+25% · 减伤8%', desc: '跃空三连箭掌控战场：伤口 +25%、气绝 +25%、减伤 8%。', mods: { woundPct: 25, koPct: 25, dmgReductionPct: 8 } },
      t2: { icon: '💫', name: '飞翔瞪射曲射', shortTag: 'KO+45% · 伤口+35% · 减伤10%', desc: '【飞翔核心】凌空箭雨高频砸晕怪物并撕裂满身伤口！', mods: { koPct: 45, woundPct: 35, dmgReductionPct: 10, signature: 'bow_aerial_aim' } },
      t3: { icon: '🩸', name: '苍空治愈箭羽', shortTag: '吸血+5% · 防+36', desc: '空中持续输出同时回复体力：吸血 5%、防御 +36！', mods: { lifestealPct: 5, flatDefBonus: 36 } },
      t4: { icon: '⚡', name: '天降箭雨处决', shortTag: '攻+18% · 必杀+45% · 伤口爆+45%', desc: '砸晕后天降密集箭雨处决：攻 +18%、必杀 +45%、伤口爆 +45%！', mods: { rawPct: 18, finisherPct: 45, woundBurstPct: 45 } },
      t5: { icon: '🌟', name: '真·苍空飞翔神箭雨', shortTag: '必杀+65% · 吸血+6% · 攻+20%', desc: '【终极觉醒】攻防控续航四项全能弓神：必杀 +65%、吸血 +6%、攻 +20%！', mods: { finisherPct: 65, lifestealPct: 6, rawPct: 20, koPct: 35 } },
    }
  ),
};
