# Trizen Ventures – Service Provider Onboarding Portal

A MERN stack application where service providers register, complete their profile, upload verification documents, and submit their application for admin review. Admins can review, approve, or reject applications.

> Status: **Phases 1–3 complete.** Project setup, authentication, role authorization, provider profile editing, application status, and Cloudinary photo uploads are working against MongoDB Atlas.

## Tech Stack

- **Frontend:** React (Vite), Tailwind CSS, React Router, Axios, React Hook Form, Zod, Lucide React
- **Backend:** Node.js, Express, MongoDB, Mongoose, JWT, bcryptjs, Multer, Cloudinary, Zod
- **Tools:** Git, Postman, MongoDB Atlas, Vercel (frontend), Render (backend)

## Project Structure

```
trizenVentures/
├── client/                  # React frontend
│   └── src/
│       ├── components/      # reusable UI, form controls, photo uploader, route guard
│       ├── context/         # AuthContext
│       ├── hooks/           # useAuth
│       ├── layouts/         # AuthLayout, DashboardLayout
│       ├── pages/           # auth, dashboards, profile, application status
│       ├── services/        # Axios instance + API modules
│       └── utils/           # constants, navigation, Zod schemas, error mapping
├── server/                  # Express backend
│   └── src/
│       ├── config/          # MongoDB, DNS
│       ├── controllers/     # HTTP handlers
│       ├── middleware/      # auth, validation, upload, errors
│       ├── models/          # User, ProviderProfile, file metadata
│       ├── routes/          # auth and provider routes
│       ├── scripts/         # secure admin seed
│       ├── services/        # auth, provider, and Cloudinary logic
│       ├── utils/           # errors, responses, constants
│       └── validators/      # Zod schemas
└── docs/                    # API documentation
```

## Prerequisites

- Node.js 20+ and npm
- MongoDB Atlas cluster (or local MongoDB)
- Cloudinary account with an API key that has **upload/create** permission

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

The script reads `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `server/.env`. Running it again is safe; it reports that the admin already exists.

After seeding, log in through the normal login page. The backend role decides whether you land on `/dashboard` or `/admin`.

## Environment Variables

| Variable | Purpose |
|---|---|
| `PORT` | Backend port (default 5050) |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Secret used to sign/verify JWTs |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key; must have upload/create permission |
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
5. Restart the backend and upload a profile photo again.

Never paste the secret into chat, screenshots, or Git. `.env` files are git-ignored; `.env.example` only contains placeholders.

## Authentication

- Passwords are hashed with bcrypt (12 rounds).
- JWTs contain `{ id, role }` and expire in 7 days.
- The frontend stores the token and Axios attaches `Authorization: Bearer <token>`.
- `protect` verifies the token and loads the current user.
- `authorize(...roles)` enforces roles on the server.
- Registration always creates a `provider`; a `role` field in the request is stripped by Zod.
- Admins cannot register publicly; the seed script is the only admin creation path.

See [docs/API.md](docs/API.md) for endpoint details and examples.

## Provider Profile (Phase 3)

Providers can:

- Add a phone number
- Choose 1–5 service categories
- Add up to 20 skills
- Record 0–60 years of experience
- Add city, area, state, and a 6-digit pincode
- Upload a JPG, PNG, or WebP profile photo up to 5 MB

Endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/providers/me` | Fetch the full provider profile |
| `PUT` | `/api/providers/profile` | Update profile details |
| `POST` | `/api/providers/photo` | Upload a profile photo (`multipart/form-data`, field `photo`) |
| `GET` | `/api/providers/status` | Fetch status, completion, dates, and edit permission |

### Edit rules

```
draft ──submit──> pending ──approve──> approved
  ^                  |
  |                  └──reject──> rejected
  |                                  |
  └──────────edit────────────────────┘
```

- Profiles are editable only in `draft` or `rejected`.
- Editing a rejected profile returns it to `draft`; admin remarks stay visible until the next submission.
- `pending` and `approved` profiles are locked by the backend.

### Upload pipeline

```
multipart/form-data
→ Multer memoryStorage (no files written to server disk)
→ MIME type and 5 MB limit
→ Cloudinary upload_stream
→ save only file metadata in MongoDB
→ delete the old Cloudinary photo
→ delete the new asset if the database save fails
```

Profile photos are public images. Verification documents in Phase 4 will use a private access model.

### Completion calculation

The profile has eight completion checks: phone, categories, skills, experience, city, area, photo, and verification documents. Until document upload is added, a fully completed Phase 3 profile tops out at **88%** (7 of 8 checks). The final 12% comes from verification documents.

## Application Status Lifecycle

Only `draft`/`rejected` profiles may be edited; only `pending` applications may be reviewed. Submission and admin review endpoints are added in Phase 4.

## Verification

### Phase 3 API verification

- **33/33** profile and authorization integration checks passed against MongoDB Atlas:
  - registration and empty profile
  - profile updates and persistence
  - duplicate category and skill rejection
  - unknown category, invalid phone, and invalid pincode rejection
  - completion percentage math
  - file type and 5 MB limit rejection
  - status endpoint and `canEdit`
  - pending profile lock (409)
  - rejected → draft edit behavior with remarks preserved
  - anonymous, provider, and admin role enforcement
- **20/20** live Cloudinary photo checks passed:
  - successful upload and metadata persistence
  - completion rising from 75% to 88%
  - replacement upload
  - old Cloudinary asset deletion
  - pending-state upload lock (409)
- **Browser upload flow verified:** file preview → upload → Cloudinary URL → database metadata → 88% completion, with no browser errors.

### Phase 3 UI verification

A headless Chrome check rendered the real app against the live API:

- Dashboard shows welcome text, status, 75% completion, and both quick actions
- Profile page renders existing phone, categories, skills, location, and photo controls
- Browser-side Zod validation blocks an invalid phone number
- Status page renders draft state, completion, review dates, and onboarding journey
- A provider visiting `/admin` is redirected to `/dashboard`
- Mobile layout at 390 px has no horizontal overflow, the navigation drawer opens, and profile values render correctly
- No browser console errors or page exceptions

The production build passes with `npm run build`.

### Manual test

1. Register at `http://localhost:5173/register`.
2. Open **My profile** and fill phone, categories, skills, experience, and location.
3. Save and confirm completion rises to 75%.
4. Upload a profile photo and confirm completion rises to 88%.
5. Open **Application status** and confirm the draft state and timeline.
6. Log out, log in with the seeded admin, and confirm `/admin`.
7. Try opening `/admin` as a provider: the UI redirects and the API independently enforces the role.

## Roadmap

1. ✅ Phase 1 – Project setup
2. ✅ Phase 2 – Database models, JWT auth, roles, auth UI
3. ✅ Phase 3 – Provider profile, service details, location, photo upload
4. Document uploads, submission, admin review, approval/rejection
5. Search, filters, pagination, dashboard statistics
6. Testing, deployment, Postman collection, demo video

## Security Notes

- Never commit `.env` files; `.env.example` is the template.
- The admin seed is a CLI script, not an API endpoint.
- `passwordHash` uses `select: false` and is removed from JSON.
- The same login error is used for unknown email and wrong password.
- JWTs are stored in `localStorage` for this assignment. A production hardening step is an `httpOnly` cookie to reduce XSS token theft risk.
- Uploads are limited by MIME type and size, stored in memory, and streamed to Cloudinary.
- Only Cloudinary metadata is stored in MongoDB, not file bytes.
- The previous profile photo is deleted after a successful replacement.
- Backend validation is authoritative; client validation is only for fast feedback.
