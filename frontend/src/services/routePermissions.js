import { normalizeRole } from "./authRoles";

export const ROUTE_PERMISSIONS = {
  "/internship": "student.internships.view",
  "/applications": "student.applications.view",
  "/my-training": "student.training.view",
  "/my-tasks": "student.tasks.view",
  "/exams": "student.exams.view",
  "/my-schedule": "student.schedule.view",
  "/my-results": "student.results.view",
  "/my-progress": "student.progress.view",
  "/mentor/dashboard": "mentor.dashboard.view",
  "/mentor/tasks": "mentor.tasks.view",
  "/mentor/reports": "mentor.reports.view",
  "/company/dashboard": "company.dashboard.view",
  "/company/branches": "company.branches.view",
  "/company/mentors": "company.mentors.view",
  "/company/opportunities": "company.opportunities.view",
  "/company/applicants": "company.applicants.view",
  "/company/questions": "company.questions.view",
  "/company/interviews": "company.interviews.view",
  "/company/decisions": "company.decisions.view",
  "/college-admin": "college.dashboard.view",
  "/college/approvals": "college.opportunities.approve",
  "/students": "college.students.view",
  "/college/companies": "college.companies.view",
  "/college/mentors": "college.mentors.view",
  "/college/results": "college.results.view",
  "/college/placements": "college.placements.approve",
  "/import-students": "college.students.import",
  "/role-permissions": "college.permissions.manage",
  "/training-seasons": "college.seasons.view",
  "/college/account-requests": "college.accounts.view",
  "/notifications": "shared.notifications.view",
  "/profile": "shared.profile.view",
  "/verify": "shared.certificate.verify",
};

export function permissionForPath(path) {
  const exact = ROUTE_PERMISSIONS[path];
  if (exact) return exact;
  const parent = Object.keys(ROUTE_PERMISSIONS)
    .filter((candidate) => path.startsWith(`${candidate}/`))
    .sort((left, right) => right.length - left.length)[0];
  return parent ? ROUTE_PERMISSIONS[parent] : null;
}

const ROLE_HOME_PREFERENCES = {
  student: ["/internship", "/applications", "/my-training", "/my-tasks", "/exams", "/my-schedule", "/my-results", "/my-progress"],
  mentor: ["/mentor/dashboard", "/mentor/tasks", "/mentor/reports"],
  company: ["/company/dashboard", "/company/branches", "/company/mentors", "/company/opportunities", "/company/applicants", "/company/questions", "/company/interviews", "/company/decisions"],
  college_admin: ["/import-students", "/college-admin", "/college/approvals", "/students", "/college/companies", "/college/mentors", "/college/results", "/college/placements", "/role-permissions", "/training-seasons"],
};

const SHARED_HOME_PREFERENCES = ["/notifications", "/profile", "/verify"];

export function landingPathForUser(userData) {
  const role = normalizeRole(userData?.role);
  const granted = new Set(userData?.permissions || []);
  const candidates = [...(ROLE_HOME_PREFERENCES[role] || []), ...SHARED_HOME_PREFERENCES];
  return candidates.find((path) => {
    const permission = permissionForPath(path);
    return permission && granted.has(permission);
  }) || "/access-required";
}
