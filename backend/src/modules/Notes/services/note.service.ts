import prisma from "@core/config/prisma";
import { getPaginationWindow, paginate } from "@shared/pagination/pagination";
import type { PaginatedData } from "@shared/types/api.types";
import AppErrorHandler from "@utils/handlers/appError.handlers";
import type {
  CreateNoteInput,
  NoteListQuery,
  UpdateNoteInput,
} from "../validators/note.validator";

const noteSelect = {
  id: true,
  title: true,
  content: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} as const;

export interface NoteDTO {
  id: number;
  title: string;
  content: string;
  status: "active" | "archived";
  createdAt: Date;
  updatedAt: Date;
}

function notFound(): AppErrorHandler {
  return new AppErrorHandler("Note not found", 404, "NOTE_NOT_FOUND");
}

export default class NoteService {
  /** Lists only the acting user's notes, with stable ordering and filters. */
  static async list(
    userId: number,
    query: NoteListQuery
  ): Promise<PaginatedData<NoteDTO>> {
    const { page, pageSize, status, search } = query;

    const where = {
      userId,
      status,
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: "insensitive" as const } },
              { content: { contains: search, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };

    const [total, items] = await Promise.all([
      prisma.note.count({ where }),
      prisma.note.findMany({
        where,
        select: noteSelect,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        ...getPaginationWindow(page, pageSize),
      }),
    ]);

    return paginate(items, page, pageSize, total);
  }

  static async create(userId: number, input: CreateNoteInput): Promise<NoteDTO> {
    // Ownership comes from the session; no client-supplied userId is accepted.
    return prisma.note.create({
      data: { ...input, userId },
      select: noteSelect,
    });
  }

  static async get(userId: number, id: number): Promise<NoteDTO> {
    const note = await prisma.note.findFirst({
      where: { id, userId },
      select: noteSelect,
    });

    if (!note) throw notFound();
    return note;
  }

  /**
   * The `where` clause carries both the id and the owner, so a note belonging
   * to another user can never be updated. Deleted notes are read-only.
   */
  static async update(
    userId: number,
    id: number,
    input: UpdateNoteInput
  ): Promise<NoteDTO> {
    return prisma.$transaction(async (tx) => {
      const result = await tx.note.updateMany({
        where: { id, userId, status: "active" },
        data: input,
      });

      if (result.count === 0) throw notFound();

      return tx.note.findUniqueOrThrow({ where: { id }, select: noteSelect });
    });
  }

  /**
   * Deleting is a soft delete: the row stays in the database with status
   * `archived`, which is what the Deleted view lists. Nothing is purged.
   */
  static async remove(userId: number, id: number): Promise<void> {
    const result = await prisma.note.updateMany({
      where: { id, userId, status: "active" },
      data: { status: "archived" },
    });

    if (result.count === 0) throw notFound();
  }
}
