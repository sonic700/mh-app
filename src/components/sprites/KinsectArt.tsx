import { HUES, SPECIES } from '../../data/kinsects';

export function KinsectArt({ species, rare = false }: { species: number; rare?: boolean }) {
  const color = rare ? '#f7d879' : HUES[species];
  return (
    <svg viewBox="0 0 80 72" width="60" height="54" role="img" aria-label={SPECIES[species]}>
      {[1, -1].map((side) => (
        <g
          key={side}
          transform={`translate(40,0) scale(${side},1)`}
          stroke={color}
          strokeWidth="1.6"
          strokeLinejoin="round"
        >
          <path d="M2 26 Q10 5 20 9 M4 45 L16 49 L19 60 M5 33 L18 30 L23 21" strokeLinecap="round" fill="none" />
          <path
            d={
              [
                'M4 30 Q36 20 30 45 L12 57Z',
                'M4 30 Q45 -10 35 28 L26 44Z',
                'M4 30 Q28 -8 34 15 Q41 31 4 39Z',
                'M4 30 Q43 -6 37 24 L29 39 Q44 63 13 53Z',
                'M4 30 L37 5 L30 32 L17 36 L25 47Z',
                'M4 30 Q32 11 35 24 Q24 50 12 54Z',
              ][species]
            }
            fill={color}
            fillOpacity=".37"
          />
          <path d="M4 34 L25 24 M4 37 L16 44" fill="none" />
          <circle cx="19" cy="29" r="2.8" fill="#fff3c7" />
        </g>
      ))}
      <path d="M40 20 Q24 32 40 63 Q56 32 40 20" fill="#243138" stroke={color} strokeWidth="2" />
      <circle cx="40" cy="23" r="6" fill={color} />
      <path d="M34 38H46 M35 45H45 M37 52H43" stroke={color} strokeWidth="3" />
      {rare && <path d="M40 3 L43 9 L49 11 L43 13 L40 19 L37 13 L31 11 L37 9Z" fill="#fff1a3" />}
    </svg>
  );
}
