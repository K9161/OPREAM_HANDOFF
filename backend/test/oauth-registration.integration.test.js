import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

test("OAuth registration validates roles and stores a protected one-time profile state", async () => {
  const testDirectory = mkdtempSync(path.join(tmpdir(), "opream-oauth-registration-"));
  const databasePath = path.join(testDirectory, "oauth.sqlite");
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
      JWT_SECRET: "integration-oauth-registration-secret-123456",
      HOST: "127.0.0.1",
      PORT: String(port),
      COOKIE_SAME_SITE: "lax",
      FRONTEND_BASE_URL: "http://localhost:5173",
      OAUTH_CALLBACK_BASE_URL: `http://127.0.0.1:${port}`,
      GOOGLE_CLIENT_ID: "test-google-client",
      GOOGLE_CLIENT_SECRET: "test-google-secret",
      SMTP_HOST: "smtp.example.invalid",
      SMTP_PORT: "587",
      SMTP_USER: "test-user",
      SMTP_PASSWORD: "test-password",
      SMTP_FROM: "no-reply@example.invalid",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let logs = "";
  child.stdout.on("data", (chunk) => { logs += chunk; });
  child.stderr.on("data", (chunk) => { logs += chunk; });
  const baseUrl = `http://127.0.0.1:${port}`;

  async function request(url, body) {
    const response = await fetch(`${baseUrl}${url}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return { response, body: await response.json() };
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

    const options = await fetch(`${baseUrl}/api/auth/options`).then((response) => response.json());
    assert.equal(options.data.google, true);
    assert.equal(options.data.emailVerification, true);

    const unsupportedRole = await request("/api/auth/oauth/google/register", {
      role: "college_admin",
      fullName: "Test Administrator",
      phone: "+12025550123",
    });
    assert.equal(unsupportedRole.response.status, 400);
    assert.equal(unsupportedRole.body.code, "INVALID_ROLE");

    const incompleteProfile = await request("/api/auth/oauth/google/register", {
      role: "student",
      fullName: "Test Student",
      phone: "+12025550123",
      nationalId: "123",
    });
    assert.equal(incompleteProfile.response.status, 400);
    assert.equal(incompleteProfile.body.code, "STUDENT_PROFILE_REQUIRED");

    const started = await request("/api/auth/oauth/google/register", {
      role: "student",
      fullName: "Test Student",
      phone: "+12025550123",
      nationalId: "12345678901234",
      universityId: "STUDENT-TEST-1",
      college: "Engineering",
      department: "Computer Science",
    });
    assert.equal(started.response.status, 200, JSON.stringify(started.body));
    const authorization = new URL(started.body.data.authorizeUrl);
    assert.equal(authorization.origin, "https://accounts.google.com");
    assert.equal(authorization.searchParams.get("client_id"), "test-google-client");
    assert.equal(authorization.searchParams.get("redirect_uri"), `${baseUrl}/api/auth/oauth/google/callback`);

    const state = authorization.searchParams.get("state");
    const setCookie = started.response.headers.get("set-cookie") || "";
    assert.ok(state);
    assert.ok(setCookie.includes(`opream_oauth_state=${state}`));
    assert.ok(setCookie.includes("HttpOnly"));
    assert.ok(setCookie.includes("Path=/api/auth/oauth"));

    const db = new DatabaseSync(databasePath);
    try {
      const savedState = db.prepare("SELECT provider, signup_json FROM oauth_states WHERE state_hash=?")
        .get(crypto.createHash("sha256").update(state).digest("hex"));
      assert.equal(savedState.provider, "google");
      assert.ok(savedState.signup_json);
      assert.ok(!savedState.signup_json.includes("12345678901234"));
    } finally {
      db.close();
    }
  } finally {
    if (child.exitCode === null) {
      child.kill();
      await new Promise((resolve) => child.once("exit", resolve));
    }
    rmSync(testDirectory, { recursive: true, force: true });
  }
});
