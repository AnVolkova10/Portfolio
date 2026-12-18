import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Ravenna } from './Ravenna';

// Her 3D look needs a graphics card: here it is only a mark of where it goes.
vi.mock('./RavennaSolid', () => ({
  default: ({ active }: { active: boolean }) => (
    <div data-testid='solid' data-active={active} />
  ),
}));

const show = () => render(<Ravenna label='Ravenna' purr='prrr' />);
/** The tests run as if less motion had been asked for; these ones do not. */
const allowMotion = () =>
  vi
    .spyOn(window, 'matchMedia')
    .mockImplementation(
      (query) => ({ matches: false, media: query }) as MediaQueryList,
    );
const look = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('.ravenna')?.dataset.look;

describe('Ravenna', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('is one picture, with her name, and starts as the drawing', () => {
    const { container } = show();

    expect(screen.getByRole('img', { name: 'Ravenna' })).toBeInTheDocument();
    expect(look(container)).toBe('drawing');
  });

  it('takes turns between her three looks, and starts over', () => {
    allowMotion();

    const { container } = show();

    act(() => vi.advanceTimersByTime(3000));
    expect(look(container)).toBe('solid');
    act(() => vi.advanceTimersByTime(3000));
    expect(look(container)).toBe('pixel');
    act(() => vi.advanceTimersByTime(3000));
    expect(look(container)).toBe('drawing');
  });

  it('stays on the drawing when less motion was asked for', () => {
    const { container } = show();

    act(() => vi.advanceTimersByTime(9000));
    expect(look(container)).toBe('drawing');
  });

  it('waits while the pointer is on her, and goes on after', () => {
    allowMotion();

    const { container } = show();
    const cat = container.querySelector('.ravenna') as HTMLElement;

    fireEvent.pointerEnter(cat);
    act(() => vi.advanceTimersByTime(9000));
    expect(look(container)).toBe('drawing');

    fireEvent.pointerLeave(cat);
    act(() => vi.advanceTimersByTime(3000));
    expect(look(container)).toBe('solid');
  });

  it('purrs when the drawing is petted', () => {
    show();

    fireEvent.click(screen.getByRole('img', { name: 'Ravenna' }));

    expect(screen.getByText('prrr')).toBeInTheDocument();
  });
});
