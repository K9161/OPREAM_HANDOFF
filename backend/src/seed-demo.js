import "dotenv/config";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { db, migrate } from "./database.js";

if (process.env.NODE_ENV === "production") {
  console.error("Demo accounts cannot be created when NODE_ENV=production.");
  process.exit(1);
}

migrate();

if (db.prepare("SELECT COUNT(*) AS count FROM users").get().count !== 0) {
  console.error("Demo seeding requires an empty users table. Use a fresh, disposable database.");
  process.exit(1);
}

const demoAccounts = [
  {
    email: "student.demo@example.com",
    username: "student.demo",
    password: "StudentDemo!2026",
    role: "student",
    name: "RISE Demo Student",
    profile: { fullName: "RISE Demo Student", name: "RISE Demo Student" },
  },
  {
    email: "admin.demo@example.com",
    username: "admin.demo",
    password: "AdminDemo!2026",
    role: "college_admin",
    name: "RISE Demo College Admin",
    profile: { fullName: "RISE Demo College Admin", name: "RISE Demo College Admin" },
  },
  {
    email: "mentor.demo@example.com",
    username: "mentor.demo",
    password: "MentorDemo!2026",
    role: "mentor",
    name: "RISE Demo Mentor",
    profile: { fullName: "RISE Demo Mentor", name: "RISE Demo Mentor" },
  },
  {
    email: "company.demo@example.com",
    username: "company.demo",
    password: "CompanyDemo!2026",
    role: "company",
    name: "RISE Demo Company",
    profile: { fullName: "RISE Demo Company", name: "RISE Demo Company" },
  },
];

const hashPassword = (password) => {
  const digest = crypto.createHash("sha256").update(password, "utf8").digest("hex");
  return `sha256$${bcrypt.hashSync(digest, 12)}`;
};

const now = new Date().toISOString();
db.exec("BEGIN IMMEDIATE");
try {
  const insertUser = db.prepare(`
    INSERT INTO users (
      email, username, password_hash, role, is_active, profile_json,
      approval_status, approved_at
    )
    VALUES (?, ?, ?, ?, 1, ?, 'approved', ?)
  `);

  const accountIds = new Map();
  for (const account of demoAccounts) {
    const result = insertUser.run(
      account.email,
      account.username,
      hashPassword(account.password),
      account.role,
      JSON.stringify(account.profile),
      now,
    );
    accountIds.set(account.role, Number(result.lastInsertRowid));
  }

  const student = demoAccounts.find(({ role }) => role === "student");
  db.prepare(`
    INSERT INTO students (
      user_id, name_ar, name_en, national_id, university_id, email, mobile,
      department, college, level, gpa, eligibility, placement, status
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 3, 3.5, 'Eligible', 'Not placed', 'active')
  `).run(
    accountIds.get("student"),
    "طالب تجريبي",
    student.name,
    "39999999999999",
    "DEMO-2026-001",
    student.email,
    "+201000000001",
    "Computer Science",
    "Demo College",
  );

  db.prepare(`
    INSERT INTO mentor_profiles (user_id, phone, qualifications, employer)
    VALUES (?, ?, ?, ?)
  `).run(
    accountIds.get("mentor"),
    "+201000000002",
    "Demo training mentor",
    "RISE Test Organization",
  );

  const companyId = Number(db.prepare(`
    INSERT INTO companies (name, sector, capacity, status, contract_status)
    VALUES (?, ?, 10, 'active', 'Active')
  `).run("RISE Demo Company", "Technology").lastInsertRowid);

  db.prepare("INSERT INTO company_accounts (company_id, user_id) VALUES (?, ?)")
    .run(companyId, accountIds.get("company"));
  db.prepare(`
    INSERT INTO company_profiles (user_id, company_id, phone, website)
    VALUES (?, ?, ?, ?)
  `).run(accountIds.get("company"), companyId, "+201000000003", "https://example.com");

  db.exec("COMMIT");
} catch (error) {
  db.exec("ROLLBACK");
  throw error;
}

console.log("Demo accounts created in the empty local database:");
for (const { role, email, username } of demoAccounts) {
  console.log(`${role}: ${email} (username: ${username})`);
}
console.log("Use the demo-only passwords listed in the project README.");
