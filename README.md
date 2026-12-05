# Trizen Ventures – Service Provider Onboarding Portal

A MERN stack application where service providers register, complete their profile, upload verification documents, and submit their application for admin review. Admins can review, approve, or reject applications.

> Status: **Phase 1 and Phase 2 complete** — project setup, database models, JWT authentication, role authorization, and the frontend auth flow are working against MongoDB Atlas.

## Tech Stack

- **Frontend:** React (Vite), Tailwind CSS, React Router, Axios, React Hook Form, Zod, Lucide React
- **Backend:** Node.js, Express, MongoDB, Mongoose, JWT, bcryptjs, Multer, Cloudinary, Zod
- **Tools:** Git, Postman, MongoDB Atlas, Vercel (frontend), Render (backend)

## Project Structure

```
trizenVentures/
├── client/                  # React frontend
│   └── src/
│       ├── components/      # reusable UI + ProtectedRoute
│       ├── context/         # AuthContext
│       ├── hooks/           # useAuth
│       ├── layouts/         # AuthLayout, DashboardLayout
│       ├── pages/           # login, register, dashboards
│       ├── services/        # Axios instance + API modules
│       └── utils/           # constants, Zod form schemas
├── server/                  # Express backend
│   └── src/
│       ├── config/          # MongoDB, DNS
│       ├── controllers/     # HTTP handlers
│       ├── middleware/      # auth, validation, errors
│       ├── models/          # User, ProviderProfile
│       ├── routes/          # auth routes
│       ├── scripts/         # secure admin seed
│       ├── services/        # auth business logic
│       ├── utils/           # errors, responses, constants
│       └── validators/      # Zod schemas
└── docs/                    # API documentation
```

## Prerequisites

- Node.js 20+ and npm
- MongoDB Atlas cluster (or local MongoDB)
- Cloudinary account (needed from Phase 3)

## Local Setup

### 1. Backend

```bash
cd server
npm install
copy .env.example .env
# edit .env with your MongoDB URI, JWT secret, and admin credentials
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
| `CLOUDINARY_*` | Cloudinary credentials (Phase 3) |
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

## Authentication

- Passwords are hashed with bcrypt (12 rounds).
- JWTs contain `{ id, role }` and expire in 7 days.
- The frontend stores the token and Axios attaches `Authorization: Bearer <token>`.
- `protect` verifies the token and loads the current user.
- `authorize(...roles)` enforces roles on the server.
- Registration always creates a `provider`; a `role` field in the request is stripped by Zod.

See [docs/API.md](docs/API.md) for endpoint details and examples.

## Application Status Lifecycle

```
draft --submit--> pending --approve--> approved
  ^                   |
  |                   --reject--> rejected
  |                         |
  -------edit--------------- (rejected → draft, remarks kept)
```

Only `draft`/`rejected` profiles may be edited; only `pending` applications may be reviewed. The submit and admin endpoints are added in Phases 3 and 4.

## Verification

Phase 2 was verified against MongoDB Atlas:

- 18/18 logic checks (validation, bcrypt, JWT, model defaults, completion math)
- 10/10 HTTP checks (health, 404, 401, 400, malformed JSON)
- 21/21 integration checks (register, forced provider role, login, `/me`, duplicate email, wrong password, admin login, role middleware)
- Frontend production build passes
- Vite proxy reaches the live API

To test manually:

1. Register at `http://localhost:5173/register`.
2. Confirm you land on `/dashboard` as a provider.
3. Log out, log in with the seeded admin, and confirm `/admin`.
4. Try opening `/admin` while logged in as a provider — the frontend redirects, and the API independently enforces roles.

## Roadmap

1. ✅ Phase 1 – Project setup
2. ✅ Phase 2 – Database models, JWT auth, roles, auth UI
3. Provider profile editing, categories, location, photo uploads
4. Document uploads, submission, admin review, approval/rejection
5. Search, filters, pagination, dashboard statistics
6. Testing, deployment, Postman collection, demo video

## Security Notes

- Never commit `.env` files; `.env.example` is the template.
- The admin seed is a CLI script, not an API endpoint.
- `passwordHash` uses `select: false` and is removed from JSON.
- The same login error is used for unknown email and wrong password.
- JWTs are stored in `localStorage` for this assignment. A production hardening step is an `httpOnly` cookie to reduce XSS token theft risk.
