# Wise SFL — Street Football League

Website and league management system for the Wise SFL annual tournament (Halifax, BMO Centre).

- **Public site**: live scores, fixtures and results, group tables with form guide, team pages with squads, golden boot and discipline stats, rules (from the handbook), hall of champions, sponsor wall (title, gold, silver, bronze), referee applications (`/careers`), contact.
- **Admin console** (`/admin`, super access): seasons and groups, teams and rosters, fixture generator, knockout bracket, match editing, forfeits, points deductions, suspensions, staff accounts, digital waivers, activity log.
- **Referee console** (`/referee`): built for phones at the pitch. Kick-off, half-time and full-time controls, goals, penalties, own goals, cards with the match minute filled in, undo, shoot-outs and a private match report. Cards ask for confirmation before they are saved. A second yellow becomes a red automatically, and a red card marks the player as suspended.
- **Digital waivers** (`/waiver/<link>`): every player signs with a finger or mouse on their phone. Each team gets one link to share in its group chat, and each player also gets a personal link. Players under 19 (Nova Scotia's age of majority) also need a parent or guardian signature. Signed waivers are stored with a timestamp, IP address and waiver version, and can be printed or saved as PDF.

> ⚠️ The waiver wording in `src/lib/waiver.ts` is a template drafted from the handbook. Have a lawyer licensed in Nova Scotia review it before you rely on it.

## Brand

The redesigned logo is in `public/brand/`:

| File | Use |
| --- | --- |
| `wise-sfl-crest.svg` | Primary crest (web, jerseys, banners) |
| `wise-sfl-crest-1024.png` | Crest as a PNG (social media, print shops) |
| `wise-sfl-crest-mono.svg` | One-colour version (embroidery, single-colour print) |
| `wise-sfl-mark.svg` | Compact SFL mark (favicon, avatars) |
| `wise-sfl-lockup-dark.svg` / `-light.svg` | Horizontal logo for dark or light backgrounds |
| `og.png` | Link preview image |

All logo text is converted to vector outlines. Regenerate the files with `npm run logo` and `node scripts/build-social-images.cjs`.

## Tech

Next.js 15 (App Router, server actions), Tailwind CSS 4, Drizzle ORM and Postgres.

- **Production (Netlify)**: runs as Netlify serverless functions with Netlify Database (managed Postgres).
- **Local**: if no database URL is set, the app uses an embedded Postgres (PGlite) stored in `.data/`, so no install is needed.

## Run locally

```bash
npm install
```

```bash
cp .env.example .env.local   # then set AUTH_SECRET (openssl rand -base64 32)
```

```bash
npm run db:migrate
```

```bash
npm run db:seed-demo   # optional: fictional demo teams, results and a live match
```

```bash
npm run dev
```

Open http://localhost:3000. With the demo data, sign in at `/login` as `admin@wisesfl.test` or `ref@wisesfl.test` (password `wisesfl2026`). Without demo data, `/login` sends you to `/setup` to create the first admin.

## Deploy to Netlify

1. Create a new Netlify site from this repository. `netlify.toml` already sets the build command and the Next.js runtime.
2. Netlify Database provides the Postgres database and connects it to the site automatically, so there is no connection string to set. To use another Postgres instead, set `DATABASE_URL`.
3. Set these environment variables:
   - `AUTH_SECRET`: a long random string (`openssl rand -base64 32`)
   - `NEXT_PUBLIC_SITE_URL`: your public URL, such as `https://wisesfl.ca`. Waiver links use it.
   - `GMAIL_USER` and `GMAIL_APP_PASSWORD` (optional, for email): the league Gmail address and a Google
     [app password](https://myaccount.google.com/apppasswords) (needs 2-Step Verification turned on).
     They power the contact form, captains emailing waiver links, signing confirmations, admin announcements and
     staff password resets. `LEAGUE_INBOX` optionally sends contact-form messages somewhere other than `GMAIL_USER`.
     **Admin → Email** shows whether it's connected and can send a test.
4. Deploy. Netlify applies the SQL migrations in `netlify/database/migrations/` automatically on every deploy, before it goes live. Deploy previews get their own copy of the database.
5. Visit `/setup` once to create the first admin account. This also loads the official **13th Annual Tournament (Winter 2026)** schedule: 10 teams in Groups A and B, and all 28 matches (5 crossovers, 20 group matches, 2 semi-finals and the final). The schedule lives in `src/lib/schedule-2026.ts`. You can also load it from **Admin → Season → Import schedule**, which is safe to run again.

Don't run the demo seed against production.

### Troubleshooting a deploy

Open **`/api/health`** on your site. It lists which settings are missing (it never shows their values), whether the database is reachable, whether the tables exist, and whether an admin has been created.

- **500 on every page**: usually no database is connected. Check that Netlify Database is enabled for the site (or set `DATABASE_URL`), then redeploy.
- **500 only on `/login` or `/admin`**: `AUTH_SECRET` is not set.
- For the exact error, open your site in Netlify → **Logs → Functions → server handler**.

## Day-to-day workflow

1. **Season**: check the dates, venue and how many teams per group qualify (`/admin/season`).
2. **Teams**: add each team with its colours, logo and group. Paste the roster into **Quick add**. The app enforces the 16-player maximum and the one-player-under-17 rule.
3. **Waivers**: copy the team link and send it to the captain on WhatsApp. Track progress under **Waivers**. The referee console shows unsigned and suspended players before kick-off.
4. **Schedule**: use **Generate fixtures** to choose match nights and kick-off slots (8 PM to midnight). It builds a round-robin for each group and never schedules a team twice on the same night. Assign referees to each match.
5. **Match night**: referees sign in on their phones and run the match. Public pages update every 10–15 seconds while a match is live.
6. **No-shows and lateness**: on the match page, record a forfeit (3–0 and a −5 deduction), or add deductions under **Discipline**.
7. **Scoring**: group matches give 3 points for a win and 1 for a draw. Crossover matches (against the other group) count in each team's own group table at 1 point for a win; you can change this under **Season**.
8. **Knockouts**: after the group stage, **Schedule → Fill knockout teams** puts the top two of each group into the semi-finals (A1 v B2, A2 v B1). Once both semis are finished, the same button fills in the final. If a semi-final date is set but its time isn't, tick **Time to be confirmed** on the match.

## Roles

| Role | Access |
| --- | --- |
| `admin` | Everything (super access) |
| `referee` | Their assigned matches, and can claim unassigned ones |
| `team` | Reserved for team-manager logins. The role and team link already exist in the data model, but the team portal is not built yet. |

## Project layout

```
src/app/(site)      public website
src/app/admin       admin console + server actions
src/app/referee     referee console + server actions
src/app/waiver      waiver signing
src/db              Drizzle schema + client (Neon or PGlite)
src/lib             standings engine, auth, time zone helpers, handbook, waiver text
netlify/database/migrations/  SQL migrations, applied by Netlify on deploy (npm run db:generate after schema changes)
scripts/            migrate, demo seed, logo generators
```
