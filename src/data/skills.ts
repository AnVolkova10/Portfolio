import type { LocalizedText } from '../types/project';
import type { Side } from '../side/sideContext';

export interface SkillGroup {
  id: string;
  label: LocalizedText;
  items: { es: string[]; en: string[] };
}

const t = (es: string, en: string = es): LocalizedText => ({ es, en });
const list = (es: string[], en: string[] = es) => ({ es, en });

/**
 * What each side knows how to do, as plain text. Code follows the groups of
 * the CV; Beyond code follows what is played today, with film after it.
 */
export const skillGroups: Record<Side, SkillGroup[]> = {
  code: [
    {
      id: 'frontend',
      label: t('Frontend'),
      items: list([
        'React',
        'TypeScript',
        'JavaScript',
        'Next.js',
        'HTML',
        'CSS / Sass',
        'CSS Modules',
        'Tailwind CSS',
        'Zustand',
        'Vite',
        'Webpack',
      ]),
    },
    {
      id: 'backend',
      label: t('Backend y datos', 'Backend & data'),
      items: list([
        'Node.js',
        'Express',
        'Socket.IO',
        'WebSockets',
        'REST APIs',
        'PostgreSQL',
        'SQL',
        'Google Apps Script',
        'Google Sheets API',
        'JWT',
      ]),
    },
    {
      id: 'three-d',
      label: t('3D, AR y animación', '3D, AR & animation'),
      items: list([
        'Three.js',
        'React Three Fiber',
        'WebGL',
        'WebXR',
        'Google Model Viewer',
        'Framer Motion',
        'GSAP',
        'Lottie',
      ]),
    },
    {
      id: 'vision-ai',
      label: t(
        'Visión por computadora e IA en producto',
        'Computer vision & AI in products',
      ),
      items: list([
        'TensorFlow.js',
        'MediaPipe',
        'ONNX Runtime Web',
        'Whisper',
        'Gemini API',
        'OpenAI API',
        'ElevenLabs',
      ]),
    },
    {
      id: 'testing',
      label: t('Pruebas y calidad', 'Testing & quality'),
      items: list(
        [
          'Node test runner',
          'Vitest',
          'Pruebas de integración y de contrato',
          'Pruebas de carga',
          'ESLint',
        ],
        [
          'Node test runner',
          'Vitest',
          'Integration and contract tests',
          'Load testing',
          'ESLint',
        ],
      ),
    },
    {
      id: 'delivery',
      label: t('Entrega y despliegue', 'Delivery'),
      items: list([
        'Git',
        'Vercel',
        'AWS S3',
        'CloudFront',
        'Bitbucket Pipelines',
        'GitHub Actions',
        'Docker',
        'Google Analytics 4',
        'PWA',
        'QR',
        'NFC',
      ]),
    },
    {
      id: 'ai-agents',
      label: t('Desarrollo con agentes de IA', 'AI-agent development'),
      items: list(
        [
          'Claude Code',
          'OpenAI Codex',
          'Replit Agent',
          'Reglas por repositorio',
          'Permisos y hooks',
          'Subagentes en paralelo',
          'Conexión de servidores MCP',
        ],
        [
          'Claude Code',
          'OpenAI Codex',
          'Replit Agent',
          'Per-repository rules',
          'Permissions and hooks',
          'Parallel subagents',
          'MCP server connections',
        ],
      ),
    },
  ],
  beyond: [
    {
      id: 'football',
      label: t('Fútbol', 'Football'),
      items: list(
        [
          'Ala derecha en Cocucha FC, fútbol 5',
          'Volante central (de 5) en Saladillo FC, fútbol 7',
          'Trabajo en equipo',
        ],
        [
          'Right winger at Cocucha FC, 5-a-side',
          'Holding midfielder (number 5) at Saladillo FC, 7-a-side',
          'Teamwork',
        ],
      ),
    },
    {
      id: 'role-playing',
      label: t('Rol', 'Tabletop role-playing'),
      items: list(
        [
          'Dungeon Master de un grupo mensual de D&D',
          'Narrativa',
          'Worldbuilding',
          'Improvisación',
        ],
        [
          'Dungeon Master of a monthly D&D group',
          'Storytelling',
          'Worldbuilding',
          'Improvisation',
        ],
      ),
    },
    {
      id: 'board-games',
      label: t('Juegos de mesa', 'Board games'),
      items: list(
        ['Coleccionista', 'Anfitriona de partidas', 'Estrategia', 'Juego social'],
        ['Collector', 'Game-night host', 'Strategy', 'Social play'],
      ),
    },
    {
      id: 'videogames',
      label: t('Videojuegos', 'Videogames'),
      items: list(
        [
          'Comunidad Valito',
          'Moderación',
          'Organización de torneos',
          'Redes sociales',
        ],
        [
          'Valito community',
          'Moderation',
          'Tournament organising',
          'Social media',
        ],
      ),
    },
    {
      id: 'film',
      label: t('Cine', 'Film'),
      items: list(
        [
          'Dirección',
          'Producción',
          'Guion',
          'Edición',
          'Animación',
          'Adobe Premiere Pro',
          'DaVinci Resolve',
        ],
        [
          'Directing',
          'Production',
          'Screenwriting',
          'Editing',
          'Animation',
          'Adobe Premiere Pro',
          'DaVinci Resolve',
        ],
      ),
    },
  ],
};
