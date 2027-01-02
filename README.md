# The Programmer Bro

Free lessons that take you from the basics of AI to expert level, with quizzes, daily AI news,
resources and a prompt hub. Live at [theprogrammerbro.in](https://theprogrammerbro.in).

**Status:** Live since 29 October 2026 (Stage 1: the first learning track, quizzes, AI News and
Resources). New lessons are added as they're reviewed.

## Tech stack

| Area      | Choice                                                                   |
| --------- | ------------------------------------------------------------------------ |
| Framework | Next.js 16 (App Router, Cache Components) with React 19 and TypeScript   |
| Styling   | Tailwind CSS 4, driven by the design system's tokens                     |
| UI        | Own components in the shadcn/ui style (`cva` variants, `cn()` merging)   |
| Fonts     | Montserrat, Source Sans 3 and JetBrains Mono, self-hosted with next/font |
| Code      | Shiki, highlighting at build time with design-token colours              |
| Icons     | lucide-react                                                             |
| Data      | Supabase: Postgres with row-level security, and magic-link sign-in       |
| Jobs      | GitHub Actions on a schedule (the news job)                              |
| Summaries | Gemini API, free tier (`gemini-3.5-flash-lite` by default)               |
| Tests     | Vitest and Testing Library (unit), Playwright with axe (browser)         |
| CI        | GitHub Actions                                                           |
| Hosting   | Vercel (Hobby) for now                                                   |

## Getting started

You need Node.js 22.18 or newer (`nvm use` picks up `.nvmrc`).

```bash
npm ci
npm run dev          # http://localhost:3000
```

Nothing is required for local development. Without a database the News page shows its empty
state; run `NEWS_FIXTURES=1 npm run dev` to see it with sample stories, or copy `.env.example` to
`.env.local` and fill in the Supabase settings to use real data.

## Scripts

| Command                       | What it does                                                   |
| ----------------------------- | -------------------------------------------------------------- |
| `npm run dev`                 | Start the dev server                                           |
| `npm run build`               | Production build                                               |
| `npm run start`               | Serve the production build                                     |
| `npm run check`               | Everything CI checks before the build: run it before a PR      |
| `npm run lint`                | ESLint                                                         |
| `npm run typecheck`           | Generate route types, then TypeScript                          |
| `npm run format`              | Prettier (also sorts Tailwind classes)                         |
| `npm test`                    | Unit tests (Vitest)                                            |
| `npm run test:e2e`            | Browser tests against the production build (run `build` first) |
| `npm run test:e2e:production` | Coming-soon checks on a `VERCEL_ENV=production` build          |
| `npm run tokens`              | Regenerate `src/styles/tokens.css` from `design/tokens.json`   |
| `npm run tokens:check`        | Fail if the generated CSS is out of date                       |
| `npm run news`                | Run the news job (see [AI News](#ai-news); add `-- --dry-run`) |

The first time you run browser tests, install Chromium with `npx playwright install chromium`.

## Project structure

```text
.
├── content/
│   ├── learn/<track>/         # track.json (the lesson plan) and NN-slug.mdx lessons
│   ├── quizzes/               # <lesson-slug>.json, one quiz per lesson
│   ├── learn/coming-next.json # Tracks listed under "Coming next" on the home page
│   ├── learn/questions.json   # Everyday questions each lesson answers, for the home page's question box
│   ├── pages/                 # About, Privacy, Terms, AI-content disclaimer, Contact (MDX)
│   ├── news-sources.json      # The feeds the news job reads
│   ├── resources.json         # The hand-picked list on /resources
│   ├── prompt-lab/            # Prompt-lab experiments (<name>.json) and their saved replies
│   └── testimonials.json      # Real quotes from learners, shown on the home page
├── design/
│   └── tokens.json            # Design tokens exported from the design system (source of truth)
├── e2e/                       # Playwright browser tests
│   ├── fixtures/news.json     # Sample stories for the News page in browser tests
│   └── production/            # Tests for a production build (drafts and internal pages hidden)
├── jobs/
│   ├── news-ingest.ts         # The news job: run by GitHub Actions every four hours
│   ├── news/                  # Fetching, filtering, de-duplicating, summarising, saving; with tests
│   ├── prompt-lab.ts          # Runs a lesson's prompts on Gemini and saves the replies
│   └── prompt-lab/            # Experiments, the run loop, the Gemini client and the report; with tests
├── public/
│   └── brand/                 # Logo and wordmark SVGs, app icons
├── scripts/
│   ├── build-tokens.ts        # tokens.json → src/styles/tokens.css
│   ├── lessons/               # Scripts that work out the real numbers some lessons show
│   └── tokens/                # Token rendering and contrast helpers, with tests
├── supabase/
│   ├── migrations/            # Database changes, applied in order (0001_news.sql, ...)
│   └── migrations.test.ts     # Applies them to an in-memory Postgres and checks access rules
├── test/stubs/                # Stand-ins for server-only modules in unit tests
└── src/
    ├── app/                   # Routes only: layouts, pages, metadata files (icons, robots, sitemap)
    │   ├── (site)/            # The full site, inside the header and footer
    │   ├── admin/             # Sign-in and the news approval queue (no site header or footer)
    │   ├── page.tsx           # "/": the home page once live, the coming-soon page until then
    │   └── not-found.tsx      # The 404 page
    ├── components/
    │   ├── ui/                # Design-system primitives, reused by every feature
    │   ├── layout/            # Site header, footer, navigation, theme switch, skip link
    │   └── brand/             # Logo lockup, dotted backdrop
    ├── config/                # Site facts, navigation, the launch switch, feature switches
    ├── features/              # One folder per product area
    │   ├── auth/              # Magic-link sign-in and the admin check
    │   ├── coming-soon/
    │   │   ├── components/    # The feature's own components and their tests
    │   │   └── index.ts       # The feature's public surface
    │   ├── design-system/     # Internal preview of every shared component
    │   ├── errors/            # 404 page
    │   ├── home/              # The home page: lesson map and question box, tracks, two real model runs, news
    │   ├── learn/             # Tracks, lessons, quizzes and browser-saved progress
    │   │   ├── components/    # Track and lesson pages, MDX components
    │   │   ├── diagrams/      # Lesson diagrams as React components
    │   │   ├── progress/      # Progress in localStorage (tpb:progress:v1)
    │   │   ├── quiz/          # The end-of-lesson quiz
    │   │   ├── server/        # Reads and validates content/ at build
    │   │   └── schema.ts      # Zod schemas for every content file
    │   ├── news/              # /news and the admin queue
    │   ├── pages/             # About, Privacy, Terms, AI-content disclaimer and Contact
    │   │   ├── admin/         # Review cards and the approve/save/reject Server Action
    │   │   ├── components/    # The News page: day groups, topic filter, cards
    │   │   ├── server/        # Approved stories, cached and tagged "news"
    │   │   └── topics.ts      # The five topics, shared with the news job
    │   ├── resources/         # /resources: cards with level and type filters
    │   ├── scenes/            # The 3D picture at the top of each page (three.js, loaded after the page)
    │   └── testimonials/      # "What learners say" on the home page
    ├── lib/                   # Helpers: cn(), theme, motion, code highlighting, MDX, Supabase clients
    ├── proxy.ts               # Runs before /admin requests only: refreshes the session
    └── styles/                # globals.css, generated tokens.css, self-hosted fonts
```

How code is organised:

- **Routes stay thin.** A file in `src/app` imports a feature and renders it. Data fetching and UI
  live in the feature.
- **Features are modules.** Each product area (learn, quiz, news, resources, ...) gets a folder in
  `src/features` with its own components, hooks, server code and tests. Other code imports it only
  through its `index.ts`; ESLint blocks deep imports such as `@/features/news/components/x`.
- **Shared means used twice.** Code moves to `src/components` or `src/lib` when a second feature
  needs it, not before.
- **Tests sit next to the code** as `*.test.ts(x)`. Browser tests that cover whole pages live in
  `e2e/`.
- **Jobs are plain TypeScript.** Node runs `jobs/` directly, so files there import each other with
  relative paths ending in `.ts` and never import Next.js. Anything shared with the site (like
  `src/features/news/topics.ts`) must have no imports of its own.
- **Secrets stay on the server.** Only `NEXT_PUBLIC_*` values reach the browser. The service-role
  client (`createServiceClient()` in `src/lib/supabase/clients.ts`) skips row-level security, so
  only call it after `requireAdmin()`.

## Design system

Colours, type, spacing and radii come from The Programmer Bro design system. Its tokens are
exported to `design/tokens.json`, and `npm run tokens` turns them into CSS variables for both
themes plus Tailwind utilities:

- Colours: `bg-surface`, `text-text-muted`, `border-border-strong`, `bg-amber`, `text-accent-text`
- Type styles: `text-display`, `text-h1` ... `text-caption`, used with `font-display`,
  `font-body` or `font-mono`
- Radii: `rounded-sm`, `rounded-md`, `rounded-lg`, `rounded-pill`
- Widths: `max-w-lesson` (720px), `max-w-page` (1200px)

Tailwind's default palette and sizes are switched off, so only design-system values can be used.
Never hard-code a hex colour in a component. Dark is the default theme; `<html data-theme>`
switches all colours at once, and a unit test checks every contrast promise in the token notes.

To change a token, update the design system, export `tokens.json` into `design/`, run
`npm run tokens` and commit both files.

Shared components live in `src/components/ui`: `Button` (and `buttonVariants()` for links styled
as buttons), `Tag`, `Callout`, `CodeBlock` and `InlineCode`, the `Card` parts, `CopyButton`,
`AdSlot`, and the form controls `Field`, `Input`, `TextArea` and `Select`. Open **`/design-system`** on a local or preview build to see them all in both themes.
That page never ships to production.

Brand rules: the PB logo and the "The Programmer Bro" wordmark are amber on both dark and light
backgrounds. Don't recolour, stretch or add effects to them.

## Writing a lesson

Lessons are MDX files in the repo, so every change is reviewed in a pull request. The plan for
a track lives in `content/learn/<track>/track.json`; a planned lesson shows as "Coming soon"
until its file exists. A track's `order` sets where it sits among the tracks (1 is the one the
home page leads with). A track with no lessons out yet is a lesson path: /learn and the home
page's "Coming next" link to it, and it isn't described as a course until a lesson is out.

A lesson added to a plan also needs 3 to 6 everyday questions in `content/learn/questions.json`,
in the words a beginner would type; the build says so if they're missing. The home page's question
box searches them, and its map places each published lesson by its own text, so neither needs
drawing or updating by hand.

1. Create `content/learn/how-ai-works/NN-<slug>.mdx`, where `NN` is the lesson's number in the
   plan (for example `05-tokens.mdx`). Start it with this frontmatter:

   ```yaml
   ---
   description: One sentence for search results, 50 to 160 characters.
   inShort: The one or two sentence summary shown at the top of the lesson.
   lastReviewed: 2026-11-10 # the day a person last checked it for accuracy
   draft: true # drafts show on previews only; set false once reviewed
   # published: 2026-11-12 # add when you set draft: false: the day it goes live
   sources:
     - title: Source title
       url: https://example.com/
       type: Article # Article, Paper, Docs, Video, Course, GitHub, Book or Tool
       note: What the reader gets from it.
   ---
   ```

2. Write the lesson in Markdown, following the lesson template: hook, then `##` sections
   (concept, analogy, example), then try it and key takeaways. These components are available:
   `<Analogy>`, `<TryIt>`, `<Callout kind="note | tip | warn">`, `<Figure caption="…">` and
   `<KeyTakeaways>` with a bullet list inside. Leave a blank line after each opening tag and
   before each closing tag, so the Markdown inside is read as Markdown.
3. Add the quiz to `content/quizzes/<slug>.json`: 5 to 8 questions, four options each, the
   index (0 to 3) of the right answer, an explanation, and at least two `application`
   questions that ask the learner to use the idea on a new case.
4. Run `npm test`. The content tests load every lesson the way the build does, so a mistake
   in a file fails with the file name and the problem. Reading time is worked out for you.

A diagram is a React component in `src/features/learn/diagrams/`, registered in
`src/features/learn/components/mdx-components.tsx`. Draw it with design-token colour classes
(`fill-surface-raised`, `stroke-amber`, ...) so it works in both themes, and give the SVG an
`aria-label` that says what it shows. Also export the figure as Markdown and add it to
`src/features/learn/diagrams/text.ts`, so the plain-text copy of the lesson in `/llms-full.txt`
keeps the figure (a unit test fails if a diagram is missing there).

When a lesson shows worked numbers (probabilities, token counts, similarity scores), add a test
to `src/features/learn/server/worked-numbers.test.ts` that works them out again, so the text,
the tables and the figures can't drift apart. If the numbers come from data too big to keep in
the repository, put the script that produces them in `scripts/lessons/` and commit a small
sample for the test (lesson 7 does this with `glove-embeddings.py` and `glove-sample.json`, and
lesson 9 with `digit-network.py`, which trains a small network and saves its results, lesson 10
with `gpt2-attention.py`, which runs the real GPT-2, and lesson 11 with `how-models-learn.py`,
which reuses lesson 9's network from `tiny_network.py`, and lesson 12 with `base-model.py`, and Prompt Engineering lesson 1 with `what-is-a-prompt.py`;
lessons 10 and 12 and Prompt Engineering lesson 1 run GPT-2 through `gpt2_runtime.py`).

### Real model replies: the prompt lab

Prompt Engineering lessons compare prompts on a real chat model, so every reply they quote is a
real one. The prompt lab runs them and saves the replies in the repository, where tests can
recount them.

1. On the lesson's branch, add `content/prompt-lab/<name>.json` with the lesson's slug, how many
   times to run each prompt (1 to 30, usually 10) and the prompts, each with an `id`, a `label` and the exact
   `text` to send, and optionally a `system` prompt, a `thinking` level, a JSON `schema`,
   or steps to send `before` it, whose replies fill in `{{id}}`, and their word counts `{{id:words}}` (a prompt chain). Check it with `node jobs/prompt-lab.ts <name> --dry-run`.
2. Push the branch, then in GitHub open **Actions → Prompt lab → Run workflow**, choose the
   lesson's branch (it refuses `main`) and type the name. It runs every prompt on Gemini
   (`gemini-3.5-flash-lite`, or the `GEMINI_MODEL` variable) with the `GEMINI_API_KEY` secret the
   news job uses. Each run is a new chat with no system prompt and the model's default settings.
   It commits `content/prompt-lab/<name>.runs.json` to the branch and shows the word counts on
   the run's page. If any call fails, it saves nothing.
3. Write the lesson from the saved replies, name the model and the date, and test every number
   it states in `worked-numbers.test.ts` (`countWords` and `replyShape` in `src/lib/words.ts`
   help). A unit test fails if a prompt is edited after it was run, so run the lab again then.

When the replies are code, don't run it on the site: score it with a script that saves its
results, and a test that scores it again (lesson 10 of Prompt Engineering does this with
`scripts/lessons/prompts-for-coding.ts`). Read the replies before you run any code from them.

A commit pushed by the workflow doesn't start CI, so push another commit (or the lesson itself)
afterwards to get the checks and a fresh preview.

## Adding a resource

Add an entry to `content/resources.json` with an `id`, `title`, `https` `url`, `type` (Course,
Video course, Paper, Tool or Book), `level`, `cost`, and a one or two sentence `description` in
our own words. Add `length` only when you know it, and `lesson` (a lesson slug) when the resource
pairs with a lesson. Open the link and check it before adding it. `npm test` validates the file
and checks that every paired lesson exists.

## Adding a testimonial

"What learners say" on the home page reads `content/testimonials.json`. Add an entry with an
`id`, the `quote` in the person's own words (20 to 400 characters), their `name`, and
optionally their `role` and an `https` `url` to their profile or the post it comes from. Only
add a quote a real person sent or published, and only with their permission: never write one
for them, and never edit a quote to say more than they said.

While the list is empty the section is hidden on the live site. Previews and local builds
show three cards labelled "Sample" instead, so the design can still be checked.

## AI News

Stories reach `/news` in three steps, and a person approves every one:

1. **The news job** (`jobs/news-ingest.ts`) runs in GitHub Actions every four hours. It reads the
   feeds in `content/news-sources.json`, keeps stories from the last 48 hours (general tech feeds
   must also mention AI), removes links already saved and stories another outlet already covered
   (titles more than 60% alike), and keeps at most 20 a run, taken in turns from each source.
2. **Gemini summarises** them in batches of 10: a plain-English headline, two or three sentences
   in our own words, and a topic (Models, Tools, Research, Policy or India). Replies are checked:
   the right length, a known topic, and no run of ten words copied from the source. Stories
   Gemini marks as not about AI are saved as rejected so they never come back.
3. **You review drafts** at `/admin/news`: edit the headline, summary and topic, then approve,
   save or reject. Approving puts the story on `/news` straight away; "Take down" removes it.

Every run is logged in the `job_runs` table and shown on the admin page with its problems. A
source that fails five runs in a row is switched off; turn it back on from the admin page. A run
that fails completely exits with an error, so GitHub emails you.

### One-time setup

1. **Database.** In Supabase, open the SQL Editor, paste `supabase/migrations/0001_news.sql` and
   run it. Later migrations are run the same way, in order.
2. **Sign-in.** In Supabase, under Authentication:
   - Sign In / Providers: keep Email on and turn **off** "Allow new users to sign up".
   - Users: "Add user", create yours (tick auto-confirm), and copy its User UID.
   - URL Configuration: set the Site URL to `https://theprogrammerbro.in` and add these redirect
     URLs: `https://theprogrammerbro.in/**`, `https://*-mayank-raj-parmars-projects.vercel.app/**`
     and `http://localhost:3000/**`.
3. **Settings.** Add these environment variables (never paste the secret ones anywhere else):

   | Variable                        | Where                     | Secret? |
   | ------------------------------- | ------------------------- | ------- |
   | `NEXT_PUBLIC_SUPABASE_URL`      | Vercel and GitHub secrets | No      |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Vercel                    | No      |
   | `SUPABASE_SERVICE_ROLE_KEY`     | Vercel and GitHub secrets | Yes     |
   | `ADMIN_USER_ID`                 | Vercel                    | No      |
   | `GEMINI_API_KEY`                | GitHub secrets            | Yes     |

   Optional GitHub repository variables: `GEMINI_MODEL` (a different Gemini model) and
   `NEWS_MAX_ITEMS` (stories per run, default 20). Redeploy on Vercel after changing variables.

Sign in at `/admin` with the emailed link; open it in the same browser you asked from.

### Running the job by hand

- On GitHub: Actions → News ingest → Run workflow. Tick "Dry run" to see what it would save.
- Locally: `npm run news -- --dry-run` prints what it finds without saving. It uses the database
  and Gemini only if their settings are in your environment. `--source "Hugging Face"` reads one
  source; `--no-summaries` skips Gemini.

### Adding a news source

Add an entry to `content/news-sources.json` with a `name`, `kind` (`rss` for RSS or Atom, `hn`
for the Hacker News search API), an `https` `url`, and optionally `defaultTag`, `filterAi`
(for general tech feeds) and `maxItems` (default 5 a run). Earlier sources win when two cover
the same story, so list official sources first. A pull request that changes the file runs
"Every news source responds", which fetches every feed.

## Site pages

About, Privacy, Terms, the AI-content disclaimer and Contact are MDX files in `content/pages/`,
each with a `title`, a one-sentence `description` and a `lastUpdated` date. Write them in plain
English. `<Email />` prints the contact address from `src/config/site.ts`, and `<ContactOptions />`
shows every way to reach us. Change `lastUpdated` whenever Privacy or Terms change in a way readers
should know about.

## Search engines and AI answer engines

Everything that helps Google, Bing and AI assistants (ChatGPT, Gemini, Perplexity, Claude) find,
understand and quote the site lives in `src/features/seo` and is applied automatically:

- **Metadata.** Every public page builds its title, description, canonical URL, Open Graph and X
  card with `seoMetadata()`. Next.js merges metadata shallowly, so a page that sets only a `title`
  would share as the home page; always use the helper.
- **Share cards.** Lessons and tracks get their own 1200×630 card at `<page>/card.png`, drawn at
  build time in the style of the site-wide card (`src/features/seo/og/share-image.tsx`).
- **Structured data** (JSON-LD, via `<JsonLd />`): Organization and WebSite on the home page; a
  Course on each track page; on each lesson an Article and LearningResource with its sources as
  citations, who reviewed it and when, and breadcrumbs. Check a page with Google's
  [Rich Results Test](https://search.google.com/test/rich-results) or the
  [Schema Markup Validator](https://validator.schema.org/).
- **`/llms.txt` and `/llms-full.txt`** ([llmstxt.org](https://llmstxt.org)): a Markdown map of the
  site and the full text of every published lesson, for AI tools.
- **Sitemap** with each lesson's and page's last-changed date. `robots.txt` lets every crawler in,
  including AI crawlers, except `/admin`. Google reads the sitemap on its own; submit it once in
  Search Console (Indexing → Sitemaps) to see what it has indexed.
- **IndexNow, for Bing and others.** After each production deploy, `.github/workflows/indexnow.yml`
  runs `jobs/indexnow.ts`, which tells the [IndexNow](https://www.indexnow.org/documentation)
  search engines (Bing, Yandex, Seznam, Naver and others share one submission) which pages
  changed: those dated, in the live sitemap, from the day before the previous release. It starts
  when Vercel's commit status turns green on a commit on `main`. The key is public by design and
  is served from `public/<key>.txt`; a unit test checks it matches. To send pages by hand, run the
  workflow from the Actions tab (leave the date empty to send every page), or locally:
  `node jobs/indexnow.ts --since 2026-11-02 --dry-run`.

Lessons also say "Reviewed by" with the review date, and list their sources: both are signals
search engines and answer engines use to decide what to trust.

## Launch switch

The site launched on 29 October 2026, so every environment shows the full site.
`src/config/site-mode.ts` still has a switch for emergencies: set `SITE_MODE=coming-soon` in the
Vercel Production environment and redeploy to show only the coming-soon page (every other page
then answers with a 404). Remove it and redeploy to bring the site back.

Production still differs from previews in two ways: draft lessons are hidden, and internal pages
such as `/design-system` answer with a 404. CI checks both: the browser tests run on a preview-style
build, and `e2e/production` checks a production build.

## Deployment

Vercel builds every push. Production is `main`; every other branch gets a preview URL.

- Preview deployments are kept out of search engines automatically (`robots.txt` disallows
  everything and pages are marked `noindex` when `VERCEL_ENV` isn't `production`).
- `NEXT_PUBLIC_SITE_URL` overrides the canonical origin, for a staging site.
- The share image is `src/app/opengraph-image.png` (1200 × 630). Replace the file to change it.

## Roadmap

What we plan to build next, including the plan for offline lessons, is in
[ROADMAP.md](ROADMAP.md).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for branches, commits and pull requests.

## Credits

Fonts are licensed under the SIL Open Font License; see `src/styles/fonts/OFL.txt`.
