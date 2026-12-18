import { act, fireEvent, render, screen } from '@testing-library/react';
import { useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { playPurr } from './purr';
import { Ravenna } from './Ravenna';

/** Whether the device of the test can draw her 3D look. */
const device = { draws: true };

// Her 3D look needs a graphics card: here it is only a mark of where it
// goes, that says at once whether it could be drawn.
vi.mock('./RavennaSolid', () => {
  const Solid = ({
    active,
    onSettled,
  }: {
    active: boolean;
    onSettled: (drawn: boolean) => void;
  }) => {
    useEffect(() => onSettled(device.draws), [onSettled]);

    return <div data-testid='solid' data-active={active} />;
  };

  return { default: Solid };
});

// Her purr is a sound: here it is enough to know it was asked for.
vi.mock('./purr', () => ({ playPurr: vi.fn() }));

const show = () => render(<Ravenna label='Ravenna' />);
/** The tests run as if less motion had been asked for; these ones do not. */
const allowMotion = () =>
  vi
    .spyOn(window, 'matchMedia')
    .mockImplementation(
      (query) => ({ matches: false, media: query }) as MediaQueryList,
    );
const look = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('.ravenna')?.dataset.look;
/** Lets time pass, and what was waiting on it arrive. */
const wait = async (ms: number) => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
};
/** Her 3D look is asked for after the page, and takes a moment to come. */
const solidArrives = async () => {
  await wait(600);
  await vi.dynamicImportSettled();
  await wait(0);
};

describe('Ravenna', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    device.draws = true;
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('is one picture, with her name, and starts as the sprite', () => {
    const { container } = show();

    expect(screen.getByRole('img', { name: 'Ravenna' })).toBeInTheDocument();
    expect(look(container)).toBe('pixel');
  });

  it('takes turns between her looks, and starts over', async () => {
    allowMotion();

    const { container } = show();

    await solidArrives();
    expect(screen.getByTestId('solid')).toBeInTheDocument();

    await wait(3000);
    expect(look(container)).toBe('solid');
    await wait(3000);
    expect(look(container)).toBe('pixel');
    await wait(3000);
    expect(look(container)).toBe('solid');
  });

  it('skips the 3D look on a device that cannot draw it', async () => {
    allowMotion();
    device.draws = false;

    const { container } = show();

    await solidArrives();
    await wait(9000);
    expect(look(container)).toBe('pixel');
  });

  it('stays on the sprite when less motion was asked for', async () => {
    const { container } = show();

    await solidArrives();
    await wait(9000);
    expect(look(container)).toBe('pixel');
    // Her 3D look is not even fetched: it would never have its turn.
    expect(screen.queryByTestId('solid')).not.toBeInTheDocument();
  });

  it('waits while the pointer is on her, and goes on after', async () => {
    allowMotion();

    const { container } = show();
    const cat = container.querySelector('.ravenna') as HTMLElement;

    await solidArrives();
    fireEvent.pointerEnter(cat);
    await wait(9000);
    expect(look(container)).toBe('pixel');

    fireEvent.pointerLeave(cat);
    await wait(3000);
    expect(look(container)).toBe('solid');
  });

  it('purrs when she is petted, and shuts her eyes for a moment', async () => {
    const { container } = show();
    const sprite = container.querySelector<SVGElement>('.ravenna__pixel');

    fireEvent.click(screen.getByRole('img', { name: 'Ravenna' }));

    expect(playPurr).toHaveBeenCalledOnce();
    expect(sprite?.dataset.happy).toBe('true');

    await wait(900);
    expect(sprite?.dataset.happy).toBeUndefined();
  });
});
