import express from "express";
import cors from "cors";

const app = express();

// Middleware: reads JSON from incoming requests and puts it on req.body
app.use(express.json());

// Middleware: allows our React frontend (different port) to call this API.
// credentials: true lets cookies/auth headers be sent if we need them later.
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  })
);

// Health check route - a simple "is the server alive?" endpoint.
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Trizen Ventures API is running",
  });
});

export default app;
