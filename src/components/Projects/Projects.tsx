import './ProjectsStyles.scss';
import { useMemo, useState } from 'react';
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

interface ProjectsPanelProps {
  side: Side;
  onOpen: (project: ProjectCardViewModel) => void;
}

const ProjectsPanel = ({ side, onOpen }: ProjectsPanelProps) => {
  const { locale } = useLanguage();
  const [category, setCategory] = useState<ProjectCategory>(GROUPS[side][0]);
  const [expanded, setExpanded] = useState(false);
  const groups = useMemo(
    () =>
      GROUPS[side].map((id) => ({
        id,
        projects: getProjectsByCategory(id, locale),
      })),
    [side, locale],
  );
  const projects = groups.find((group) => group.id === category)?.projects ?? [];
  const shown = expanded ? projects : projects.slice(0, FIRST_CARDS);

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
                setCategory(group.id);
                setExpanded(false);
              }}
            >
              {projectsCopy.categories[group.id][locale]}
              <span>{group.projects.length}</span>
            </button>
          ))}
        </div>
        <ul className='projects__grid'>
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
            onClick={() => setExpanded((value) => !value)}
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
