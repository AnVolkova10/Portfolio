import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Slideshow } from './Slideshow';
import { TURN_MS } from './useRotation';

const pictures = ['agent', 'plan', 'launch'].map((name) => ({
  url: `/${name}.jpg`,
  alt: `The ${name} step`,
  width: 300,
  height: 200,
}));

const show = (playing = true) =>
  render(
    <Slideshow
      pictures={pictures}
      playing={playing}
      label='Pictures'
      pictureLabel={(position, total) => `Picture ${position} of ${total}`}
    />,
  );

/** A reader who did not ask for less motion: the test setup says they did. */
const allowMotion = () => {
  const original = window.matchMedia;

  window.matchMedia = (query) => ({ ...original(query), matches: false });

  return () => {
    window.matchMedia = original;
  };
};

describe('Slideshow', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the first picture and a button for each one', () => {
    show();

    expect(screen.getByRole('img')).toHaveAccessibleName('The agent step');
    expect(
      screen.getByRole('group', { name: 'Pictures' }).children,
    ).toHaveLength(3);
    expect(
      screen.getByRole('button', { name: 'Picture 1 of 3' }),
    ).toHaveAttribute('aria-current', 'true');
  });

  it('goes straight to the picture that is chosen', async () => {
    show();
    await userEvent.click(
      screen.getByRole('button', { name: 'Picture 3 of 3' }),
    );

    expect(screen.getByRole('img')).toHaveAccessibleName('The launch step');
  });

  it('moves on by itself, and starts again after the last one', () => {
    const restore = allowMotion();

    vi.useFakeTimers();
    show();
    act(() => vi.advanceTimersByTime(TURN_MS));
    expect(screen.getByRole('img')).toHaveAccessibleName('The plan step');
    act(() => vi.advanceTimersByTime(TURN_MS));
    act(() => vi.advanceTimersByTime(TURN_MS));
    expect(screen.getByRole('img')).toHaveAccessibleName('The agent step');
    restore();
  });

  it('stays still when it is not playing', () => {
    const restore = allowMotion();

    vi.useFakeTimers();
    show(false);
    act(() => vi.advanceTimersByTime(TURN_MS * 2));
    expect(screen.getByRole('img')).toHaveAccessibleName('The agent step');
    restore();
  });

  it('stays still for a reader who asked for less motion', () => {
    vi.useFakeTimers();
    show();
    act(() => vi.advanceTimersByTime(TURN_MS * 2));

    expect(screen.getByRole('img')).toHaveAccessibleName('The agent step');
  });

  it('waits while the pointer is on it', () => {
    const restore = allowMotion();

    vi.useFakeTimers();
    const { container } = show();
    const frame = container.firstElementChild as HTMLElement;

    act(() => {
      frame.dispatchEvent(new MouseEvent('pointerover', { bubbles: true }));
    });
    act(() => vi.advanceTimersByTime(TURN_MS * 2));
    expect(screen.getByRole('img')).toHaveAccessibleName('The agent step');
    restore();
  });
});
