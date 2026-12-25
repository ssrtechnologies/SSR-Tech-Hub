# SSR Tech Hub

The website and learning platform of **SSR Technologies**: courses with videos, notes, quizzes, activities and
exams, automatic certificates, online and classroom students, three logins (Student, Faculty, Admin), hour rental
of office computers with the SSR Pass, payments and enquiries.

## Try it on your computer

You need [Node.js 22.18 or newer](https://nodejs.org).

```bash
npm install
npm run demo
```

Open http://localhost:3000. The terminal shows sample logins for an admin, a faculty member, the pass desk, an
online student and a classroom student. Emails are not sent in the demo: they are printed in the terminal.
Demo data stays in the `data-demo` folder. Delete that folder to start again.

## Commands

| Command | What it does |
|---|---|
| `npm run demo` | Runs the site with sample data |
| `npm run dev` | Runs the site while you change the code, with your real settings |
| `npm run admin` | Creates the admin login, or sets a new admin password |
| `npm run check` | Tests your real Firebase, email and Razorpay settings |
| `npm test` | Runs all automatic checks |
| `npm run lint` | Checks the TypeScript code |
| `npm run build` | Prepares the fast version |
| `npm start` | Runs the fast version (build first) |

## Go live
Follow [docs/setup-guide.md](docs/setup-guide.md): first admin, Firebase, email, Razorpay, then your first course.
For the office computers, read [docs/lab-os-guide.md](docs/lab-os-guide.md).

## Rules the server follows
- **Prices** come from the database, never from the browser. A course opens only after Razorpay confirms the
  full amount was captured. A second payment for the same course is flagged for a refund.
- **Online students** must really watch each video. Skipping ahead does not count, and the next step opens only
  after the last one is done. **Classroom students** have no videos. Their exams open only when the instructor
  opens them and shows a code.
- **Exams** run on the server's clock. Correct answers are never sent during an exam. Answers save as the
  student works, and the exam submits itself when time ends.
- **Certificates** are made by the server only when every step is finished. Each has a number and a QR code that
  anyone can check at `/verify`.
- **SSR Pass** hours are added on payment, and the validity continues from the old last date. Time is counted to the
  nearest minute. Unused hours stop working after the last date. A daily limit resets at midnight India time. One
  visit lasts at most 12 hours, so a forgotten login cannot empty a card.
- **Logins:** students see only their own data. Faculty see only their batches and courses. The team login can only
  run the pass desk. Admins can do everything.
- **Forgotten passwords:** a private link goes to the registered email. It works once, for one hour. If email is not
  connected, an admin can create the link in **Admin > People** and send it.

## Hosting note
The site needs a host that runs a server, not only one that publishes files.

- **Vercel** works through `npm run build:vercel`, which `vercel.json` starts by itself. It needs Firebase.
- **Render, Railway, Cloud Run or a VPS** work with `npm install`, `npm run build` and `npm start`.

The steps are in [docs/setup-guide.md](docs/setup-guide.md). Open `/api/health` on the live site to check it.

## Where things are
- `src/pages`: website, `learn` (lessons, notes, quizzes), `faculty`, `admin`, and `lab` (computer login screen)
- `server/routes`: web addresses the browser calls. `server/services`: the rules for learning, exams, certificates,
  payments, SSR Pass and computers
- `lab-client`: the lock app for office computers
- `tests`: automatic checks. `scripts`: demo data and the settings checker
- `docs`: setup guide, computer guide and planning notes
