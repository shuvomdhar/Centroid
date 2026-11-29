import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../lib/api/client";
import {
  createNote,
  deleteNote,
  listNotes,
  updateNote,
} from "../lib/api/notes";

const NOTE = {
  id: 12,
  title: "Meeting notes",
  content: "Discussed the roadmap.",
  status: "active",
  createdAt: "2026-11-28T02:00:00.000Z",
  updatedAt: "2026-11-28T02:00:00.000Z",
};

function envelope(data: unknown, status = 200, errorCode = "") {
  return new Response(
    JSON.stringify({
      status: status < 400 ? "success" : "error",
      message: status < 400 ? "OK" : "Note not found",
      timestamp: "2026-11-28T00:00:00.000Z",
      data: status < 400 ? data : null,
      errorCode,
    }),
    { status, headers: { "Content-Type": "application/json" } }
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Notes client", () => {
  it("serializes pagination, status filter and a trimmed search term", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      envelope({
        items: [NOTE],
        pagination: {
          page: 2,
          pageSize: 9,
          total: 10,
          totalPages: 2,
          hasNextPage: false,
          hasPreviousPage: true,
        },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await listNotes({
      page: 2,
      pageSize: 9,
      status: "archived",
      search: "  roadmap  ",
    });

    expect(result.items).toHaveLength(1);
    expect(fetchMock.mock.calls[0][0]).toBe(
      "http://localhost:5000/api/notes?page=2&pageSize=9&status=archived&search=roadmap"
    );
  });

  it("omits empty search and undefined filters", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      envelope({
        items: [],
        pagination: {
          page: 1,
          pageSize: 9,
          total: 0,
          totalPages: 0,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    await listNotes({ search: "   " });

    expect(fetchMock.mock.calls[0][0]).toBe("http://localhost:5000/api/notes");
  });

  it("creates a note with a JSON body", async () => {
    const fetchMock = vi.fn().mockResolvedValue(envelope(NOTE));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      createNote({ title: "Meeting notes", content: "Discussed the roadmap." })
    ).resolves.toMatchObject({ id: 12, title: "Meeting notes" });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://localhost:5000/api/notes");
    expect(init).toMatchObject({
      method: "POST",
      credentials: "include",
      body: JSON.stringify({
        title: "Meeting notes",
        content: "Discussed the roadmap.",
      }),
    });
  });

  it("updates only the fields supplied", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(envelope({ ...NOTE, title: "Renamed" }));
    vi.stubGlobal("fetch", fetchMock);

    await updateNote(12, { title: "Renamed" });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://localhost:5000/api/notes/12");
    expect(init).toMatchObject({
      method: "PATCH",
      body: JSON.stringify({ title: "Renamed" }),
    });
  });

  it("deletes a note and resolves null", async () => {
    const fetchMock = vi.fn().mockResolvedValue(envelope(null));
    vi.stubGlobal("fetch", fetchMock);

    await expect(deleteNote(12)).resolves.toBeNull();
    expect(fetchMock.mock.calls[0][0]).toBe(
      "http://localhost:5000/api/notes/12"
    );
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "DELETE" });
  });

  it("maps a missing note to ApiError", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(envelope(null, 404, "NOTE_NOT_FOUND"))
    );

    await expect(updateNote(99, { title: "Nope" })).rejects.toMatchObject({
      name: "ApiError",
      status: 404,
      code: "NOTE_NOT_FOUND",
    } satisfies Partial<ApiError>);
  });
});
