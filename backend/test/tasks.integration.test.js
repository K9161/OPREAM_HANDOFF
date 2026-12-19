import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import bcrypt from "bcryptjs";

test("students can submit and update their assigned task through the API", async () => {
  const testDirectory = mkdtempSync(path.join(tmpdir(), "opream-tasks-"));
  const databasePath = path.join(testDirectory, "tasks.sqlite");
  const previousDatabasePath = process.env.DATABASE_PATH;
  process.env.DATABASE_PATH = databasePath;
  const { db, migrate } = await import("../src/database.js");
  migrate();

  const userId = Number(db.prepare(`
    INSERT INTO users (email, password_hash, role, is_active, profile_json)
    VALUES ('task-student@example.invalid', ?, 'student', 1, ?)
  `).run(bcrypt.hashSync("task-student-password-123", 4), JSON.stringify({ name: "Task Student" })).lastInsertRowid);
  const studentId = Number(db.prepare(`
    INSERT INTO students (user_id, name_en, national_id, university_id, email, status)
    VALUES (?, 'Task Student', '10000000000009', 'TASK-STUDENT-01', 'task-student@example.invalid', 'active')
  `).run(userId).lastInsertRowid);
  const opportunityId = Number(db.prepare(`
    INSERT INTO opportunities (title, status) VALUES ('Task Integration Opportunity', 'published')
  `).run().lastInsertRowid);
  const placementId = Number(db.prepare(`
    INSERT INTO placements (student_id, opportunity_id, status) VALUES (?, ?, 'Active')
  `).run(studentId, opportunityId).lastInsertRowid);
  const taskId = Number(db.prepare(`
    INSERT INTO tasks (placement_id, title, description) VALUES (?, 'API Task', 'Submit notes or a URL')
  `).run(placementId).lastInsertRowid);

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
      JWT_SECRET: "integration-task-secret-that-is-long-enough-123",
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
    const response = await fetch(`${baseUrl}${url}`, { ...options, headers });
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
      body: JSON.stringify({ email: "task-student@example.invalid", password: "task-student-password-123" }),
    });
    assert.equal(login.status, 200);
    const token = login.body.data.accessToken;

    const tasks = await request("/api/tasks", token);
    assert.equal(tasks.status, 200);
    assert.equal(tasks.body.data.length, 1);
    assert.equal(tasks.body.data[0].id, taskId);
    assert.equal(tasks.body.data[0].submission_status, "assigned");

    const firstSubmission = await request(`/api/tasks/${taskId}/submissions`, token, {
      method: "POST",
      body: JSON.stringify({ notes: "Initial submission", url: "https://example.invalid/repository" }),
    });
    assert.equal(firstSubmission.status, 201);
    assert.equal(firstSubmission.body.data.notes, "Initial submission");

    const updatedSubmission = await request(`/api/tasks/${taskId}/submissions`, token, {
      method: "POST",
      body: JSON.stringify({ notes: "Revised submission", url: "https://example.invalid/repository-v2" }),
    });
    assert.equal(updatedSubmission.status, 200);
    assert.equal(updatedSubmission.body.data.notes, "Revised submission");
    assert.equal(db.prepare("SELECT COUNT(*) AS count FROM task_submissions WHERE task_id=? AND student_id=?").get(taskId, studentId).count, 1);

    const refreshedTasks = await request("/api/tasks", token);
    assert.equal(refreshedTasks.body.data[0].submission_status, "Submitted");
    assert.equal(refreshedTasks.body.data[0].submission_notes, "Revised submission");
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
