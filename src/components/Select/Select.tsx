import './SelectStyles.scss';
import { useId, useState, type KeyboardEvent } from 'react';

export interface SelectOption<Id extends string> {
  id: Id;
  label: string;
}

interface SelectProps<Id extends string> {
  /** What is being chosen. */
  label: string;
  options: SelectOption<Id>[];
  value: Id;
  onChange: (id: Id) => void;
  /**
   * The choice that changes nothing ("all"). While it is on, the button
   * shows only its label; any other choice is shown next to it, marked.
   */
  quiet?: Id;
  className?: string;
}

/**
 * A list to choose one thing from, drawn by the page so it looks the same
 * everywhere. It works like the system's own: arrows move through it, Enter
 * or a click picks, Escape or leaving closes.
 */
export const Select = <Id extends string>({
  label,
  options,
  value,
  onChange,
  quiet,
  className,
}: SelectProps<Id>) => {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [lit, setLit] = useState(0);
  const chosen = Math.max(
    options.findIndex((option) => option.id === value),
    0,
  );
  const set = value !== quiet;

  const show = () => {
    setLit(chosen);
    setOpen(true);
  };
  const pick = (index: number) => {
    onChange(options[index].id);
    setOpen(false);
  };
  const move = (to: number) =>
    setLit(Math.max(0, Math.min(options.length - 1, to)));
  const onKeyDown = (event: KeyboardEvent) => {
    const keys: Record<string, () => void> = {
      ArrowDown: () => (open ? move(lit + 1) : show()),
      ArrowUp: () => (open ? move(lit - 1) : show()),
      Home: () => open && move(0),
      End: () => open && move(options.length - 1),
      Enter: () => (open ? pick(lit) : show()),
      ' ': () => (open ? pick(lit) : show()),
      Escape: () => setOpen(false),
    };
    const act = keys[event.key];

    if (act && (open || event.key !== 'Escape')) {
      event.preventDefault();
      act();
    }
  };

  return (
    <div
      className={className ? `select ${className}` : 'select'}
      data-open={open}
      data-set={set}
    >
      <button
        type='button'
        className='select__button'
        role='combobox'
        aria-haspopup='listbox'
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`${label}: ${options[chosen].label}`}
        aria-activedescendant={open ? `${listId}-${lit}` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
      >
        <span className='select__label'>{label}</span>
        {set && <span className='select__value'>{options[chosen].label}</span>}
      </button>
      <ul
        className='select__list'
        id={listId}
        role='listbox'
        aria-label={label}
        hidden={!open}
        // A press on the list must not take the focus from the button, or
        // the list would close before the click lands.
        onPointerDown={(event) => event.preventDefault()}
      >
        {options.map((option, index) => (
          <li
            key={option.id}
            id={`${listId}-${index}`}
            role='option'
            aria-selected={option.id === value}
            data-lit={index === lit}
            onPointerEnter={() => setLit(index)}
            onClick={() => pick(index)}
          >
            {option.label}
          </li>
        ))}
      </ul>
    </div>
  );
};
