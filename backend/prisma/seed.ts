import "dotenv/config";
import ApplicationService from "../src/modules/Applications/services/application.service";

/**
 * Prisma seed entry point. `prisma db seed` runs this after migrations, and
 * `npm run prisma:seed` can re-run it whenever the developer registry changes.
 */
ApplicationService.seedRegistry()
  .then(({ count }) => {
    console.log(`Application registry seeded (${count} entries).`);
  })
  .catch((error) => {
    console.error("Failed to seed application registry:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    const { default: prisma } = await import("../src/core/config/prisma");
    await prisma.$disconnect();
  });
