import './ProjectCardStyles.scss';
import { projectsCopy } from '../../data/copy';
import { useLanguage } from '../../i18n/useLanguage';
import type { ProjectView } from '../../types/project';
import { Laurel } from '../Laurel/Laurel';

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
        {/* The name of the button is its label, so this is for the eye: the
            detail view says the prizes in words. */}
        {project.awards.length > 0 && (
          <span className='project-card__awards' aria-hidden='true'>
            {project.awards.map((award) => (
              <span className='project-card__award' key={award.festival}>
                <Laurel
                  className='project-card__laurel'
                  metal={award.best}
                  count={award.count > 1 ? award.count : undefined}
                />
                <span className='project-card__award-text'>
                  <span className='project-card__award-name'>
                    {award.short}
                  </span>
                  <span
                    className={`project-card__award-metals project-card__award-metals--${award.best}`}
                  >
                    {award.metals.join(' · ')}
                  </span>
                </span>
              </span>
            ))}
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
