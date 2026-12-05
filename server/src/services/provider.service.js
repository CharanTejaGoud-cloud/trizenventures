import ProviderProfile from "../models/providerProfile.model.js";
import { ApiError } from "../utils/apiError.js";
import {
  APPLICATION_STATUS,
  IDENTITY_DOCUMENT_TYPE,
} from "../utils/constants.js";
import {
  deleteDocument,
  deleteImage,
  getSignedDocumentUrl,
  uploadDocumentBuffer,
  uploadImageBuffer,
} from "./cloudinary.service.js";

const EDITABLE_STATUSES = [
  APPLICATION_STATUS.DRAFT,
  APPLICATION_STATUS.REJECTED,
];
const MAX_VERIFICATION_DOCUMENTS = 10;

const getOrCreateProfile = async (userId) => {
  let profile = await ProviderProfile.findOne({ user: userId });

  if (!profile) {
    profile = await ProviderProfile.create({ user: userId });
  }

  return profile;
};

const assertEditable = (profile) => {
  if (!EDITABLE_STATUSES.includes(profile.applicationStatus)) {
    throw new ApiError(
      409,
      profile.applicationStatus === APPLICATION_STATUS.PENDING
        ? "Your application is under review and cannot be edited"
        : "An approved profile cannot be edited"
    );
  }
};

// Any edit to a rejected application returns it to draft. The admin's remarks
// remain available until the provider submits the next version.
const resetRejectedToDraft = (profile) => {
  if (profile.applicationStatus === APPLICATION_STATUS.REJECTED) {
    profile.applicationStatus = APPLICATION_STATUS.DRAFT;
  }
};

const hasIdentityDocument = (profile) =>
  profile.verificationDocuments.some(
    (document) => document.docType === IDENTITY_DOCUMENT_TYPE
  );

const getSubmitBlockers = (profile) => {
  const blockers = [];

  if (profile.getCompletionPercent() < 100) {
    blockers.push("Complete every profile field and upload a profile photo.");
  }

  if (!hasIdentityDocument(profile)) {
    blockers.push("Upload at least one identity document.");
  }

  if (!EDITABLE_STATUSES.includes(profile.applicationStatus)) {
    blockers.push(
      profile.applicationStatus === APPLICATION_STATUS.PENDING
        ? "Your application is already under review."
        : "An approved application cannot be resubmitted."
    );
  }

  return blockers;
};

const fileMeta = (file) =>
  file
    ? {
        publicId: file.publicId,
        url: file.url,
        originalName: file.originalName,
        mimeType: file.mimeType,
        bytes: file.bytes,
        uploadedAt: file.uploadedAt,
      }
    : null;

const serializeDocument = (document) => {
  let url = "";

  try {
    url = getSignedDocumentUrl({
      publicId: document.publicId,
      resourceType: document.resourceType,
      format: document.format,
    });
  } catch (error) {
    // A signing problem should not make the whole application unreadable.
    console.error("Could not sign verification document URL:", error.message);
  }

  return {
    id: document._id.toString(),
    docType: document.docType,
    originalName: document.originalName,
    mimeType: document.mimeType,
    bytes: document.bytes,
    uploadedAt: document.uploadedAt,
    url,
  };
};

export const serializeProfile = (profile) => {
  const submitBlockers = getSubmitBlockers(profile);

  return {
    id: profile._id.toString(),
    phone: profile.phone,
    profilePhoto: fileMeta(profile.profilePhoto),
    serviceCategories: profile.serviceCategories,
    skills: profile.skills,
    experienceYears: profile.experienceYears,
    serviceLocation: profile.serviceLocation,
    verificationDocuments: profile.verificationDocuments.map(serializeDocument),
    documentCount: profile.verificationDocuments.length,
    hasIdentityDocument: hasIdentityDocument(profile),
    applicationStatus: profile.applicationStatus,
    rejectionRemarks: profile.rejectionRemarks,
    completionPercent: profile.getCompletionPercent(),
    submittedAt: profile.submittedAt,
    reviewedAt: profile.reviewedAt,
    canEdit: EDITABLE_STATUSES.includes(profile.applicationStatus),
    canSubmit:
      EDITABLE_STATUSES.includes(profile.applicationStatus) &&
      submitBlockers.length === 0,
    submitBlockers,
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
  };
};

export const getMyProfile = async (userId) => {
  const profile = await getOrCreateProfile(userId);
  return serializeProfile(profile);
};

export const updateProfile = async (userId, payload) => {
  const profile = await getOrCreateProfile(userId);
  assertEditable(profile);

  profile.phone = payload.phone;
  profile.serviceCategories = payload.serviceCategories;
  profile.skills = payload.skills;
  profile.experienceYears = payload.experienceYears;
  profile.serviceLocation = payload.serviceLocation;

  resetRejectedToDraft(profile);

  await profile.save();
  return serializeProfile(profile);
};

export const saveProfilePhoto = async (userId, file) => {
  if (!file?.buffer?.length) {
    throw new ApiError(400, "Please select an image to upload");
  }

  const profile = await getOrCreateProfile(userId);
  assertEditable(profile);

  const oldPublicId = profile.profilePhoto?.publicId;
  const uploaded = await uploadImageBuffer(file.buffer, {
    folder: "trizen-ventures/profile-photos",
  });

  profile.profilePhoto = {
    publicId: uploaded.public_id,
    url: uploaded.secure_url,
    originalName: file.originalname,
    mimeType: file.mimetype,
    bytes: file.size,
    uploadedAt: new Date(),
  };
  resetRejectedToDraft(profile);

  try {
    await profile.save();
  } catch (error) {
    // Roll back the new Cloudinary asset if the database write fails.
    await deleteImage(uploaded.public_id).catch(() => {});
    throw error;
  }

  if (oldPublicId) {
    await deleteImage(oldPublicId).catch((error) => {
      console.error("Could not remove old profile photo:", error.message);
    });
  }

  return serializeProfile(profile);
};

export const saveVerificationDocument = async (userId, file, docType) => {
  if (!file?.buffer?.length) {
    throw new ApiError(400, "Please select a document to upload");
  }

  const profile = await getOrCreateProfile(userId);
  assertEditable(profile);

  if (profile.verificationDocuments.length >= MAX_VERIFICATION_DOCUMENTS) {
    throw new ApiError(
      400,
      `You can upload up to ${MAX_VERIFICATION_DOCUMENTS} verification documents`
    );
  }

  const uploaded = await uploadDocumentBuffer(file.buffer, {
    folder: "trizen-ventures/verification-documents",
  });

  profile.verificationDocuments.push({
    docType,
    publicId: uploaded.public_id,
    resourceType: uploaded.resource_type || "image",
    format: uploaded.format || "",
    originalName: file.originalname,
    mimeType: file.mimetype,
    bytes: uploaded.bytes || file.size,
    uploadedAt: new Date(),
  });
  resetRejectedToDraft(profile);

  try {
    await profile.save();
  } catch (error) {
    // Do not leave a private Cloudinary asset without a database record.
    await deleteDocument(
      uploaded.public_id,
      uploaded.resource_type || "image"
    ).catch(() => {});
    throw error;
  }

  return serializeProfile(profile);
};

export const deleteVerificationDocument = async (userId, documentId) => {
  const profile = await getOrCreateProfile(userId);
  assertEditable(profile);

  const document = profile.verificationDocuments.find(
    (item) => item._id.toString() === documentId
  );

  if (!document) {
    throw new ApiError(404, "Verification document not found");
  }

  profile.verificationDocuments.pull(document._id);
  resetRejectedToDraft(profile);
  await profile.save();

  // The database is the source of truth. If Cloudinary cleanup fails, log it
  // and keep the application usable rather than restoring a broken record.
  await deleteDocument(document.publicId, document.resourceType).catch(
    (error) => {
      console.error("Could not remove verification document:", error.message);
    }
  );

  return serializeProfile(profile);
};

export const submitApplication = async (userId) => {
  const profile = await getOrCreateProfile(userId);

  if (!EDITABLE_STATUSES.includes(profile.applicationStatus)) {
    throw new ApiError(
      409,
      profile.applicationStatus === APPLICATION_STATUS.PENDING
        ? "Your application is already under review"
        : "An approved application cannot be resubmitted"
    );
  }

  const blockers = getSubmitBlockers(profile);

  if (blockers.length > 0) {
    throw new ApiError(
      400,
      "Your application is not ready to submit",
      blockers.map((message) => ({ field: "application", message }))
    );
  }

  profile.applicationStatus = APPLICATION_STATUS.PENDING;
  profile.submittedAt = new Date();
  profile.reviewedAt = null;
  profile.reviewedBy = null;
  profile.rejectionRemarks = "";

  await profile.save();
  return serializeProfile(profile);
};

export const getApplicationStatus = async (userId) => {
  const profile = await getOrCreateProfile(userId);
  const blockers = getSubmitBlockers(profile);

  return {
    applicationStatus: profile.applicationStatus,
    completionPercent: profile.getCompletionPercent(),
    rejectionRemarks: profile.rejectionRemarks,
    submittedAt: profile.submittedAt,
    reviewedAt: profile.reviewedAt,
    canEdit: EDITABLE_STATUSES.includes(profile.applicationStatus),
    canSubmit:
      EDITABLE_STATUSES.includes(profile.applicationStatus) &&
      blockers.length === 0,
    submitBlockers: blockers,
    documentCount: profile.verificationDocuments.length,
    hasIdentityDocument: hasIdentityDocument(profile),
  };
};
