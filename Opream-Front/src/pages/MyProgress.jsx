import { useState } from "react";
import { ArrowLeft, CalendarDays, Check, ChevronRight, MapPin, Share2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useI18n } from "../useI18n";
import { USER } from "../data/staticData";
import { loadState, saveState } from "../data/localStore";
import ConfirmModal from "../Component/ConfirmModal";
import logo from "../assets/Frame 2.png";

const text = {
  en: {
    title: "Follow The Progress", back: "Back to applications", verified: "Registrar Verified",
    mainCampus: "Main Campus", admitted: "Admitted Fall 2026", gpa: "Cumulative GPA",
    status: "Current Placement Progress Status", withdraw: "Withdraw Application",
    steps: [
      ["Submitted", "Verified"], ["Screening", "Approved"], ["Exam", "In Progress"],
      ["Exams Results", "Upcoming"], ["Pending College Approval", "Upcoming"], ["Active", "Upcoming"],
    ],
    empty: "You have no active applications yet.", confirmTitle: "Withdraw application?",
    confirmBody: "You will lose your place in this placement track.", confirm: "Withdraw",
    copied: "Link copied", share: "Copy link",
  },
  ar: {
    title: "تابع تقدّمك", back: "العودة لطلباتي", verified: "موثّق من شؤون الطلاب",
    mainCampus: "الحرم الرئيسي", admitted: "التحاق خريف 2026", gpa: "المعدل التراكمي",
    status: "حالة تقدّم التدريب الحالية", withdraw: "سحب الطلب",
    steps: [
      ["تم التقديم", "موثّق"], ["الفرز", "موافقة"], ["الامتحان", "قيد التنفيذ"],
      ["نتائج الامتحانات", "قادم"], ["بانتظار موافقة الكلية", "قادم"], ["نشط", "قادم"],
    ],
    empty: "لا توجد طلبات نشطة حاليًا.", confirmTitle: "سحب الطلب؟",
    confirmBody: "ستفقد مكانك في مسار التدريب هذا.", confirm: "سحب",
    copied: "تم نسخ الرابط", share: "نسخ الرابط",
  },
};

export default function MyProgress() {
  const { language } = useI18n();
  const t = text[language === "ar" ? "ar" : "en"];
  const [state, setState] = useState(() => loadState());
  const [withdrawId, setWithdrawId] = useState(null);
  const [copied, setCopied] = useState(null);

  const applications = state.applications || [];

  function stepFor(status) {
    if (status === "submitted" || status === "under_review") return 3;
    if (status === "screening") return 4;
    if (status === "exam" || status === "exam_passed") return 4;
    if (status === "accepted" || status === "waitlisted") return 5;
    return 6;
  }

  function confirmWithdraw() {
    const next = { ...state, applications: applications.filter((item) => String(item.id) !== String(withdrawId)) };
    saveState(next);
    setState(next);
    setWithdrawId(null);
  }

  async function share(id) {
    const url = `${window.location.origin}/internship/${id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(id);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      window.prompt(language === "ar" ? "انسخ الرابط:" : "Copy link:", url);
    }
  }

  return (
    <section className="mx-auto w-full max-w-6xl space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">{t.title}</h1>
        <Link to="/applications" className="mt-2 inline-flex items-center gap-1 text-xs text-slate-500 no-underline hover:text-blue-700"><ArrowLeft size={13} className={language === "ar" ? "rotate-180" : ""} />{t.back}</Link>
      </div>

      <article className="flex flex-wrap items-center gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <img src={logo} alt="" className="hidden h-16 w-16 rounded-xl object-cover sm:block" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-lg font-bold text-slate-900">{USER.name.replace(" ", "_")}</h2>
            <span className="rounded-full bg-teal-100 px-3 py-1 text-[11px] font-semibold text-teal-800">{t.verified}</span>
          </div>
          <p className="mt-1 text-xs font-semibold text-slate-700">{USER.universityId} • {USER.college}</p>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-500">
            <span className="flex items-center gap-1"><MapPin size={13} />{t.mainCampus}</span>
            <span className="flex items-center gap-1"><CalendarDays size={13} />{t.admitted}</span>
          </div>
        </div>
        <div className="flex w-full items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-100/70 px-5 py-3 text-center sm:block sm:w-auto sm:px-6 sm:py-4">
          <p className="text-xs font-medium text-slate-700">{t.gpa}</p>
          <p className="text-2xl sm:mt-2 font-bold text-blue-700">{Number(USER.gpa).toFixed(2)} <span className="text-xs text-slate-600">/ 4.0</span></p>
        </div>
      </article>

      {applications.length === 0 && <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">{t.empty}</div>}

      {applications.map((application, index) => {
        const currentStep = stepFor(application.status);
        return (
          <article key={application.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-lg font-bold text-slate-800">{index + 1}</span>
              <div className="min-w-[9rem] flex-1">
                <h3 className="text-base font-bold leading-snug text-slate-900">{application.title || "Internship"}</h3>
                <p className="mt-1 text-xs font-medium text-slate-600">{t.status}</p>
              </div>
              <div className="flex w-full items-center gap-2 sm:w-auto">
                <button type="button" onClick={() => share(application.internshipId)} title={copied === application.internshipId ? t.copied : t.share} className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50"><Share2 size={15} /></button>
                <button type="button" onClick={() => setWithdrawId(application.id)} className="flex-1 rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 sm:flex-none">{t.withdraw}</button>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              {t.steps.map(([name, subLabel], stepIndex) => {
                const n = stepIndex + 1;
                const stateStep = n < currentStep ? "done" : n === currentStep ? "current" : "upcoming";
                return (
                  <div key={name} className={`min-h-[64px] rounded-lg px-3 py-2.5 text-xs ${stateStep === "done" ? "bg-sky-100 text-emerald-800" : stateStep === "current" ? "bg-blue-800 text-white shadow-md" : "bg-sky-100/60 text-slate-400"}`}>
                    <span className="flex items-center gap-2 font-semibold">
                      <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] ${stateStep === "done" ? "bg-emerald-800 text-white" : stateStep === "current" ? "bg-white text-blue-800" : "border border-slate-300 bg-white text-slate-400"}`}>{stateStep === "done" ? <Check size={11} strokeWidth={3} /> : n}</span>
                      {name}
                    </span>
                    <span className="mt-2 block ps-7 text-[10px] font-semibold opacity-90">{subLabel}</span>
                  </div>
                );
              })}
            </div>
            <Link to={`/internship/${application.internshipId}`} className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 no-underline hover:text-blue-900">{t.back} <ChevronRight size={13} /></Link>
          </article>
        );
      })}

      <ConfirmModal open={Boolean(withdrawId)} title={t.confirmTitle} body={t.confirmBody} confirmLabel={t.confirm} danger onCancel={() => setWithdrawId(null)} onConfirm={confirmWithdraw} />
    </section>
  );
}
