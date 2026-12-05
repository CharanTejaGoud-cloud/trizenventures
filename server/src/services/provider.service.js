import ProviderProfile from "../models/providerProfile.model.js";
import { ApiError } from "../utils/apiError.js";
import { APPLICATION_STATUS } from "../utils/constants.js";
import {
  deleteImage,
  uploadImageBuffer,
} from "./cloudinary.service.js";

const EDITABLE_STATUSES = [
  APPLICATION_STATUS.DRAFT,
  APPLICATION_STATUS.REJECTED,
];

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

const serializeProfile = (profile) => ({
  id: profile._id.toString(),
  phone: profile.phone,
  profilePhoto: fileMeta(profile.profilePhoto),
  serviceCategories: profile.serviceCategories,
  skills: profile.skills,
  experienceYears: profile.experienceYears,
  serviceLocation: profile.serviceLocation,
  applicationStatus: profile.applicationStatus,
  rejectionRemarks: profile.rejectionRemarks,
  completionPercent: profile.getCompletionPercent(),
  submittedAt: profile.submittedAt,
  reviewedAt: profile.reviewedAt,
  canEdit: EDITABLE_STATUSES.includes(profile.applicationStatus),
  createdAt: profile.createdAt,
  updatedAt: profile.updatedAt,
});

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

  // Editing a rejected application puts it back into draft.
  // Remarks stay visible until the provider resubmits.
  if (profile.applicationStatus === APPLICATION_STATUS.REJECTED) {
    profile.applicationStatus = APPLICATION_STATUS.DRAFT;
  }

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

export const getApplicationStatus = async (userId) => {
  const profile = await getOrCreateProfile(userId);

  return {
    applicationStatus: profile.applicationStatus,
    completionPercent: profile.getCompletionPercent(),
    rejectionRemarks: profile.rejectionRemarks,
    submittedAt: profile.submittedAt,
    reviewedAt: profile.reviewedAt,
    canEdit: EDITABLE_STATUSES.includes(profile.applicationStatus),
  };
};
