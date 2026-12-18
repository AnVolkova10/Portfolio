import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Select } from './Select';

const options = [
  { id: 'all', label: 'All' },
  { id: 'ai', label: 'AI' },
  { id: 'voice', label: 'Voice' },
];
const show = (value = 'all', onChange = vi.fn()) => {
  render(
    <Select
      label='Type of work'
      options={options}
      value={value}
      onChange={onChange}
      quiet='all'
    />,
  );

  return onChange;
};
const button = () => screen.getByRole('combobox');

describe('Select', () => {
  it('says what is chosen, and shows it only when it narrows something', () => {
    show('ai');

    expect(button()).toHaveAccessibleName('Type of work: AI');
    expect(button()).toHaveTextContent('Type of workAI');
  });

  it('keeps to its name while nothing is narrowed', () => {
    show();

    expect(button()).toHaveAccessibleName('Type of work: All');
    expect(button()).toHaveTextContent(/^Type of work$/);
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('opens its list and tells what was clicked', async () => {
    const onChange = show();

    await userEvent.click(button());
    expect(button()).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('option', { name: 'All' })).toHaveAttribute(
      'aria-selected',
      'true',
    );

    await userEvent.click(screen.getByRole('option', { name: 'Voice' }));
    expect(onChange).toHaveBeenCalledWith('voice');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('works with the keyboard alone', async () => {
    const onChange = show();

    button().focus();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    expect(onChange).toHaveBeenCalledWith('ai');

    await userEvent.keyboard('{Enter}{End}{Escape}');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(button()).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes when the focus leaves it', async () => {
    show();

    await userEvent.click(button());
    await userEvent.tab();

    expect(screen.queryByRole('listbox')).toBeNull();
  });
});
