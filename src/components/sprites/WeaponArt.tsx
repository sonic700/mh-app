import type { ElementType, WeaponDefinition } from '../../types/game';
import type { Finish } from '../../data/equipmentVisuals';

const ELEM_GLOW: Record<ElementType, string> = {
  none: '#f2c97d',
  fire: '#ff6b3d',
  water: '#38bdf8',
  thunder: '#facc15',
  ice: '#7dd3fc',
  dragon: '#c084fc',
};

interface WeaponArtProps {
  weapon: WeaponDefinition;
  finish: Finish;
  enhance: number;
}

/**
 * High-craft 14-class Monster Hunter Wilds equipped weapon artwork composited directly
 * onto the hunter character model, dynamically reflecting weapon class, monster series
 * finish palette, elemental energy glow, High Rank sheen, and enhancement level (+1..+5).
 */
export function WeaponArt({ weapon, finish, enhance }: WeaponArtProps) {
  const { base, light, trim } = finish;
  const glow = weapon.element !== 'none' ? ELEM_GLOW[weapon.element] : trim;
  const isHigh = weapon.rank === 'high';
  const stroke = '#0b0c10';
  const dropFilter =
    enhance > 0 || isHigh
      ? `drop-shadow(0 3px 6px rgba(0,0,0,0.92)) drop-shadow(0 0 ${4 + enhance * 2}px ${glow})`
      : 'drop-shadow(0 3px 6px rgba(0,0,0,0.92))';

  return (
    <svg
      viewBox="0 0 120 120"
      className="hunter-weapon-art"
      data-weapon-type={weapon.type}
      data-weapon-series={weapon.series}
      data-weapon-rank={weapon.rank}
      style={{ filter: dropFilter }}
      aria-hidden="true"
    >
      {/* Subtle dark backdrop halo behind weapon so it cleanly overrides static portrait blade */}
      <ellipse cx="64" cy="60" rx="44" ry="44" fill="rgba(10,12,16,0.34)" />

      {weapon.type === 'greatsword' && (
        <g stroke={stroke} strokeWidth="2.2" strokeLinejoin="round">
          {/* Pommel & grip */}
          <path d="M16 102 L36 82" stroke="#4a3728" strokeWidth="6.5" strokeLinecap="round" />
          <circle cx="15" cy="103" r="4.5" fill={trim} />
          {/* Heavy winged crossguard */}
          <path d="M26 70 L50 94 L44 98 L22 76 Z" fill={trim} />
          {/* Colossal broad cleaver blade */}
          <path d="M36 80 L92 14 L109 12 L106 32 L50 92 Z" fill={base} />
          {/* Gleaming cutting edge */}
          <path d="M46 86 L104 28 L109 12 L96 18 L40 80 Z" fill={light} />
          {/* Serrated monster-ridge spine */}
          <path d="M48 64 L54 48 L64 52 L72 34 L82 38 L92 16" fill="none" stroke={trim} strokeWidth="3.2" strokeLinecap="round" />
          {/* Elemental rune fuller */}
          <line x1="48" y1="74" x2="94" y2="26" stroke={glow} strokeWidth="2.6" strokeLinecap="round" />
        </g>
      )}

      {weapon.type === 'longsword' && (
        <g stroke={stroke} strokeWidth="2" strokeLinejoin="round">
          {/* Long tsuka handle */}
          <path d="M14 106 L38 82" stroke="#2c2420" strokeWidth="5.5" strokeLinecap="round" />
          <path d="M18 102 L34 86" stroke={trim} strokeWidth="2" strokeDasharray="3 3" />
          {/* Crimson/gold tassel */}
          <path d="M14 106 Q8 112 12 117" fill="none" stroke={glow} strokeWidth="2.4" strokeLinecap="round" />
          {/* Ornate tsuba */}
          <ellipse cx="39" cy="81" rx="8" ry="4" transform="rotate(-45 39 81)" fill={trim} />
          {/* Sweeping curved katana blade */}
          <path d="M40 78 Q72 48 108 10 Q112 16 105 24 Q72 58 45 83 Z" fill={base} />
          <path d="M44 81 Q73 55 106 20 Q110 15 108 10 Q75 50 41 79 Z" fill={light} />
          <path d="M48 75 Q76 49 104 17" fill="none" stroke={glow} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}

      {weapon.type === 'sns' && (
        <g stroke={stroke} strokeWidth="2.2" strokeLinejoin="round">
          {/* Compact Sword */}
          <path d="M24 96 L40 80" stroke="#4a3728" strokeWidth="5.5" strokeLinecap="round" />
          <path d="M32 72 L48 88" stroke={trim} strokeWidth="5" strokeLinecap="round" />
          <path d="M39 77 L82 20 L92 18 L89 30 L46 83 Z" fill={base} />
          <path d="M44 81 L88 28 L92 18 L41 78 Z" fill={light} />
          <line x1="46" y1="74" x2="84" y2="26" stroke={glow} strokeWidth="2" strokeLinecap="round" />
          {/* Crested Heater Shield */}
          <path d="M62 56 L102 52 L100 84 Q82 106 62 90 Z" fill={base} />
          <path d="M68 61 L96 58 L95 81 Q82 97 68 86 Z" fill={light} fillOpacity="0.45" />
          <path d="M82 62 L90 74 L82 88 L74 74 Z" fill={trim} />
          <circle cx="82" cy="74" r="3.5" fill={glow} stroke="none" />
        </g>
      )}

      {weapon.type === 'dual_blades' && (
        <g stroke={stroke} strokeWidth="2" strokeLinejoin="round">
          {/* Blade 1 (bottom-left to top-right) */}
          <path d="M18 96 L34 80" stroke="#3c2c22" strokeWidth="5" strokeLinecap="round" />
          <path d="M32 78 Q60 44 102 18 Q98 34 70 60 L38 84 Z" fill={base} />
          <path d="M36 81 Q66 54 100 22 Q64 46 33 78 Z" fill={light} />
          <path d="M42 74 Q70 48 96 24" fill="none" stroke={glow} strokeWidth="2" strokeLinecap="round" />
          {/* Blade 2 (top-left to bottom-right crossed!) */}
          <path d="M100 96 L84 80" stroke="#3c2c22" strokeWidth="5" strokeLinecap="round" />
          <path d="M86 78 Q58 44 18 18 Q22 34 50 60 L80 84 Z" fill={base} />
          <path d="M82 81 Q52 54 20 22 Q56 46 85 78 Z" fill={light} />
          <path d="M76 74 Q48 48 24 24" fill="none" stroke={trim} strokeWidth="2" strokeLinecap="round" />
          {/* Twin crossguards */}
          <circle cx="35" cy="80" r="4.5" fill={trim} />
          <circle cx="83" cy="80" r="4.5" fill={trim} />
        </g>
      )}

      {weapon.type === 'hammer' && (
        <g stroke={stroke} strokeWidth="2.3" strokeLinejoin="round">
          {/* Heavy shaft */}
          <path d="M22 106 L72 54" stroke="#4a3728" strokeWidth="7" strokeLinecap="round" />
          <path d="M26 102 L44 83" stroke={trim} strokeWidth="2.5" strokeDasharray="4 4" />
          {/* Massive sculpted monster hammerhead */}
          <path d="M48 26 L78 12 L106 38 L94 68 L64 78 L42 54 Z" fill={base} />
          <path d="M54 30 L78 18 L99 38 L88 60 L66 68 Z" fill={light} fillOpacity="0.6" />
          {/* Heavy spikes & impact band */}
          <polygon points="78,12 90,6 92,24" fill={trim} />
          <polygon points="106,38 114,48 98,52" fill={trim} />
          <polygon points="48,26 38,20 46,38" fill={trim} />
          <path d="M58 22 L98 60" stroke={trim} strokeWidth="4.5" />
          <circle cx="75" cy="44" r="7" fill={glow} />
        </g>
      )}

      {weapon.type === 'hunting_horn' && (
        <g stroke={stroke} strokeWidth="2.2" strokeLinejoin="round">
          {/* Resonant shaft */}
          <path d="M18 106 L68 56" stroke="#4f3928" strokeWidth="6.5" strokeLinecap="round" />
          {/* Flared horn body & acoustic bell */}
          <path d="M56 54 Q66 24 94 14 Q112 28 106 54 Q92 74 66 68 Z" fill={base} />
          <ellipse cx="90" cy="36" rx="14" ry="18" transform="rotate(-32 90 36)" fill={light} fillOpacity="0.7" />
          <ellipse cx="90" cy="36" rx="7" ry="10" transform="rotate(-32 90 36)" fill="#18131d" />
          <circle cx="90" cy="36" r="4" fill={glow} stroke="none" />
          {/* Decorative horn ribs & floating music note */}
          <path d="M62 46 L78 62 M70 36 L88 54" stroke={trim} strokeWidth="2.5" />
          <text x="26" y="38" fill={glow} fontSize="18" fontWeight="900" stroke="none">♪</text>
          <text x="42" y="24" fill={trim} fontSize="15" fontWeight="900" stroke="none">♫</text>
        </g>
      )}

      {weapon.type === 'lance' && (
        <g stroke={stroke} strokeWidth="2.2" strokeLinejoin="round">
          {/* Massive Fortress Tower Shield */}
          <path d="M18 46 L52 38 L58 84 L38 106 L16 88 Z" fill={base} />
          <path d="M24 51 L48 45 L52 80 L38 97 L23 84 Z" fill={light} fillOpacity="0.45" />
          <path d="M36 52 L44 72 L36 90 L28 72 Z" fill={trim} />
          {/* Towering Conical Jousting Lance */}
          <path d="M40 100 L54 84" stroke="#4a3728" strokeWidth="6" strokeLinecap="round" />
          <polygon points="48,74 108,10 68,90" fill={base} />
          <polygon points="56,78 108,10 66,86" fill={light} />
          {/* Spiral lance grooves */}
          <path d="M58 68 L74 74 M68 54 L82 60 M80 40 L90 45" stroke={trim} strokeWidth="2.4" />
          <line x1="56" y1="76" x2="102" y2="18" stroke={glow} strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {weapon.type === 'gunlance' && (
        <g stroke={stroke} strokeWidth="2.2" strokeLinejoin="round">
          {/* Armored Tower Shield */}
          <path d="M16 48 L48 42 L54 86 L34 106 L14 88 Z" fill={base} />
          <path d="M22 54 L44 49 L48 82 L34 97 L20 84 Z" fill={trim} fillOpacity="0.45" />
          {/* Heavy Gunlance Barrel + Bayonet */}
          <path d="M38 98 L54 82" stroke="#3b2f28" strokeWidth="7" strokeLinecap="round" />
          <polygon points="48,74 96,20 108,32 62,86" fill={base} />
          <polygon points="74,44 106,12 108,32 82,54" fill={light} />
          {/* Glowing Wyvern's Fire thermal vents */}
          <circle cx="64" cy="70" r="5" fill={trim} />
          <line x1="68" y1="60" x2="90" y2="36" stroke="#ff7847" strokeWidth="3.5" strokeDasharray="5 4" strokeLinecap="round" />
          <circle cx="99" cy="24" r="4.5" fill={glow} stroke="none" />
        </g>
      )}

      {weapon.type === 'switch_axe' && (
        <g stroke={stroke} strokeWidth="2.2" strokeLinejoin="round">
          {/* Mechanical pole shaft */}
          <path d="M18 104 L76 46" stroke="#3b353c" strokeWidth="7" strokeLinecap="round" />
          {/* Sweeping jagged transforming battle-axe blade */}
          <path d="M52 46 Q62 12 104 14 Q112 42 94 68 L74 64 L82 44 L62 56 Z" fill={base} />
          <path d="M62 24 Q84 14 104 14 Q108 38 94 64 Q96 36 82 26 Z" fill={light} />
          {/* Glowing Phial energy core */}
          <polygon points="64,48 76,34 86,44 74,58" fill={glow} />
          <path d="M44 68 L62 82 L54 88 L38 74 Z" fill={trim} />
        </g>
      )}

      {weapon.type === 'charge_blade' && (
        <g stroke={stroke} strokeWidth="2.2" strokeLinejoin="round">
          {/* Iconic Hexagonal Ornate Charge Shield */}
          <polygon points="62,22 96,18 108,52 94,94 62,98 48,60" fill={base} />
          <polygon points="66,28 92,25 101,52 90,88 66,91 55,60" fill={light} fillOpacity="0.4" />
          <polygon points="78,32 90,56 78,84 66,56" fill={trim} />
          <circle cx="78" cy="56" r="6" fill={glow} />
          {/* Interlocking Charge Sword */}
          <path d="M16 98 L32 82" stroke="#4a3728" strokeWidth="5.5" strokeLinecap="round" />
          <path d="M24 74 L40 90" stroke={trim} strokeWidth="4.5" strokeLinecap="round" />
          <path d="M32 78 L66 26 L74 26 L68 38 L38 84 Z" fill={light} />
          <line x1="36" y1="76" x2="68" y2="30" stroke={glow} strokeWidth="2" />
        </g>
      )}

      {weapon.type === 'insect_glaive' && (
        <g stroke={stroke} strokeWidth="2" strokeLinejoin="round">
          {/* Long double-ended glaive shaft */}
          <path d="M16 106 L94 24" stroke="#3c352f" strokeWidth="5" strokeLinecap="round" />
          {/* Rear counterweight spike */}
          <polygon points="10,112 22,94 26,102" fill={trim} />
          {/* Curved glaive spearhead */}
          <path d="M74 42 Q88 18 110 8 Q106 32 86 52 Z" fill={base} />
          <path d="M82 36 Q94 20 110 8 Q104 28 86 44 Z" fill={light} />
          <line x1="80" y1="38" x2="106" y2="12" stroke={glow} strokeWidth="2" />
          {/* Hovering Winged Kinsect (猎虫)! */}
          <g transform="translate(36, 36)">
            <ellipse cx="-10" cy="-4" rx="11" ry="5" transform="rotate(-25 -10 -4)" fill={light} fillOpacity="0.82" />
            <ellipse cx="10" cy="-4" rx="11" ry="5" transform="rotate(25 10 -4)" fill={light} fillOpacity="0.82" />
            <ellipse cx="0" cy="2" rx="6" ry="9" fill={trim} />
            <circle cx="0" cy="-5" r="3" fill={glow} stroke="none" />
          </g>
        </g>
      )}

      {weapon.type === 'light_bowgun' && (
        <g stroke={stroke} strokeWidth="2.2" strokeLinejoin="round">
          {/* Bow limbs */}
          <path d="M62 24 Q84 48 92 86" fill="none" stroke={trim} strokeWidth="5" strokeLinecap="round" />
          <path d="M62 24 L40 60 L92 86" fill="none" stroke={light} strokeWidth="1.6" />
          {/* Sleek receiver & barrel */}
          <path d="M18 76 L98 40 L106 50 L28 88 Z" fill={base} />
          <path d="M46 62 L98 40 L102 45 L50 67 Z" fill={light} />
          {/* Stock & tactical scope */}
          <path d="M18 76 L10 92 L24 94 L30 84 Z" fill="#463529" />
          <rect x="48" y="42" width="18" height="7" rx="2" transform="rotate(-24 48 42)" fill={trim} />
          <circle cx="103" cy="44" r="4" fill={glow} stroke="none" />
        </g>
      )}

      {weapon.type === 'heavy_bowgun' && (
        <g stroke={stroke} strokeWidth="2.2" strokeLinejoin="round">
          {/* Wide heavy bow arms */}
          <path d="M56 18 Q86 48 96 94" fill="none" stroke={trim} strokeWidth="6.5" strokeLinecap="round" />
          {/* Bulky siege cannon body */}
          <path d="M14 82 L94 34 L108 52 L28 98 Z" fill={base} />
          <path d="M36 68 L94 34 L101 43 L44 76 Z" fill={light} />
          {/* Armored front shield plate */}
          <polygon points="74,28 90,22 98,54 82,60" fill={trim} />
          {/* Blazing Wyvernheart heat vents & muzzle */}
          <line x1="48" y1="74" x2="78" y2="56" stroke={glow} strokeWidth="3.5" strokeDasharray="5 4" strokeLinecap="round" />
          <circle cx="102" cy="43" r="6" fill={glow} stroke="none" />
        </g>
      )}

      {weapon.type === 'bow' && (
        <g stroke={stroke} strokeWidth="2.2" strokeLinejoin="round">
          {/* Graceful double-recurve bow */}
          <path
            d="M36 12 Q84 22 86 60 Q84 98 36 108 Q64 90 66 60 Q64 30 36 12 Z"
            fill={base}
          />
          <path d="M40 16 Q76 26 78 60 Q76 94 40 104" fill="none" stroke={light} strokeWidth="3" />
          {/* Monster-horn tips */}
          <polygon points="36,12 24,8 34,24" fill={trim} />
          <polygon points="36,108 24,112 34,96" fill={trim} />
          {/* Taut luminous bowstring */}
          <path d="M36 14 L22 60 L36 106" fill="none" stroke={glow} strokeWidth="2" />
          {/* Nocked glowing energy arrow */}
          <line x1="22" y1="60" x2="108" y2="60" stroke={light} strokeWidth="3.2" strokeLinecap="round" />
          <polygon points="114,60 96,52 100,60 96,68" fill={glow} />
        </g>
      )}
    </svg>
  );
}
