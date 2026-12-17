import { Link } from "react-router-dom";
import { useI18n } from "../useI18n";
import { navLabel, NAV_GROUPS } from "../data/navigation";
import { useLocation } from "react-router-dom";

const text = {
  en: {
    eyebrow: "Workspace", ready: "Ready for backend integration",
    note: "This screen is part of the planned Opream workspace. Its navigation and layout are in place; the data will be connected when the backend is available.",
    features: ["Role-scoped access", "Bilingual interface (AR / EN)", "Audit-ready actions"],
    back: "Back to internships",
  },
  ar: {
    eyebrow: "مساحة العمل", ready: "جاهز للربط بالباك إند",
    note: "هذه الشاشة ضمن مساحة أوبريم المخططة. التنقل والتخطيط جاهزان، وستُربط البيانات عند توفر الباك إند.",
    features: ["وصول حسب الدور", "واجهة ثنائية اللغة", "إجراءات قابلة للتدقيق"],
    back: "العودة للتدريبات",
  },
};

export default function ModulePage({ sectionOverride, description, features }) {
  const { language } = useI18n();
  const { pathname } = useLocation();
  const t = text[language === "ar" ? "ar" : "en"];
  const title = navLabel(pathname, language);
  const group = NAV_GROUPS.find((entry) => entry.items.some((item) => pathname === item.to || pathname.startsWith(`${item.to}/`)));
  const section = sectionOverride || group?.label[language === "ar" ? "ar" : "en"] || t.eyebrow;
  const bullets = features || t.features;

  return (
    <section className="mx-auto w-full max-w-5xl space-y-5">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-wide text-blue-700">{section || t.eyebrow}</p>
        <h1 className="mt-1 text-2xl font-semibold text-slate-900">{title}</h1>
        <p className="mt-2 text-sm text-slate-500">{description || t.note}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {bullets.map((feature) => (
          <article key={feature} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-xs font-bold text-blue-700">✓</span>
            <p className="mt-4 text-sm font-semibold text-slate-800">{feature}</p>
            <p className="mt-1 text-[11px] text-slate-500">{t.ready}</p>
          </article>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <p className="text-sm text-slate-600">{t.note}</p>
        <Link to="/internship" className="mt-4 inline-block rounded-lg bg-blue-700 px-6 py-2.5 text-xs font-semibold text-white no-underline hover:bg-blue-800">{t.back}</Link>
      </div>
    </section>
  );
}
