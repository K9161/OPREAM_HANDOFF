import { useState } from "react";
import { Check, CheckCircle2, Download, Mail, MapPin, MessageSquare, Star } from "lucide-react";
import { useI18n } from "../useI18n";
import { TRAINING } from "../data/trainingData";
import { downloadText } from "../data/validation";
import { USER } from "../data/staticData";

const text = {
  en: {
    eyebrow: "Verified student practicum dossier", title: "My Training & Placement Overview",
    subtitle: "Academic Co-op Term • Fall 2024-2025 • King Saud University CCIS",
    export: "Export Training Record", contact: "Contact Mentor", active: "Active Placement",
    mentor: "Corporate Mentor", dean: "Faculty Liaison / Dean", track: "Academic Track",
    term: "Term Duration", mode: "Deployment Mode", geofence: "Geofence",
    attendance: "Institutional Compliance Metric", overall: "Overall Attendance Rate",
    logged: "48 of 50 Days Logged", met: "Accreditation Requirement Met (Min 75%)",
    nextAudit: "Next audit sync scheduled for Thursday 17:00 AST",
    curriculum: "Curriculum Modules & Milestones", curriculumSub: "Required core technical competencies aligned with CCIS 499 Practicum Rubric",
    completed: "2 of 3 Completed", mastery: "Mastery Confirmed",
    feedback: "Mentor Feedback Summary", audit: "Term Week 11 Audit", cumulative: "Cumulative Evaluation",
    latestNote: "Latest Supervisor Endorsement Note", indices: "Practicum Competency Indices",
    worksite: "Worksite & Geofence Coordinates", worksiteSub: "Validated attendance perimeter for on-premise shift clocking",
    radius: "Radius", activeCap: "Active", workspace: "Student Workspace Actions",
    accredited: "Accredited for National Cybersecurity & Computing Framework",
  },
  ar: {
    eyebrow: "ملف تدريب طلابي موثّق", title: "نظرة عامة على تدريبي وتعييني",
    subtitle: "الفصل الأكاديمي • خريف 2024-2025 • جامعة الملك سعود - الحاسبات",
    export: "تصدير سجل التدريب", contact: "مراسلة المشرف", active: "تعيين نشط",
    mentor: "المشرف المؤسسي", dean: "مساعد الكلية / العميد", track: "المسار الأكاديمي",
    term: "مدة الفصل", mode: "نمط التوظيف", geofence: "النطاق الجغرافي",
    attendance: "مقياس الامتثال المؤسسي", overall: "معدل الحضور الإجمالي",
    logged: "48 من 50 يومًا مسجّل", met: "تم استيفاء متطلب الاعتماد (الحد الأدنى 75%)",
    nextAudit: "المزامنة التالية يوم الخميس 17:00 بتوقيت الرياض",
    curriculum: "وحدات المنهج والمراحل", curriculumSub: "الكفاءات التقنية الأساسية وفق معيار التدريب CCIS 499",
    completed: "2 من 3 مكتملة", mastery: "تم تأكيد الإتقان",
    feedback: "ملخص تقييم المشرف", audit: "مراجعة الأسبوع 11", cumulative: "التقييم التراكمي",
    latestNote: "آخر توصية من المشرف", indices: "مؤشرات كفاءة التدريب",
    worksite: "موقع العمل والإحداثيات", worksiteSub: "محيط الحضور المعتمد لتسجيل الدوام في المقر",
    radius: "نصف القطر", activeCap: "نشط", workspace: "إجراءات مساحة الطالب",
    accredited: "معتمد وفق إطار الأمن السيبراني والحوسبة الوطني",
  },
};

function Panel({ title, children, className = "" }) {
  return <section className={`rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 ${className}`}><h2 className="text-sm font-bold text-slate-900">{title}</h2>{children}</section>;
}

export default function MyTraining() {
  const { language } = useI18n();
  const t = text[language === "ar" ? "ar" : "en"];
  const [simulation, setSimulation] = useState(false);
  const [toast, setToast] = useState("");
  function notify(message) { setToast(message); window.setTimeout(() => setToast(""), 3200); }
  function exportTraining() {
    downloadText("training-record.csv", [
      "field,value",
      `company,${TRAINING.company}`,
      `track,${TRAINING.track}`,
      `attendance,${TRAINING.attendance}%`,
      `days_logged,${TRAINING.daysLogged}/${TRAINING.daysTotal}`,
      `mentor,${TRAINING.mentor.name}`,
      `gpa,${USER.gpa}`,
    ].join("\n"));
    notify(language === "ar" ? "تم تصدير سجل التدريب" : "Training record exported");
  }

  return (
    <section className="mx-auto w-full max-w-6xl space-y-4 sm:space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wide text-teal-700">Verified student practicum dossier • CID: {TRAINING.cid}</p>
          <h1 className="mt-1 text-xl font-semibold text-slate-900 sm:text-2xl">{t.title}</h1>
          <p className="mt-2 text-sm text-slate-500">{t.subtitle}</p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <button type="button" onClick={exportTraining} className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Download size={14} />{t.export}</button>
          <button type="button" onClick={() => { notify(language === "ar" ? "تم فتح قناة مراسلة المشرف" : "Mentor chat opened"); setSimulation(true); }} className="flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800"><Mail size={14} />{t.contact}</button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-2" title={TRAINING.company}>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="rounded-full bg-teal-100 px-3 py-1 text-[10px] font-semibold text-teal-800">{TRAINING.companyTag}</span>
            <span className="text-[11px] text-slate-500">{TRAINING.companySub}</span>
          </div>
          <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-[10px] font-semibold text-teal-700"><span className="h-2 w-2 rounded-full bg-teal-600" />{t.active}</span>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-4"><p className="text-[10px] font-semibold text-slate-500">{t.mentor}</p><p className="mt-2 text-sm font-bold text-slate-900">{TRAINING.mentor.name}</p><p className="mt-1 text-[11px] text-slate-500">{TRAINING.mentor.role}</p></div>
            <div className="rounded-xl bg-slate-50 p-4"><p className="text-[10px] font-semibold text-slate-500">{t.dean}</p><p className="mt-2 text-sm font-bold text-slate-900">{TRAINING.dean.name}</p><p className="mt-1 text-[11px] text-slate-500">{TRAINING.dean.role}</p></div>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-100 p-3"><p className="text-[10px] text-slate-400">{t.track}</p><p className="mt-1 text-xs font-semibold text-slate-800">{TRAINING.track}</p></div>
            <div className="rounded-lg border border-slate-100 p-3"><p className="text-[10px] text-slate-400">{t.term}</p><p className="mt-1 text-xs font-semibold text-slate-800">{TRAINING.term}</p><p className="mt-1 text-[10px] text-slate-500">{TRAINING.duration}</p></div>
            <div className="rounded-lg border border-slate-100 p-3"><p className="text-[10px] text-slate-400">{t.mode}</p><p className="mt-1 text-xs font-semibold text-blue-700">{TRAINING.mode}</p><p className="mt-1 text-[10px] text-slate-500">{TRAINING.modeDetail}</p></div>
          </div>
        </Panel>

        <div className="rounded-xl border border-teal-100 bg-teal-50/60 p-4 sm:p-5">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{t.attendance}</p>
          <h2 className="mt-1 text-sm font-bold text-slate-900">{t.overall}</h2>
          <div className="relative mx-auto mt-4 h-40 w-40 rounded-full" style={{ background: `conic-gradient(#0f8b83 ${TRAINING.attendance}%, #d7eee9 ${TRAINING.attendance}% 100%)` }}>
            <div className="absolute inset-[16%] flex flex-col items-center justify-center rounded-full bg-white"><span className="text-3xl font-bold text-slate-900">{TRAINING.attendance}%</span><span className="text-[10px] text-slate-500">{t.logged}</span></div>
          </div>
          <p className="mt-4 flex items-center justify-center gap-1.5 rounded-lg bg-white px-3 py-2 text-[10px] font-semibold text-teal-700"><CheckCircle2 size={13} />{t.met}</p>
          <p className="mt-2 text-center text-[10px] text-slate-500">{t.nextAudit}</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={t.curriculum}>
          <div className="mt-1 flex flex-col gap-1 text-[11px] text-slate-500 sm:flex-row sm:items-center sm:justify-between"><span>{t.curriculumSub}</span><span className="font-bold text-blue-700">{t.completed}</span></div>
          <div className="mt-4 space-y-3">
            {TRAINING.modules.map((module) => (
              <div key={module.title} className="rounded-lg border border-slate-100 bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900">{module.title}</p>
                  <span className={`rounded-full px-3 py-1 text-[10px] font-semibold ${module.status === "Completed" ? "bg-teal-100 text-teal-800" : module.status === "In Progress" ? "bg-blue-100 text-blue-700" : "bg-slate-200 text-slate-600"}`}>{module.status}</span>
                </div>
                <p className="mt-2 text-[11px] leading-5 text-slate-500">{module.desc}</p>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full" style={{ width: `${module.progress}%`, backgroundColor: module.progress === 100 ? "#0f8b83" : module.progress > 0 ? "#1d4ed8" : "#94a3b8" }} /></div>
                <div className="mt-1.5 flex flex-wrap justify-between gap-x-3 text-[10px] text-slate-500"><span>{module.evaluator || module.due || module.note}</span><span className="font-semibold">{module.progress === 100 ? `100% ${t.mastery}` : `${module.progress}%`}</span></div>
              </div>
            ))}
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel title={t.feedback}>
            <p className="mt-1 text-[10px] text-slate-500">{t.audit}</p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 p-4">
              <div><p className="text-[10px] font-semibold uppercase text-slate-500">{t.cumulative}</p><p className="mt-1 text-2xl font-bold text-blue-700">{TRAINING.feedback.score} <span className="text-xs text-slate-600">/ 5.0 High Distinction</span></p></div>
              <span className="flex text-amber-500">{[0, 1, 2, 3, 4].map((i) => <Star key={i} size={16} fill="currentColor" />)}</span>
            </div>
            <div className="mt-4 rounded-lg border-l-2 border-blue-700 px-3 py-2"><p className="text-[10px] font-bold uppercase text-slate-500">{t.latestNote}</p><p className="mt-2 text-xs italic leading-6 text-slate-600">“{TRAINING.feedback.note}”</p><p className="mt-2 text-[10px] text-slate-500">{TRAINING.feedback.author} · {TRAINING.feedback.date}</p></div>
            <p className="mt-4 text-[10px] font-bold text-slate-700">{t.indices}</p>
            <div className="mt-2 space-y-2">{TRAINING.feedback.indices.map((item) => (
              <div key={item.label}><div className="flex justify-between text-[10px] text-slate-600"><span>{item.label}</span><span className="font-bold">{item.value}%</span></div><div className="mt-1 h-1.5 w-full rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-700" style={{ width: `${item.value}%` }} /></div></div>
            ))}</div>
          </Panel>

          <Panel title={t.workspace}>
            <p className="mt-1 text-[10px] text-slate-500">{t.worksiteSub}</p>
            <div className="mt-4 space-y-2">{TRAINING.actions.map((action) => (
              <button key={action.title} type="button" onClick={() => { setSimulation(!simulation); notify(action.title); }} className="flex w-full items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50 px-4 py-3 text-start hover:bg-blue-50">
                <span className="flex items-center gap-2"><MessageSquare size={14} className="text-blue-700" /><span><span className="block text-xs font-semibold text-slate-800">{action.title}</span><span className="block text-[10px] text-slate-500">{action.sub}</span></span></span>
                <span className="text-slate-400">›</span>
              </button>
            ))}</div>
            <p className="mt-3 flex items-center gap-1.5 text-[10px] text-slate-500"><Check size={12} className="text-teal-600" />{t.accredited}</p>
          </Panel>
        </div>
      </div>

      <Panel title={t.worksite}>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-4 py-3 text-xs">
          <span className="flex items-center gap-2"><MapPin size={15} className="text-blue-700" />{TRAINING.geofence.label}</span>
          <span className="text-[11px] text-slate-600">{TRAINING.geofence.address}</span>
          <span className="rounded-full bg-teal-100 px-3 py-1 text-[10px] font-semibold text-teal-800">{t.radius}: {TRAINING.geofence.radius} • {t.activeCap}</span>
        </div>
        <div className="mt-3 flex h-40 items-center justify-center rounded-lg bg-[linear-gradient(135deg,#e8eef5,#f4f7fb)] text-xs text-slate-400">{TRAINING.geofence.label}</div>
      </Panel>
      {toast && <div role="status" className="fixed inset-x-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-50 rounded-lg bg-slate-900 px-5 py-3 text-center text-xs font-semibold text-white shadow-xl md:inset-x-auto md:bottom-5 md:end-5 md:text-start">{toast}</div>}
    </section>
  );
}
