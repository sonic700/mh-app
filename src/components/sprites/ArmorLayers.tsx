import type { Appearance } from '../../engine/hunterAppearance';

const mirror = ['', 'translate(240 0) scale(-1 1)'];
export function ArmorLayers({ gear: { helm, chest, waist, legs } }: { gear: Appearance }) {
  return <>
    {legs && mirror.map(t => <g key={t} transform={t} fill={legs.base}>
      <path d="M81 174L115 182L102 222L79 220L72 201Z" />
      <path d="M76 215L102 223L94 269L98 283H51L53 270L69 259Z" />
      <path fill={legs.light} d="M78 217L92 224L78 263L71 261ZM72 264L90 274L55 277Z" />
      <path fill={legs.trim} d="M74 227L98 233L97 238L73 232Z" />
      <path fill={legs.light} transform="translate(87 213) scale(.84)" d={legs.crest} />
      <path stroke={legs.trim} d="M55 280H94M78 249L92 252" />
    </g>)}
    {chest && <g fill={chest.base}>
      <path d="M81 98L106 84L120 94L134 84L159 98L143 146L121 164L95 149Z" />
      {mirror.map(t => <g key={t} transform={t}>
        <path fill={chest.light} d="M86 102L104 93L120 109V134L98 123Z" />
        <path fill={chest.trim} d="M91 113L120 126V133L95 121Z" />
        <path d="M94 128L120 141V149L95 137ZM95 142L120 154L120 162L96 152Z" />
        <path d="M65 114L71 94L92 84L105 98L93 115L79 122Z" />
        <path d={chest.crest} fill={chest.light} transform="translate(81 103) rotate(-24) scale(1.03 .75)" />
        <path fill={chest.trim} d="M65 112L94 107L88 116L72 118Z" />
        <circle cx="80" cy="105" r="3" fill={chest.trim} />
      </g>)}
      <path fill={chest.trim} d="M98 84L120 91L143 84L137 97L119 109L102 99Z" />
    </g>}
    {waist && <g fill={waist.base}>
      {mirror.map(t => <g key={t} transform={t}>
        <path d="M92 151L119 157L111 188L83 202L66 191L80 166Z" />
        <path fill={waist.light} d="M88 162L110 166L98 185L71 190Z" />
        <path fill={waist.trim} d={waist.crest} transform="translate(87 183) rotate(158) scale(.7)" />
      </g>)}
      <path d="M103 161H136L133 195L119 213L104 194Z" />
      <path fill={waist.trim} d="M88 151L120 156L151 151V162L120 171L88 162Z" />
      <path fill={waist.light} d="M120 150L133 161L120 180L108 161Z" />
      <path stroke={waist.trim} fill="none" d="M110 183L120 197L129 183" />
    </g>}
    {helm && <g fill={helm.base}>
      <path d="M96 57L101 41L120 33L139 41L144 57L139 80L121 91L101 79Z" />
      <path fill={helm.light} d="M96 60L101 43L120 37L139 43L144 60L135 58L120 70L105 58Z" />
      <path fill="#171922" d="M98 57L120 64L142 57L135 71L120 79L104 71Z" />
      <path fill={helm.trim} stroke="none" d="M103 62L117 67L114 70L105 67ZM137 62L123 67L126 70L135 67Z" />
      <path fill={helm.light} d="M101 69L120 77L139 69L135 82L120 92L105 82Z" />
      <path d="M114 76L120 70L126 76L120 90Z" />
      <path fill={helm.trim} d={helm.crest} transform="translate(120 51) scale(1.18 1.12)" />
      <path fill={helm.light} d="M120 37L127 49L120 63L113 49Z" />
    </g>}
  </>;
}
