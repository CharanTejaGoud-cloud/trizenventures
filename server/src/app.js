import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.routes.js";
import providerRoutes from "./routes/provider.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import { notFound, errorHandler } from "./middleware/error.js";

const app = express();

// Reads JSON request bodies into req.body
app.use(express.json());

// Allows the React app to call this API.
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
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
