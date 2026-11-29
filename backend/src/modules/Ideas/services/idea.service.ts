import prisma from "@core/config/prisma";
import { getPaginationWindow, paginate } from "@shared/pagination/pagination";
import type { PaginatedData } from "@shared/types/api.types";
import AppErrorHandler from "@utils/handlers/appError.handlers";
import type {
  CreateIdeaInput,
  IdeaListQuery,
  MoveIdeaInput,
  UpdateIdeaInput,
} from "../validators/idea.validator";

const ideaSelect = {
  id: true,
  title: true,
  description: true,
  descriptionText: true,
  boardStatus: true,
  status: true,
  position: true,
  createdAt: true,
  updatedAt: true,
} as const;

export interface IdeaDTO {
  id: number;
  title: string;
  description: string;
  descriptionText: string;
  boardStatus: "planned" | "in_progress" | "feature_request" | "completed";
  status: "active" | "archived";
  position: number;
  createdAt: Date;
  updatedAt: Date;
}

function notFound(): AppErrorHandler {
  return new AppErrorHandler("Idea not found", 404, "IDEA_NOT_FOUND");
}

export default class IdeaService {
  /** Lists only the acting user's ideas, ordered for the board columns. */
  static async list(
    userId: number,
    query: IdeaListQuery
  ): Promise<PaginatedData<IdeaDTO>> {
    const { page, pageSize, status, boardStatus, search } = query;

    const where = {
      userId,
      status,
      ...(boardStatus ? { boardStatus } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: "insensitive" as const } },
              {
                descriptionText: {
                  contains: search,
                  mode: "insensitive" as const,
                },
              },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      prisma.idea.count({ where }),
      prisma.idea.findMany({
        where,
        select: ideaSelect,
        orderBy: [{ position: "asc" }, { createdAt: "desc" }, { id: "desc" }],
        ...getPaginationWindow(page, pageSize),
      }),
    ]);

    return paginate(items, page, pageSize, total);
  }

  static async create(userId: number, input: CreateIdeaInput): Promise<IdeaDTO> {
    return prisma.idea.create({
      data: { ...input, userId },
      select: ideaSelect,
    });
  }

  static async get(userId: number, id: number): Promise<IdeaDTO> {
    const idea = await prisma.idea.findFirst({
      where: { id, userId },
      select: ideaSelect,
    });

    if (!idea) throw notFound();
    return idea;
  }

  static async update(
    userId: number,
    id: number,
    input: UpdateIdeaInput
  ): Promise<IdeaDTO> {
    return prisma.$transaction(async (tx) => {
      const result = await tx.idea.updateMany({
        where: { id, userId, status: "active" },
        data: input,
      });

      if (result.count === 0) throw notFound();
      return tx.idea.findUniqueOrThrow({ where: { id }, select: ideaSelect });
    });
  }

  /** Moves an idea between board columns; ownership is part of the write. */
  static async move(
    userId: number,
    id: number,
    input: MoveIdeaInput
  ): Promise<IdeaDTO> {
    return prisma.$transaction(async (tx) => {
      const position =
        input.position ??
        ((
          await tx.idea.findFirst({
            where: {
              userId,
              status: "active",
              boardStatus: input.boardStatus,
            },
            orderBy: { position: "desc" },
            select: { position: true },
          })
        )?.position ?? -1) + 1;

      const result = await tx.idea.updateMany({
        where: { id, userId, status: "active" },
        data: { boardStatus: input.boardStatus, position },
      });

      if (result.count === 0) throw notFound();
      return tx.idea.findUniqueOrThrow({ where: { id }, select: ideaSelect });
    });
  }

  /** Deleting archives the row so it remains visible in the Deleted view. */
  static async remove(userId: number, id: number): Promise<void> {
    const result = await prisma.idea.updateMany({
      where: { id, userId, status: "active" },
      data: { status: "archived" },
    });
    if (result.count === 0) throw notFound();
  }
}
