<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# The Programmer Bro: notes for coding agents

Read `README.md` (project structure, design system, scripts) and `CONTRIBUTING.md` before changing
code. The rules that matter most:

- **Commits:** author every commit as `Mayank Raj Parmar <mayankrajparmar@gmail.com>`. Never add AI
  co-author trailers, AI session links or AI signing. The repo's local git config is set up this way.
- **Structure:** routes in `src/app` only render a feature. Each product area is a module in
  `src/features/<name>` with a public `index.ts`; import features only through that index.
  Shared primitives go in `src/components/ui`, framework-free helpers in `src/lib`.
- **Design tokens:** use the token utilities (`bg-surface`, `text-text-muted`, `text-h1`,
  `rounded-md`, ...). Never hard-code colours or font sizes. Don't edit `src/styles/tokens.css`;
  it is generated from `design/tokens.json` by `npm run tokens`.
- **Page hero:** every page after the home page opens with `PageHero` from
  `@/components/layout/page-hero` (breadcrumbs, the page's one `h1`, a lead and a line of
  details over the dot field, and a 3D `scene` beside them). Don't write a page header by hand.
- **3D scenes** live in `src/features/scenes` (three.js), used through `<Scene name data />`. A
  scene shows the page's own content (its lessons, headlines, resources), never invented
  things, and is an extra: whatever pressing it does must also be a link on the page, and the page
  must be whole without WebGL. Build with the parts in `kit.ts` (its colours come from the
  tokens) so all scenes look like one set. Never import `three` outside that folder or from
  its `index.ts`: it must stay in the chunks that load after the page. `scenes.test.ts` builds
  every scene. A new module gets its object in `src/features/learn/module-shape.ts`.
- **Full-site pages** go under `src/app/(site)/`, which adds the header and footer (and hides them
  if `SITE_MODE=coming-soon`, see `src/config/site-mode.ts`). Keep those routes static or give them
  `generateStaticParams`, so the header knows the current section when prerendering.
- **Components:** reuse `src/components/ui` (Button, Tag, Callout, CodeBlock, Card, ...) before
  writing new markup; see them at `/design-system` on a local build. Style a link as a button with
  `buttonVariants({ variant }, extraClasses)`.
- **Lessons** are content, not code: follow "Writing a lesson" in the README. Every lesson starts
  as `draft: true`; only a person who has checked it for accuracy sets it to `false`. Write in
  simple English with Indian examples, define every piece of jargon in one line, and cite real
  sources you have checked.
- **Class names:** combine with `cn()` from `@/lib/utils`. If the design system adds a type style or
  radius, add it to `TYPE_STYLES` / `RADII` there (a unit test checks they match).
- **Brand:** the PB logo and wordmark are amber (`public/brand/*-amber.svg`) on dark and light
  backgrounds. Don't redraw, recolour or restyle them.
- **Motion:** use the `tpb-*` animation classes from `src/styles/globals.css` with `delay()` from
  `@/lib/motion`. Animations play once, and reduced motion turns them off. The home page's
  lesson map, prompt machine, dot field and testimonial carousel, and the 3D scenes, are the only
  things that move by themselves: each needs a Pause button (`PauseButton` in
  `src/components/ui` stops all but the carousel together), stops when it is off screen, and
  rests (the carousel stays put) with reduced motion or without script. Sections rise in as they scroll into view:
  wrap them in `<InView>` and mark the parts `tpb-rise`, `tpb-rise-card` or `tpb-rise-mask`
  (headings); bands with a dot field use `tpb-parallax`. Never hide content any other way.
- **Accessibility:** tap targets at least 44px, visible focus, one `h1` per page, text alternatives
  for diagrams. The browser tests run axe on every page in both themes.
- **Data and secrets:** only `NEXT_PUBLIC_*` values may reach the browser. The service-role client
  (`createServiceClient()`) skips row-level security: call it only on the server, after
  `requireAdmin()`, which every admin page and Server Action must call itself (the proxy's
  redirect is not a security check). Database changes are new files in `supabase/migrations/`,
  additive only, with RLS on every table; `supabase/migrations.test.ts` checks them.
- **Jobs:** `jobs/` runs under plain Node, so import with relative paths ending in `.ts`, never
  Next.js. Summaries never copy the source; drafts are only published by a person.
- **Proxy:** `src/proxy.ts` runs for `/admin` only and imports a feature's `proxy.ts` entry, which
  must stay free of React and Server Actions.
- **Lesson map:** the home page's map and question box are worked out at build time from the
  lessons' own words (`src/lib/text-map.ts`), so never place a lesson by hand. A new lesson needs
  3 to 6 everyday questions in `content/learn/questions.json`, or the build fails. Describe it as
  what it is, lessons placed by the words they use, not as a model or embeddings. The canvas is
  decorative: anything it can do must also be a link or text beside it.
- **Home page:** `src/app/page.tsx` shows the home page, or the coming-soon page when
  `SITE_MODE=coming-soon`; it isn't under `(site)` because `/` must work in both modes.
- **SEO:** every public page builds its metadata with `seoMetadata()` from `@/features/seo` (never a
  bare `title`, which would inherit the home page's share title and URL). Structured data goes in
  a `<JsonLd />` and must describe only what the page shows. See "Search engines and AI answer
  engines" in the README.
- **Testimonials** in `content/testimonials.json` are real quotes from real people, added with
  their permission. Never write, reword or invent one; the sample cards on previews say what
  they are and never show on the live site.
- **Site pages** (About, Privacy, Terms, AI-content disclaimer, Contact) are MDX in
  `content/pages/`. Keep Privacy and Terms true to what the site actually does: if you add
  cookies, analytics, accounts or ads, update them in the same pull request.
- **Checks:** `npm run check` and `npm run build && npm run test:e2e` must pass, and so must
  `VERCEL_ENV=production npm run build && npm run test:e2e:production`.
