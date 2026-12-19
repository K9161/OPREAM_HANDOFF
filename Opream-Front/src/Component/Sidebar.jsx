import { useEffect, useRef, useState } from "react";
import { apiRequest } from "../services/apiClient";
import { NavLink } from "react-router-dom";
import { GraduationCap, Bell, UserRound, CircleHelp, LogOut, ShieldCheck, FileText, X, Moon, Sun } from "lucide-react";
import { useI18n } from "../useI18n";
import ConfirmModal from "./ConfirmModal";
import { getNavModel, NAV_ICONS } from "../data/navModel";

// Desktop (>= lg): the fixed 260px sidebar, unchanged.
// Phone / tablet (< lg): the same content becomes an off-canvas drawer that slides in from the
// start edge (right edge in Arabic) and is opened from the hamburger button in the top bar.
export default function StudentSidebar({ logOut, userData, open = false, onClose = () => {}, theme = "light", onToggleTheme = () => {} }) {
  const { t, language, setLanguage } = useI18n();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const lang = language === "ar" ? "ar" : "en";
  const { role, permissions, groups: visibleGroups, workspacePath } = getNavModel(userData);
  const [pendingAccountCount, setPendingAccountCount] = useState(0);
  const closeRef = useRef(null);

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

  // Move focus into the drawer when it opens on a phone.
  useEffect(() => {
    if (open) closeRef.current?.focus();
  }, [open]);

  const roleLabels = {
    student: lang === "ar" ? "طالب" : "Student",
    mentor: lang === "ar" ? "مشرف" : "Mentor",
    company: lang === "ar" ? "شركة" : "Company",
    college_admin: lang === "ar" ? "مسؤول الكلية" : "College Admin",
  };
  const userName = userData?.organizationName || userData?.companyName
    || [userData?.firstName, userData?.lastName].filter(Boolean).join(" ") || userData?.name || t("student");
  const initials = `${(userData?.firstName || "").charAt(0)}${(userData?.lastName || "").charAt(0)}`.toUpperCase() || String(userName).slice(0, 2).toUpperCase();

  const linkBase = "flex items-center gap-3 rounded-lg no-underline transition-colors px-3 py-3 text-[15px] lg:py-2 lg:text-[0.78rem]";
  const linkClass = ({ isActive }) => `${linkBase} ${isActive ? "bg-blue-50 font-semibold text-blue-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-800 lg:text-slate-500"}`;
  const footBase = "flex items-center gap-3 rounded-lg px-3 py-3 text-[15px] lg:py-2.5 lg:text-[0.84rem]";
  const footClass = ({ isActive }) => `${footBase} no-underline ${isActive ? "bg-blue-50 font-semibold text-blue-700" : "text-slate-600 hover:bg-slate-50 lg:text-slate-500"}`;

  return (
    <>
      {open && (
        <div
          className="shell-drawer-backdrop fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        id="app-drawer"
        aria-label={lang === "ar" ? "قائمة التنقل" : "Navigation"}
        className={`fixed inset-y-0 start-0 z-50 flex w-[min(86vw,320px)] flex-col overflow-y-auto overscroll-contain border-e border-slate-100 bg-white px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] shadow-2xl transition-[transform,visibility] duration-300 ease-out ${open ? "" : "max-lg:invisible max-lg:-translate-x-full max-lg:rtl:translate-x-full"} lg:static lg:z-auto lg:h-dvh lg:w-[260px] lg:shrink-0 lg:py-4 lg:shadow-none`}
      >
        <div className="mb-4 flex items-center justify-between gap-2 lg:mb-5">
          <NavLink to={workspacePath} onClick={onClose} className="flex min-w-0 items-center gap-2 rounded-xl px-2 py-2 text-blue-700 no-underline">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50"><GraduationCap size={21} /></span>
            <span className="min-w-0"><span className="block truncate text-sm font-bold">{t("portal")}</span><span className="block truncate text-[10px] text-slate-500">{t("subtitle")}</span></span>
          </NavLink>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={lang === "ar" ? "إغلاق القائمة" : "Close menu"}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* Phone-only: who is signed in + quick settings */}
        <div className="mb-4 rounded-2xl border border-slate-100 bg-slate-50 p-3 lg:hidden">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">{initials}</span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-800">{userName}</p>
              <p className="truncate text-xs text-slate-500">{roleLabels[role] || role}</p>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <div className="flex flex-1 rounded-xl border border-slate-200 bg-white p-1" aria-label={t("language")}>
              <button type="button" onClick={() => setLanguage("en")} aria-pressed={language === "en"} className={`flex-1 rounded-lg px-3 py-2 text-xs transition ${language === "en" ? "bg-blue-50 font-semibold text-blue-700" : "text-slate-500"}`}>EN</button>
              <button type="button" onClick={() => setLanguage("ar")} aria-pressed={language === "ar"} className={`flex-1 rounded-lg px-3 py-2 text-xs transition ${language === "ar" ? "bg-blue-50 font-semibold text-blue-700" : "text-slate-500"}`}>العربية</button>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600"
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>
        </div>

        <nav className="flex-1 space-y-4">
          {visibleGroups.map((group) => (
            <div key={group.key}>
              <p className="mb-1 px-3 text-[0.72rem] font-bold uppercase tracking-wider text-slate-400 lg:text-[9px]">{group.label[lang]}</p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = NAV_ICONS[item.to] || FileText;
                  return (
                    <NavLink key={item.to} to={item.to} title={item.label[lang]} onClick={onClose} className={linkClass}>
                      <Icon size={18} className="shrink-0 lg:h-[15px] lg:w-[15px]" />
                      <span className="min-w-0 flex-1">{item.label[lang]}</span>
                      {role === "college_admin" && item.to === "/college/account-requests" && pendingAccountCount > 0 && (
                        <span className="ms-auto rounded-full bg-rose-600 px-2 py-0.5 text-xs font-semibold text-white" aria-label={`${pendingAccountCount} pending account requests`}>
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
          {permissions.has("shared.notifications.view") && <NavLink to="/notifications" onClick={onClose} title={t("notifications")} className={footClass}><Bell size={18} className="lg:h-4 lg:w-4" /><span>{t("notifications")}</span></NavLink>}
          {permissions.has("shared.profile.view") && <NavLink to="/profile" onClick={onClose} title={t("profileSettings")} className={footClass}><UserRound size={18} className="lg:h-4 lg:w-4" /><span>{t("profileSettings")}</span></NavLink>}
          {permissions.has("shared.certificate.verify") && <NavLink to="/verify" onClick={onClose} title={t("verifyCertificate")} className={footClass}><ShieldCheck size={18} className="lg:h-4 lg:w-4" /><span>{t("verifyCertificate")}</span></NavLink>}
          <a href="mailto:portal-support@university.edu" title={t("supportEmail")} className={`${footBase} text-slate-600 no-underline hover:bg-slate-50 lg:text-slate-500`}><CircleHelp size={18} className="lg:h-4 lg:w-4" /><span>{t("help")}</span></a>
          <button type="button" onClick={() => setConfirmOpen(true)} className={`${footBase} w-full text-slate-600 hover:bg-red-50 hover:text-red-600 lg:text-slate-500`}><LogOut size={18} className="lg:h-4 lg:w-4" /><span>{t("logout")}</span></button>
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
