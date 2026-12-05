import "dotenv/config";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import app from "../src/app.js";
import { connectDB } from "../src/config/db.js";
import { configureDns } from "../src/config/dns.js";
import User from "../src/models/user.model.js";
import ProviderProfile from "../src/models/providerProfile.model.js";
import {
  APPLICATION_STATUS,
  BCRYPT_ROUNDS,
  ROLES,
} from "../src/utils/constants.js";
import {
  deleteDocument,
  deleteImage,
} from "../src/services/cloudinary.service.js";

/*
 * Phase 6 end-to-end API check.
 *
 * Run from server/: npm run test:integration
 *
 * This script creates disposable data, uses the real Express app, the real
 * MongoDB connection from server/.env, and real Cloudinary uploads. It does not
 * touch existing provider records and removes everything it creates in a
 * finally block. It never prints passwords or JWTs.
 */

const RUN_ID = `${Date.now()}-${randomUUID().slice(0, 8)}`;
const PREFIX = `phase6.check.${RUN_ID}`;
const TEST_PASSWORD = "Phase6TestPass123";
const TEST_ORIGIN =
  process.env.FRONTEND_URL?.split(",")[0]?.trim() || "http://localhost:5173";

// A valid 1x1 transparent PNG. Used for real Cloudinary image upload checks.
const PNG_BUFFER = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=",
  "base64"
);

const results = [];
let passed = 0;
let failed = 0;
let server;
let baseUrl;

const record = (name, error) => {
  if (error) {
    failed += 1;
    results.push({ name, ok: false, error: error.message });
    console.error(`FAIL  ${name}`);
    console.error(`      ${error.message}`);
    return;
  }

  passed += 1;
  results.push({ name, ok: true });
  console.log(`PASS  ${name}`);
};

const test = async (name, fn) => {
  try {
    await fn();
    record(name);
  } catch (error) {
    record(name, error);
  }
};

const api = async (
  path,
  { method = "GET", token, body, rawBody, headers = {} } = {}
) => {
  const requestHeaders = { ...headers };
  let requestBody;

  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  if (rawBody !== undefined) {
    requestBody = rawBody;
  } else if (body instanceof FormData) {
    requestBody = body;
  } else if (body !== undefined) {
    requestHeaders["Content-Type"] = "application/json";
    requestBody = JSON.stringify(body);
  }

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: requestHeaders,
    body: requestBody,
  });

  const text = await response.text();
  let json = null;

  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    // Keep the raw text for assertions that intentionally send invalid JSON.
  }

  return { status: response.status, json, text, headers: response.headers };
};

const expectStatus = (response, status, label) => {
  assert.equal(
    response.status,
    status,
    `${label}: expected ${status}, received ${response.status}: ${response.text}`
  );
};

const expectNoPasswordMaterial = (text) => {
  assert.ok(!text.includes("passwordHash"), "Response exposed passwordHash");
  assert.ok(!text.includes("$2b$"), "Response exposed a bcrypt hash");
};

const login = async (email, password) => {
  const response = await api("/auth/login", {
    method: "POST",
    body: { email, password },
  });
  expectStatus(response, 200, "Login");
  return response.json.data;
};

const createImageForm = (field, filename, type = "image/png") => {
  const form = new FormData();
  form.append(field, new Blob([PNG_BUFFER], { type }), filename);
  return form;
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const cleanup = async () => {
  const testEmails = {
    $regex: `^${escapeRegex(PREFIX)}`,
    $options: "i",
  };

  const users = await User.find({ email: testEmails }).select("_id email").lean();
  const userIds = users.map((user) => user._id);

  if (userIds.length > 0) {
    const profiles = await ProviderProfile.find({
      user: { $in: userIds },
    }).lean();

    for (const profile of profiles) {
      if (profile.profilePhoto?.publicId) {
        await deleteImage(profile.profilePhoto.publicId).catch(() => {});
      }

      for (const document of profile.verificationDocuments || []) {
        await deleteDocument(
          document.publicId,
          document.resourceType || "image"
        ).catch(() => {});
      }
    }

    await ProviderProfile.deleteMany({ user: { $in: userIds } });
    await User.deleteMany({ _id: { $in: userIds } });
  }

  return users.length;
};

const computeExpectedStats = async () => {
  const grouped = await ProviderProfile.aggregate([
    { $group: { _id: "$applicationStatus", count: { $sum: 1 } } },
  ]);

  const stats = {
    totalProviders: 0,
    draft: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  };

  for (const item of grouped) {
    if (Object.prototype.hasOwnProperty.call(stats, item._id)) {
      stats[item._id] = item.count;
    }
    stats.totalProviders += item.count;
  }

  const reviewed = stats.approved + stats.rejected;
  const submitted = stats.pending + reviewed;

  return {
    ...stats,
    submitted,
    reviewed,
    approvalRate:
      reviewed === 0 ? null : Math.round((stats.approved / reviewed) * 100),
  };
};

const main = async () => {
  configureDns();
  await connectDB();

  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}/api`;

  const adminEmail = `${PREFIX}.admin@example.com`;
  const providerEmail = `${PREFIX}.provider@example.com`;
  const providerName = "Phase Six Check Provider";
  const queueSearch = "Phase Six Queue";
  let adminToken;
  let providerToken;
  let providerId;
  let applicationId;
  let identityDocumentId;
  let draftApplicationId;

  const passwordHash = await bcrypt.hash(TEST_PASSWORD, BCRYPT_ROUNDS);

  await User.create({
    fullName: "Phase Six Check Admin",
    email: adminEmail,
    passwordHash,
    role: ROLES.ADMIN,
  });

  await test("health endpoint responds", async () => {
    const response = await api("/health");
    expectStatus(response, 200, "Health");
    assert.equal(response.json.success, true);
    assert.match(response.json.message, /Trizen Ventures API is running/);
  });

  await test("CORS allows the configured frontend origin", async () => {
    const response = await fetch(`${baseUrl}/health`, {
      headers: { Origin: TEST_ORIGIN },
    });
    assert.equal(response.headers.get("access-control-allow-origin"), TEST_ORIGIN);
  });

  await test("CORS does not grant access to an unlisted origin", async () => {
    const response = await fetch(`${baseUrl}/health`, {
      headers: { Origin: "https://not-allowed.example" },
    });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("access-control-allow-origin"), null);
  });

  await test("admin can log in and response omits password material", async () => {
    const data = await login(adminEmail, TEST_PASSWORD);
    adminToken = data.token;
    assert.equal(data.user.role, ROLES.ADMIN);
    assert.ok(adminToken);
    expectNoPasswordMaterial(JSON.stringify(data));
  });

  await test("provider registration creates a provider, ignoring role injection", async () => {
    const response = await api("/auth/register", {
      method: "POST",
      body: {
        fullName: providerName,
        email: providerEmail,
        password: TEST_PASSWORD,
        role: ROLES.ADMIN,
      },
    });
    expectStatus(response, 201, "Register provider");
    assert.equal(response.json.data.user.role, ROLES.PROVIDER);
    assert.ok(response.json.data.token);
    providerId = response.json.data.user.id;
    expectNoPasswordMaterial(response.text);

    const profile = await ProviderProfile.findOne({
      user: response.json.data.user.id,
    });
    assert.ok(profile, "Registration should create exactly one provider profile");
  });

  await test("duplicate provider registration is rejected", async () => {
    const response = await api("/auth/register", {
      method: "POST",
      body: {
        fullName: "Duplicate",
        email: providerEmail,
        password: TEST_PASSWORD,
      },
    });
    expectStatus(response, 409, "Duplicate registration");
  });

  await test("wrong password is rejected without revealing account existence", async () => {
    const response = await api("/auth/login", {
      method: "POST",
      body: { email: providerEmail, password: "WrongPassword123" },
    });
    expectStatus(response, 401, "Wrong password");
    assert.equal(response.json.message, "Invalid email or password");
  });

  await test("provider can log in and fetch the current user", async () => {
    const data = await login(providerEmail, TEST_PASSWORD);
    providerToken = data.token;
    assert.equal(data.user.id, providerId);
    assert.equal(data.user.role, ROLES.PROVIDER);
    expectNoPasswordMaterial(JSON.stringify(data));

    const me = await api("/auth/me", { token: providerToken });
    expectStatus(me, 200, "Current user");
    assert.equal(me.json.data.user.email, providerEmail);
    expectNoPasswordMaterial(me.text);
  });

  await test("anonymous and cross-role requests are blocked", async () => {
    const anonymousProfile = await api("/providers/me");
    expectStatus(anonymousProfile, 401, "Anonymous provider profile");

    const adminOnProvider = await api("/providers/me", { token: adminToken });
    expectStatus(adminOnProvider, 403, "Admin on provider route");

    const providerOnAdmin = await api("/admin/stats", { token: providerToken });
    expectStatus(providerOnAdmin, 403, "Provider on admin route");

    const providerOnQueue = await api("/admin/applications", {
      token: providerToken,
    });
    expectStatus(providerOnQueue, 403, "Provider on admin queue");
  });

  await test("new provider profile starts as an incomplete draft", async () => {
    const response = await api("/providers/me", { token: providerToken });
    expectStatus(response, 200, "Get provider profile");
    const profile = response.json.data.profile;
    assert.equal(profile.applicationStatus, APPLICATION_STATUS.DRAFT);
    assert.equal(profile.completionPercent, 0);
    assert.equal(profile.canEdit, true);
    assert.equal(profile.canSubmit, false);
    assert.ok(profile.submitBlockers.length >= 2);
  });

  await test("incomplete application cannot be submitted", async () => {
    const response = await api("/providers/submit", {
      method: "POST",
      token: providerToken,
    });
    expectStatus(response, 400, "Submit incomplete application");
    assert.ok(Array.isArray(response.json.errors));
  });

  await test("invalid profile data is rejected", async () => {
    const response = await api("/providers/profile", {
      method: "PUT",
      token: providerToken,
      body: {
        phone: "123",
        serviceCategories: [],
        skills: [],
        experienceYears: 61,
        serviceLocation: {
          city: "A",
          area: "B",
          state: "C",
          pincode: "abc",
        },
      },
    });
    expectStatus(response, 400, "Invalid profile");
    assert.ok(Array.isArray(response.json.errors));
  });

  await test("valid profile data is saved and completion is recalculated", async () => {
    const response = await api("/providers/profile", {
      method: "PUT",
      token: providerToken,
      body: {
        phone: "+919876543210",
        serviceCategories: ["Cleaning", "Home Repairs"],
        skills: ["Deep cleaning", "Pipe repair"],
        experienceYears: 5,
        serviceLocation: {
          city: "Bengaluru",
          area: "Indiranagar",
          state: "Karnataka",
          pincode: "560038",
        },
      },
    });
    expectStatus(response, 200, "Update profile");
    const profile = response.json.data.profile;
    assert.equal(profile.completionPercent, 75);
    assert.equal(profile.canSubmit, false);
    assert.equal(profile.serviceCategories.length, 2);
  });

  await test("profile photo rejects a non-image file", async () => {
    const form = new FormData();
    form.append("photo", new Blob(["not an image"], { type: "text/plain" }), "notes.txt");
    const response = await api("/providers/photo", {
      method: "POST",
      token: providerToken,
      body: form,
    });
    expectStatus(response, 400, "Wrong photo MIME type");
  });

  await test("profile photo rejects files over 5 MB", async () => {
    const form = new FormData();
    form.append(
      "photo",
      new Blob([Buffer.alloc(5 * 1024 * 1024 + 1)], { type: "image/png" }),
      "too-large.png"
    );
    const response = await api("/providers/photo", {
      method: "POST",
      token: providerToken,
      body: form,
    });
    expectStatus(response, 400, "Oversized photo");
  });

  await test("provider can upload a real Cloudinary profile photo", async () => {
    const form = createImageForm("photo", "phase6-profile.png");
    const response = await api("/providers/photo", {
      method: "POST",
      token: providerToken,
      body: form,
    });
    expectStatus(response, 201, "Upload profile photo");
    const profile = response.json.data.profile;
    assert.ok(profile.profilePhoto?.publicId);
    assert.match(profile.profilePhoto.url, /^https:\/\//);
    assert.equal(profile.completionPercent, 88);
  });

  await test("document upload rejects invalid MIME types and doc types", async () => {
    const wrongMime = new FormData();
    wrongMime.append(
      "document",
      new Blob(["not a document"], { type: "text/plain" }),
      "notes.txt"
    );
    wrongMime.append("docType", "identity");
    const mimeResponse = await api("/providers/documents", {
      method: "POST",
      token: providerToken,
      body: wrongMime,
    });
    expectStatus(mimeResponse, 400, "Wrong document MIME type");

    const wrongType = createImageForm("document", "phase6-id.png");
    wrongType.append("docType", "passport");
    const typeResponse = await api("/providers/documents", {
      method: "POST",
      token: providerToken,
      body: wrongType,
    });
    expectStatus(typeResponse, 400, "Invalid document type");
  });

  await test("identity document uploads privately and is readable through a signed URL", async () => {
    const form = createImageForm("document", "phase6-identity.png");
    form.append("docType", "identity");
    const response = await api("/providers/documents", {
      method: "POST",
      token: providerToken,
      body: form,
    });
    expectStatus(response, 201, "Upload identity document");
    const profile = response.json.data.profile;
    assert.equal(profile.documentCount, 1);
    assert.equal(profile.hasIdentityDocument, true);
    assert.equal(profile.completionPercent, 100);

    const document = profile.verificationDocuments[0];
    identityDocumentId = document.id;
    assert.ok(document.url);
    assert.match(document.url, /^https:\/\//);

    const signed = await fetch(document.url);
    assert.equal(signed.status, 200, "Signed Cloudinary URL should be readable");
    assert.match(
      signed.headers.get("content-type") || "",
      /^image\//
    );
  });

  await test("optional certificate can be uploaded and deleted", async () => {
    const form = createImageForm("document", "phase6-certificate.png");
    form.append("docType", "certificate");
    const upload = await api("/providers/documents", {
      method: "POST",
      token: providerToken,
      body: form,
    });
    expectStatus(upload, 201, "Upload certificate");
    const certificate = upload.json.data.profile.verificationDocuments.find(
      (document) => document.docType === "certificate"
    );
    assert.ok(certificate?.id);

    const deletion = await api(`/providers/documents/${certificate.id}`, {
      method: "DELETE",
      token: providerToken,
    });
    expectStatus(deletion, 200, "Delete certificate");
    assert.equal(deletion.json.data.profile.documentCount, 1);
    assert.equal(deletion.json.data.profile.hasIdentityDocument, true);
  });

  await test("completed provider application can be submitted", async () => {
    const status = await api("/providers/status", { token: providerToken });
    expectStatus(status, 200, "Readiness status");
    assert.equal(status.json.data.completionPercent, 100);
    assert.equal(status.json.data.canSubmit, true);
    assert.equal(status.json.data.hasIdentityDocument, true);

    const submission = await api("/providers/submit", {
      method: "POST",
      token: providerToken,
    });
    expectStatus(submission, 200, "Submit application");
    const profile = submission.json.data.profile;
    assert.equal(profile.applicationStatus, APPLICATION_STATUS.PENDING);
    assert.equal(profile.canEdit, false);
    assert.ok(profile.submittedAt);
    applicationId = profile.id;
  });

  await test("pending applications are locked for providers", async () => {
    const edit = await api("/providers/profile", {
      method: "PUT",
      token: providerToken,
      body: {
        phone: "+919876543211",
        serviceCategories: ["Cleaning"],
        skills: ["Deep cleaning"],
        experienceYears: 6,
        serviceLocation: {
          city: "Bengaluru",
          area: "Indiranagar",
          state: "Karnataka",
          pincode: "560038",
        },
      },
    });
    expectStatus(edit, 409, "Edit pending profile");

    const upload = createImageForm("document", "phase6-blocked.png");
    upload.append("docType", "certificate");
    const uploadResponse = await api("/providers/documents", {
      method: "POST",
      token: providerToken,
      body: upload,
    });
    expectStatus(uploadResponse, 409, "Upload while pending");

    const deletion = await api(`/providers/documents/${identityDocumentId}`, {
      method: "DELETE",
      token: providerToken,
    });
    expectStatus(deletion, 409, "Delete while pending");

    const resubmit = await api("/providers/submit", {
      method: "POST",
      token: providerToken,
    });
    expectStatus(resubmit, 409, "Resubmit while pending");
  });

  await test("admin can search the pending application and read its detail", async () => {
    const list = await api(
      `/admin/applications?search=${encodeURIComponent(providerName)}`,
      { token: adminToken }
    );
    expectStatus(list, 200, "Admin search");
    assert.equal(list.json.data.total, 1);
    assert.equal(list.json.data.applications[0].id, applicationId);

    const detail = await api(`/admin/applications/${applicationId}`, {
      token: adminToken,
    });
    expectStatus(detail, 200, "Admin application detail");
    const application = detail.json.data.application;
    assert.equal(application.user.email, providerEmail);
    assert.equal(application.verificationDocuments.length, 1);
    assert.ok(application.verificationDocuments[0].url);
    expectNoPasswordMaterial(detail.text);

    const signed = await fetch(application.verificationDocuments[0].url);
    assert.equal(signed.status, 200, "Admin should be able to read the document");

    const providerBlocked = await api(`/admin/applications/${applicationId}`, {
      token: providerToken,
    });
    expectStatus(providerBlocked, 403, "Provider on admin detail");
  });

  await test("rejection without remarks is rejected by validation", async () => {
    const response = await api(`/admin/applications/${applicationId}/review`, {
      method: "PATCH",
      token: adminToken,
      body: { decision: APPLICATION_STATUS.REJECTED, remarks: "" },
    });
    expectStatus(response, 400, "Reject without remarks");
  });

  await test("admin rejection stores remarks and unlocks editing", async () => {
    const review = await api(`/admin/applications/${applicationId}/review`, {
      method: "PATCH",
      token: adminToken,
      body: {
        decision: APPLICATION_STATUS.REJECTED,
        remarks: "Please upload a clearer identity document.",
      },
    });
    expectStatus(review, 200, "Reject application");
    const application = review.json.data.application;
    assert.equal(application.applicationStatus, APPLICATION_STATUS.REJECTED);
    assert.equal(
      application.rejectionRemarks,
      "Please upload a clearer identity document."
    );
    assert.ok(application.reviewedAt);

    const providerStatus = await api("/providers/status", {
      token: providerToken,
    });
    expectStatus(providerStatus, 200, "Provider rejection status");
    assert.equal(
      providerStatus.json.data.applicationStatus,
      APPLICATION_STATUS.REJECTED
    );
    assert.equal(providerStatus.json.data.canEdit, true);
    assert.equal(
      providerStatus.json.data.rejectionRemarks,
      "Please upload a clearer identity document."
    );
  });

  await test("editing a rejected application returns it to draft and keeps remarks", async () => {
    const response = await api("/providers/profile", {
      method: "PUT",
      token: providerToken,
      body: {
        phone: "+919876543211",
        serviceCategories: ["Cleaning", "Home Repairs"],
        skills: ["Deep cleaning", "Pipe repair"],
        experienceYears: 6,
        serviceLocation: {
          city: "Bengaluru",
          area: "Indiranagar",
          state: "Karnataka",
          pincode: "560038",
        },
      },
    });
    expectStatus(response, 200, "Update rejected profile");
    const profile = response.json.data.profile;
    assert.equal(profile.applicationStatus, APPLICATION_STATUS.DRAFT);
    assert.equal(
      profile.rejectionRemarks,
      "Please upload a clearer identity document."
    );
    assert.equal(profile.canEdit, true);
  });

  await test("rejected application can be resubmitted and clears remarks", async () => {
    const response = await api("/providers/submit", {
      method: "POST",
      token: providerToken,
    });
    expectStatus(response, 200, "Resubmit application");
    const profile = response.json.data.profile;
    assert.equal(profile.applicationStatus, APPLICATION_STATUS.PENDING);
    assert.equal(profile.rejectionRemarks, "");
    assert.ok(profile.submittedAt);
  });

  await test("admin approval finalizes the application", async () => {
    const review = await api(`/admin/applications/${applicationId}/review`, {
      method: "PATCH",
      token: adminToken,
      body: {
        decision: APPLICATION_STATUS.APPROVED,
        remarks: "Approved after review.",
      },
    });
    expectStatus(review, 200, "Approve application");
    const application = review.json.data.application;
    assert.equal(application.applicationStatus, APPLICATION_STATUS.APPROVED);
    assert.equal(application.rejectionRemarks, "");
    assert.ok(application.reviewedAt);

    const providerStatus = await api("/providers/status", {
      token: providerToken,
    });
    expectStatus(providerStatus, 200, "Provider approval status");
    assert.equal(
      providerStatus.json.data.applicationStatus,
      APPLICATION_STATUS.APPROVED
    );
    assert.equal(providerStatus.json.data.canEdit, false);
    assert.equal(providerStatus.json.data.canSubmit, false);
  });

  await test("approved applications are immutable and cannot be reviewed again", async () => {
    const edit = await api("/providers/profile", {
      method: "PUT",
      token: providerToken,
      body: {
        phone: "+919876543211",
        serviceCategories: ["Cleaning"],
        skills: ["Deep cleaning"],
        experienceYears: 6,
        serviceLocation: {
          city: "Bengaluru",
          area: "Indiranagar",
          state: "Karnataka",
          pincode: "560038",
        },
      },
    });
    expectStatus(edit, 409, "Edit approved profile");

    const resubmit = await api("/providers/submit", {
      method: "POST",
      token: providerToken,
    });
    expectStatus(resubmit, 409, "Resubmit approved application");

    const reviewAgain = await api(
      `/admin/applications/${applicationId}/review`,
      {
        method: "PATCH",
        token: adminToken,
        body: { decision: APPLICATION_STATUS.APPROVED },
      }
    );
    expectStatus(reviewAgain, 409, "Review approved application");
  });

  await test("queue fixtures are created for search, filters, and pagination", async () => {
    const specifications = [
      ...Array.from({ length: 5 }, (_, index) => ({
        status: APPLICATION_STATUS.PENDING,
        index: index + 1,
      })),
      ...Array.from({ length: 4 }, (_, index) => ({
        status: APPLICATION_STATUS.APPROVED,
        index: index + 6,
      })),
      ...Array.from({ length: 3 }, (_, index) => ({
        status: APPLICATION_STATUS.REJECTED,
        index: index + 10,
      })),
    ];

    for (const specification of specifications) {
      const user = await User.create({
        fullName: `${queueSearch} ${specification.status} ${specification.index}`,
        email: `${PREFIX}.queue.${specification.index}@example.com`,
        passwordHash,
        role: ROLES.PROVIDER,
      });

      await ProviderProfile.create({
        user: user._id,
        phone: "+919876500000",
        serviceCategories: ["Cleaning"],
        skills: ["Demo fixture"],
        experienceYears: 2,
        serviceLocation: {
          city: "Bengaluru",
          area: "Indiranagar",
          state: "Karnataka",
          pincode: "560038",
        },
        applicationStatus: specification.status,
        submittedAt: new Date(Date.now() - specification.index * 60_000),
        reviewedAt:
          specification.status === APPLICATION_STATUS.PENDING
            ? null
            : new Date(Date.now() - specification.index * 30_000),
        rejectionRemarks:
          specification.status === APPLICATION_STATUS.REJECTED
            ? "Queue fixture rejection"
            : "",
      });
    }

    const draftUser = await User.create({
      fullName: `${queueSearch} Draft Hidden`,
      email: `${PREFIX}.queue.draft@example.com`,
      passwordHash,
      role: ROLES.PROVIDER,
    });

    const draftProfile = await ProviderProfile.create({
      user: draftUser._id,
      applicationStatus: APPLICATION_STATUS.DRAFT,
    });
    draftApplicationId = draftProfile._id.toString();

    assert.equal(
      await ProviderProfile.countDocuments({
        user: draftUser._id,
        applicationStatus: APPLICATION_STATUS.DRAFT,
      }),
      1
    );
  });

  await test("admin queue search returns submitted applications only", async () => {
    const response = await api(
      `/admin/applications?search=${encodeURIComponent(queueSearch)}`,
      { token: adminToken }
    );
    expectStatus(response, 200, "Queue search");
    assert.equal(response.json.data.total, 12);
    assert.equal(response.json.data.page, 1);
    assert.equal(response.json.data.limit, 10);
    assert.equal(response.json.data.applications.length, 10);

    const draft = await api(
      `/admin/applications?search=${encodeURIComponent(
        `${queueSearch} Draft Hidden`
      )}`,
      { token: adminToken }
    );
    expectStatus(draft, 200, "Draft excluded from queue");
    assert.equal(draft.json.data.total, 0);
  });

  await test("admin queue puts pending first and paginates deterministically", async () => {
    const pageOne = await api(
      `/admin/applications?search=${encodeURIComponent(queueSearch)}&page=1&limit=5`,
      { token: adminToken }
    );
    expectStatus(pageOne, 200, "Queue page 1");
    assert.equal(pageOne.json.data.total, 12);
    assert.equal(pageOne.json.data.page, 1);
    assert.equal(pageOne.json.data.limit, 5);
    assert.equal(pageOne.json.data.totalPages, 3);
    assert.equal(pageOne.json.data.applications.length, 5);
    assert.equal(
      pageOne.json.data.applications.every(
        (application) => application.applicationStatus === "pending"
      ),
      true
    );

    const pageTwo = await api(
      `/admin/applications?search=${encodeURIComponent(queueSearch)}&page=2&limit=5`,
      { token: adminToken }
    );
    expectStatus(pageTwo, 200, "Queue page 2");
    assert.equal(pageTwo.json.data.page, 2);
    assert.equal(pageTwo.json.data.applications.length, 5);

    const pageThree = await api(
      `/admin/applications?search=${encodeURIComponent(queueSearch)}&page=3&limit=5`,
      { token: adminToken }
    );
    expectStatus(pageThree, 200, "Queue page 3");
    assert.equal(pageThree.json.data.applications.length, 2);
    assert.equal(
      pageThree.json.data.applications.every(
        (application) => application.applicationStatus === "rejected"
      ),
      true
    );

    const clamped = await api(
      `/admin/applications?search=${encodeURIComponent(queueSearch)}&page=99&limit=5`,
      { token: adminToken }
    );
    expectStatus(clamped, 200, "Queue out-of-range page");
    assert.equal(clamped.json.data.page, 3);
    assert.equal(clamped.json.data.applications.length, 2);
  });

  await test("admin status filters return the expected counts", async () => {
    for (const [status, expected] of [
      ["pending", 5],
      ["approved", 4],
      ["rejected", 3],
    ]) {
      const response = await api(
        `/admin/applications?search=${encodeURIComponent(
          queueSearch
        )}&status=${status}`,
        { token: adminToken }
      );
      expectStatus(response, 200, `Status filter ${status}`);
      assert.equal(response.json.data.total, expected);
      assert.equal(
        response.json.data.applications.every(
          (application) => application.applicationStatus === status
        ),
        true
      );
    }
  });

  await test("admin search matches email and escapes regex characters", async () => {
    const email = `${PREFIX}.queue.1@example.com`;
    const byEmail = await api(
      `/admin/applications?search=${encodeURIComponent(email)}`,
      { token: adminToken }
    );
    expectStatus(byEmail, 200, "Search by email");
    assert.equal(byEmail.json.data.total, 1);
    assert.equal(byEmail.json.data.applications[0].user.email, email);

    const special = await api(
      `/admin/applications?search=${encodeURIComponent("[")}`,
      { token: adminToken }
    );
    expectStatus(special, 200, "Escaped regex search");
    assert.equal(special.json.data.total, 0);
  });

  await test("invalid admin queue queries are rejected", async () => {
    for (const query of [
      "status=draft",
      "page=0",
      "limit=51",
      `search=${"a".repeat(101)}`,
    ]) {
      const response = await api(`/admin/applications?${query}`, {
        token: adminToken,
      });
      expectStatus(response, 400, `Invalid queue query ${query}`);
      assert.equal(response.json.message, "Validation failed");
    }
  });

  await test("draft applications are not readable by id", async () => {
    const response = await api(`/admin/applications/${draftApplicationId}`, {
      token: adminToken,
    });
    expectStatus(response, 404, "Draft application detail");
  });

  await test("dashboard stats match the current database state", async () => {
    const expected = await computeExpectedStats();
    const response = await api("/admin/stats", { token: adminToken });
    expectStatus(response, 200, "Admin stats");
    assert.deepEqual(response.json.data, expected);
    assert.equal(response.json.data.submitted, expected.pending + expected.approved + expected.rejected);
    assert.equal(response.json.data.reviewed, expected.approved + expected.rejected);
  });

  await test("unknown routes, invalid JSON, and invalid ids return consistent errors", async () => {
    const unknown = await api("/does-not-exist");
    expectStatus(unknown, 404, "Unknown route");

    const invalidJson = await api("/auth/login", {
      method: "POST",
      rawBody: "{",
      headers: { "Content-Type": "application/json" },
    });
    expectStatus(invalidJson, 400, "Invalid JSON");
    assert.equal(invalidJson.json.message, "Invalid JSON in request body");

    const invalidId = await api("/admin/applications/not-an-object-id", {
      token: adminToken,
    });
    expectStatus(invalidId, 400, "Invalid ObjectId");
  });

};

const run = async () => {
  let cleanupSummary = null;

  try {
    await main();
  } catch (error) {
    record("Fatal test runner error", error);
  } finally {
    try {
      cleanupSummary = await cleanup();
    } catch (error) {
      console.error("Cleanup failed:", error.message);
      failed += 1;
    }

    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }

    await mongoose.disconnect().catch(() => {});
  }

  console.log("");
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  if (cleanupSummary !== null) {
    console.log(`Disposable test users removed: ${cleanupSummary}`);
  }

  if (failed > 0) {
    console.error("Failed checks:");
    for (const result of results.filter((item) => !item.ok)) {
      console.error(`- ${result.name}: ${result.error}`);
    }
    process.exitCode = 1;
  }
};

run();
