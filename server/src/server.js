import "dotenv/config";
import app from "./app.js";

const PORT = process.env.PORT || 5050;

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
