import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.routes.js";
import providerRoutes from "./routes/provider.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import { notFound, errorHandler } from "./middleware/error.js";

const app = express();

const allowedOrigins = (
  process.env.FRONTEND_URL || "http://localhost:5173"
)
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""))
  .filter(Boolean);

// Reads JSON request bodies into req.body
app.use(express.json());

// Allows the React app to call this API. FRONTEND_URL accepts a comma-separated
// list so local development, Vercel production, and preview URLs can coexist.
app.use(
  cors({
    origin(origin, callback) {
      // Requests without an Origin header include health checks and server-to-
      // server calls. Browsers always send Origin for cross-site API requests.
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      // Return no CORS headers for an unlisted origin; the browser blocks the
      // response even though the Express route may have executed.
      return callback(null, false);
    },
    credentials: true,
  })
);

// Health check - a simple "is the server alive?" endpoint.
app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Trizen Ventures API is running",
    data: null,
  });
});

// Feature routes
app.use("/api/auth", authRoutes);
app.use("/api/providers", providerRoutes);
app.use("/api/admin", adminRoutes);

// 404 for unknown routes, then the central error handler.
// These must be registered after all other routes.
app.use(notFound);
app.use(errorHandler);

export default app;
