import { useEffect, useState } from "react";
import { apiRequest } from "../services/apiClient";
import { NavLink } from "react-router-dom";
import {
  GraduationCap, BriefcaseBusiness, FileText, ClipboardList, Bell, UserRound, CircleHelp, LogOut,
  LayoutDashboard, UsersRound, FileUp, ClipboardCheck, Building2, GitBranch, Layers, Users,
  ListChecks, CalendarClock, Gavel, CheckCheck, Award, TrendingUp, ListTodo, CalendarDays, BadgeCheck, ShieldCheck, KeyRound,
} from "lucide-react";
import { useI18n } from "../useI18n";
import { NAV_GROUPS } from "../data/navigation";
import ConfirmModal from "./ConfirmModal";
import { getUserRole, normalizeRole } from "../services/authRoles";
import { permissionForPath } from "../services/routePermissions";

const ICONS = {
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

export default function StudentSidebar({ logOut, userData }) {
  const { t, language } = useI18n();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const lang = language === "ar" ? "ar" : "en";
  const role = normalizeRole(getUserRole(userData));
  const [pendingAccountCount, setPendingAccountCount] = useState(0);

  useEffect(() => {
    if (role !== "college_admin") {
      return undefined;
    }
    let active = true;
    const loadPendingAccountCount = async () => {
      try {
        const result = await apiRequest("/api/college/account-requests");
        const data = result?.data || result;
        if (active) {
          setPendingAccountCount(Array.isArray(data.requests) ? data.requests.length : 0);
        }
      } catch (requestError) {
        console.error("Could not refresh account request badge", requestError);
      }
    };
    loadPendingAccountCount();
    const timer = window.setInterval(loadPendingAccountCount, 30000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [role]);
  const roleGroups = {
    student: ["student"],
    mentor: ["mentor"],
    company: ["company"],
    college_admin: ["student", "mentor", "company", "college"],
  };
  const permissions = new Set(userData?.permissions || []);
  const visibleGroups = NAV_GROUPS
    .filter((group) => (roleGroups[role] || []).includes(group.key))
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        const permission = permissionForPath(item.to);
        return role === "college_admin" || (permission && permissions.has(permission));
      }),
    }))
    .filter((group) => group.items.length > 0);
  const workspacePath = {
    student: "/internship",
    mentor: "/mentor/dashboard",
    company: "/company/dashboard",
    college_admin: "/import-students",
  }[role] || "/";

  return (
    <>
      <aside className="flex h-screen w-[260px] shrink-0 flex-col overflow-y-auto border-e border-slate-100 bg-white px-3 py-4 max-sm:w-[68px] max-sm:px-2">
        <NavLink to={workspacePath} className="mb-5 flex items-center gap-2 rounded-xl px-2 py-2 text-blue-700 no-underline">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50"><GraduationCap size={21} /></span>
          <span className="max-sm:hidden"><span className="block text-sm font-bold">{t("portal")}</span><span className="block text-[10px] text-slate-500">{t("subtitle")}</span></span>
        </NavLink>

        <nav className="flex-1 space-y-4">
          {visibleGroups.map((group) => (
            <div key={group.key}>
              <p className="mb-1 px-3 text-[9px] font-bold uppercase tracking-wider text-slate-400 max-sm:hidden">{group.label[lang]}</p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = ICONS[item.to] || FileText;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      title={item.label[lang]}
                      className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2 text-[11px] no-underline transition-colors max-sm:justify-center max-sm:px-2 ${isActive ? "bg-blue-50 font-semibold text-blue-700" : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"}`}
                    >
                      <Icon size={15} className="shrink-0" />
                      <span className="max-sm:hidden">{item.label[lang]}</span>
                      {role === "college_admin" && item.to === "/college/account-requests" && pendingAccountCount > 0 && (
                        <span className="ml-auto rounded-full bg-rose-600 px-2 py-0.5 text-xs font-semibold text-white" aria-label={`${pendingAccountCount} pending account requests`}>
                          {pendingAccountCount}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="mt-4 space-y-0.5 border-t border-slate-100 pt-3">
          {permissions.has("shared.notifications.view") && <NavLink to="/notifications" title={t("notifications")} className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs no-underline max-sm:justify-center max-sm:px-2 ${isActive ? "bg-blue-50 font-semibold text-blue-700" : "text-slate-500 hover:bg-slate-50"}`}><Bell size={16} /><span className="max-sm:hidden">{t("notifications")}</span></NavLink>}
          {permissions.has("shared.profile.view") && <NavLink to="/profile" title={t("profileSettings")} className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs no-underline max-sm:justify-center max-sm:px-2 ${isActive ? "bg-blue-50 font-semibold text-blue-700" : "text-slate-500 hover:bg-slate-50"}`}><UserRound size={16} /><span className="max-sm:hidden">{t("profileSettings")}</span></NavLink>}
          {permissions.has("shared.certificate.verify") && <NavLink to="/verify" title={t("verifyCertificate")} className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs no-underline max-sm:justify-center max-sm:px-2 ${isActive ? "bg-blue-50 font-semibold text-blue-700" : "text-slate-500 hover:bg-slate-50"}`}><ShieldCheck size={16} /><span className="max-sm:hidden">{t("verifyCertificate")}</span></NavLink>}
          <a href="mailto:portal-support@university.edu" title={t("supportEmail")} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs text-slate-500 no-underline hover:bg-slate-50 max-sm:justify-center max-sm:px-2"><CircleHelp size={16} /><span className="max-sm:hidden">{t("help")}</span></a>
          <button onClick={() => setConfirmOpen(true)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-xs text-slate-500 hover:bg-red-50 hover:text-red-600 max-sm:justify-center max-sm:px-2"><LogOut size={16} /><span className="max-sm:hidden">{t("logout")}</span></button>
        </div>
      </aside>

      <ConfirmModal
        open={confirmOpen}
        title={t("confirmLogout")}
        body={t("logoutWarning")}
        confirmLabel={t("logout")}
        danger
        onCancel={() => setConfirmOpen(false)}
        onConfirm={logOut}
      />
    </>
  );
}
