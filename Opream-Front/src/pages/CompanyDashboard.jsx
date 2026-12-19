import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle } from "lucide-react";
import { useI18n } from "../useI18n";
import { COMPANY_OVERVIEW } from "../data/companyData";
import { downloadText } from "../data/validation";

const text = {
  en: { eyebrow: "Enterprise portal / Apex Cloud Solutions / Academic operations dashboard", title: "Company Overview & Internship Operations", subtitle: "Monitoring real-time student recruitment, active placements, and mentor engagement for Apex Cloud Solutions across accredited university partner programs.", export: "Export KPI Report", post: "+ Post New Opportunity", recent: "Recent Applicants", new: "New", viewAll: "View All Applicants →", candidate: "Candidate & University", track: "Specialized Track", status: "Application Status", submitted: "Submitted", review: "Review", compliance: "Institutional Compliance Status", complianceText: "All 19 active placements meet Ministry of Education Cooperative Training standards (15+ weeks verified).", compliant: "100% Compliant", alerts: "System Alerts", activity: "Activity Feed", markAll: "Mark all as read", term: "Academic Term Progress", final: "Final Evaluations: Dec 28", commenced: "Term Commenced: Sept 01" },
  ar: { eyebrow: "بوابة المؤسسة / Apex Cloud Solutions / لوحة العمليات الأكاديمية", title: "نظرة عامة على الشركة وعمليات التدريب", subtitle: "متابعة توظيف الطلاب والتعيينات النشطة ومشاركة المشرفين في الوقت الفعلي لشركة Apex Cloud Solutions عبر برامج الجامعات الشريكة المعتمدة.", export: "تصدير تقرير المؤشرات", post: "+ نشر فرصة جديدة", recent: "المتقدمون الأخيرون", new: "جديد", viewAll: "عرض كل المتقدمين ←", candidate: "المتقدم والجامعة", track: "المسار التخصصي", status: "حالة الطلب", submitted: "تاريخ التقديم", review: "مراجعة", compliance: "حالة الامتثال المؤسسي", complianceText: "كل التعيينات النشطة الـ19 تستوفي معايير التدريب التعاوني بوزارة التعليم (15 أسبوعًا موثّقة).", compliant: "100% متوافق", alerts: "تنبيهات النظام", activity: "سجل النشاطات", markAll: "تعليم الكل كمقروء", term: "تقدّم الفصل الأكاديمي", final: "التقييمات النهائية: 28 ديسمبر", commenced: "بداية الفصل: 01 سبتمبر" },
};

export default function CompanyDashboard() {
  const { language } = useI18n();
  const t = text[language === "ar" ? "ar" : "en"];
  const d = COMPANY_OVERVIEW;
  const navigate = useNavigate();
  const [toast, setToast] = useState("");
  const [read, setRead] = useState(false);
  function notify(message) { setToast(message); window.setTimeout(() => setToast(""), 3200); }
  function exportKpi() {
    const lines = d.kpis.map((k) => [k.label, k.value, k.sub].join(","));
    downloadText("company-kpi-report.csv", ["metric,value,detail", ...lines].join("\n"));
    notify(language === "ar" ? "تم تصدير تقرير المؤشرات" : "KPI report exported");
  }
  return (
    <section className="mx-auto w-full max-w-7xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><p className="text-[10px] font-bold uppercase tracking-wide text-blue-700">{t.eyebrow}</p><h1 className="mt-1 text-2xl font-semibold text-slate-900">{t.title}</h1><p className="mt-2 max-w-2xl text-sm text-slate-500">{t.subtitle}</p></div>
        <div className="flex gap-2"><button type="button" onClick={exportKpi} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">↓ {t.export}</button><button type="button" onClick={() => navigate("/company/opportunities")} className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800">＋ {t.post}</button></div>
      </div>
      <div className="m-kpis grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {d.kpis.map((k) => (
          <article key={k.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between"><p className="text-[10px] font-semibold uppercase text-slate-500">{k.label}</p><span className="text-blue-700">▣</span></div>
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1"><span className="shrink-0 text-2xl font-bold text-slate-900">{k.value}</span>{k.delta && <span className="rounded bg-teal-50 px-2 py-0.5 text-[9px] font-semibold text-teal-700">{k.delta}</span>}{k.alert && <span className="rounded bg-rose-50 px-2 py-0.5 text-[9px] font-semibold text-rose-700">{k.alert}</span>}</div>
            <p className="mt-1 text-[10px] text-slate-500">{k.sub}</p>
            <div className="mt-3 flex flex-wrap justify-between gap-x-2 gap-y-0.5 border-t border-slate-100 pt-2 text-[10px]"><span className="text-slate-500">{k.foot}</span><span className="whitespace-nowrap font-semibold text-blue-700">{k.right}</span></div>
          </article>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between"><h2 className="text-sm font-bold text-slate-900">{t.recent} <span className="ms-1 rounded-full bg-blue-700 px-2 py-0.5 text-[9px] text-white">{d.applicants.length} {t.new}</span></h2><button type="button" onClick={() => navigate("/company/applicants")} className="text-[11px] font-semibold text-blue-700 hover:underline">{t.viewAll}</button></div>
            <div className="mt-3 flex flex-wrap gap-2"><label className="flex flex-1 items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-slate-400">⌕<input placeholder="Search by candidate name or major..." className="w-full bg-transparent text-xs text-slate-700 outline-none" /></label><select className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700"><option>All Tracks</option></select><select className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700"><option>All Statuses</option></select></div>
            <table className="mt-3 w-full text-start text-xs"><thead className="bg-slate-50 text-slate-500"><tr>{[t.candidate, t.track, t.status, t.submitted, ""].map((h) => <th key={h} className="px-3 py-2 text-start font-medium">{h}</th>)}</tr></thead><tbody>{d.applicants.map((a) => (
              <tr key={a.name} className="border-t border-slate-100"><td className="px-3 py-3"><div className="flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-[9px] font-bold text-blue-700">{a.initials}</span><span><span className="block font-semibold text-slate-800">{a.name}</span><span className="block text-[10px] text-slate-500">{a.uni}</span></span></div></td><td className="px-3 py-3"><span className="rounded bg-blue-50 px-2 py-1 text-[10px] text-blue-700">{a.track}</span></td><td className="px-3 py-3"><span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] text-slate-600">{a.status}</span></td><td className="px-3 py-3 text-slate-500">{a.date}</td><td className="px-3 py-3 text-blue-700">{t.review}</td></tr>
            ))}</tbody></table>
            <div className="mt-3 flex justify-between text-[10px] text-slate-500"><span>Showing 5 of 142 applicants</span><span>Previous 1 2 3 … 29 Next</span></div>
          </div>
          <div className="flex items-center justify-between gap-3 rounded-xl border border-teal-100 bg-teal-50/60 p-4"><span><strong className="block text-xs text-slate-900">{t.compliance}</strong><span className="text-[10px] text-slate-500">{t.complianceText}</span></span><span className="rounded-full bg-teal-100 px-3 py-1 text-[10px] font-semibold text-teal-700">✓ {t.compliant}</span></div>
        </div>
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-sm font-bold text-slate-900">🔔 {t.alerts}</h2><div className="mt-3 space-y-2">{d.alerts.map((a) => <div key={a.title} className={`rounded-lg p-3 ${a.tone === "rose" ? "bg-rose-50" : "bg-blue-50"}`}><p className={`flex items-center gap-1 text-[11px] font-bold ${a.tone === "rose" ? "text-rose-800" : "text-slate-800"}`}><AlertTriangle size={12} />{a.title}</p><p className="mt-1 text-[10px] leading-5 text-slate-600">{a.body}</p><button type="button" onClick={() => notify(`${a.action}: ${a.title}`)} className={`mt-2 rounded-lg px-3 py-1.5 text-[10px] font-semibold ${a.tone === "rose" ? "bg-rose-700 text-white" : "text-blue-700"}`}>{a.action}</button></div>)}</div></div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex justify-between"><h2 className="text-sm font-bold text-slate-900">{t.activity}</h2><button type="button" onClick={() => { setRead(true); notify(language === "ar" ? "تم تعليم النشاطات كمقروءة" : "All activity marked as read"); }} className="text-[10px] font-semibold text-blue-700 hover:underline">{read ? "✓ " : ""}{t.markAll}</button></div><div className="mt-3 space-y-3">{d.activity.map((item) => <div key={item.text} className="flex gap-2 border-b border-slate-100 pb-2 text-[10px] last:border-0"><span className="text-blue-700">▤</span><span><span className="block text-slate-700">{item.text}</span><span className="text-slate-400">{item.time}</span></span></div>)}</div><button type="button" onClick={() => notify(language === "ar" ? "تم فتح سجل التدقيق" : "Audit log opened")} className="mt-2 text-[10px] font-semibold text-blue-700 hover:underline">View Complete Audit Log ↗</button></div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex justify-between"><h2 className="text-sm font-bold text-slate-900">{t.term}</h2><span className="rounded bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-700">Week 9 of 16</span></div><div className="mt-3 h-2 rounded-full bg-slate-100"><div className="h-full w-9/16 rounded-full bg-blue-700" /></div><p className="mt-2 text-[10px] text-slate-500">{t.commenced} • {t.final}</p></div>
        </div>
      </div>
      {toast && <div role="status" className="fixed bottom-5 end-5 z-50 rounded-lg bg-slate-900 px-5 py-3 text-xs font-semibold text-white shadow-xl">{toast}</div>}
    </section>
  );
}
