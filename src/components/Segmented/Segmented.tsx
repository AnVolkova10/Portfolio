import './SegmentedStyles.scss';
import { useLayoutEffect, useRef } from 'react';

export interface SegmentedOption<Id extends string> {
  id: Id;
  /** What the button shows. */
  label: string;
  /** What it is called out loud, when the label is an abbreviation. */
  name?: string;
  /** The language of the label, when it is not the language of the page. */
  lang?: string;
}

interface SegmentedProps<Id extends string> {
  /** The name of the group, for assistive technology. */
  label: string;
  options: SegmentedOption<Id>[];
  value: Id;
  onChange: (id: Id) => void;
  className?: string;
}

/**
 * A row of buttons where exactly one is on. A pill sits under the chosen one
 * and slides to the next when the choice changes.
 */
export const Segmented = <Id extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: SegmentedProps<Id>) => {
  const groupRef = useRef<HTMLDivElement>(null);

  // The pill is placed from the measures of the chosen button.
  useLayoutEffect(() => {
    const group = groupRef.current;

    if (!group) {
      return;
    }

    const place = () => {
      const pressed = group.querySelector<HTMLElement>('[aria-pressed="true"]');

      if (pressed) {
        group.style.setProperty('--pill-x', `${pressed.offsetLeft}px`);
        group.style.setProperty('--pill-width', `${pressed.offsetWidth}px`);
      }
    };
    // Fonts arriving, labels changing and a menu opening all change them.
    const observer = new ResizeObserver(place);

    place();
    observer.observe(group);

    return () => observer.disconnect();
  }, [value]);

  return (
    <div
      className={className ? `segmented ${className}` : 'segmented'}
      role='group'
      aria-label={label}
      ref={groupRef}
    >
      {options.map((option) => (
        <button
          key={option.id}
          type='button'
          aria-pressed={option.id === value}
          aria-label={option.name}
          lang={option.lang}
          onClick={() => onChange(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
};
