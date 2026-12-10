import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { SideProvider } from './SideProvider';
import { useSide } from './sideContext';

const Probe = () => {
  const { side, settle, startDrag, dragTo } = useSide();

  return (
    <>
      <output>{side}</output>
      <button type='button' onClick={() => settle('beyond')}>
        beyond
      </button>
      <button type='button' onClick={() => settle('code')}>
        code
      </button>
      <button
        type='button'
        onClick={() => {
          startDrag();
          dragTo(200);
        }}
      >
        drag
      </button>
    </>
  );
};

const PAGE_WIDTH = 1200;

// jsdom lays nothing out: give the page a width for the line to live in.
beforeEach(() => {
  Object.defineProperty(document.body, 'clientWidth', {
    configurable: true,
    value: PAGE_WIDTH,
  });
});

const page = () =>
  render(
    <SideProvider>
      <Probe />
    </SideProvider>,
  );
const split = () =>
  document.documentElement.style.getPropertyValue('--split-x');

describe('SideProvider', () => {
  it('opens on Code', () => {
    page();

    expect(screen.getByRole('status')).toHaveTextContent('code');
    expect(document.documentElement.dataset.side).toBe('code');
  });

  it('opens on the other side when the address asks for it', () => {
    window.history.replaceState(null, '', '/?side=beyond');
    page();

    expect(screen.getByRole('status')).toHaveTextContent('beyond');
  });

  it('keeps the side in the address, so it can be shared', () => {
    page();

    act(() => screen.getByRole('button', { name: 'beyond' }).click());
    expect(window.location.search).toBe('?side=beyond');
    expect(document.documentElement.dataset.side).toBe('beyond');

    act(() => screen.getByRole('button', { name: 'code' }).click());
    expect(window.location.search).toBe('');
  });

  it('rests the line on the far edge of the side that is showing', () => {
    page();

    expect(split()).toBe(`${PAGE_WIDTH - 30}px`);

    act(() => screen.getByRole('button', { name: 'beyond' }).click());

    expect(split()).toBe('30px');
  });

  it('moves the line with a drag without changing sides', () => {
    page();

    act(() => screen.getByRole('button', { name: 'drag' }).click());

    expect(split()).toBe('200px');
    expect(screen.getByRole('status')).toHaveTextContent('code');
    expect(document.documentElement.dataset.dragging).toBe('true');
  });
});
