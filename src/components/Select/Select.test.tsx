import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Select } from './Select';

const options = [
  { id: 'all', label: 'All' },
  { id: 'ai', label: 'AI' },
];

describe('Select', () => {
  it('names the list and shows what is chosen', () => {
    render(
      <Select
        label='Type of work'
        options={options}
        value='ai'
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByLabelText('Type of work')).toHaveValue('ai');
  });

  it('tells what was picked', async () => {
    const onChange = vi.fn();

    render(
      <Select
        label='Type of work'
        options={options}
        value='all'
        onChange={onChange}
      />,
    );
    await userEvent.selectOptions(screen.getByLabelText('Type of work'), 'AI');

    expect(onChange).toHaveBeenCalledWith('ai');
  });
});
