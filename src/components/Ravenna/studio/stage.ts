import { NoToneMapping, Vector2, type PerspectiveCamera } from 'three';
import type { Locale } from '../../../types/project';
import { catCamera } from '../bareCat';
import { closeStudio, openStudio, type Studio } from './studio';

/** Where the pointer is over a stage. */
export interface Pointer {
  /** From -1 to 1 across the stage and up it; past that, it is outside. */
  x: number;
  y: number;
  /** The same spot in the dots of the sheet, from its top left corner. */
  left: number;
  top: number;
  inside: boolean;
  /** Where it is in the window, as the browser tells it. */
  clientX: number;
  clientY: number;
  /** How far it moved since the last frame, in the dots of the page. */
  moveX: number;
  moveY: number;
  /** Whether a pointer was ever seen: a phone may never show one. */
  seen: boolean;
  /** When it last moved, as the page counts time. */
  movedAt: number;
}

/**
 * The place a look is drawn in: a sheet on the page, and the shared studio
 * to make the 3D picture with. A look draws her in the studio, copies the
 * picture to the sheet with `show`, and may draw over it with the pen.
 */
export interface Stage {
  studio: Studio;
  /** The sheet: cleared before each frame. */
  pen: CanvasRenderingContext2D;
  /** Where a look may put things of the page of its own, over the sheet. */
  holder: HTMLElement;
  /** The size of the sheet, in its own dots. */
  width: number;
  height: number;
  /** A thousandth of the height of the stage: sizes given in it scale. */
  unit: number;
  /** A small stage: no room for small print. */
  narrow: boolean;
  locale: Locale;
  pointer: Pointer;
  /** The camera every look sees her from, kept to the shape of the stage. */
  camera: PerspectiveCamera;
  /** Readies the studio for a frame of this stage, as a new one would be. */
  begin: () => void;
  /** Copies what the studio drew to the sheet. */
  show: () => void;
  /** Tells that someone is playing with her: her turn waits. */
  play: () => void;
}

/** One of her looks, on a stage. */
export interface LookDriver {
  /** Whether she can be shown yet; nothing to say, and she can. */
  ready?: () => boolean;
  /** Draws a frame. */
  draw: (now: number) => void;
  /** She has just come on show: her way in starts. */
  arrive?: (now: number) => void;
  /** She was petted. */
  pet?: (now: number) => void;
  /** A key was pressed while she is on show; true if it was hers. */
  key?: (event: KeyboardEvent) => boolean;
  /** Another look takes the stage: what she put on the page goes. */
  leave?: () => void;
  dispose: () => void;
}

export type LookMaker = (stage: Stage) => LookDriver;

/** A stage and what runs it. */
export interface Host {
  stage: Stage;
  /** Puts a look on show, or none: then nothing is drawn. */
  put: (driver: LookDriver | null) => void;
  pet: () => void;
  dispose: () => void;
}

const SIZE = new Vector2();

interface HostOptions {
  locale: () => Locale;
  onPlay?: () => void;
}

/** Whether a key was meant for something else: a field, or a shortcut. */
export const isElsewhere = (event: KeyboardEvent): boolean => {
  const target = event.target as HTMLElement | null;

  return (
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    Boolean(target?.closest('input, textarea, select, [contenteditable]'))
  );
};

/**
 * Opens a stage in a box of the page. None where there is no 3D, or no
 * sheet to draw on.
 */
export const openHost = (
  holder: HTMLElement,
  { locale, onPlay }: HostOptions,
): Host | null => {
  const sheet = document.createElement('canvas');
  const pen = sheet.getContext('2d');
  const studio = pen && openStudio();

  if (!pen || !studio) {
    return null;
  }

  const { renderer } = studio;
  const pointer: Pointer = {
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    inside: false,
    clientX: 0,
    clientY: 0,
    moveX: 0,
    moveY: 0,
    seen: false,
    movedAt: -Infinity,
  };
  const stage: Stage = {
    studio,
    pen,
    holder,
    width: 1,
    height: 1,
    unit: 1,
    narrow: studio.narrow,
    get locale() {
      return locale();
    },
    pointer,
    camera: catCamera(1),
    begin: () => {
      const size = renderer.getDrawingBufferSize(SIZE);

      renderer.setRenderTarget(null);

      if (size.x !== stage.width || size.y !== stage.height) {
        renderer.setPixelRatio(1);
        renderer.setSize(stage.width, stage.height, false);
      }

      renderer.setViewport(0, 0, stage.width, stage.height);
      renderer.setScissorTest(false);
      renderer.toneMapping = NoToneMapping;
      renderer.toneMappingExposure = 1;
      renderer.autoClear = true;
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      studio.rest();
      studio.wear();
    },
    show: () => pen.drawImage(renderer.domElement, 0, 0),
    play: () => onPlay?.(),
  };
  let driver: LookDriver | null = null;
  let frame = 0;

  const fit = () => {
    const { width, height } = holder.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio, 2);

    if (width && height) {
      stage.width = Math.round(width * ratio);
      stage.height = Math.round(height * ratio);
      // The stage is a little taller than her box: this is a thousandth of it.
      stage.unit = stage.height / 1120;
      sheet.width = stage.width;
      sheet.height = stage.height;
      stage.camera.aspect = width / height;
      stage.camera.updateProjectionMatrix();
    }
  };
  const tick = (now: number) => {
    frame = driver ? requestAnimationFrame(tick) : 0;

    if (driver) {
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.globalAlpha = 1;
      pen.globalCompositeOperation = 'source-over';
      pen.clearRect(0, 0, stage.width, stage.height);
      driver.draw(now);
      pointer.moveX = 0;
      pointer.moveY = 0;
    }
  };
  const follow = (event: PointerEvent) => {
    const box = holder.getBoundingClientRect();

    if (!box.width || !box.height) {
      return;
    }

    const across = (event.clientX - box.left) / box.width;
    const down = (event.clientY - box.top) / box.height;

    pointer.x = across * 2 - 1;
    pointer.y = 1 - down * 2;
    pointer.left = across * stage.width;
    pointer.top = down * stage.height;
    pointer.inside = across >= 0 && across <= 1 && down >= 0 && down <= 1;
    pointer.moveX += pointer.seen ? event.clientX - pointer.clientX : 0;
    pointer.moveY += pointer.seen ? event.clientY - pointer.clientY : 0;
    pointer.clientX = event.clientX;
    pointer.clientY = event.clientY;
    pointer.seen = true;
    pointer.movedAt = performance.now();
  };
  const onKey = (event: KeyboardEvent) => {
    if (driver?.key && !isElsewhere(event) && driver.key(event)) {
      stage.play();
    }
  };
  const observer = new ResizeObserver(fit);

  sheet.className = 'ravenna__sheet';
  holder.append(sheet);
  fit();
  observer.observe(holder);
  window.addEventListener('pointermove', follow, { passive: true });
  window.addEventListener('pointerdown', follow, { passive: true });
  window.addEventListener('keydown', onKey);

  return {
    stage,
    put: (next) => {
      if (next === driver) {
        return;
      }

      driver?.leave?.();
      driver = next;
      pen.clearRect(0, 0, stage.width, stage.height);
      driver?.arrive?.(performance.now());

      if (driver && !frame) {
        frame = requestAnimationFrame(tick);
      }
    },
    pet: () => driver?.pet?.(performance.now()),
    dispose: () => {
      cancelAnimationFrame(frame);
      driver?.leave?.();
      driver = null;
      observer.disconnect();
      window.removeEventListener('pointermove', follow);
      window.removeEventListener('pointerdown', follow);
      window.removeEventListener('keydown', onKey);
      sheet.remove();
      closeStudio();
    },
  };
};
