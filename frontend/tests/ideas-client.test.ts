import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../lib/api/client";
import {
  createIdea,
  deleteIdea,
  listIdeas,
  moveIdea,
  updateIdea,
} from "../lib/api/ideas";

const IDEA = {
  id: 7,
  title: "Roadmap idea",
  description: "A description",
  descriptionText: "A description",
  boardStatus: "planned",
  status: "active",
  position: 0,
  createdAt: "2026-11-28T00:00:00.000Z",
  updatedAt: "2026-11-28T00:00:00.000Z",
};

function envelope(data: unknown, status = 200, errorCode = "") {
  return new Response(
    JSON.stringify({
      status: status < 400 ? "success" : "error",
      message: status < 400 ? "OK" : "Idea not found",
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

describe("Ideas client", () => {
  it("serializes lifecycle, board status and a trimmed search term", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      envelope({
        items: [IDEA],
        pagination: {
          page: 1,
          pageSize: 100,
          total: 1,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    await listIdeas({
      pageSize: 100,
      status: "active",
      boardStatus: "planned",
      search: "  roadmap  ",
    });

    expect(fetchMock.mock.calls[0][0]).toBe(
      "http://localhost:5000/api/ideas?pageSize=100&status=active&boardStatus=planned&search=roadmap"
    );
  });

  it("creates, updates, moves and deletes an idea", async () => {
    const fetchMock = vi.fn().mockImplementation(() =>
      Promise.resolve(envelope(IDEA))
    );
    vi.stubGlobal("fetch", fetchMock);

    await createIdea({ title: "Roadmap idea" });
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      method: "POST",
      body: JSON.stringify({ title: "Roadmap idea" }),
    });

    await updateIdea(7, { title: "Renamed" });
    expect(fetchMock.mock.calls[1][0]).toBe("http://localhost:5000/api/ideas/7");
    expect(fetchMock.mock.calls[1][1]).toMatchObject({
      method: "PATCH",
      body: JSON.stringify({ title: "Renamed" }),
    });

    await moveIdea(7, "completed");
    expect(fetchMock.mock.calls[2][0]).toBe(
      "http://localhost:5000/api/ideas/7/move"
    );
    expect(fetchMock.mock.calls[2][1]).toMatchObject({
      method: "PATCH",
      body: JSON.stringify({ boardStatus: "completed" }),
    });

    await deleteIdea(7);
    expect(fetchMock.mock.calls[3][1]).toMatchObject({ method: "DELETE" });
  });

  it("maps a missing idea to ApiError", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(envelope(null, 404, "IDEA_NOT_FOUND"))
    );

    await expect(updateIdea(99, { title: "Nope" })).rejects.toMatchObject({
      name: "ApiError",
      status: 404,
      code: "IDEA_NOT_FOUND",
    } satisfies Partial<ApiError>);
  });
});
