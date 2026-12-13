# HemoMatch — Project Spec

HemoMatch is a web app that connects people who urgently need blood (requesters) with
compatible, eligible donors nearby. This is a university Web Development & Design project
(Superior University Lahore). Build it step by step, phase by phase, and keep the code
simple and readable — the team needs to understand and present every part of it.

## Tech stack (MERN)

- Frontend: React (Vite) + Tailwind CSS + React Router
- Backend: Node.js + Express REST API
- Database: MongoDB Atlas with Mongoose (2dsphere index for location)
- Auth: JWT + bcrypt, role-based access control
- Maps: Leaflet + OpenStreetMap (react-leaflet)
- Live updates: Socket.io
- Email: Nodemailer
- Deploy: frontend on Vercel, backend on Render
- Use only free tools and free tiers.

Folder structure: `/client` (React) and `/server` (Express), each with its own package.json.
Keep secrets in `.env` files (add `.env.example`, never commit real `.env`).

## User roles and logins

There are three roles, each with its own login and dashboard:

1. **Donor** — registers themselves.
2. **Requester** (patient or family member who needs blood) — registers themselves.
3. **Admin** — does NOT self-register. Create the admin account with a seed script
   (`npm run seed:admin`) using credentials from `.env`.

Registration page lets the user pick "I want to donate" or "I need blood".
A user must be registered and logged in before they can post a request or appear as a donor.

### Donor registration fields
Name, email, phone number, password, blood group (A+, A−, B+, B−, AB+, AB−, O+, O−),
date of birth (must be 18–60), weight (must be ≥ 50 kg), city/area, location pin on a map,
last donation date (optional), and which contact methods they agree to share
(email, phone, or both).

### Requester registration fields
Name, email, phone number, password, city/area.

## Core features

### Donor
- Profile page with an **availability toggle** (see rules below).
- See matching blood requests near them and **Accept** or **Decline** each one.
- Donation history list (date, hospital, request) and a simple downloadable certificate.

### Requester
- Post a blood request: patient name, blood group needed, units, hospital name,
  hospital location (map pin), urgency (Critical / Urgent / Normal), needed-by date, notes.
- See matched donors' responses live (Socket.io).
- **Contact details:** a donor's phone/email is shown to the requester ONLY after that
  donor accepts the request. Before accepting, the requester sees only first name,
  blood group and approximate distance. Never show donor contacts publicly.
- Mark request as **Fulfilled** and confirm which donor(s) actually donated.
- Requests expire automatically after 48 hours unless renewed.

### Admin
- Dashboard: counts of donors by blood group and area, active requests, fulfilled
  requests, and a warning when a blood group has very few available donors.
- **Review requests:** requests go live immediately (blood is urgent, so admin must not
  be a bottleneck), but admin can review them and remove fake or duplicate ones.
- **Reports:** donors and requesters can report a user or request; admin sees the
  report list and can resolve it.
- **Manage users:** view, verify (show a "Verified" badge), suspend, or delete users.
- **Settings page:** donation gap in days (default 180 = 6 months), request expiry hours
  (default 48), matching radius in km (default 10).
- **Announcements:** post blood drive / camp announcements that donors see on their dashboard.

## Availability toggle and the 6-month rule

Each donor has:
- `isAvailable` (boolean) — the manual toggle
- `lastDonationDate` (date or null)
- `nextEligibleDate` = `lastDonationDate` + donation gap from admin settings (default 180 days)

Rules:
1. When a donation is recorded (requester confirms the donor donated, or the donor logs
   a donation themselves), set `lastDonationDate` to that date, set `isAvailable = false`,
   and lock the toggle.
2. While locked (today < `nextEligibleDate`), the toggle is disabled and the profile shows
   "You can donate again on <date> (X days left)". The backend must also reject any
   attempt to switch it on early — don't rely on the frontend alone.
3. Once `nextEligibleDate` has passed, the donor can switch the toggle ON again.
   Send them an email reminder on that day ("You're eligible to donate again").
4. The donor can switch the toggle OFF at any time (sick, travelling, busy).
5. A donor appears in matching ONLY if `isAvailable === true` AND today ≥ `nextEligibleDate`.

## Smart matching

When a request is posted, find donors who pass all three checks:
1. **Compatible blood group** (recipient → can receive from):
   - O− → O−
   - O+ → O+, O−
   - A− → A−, O−
   - A+ → A+, A−, O+, O−
   - B− → B−, O−
   - B+ → B+, B−, O+, O−
   - AB− → AB−, A−, B−, O−
   - AB+ → all groups
2. **Eligible** — available toggle on and past `nextEligibleDate`.
3. **Nearby** — within the radius, using a MongoDB `$near` query on the donor's GeoJSON
   location; sort nearest first.

Notify matched donors by email and an in-app notification (Socket.io).

Implementation notes (Phase 3):
- The engine is `server/src/services/matching.js`. Nearby uses `$geoNear` (the aggregation
  form of `$near`, which also returns each distance); the radius comes from Settings.
- Suspended accounts are never matched. Only the 50 nearest matches are emailed per request;
  renewing a request emails only donors who weren't emailed before (`notifiedDonors`, which is
  never sent to the frontend — only `notifiedCount`).
- Requesters see matched donors by first name, blood group and distance rounded to whole km;
  donors see matching requests with the patient's first name only. No donor location is ever
  shown to anyone else.
- **Matching by area (privacy):** a donor is matched, and their distance to a requester is
  measured, from `areaLocation`: their pin rounded to a ~1 km grid (`DonorProfile.js`, kept in
  step automatically). Rounding alone wasn't enough — a requester posting many requests from
  slightly different pins could narrow an exact location down to ~100 m. With the grid, they
  can never learn more than the donor's ~1 km area. Donors' own views use their exact pin.
- The 50-donor cap is applied after suspended/deleted accounts are removed; renewals that run at
  the same moment still email each new donor once (one atomic `$addToSet` that returns the old
  list); a reminder email that fails to send is retried the next hour; requests from suspended
  requesters are hidden from donors.
- Emails use Nodemailer (`services/email.js`). Without SMTP settings they are printed in the
  server console instead of sent. The in-app (Socket.io) notifications come in Phase 4.
- Rule 3's reminder email is sent by an hourly job (`jobs/reminderJob.js`), at most once per
  waiting period.

Implementation notes (Phase 4):
- `Response` (one per request + donor, unique index) holds `accepted` / `declined`; a donor can
  change their mind while the request is open. Accepting (or answering for the first time)
  requires a live match check (`matchDistanceKm`); withdrawing is always allowed.
- `services/requestView.js` is the only place contact details are released: email/phone appear
  only for donors whose answer is `accepted`, and only the ones they chose to share.
- Live updates: `realtime/socket.js` (Socket.io on the API's port). Connections must send a valid
  login token; each user joins the room `user:<id>`. Events: `request:new` (to matched donors),
  `request:response` (to the requester), `request:closed` and `donation:recorded` (to donors).
  The requester is also emailed when a donor accepts (without the contact details).
- Fulfilling (`POST /api/requests/:id/fulfill`) closes the request atomically, then records a
  Donation for each confirmed donor through `services/donations.js` (rule 1, retried if the
  profile is changed at the same moment) and sends them a thank-you email.

## Data models (Mongoose)

- **User**: name, email (unique), phone, passwordHash, role (donor | requester | admin),
  city, isVerified, isSuspended, createdAt
- **DonorProfile**: user ref, bloodGroup, dateOfBirth, weight, location (GeoJSON Point),
  shareEmail, sharePhone, isAvailable, lastDonationDate, nextEligibleDate
- **BloodRequest**: requester ref, patientName, bloodGroup, units, hospitalName,
  hospitalLocation (GeoJSON Point), urgency, neededBy, notes,
  status (open | fulfilled | expired | removed), expiresAt
- **Response**: request ref, donor ref, status (accepted | declined), respondedAt
- **Donation**: donor ref, request ref (optional), date, hospitalName, confirmedBy
- **Report**: reporter ref, target user or request ref, reason, status (open | resolved)
- **Settings**: donationGapDays, requestExpiryHours, matchRadiusKm
- **Announcement**: title, body, date, createdBy

## Security

- Hash passwords with bcrypt; JWT in an httpOnly cookie or Authorization header.
- Role-based middleware on every protected route (donor / requester / admin).
- Validate all input on the server (e.g. express-validator or zod).
- Rate-limit login and request-posting routes to reduce spam.

## Build phases

Work through these in order. At the end of each phase, make sure the app runs, explain
what was built, and wait for me before starting the next phase.

1. Project setup, MongoDB connection, User model, register/login for donor and requester,
   admin seed script, role-protected routes, basic dashboards per role.
2. Donor profile, availability toggle with the 6-month lock, blood request posting.
3. Matching engine (compatibility + eligibility + geo), map pins with Leaflet, email alerts.
4. Accept/decline flow, contact sharing after acceptance, live updates with Socket.io,
   mark fulfilled and record donations.
5. Admin dashboard, request review, reports, user management, settings, announcements,
   donation certificate.
6. Testing, README with setup steps, deployment to Vercel + Render.

## Coding style

- Clear folder structure (routes, controllers, models, middleware on the server;
  pages, components, context/hooks on the client).
- Small, well-named functions and short comments where logic isn't obvious.
- Responsive design that works on mobile; crimson-rose and white "Lifeline" theme (see Design system).
- Dates without a time (date of birth, donation date, "needed by", next eligible date) are
  calendar days in Pakistan time (`APP_TIME_ZONE`, default `Asia/Karachi`). They are stored as
  midnight UTC of that day and compared with `today()` from `server/src/utils/dates.js`.

## Design system — "Lifeline"

Every page in every phase is built from the shared components below. Pages should not
hand-style buttons, inputs, cards, badges or alerts with raw Tailwind classes. If a phase
needs something that doesn't exist yet (e.g. a Modal or Table), add it to
`client/src/components/ui/`, follow the same style, export it from `ui/index.js`, and
add it to the table below.

The idea: modern and warm, never clinical. A crimson-rose brand with soft gradients, a glossy
3D-style blood drop as the signature illustration, generous rounded shapes, and calm motion
that makes the app feel alive without getting in the way.

### Look and feel

| Token | Value | Tailwind |
| --- | --- | --- |
| Brand (primary) | crimson-rose `#E11D48` | `brand-600` (hover `brand-700`, tints `brand-50`…`brand-200`, darks `brand-800`…`brand-950`) |
| Brand gradient | `brand-600 → brand-700 → brand-900` | `bg-brand-gradient` (primary buttons, banners, call-to-action cards) |
| Neutrals | **warm** greys (they replace Tailwind's cool greys) | `gray-50` page, `bg-white` cards, `gray-200` borders, `gray-900` / `gray-500`–`600` text |
| Dark surface | plum-black `#1A0B14` | `bg-ink` (footer, dark sections) |
| Status colours | red = critical/error/suspended, green = good, amber = waiting/warning, blue = info/open, grey = inactive | `brand-*`, `green-*`, `amber-*`, `blue-*`, `gray-*` |
| Fonts | headings: **Bricolage Grotesque**; body: **Inter** (both self-hosted via `@fontsource-variable`) | `font-display` (h1–h3 use it automatically), `font-sans` (default) |
| Corners | inputs `rounded-xl`, cards `rounded-2xl`, banners `rounded-3xl`, buttons and pills `rounded-full` | |
| Shadows | soft and layered | `shadow-soft` (cards), `shadow-lift` (hover, toasts, menus), `shadow-glow` (red glow under primary actions) |
| Icons | lucide-react only, `aria-hidden="true"` when decorative. 16–20px in buttons, inputs and text; 10–12px in badges (18px in the large `BloodGroupBadge`); up to 26px in `IconTile` | |
| Utilities | `text-gradient` (large headings only), `bg-dots` (dot grid), `mask-fade-x` (fade edges of a scrolling strip) | |

- All tokens live in `client/src/index.css` under `@theme`. **Never use Tailwind's `red-*` or
  `rose-*`**: always `brand-*`.
- Spacing: sections `space-y-6` (home page `space-y-24`/`32`), card padding `p-6`, form grids `gap-4`.
- Mobile first: one column on phones, `sm:` 2 columns, `lg:` 3–4 columns. Check every page
  at 360px width (no sideways scrolling). Inputs use 16px text on mobile so iPhones don't zoom in.
- Accessibility: every input has a label, errors are linked with `aria-describedby`,
  keyboard focus is always visible (buttons get a dark `gray-900` outline — white for `light`
  buttons on the red gradient —, fields a 2px brand border plus glow, maps an inset ring), and
  `Toggle` uses `role="switch"`. Meaningful text is at least
  `gray-500` (never `gray-400`). White text only sits on `bg-brand-gradient` / `brand-600`+
  (≥ 4.5:1). Choices between options use real radio inputs, so arrow keys work.

### Motion

Built with the `motion` library (`motion/react`) plus a few CSS animations in `index.css`.

- **Page transitions:** every page glides in (fade + slide up), via `PageTransition` in `Layout`.
  Entrance only, on purpose: an exiting page would keep reacting to app state (e.g. redirects).
- **Scroll reveals:** wrap sections or list items in `<Reveal>` (stagger lists with `delay={i * 0.08}`).
- **Numbers:** `StatCard` counts numbers up from 0 (`CountUp`).
- **Hover:** buttons lift 2px and glow; `Card interactive` lifts 4px; option cards lift slightly.
- **Springs:** switches, selected option cards and the sliding nav pill overshoot slightly and settle.
- **Loops** (subtle, slow): `animate-float`, `animate-blob`, `animate-marquee`, `animate-pulse-ring`,
  `animate-spin-slow`. Use them for decoration only.
- **Easing:** `EASE_OUT_EXPO` for entrances, `SOFT_SPRING` for things moving into place
  (`components/motion/easing.js`).
- **Reduced motion:** for people who ask their device for less motion, a CSS rule stops CSS
  animations/transitions and `MotionConfig reducedMotion="user"` (in `main.jsx`) skips motion's
  movement animations. motion does NOT stop JavaScript loops of other values (e.g. an SVG
  `pathLength`) by itself — check `useReducedMotion()` for those, as `HeroVisual` does. Prefer
  `motion-safe:animate-*` for looping CSS animations, and pause loops that are off screen
  (`useInView`).

### Components

Import UI components from one place:

```jsx
import { Button, Card, Input, useToast } from '../components/ui';
import { Reveal, CountUp } from '../components/motion';
```

| Component | Use for | Key props |
| --- | --- | --- |
| `Button` | every clickable action or button-styled link | `variant` (`primary` \| `secondary` \| `danger` \| `ghost` \| `light` — `light` is for use on the brand gradient), `size` (`sm` \| `md` \| `lg`), `icon`, `iconRight` (nudges right on hover), `loading`, `disabled`, `fullWidth`, `to` (renders a router Link; a disabled/loading `to` button renders a disabled `<button>` instead), `href` (a link to another website, opened in a new tab), `type` |
| `Input` | text, email, tel, number, date and password fields (passwords get a show/hide button) | `label`, `name` (also used as `id`), `icon`, `hint`, `error`, `className` (on the wrapper), plus normal input props |
| `Select` | dropdowns | `label`, `name`, `options` (strings or `{ value, label }`), `placeholder`, `hint`, `error` (no `icon`) |
| `Textarea` | multi-line text (e.g. request notes) | `label`, `name`, `rows`, `hint`, `error` (no `icon`) |
| `FieldError` | red error text under a custom control (map, group of toggles) | `id` — point the control's or fieldset's `aria-describedby` at it |
| `Toggle` | on/off switches (availability, contact sharing) | `id` (required), `label`, `description`, `checked`, `onChange(newValue)`, `disabled` |
| `Checkbox` | ticking items in a list, as card rows (e.g. "Who donated?") | `id`, `label`, `description`, `checked`, `onChange(newValue)`, `disabled` |
| `Modal` | a dialog over the page (native `<dialog>`: focus trap + Esc for free) | `open`, `onClose`, `title`, `description`, `footer`, children |
| `RadioGroup` | choosing one of a few options as big cards (account type, urgency) | `name`, `legend`, `hideLegend`, `options` (`{ value, label, description, icon }`), `value`, `onChange(value)`, `error`, `columns` (`1` \| `2` \| `3`) |
| `Card` | grouping content into a white box | `title`, `subtitle`, `icon`, `action`, `as` (`section` by default; e.g. `li`, `article`, `div`), `padded` (default `true`), `interactive` (lifts on hover), `className` |
| `StatCard` | one number or fact on a dashboard (numbers count up) | `label`, `value`, `icon`, `hint` |
| `PageHeader` | the title (`<h1>`) at the top of a page | `eyebrow` (small red label above), `title`, `subtitle`, `actions`, `icon`, `centered` |
| `HeroBanner` | the gradient welcome banner (holds the `<h1>`) at the top of each dashboard | `eyebrow`, `title`, `subtitle`, `actions` (use `Button variant="light"`), `visual` |
| `GlossyDrop` | the signature 3D-style blood drop illustration (SVG, decorative) | `label` (e.g. a blood group), `className` (set the width) |
| `Badge` | small coloured labels | `color` (`red` \| `green` \| `amber` \| `blue` \| `gray`), `icon` |
| `BloodGroupBadge` | showing a blood group anywhere (glossy pill) | `group`, `size` (`sm` \| `md` \| `lg`) |
| `StatusBadge` | request, response, donor and report statuses (incl. `pending` = "Waiting for reply", `donated`) | `status` (add new statuses to `STATUS_STYLES` in `Badge.jsx`) |
| `Alert` | messages that stay on the page | `variant` (`info` \| `success` \| `warning` \| `error`), `title`, `onClose` |
| `useToast()` | short pop-up messages that slide in, with a countdown bar | `toast.success(msg)`, `toast.error(msg)`, `toast.info(msg)` |
| `EmptyState` | an empty list | `icon`, `title`, `text`, `action`, `titleAs` (`h3` by default; `h1` when it is the whole page) |
| `PageSkeleton` / `Skeleton` | loading placeholders with a moving shine | `Skeleton`: `className` (size/shape) |
| `Spinner` | small loading indicator (e.g. while checking the login) | `label` |
| `IconTile` | an icon in a soft rounded square | `icon`, `tone` (`brand` \| `gray` \| `solid`), `size` (`sm` \| `md` \| `lg`) |
| `Reveal` (motion) | fade + slide in when scrolled into view | `as` (`div`, `li`, `section`…), `delay`, `y`, `className` |
| `CountUp` (motion) | a number counting up from 0 | `value`, `duration` |

`<ToastProvider>` already wraps the whole app in `main.jsx`, so `useToast()` works in any component.

Layout components live in `client/src/components/layout/`:

- `Layout` — floating navbar + page (with `PageTransition`) + footer for every route, plus the
  soft rose glow and dot grid behind the top of each page.
- `Navbar` — a floating glass bar that firms up on scroll; role-based links with a sliding active
  pill; animated mobile menu. **When a phase adds a page, add its link to `NAV_LINKS` in `Navbar.jsx`.**
- `AuthShell` — split screen for Login and Register (brand panel on the left on large screens).
- `Footer` (dark, with a giant faint wordmark) and `Logo` (`light` prop for dark backgrounds).

Feature components (built from the UI components above) live in a folder per area, e.g.
`components/donor/` (`AvailabilityCard`, `DonationHistoryCard`, `ProfileForm`,
`ContactSharingFields`, `MatchingRequests`) and `components/requests/` (`RequestCard`, with
`showDetailsLink` and `headingAs`). `components/LocationPicker.jsx` is the map pin picker for
any location (`id`, `value`, `onChange`, `error`, `instructions`, `pin`: `home` | `hospital`).
The home page sections live in `pages/home/` (`Hero`, `HeroVisual`, `BloodTicker`, `HowItWorks`,
`CompatibilityChecker`, `FeatureBento`, `CallToAction`).

**Maps** (`components/maps/`): every map uses `MapView` (OpenStreetMap tiles, slightly muted;
props `center`, `zoom`, `bounds` to fit points, `flyTo` to glide to a point, `flyKey` to glide
there again; scroll-wheel zoom is off). Pins rotate around their tip (`transform-origin` in
`index.css`, `iconAnchor: [0, size]`), so they point at the exact spot. Map CSS in `index.css`
is deliberately outside `@layer`, so it can override Leaflet's own stylesheet. Markers come from `pins.js`: `bloodPin(label, { selected, critical })` (red teardrop with
a blood group; critical requests pulse), `hospitalPin()` (dark "H" pin), `homePin()` ("you are
here" dot). Their CSS (`.hm-pin`, `.hm-home`) is in `index.css`. `geo.js` has `toLatLng(point)`
(GeoJSON `[lng, lat]` → Leaflet `[lat, lng]`), `radiusBounds(center, km)` and
`SEARCH_AREA_STYLE` (the dashed search circle). **Privacy rule for maps:** never put a donor's
location on a map shown to anyone but that donor.

Client helpers: `utils/format.js` (dates, names, plurals, `spokenBloodGroup`, `displayBloodGroup`,
`formatKm`, `formatApproxKm`; `formatDate` for date-only values, `formatDateTime` for timestamps,
`inputDate()` for `<input type="date">` limits), `utils/donor.js` (`donorStatus`, `ageFromDob`,
`pointToLatLng`), `utils/bloodCompatibility.js` (`CAN_RECEIVE_FROM`, `canDonateTo`),
`utils/constants.js`. Hooks: `useFetch(url)` → `{ data, setData, loading, error, reload }`,
`useRenewRequest(onRenewed)` → `{ renew(request, hours), renewingId }`.

**Live updates:** `context/SocketContext.jsx` opens one Socket.io connection while a user is
logged in. In a page: `useSocketEvent(EVENTS.RESPONSE, (payload) => …)` (event names in
`utils/constants.js`), usually followed by `reload()` from `useFetch` to refresh quietly.
`useLiveUpdates().connected` drives the green "live" dot on the navbar avatar. Requester
components: `components/requests/DonorList` (donors with status + contacts once accepted) and
`FulfillDialog` ("Who donated?").

### Page patterns

- **Page structure:** dashboards start with a `HeroBanner`; other pages with a `PageHeader`
  (with an `eyebrow`). Then content in `Card`s and `StatCard`s.
- **Loading / error / empty:** `<PageSkeleton />` while a page loads, `<Alert variant="error">` if
  the request failed, `<EmptyState>` when a list is empty.
- **Lists:** wrap items in `<Reveal as="li" delay={Math.min(i, 5) * 0.06}>` so they fade up in turn.
- **Forms:** use `Input`, `Select`, `Textarea`, `Toggle` and `RadioGroup`. Pass each field its error
  from `getFieldErrors(err)` (in `client/src/api/client.js`); for custom controls use `FieldError`.
  Show the overall error in an `Alert` just above the submit button, and use
  `<Button type="submit" loading={submitting}>`. Login and Register are the reference forms.
- **After an action succeeds:** call `toast.success(...)`.
- **Blood groups** are always shown with `BloodGroupBadge` (or a labelled `GlossyDrop` plus
  screen-reader text), and **statuses** with `StatusBadge`.
- **New pages** go inside `<Route element={<Layout />}>` in `App.jsx`, loaded with `lazy(...)`,
  and wrapped in `<ProtectedRoute roles={[...]}>` when they need a login.
