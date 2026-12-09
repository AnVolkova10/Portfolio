# Ángela Curzi · Portfolio

Personal site of Ángela Curzi (Volkova), creative developer.
Live at <https://portfolio-anvolkova10.vercel.app/>.

The page has two sides. **Code** holds the professional work; **Beyond code**
holds football, tabletop games, role-playing, videogames and film. A line at
the edge of the window wipes from one to the other: drag it, click its grip,
use the arrow keys on it, or use the switch in the nav.

## Stack

React 19, TypeScript, Vite and Sass, with one `.scss` file per component.
No CSS framework and no animation library. Fonts are self-hosted through
`@fontsource-variable`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the dev server |
| `npm run build` | Type-checks and builds into `dist/` |
| `npm run lint` | Runs ESLint |
| `npm run preview` | Serves the built site |

## How the two sides work

- `src/side/` holds the state: which side is showing and where the line is.
  The position lives in the `--split-x` custom property on the root element,
  registered as a length so it can be animated.
- `src/components/Pair/` renders one section in its two versions, stacked.
  The Beyond code panel is clipped at `--split-x`. The side that is showing
  gives the section its height; after a switch, the section being read keeps
  its place on screen.
- `src/components/SideHandle/` is the line: a text cursor on Code, a timeline
  playhead on Beyond code.
- The contact section exists once and is the same on both sides.

Add `?side=beyond` to the URL to open the page on that side.

## Content

- `src/data/projects.json` is the catalogue. Each entry has an `id`, a
  `category`, texts in Spanish and English, a stack and a cover under
  `public/images/projects/`. Only entries with `"status": "published"` are
  shown, and an invalid entry fails at startup with a clear error.
- Categories `professional`, `own` and `lab` appear on Code; `beyond-code` and
  `audiovisual` appear on Beyond code.
- `src/data/sides.ts`, `skills.ts`, `about.ts` and `copy.ts` hold the texts of
  each section. Every text exists in both languages.
- The CVs are `public/cvs/cv-es-angela-curzi.pdf` and `cv-en-angela-curzi.pdf`.
  Keep those file names: they are linked from outside the site.

## Contact form

The form sends through EmailJS. Copy `.env.example` to `.env.local` and fill
in the three `VITE_EMAILJS_*` values.
