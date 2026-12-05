# Postman Collection

This folder contains the API collection and a local environment for the Trizen Ventures onboarding portal.

## Files

| File | Purpose |
|---|---|
| `Trizen-Ventures.postman_collection.json` | 33 requests across health, authentication, provider onboarding, admin review, and negative/authorization tests |
| `Trizen-Ventures.postman_environment.json` | Environment variables with blank secret values |
| `fixtures/sample-profile.png` | Sample profile photo for the upload request |
| `fixtures/sample-identity.png` | Sample identity image for the private document upload request |
| `fixtures/sample-certificate.png` | Sample optional certificate image |

The collection never contains a real password, JWT, API key, or secret. The environment file ships with blank values for all credentials and tokens.

## Import

1. Open Postman.
2. Import `Trizen-Ventures.postman_collection.json`.
3. Import `Trizen-Ventures.postman_environment.json`.
4. Select **Trizen Ventures - Local** in the environment selector.
5. Set these values locally:
   - `BASE_URL` — defaults to `http://localhost:5050/api`
   - `PROVIDER_EMAIL` — use a fresh test provider email
   - `PROVIDER_PASSWORD` — at least 8 characters with a letter and a number
   - `ADMIN_EMAIL` — your seeded admin email
   - `ADMIN_PASSWORD` — your seeded admin password
6. Do not commit an environment containing real values.

## Upload Requests

Postman cannot reliably import machine-specific file paths. Before sending either upload request:

1. Open the request.
2. In the **Body → form-data** section, select the file.
3. Use the matching fixture from `fixtures/` or any valid local file:
   - `sample-profile.png` for the profile photo
   - `sample-identity.png` for the identity document
   - `sample-certificate.png` for the optional certificate

The API accepts JPG, PNG, and WebP for photos. Verification documents also accept PDF. Each file must be 5 MB or smaller.

## Run Order

Use the folders in order for the complete workflow:

1. **00 - Health**
2. **01 - Authentication**
3. **02 - Provider onboarding**
4. **03 - Admin review**
5. **04 - Negative and authorization tests**

The collection captures `PROVIDER_TOKEN`, `ADMIN_TOKEN`, `PROVIDER_ID`, `APPLICATION_ID`, `DOCUMENT_ID`, and `PROVIDER_NAME` automatically from successful responses.

The admin folder intentionally exercises both decisions:

- Reject with remarks
- Edit the rejected profile (returns to draft)
- Resubmit
- Approve

If you run the collection again with the same provider, the provider may already be approved. Use a fresh `PROVIDER_EMAIL` for a clean full run, or expect the lifecycle requests to return `409`.

## Negative Tests

The negative folder is independent and checks:

- Wrong password returns `401`
- Missing token returns `401`
- Provider token on admin routes returns `403`
- Admin token on provider routes returns `403`
- Invalid queue status, page, and limit return `400`
- Rejection without remarks returns `400`
- Invalid MongoDB id returns `400`

## Collection Runner

For a full run, open **Run collection** and select the environment. The file uploads may need to be selected manually before the run. If you use Newman locally, provide the file paths for the two file fields in your imported copy; the repository version intentionally avoids absolute local paths.

## Security Notes

- The environment's secret values are blank in the repository.
- Tokens are stored only in your local Postman environment after login.
- The collection uses disposable example emails, not real accounts.
- Never export an environment containing a real password or JWT into Git.
