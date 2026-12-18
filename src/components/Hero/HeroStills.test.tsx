import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HeroStills } from './HeroStills';

describe('HeroStills', () => {
  it('is one picture for whoever cannot see it', () => {
    render(<HeroStills pictures={['/a.jpg', '/b.jpg']} label='Two stills' />);

    expect(screen.getByRole('img', { name: 'Two stills' })).toBeInTheDocument();
  });

  it('runs every picture twice, so the loop has no seam', () => {
    const { container } = render(
      <HeroStills pictures={['/a.jpg', '/b.jpg', '/c.jpg']} label='Stills' />,
    );
    const shown = [...container.querySelectorAll('img')].map((picture) =>
      picture.getAttribute('src'),
    );

    expect(shown).toEqual([
      '/a.jpg',
      '/b.jpg',
      '/c.jpg',
      '/a.jpg',
      '/b.jpg',
      '/c.jpg',
    ]);
  });
});
