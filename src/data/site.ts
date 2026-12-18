import type { Locale } from '../types/project';

/** The title and description of the page, for the tab and for search engines. */
export const siteMeta: Record<Locale, { title: string; description: string }> =
  {
    es: {
      title: 'Ángela Curzi · Creative Dev',
      description:
        'Portfolio de Ángela Curzi (Volkova), creative developer: activaciones de marca, experiencias en tiempo real, instalaciones interactivas y 3D.',
    },
    en: {
      title: 'Ángela Curzi · Creative Dev',
      description:
        'Portfolio of Ángela Curzi (Volkova), creative developer: brand activations, real-time experiences, interactive installations and 3D.',
    },
  };

export const email = 'curzi.angela@gmail.com';

export const socialLinks = [
  {
    href: 'https://www.linkedin.com/in/%C3%A1ngela-curzi-572372ba/',
    label: 'LinkedIn',
    handle: 'Ángela Curzi',
  },
  {
    href: 'https://github.com/AnVolkova10',
    label: 'GitHub',
    handle: 'AnVolkova10',
  },
  {
    href: 'https://youtube.com/@anvolkova10',
    label: 'YouTube',
    handle: '@anvolkova10',
  },
];
