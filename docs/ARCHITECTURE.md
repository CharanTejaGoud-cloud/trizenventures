# Architecture

This document describes how the Trizen Ventures onboarding portal is structured, how a request moves through the system, and which security boundaries are enforced by the backend.

## System Overview

The project is a two-package MERN application:

- `client/` — React single-page application built with Vite
- `server/` — Express REST API
- MongoDB Atlas — persistent application data
- Cloudinary — profile photos and private verification documents
- Vercel — intended frontend host
- Render — intended backend host

```mermaid
flowchart LR
  U[Provider or admin browser] -->|HTTPS JSON /api| C[React SPA<br/>Vercel]
  C -->|Axios with JWT| A[Express API<br/>Render]
  A -->|Mongoose ODM| M[(MongoDB Atlas)]
  A -->|Upload / delete| CL[Cloudinary]
  A -->|15-minute signed URL| U
  U -->|Signed asset read| CL
```

The API is stateless. JWTs carry `{ id, role }`, and the backend reloads the user on every protected request. Uploaded files are streamed through the API to Cloudinary; MongoDB stores metadata only.

## Repository Structure

```text
trizenVentures/
├── client/
│   ├── src/
│   │   ├── components/      Reusable UI primitives
│   │   ├── context/         Authentication state
│   │   ├── hooks/           Shared hooks
│   │   ├── layouts/         Public and dashboard shells
│   │   ├── pages/           Route-level screens
│   │   ├── services/        Axios API clients
│   │   ├── utils/           Constants, validation, formatting
│   │   ├── App.jsx          Route table and guards
│   │   └── main.jsx         React entry point
│   ├── vercel.json          SPA fallback and static headers
│   └── vite.config.js       Dev server and /api proxy
├── server/
│   ├── src/
│   │   ├── config/          Database and DNS setup
│   │   ├── controllers/     HTTP request/response layer
│   │   ├── middleware/      Auth, validation, uploads, errors
│   │   ├── models/          Mongoose schemas
│   │   ├── routes/          Express route registration
│   │   ├── scripts/         Admin seed
│   │   ├── services/        Business logic and Cloudinary access
│   │   ├── utils/           Constants, errors, responses
│   │   ├── validators/      Zod schemas
│   │   ├── app.js           Express app
│   │   └── server.js        Process entry point
│   └── tests/               Disposable end-to-end API check
├── docs/                    API, architecture, deployment, screenshots
├── render.yaml              Render blueprint
└── README.md                Setup and project guide
```

## Frontend Architecture

### Routing

React Router owns the route table. Public routes are login and registration. Protected routes are grouped by role:

- Provider routes: `/dashboard`, `/profile`, `/documents`, `/status`
- Admin routes: `/admin`, `/admin/applications`, `/admin/applications/:id`

`ProtectedRoute` checks whether the user is authenticated and whether the route requires a role. A provider who opens an admin URL is redirected to the provider home. The API independently enforces the same rule, so hiding a button is never the only control.

### State and API access

- `AuthContext` restores a token from `localStorage`, calls `/auth/me`, and exposes the current user.
- `services/api.js` creates one Axios client, attaches the bearer token, and normalizes API errors into a small object with `message`, `status`, and optional field errors.
- Page-local state handles loading, errors, filters, pagination, and form submission.
- React Hook Form and Zod provide fast client-side feedback; the backend Zod schemas remain authoritative.

### UI composition

`DashboardLayout` provides the sidebar, mobile navigation, account menu, and page heading. Shared components such as buttons, alerts, spinners, badges, inputs, and textareas keep status and error presentation consistent.

## Backend Architecture

Requests follow this path:

```text
Route → auth / role / validation / upload middleware → controller → service → Mongoose model
```

- **Routes** declare method, path, and middleware.
- **Middleware** verifies JWTs, enforces roles, parses and validates input, and handles Multer memory uploads.
- **Controllers** translate service results into the standard `{ success, message, data }` response.
- **Services** own business rules: edit locks, completion, submission, queue queries, review transitions, and Cloudinary signing.
- **Models** enforce persistence-level constraints and store file metadata.

The central error handler converts validation, duplicate-key, invalid-id, upload, JWT, and unknown errors into consistent JSON responses. Unknown routes return `404`.

## Authentication Flow

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as Express API
  participant D as MongoDB

  B->>A: POST /api/auth/register or /api/auth/login
  A->>D: Find/create user; compare bcrypt hash
  D-->>A: User record
  A-->>B: JWT + safe user object
  B->>B: Store JWT in localStorage
  B->>A: GET /api/auth/me with Bearer token
  A->>A: Verify JWT and reload user
  A-->>B: Current user and profile summary
```

Rules enforced by the backend:

- Public registration always creates `provider`; an injected `role` is ignored.
- Admin accounts are created only by `npm run seed:admin`.
- `User.role` is immutable at the schema level.
- Password hashes are never selected by normal queries and are removed from JSON.
- The same login error is returned for an unknown email and a wrong password.
- Protected routes reload the user, so deleting an account invalidates existing access immediately.

## Provider Onboarding Flow

```mermaid
sequenceDiagram
  participant P as Provider
  participant A as Express API
  participant C as Cloudinary
  participant D as MongoDB

  P->>A: Save profile fields
  A->>D: Upsert ProviderProfile
  P->>A: Upload profile photo
  A->>C: Public image upload
  C-->>A: public_id + secure URL
  A->>D: Store file metadata
  P->>A: Upload identity document
  A->>C: Private document upload
  C-->>A: private public_id
  A->>D: Store metadata, no public URL
  P->>A: Submit application
  A->>D: Check completion, photo, identity; set pending
  A-->>P: Locked pending status
```

Profiles can be edited only in `draft` or `rejected`. Editing a rejected profile returns it to `draft` while keeping the admin's remarks visible. `pending` and `approved` profiles are locked for profile, photo, document, delete, and submission operations.

## Document Privacy

Verification documents are uploaded to Cloudinary with `type: "private"`. The database stores the private `publicId`, resource type, format, original name, MIME type, byte size, and upload time. It does not persist a public asset URL.

When an authorized provider or admin reads a profile, the service generates a short-lived signed URL. The current implementation uses a 15-minute expiry. PDFs use Cloudinary's private download URL helper, while images use a signed delivery URL. The browser reads the asset directly from Cloudinary after the API authorizes the request.

Profile photos are intentionally public Cloudinary images because they are shown in admin lists and provider profiles.

## Admin Review Flow

```mermaid
stateDiagram-v2
  [*] --> draft
  draft --> pending: provider submits
  pending --> approved: admin approves
  pending --> rejected: admin rejects with remarks
  rejected --> draft: provider edits
  draft --> pending: provider resubmits
  approved --> [*]
```

The admin queue:

- Excludes drafts.
- Puts pending applications first, then approved, then rejected.
- Sorts by submission time, update time, and id for stable pagination.
- Supports case-insensitive name/email search with regex escaping.
- Accepts validated `status`, `search`, `page`, and `limit` parameters.
- Clamps an out-of-range page to the final page.
- Returns `{ applications, total, page, limit, totalPages }`.

Dashboard statistics are derived at read time from a MongoDB aggregation. `submitted` is `pending + approved + rejected`; `reviewed` is `approved + rejected`; `approvalRate` is rounded `approved / reviewed`, or `null` when nothing has been reviewed.

## Security Boundaries

| Boundary | Control |
|---|---|
| Browser → API | JWT bearer token; role middleware on protected routes |
| Public → admin | No public admin registration; CLI seed only |
| Provider → other provider | Provider routes resolve the caller's own profile; no provider id in the URL |
| Admin → review | Separate admin route group with `authorize("admin")` |
| Upload → database | MIME and size validation; file bytes stay in Cloudinary |
| Verification document → reader | Private Cloudinary asset; signed URL generated only after authorization |
| Search input → regex | User-controlled regex characters are escaped |
| Client validation → server | Backend Zod validation and service checks are authoritative |

## Deployment Topology

- **Vercel** serves the static Vite build from `client/dist` and rewrites unknown paths to `index.html` so React Router can handle deep links.
- **Render** runs `npm start` in `server/` and exposes `/api/health` for health checks.
- **MongoDB Atlas** must allow Render egress. Using `0.0.0.0/0` is acceptable for a small demo if documented, but a tighter allowlist is preferable where available.
- **Cloudinary** credentials must allow upload/create and delete. Private document access depends on the same account signing URLs.
- `FRONTEND_URL` on Render must include the exact Vercel origin. Multiple origins can be comma-separated.

## Design Decisions and Tradeoffs

| Decision | Reason | Tradeoff |
|---|---|---|
| Separate `client/` and `server/` packages | Clear deployment and dependency boundaries | Two installs and two build pipelines |
| JWT in `localStorage` | Simple assignment implementation | XSS can steal the token; production should use `httpOnly` cookies |
| Metadata-only file records | Keeps MongoDB small and uploads managed | Requires Cloudinary availability for document reads |
| Private Cloudinary documents | Prevents permanent public URLs | Every read must sign a new URL |
| One `ProviderProfile` per `User` | Simple ownership and completion logic | A provider cannot hold multiple business profiles |
| Derived completion percentage | No stale stored percentage | Recalculated on every serialized read |
| Server-side pagination | Stable, predictable queue at scale | Extra count and aggregate queries |
| Regex name/email search | Simple and adequate for the assignment | Not a full-text index; broad datasets need Atlas Search |
| No refresh tokens | Smaller authentication surface | Users must log in again after token expiry |

## Operational Notes

- The backend logs MongoDB connection failures through the process entry point rather than starting in a half-configured state.
- `DNS_SERVERS` is an optional local workaround for environments that cannot resolve Atlas SRV records.
- The admin seed is idempotent for creation, but it does not overwrite an existing admin password when `ADMIN_PASSWORD` changes.
- The frontend bundle currently ships as one main chunk (about 544 kB, 164 kB gzip). Code splitting is a future improvement, not a functional blocker.
- Rate limiting, request logging, and `httpOnly` cookie sessions are intentionally left as production hardening items.
