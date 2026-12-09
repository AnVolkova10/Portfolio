import './ProjectCardStyles.scss';
import { projectsCopy } from '../../data/copy';
import { useLanguage } from '../../i18n/useLanguage';
import type { ProjectCardViewModel } from '../../types/project';

interface ProjectCardProps {
  project: ProjectCardViewModel;
  onOpen: (project: ProjectCardViewModel) => void;
}

/** How many of the core stack items fit under the title before the card gets noisy. */
const STACK_PREVIEW = 3;

export const ProjectCard = ({ project, onOpen }: ProjectCardProps) => {
  const { locale } = useLanguage();

  return (
    <button
      className='project-card'
      type='button'
      aria-label={`${projectsCopy.open[locale]} ${project.title}`}
      onClick={() => onOpen(project)}
    >
      <span className='project-card__cover'>
        <img
          src={project.imgUrl}
          alt={project.imgAlt ?? ''}
          width={project.imgWidth}
          height={project.imgHeight}
          loading='lazy'
          decoding='async'
        />
        {project.workInProgress && (
          <span className='project-card__badge'>
            {projectsCopy.wip[locale]}
          </span>
        )}
      </span>
      <span className='project-card__meta'>
        <span>{project.date}</span>
        {project.aiAssisted && <span>{projectsCopy.aiAssisted[locale]}</span>}
      </span>
      <span className='project-card__title'>{project.title}</span>
      <span className='project-card__description'>{project.description}</span>
      {project.category !== 'audiovisual' && (
        <span className='project-card__stack'>
          {project.coreStack.slice(0, STACK_PREVIEW).join(' · ')}
        </span>
      )}
    </button>
  );
};
