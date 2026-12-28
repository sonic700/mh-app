import type { Finish, Stance } from '../../data/equipmentVisuals';

export function HunterBody() {
  return <g fill="#352e2d">
    <path d="M84 99L110 80L131 80L155 95L142 160L151 197L166 265L187 273L187 281H148L120 198L97 280H54L55 272L74 263L83 204L96 159Z" />
    <path fill="#a46542" d="M107 70L133 70L132 89L121 102L107 87Z" />
    <path fill="#e6ab7e" d="M102 52H138L136 73L124 85L114 82L103 72Z" />
    <path fill="#362726" d="M100 68L95 47L108 34L131 36L144 49L138 69L129 52L110 60L114 52Z" />
    <path fill="none" strokeWidth="3" d="M107 65L116 66M124 66L132 65" />
    <path stroke="#98734f" d="M95 107L142 151M144 107L96 151M77 245L97 250M144 248L162 244" />
  </g>;
}

export function Arms({ pose, armor }: { pose: Stance; armor?: Finish }) {
  return <>{[pose.left, pose.right].map(([x,y],i) => {
    const ex = i ? 165 : 75;
    const ey = i === 1 && y < 120 ? 142 : 124;
    const angle = Math.atan2(y-ey,x-ex) * 180 / Math.PI;
    const length = Math.hypot(y-ey,x-ex);
    return <g key={i}>
      <path d={'M' + (i ? 147 : 93) + ' 100L' + ex + ' ' + ey} stroke="#493733" strokeWidth="22" strokeLinecap="round" />
      <g transform={'translate(' + ex + ' ' + ey + ') rotate(' + angle + ') scale(' + length / 40 + ' 1)'}>
        <path fill={armor?.base ?? '#654a3a'} d="M-7 -10L31 -8L42 0L31 9L-7 12Z" />
        {armor && <>
          <path fill={armor.light} d="M-9 -15L16 -10L27 -6L16 4L-11 5Z" />
          <path fill={armor.trim} d="M23 -10H30V10H23L27 0Z" />
          <path fill={armor.base} d={armor.crest} transform="translate(2 -6) scale(.53)" />
        </>}
      </g>
    </g>;
  })}</>;
}
