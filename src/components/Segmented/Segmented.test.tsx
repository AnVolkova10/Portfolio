import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Segmented } from './Segmented';

const OPTIONS = [
  { id: 'code', label: 'Code' },
  { id: 'beyond', label: 'Beyond', name: 'Beyond code' },
];

describe('Segmented', () => {
  it('marks the chosen option, and only that one', () => {
    render(
      <Segmented
        label='Side'
        options={OPTIONS}
        value='code'
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Code' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Beyond code' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('tells which option was picked', async () => {
    const onChange = vi.fn();

    render(
      <Segmented
        label='Side'
        options={OPTIONS}
        value='code'
        onChange={onChange}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Beyond code' }));

    expect(onChange).toHaveBeenCalledWith('beyond');
  });

  it('names the group and reads a short label in full', () => {
    render(
      <Segmented
        label='Side'
        options={OPTIONS}
        value='code'
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByRole('group', { name: 'Side' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Beyond code' }),
    ).toHaveTextContent('Beyond');
  });
});
