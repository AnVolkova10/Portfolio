import './ProjectDialogStyles.scss';
import { useEffect, useRef } from 'react';
import type { MouseEvent } from 'react';
import { projectsCopy } from '../../data/copy';
import { useLanguage } from '../../i18n/useLanguage';
import { useSide } from '../../side/sideContext';
import type { ProjectCardViewModel } from '../../types/project';

interface ProjectDialogProps {
  project: ProjectCardViewModel | null;
  onClose: () => void;
}

export const ProjectDialog = ({ project, onClose }: ProjectDialogProps) => {
  const { locale } = useLanguage();
  const { side } = useSide();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (project && !dialog.open) {
      dialog.showModal();
    } else if (!project && dialog.open) {
      dialog.close();
    }
  }, [project]);

  // A click on the backdrop lands on the dialog element itself.
  const onDialogClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) {
      onClose();
    }
  };

  const links = project
    ? [
        { url: project.liveUrl, label: projectsCopy.links.live },
        { url: project.demoUrl, label: projectsCopy.links.demo },
        { url: project.caseStudyUrl, label: projectsCopy.links.caseStudy },
        { url: project.link, label: projectsCopy.links.repository },
      ].filter(
        (link, index, all) =>
          link.url && all.findIndex((other) => other.url === link.url) === index,
      )
    : [];

  return (
    <dialog
      className={`project-dialog project-dialog--${side}`}
      ref={dialogRef}
      aria-labelledby='project-dialog-title'
      onClose={onClose}
      onClick={onDialogClick}
    >
      {project && (
        <article className='project-dialog__sheet'>
          <button
            className='project-dialog__close'
            type='button'
            onClick={onClose}
          >
            {projectsCopy.close[locale]} ✕
          </button>
          {/* The whole picture, in its own shape: covers are not all alike. */}
          <img
            className='project-dialog__cover'
            src={project.imgUrl}
            alt={project.imgAlt ?? ''}
            width={project.imgWidth}
            height={project.imgHeight}
          />
          <div className='project-dialog__body'>
            <p className='project-dialog__meta'>
              <span>{projectsCopy.categories[project.category][locale]}</span>
              <span>{project.date}</span>
              {project.workInProgress && (
                <span>{projectsCopy.wip[locale]}</span>
              )}
            </p>
            <h2 className='project-dialog__title' id='project-dialog-title'>
              {project.title}
            </h2>
            <dl className='project-dialog__facts'>
              <div>
                <dt>{projectsCopy.role[locale]}</dt>
                <dd>{project.role}</dd>
              </div>
              {project.client && (
                <div>
                  <dt>{projectsCopy.client[locale]}</dt>
                  <dd>{project.client}</dd>
                </div>
              )}
            </dl>
            <p className='project-dialog__summary'>{project.summary}</p>
          </div>
          <div className='project-dialog__extra'>
            <p className='project-dialog__label'>
              {project.category === 'audiovisual' ||
              project.category === 'beyond-code'
                ? projectsCopy.tools[locale]
                : projectsCopy.stack[locale]}
            </p>
            <ul className='project-dialog__stack'>
              {project.stackList.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            {project.aiUsage && (
              <p className='project-dialog__ai'>{project.aiUsage}</p>
            )}
          </div>
          {links.length > 0 && (
            <div className='project-dialog__links'>
              {links.map((link) => (
                <a
                  key={link.url}
                  href={link.url}
                  target='_blank'
                  rel='noreferrer'
                >
                  {link.label[locale]} ↗
                </a>
              ))}
            </div>
          )}
        </article>
      )}
    </dialog>
  );
};
