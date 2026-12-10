
import "dotenv/config";

import http from "node:http";
import { app } from "./src/app.js";
import connectDB from "./src/database/dbConnection.js";
import { ENV } from "./src/config/envConfig.js";

const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || "0.0.0.0";

let server;
let isShuttingDown = false;

/**
 * Start HTTP server
 */
const startServer = async () => {
  try {  
    // 1. Connect to MongoDB
    await connectDB();

    console.log("MongoDB connected successfully");
console.log("HOST",process.env.HOST);

    // 2. Create HTTP server
    server = http.createServer(app);

    // 3. Handle server errors
    server.on("error", (error) => {
      console.error("HTTP Server Error:", error);

      if (!isShuttingDown) {
        process.exit(1);
      }
    });

    // 4. Start listening
    server.listen(PORT, HOST, () => {
      console.log(`
========================================
 Server Started Successfully
========================================
 Environment : ${ENV.NODE_ENV || "development"}
 Host        : ${HOST}
 Port        : ${PORT}
 URL         : http://localhost:${PORT}
========================================
      `);
    });

  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

/**
 * Graceful shutdown
 */
const gracefulShutdown = async (signal) => {
  if (isShuttingDown) return;

  isShuttingDown = true;

  console.log(`\n${signal} received. Shutting down server...`);

  if (!server || !server.listening) {
    process.exit(0);
  }

  server.close(async (error) => {
    if (error) {
      console.error("Error closing HTTP server:", error);
      process.exit(1);
    }

    try {
      console.log("HTTP server closed successfully");

      // Close MongoDB connection
      const mongoose = await import("mongoose");
      await mongoose.default.connection.close();

      console.log("MongoDB connection closed");

      process.exit(0);
    } catch (shutdownError) {
      console.error("Graceful shutdown failed:", shutdownError);
      process.exit(1);
    }
  });
};

/**
 * Process-level error handling
 */
process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error);
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Promise Rejection:", reason);
  process.exit(1);
});

/**
 * Shutdown signals
 */
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

// Start application
startServer();
