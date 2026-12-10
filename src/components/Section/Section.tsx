import './SectionStyles.scss';
import type { ReactNode } from 'react';
import { Divider } from '../Divider/Divider';

interface SectionProps {
  /** The small label over the title: the name of the section. */
  eyebrow: string;
  title: string;
  className?: string;
  children: ReactNode;
  /** What runs the whole width of the page, below the rest. */
  bleed?: ReactNode;
}

/**
 * The shell every section of a side shares: the wave that opens it, the
 * column its content keeps to, and its heading.
 */
export const Section = ({
  eyebrow,
  title,
  className,
  children,
  bleed,
}: SectionProps) => (
  <div className={className ? `section ${className}` : 'section'}>
    <Divider />
    <div className='section__inner'>
      <p className='section__eyebrow'>{eyebrow}</p>
      <h2 className='section__title'>{title}</h2>
      {children}
    </div>
    {bleed}
  </div>
);
