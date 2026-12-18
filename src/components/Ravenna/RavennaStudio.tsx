import { useEffect, useRef } from 'react';
import type { Locale } from '../../types/project';
import { loadLook, STUDIO_LOOKS, type StudioLook } from './studio/looks';
import { openHost, type Host, type LookDriver } from './studio/stage';

interface RavennaStudioProps {
  /** The look on show, when it is one of the studio's and she is seen. */
  look: StudioLook | null;
  /** The look whose turn is coming: it is fetched and made ready. */
  next: StudioLook | null;
  /** How many times she was petted: each look answers in its own way. */
  petted: number;
  locale: Locale;
  /** Told once for each look asked for: whether it can be shown. */
  onReady: (look: StudioLook, ready: boolean) => void;
  /** Told when someone plays with her: her turn waits. */
  onPlay: () => void;
}

/**
 * The looks of Ravenna that are made from her 3D model. They share one
 * studio and one sheet on the page; each is fetched when its turn is
 * coming, and kept after.
 */
const RavennaStudio = ({
  look,
  next,
  petted,
  locale,
  onReady,
  onPlay,
}: RavennaStudioProps) => {
  const holderRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<Host | null>(null);
  const drivers = useRef(new Map<StudioLook, LookDriver>());
  const asked = useRef(new Set<StudioLook>());
  const told = useRef({ look, locale, onReady, onPlay });

  useEffect(() => {
    told.current = { look, locale, onReady, onPlay };
  }, [look, locale, onReady, onPlay]);

  useEffect(() => {
    const holder = holderRef.current;
    const made = drivers.current;
    const wanted = asked.current;

    if (!holder) {
      return;
    }

    hostRef.current = openHost(holder, {
      locale: () => told.current.locale,
      onPlay: () => told.current.onPlay(),
    });

    if (!hostRef.current) {
      // No 3D on this device: none of these looks will come.
      STUDIO_LOOKS.forEach((name) => {
        wanted.add(name);
        told.current.onReady(name, false);
      });
    }

    return () => {
      made.forEach((driver) => driver.dispose());
      made.clear();
      wanted.clear();
      hostRef.current?.dispose();
      hostRef.current = null;
    };
  }, []);

  // The look on show and the one that comes next are made ready.
  useEffect(() => {
    const host = hostRef.current;

    [look, next].forEach((name) => {
      if (!name || asked.current.has(name)) {
        return;
      }

      asked.current.add(name);

      if (!host) {
        return;
      }

      loadLook[name]()
        .then(({ default: make }) => {
          if (hostRef.current !== host) {
            return;
          }

          const driver = make(host.stage);
          // Some wait for her fur: she is ready when the look says so.
          const check = () => {
            if (hostRef.current !== host) {
              return;
            }

            if (driver.ready && !driver.ready()) {
              window.setTimeout(check, 120);

              return;
            }

            told.current.onReady(name, true);

            if (told.current.look === name) {
              host.put(driver);
            }
          };

          drivers.current.set(name, driver);
          check();
        })
        .catch(() => told.current.onReady(name, false));
    });
    // Nothing to undo: a look goes on getting ready whatever comes after
    // it, and stops by itself once the studio is gone.
  }, [look, next]);

  useEffect(() => {
    hostRef.current?.put((look && drivers.current.get(look)) || null);
  }, [look]);

  useEffect(() => {
    if (petted) {
      hostRef.current?.pet();
    }
  }, [petted]);

  return <div className='ravenna__solid' ref={holderRef} />;
};

export default RavennaStudio;
