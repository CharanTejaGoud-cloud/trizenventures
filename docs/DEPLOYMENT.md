# Deployment Guide

This guide prepares the application for Vercel (frontend), Render (backend), MongoDB Atlas (database), and Cloudinary (uploads). No deployment is performed by this repository. Replace every placeholder with your own values and keep secrets in the hosting dashboards, never in Git.

## Deployment Topology

```text
Vercel                     Render                       Managed services
React/Vite SPA  ───────▶   Express API  ─────────────▶  MongoDB Atlas
client/dist                 server/                       Cloudinary
                               │
                               └── /api/health
```

The frontend calls the backend through `VITE_API_URL`. The backend accepts browser requests only from the origin(s) listed in `FRONTEND_URL`.

## Prerequisites

- A GitHub repository containing this project
- A MongoDB Atlas cluster and database user
- A Cloudinary account with upload/create and delete permissions
- A Vercel account
- A Render account

## Required Environment Variables

### Backend — Render

| Variable | Required | Example / notes |
|---|---|---|
| `NODE_ENV` | Yes | `production` |
| `MONGODB_URI` | Yes | Atlas connection string including the database name |
| `JWT_SECRET` | Yes | Long random value; generate with the command below |
| `CLOUDINARY_CLOUD_NAME` | Yes | Cloudinary dashboard |
| `CLOUDINARY_API_KEY` | Yes | Cloudinary dashboard |
| `CLOUDINARY_API_SECRET` | Yes | Cloudinary dashboard; never commit |
| `FRONTEND_URL` | Yes | Exact frontend origin(s), comma-separated |
| `ADMIN_EMAIL` | Yes for seeding | Admin login email |
| `ADMIN_PASSWORD` | Yes for seeding | Strong password, at least 8 characters |
| `DNS_SERVERS` | No | Leave empty unless the host cannot resolve Atlas SRV records |
| `PORT` | No | Render provides it automatically; do not hardcode `5050` |

Generate a JWT secret locally:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### Frontend — Vercel

| Variable | Required | Example / notes |
|---|---|---|
| `VITE_API_URL` | Yes | `https://your-render-service.onrender.com/api` |

Do not add a trailing slash. The Axios client calls paths such as `/auth/login` relative to this base URL.

## MongoDB Atlas

1. Create a free or paid cluster.
2. Create a database user with read/write access to the `trizen_ventures` database.
3. Add network access:
   - For a quick demo on free Render infrastructure, `0.0.0.0/0` is the simplest option.
   - Prefer a narrower allowlist if your Render plan provides stable egress addresses.
4. Copy the connection string and place the database name before the query string:
   ```text
   mongodb+srv://USER:PASSWORD@cluster.mongodb.net/trizen_ventures?retryWrites=true&w=majority
   ```
5. URL-encode special characters in the database password.

Do not use the Atlas administrative login for the application.

## Cloudinary

1. Confirm the cloud name, API key, and API secret.
2. The API key needs upload/create and delete permissions.
3. Profile photos are uploaded as public images.
4. Verification documents are uploaded with `type: "private"`.
5. The backend signs document URLs for 15 minutes on authorized reads.
6. Do not enable a public delivery path for verification documents.

## Backend on Render

### Option A — Blueprint using `render.yaml`

The repository includes `render.yaml` with:

- `rootDir: server`
- `buildCommand: npm ci`
- `startCommand: npm start`
- health check at `/api/health`
- Node `22.12.0`
- secret placeholders for Atlas, JWT, Cloudinary, frontend origin, and admin credentials

Steps:

1. Push the repository to GitHub.
2. In Render, choose **New → Blueprint**.
3. Connect the repository. Render detects `render.yaml`.
4. Enter every `sync: false` environment variable when prompted.
5. Deploy.
6. Wait for the service to become healthy.
7. Open the Render shell and run:
   ```bash
   npm run seed:admin
   ```
   This creates the admin only if `ADMIN_EMAIL` and `ADMIN_PASSWORD` are set in the service environment.
8. Copy the public Render URL. It looks like:
   ```text
   https://trizen-ventures-api.onrender.com
   ```
9. The API base URL is the same URL with `/api` appended:
   ```text
   https://trizen-ventures-api.onrender.com/api
   ```

### Option B — Manual Web Service

1. Create a **Web Service** in Render.
2. Connect the repository.
3. Set **Root Directory** to `server`.
4. Set **Runtime** to Node.
5. Set **Build Command** to:
   ```bash
   npm ci
   ```
6. Set **Start Command** to:
   ```bash
   npm start
   ```
7. Set **Health Check Path** to:
   ```text
   /api/health
   ```
8. Add the backend environment variables in the Render dashboard.
9. Deploy.
10. Seed the admin from the Render shell:
    ```bash
    npm run seed:admin
    ```

### Render Notes

- Render supplies `PORT`; the server already reads `process.env.PORT`.
- Free services can sleep and cold-start. The first request after inactivity may be slow.
- Do not set `FRONTEND_URL` to a wildcard. It supports exact origins separated by commas.
- If you use Vercel preview deployments, add each preview origin to `FRONTEND_URL` or test against the stable production origin only.
- The admin seed does not update an existing admin's password. If you need to rotate it, update the database record deliberately or create a new admin email, then remove the old account through a controlled process.

## Frontend on Vercel

1. In Vercel, choose **Add New → Project**.
2. Import the GitHub repository.
3. Set **Root Directory** to `client`.
4. Vercel should detect Vite. Confirm:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Install Command:** `npm ci`
5. Add the environment variable:
   ```text
   VITE_API_URL=https://your-render-service.onrender.com/api
   ```
6. Deploy.
7. Copy the production Vercel URL, for example:
   ```text
   https://trizen-ventures.vercel.app
   ```
8. Return to Render and set or update:
   ```text
   FRONTEND_URL=https://trizen-ventures.vercel.app
   ```
   Add local development and preview origins as a comma-separated list if needed:
   ```text
   FRONTEND_URL=http://localhost:5173,https://trizen-ventures.vercel.app
   ```
9. Redeploy the Render service after changing `FRONTEND_URL`.

`client/vercel.json` provides the SPA fallback so routes such as `/admin/applications` work after a hard refresh. It also adds immutable caching for hashed assets and basic static security headers.

## Deployment Order

Use this order to avoid a frontend that points at a missing API or a backend that rejects the frontend origin:

1. Create Atlas access and Cloudinary credentials.
2. Deploy the backend to Render.
3. Confirm `GET /api/health` returns `200`.
4. Seed the admin account.
5. Deploy the frontend to Vercel with `VITE_API_URL`.
6. Add the Vercel origin to `FRONTEND_URL` on Render.
7. Redeploy the backend.
8. Verify CORS and the full workflow from the deployed frontend.

## Post-Deployment Verification

Run these checks against the real deployed URLs:

```bash
curl -i https://your-render-service.onrender.com/api/health
```

Expected: `200` and JSON containing `"success": true`.

Then verify in the browser:

1. Open the Vercel URL.
2. Register a disposable provider.
3. Log in and open the profile page.
4. Upload a profile photo.
5. Upload an identity document.
6. Confirm the document link is a signed Cloudinary URL.
7. Submit the application; confirm the provider is locked in `pending`.
8. Log in as the seeded admin.
9. Search the provider, open the detail page, and confirm the signed document link works.
10. Reject with remarks.
11. Log in as the provider and confirm the remarks and unlocked state.
12. Edit and resubmit.
13. Approve as admin.
14. Confirm the provider sees the approved state.
15. Hard-refresh `/admin/applications` and confirm the SPA fallback works.
16. Open DevTools and confirm no CORS errors or unexpected console errors.

If the browser reports a CORS error, compare the exact `Origin` header with the exact entries in `FRONTEND_URL`. Scheme, host, port, and trailing slashes matter.

## Production Commands

### Backend

```bash
cd server
npm ci
npm start
```

There is no separate backend build step. The server validates required environment variables at startup and connects to MongoDB before listening.

### Frontend

```bash
cd client
npm ci
npm run build
npm run preview
```

`npm run preview` is only a local production-build smoke test. Vercel serves `dist/` in production.

## Rollback

### Vercel

Use the deployment history to promote a previous successful deployment. Redeploy the frontend if `VITE_API_URL` changes.

### Render

Use the deployment history to redeploy a previous commit. Rotate `JWT_SECRET`, Atlas credentials, or Cloudinary keys if a secret was exposed.

### Database

There is no automatic migration or backup process in this assignment. Before risky changes, create an Atlas snapshot or export the `users` and `providerprofiles` collections. Delete only disposable test records.

## Known Production Hardening Items

These are intentionally not required for the assignment but should be addressed for a real public launch:

- Move JWTs to `httpOnly`, `Secure`, `SameSite` cookies with refresh/rotation.
- Add rate limiting to login, registration, upload, and review endpoints.
- Add request logging and alerting.
- Add a Content Security Policy and tune static security headers.
- Add automated CI for the integration test and frontend build.
- Add a full-text search index if the provider dataset grows.
- Add database backups and a documented restore drill.
- Add account lockout or email verification for provider accounts.
- Add audit history for admin decisions instead of only the latest review fields.
