# Demo Video Script

Target length: **4 minutes 30 seconds to 5 minutes**. The tone is a developer walking an interviewer through a working product, not a marketing pitch.

## Before Recording

- Run the API on `http://localhost:5050` and the client on `http://localhost:5173`.
- Use a clean browser window at 1440×900 or 1920×1080, 100% zoom.
- Hide bookmarks, personal tabs, notifications, and DevTools.
- Never show `.env`, tokens, passwords, Atlas connection strings, or Cloudinary keys.
- Prepare two disposable accounts:
  - A provider in `draft` with profile details and a photo already saved.
  - The seeded admin account.
- Have sample identity and certificate images ready for upload.
- Close unrelated apps so the screen recording is clean.

## 0:00–0:15 — Opening

**Screen:** Login page.

**Say:**

> Hi, I’m [name], and this is the Trizen Ventures Service Provider Onboarding Portal. It is a MERN application where providers complete a profile, upload private verification documents, and submit for admin review. I’ll show the full provider and admin workflow, including rejection and resubmission.

## 0:15–0:40 — Stack and Architecture

**Screen:** Keep the login page visible, or briefly show the README architecture diagram.

**Say:**

> The frontend is React, Vite, Tailwind, and React Router. The backend is Node and Express, with MongoDB Atlas and Mongoose. Authentication uses JWTs and bcrypt, forms use React Hook Form and Zod, and files go to Cloudinary through Multer. The API enforces roles independently of the UI, so hiding an admin button is never the only protection.

**Optional visual:** Show `docs/ARCHITECTURE.md` for two seconds, then return to the app.

## 0:40–1:05 — Provider Entry

**Screen:** Click **Create an account**. Show the registration form briefly.

**Say:**

> Public registration always creates a provider. Admin accounts are created only by a secure seed script. The role cannot be injected through the request.

**Action:** Navigate to login and sign in with the prepared demo provider.

**Screen:** Provider dashboard.

**Say:**

> After login, the provider sees their application status, completion, and next action.

## 1:05–1:35 — Profile Completion

**Screen:** Open **My profile**.

**Say:**

> The profile captures contact details, service categories, skills, experience, and service location. Completion is calculated server-side from eight checks. The UI shows the same checklist, but the API is authoritative.

**Action:** Scroll through the completed form. Do not re-type every field.

**Say:**

> This account already has the profile details and a photo. A photo is required before submission, but it is not enough on its own. An identity document is also required.

## 1:35–2:15 — Documents and Submission

**Screen:** Open **Documents**.

**Say:**

> Verification documents are uploaded with Cloudinary’s private asset type. MongoDB stores only metadata, not file bytes, and it does not store a permanent public URL. When an authorized provider or admin opens a document, the API creates a short-lived signed URL.

**Action:** Show the two uploaded documents and click **View document** on the identity document. Close the new tab.

**Say:**

> The readiness checklist shows the profile is complete, the identity document is present, and the application is editable.

**Action:** Click **Submit for review**. Confirm the dialog if one appears.

**Screen:** Pending state.

**Say:**

> Submitting locks the profile and creates a pending application in the admin queue.

## 2:15–2:55 — Admin Dashboard and Queue

**Action:** Log out, then log in with the seeded admin account.

**Screen:** Admin dashboard.

**Say:**

> The admin dashboard shows totals for providers, pending review, approved and rejected, plus submitted, reviewed, drafts, and approval rate. The metrics are derived from the current database state.

**Action:** Open **Applications**.

**Screen:** Admin applications queue.

**Say:**

> Drafts never appear in this queue. Pending applications sort first. The table supports name or email search, status filters, and server-side pagination. Search, filter, and page are kept in the URL, so the view is shareable.

**Action:** Type the provider’s name in search. Show the filtered row.

## 2:55–3:20 — Application Detail

**Action:** Open the provider’s application.

**Screen:** Admin application review.

**Say:**

> The detail page gives the admin the full profile, photo, service information, and signed document links. This is the same short-lived access model used on the provider side. There are no public verification-document URLs.

**Action:** Click **Open document** once, then return to the app.

## 3:20–3:50 — Rejection and Feedback

**Action:** Select **Rejected**. Enter a short remark, for example:

> Please upload a clearer identity document and confirm your service area.

**Say:**

> Rejection requires remarks. The API validates the decision and stores the feedback with a review timestamp.

**Action:** Submit the rejection. Wait for the success message.

**Screen:** Show the updated application status.

**Say:**

> The provider can now read the feedback and edit the application. Editing a rejected profile returns it to draft while keeping the remarks visible until resubmission.

## 3:50–4:20 — Provider Revision and Resubmission

**Action:** Log out, log in as the provider, open **Documents** or **My profile**, and make a small change. Use a **CUT** if the upload is slow.

**Say:**

> The provider can fix the requested detail, confirm the document, and resubmit. The backend re-checks completion, photo, and identity requirements before accepting the new submission.

**Action:** Resubmit. Show the pending state.

**Say:**

> The application is pending again, and the previous rejection remarks are cleared.

## 4:20–4:45 — Approval and Close

**Action:** Log out, log in as admin, reopen the application, and approve it.

**Say:**

> Only pending applications can be reviewed. Approval records the reviewer and review time. The provider is now approved and the profile is locked from further edits.

**Action:** Log out and log in as the provider. Open **Status**.

**Screen:** Approved provider status.

**Say:**

> The provider sees the final approved state without exposing admin-only controls. That is the full loop: registration, profile completion, private uploads, submission, admin review, feedback, resubmission, and approval.

**Closing:**

> The project also includes a repeatable API integration suite, a Postman collection, deployment configuration for Vercel and Render, and documentation for architecture, database design, and security. Thanks for watching.

## Recording Notes

- Keep narration conversational. Pause briefly between sections.
- Prefer one continuous take for the core flows; use cuts only to skip upload waits or repeated typing.
- Do not claim a feature that is not visible or previously verified.
- Do not show the admin password, JWT, Atlas URI, or Cloudinary secret.
- If the live upload is slow, cut to the already-uploaded document and continue. Do not fake a successful upload.
- End on the approved status screen. It is the clearest proof that the full workflow completed.
