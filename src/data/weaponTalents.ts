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
  speedPct?: number;
  finisherPct?: number;
  gaugeGainPct?: number;
  counterChanceBonus?: number;
  counterDmgPct?: number;
  partBreakPct?: number;
  koPct?: number;
  woundPct?: number;
  shellPct?: number;
  dmgReductionPct?: number;
  lifestealPct?: number;
  signature?: TalentSignatureEffect;
}

export interface WeaponTalentNode {
  id: string;
  branch: TalentBranchId;
  tier: 0 | 1 | 2;
  requires?: string;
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

function makeTree(
  weaponType: WeaponType,
  branchA: TalentBranchMeta,
  branchB: TalentBranchMeta,
  branchC: TalentBranchMeta,
  root: NodeInput,
  aNodes: [NodeInput, NodeInput],
  bNodes: [NodeInput, NodeInput],
  cNodes: [NodeInput, NodeInput]
): WeaponTalentTreeDef {
  const rId = `${weaponType}_root`;
  const a1 = `${weaponType}_a1`;
  const b1 = `${weaponType}_b1`;
  const c1 = `${weaponType}_c1`;
  return {
    weaponType,
    branchA,
    branchB,
    branchC,
    nodes: [
      { id: rId, branch: 'root', tier: 0, cost: 1, ...root },
      { id: a1, branch: 'a', tier: 1, requires: rId, cost: 1, ...aNodes[0] },
      { id: `${weaponType}_a2`, branch: 'a', tier: 2, requires: a1, cost: 2, ...aNodes[1] },
      { id: b1, branch: 'b', tier: 1, requires: rId, cost: 1, ...bNodes[0] },
      { id: `${weaponType}_b2`, branch: 'b', tier: 2, requires: b1, cost: 2, ...bNodes[1] },
      { id: c1, branch: 'c', tier: 1, requires: rId, cost: 1, ...cNodes[0] },
      { id: `${weaponType}_c2`, branch: 'c', tier: 2, requires: c1, cost: 2, ...cNodes[1] },
    ],
  };
}

export const WEAPON_TALENT_TREES: Record<WeaponType, WeaponTalentTreeDef> = {
  insect_glaive: makeTree(
    'insect_glaive',
    { name: '空战降龙流', tag: '滞空叠升虫·降龙爆伤', color: '#34d399' },
    { name: '走地相杀流', tag: '四连急袭·相杀三灯', color: '#f59e0b' },
    { name: '粉尘共斗流', tag: '爆破粉尘·吸血续航', color: '#c084fc' },
    {
      icon: '🦟',
      name: '猎虫共鸣',
      shortTag: '采灯+25% · 攻+5%',
      desc: '优化猎虫联动，精华采集效率 +25%，基础攻击 +5%。',
      mods: { gaugeGainPct: 25, rawPct: 5 },
    },
    [
      {
        icon: '🌪',
        name: '舞踏空战升虫',
        shortTag: '每轮叠升虫伤 · 闪避+14%',
        desc: '【空战核心】每轮攻击自动叠加 1 层「升虫威能」(最高5层)，跃空闪避率 +14%，基础伤害 +10%！',
        mods: { rawPct: 10, counterChanceBonus: 14, signature: 'ig_aerial_stack' },
      },
      {
        icon: '🐉',
        name: '苍空降龙奥义',
        shortTag: '升虫降龙+65% · 会心+14%',
        desc: '满层升虫释放「空战降龙螺旋斩」引爆苍空巨伤（必杀 +65%），会心 +14%、空中减伤 12%！',
        mods: { finisherPct: 65, critBonus: 14, dmgReductionPct: 12 },
      },
    ],
    [
      {
        icon: '⚔',
        name: '四连急袭相杀',
        shortTag: '攻速+12% · 相杀反击',
        desc: '【走地核心】地面四连印斩攻速 +12%，受击触发「⚔急袭相杀斩」减伤并触发逆袭红血（反伤 +45%）！',
        mods: { speedPct: 12, counterChanceBonus: 18, counterDmgPct: 45, signature: 'ig_ground_offset' },
      },
      {
        icon: '👑',
        name: '三灯永动连舞',
        shortTag: '奥义留双灯 · 攻+18%',
        desc: '释放终结奥义后保留双灯精华极速回满三灯，地面面板 +18%、破位断尾 +30%！',
        mods: { rawPct: 18, partBreakPct: 30, gaugeGainPct: 35 },
      },
    ],
    [
      {
        icon: '✨',
        name: '爆破粉尘猎虫',
        shortTag: '每击追粉尘爆伤 · 属性+20%',
        desc: '【粉尘核心】每次斩击联动猎虫引爆「✨爆破粉尘」造成无视肉质爆伤，属性 +20%！',
        mods: { elemPct: 20, shellPct: 35, woundPct: 25, signature: 'ig_powder_kinsect' },
      },
      {
        icon: '💚',
        name: '粉尘集结治愈',
        shortTag: '吸血+6% · 减伤+12%',
        desc: '粉尘集结同时释放回复粉尘与爆破冲击：常驻 6% 吸血、减伤 12%、属性再 +18%！',
        mods: { lifestealPct: 6, dmgReductionPct: 12, elemPct: 18 },
      },
    ]
  ),

  longsword: makeTree(
    'longsword',
    { name: '居合水月流', tag: '无伤弹反·水月绝杀', color: '#38bdf8' },
    { name: '樱花威合流', tag: '樱花派生·极速开刃', color: '#fb7185' },
    { name: '圆月登龙流', tag: '圆月追击·兜割核爆', color: '#f2c97d' },
    {
      icon: '⚔',
      name: '气刃心眼',
      shortTag: '炼气+20% · 会心+5%',
      desc: '精进拔刀呼吸法：气刃积蓄 +20%，武器会心 +5%。',
      mods: { gaugeGainPct: 20, critBonus: 5 },
    },
    [
      {
        icon: '🌊',
        name: '特殊纳刀水月',
        shortTag: '居合率+20% · 水月绝杀',
        desc: '【居合核心】居合见切触发率 +20%、反伤 +45%，红刃弹反触发「🌊水月居合绝杀」！',
        mods: { counterChanceBonus: 20, counterDmgPct: 45, signature: 'ls_iai_suigetsu' },
      },
      {
        icon: '✨',
        name: '明镜止水极意',
        shortTag: '居合再+14% · 攻+16%',
        desc: '化境无伤流派：居合率再 +14%，常驻基础攻击 +16%、减伤 12%、会心 +10%！',
        mods: { counterChanceBonus: 14, rawPct: 16, dmgReductionPct: 12, critBonus: 10 },
      },
    ],
    [
      {
        icon: '🌸',
        name: '樱花气刃派生',
        shortTag: '升刃派生樱花斩 · 炼气+35%',
        desc: '【樱花核心】炼气 +35%，每次升刃自动派生「🌸樱花气刃斩」追击并大幅撕裂伤口！',
        mods: { gaugeGainPct: 35, woundPct: 35, elemPct: 18, signature: 'ls_sakura_followup' },
      },
      {
        icon: '🔥',
        name: '威合神威蓄斩',
        shortTag: '攻速+10% · 必杀+55%',
        desc: '樱花极速开红刃接威合斩三连爆发：攻速 +10%，终结必杀 +55%，断尾 +30%！',
        mods: { speedPct: 10, finisherPct: 55, partBreakPct: 30 },
      },
    ],
    [
      {
        icon: '🌕',
        name: '圆月领域追击',
        shortTag: '必杀+40% · 会心+12%',
        desc: '【圆月核心】展开圆月剑域，必杀登龙兜割附带追击爆发（+40%）且会心 +12%！',
        mods: { finisherPct: 40, critBonus: 12, signature: 'ls_harvest_moon' },
      },
      {
        icon: '🐉',
        name: '苍穹登龙兜割',
        shortTag: '兜割再+55% · 攻+16%',
        desc: '极致红刃兜割核爆流：登龙兜割再 +55%、基础攻击 +16%、部位破坏 +25%！',
        mods: { finisherPct: 55, rawPct: 16, partBreakPct: 25 },
      },
    ]
  ),

  greatsword: makeTree(
    'greatsword',
    { name: '威丝真蓄流', tag: '极限蓄力·一刀核爆', color: '#f97316' },
    { name: '激昂相杀流', tag: '霸体吃伤·逆袭反劈', color: '#ef4444' },
    { name: '流斩属性流', tag: '高速三连·属性撕裂', color: '#38bdf8' },
    {
      icon: '🗡',
      name: '重剑无锋',
      shortTag: '蓄力+18% · 攻+6%',
      desc: '锤炼巨剑重心：蓄力积蓄 +18%，基础攻击 +6%。',
      mods: { gaugeGainPct: 18, rawPct: 6 },
    },
    [
      {
        icon: '💥',
        name: '威丝架势真蓄',
        shortTag: '真蓄+50% · 会心+10%',
        desc: '【威丝核心】极速切入真蓄力斩，终结爆发 +50%、会心 +10%！',
        mods: { finisherPct: 50, critBonus: 10, signature: 'gs_tcs_overdrive' },
      },
      {
        icon: '☄',
        name: '一刀断岳极意',
        shortTag: '真蓄再+55% · 攻+16%',
        desc: '单发伤害天花板：真蓄力斩再 +55%、基础攻击 +16%、断尾破位 +30%！',
        mods: { finisherPct: 55, rawPct: 16, partBreakPct: 30 },
      },
    ],
    [
      {
        icon: '🛡',
        name: '激昂相杀霸体',
        shortTag: '相杀+20% · 反伤+55%',
        desc: '【激昂核心】相杀斩触发率 +20%、反击 +55%、减伤 14%，完美触发逆袭红血！',
        mods: { counterChanceBonus: 20, counterDmgPct: 55, dmgReductionPct: 14, signature: 'gs_offset_brawler' },
      },
      {
        icon: '👹',
        name: '不屈狂战巨剑',
        shortTag: '减伤+12% · 攻+20% · 吸血4%',
        desc: '硬撼历战必杀的狂战霸体：再减伤 12%、攻击 +20%、附带 4% 吸血！',
        mods: { dmgReductionPct: 12, rawPct: 20, lifestealPct: 4 },
      },
    ],
    [
      {
        icon: '⚡',
        name: '流斩高速连段',
        shortTag: '攻速+18% · 属性+25%',
        desc: '【流斩核心】彻底改变大剑笨重节奏！高速流斩三连，攻速 +18%、属性 +25%！',
        mods: { speedPct: 18, elemPct: 25, woundPct: 30, signature: 'gs_surge_slash' },
      },
      {
        icon: '🌪',
        name: '旋风流斩风暴',
        shortTag: '属性+25% · 会心+14%',
        desc: '高频属性大剑割草流：属性再 +25%、会心 +14%、部位破坏 +30%！',
        mods: { elemPct: 25, critBonus: 14, partBreakPct: 30 },
      },
    ]
  ),

  dual_blades: makeTree(
    'dual_blades',
    { name: '胧翔蓝鬼流', tag: '无伤弹反·蓝焰增伤', color: '#38bdf8' },
    { name: '螺旋属性流', tag: '钻弱点·高频属爆', color: '#fb7185' },
    { name: '空舞兽化流', tag: '鬼人兽化·高攻吸血', color: '#f59e0b' },
    {
      icon: '⚔',
      name: '鬼人步伐',
      shortTag: '攻速+8% · 属性+8%',
      desc: '双刃行云流水：攻速 +8%，属性值 +8%。',
      mods: { speedPct: 8, elemPct: 8 },
    },
    [
      {
        icon: '💠',
        name: '胧翔蓝鬼回避',
        shortTag: '回避+20% · 蓝鬼反伤+50%',
        desc: '【胧翔核心】精准回避触发率 +20%，蓝鬼人延长至 14s 且反击 +50%！',
        mods: { counterChanceBonus: 20, counterDmgPct: 50, elemPct: 18, signature: 'db_blue_demon_ext' },
      },
      {
        icon: '⚡',
        name: '无影幻步乱舞',
        shortTag: '会心+16% · 必杀+48%',
        desc: '极致无伤收割：会心 +16%、鬼人乱舞 +48%、减伤 12%！',
        mods: { critBonus: 16, finisherPct: 48, dmgReductionPct: 12 },
      },
    ],
    [
      {
        icon: '🔥',
        name: '螺旋斩弱点贯钻',
        shortTag: '属性+30% · 伤口+35%',
        desc: '【螺旋核心】专钻属性吸收弱点：属性 +30%、伤口撕裂 +35%、充能 +30%！',
        mods: { elemPct: 30, woundPct: 35, gaugeGainPct: 30, signature: 'db_spiral_shred' },
      },
      {
        icon: '🌪',
        name: '十连属性风暴',
        shortTag: '必杀+55% · 属性+22%',
        desc: '属性融化怪物的终极乱舞：必杀 +55%、属性再 +22%、攻速 +10%！',
        mods: { finisherPct: 55, elemPct: 22, speedPct: 10 },
      },
    ],
    [
      {
        icon: '👹',
        name: '鬼人化【兽】',
        shortTag: '物理攻+18% · 攻速+10%',
        desc: '【兽化核心】物理暴力双刀！基础攻击 +18%、攻速 +10%、破位 +25%！',
        mods: { rawPct: 18, speedPct: 10, partBreakPct: 25, signature: 'db_feral_aerial' },
      },
      {
        icon: '🩸',
        name: '空舞血战双刃',
        shortTag: '吸血+5% · 会心+14%',
        desc: '贴脸站撸永动机：每次连斩附带 5% 吸血、会心 +14%、减伤 10%！',
        mods: { lifestealPct: 5, critBonus: 14, dmgReductionPct: 10 },
      },
    ]
  ),

  sns: makeTree(
    'sns',
    { name: '灭升龙KO流', tag: '盾反升龙·暴打气绝', color: '#fbbf24' },
    { name: '风车旋风流', tag: '无敌风车·属性连舞', color: '#34d399' },
    { name: '盾冲破甲流', tag: '铁盾猛冲·伤口处决', color: '#f97316' },
    {
      icon: '🛡',
      name: '全能片手精通',
      shortTag: '攻+5% · 减伤+6%',
      desc: '攻防一体基本功：攻击 +5%，常驻减伤 6%。',
      mods: { rawPct: 5, dmgReductionPct: 6 },
    },
    [
      {
        icon: '💫',
        name: '灭·升龙盾反',
        shortTag: '防反+20% · KO+45%',
        desc: '【升龙核心】精准防反派生「升龙盾反」，反伤 +50%、气绝值 +45%！',
        mods: { counterChanceBonus: 20, counterDmgPct: 50, koPct: 45, signature: 'sns_shoryugeki_ko' },
      },
      {
        icon: '👑',
        name: '不动明王升龙',
        shortTag: '减伤+14% · 攻+18%',
        desc: '1猫调查铁壁战神：再减伤 14%、攻击 +18%、KO 再 +35%！',
        mods: { dmgReductionPct: 14, rawPct: 18, koPct: 35 },
      },
    ],
    [
      {
        icon: '🌪',
        name: '风车属性旋风',
        shortTag: '攻速+12% · 属性+26%',
        desc: '【风车核心】高速风车连斩：攻速 +12%、属性 +26%、减伤 10%！',
        mods: { speedPct: 12, elemPct: 26, dmgReductionPct: 10, signature: 'sns_windmill_guard' },
      },
      {
        icon: '✨',
        name: '无限剑舞风暴',
        shortTag: '必杀+55% · 会心+14%',
        desc: '全能高频收割：终结连击 +55%、会心 +14%、吸血 4%！',
        mods: { finisherPct: 55, critBonus: 14, lifestealPct: 4 },
      },
    ],
    [
      {
        icon: '🔰',
        name: '盾击猛冲破甲',
        shortTag: '破位+40% · 伤口+35%',
        desc: '【盾冲核心】重盾连续冲撞软化甲壳：破位 +40%、伤口 +35%！',
        mods: { partBreakPct: 40, woundPct: 35, rawPct: 10, signature: 'sns_shield_bash' },
      },
      {
        icon: '💥',
        name: '致命连击处决',
        shortTag: '攻+18% · 必杀+45%',
        desc: '破甲后精准致命连击处决：攻击 +18%、必杀 +45%、会心 +10%！',
        mods: { rawPct: 18, finisherPct: 45, critBonus: 10 },
      },
    ]
  ),

  hammer: makeTree(
    'hammer',
    { name: '天地冲撞KO流', tag: '满蓄砸头·无限晕眩', color: '#f59e0b' },
    { name: '勇气连蓄破甲流', tag: '三连快蓄·属性碎壳', color: '#ef4444' },
    { name: '水上打反击流', tag: '精准弹反·霸体狂砸', color: '#38bdf8' },
    {
      icon: '🔨',
      name: '碎岩之力',
      shortTag: 'KO+20% · 攻+6%',
      desc: '重锤直击要害：气绝值 +20%，基础攻击 +6%。',
      mods: { koPct: 20, rawPct: 6 },
    },
    [
      {
        icon: '💫',
        name: '天地流星冲撞',
        shortTag: '必杀+50% · KO+45%',
        desc: '【天地核心】浑身蓄力敲打爆发 +50%，气绝值 +45% 砸进连续倒地！',
        mods: { finisherPct: 50, koPct: 45, gaugeGainPct: 25, signature: 'hm_impact_crater' },
      },
      {
        icon: '👑',
        name: '大地粉碎奥义',
        shortTag: '攻+18% · 必杀再+40%',
        desc: '砸头即核爆：基础攻击 +18%、必杀再 +40%、会心 +14%！',
        mods: { rawPct: 18, finisherPct: 40, critBonus: 14 },
      },
    ],
    [
      {
        icon: '🌀',
        name: '勇气三连快蓄',
        shortTag: '攻速+14% · 属性+26%',
        desc: '【勇气核心】《曙光》勇气属性锤！攻速 +14%、属性 +26%、破位 +35%！',
        mods: { speedPct: 14, elemPct: 26, partBreakPct: 35, signature: 'hm_courage_break' },
      },
      {
        icon: '🪨',
        name: '硬化甲壳粉碎',
        shortTag: '破位+40% · 伤口+35%',
        desc: '专克硬化外壳与肉质坚硬怪：破位再 +40%、伤口 +35%、攻击 +12%！',
        mods: { partBreakPct: 40, woundPct: 35, rawPct: 12 },
      },
    ],
    [
      {
        icon: '🌊',
        name: '水上打精准反砸',
        shortTag: '弹反+20% · 减伤+14%',
        desc: '【水上打核心】预判弹开怪物猛攻并重锤反砸：弹反率 +20%、减伤 14%！',
        mods: { counterChanceBonus: 20, counterDmgPct: 50, dmgReductionPct: 14, signature: 'hm_water_strike' },
      },
      {
        icon: '🔥',
        name: '狂怒霸体连锤',
        shortTag: '攻+20% · 吸血+5%',
        desc: '站桩硬拼无伤续航：基础攻击 +20%、附带 5% 吸血、减伤再 +10%！',
        mods: { rawPct: 20, lifestealPct: 5, dmgReductionPct: 10 },
      },
    ]
  ),

  hunting_horn: makeTree(
    'hunting_horn',
    { name: '震打响玉流', tag: '无视肉质·音波爆破', color: '#f2c97d' },
    { name: '战歌治愈流', tag: '生命旋律·不死光环', color: '#34d399' },
    { name: '三音滑弦流', tag: '极速演奏·高频暴击', color: '#c084fc' },
    {
      icon: '🎵',
      name: '笛音精通',
      shortTag: '奏音+25% · 攻+5%',
      desc: '更快凑齐四音战歌：音符积蓄 +25%，攻击 +5%。',
      mods: { gaugeGainPct: 25, rawPct: 5 },
    },
    [
      {
        icon: '💥',
        name: '震打音爆响玉',
        shortTag: '音波+45% · 必杀+40%',
        desc: '【震打核心】演奏爆发附带高额无视肉质音波 +45%，必杀 +40%！',
        mods: { shellPct: 45, finisherPct: 40, koPct: 25, signature: 'hh_earthshaker' },
      },
      {
        icon: '🌟',
        name: '交响毁灭乐章',
        shortTag: '必杀+55% · 攻+16%',
        desc: '暴力输出笛顶点：必杀再 +55%、攻击 +16%、破位 +30%！',
        mods: { finisherPct: 55, rawPct: 16, partBreakPct: 30 },
      },
    ],
    [
      {
        icon: '💚',
        name: '生命旋律回响',
        shortTag: '吸血+5% · 减伤+14%',
        desc: '【治愈核心】持续奏响回复旋律：常驻 5% 吸血 + 减伤 14%！',
        mods: { lifestealPct: 5, dmgReductionPct: 14, signature: 'hh_melody_sustain' },
      },
      {
        icon: '👑',
        name: '苍蓝星圣歌',
        shortTag: '减伤+12% · 攻+16% · 吸血+4%',
        desc: '高危历战零猫车永动战歌：再减伤 12%、攻击 +16%、吸血再 +4%！',
        mods: { dmgReductionPct: 12, rawPct: 16, lifestealPct: 4 },
      },
    ],
    [
      {
        icon: '⚡',
        name: '滑弦三音演奏',
        shortTag: '攻速+14% · 属性+24%',
        desc: '【滑弦核心】高速轮转三音战歌：攻速 +14%、属性 +24%、奏音 +30%！',
        mods: { speedPct: 14, elemPct: 24, gaugeGainPct: 30, signature: 'hh_slide_beat' },
      },
      {
        icon: '🎶',
        name: '狂想共鸣暴击',
        shortTag: '会心+18% · 攻+14%',
        desc: '音符狂风暴雨：会心 +18%、基础攻击 +14%、伤口 +30%！',
        mods: { critBonus: 18, rawPct: 14, woundPct: 30 },
      },
    ]
  ),

  lance: makeTree(
    'lance',
    { name: '锚泊精防流', tag: '越防越猛·反刺必暴', color: '#38bdf8' },
    { name: '流转突进流', tag: '极速三连·音爆穿刺', color: '#f59e0b' },
    { name: '盾冲KO流', tag: '重盾猛撞·绝对铁壁', color: '#34d399' },
    {
      icon: '🛡',
      name: '骑士盾枪术',
      shortTag: '减伤+8% · 攻+5%',
      desc: '稳如泰山的持盾站姿：减伤 8%，攻击 +5%。',
      mods: { dmgReductionPct: 8, rawPct: 5 },
    },
    [
      {
        icon: '🔰',
        name: '锚泊蓄能精防',
        shortTag: '精防+22% · 反伤+55%',
        desc: '【锚泊核心】精准格挡触发率 +22%、反击突刺 +55%、减伤 +12%！',
        mods: { counterChanceBonus: 22, counterDmgPct: 55, dmgReductionPct: 12, signature: 'ln_anchor_rage' },
      },
      {
        icon: '🏰',
        name: '圣枪绝壁反击',
        shortTag: '攻+18% · 会心+14%',
        desc: '格挡瞬间化守为攻：攻击 +18%、会心 +14%、再减伤 12%！',
        mods: { rawPct: 18, critBonus: 14, dmgReductionPct: 12 },
      },
    ],
    [
      {
        icon: '💨',
        name: '流转音爆突刺',
        shortTag: '攻速+14% · 必杀+45%',
        desc: '【流转核心】高速三连刺接流转穿刺：攻速 +14%、必杀 +45%！',
        mods: { speedPct: 14, finisherPct: 45, woundPct: 30, signature: 'ln_spiral_thrust' },
      },
      {
        icon: '⚔',
        name: '贯空龙枪奥义',
        shortTag: '必杀再+50% · 属性+22%',
        desc: '贴脸无缝戳穿一切：必杀再 +50%、属性 +22%、攻击 +14%！',
        mods: { finisherPct: 50, elemPct: 22, rawPct: 14 },
      },
    ],
    [
      {
        icon: '💫',
        name: '盾牌冲锋气绝',
        shortTag: '减伤+16% · 破位+40%',
        desc: '【盾冲核心】重盾无伤硬撞怪物头部：减伤 16%、破位 +40%、KO +45%！',
        mods: { dmgReductionPct: 16, partBreakPct: 40, koPct: 45, signature: 'ln_shield_tackle' },
      },
      {
        icon: '👑',
        name: '不破要塞重枪',
        shortTag: '吸血+5% · 攻+16%',
        desc: '1猫高危调查最稳重装：附带 5% 吸血、攻击 +16%、减伤再 +10%！',
        mods: { lifestealPct: 5, rawPct: 16, dmgReductionPct: 10 },
      },
    ]
  ),

  gunlance: makeTree(
    'gunlance',
    { name: '全弹龙击流', tag: '无视肉质·双发核爆', color: '#f97316' },
    { name: '爆风喷射流', tag: '高频炮击·极速连轰', color: '#fbbf24' },
    { name: '防锋龙杭流', tag: '精防反斩·龙杭破甲', color: '#38bdf8' },
    {
      icon: '💣',
      name: '火药增压',
      shortTag: '炮击+18% · 减伤+6%',
      desc: '改良炮膛装药：无视肉质炮击伤害 +18%，持盾减伤 6%。',
      mods: { shellPct: 18, dmgReductionPct: 6 },
    },
    [
      {
        icon: '☄',
        name: '爆杭超载龙击炮',
        shortTag: '龙击炮+55% · 炮击+35%',
        desc: '【龙击核心】龙击炮与全弹无视肉质爆破倍率暴涨！',
        mods: { finisherPct: 55, shellPct: 35, gaugeGainPct: 25, signature: 'gl_wyvern_overload' },
      },
      {
        icon: '💥',
        name: '双发苍炎龙击炮',
        shortTag: '必杀再+50% · 减伤+14%',
        desc: '终局无视肉质爆破王者：龙击炮再 +50%、减伤 14%、炮击再 +25%！',
        mods: { finisherPct: 50, dmgReductionPct: 14, shellPct: 25 },
      },
    ],
    [
      {
        icon: '🚀',
        name: '爆风冲刺速射',
        shortTag: '攻速+16% · 炮击+30%',
        desc: '【喷射核心】火箭突进高频连发炮击：攻速 +16%、炮击 +30%、充能 +30%！',
        mods: { speedPct: 16, shellPct: 30, gaugeGainPct: 30, signature: 'gl_blast_dash' },
      },
      {
        icon: '🔥',
        name: '无限全弹狂潮',
        shortTag: '攻+18% · 破位+40%',
        desc: '轰碎一切硬化外壳：攻击 +18%、部位破坏 +40%、伤口 +30%！',
        mods: { rawPct: 18, partBreakPct: 40, woundPct: 30 },
      },
    ],
    [
      {
        icon: '🛡',
        name: '防御锋刃反击',
        shortTag: '精防+20% · 减伤+14%',
        desc: '【防锋核心】精准格挡免伤并反手插入龙杭炮：精防 +20%、减伤 14%！',
        mods: { counterChanceBonus: 20, dmgReductionPct: 14, partBreakPct: 35, signature: 'gl_guard_edge' },
      },
      {
        icon: '👑',
        name: '龙杭连爆霸主',
        shortTag: '攻+20% · 会心+14%',
        desc: '物理斩击与龙杭双重碾压：攻击 +20%、会心 +14%、吸血 4%！',
        mods: { rawPct: 20, critBonus: 14, lifestealPct: 4 },
      },
    ]
  ),

  switch_axe: makeTree(
    'switch_axe',
    { name: '充填反击流', tag: '瞬满高出力·霸气反斩', color: '#c084fc' },
    { name: '飞翔零解流', tag: '零解爆破·属性核弹', color: '#f97316' },
    { name: '高速变形流', tag: '斧剑连斩·极速破甲', color: '#f59e0b' },
    {
      icon: '⚡',
      name: '瓶能量增幅',
      shortTag: '充能+25% · 属性+8%',
      desc: '加速觉醒高出力剑：槽位积蓄 +25%，属性 +8%。',
      mods: { gaugeGainPct: 25, elemPct: 8 },
    },
    [
      {
        icon: '🛡',
        name: '属性充填反击',
        shortTag: '反击+22% · 充能+40%',
        desc: '【充填核心】《曙光》最强神技！反击瞬间拉满高出力并爆出 +55% 反斩！',
        mods: { counterChanceBonus: 22, counterDmgPct: 55, gaugeGainPct: 40, signature: 'sa_element_counter' },
      },
      {
        icon: '👑',
        name: '剑魂过载极意',
        shortTag: '攻+18% · 减伤+12%',
        desc: '高出力常驻无脑乱杀：攻击 +18%、减伤 12%、会心 +12%！',
        mods: { rawPct: 18, dmgReductionPct: 12, critBonus: 12 },
      },
    ],
    [
      {
        icon: '💥',
        name: '飞翔龙剑全释',
        shortTag: '全释+55% · 属性+26%',
        desc: '【零解核心】全释属性解放接飞翔龙剑轰炸：必杀 +55%、属性 +26%！',
        mods: { finisherPct: 55, elemPct: 26, signature: 'sa_soaring_zsd' },
      },
      {
        icon: '☄',
        name: '终末压缩解放',
        shortTag: '必杀再+50% · 吸血+4%',
        desc: '爆裂零解配吸血硬扛：必杀再 +50%、附带 4% 吸血、属性再 +20%！',
        mods: { finisherPct: 50, lifestealPct: 4, elemPct: 20 },
      },
    ],
    [
      {
        icon: '🪓',
        name: '高速变形斩',
        shortTag: '攻速+16% · 破位+35%',
        desc: '【变形核心】斧剑极速切换循环：攻速 +16%、破位 +35%、伤口 +30%！',
        mods: { speedPct: 16, partBreakPct: 35, woundPct: 30, signature: 'sa_rapid_morph' },
      },
      {
        icon: '🔥',
        name: '永动变形奥义',
        shortTag: '攻+20% · 会心+14%',
        desc: '流畅刀刀暴击不停歇：基础攻击 +20%、会心 +14%！',
        mods: { rawPct: 20, critBonus: 14 },
      },
    ]
  ),

  charge_blade: makeTree(
    'charge_blade',
    { name: '防反超解流', tag: 'GP满瓶·五柱核爆', color: '#f59e0b' },
    { name: '电锯红斧流', tag: '高速电锯·多段撕裂', color: '#fb7185' },
    { name: '空解斧跳流', tag: '空中瓶爆·属性狂轰', color: '#38bdf8' },
    {
      icon: '🛡',
      name: '充能瓶精通',
      shortTag: '蓄瓶+25% · 减伤+6%',
      desc: '高速蓄满能量瓶：充能速度 +25%，持盾减伤 6%。',
      mods: { gaugeGainPct: 25, dmgReductionPct: 6 },
    },
    [
      {
        icon: '⚡',
        name: '反击全填充超解',
        shortTag: '精防+18% · 超解+55%',
        desc: '【超解核心】GP 格挡瞬间全瓶填充，超解五柱瓶爆 +55%、瓶伤 +35%！',
        mods: { counterChanceBonus: 18, finisherPct: 55, shellPct: 35, signature: 'cb_cpp_saed' },
      },
      {
        icon: '👑',
        name: '红盾过载核爆',
        shortTag: '超解再+50% · 减伤+14%',
        desc: '站桩 GP 无限轰超解：超解再 +50%、减伤 14%、蓄瓶 +30%！',
        mods: { finisherPct: 50, dmgReductionPct: 14, gaugeGainPct: 30 },
      },
    ],
    [
      {
        icon: '🪚',
        name: '无限电锯红斧',
        shortTag: '攻速+12% · 会心+14%',
        desc: '【电锯核心】斧强化高转速电锯：攻速 +12%、会心 +14%、伤口 +35%！',
        mods: { speedPct: 12, critBonus: 14, woundPct: 35, signature: 'cb_savage_axe' },
      },
      {
        icon: '🔥',
        name: '红斧狂岚处决',
        shortTag: '攻+20% · 破位+40%',
        desc: '把龙骨锯成碎片：攻击 +20%、破位 +40%、吸血 4%！',
        mods: { rawPct: 20, partBreakPct: 40, lifestealPct: 4 },
      },
    ],
    [
      {
        icon: '🚀',
        name: '空中属性斧跳',
        shortTag: '属性+30% · 瓶爆+35%',
        desc: '【空解核心】腾空跃起高频下砸属性瓶爆：属性 +30%、瓶伤 +35%！',
        mods: { elemPct: 30, shellPct: 35, finisherPct: 30, signature: 'cb_air_hopper' },
      },
      {
        icon: '🌩',
        name: '苍雷属性天降',
        shortTag: '属性+26% · 必杀+45%',
        desc: '属性盾斧毁灭输出：属性再 +26%、必杀再 +45%、会心 +10%！',
        mods: { elemPct: 26, finisherPct: 45, critBonus: 10 },
      },
    ]
  ),

  light_bowgun: makeTree(
    'light_bowgun',
    { name: '速射属性流', tag: '三联速射·属性暴雨', color: '#38bdf8' },
    { name: '滑步风筝流', tag: '扇旋闪避·零伤走射', color: '#34d399' },
    { name: '起爆龙弹流', tag: '反击爆破·无视肉质', color: '#f97316' },
    {
      icon: '🔫',
      name: '轻弩调校',
      shortTag: '射速+8% · 属性+8%',
      desc: '轻量化弩身调校：射速 +8%，属性弹 +8%。',
      mods: { speedPct: 8, elemPct: 8 },
    },
    [
      {
        icon: '⚡',
        name: '三联贯通速射',
        shortTag: '属性+28% · 速射+45%',
        desc: '【速射核心】频繁触发速射暴雨：属性弹 +28%、速射必杀 +45%、充能 +30%！',
        mods: { elemPct: 28, finisherPct: 45, gaugeGainPct: 30, signature: 'lbg_rapid_elem' },
      },
      {
        icon: '☄',
        name: '无限弹雨暴雨',
        shortTag: '射速+14% · 会心+16%',
        desc: '弹如雨下不间断：射速再 +14%、会心 +16%、属性再 +20%！',
        mods: { speedPct: 14, critBonus: 16, elemPct: 20 },
      },
    ],
    [
      {
        icon: '💨',
        name: '扇旋滑步装填',
        shortTag: '滑步+24% · 减伤+12%',
        desc: '【风筝核心】滑步自动装填并反击：滑步率 +24%、远程减伤 +12%、伤口 +30%！',
        mods: { counterChanceBonus: 24, dmgReductionPct: 12, woundPct: 30, signature: 'lbg_fanning_dodge' },
      },
      {
        icon: '👑',
        name: '幽灵狙击轻弩',
        shortTag: '攻+20% · 滑步再+14%',
        desc: '高危调查零猫车走射大师：攻击 +20%、滑步率再 +14%、会心 +12%！',
        mods: { rawPct: 20, counterChanceBonus: 14, critBonus: 12 },
      },
    ],
    [
      {
        icon: '💣',
        name: '起爆龙弹爆破',
        shortTag: '爆破+45% · 破位+40%',
        desc: '【起爆核心】弹幕引爆起爆龙弹造成无视肉质高额爆破与破位！',
        mods: { shellPct: 45, partBreakPct: 40, koPct: 25, signature: 'lbg_wyvern_blast' },
      },
      {
        icon: '🔥',
        name: '反击龙弹轰炸',
        shortTag: '必杀+55% · 攻+16%',
        desc: '专治难缠高抗怪：必杀 +55%、攻击 +16%、爆破再 +30%！',
        mods: { finisherPct: 55, rawPct: 16, shellPct: 30 },
      },
    ]
  ),

  heavy_bowgun: makeTree(
    'heavy_bowgun',
    { name: '龙热加特林流', tag: '机关龙弹·火力倾泻', color: '#f97316' },
    { name: '铁壁重盾流', tag: '自动架盾·站桩反轰', color: '#94a3b8' },
    { name: '圆环贯通流', tag: '蓄力重炮·超远穿甲', color: '#c084fc' },
    {
      icon: '🔥',
      name: '重型炮管',
      shortTag: '攻+6% · 龙热+20%',
      desc: '加厚重弩枪管：基础攻击 +6%，龙热积蓄 +20%。',
      mods: { rawPct: 6, gaugeGainPct: 20 },
    },
    [
      {
        icon: '💥',
        name: '机关龙弹风暴',
        shortTag: '龙热+40% · 扫射+50%',
        desc: '【龙热核心】极速点亮机关龙弹扫射：龙热充能 +40%、必杀 +50%、射速 +10%！',
        mods: { gaugeGainPct: 40, finisherPct: 50, speedPct: 10, signature: 'hbg_wyvernheart' },
      },
      {
        icon: '☄',
        name: '过载加特林奥义',
        shortTag: '攻+18% · 必杀再+45%',
        desc: '把荒野巨兽按在弹雨里摩擦：攻击 +18%、龙热扫射再 +45%、会心 +12%！',
        mods: { rawPct: 18, finisherPct: 45, critBonus: 12 },
      },
    ],
    [
      {
        icon: '🛡',
        name: '反击重盾模组',
        shortTag: '减伤+18% · 精防+18%',
        desc: '【重盾核心】移动堡垒自动架盾：减伤 18%、格挡触发 +18%、破位 +35%！',
        mods: { dmgReductionPct: 18, counterChanceBonus: 18, partBreakPct: 35, signature: 'hbg_counter_shield' },
      },
      {
        icon: '🏰',
        name: '要塞歼灭炮台',
        shortTag: '减伤+12% · 攻+18% · 吸血4%',
        desc: '硬吃历战必杀的终极重盾炮台：再减伤 12%、攻击 +18%、吸血 4%！',
        mods: { dmgReductionPct: 12, rawPct: 18, lifestealPct: 4 },
      },
    ],
    [
      {
        icon: '⚡',
        name: '铁虫丝圆环贯通',
        shortTag: '属性+28% · 会心+14%',
        desc: '【圆环核心】《曙光》经典圆环增幅贯通弹：属性 +28%、会心 +14%、伤口 +35%！',
        mods: { elemPct: 28, critBonus: 14, woundPct: 35, signature: 'hbg_setting_sun' },
      },
      {
        icon: '🐉',
        name: '穿星重炮狙击',
        shortTag: '攻+20% · 破位+40%',
        desc: '专克巨型怪与大金冠的超远程贯通狙杀：攻击 +20%、破位 +40%！',
        mods: { rawPct: 20, partBreakPct: 40, elemPct: 20 },
      },
    ]
  ),

  bow: makeTree(
    'bow',
    { name: '身躲刚射流', tag: '滑步箭斩·属性风暴', color: '#34d399' },
    { name: '千裂龙箭流', tag: '贯通龙箭·巨额狙杀', color: '#f2c97d' },
    { name: '飞翔瞪射流', tag: '滞空曲射·伤口晕控', color: '#38bdf8' },
    {
      icon: '🏹',
      name: '苍弓拉弦',
      shortTag: '会心+6% · 属性+8%',
      desc: '精进荒野弓术：会心 +6%，属性箭 +8%。',
      mods: { critBonus: 6, elemPct: 8 },
    },
    [
      {
        icon: '💨',
        name: '身躲箭斩刚射',
        shortTag: '滑步+22% · 属性+26%',
        desc: '【身躲核心】《曙光》招牌身躲滑步刚连射：滑步 +22%、射速 +12%、属性 +26%！',
        mods: { counterChanceBonus: 22, speedPct: 12, elemPct: 26, signature: 'bow_dodgebolt' },
      },
      {
        icon: '✨',
        name: '风神刚连射风暴',
        shortTag: '会心+16% · 属性+24%',
        desc: '水银泻地般的属性箭雨：会心 +16%、属性再 +24%、射速 +10%！',
        mods: { critBonus: 16, elemPct: 24, speedPct: 10 },
      },
    ],
    [
      {
        icon: '🐉',
        name: '贯通龙之箭强化',
        shortTag: '龙之箭+60% · 破位+35%',
        desc: '【龙箭核心】龙之箭蓄能 +35%、多段贯穿爆发 +60%、破位 +35%！',
        mods: { gaugeGainPct: 35, finisherPct: 60, partBreakPct: 35, signature: 'bow_dragon_piercer' },
      },
      {
        icon: '☄',
        name: '千裂贯星龙之箭',
        shortTag: '龙箭再+55% · 攻+18%',
        desc: '专克巨型怪的终极一箭：龙之箭再 +55%、攻击 +18%、会心 +12%！',
        mods: { finisherPct: 55, rawPct: 18, critBonus: 12 },
      },
    ],
    [
      {
        icon: '🦅',
        name: '飞翔瞪射曲射',
        shortTag: '伤口+40% · KO+40%',
        desc: '【飞翔核心】凌空向下三连箭雨：伤口积蓄 +40%、曲射气绝 +40%、减伤 12%！',
        mods: { woundPct: 40, koPct: 40, dmgReductionPct: 12, signature: 'bow_aerial_aim' },
      },
      {
        icon: '👑',
        name: '苍空箭雨处决',
        shortTag: '攻+16% · 必杀+45% · 吸血4%',
        desc: '攻防控一体的空中弓神：攻击 +16%、必杀 +45%、附带 4% 吸血！',
        mods: { rawPct: 16, finisherPct: 45, lifestealPct: 4 },
      },
    ]
  ),
};
