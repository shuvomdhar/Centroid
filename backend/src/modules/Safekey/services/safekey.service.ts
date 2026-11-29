import prisma from "@core/config/prisma";
import { getPaginationWindow, paginate } from "@shared/pagination/pagination";
import type { PaginatedData } from "@shared/types/api.types";
import AppErrorHandler from "@utils/handlers/appError.handlers";
import { decryptSecret, encryptSecret, encryptionContext } from "../lib/crypto";
import {
  MAX_COLUMNS_PER_FOLDER,
  SAFEKEY_TEMPLATES,
  normalizeSecrecy,
  type SafekeyColumnType,
  type SafekeyTemplate,
} from "../lib/templates";
import type {
  CreateColumnInput,
  CreateFolderInput,
  CreateItemInput,
  FolderListQuery,
  ItemListQuery,
  ReorderColumnsInput,
  UpdateColumnInput,
  UpdateFolderInput,
  UpdateItemInput,
} from "../validators/safekey.validator";

type Lifecycle = "active" | "archived";

export interface SafekeyColumnDTO {
  id: number;
  name: string;
  type: SafekeyColumnType;
  isSecret: boolean;
  isRequired: boolean;
  position: number;
  status: Lifecycle;
}

export interface SafekeyFolderDTO {
  id: number;
  name: string;
  description: string;
  color: string;
  icon: string;
  status: Lifecycle;
  createdAt: Date;
  updatedAt: Date;
  itemCount: number;
  columnNames: string[];
  columns: SafekeyColumnDTO[];
}

export interface SafekeyValueDTO {
  columnId: number;
  name: string;
  type: SafekeyColumnType;
  isSecret: boolean;
  /** Always null for secret fields; use the reveal endpoint instead. */
  value: string | null;
  hasValue: boolean;
}

export interface SafekeyItemDTO {
  id: number;
  title: string;
  notes: string;
  status: Lifecycle;
  folderId: number;
  folderName: string;
  createdAt: Date;
  updatedAt: Date;
  values: SafekeyValueDTO[];
}

export interface SafekeySearchHit {
  id: number;
  title: string;
  notes: string;
  folderId: number;
  folderName: string;
  folderColor: string;
  folderIcon: string;
  updatedAt: Date;
  matchedField: "title" | "notes" | "field";
}

function error(message: string, status: number, code: string): AppErrorHandler {
  return new AppErrorHandler(message, status, code);
}

function notFound(entity: string): AppErrorHandler {
  return error(`${entity} not found`, 404, "SAFEKEY_NOT_FOUND");
}

function toColumn(row: any): SafekeyColumnDTO {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    isSecret: row.isSecret,
    isRequired: row.isRequired,
    position: row.position,
    status: row.status,
  };
}

function toFolder(row: any, itemCount: number): SafekeyFolderDTO {
  const columns = (row.columns ?? []).map(toColumn);
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    color: row.color,
    icon: row.icon,
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    itemCount,
    columnNames: columns.map((column: SafekeyColumnDTO) => column.name),
    columns,
  };
}

function toItem(row: any): SafekeyItemDTO {
  const columns: SafekeyColumnDTO[] = (row.folder?.columns ?? row.columns ?? [])
    .slice()
    .sort((a: any, b: any) => a.position - b.position)
    .map(toColumn);
  const stored: Map<number, any> = new Map(
    (row.values ?? []).map((value: any) => [value.columnId, value])
  );

  return {
    id: row.id,
    title: row.title,
    notes: row.notes,
    status: row.status,
    folderId: row.folderId,
    folderName: row.folder?.name ?? "",
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    values: columns.map((column) => {
      const value = stored.get(column.id);
      return {
        columnId: column.id,
        name: column.name,
        type: column.type,
        isSecret: column.isSecret,
        value: column.isSecret ? null : (value?.value ?? ""),
        hasValue: Boolean(value?.value),
      };
    }),
  };
}

async function ownedFolder(userId: number, folderId: number, status: Lifecycle = "active") {
  const folder = await prisma.safekeyFolder.findFirst({
    where: { id: folderId, userId, status },
  });
  if (!folder) throw notFound("Folder");
  return folder;
}

async function ownedColumn(userId: number, columnId: number) {
  const column = await prisma.safekeyColumn.findFirst({
    where: {
      id: columnId,
      status: "active",
      folder: { userId, status: "active" },
    },
  });
  if (!column) throw notFound("Column");
  return column;
}

async function ownedItem(userId: number, itemId: number, status: Lifecycle = "active") {
  const item = await prisma.safekeyItem.findFirst({
    where: { id: itemId, userId, status },
  });
  if (!item) throw notFound("Item");
  return item;
}

/** Column ids in a vault, used to reject values from another vault. */
async function folderColumns(folderId: number): Promise<SafekeyColumnDTO[]> {
  const rows = await prisma.safekeyColumn.findMany({
    where: { folderId, status: "active" },
    orderBy: [{ position: "asc" }, { id: "asc" }],
  });
  return rows.map(toColumn);
}

function validateValues(
  values: Record<string, string>,
  columns: SafekeyColumnDTO[],
  partial: boolean
): void {
  for (const key of Object.keys(values)) {
    const id = Number(key);
    if (!Number.isInteger(id) || id <= 0 || !columns.some((c) => c.id === id)) {
      throw error(
        `Field ${key} does not belong to this vault.`,
        400,
        "INVALID_FIELD"
      );
    }
  }

  if (!partial) {
    for (const column of columns.filter((c) => c.isRequired)) {
      const value = values[String(column.id)];
      if (value === undefined || !value.trim()) {
        throw error(
          `“${column.name}” is required.`,
          422,
          "REQUIRED_FIELD_MISSING"
        );
      }
    }
  }
}

export default class SafekeyService {
  // ---------------------------------------------------------------- folders

  static async listFolders(
    userId: number,
    query: FolderListQuery
  ): Promise<PaginatedData<SafekeyFolderDTO>> {
    const { page, pageSize, status, search } = query;
    const where = {
      userId,
      status,
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" as const } },
              {
                description: { contains: search, mode: "insensitive" as const },
              },
            ],
          }
        : {}),
    };

    const [total, rows, counts] = await Promise.all([
      prisma.safekeyFolder.count({ where }),
      prisma.safekeyFolder.findMany({
        where,
        include: { columns: { where: { status: "active" }, orderBy: [{ position: "asc" }] } },
        orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
        ...getPaginationWindow(page, pageSize),
      }),
      prisma.safekeyItem.groupBy({
        by: ["folderId"],
        where: { userId, status: "active" },
        _count: { _all: true },
      }),
    ]);

    const countMap = new Map(counts.map((c) => [c.folderId, c._count._all]));
    return paginate(
      rows.map((row) => toFolder(row, countMap.get(row.id) ?? 0)),
      page,
      pageSize,
      total
    );
  }

  static async getFolder(
    userId: number,
    folderId: number,
    status: Lifecycle = "active"
  ): Promise<SafekeyFolderDTO> {
    const folder = await prisma.safekeyFolder.findFirst({
      where: { id: folderId, userId, status },
      include: { columns: { where: { status: "active" }, orderBy: [{ position: "asc" }] } },
    });
    if (!folder) throw notFound("Folder");

    const itemCount = await prisma.safekeyItem.count({
      where: { folderId, userId, status: "active" },
    });
    return toFolder(folder, itemCount);
  }

  static async createFolder(
    userId: number,
    input: CreateFolderInput
  ): Promise<SafekeyFolderDTO> {
    return prisma.$transaction(async (tx) => {
      const duplicate = await tx.safekeyFolder.findFirst({
        where: {
          userId,
          status: "active",
          name: { equals: input.name, mode: "insensitive" },
        },
        select: { id: true },
      });
      if (duplicate) {
        throw error("A vault with that name already exists.", 409, "CONFLICT");
      }

      const folder = await tx.safekeyFolder.create({
        data: {
          userId,
          name: input.name,
          description: input.description,
          color: input.color,
          icon: input.icon,
        },
      });

      const template = SAFEKEY_TEMPLATES[input.template as SafekeyTemplate] ?? [];
      if (template.length > 0) {
        await tx.safekeyColumn.createMany({
          data: template.map((column, position) => ({
            folderId: folder.id,
            name: column.name,
            type: column.type,
            isSecret: column.isSecret,
            isRequired: column.isRequired,
            position,
          })),
        });
      }

      const withColumns = await tx.safekeyFolder.findUniqueOrThrow({
        where: { id: folder.id },
        include: { columns: { where: { status: "active" }, orderBy: [{ position: "asc" }] } },
      });
      return toFolder(withColumns, 0);
    });
  }

  static async updateFolder(
    userId: number,
    folderId: number,
    input: UpdateFolderInput
  ): Promise<SafekeyFolderDTO> {
    await ownedFolder(userId, folderId);

    if (input.name !== undefined) {
      const duplicate = await prisma.safekeyFolder.findFirst({
        where: {
          userId,
          status: "active",
          id: { not: folderId },
          name: { equals: input.name, mode: "insensitive" },
        },
        select: { id: true },
      });
      if (duplicate) {
        throw error("A vault with that name already exists.", 409, "CONFLICT");
      }
    }

    await prisma.safekeyFolder.updateMany({
      where: { id: folderId, userId, status: "active" },
      data: input,
    });
    return this.getFolder(userId, folderId);
  }

  static async removeFolder(userId: number, folderId: number): Promise<void> {
    await ownedFolder(userId, folderId);
    await prisma.$transaction([
      prisma.safekeyFolder.updateMany({
        where: { id: folderId, userId, status: "active" },
        data: { status: "archived" },
      }),
      prisma.safekeyItem.updateMany({
        where: { folderId, userId, status: "active" },
        data: { status: "archived" },
      }),
    ]);
  }

  // ---------------------------------------------------------------- columns

  static async createColumn(
    userId: number,
    folderId: number,
    input: CreateColumnInput
  ): Promise<SafekeyColumnDTO> {
    await ownedFolder(userId, folderId);

    return prisma.$transaction(async (tx) => {
      const columns = await tx.safekeyColumn.findMany({
        where: { folderId, status: "active" },
      });
      if (columns.length >= MAX_COLUMNS_PER_FOLDER) {
        throw error(
          `A vault can have at most ${MAX_COLUMNS_PER_FOLDER} fields.`,
          422,
          "COLUMN_LIMIT_REACHED"
        );
      }
      const duplicate = columns.some(
        (column) => column.name.toLowerCase() === input.name.toLowerCase()
      );
      if (duplicate) {
        throw error("A field with that name already exists.", 409, "CONFLICT");
      }

      const created = await tx.safekeyColumn.create({
        data: {
          folderId,
          name: input.name,
          type: input.type,
          isSecret: normalizeSecrecy(input.type, input.isSecret),
          isRequired: input.isRequired,
          position: columns.length,
        },
      });
      return toColumn(created);
    });
  }

  /** Lists active or archived fields for the column manager's Deleted view. */
  static async listColumns(
    userId: number,
    folderId: number,
    status: Lifecycle
  ): Promise<SafekeyColumnDTO[]> {
    await ownedFolder(userId, folderId);
    const rows = await prisma.safekeyColumn.findMany({
      where: { folderId, status },
      orderBy: [{ position: "asc" }, { id: "asc" }],
    });
    return rows.map(toColumn);
  }

  static async updateColumn(
    userId: number,
    columnId: number,
    input: UpdateColumnInput
  ): Promise<SafekeyColumnDTO> {
    const column = await ownedColumn(userId, columnId);

    return prisma.$transaction(async (tx) => {
      const nextType = (input.type ?? column.type) as SafekeyColumnType;
      const nextSecret = normalizeSecrecy(
        nextType,
        input.isSecret ?? column.isSecret
      );

      if (input.name !== undefined) {
        const duplicate = await tx.safekeyColumn.findFirst({
          where: {
            folderId: column.folderId,
            id: { not: columnId },
            status: "active",
            name: { equals: input.name, mode: "insensitive" },
          },
          select: { id: true },
        });
        if (duplicate) {
          throw error("A field with that name already exists.", 409, "CONFLICT");
        }
      }

      // Switching secrecy re-encrypts or decrypts every stored value so the
      // vault stays readable and no secret is ever left in plain text.
      if (nextSecret !== column.isSecret) {
        const values = await tx.safekeyItemValue.findMany({
          where: { columnId, status: "active" },
          include: { item: { select: { userId: true } } },
        });
        for (const value of values) {
          if (!value.value) continue;
          const context = encryptionContext(
            value.item.userId,
            value.itemId,
            columnId
          );
          const next = nextSecret
            ? value.value.startsWith("v1.")
              ? value.value
              : encryptSecret(value.value, context)
            : value.value.startsWith("v1.")
              ? decryptSecret(value.value, context)
              : value.value;
          if (next !== value.value) {
            await tx.safekeyItemValue.update({
              where: { id: value.id },
              data: { value: next },
            });
          }
        }
      }

      const updated = await tx.safekeyColumn.update({
        where: { id: columnId },
        data: {
          name: input.name,
          type: nextType,
          isSecret: nextSecret,
          isRequired: input.isRequired,
        },
      });
      return toColumn(updated);
    });
  }

  static async deleteColumn(userId: number, columnId: number): Promise<void> {
    const column = await ownedColumn(userId, columnId);
    // Soft delete: the field and its values are archived, never removed.
    await prisma.$transaction([
      prisma.safekeyItemValue.updateMany({
        where: { columnId, status: "active" },
        data: { status: "archived" },
      }),
      prisma.safekeyColumn.updateMany({
        where: { id: columnId, status: "active" },
        data: { status: "archived" },
      }),
      prisma.safekeyColumn.updateMany({
        where: {
          folderId: column.folderId,
          status: "active",
          position: { gt: column.position },
        },
        data: { position: { decrement: 1 } },
      }),
    ]);
  }

  static async reorderColumns(
    userId: number,
    folderId: number,
    input: ReorderColumnsInput
  ): Promise<SafekeyColumnDTO[]> {
    await ownedFolder(userId, folderId);

    const unique = new Set(input.ids);
    if (unique.size !== input.ids.length) {
      throw error("Duplicate column ids are not allowed.", 400, "COLUMN_ORDER_STALE");
    }

    const existing = await prisma.safekeyColumn.findMany({
      where: { folderId, status: "active" },
      select: { id: true },
    });
    if (
      existing.length !== input.ids.length ||
      existing.some((column) => !unique.has(column.id))
    ) {
      throw error("Column order is out of date.", 400, "COLUMN_ORDER_STALE");
    }

    await prisma.$transaction(
      input.ids.map((id: number, position: number) =>
        prisma.safekeyColumn.update({
          where: { id },
          data: { position },
        })
      )
    );
    return this.getFolder(userId, folderId).then((folder) => folder.columns);
  }

  // ------------------------------------------------------------------ items

  static async listItems(
    userId: number,
    folderId: number,
    query: ItemListQuery
  ): Promise<PaginatedData<SafekeyItemDTO>> {
    await ownedFolder(userId, folderId);
    const { page, pageSize, status, search } = query;

    const where = {
      folderId,
      userId,
      status,
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: "insensitive" as const } },
              { notes: { contains: search, mode: "insensitive" as const } },
              {
                values: {
                  some: {
                    status: "active" as const,
                    column: { isSecret: false },
                    value: { contains: search, mode: "insensitive" as const },
                  },
                },
              },
            ],
          }
        : {}),
    };

    const [total, rows] = await Promise.all([
      prisma.safekeyItem.count({ where }),
      prisma.safekeyItem.findMany({
        where,
        include: {
          folder: {
            select: {
              name: true,
              columns: { where: { status: "active" }, orderBy: [{ position: "asc" }] },
            },
          },
          values: { where: { status: "active" } },
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        ...getPaginationWindow(page, pageSize),
      }),
    ]);

    return paginate(
      rows.map(toItem),
      page,
      pageSize,
      total
    );
  }

  static async getItem(
    userId: number,
    itemId: number,
    status: Lifecycle = "active"
  ): Promise<SafekeyItemDTO> {
    const item = await prisma.safekeyItem.findFirst({
      where: { id: itemId, userId, status },
      include: {
        folder: {
          select: {
            name: true,
            columns: { where: { status: "active" }, orderBy: [{ position: "asc" }] },
          },
        },
        values: { where: { status: "active" } },
      },
    });
    if (!item) throw notFound("Item");
    return toItem(item);
  }

  static async createItem(
    userId: number,
    folderId: number,
    input: CreateItemInput
  ): Promise<SafekeyItemDTO> {
    await ownedFolder(userId, folderId);
    const columns = await folderColumns(folderId);
    validateValues(input.values, columns, false);

    const itemId = await prisma.$transaction(async (tx) => {
      const item = await tx.safekeyItem.create({
        data: { userId, folderId, title: input.title, notes: input.notes },
      });

      for (const [key, entry] of Object.entries(input.values)) {
        const raw = String(entry ?? "");
        if (!raw) continue;
        const columnId = Number(key);
        const column = columns.find((c) => c.id === columnId)!;
        const value = column.isSecret
          ? encryptSecret(raw, encryptionContext(userId, item.id, columnId))
          : raw;
        await tx.safekeyItemValue.create({
          data: { itemId: item.id, columnId, value },
        });
      }
      return item.id;
    });

    return this.getItem(userId, itemId);
  }

  static async updateItem(
    userId: number,
    itemId: number,
    input: UpdateItemInput
  ): Promise<SafekeyItemDTO> {
    const item = await ownedItem(userId, itemId);
    await ownedFolder(userId, item.folderId);
    const columns = await folderColumns(item.folderId);

    if (input.values) validateValues(input.values, columns, true);

    await prisma.$transaction(async (tx) => {
      await tx.safekeyItem.updateMany({
        where: { id: itemId, userId, status: "active" },
        data: {
          title: input.title,
          notes: input.notes,
        },
      });

      for (const [key, entry] of Object.entries(input.values ?? {})) {
        const raw = String(entry ?? "");
        const columnId = Number(key);
        const column = columns.find((c) => c.id === columnId)!;
        if (raw === "") {
          // Clearing a field archives its value; the row is never removed.
          await tx.safekeyItemValue.updateMany({
            where: { itemId, columnId, status: "active" },
            data: { status: "archived" },
          });
          continue;
        }
        const value = column.isSecret
          ? encryptSecret(raw, encryptionContext(userId, itemId, columnId))
          : raw;
        await tx.safekeyItemValue.upsert({
          where: { itemId_columnId: { itemId, columnId } },
          create: { itemId, columnId, value, status: "active" },
          update: { value, status: "active" },
        });
      }
    });

    return this.getItem(userId, itemId);
  }

  static async removeItem(userId: number, itemId: number): Promise<void> {
    await ownedItem(userId, itemId);
    await prisma.safekeyItem.updateMany({
      where: { id: itemId, userId, status: "active" },
      data: { status: "archived" },
    });
  }

  static async revealValue(
    userId: number,
    itemId: number,
    columnId: number
  ): Promise<{ value: string }> {
    const item = await ownedItem(userId, itemId);
    const column = await prisma.safekeyColumn.findFirst({
      where: { id: columnId, folderId: item.folderId },
    });
    if (!column) throw notFound("Field");
    if (!column.isSecret) {
      throw error("This field is not secret.", 400, "NOT_SECRET");
    }

    const stored = await prisma.safekeyItemValue.findFirst({
      where: { itemId, columnId, status: "active" },
    });
    if (!stored || !stored.value) throw notFound("Value");

    return {
      value: decryptSecret(
        stored.value,
        encryptionContext(userId, itemId, columnId)
      ),
    };
  }

  static async search(
    userId: number,
    q: string,
    limit: number
  ): Promise<SafekeySearchHit[]> {
    const query = q.trim();
    if (query.length < 2) return [];

    const rows = await prisma.safekeyItem.findMany({
      where: {
        userId,
        status: "active",
        folder: { status: "active" },
        OR: [
          { title: { contains: query, mode: "insensitive" } },
          { notes: { contains: query, mode: "insensitive" } },
          {
            values: {
              some: {
                status: "active",
                column: { isSecret: false },
                value: { contains: query, mode: "insensitive" },
              },
            },
          },
        ],
      },
      include: { folder: { select: { name: true, color: true, icon: true } } },
      orderBy: [{ updatedAt: "desc" }],
      take: limit,
    });

    const needle = query.toLowerCase();
    return rows.map((row) => {
      let matchedField: SafekeySearchHit["matchedField"] = "field";
      if (row.title.toLowerCase().includes(needle)) matchedField = "title";
      else if (row.notes.toLowerCase().includes(needle)) matchedField = "notes";

      return {
        id: row.id,
        title: row.title,
        notes: row.notes,
        folderId: row.folderId,
        folderName: row.folder.name,
        folderColor: row.folder.color,
        folderIcon: row.folder.icon,
        updatedAt: row.updatedAt,
        matchedField,
      };
    });
  }
}
