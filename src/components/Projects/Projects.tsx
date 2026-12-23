import './ProjectsStyles.scss';
import { useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { projectsCopy } from '../../data/copy';
import {
  filterProjects,
  formatsIn,
  getProjectsByCategory,
  orderProjects,
  ordersFor,
  sideCategories,
  worksIn,
  type ProjectFilter,
  type ProjectOrder,
} from '../../data/projects';
import { useLanguage } from '../../i18n/useLanguage';
import type { Side } from '../../side/sideContext';
import type { ProjectView, ProjectCategory } from '../../types/project';
import { track } from '../../utils/analytics';
import { Button } from '../Button/Button';
import { Pair } from '../Pair/Pair';
import { ProjectCard } from '../ProjectCard/ProjectCard';
import { ProjectDialog } from '../ProjectDialog/ProjectDialog';
import { Section } from '../Section/Section';
import { Select } from '../Select/Select';
import { useFoldingList } from './useFoldingList';

const NO_FILTER: ProjectFilter = { work: 'all', format: 'all' };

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
  const [asked, setAsked] = useState<ProjectOrder>('featured');
  const [wanted, setWanted] = useState<ProjectFilter>(NO_FILTER);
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
  const inGroup = useMemo(
    () => groups.find((group) => group.id === category)?.projects ?? [],
    [groups, category],
  );
  const works = useMemo(() => worksIn(inGroup), [inGroup]);
  const formats = useMemo(() => formatsIn(inGroup), [inGroup]);
  // What another group was narrowed to may not exist in this one.
  const filter = useMemo<ProjectFilter>(
    () => ({
      work: works.some((work) => work === wanted.work) ? wanted.work : 'all',
      format: formats.some((format) => format === wanted.format)
        ? wanted.format
        : 'all',
    }),
    [works, formats, wanted],
  );
  const matching = useMemo(
    () => filterProjects(inGroup, filter),
    [inGroup, filter],
  );
  const orders = useMemo(() => ordersFor(matching), [matching]);
  // A group without prizes cannot be put in order by them: the usual order.
  const order = orders.includes(asked) ? asked : 'featured';
  const projects = useMemo(
    () => orderProjects(matching, order),
    [matching, order],
  );
  const narrow = (next: Partial<ProjectFilter>) => {
    reset();
    setWanted({ ...filter, ...next });
  };
  const shown = open ? projects : projects.slice(0, FIRST_CARDS);

  return (
    <Section
      className='projects'
      eyebrow={projectsCopy.eyebrow[locale]}
      title={projectsCopy.title[side][locale]}
    >
      <div className='projects__bar'>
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
                track('project_group', {
                  content_type: 'group',
                  content_id: group.id,
                });
              }}
            >
              {projectsCopy.categories[group.id][locale]}
              <span>{group.projects.length}</span>
            </button>
          ))}
        </div>
        <div className='projects__tools'>
          {works.length > 0 && (
            <>
              <Select
                label={projectsCopy.work[locale]}
                options={[
                  { id: 'all', label: projectsCopy.all[locale] },
                  ...works.map((id) => ({
                    id,
                    label: projectsCopy.works[id][locale],
                  })),
                ]}
                value={filter.work}
                quiet='all'
                onChange={(work) => {
                  narrow({ work });
                  track('project_filter', {
                    content_type: 'work',
                    content_id: work,
                  });
                }}
              />
              <Select
                label={projectsCopy.format[locale]}
                options={[
                  { id: 'all', label: projectsCopy.all[locale] },
                  ...formats.map((id) => ({
                    id,
                    label: projectsCopy.formats[id][locale],
                  })),
                ]}
                value={filter.format}
                quiet='all'
                onChange={(format) => {
                  narrow({ format });
                  track('project_filter', {
                    content_type: 'format',
                    content_id: format,
                  });
                }}
              />
            </>
          )}
          <Select
            className='select--end'
            label={projectsCopy.order[locale]}
            options={orders.map((id) => ({
              id,
              label: projectsCopy.orders[id][locale],
            }))}
            value={order}
            quiet='featured'
            onChange={(next) => {
              reset();
              setAsked(next);
              track('project_order', {
                content_type: 'order',
                content_id: next,
              });
            }}
          />
        </div>
      </div>
      {projects.length === 0 && (
        <p className='projects__empty'>
          {projectsCopy.empty[locale]}{' '}
          <button type='button' onClick={() => narrow(NO_FILTER)}>
            {projectsCopy.clear[locale]}
          </button>
        </p>
      )}
      <ul className='projects__grid' ref={listRef}>
        {shown.map((project, index) => (
          <li
            // A new order is a new list: the cards come in again.
            key={`${order}-${filter.work}-${filter.format}-${project.id}`}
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
            onClick={() => {
              if (expanded) {
                showFewer();

                return;
              }

              showAll();
              track('project_show_all', {
                content_type: 'group',
                content_id: category,
              });
            }}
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
  const openedAt = useRef(0);
  const openProject = (project: ProjectView) => {
    setOpen(project);
    openedAt.current = Date.now();
    track('project_open', {
      content_type: project.category,
      content_id: project.id,
    });
  };
  const closeProject = () => {
    if (open) {
      track('project_close', {
        content_type: open.category,
        content_id: open.id,
        value: Math.round((Date.now() - openedAt.current) / 1000),
      });
    }

    setOpen(null);
  };

  return (
    <>
      <Pair
        id='projects'
        code={<ProjectsPanel side='code' onOpen={openProject} />}
        beyond={<ProjectsPanel side='beyond' onOpen={openProject} />}
      />
      <ProjectDialog project={open} onClose={closeProject} />
    </>
  );
};
