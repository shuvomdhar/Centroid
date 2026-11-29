import { describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "./helpers";

describe("health and readiness", () => {
  it("reports liveness without requiring a session", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe("ok");
    expect(response.body.data).not.toHaveProperty("DATABASE_URL");
  });

  it("reports readiness from the database without leaking internals", async () => {
    const response = await request(app).get("/api/ready");

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({ ready: true });
    expect(JSON.stringify(response.body)).not.toMatch(/postgres|password|DATABASE/i);
  });
});
