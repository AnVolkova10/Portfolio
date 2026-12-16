import './ProjectDialogStyles.scss';
import { useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { projectsCopy } from '../../data/copy';
import { useLanguage } from '../../i18n/useLanguage';
import { useSide } from '../../side/sideContext';
import type { ProjectView } from '../../types/project';
import { Button } from '../Button/Button';
import { Laurel } from '../Laurel/Laurel';
import { Slideshow } from '../Slideshow/Slideshow';

interface ProjectDialogProps {
  project: ProjectView | null;
  onClose: () => void;
}

/** A short list in words: "Plata y 3 Bronces", "Oro, Plata y Bronce". */
const inWords = (items: string[], and: string): string =>
  items.length < 2
    ? items.join('')
    : `${items.slice(0, -1).join(', ')} ${and} ${items[items.length - 1]}`;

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

  const links = project?.links ?? [];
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
                <span className='project-dialog__wip'>
                  {projectsCopy.wip[locale]}
                </span>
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
              {project.awards.length > 0 && (
                <div>
                  <dt>{projectsCopy.awards[locale]}</dt>
                  <dd>
                    <ul className='project-dialog__awards'>
                      {project.awards.map((award) => (
                        <li key={award.festival}>
                          <Laurel
                            className='project-dialog__laurel'
                            metal={award.best}
                          />
                          <span>
                            {award.festival} ·{' '}
                            <strong
                              className={`project-dialog__metals project-dialog__metals--${award.best}`}
                            >
                              {inWords(award.metals, projectsCopy.and[locale])}
                            </strong>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </dd>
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
            <div
              className={[
                'project-dialog__links',
                links.length === 3 && 'project-dialog__links--many',
                links.length > 3 && 'project-dialog__links--grid',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {links.map((link) => (
                <Button key={link.url} href={link.url} size='small' external>
                  {link.label}
                </Button>
              ))}
            </div>
          )}
        </article>
      )}
    </dialog>
  );
};
