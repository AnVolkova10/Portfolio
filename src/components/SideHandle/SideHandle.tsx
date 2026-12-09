import './SideHandleStyles.scss';
import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { handleCall, sideCopy, sideUi } from '../../data/sides';
import { useLanguage } from '../../i18n/useLanguage';
import { pageWidth } from '../../utils/pageWidth';
import {
  otherSide,
  SWAY_MS,
  useSide,
  type Side,
} from '../../side/sideContext';

/** Pixels the pointer must travel before a press counts as a drag. */
const DRAG_THRESHOLD = 6;
/** A release faster than this (px/ms) follows its direction instead of its position. */
const FLICK_SPEED = 0.6;
/** The editor on the Code side is this many columns wide. */
const COLUMNS = 120;
/** The timeline on the Beyond side lasts this many frames, at 24 a second. */
const FRAMES = 240;
/** Below this much room above the contact section, the line is gone. */
const END_ROOM = 150;
/** The invitation: how often the line sways, and how long its words stay. */
const CALL_EVERY = 9500;
const CALL_FIRST = 1400;
const CALL_HOLD = 3800;
/** Up to this width the words sit next to the picture, at the top of the page. */
const SMALL_WIDTH = 860;
/** There they are clear of the text only until the page moves this much. */
const SMALL_TOP = 40;

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

interface DragState {
  startX: number;
  moved: boolean;
  lastX: number;
  lastTime: number;
  velocity: number;
  onGrip: boolean;
}

const pad = (value: number, length = 2) => String(value).padStart(length, '0');

const timecode = (frames: number) =>
  `00:00:${pad(Math.floor(frames / 24))}:${pad(frames % 24)}`;

/**
 * The line that splits the page. It is what both sides have in common: a text
 * cursor on Code, a timeline playhead on Beyond code.
 */
export const SideHandle = () => {
  const { locale } = useLanguage();
  const { side, dragging, startDrag, dragTo, settle, sway, stopSway } =
    useSide();
  const rootRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const columnRef = useRef<HTMLSpanElement>(null);
  const timeRef = useRef<HTMLSpanElement>(null);
  const [used, setUsed] = useState(false);
  const [atTop, setAtTop] = useState(true);
  const [calling, setCalling] = useState(false);

  // Whoever has been to the other side, by any road, needs no invitation.
  if (side === 'beyond' && !used) {
    setUsed(true);
  }

  const inviting = !used && side === 'code' && !dragging && atTop;

  // The contact section is the same on both sides, so the line ends where it
  // begins: the handle is cut at its top edge and rides it out of the window.
  useEffect(() => {
    const handle = rootRef.current;
    const contact = document.getElementById('connect');
    let frame = 0;

    const update = () => {
      frame = 0;

      if (!handle) {
        return;
      }

      const height = window.innerHeight;
      const cut = contact
        ? Math.min(
            Math.max(height - contact.getBoundingClientRect().top, 0),
            height,
          )
        : 0;

      handle.style.setProperty('--cut', `${cut}px`);
      handle.dataset.cut = String(cut > 0);
      handle.dataset.ended = String(height - cut < END_ROOM);
      setAtTop(
        window.scrollY <
          (window.innerWidth <= SMALL_WIDTH
            ? SMALL_TOP
            : height * 0.5),
      );
    };
    const schedule = () => {
      if (!frame) {
        frame = requestAnimationFrame(update);
      }
    };
    // The page changes height when the side does, without a scroll.
    const observer = new ResizeObserver(schedule);

    schedule();
    observer.observe(document.body);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  // On the first screen of Code, until the line is used, it sways now and
  // then to show there is another side. Once it is back at rest, the
  // invitation is written next to it.
  useEffect(() => {
    if (!inviting) {
      return;
    }

    const still = prefersReducedMotion();
    const timers: number[] = [];
    const call = () => {
      // With reduced motion the line stays put and the words come out once.
      const wait = still ? 0 : SWAY_MS + 120;

      if (!still) {
        sway(Math.min(110, pageWidth() * 0.2));
      }

      timers.push(
        window.setTimeout(() => setCalling(true), wait),
        window.setTimeout(() => setCalling(false), wait + CALL_HOLD),
      );
    };
    let loop: number | undefined;

    timers.push(
      window.setTimeout(() => {
        call();

        if (!still) {
          loop = window.setInterval(call, CALL_EVERY);
        }
      }, CALL_FIRST),
    );

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      window.clearInterval(loop);
      stopSway();
      setCalling(false);
    };
  }, [inviting, sway, stopSway]);

  // Updated straight on the elements: a drag must not re-render the page.
  const showPosition = (clientX: number) => {
    const fraction = Math.min(
      Math.max(clientX / pageWidth(), 0),
      1,
    );

    if (columnRef.current) {
      columnRef.current.textContent = `Col ${pad(Math.round(fraction * COLUMNS), 3)}`;
    }

    if (timeRef.current) {
      timeRef.current.textContent = timecode(
        Math.round((1 - fraction) * FRAMES),
      );
    }
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      startX: event.clientX,
      moved: false,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      velocity: 0,
      onGrip: (event.target as Element).closest('.side-handle__grip') !== null,
    };
    setUsed(true);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;

    if (!drag) {
      return;
    }

    if (
      !drag.moved &&
      Math.abs(event.clientX - drag.startX) < DRAG_THRESHOLD
    ) {
      return;
    }

    if (!drag.moved) {
      drag.moved = true;
      startDrag();
    }

    const elapsed = event.timeStamp - drag.lastTime;

    if (elapsed > 0) {
      drag.velocity = (event.clientX - drag.lastX) / elapsed;
      drag.lastX = event.clientX;
      drag.lastTime = event.timeStamp;
    }

    dragTo(event.clientX);
    showPosition(event.clientX);
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;

    dragRef.current = null;

    if (!drag) {
      return;
    }

    if (!drag.moved) {
      // A press without movement switches sides, but only on the grip: a
      // stray tap on the line while scrolling must not flip the page.
      if (drag.onGrip) {
        settle(otherSide(side));
      }

      return;
    }

    let target: Side;

    if (Math.abs(drag.velocity) > FLICK_SPEED) {
      target = drag.velocity < 0 ? 'beyond' : 'code';
    } else {
      target =
        event.clientX < pageWidth() / 2
          ? 'beyond'
          : 'code';
    }

    settle(target);
  };

  const onPointerCancel = () => {
    if (dragRef.current) {
      const wasDragging = dragRef.current.moved;

      dragRef.current = null;

      if (wasDragging) {
        settle(side);
      }
    }
  };

  const onGripKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const targets: Record<string, Side> = {
      ArrowLeft: 'beyond',
      Home: 'beyond',
      ArrowRight: 'code',
      End: 'code',
      Enter: otherSide(side),
      ' ': otherSide(side),
    };
    const target = targets[event.key];

    if (target) {
      event.preventDefault();
      setUsed(true);
      settle(target);
    }
  };

  return (
    <div
      className={`side-handle side-handle--${side}${dragging ? ' is-dragging' : ''}${calling ? ' is-calling' : ''}`}
      ref={rootRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
    >
      <span className='side-handle__line' aria-hidden='true' />
      <span className='side-handle__playhead' aria-hidden='true' />
      <span className='side-handle__readout side-handle__readout--code' aria-hidden='true'>
        <span ref={columnRef}>Col 120</span>
      </span>
      <span className='side-handle__readout side-handle__readout--beyond' aria-hidden='true'>
        <span ref={timeRef}>00:00:00:00</span>
      </span>
      <span className='side-handle__label' aria-hidden='true'>
        {sideCopy[otherSide(side)].name[locale]}
      </span>
      <span className='side-handle__call' aria-hidden='true'>
        {handleCall[locale].map((line) => (
          <span key={line}>{line}</span>
        ))}
        {/* A drawn arrow from the words to the grip. */}
        <svg viewBox='0 0 46 40'>
          <path pathLength='1' d='M5 3C4 21 17 33 39 30' />
          <path pathLength='1' d='M30 22l10 8-12 6' />
        </svg>
      </span>
      <div
        className='side-handle__grip'
        role='slider'
        tabIndex={0}
        aria-label={sideUi.handleLabel[locale]}
        aria-orientation='horizontal'
        aria-valuemin={0}
        aria-valuemax={1}
        aria-valuenow={side === 'code' ? 1 : 0}
        aria-valuetext={sideCopy[side].name[locale]}
        onKeyDown={onGripKeyDown}
      >
        <svg viewBox='0 0 24 24' aria-hidden='true'>
          <path d='M9 6l-5 6 5 6M15 6l5 6-5 6' />
        </svg>
      </div>
    </div>
  );
};
