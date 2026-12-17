import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import bcrypt from "bcryptjs";

test("bulk role permission changes persist atomically and create audit entries", async () => {
  const testDirectory = mkdtempSync(path.join(tmpdir(), "opream-rbac-"));
  const databasePath = path.join(testDirectory, "rbac.sqlite");
  const previousDatabasePath = process.env.DATABASE_PATH;
  process.env.DATABASE_PATH = databasePath;
  const { db, migrate } = await import("../src/database.js");
  migrate();

  const password = "integration-admin-password-123";
  db.prepare(`
    INSERT INTO users (email, password_hash, role, is_active, profile_json)
    VALUES (?, ?, 'college_admin', 1, ?)
  `).run("rbac-admin@example.invalid", bcrypt.hashSync(password, 4), JSON.stringify({ name: "RBAC Admin" }));

  const portServer = createServer();
  await new Promise((resolve, reject) => {
    portServer.once("error", reject);
    portServer.listen(0, "127.0.0.1", resolve);
  });
  const port = portServer.address().port;
  await new Promise((resolve, reject) => portServer.close((closeError) => closeError ? reject(closeError) : resolve()));

  const child = spawn(process.execPath, ["src/server.js"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      DATABASE_PATH: databasePath,
      JWT_SECRET: "integration-rbac-secret-that-is-long-enough-123",
      HOST: "127.0.0.1",
      PORT: String(port),
      COOKIE_SAME_SITE: "lax",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let logs = "";
  child.stdout.on("data", (chunk) => { logs += chunk; });
  child.stderr.on("data", (chunk) => { logs += chunk; });
  const baseUrl = `http://127.0.0.1:${port}`;

  async function request(url, token, options = {}) {
    const headers = new Headers(options.headers || {});
    if (options.body) headers.set("Content-Type", "application/json");
    if (token) headers.set("Authorization", ["Bearer", token].join(" "));
    const response = await fetch(`${baseUrl}${url}`, {
      ...options,
      headers,
    });
    return { status: response.status, body: await response.json() };
  }

  try {
    let healthy = false;
    for (let attempt = 0; attempt < 60; attempt += 1) {
      if (child.exitCode !== null) throw new Error(`Backend exited: ${logs}`);
      try {
        const response = await fetch(`${baseUrl}/health`);
        healthy = response.ok;
        if (healthy) break;
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    }
    assert.equal(healthy, true, `Backend did not start: ${logs}`);

    const login = await request("/api/auth/login", null, {
      method: "POST",
      body: JSON.stringify({ email: "rbac-admin@example.invalid", password }),
    });
    assert.equal(login.status, 200);
    const token = login.body.data.accessToken;
    const update = await request("/api/roles/permissions/bulk", token, {
      method: "PUT",
      body: JSON.stringify({
        roles: {
          student: ["student.results.view"],
          mentor: ["mentor.dashboard.view", "mentor.reports.review"],
        },
      }),
    });
    assert.equal(update.status, 200, JSON.stringify(update.body));
    assert.deepEqual(update.body.data.roles.student, ["student.results.view"]);
    assert.deepEqual(update.body.data.roles.mentor, ["mentor.dashboard.view", "mentor.reports.review"]);

    const invalidUpdate = await request("/api/roles/permissions/bulk", token, {
      method: "PUT",
      body: JSON.stringify({
        roles: {
          student: ["student.internships.view"],
          mentor: ["permission.that.does.not.exist"],
        },
      }),
    });
    assert.equal(invalidUpdate.status, 400);
    assert.deepEqual(update.body.data.roles.student, ["student.results.view"]);
    assert.deepEqual(
      db.prepare(`
        SELECT p.permission_key AS key
        FROM role_permissions rp
        JOIN roles r ON r.id=rp.role_id
        JOIN permissions p ON p.id=rp.permission_id
        WHERE r.role_key='student' ORDER BY p.permission_key
      `).all().map((row) => row.key),
      ["student.results.view"],
    );

    const auditRows = db.prepare(`
      SELECT details_json FROM audit_logs WHERE action='rbac.role_permissions.update' ORDER BY id
    `).all().map((row) => JSON.parse(row.details_json));
    assert.equal(auditRows.length, 2);
    assert.deepEqual(auditRows.map((row) => row.role).sort(), ["mentor", "student"]);
  } finally {
    if (child.exitCode === null) {
      child.kill();
      await new Promise((resolve) => child.once("exit", resolve));
    }
    db.close();
    if (previousDatabasePath === undefined) delete process.env.DATABASE_PATH;
    else process.env.DATABASE_PATH = previousDatabasePath;
    rmSync(testDirectory, { recursive: true, force: true });
  }
});
