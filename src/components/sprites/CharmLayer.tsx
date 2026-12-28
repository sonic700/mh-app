import { CHARMS } from '../../data/charms';

export function CharmLayer({ id }: { id?: string }) {
  const index = CHARMS.findIndex(c => c.id === id);
  if (index < 0) return null;
  const shapes = ['M0 -10L9 0L0 12L-9 0Z', 'M0 -9L10 -4L6 9H-6L-10 -4Z', 'M0 -10Q17 9 0 11Q-17 9 0 -10Z', 'M-9 -8H9L6 7L0 12L-6 7Z'];
  return <g transform="translate(120 115)">
    <path d="M-19 -22L0 -3L19 -22" stroke="#ffda79" fill="none" strokeWidth="3" />
    <path d={shapes[index % shapes.length]} fill={'hsl(' + (index * 137 % 360) + ' 85% 58%)'} stroke="#fff1ac" strokeWidth="2" />
    <path d="M-4 -1L0 -6L2 -2Z" fill="white" stroke="none" />
  </g>;
}
