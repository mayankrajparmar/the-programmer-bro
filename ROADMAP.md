# Roadmap

What we plan to build after Stage 1 (the first track, quizzes, AI News, Resources and the
redesigned site, all live). Nothing here is promised or dated. Each item gets its own plan, and
its own approval, before any code is written.

## Stage 2

- **Prompt Engineering track.** 13 beginner lessons on writing prompts that get useful,
  reliable answers. The lesson path is on the site (`/learn/prompt-engineering`); the
  lessons themselves are next.
- **Prompt Hub.** A page of tested prompts that visitors can search, copy and adapt. Planned
  together with the track, so each lesson adds its prompts to the hub.
- **Practice.** A place to try prompts on a real model, on the site. It joins the main menu
  between Learn and AI News. It needs a free-tier model API, limits on use, and updates to
  Privacy and Terms.
- **Accounts.** Sign-in, so progress follows a learner across devices. Progress stays in the
  browser until then. It needs updates to Privacy and Terms.

## Later

- **The tracks after Prompt Engineering,** as listed in `content/learn/coming-next.json`.
- **Offline lessons.** See the plan below.
- **Newsletter.** Deferred from Stage 1.

## Plan: offline lessons (a full PWA)

### Where we are

The site can already be installed. `src/app/manifest.ts` gives the browser the site's name,
icons and colours, so Chrome offers "Install" and the site opens in its own window. It has no
service worker (a script the browser runs in the background to save pages on the device), so
every page still needs the internet.

### What we'd add

1. **A service worker** that saves the pages a learner has opened, so a lesson they have read
   opens again without a connection.
2. **"Save this track for offline"** on the track page, which saves every published lesson,
   its diagrams and its quiz in one go, and shows how much space it used.
3. **An offline page** for anything that isn't saved, saying so plainly and listing what is.
4. **An "Update available" notice** when a new version of the site has been published, with a
   button to load it.

Quizzes and progress already work offline once the page has loaded, because both are kept in
the browser.

### What we'd leave out at first

Push notifications, background sync, and saving AI News or Resources (their links need the
internet anyway).

### The risk, and how we'd handle it

A badly set-up service worker keeps showing old pages after we publish a change. To prevent
that:

- Pages are fetched from the network first, and the saved copy is used only when that fails.
- Fonts, scripts and styles, whose file names change with every build, are served from the
  saved copy first.
- Every deploy gets a new cache name, and old caches are deleted when the new worker takes
  over.
- The worker stays out of `/admin` and anything that isn't a plain page request.
- We keep a "kill switch": a worker that removes itself and its caches, ready to deploy.

### What else changes

- **Privacy** must say that lessons a learner chooses to save are stored on their device, and
  how to remove them.
- **Tests:** browser tests that load a lesson, go offline and open it again; that an unsaved
  page shows the offline page; and that a new deploy replaces the old pages.
- **No new paid tools.** This runs in the browser and on Vercel's free tier.

### Decisions to make first

- Whether to write the worker by hand or use a maintained library, such as Serwist.
- Whether saving is automatic for opened lessons, or only when the learner asks.
- How much to save per track, and whether to warn on mobile data.

## Small polish, found in the November 2026 design review

- Lesson lines run about 95 characters; 65 to 75 reads better.
- Straight quotes in lessons and menus should be curly.
- The browser bar stays dark in the light theme.
- The "Tip" and "Try it" boxes look the same.
