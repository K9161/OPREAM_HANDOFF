import "dotenv/config";
import test from "node:test";
import assert from "node:assert/strict";
import { db, migrate } from "../src/database.js";

test("migrations create core relational tables", () => {
  migrate();
  const tables = db.prepare(`
    SELECT name FROM sqlite_master
    WHERE type='table' AND name NOT LIKE 'sqlite_%'
  `).all().map((row) => row.name);

  for (const table of [
    "users",
    "refresh_tokens",
    "password_reset_tokens",
    "seasons",
    "students",
    "eligibility_history",
    "companies",
    "company_accounts",
    "opportunities",
    "applications",
    "placements",
    "placement_mentors",
    "exams",
    "exam_questions",
    "training_sessions",
    "attendance",
    "tasks",
    "evaluations",
    "certificates",
    "notifications",
    "audit_logs",
  ]) {
    assert.ok(tables.includes(table), `Missing table: ${table}`);
  }
  const companyColumns = db.prepare("PRAGMA table_info(companies)").all().map((column) => column.name);
  assert.ok(companyColumns.includes("sector"));
  assert.ok(companyColumns.includes("capacity"));
  const oauthStateColumns = db.prepare("PRAGMA table_info(oauth_states)").all().map((column) => column.name);
  assert.ok(oauthStateColumns.includes("signup_json"));
});

test("foreign key enforcement is enabled", () => {
  const result = db.prepare("PRAGMA foreign_keys").get();
  assert.equal(result.foreign_keys, 1);
});

test("RBAC defaults seed once and can persist administrator changes", () => {
  const defaultPermission = db.prepare(`
    SELECT 1 FROM role_permissions rp
    JOIN roles r ON r.id=rp.role_id
    JOIN permissions p ON p.id=rp.permission_id
    WHERE r.role_key='college_admin' AND p.permission_key='college.permissions.manage'
  `).get();
  assert.ok(defaultPermission);

  const studentRole = db.prepare("SELECT id FROM roles WHERE role_key='student'").get();
  const permission = db.prepare("SELECT id FROM permissions WHERE permission_key='student.internships.view'").get();
  db.prepare("DELETE FROM role_permissions WHERE role_id=? AND permission_id=?").run(studentRole.id, permission.id);
  migrate();

  const afterRestart = db.prepare(`
    SELECT 1 FROM role_permissions WHERE role_id=? AND permission_id=?
  `).get(studentRole.id, permission.id);
  assert.equal(afterRestart, undefined);
});
