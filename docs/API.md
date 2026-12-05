# API Documentation — Phase 2

Base URL (development): `http://localhost:5050/api`

All responses are JSON.

## Response Format

Success:

```json
{
  "success": true,
  "message": "Login successful",
  "data": {}
}
```

Failure:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "email", "message": "Please provide a valid email address" }
  ]
}
```

## Authentication Header

Protected routes require:

```
Authorization: Bearer <token>
```

---

## POST /auth/register

Creates a provider account and an empty `draft` profile.

**Body**

```json
{
  "fullName": "Asha Sharma",
  "email": "asha@example.com",
  "password": "Password123"
}
```

**Rules**

- `fullName`: 2–100 characters
- `email`: valid and unique (normalized to lowercase)
- `password`: 8–72 characters, at least one letter and one number
- Any `role` field is ignored. Registration always creates `provider`.

**Success – 201**

```json
{
  "success": true,
  "message": "Registration successful",
  "data": {
    "token": "<jwt>",
    "user": {
      "id": "<objectId>",
      "fullName": "Asha Sharma",
      "email": "asha@example.com",
      "role": "provider",
      "createdAt": "2026-12-05T18:00:00.000Z"
    }
  }
}
```

**Errors**

| Status | Reason |
|---|---|
| 400 | Validation failed |
| 409 | Email already registered |

---

## POST /auth/login

Works for both providers and admins. The database role decides the access level.

**Body**

```json
{
  "email": "asha@example.com",
  "password": "Password123"
}
```

**Success – 200**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "<jwt>",
    "user": {
      "id": "<objectId>",
      "fullName": "Asha Sharma",
      "email": "asha@example.com",
      "role": "provider",
      "createdAt": "2026-12-05T18:00:00.000Z"
    }
  }
}
```

**Errors**

| Status | Reason |
|---|---|
| 400 | Validation failed |
| 401 | Invalid email or password |

The same 401 message is returned for an unknown email and a wrong password.

---

## GET /auth/me

Protected. Returns the authenticated user and a provider profile summary.

**Success – 200 (provider)**

```json
{
  "success": true,
  "message": "Current user fetched",
  "data": {
    "user": {
      "id": "<objectId>",
      "fullName": "Asha Sharma",
      "email": "asha@example.com",
      "role": "provider",
      "createdAt": "2026-12-05T18:00:00.000Z"
    },
    "profile": {
      "id": "<objectId>",
      "applicationStatus": "draft",
      "completionPercent": 0,
      "rejectionRemarks": ""
    }
  }
}
```

**Success – 200 (admin)**

`profile` is `null` because admins do not have provider profiles.

**Errors**

| Status | Reason |
|---|---|
| 401 | Missing, invalid, or expired token |

---

## Status Codes Used

| Code | Meaning |
|---|---|
| 200 | Success |
| 201 | Resource created |
| 400 | Validation or malformed request |
| 401 | Not authenticated / invalid credentials |
| 403 | Authenticated but not allowed (role failure) |
| 404 | Route or resource not found |
| 409 | Duplicate resource (email) |
| 500 | Unexpected server error |

---

## Role Matrix (current)

| Action | Provider | Admin | Anonymous |
|---|---|---|---|
| Register | ✅ | ❌ (not public) | ✅ |
| Login | ✅ | ✅ | ✅ |
| `GET /auth/me` | ✅ | ✅ | ❌ |
| Admin-only routes | ❌ | ✅ | ❌ |

Admin-only provider management endpoints arrive in Phase 4 and will use `protect` + `authorize("admin")`.

---

## PowerShell Test Examples

```powershell
# Health
curl.exe http://localhost:5050/api/health

# Register
curl.exe -X POST http://localhost:5050/api/auth/register `
  -H "Content-Type: application/json" `
  -d '{\"fullName\":\"Asha Sharma\",\"email\":\"asha@example.com\",\"password\":\"Password123\"}'

# Login
curl.exe -X POST http://localhost:5050/api/auth/login `
  -H "Content-Type: application/json" `
  -d '{\"email\":\"asha@example.com\",\"password\":\"Password123\"}'

# Current user (replace the token)
curl.exe http://localhost:5050/api/auth/me `
  -H "Authorization: Bearer <token>"
```
