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

| Command           | What it does                                                    |
| ----------------- | --------------------------------------------------------------- |
| `npm run dev`     | Starts the dev server                                           |
| `npm run build`   | Type-checks and builds into `dist/`                             |
| `npm run lint`    | Runs ESLint                                                     |
| `npm run format`  | Formats the code with Prettier                                  |
| `npm test`        | Runs the tests once (`npm run test:watch` to keep them running) |
| `npm run preview` | Serves the built site                                           |

Formatting, lint, tests and build are checked on every push to `main` and on every pull request
(`.github/workflows/ci.yml`).

## How the two sides work

- `src/side/` holds the state: which side is showing and where the line is.
  The position lives in the `--split-x` custom property on the root element,
  registered as a length so it can be animated.
- `src/components/Pair/` renders one section in its two versions, stacked.
  Each panel is clipped at `--split-x`, on its own side of the line. The side
  that is showing gives the section its height; after a switch, the section
  being read keeps its place on screen.
- `src/components/SideHandle/` is the line: a text cursor on Code, a timeline
  playhead on Beyond code.
- `src/components/ScrollBar/` draws the scrollbar where there is a mouse: a
  cursor going down to a closing brace on Code, a ball rolling to its goal on
  Beyond code. Scrolling itself is the browser's.
- The contact section exists once and is the same on both sides.

Add `?side=beyond` to the URL to open the page on that side.

## Tests

Vitest with Testing Library, in a simulated browser. Each test file sits next
to what it tests.

- The catalogue: every published project has its cover among the public
  files, is written in both languages and lists a core stack that belongs to
  its stack.
- The copy: every text of the page exists in Spanish and in English.
- The parts with behaviour: the button, the toggle of the nav, the state of
  the two sides, the projects section (open, fold, filter, detail) and the
  slideshow of the detail view (its turns, its buttons, when it waits).

How things look and move is checked by hand in a browser; there are no
visual or end-to-end tests.

## Content

- `src/data/projects.json` is the catalogue. Each entry has an `id`, a
  `category`, texts in Spanish and English, a stack and a cover under
  `public/images/projects/`. Only entries with `"status": "published"` are
  shown, and an invalid entry fails at startup with a clear error.
- An entry can also have a `gallery` under `media`: pictures of one size that
  take turns in the detail view, where only what differs between them is seen
  to change. The card keeps showing the cover.
- `aiUsage.agents` lists each AI tool with the model it ran with.
- `links` is a list in the order the detail view shows it. Each link says
  what it leads to with its `kind` (`video`, `site`, `demo`, `caseStudy`,
  `press`, `post`, `repository`), and the page names it accordingly; a
  `label` gives it a name of its own. `references` keeps other sources.
- `awards` lists what the campaign of a project won, one entry per festival
  and year: its `metals` (`gold`, `silver`, `bronze`, one per prize) and the
  `source` where the result can be read. The card draws a laurel for each
  festival at the foot of its picture and the detail view says it in words.
- Categories `professional`, `own` and `lab` appear on Code; `beyond-code` and
  `audiovisual` appear on Beyond code.
- `src/data/sides.ts`, `skills.ts`, `about.ts`, `contact.ts` and `copy.ts`
  hold the texts of each section, and `stackLabels.ts` the stack items that
  are words and need both languages. Every text exists in Spanish and English.
- The CVs are `public/cvs/cv-es-angela-curzi.pdf` and `cv-en-angela-curzi.pdf`.
  Keep those file names: they are linked from outside the site.

## Contact form

The form sends through EmailJS. Copy `.env.example` to `.env.local` and fill
in the three `VITE_EMAILJS_*` values.

## Analytics

`src/utils/analytics.ts` runs on the production build only. It feeds two
places with the same events:

- Google Analytics 4, for the totals.
- A spreadsheet with one row per visit (`src/utils/visitLog.ts`), through a
  Google Apps Script web app: what was opened and for how long, the sections
  seen, how far the page was read, the filters used, the résumé downloaded.
  It holds no name and no address, only a random string kept in the browser.
  The city comes from `api/where.ts`, which hands back what the host works
  out from the request.

The events: `section_view`, `scroll_depth`, `project_open`, `project_close`,
`project_group`, `project_filter`, `project_order`, `project_show_all`,
`side_switch`, `language_switch`, `resume_download`, `email_copy`,
`contact_start`, `contact_sent`, `link_out`, `cat_pet` and `cat_play`.

Opening the site once with `?analytics=off` keeps that browser out of both
(`?analytics=on` brings it back). A link with `?ref=name` shows up as the
source of the visit.
