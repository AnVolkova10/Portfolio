import type { Locale, LocalizedText } from '../types/project';

/**
 * Stack items that are words and not the name of a technology: `projects.json`
 * has them in Spanish, and this is how each one reads in both languages.
 */
export const stackLabels: Record<string, LocalizedText> = {
  'Adaptación de guion': {
    es: 'Adaptación de guion',
    en: 'Screenplay Adaptation',
  },
  Animación: { es: 'Animación', en: 'Animation' },
  'Cine experimental': { es: 'Cine experimental', en: 'Experimental Film' },
  'Community Management': {
    es: 'Gestión de comunidades',
    en: 'Community Management',
  },
  'Contenido para redes sociales': {
    es: 'Contenido para redes sociales',
    en: 'Social Media Content',
  },
  'Contenido educativo': {
    es: 'Contenido educativo',
    en: 'Educational Content',
  },
  Dirección: { es: 'Dirección', en: 'Directing' },
  'Dirección de fotografía': {
    es: 'Dirección de fotografía',
    en: 'Cinematography',
  },
  Documental: { es: 'Documental', en: 'Documentary' },
  'Edición de video': { es: 'Edición de video', en: 'Video Editing' },
  Facilitación: { es: 'Facilitación', en: 'Facilitation' },
  'Fútbol 5': { es: 'Fútbol 5', en: '5-a-Side Football' },
  'Fútbol 7': { es: 'Fútbol 7', en: '7-a-Side Football' },
  'Ala derecha': { es: 'Ala derecha', en: 'Right Winger' },
  'Volante central': { es: 'Volante central', en: 'Holding Midfielder' },
  Guion: { es: 'Guion', en: 'Screenwriting' },
  'Juego social': { es: 'Juego social', en: 'Social Play' },
  'Juegos de mesa': { es: 'Juegos de mesa', en: 'Board Games' },
  Montaje: { es: 'Montaje', en: 'Film Editing' },
  'Montaje cinematográfico': {
    es: 'Montaje cinematográfico',
    en: 'Film Editing',
  },
  Narrativa: { es: 'Narrativa', en: 'Storytelling' },
  Organización: { es: 'Organización', en: 'Organizing' },
  Estrategia: { es: 'Estrategia', en: 'Strategy' },
  'Postproducción audiovisual': {
    es: 'Posproducción audiovisual',
    en: 'Post-production',
  },
  Producción: { es: 'Producción', en: 'Production' },
  'Social Media': { es: 'Redes sociales', en: 'Social Media' },
  Televisión: { es: 'Televisión', en: 'Television' },
  Tournaments: { es: 'Torneos', en: 'Tournaments' },
  'Trabajo en equipo': { es: 'Trabajo en equipo', en: 'Teamwork' },
  Protoboard: { es: 'Protoboard', en: 'Breadboard' },
  Soldadura: { es: 'Soldadura', en: 'Soldering' },
  Worldbuilding: { es: 'Construcción de mundos', en: 'Worldbuilding' },
};

/** A stack item as the page shows it. Names of technologies read the same. */
export const stackLabel = (item: string, locale: Locale): string =>
  stackLabels[item]?.[locale] ?? item;
