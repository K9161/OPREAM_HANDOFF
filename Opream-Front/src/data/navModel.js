import {
  GraduationCap, BriefcaseBusiness, FileText, ClipboardList,
  LayoutDashboard, UsersRound, FileUp, ClipboardCheck, Building2, GitBranch, Layers, Users,
  ListChecks, CalendarClock, Gavel, CheckCheck, Award, TrendingUp, ListTodo, CalendarDays, BadgeCheck, KeyRound,
} from "lucide-react";
import { NAV_GROUPS } from "./navigation";
import { getUserRole, normalizeRole } from "../services/authRoles";
import { permissionForPath } from "../services/routePermissions";

// Shared by the desktop sidebar, the mobile drawer and the mobile bottom tab bar.

export const NAV_ICONS = {
  "/mentor/dashboard": LayoutDashboard, "/mentor/tasks": ClipboardCheck, "/mentor/reports": FileText,
  "/company/dashboard": Building2, "/company/branches": GitBranch, "/company/mentors": UsersRound,
  "/company/opportunities": Layers, "/company/applicants": Users, "/company/questions": ListChecks,
  "/company/interviews": CalendarClock, "/company/decisions": Gavel,
  "/college-admin": LayoutDashboard, "/college/approvals": CheckCheck, "/students": UsersRound,
  "/college/companies": Building2, "/college/results": Award, "/college/placements": BadgeCheck,
  "/import-students": FileUp, "/college/mentors": UsersRound, "/role-permissions": KeyRound,
  "/internship": BriefcaseBusiness, "/applications": FileText, "/my-training": GraduationCap,
  "/my-tasks": ListTodo, "/exams": ClipboardList, "/my-schedule": CalendarDays,
  "/my-results": Award, "/my-progress": TrendingUp,
};

const ROLE_GROUPS = {
  student: ["student"],
  mentor: ["mentor"],
  company: ["company"],
  college_admin: ["college"], // each role sees only its own section
};

// Which destinations get a slot in the phone bottom bar (the rest live in the drawer under "More").
const BOTTOM_TABS = {
  student: ["/internship", "/applications", "/my-tasks", "/my-schedule"],
  mentor: ["/mentor/dashboard", "/mentor/tasks", "/mentor/reports"],
  company: ["/company/dashboard", "/company/applicants", "/company/opportunities", "/company/interviews"],
  college_admin: ["/college-admin", "/college/approvals", "/students", "/college/placements"],
};

export const WORKSPACE_PATH = {
  student: "/internship",
  mentor: "/mentor/dashboard",
  company: "/company/dashboard",
  college_admin: "/import-students",
};

export function getNavModel(userData) {
  const role = normalizeRole(getUserRole(userData));
  const permissions = new Set(userData?.permissions || []);
  const groups = NAV_GROUPS
    .filter((group) => (ROLE_GROUPS[role] || []).includes(group.key))
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        const permission = permissionForPath(item.to);
        return role === "college_admin" || (permission && permissions.has(permission));
      }),
    }))
    .filter((group) => group.items.length > 0);

  const all = groups.flatMap((group) => group.items);
  const preferred = (BOTTOM_TABS[role] || [])
    .map((to) => all.find((item) => item.to === to))
    .filter(Boolean);
  const tabs = (preferred.length ? preferred : all).slice(0, 4);

  return { role, permissions, groups, tabs, workspacePath: WORKSPACE_PATH[role] || "/" };
}
