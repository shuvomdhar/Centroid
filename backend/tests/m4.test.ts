import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import {
  app,
  cleanupUsers,
  origin,
  signUp,
  uniqueUser,
  type TestUser,
} from "./helpers";

const created: string[] = [];

function track(user: TestUser): TestUser {
  created.push(user.email);
  return user;
}

afterAll(async () => {
  await cleanupUsers(created);
});

describe("authentication guard", () => {
  it("rejects unauthenticated access to protected endpoints", async () => {
    const cases = [
      request(app).get("/api/profile"),
      request(app).patch("/api/profile").send({ name: "Nope" }),
      request(app).get("/api/settings/appearance"),
      request(app)
        .patch("/api/settings/appearance")
        .send({ theme: "dark" }),
      request(app).get("/api/sessions"),
      request(app).delete("/api/sessions/1"),
    ];

    for (const response of await Promise.all(cases)) {
      expect(response.status).toBe(401);
      expect(response.body.errorCode).toBe("UNAUTHENTICATED");
    }
  });
});

describe("profile", () => {
  it("reads the authenticated user and includes optional image", async () => {
    const { agent, user, id } = await signUp(track(uniqueUser("profile")));

    const response = await agent.get("/api/profile");

    expect(response.status).toBe(200);
    expect(response.body.data.id).toBe(id);
    expect(response.body.data.email).toBe(user.email);
    expect(response.body.data).toHaveProperty("image", null);
  });

  it("updates name and image, and can clear the image", async () => {
    const { agent } = await signUp(track(uniqueUser("profile_update")));

    const named = await agent
      .patch("/api/profile")
      .send({ name: "  Renamed User  " });
    expect(named.status).toBe(200);
    expect(named.body.data.name).toBe("Renamed User");

    const withImage = await agent
      .patch("/api/profile")
      .send({ image: "https://example.com/avatar.png" });
    expect(withImage.status).toBe(200);
    expect(withImage.body.data.image).toBe("https://example.com/avatar.png");

    const cleared = await agent.patch("/api/profile").send({ image: null });
    expect(cleared.status).toBe(200);
    expect(cleared.body.data.image).toBeNull();
  });

  it("rejects empty bodies, invalid images and identity fields", async () => {
    const { agent } = await signUp(track(uniqueUser("profile_invalid")));

    expect((await agent.patch("/api/profile").send({})).status).toBe(400);
    expect(
      (await agent.patch("/api/profile").send({ name: "   " })).status
    ).toBe(400);
    expect(
      (await agent.patch("/api/profile").send({ image: "not-a-url" })).status
    ).toBe(400);
    expect(
      (
        await agent
          .patch("/api/profile")
          .send({ name: "Ok", email: "attacker@example.com" })
      ).status
    ).toBe(400);
    expect(
      (await agent.patch("/api/profile").send({ name: "Ok", id: 999 })).status
    ).toBe(400);
  });

  it("keeps users isolated from each other", async () => {
    const first = await signUp(track(uniqueUser("profile_a")));
    const second = await signUp(track(uniqueUser("profile_b")));

    await first.agent.patch("/api/profile").send({ name: "Only First" });

    const firstProfile = await first.agent.get("/api/profile");
    const secondProfile = await second.agent.get("/api/profile");

    expect(firstProfile.body.data.name).toBe("Only First");
    expect(secondProfile.body.data.name).toBe("Test profile_b");
    expect(secondProfile.body.data.name).not.toBe("Only First");
  });
});

describe("appearance settings", () => {
  it("defaults to system and persists allowed themes", async () => {
    const { agent } = await signUp(track(uniqueUser("appearance")));

    const initial = await agent.get("/api/settings/appearance");
    expect(initial.status).toBe(200);
    expect(initial.body.data.theme).toBe("system");

    const updated = await agent
      .patch("/api/settings/appearance")
      .send({ theme: "dark" });
    expect(updated.status).toBe(200);
    expect(updated.body.data.theme).toBe("dark");

    const reread = await agent.get("/api/settings/appearance");
    expect(reread.body.data.theme).toBe("dark");
  });

  it("rejects unsupported theme values and unknown fields", async () => {
    const { agent } = await signUp(track(uniqueUser("appearance_invalid")));

    expect(
      (
        await agent
          .patch("/api/settings/appearance")
          .send({ theme: "neon" })
      ).status
    ).toBe(400);
    expect(
      (
        await agent
          .patch("/api/settings/appearance")
          .send({ theme: "dark", userId: 2 })
      ).status
    ).toBe(400);
  });
});

describe("sessions", () => {
  it("lists sessions without tokens and marks the current one", async () => {
    const { agent } = await signUp(track(uniqueUser("sessions")));

    const response = await agent.get("/api/sessions");

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data.items)).toBe(true);
    expect(response.body.data.items.length).toBeGreaterThanOrEqual(1);
    expect(response.body.data.items.some((s: any) => s.current)).toBe(true);
    expect(response.body.data.pagination).toMatchObject({
      page: 1,
      pageSize: 20,
    });

    for (const session of response.body.data.items) {
      expect(session).not.toHaveProperty("token");
      expect(typeof session.id).toBe("number");
    }
  });

  it("paginates the list and rejects invalid page values", async () => {
    const { agent } = await signUp(track(uniqueUser("sessions_page")));

    const first = await agent.get("/api/sessions?page=1&pageSize=1");
    expect(first.status).toBe(200);
    expect(first.body.data.items).toHaveLength(1);
    expect(first.body.data.pagination).toMatchObject({
      page: 1,
      pageSize: 1,
      hasPreviousPage: false,
    });

    const empty = await agent.get("/api/sessions?page=9999&pageSize=1");
    expect(empty.body.data.items).toHaveLength(0);
    expect(empty.body.data.pagination.hasNextPage).toBe(false);

    expect((await agent.get("/api/sessions?page=0")).status).toBe(400);
    expect((await agent.get("/api/sessions?pageSize=101")).status).toBe(400);
    expect((await agent.get("/api/sessions?page=abc")).status).toBe(400);
  });

  it("revokes own sessions but not another user's session", async () => {
    const userA = await signUp(track(uniqueUser("sessions_a")));
    const userB = await signUp(track(uniqueUser("sessions_b")));

    // Create a second session for user A.
    const secondAgent = request.agent(app);
    const signIn = await secondAgent
      .post("/api/auth/sign-in/email")
      .set("Origin", origin)
      .send({ email: userA.user.email, password: userA.user.password });
    expect(signIn.status).toBe(200);

    const listA = await userA.agent.get("/api/sessions");
    expect(listA.body.data.items.length).toBeGreaterThanOrEqual(2);

    // A cannot see or revoke B's session.
    const listB = await userB.agent.get("/api/sessions");
    const bSessionId = listB.body.data.items[0].id;

    const crossUser = await userA.agent.delete(`/api/sessions/${bSessionId}`);
    expect(crossUser.status).toBe(404);
    expect(crossUser.body.errorCode).toBe("SESSION_NOT_FOUND");

    // A can revoke its own non-current session.
    const other = listA.body.data.items.find((s: any) => !s.current);
    const revoke = await userA.agent.delete(`/api/sessions/${other.id}`);
    expect(revoke.status).toBe(200);

    const after = await userA.agent.get("/api/sessions");
    expect(after.body.data.items.some((s: any) => s.id === other.id)).toBe(false);
  });

  it("rejects malformed session ids", async () => {
    const { agent } = await signUp(track(uniqueUser("sessions_invalid")));

    expect((await agent.delete("/api/sessions/abc")).status).toBe(400);
    expect((await agent.delete("/api/sessions/0")).status).toBe(400);
  });
});
