import app from "./src/app.js";
import env from "./src/config/env.js";
import { connectDB, disconnectDB } from "./src/config/db.js";

const port = env.PORT || 4000;
console.log(port);

let server;
const startServer = async () => {
  try {
    await connectDB();
    server = app.listen(port, () => {
      console.log(`Server is running on port ${port}`);
    });
  } catch (error) {
    console.error("Error starting server:", error);
    process.exit(1);
  }
};

startServer();

const gracefulShutdown = async (signal) => {
  console.log(`\n${signal} received — shutting down gracefully...`);

  if (server) {
    server.close(async () => {
      console.log("🔌 HTTP server closed");
      await disconnectDB();
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
};

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

process.on("unhandledRejection", (reason) => {
  console.error("🔥 Unhandled Promise Rejection:", reason);
  process.exit(1);
});

process.on("uncaughtException", (error) => {
  console.error("🔥 Uncaught Exception:", error);
  process.exit(1);
});
