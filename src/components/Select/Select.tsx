import './SelectStyles.scss';

export interface SelectOption<Id extends string> {
  id: Id;
  label: string;
}

interface SelectProps<Id extends string> {
  /** What is being chosen, shown before the choice. */
  label: string;
  options: SelectOption<Id>[];
  value: Id;
  onChange: (id: Id) => void;
  className?: string;
}

/**
 * A list to choose one thing from, with its name in front. The list itself
 * is the system's own: it opens the way each device does it best.
 */
export const Select = <Id extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: SelectProps<Id>) => (
  <label className={className ? `select ${className}` : 'select'}>
    <span className='select__label'>{label}</span>
    <select
      value={value}
      onChange={(event) => onChange(event.target.value as Id)}
    >
      {options.map((option) => (
        <option key={option.id} value={option.id}>
          {option.label}
        </option>
      ))}
    </select>
  </label>
);
