# Hospital Management System

A web app for running the day-to-day work of a small hospital or clinic: registering patients, booking appointments with doctors, and recording what happened at each visit, including the medicines prescribed.

**Live app:** https://hospital-management-six-fawn.vercel.app

> The API runs on Render's free plan, which sleeps after 15 minutes without visitors. The first request after that takes about 50 seconds while it wakes up.

## Features

- **Login with roles.** Every user has one role, and the menu, the buttons and the API all follow it.
- **Users.** Admins create staff accounts, change roles and disable accounts. A disabled user is locked out at once.
- **Patients.** Register and edit patients. Each one gets a number like `P-00001`. Search by name, phone or patient number.
- **Doctors.** Admins set up each doctor's specialization, qualification and consultation fee.
- **Appointments.**
  - Book 15-minute slots, up to 180 days ahead.
  - A doctor can't be double-booked; the database enforces this too.
  - View a day's appointments, optionally for one doctor.
  - Cancel a booking (the slot becomes free again).
  - Doctors mark their appointments as completed.
- **Visit notes and prescriptions.**
  - After a visit, the doctor writes symptoms, diagnosis and advice.
  - The prescription has one line per medicine: dose, how often, number of days, instructions.
- **Patient history.** Every visit of a patient, newest first, with the diagnosis and medicines (for the people allowed to see them).
- **Dashboard.** Today's numbers, depending on the role (a doctor sees their next patient).
- **Works on phones.** Every page adapts to small screens.

## Who can do what

| | Admin | Receptionist | Doctor | Lab staff / Pharmacist |
|---|:-:|:-:|:-:|:-:|
| Manage user accounts | ✓ | | | |
| View patients | ✓ | ✓ | ✓ | ✓ |
| Register and edit patients | ✓ | ✓ | | |
| View doctors | ✓ | ✓ | ✓ | ✓ |
| Set up doctor profiles | ✓ | | | |
| View appointments and patient history | ✓ | ✓ | Own only | |
| Book and cancel appointments | ✓ | ✓ | | |
| Mark an appointment completed | | | Own only | |
| Read visit notes and prescriptions | ✓ | | Own only | |
| Write visit notes and prescriptions | | | Own only | |

The website hides what a role can't use, and the API checks the same rules on every request.

## Tech stack

| Part | Technology |
|---|---|
| Website | React 19, React Router, Tailwind CSS 4, Vite |
| API | Node.js 24, Express 5 (plain JavaScript, ES modules) |
| Database | PostgreSQL, with Prisma for the schema, migrations and queries |
| Login | JSON Web Tokens, passwords hashed with bcrypt |
| Security | helmet (security headers), CORS, rate-limited login |
| Hosting | Vercel (website), Render (API), Neon (database) |

## Project structure

```
Hospital/
├── docker-compose.yml   PostgreSQL for local development
├── client/              the website (React + Vite)
│   ├── src/pages/       one file per screen
│   ├── src/components/  pieces shared between screens
│   ├── src/lib/         API calls, login token, permissions, date helpers
│   └── vercel.json      sends every address to the app, so page reloads work
└── server/              the API (Express)
    ├── prisma/          schema.prisma, migrations, seed script
    └── src/
        ├── routes/      one file per resource (patients, appointments, …)
        ├── validators/  checks on incoming data
        ├── middleware/  login check, role check, rate limit, error handler
        └── lib/         Prisma client, passwords, tokens
```

## Running it locally

You need **Node.js 24** and **Docker**.

**1. Start the database** (from the project folder):

```powershell
docker compose up -d
```

It runs PostgreSQL on port **5433**, so it doesn't clash with another PostgreSQL on 5432.

**2. Set up and start the API:**

```powershell
cd server
Copy-Item .env.example .env
```

Open `server/.env` and set:
- `SEED_ADMIN_PASSWORD`: the password for your first admin
- `JWT_SECRET`: a long random string. Generate one with:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Then, still in `server`, run these one after another:

```powershell
npm install
```

```powershell
npm run db:deploy
```

```powershell
npm run db:seed
```

```powershell
npm run dev
```

They install the packages, create the tables, create the admin user, and start the API. It runs at http://localhost:5000; http://localhost:5000/api/health should say `"database":"up"`.

**3. Start the website** (in a second terminal, from the project folder):

```powershell
cd client
Copy-Item .env.example .env
npm install
npm run dev
```

Open http://localhost:5173 and sign in with `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` from `server/.env`. Then create the other staff accounts from the **Users** page.

### Server scripts

| Script | What it does |
|---|---|
| `npm run dev` | Start the API and restart it when a file changes |
| `npm start` | Start the API (used in production) |
| `npm run db:migrate` | Create a new migration after changing `schema.prisma` (development only) |
| `npm run db:deploy` | Apply the existing migrations; never deletes data |
| `npm run db:seed` | Create the first admin (safe to run again) |
| `npm run db:studio` | Open Prisma Studio to browse the database |
| `npm run db:status:prod` / `db:deploy:prod` / `db:seed:prod` | The same, against the database in `server/.env.production` |

## Deployment

```
Browser ──► Vercel (website)
              └── API calls ──► Render (Express API) ──► Neon (PostgreSQL)
```

### Database: Neon

- Create a project, and take the connection string with **connection pooling turned off**.
- Remove `&channel_binding=require` from the string, because Prisma 6 can't connect with it.
- Put the string and the first admin's details in `server/.env.production`. Git ignores that file.
- Create the tables and the admin from your computer:

```powershell
npm run db:deploy:prod
```

```powershell
npm run db:seed:prod
```

### API: Render (Web Service)

| Setting | Value |
|---|---|
| Root Directory | `server` |
| Build Command | `npm ci && npm run db:deploy` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |

Environment variables:

| Name | Value |
|---|---|
| `DATABASE_URL` | The Neon connection string (without `channel_binding`) |
| `JWT_SECRET` | A new long random string, different from the local one |
| `JWT_EXPIRES_IN` | `8h` |
| `TRUST_PROXY` | `3` (see the comment in `server/src/server.js`) |
| `CLIENT_ORIGIN` | The website's address, e.g. `https://your-app.vercel.app`, with no path and no trailing `/` |

New migrations are applied automatically on every deploy, before the new version starts.

### Website: Vercel

| Setting | Value |
|---|---|
| Root Directory | `client` |
| Framework Preset | Vite |
| Environment variable | `VITE_API_URL` = the Render address + `/api` |

`VITE_API_URL` is copied into the website when it is built, so after changing it, redeploy.

## Security notes

- Passwords are stored only as bcrypt hashes.
- Changing a password ends every other login of that user.
- Disabled accounts and role changes take effect on the next request.
- Login allows 10 failed attempts per 15 minutes from one address.
- The API only accepts browser requests from the address in `CLIENT_ORIGIN`.
- Unexpected errors are logged on the server, and the user sees only a general message.
- Files with secrets (`.env`, `.env.production`) are never committed. The `.env.example` files show which settings exist.
