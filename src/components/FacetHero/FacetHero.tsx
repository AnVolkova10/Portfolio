import './FacetHeroStyles.scss';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import catImg from '../../assets/img/header-img.png';
import { useLanguage } from '../../i18n/LanguageProvider';
import {
  beyondStills,
  facetCopy,
  facetUi,
  type FacetId,
} from '../../data/facets';
import { resolvePublicAsset } from '../../utils/resolvePublicAsset';

/** Pixels the pointer must travel before a press counts as a drag. */
const DRAG_THRESHOLD = 6;
/** A release faster than this (px/ms) follows its direction instead of its position. */
const FLICK_SPEED = 0.6;

const otherFacet = (facet: FacetId): FacetId =>
  facet === 'code' ? 'beyond' : 'code';

/** Width of the strip of the other side that stays visible at the edge. */
const edgeFor = (width: number) => (width < 600 ? 18 : 30);

const restPosition = (facet: FacetId, width: number) =>
  facet === 'code' ? width - edgeFor(width) : edgeFor(width);

interface DragState {
  startX: number;
  moved: boolean;
  lastX: number;
  lastTime: number;
  velocity: number;
  onGrip: boolean;
}

export const FacetHero = () => {
  const { locale } = useLanguage();
  const stageRef = useRef<HTMLElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const [facet, setFacet] = useState<FacetId>('code');
  const [dragging, setDragging] = useState(false);
  const [used, setUsed] = useState(false);

  const placeHandle = useCallback((x: number) => {
    stageRef.current?.style.setProperty('--split-x', `${x}px`);
  }, []);

  const settle = useCallback(
    (target: FacetId) => {
      const stage = stageRef.current;

      setDragging(false);
      setFacet(target);

      if (stage) {
        placeHandle(restPosition(target, stage.clientWidth));
      }
    },
    [placeHandle],
  );

  // The handle rests a few pixels from the edge, measured on the stage itself
  // so a page scrollbar never hides it.
  useLayoutEffect(() => {
    const stage = stageRef.current;

    if (!stage) {
      return;
    }

    const place = () => {
      if (!dragRef.current?.moved) {
        placeHandle(restPosition(facet, stage.clientWidth));
      }
    };
    const observer = new ResizeObserver(place);

    place();
    observer.observe(stage);

    return () => observer.disconnect();
  }, [facet, placeHandle]);

  useEffect(() => {
    const root = document.documentElement;

    root.dataset.facet = facet;

    return () => {
      delete root.dataset.facet;
    };
  }, [facet]);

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
      onGrip: (event.target as Element).closest('.facet-handle__grip') !== null,
    };
    setUsed(true);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const stage = stageRef.current;

    if (!drag || !stage) {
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
      setDragging(true);
    }

    const elapsed = event.timeStamp - drag.lastTime;

    if (elapsed > 0) {
      drag.velocity = (event.clientX - drag.lastX) / elapsed;
      drag.lastX = event.clientX;
      drag.lastTime = event.timeStamp;
    }

    const rect = stage.getBoundingClientRect();
    const edge = edgeFor(rect.width);
    const x = Math.min(
      Math.max(event.clientX - rect.left, edge),
      rect.width - edge,
    );

    placeHandle(x);
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const stage = stageRef.current;

    dragRef.current = null;

    if (!drag || !stage) {
      return;
    }

    if (!drag.moved) {
      // A press without movement toggles, but only on the grip: a stray tap
      // on the line while scrolling must not flip the page.
      if (drag.onGrip) {
        settle(otherFacet(facet));
      }

      return;
    }

    const rect = stage.getBoundingClientRect();
    const x = event.clientX - rect.left;

    if (Math.abs(drag.velocity) > FLICK_SPEED) {
      settle(drag.velocity < 0 ? 'beyond' : 'code');
    } else {
      settle(x < rect.width / 2 ? 'beyond' : 'code');
    }
  };

  const onPointerCancel = () => {
    if (dragRef.current) {
      dragRef.current = null;
      settle(facet);
    }
  };

  const onGripKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const targets: Record<string, FacetId> = {
      ArrowLeft: 'beyond',
      Home: 'beyond',
      ArrowRight: 'code',
      End: 'code',
      Enter: otherFacet(facet),
      ' ': otherFacet(facet),
    };
    const target = targets[event.key];

    if (target) {
      event.preventDefault();
      setUsed(true);
      settle(target);
    }
  };

  const renderPanel = (id: FacetId) => {
    const copy = facetCopy[id];
    const hidden = !dragging && facet !== id;

    return (
      <div
        className={`facet-panel facet-panel--${id}`}
        inert={hidden}
        aria-hidden={hidden}
      >
        <div className='facet-panel__inner'>
          <div className='facet-panel__text'>
            <p className='facet-panel__eyebrow'>
              <span>{copy.persona}</span>
              <span aria-hidden='true'>/</span>
              <span>{copy.name[locale]}</span>
            </p>
            {id === facet ? (
              <h1 className='facet-panel__title'>{copy.title[locale]}</h1>
            ) : (
              <p className='facet-panel__title'>{copy.title[locale]}</p>
            )}
            <p className='facet-panel__lead'>{copy.lead[locale]}</p>
            <ul className='facet-panel__tags'>
              {copy.tags.map((tag) => (
                <li key={tag.en}>{tag[locale]}</li>
              ))}
            </ul>
            <div className='facet-panel__actions'>
              <a className='facet-panel__cta' href='#projects'>
                {copy.primaryCta[locale]}
              </a>
              <button
                className='facet-panel__switch'
                type='button'
                onClick={() => {
                  setUsed(true);
                  settle(otherFacet(id));
                }}
              >
                {copy.switchCta[locale]}
              </button>
            </div>
          </div>
          <div className='facet-panel__visual'>
            {id === 'code' ? (
              <img
                className='facet-panel__cat'
                src={catImg}
                alt={facetUi.catAlt[locale]}
              />
            ) : (
              <div
                className='facet-panel__stills'
                role='img'
                aria-label={facetUi.stillsAlt[locale]}
              >
                {beyondStills.map((file) => (
                  <img key={file} src={resolvePublicAsset(file)} alt='' />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const stageClass = [
    'facet-stage',
    `facet-stage--${facet}`,
    dragging ? 'is-dragging' : '',
    used ? '' : 'is-untouched',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <section className={stageClass} id='home' ref={stageRef}>
      {renderPanel('code')}
      {renderPanel('beyond')}
      <div
        className='facet-handle'
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      >
        <span className='facet-handle__line' aria-hidden='true' />
        <span className='facet-handle__label' aria-hidden='true'>
          {facetCopy[otherFacet(facet)].name[locale]}
        </span>
        <div
          className='facet-handle__grip'
          role='slider'
          tabIndex={0}
          aria-label={facetUi.handleLabel[locale]}
          aria-orientation='horizontal'
          aria-valuemin={0}
          aria-valuemax={1}
          aria-valuenow={facet === 'code' ? 1 : 0}
          aria-valuetext={facetCopy[facet].name[locale]}
          onKeyDown={onGripKeyDown}
        >
          <svg viewBox='0 0 24 24' aria-hidden='true'>
            <path d='M9 6l-5 6 5 6M15 6l5 6-5 6' />
          </svg>
          <span className='facet-handle__hint'>
            {facetUi.handleHint[locale]}
          </span>
        </div>
      </div>
    </section>
  );
};
