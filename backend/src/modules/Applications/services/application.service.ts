import prisma from "@core/config/prisma";
import { buildPaginationMeta, getPaginationWindow } from "@shared/pagination/pagination";
import type { PaginatedData } from "@shared/types/api.types";
import AppErrorHandler from "@utils/handlers/appError.handlers";
import { BUILT_IN_APPLICATIONS } from "../registry";

const applicationSelect = {
  key: true,
  label: true,
  description: true,
  route: true,
  iconKey: true,
  status: true,
  displayOrder: true,
} as const;

export interface ApplicationDTO {
  key: string;
  label: string;
  description: string;
  route: string;
  iconKey: string;
  status: "available" | "coming_soon" | "disabled";
  displayOrder: number;
}

export default class ApplicationService {
  /** Lists approved registry entries; disabled entries are hidden. */
  static async list(
    page: number,
    pageSize: number
  ): Promise<PaginatedData<ApplicationDTO>> {
    const where = { status: { not: "disabled" as const } };

    const [total, rows] = await Promise.all([
      prisma.application.count({ where }),
      prisma.application.findMany({
        where,
        select: applicationSelect,
        orderBy: [{ displayOrder: "asc" }, { label: "asc" }],
        ...getPaginationWindow(page, pageSize),
      }),
    ]);

    return {
      items: rows,
      pagination: buildPaginationMeta(page, pageSize, total),
    };
  }

  /** Returns one approved entry by its stable key. */
  static async getByKey(key: string): Promise<ApplicationDTO> {
    const application = await prisma.application.findFirst({
      where: { key, status: { not: "disabled" as const } },
      select: applicationSelect,
    });

    if (!application) {
      throw new AppErrorHandler(
        "Application not found",
        404,
        "APPLICATION_NOT_FOUND"
      );
    }

    return application;
  }

  /**
   * Developer-only helper: syncs the database registry with the code-defined
   * list. This is called by the seed script and tests, never by an HTTP route.
   */
  static async seedRegistry(): Promise<{ count: number }> {
    const keys = BUILT_IN_APPLICATIONS.map((app) => app.key);

    await prisma.$transaction(async (tx) => {
      for (const app of BUILT_IN_APPLICATIONS) {
        await tx.application.upsert({
          where: { key: app.key },
          create: app,
          update: app,
        });
      }

      // Drop entries that developers no longer approve.
      await tx.application.deleteMany({ where: { key: { notIn: keys } } });
    });

    return { count: BUILT_IN_APPLICATIONS.length };
  }
}
