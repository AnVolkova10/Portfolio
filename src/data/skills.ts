import type { LocalizedText } from '../types/project';
import type { Side } from '../side/sideContext';
import { t } from './localized';

export interface SkillGroup {
  id: string;
  label: LocalizedText;
  items: { es: string[]; en: string[] };
}

const list = (es: string[], en: string[] = es) => ({ es, en });

/**
 * What each side knows how to do, as plain text. Code follows the groups of
 * the CV; Beyond code follows what is played today, with film after it, and
 * lists skills only: the teams and groups have their own entries in Projects.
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
        'Python',
        'Flask',
        'Socket.IO',
        'WebSockets',
        'REST APIs',
        'PostgreSQL',
        'MySQL',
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
        'WebGPU',
        'Web Audio API',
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
          'Ala derecha',
          'Volante central',
          'Trabajo en equipo',
          'Entrenamiento',
        ],
        ['Right winger', 'Holding midfielder', 'Teamwork', 'Training'],
      ),
    },
    {
      id: 'role-playing',
      label: t('Rol', 'Tabletop role-playing'),
      items: list(
        ['Dungeon Master', 'Narrativa', 'Worldbuilding', 'Improvisación'],
        ['Dungeon Master', 'Storytelling', 'Worldbuilding', 'Improvisation'],
      ),
    },
    {
      id: 'board-games',
      label: t('Juegos de mesa', 'Board games'),
      items: list(
        [
          'Explicar reglas',
          'Estrategia',
          'Anfitriona de partidas',
          'Juego social',
        ],
        ['Teaching rules', 'Strategy', 'Game-night host', 'Social play'],
      ),
    },
    {
      id: 'videogames',
      label: t('Videojuegos', 'Videogames'),
      items: list(
        [
          'Moderación de comunidades',
          'Organización de torneos',
          'Redes sociales',
        ],
        ['Community moderation', 'Tournament organising', 'Social media'],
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
          'Dirección de fotografía',
          'Edición',
          'Animación',
          'Adobe Premiere Pro',
          'DaVinci Resolve',
        ],
        [
          'Directing',
          'Production',
          'Screenwriting',
          'Cinematography',
          'Editing',
          'Animation',
          'Adobe Premiere Pro',
          'DaVinci Resolve',
        ],
      ),
    },
  ],
};

export const skillsCopy = {
  eyebrow: t('Habilidades', 'Skills'),
  title: {
    code: t('Con qué trabajo', 'What I work with'),
    beyond: t('En qué ando', 'What I am into'),
  } satisfies Record<Side, LocalizedText>,
};
