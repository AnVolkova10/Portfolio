import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import {
  filterProjects,
  getProjectsByCategory,
  orderProjects,
} from '../../data/projects';
import { renderOnPage } from '../../test/render';
import { Projects } from './Projects';

const professional = getProjectsByCategory('professional', 'en');
const own = getProjectsByCategory('own', 'en');

/** The Code side of the section: the one that is showing. */
const codePanel = () =>
  within(
    document.querySelector<HTMLElement>('.pair__panel--code') ?? document.body,
  );

/** Opens one of the lists of the bar and picks a choice from it. */
const choose = async (list: RegExp, choice: string) => {
  await userEvent.click(codePanel().getByRole('combobox', { name: list }));
  await userEvent.click(codePanel().getByRole('option', { name: choice }));
};

describe('Projects', () => {
  it('shows the first projects and tells how many there are', () => {
    renderOnPage(<Projects />);

    expect(
      codePanel().getAllByRole('button', { name: /^See details of/ }),
    ).toHaveLength(6);
    expect(
      codePanel().getByRole('button', {
        name: `Show all ${professional.length}`,
      }),
    ).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens the whole list and folds it again', async () => {
    renderOnPage(<Projects />);

    await userEvent.click(
      codePanel().getByRole('button', { name: /^Show all/ }),
    );
    expect(
      codePanel().getAllByRole('button', { name: /^See details of/ }),
    ).toHaveLength(professional.length);

    await userEvent.click(
      codePanel().getByRole('button', { name: 'Show fewer' }),
    );
    expect(
      await codePanel().findByRole('button', { name: /^Show all/ }),
    ).toBeInTheDocument();
    expect(
      codePanel().getAllByRole('button', { name: /^See details of/ }),
    ).toHaveLength(6);
  });

  it('changes group with its filter', async () => {
    renderOnPage(<Projects />);

    const filter = codePanel().getByRole('button', { name: /^My apps/ });

    await userEvent.click(filter);

    expect(filter).toHaveAttribute('aria-pressed', 'true');
    expect(
      codePanel().getAllByRole('button', { name: /^See details of/ }),
    ).toHaveLength(Math.min(own.length, 6));
    expect(
      codePanel().getByRole('button', {
        name: `See details of ${own[0].title}`,
      }),
    ).toBeInTheDocument();
  });

  it('opens the detail of a project, with its links leaving the site', async () => {
    renderOnPage(<Projects />);

    const first = professional[0];

    await userEvent.click(
      codePanel().getByRole('button', {
        name: `See details of ${first.title}`,
      }),
    );

    const dialog = screen.getByRole('dialog', { name: first.title });

    expect(dialog).toHaveTextContent(first.role);

    for (const link of within(dialog).queryAllByRole('link')) {
      expect(link).toHaveAttribute('target', '_blank');
    }
  });

  it('marks what a campaign won on its card and says it in its detail', async () => {
    renderOnPage(<Projects />);

    const card = (title: string) =>
      codePanel().getByRole('button', { name: `See details of ${title}` });
    const awarded = card('Conexión YPF: WebLens');

    expect(awarded.querySelector('.project-card__awards')).toHaveTextContent(
      'Smarties',
    );
    expect(
      card('belo: Agent Arena').querySelector('.project-card__awards'),
    ).toBeNull();

    await userEvent.click(awarded);

    const dialog = screen.getByRole('dialog', {
      name: 'Conexión YPF: WebLens',
    });

    expect(within(dialog).getByText('Awards')).toBeInTheDocument();
    expect(dialog).toHaveTextContent(
      /Premio \+Digital 2026 · Silver and 3\sBronzes/,
    );
  });

  it('puts the group in the order asked for', async () => {
    renderOnPage(<Projects />);

    const first = () =>
      codePanel().getAllByRole('button', { name: /^See details of/ })[0];
    const newest = orderProjects(professional, 'newest')[0];

    expect(first()).toHaveAccessibleName(
      `See details of ${professional[0].title}`,
    );

    await choose(/^Sort/, 'Newest');

    expect(first()).toHaveAccessibleName(`See details of ${newest.title}`);
    expect(
      codePanel().getByRole('combobox', { name: 'Sort: Newest' }),
    ).toBeInTheDocument();
  });

  it('offers the order by prizes only where something won', async () => {
    renderOnPage(<Projects />);

    await userEvent.click(codePanel().getByRole('combobox', { name: /^Sort/ }));
    expect(
      codePanel().getByRole('option', { name: 'Awarded' }),
    ).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');

    await userEvent.click(
      codePanel().getByRole('button', { name: /^My apps/ }),
    );

    await userEvent.click(codePanel().getByRole('combobox', { name: /^Sort/ }));

    expect(codePanel().queryByRole('option', { name: 'Awarded' })).toBeNull();
    expect(
      codePanel().getByRole('option', { name: 'Featured' }),
    ).toHaveAttribute('aria-selected', 'true');
  });

  it('narrows the group by the kind of work and by the format', async () => {
    renderOnPage(<Projects />);

    const fullStack = filterProjects(professional, {
      work: 'fullstack',
      format: 'all',
    });
    const both = filterProjects(professional, {
      work: 'fullstack',
      format: 'phygital',
    });

    await choose(/^Work/, 'Full stack');
    expect(
      codePanel().getAllByRole('button', { name: /^See details of/ }),
    ).toHaveLength(Math.min(fullStack.length, 6));

    await choose(/^Format/, 'Phygital');
    expect(
      codePanel().getAllByRole('button', { name: /^See details of/ }),
    ).toHaveLength(both.length);
    expect(both.length).toBeGreaterThan(0);
  });

  it('says so when two filters leave nothing, and offers the way back', async () => {
    renderOnPage(<Projects />);

    await userEvent.click(
      codePanel().getByRole('button', { name: /^My apps/ }),
    );
    await choose(/^Work/, '3D & AR');
    // In this group the only format is the screen, so the two never cross out.
    expect(
      codePanel().queryByText('No projects match those two filters together.'),
    ).toBeNull();

    await userEvent.click(
      codePanel().getByRole('button', { name: /^Professional/ }),
    );
    await choose(/^Work/, 'On-site work');
    await choose(/^Format/, 'Digital');
    expect(
      codePanel().getByText('No projects match those two filters together.'),
    ).toBeInTheDocument();

    await userEvent.click(
      codePanel().getByRole('button', { name: 'Clear filters' }),
    );
    expect(
      codePanel().getByRole('combobox', { name: 'Work: All' }),
    ).toBeInTheDocument();
    expect(
      codePanel().getAllByRole('button', { name: /^See details of/ }),
    ).toHaveLength(6);
  });

  it('writes the section in Spanish too', () => {
    renderOnPage(<Projects />, 'es');

    expect(
      codePanel().getByRole('button', {
        name: `Ver los ${professional.length}`,
      }),
    ).toBeInTheDocument();
  });
});
