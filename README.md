# HemoMatch

**Every drop counts.** HemoMatch connects people who urgently need blood with compatible,
eligible donors nearby. Web Development & Design project, Superior University Lahore.

MERN stack: React (Vite) + Tailwind CSS v4 + motion, Express 5, MongoDB Atlas (Mongoose),
Socket.io, Leaflet/OpenStreetMap, Nodemailer. Everything uses free tools and free tiers.

## Features

| Who | What they can do |
| --- | --- |
| **Donor** | Register with blood group, age/weight checks and a map pin · availability switch with the 6-month lock · see matching requests near them on a map · accept / decline (contact details are shared only after accepting) · donation history + printable certificate · announcements |
| **Requester** | Post a blood request (blood group, units, urgency, hospital pin, needed-by date) · see matched donors and their answers **live** · donors' contact details after they accept · renew (requests expire after 48 h) · mark fulfilled and confirm who donated |
| **Admin** | Dashboard (donors by blood group and area, low-stock warning, active / fulfilled requests) · review and remove fake or duplicate requests · reports · verify, suspend or delete users · settings (donation gap, request expiry, match radius) · announcements |

Matching finds donors who are **compatible**, **eligible** (available and past their waiting
period) and **nearby** (MongoDB `$geoNear`, nearest first). Matched donors get an email and a
live in-app alert. Donors are matched by their ~1 km area, never their exact home, and a
requester only ever sees a donor's first name, blood group and approximate distance until they
accept. Full rules: [HEMOMATCH_SPEC.md](HEMOMATCH_SPEC.md).

## Run it on your computer

You need **Node.js 18+** and a free **MongoDB Atlas** cluster.

### 1. MongoDB Atlas
1. Create a free cluster at <https://cloud.mongodb.com>.
2. **Database Access** → add a user with a password (letters and numbers only is easiest).
3. **Network Access** → add `0.0.0.0/0` (needed for Render later; fine for a student project).
4. **Connect → Drivers** → copy the `mongodb+srv://…` string. Replace `<db_password>` with the
   real password (remove the `< >`), and add `/hemomatch` before the `?`.

### 2. Backend
```bash
cd server
npm install
cp .env.example .env     # fill in MONGO_URI, JWT_SECRET, ADMIN_* (and SMTP_* if you want real emails)
npm run seed:admin       # creates the admin account from ADMIN_EMAIL / ADMIN_PASSWORD
npm run dev              # API + live updates on http://localhost:5000
```

### 3. Frontend (second terminal)
```bash
cd client
npm install
npm run dev              # http://localhost:5173
```
In development, Vite forwards `/api` and `/socket.io` to the backend, so the client needs no `.env`.

### Email
Without SMTP settings nothing is sent: every email is printed in the backend console instead.
For real emails fill in `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` —
e.g. Gmail (`smtp.gmail.com`, port 465, a 16-character App Password) or Brevo's free plan
(`smtp-relay.brevo.com`, port 587, 300 emails/day).

## Tests

```bash
cd server
npm test
```
Runs 6 API test files (about 220 checks): sign-up/login and roles, the 6-month lock, requests,
matching and emails, accept/decline, live Socket.io events, fulfilling and donations, privacy and
race conditions, and every admin feature. Each test uses a throwaway in-memory MongoDB, so your
Atlas data is never touched. (The first run downloads MongoDB once and takes a few minutes.)

## Deploy (free)

Deploy the **backend first**, because the frontend needs its address.

### Backend on Render
1. Push this project to GitHub.
2. <https://render.com> → **New → Blueprint** → choose the repository. `render.yaml` sets
   everything up (root `server/`, `npm install`, `npm start`, health check `/api/health`).
3. Fill in the values it asks for: `MONGO_URI`, `CLIENT_URL` (put `http://localhost:5173` for now),
   `ADMIN_EMAIL`, `ADMIN_PHONE`, `ADMIN_PASSWORD`, and the `SMTP_*` values if you have them.
4. When it's live, open its **Shell** tab and run `npm run seed:admin` once.
5. Note the address, e.g. `https://hemomatch-api.onrender.com`.

### Frontend on Vercel
1. <https://vercel.com> → **Add New → Project** → choose the repository.
2. **Root Directory:** `client` (framework: Vite is detected).
3. **Environment variable:** `VITE_API_URL` = `https://hemomatch-api.onrender.com/api`.
4. Deploy, then copy the site address (e.g. `https://hemomatch.vercel.app`).
5. Back on Render, set `CLIENT_URL` to that address (several can be separated by commas, e.g.
   `https://hemomatch.vercel.app,http://localhost:5173`) and redeploy.

`client/vercel.json` makes page refreshes work on every route. Live updates use the same Render
address as the API. Note: Render's free plan sleeps after ~15 minutes without visits, so the
first request after that takes ~30–60 seconds; the hourly reminder emails catch up when it wakes.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `querySrv ECONNREFUSED` | Already handled: `config/db.js` uses Google/Cloudflare DNS. On networks that block those, try another network. |
| `bad auth : authentication failed` | The password in `MONGO_URI` is wrong or still `<db_password>`. Special characters must be URL-encoded (`@` → `%40`). |
| `EBUSY … dist` when building | OneDrive is syncing the folder. Pause OneDrive or build again. |
| Live updates don't connect in production | `CLIENT_URL` on Render must exactly match the Vercel address (no trailing slash). |

## Project structure

```
server/src
  config/       database connection
  models/       User, DonorProfile, Donation, BloodRequest, Response, Report, Announcement, Settings
  controllers/  route logic (auth, donor, request, dashboard, admin, community, settings)
  routes/       URL → middleware → controller
  middleware/   auth (JWT + roles), validation, rate limits, errors
  validators/   express-validator rules (shared field rules in fieldRules.js)
  services/     matching (the engine), notifications, donations (rule 1), requestView (what
                requesters may see), email (Nodemailer), emailTemplates
  realtime/     socket.js: Socket.io (login check, a private room per user)
  jobs/         reminderJob: hourly "you're eligible to donate again" emails
  utils/        constants, dates, eligibility, bloodCompatibility, geo, httpError, allowedOrigins, token
  scripts/      seedAdmin.js
server/tests    npm test — API tests with an in-memory MongoDB
client/src
  api/          axios instance
  context/      AuthContext (logged-in user), SocketContext (live updates)
  hooks/        useFetch, useRenewRequest
  components/
    ui/         design system: Button, Input, Card, Badge, Toggle, Modal, HeroBanner, GlossyDrop, Toast, ...
    motion/     PageTransition, Reveal, CountUp, easing curves
    layout/     Layout, Navbar, Footer, Logo, AuthShell
    maps/       MapView, pins, geo helpers
    donor/      AvailabilityCard, DonationHistoryCard, ProfileForm, MatchingRequests, Announcements, ...
    requests/   RequestCard, DonorList, FulfillDialog
    ProtectedRoute.jsx, LocationPicker.jsx, ReportButton.jsx
  pages/        Home (+ home/), Login, Register, NotFound, donor/, requester/, admin/
  utils/        constants, format, donor helpers, blood compatibility
```

## API

| Method | Route | Access | What it does |
| --- | --- | --- | --- |
| POST | /api/auth/register | public | Sign up as donor or requester (rate-limited) |
| POST | /api/auth/login | public | Log in (rate-limited) |
| GET | /api/auth/me | logged in | Who is logged in |
| GET | /api/settings | logged in | Donation gap, request expiry, match radius |
| GET | /api/announcements | logged in | Latest announcements |
| POST | /api/reports | donor, requester | Report a user or request `{ targetType, targetId, reason }` |
| GET | /api/donor/dashboard | donor | Status summary |
| GET / PUT | /api/donor/profile | donor | Profile, eligibility, donations / update details |
| PATCH | /api/donor/availability | donor | Availability switch (ON refused during the waiting period) |
| POST | /api/donor/donations | donor | Log a donation (locks availability) |
| GET | /api/donor/matches | donor | Matching open requests nearby, with my answer |
| PUT | /api/donor/requests/:id/response | donor | Accept or decline `{ status }` |
| GET | /api/requester/dashboard | requester | My requests (+ accepted counts) |
| POST | /api/requests | requester | Post a request and alert matched donors (10/hour/account) |
| GET | /api/requests/:id | requester | My request + its donors (contacts only once accepted) |
| PATCH | /api/requests/:id/renew | requester | Keep open for another 48 h (alerts newly matched donors) |
| POST | /api/requests/:id/fulfill | requester | Mark fulfilled `{ donorIds, date? }`, record donations |
| GET | /api/admin/dashboard | admin | Totals, blood groups, areas, low stock |
| GET | /api/admin/requests | admin | All requests (`?status=`), duplicate flags |
| PATCH | /api/admin/requests/:id/remove | admin | Remove a fake/duplicate request |
| GET | /api/admin/users | admin | Users (`?role=&q=`) |
| PATCH / DELETE | /api/admin/users/:id | admin | Verify / suspend `{ isVerified, isSuspended }` / delete |
| GET | /api/admin/reports | admin | Reports |
| PATCH | /api/admin/reports/:id/resolve | admin | Resolve a report |
| PUT | /api/admin/settings | admin | Update the three settings |
| POST / DELETE | /api/admin/announcements(/:id) | admin | Post / delete an announcement |

Live events (Socket.io, private per user): `request:new`, `request:response`, `request:closed`,
`donation:recorded`.
