# Trizen Ventures — Service Provider Onboarding Portal

A production-style MERN application where service providers build a verified profile, upload private documents, and submit an application for admin review. Admins get a searchable, filterable review queue with signed document access and approve/reject decisions.

> **Project status:** Phases 1–6 complete. The application, API, tests, Postman collection, documentation, and real screenshots are ready for submission. Deployment configuration is prepared but **no Vercel or Render deployment has been performed**.

<p align="center">
  <img src="docs/screenshots/03-provider-dashboard.png" width="48%" alt="Provider dashboard" />
  <img src="docs/screenshots/07-admin-dashboard.png" width="48%" alt="Admin dashboard" />
</p>

## 1. Project Overview

Trizen Ventures needs a reliable way to onboard service providers and verify their identity before they are listed. This project implements that flow end to end:

- Providers register, complete a professional profile, upload a public photo, upload private verification documents, and submit for review.
- Admins see submitted applications, search and filter the queue, inspect signed document links, and approve or reject with feedback.
- Rejected providers can read remarks, make changes, and resubmit.
- Approved applications are locked.
- Drafts never appear in the admin queue.

The system uses two roles only: `provider` and `admin`.

## 2. Problem Statement and Goals

Manual onboarding creates fragmented records, unclear review state, and insecure document sharing. The portal addresses that with:

- A single source of truth for provider profile data and review status.
- Explicit draft → pending → approved/rejected transitions.
- Private document storage with short-lived signed links.
- Server-side search, filtering, and pagination for admins.
- Derived completion and review-funnel metrics.
- Backend-enforced authorization on every protected action.

## 3. Key Features

### Provider

- Register and log in with a provider account.
- Edit profile phone, service categories, skills, experience, and location.
- Upload or replace a profile photo.
- Upload a private identity document and optional certificates.
- See live completion percentage and a submission readiness checklist.
- Submit a complete application for review.
- Track draft, pending, approved, and rejected states.
- Read rejection remarks and resubmit after editing.
- View short-lived signed links to their own verification documents.

### Admin

- Log in with a securely seeded admin account.
- See total providers, pending, approved, rejected, submitted, reviewed, drafts, and approval rate.
- Browse a pending-first application queue.
- Search by provider name or email, filter by status, and paginate.
- Keep search, filter, and page state in the URL.
- Review the profile, photo, and private documents.
- Approve, or reject with required remarks.
- Open documents through signed Cloudinary URLs.

### Security and reliability

- Public registration can never create an admin.
- JWT verification on every protected route.
- Role middleware on provider and admin route groups.
- Zod validation on auth, profile, document, submission, queue, and review input.
- MIME-type and 5 MB upload limits.
- bcrypt password hashing and no password material in responses.
- Regex escaping in admin search.
- Private Cloudinary documents with 15-minute signed access.
- Consistent JSON error responses.
- Disposable end-to-end API test with automatic cleanup.

## 4. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, Tailwind CSS 4, React Router 7 |
| Forms and validation | React Hook Form, Zod, `@hookform/resolvers` |
| HTTP client | Axios with interceptors |
| Icons | Lucide React |
| Backend | Node.js, Express 5 |
| Database | MongoDB Atlas, Mongoose 9 |
| Authentication | JWT, bcryptjs |
| Uploads | Multer memory storage, Cloudinary |
| Backend validation | Zod |
| Runtime and tooling | npm, Git, Postman, Vercel, Render |
| Browser verification | Headless Chrome over the DevTools Protocol |

Local verification used Node `25.6.1` and npm `11.9.0`. Both packages declare Node `>=20.19.0`; the Render blueprint pins Node `22.12.0`.

## 5. Architecture Overview

```mermaid
flowchart LR
  B[React SPA<br/>Vercel] -->|JSON /api + JWT| A[Express API<br/>Render]
  A -->|Mongoose| M[(MongoDB Atlas)]
  A -->|Upload / sign| C[Cloudinary]
  A -->|15-minute signed URL| B
  B -->|Private asset read| C
```

The repository separates the frontend and backend into independent packages:

- `client/` contains route-level pages, reusable components, auth context, Axios services, and validation.
- `server/` contains Express routes, middleware, controllers, services, Mongoose models, Zod validators, and the admin seed.
- MongoDB stores profiles and Cloudinary metadata only; it never stores file bytes.
- Private verification documents are not persisted with a public URL. The API signs access on authorized reads.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for request flows, trust boundaries, design decisions, and tradeoffs.

## 6. Project Structure

```text
trizenVentures/
├── client/
│   ├── src/
│   │   ├── components/      Buttons, alerts, inputs, badges, uploaders
│   │   ├── context/         AuthContext
│   │   ├── hooks/           Shared hooks
│   │   ├── layouts/         Auth and dashboard layouts
│   │   ├── pages/           Login, register, provider, admin screens
│   │   ├── services/        Axios API modules
│   │   ├── utils/           Constants, validation, formatting, navigation
│   │   ├── App.jsx          Routes and role guards
│   │   └── main.jsx         React entry point
│   ├── vercel.json          SPA fallback and static headers
│   └── vite.config.js       Dev server and /api proxy
├── server/
│   ├── src/
│   │   ├── config/          Atlas connection and optional DNS override
│   │   ├── controllers/     HTTP handlers
│   │   ├── middleware/      Auth, validation, uploads, errors
│   │   ├── models/          User, profile, file metadata schemas
│   │   ├── routes/          Auth, provider, admin route groups
│   │   ├── scripts/         Admin seed
│   │   ├── services/        Business rules and Cloudinary signing
│   │   ├── utils/           Constants, ApiError, async wrapper, responses
│   │   ├── validators/      Zod schemas
│   │   ├── app.js           Express app
│   │   └── server.js        Startup and fail-fast environment checks
│   └── tests/               Disposable end-to-end API check
├── docs/
│   ├── postman/             Collection, environment, fixtures, guide
│   ├── screenshots/         Real running-app captures
│   ├── API.md               Endpoint reference
│   ├── ARCHITECTURE.md      System design
│   ├── DATABASE.md          Data model and invariants
│   ├── DEPLOYMENT.md        Vercel, Render, Atlas, Cloudinary guide
│   ├── DEMO_VIDEO_SCRIPT.md 3–5 minute walkthrough script
│   └── FINAL_SUBMISSION_CHECKLIST.md
├── render.yaml              Render backend blueprint
└── README.md
```

## 7. Database Design

There are two main collections:

- `users` — account identity, bcrypt password hash, immutable role.
- `providerprofiles` — one onboarding profile per user, profile fields, Cloudinary metadata, application status, review timestamps, and rejection remarks.

Key relationships:

```text
User 1 ─── 0..1 ProviderProfile
ProviderProfile 1 ─── 0..10 VerificationDocuments
ProviderProfile 1 ─── 0..1 ProfilePhoto metadata
User (admin) 1 ─── many reviewed ProviderProfiles
```

`ProviderProfile.user` is unique, so one account cannot create multiple onboarding profiles. The profile `_id` is the application id used by admin routes.

Completion is derived from eight checks: phone, categories, skills, experience, city, area, photo, and identity document. Submission additionally requires a photo and at least one identity document. The backend is authoritative.

See [docs/DATABASE.md](docs/DATABASE.md) for field definitions, indexes, state transitions, completion rules, queue semantics, and data lifecycle.

## 8. Authentication and Authorization

- Passwords are hashed with bcryptjs.
- Login returns a JWT containing `{ id, role }`; the token expires after 7 days.
- Protected requests send `Authorization: Bearer <token>`.
- The backend reloads the user on every protected request, so deleted accounts lose access immediately.
- Public registration always creates `provider`; an attempted `role: "admin"` is ignored.
- Admin accounts are created only by `npm run seed:admin`.
- `User.role` is immutable at the schema level.
- Provider routes resolve the current user's own profile; there is no provider id in the URL.
- Admin routes use a separate middleware group with `authorize("admin")`.
- The frontend guards redirect unauthorized users, but the API independently returns `401` or `403`.

The assignment stores the JWT in `localStorage` for simplicity. Production hardening should move to `httpOnly`, `Secure`, `SameSite` cookies with refresh and rotation.

## 9. Provider Onboarding Workflow

1. Register a provider account.
2. Save phone, service categories, skills, experience, city, area, state, and pincode.
3. Upload a JPG, PNG, or WebP profile photo up to 5 MB.
4. Upload an identity document and optional certificates (images or PDF, up to 5 MB each).
5. Reach 100% completion.
6. Submit for review.
7. Track `pending`, `approved`, or `rejected`.
8. If rejected, read the remarks, edit, and resubmit.

Status rules:

```text
draft ──submit──> pending ──approve──> approved
  ^                  |
  |                  └──reject──> rejected
  |                                  |
  └──────────edit────────────────────┘
```

- `draft` and `rejected` profiles are editable.
- Editing a rejected profile returns it to `draft` while retaining remarks.
- `pending` and `approved` profiles are locked for profile, photo, document, delete, and submission changes.
- Resubmission clears old rejection remarks and review fields.

## 10. Admin Review Workflow

- The queue excludes drafts and orders pending first, then approved, then rejected.
- Search matches provider name or email case-insensitively, with regex characters escaped.
- Filters support `pending`, `approved`, and `rejected`.
- Pagination is server-side with a default of 10 and a maximum of 50 per page.
- Search, status, and page are synchronized to the URL.
- Detail pages show the profile, photo, signed document links, and review form.
- Rejection requires remarks of 1–1000 characters.
- Approval remarks are optional and not stored.
- Only pending applications can be reviewed.
- Dashboard metrics are derived from current database state.

## 11. API Documentation

Base URL in development: `http://localhost:5050/api`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/health` | Public | API health |
| `POST` | `/auth/register` | Public | Register a provider |
| `POST` | `/auth/login` | Public | Provider or admin login |
| `GET` | `/auth/me` | Authenticated | Current user and profile summary |
| `GET` | `/providers/me` | Provider | Full provider profile |
| `PUT` | `/providers/profile` | Provider | Update profile |
| `POST` | `/providers/photo` | Provider | Upload/replace photo |
| `POST` | `/providers/documents` | Provider | Upload verification document |
| `DELETE` | `/providers/documents/:documentId` | Provider | Delete verification document |
| `POST` | `/providers/submit` | Provider | Submit for review |
| `GET` | `/providers/status` | Provider | Readiness and status |
| `GET` | `/admin/stats` | Admin | Status and funnel counts |
| `GET` | `/admin/applications` | Admin | Search/filter/paginate queue |
| `GET` | `/admin/applications/:id` | Admin | Application detail |
| `PATCH` | `/admin/applications/:id/review` | Admin | Approve or reject |

Full request/response examples are in [docs/API.md](docs/API.md). A 33-request Postman collection with automatic token capture, file fixtures, and negative tests is in [docs/postman/](docs/postman/README.md).

## 12. Environment Variables

### Backend — `server/.env`

Copy `server/.env.example` and set:

| Variable | Required | Purpose |
|---|---|---|
| `PORT` | No | Defaults to `5050`; Windows reserves `5000` |
| `MONGODB_URI` | Yes | Atlas connection string |
| `JWT_SECRET` | Yes | Long random signing secret |
| `DNS_SERVERS` | No | Optional Atlas SRV workaround, e.g. `8.8.8.8,1.1.1.1` |
| `CLOUDINARY_CLOUD_NAME` | Yes | Cloudinary cloud |
| `CLOUDINARY_API_KEY` | Yes | Upload/delete key |
| `CLOUDINARY_API_SECRET` | Yes | Cloudinary secret |
| `FRONTEND_URL` | Yes | Exact CORS origin(s), comma-separated |
| `ADMIN_EMAIL` | Seed time | Admin login email |
| `ADMIN_PASSWORD` | Seed time | Admin password, at least 8 characters |

### Frontend — `client/.env`

`VITE_API_URL` is optional in development because Vite proxies `/api` to `http://localhost:5050`. Leave it blank to use the proxy.

For production:

```text
VITE_API_URL=https://your-render-service.onrender.com/api
```

Never commit `.env` files. `.env.example` files contain placeholders only.

## 13. Local Setup

### Prerequisites

- Node.js 20.19 or newer
- npm
- MongoDB Atlas cluster
- Cloudinary account
- Git
- Optional: Postman for the collection

### 1. Backend

```bash
cd server
npm install
```

Windows:

```powershell
Copy-Item .env.example .env
```

macOS/Linux:

```bash
cp .env.example .env
```

Edit `server/.env` with Atlas, JWT, Cloudinary, and admin values.

Seed the admin:

```bash
npm run seed:admin
```

The seed is idempotent for creation. It does not overwrite an existing admin password.

### 2. Frontend

```bash
cd client
npm install
```

No client `.env` is required for local development because the Vite proxy forwards `/api`. If you prefer a direct URL, copy `client/.env.example` to `client/.env` and set `VITE_API_URL=http://localhost:5050/api`.

### 3. Atlas DNS troubleshooting

If Node reports `querySrv ECONNREFUSED` or cannot resolve Atlas SRV records on Windows, set:

```text
DNS_SERVERS=8.8.8.8,1.1.1.1
```

Restart the server. Leave `DNS_SERVERS` empty in production unless the host requires it.

### 4. Cloudinary troubleshooting

- Verify the cloud name, API key, and API secret.
- The key must have upload/create and delete permissions.
- Photos accept JPG, PNG, and WebP.
- Documents also accept PDF.
- The maximum file size is 5 MB.

## 14. Running Locally

Open two terminals:

```bash
cd server
npm run dev
```

```bash
cd client
npm run dev
```

Then open:

- Frontend: `http://localhost:5173`
- API health: `http://localhost:5050/api/health`

The dev server proxies `/api` to the backend, so the frontend does not need to hardcode the API port.

### Useful commands

| Location | Command | Purpose |
|---|---|---|
| `server/` | `npm run dev` | Start API with Node watch mode |
| `server/` | `npm start` | Start API without watch mode |
| `server/` | `npm run seed:admin` | Create/check the admin |
| `server/` | `npm run test:integration` | Run the real API integration suite |
| `client/` | `npm run dev` | Start Vite |
| `client/` | `npm run build` | Production build |
| `client/` | `npm run preview` | Preview the production build |
| `client/` | `npm run lint` | Oxlint (blocked on this Windows host; see below) |

## 15. Testing and Verification

Verification was executed against the real running application, MongoDB Atlas, and Cloudinary.

### Backend integration suite

```bash
cd server
npm run test:integration
```

Current result: **37/37 passed**.

The suite starts Express on an ephemeral port and covers:

- Health and CORS allow/reject behavior
- Admin and provider login, token behavior, and password-material leakage
- Registration role injection, duplicate registration, and wrong-password handling
- Anonymous, provider, and admin authorization boundaries
- Draft completion, invalid input, submission blockers, and valid profile updates
- Real profile-photo and private document uploads to Cloudinary
- Signed document URL reads and document deletion
- Pending/approved edit locks
- Submission, rejection with remarks, draft reset, resubmission, and approval
- Queue search, status filters, pagination, out-of-range page clamping, and regex escaping
- Dashboard statistics against the current database state
- Unknown routes, invalid JSON, and invalid ObjectIds

The suite creates disposable users/profiles and real Cloudinary assets, then removes 15 test users and their assets in a `finally` block. Do not run it against a production database.

### Browser verification

A headless Chrome session exercised the real React app and API. **18/18 checks passed**, including:

- Login and registration pages
- Provider login and dashboard
- Completed profile form
- Document upload interface and two uploaded documents
- Submission through the UI
- Pending status page
- Admin login and dashboard
- Dashboard loading state while the stats request was paused
- Numeric metric values after the delayed response
- Dashboard error state and **Try again** recovery
- Admin search table with a real demo provider
- Admin empty state
- Application detail with a signed document link
- Admin approval through the UI
- Provider approved state
- No unexpected browser console errors

### Frontend production build

```bash
cd client
npm run build
```

Result: **passed**. Vite transforms 2,410 modules. The main bundle is about 544 kB (164 kB gzip), with a non-blocking chunk-size warning. Code splitting is a documented future improvement.

### Lint limitation

`npm run lint` cannot run on this Windows host because Windows Application Control blocks the unsigned native `oxlint` binary. The failure is an environment policy block (`An Application Control policy has blocked this file`), not a code or build failure. The policy was **not** disabled or bypassed.

### Postman

The collection and environment JSON were generated and structurally validated. The collection was not executed through Postman or Newman in this environment; no success is claimed for a tool run that did not happen.

## 16. Screenshots

All screenshots were captured from the running application using disposable demo data. The two supplemental captures document the dashboard error state and the approved-provider state.

| # | Screen | File |
|---|---|---|
| 1 | Login | [01-login.png](docs/screenshots/01-login.png) |
| 2 | Provider registration | [02-register.png](docs/screenshots/02-register.png) |
| 3 | Provider dashboard | [03-provider-dashboard.png](docs/screenshots/03-provider-dashboard.png) |
| 4 | Profile completion form | [04-profile-completion.png](docs/screenshots/04-profile-completion.png) |
| 5 | Document upload | [05-document-upload.png](docs/screenshots/05-document-upload.png) |
| 6 | Pending application status | [06-application-status.png](docs/screenshots/06-application-status.png) |
| 7 | Admin dashboard | [07-admin-dashboard.png](docs/screenshots/07-admin-dashboard.png) |
| 8 | Admin applications table | [08-admin-applications.png](docs/screenshots/08-admin-applications.png) |
| 9 | Admin application review | [09-admin-application-review.png](docs/screenshots/09-admin-application-review.png) |
| 10 | Supplemental: dashboard error state | [10-dashboard-error-state.png](docs/screenshots/10-dashboard-error-state.png) |
| 11 | Supplemental: approved provider status | [11-provider-approved-status.png](docs/screenshots/11-provider-approved-status.png) |

## 17. Deployment

Deployment configuration is prepared for:

- **Frontend:** Vercel, with `client/vercel.json` providing SPA fallback and static headers.
- **Backend:** Render, with `render.yaml` providing the service definition and health check.
- **Database:** MongoDB Atlas.
- **Uploads:** Cloudinary.

Short version:

1. Deploy `server/` to Render.
2. Confirm `GET /api/health` returns `200`.
3. Run `npm run seed:admin` in the Render shell.
4. Deploy `client/` to Vercel with `VITE_API_URL` set to the Render API URL plus `/api`.
5. Add the Vercel origin to Render's `FRONTEND_URL`, then redeploy the backend.
6. Verify registration, uploads, admin review, deep-link refresh, and CORS.

Full instructions, environment values, Atlas/Cloudinary setup, post-deploy checks, rollback, and production commands are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

**No deployment was performed as part of this repository work.** Deploying requires your own accounts and secrets.

## 18. Security, Limitations, and Future Improvements

### Implemented

- bcrypt password hashing
- JWT verification and role authorization
- No public admin registration
- Immutable roles
- Backend Zod validation
- MIME and size upload limits
- Private Cloudinary verification documents
- Short-lived signed document URLs
- Regex-escaped admin search
- Password material excluded from responses
- CORS allowlist with exact origins
- Consistent error responses
- Secrets kept in local `.env` files and ignored by Git

### Known limitations

- JWT is stored in `localStorage` for the assignment. XSS could steal it; production should use `httpOnly` cookies.
- There is no rate limiting, request logging, or email verification.
- The admin seed does not rotate an existing admin password.
- Admin search is regex-based, not full-text search.
- The frontend ships as one main bundle with a chunk-size warning.
- The lint command is blocked by a Windows Application Control policy on this host.
- No automated CI workflow or deployment has been run.
- The mobile UI was verified in earlier phases; the final screenshot set is desktop-focused.

### Recommended next steps

1. Move tokens to `httpOnly`, `Secure`, `SameSite` cookies with refresh rotation.
2. Add rate limiting and login lockout.
3. Add request logging, alerting, and a CSP.
4. Add CI for the API integration suite and production build.
5. Add code splitting for the admin routes.
6. Add Atlas Search or a text index for larger provider datasets.
7. Add audit history for admin decisions.
8. Add automated accessibility checks and a mobile screenshot pass.
9. Add database backups and a restore drill.

## More Documentation

- [API reference](docs/API.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Database design](docs/DATABASE.md)
- [Deployment guide](docs/DEPLOYMENT.md)
- [Postman collection](docs/postman/README.md)
- [3–5 minute demo script](docs/DEMO_VIDEO_SCRIPT.md)
- [Final submission checklist](docs/FINAL_SUBMISSION_CHECKLIST.md)

## Demo Accounts and Test Data

Admin accounts are created only by the seed script. Provider accounts are created through the registration page. Demo and test records are disposable and are removed after verification; the repository does not contain real credentials or production data.

For a manual walkthrough, use the flow in [docs/DEMO_VIDEO_SCRIPT.md](docs/DEMO_VIDEO_SCRIPT.md) or the manual test flow below:

1. Register a provider.
2. Complete the profile and upload a photo.
3. Upload an identity document and optional certificate.
4. Submit and confirm the pending lock.
5. Log in as admin and review the application.
6. Reject with remarks, edit as the provider, and resubmit.
7. Approve and confirm the provider's approved state.
8. Try an admin URL as a provider and confirm both the redirect and the API `403`.
