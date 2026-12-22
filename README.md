# Jeq — landing site

Static marketing site for **Jeq**, the local-first desktop AI assistant by Vikas Katta.
Built with Vite, React, TypeScript and hand-written CSS. The 3D jelly character is
lazy-loaded (React Three Fiber + drei) after the text paints; a static SVG jelly
stands in while it loads, when WebGL is unavailable, or when the visitor prefers
reduced motion.

## Run locally

```bash
pnpm install
pnpm dev        # local dev server
pnpm typecheck  # tsc --noEmit
pnpm build      # typecheck + static build into dist/
pnpm preview    # serve dist/ locally
```

Nothing has to be configured to run it: with no Supabase credentials the account
pages use the local preview adapter. To point local dev at a real project, see
[Accounts (Supabase)](#accounts-supabase).

## Deploy to Vercel

The output is a static Vite bundle. `vercel.json` in this directory supplies what
a static bundle cannot:

- a rewrite of every path to `/index.html`, so `/login` and `/download` load on a
  direct visit or a refresh. Routing itself is a small history router
  (`src/lib/router.ts`) built on `pushState` / `replaceState` and `popstate`:
  `/login` and `/download` render the account pages, every other path renders the
  landing page.
- `Cache-Control: public, max-age=31536000, immutable` for `/assets/*`, whose
  filenames Vite hashes.
- `Cache-Control: public, max-age=0, must-revalidate` for `/index.html` and
  `/favicon.svg`.
- Five headers on every path: `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`,
  `Permissions-Policy: camera=(), microphone=(), geolocation=()`, and a
  `Content-Security-Policy`: scripts, styles and fonts from this origin (inline
  style attributes are allowed for React and Motion), images and fonts may also
  use `data:`/`blob:`, and `connect-src` allows `'self'` plus
  `https://*.supabase.co` and `wss://*.supabase.co`. Once the Supabase project
  exists, narrow the two Supabase entries to its exact host
  (`https://<project-ref>.supabase.co`). The policy was checked against the
  production build locally: the landing page, WebGL hero, `/login` and local
  sign-up all load with no CSP violations. Vercel preview deployments lose
  Vercel's own toolbar script to it, which does not matter.

### From the CLI

```bash
cd website
npx vercel login
npx vercel link    # answer no to "link to existing project?", name it jeq
npx vercel --prod
```

Vercel's framework detection reads `website/package.json`, recognises Vite, and
builds with `pnpm build`, serving `dist/`. No settings need entering for the CLI
path.

`jeq.vercel.app` is the production domain only if the project slug `jeq` is free
in the Vercel scope you deploy to. If it is taken, Vercel gives the project a
suffixed `.vercel.app` domain instead; use whatever domain the CLI prints, and
keep the Supabase Site URL in step with it (below).

### From Git

1. Import the repo at vercel.com/new.
2. Set **Root Directory** to `website`, not the repo root. That is what makes
   Vercel find `website/package.json`, `website/pnpm-lock.yaml` and
   `website/vercel.json`.
3. Framework Preset: Vite. Build Command: `pnpm build`. Output Directory: `dist`.
   Leave Install Command alone; Vercel reads the lockfile and uses pnpm.

Pushes to the production branch (usually `main`) deploy to production. Other
branches get preview deployments with their own hostnames.

### Environment variables

In the Vercel project under **Settings → Environment Variables**, add both names
for Production and Preview:

| Name | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | the project URL, `https://<project-ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | the anon key or a `sb_publishable_…` key |

Leave either unset and the deploy uses the local preview adapter. Vite inlines
`VITE_*` values into the bundle at build time, so a new value does nothing until
you redeploy; existing deployments keep the values they were built with. The
build refuses to start if `VITE_SUPABASE_ANON_KEY` looks like a `service_role`
JWT or an `sb_secret_…` key (`vite.config.ts`), because that key would then ship
to every visitor.

### Cloudflare Pages

Still works, and `public/_redirects` (`/*  /index.html  200`) gives it the same
SPA fallback that `vercel.json` gives Vercel. Point the Pages project at
`website`, framework preset Vite, build command `pnpm build`, output directory
`dist`, and set the same two environment variables. Cloudflare Pages ignores
`vercel.json`, so the cache and security headers above only apply on Vercel.

## Accounts (Supabase)

`/login` and `/download` use Supabase Auth when `VITE_SUPABASE_URL` and
`VITE_SUPABASE_ANON_KEY` are set at build time. With either missing, the same
forms run on the local preview adapter, so a fresh checkout still works with no
credentials. The switch is `remoteAuthEnabled` in `src/lib/supabase.ts`, exposed
as `isRemoteAuth()`; `src/lib/accountStore.ts` picks the adapter from it.

### One-time setup

1. Create a project at supabase.com.
2. Open **SQL Editor → New query**, paste all of `website/supabase/schema.sql`,
   and run it. The file is idempotent, so re-running it is safe. It creates
   `public.profiles` (`id`, `name`, `email`, `role`, `created_at`,
   `updated_at`), enables row level security and forces it, adds owner-only
   select and update policies, and grants updates on `name` and `role` only. A
   trigger on `auth.users` (`handle_new_user`) writes the row at sign-up from the
   `name` and `role` the form sends as user metadata, and the file ends with a
   backfill for accounts that already exist.
3. Copy the project URL and the anon or publishable key (**Settings → API Keys**,
   also shown in the Connect dialog) into `website/.env.local`:

   ```
   VITE_SUPABASE_URL=https://<project-ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=<anon key or sb_publishable_… key>
   ```

   `website/.env.example` lists the same two names and is committed. `.env.local`
   stays out of git: the root `.gitignore` ignores `.env.*` and re-allows only
   `*.example`.
4. For deploys, set the same two names in Vercel.

Never use a `service_role` key or an `sb_secret_…` key here. It bypasses row
level security, and every `VITE_*` value is compiled into the bundle that
visitors download.

The pages read name, email and role from the signed-in user's metadata; nothing
in `src/` queries `public.profiles` yet. The table is the place for account data
that a server-side view will need, with its security already in place.

### Auth URLs

In **Authentication → URL Configuration**:

| Field | Value |
| --- | --- |
| Site URL | `https://jeq.vercel.app` |
| Redirect URLs | `https://jeq.vercel.app/**`, `http://localhost:5173/**`, `http://localhost:5199/**` |

Sign-up passes `emailRedirectTo` of `<origin>/login?mode=signin`, so a
confirmation link only returns to `/login` when that origin is on the list;
otherwise Supabase Auth falls back to the Site URL. `/login` on 5173 is Vite's
default port, and 5199 is the other one used for this site; if your dev server
lands on a third port, add it here too. If the project lands on a different
domain (see the Vercel note above), update both fields. Preview deployments have
their own hostnames — add `https://*-<your-scope>.vercel.app/**` if confirmation
links should work from them.

### Email confirmation

The setting is **Authentication → Providers → Email → Confirm email**. Hosted
projects turn it on by default.

- **On:** `signUp` creates the user but returns no session. `/login` keeps the
  form and shows "Almost there — we sent a confirmation link to <email>. Open it,
  then sign in." The link opens `<origin>/login?mode=signin`. Signing in before
  confirming shows "Confirm your email first — open the link we sent, then sign
  in." The built-in email service allows 2 auth emails per hour per project;
  custom SMTP lifts that limit.
- **A link that cannot be exchanged** (expired, already used, or opened in a
  different browser, where the PKCE verifier does not exist) clears the
  `code`/`error` parameters from the address and shows "That email link did not
  work. It may have expired, or been opened in a different browser. Sign in, or
  create the account again." Cross-device links would need the Supabase email
  template changed to `token_hash` and the site calling `verifyOtp`; the current
  client uses PKCE only.
- **Off:** `signUp` returns a session and the page goes straight to `/download`.
  Anyone can then sign up with an address they do not own, and that address shows
  up as an account. That is tolerable while the installer is unshipped and an
  account unlocks nothing; turn confirmation back on before the address matters.

### Worth turning on

- **Authentication → Providers → Email → Prevent use of leaked passwords.** It
  checks new passwords against HaveIBeenPwned. Supabase lists the feature as Pro
  plan and above.
- **Authentication → Rate Limits.** The defaults are 30 sign-up and sign-in
  requests per 5 minutes per IP, and 2 auth emails per hour with the built-in
  email service.

### Local preview adapter

With no Supabase variables, `remoteAuthEnabled` is false, no client is created,
and `accountStore.ts` keeps accounts and the session in `localStorage`
(`jeq.accounts.v1`, `jeq.session.v1`). Passwords are stored as a salted
PBKDF2-SHA256 hash (16-byte salt, 210,000 iterations), never in plain text, and
nothing leaves the browser. Signing out or clearing site data resets it, and
these accounts do not exist in a build that has Supabase configured. The login
page footnote says so: "Preview account — saved on this device until the Jeq
service goes live." With Supabase on it reads "Your account is secured by
Supabase.", and the signed-in account is mirrored into `jeq.account.v1` so the
pages can render before the session check finishes.

## What is on the page

- Hero with a procedural glossy jelly character, googly eyes that follow the
  pointer, blinking, idle squish, and a cycling role word (`Swap` or the
  "Make him a …" bar). Changing role pops the jelly into its new colour and
  expression.
- Role picker ("Who he can be"), a small-bakery Tuesday timeline ("What he does"),
  the soft-blue team orbit ("How he splits"), "The crew" (Team Zero's ten friends —
  Scout, Blueprint, Forge, Pixel, Probe, Sentinel, Wrench, Quill, Ledger and Echo —
  each in their own colour as an animated 3D jelly figure with a signature prop;
  pick one from the roster or tap a figure to read their role and skills), the
  approval demo + trust cards ("You stay the boss"), six-question FAQ, final
  early-access CTA and footer.
- "How he splits" shows Jeq as the team lead with all ten friends turning around
  him on one slow ring (a lap every 56 s). The ring pauses on hover or keyboard
  focus and stays still under reduced motion. Every friend is a real link to
  `#crew`; tapping or pressing Enter on one selects that friend in The crew and
  lands on them — the section top on wide screens, their roster chip on
  single-column layouts — with keyboard focus handed to their roster button.
- Scrolling the page is animated throughout: a slim reading-progress bar runs
  along the top, section headings rise word by word, tabs, cards, steps and
  roster chips stagger in the first time they enter view, soft glows and
  sparkles drift with the scroll as decoration, and each Tuesday block reacts as
  it arrives. Entrances run once; under reduced motion everything is visible
  straight away.
- Every provider named on the page is a real external link: Ollama, LM Studio,
  OpenAI, Anthropic, Gemini and OpenAI-compatible (the model strip chips, the
  sentence beside them, and the Ollama / LM Studio mentions in the FAQ).
- Early access runs through an account on `/login`. `Get Jeq` (navbar, footer,
  final CTA — the closing bar also passes the typed role as `?role=`) opens it,
  where you create an account (name, email, password of at least 8 characters,
  role picker) or sign in. With Supabase configured that account is a Supabase
  Auth user; with no Supabase variables the same form uses the local preview
  adapter, which keeps accounts and the session in this browser's `localStorage`
  (`jeq.accounts.v1`, `jeq.session.v1`) and passwords as salted PBKDF2-SHA256
  hashes, never in plain text. If the Supabase project requires email
  confirmation, signing up shows the "we sent a confirmation link" notice on the
  form instead of navigating. Signing in lands on `/download`, which shows the
  account and role (tinted in the role's colour), the build status (engine
  foundation and desktop shell done, Windows 11 installer in progress)
  and a disabled "Coming soon" download button because `DOWNLOAD_URL` in
  `src/content.ts` is empty. Sign out clears the session and returns to sign in.
  The Windows installer is still not shipped; the email early list
  (`asdfnewbie@gmail.com`, subject `Get Jeq`) remains in the FAQ, footer contact
  and the `noscript` fallback.
- Contact links in the footer: email, phone, LinkedIn, X and Instagram
  (`SOCIALS`, `EMAIL`, `PHONE` in `src/content.ts`).

## Structure

```
index.html                 meta, icons, Open Graph/Twitter tags, noscript
vercel.json                SPA rewrite, asset caching, four security headers
.env.example               VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY template
public/favicon.svg         glossy 3D jelly icon (static tab icon)
public/favicon.ico         same icon at 16/32/48 px
public/apple-touch-icon.png  180×180 touch icon
public/og.png              1200×630 social card
public/_redirects          SPA fallback for Cloudflare Pages (/*  /index.html  200)
supabase/schema.sql        profiles table, RLS, sign-up trigger, backfill (run once)
src/content.ts             all page copy, roles, timeline, crew, FAQ, email helpers
src/types.ts               shared ActiveRole type
src/App.tsx                route switch + shared active-role / selected-crew state
src/lib/                   router.ts (history router: useRoute, navigate, hrefFor),
                           accountStore.ts (accounts: Supabase Auth, or the local
                           preview adapter), supabase.ts (client, built only when
                           both VITE_SUPABASE_* variables are set)
src/pages/                 LoginPage (/login), DownloadPage (/download)
src/components/            Navbar, ScrollProgress, Hero, JellyStage (lazy 3D +
                           static fallback), WhoSection, DaySection, SplitSection,
                           CrewSection, CrewStage, CrewFallback, BossSection,
                           FaqSection, FinalCta, Footer, BrandMark, ModelLinks
                           (turns Ollama / LM Studio / provider names into links),
                           Reveal (Reveal, RevealGroup/RevealItem, RevealWords),
                           JellyDoodle, JellyFallback, Icons
src/hooks/                 useParallax (scroll-linked drift for decorative
                           layers), usePrefersReducedMotion
src/three/JellyScene.tsx   lazy R3F scene, hero jelly (loaded when 3D is allowed)
src/three/CrewScene.tsx    lazy R3F scene, the ten crew figures in one canvas
                           (mounted near the viewport, one prop per friend)
src/styles/                base tokens/nav/footer, motion.css (reading-progress
                           bar + word-reveal spans), auth.css (shared shell for
                           /login and /download), + one stylesheet per section
```

## Notes

- Fonts are self-hosted through `@fontsource` (Bagel Fat One for display, Plus
  Jakarta Sans for body). The display woff2 is preloaded from the same hashed
  asset the CSS uses.
- All motion uses transform/opacity, with `prefers-reduced-motion` honoured in CSS
  and via Motion's `MotionConfig reducedMotion="user"`. Under reduced motion the
  reveal wrappers render their visible state, parallax and the crew / team rings
  stop, and the 3D scenes are replaced by static SVG.
- The 3D chunks are split out of the initial bundle: the hero scene shares ~980 kB
  raw (~263 kB gzip) of three/drei with the crew scene (the crew scene itself is
  ~16 kB raw). Add `chunkSizeWarningLimit` in `vite.config.ts` if you want the
  build log to stay quiet about it.
- The crew section is one WebGL canvas for all ten figures, mounted lazily when
  the stage nears the viewport. While the stage is off-screen the scene stays
  mounted but its render loop is parked (`frameloop="never"`). Without WebGL,
  under reduced motion, or if the scene fails to load / loses its context, it
  falls back to a static SVG grid of the same ten friends with the same ten
  selection buttons and detail card.
- Closed FAQ answers are `inert` (and `aria-hidden`), so their links are skipped
  by keyboard and assistive tech until the question is opened.
- The favicon is the glossy 3D coral jelly character, drawn from `public/favicon.svg`
  as a rounded yellow tile with googly eyes, a curl, floating droplets and layered
  highlight gradients. `public/favicon.ico` (16/32/48 px) and
  `public/apple-touch-icon.png` (180×180) are derived from the same artwork. The
  tab icon is static — there is no burst, melt or dissolve animation.
- Brand marks in the navbar, footer and account pages (`BrandMark.tsx`) use the
  same glossy coral jelly artwork. The role cards and section doodles
  (`JellyDoodle.tsx`) render matching 3D-style jelly SVGs in each role's palette,
  with glossy gradients, rim light, speculars, floating droplets and a googly-eyed
  face. Every jelly icon is plain SVG/CSS, so it works without WebGL and under
  reduced motion; the matching desktop app icon set is generated from the same
  artwork via `desktop/src-tauri/icons/app-icon.svg`.
- Accounts: `/login` and `/download` are lazy chunks (`src/App.tsx`), so
  `@supabase/supabase-js` is not in the landing-page bundle. With
  `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` set at build time, the account
  pages load a shared `accountStore` chunk of about 226 kB raw (59 kB gzip) that
  carries the Supabase client; with no variables Vite drops the Supabase client
  code and that chunk is about 14 kB (the store plus a small table of Supabase
  constants). The local adapter is the fallback described under Accounts
  (Supabase).
- `public/og.png` was generated at 1200×630 from a throwaway local page; re-run
  that capture if the hero copy or palette changes.
