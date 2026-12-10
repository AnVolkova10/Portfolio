import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './Button';

describe('Button', () => {
  it('is a button that acts when there is nowhere to go', async () => {
    const onClick = vi.fn();

    render(<Button onClick={onClick}>Send</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));

    expect(onClick).toHaveBeenCalledOnce();
  });

  it('does not submit a form unless it is asked to', () => {
    render(<Button>Send</Button>);

    expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
  });

  it('is a link when it has somewhere to go', () => {
    render(<Button href='#projects'>See projects</Button>);

    const link = screen.getByRole('link', { name: 'See projects' });

    expect(link).toHaveAttribute('href', '#projects');
    expect(link).not.toHaveAttribute('target');
  });

  it('carries its label again for the curtain to draw', () => {
    render(<Button href='#projects'>See projects</Button>);

    expect(screen.getByRole('link')).toHaveAttribute(
      'data-label',
      'See projects',
    );
  });

  it('opens links that leave the site in a new tab, and says so', () => {
    render(
      <Button href='https://example.com' external>
        Open the project
      </Button>,
    );

    const link = screen.getByRole('link', { name: /Open the project/ });

    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noreferrer');
    expect(link).toHaveTextContent('↗');
  });

  it('does nothing while it is disabled', async () => {
    const onClick = vi.fn();

    render(
      <Button onClick={onClick} disabled>
        Sending
      </Button>,
    );
    await userEvent.click(screen.getByRole('button'));

    expect(onClick).not.toHaveBeenCalled();
  });
});
