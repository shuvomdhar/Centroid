import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import prisma from "../src/core/config/prisma";
import ApplicationService from "../src/modules/Applications/services/application.service";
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

beforeAll(async () => {
  // The registry is developer-seeded; make sure it exists for the tests.
  await ApplicationService.seedRegistry();
});

afterAll(async () => {
  await prisma.application.deleteMany({ where: { key: "hidden-feature" } });
  await cleanupUsers(created);
});

describe("application registry", () => {
  it("requires authentication", async () => {
    expect((await request(app).get("/api/applications")).status).toBe(401);
    expect((await request(app).get("/api/applications/notes")).status).toBe(401);
  });

  it("lists only approved metadata with shared pagination", async () => {
    const { agent } = await signUp(track(uniqueUser("registry")));

    const response = await agent.get("/api/applications");

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data.items)).toBe(true);
    expect(response.body.data.items.length).toBeGreaterThan(0);
    expect(response.body.data.pagination).toMatchObject({
      page: 1,
      pageSize: 20,
      hasPreviousPage: false,
    });

    for (const item of response.body.data.items) {
      expect(item).toEqual(
        expect.objectContaining({
          key: expect.any(String),
          label: expect.any(String),
          description: expect.any(String),
          route: expect.any(String),
          iconKey: expect.any(String),
          status: expect.any(String),
          displayOrder: expect.any(Number),
        })
      );
      expect(item).not.toHaveProperty("id");
      expect(item).not.toHaveProperty("createdAt");
      expect(item).not.toHaveProperty("updatedAt");
    }

    const orders = response.body.data.items.map((i: any) => i.displayOrder);
    expect(orders).toEqual([...orders].sort((a, b) => a - b));

    // Statuses reflect real availability: all three built-in areas are live.
    for (const key of ["notes", "safekey", "expenses"]) {
      expect(
        response.body.data.items.find((i: any) => i.key === key)?.status
      ).toBe("available");
    }
    expect(response.body.data.items).toHaveLength(3);
  });

  it("paginates the list and validates query parameters", async () => {
    const { agent } = await signUp(track(uniqueUser("registry_page")));

    const first = await agent.get("/api/applications?page=1&pageSize=1");
    expect(first.status).toBe(200);
    expect(first.body.data.items).toHaveLength(1);
    expect(first.body.data.pagination).toMatchObject({
      page: 1,
      pageSize: 1,
      hasNextPage: true,
    });
    expect(first.body.data.pagination.total).toBeGreaterThan(1);

    const second = await agent.get("/api/applications?page=2&pageSize=1");
    expect(second.body.data.items[0].key).not.toBe(
      first.body.data.items[0].key
    );

    expect((await agent.get("/api/applications?page=0")).status).toBe(400);
    expect((await agent.get("/api/applications?pageSize=101")).status).toBe(400);
    expect((await agent.get("/api/applications?unknown=1")).status).toBe(400);
  });

  it("returns one approved entry by key with deliberate not-found responses", async () => {
    const { agent } = await signUp(track(uniqueUser("registry_detail")));

    const found = await agent.get("/api/applications/notes");
    expect(found.status).toBe(200);
    expect(found.body.data.key).toBe("notes");
    expect(found.body.data).not.toHaveProperty("id");

    const missing = await agent.get("/api/applications/does-not-exist");
    expect(missing.status).toBe(404);
    expect(missing.body.errorCode).toBe("APPLICATION_NOT_FOUND");

    expect((await agent.get("/api/applications/Notes")).status).toBe(400);
    expect((await agent.get("/api/applications/bad_key")).status).toBe(400);
  });

  it("hides disabled entries from list and detail", async () => {
    const { agent } = await signUp(track(uniqueUser("registry_disabled")));

    await prisma.application.create({
      data: {
        key: "hidden-feature",
        label: "Hidden",
        description: "Hidden",
        route: "/workspace/hidden",
        iconKey: "lock",
        status: "disabled",
        displayOrder: 99,
      },
    });

    const list = await agent.get("/api/applications");
    expect(
      list.body.data.items.some((i: any) => i.key === "hidden-feature")
    ).toBe(false);

    const detail = await agent.get("/api/applications/hidden-feature");
    expect(detail.status).toBe(404);
    expect(detail.body.errorCode).toBe("APPLICATION_NOT_FOUND");
  });

  it("exposes no create, update or delete operations to ordinary users", async () => {
    const { agent } = await signUp(track(uniqueUser("registry_mutation")));
    const before = await prisma.application.count();

    expect(
      (
        await agent
          .post("/api/applications")
          .send({ key: "rogue", label: "Rogue" })
      ).status
    ).toBe(404);
    expect(
      (
        await agent
          .patch("/api/applications/notes")
          .send({ label: "Hacked" })
      ).status
    ).toBe(404);
    expect((await agent.delete("/api/applications/notes")).status).toBe(404);
    expect(
      (await agent.put("/api/applications/notes").send({ label: "Hacked" }))
        .status
    ).toBe(404);

    expect(await prisma.application.count()).toBe(before);

    const notes = await agent.get("/api/applications/notes");
    expect(notes.body.data.label).toBe("Notes");
  });

  it("returns a stable 400 for malformed JSON", async () => {
    const { agent } = await signUp(track(uniqueUser("bad_json")));

    const response = await agent
      .patch("/api/profile")
      .set("Content-Type", "application/json")
      .send('{"name":');

    expect(response.status).toBe(400);
    expect(response.body.errorCode).toBe("INVALID_JSON");
  });

  it("seeding is idempotent", async () => {
    await ApplicationService.seedRegistry();
    const afterFirst = await prisma.application.count();

    await ApplicationService.seedRegistry();
    expect(await prisma.application.count()).toBe(afterFirst);
  });
});
