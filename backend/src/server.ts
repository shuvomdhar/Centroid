import dotenv from "dotenv";
import { createApp } from "@core/app";
import prisma from "@core/config/prisma";

dotenv.config();

const app = createApp();

const PORT: number = process.env.PORT ? parseInt(process.env.PORT) : 5000;
const HOST: string = process.env.HOST || "0.0.0.0";

const server = app.listen(PORT, HOST, () => {
  console.log(`Centroid API running on http://${HOST}:${PORT}`);
});

// Keep-alive must exceed the load balancer idle timeout, and
// headersTimeout must exceed keepAliveTimeout (Node requirement).
server.keepAliveTimeout = 65000;
server.headersTimeout = 66000;

const shutdown = async (signal: string) => {
  console.log(`${signal} received, shutting down gracefully...`);

  server.close(async () => {
    await prisma.$disconnect();
    console.log("Prisma disconnected, HTTP server closed");
    process.exit(0);
  });

  setTimeout(() => {
    console.error("Forced shutdown after timeout");
    process.exit(1);
  }, 10000);
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.once("SIGUSR2", async () => {
  await prisma.$disconnect();
  process.kill(process.pid, "SIGUSR2");
});
