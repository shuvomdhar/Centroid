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

async function createIdea(agent: any, body: Record<string, unknown>) {
  const response = await agent.post("/api/ideas").send(body);
  expect(response.status).toBe(200);
  return response.body.data;
}

afterAll(async () => {
  await cleanupUsers(created);
});

describe("ideas authentication", () => {
  it("rejects unauthenticated access to every operation", async () => {
    const responses = await Promise.all([
      request(app).get("/api/ideas"),
      request(app).post("/api/ideas").send({ title: "Nope" }),
      request(app).get("/api/ideas/1"),
      request(app).patch("/api/ideas/1").send({ title: "Nope" }),
      request(app).patch("/api/ideas/1/move").send({ boardStatus: "completed" }),
      request(app).delete("/api/ideas/1"),
    ]);

    for (const response of responses) {
      expect(response.status).toBe(401);
      expect(response.body.errorCode).toBe("UNAUTHENTICATED");
    }
  });
});

describe("ideas CRUD", () => {
  it("creates and reads an idea without exposing the owner", async () => {
    const { agent } = await signUp(track(uniqueUser("ideas_create")));

    const idea = await createIdea(agent, {
      title: "  Spark  ",
      description: "A rich description",
      descriptionText: "A rich description",
      boardStatus: "in_progress",
    });

    expect(idea).toMatchObject({
      title: "Spark",
      description: "A rich description",
      descriptionText: "A rich description",
      boardStatus: "in_progress",
      status: "active",
      position: 0,
    });
    expect(typeof idea.id).toBe("number");
    expect(idea).not.toHaveProperty("userId");

    const detail = await agent.get(`/api/ideas/${idea.id}`);
    expect(detail.status).toBe(200);
    expect(detail.body.data).toEqual(idea);
  });

  it("applies defaults and rejects invalid payloads", async () => {
    const { agent } = await signUp(track(uniqueUser("ideas_validate")));

    const idea = await createIdea(agent, { title: "Defaults" });
    expect(idea).toMatchObject({
      description: "",
      descriptionText: "",
      boardStatus: "planned",
      status: "active",
      position: 0,
    });

    expect((await agent.post("/api/ideas").send({})).status).toBe(400);
    expect((await agent.post("/api/ideas").send({ title: "  " })).status).toBe(400);
    expect(
      (await agent.post("/api/ideas").send({ title: "x".repeat(201) })).status
    ).toBe(400);
    expect(
      (
        await agent
          .post("/api/ideas")
          .send({ title: "Bad", boardStatus: "doing" })
      ).status
    ).toBe(400);
    expect(
      (await agent.post("/api/ideas").send({ title: "Spoof", userId: 999 }))
        .status
    ).toBe(400);
    expect((await agent.patch(`/api/ideas/${idea.id}`).send({})).status).toBe(400);
  });

  it("updates and moves its own ideas", async () => {
    const { agent } = await signUp(track(uniqueUser("ideas_update")));
    const idea = await createIdea(agent, { title: "Before" });

    const updated = await agent
      .patch(`/api/ideas/${idea.id}`)
      .send({ title: "After", description: "Detail", descriptionText: "Detail" });
    expect(updated.status).toBe(200);
    expect(updated.body.data).toMatchObject({ title: "After", description: "Detail" });

    const moved = await agent
      .patch(`/api/ideas/${idea.id}/move`)
      .send({ boardStatus: "completed" });
    expect(moved.status).toBe(200);
    expect(moved.body.data.boardStatus).toBe("completed");
    expect(moved.body.data.position).toBeGreaterThanOrEqual(0);

    expect(
      (
        await agent
          .patch(`/api/ideas/${idea.id}/move`)
          .send({ boardStatus: "nope" })
      ).status
    ).toBe(400);
  });

  it("lists only the acting user's ideas with filters and search", async () => {
    const { agent } = await signUp(track(uniqueUser("ideas_list")));

    await createIdea(agent, {
      title: "Roadmap",
      descriptionText: "Quarterly plan",
      boardStatus: "planned",
    });
    const review = await createIdea(agent, {
      title: "Review",
      descriptionText: "Quarterly retrospective",
      boardStatus: "completed",
    });

    const planned = await agent.get("/api/ideas?boardStatus=planned");
    expect(planned.status).toBe(200);
    expect(planned.body.data.items).toHaveLength(1);
    expect(planned.body.data.items[0].title).toBe("Roadmap");

    const searched = await agent.get("/api/ideas?search=retrospective");
    expect(searched.body.data.items).toHaveLength(1);
    expect(searched.body.data.items[0].title).toBe("Review");

    const empty = await agent.get("/api/ideas?search=missing");
    expect(empty.body.data.items).toEqual([]);
    expect(empty.body.data.pagination.total).toBe(0);

    // Deleting archives the idea: it leaves Active but stays in Deleted.
    expect((await agent.delete(`/api/ideas/${review.id}`)).status).toBe(200);
    const active = await agent.get("/api/ideas");
    expect(active.body.data.items.map((idea: any) => idea.title)).toEqual([
      "Roadmap",
    ]);
    const deleted = await agent.get("/api/ideas?status=archived");
    expect(deleted.body.data.items.map((idea: any) => idea.title)).toEqual([
      "Review",
    ]);
  });

  it("denies cross-user reads, updates, moves and deletes", async () => {
    const owner = await signUp(track(uniqueUser("ideas_owner")));
    const other = await signUp(track(uniqueUser("ideas_other")));
    const idea = await createIdea(owner.agent, { title: "Private idea" });

    const attempts = await Promise.all([
      other.agent.get(`/api/ideas/${idea.id}`),
      other.agent.patch(`/api/ideas/${idea.id}`).send({ title: "Stolen" }),
      other.agent
        .patch(`/api/ideas/${idea.id}/move`)
        .send({ boardStatus: "completed" }),
      other.agent.delete(`/api/ideas/${idea.id}`),
    ]);

    for (const response of attempts) {
      expect(response.status).toBe(404);
      expect(response.body.errorCode).toBe("IDEA_NOT_FOUND");
    }

    const stillOwned = await owner.agent.get(`/api/ideas/${idea.id}`);
    expect(stillOwned.status).toBe(200);

    const deleted = await owner.agent.delete(`/api/ideas/${idea.id}`);
    expect(deleted.status).toBe(200);
    const archived = await owner.agent.get(`/api/ideas/${idea.id}`);
    expect(archived.status).toBe(200);
    expect(archived.body.data.status).toBe("archived");
    expect(
      (
        await owner.agent
          .patch(`/api/ideas/${idea.id}`)
          .send({ title: "Nope" })
      ).status
    ).toBe(404);
  });
});
