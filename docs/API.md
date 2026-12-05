# API Documentation

Base URL (development): `http://localhost:5050/api`

All responses are JSON except the Cloudinary files themselves. Protected routes require a bearer token.

A Postman collection with environment variables, automatic token capture, file fixtures, and negative tests is available in [`docs/postman/`](postman/README.md).

## Response Format

Success:

```json
{
  "success": true,
  "message": "Application submitted for review",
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

```http
Authorization: Bearer <jwt>
```

JWTs contain `{ id, role }` and expire after 7 days. The backend reloads the user on every protected request, so a deleted account immediately loses access.

## Roles

| Role | Access |
|---|---|
| `provider` | Provider profile, own documents, submission, own status |
| `admin` | Read-only review queue, application details, approval/rejection |

Public registration always creates a `provider`. Admin accounts are created only by the CLI seed script.

## Application Statuses

| Status | Meaning | Editable by provider |
|---|---|---|
| `draft` | Not submitted yet | Yes |
| `pending` | Submitted and awaiting admin review | No |
| `approved` | Verified and locked | No |
| `rejected` | Needs changes; remarks supplied | Yes |

```
draft ──submit──> pending ──approve──> approved
  ^                  |
  |                  └──reject──> rejected
  |                                  |
  └──────────edit────────────────────┘
```

Editing a rejected application resets it to `draft`. The old rejection remarks stay visible until the next submission.

---

# Health

## GET /health

Public health check.

**Success – 200**

```json
{
  "success": true,
  "message": "Trizen Ventures API is running",
  "data": null
}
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
- `email`: valid and unique, normalized to lowercase
- `password`: 8–72 characters, at least one letter and one number
- Any `role` field is stripped; registration always creates `provider`.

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
      "createdAt": "2026-12-06T00:00:00.000Z"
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

Works for both providers and admins. The database role decides access.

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
      "createdAt": "2026-12-06T00:00:00.000Z"
    }
  }
}
```

**Errors**

| Status | Reason |
|---|---|
| 400 | Validation failed |
| 401 | Invalid email or password |

The same error is returned for an unknown email and a wrong password.

---

## GET /auth/me

Returns the current user and a short provider profile summary. Admin accounts receive `profile: null`.

**Headers**

```http
Authorization: Bearer <jwt>
```

**Success – 200**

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
      "createdAt": "2026-12-06T00:00:00.000Z"
    },
    "profile": {
      "id": "<profileObjectId>",
      "applicationStatus": "draft",
      "completionPercent": 88,
      "rejectionRemarks": ""
    }
  }
}
```

**Errors**

| Status | Reason |
|---|---|
| 401 | Missing, invalid, or expired token |
| 404 | User no longer exists |

---

# Provider Routes

Every route below requires:

```http
Authorization: Bearer <provider-jwt>
```

A valid admin token receives `403`.

## GET /providers/me

Fetches the full provider profile.

**Success – 200**

```json
{
  "success": true,
  "message": "Provider profile fetched",
  "data": {
    "profile": {
      "id": "<profileObjectId>",
      "phone": "+919876543210",
      "profilePhoto": {
        "publicId": "trizen-ventures/profile-photos/<id>",
        "url": "https://res.cloudinary.com/<cloud>/image/upload/...",
        "originalName": "avatar.png",
        "mimeType": "image/png",
        "bytes": 24567,
        "uploadedAt": "2026-12-06T00:00:00.000Z"
      },
      "serviceCategories": ["Cleaning", "Home Repairs"],
      "skills": ["Deep cleaning", "Kitchen repair"],
      "experienceYears": 4,
      "serviceLocation": {
        "city": "Mumbai",
        "area": "Andheri",
        "state": "Maharashtra",
        "pincode": "400053"
      },
      "verificationDocuments": [
        {
          "id": "<documentObjectId>",
          "docType": "identity",
          "originalName": "identity.pdf",
          "mimeType": "application/pdf",
          "bytes": 54321,
          "uploadedAt": "2026-12-06T00:00:00.000Z",
          "url": "<short-lived signed Cloudinary URL>"
        }
      ],
      "documentCount": 1,
      "hasIdentityDocument": true,
      "applicationStatus": "draft",
      "rejectionRemarks": "",
      "completionPercent": 100,
      "submittedAt": null,
      "reviewedAt": null,
      "canEdit": true,
      "canSubmit": true,
      "submitBlockers": [],
      "createdAt": "2026-12-06T00:00:00.000Z",
      "updatedAt": "2026-12-06T00:00:00.000Z"
    }
  }
}
```

`verificationDocuments[].url` is generated on each authorized read and expires after 15 minutes. No persistent document URL is stored in MongoDB.

---

## PUT /providers/profile

Updates profile details. The provider must be in `draft` or `rejected`.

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

**Validation**

- `phone`: optional `+`, then 8–15 digits
- `serviceCategories`: 1–5 unique values from the supported list
- `skills`: 1–20 unique strings, each 2–50 characters
- `experienceYears`: 0–60
- `city`: 2–60 characters
- `area`: 2–100 characters
- `state`: 2–60 characters
- `pincode`: exactly 6 digits

Supported categories:

```text
Cleaning, Home Repairs, Beauty & Wellness, Tutoring,
Moving & Packing, Event Services, Healthcare, Photography, Other
```

**Success – 200**

```json
{
  "success": true,
  "message": "Profile updated successfully",
  "data": {
    "profile": {}
  }
}
```

The profile object is the same shape returned by `GET /providers/me`.

**Errors**

| Status | Reason |
|---|---|
| 400 | Validation failed |
| 401 | Not authenticated |
| 403 | Not a provider |
| 409 | Profile is pending or approved and locked |

---

## POST /providers/photo

Uploads or replaces the profile photo.

**Content-Type**

```http
multipart/form-data
```

**Fields**

| Field | Type | Required | Rules |
|---|---|---|---|
| `photo` | File | Yes | JPG, PNG, or WebP; maximum 5 MB |

**Success – 201**

Returns the updated profile. The new photo metadata is stored in MongoDB, and the previous Cloudinary image is deleted after a successful save.

**Errors**

| Status | Reason |
|---|---|
| 400 | Missing file, wrong type, or file larger than 5 MB |
| 409 | Profile is locked |
| 502 | Cloudinary upload failed |

---

## POST /providers/documents

Uploads a private verification document.

**Content-Type**

```http
multipart/form-data
```

**Fields**

| Field | Type | Required | Rules |
|---|---|---|---|
| `document` | File | Yes | JPG, PNG, WebP, or PDF; maximum 5 MB |
| `docType` | String | Yes | `identity` or `certificate` |

A profile can hold at most **10** verification documents.

**Success – 201**

```json
{
  "success": true,
  "message": "Verification document uploaded successfully",
  "data": {
    "profile": {
      "documentCount": 2,
      "hasIdentityDocument": true,
      "completionPercent": 100,
      "verificationDocuments": [
        {
          "id": "<documentObjectId>",
          "docType": "identity",
          "originalName": "identity.png",
          "mimeType": "image/png",
          "bytes": 12345,
          "uploadedAt": "2026-12-06T00:00:00.000Z",
          "url": "<signed URL>"
        }
      ]
    }
  }
}
```

Documents are uploaded with Cloudinary `type: "private"`. MongoDB stores only public IDs and metadata. A failed database save deletes the new Cloudinary asset.

**Errors**

| Status | Reason |
|---|---|
| 400 | Missing file, wrong type, file too large, invalid `docType`, or 10-document limit reached |
| 409 | Profile is locked |
| 502 | Cloudinary upload failed |

---

## DELETE /providers/documents/:documentId

Deletes one verification document. The provider must be in `draft` or `rejected`.

**Success – 200**

```json
{
  "success": true,
  "message": "Verification document deleted",
  "data": {
    "profile": {}
  }
}
```

The database record is removed first, then Cloudinary cleanup is attempted. A Cloudinary cleanup failure is logged and does not restore a broken database record.

**Errors**

| Status | Reason |
|---|---|
| 400 | Invalid document id |
| 404 | Document not found on this profile |
| 409 | Profile is locked |

---

## POST /providers/submit

Submits the profile for admin review.

**Success – 200**

```json
{
  "success": true,
  "message": "Application submitted for review",
  "data": {
    "profile": {
      "applicationStatus": "pending",
      "submittedAt": "2026-12-06T00:00:00.000Z",
      "reviewedAt": null,
      "rejectionRemarks": "",
      "canEdit": false,
      "canSubmit": false,
      "submitBlockers": [
        "Your application is already under review."
      ]
    }
  }
}
```

**Submission prerequisites**

- Status is `draft` or `rejected`
- Completion is 100%
- A profile photo exists
- At least one `identity` document exists

**Errors**

| Status | Reason |
|---|---|
| 400 | One or more readiness blockers |
| 409 | Already pending or approved |

Example blocker response:

```json
{
  "success": false,
  "message": "Your application is not ready to submit",
  "errors": [
    {
      "field": "application",
      "message": "Upload at least one identity document."
    }
  ]
}
```

---

## GET /providers/status

Returns status, readiness, completion, review dates, and document counts.

**Success – 200**

```json
{
  "success": true,
  "message": "Application status fetched",
  "data": {
    "applicationStatus": "rejected",
    "completionPercent": 100,
    "rejectionRemarks": "Please upload a clearer identity document.",
    "submittedAt": "2026-12-06T00:00:00.000Z",
    "reviewedAt": "2026-12-06T01:00:00.000Z",
    "canEdit": true,
    "canSubmit": true,
    "submitBlockers": [],
    "documentCount": 2,
    "hasIdentityDocument": true
  }
}
```

---

# Admin Routes

Every route below requires:

```http
Authorization: Bearer <admin-jwt>
```

A valid provider token receives `403`.

## GET /admin/stats

Returns counts across all provider profiles plus derived review-funnel metrics.

Fields:

| Field | Meaning |
|---|---|
| `totalProviders` | All provider profiles, including drafts |
| `draft` | Profiles not yet submitted |
| `pending` | Submitted profiles awaiting review |
| `approved` | Approved profiles |
| `rejected` | Rejected profiles |
| `submitted` | `pending + approved + rejected` |
| `reviewed` | `approved + rejected` |
| `approvalRate` | `approved / reviewed` as a rounded percentage, or `null` when nothing has been reviewed |

**Success – 200**

```json
{
  "success": true,
  "message": "Admin statistics fetched",
  "data": {
    "totalProviders": 12,
    "draft": 4,
    "pending": 3,
    "approved": 4,
    "rejected": 1,
    "submitted": 8,
    "reviewed": 5,
    "approvalRate": 80
  }
}
```

---

## GET /admin/applications

Lists submitted applications. Drafts are excluded.

**Query parameters**

| Parameter | Values | Required | Default |
|---|---|---|---|
| `status` | `pending`, `approved`, `rejected` | No | All submitted |
| `search` | Provider name or email, up to 100 characters | No | Empty |
| `page` | Integer from `1` upward | No | `1` |
| `limit` | Integer from `1` to `50` | No | `10` |

Drafts are excluded. Results are ordered with pending first, then by submission time (newest first). Pagination is performed in MongoDB, so ordering is stable across pages. A page beyond the available range is clamped to the final page. If no applications match, `page` is `1`, `total` is `0`, and `totalPages` is `1`.

Search is case-insensitive and matches the provider's `fullName` or `email`. Regex characters in the search term are escaped before matching.

**Success – 200**

```json
{
  "success": true,
  "message": "Applications fetched",
  "data": {
    "applications": [
      {
        "id": "<profileObjectId>",
        "applicationStatus": "pending",
        "completionPercent": 100,
        "submittedAt": "2026-12-06T00:00:00.000Z",
        "reviewedAt": null,
        "rejectionRemarks": "",
        "user": {
          "id": "<userObjectId>",
          "fullName": "Asha Sharma",
          "email": "asha@example.com",
          "createdAt": "2026-12-06T00:00:00.000Z"
        },
        "profilePhoto": {
          "url": "https://res.cloudinary.com/...",
          "originalName": "avatar.png",
          "bytes": 24567,
          "uploadedAt": "2026-12-06T00:00:00.000Z"
        },
        "serviceCategories": ["Cleaning"],
        "skills": ["Deep cleaning"],
        "experienceYears": 4,
        "serviceLocation": {
          "city": "Mumbai",
          "area": "Andheri",
          "state": "Maharashtra",
          "pincode": "400053"
        },
        "documentCount": 2,
        "hasIdentityDocument": true
      }
    ],
    "total": 1,
    "page": 1,
    "limit": 10,
    "totalPages": 1
  }
}
```

**Errors**

| Status | Reason |
|---|---|
| 400 | Invalid status, page, limit, or search length |
| 401 | Not authenticated |
| 403 | Not an admin |

---

## GET /admin/applications/:id

Returns one submitted application with the full serialized profile, provider summary, and short-lived signed document URLs.

Draft applications return `404` because they have not been submitted.

**Success – 200**

```json
{
  "success": true,
  "message": "Application fetched",
  "data": {
    "application": {
      "id": "<profileObjectId>",
      "applicationStatus": "pending",
      "user": {
        "id": "<userObjectId>",
        "fullName": "Asha Sharma",
        "email": "asha@example.com",
        "createdAt": "2026-12-06T00:00:00.000Z"
      },
      "phone": "+919876543210",
      "profilePhoto": {},
      "serviceCategories": ["Cleaning"],
      "skills": ["Deep cleaning"],
      "experienceYears": 4,
      "serviceLocation": {},
      "verificationDocuments": [
        {
          "id": "<documentObjectId>",
          "docType": "identity",
          "originalName": "identity.pdf",
          "mimeType": "application/pdf",
          "bytes": 54321,
          "uploadedAt": "2026-12-06T00:00:00.000Z",
          "url": "<signed URL>"
        }
      ],
      "documentCount": 1,
      "hasIdentityDocument": true,
      "completionPercent": 100,
      "rejectionRemarks": "",
      "submittedAt": "2026-12-06T00:00:00.000Z",
      "reviewedAt": null,
      "canEdit": false,
      "canSubmit": false,
      "submitBlockers": [
        "Your application is already under review."
      ]
    }
  }
}
```

**Errors**

| Status | Reason |
|---|---|
| 400 | Invalid application id |
| 404 | Application not found or still a draft |
| 403 | Not an admin |

---

## PATCH /admin/applications/:id/review

Approves or rejects a pending application.

**Body — approval**

```json
{
  "decision": "approved"
}
```

**Body — rejection**

```json
{
  "decision": "rejected",
  "remarks": "Please upload a clearer identity document for verification."
}
```

**Rules**

- Only `pending` applications can be reviewed.
- `decision` must be `approved` or `rejected`.
- Rejection requires remarks of 1–1000 characters.
- Approval remarks are optional and are not stored.
- On rejection, remarks are saved and shown to the provider.
- Resubmission clears the previous remarks and review dates.

**Success – 200**

```json
{
  "success": true,
  "message": "Application rejected",
  "data": {
    "application": {
      "applicationStatus": "rejected",
      "rejectionRemarks": "Please upload a clearer identity document for verification.",
      "reviewedAt": "2026-12-06T01:00:00.000Z"
    }
  }
}
```

The full application object is returned in the real response.

**Errors**

| Status | Reason |
|---|---|
| 400 | Validation failed, including missing rejection remarks |
| 404 | Application not found |
| 409 | Application is not pending |
| 403 | Not an admin |

---

# Completion and Readiness

The completion percentage uses eight checks:

| Check | Weight |
|---|---|
| Phone number | 12.5% |
| Service categories | 12.5% |
| Skills | 12.5% |
| Experience | 12.5% |
| City | 12.5% |
| Area | 12.5% |
| Profile photo | 12.5% |
| At least one identity document | 12.5% |

A profile can be submitted only when completion is 100%, a profile photo exists, and an identity document exists. Certificates are optional but are visible to the admin during review.

# Document Privacy

- Verification documents are uploaded to Cloudinary as private assets.
- MongoDB stores only public IDs and metadata; no durable document URL is stored.
- The API signs URLs only when the provider or an admin reads an authorized profile.
- Signed URLs expire after 15 minutes.
- PDFs use Cloudinary's signed private-download URL because direct private PDF delivery is disabled for this account.
- Profile photos remain public image assets.

# Error Status Summary

| Status | Meaning |
|---|---|
| 200 | Success |
| 201 | Resource created |
| 400 | Validation, upload, or readiness failure |
| 401 | Missing, invalid, or expired authentication |
| 403 | Authenticated but wrong role |
| 404 | Resource not found, or draft hidden from admin detail |
| 409 | State conflict, such as an edit lock or reviewing a non-pending application |
| 500 | Unexpected server error |
| 502 | Cloudinary upload failure |
