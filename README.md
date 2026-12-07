# JobTrack

**A private, secure job application tracker.**

JobTrack gives job seekers one clean place to record every application, follow every
deadline, and see how the search is actually going. Sign up with an email and password,
and everything you save is private to your own account.

**Live app:** https://jobtrackapplication.lovable.app

---

## Features

### Accounts & privacy
- **Email and password sign-up** — create an account, log in, and log out.
- **Forgot password** — request a reset link by email and set a new password.
- **Private by design** — every application, note, CV link and interview record belongs
  to one account only. Database-level row-level security means no user can read or
  change another user's data.
- **Passwords are never stored as plain text.**

### Personal profile
- Display name and profile picture.
- Upload a JPG, JPEG, PNG or WebP photo up to 5 MB, replace it, or remove it.
- Photos are resized in the browser to at most 512 px on the longest side, stored
  privately, and shown on your profile and in the app header.
  No photo? Your initials appear instead.

### Applications
- Add, edit and delete applications with: company, role title, location,
  application date, application deadline, follow-up date, interview / assessment date,
  job advertisement link, CV document link, cover letter link, and additional notes.
  Each application also carries interview preparation notes (time, preparation,
  questions, takeaways).
- Track progress through nine statuses:
  `Interested` → `Applied` → `Under Review` → `Interview` → `Assessment` → `Offer` →
  `Offer Received`, plus `Rejected` and `Withdrawn`.
- Search by company or job title, and filter by status.
- Everything is saved permanently to your account's database records.

### Deadlines & events
- **Upcoming Events** lists application deadlines, interviews and assessments in date order,
  with overdue items flagged.
- **Calendar** shows the same events month by month under *Interview / Assessment*.
- Deadlines are hidden automatically for applications that are rejected, withdrawn, or
  already have an offer.

### Dashboard & statistics
- At-a-glance counts: total applications, interviews, offers received, applications
  awaiting a reply, and applications under review.
- Status breakdown and month-by-month application trends.

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Framework | React 19 + TanStack Start (Vite) |
| Routing & data | TanStack Router, TanStack Query |
| UI | Tailwind CSS v4, shadcn/ui, Radix UI, Lucide icons |
| Charts | Recharts |
| Backend | Lovable Cloud — Postgres database, authentication, file storage |
| Security | Row-level security, private storage buckets, signed URLs for private files |
| Testing | Vitest + Testing Library |

---

## Getting started

### Prerequisites
- Node.js (a current LTS release is recommended)
- npm (or bun)

### Install and run

```sh
git clone <this-repository-url>
cd jobtrack
npm install
npm run dev
```

Then open the local URL printed in your terminal (usually http://localhost:8080).

### Other commands

```sh
npm run build      # production build
npm run preview    # serve the production build locally
npm run test       # run the automated checks
npm run lint       # lint the codebase
npm run format     # format the codebase
```

---

## Project structure

```text
src/
├── components/jobs/        # App shell, application form & table, charts,
│                           # events list, profile photo editor, status badge
├── integrations/supabase/  # Generated backend client, auth helpers, types
├── lib/                    # Data model, status & event helpers, account loading,
│                           # profile-photo utilities, store hook
├── routes/
│   ├── __root.tsx          # Shared app shell (renders <Outlet />)
│   ├── index.tsx           # Landing / redirect
│   ├── auth.tsx            # Sign in, sign up, forgot password
│   ├── reset-password.tsx  # Set a new password from a reset link
│   └── _authenticated/     # Protected area — requires a signed-in session
│       ├── route.tsx           # Client-only app layout
│       ├── dashboard.tsx       # Dashboard
│       ├── applications.index.tsx  # List, search, filter
│       ├── applications.$id.tsx    # Single application
│       ├── events.tsx          # Upcoming events
│       ├── calendar.tsx        # Calendar
│       ├── statistics.tsx      # Charts
│       └── profile.tsx         # Personal profile & photo
└── test/                   # Unit, routing and cross-account security checks
```

---

## Security notes

- Application and profile tables are protected with row-level security policies that
  scope every read and write to the signed-in user's own id.
- Profile pictures live in a private storage bucket; only the owner's folder is readable,
  and the app shows them through short-lived signed URLs.
- Private fields — CV links, cover letter links, interview notes — are only ever returned
  for the requesting user's own records.

---

## Built with Lovable

This project was built with [Lovable](https://lovable.dev).

Continue developing in the [Lovable editor](https://lovable.dev/projects/bf41d658-dd38-4acc-80b0-219a5bf1ff24).
Every change made in Lovable is committed straight to this repository, and pushes to
`main` sync back into Lovable for your next prompt.
