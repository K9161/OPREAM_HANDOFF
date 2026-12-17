import "dotenv/config";
import bcrypt from "bcryptjs";
import { db, migrate } from "./database.js";

migrate();

function upsertUser(email, password, role, profile = {}) {
  const existing = db.prepare("SELECT id FROM users WHERE email=?").get(email);
  if (existing) return existing.id;
  const result = db.prepare(`
    INSERT INTO users (email, password_hash, role, is_active, profile_json)
    VALUES (?, ?, ?, 1, ?)
  `).run(email, bcrypt.hashSync(password, 12), role, JSON.stringify(profile));
  return Number(result.lastInsertRowid);
}

const adminEmail = String(process.env.SEED_ADMIN_EMAIL || "admin@nub.edu.eg").trim().toLowerCase();
const adminPassword = String(process.env.SEED_ADMIN_PASSWORD || "");
if (!adminPassword || adminPassword.length < 12) {
  console.error("SEED_ADMIN_PASSWORD must contain at least 12 characters.");
  process.exit(1);
}

upsertUser(adminEmail, adminPassword, "college_admin", { name: "OPREAM College Administrator" });
const seedStudentEmail = String(process.env.SEED_STUDENT_EMAIL || "").trim().toLowerCase();
const seedStudentPassword = String(process.env.SEED_STUDENT_PASSWORD || "");
if (seedStudentEmail && seedStudentPassword.length >= 12) {
  const studentId = upsertUser(seedStudentEmail, seedStudentPassword, "student", { name: "Seeded Student", firstName: "Seeded", lastName: "Student" });
  const student = db.prepare("SELECT id FROM students WHERE university_id=?").get("20221045");
  if (!student) {
    db.prepare(`
      INSERT INTO students (user_id, name_ar, name_en, national_id, university_id, email, mobile, department, level, gpa, eligibility, placement, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Eligible', 'Not placed', 'active')
    `).run(studentId, "طالب تجريبي", "Seeded Student", "33333333333333", "20221045", seedStudentEmail, "01123456789", "Computer Science", 4, 3.94);
  }
}

console.log("Database seed completed.");
