import { useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import StudentSidebar from "./Sidebar";
import BottomNav from "./BottomNav";
import { useResponsiveTables } from "../services/responsiveTables";
import { Bell, ChevronRight, Menu, Moon, Sun } from "lucide-react";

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
  // The mobile drawer is "open for the page it was opened on": navigating anywhere closes it
  // automatically because the stored path no longer matches the current one.
  const [openPath, setOpenPath] = useState(null);
  const menuOpen = openPath === pathname;
  const closeMenu = () => setOpenPath(null);
  const toggleTheme = () => setTheme((current) => current === "dark" ? "light" : "dark");
  const mainRef = useRef(null);
  useResponsiveTables(mainRef);
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (event) => { if (event.key === "Escape") setOpenPath(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);
  const consentOpen = Boolean(userData && !consentDismissed && !localStorage.getItem("opream_privacy_consent"));

  const isDetails = /^\/internship\/[^/]+$/.test(pathname);
  const isApply = /^\/internship\/[^/]+\/apply$/.test(pathname);
  const isInternshipFlow = isDetails || isApply;
  const isExamTaking = /^\/exams\/[^/]+\/take$/.test(pathname);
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
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm">
      <Link to="/internship" className={`shrink-0 font-medium text-slate-500 no-underline transition hover:text-blue-700 ${isApply ? "max-sm:hidden" : ""}`}>
        {t("internships")}
      </Link>
      <ChevronRight size={14} className={`shrink-0 text-slate-300 rtl:rotate-180 ${isApply ? "max-sm:hidden" : ""}`} />
      {isApply ? (
        <>
          <Link to={pathname.replace(/\/apply$/, "")} className="min-w-0 truncate font-semibold text-slate-700 no-underline hover:text-blue-700">
            {t("title")}
          </Link>
          <ChevronRight size={14} className="shrink-0 text-slate-300 rtl:rotate-180" />
          <span className="shrink-0 font-semibold text-blue-700">{t("apply")}</span>
        </>
      ) : (
        <span className="min-w-0 truncate font-semibold text-slate-800">{t("title")}</span>
      )}
    </nav>
  ) : pathname.startsWith("/college-admin") ? (
    t("collegeAdminWorkspace")
  ) : pathname.startsWith("/students") || pathname.startsWith("/import-students") ? (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm">
      <Link to="/college-admin" className="truncate font-medium text-slate-500 no-underline transition hover:text-blue-700 max-sm:hidden">{t("collegeAdminWorkspace")}</Link>
      <ChevronRight size={14} className="shrink-0 text-slate-300 max-sm:hidden rtl:rotate-180" />
      <span className="truncate font-semibold text-slate-800">{pathname.startsWith("/import-students") ? t("bulkImport") : t("student")}</span>
    </nav>
  ) : pathname.startsWith("/profile") ? (
    t("profileSettings")
  ) : /^\/exams\/[^/]+\/take$/.test(pathname) ? (
    t("examPortal")
  ) : pathname.startsWith("/exams") ? (
    <span className="flex min-w-0 items-center gap-2">
      <span className="truncate text-slate-800">{t("exams")}</span>
      <ChevronRight size={13} className="hidden shrink-0 text-slate-400 sm:block rtl:rotate-180" />
      <span className="hidden truncate font-normal text-slate-500 sm:inline">{t("examsSubtitle")}</span>
    </span>
  ) : (
    navLabel(pathname, language)
  );

  return (
    <div className="flex h-dvh overflow-hidden bg-[#faf9ff] text-slate-800" dir={language === "ar" ? "rtl" : "ltr"}>
      <div className="flex h-dvh w-full overflow-hidden">
        <StudentSidebar logOut={logOut} userData={userData} open={menuOpen} onClose={closeMenu} theme={theme} onToggleTheme={toggleTheme} />
        <div className="flex h-dvh min-w-0 flex-1 flex-col">
          <header className="z-20 flex min-h-14 shrink-0 items-center justify-between gap-2 border-b border-slate-100 bg-white/95 px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] shadow-[0_2px_10px_rgba(15,23,42,0.025)] backdrop-blur sm:px-5 lg:min-h-[68px] lg:flex-wrap lg:gap-3 lg:px-8 lg:py-3">
            <div className="flex min-w-0 flex-1 items-center gap-2 lg:flex-none">
              <button
                type="button"
                onClick={() => setOpenPath(pathname)}
                aria-label={language === "ar" ? "فتح القائمة" : "Open menu"}
                aria-expanded={menuOpen}
                aria-controls="app-drawer"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 lg:hidden"
              >
                <Menu size={22} />
              </button>
              <div className="min-w-0 text-sm font-semibold leading-snug text-slate-700">{pageTitle}</div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
                className="hidden rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 lg:block"
              >
                {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
              </button>
              <div className="hidden rounded-xl border border-slate-200 bg-slate-50 p-1 lg:flex" aria-label={t("language")}>
                <button onClick={() => setLanguage("en")} aria-pressed={language === "en"} className={`rounded-lg px-3 py-1.5 text-xs transition ${language === "en" ? "bg-white font-semibold text-blue-700 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>EN</button>
                <button onClick={() => setLanguage("ar")} aria-pressed={language === "ar"} className={`rounded-lg px-3 py-1.5 text-xs transition ${language === "ar" ? "bg-white font-semibold text-blue-700 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>العربية</button>
              </div>
              {canViewNotifications && <Link to="/notifications" aria-label={t("notifications")} className="relative flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 lg:h-auto lg:w-auto lg:p-2"><Bell size={17} /></Link>}
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-[11px] font-bold text-blue-700">{initials}</span>
              <span className="hidden text-xs font-semibold italic text-slate-800 sm:inline">{roleLabel}</span>
            </div>
          </header>
          <main ref={mainRef} className="min-h-0 flex-1 overflow-y-auto px-3 py-4 max-md:pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-5 sm:py-6 lg:px-7 lg:py-7">
            <section className="mx-auto mb-5 flex max-w-7xl max-md:hidden flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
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

      {!isExamTaking && <BottomNav userData={userData} onOpenMenu={() => setOpenPath(pathname)} menuOpen={menuOpen} />}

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
