import ProviderProfile from "../models/providerProfile.model.js";
import User from "../models/user.model.js";
import { ApiError } from "../utils/apiError.js";
import { APPLICATION_STATUS } from "../utils/constants.js";
import { serializeProfile } from "./provider.service.js";

const SUBMITTED_STATUSES = [
  APPLICATION_STATUS.PENDING,
  APPLICATION_STATUS.APPROVED,
  APPLICATION_STATUS.REJECTED,
];

const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const findMatchingUserIds = async (search) => {
  const expression = new RegExp(escapeRegex(search), "i");
  const users = await User.find({
    $or: [{ fullName: expression }, { email: expression }],
  })
    .select("_id")
    .lean();

  return users.map((user) => user._id);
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

export const listApplications = async ({
  status,
  search = "",
  page = 1,
  limit = 10,
}) => {
  const match = {
    applicationStatus: status || { $in: SUBMITTED_STATUSES },
  };

  if (search) {
    const userIds = await findMatchingUserIds(search);

    if (userIds.length === 0) {
      return {
        applications: [],
        total: 0,
        page: 1,
        limit,
        totalPages: 1,
      };
    }

    match.user = { $in: userIds };
  }

  const total = await ProviderProfile.countDocuments(match);
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);

  // Pending applications stay at the top of the queue. Sorting happens in
  // MongoDB so pagination remains stable across pages.
  const pageIds = await ProviderProfile.aggregate([
    { $match: match },
    {
      $addFields: {
        queueRank: {
          $switch: {
            branches: [
              {
                case: { $eq: ["$applicationStatus", APPLICATION_STATUS.PENDING] },
                then: 0,
              },
              {
                case: {
                  $eq: ["$applicationStatus", APPLICATION_STATUS.APPROVED],
                },
                then: 1,
              },
              {
                case: {
                  $eq: ["$applicationStatus", APPLICATION_STATUS.REJECTED],
                },
                then: 2,
              },
            ],
            default: 3,
          },
        },
      },
    },
    { $sort: { queueRank: 1, submittedAt: -1, updatedAt: -1, _id: -1 } },
    { $skip: (safePage - 1) * limit },
    { $limit: limit },
    { $project: { _id: 1 } },
  ]);

  const profiles = await ProviderProfile.find({
    _id: { $in: pageIds.map((item) => item._id) },
  }).populate("user", "fullName email createdAt");

  const profilesById = new Map(
    profiles.map((profile) => [profile._id.toString(), profile])
  );

  return {
    applications: pageIds
      .map((item) => profilesById.get(item._id.toString()))
      .filter(Boolean)
      .map(toApplicationSummary),
    total,
    page: safePage,
    limit,
    totalPages,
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
