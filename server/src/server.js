import "dotenv/config";
import app from "./app.js";
import { connectDB } from "./config/db.js";
import { configureDns } from "./config/dns.js";

// Apply the optional local DNS override before opening the database connection.
configureDns();

const PORT = process.env.PORT || 5050;

// Fail fast with a clear message instead of crashing later with a vague error.
const assertRequiredEnv = () => {
  const required = ["MONGODB_URI", "JWT_SECRET"];
  const missing = required.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    console.error(
      `Missing required environment variables: ${missing.join(", ")}. ` +
        "Check server/.env against server/.env.example."
    );
    process.exit(1);
  }
};

const start = async () => {
  assertRequiredEnv();
  await connectDB();

  const server = app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });

  // Give a clear message if the port is already taken (common on Windows).
  server.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
      console.error(
        `Port ${PORT} is already in use. Change PORT in server/.env and the Vite proxy target.`
      );
      process.exit(1);
    }
    throw error;
  });
};

start().catch((error) => {
  console.error("Failed to start server:", error.message);
  process.exit(1);
});
