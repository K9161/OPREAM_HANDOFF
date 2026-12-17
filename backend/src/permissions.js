export const ROLE_DEFINITIONS = [
  { key: "student", name: "Student" },
  { key: "mentor", name: "Mentor" },
  { key: "company", name: "Company" },
  { key: "college_admin", name: "College Admin" },
];

const LEGACY_PERMISSION_DEFINITIONS = [
  ["student.internships.view", "student", "Internships", "View available internships"],
  ["student.applications.view", "student", "Applications", "View own applications"],
  ["student.training.view", "student", "My Training", "View current training"],
  ["student.tasks.view", "student", "My Tasks", "View assigned tasks"],
  ["student.exams.view", "student", "My Exams", "View assigned exams"],
  ["student.schedule.view", "student", "My Schedule", "View training schedule"],
  ["student.results.view", "student", "My Results", "View own results"],
  ["student.progress.view", "student", "My Progress", "View progress"],
  ["mentor.dashboard.view", "mentor", "Mentor Dashboard", "View mentor dashboard"],
  ["mentor.tasks.manage", "mentor", "Task Management", "Create and review tasks"],
  ["mentor.reports.review", "mentor", "Reports Review", "Review daily reports"],
  ["company.dashboard.view", "company", "Company Dashboard", "View company dashboard"],
  ["company.branches.manage", "company", "Branch Management", "Manage company branches"],
  ["company.mentors.manage", "company", "Mentor Management", "Manage company mentors"],
  ["company.opportunities.manage", "company", "Opportunity Management", "Manage opportunities"],
  ["company.applicants.view", "company", "Applicant Management", "View opportunity applicants"],
  ["company.questions.manage", "company", "Question Bank", "Manage question bank"],
  ["company.interviews.manage", "company", "Interview Scheduling", "Schedule interviews"],
  ["company.decisions.manage", "company", "Decisions", "Manage application decisions"],
  ["college.dashboard.view", "college", "College Dashboard", "View college dashboard"],
  ["college.opportunities.approve", "college", "Opportunity Approval", "Approve opportunities"],
  ["college.students.manage", "college", "Student Management", "Manage student records"],
  ["college.companies.manage", "college", "Company Management", "Manage companies"],
  ["college.mentors.manage", "college", "Mentor Management", "Manage mentors"],
  ["college.results.view", "college", "Student Results", "View student results"],
  ["college.placements.approve", "college", "Placement Approval", "Approve placements"],
  ["college.applications.view", "college", "Application Management", "Review all student applications"],
  ["college.exams.manage", "college", "Exam Management", "Manage institution-wide exams"],
  ["college.students.import", "college", "Bulk Student Import", "Import student records"],
  ["college.permissions.manage", "college", "Role & Permission Management", "Manage role permissions"],
  ["college.seasons.manage", "college", "Training Seasons", "Manage training seasons"],
  ["shared.notifications.view", "shared", "Notifications", "View notifications"],
  ["shared.profile.view", "shared", "Profile & Settings", "View own profile"],
  ["shared.certificate.verify", "shared", "Certificate Verification", "Verify certificates"],
  ["shared.support.view", "shared", "Help & Support", "Access support information"],
];

const ROLE_DEFAULTS = {
  student: [
    "student.internships.view", "student.applications.view", "student.training.view",
    "student.tasks.view", "student.exams.view", "student.schedule.view",
    "student.results.view", "student.progress.view",
  ],
  mentor: ["mentor.dashboard.view", "mentor.tasks.manage", "mentor.reports.review"],
  company: [
    "company.dashboard.view", "company.branches.manage", "company.mentors.manage",
    "company.opportunities.manage", "company.applicants.view", "company.questions.manage",
    "company.interviews.manage", "company.decisions.manage",
  ],
  college_admin: [
    "college.dashboard.view", "college.opportunities.approve", "college.students.manage",
    "college.companies.manage", "college.mentors.manage", "college.results.view",
    "college.placements.approve", "college.applications.view", "college.exams.manage", "college.students.import", "college.permissions.manage",
    "college.seasons.manage",
  ],
};

for (const role of Object.keys(ROLE_DEFAULTS)) {
  ROLE_DEFAULTS[role].push("shared.notifications.view", "shared.profile.view", "shared.certificate.verify", "shared.support.view");
}

const CRUD_ACTIONS = ["view", "create", "edit", "delete"];
const EXCLUDED_CRUD_FEATURES = new Set(["college.permissions", "college.dashboard", "mentor.dashboard", "company.dashboard"]);
const CRUD_FEATURES = [...new Set(LEGACY_PERMISSION_DEFINITIONS
  .map(([key]) => key.replace(/\.(view|manage|approve|import|review)$/, ""))
  .filter((key) => key.includes(".") && !EXCLUDED_CRUD_FEATURES.has(key)))];
const CRUD_PERMISSION_DEFINITIONS = CRUD_FEATURES.flatMap((feature) => {
  const moduleName = feature.split(".")[0];
  const featureName = feature.split(".").pop();
  return CRUD_ACTIONS.map((action) => [
    `${feature}.${action}`,
    moduleName,
    `${featureName} ${action}`,
    `${action[0].toUpperCase()}${action.slice(1)} ${featureName} records`,
  ]);
});

export const PERMISSION_DEFINITIONS = [
  ...LEGACY_PERMISSION_DEFINITIONS,
  ...CRUD_PERMISSION_DEFINITIONS.filter(([key]) => !LEGACY_PERMISSION_DEFINITIONS.some(([legacyKey]) => legacyKey === key)),
  ["college.accounts.manage", "college", "Account requests", "Review and decide account registration requests"],
  ["college.accounts.view", "college", "Account request viewing", "View pending account requests"],
  ["college.accounts.approve", "college", "Account approval", "Approve or reject pending account requests"],
];
const GENERATED_CRUD_PERMISSION_KEYS = new Set(
  CRUD_PERMISSION_DEFINITIONS
    .filter(([key]) => !LEGACY_PERMISSION_DEFINITIONS.some(([legacyKey]) => legacyKey === key))
    .map(([key]) => key)
);
GENERATED_CRUD_PERMISSION_KEYS.add("college.accounts.view");
GENERATED_CRUD_PERMISSION_KEYS.add("college.accounts.approve");

for (const [role, defaultPermissions] of Object.entries(ROLE_DEFAULTS)) {
  const defaults = new Set(defaultPermissions);
  for (const [key] of LEGACY_PERMISSION_DEFINITIONS) {
    if (!key.endsWith(".manage") || key === "college.permissions.manage") continue;
    const feature = key.slice(0, -".manage".length);
    if (!defaults.has(key) || !CRUD_FEATURES.includes(feature)) continue;
    for (const action of CRUD_ACTIONS) defaults.add(`${feature}.${action}`);
  }
  if (role === "college_admin") {
    defaults.add("college.accounts.view");
    defaults.add("college.accounts.approve");
  }
  ROLE_DEFAULTS[role] = [...defaults];
}

export function normalizeRole(role) {
  const value = String(role || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (value === "company_admin") return "company";
  if (value === "college") return "college_admin";
  return value;
}

export function seedPermissions(db) {
  const insertRole = db.prepare("INSERT OR IGNORE INTO roles (role_key, name) VALUES (?, ?)");
  const insertPermission = db.prepare(`
    INSERT OR IGNORE INTO permissions (permission_key, module, name, description)
    VALUES (?, ?, ?, ?)
  `);
  const insertRolePermission = db.prepare(`
    INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
    SELECT r.id, p.id FROM roles r, permissions p
    WHERE r.role_key=? AND p.permission_key=?
  `);

  const seeded = db.prepare("SELECT setting_value FROM app_settings WHERE setting_key='rbac_defaults_seeded'").get();
  db.exec("BEGIN");
  try {
    for (const role of ROLE_DEFINITIONS) insertRole.run(role.key, role.name);
    for (const [key, module, name, description] of PERMISSION_DEFINITIONS) {
      insertPermission.run(key, module, name, description);
    }
    if (!seeded) {
      for (const [role, permissions] of Object.entries(ROLE_DEFAULTS)) {
        for (const permission of permissions) insertRolePermission.run(role, permission);
      }
      db.prepare("INSERT INTO app_settings (setting_key, setting_value) VALUES ('rbac_defaults_seeded', 'true')").run();
    }
    const applicationManagementPermission = db.prepare("SELECT setting_value FROM app_settings WHERE setting_key='rbac_college_applications_v1'").get();
    if (!applicationManagementPermission) {
      insertRolePermission.run("college_admin", "college.applications.view");
      insertRolePermission.run("college_admin", "college.exams.manage");
      db.prepare("INSERT INTO app_settings (setting_key, setting_value) VALUES ('rbac_college_applications_v1', 'true')").run();
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export { ROLE_DEFAULTS };

export function seedCrudPermissionDefaults(db) {
  const seeded = db.prepare(
    "SELECT setting_value FROM app_settings WHERE setting_key='crud_permission_defaults_seeded'"
  ).get();
  if (seeded) return;

  const insertRolePermission = db.prepare(`
    INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
    SELECT r.id, p.id
    FROM roles r, permissions p
    WHERE r.role_key=? AND p.permission_key=?
  `);
  db.exec("BEGIN");
  try {
    for (const [role, permissionKeys] of Object.entries(ROLE_DEFAULTS)) {
      for (const permissionKey of permissionKeys) {
        if (GENERATED_CRUD_PERMISSION_KEYS.has(permissionKey)) {
          insertRolePermission.run(role, permissionKey);
        }
      }
    }
    db.prepare(`
      INSERT INTO app_settings (setting_key, setting_value)
      VALUES ('crud_permission_defaults_seeded', 'true')
    `).run();
    db.exec("COMMIT");
  } catch (seedError) {
    db.exec("ROLLBACK");
    throw seedError;
  }
}
