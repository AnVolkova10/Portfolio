import './ProjectDialogStyles.scss';
import { useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { projectsCopy } from '../../data/copy';
import { useLanguage } from '../../i18n/useLanguage';
import { useSide } from '../../side/sideContext';
import type { ProjectView } from '../../types/project';
import { Button } from '../Button/Button';
import { Slideshow } from '../Slideshow/Slideshow';

interface ProjectDialogProps {
  project: ProjectView | null;
  onClose: () => void;
}

export const ProjectDialog = ({
  project: open,
  onClose,
}: ProjectDialogProps) => {
  const { locale } = useLanguage();
  const { side } = useSide();
  const dialogRef = useRef<HTMLDialogElement>(null);
  // The sheet keeps its last project while the dialog eases out.
  const [project, setProject] = useState(open);

  if (open && open !== project) {
    setProject(open);
  }

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // A click on the backdrop lands on the dialog element itself.
  const onDialogClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) {
      onClose();
    }
  };

  const links = project
    ? [
        { url: project.links.live, label: projectsCopy.links.live },
        { url: project.links.demo, label: projectsCopy.links.demo },
        { url: project.links.caseStudy, label: projectsCopy.links.caseStudy },
        { url: project.links.repository, label: projectsCopy.links.repository },
      ].filter(
        (link, index, all) =>
          link.url &&
          all.findIndex((other) => other.url === link.url) === index,
      )
    : [];
  // Only code projects mark the core of their stack: on the other side the
  // list is short and all of it would be marked.
  const pictureLabel = (position: number, total: number): string =>
    projectsCopy.picture[locale]
      .replace('{position}', String(position))
      .replace('{total}', String(total));
  const marksCore = project?.side === 'code';
  const core = new Set(project?.coreStack);
  // The core of the stack first, in its own order.
  const stack = project
    ? [...project.coreStack, ...project.stack.filter((item) => !core.has(item))]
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
            aria-label={projectsCopy.close[locale]}
            onClick={onClose}
          >
            {/* The word comes out of the cross when the pointer is on it. */}
            <span className='project-dialog__close-word' aria-hidden='true'>
              <span>{projectsCopy.close[locale]}</span>
            </span>
            <svg viewBox='0 0 24 24' aria-hidden='true'>
              <path d='M6 6l12 12M18 6L6 18' />
            </svg>
          </button>
          {project.gallery.length > 0 ? (
            // It only takes turns while the detail view is open.
            <Slideshow
              key={project.id}
              className='project-dialog__gallery'
              pictures={project.gallery}
              playing={Boolean(open)}
              label={projectsCopy.gallery[locale]}
              pictureLabel={pictureLabel}
            />
          ) : (
            // The whole picture, in its own shape: covers are not all alike.
            <img
              className='project-dialog__cover'
              src={project.cover.url}
              alt={project.cover.alt}
              width={project.cover.width}
              height={project.cover.height}
            />
          )}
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
              {project.side === 'code'
                ? projectsCopy.stack[locale]
                : projectsCopy.tools[locale]}
            </p>
            <ul className='project-dialog__stack'>
              {stack.map((item) => (
                <li
                  key={item}
                  className={
                    marksCore && core.has(item) ? 'is-core' : undefined
                  }
                >
                  {item}
                </li>
              ))}
            </ul>
            {project.aiUsage && (
              <p className='project-dialog__ai'>{project.aiUsage}</p>
            )}
          </div>
          {links.length > 0 && (
            <div className='project-dialog__links'>
              {links.map((link) => (
                <Button key={link.url} href={link.url} size='small' external>
                  {link.label[locale]}
                </Button>
              ))}
            </div>
          )}
        </article>
      )}
    </dialog>
  );
};
