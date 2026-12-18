import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { drawNext, LOOKS, type Look } from './looks';
import { playPurr } from './purr';
import { Ravenna } from './Ravenna';

// Her late looks need a graphics card: here each is only a mark of where it
// goes, that says at once whether this device could draw it.
const { device, standIn } = vi.hoisted(() => {
  /** Which of her late looks the device of the test can draw. */
  const device = { particles: true, code: true, studio: true };
  const standIn = (name: 'particles' | 'code') => async () => {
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

vi.mock('./RavennaParticles', standIn('particles'));
vi.mock('./RavennaCode', standIn('code'));
// The studio makes a look ready when its turn is coming, and says so.
vi.mock('./RavennaStudio', async () => {
  const { useEffect } = await import('react');
  const Studio = ({
    look,
    next,
    onReady,
  }: {
    look: string | null;
    next: string | null;
    onReady: (look: string, ready: boolean) => void;
  }) => {
    useEffect(() => {
      if (next) {
        onReady(next, device.studio);
      }
    }, [next, onReady]);

    return <div data-testid='studio' data-look={look ?? ''} />;
  };

  return { default: Studio };
});

// Her purr is a sound: here it is enough to know it was asked for.
vi.mock('./purr', () => ({ playPurr: vi.fn() }));

const show = () =>
  render(<Ravenna label='Ravenna' typeHint='type' locale='es' />);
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
const lateLooksArrive = async () => {
  await wait(600);
  await vi.dynamicImportSettled();
  await wait(0);
};

describe('Ravenna', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Object.assign(device, { particles: true, code: true, studio: true });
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

  it('opens with a look drawn from the hat, as soon as it is ready', async () => {
    allowMotion();

    const { container } = show();

    await lateLooksArrive();
    expect(look(container)).not.toBe('pixel');
  });

  it('shows every look before any comes back, round after round', async () => {
    allowMotion();

    const { container } = show();
    const seen: (string | undefined)[] = ['pixel'];

    await lateLooksArrive();
    seen.push(look(container));

    for (let turn = 0; turn < LOOKS.length * 2 - 2; turn += 1) {
      await wait(2000);
      seen.push(look(container));
    }

    // Two rounds: each has every look once, and no look comes twice in a row.
    expect(new Set(seen.slice(0, LOOKS.length))).toEqual(new Set(LOOKS));
    expect(new Set(seen.slice(LOOKS.length))).toEqual(new Set(LOOKS));
    seen.forEach((one, index) => expect(one).not.toBe(seen[index + 1]));
  });

  it('hands a look of the studio to the studio, and shows its layer', async () => {
    allowMotion();
    // The hat gives its looks from the last to the first: one of the studio's.
    vi.spyOn(Math, 'random').mockReturnValue(0.999);

    const { container } = show();

    await lateLooksArrive();
    expect(look(container)).toBe('card');
    expect(screen.getByTestId('studio').dataset.look).toBe('card');
    expect(
      container.querySelector<HTMLElement>('.ravenna')?.dataset.layer,
    ).toBe('studio');
  });

  it('skips the looks that the device cannot draw', async () => {
    allowMotion();
    Object.assign(device, { particles: false, studio: false });

    const { container } = show();

    await lateLooksArrive();
    expect(look(container)).toBe('code');
    await wait(2000);
    expect(look(container)).toBe('pixel');
    await wait(2000);
    expect(look(container)).toBe('code');
  });

  it('stays on the sprite on a device that can draw none of them', async () => {
    allowMotion();
    Object.assign(device, { particles: false, code: false, studio: false });

    const { container } = show();

    await lateLooksArrive();
    await wait(9000);
    expect(look(container)).toBe('pixel');
  });

  it('stays while someone types on her, and goes on after', async () => {
    allowMotion();
    Object.assign(device, { particles: false, studio: false });

    const { container } = show();

    await lateLooksArrive();
    expect(look(container)).toBe('code');

    fireEvent.click(screen.getByTestId('type'));
    await wait(2000);
    expect(look(container)).toBe('code');

    await wait(2000);
    expect(look(container)).toBe('pixel');
  });

  it('stays on the sprite when less motion was asked for', async () => {
    const { container } = show();

    await lateLooksArrive();
    await wait(9000);
    expect(look(container)).toBe('pixel');
    // Her 3D looks are not even fetched: they would never have their turn.
    expect(screen.queryByTestId('studio')).not.toBeInTheDocument();
  });

  it('waits while the pointer is on her, and goes on after', async () => {
    allowMotion();

    const { container } = show();
    const cat = container.querySelector('.ravenna') as HTMLElement;

    await lateLooksArrive();

    const first = look(container);

    fireEvent.pointerEnter(cat);
    await wait(9000);
    expect(look(container)).toBe(first);

    fireEvent.pointerLeave(cat);
    await wait(2000);
    expect(look(container)).not.toBe(first);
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

describe('the hat her looks are drawn from', () => {
  it('gives every look once before it is filled again', () => {
    const hat: Look[] = [];
    let now: Look = 'pixel';

    for (let round = 0; round < 6; round += 1) {
      const drawn: Look[] = [];

      for (let turn = 0; turn < LOOKS.length; turn += 1) {
        const next = drawNext(hat, now, () => false);

        expect(next).not.toBe(now);
        now = next;
        drawn.push(now);
      }

      expect(new Set(drawn).size).toBe(LOOKS.length);
    }
  });

  it('leaves out the looks that cannot be drawn', () => {
    const hat: Look[] = [];
    const able: Look[] = ['pixel', 'code'];
    let now: Look = 'pixel';

    for (let turn = 0; turn < 12; turn += 1) {
      now = drawNext(hat, now, (one) => !able.includes(one));
      expect(able).toContain(now);
    }
  });
});
