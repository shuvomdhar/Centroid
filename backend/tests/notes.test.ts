import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import {
  app,
  cleanupUsers,
  signUp,
  uniqueUser,
  type TestUser,
} from "./helpers";

const created: string[] = [];

function track(user: TestUser): TestUser {
  created.push(user.email);
  return user;
}

async function createNote(agent: any, body: Record<string, unknown>) {
  const response = await agent.post("/api/notes").send(body);
  expect(response.status).toBe(200);
  return response.body.data;
}

afterAll(async () => {
  await cleanupUsers(created);
});

describe("notes authentication", () => {
  it("rejects unauthenticated access to every operation", async () => {
    const cases = [
      request(app).get("/api/notes"),
      request(app).post("/api/notes").send({ title: "Nope" }),
      request(app).get("/api/notes/1"),
      request(app).patch("/api/notes/1").send({ title: "Nope" }),
      request(app).delete("/api/notes/1"),
    ];

    for (const response of await Promise.all(cases)) {
      expect(response.status).toBe(401);
      expect(response.body.errorCode).toBe("UNAUTHENTICATED");
    }
  });
});

describe("notes CRUD", () => {
  it("creates and reads a note without exposing the owner", async () => {
    const { agent } = await signUp(track(uniqueUser("notes_create")));

    const note = await createNote(agent, {
      title: "  Meeting notes  ",
      content: "Discussed the roadmap.",
    });

    expect(note).toMatchObject({
      title: "Meeting notes",
      content: "Discussed the roadmap.",
      status: "active",
    });
    expect(typeof note.id).toBe("number");
    expect(note).not.toHaveProperty("userId");

    const detail = await agent.get(`/api/notes/${note.id}`);
    expect(detail.status).toBe(200);
    expect(detail.body.data).toEqual(note);
  });

  it("defaults content and status, and rejects invalid bodies", async () => {
    const { agent } = await signUp(track(uniqueUser("notes_validate")));

    const note = await createNote(agent, { title: "Defaults" });
    expect(note.content).toBe("");
    expect(note.status).toBe("active");

    expect((await agent.post("/api/notes").send({})).status).toBe(400);
    expect((await agent.post("/api/notes").send({ title: "  " })).status).toBe(
      400
    );
    expect(
      (await agent.post("/api/notes").send({ title: "x".repeat(201) })).status
    ).toBe(400);
    expect(
      (await agent.post("/api/notes").send({ title: "x".repeat(20001) }))
        .status
    ).toBe(400);
    expect(
      (
        await agent
          .post("/api/notes")
          .send({ title: "Spoof", userId: 999, email: "x@example.com" })
      ).status
    ).toBe(400);
  });

  it("updates and deletes only its own notes", async () => {
    const { agent } = await signUp(track(uniqueUser("notes_update")));
    const note = await createNote(agent, { title: "Before", content: "Old" });

    const renamed = await agent
      .patch(`/api/notes/${note.id}`)
      .send({ title: "After" });
    expect(renamed.status).toBe(200);
    expect(renamed.body.data.title).toBe("After");
    expect(renamed.body.data.content).toBe("Old");

    // Clients cannot archive directly; deleting is the only lifecycle change.
    expect(
      (
        await agent
          .patch(`/api/notes/${note.id}`)
          .send({ status: "archived" })
      ).status
    ).toBe(400);

    expect(
      (await agent.patch(`/api/notes/${note.id}`).send({})).status
    ).toBe(400);
    expect(
      (
        await agent
          .patch(`/api/notes/${note.id}`)
          .send({ title: "Hacked", userId: 999 })
      ).status
    ).toBe(400);

    expect((await agent.delete(`/api/notes/${note.id}`)).status).toBe(200);
    const archived = await agent.get(`/api/notes/${note.id}`);
    expect(archived.status).toBe(200);
    expect(archived.body.data.status).toBe("archived");
    expect(
      (await agent.patch(`/api/notes/${note.id}`).send({ title: "Nope" })).status
    ).toBe(404);
  });

  it("validates path parameters", async () => {
    const { agent } = await signUp(track(uniqueUser("notes_params")));

    expect((await agent.get("/api/notes/abc")).status).toBe(400);
    expect((await agent.get("/api/notes/0")).status).toBe(400);
    expect((await agent.patch("/api/notes/-1").send({ title: "x" })).status).toBe(
      400
    );
    expect((await agent.delete("/api/notes/1.5")).status).toBe(400);
  });
});

describe("notes list", () => {
  it("returns an empty page for a new user", async () => {
    const { agent } = await signUp(track(uniqueUser("notes_empty")));

    const response = await agent.get("/api/notes");

    expect(response.status).toBe(200);
    expect(response.body.data.items).toEqual([]);
    expect(response.body.data.pagination).toMatchObject({
      page: 1,
      pageSize: 20,
      total: 0,
      totalPages: 0,
      hasNextPage: false,
      hasPreviousPage: false,
    });
  });

  it("paginates, filters by status and searches case-insensitively", async () => {
    const { agent } = await signUp(track(uniqueUser("notes_list")));

    await createNote(agent, { title: "Alpha apple", content: "First" });
    await createNote(agent, { title: "Beta banana", content: "Second" });
    const gamma = await createNote(agent, {
      title: "Gamma apple",
      content: "Third",
    });
    expect((await agent.delete(`/api/notes/${gamma.id}`)).status).toBe(200);

    const active = await agent.get("/api/notes");
    expect(active.body.data.pagination.total).toBe(2);
    expect(active.body.data.items.map((n: any) => n.title)).toEqual([
      "Beta banana",
      "Alpha apple",
    ]);

    const archived = await agent.get("/api/notes?status=archived");
    expect(archived.body.data.items.map((n: any) => n.title)).toEqual([
      "Gamma apple",
    ]);

    const search = await agent.get("/api/notes?search=APPLE");
    expect(search.body.data.items.map((n: any) => n.title)).toEqual([
      "Alpha apple",
    ]);

    const contentSearch = await agent.get("/api/notes?search=second");
    expect(contentSearch.body.data.items.map((n: any) => n.title)).toEqual([
      "Beta banana",
    ]);

    const firstPage = await agent.get("/api/notes?page=1&pageSize=1");
    expect(firstPage.body.data.items).toHaveLength(1);
    expect(firstPage.body.data.pagination).toMatchObject({
      total: 2,
      totalPages: 2,
      hasNextPage: true,
      hasPreviousPage: false,
    });

    const secondPage = await agent.get("/api/notes?page=2&pageSize=1");
    expect(secondPage.body.data.items[0].title).not.toBe(
      firstPage.body.data.items[0].title
    );
    expect(secondPage.body.data.pagination.hasPreviousPage).toBe(true);

    const beyond = await agent.get("/api/notes?page=99&pageSize=1");
    expect(beyond.body.data.items).toEqual([]);
    expect(beyond.body.data.pagination.hasNextPage).toBe(false);
  });

  it("rejects invalid query parameters", async () => {
    const { agent } = await signUp(track(uniqueUser("notes_query")));

    expect((await agent.get("/api/notes?page=0")).status).toBe(400);
    expect((await agent.get("/api/notes?pageSize=101")).status).toBe(400);
    expect((await agent.get("/api/notes?status=deleted")).status).toBe(400);
    expect((await agent.get("/api/notes?search=")).status).toBe(400);
    expect((await agent.get("/api/notes?unknown=1")).status).toBe(400);
  });
});

describe("notes ownership", () => {
  it("never exposes or mutates another user's note", async () => {
    const owner = await signUp(track(uniqueUser("notes_owner")));
    const other = await signUp(track(uniqueUser("notes_other")));

    const note = await createNote(owner.agent, {
      title: "Private",
      content: "Owner only",
    });

    const list = await other.agent.get("/api/notes");
    expect(list.body.data.items.some((n: any) => n.id === note.id)).toBe(false);
    expect(list.body.data.pagination.total).toBe(0);

    const detail = await other.agent.get(`/api/notes/${note.id}`);
    expect(detail.status).toBe(404);
    expect(detail.body.errorCode).toBe("NOTE_NOT_FOUND");

    const update = await other.agent
      .patch(`/api/notes/${note.id}`)
      .send({ title: "Stolen" });
    expect(update.status).toBe(404);
    expect(update.body.errorCode).toBe("NOTE_NOT_FOUND");

    const remove = await other.agent.delete(`/api/notes/${note.id}`);
    expect(remove.status).toBe(404);
    expect(remove.body.errorCode).toBe("NOTE_NOT_FOUND");

    const stillThere = await owner.agent.get(`/api/notes/${note.id}`);
    expect(stillThere.body.data.title).toBe("Private");
  });
});
