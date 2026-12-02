# ✅ Termly

To-dos for every university course I'm taking, fast enough to use between lectures.

It answers three questions at a glance:

1. *What's overdue, and what's due today?*
2. *What's coming up this week — across all courses, or just this one?*
3. *What have I already finished?*

<br>

## What's in it

| Tab          | What it does |
| ------------ | ------------ |
| **Tasks**    | Course chips at the top (all courses, or one) — they wrap on a phone instead of scrolling sideways; on desktop the sidebar does the same job. A quick-add field that understands `fri`, `tmrw`, `12/9` (day/month), `23:59` and `#cs2041`, and guesses the type (an "exam", "quiz" or "midterm" becomes an Exam). Tasks fall into **Overdue → Today → Next 7 days → Later → No date**, with a collapsed **Done** list. Tap the circle to complete (it's tinted with the course colour); every completion and deletion has **Undo**. Tap a task for the full editor: course, due date and time, type, notes. |
| **Courses**  | Every course with its colour, code, open count, next deadline and a progress bar. Add, edit, reorder, archive at the end of the semester (tasks are kept), or delete. |
| **Settings** | Appearance (Automatic / Light / Dark) and the keyboard shortcuts. |

**Keyboard** (desktop): `N` or `/` add a task · `J`/`K` move · `X` complete · `↵`/`E` open · `0` all courses · `1`–`9` a course · `⌘↵` save in a sheet · `esc` close · `?` show shortcuts.

The rules behind it:

- **Dates and times are wall-clock strings** (`2026-12-04`, `23:59`), stored and shown exactly as entered.
- **"Today" is the phone's today.** The server renders with the time zone the phone last reported, and the page corrects itself on the device.
- **Works offline for reading.** Each tab is saved on the phone whenever the app opens with a connection. Ticking a task off offline is queued and synced when the connection is back; adding and editing need a connection.

Installs to the iPhone home screen as a standalone PWA (375–430 px first, safe-area aware) and follows the phone's light or dark mode.

<br>

## Stack

The same as `gymApp` and `japanTrip`, on purpose:

| Piece | Choice |
| ----- | ------ |
| App | **Next.js 16 (App Router) + React 19 + TypeScript**. Server Components read, Server Actions write. |
| Styling | **Tailwind CSS v4** + **lucide-react**. iOS system styling with a blue accent and one colour per course; light mode is the same token list overridden under `prefers-color-scheme` and `[data-theme]`. |
| Database | **Neon Serverless Postgres** (free tier — no inactivity deletion). |
| ORM | **Prisma 7** with the `@prisma/adapter-pg` driver adapter. |
| Sign-in | **Better Auth** with **Google**, limited to an invite list (`ALLOWED_EMAILS`). Each account sees only its own courses and tasks. |
| Hosting | **Vercel Hobby** (free). |

<br>

## Run it locally

```bash
docker run -d --name termly-db -p 5434:5432 -e POSTGRES_USER=termly -e POSTGRES_PASSWORD=termly -e POSTGRES_DB=termly postgres:17-alpine
```

```bash
cp .env.example .env
# DATABASE_URL="postgresql://termly:termly@localhost:5434/termly"
# DIRECT_URL="postgresql://termly:termly@localhost:5434/termly"
# BETTER_AUTH_SECRET=$(openssl rand -base64 32), GOOGLE_CLIENT_ID/SECRET, ALLOWED_EMAILS=you@gmail.com
npm install
npm run db:deploy
npm run dev -- --port 3200
```

Open **http://localhost:3200**, sign in with Google, then optionally `npm run db:seed` to give that account a sample semester (4 courses, 16 tasks around today). With several accounts, pick one with `SEED_EMAIL=you@gmail.com`.

Open it in the browser's device toolbar at iPhone size.
The service worker only registers in production builds (`npm run build && npm start`).

`db:seed` refuses to touch an account that already has courses; `SEED_FORCE=1 npm run db:seed` wipes that account's courses and reseeds.

`npm run test:isolation` (with the dev server running on port 3200) creates two throwaway accounts and checks that neither can see or change the other's data, that signed-out and uninvited visitors are sent to sign-in, and that every query in `actions.ts` is scoped to the signed-in user.

| Script | Does |
| ------ | ---- |
| `npm run dev` | Dev server |
| `npm run build` / `start` | Production build / serve |
| `npm run lint` / `typecheck` | ESLint / TypeScript |
| `npm run db:migrate` | Create + apply a migration (dev) |
| `npm run db:deploy` | Apply existing migrations (prod) |
| `npm run db:seed` | Sample semester for your account (local use) |
| `npm run test:isolation` | Per-account data isolation check |
| `npm run db:studio` | Prisma Studio — browse the data |
| `npm run icons` | Regenerate the app icons |

<br>

## Deploy it for free

1. In **[Neon](https://console.neon.tech)**, create a project called `termly` (region `aws-eu-central-1` is closest to Israel). Copy the **pooled** (`-pooler`) and **direct** connection strings and change `sslmode=require` to `sslmode=verify-full` in both.
2. Point `.env` at them and run `npm run db:deploy` once.
3. In **[Google Cloud Console](https://console.cloud.google.com/apis/credentials)**, create an **OAuth client ID** (Web application). Authorized redirect URIs: `http://localhost:3200/api/auth/callback/google` and `https://<your-app>.vercel.app/api/auth/callback/google`. On the consent screen, choose **External**, and add each friend under **Test users** while the app is in Testing.
4. Import the repo at **[vercel.com/new](https://vercel.com/new)** and add these for Production (and Preview if you use it), then deploy:

   | Variable | Value |
   | -------- | ----- |
   | `DATABASE_URL` | Neon pooled string |
   | `DIRECT_URL` | Neon direct string |
   | `BETTER_AUTH_SECRET` | `openssl rand -base64 32` |
   | `BETTER_AUTH_URL` | `https://<your-app>.vercel.app` |
   | `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | From step 3 |
   | `ALLOWED_EMAILS` | `you@gmail.com,friend@gmail.com` |

5. On the phone: open the URL in Safari → **Share → Add to Home Screen**.

**Inviting someone:** add their Google address to `ALLOWED_EMAILS` in Vercel and redeploy (and to Test users in Google Cloud while the app is in Testing). Removing an address locks that account out at its next request; its data stays in the database.

**Later schema changes:** edit `prisma/schema.prisma`, run `npx prisma migrate dev --name what_changed`, commit the migration, then `npm run db:deploy` against production.

<br>

## Data model

```
User (Better Auth: Session, Account, Verification)
└── Course   name, code, colour, sortOrder, archived
      └── Task   title, dueDate, dueTime, ASSIGNMENT | EXAM | READING | OTHER,
                 notes, done, doneAt
```

- Deleting a course deletes its tasks; archiving keeps them and hides both.
- A new task's id is generated on the device, so it appears instantly and keeps its place when the server confirms it.
