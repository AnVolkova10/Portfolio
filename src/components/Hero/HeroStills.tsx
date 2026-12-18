import './HeroStillsStyles.scss';
import { useRef, type CSSProperties } from 'react';
import { usePointerTilt } from '../../hooks/usePointerTilt';

/** How many pictures the gate shows at a time. */
const GATE_FRAMES = 3;

interface HeroStillsProps {
  /** The pictures, in the order they pass. */
  pictures: string[];
  /** What the strip shows, said once for all of them. */
  label: string;
}

/**
 * The pictures of Beyond code as a strip of film that keeps running through
 * its gate, three at a time, and leans towards the pointer. It stops while
 * it is looked at closely: under the pointer.
 */
export const HeroStills = ({ pictures, label }: HeroStillsProps) => {
  const stripRef = useRef<HTMLDivElement>(null);

  usePointerTilt(stripRef);

  return (
    <div
      className='hero-stills'
      role='img'
      aria-label={label}
      ref={stripRef}
      // How many pictures there are: how far a whole run of the film goes.
      style={{ '--count': pictures.length } as CSSProperties}
    >
      <div className='hero-stills__gate'>
        <div className='hero-stills__film'>
          {/* Twice over: the second run takes the place of the first, so the
              loop has no seam. */}
          {[...pictures, ...pictures].map((url, index) => (
            <img
              key={`${url}-${index}`}
              src={url}
              alt=''
              decoding='async'
              // Only what the gate shows at first hurries.
              fetchPriority={index < GATE_FRAMES ? 'auto' : 'low'}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
