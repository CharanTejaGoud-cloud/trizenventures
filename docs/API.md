# API Documentation — Phase 3

Base URL (development): `http://localhost:5050/api`

All responses are JSON except Cloudinary image files themselves.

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

# Authentication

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
      "completionPercent": 75,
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

# Provider Profile

All routes below require a valid **provider** token. An admin token returns `403`.

## GET /providers/me

Returns the full profile for the authenticated provider. If the profile record is
missing, it is created with `draft` status.

**Success – 200**

```json
{
  "success": true,
  "message": "Provider profile fetched",
  "data": {
    "profile": {
      "id": "<objectId>",
      "phone": "+919876543210",
      "profilePhoto": null,
      "serviceCategories": ["Cleaning", "Home Repairs"],
      "skills": ["Deep cleaning", "Kitchen repair"],
      "experienceYears": 4,
      "serviceLocation": {
        "city": "Mumbai",
        "area": "Andheri",
        "state": "Maharashtra",
        "pincode": "400053"
      },
      "applicationStatus": "draft",
      "rejectionRemarks": "",
      "completionPercent": 75,
      "submittedAt": null,
      "reviewedAt": null,
      "canEdit": true,
      "createdAt": "2026-12-05T18:00:00.000Z",
      "updatedAt": "2026-12-05T18:05:00.000Z"
    }
  }
}
```

**Errors**

| Status | Reason |
|---|---|
| 401 | Missing, invalid, or expired token |
| 403 | Authenticated user is not a provider |

---

## PUT /providers/profile

Updates all profile detail fields. The request must contain the complete profile
payload; this endpoint is not a partial patch.

**Body**

```json
{
  "phone": "+919876543210",
  "serviceCategories": ["Cleaning", "Home Repairs"],
  "skills": ["Deep cleaning", "Kitchen repair"],
  "experienceYears": 4,
  "serviceLocation": {
    "city": "Mumbai",
    "area": "Andheri",
    "state": "Maharashtra",
    "pincode": "400053"
  }
}
```

**Rules**

| Field | Rule |
|---|---|
| `phone` | Optional country code + 8–15 digits, e.g. `+919876543210` |
| `serviceCategories` | 1–5 unique values from the fixed category list |
| `skills` | 1–20 unique strings, each 2–50 characters |
| `experienceYears` | Number from 0 to 60 |
| `serviceLocation.city` | 2–60 characters |
| `serviceLocation.area` | 2–100 characters |
| `serviceLocation.state` | 2–60 characters |
| `serviceLocation.pincode` | Exactly 6 digits |

Allowed service categories:

```
Cleaning
Home Repairs
Beauty & Wellness
Tutoring
Moving & Packing
Event Services
Healthcare
Photography
Other
```

**Edit rules**

- `draft` → allowed
- `rejected` → allowed; status returns to `draft`, remarks stay visible
- `pending` → `409`
- `approved` → `409`

**Success – 200**

Returns `{ "profile": { ... } }` with the updated fields and recalculated
`completionPercent`.

**Errors**

| Status | Reason |
|---|---|
| 400 | Validation failed |
| 401 | Missing, invalid, or expired token |
| 403 | Authenticated user is not a provider |
| 409 | Profile is pending or approved and cannot be edited |

---

## POST /providers/photo

Uploads a profile photo using `multipart/form-data`.

**Form field**

| Field | Type | Rule |
|---|---|---|
| `photo` | File | JPG, PNG, or WebP; maximum 5 MB |

The image is streamed to Cloudinary. MongoDB stores only the Cloudinary
`publicId`, secure URL, original filename, MIME type, byte size, and upload date.

**PowerShell example**

```powershell
curl.exe -X POST http://localhost:5050/api/providers/photo `
  -H "Authorization: Bearer <provider-token>" `
  -F "photo=@C:\path\to\photo.jpg"
```

**Success – 201**

```json
{
  "success": true,
  "message": "Profile photo uploaded successfully",
  "data": {
    "profile": {
      "profilePhoto": {
        "publicId": "trizen-ventures/profile-photos/abc123",
        "url": "https://res.cloudinary.com/<cloud>/image/upload/...",
        "originalName": "photo.jpg",
        "mimeType": "image/jpeg",
        "bytes": 48213,
        "uploadedAt": "2026-12-05T18:10:00.000Z"
      },
      "completionPercent": 88
    }
  }
}
```

**Errors**

| Status | Reason |
|---|---|
| 400 | No file, unsupported type, or file larger than 5 MB |
| 401 | Missing, invalid, or expired token |
| 403 | Authenticated user is not a provider |
| 409 | Profile is pending or approved and cannot be edited |
| 502 | Cloudinary rejected the upload |

A failed Cloudinary upload does **not** modify the profile. The previous photo is
kept until a replacement succeeds.

**Cloudinary permission note**

If uploads return `502` and the server log says:

```
403 Request forbidden due to missing permissions (actions=["create"])
```

the Cloudinary API key is read-only. Generate a key with upload/create
permission in the Cloudinary Console and update `server/.env`.

---

## GET /providers/status

Returns a compact status summary used by the application status page.

**Success – 200**

```json
{
  "success": true,
  "message": "Application status fetched",
  "data": {
    "applicationStatus": "draft",
    "completionPercent": 75,
    "rejectionRemarks": "",
    "submittedAt": null,
    "reviewedAt": null,
    "canEdit": true
  }
}
```

**Errors**

| Status | Reason |
|---|---|
| 401 | Missing, invalid, or expired token |
| 403 | Authenticated user is not a provider |

---

# Status Codes Used

| Code | Meaning |
|---|---|
| 200 | Success |
| 201 | Resource created |
| 400 | Validation, malformed request, or bad upload |
| 401 | Not authenticated / invalid credentials |
| 403 | Authenticated but not allowed (role failure) |
| 404 | Route or resource not found |
| 409 | Duplicate resource or profile locked by review status |
| 500 | Unexpected server error |
| 502 | Upstream storage provider rejected the request |

---

# Role Matrix (current)

| Action | Provider | Admin | Anonymous |
|---|---|---|---|
| Register | ✅ | ❌ (not public) | ✅ |
| Login | ✅ | ✅ | ✅ |
| `GET /auth/me` | ✅ | ✅ | ❌ |
| `GET /providers/me` | ✅ | ❌ | ❌ |
| `PUT /providers/profile` | ✅ | ❌ | ❌ |
| `POST /providers/photo` | ✅ | ❌ | ❌ |
| `GET /providers/status` | ✅ | ❌ | ❌ |
| Admin-only routes | ❌ | ✅ | ❌ |

Admin provider-management endpoints arrive in Phase 4 and will use
`protect` + `authorize("admin")`.

---

# PowerShell Test Examples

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

# Fetch provider profile
curl.exe http://localhost:5050/api/providers/me `
  -H "Authorization: Bearer <provider-token>"

# Update provider profile
curl.exe -X PUT http://localhost:5050/api/providers/profile `
  -H "Content-Type: application/json" `
  -H "Authorization: Bearer <provider-token>" `
  -d '{\"phone\":\"+919876543210\",\"serviceCategories\":[\"Cleaning\"],\"skills\":[\"Deep cleaning\"],\"experienceYears\":4,\"serviceLocation\":{\"city\":\"Mumbai\",\"area\":\"Andheri\",\"state\":\"Maharashtra\",\"pincode\":\"400053\"}}'

# Upload a profile photo
curl.exe -X POST http://localhost:5050/api/providers/photo `
  -H "Authorization: Bearer <provider-token>" `
  -F "photo=@C:\path\to\photo.jpg"

# Application status
curl.exe http://localhost:5050/api/providers/status `
  -H "Authorization: Bearer <provider-token>"
```
