import './ProjectCardStyles.scss';
import { projectsCopy } from '../../data/copy';
import { useLanguage } from '../../i18n/useLanguage';
import type { ProjectView } from '../../types/project';

interface ProjectCardProps {
  project: ProjectView;
  onOpen: (project: ProjectView) => void;
}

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
          src={project.cover.url}
          alt={project.cover.alt}
          width={project.cover.width}
          height={project.cover.height}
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
      </span>
      <span className='project-card__title'>
        {/* Inline, so its underline follows the words from line to line. */}
        <span>{project.title}</span>
      </span>
      <span className='project-card__description'>{project.description}</span>
      {project.cardStack.length > 0 && (
        <span className='project-card__stack'>
          {project.cardStack.join(' · ')}
        </span>
      )}
    </button>
  );
};
