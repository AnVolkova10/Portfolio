import './PairStyles.scss';
import type { ReactNode } from 'react';
import { useSide } from '../../side/sideContext';

interface PairProps {
  /** Anchor for in-page links. It exists once, whatever side is showing. */
  id?: string;
  className?: string;
  code: ReactNode;
  beyond: ReactNode;
}

/**
 * One section of the page in its two versions, stacked. The side that holds
 * the layout gives the section its height; the other is laid over it and cut
 * at the line.
 */
export const Pair = ({ id, className, code, beyond }: PairProps) => {
  const { side, layoutSide, dragging } = useSide();
  const atRest = !dragging && side === layoutSide;

  return (
    <section
      className={`pair pair--flow-${layoutSide}${className ? ` ${className}` : ''}`}
      id={id}
      data-section
    >
      <div
        className='pair__panel pair__panel--code'
        inert={atRest && side !== 'code'}
      >
        {code}
      </div>
      <div
        className='pair__panel pair__panel--beyond'
        inert={atRest && side !== 'beyond'}
      >
        {beyond}
      </div>
    </section>
  );
};
