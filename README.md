# Trizen Ventures – Service Provider Onboarding Portal

A MERN stack application where service providers register, complete their profile, upload verification documents, and submit their application for admin review. Admins can review, approve, or reject applications.

> Status: **Phases 1–4 complete.** Authentication, role authorization, provider profiles, Cloudinary photo uploads, private verification documents, application submission, and the admin review workflow are working against MongoDB Atlas.

## Tech Stack

- **Frontend:** React (Vite), Tailwind CSS, React Router, Axios, React Hook Form, Zod, Lucide React
- **Backend:** Node.js, Express, MongoDB, Mongoose, JWT, bcryptjs, Multer, Cloudinary, Zod
- **Tools:** Git, Postman, MongoDB Atlas, Vercel (frontend), Render (backend)

## Features

### Provider

- Register and log in with a provider account
- Edit service categories, skills, experience, location, and phone
- Upload or replace a profile photo
- Upload identity documents and certificates
- See profile completion and submission readiness
- Submit an application for review
- Track draft, pending, approved, and rejected states
- Read rejection feedback and resubmit after making changes
- View short-lived signed links to their own verification documents

### Admin

- Secure seeded admin login; public admin registration is impossible
- Dashboard statistics for draft, pending, approved, and rejected profiles
- Derived review-funnel metrics: submitted, reviewed, drafts, and approval rate
- Pending-first application queue with server-side search, status filtering, and pagination
- Review the provider's profile, photo, and documents
- Approve an application, or reject it with required remarks
- Backend-enforced authorization on every admin route

## Project Structure

```
trizenVentures/
├── client/                  # React frontend
│   └── src/
│       ├── components/      # reusable UI, form controls, document UI, route guard
│       ├── context/         # AuthContext
│       ├── hooks/           # useAuth
│       ├── layouts/         # AuthLayout, DashboardLayout
│       ├── pages/           # auth, provider, documents, admin review pages
│       ├── services/        # Axios instance + API modules
│       └── utils/           # constants, navigation, formatting, Zod schemas
├── server/                  # Express backend
│   └── src/
│       ├── config/          # MongoDB, DNS
│       ├── controllers/     # HTTP handlers
│       ├── middleware/      # auth, validation, upload, errors
│       ├── models/          # User, ProviderProfile, file metadata
│       ├── routes/          # auth, provider, and admin routes
│       ├── scripts/         # secure admin seed
│       ├── services/        # auth, provider, admin, and Cloudinary logic
│       ├── utils/           # errors, responses, constants
│       └── validators/      # Zod schemas
└── docs/                    # API documentation
```

## Prerequisites

- Node.js 20+ and npm
- MongoDB Atlas cluster (or local MongoDB)
- Cloudinary account
- A Cloudinary API key with **upload/create and delete** permission. A read-only key cannot upload or remove assets.

## Local Setup

### 1. Backend

```bash
cd server
npm install
copy .env.example .env
# edit .env with MongoDB, JWT, admin, and Cloudinary credentials
npm run seed:admin
npm run dev
```

API: `http://localhost:5050`  
Health: `GET /api/health`

### 2. Frontend

```bash
cd client
npm install
npm run dev
```

App: `http://localhost:5173`  
Vite proxies `/api` to the backend, so no API URL is needed in development.

## Admin Account

Admins are **never** created through the public API. The first admin is created by:

```bash
cd server
npm run seed:admin
```

The script reads `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `server/.env`. Running it again is safe; it reports that the admin already exists. If you deliberately rotate the password later, update that admin account separately or remove it in a development database before seeding again.

After seeding, log in through the normal login page. The backend role decides whether you land on `/dashboard` or `/admin`.

## Environment Variables

| Variable | Purpose |
|---|---|
| `PORT` | Backend port (default 5050) |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Secret used to sign/verify JWTs |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key; must have upload/create and delete permission |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `FRONTEND_URL` | Allowed CORS origin |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Seed credentials for the first admin |
| `DNS_SERVERS` | Optional local DNS override if Node cannot resolve Atlas SRV records |

`client/.env` only needs `VITE_API_URL` for production. Vite exposes only `VITE_*` variables to the browser, so never put secrets there.

### Atlas DNS troubleshooting

On some Windows/Node setups, Node reports `127.0.0.1` as its DNS server even though Windows DNS works. This causes:

```
querySrv ECONNREFUSED _mongodb._tcp.<cluster>.mongodb.net
```

If that happens locally, set:

```env
DNS_SERVERS=8.8.8.8,1.1.1.1
```

Leave it empty on Render unless the host has the same issue. The application calls `configureDns()` at startup only when this variable is set.

### Cloudinary upload troubleshooting

Cloudinary's API can be reachable while uploads are still forbidden. If the API returns:

```
403 Request forbidden due to missing permissions (actions=["create"])
```

the Cloudinary API key is valid for reads but does not have permission to upload. Signed uploads use the API key and secret, so permission must be granted to that key.

To fix it:

1. Open the Cloudinary Console for the same cloud name used in `server/.env`.
2. Go to **Settings → API Keys**.
3. Generate a new key with **Full access** or at least **Upload/create** permission.
4. Put the new key and secret in `server/.env`.
5. Restart the backend and upload again.

Never paste the secret into chat, screenshots, or Git. `.env` files are git-ignored; `.env.example` only contains placeholders.

## Authentication and Authorization

- Passwords are hashed with bcrypt (12 rounds).
- JWTs contain `{ id, role }` and expire in 7 days.
- The frontend stores the token and Axios attaches `Authorization: Bearer <token>`.
- `protect` verifies the token and reloads the current user from MongoDB.
- `authorize(...roles)` enforces roles on the server.
- Registration always creates a `provider`; a `role` field in the request is stripped by Zod.
- `User.role` is immutable by application design.
- Admins cannot register publicly; the seed script is the only admin creation path.

See [docs/API.md](docs/API.md) for endpoint details and examples.

## Provider Profile and Documents

Providers can:

- Add a phone number
- Choose 1–5 service categories
- Add 1–20 skills
- Record 0–60 years of experience
- Add city, area, state, and a 6-digit pincode
- Upload a JPG, PNG, or WebP profile photo up to 5 MB
- Upload up to 10 verification documents
- Categorize each verification document as `identity` or `certificate`
- Upload JPG, PNG, WebP, or PDF verification documents up to 5 MB each

Profile photos are public image assets. Verification documents are uploaded to Cloudinary as **private** assets:

- MongoDB stores only the Cloudinary `publicId`, resource type, format, original name, MIME type, size, and upload time.
- No persistent Cloudinary document URL is stored.
- Authorized provider/admin reads generate a fresh signed URL that expires after 15 minutes.
- PDF documents use Cloudinary's signed private-download endpoint; images use a private signed delivery URL.
- A database write failure rolls back the newly uploaded Cloudinary asset.
- Replacing a profile photo deletes the old asset; deleting a document removes its Cloudinary asset.

### Completion calculation

The profile has eight completion checks:

1. Phone number
2. Service categories
3. Skills
4. Experience
5. City
6. Area
7. Profile photo
8. At least one identity document

The completion percentage is completed checks divided by eight. A profile only reaches **100%** after an identity document is uploaded. Certificates are optional for completion and submission.

### Submission rules

A provider can submit only when all of these are true:

- The profile is in `draft` or `rejected`
- Completion is 100%
- A profile photo exists
- At least one `identity` document exists

The provider must fix these blockers; the UI displays the same readiness checklist, but the backend is authoritative.

## Application Status Lifecycle

```
draft ──submit──> pending ──approve──> approved
  ^                  |
  |                  └──reject──> rejected
  |                                  |
  └──────────edit────────────────────┘
```

- Profiles are editable only in `draft` or `rejected`.
- Editing a rejected profile returns it to `draft`; the rejection remarks remain until the next submission.
- Resubmitting clears the old rejection remarks and review fields.
- `pending` and `approved` profiles are locked by the backend for profile, photo, document, and submission changes.
- Only `pending` applications can be reviewed.
- Rejection requires admin remarks of 1–1000 characters.
- Approval remarks are optional and are not stored.

## API Summary

All endpoints are under `/api`. Protected routes require a bearer token.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/health` | Public | Health check |
| `POST` | `/auth/register` | Public | Register a provider |
| `POST` | `/auth/login` | Public | Log in as provider or admin |
| `GET` | `/auth/me` | Authenticated | Current user and profile summary |
| `GET` | `/providers/me` | Provider | Full provider profile |
| `PUT` | `/providers/profile` | Provider | Update profile details |
| `POST` | `/providers/photo` | Provider | Upload/replace profile photo |
| `POST` | `/providers/documents` | Provider | Upload a verification document |
| `DELETE` | `/providers/documents/:documentId` | Provider | Delete a verification document |
| `POST` | `/providers/submit` | Provider | Submit for review |
| `GET` | `/providers/status` | Provider | Status, readiness, and review dates |
| `GET` | `/admin/stats` | Admin | Status counts |
| `GET` | `/admin/applications` | Admin | Submitted application list |
| `GET` | `/admin/applications/:id` | Admin | Application detail |
| `PATCH` | `/admin/applications/:id/review` | Admin | Approve or reject |

The application queue excludes drafts, orders pending applications first, and supports `status`, `search`, `page`, and `limit` query parameters. It returns page metadata (`total`, `page`, `limit`, `totalPages`) instead of loading every application at once.

## Verification

### Phase 3 API and UI

- **33/33** profile and authorization integration checks passed against MongoDB Atlas.
- **20/20** live Cloudinary profile-photo checks passed, including replacement and old-asset deletion.
- Browser checks covered profile rendering, validation, photo upload, role redirects, and a 390 px mobile layout.

### Phase 4 backend

- **20/20** provider/authorization checks passed, covering:
  - document upload metadata and private Cloudinary storage
  - signed document URL generation
  - document deletion
  - completion and identity requirements
  - submission blockers and submission
  - pending/approved edit locks
  - anonymous, provider, and admin authorization
- **14/14** admin-flow checks passed after the seed credentials were synchronized, covering:
  - dashboard statistics
  - pending-first application listing and status filtering
  - application detail with signed documents
  - PDF identity document viewing
  - rejection with remarks
  - provider rejection display and resubmission
  - approval
  - review lock enforcement

### Phase 4 browser flow

A headless Chrome check exercised the real React app against the live API. **16/16 checks passed:**

1. Provider login and dashboard
2. Ready-to-submit documents page
3. Certificate upload through the file input
4. Certificate deletion through the UI
5. Application submission and pending lock
6. Admin login and live dashboard statistics
7. Pending queue rendering
8. Admin application detail with document link
9. Admin rejection with remarks
10. Provider rejection feedback
11. Provider edit/resubmission after rejection
12. Admin approval
13. Provider approved state
14. Mobile documents page at 390 px
15. No horizontal overflow
16. No browser console errors

### Phase 5 admin queue

- **30/30** admin queue API checks passed against MongoDB Atlas, covering:
  - draft exclusion and pending-first ordering across pages
  - stable pagination boundaries and out-of-range page clamping
  - status filtering
  - case-insensitive name and email search
  - combined search and status filtering
  - regex-character escaping
  - query validation for status, page, limit, and search length
  - anonymous and provider access rejection
- **8/8** admin stats checks passed, covering status totals, derived submitted/reviewed counts, draft exclusion, approval-rate calculation, and anonymous access rejection.
- **14/14** admin queue browser checks passed in headless Chrome, covering:
  - shareable URL state for search, status, and page
  - ten-result page size and next/previous navigation
  - filter/search combinations and the empty state
  - clear-search behavior
  - a 390 px mobile layout with no horizontal overflow
  - no browser console errors
- **3/3** dashboard browser checks passed for the loaded funnel metrics, 390 px mobile layout, and console cleanliness.

The production build passes with `npm run build`. The disposable test users and profiles created for this verification were removed afterward.

> Note: `npm run lint` could not run in this Windows environment because Application Control blocks the `oxlint` native binary. This is an environment issue, not an application build failure.

## Manual Test Flow

1. Register a provider at `http://localhost:5173/register`.
2. Open **My profile** and fill phone, categories, skills, experience, and location.
3. Save and upload a profile photo.
4. Open **Documents**, upload an identity document, and optionally a certificate.
5. Confirm completion is 100% and the submit button is enabled.
6. Submit the application and confirm the page locks in `pending`.
7. Log out, log in with the seeded admin, and open **Applications**.
8. Search by provider name or email, switch status tabs, and move between pages. Confirm the URL keeps the selected search, filter, and page.
9. Open the provider, review the profile and signed documents, and reject with remarks.
10. Log back in as the provider, read the feedback, change a document or profile detail, and resubmit.
11. Approve the resubmitted application as admin.
12. Confirm the provider sees the approved state and can no longer edit.
13. Try opening `/admin` as a provider: the UI redirects and the API independently returns `403`.

## Roadmap

1. ✅ Phase 1 – Project setup
2. ✅ Phase 2 – Database models, JWT auth, roles, auth UI
3. ✅ Phase 3 – Provider profile, service details, location, photo upload
4. ✅ Phase 4 – Verification documents, submission, admin review, approval/rejection
5. ✅ Phase 5 – Admin queue search, status filters, and pagination
6. Postman collection, polished screenshots, deployment, demo script, final documentation

## Security and Production Notes

- Never commit `.env` files; `.env.example` is the template.
- The admin seed is a CLI script, not an API endpoint.
- `passwordHash` uses `select: false` and is removed from JSON.
- The same login error is used for unknown email and wrong password.
- JWTs are stored in `localStorage` for this assignment. A production hardening step is an `httpOnly` cookie to reduce XSS token theft risk.
- Uploads are limited by MIME type and size, stored in memory, and streamed to Cloudinary.
- Only Cloudinary metadata is stored in MongoDB, not file bytes.
- Verification documents are private assets; the API signs short-lived URLs only on authorized reads.
- A provider can read only their own profile and documents through provider routes; admin routes are separately role-guarded.
- Backend validation is authoritative; client validation is only for fast feedback.
- Admin queue searches escape regex characters, match only provider name/email, and return at most 50 applications per page.
