import { useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import StudentSidebar from "./Sidebar";
import { Bell, ChevronRight, Moon, Sun } from "lucide-react";

import { useI18n } from "../useI18n";
import { navLabel } from "../data/navigation";
import ConfirmModal from "./ConfirmModal";
import { getUserRole, normalizeRole } from "../services/authRoles";
export default function Layout({ userData, logOut }) {
  const { language, setLanguage, t } = useI18n();
  const { pathname } = useLocation();
  const [consentDismissed, setConsentDismissed] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem("opream_theme") || "light");
  useEffect(() => {
    document.documentElement.classList.toggle("theme-dark", theme === "dark");
    localStorage.setItem("opream_theme", theme);
  }, [theme]);
  const consentOpen = Boolean(userData && !consentDismissed && !localStorage.getItem("opream_privacy_consent"));

  const isDetails = /^\/internship\/[^/]+$/.test(pathname);
  const isApply = /^\/internship\/[^/]+\/apply$/.test(pathname);
  const isInternshipFlow = isDetails || isApply;
  const role = normalizeRole(getUserRole(userData));
  const userName = userData?.organizationName || userData?.companyName || userData?.firstName || userData?.name || t("student");
  const initials = `${(userData?.firstName || "").charAt(0)}${(userData?.lastName || "").charAt(0)}`.toUpperCase() || String(userName).slice(0, 2).toUpperCase();
  const roleName = role || "student";
  const roleLabels = {
    student: language === "ar" ? "طالب" : "Student",
    mentor: language === "ar" ? "مشرف" : "Mentor",
    company: language === "ar" ? "شركة" : "Company",
    college_admin: language === "ar" ? "مسؤول الكلية" : "College Admin",
  };
  const roleLabel = roleLabels[roleName] || roleName;
  const permissionCount = userData?.permissions?.length || 0;
  const workspaceName = {
    student: "STUDENT WORKSPACE",
    mentor: "MENTOR PORTAL",
    company: "COMPANY ADMIN",
    college_admin: "COLLEGE ADMIN",
  }[role] || "OPREAM WORKSPACE";
  const canViewNotifications = userData?.permissions?.includes("shared.notifications.view");

  const pageTitle = isInternshipFlow ? (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm">
      <Link to="/internship" className="font-medium text-slate-500 no-underline transition hover:text-blue-700">
        {t("internships")}
      </Link>
      <ChevronRight size={14} className="shrink-0 text-slate-300 rtl:rotate-180" />
      {isApply ? (
        <>
          <Link to={pathname.replace(/\/apply$/, "")} className="font-semibold text-slate-700 no-underline hover:text-blue-700">
            {t("title")}
          </Link>
          <ChevronRight size={14} className="shrink-0 text-slate-300 rtl:rotate-180" />
          <span className="font-semibold text-blue-700">{t("apply")}</span>
        </>
        
      ) : (
        <span className="font-semibold text-slate-800">{t("title")}</span>
      )}
    </nav>
  ) : pathname.startsWith("/college-admin") ? (
    t("collegeAdminWorkspace")
  ) : pathname.startsWith("/students") || pathname.startsWith("/import-students") ? (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm">
      <Link to="/college-admin" className="font-medium text-slate-500 no-underline transition hover:text-blue-700">{t("collegeAdminWorkspace")}</Link>
      <ChevronRight size={14} className="shrink-0 text-slate-300 rtl:rotate-180" />
      <span className="font-semibold text-slate-800">{pathname.startsWith("/import-students") ? t("bulkImport") : t("student")}</span>
    </nav>
  ) : pathname.startsWith("/profile") ? (
    t("profileSettings")
  ) : /^\/exams\/[^/]+\/take$/.test(pathname) ? (
    t("examPortal")
  ) : pathname.startsWith("/exams") ? (
    <span className="flex items-center gap-2">
      <span className="text-slate-800">{t("exams")}</span>
      <ChevronRight size={13} className="text-slate-400 rtl:rotate-180" />
      <span className="font-normal text-slate-500">{t("examsSubtitle")}</span>
    </span>
  ) : (
    navLabel(pathname, language)
  );

  return (
    <div className="flex h-screen overflow-hidden bg-[#faf9ff] text-slate-800" dir={language === "ar" ? "rtl" : "ltr"}>
      <div className="flex h-screen w-full overflow-hidden">
        <StudentSidebar logOut={logOut} userData={userData} />
        <div className="flex h-screen min-w-0 flex-1 flex-col">
          <header className="z-20 flex min-h-[68px] shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-white/95 px-5 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.025)] backdrop-blur sm:px-8">
            <div className="min-w-0 text-sm font-semibold text-slate-700">{pageTitle}</div>
            <div className="flex shrink-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setTheme((current) => current === "dark" ? "light" : "dark")}
                aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              >
                {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
              </button>
              <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1" aria-label={t("language")}>
                <button onClick={() => setLanguage("en")} aria-pressed={language === "en"} className={`rounded-lg px-3 py-1.5 text-xs transition ${language === "en" ? "bg-white font-semibold text-blue-700 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>EN</button>
                <button onClick={() => setLanguage("ar")} aria-pressed={language === "ar"} className={`rounded-lg px-3 py-1.5 text-xs transition ${language === "ar" ? "bg-white font-semibold text-blue-700 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>العربية</button>
              </div>
              {canViewNotifications && <Link to="/notifications" aria-label={t("notifications")} className="relative rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"><Bell size={17} /></Link>}
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-[11px] font-bold text-blue-700">{initials}</span>
              <span className="hidden text-xs font-semibold italic text-slate-800 sm:inline">{roleLabel}</span>
            </div>
          </header>
          <main className="min-h-0 flex-1 overflow-y-auto px-3 py-5 sm:px-5 sm:py-6 lg:px-7 lg:py-7">
            <section className="mx-auto mb-5 flex max-w-7xl flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
              <div>
                <p className="text-[10px] font-bold tracking-wider text-blue-700">{workspaceName}</p>
                <p className="mt-1 text-xs font-semibold text-slate-800">{userName} · {roleLabel}</p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[10px] font-medium text-slate-500">
                <span>{permissionCount} {language === "ar" ? "صلاحية" : "permissions"}</span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700">{language === "ar" ? "متصل" : "Connected"}</span>
              </div>
            </section>
            <Outlet />
          </main>
        </div>
      </div>

      <ConfirmModal
        open={consentOpen}
        title={t("firstLoginConsentTitle")}
        body={t("firstLoginConsentBody")}
        confirmLabel={t("iAgree")}
        onCancel={() => setConsentDismissed(true)}
        onConfirm={() => { localStorage.setItem("opream_privacy_consent", "true"); setConsentDismissed(true); }}
      />
    </div>
  );
}
