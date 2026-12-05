import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { connectDB } from "../config/db.js";
import { configureDns } from "../config/dns.js";
import User from "../models/user.model.js";
import { BCRYPT_ROUNDS, ROLES } from "../utils/constants.js";

configureDns();

// Creates the first administrator from environment variables.
// This is intentionally a CLI script, never a public API endpoint.
const seedAdmin = async () => {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error(
      "Set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env before seeding."
    );
  }

  if (password.length < 8) {
    throw new Error("ADMIN_PASSWORD must be at least 8 characters.");
  }

  await connectDB();

  const existing = await User.findOne({ email });

  if (existing) {
    if (existing.role === ROLES.ADMIN) {
      console.log(`Admin already exists for ${email}. Nothing to do.`);
    } else {
      throw new Error(
        `${email} already belongs to a provider account. Use a different ADMIN_EMAIL.`
      );
    }
  } else {
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

    await User.create({
      fullName: "Trizen Ventures Admin",
      email,
      passwordHash,
      role: ROLES.ADMIN,
    });

    console.log(`Admin created for ${email}.`);
  }

  await mongoose.disconnect();
};

seedAdmin()
  .then(() => process.exit(0))
  .catch(async (error) => {
    console.error("Admin seed failed:", error.message);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  });
