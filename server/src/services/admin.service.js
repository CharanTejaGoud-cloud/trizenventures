import ProviderProfile from "../models/providerProfile.model.js";
import { ApiError } from "../utils/apiError.js";
import { APPLICATION_STATUS } from "../utils/constants.js";
import { serializeProfile } from "./provider.service.js";

const SUBMITTED_STATUSES = [
  APPLICATION_STATUS.PENDING,
  APPLICATION_STATUS.APPROVED,
  APPLICATION_STATUS.REJECTED,
];
const STATUS_ORDER = {
  [APPLICATION_STATUS.PENDING]: 0,
  [APPLICATION_STATUS.APPROVED]: 1,
  [APPLICATION_STATUS.REJECTED]: 2,
};

const userSummary = (profile) => ({
  id: profile.user?._id?.toString() || null,
  fullName: profile.user?.fullName || "",
  email: profile.user?.email || "",
  createdAt: profile.user?.createdAt || null,
});

const photoSummary = (profile) =>
  profile.profilePhoto
    ? {
        url: profile.profilePhoto.url,
        originalName: profile.profilePhoto.originalName,
        bytes: profile.profilePhoto.bytes,
        uploadedAt: profile.profilePhoto.uploadedAt,
      }
    : null;

const toApplicationSummary = (profile) => ({
  id: profile._id.toString(),
  applicationStatus: profile.applicationStatus,
  completionPercent: profile.getCompletionPercent(),
  submittedAt: profile.submittedAt,
  reviewedAt: profile.reviewedAt,
  rejectionRemarks: profile.rejectionRemarks,
  user: userSummary(profile),
  profilePhoto: photoSummary(profile),
  serviceCategories: profile.serviceCategories,
  skills: profile.skills,
  experienceYears: profile.experienceYears,
  serviceLocation: profile.serviceLocation,
  documentCount: profile.verificationDocuments.length,
  hasIdentityDocument: profile.verificationDocuments.some(
    (document) => document.docType === "identity"
  ),
});

const toApplicationDetail = (profile) => ({
  ...serializeProfile(profile),
  user: userSummary(profile),
});

const findApplication = async (applicationId) => {
  const profile = await ProviderProfile.findById(applicationId).populate(
    "user",
    "fullName email createdAt"
  );

  if (!profile) {
    throw new ApiError(404, "Application not found");
  }

  if (profile.applicationStatus === APPLICATION_STATUS.DRAFT) {
    throw new ApiError(404, "This application has not been submitted");
  }

  return profile;
};

export const listApplications = async (status) => {
  if (status && !SUBMITTED_STATUSES.includes(status)) {
    throw new ApiError(400, "Invalid application status filter");
  }

  const profiles = await ProviderProfile.find({
    applicationStatus: status || { $in: SUBMITTED_STATUSES },
  })
    .populate("user", "fullName email createdAt")
    .sort({ submittedAt: -1, updatedAt: -1 })
    .limit(100);

  // Pending applications stay at the top of the queue, followed by reviewed
  // applications. Phase 5 will replace this with database pagination and search.
  profiles.sort((a, b) => {
    const statusDifference =
      STATUS_ORDER[a.applicationStatus] - STATUS_ORDER[b.applicationStatus];
    if (statusDifference !== 0) return statusDifference;

    const aDate = a.submittedAt || a.updatedAt;
    const bDate = b.submittedAt || b.updatedAt;
    return new Date(bDate) - new Date(aDate);
  });

  return {
    applications: profiles.map(toApplicationSummary),
    total: profiles.length,
  };
};

export const getApplicationById = async (applicationId) => {
  const profile = await findApplication(applicationId);
  return toApplicationDetail(profile);
};

export const reviewApplication = async (
  applicationId,
  adminId,
  { decision, remarks }
) => {
  const profile = await ProviderProfile.findById(applicationId).populate(
    "user",
    "fullName email createdAt"
  );

  if (!profile) {
    throw new ApiError(404, "Application not found");
  }

  if (profile.applicationStatus !== APPLICATION_STATUS.PENDING) {
    throw new ApiError(
      409,
      "Only pending applications can be reviewed"
    );
  }

  profile.applicationStatus = decision;
  profile.rejectionRemarks =
    decision === APPLICATION_STATUS.REJECTED ? remarks : "";
  profile.reviewedAt = new Date();
  profile.reviewedBy = adminId;

  await profile.save();
  return toApplicationDetail(profile);
};

export const getStats = async () => {
  const grouped = await ProviderProfile.aggregate([
    {
      $group: {
        _id: "$applicationStatus",
        count: { $sum: 1 },
      },
    },
  ]);

  const stats = {
    totalProviders: 0,
    draft: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  };

  grouped.forEach((item) => {
    if (Object.prototype.hasOwnProperty.call(stats, item._id)) {
      stats[item._id] = item.count;
    }
    stats.totalProviders += item.count;
  });

  return stats;
};
