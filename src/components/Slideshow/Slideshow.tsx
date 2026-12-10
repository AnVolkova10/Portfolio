import './SlideshowStyles.scss';
import type { ProjectPicture } from '../../types/project';
import { useRotation } from './useRotation';

interface SlideshowProps {
  /** Pictures of one size, so only what differs between them is seen to move. */
  pictures: ProjectPicture[];
  /** Whether it moves on by itself. Off while nobody can see it. */
  playing: boolean;
  /** Names the buttons that choose a picture, as a group. */
  label: string;
  /** Names the button of one picture: its place among all of them. */
  pictureLabel: (position: number, total: number) => string;
  className?: string;
}

/**
 * Pictures that take turns in one frame. It waits while the pointer or the
 * keyboard is on it, and each picture has a button to go straight to it.
 */
export const Slideshow = ({
  pictures,
  playing,
  label,
  pictureLabel,
  className,
}: SlideshowProps) => {
  const { current, previous, select, hold, release } = useRotation(
    pictures.length,
    playing,
  );

  const frameClass = (index: number): string => {
    if (index === current) {
      return 'slideshow__frame is-current';
    }

    return index === previous
      ? 'slideshow__frame is-previous'
      : 'slideshow__frame';
  };

  return (
    <div
      className={['slideshow', className].filter(Boolean).join(' ')}
      onPointerEnter={hold}
      onPointerLeave={release}
      onFocus={hold}
      onBlur={release}
    >
      <div className='slideshow__frames'>
        {pictures.map((picture, index) => (
          <img
            key={picture.url}
            className={frameClass(index)}
            src={picture.url}
            // Only the one showing is read out: the rest are not there yet.
            alt={index === current ? picture.alt : ''}
            aria-hidden={index !== current}
            width={picture.width}
            height={picture.height}
          />
        ))}
      </div>
      <div className='slideshow__picker' role='group' aria-label={label}>
        {pictures.map((picture, index) => (
          <button
            key={picture.url}
            className='slideshow__pick'
            type='button'
            aria-label={pictureLabel(index + 1, pictures.length)}
            aria-current={index === current}
            onClick={() => select(index)}
          />
        ))}
      </div>
    </div>
  );
};
