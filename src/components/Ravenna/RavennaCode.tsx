import { useEffect, useRef } from 'react';
import {
  DirectionalLight,
  HemisphereLight,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Scene,
  WebGLRenderTarget,
  WebGLRenderer,
} from 'three';
import { bareCat, catCamera, kindOf, meshesOf } from './bareCat';
import type { LateLookProps } from './looks';

/** How many letters she is across and down, on a wide page and a narrow. */
const SIZES = { wide: [62, 44], narrow: [44, 31] } as const;
/** Letters from the lightest touch to the heaviest, for before anyone types. */
const RAMP = '.:;=+<>/*{}()[]#%@';
/** How many times a second she is written again. */
const RATE = 14;
/** How many of the last letters typed she is made of. */
const KEPT = 24;
/** What she is written with for a moment when she is petted. */
const PURR = 'prrr';
const PURR_MS = 1300;

interface RavennaCodeProps extends LateLookProps {
  /** What invites to type, where there is a keyboard to type on. */
  hint: string;
  /** Told at every key: someone is playing with her. */
  onPlay: () => void;
}

/** Whether a key was meant for something else: a field, or a shortcut. */
const isElsewhere = (event: KeyboardEvent): boolean => {
  const target = event.target as HTMLElement | null;

  return (
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    Boolean(target?.closest('input, textarea, select, [contenteditable]'))
  );
};

/**
 * Ravenna written in code: her 3D model is drawn very small, out of sight,
 * and every dot of that picture becomes a letter. She is typed in from the
 * top when she arrives and moves on her own; what is typed on the keyboard
 * becomes the letters she is made of.
 */
const RavennaCode = ({
  active,
  petted,
  onSettled,
  hint,
  onPlay,
}: RavennaCodeProps) => {
  const holderRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);
  const wakeRef = useRef<() => void>(() => undefined);
  const petRef = useRef<() => void>(() => undefined);
  const settledRef = useRef(onSettled);
  const playRef = useRef(onPlay);
  const hintRef = useRef(hint);

  useEffect(() => {
    settledRef.current = onSettled;
    playRef.current = onPlay;
    hintRef.current = hint;
  }, [onSettled, onPlay, hint]);

  useEffect(() => {
    activeRef.current = active;

    if (active) {
      wakeRef.current();
    }
  }, [active]);

  useEffect(() => {
    if (petted) {
      petRef.current();
    }
  }, [petted]);

  useEffect(() => {
    const holder = holderRef.current;
    const page = document.createElement('canvas');
    const pen = page.getContext('2d');

    if (!holder || !pen) {
      settledRef.current(false);

      return;
    }

    let renderer: WebGLRenderer;

    try {
      renderer = new WebGLRenderer({ antialias: false, alpha: true });
    } catch {
      // No 3D on this device: the other looks carry on without her.
      settledRef.current(false);

      return;
    }

    const narrow = window.matchMedia('(max-width: 860px)').matches;
    // Typing is invited only where there is likely a keyboard.
    const typist = window.matchMedia('(hover: hover)').matches;
    const [columns, rows] = narrow ? SIZES.narrow : SIZES.wide;
    const target = new WebGLRenderTarget(columns, rows);
    const pixels = new Uint8Array(columns * rows * 4);
    const scene = new Scene();
    const camera = catCamera(1);
    const { cat, head, tail, eyes } = bareCat();
    const white = new MeshLambertMaterial({ color: 0xffffff });
    const amber = new MeshBasicMaterial({ color: 0xffc400 });
    const pink = new MeshBasicMaterial({ color: 0xff3d7f });
    const key = new DirectionalLight(0xffffff, 2.6);

    // Black fur says nothing to a picture this small: she is lit as if she
    // were white, and the letters carry the shade.
    meshesOf(cat).forEach((mesh) => {
      const kind = kindOf(mesh);

      if (kind === 'shadow' || kind === 'whisker') {
        mesh.visible = false;
      } else if (kind === 'eye') {
        mesh.material = amber;
      } else if (kind === 'pink' || kind === 'leather') {
        mesh.material = pink;
      } else {
        mesh.material = white;
      }
    });

    cat.rotation.y = -0.14;
    key.position.set(-2.5, 3, 4);
    scene.add(cat, key, new HemisphereLight(0xffffff, 0x000000, 0.5));
    holder.append(page);

    let typed = '';
    let shown = 0;
    let last = 0;
    let frame = 0;
    let purrUntil = 0;

    const fit = () => {
      const { width, height } = holder.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio, 2);

      if (width && height) {
        page.width = width * ratio;
        page.height = height * ratio;
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        last = 0;
      }
    };
    const write = (now: number) => {
      frame = activeRef.current ? requestAnimationFrame(write) : 0;

      if (now - last < 1000 / RATE) {
        return;
      }

      last = now;

      const time = now / 1000;
      const cell = page.width / columns;
      const line = page.height / rows;
      const letters = now < purrUntil ? PURR : typed;

      head.rotation.y = Math.sin(time * 0.7) * 0.4;
      head.rotation.x = Math.sin(time * 0.45) * 0.1;
      tail.rotation.z = Math.sin(time * 1.6) * 0.14;
      eyes.forEach((eye) => {
        eye.scale.y = now < purrUntil || time % 4 < 0.16 ? 0.08 : 1;
      });
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.readRenderTargetPixels(target, 0, 0, columns, rows, pixels);

      // She is written from the top down when she arrives.
      shown = Math.min(rows, shown + 3);
      pen.clearRect(0, 0, page.width, page.height);
      pen.font = `600 ${Math.floor(line * 1.02)}px 'JetBrains Mono Variable', Consolas, monospace`;
      pen.textAlign = 'center';
      pen.textBaseline = 'middle';

      for (let row = 0; row < shown; row += 1) {
        for (let column = 0; column < columns; column += 1) {
          // The picture is read from the bottom up.
          const at = ((rows - 1 - row) * columns + column) * 4;

          if (pixels[at + 3] < 40) {
            continue;
          }

          const [red, green, blue] = [
            pixels[at],
            pixels[at + 1],
            pixels[at + 2],
          ];
          const light = (red + green + blue) / 765;
          // The picture comes back in linear light: these are the amber of
          // her eyes and the pink of her ears and nose as they read there.
          const isAmber =
            red > 180 && green > 90 && green < red * 0.8 && blue < 70;
          const isPink = red > 180 && green < 70 && blue > 25;
          let letter =
            RAMP[Math.min(RAMP.length - 1, Math.floor(light * RAMP.length))];

          if (letters) {
            letter = letters[(row * columns + column) % letters.length];
          } else if (isAmber) {
            letter = '0';
          }

          if (isAmber) {
            pen.fillStyle = '#f4c531';
          } else if (isPink) {
            pen.fillStyle = '#e25a78';
          } else {
            // A black cat: her letters go from almost nothing to pale grey.
            const shade = Math.round(52 + light * 170);

            pen.fillStyle = `rgb(${shade}, ${shade - 6}, ${shade + 10})`;
          }

          pen.fillText(letter, (column + 0.5) * cell, (row + 0.5) * line);
        }
      }

      if (typist && shown === rows) {
        // The line she is typed on, with its caret.
        const caret = Math.floor(time * 2) % 2 ? '_' : ' ';

        pen.fillStyle = '#f0596d';
        pen.textAlign = 'left';
        pen.fillText(
          `> ${typed || hintRef.current}${caret}`,
          page.width * 0.2,
          page.height - line * 0.9,
        );
      }
    };
    const wake = () => {
      shown = 0;
      last = 0;

      if (!frame) {
        frame = requestAnimationFrame(write);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (!activeRef.current || isElsewhere(event)) {
        return;
      }

      if (event.key === 'Escape' || event.key === 'Backspace') {
        if (!typed) {
          return;
        }

        typed = event.key === 'Escape' ? '' : typed.slice(0, -1);
      } else if (event.key.length === 1 && event.key !== ' ') {
        typed = (typed + event.key).slice(-KEPT);
      } else {
        return;
      }

      playRef.current();
    };
    const observer = new ResizeObserver(fit);

    wakeRef.current = wake;
    petRef.current = () => {
      purrUntil = performance.now() + PURR_MS;
    };
    fit();
    observer.observe(holder);
    window.addEventListener('keydown', onKey);
    settledRef.current(true);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('keydown', onKey);
      wakeRef.current = () => undefined;
      petRef.current = () => undefined;
      meshesOf(cat).forEach((mesh) => mesh.geometry.dispose());
      [white, amber, pink].forEach((material) => material.dispose());
      target.dispose();
      renderer.dispose();
      page.remove();
    };
  }, []);

  return <div className='ravenna__solid ravenna__code' ref={holderRef} />;
};

export default RavennaCode;
