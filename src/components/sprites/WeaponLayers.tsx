import type { Appearance } from '../../engine/hunterAppearance';
import { STANCES } from '../../data/equipmentVisuals';

export function WeaponLayers({ gear }: { gear: Appearance }) {
  const { finish: f, weapon: { type }, enhance } = gear;
  const { left, right } = STANCES[type];
  const shield = ['sns','charge_blade','lance','gunlance'].includes(type);
  const crest = <path fill={f.trim} d={f.crest} transform="translate(0 -20) scale(.83 .65)" />;
  const grip = <path d="M-4 22V-23H4V22Z" fill="#956137" />;
  const blade = <>
    <path d="M-7 -15L-6 -113L7 -137L7 -19Z" />
    <path d="M-6 -21L-5 -110L6 -132L1 -33Z" fill={f.light} />
    <path d="M-13 -17H13" stroke={f.trim} strokeWidth="5" />
  </>;
  function shape() {
    switch (type) {
      case 'longsword': return <>
        <path d="M-7 -14Q-8 -103 19 -153Q5 -111 6 -14Z" fill={f.light} />
        <path d="M-3 -23Q-2 -98 14 -137" fill="none" stroke={f.trim} />
      </>;
      case 'dual_blades': case 'sns': return <g transform="scale(1.3 .71)">{blade}</g>;
      case 'greatsword': return <g transform="scale(2.85 .98)">{blade}</g>;
      case 'hammer': return <>
        <path d="M0 34V-95" stroke={f.light} strokeWidth="10" />
        <path d="M-35 -97L-21 -114H24L37 -96V-63L20 -58L-30 -70Z" />
        <path fill={f.light} d="M-32 -96L-19 -110L11 -107L20 -88L-11 -74L-30 -79Z" />
        <path d={f.crest} transform="translate(0 -82)" fill={f.trim} />
      </>;
      case 'hunting_horn': return <>
        <path d="M-6 40L-14 -67L-35 -106L34 -117L13 -69L6 40Z" />
        <ellipse cy="-111" rx="35" ry="12" fill={f.trim} /><ellipse cy="-111" rx="26" ry="7" />
        <path d="M-7 -71L4 -60L8 -35L-5 -38Z" fill={f.light} />
        <path d="M11 -69C48 -83 44 -8 8 -22" fill="none" stroke={f.trim} strokeWidth="7" />
      </>;
      case 'lance': return <><path d="M-16 -17L0 -156L16 -17Z" /><path d="M0 -153L0 -19L-14 -24Z" fill={f.light} /></>;
      case 'gunlance': return <>
        <path d="M-13 -20V-116H12V-20Z" /><path fill={f.light} d="M-15 -116L-9 -143L-6 -87L-16 -48Z" />
        {[-115,-85,-55].map(y => <rect key={y} x="-14" y={y} width="29" height="10" fill={f.trim} />)}
      </>;
      case 'switch_axe': case 'charge_blade': return <>
        {blade}<path d="M-4 -110L26 -123Q51 -90 22 -47L-3 -77Z" />
        <path fill={f.light} d="M22 -112L29 -120Q49 -88 22 -47L16 -65Q31 -88 22 -112Z" />
        <path d={f.crest} fill={f.trim} transform="translate(11 -89) scale(.68)" />
      </>;
      case 'insect_glaive': return <>
        <path d="M0 101V-125" stroke={f.light} strokeWidth="9" />
        <path d="M-11 -66L0 -138L13 -79L0 -93Z M-8 74L0 119L9 83L0 87Z" />
        <path fill={f.trim} d="M0 -134L6 -94L0 -106L-6 -83Z" />
        <g transform="translate(-117 -66)"><path fill={f.light} d="M0 0Q-26 -31 -22 0L0 7Q27 -6 19 -21Z"/><ellipse rx="8" ry="13" fill={f.trim} /></g>
      </>;
      case 'bow': return <>
        <path fill="none" d="M-26 -94L94 -7L-29 98" stroke="#fff1cf" />
        <path d="M-27 -97Q26 1 -30 99L-9 83Q42 0 -10 -84Z" fill={f.light} />
        <path d="M-45 0L94 -7" stroke={f.trim} strokeWidth="3" /><path d="M-55 0L-36 -7L-33 4Z" />
      </>;
      case 'light_bowgun': case 'heavy_bowgun': return <g transform={type === 'light_bowgun' ? 'scale(.88 .71)' : ''}>
        <path d="M-141 -32H-47L-34 -45H10L17 -18L53 -14L58 12L2 -2L-61 0L-77 -14L-141 -11Z" />
        <path fill={f.light} d="M-144 -35H-58L-70 -24L-146 -21ZM-47 -30H0L-11 -10L-58 -15Z" />
        <path stroke={f.trim} strokeWidth="6" d="M-125 -37V-10M-112 -37V-10M-47 -41H-15" />
        {type === 'heavy_bowgun' && <circle cx="-38" cy="-6" r="21" fill={f.trim} />}
      </g>;
    }
  }
  const angle = type === 'greatsword' ? 55 : type === 'longsword' ? 14 : type === 'bow' ? 0 : type.endsWith('bowgun') ? 8 : type === 'insect_glaive' ? 19 : 13;
  const anchor = type === 'bow' ? left : right;
  return <g fill={f.base} style={enhance ? { filter: 'drop-shadow(0 0 ' + (1 + enhance) + 'px ' + f.trim + ')' } : undefined}>
    <g transform={'translate(' + anchor + ') rotate(' + angle + ')'}>{grip}{shape()}{crest}</g>
    {type === 'dual_blades' && <g transform={'translate(' + left + ') rotate(-22)'}>{grip}{shape()}{crest}</g>}
    {[left, right].map(([x,y]) => <path key={x} fill="#724931" d="M-10 -6L-3 -11L9 -7L10 5L2 11L-9 6Z" transform={'translate(' + x + ' ' + y + ')'} />)}
    {shield && <g transform={'translate(' + left + ') scale(' + (type === 'sns' ? .67 : 1) + ')'}>
      <path d="M-31 -33L0 -49L31 -33L34 12L0 55L-35 12Z" />
      <path fill={f.light} d="M-26 -29L0 -41L25 -29L23 9L0 41L-25 9Z" />
      <path d="M0 -31L19 0L0 31L-19 0Z" /><path fill={f.trim} d={f.crest} />
    </g>}
  </g>;
}
