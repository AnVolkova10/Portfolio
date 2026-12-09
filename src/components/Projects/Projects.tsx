import './ProjectsStyles.scss';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { projectsCopy } from '../../data/copy';
import { getProjectsByCategory } from '../../data/projects';
import { useLanguage } from '../../i18n/useLanguage';
import type { Side } from '../../side/sideContext';
import type {
  ProjectCardViewModel,
  ProjectCategory,
} from '../../types/project';
import { Divider } from '../Divider/Divider';
import { Pair } from '../Pair/Pair';
import { ProjectCard } from '../ProjectCard/ProjectCard';
import { ProjectDialog } from '../ProjectDialog/ProjectDialog';

/** Which groups of the catalogue live on each side, in the order they show. */
const GROUPS: Record<Side, ProjectCategory[]> = {
  code: ['professional', 'own', 'lab'],
  beyond: ['beyond-code', 'audiovisual'],
};

/** Cards shown before "show all": two rows on a wide screen. */
const FIRST_CARDS = 6;

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Eases the height of the grid from one size to another. It leaves no style
 * behind: when it ends, the grid is as tall as its cards again.
 */
const easeHeight = (
  grid: HTMLElement,
  from: number,
  to: number,
  fill: FillMode = 'none',
) =>
  grid.animate(
    [
      { height: `${from}px`, overflow: 'clip' },
      { height: `${to}px`, overflow: 'clip' },
    ],
    {
      duration: Math.min(Math.max(Math.abs(to - from) * 0.4, 450), 950),
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      fill,
    },
  );

/** A list that is folding away: its animation, and what keeps the button still. */
interface Folding {
  animation: Animation;
  hold: () => void;
}

interface ProjectsPanelProps {
  side: Side;
  onOpen: (project: ProjectCardViewModel) => void;
}

const ProjectsPanel = ({ side, onOpen }: ProjectsPanelProps) => {
  const { locale } = useLanguage();
  const [category, setCategory] = useState<ProjectCategory>(GROUPS[side][0]);
  // `expanded` is what was asked for; `open` is whether the cards past the
  // first ones are on the page. They differ while the list folds away.
  const [expanded, setExpanded] = useState(false);
  const [open, setOpen] = useState(false);
  const gridRef = useRef<HTMLUListElement>(null);
  const moreRef = useRef<HTMLButtonElement>(null);
  /** The height the grid had before the change that is being shown. */
  const heightBefore = useRef<number | null>(null);
  const folding = useRef<Folding | null>(null);
  const groups = useMemo(
    () =>
      GROUPS[side].map((id) => ({
        id,
        projects: getProjectsByCategory(id, locale),
      })),
    [side, locale],
  );
  const projects = groups.find((group) => group.id === category)?.projects ?? [];
  const shown = open ? projects : projects.slice(0, FIRST_CARDS);

  // After the cards change (more of them, or another group), the grid grows
  // or shrinks to its new height instead of jumping to it.
  useLayoutEffect(() => {
    const grid = gridRef.current;
    const from = heightBefore.current;
    const fold = folding.current;

    heightBefore.current = null;
    folding.current = null;

    // The folded list held its last height until its cards were gone. Now
    // they are: let go of it, with the button still in its place.
    if (fold) {
      fold.animation.cancel();
      fold.hold();
    }

    if (!grid || from === null || prefersReducedMotion()) {
      return;
    }

    const to = grid.offsetHeight;

    if (Math.abs(to - from) > 1) {
      easeHeight(grid, from, to);
    }
  }, [open, category]);

  const remember = () => {
    heightBefore.current = gridRef.current?.offsetHeight ?? null;
  };

  const showAll = () => {
    remember();
    setExpanded(true);
    setOpen(true);
  };

  // The list folds up towards its first cards while the button stays where
  // it is on the screen; only then do the other cards leave the page.
  const showFewer = () => {
    const grid = gridRef.current;
    const more = moreRef.current;
    const last = grid?.children[FIRST_CARDS - 1];

    setExpanded(false);

    if (!grid || !more || !last) {
      setOpen(false);

      return;
    }

    const from = grid.offsetHeight;
    const to =
      last.getBoundingClientRect().bottom - grid.getBoundingClientRect().top;
    const buttonTop = more.getBoundingClientRect().top;
    const hold = () => {
      const drift = more.getBoundingClientRect().top - buttonTop;

      if (Math.abs(drift) > 0.5) {
        window.scrollBy({ top: drift, behavior: 'instant' });
      }
    };

    const animation = easeHeight(
      grid,
      from,
      to,
      'forwards',
    );

    folding.current = { animation, hold };

    if (prefersReducedMotion()) {
      animation.finish();
      setOpen(false);

      return;
    }

    let frame = requestAnimationFrame(function follow() {
      hold();
      frame = requestAnimationFrame(follow);
    });

    animation.finished
      .catch(() => undefined)
      .then(() => {
        cancelAnimationFrame(frame);
        setOpen(false);
      });
  };

  return (
    <div className='projects'>
      <Divider />
      <div className='projects__inner'>
        <p className='projects__eyebrow'>{projectsCopy.eyebrow[locale]}</p>
        <h2 className='projects__title'>
          {projectsCopy.title[side][locale]}
        </h2>
        <div
          className='projects__filters'
          role='group'
          aria-label={projectsCopy.filters[locale]}
        >
          {groups.map((group) => (
            <button
              key={group.id}
              type='button'
              aria-pressed={category === group.id}
              onClick={() => {
                // A list caught folding is dropped where it is.
                folding.current?.animation.cancel();
                folding.current = null;
                remember();
                setCategory(group.id);
                setExpanded(false);
                setOpen(false);
              }}
            >
              {projectsCopy.categories[group.id][locale]}
              <span>{group.projects.length}</span>
            </button>
          ))}
        </div>
        <ul className='projects__grid' ref={gridRef}>
          {shown.map((project, index) => (
            <li
              key={project.id}
              // Its turn to come in, within its own row of six.
              style={{ '--order': index % FIRST_CARDS } as CSSProperties}
            >
              <ProjectCard project={project} onOpen={onOpen} />
            </li>
          ))}
        </ul>
        {projects.length > FIRST_CARDS && (
          <button
            className='projects__more'
            type='button'
            aria-expanded={expanded}
            ref={moreRef}
            data-label={
              expanded
                ? projectsCopy.showLess[locale]
                : `${projectsCopy.showAll[locale]} ${projects.length}`
            }
            onClick={expanded ? showFewer : showAll}
          >
            {expanded
              ? projectsCopy.showLess[locale]
              : `${projectsCopy.showAll[locale]} ${projects.length}`}
          </button>
        )}
      </div>
    </div>
  );
};

export const Projects = () => {
  const [open, setOpen] = useState<ProjectCardViewModel | null>(null);

  return (
    <>
      <Pair
        id='projects'
        code={<ProjectsPanel side='code' onOpen={setOpen} />}
        beyond={<ProjectsPanel side='beyond' onOpen={setOpen} />}
      />
      <ProjectDialog project={open} onClose={() => setOpen(null)} />
    </>
  );
};
