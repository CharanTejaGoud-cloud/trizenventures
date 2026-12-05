# Database Design

MongoDB Atlas stores users, provider onboarding profiles, review state, and Cloudinary metadata. File bytes are never stored in MongoDB.

## Entity Relationship Diagram

```mermaid
erDiagram
  USER ||--o| PROVIDER_PROFILE : owns
  USER ||--o{ PROVIDER_PROFILE : reviews
  PROVIDER_PROFILE ||--o| FILE_META : "profile photo"
  PROVIDER_PROFILE ||--o{ VERIFICATION_DOCUMENT : contains

  USER {
    ObjectId _id PK
    string fullName
    string email UK
    string passwordHash
    string role
    date createdAt
    date updatedAt
  }

  PROVIDER_PROFILE {
    ObjectId _id PK
    ObjectId user FK, UK
    string phone
    string[] serviceCategories
    string[] skills
    number experienceYears
    object serviceLocation
    string applicationStatus
    string rejectionRemarks
    date submittedAt
    date reviewedAt
    ObjectId reviewedBy FK
    date createdAt
    date updatedAt
  }

  FILE_META {
    ObjectId _id PK
    string publicId
    string url
    string originalName
    string mimeType
    number bytes
    date uploadedAt
  }

  VERIFICATION_DOCUMENT {
    ObjectId _id PK
    string docType
    string publicId
    string resourceType
    string format
    string url
    string originalName
    string mimeType
    number bytes
    date uploadedAt
  }
```

## Collections

### `users`

Created from `server/src/models/user.model.js`.

| Field | Type | Rules |
|---|---|---|
| `_id` | ObjectId | Primary key |
| `fullName` | String | Required, trimmed, max 100 characters |
| `email` | String | Required, unique, lowercase, trimmed, basic email pattern |
| `passwordHash` | String | Required, `select: false`, bcrypt hash |
| `role` | String | `provider` or `admin`; default `provider`; immutable |
| `createdAt` | Date | Mongoose timestamp |
| `updatedAt` | Date | Mongoose timestamp |

Important behavior:

- Public registration constructs `provider` accounts only.
- The seed script creates or finds the admin account.
- The schema `toJSON` transform deletes `passwordHash` and `__v`.
- `passwordHash` is not selected by normal queries.

### `providerprofiles`

Created from `server/src/models/providerProfile.model.js`.

| Field | Type | Rules |
|---|---|---|
| `_id` | ObjectId | Primary key; this is the application id used by admin routes |
| `user` | ObjectId → `users` | Required, unique, indexed; one profile per user |
| `phone` | String | Trimmed, default `""` |
| `profilePhoto` | `fileMetaSchema` or `null` | Public Cloudinary image metadata |
| `serviceCategories` | String[] | Values from `SERVICE_CATEGORIES`; default `[]` |
| `skills` | String[] | Trimmed strings, max 50 characters each; default `[]` |
| `experienceYears` | Number or null | 0–60; default `null` |
| `serviceLocation` | Object | `city`, `area`, `state`, `pincode` strings; defaults `""` |
| `verificationDocuments` | `verificationDocumentSchema[]` | Max 10 documents enforced by the service |
| `applicationStatus` | String | `draft`, `pending`, `approved`, `rejected`; default `draft`; indexed |
| `rejectionRemarks` | String | Trimmed admin feedback; default `""` |
| `submittedAt` | Date or null | Set on submission |
| `reviewedAt` | Date or null | Set by the latest review |
| `reviewedBy` | ObjectId → `users` or null | Admin who performed the latest review |
| `createdAt` | Date | Mongoose timestamp |
| `updatedAt` | Date | Mongoose timestamp |

`user` is unique, so MongoDB enforces one onboarding profile per account. The application id is the profile id, not a separate `Application` collection.

### `fileMetaSchema`

Used for the public profile photo.

| Field | Type | Notes |
|---|---|---|
| `publicId` | String | Required Cloudinary id |
| `url` | String | Required Cloudinary delivery URL |
| `originalName` | String | Original filename |
| `mimeType` | String | Upload MIME type |
| `bytes` | Number | File size |
| `uploadedAt` | Date | Upload timestamp |

### `verificationDocumentSchema`

Used for private identity documents and certificates.

| Field | Type | Notes |
|---|---|---|
| `docType` | String | `identity` or `certificate` |
| `publicId` | String | Required private Cloudinary id |
| `resourceType` | String | Usually `image`; PDFs use `raw` |
| `format` | String | Source format |
| `url` | String | Schema placeholder; no permanent public URL is written |
| `originalName` | String | Original filename |
| `mimeType` | String | Upload MIME type |
| `bytes` | Number | File size |
| `uploadedAt` | Date | Upload timestamp |

The service generates a short-lived signed URL when serializing the profile. It does not store a public `secure_url` for private documents.

## Indexes

| Collection | Index | Purpose |
|---|---|---|
| `users` | `{ email: 1 }` unique | Prevent duplicate accounts and speed login lookup |
| `users` | `{ _id: 1 }` | Default primary key |
| `providerprofiles` | `{ user: 1 }` unique, indexed | Enforce one profile per user and support profile lookup |
| `providerprofiles` | `{ applicationStatus: 1 }` | Support status filtering and dashboard grouping |

The queue also sorts on `submittedAt`, `updatedAt`, and `_id` inside an aggregation. For a larger deployment, a compound index could be added for the dominant queue sort, and Atlas Search could replace regex name/email matching.

## Application State Machine

```text
draft ──submit──> pending ──approve──> approved
  ^                  |
  |                  └──reject──> rejected
  |                                  |
  └──────────edit────────────────────┘
```

| Status | Visible in admin queue | Provider can edit | Allowed actions |
|---|---|---|---|
| `draft` | No | Yes | Save, upload, delete, submit when ready |
| `pending` | Yes | No | Wait for admin review |
| `approved` | Yes | No | View status; terminal for this assignment |
| `rejected` | Yes | Yes | Read remarks, edit, resubmit |

Review rules:

- Only a `pending` profile can be reviewed.
- Rejection requires 1–1000 characters of remarks.
- Approval remarks are optional and are not persisted.
- Every review sets `reviewedAt` and `reviewedBy`.
- Resubmission clears old rejection remarks and review fields.

## Completion Calculation

Completion is derived at read time, not stored. Eight checks contribute equally:

1. Phone is non-empty.
2. At least one service category exists.
3. At least one skill exists.
4. `experienceYears` is a finite number.
5. City is non-empty.
6. Service area is non-empty.
7. A profile photo exists.
8. At least one identity document exists.

The percentage is `round(completed / 8 * 100)`. A certificate does not count toward completion; an identity document is required to reach 100%.

Submission requires:

- 100% completion
- A profile photo
- At least one identity document

The backend enforces all three. The UI displays the same readiness information for guidance.

## Admin Queue Query Semantics

The queue excludes `draft` by default. It accepts:

| Query | Behavior |
|---|---|
| `status` | `pending`, `approved`, or `rejected`; defaults to all submitted |
| `search` | Case-insensitive match against provider `fullName` or `email`; max 100 characters |
| `page` | Integer ≥ 1; defaults to 1 |
| `limit` | Integer 1–50; defaults to 10 |

Search first finds matching user ids, then filters profiles by `user`. Regex characters are escaped. This is intentionally simple and safe for the assignment dataset.

Ordering is pending first, then approved, then rejected. Within each rank the queue sorts by `submittedAt` descending, then `updatedAt`, then `_id` for stable pagination. An out-of-range page is clamped to the last page.

## Dashboard Statistics

`GET /api/admin/stats` derives:

| Field | Formula |
|---|---|
| `totalProviders` | All profiles, including drafts |
| `draft` | Count with status `draft` |
| `pending` | Count with status `pending` |
| `approved` | Count with status `approved` |
| `rejected` | Count with status `rejected` |
| `submitted` | `pending + approved + rejected` |
| `reviewed` | `approved + rejected` |
| `approvalRate` | `round(approved / reviewed * 100)`, or `null` when `reviewed = 0` |

No statistics are cached. Each dashboard read reflects the current collection state.

## Data Lifecycle and Cleanup

- Deleting a profile does not automatically delete its Cloudinary assets; application code handles asset deletion when replacing photos or removing documents.
- The integration test creates disposable users/profiles and real Cloudinary assets, then removes both in a `finally` block.
- The admin seed is safe to rerun for creation, but it does not update an existing admin password.
- Demo users created for screenshots are removed after evidence is captured.

## Migration and Seeding Notes

There is no migration framework. The project uses the current Mongoose schemas directly. For an existing deployment:

- Add new optional fields with defaults to avoid breaking existing documents.
- Backfill derived data explicitly if a stored field is introduced later.
- Run `npm run seed:admin` only in a trusted environment with the intended `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
- Do not create admin accounts through the public registration endpoint; the API ignores role injection by design.
