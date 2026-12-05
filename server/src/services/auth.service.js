import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import ProviderProfile from "../models/providerProfile.model.js";
import { ApiError } from "../utils/apiError.js";
import {
  BCRYPT_ROUNDS,
  JWT_EXPIRES_IN,
  ROLES,
} from "../utils/constants.js";

// Never send the password hash or internal Mongoose fields to the client.
const toPublicUser = (user) => ({
  id: user._id.toString(),
  fullName: user.fullName,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
});

const signToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured on the server");
  }

  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
};

export const registerProvider = async ({ fullName, email, password }) => {
  const existing = await User.exists({ email });
  if (existing) {
    throw new ApiError(409, "An account with this email already exists");
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  // Role is forced here regardless of what the client sent.
  const user = await User.create({
    fullName,
    email,
    passwordHash,
    role: ROLES.PROVIDER,
  });

  try {
    await ProviderProfile.create({ user: user._id });
  } catch (error) {
    // Roll back the account so we never leave a user without a profile.
    await User.findByIdAndDelete(user._id);
    throw error;
  }

  return {
    token: signToken(user),
    user: toPublicUser(user),
  };
};

export const loginUser = async ({ email, password }) => {
  // passwordHash is select:false, so it must be requested explicitly.
  const user = await User.findOne({ email }).select("+passwordHash");

  // Use the same message for unknown email and wrong password so attackers
  // cannot discover which emails exist.
  if (!user?.passwordHash) {
    throw new ApiError(401, "Invalid email or password");
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    throw new ApiError(401, "Invalid email or password");
  }

  return {
    token: signToken(user),
    user: toPublicUser(user),
  };
};

export const getCurrentUser = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const profile =
    user.role === ROLES.PROVIDER
      ? await ProviderProfile.findOne({ user: user._id })
      : null;

  return {
    user: toPublicUser(user),
    profile: profile
      ? {
          id: profile._id.toString(),
          applicationStatus: profile.applicationStatus,
          completionPercent: profile.getCompletionPercent(),
          rejectionRemarks: profile.rejectionRemarks,
        }
      : null,
  };
};
