import type { ActiveCombatState, WeaponType } from '../../types/game';

export interface WeaponShowcaseMeta {
  accent: string;
  secondary: string;
  cutInBg: string;
  normalMotion: string;
  specialMotion: string;
  signatureTagline: string;
}

export const WEAPON_SHOWCASE: Record<WeaponType, WeaponShowcaseMeta> = {
  longsword: {
    accent: '#fb7185',
    secondary: '#fde047',
    cutInBg: 'linear-gradient(90deg, rgba(159,18,57,0.92), rgba(244,63,94,0.88), rgba(250,204,21,0.75))',
    normalMotion: 'animate-weapon-iai',
    specialMotion: 'animate-weapon-aerial',
    signatureTagline: '居合见切一闪 · 红刃登龙兜割',
  },
  greatsword: {
    accent: '#fbbf24',
    secondary: '#fb923c',
    cutInBg: 'linear-gradient(90deg, rgba(146,64,14,0.94), rgba(234,88,12,0.9), rgba(254,240,138,0.8))',
    normalMotion: 'animate-weapon-cleave',
    specialMotion: 'animate-weapon-cleave',
    signatureTagline: '三段蓄力霸体 · 真蓄力斩破甲核爆',
  },
  dual_blades: {
    accent: '#38bdf8',
    secondary: '#fb7185',
    cutInBg: 'linear-gradient(90deg, rgba(12,74,110,0.94), rgba(14,165,233,0.9), rgba(244,63,94,0.8))',
    normalMotion: 'animate-weapon-spin',
    specialMotion: 'animate-weapon-spin',
    signatureTagline: '蓝鬼人身法残影 · 八连交叉乱舞',
  },
  hammer: {
    accent: '#fb923c',
    secondary: '#fde047',
    cutInBg: 'linear-gradient(90deg, rgba(124,45,18,0.94), rgba(249,115,22,0.9), rgba(253,224,71,0.82))',
    normalMotion: 'animate-weapon-slam',
    specialMotion: 'animate-weapon-slam',
    signatureTagline: '浑身蓄力跃砸 · 碎颅气绝震荡波',
  },
  sns: {
    accent: '#34d399',
    secondary: '#facc15',
    cutInBg: 'linear-gradient(90deg, rgba(6,78,59,0.92), rgba(16,185,129,0.88), rgba(250,204,21,0.75))',
    normalMotion: 'animate-mh-lunge',
    specialMotion: 'animate-weapon-iai',
    signatureTagline: '精准盾反硬刚 · 旋风刈精准突击',
  },
  insect_glaive: {
    accent: '#2dd4bf',
    secondary: '#a7f3d0',
    cutInBg: 'linear-gradient(90deg, rgba(17,94,89,0.94), rgba(20,184,166,0.9), rgba(110,231,183,0.82))',
    normalMotion: 'animate-weapon-aerial',
    specialMotion: 'animate-weapon-aerial',
    signatureTagline: '红白橙三灯环绕 · 飞天螺旋龙卷斩',
  },
  hunting_horn: {
    accent: '#e879f9',
    secondary: '#fde047',
    cutInBg: 'linear-gradient(90deg, rgba(112,26,117,0.94), rgba(217,70,239,0.88), rgba(253,224,71,0.8))',
    normalMotion: 'animate-weapon-slam',
    specialMotion: 'animate-weapon-slam',
    signatureTagline: '响玉战歌旋律 · 音爆共鸣全队增幅',
  },
  lance: {
    accent: '#60a5fa',
    secondary: '#e0f2fe',
    cutInBg: 'linear-gradient(90deg, rgba(30,58,138,0.94), rgba(37,99,235,0.9), rgba(186,230,253,0.82))',
    normalMotion: 'animate-weapon-thrust',
    specialMotion: 'animate-weapon-thrust',
    signatureTagline: '铁壁精准格挡 · 音爆三连贯穿突刺',
  },
  gunlance: {
    accent: '#f97316',
    secondary: '#fef08a',
    cutInBg: 'linear-gradient(90deg, rgba(154,52,18,0.95), rgba(234,88,12,0.92), rgba(254,240,138,0.85))',
    normalMotion: 'animate-weapon-recoil',
    specialMotion: 'animate-weapon-recoil',
    signatureTagline: '无视肉质全弹发射 · 炙热龙击炮轰炸',
  },
  switch_axe: {
    accent: '#c084fc',
    secondary: '#fb923c',
    cutInBg: 'linear-gradient(90deg, rgba(88,28,135,0.94), rgba(168,85,247,0.9), rgba(251,146,60,0.82))',
    normalMotion: 'animate-weapon-cleave',
    specialMotion: 'animate-weapon-cleave',
    signatureTagline: '剑斧疾速变形 · 高出力属性解放爆破',
  },
  charge_blade: {
    accent: '#f59e0b',
    secondary: '#fb7185',
    cutInBg: 'linear-gradient(90deg, rgba(136,19,55,0.94), rgba(217,119,6,0.92), rgba(254,240,138,0.85))',
    normalMotion: 'animate-weapon-cleave',
    specialMotion: 'animate-weapon-cleave',
    signatureTagline: '红盾满瓶充能 · 超高出力五段瓶爆',
  },
  light_bowgun: {
    accent: '#38bdf8',
    secondary: '#fef08a',
    cutInBg: 'linear-gradient(90deg, rgba(7,89,133,0.92), rgba(2,132,199,0.88), rgba(254,240,138,0.78))',
    normalMotion: 'animate-weapon-recoil',
    specialMotion: 'animate-weapon-recoil',
    signatureTagline: '灵巧滑步游击 · 集中速射连发弹幕',
  },
  heavy_bowgun: {
    accent: '#fb923c',
    secondary: '#38bdf8',
    cutInBg: 'linear-gradient(90deg, rgba(124,45,18,0.94), rgba(234,88,12,0.92), rgba(125,211,252,0.82))',
    normalMotion: 'animate-weapon-recoil',
    specialMotion: 'animate-weapon-recoil',
    signatureTagline: '重盾炮台压制 · 龙热机关龙弹加特林',
  },
  bow: {
    accent: '#4ade80',
    secondary: '#fde047',
    cutInBg: 'linear-gradient(90deg, rgba(20,83,45,0.94), rgba(22,163,74,0.9), rgba(253,224,71,0.84))',
    normalMotion: 'animate-weapon-recoil',
    specialMotion: 'animate-weapon-recoil',
    signatureTagline: '刚射滑步追击 · 满弦龙之箭贯通光束',
  },
};

export function weaponAttackAnimClass(type: WeaponType, isSpecial: boolean, moveLabel?: string): string {
  if (type === 'longsword' && moveLabel?.includes('居合')) return 'animate-weapon-iai';
  const meta = WEAPON_SHOWCASE[type];
  return isSpecial ? meta.specialMotion : meta.normalMotion;
}

/** Live weapon-specific aura rendered right around the hunter portrait during combat! */
export function HunterWeaponAura({
  weaponType,
  combat,
}: {
  weaponType: WeaponType;
  combat: ActiveCombatState;
}) {
  const stage = combat.weaponStage;
  const buff = combat.weaponSpecialBuffMs > 0;

  if (weaponType === 'longsword' && stage > 0) {
    const colors = ['', 'rgba(248,250,252,0.65)', 'rgba(250,204,21,0.75)', 'rgba(244,63,94,0.9)'];
    return (
      <div
        className="pointer-events-none absolute -inset-1 rounded-2xl z-10 animate-pulse"
        style={{
          boxShadow: `0 0 ${stage === 3 ? 18 : 10}px ${colors[stage]}, inset 0 0 ${stage === 3 ? 12 : 6}px ${colors[stage]}`,
        }}
      />
    );
  }

  if (weaponType === 'insect_glaive') {
    const orbs = [
      { active: stage >= 1, color: '#fb7185', pos: '-top-2 left-1' },
      { active: stage >= 2, color: '#f8fafc', pos: '-top-3 left-1/2 -translate-x-1/2' },
      { active: stage >= 3, color: '#fb923c', pos: '-top-2 right-1' },
    ];
    return (
      <div className="pointer-events-none absolute inset-0 z-20">
        {Boolean(combat.aerialStacks || combat.powder) && (
          <span className="absolute top-1 left-1 rounded bg-black/80 px-1 text-[9px] text-teal-200 tabular-nums">
            {combat.aerialStacks ? '升虫 ' + combat.aerialStacks : ''}
            {combat.powder ? ' 粉尘 ' + combat.powder : ''}
          </span>
        )}
        {orbs.map((o, idx) => (
          <span
            key={idx}
            className={`absolute ${o.pos} w-2.5 h-2.5 rounded-full border border-black/50 transition-all ${
              o.active ? 'animate-orb-float opacity-100' : 'opacity-20'
            }`}
            style={{
              backgroundColor: o.color,
              boxShadow: o.active ? `0 0 8px ${o.color}` : undefined,
              animationDelay: `${idx * 0.35}s`,
            }}
          />
        ))}
      </div>
    );
  }

  if (weaponType === 'dual_blades' && stage > 0) {
    const color = buff ? 'rgba(56,189,248,0.9)' : 'rgba(244,63,94,0.78)';
    return (
      <div
        className="pointer-events-none absolute -inset-1 rounded-2xl z-10 animate-pulse"
        style={{ boxShadow: `0 0 16px ${color}, inset 0 0 10px ${color}` }}
      />
    );
  }

  if (weaponType === 'charge_blade' && (stage > 0 || buff)) {
    return (
      <div className="pointer-events-none absolute -top-2.5 inset-x-0 z-20 flex items-center justify-center gap-0.5">
        {buff && (
          <span className="px-1 py-[0.5px] rounded bg-rose-600/90 text-[7px] font-black text-amber-100 shadow-[0_0_8px_#f43f5e]">
            红盾
          </span>
        )}
        {Array.from({ length: 5 }).map((_, i) => (
          <span
            key={i}
            className={`w-1.5 h-2 rounded-[1px] ${i < stage ? 'bg-amber-300 shadow-[0_0_5px_#fbbf24]' : 'bg-white/15'}`}
          />
        ))}
      </div>
    );
  }

  if (weaponType === 'hunting_horn' && buff) {
    return (
      <div className="pointer-events-none absolute -top-3 inset-x-0 z-20 flex items-center justify-around text-[11px] font-black text-fuchsia-300 drop-shadow-[0_0_6px_#e879f9]">
        <span className="animate-orb-float">♪</span>
        <span className="animate-orb-float" style={{ animationDelay: '0.4s' }}>♫</span>
      </div>
    );
  }

  if ((weaponType === 'greatsword' || weaponType === 'hammer') && stage > 0) {
    const intensity = stage >= 2 ? 'rgba(251,146,60,0.92)' : 'rgba(250,204,21,0.65)';
    return (
      <div
        className="pointer-events-none absolute -inset-1 rounded-2xl z-10 animate-pulse"
        style={{ boxShadow: `0 0 ${stage >= 2 ? 18 : 10}px ${intensity}` }}
      />
    );
  }

  if (weaponType === 'heavy_bowgun' && stage > 0) {
    return (
      <div
        className="pointer-events-none absolute -inset-1 rounded-2xl z-10 animate-pulse"
        style={{ boxShadow: '0 0 18px rgba(249,115,22,0.92), inset 0 0 10px rgba(254,240,138,0.6)' }}
      />
    );
  }

  if (weaponType === 'switch_axe' && stage > 0) {
    return (
      <div
        className="pointer-events-none absolute -inset-1 rounded-2xl z-10 animate-pulse"
        style={{ boxShadow: '0 0 14px rgba(192,132,252,0.85)' }}
      />
    );
  }

  if (weaponType === 'lance' && buff) {
    return (
      <div
        className="pointer-events-none absolute -inset-1 rounded-2xl z-10 animate-pulse"
        style={{ boxShadow: '0 0 14px rgba(96,165,250,0.9)' }}
      />
    );
  }

  if (weaponType === 'bow' && stage >= 3) {
    return (
      <div
        className="pointer-events-none absolute -inset-1 rounded-2xl z-10 animate-pulse"
        style={{ boxShadow: '0 0 14px rgba(74,222,128,0.85)' }}
      />
    );
  }

  return null;
}

/** Anime-style skewed Cut-In Ribbon on signature moves & weapon counters */
export function WeaponCutInBanner({
  weaponType,
  moveName,
}: {
  weaponType: WeaponType;
  moveName: string;
}) {
  const meta = WEAPON_SHOWCASE[weaponType];
  return (
    <div className="pointer-events-none absolute top-9 left-3 right-3 z-25 flex justify-center">
      <div
        className="animate-cutin-slide px-3 py-1 rounded-lg border border-white/45 shadow-[0_4px_20px_rgba(0,0,0,0.75)] flex items-center gap-1.5"
        style={{ background: meta.cutInBg }}
      >
        <span className="w-1.5 h-3.5 rounded-full bg-white/90 shrink-0" />
        <span className="text-[11px] font-black tracking-wide text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] whitespace-nowrap">
          {moveName}
        </span>
        <span className="w-4 h-[2px] bg-white/75 rounded-full shrink-0" />
      </div>
    </div>
  );
}

/** Full-Stage Cross-Battlefield Weapon VFX (beams, Gatling hailstorm, SAED phial line, Wyvern's Fire, Echo waves) */
export function StageWideWeaponVfx({
  id,
  weaponType,
  isSpecial,
}: {
  id: string;
  weaponType: WeaponType;
  isSpecial: boolean;
}) {
  if (weaponType === 'bow' && isSpecial) {
    // 龙之箭：横贯全屏的翠金螺旋贯通光束！
    return (
      <svg key={id} viewBox="0 0 400 184" className="animate-beam-pierce pointer-events-none absolute inset-0 w-full h-full z-25">
        <defs>
          <linearGradient id="dpBeam" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#fde047" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#4ade80" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="1" />
          </linearGradient>
        </defs>
        <line x1="150" y1="112" x2="395" y2="104" stroke="#4ade80" strokeWidth="14" strokeOpacity="0.35" strokeLinecap="round" />
        <line x1="150" y1="112" x2="395" y2="104" stroke="url(#dpBeam)" strokeWidth="5.5" strokeLinecap="round" />
        <ellipse cx="220" cy="110" rx="5" ry="18" fill="none" stroke="#fef08a" strokeWidth="2" />
        <ellipse cx="275" cy="108" rx="6" ry="22" fill="none" stroke="#86efac" strokeWidth="2" />
        <ellipse cx="330" cy="106" rx="7" ry="26" fill="none" stroke="#ffffff" strokeWidth="2.5" />
      </svg>
    );
  }

  if (weaponType === 'heavy_bowgun') {
    // 重弩：龙热机关龙弹加特林金色火链弹幕！
    return (
      <svg key={id} viewBox="0 0 400 184" className="animate-vfx-burst pointer-events-none absolute inset-0 w-full h-full z-25">
        <g strokeLinecap="round">
          <line x1="155" y1="112" x2="328" y2="96" stroke="#fde047" strokeWidth={isSpecial ? 3.5 : 2.5} strokeDasharray="16 8" />
          <line x1="158" y1="118" x2="342" y2="112" stroke="#fb923c" strokeWidth={isSpecial ? 4 : 2.5} strokeDasharray="12 7" />
          {isSpecial && (
            <>
              <line x1="154" y1="106" x2="336" y2="86" stroke="#ffffff" strokeWidth="2.5" strokeDasharray="10 6" />
              <line x1="160" y1="122" x2="346" y2="124" stroke="#f97316" strokeWidth="3.5" strokeDasharray="14 6" />
              <circle cx="156" cy="114" r="10" fill="#fef08a" fillOpacity="0.85" />
              <circle cx="336" cy="106" r="18" fill="#fb923c" fillOpacity="0.55" />
              <circle cx="344" cy="96" r="10" fill="#fef08a" fillOpacity="0.85" />
            </>
          )}
        </g>
      </svg>
    );
  }

  if (weaponType === 'light_bowgun') {
    // 轻弩：集中速射苍蓝连发曳光弹幕
    return (
      <svg key={id} viewBox="0 0 400 184" className="animate-vfx-burst pointer-events-none absolute inset-0 w-full h-full z-25">
        <line x1="158" y1="114" x2="332" y2="104" stroke="#7dd3fc" strokeWidth="2.5" strokeDasharray="12 10" strokeLinecap="round" />
        {isSpecial && (
          <>
            <line x1="162" y1="106" x2="338" y2="92" stroke="#fef08a" strokeWidth="3" strokeDasharray="14 8" strokeLinecap="round" />
            <line x1="162" y1="122" x2="338" y2="118" stroke="#38bdf8" strokeWidth="3" strokeDasharray="14 8" strokeLinecap="round" />
            <circle cx="334" cy="104" r="14" fill="#7dd3fc" fillOpacity="0.6" />
          </>
        )}
      </svg>
    );
  }

  if (weaponType === 'gunlance' && isSpecial) {
    // 铳枪：龙击炮高热炽焰冲击锥！
    return (
      <svg key={id} viewBox="0 0 400 184" className="animate-beam-pierce pointer-events-none absolute inset-0 w-full h-full z-25">
        <polygon points="158,116 368,68 378,146" fill="#f97316" fillOpacity="0.48" />
        <polygon points="164,116 355,86 362,136" fill="#fef08a" fillOpacity="0.82" />
        <circle cx="348" cy="110" r="24" fill="#fb923c" fillOpacity="0.55" />
        <circle cx="348" cy="110" r="12" fill="#ffffff" fillOpacity="0.88" />
      </svg>
    );
  }

  if (weaponType === 'charge_blade' && isSpecial) {
    // 盾斧：超高出力属性解放斩（SAED）—— 五道喷发能量瓶光柱！
    return (
      <svg key={id} viewBox="0 0 400 184" className="animate-vfx-burst pointer-events-none absolute inset-0 w-full h-full z-25">
        {[220, 255, 290, 325, 360].map((cx, i) => (
          <g key={cx}>
            <polygon
              points={`${cx - 10},152 ${cx},62 ${cx + 10},152`}
              fill={i % 2 === 0 ? '#f59e0b' : '#fb7185'}
              fillOpacity="0.72"
            />
            <polygon
              points={`${cx - 4},152 ${cx},82 ${cx + 4},152`}
              fill="#fef9c3"
              fillOpacity="0.92"
            />
            <ellipse cx={cx} cy="150" rx="14" ry="4" fill="#fde047" fillOpacity="0.65" />
          </g>
        ))}
      </svg>
    );
  }

  if (weaponType === 'hunting_horn' && isSpecial) {
    // 狩猎笛：响玉演奏全屏声波共鸣！
    return (
      <svg key={id} viewBox="0 0 400 184" className="animate-vfx-burst pointer-events-none absolute inset-0 w-full h-full z-25">
        <circle cx="150" cy="112" r="45" fill="none" stroke="#e879f9" strokeWidth="3.5" strokeOpacity="0.85" />
        <circle cx="150" cy="112" r="95" fill="none" stroke="#fde047" strokeWidth="3" strokeDasharray="10 6" strokeOpacity="0.75" />
        <circle cx="150" cy="112" r="165" fill="none" stroke="#f0abfc" strokeWidth="2.5" strokeOpacity="0.55" />
        <text x="235" y="76" fill="#fde047" fontSize="18" fontWeight="900">♪</text>
        <text x="285" y="96" fill="#f0abfc" fontSize="22" fontWeight="900">♫</text>
        <text x="325" y="72" fill="#fde047" fontSize="16" fontWeight="900">♪</text>
      </svg>
    );
  }

  return null;
}

/** Monster-local high-craft SVG impact VFX tailored for each of the 14 weapons! */
export function MonsterWeaponImpactVfx({
  id,
  weaponType,
  isSpecial,
  isFlayer,
  moveLabel,
}: {
  id: string;
  weaponType: WeaponType;
  isSpecial: boolean;
  isFlayer: boolean;
  moveLabel?: string;
}) {
  if (isFlayer) {
    return (
      <svg key={id} viewBox="0 0 100 100" className="animate-vfx-burst pointer-events-none absolute inset-0 w-full h-full z-20">
        <circle cx="50" cy="50" r="32" fill="none" stroke="#d8b4fe" strokeWidth="5" strokeDasharray="8 5" />
        <circle cx="50" cy="50" r="16" fill="#c084fc" fillOpacity="0.55" />
        <path d="M22 22 L78 78 M78 22 L22 78" stroke="#f3e8ff" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    );
  }

  switch (weaponType) {
    case 'longsword':
      if (moveLabel?.includes('居合')) {
        // 居合见切：极细银红一闪横斩！
        return (
          <svg key={id} viewBox="0 0 100 100" className="animate-vfx-burst pointer-events-none absolute inset-0 w-full h-full z-20">
            <line x1="-12" y1="54" x2="112" y2="42" stroke="#f43f5e" strokeWidth="9" strokeOpacity="0.55" strokeLinecap="round" />
            <line x1="-12" y1="54" x2="112" y2="42" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
            <circle cx="50" cy="48" r="14" fill="#ffe4e6" fillOpacity="0.7" />
          </svg>
        );
      }
      if (isSpecial) {
        // 气刃兜割·登龙：五道绯红金光裁决斩裂！
        return (
          <svg key={id} viewBox="0 0 100 100" className="animate-vfx-burst pointer-events-none absolute inset-0 w-full h-full z-20">
            <g strokeLinecap="round">
              <line x1="20" y1="8" x2="36" y2="92" stroke="#f43f5e" strokeWidth="5.5" />
              <line x1="40" y1="4" x2="54" y2="96" stroke="#fde047" strokeWidth="6.5" />
              <line x1="60" y1="8" x2="74" y2="92" stroke="#f43f5e" strokeWidth="5.5" />
              <line x1="12" y1="30" x2="88" y2="68" stroke="#ffffff" strokeWidth="3.5" />
              <line x1="86" y1="24" x2="16" y2="74" stroke="#fda4af" strokeWidth="4" />
            </g>
          </svg>
        );
      }
      return (
        <svg key={id} viewBox="0 0 100 100" className="animate-slash-flash pointer-events-none absolute inset-0 w-full h-full z-20">
          <path d="M12 76 Q48 16 90 22" fill="none" stroke="#fb7185" strokeWidth="5" strokeLinecap="round" />
          <path d="M18 74 Q50 22 86 26" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'greatsword':
      // 大剑：熔金巨弧劈斩 + 真蓄地裂震击！
      return (
        <svg key={id} viewBox="0 0 100 100" className="animate-vfx-burst pointer-events-none absolute inset-0 w-full h-full z-20">
          <path
            d="M52 2 Q84 44 50 96"
            fill="none"
            stroke={isSpecial ? '#f97316' : '#fbbf24'}
            strokeWidth={isSpecial ? 13 : 8}
            strokeLinecap="round"
            strokeOpacity="0.85"
          />
          <path
            d="M52 6 Q78 44 50 92"
            fill="none"
            stroke="#fffbeb"
            strokeWidth={isSpecial ? 5 : 3}
            strokeLinecap="round"
          />
          {isSpecial && (
            <>
              <ellipse cx="50" cy="88" rx="38" ry="9" fill="none" stroke="#fde047" strokeWidth="3.5" />
              <path d="M16 84 L38 72 M84 84 L62 72 M50 56 L22 36 M50 56 L78 36" stroke="#fef08a" strokeWidth="3" strokeLinecap="round" />
            </>
          )}
        </svg>
      );

    case 'dual_blades':
      // 双剑：蓝红疾风交叉八连斩！
      return (
        <svg key={id} viewBox="0 0 100 100" className="animate-vfx-burst pointer-events-none absolute inset-0 w-full h-full z-20">
          <g strokeLinecap="round">
            <line x1="14" y1="20" x2="86" y2="80" stroke="#38bdf8" strokeWidth="4.5" />
            <line x1="86" y1="20" x2="14" y2="80" stroke="#fb7185" strokeWidth="4.5" />
            {isSpecial && (
              <>
                <line x1="28" y1="8" x2="72" y2="92" stroke="#e0f2fe" strokeWidth="3.5" />
                <line x1="72" y1="8" x2="28" y2="92" stroke="#fda4af" strokeWidth="3.5" />
                <line x1="8" y1="50" x2="92" y2="50" stroke="#38bdf8" strokeWidth="4" />
                <circle cx="50" cy="50" r="24" fill="none" stroke="#7dd3fc" strokeWidth="2.5" strokeDasharray="6 4" />
              </>
            )}
          </g>
        </svg>
      );

    case 'hammer':
      // 大锤：碎颅同心冲击波 + KO 金星！
      return (
        <svg key={id} viewBox="0 0 100 100" className="animate-vfx-burst pointer-events-none absolute inset-0 w-full h-full z-20">
          <circle cx="50" cy="48" r={isSpecial ? 36 : 24} fill="none" stroke="#f97316" strokeWidth={isSpecial ? 6 : 4.5} />
          <circle cx="50" cy="48" r={isSpecial ? 22 : 12} fill="#fde047" fillOpacity="0.6" />
          {isSpecial && (
            <path
              d="M50 8 L54 34 L80 24 L62 46 L86 64 L58 58 L54 88 L44 60 L16 68 L38 46 L18 24 L44 34 Z"
              fill="#fef08a"
              fillOpacity="0.88"
            />
          )}
        </svg>
      );

    case 'insect_glaive':
      // 操虫棍：苍翠双螺旋龙卷 + 猎虫光轨！
      return (
        <svg key={id} viewBox="0 0 100 100" className="animate-vfx-burst pointer-events-none absolute inset-0 w-full h-full z-20">
          <path
            d="M20 88 C6 60, 94 58, 78 28 C66 8, 28 16, 46 46"
            fill="none"
            stroke="#2dd4bf"
            strokeWidth={isSpecial ? 6.5 : 4.5}
            strokeLinecap="round"
          />
          <path
            d="M80 86 C94 58, 8 54, 24 22 C36 6, 72 16, 54 48"
            fill="none"
            stroke="#a7f3d0"
            strokeWidth={isSpecial ? 5 : 3}
            strokeLinecap="round"
          />
          {isSpecial && (
            <>
              <circle cx="48" cy="46" r="14" fill="#5eead4" fillOpacity="0.6" />
              <circle cx="24" cy="24" r="5" fill="#fb7185" />
              <circle cx="78" cy="26" r="5" fill="#fb923c" />
            </>
          )}
        </svg>
      );

    case 'lance':
      // 长枪：三道苍蓝音爆贯穿突刺锥！
      return (
        <svg key={id} viewBox="0 0 100 100" className="animate-vfx-burst pointer-events-none absolute inset-0 w-full h-full z-20">
          <polygon points="4,46 86,34 86,52" fill="#38bdf8" fillOpacity="0.72" />
          <polygon points="10,46 92,40 92,48" fill="#ffffff" fillOpacity="0.92" />
          {isSpecial && (
            <>
              <polygon points="8,26 84,18 84,30" fill="#93c5fd" fillOpacity="0.75" />
              <polygon points="8,68 84,60 84,74" fill="#60a5fa" fillOpacity="0.75" />
              <ellipse cx="64" cy="46" rx="8" ry="26" fill="none" stroke="#e0f2fe" strokeWidth="3" />
            </>
          )}
        </svg>
      );

    case 'switch_axe':
      // 斩斧：紫焰电弧属性解放终结！
      return (
        <svg key={id} viewBox="0 0 100 100" className="animate-vfx-burst pointer-events-none absolute inset-0 w-full h-full z-20">
          <circle cx="50" cy="50" r={isSpecial ? 34 : 20} fill="#a855f7" fillOpacity={isSpecial ? 0.42 : 0.28} />
          <polyline points="14,76 38,48 30,44 66,18 56,48 86,26 52,82" fill="none" stroke="#fb923c" strokeWidth={isSpecial ? 5 : 3.5} strokeLinejoin="round" />
          <polyline points="20,26 48,46 42,56 80,76" fill="none" stroke="#f3e8ff" strokeWidth="3" strokeLinejoin="round" />
        </svg>
      );

    case 'sns':
      // 单手剑：翠金精准盾击环 + 上挑三连弧
      return (
        <svg key={id} viewBox="0 0 100 100" className="animate-vfx-burst pointer-events-none absolute inset-0 w-full h-full z-20">
          <path d="M16 78 Q46 30 86 20" fill="none" stroke="#34d399" strokeWidth="5.5" strokeLinecap="round" />
          {isSpecial && (
            <>
              <path d="M22 86 Q54 44 90 36" fill="none" stroke="#fde047" strokeWidth="4.5" strokeLinecap="round" />
              <circle cx="48" cy="52" r="22" fill="none" stroke="#a7f3d0" strokeWidth="3.5" />
            </>
          )}
        </svg>
      );

    default:
      // 盾斧 / 铳枪 / 狩猎笛 / 弓 / 轻重弩（与全屏 StageWideWeaponVfx 配合的局部爆点）
      return (
        <svg key={id} viewBox="0 0 100 100" className="animate-vfx-burst pointer-events-none absolute inset-0 w-full h-full z-20">
          <circle
            cx="50"
            cy="50"
            r={isSpecial ? 30 : 18}
            fill={WEAPON_SHOWCASE[weaponType].accent}
            fillOpacity={isSpecial ? 0.45 : 0.25}
          />
          <circle
            cx="50"
            cy="50"
            r={isSpecial ? 22 : 12}
            fill="none"
            stroke={WEAPON_SHOWCASE[weaponType].secondary}
            strokeWidth={isSpecial ? 4.5 : 3}
          />
        </svg>
      );
  }
}
