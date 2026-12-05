# Trizen Ventures – Service Provider Onboarding Portal

A MERN stack application where service providers register, complete their profile, upload verification documents, and submit their application for admin review. Admins can review, approve, or reject applications.

> Status: Phase 1 complete (project scaffolding and local environment).

## Tech Stack

- **Frontend:** React (Vite), Tailwind CSS, React Router, Axios, React Hook Form, Zod, Lucide React
- **Backend:** Node.js, Express, MongoDB, Mongoose, JWT, bcryptjs, Multer, Cloudinary, Zod
- **Tools:** Git, Postman, MongoDB Atlas, Vercel (frontend), Render (backend)

## Project Structure

```
trizenVentures/
├── client/        # React frontend
└── server/        # Express backend
```

## Prerequisites

- Node.js 20+ and npm
- MongoDB (local) or a MongoDB Atlas connection string
- Cloudinary account (needed in the upload phase)

## Local Setup

### 1. Backend

```bash
cd server
npm install
copy .env.example .env
npm run dev
```

The API starts at `http://localhost:5050`. Health check: `GET /api/health`.

### 2. Frontend

```bash
cd client
npm install
npm run dev
```

The app starts at `http://localhost:5173`. Vite proxies `/api` requests to the backend, so the frontend can call `/api/...` without hardcoding the server URL.

## Environment Variables

- `server/.env` – backend secrets (MongoDB URI, JWT secret, Cloudinary keys, admin seed credentials)
- `client/.env` – optional `VITE_API_URL` (not required in development because of the Vite proxy)

Never commit `.env` files. Use `.env.example` as the template.

## Phase 1 Verification

- `GET http://localhost:5050/api/health` returns `{"success":true,"message":"Trizen Ventures API is running"}`
- `GET http://localhost:5173` serves the React app
- `GET http://localhost:5173/api/health` is proxied to the backend
- `npm run build` in `client/` completes successfully

## Roadmap

1. ✅ Phase 1 – Project setup
2. Database models and authentication
3. Provider profile and file uploads
4. Submission and admin review workflow
5. Search, filters, pagination, dashboard stats
6. Testing, deployment, documentation, demo
