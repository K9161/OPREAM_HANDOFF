import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import bcrypt from "bcryptjs";

test("company and placement data is scoped to the authenticated user", async () => {
  const testDirectory = mkdtempSync(path.join(tmpdir(), "opream-security-"));
  const databasePath = path.join(testDirectory, "security.sqlite");
  const previousDatabasePath = process.env.DATABASE_PATH;
  process.env.DATABASE_PATH = databasePath;
  const { db, migrate } = await import("../src/database.js");
  migrate();
  const passwords = {
    admin: "test-admin-password-123",
    companyOne: "test-company-password-123",
    companyTwo: "test-company-two-password-123",
    student: "test-student-password-123",
    mentorOne: "test-mentor-password-123",
    mentorTwo: "test-mentor-two-password-123",
  };
  const insertUser = db.prepare(`
    INSERT INTO users (email, password_hash, role, is_active, profile_json)
    VALUES (?, ?, ?, 1, ?)
  `);
  const userIds = {};
  for (const [key, role, email] of [
    ["admin", "college_admin", "admin@example.invalid"],
    ["companyOne", "company", "company-one@example.invalid"],
    ["companyTwo", "company", "company-two@example.invalid"],
    ["student", "student", "student@example.invalid"],
    ["mentorOne", "mentor", "mentor-one@example.invalid"],
    ["mentorTwo", "mentor", "mentor-two@example.invalid"],
  ]) {
    userIds[key] = Number(insertUser.run(email, bcrypt.hashSync(passwords[key], 4), role, JSON.stringify({ name: key })).lastInsertRowid);
  }
  const firstStudentId = Number(db.prepare(`
    INSERT INTO students (user_id, name_en, national_id, university_id, email, status)
    VALUES (?, 'Student One', '10000000000001', 'STU-001', 'student@example.invalid', 'active')
  `).run(userIds.student).lastInsertRowid);
  const secondStudentId = Number(db.prepare(`
    INSERT INTO students (name_en, national_id, university_id, email, status)
    VALUES ('Student Two', '10000000000002', 'STU-002', 'student-two@example.invalid', 'active')
  `).run().lastInsertRowid);
  const companyOneId = Number(db.prepare("INSERT INTO companies (name) VALUES ('Company One')").run().lastInsertRowid);
  const companyTwoId = Number(db.prepare("INSERT INTO companies (name) VALUES ('Company Two')").run().lastInsertRowid);
  const firstOpportunityId = Number(db.prepare(`
    INSERT INTO opportunities (company_id, title, status) VALUES (?, 'First Opportunity', 'published')
  `).run(companyOneId).lastInsertRowid);
  const secondOpportunityId = Number(db.prepare(`
    INSERT INTO opportunities (company_id, title, status) VALUES (?, 'Second Opportunity', 'published')
  `).run(companyTwoId).lastInsertRowid);
  const firstPlacementId = Number(db.prepare(`
    INSERT INTO placements (student_id, opportunity_id, status) VALUES (?, ?, 'Active')
  `).run(firstStudentId, firstOpportunityId).lastInsertRowid);
  const secondPlacementId = Number(db.prepare(`
    INSERT INTO placements (student_id, opportunity_id, status) VALUES (?, ?, 'Active')
  `).run(secondStudentId, secondOpportunityId).lastInsertRowid);
  const firstApplicationId = Number(db.prepare(`
    INSERT INTO applications (student_id, opportunity_id) VALUES (?, ?)
  `).run(firstStudentId, firstOpportunityId).lastInsertRowid);
  const secondApplicationId = Number(db.prepare(`
    INSERT INTO applications (student_id, opportunity_id) VALUES (?, ?)
  `).run(firstStudentId, secondOpportunityId).lastInsertRowid);
  db.prepare("INSERT INTO placement_mentors (placement_id, mentor_user_id) VALUES (?, ?)").run(firstPlacementId, userIds.mentorOne);
  for (const placementId of [firstPlacementId, secondPlacementId]) {
    const sessionId = Number(db.prepare(`
      INSERT INTO training_sessions (placement_id, title) VALUES (?, 'Training Session')
    `).run(placementId).lastInsertRowid);
    db.prepare("INSERT INTO attendance (session_id, student_id, status) VALUES (?, ?, 'present')").run(sessionId, placementId === firstPlacementId ? firstStudentId : secondStudentId);
    db.prepare("INSERT INTO tasks (placement_id, title) VALUES (?, 'Placement task')").run(placementId);
  }
  const publishedExamId = Number(db.prepare(`
    INSERT INTO exams (opportunity_id, title, status, release_at) VALUES (?, 'Published exam', 'published', '2000-01-01')
  `).run(firstOpportunityId).lastInsertRowid);
  db.prepare(`
    INSERT INTO exam_questions (exam_id, question_type, text, options_json, answer_key_json)
    VALUES (?, 'multiple-choice', 'Question text', '["A","B"]', '{"answer":"A"}')
  `).run(publishedExamId);
  const unrelatedExamId = Number(db.prepare(`
    INSERT INTO exams (opportunity_id, title, status, release_at) VALUES (?, 'Unassigned exam', 'published', '2000-01-01')
  `).run(secondOpportunityId).lastInsertRowid);
  const draftExamId = Number(db.prepare(`
    INSERT INTO exams (opportunity_id, title, status) VALUES (?, 'Draft exam', 'draft')
  `).run(firstOpportunityId).lastInsertRowid);
  const studentNotificationId = Number(db.prepare(`
  INSERT INTO notifications (user_id, title, body, category)
  VALUES (?, 'Private notice', 'Student-only notification', 'account')
  `).run(userIds.student).lastInsertRowid);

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
      JWT_SECRET: "integration-test-secret-that-is-long-enough-123456",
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
  const pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

  async function request(url, token, options = {}) {
    const response = await fetch(`${baseUrl}${url}`, {
      ...options,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
    const body = await response.json();
    return { status: response.status, body };
  }

  async function login(email, password) {
    const result = await request("/api/auth/login", null, {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    assert.equal(result.status, 200, JSON.stringify(result.body));
    return result.body.data.accessToken;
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
        await pause(100);
      }
    }
    assert.equal(healthy, true, `Backend did not start: ${logs}`);

    const adminToken = await login("admin@example.invalid", passwords.admin);
    const companyOneToken = await login("company-one@example.invalid", passwords.companyOne);
    const companyTwoToken = await login("company-two@example.invalid", passwords.companyTwo);
    const studentToken = await login("student@example.invalid", passwords.student);
    const mentorOneToken = await login("mentor-one@example.invalid", passwords.mentorOne);
    const mentorTwoToken = await login("mentor-two@example.invalid", passwords.mentorTwo);

    const importPayload = {
      nameAr: "طالب جديد",
      nameEn: "Imported Student",
      nationalId: "44444444444444",
      universityId: "STU4444",
      email: "imported-student@example.invalid",
      mobile: "01123456789",
      department: "Computer Science",
      level: 3,
      gpa: 3.5,
    };
    const importedStudents = await request("/api/students/import", adminToken, {
      method: "POST",
      body: JSON.stringify({ mode: "create", rows: [importPayload] }),
    });
    assert.equal(importedStudents.status, 200);
    assert.equal(importedStudents.body.data.imported, 1);
    assert.equal((await request("/api/students/import", adminToken, {
      method: "POST",
      body: JSON.stringify({ mode: "invalid", rows: [importPayload] }),
    })).status, 400);
    const duplicateStudentImport = await request("/api/students/import", adminToken, {
      method: "POST",
      body: JSON.stringify({ mode: "create", rows: [importPayload] }),
    });
    assert.equal(duplicateStudentImport.body.data.imported, 0);
    assert.equal(duplicateStudentImport.body.data.skipped.length, 1);
    const updatedStudentImport = await request("/api/students/import", adminToken, {
      method: "POST",
      body: JSON.stringify({ mode: "upsert", rows: [{ ...importPayload, nameEn: "Updated Student" }] }),
    });
    assert.equal(updatedStudentImport.body.data.updated, 1);
    assert.equal(db.prepare("SELECT name_en FROM students WHERE university_id='STU4444'").get().name_en, "Updated Student");

    for (const [companyToken, companyId] of [[companyOneToken, companyOneId], [companyTwoToken, companyTwoId]]) {
      const linked = await request(`/api/companies/${companyId}/account`, adminToken, {
        method: "PUT",
        body: JSON.stringify({ userId: companyToken === companyOneToken ? userIds.companyOne : userIds.companyTwo }),
      });
      assert.equal(linked.status, 200, JSON.stringify(linked.body));
    }

    const suspendedCompany = await request(`/api/companies/${companyTwoId}/status`, adminToken, {
      method: "PATCH",
      body: JSON.stringify({ status: "suspended", reason: "Contract compliance review requires temporary suspension." }),
    });
    assert.equal(suspendedCompany.status, 200, JSON.stringify(suspendedCompany.body));
    assert.equal(suspendedCompany.body.data.status, "suspended");
    const reinstatedCompany = await request(`/api/companies/${companyTwoId}/status`, adminToken, {
      method: "PATCH",
      body: JSON.stringify({ status: "active" }),
    });
    assert.equal(reinstatedCompany.status, 200);
    assert.equal((await request(`/api/companies/${companyTwoId}/status`, companyOneToken, {
      method: "PATCH",
      body: JSON.stringify({ status: "suspended", reason: "Unauthorized status change attempt." }),
    })).status, 403);

    const companyOneOpportunities = await request("/api/opportunities", companyOneToken);
    assert.deepEqual(companyOneOpportunities.body.data.map((item) => item.id), [firstOpportunityId]);
    const crossCompanyOpportunity = await request(`/api/opportunities/${secondOpportunityId}`, companyOneToken);
    assert.equal(crossCompanyOpportunity.status, 404);
    const crossCompanyUpdate = await request(`/api/opportunities/${secondOpportunityId}`, companyOneToken, {
      method: "PATCH",
      body: JSON.stringify({ title: "Tampered by another company" }),
    });
    assert.equal(crossCompanyUpdate.status, 403);
    const crossCompanyPublish = await request(`/api/opportunities/${secondOpportunityId}/publish`, companyOneToken, { method: "POST" });
    assert.equal(crossCompanyPublish.status, 403);
    const companyPublish = await request(`/api/opportunities/${firstOpportunityId}/publish`, companyOneToken, { method: "POST" });
    assert.equal(companyPublish.status, 403);

    const createdOpportunity = await request("/api/opportunities", companyOneToken, {
      method: "POST",
      body: JSON.stringify({ companyId: companyTwoId, title: "Owned opportunity", status: "published" }),
    });
    assert.equal(createdOpportunity.status, 201, JSON.stringify(createdOpportunity.body));
    assert.equal(createdOpportunity.body.data.company_id, companyOneId);
    assert.equal(createdOpportunity.body.data.status, "draft");

    const companyOneApplications = await request("/api/applications", companyOneToken);
    assert.deepEqual(companyOneApplications.body.data.map((item) => item.id), [firstApplicationId]);
    const companyTwoApplications = await request("/api/applications", companyTwoToken);
    assert.deepEqual(companyTwoApplications.body.data.map((item) => item.id), [secondApplicationId]);

    const companyOneAttendance = await request(`/api/placements/${firstPlacementId}/attendance`, companyOneToken);
    assert.equal(companyOneAttendance.status, 200);
    const companyCrossAttendance = await request(`/api/placements/${secondPlacementId}/attendance`, companyOneToken);
    assert.equal(companyCrossAttendance.status, 403);
    const mentorAssignedAttendance = await request(`/api/placements/${firstPlacementId}/attendance`, mentorOneToken);
    assert.equal(mentorAssignedAttendance.status, 200);
    const mentorUnassignedAttendance = await request(`/api/placements/${secondPlacementId}/attendance`, mentorOneToken);
    assert.equal(mentorUnassignedAttendance.status, 403);
    const mentorCrossAttendance = await request(`/api/placements/${firstPlacementId}/attendance`, mentorTwoToken);
    assert.equal(mentorCrossAttendance.status, 403);

    const studentUnassignedTasks = await request(`/api/placements/${secondPlacementId}/tasks`, studentToken);
    assert.equal(studentUnassignedTasks.status, 403);
    const mentorUnassignedTasks = await request(`/api/placements/${secondPlacementId}/tasks`, mentorTwoToken);
    assert.equal(mentorUnassignedTasks.status, 403);
    const linkedTasks = await request(`/api/placements/${firstPlacementId}/tasks`, studentToken);
    assert.equal(linkedTasks.status, 200);

    const examList = await request("/api/exams", studentToken);
    assert.deepEqual(examList.body.data.map((item) => item.id), [publishedExamId]);
    const examDetails = await request(`/api/exams/${publishedExamId}`, studentToken);
    assert.equal(examDetails.status, 200);
    assert.equal("answer_key_json" in examDetails.body.data.questions[0], false);
    assert.equal((await request(`/api/exams/${unrelatedExamId}`, studentToken)).status, 404);
    assert.equal((await request(`/api/exams/${draftExamId}`, studentToken)).status, 404);

    const privateNotificationAttempt = await request(`/api/notifications/${studentNotificationId}/read`, companyOneToken, { method: "POST" });
    assert.equal(privateNotificationAttempt.status, 404);
    assert.equal(db.prepare("SELECT read FROM notifications WHERE id=?").get(studentNotificationId).read, 0);
    const notificationOwnerRead = await request(`/api/notifications/${studentNotificationId}/read`, studentToken, { method: "POST" });
    assert.equal(notificationOwnerRead.status, 200);
    assert.equal(notificationOwnerRead.body.data.user_id, userIds.student);

    const adminPermission = await request("/api/roles", adminToken);
    assert.equal(adminPermission.status, 200);
    assert.equal((await request("/api/roles", studentToken)).status, 403);
    assert.equal(db.prepare("SELECT COUNT(*) AS count FROM audit_logs WHERE action='company.account.link'").get().count, 2);
    assert.equal(db.prepare("SELECT COUNT(*) AS count FROM audit_logs WHERE action='company.status.change'").get().count, 2);

    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetTokenHash = crypto.createHash("sha256").update(resetToken).digest("hex");
    db.prepare(`
      INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
      VALUES (?, ?, ?)
    `).run(userIds.student, resetTokenHash, new Date(Date.now() + 60 * 60 * 1000).toISOString());
    const resetResult = await request("/api/auth/reset-password", null, {
      method: "POST",
      body: JSON.stringify({ token: resetToken, password: "new-student-password-456" }),
    });
    assert.equal(resetResult.status, 200, JSON.stringify(resetResult.body));
    assert.equal((await request("/api/auth/reset-password", null, {
      method: "POST",
      body: JSON.stringify({ token: resetToken, password: "another-student-password-456" }),
    })).status, 400);
    assert.equal((await request("/api/auth/login", null, {
      method: "POST",
      body: JSON.stringify({ email: "student@example.invalid", password: passwords.student }),
    })).status, 401);
    assert.equal((await request("/api/auth/login", null, {
      method: "POST",
      body: JSON.stringify({ email: "student@example.invalid", password: "new-student-password-456" }),
    })).status, 200);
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
