import { NavLink } from "react-router-dom";
import { FileText, Menu } from "lucide-react";
import { useI18n } from "../useI18n";
import { getNavModel, NAV_ICONS } from "../data/navModel";

// Phone-only (< md) bottom tab bar: the four most-used destinations for the signed-in role
// plus a "More" button that opens the full navigation drawer.
export default function BottomNav({ userData, onOpenMenu, menuOpen = false }) {
  const { language } = useI18n();
  const lang = language === "ar" ? "ar" : "en";
  const { tabs } = getNavModel(userData);

  return (
    <nav
      aria-label={lang === "ar" ? "التنقل السريع" : "Quick navigation"}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_20px_rgba(15,23,42,0.06)] backdrop-blur md:hidden"
    >
      <ul className="mx-auto flex max-w-xl items-stretch justify-around px-1">
        {tabs.map((item) => {
          const Icon = NAV_ICONS[item.to] || FileText;
          return (
            <li key={item.to} className="min-w-0 flex-1">
              <NavLink
                to={item.to}
                className={({ isActive }) => `flex h-16 flex-col items-center justify-center gap-1 px-1 no-underline transition-colors ${isActive ? "text-blue-700" : "text-slate-500"}`}
              >
                {({ isActive }) => (
                  <>
                    <span className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${isActive ? "bg-blue-100" : ""}`}>
                      <Icon size={20} />
                    </span>
                    <span className={`w-full truncate text-center text-[0.7rem] leading-none ${isActive ? "font-semibold" : "font-medium"}`}>{item.label[lang]}</span>
                  </>
                )}
              </NavLink>
            </li>
          );
        })}
        <li className="min-w-0 flex-1">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-expanded={menuOpen}
            aria-controls="app-drawer"
            className={`flex h-16 w-full flex-col items-center justify-center gap-1 px-1 transition-colors ${menuOpen ? "text-blue-700" : "text-slate-500"}`}
          >
            <span className={`flex h-7 w-12 items-center justify-center rounded-full ${menuOpen ? "bg-blue-100" : ""}`}><Menu size={20} /></span>
            <span className="w-full truncate text-center text-[0.7rem] font-medium leading-none">{lang === "ar" ? "المزيد" : "More"}</span>
          </button>
        </li>
      </ul>
    </nav>
  );
}
