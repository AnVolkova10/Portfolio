import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Ravenna } from './Ravenna';

// Her 3D look needs a graphics card: here it is only a mark of where it goes.
vi.mock('./RavennaSolid', () => ({
  default: ({ active }: { active: boolean }) => (
    <div data-testid='solid' data-active={active} />
  ),
}));

const names = { drawing: 'Drawing', solid: '3D', pixel: 'Pixel' };
const show = () =>
  render(
    <Ravenna
      label='Ravenna'
      pickLabel='How she looks'
      names={names}
      purr='prrr'
    />,
  );
/** The tests run as if less motion had been asked for; these ones do not. */
const allowMotion = () =>
  vi
    .spyOn(window, 'matchMedia')
    .mockImplementation(
      (query) => ({ matches: false, media: query }) as MediaQueryList,
    );
const pressed = () =>
  screen
    .getAllByRole('button')
    .find((button) => button.getAttribute('aria-pressed') === 'true')
    ?.textContent;

describe('Ravenna', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('is one picture, with her name', () => {
    show();

    expect(screen.getByRole('img', { name: 'Ravenna' })).toBeInTheDocument();
    expect(pressed()).toBe('Drawing');
  });

  it('takes turns between her three looks, and starts over', () => {
    allowMotion();
    show();

    act(() => vi.advanceTimersByTime(3000));
    expect(pressed()).toBe('3D');
    act(() => vi.advanceTimersByTime(3000));
    expect(pressed()).toBe('Pixel');
    act(() => vi.advanceTimersByTime(3000));
    expect(pressed()).toBe('Drawing');
  });

  it('stays on the drawing when less motion was asked for', () => {
    show();

    act(() => vi.advanceTimersByTime(9000));
    expect(pressed()).toBe('Drawing');
  });

  it('waits while the pointer is on her, and goes on after', () => {
    allowMotion();

    const { container } = show();
    const cat = container.querySelector('.ravenna') as HTMLElement;

    fireEvent.pointerEnter(cat);
    act(() => vi.advanceTimersByTime(9000));
    expect(pressed()).toBe('Drawing');

    fireEvent.pointerLeave(cat);
    act(() => vi.advanceTimersByTime(3000));
    expect(pressed()).toBe('3D');
  });

  it('goes to the look that is asked for', () => {
    show();

    fireEvent.click(screen.getByRole('button', { name: 'Pixel' }));

    expect(pressed()).toBe('Pixel');
  });

  it('purrs when the drawing is petted', () => {
    show();

    fireEvent.click(screen.getByRole('img', { name: 'Ravenna' }));

    expect(screen.getByText('prrr')).toBeInTheDocument();
  });
});
