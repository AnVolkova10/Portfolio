import './LaurelStyles.scss';
import type { ProjectMetal } from '../../types/project';

interface LaurelProps {
  /** The metal it is drawn in. */
  metal: ProjectMetal;
  /** A number inside the wreath: how many prizes it stands for. */
  count?: number;
  className?: string;
}

const CENTRE = 24;
const LEAVES = 7;

const round = (value: number): number => Math.round(value * 100) / 100;

/** A leaf: an ellipse at an angle of the wreath, leaning by `tilt`. */
const leaf = (
  angle: number,
  radius: number,
  length: number,
  width: number,
  tilt: number,
) => {
  const radians = (angle * Math.PI) / 180;
  const x = round(CENTRE + radius * Math.cos(radians));
  const y = round(CENTRE + radius * Math.sin(radians));

  return {
    cx: x,
    cy: y,
    rx: round(length),
    ry: round(width),
    transform: `rotate(${round(angle + 90 + tilt)} ${x} ${y})`,
  };
};

/**
 * The left branch: leaves that climb half a circle and get smaller, an outer
 * row leaning out and an inner one leaning in. The right branch mirrors it.
 */
const BRANCH = Array.from({ length: LEAVES }, (_, index) => {
  const angle = 112 + index * 21.5;
  const size = 1 - index * 0.045;

  return [
    leaf(angle, 17.5, 4.9 * size, 2.05 * size, -38),
    leaf(angle + 9.2, 14.2, 3.6 * size, 1.6 * size, 22.8),
  ];
}).flat();

const Branch = () => (
  <>
    {BRANCH.map((shape) => (
      <ellipse key={shape.transform} {...shape} />
    ))}
    <path className='laurel__stem' d='M22.4 43.2 C12 40.5 6.2 31.5 7.4 20.5' />
  </>
);

/**
 * A laurel wreath, the mark of a prize. It is drawn here: it is not the logo
 * of any festival. It decorates the words beside it, so it is hidden from
 * screen readers.
 */
export const Laurel = ({ metal, count, className }: LaurelProps) => (
  <svg
    className={['laurel', `laurel--${metal}`, className]
      .filter(Boolean)
      .join(' ')}
    viewBox='0 0 48 48'
    aria-hidden='true'
    focusable='false'
  >
    <g>
      <Branch />
    </g>
    <g transform='translate(48 0) scale(-1 1)'>
      <Branch />
    </g>
    {count !== undefined && (
      <text className='laurel__count' x='24' y='29.5' textAnchor='middle'>
        {count}
      </text>
    )}
  </svg>
);
