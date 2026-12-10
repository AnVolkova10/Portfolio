import './ProjectsStyles.scss';
import { useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { projectsCopy } from '../../data/copy';
import { getProjectsByCategory, sideCategories } from '../../data/projects';
import { useLanguage } from '../../i18n/useLanguage';
import type { Side } from '../../side/sideContext';
import type { ProjectView, ProjectCategory } from '../../types/project';
import { Button } from '../Button/Button';
import { Pair } from '../Pair/Pair';
import { ProjectCard } from '../ProjectCard/ProjectCard';
import { ProjectDialog } from '../ProjectDialog/ProjectDialog';
import { Section } from '../Section/Section';
import { useFoldingList } from './useFoldingList';

/** Cards shown before "show all": two rows on a wide screen. */
const FIRST_CARDS = 6;

interface ProjectsPanelProps {
  side: Side;
  onOpen: (project: ProjectView) => void;
}

const ProjectsPanel = ({ side, onOpen }: ProjectsPanelProps) => {
  const { locale } = useLanguage();
  const [category, setCategory] = useState<ProjectCategory>(
    sideCategories[side][0],
  );
  const { listRef, anchorRef, expanded, open, showAll, showFewer, reset } =
    useFoldingList<HTMLUListElement, HTMLDivElement>(FIRST_CARDS, category);
  const groups = useMemo(
    () =>
      sideCategories[side].map((id) => ({
        id,
        projects: getProjectsByCategory(id, locale),
      })),
    [side, locale],
  );
  const projects =
    groups.find((group) => group.id === category)?.projects ?? [];
  const shown = open ? projects : projects.slice(0, FIRST_CARDS);

  return (
    <Section
      className='projects'
      eyebrow={projectsCopy.eyebrow[locale]}
      title={projectsCopy.title[side][locale]}
    >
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
              reset();
              setCategory(group.id);
            }}
          >
            {projectsCopy.categories[group.id][locale]}
            <span>{group.projects.length}</span>
          </button>
        ))}
      </div>
      <ul className='projects__grid' ref={listRef}>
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
        <div className='projects__more' ref={anchorRef}>
          <Button
            aria-expanded={expanded}
            onClick={expanded ? showFewer : showAll}
          >
            {expanded
              ? projectsCopy.showLess[locale]
              : `${projectsCopy.showAll[locale]} ${projects.length}`}
          </Button>
        </div>
      )}
    </Section>
  );
};

export const Projects = () => {
  const [open, setOpen] = useState<ProjectView | null>(null);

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
