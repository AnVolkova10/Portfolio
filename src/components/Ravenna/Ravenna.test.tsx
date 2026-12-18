import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { playPurr } from './purr';
import { Ravenna } from './Ravenna';

// Her late looks need a graphics card: here each is only a mark of where it
// goes, that says at once whether this device could draw it.
const { device, standIn } = vi.hoisted(() => {
  /** Which of her late looks the device of the test can draw. */
  const device = { solid: true, particles: true, code: true };
  const standIn = (name: keyof typeof device) => async () => {
    const { useEffect } = await import('react');
    const Look = ({
      active,
      onSettled,
      onPlay,
    }: {
      active: boolean;
      onSettled: (drawn: boolean) => void;
      onPlay?: () => void;
    }) => {
      useEffect(() => onSettled(device[name]), [onSettled]);

      return (
        <div data-testid={name} data-active={active}>
          {onPlay && (
            <button type='button' data-testid='type' onClick={onPlay} />
          )}
        </div>
      );
    };

    return { default: Look };
  };

  return { device, standIn };
});

vi.mock('./RavennaSolid', standIn('solid'));
vi.mock('./RavennaParticles', standIn('particles'));
vi.mock('./RavennaCode', standIn('code'));

// Her purr is a sound: here it is enough to know it was asked for.
vi.mock('./purr', () => ({ playPurr: vi.fn() }));

const show = () => render(<Ravenna label='Ravenna' typeHint='type' />);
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
/** Her late looks are asked for after the page, and take a moment to come. */
const solidArrives = async () => {
  await wait(600);
  await vi.dynamicImportSettled();
  await wait(0);
};

describe('Ravenna', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Object.assign(device, { solid: true, particles: true, code: true });
    vi.mocked(playPurr).mockClear();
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

    for (const next of ['solid', 'particles', 'code', 'pixel', 'solid']) {
      await wait(3000);
      expect(look(container)).toBe(next);
    }
  });

  it('skips the looks that the device cannot draw', async () => {
    allowMotion();
    Object.assign(device, { solid: false, particles: false });

    const { container } = show();

    await solidArrives();
    await wait(3000);
    expect(look(container)).toBe('code');
    await wait(3000);
    expect(look(container)).toBe('pixel');
  });

  it('stays on the sprite on a device that can draw none of them', async () => {
    allowMotion();
    Object.assign(device, { solid: false, particles: false, code: false });

    const { container } = show();

    await solidArrives();
    await wait(9000);
    expect(look(container)).toBe('pixel');
  });

  it('stays while someone types on her, and goes on after', async () => {
    allowMotion();
    Object.assign(device, { solid: false, particles: false });

    const { container } = show();

    await solidArrives();
    await wait(3000);
    expect(look(container)).toBe('code');

    fireEvent.click(screen.getByTestId('type'));
    await wait(3000);
    expect(look(container)).toBe('code');

    await wait(3000);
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
