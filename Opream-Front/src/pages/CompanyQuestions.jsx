import { useState } from "react";
import { BookOpen, Plus, Search, Trash2, X } from "lucide-react";
import { useI18n } from "../useI18n";
import { BANK_FOLDERS, BANK_QUESTIONS } from "../data/companyData";

const text = {
  en: { eyebrow: "Recruitment & Admission / Question Bank", title: "Question Bank & Assessments", subtitle: "Curate technical screening questions, manage topic folders, and assemble standard evaluation exams for prospective interns.", newFolder: "New Folder", newQuestion: "Create New Question", createExam: "Create Exam", categories: "Categories & Folders", searchCats: "Search categories...", searchFolder: "Search in folder...", type: "Question type", allTypes: "All Types", levels: "All Levels", health: "Repository Health", total: "Bank Total", questions: "Questions", live: "Active Exams", templates: "Templates Live", scoring: "Auto-scoring enabled", batch: "Batch Import .CSV", rigor: "Academic Rigor Verification", rigorText: "All screening assessment tests undergo automated rubrics aligning with university internship semester standards.", short: "Short Answer", mcq: "MCQ (Single Choice)", tf: "True / False", rubric: "GRADING RUBRIC KEY POINTS", tags: "Tags", created: "Created by", showing: "Showing 1–4 of 24 questions in Frontend Development" },
  ar: { eyebrow: "التوظيف والقبول / بنك الأسئلة", title: "بنك الأسئلة والتقييمات", subtitle: "تنظيم أسئلة الفحص التقني وإدارة مجلدات المواضيع وتجميع اختبارات التقييم القياسية للمتقدمين.", newFolder: "مجلد جديد", newQuestion: "إنشاء سؤال", createExam: "إنشاء امتحان", categories: "التصنيفات والمجلدات", searchCats: "ابحث في التصنيفات...", searchFolder: "ابحث في المجلد...", type: "نوع السؤال", allTypes: "كل الأنواع", levels: "كل المستويات", health: "صحة المستودع", total: "إجمالي البنك", questions: "سؤال", live: "امتحانات نشطة", templates: "قوالب جاهزة", scoring: "التقييم الآلي مفعّل", batch: "استيراد دفعة CSV", rigor: "التحقق من الصرامة الأكاديمية", rigorText: "تخضع كل اختبارات الفحص لمعايير تقييم آلية متوافقة مع معايير الفصل التدريبي الجامعي.", short: "إجابة قصيرة", mcq: "اختيار متعدد (إجابة واحدة)", tf: "صح / خطأ", rubric: "معايير التقييم الرئيسية", tags: "الوسوم", created: "أُنشئ بواسطة", showing: "عرض 1–4 من 24 سؤالًا في تطوير الواجهات" },
};

export default function CompanyQuestions() {
  const { language } = useI18n();
  const t = text[language === "ar" ? "ar" : "en"];
  const [folder, setFolder] = useState(BANK_FOLDERS[0]);
  const [type, setType] = useState("All Types");
  const [difficulty, setDifficulty] = useState("All Levels");
  const [toast, setToast] = useState("");
  const [questionModal, setQuestionModal] = useState(false);
  const [draft, setDraft] = useState("");
  function notify(message) { setToast(message); window.setTimeout(() => setToast(""), 3200); }
  function addQuestion() {
    if (!draft.trim()) return;
    setQuestionModal(false);
    setDraft("");
    notify(language === "ar" ? "تمت إضافة السؤال" : "Question added");
  }

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-wide text-blue-700">{t.eyebrow}</p><h1 className="mt-1 text-2xl font-semibold text-slate-900">{t.title}</h1><p className="mt-2 max-w-xl text-sm text-slate-500">{t.subtitle}</p></div><div className="flex w-full gap-2 sm:w-auto"><button type="button" onClick={() => setQuestionModal(true)} className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Plus size={14} />{t.newQuestion}</button><button type="button" onClick={() => notify(language === "ar" ? "تم فتح منشئ الاختبار" : "Exam builder opened")} className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 sm:flex-none"><BookOpen size={14} />{t.createExam}</button></div></div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex justify-between"><h2 className="text-sm font-bold text-slate-900">{t.categories}</h2><button type="button" onClick={() => notify(language === "ar" ? "تم إنشاء مجلد جديد" : "New folder created")} className="text-[10px] font-semibold text-blue-700 hover:underline">＋ {t.newFolder}</button></div><label className="mt-3 flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-slate-400"><Search size={13} /><input placeholder={t.searchCats} className="w-full bg-transparent text-xs text-slate-700 outline-none" /></label>
            <div className="mt-3 space-y-1">{BANK_FOLDERS.map((f) => <button key={f.name} type="button" onClick={() => setFolder(f)} className={`w-full rounded-lg p-2 text-start ${folder.name === f.name ? "bg-blue-50" : "hover:bg-slate-50"}`}><div className="flex justify-between"><span className="flex items-center gap-2 text-xs font-semibold text-slate-800"><BookOpen size={13} className="text-blue-700" />{f.name}</span><span className="rounded bg-blue-50 px-2 py-0.5 text-[9px] font-bold text-blue-700">{f.count}</span></div><p className="ms-6 mt-1 text-[9px] text-slate-500">{f.tags.join(" • ")}</p></button>)}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h2 className="text-sm font-bold text-slate-900">{t.health}</h2><div className="mt-3 grid grid-cols-2 gap-2"><div className="rounded-lg bg-slate-50 p-3"><p className="text-[9px] text-slate-500">{t.total}</p><p className="text-xl font-bold text-blue-700">108</p><p className="text-[9px] text-slate-500">{t.questions}</p></div><div className="rounded-lg bg-slate-50 p-3"><p className="text-[9px] text-slate-500">{t.live}</p><p className="text-xl font-bold text-slate-900">6</p><p className="text-[9px] text-slate-500">{t.templates}</p></div></div><p className="mt-2 text-[9px] text-teal-700">● {t.scoring}</p><button type="button" onClick={() => notify(language === "ar" ? "تم فتح مستورد CSV" : "CSV import opened")} className="mt-2 text-[10px] font-semibold text-blue-700 hover:underline">↥ {t.batch}</button></div>
          <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4"><p className="text-[10px] font-bold text-blue-800">🛡 {t.rigor}</p><p className="mt-1 text-[10px] leading-5 text-slate-600">{t.rigorText}</p></div>
        </div>
        <div className="space-y-3 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-sm font-bold text-slate-900">{folder.name} <span className="ms-1 rounded bg-blue-100 px-2 py-0.5 text-[9px] text-blue-700">{folder.count} Questions</span></h2><label className="flex w-full items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-slate-400 sm:w-auto"><Search size={13} /><input placeholder={t.searchFolder} className="w-full bg-transparent sm:w-40 text-xs text-slate-700 outline-none" /></label></div>
          <div className="flex flex-wrap gap-1.5"><span className="text-[10px] font-semibold text-slate-600">{t.type}:</span>{[t.allTypes, "Short Answer", "MCQ", "True / False"].map((x) => <button key={x} type="button" onClick={() => setType(x)} className={`rounded-full px-3 py-1.5 text-[9px] font-semibold sm:py-1 ${type === x ? "bg-blue-700 text-white" : "bg-slate-100 text-slate-600"}`}>{x}</button>)}<span className="mx-2 hidden text-slate-300 sm:inline">|</span><span className="mt-1 basis-full text-[10px] font-semibold text-slate-600 sm:mt-0 sm:basis-auto">Difficulty:</span>{["All Levels", "Easy", "Medium", "Hard"].map((x) => <button key={x} type="button" onClick={() => setDifficulty(x)} className={`rounded-full px-3 py-1.5 text-[9px] font-semibold sm:py-1 ${difficulty === x ? "bg-blue-700 text-white" : "bg-blue-50 text-blue-700"}`}>{x}</button>)}</div>
          {BANK_QUESTIONS.filter((q) => type === t.allTypes || (type === "MCQ" && q.type.startsWith("MCQ")) || (type === "Short Answer" && q.type === "Short Answer") || (type === "True / False" && q.type === "True / False")).map((q) => (
            <article key={q.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-center gap-1.5"><span className="rounded bg-blue-50 px-2 py-0.5 text-[9px] font-semibold text-blue-700">{q.type}</span><span className={`rounded px-2 py-0.5 text-[9px] font-semibold ${q.level === "Hard" ? "bg-rose-50 text-rose-700" : q.level === "Medium" ? "bg-blue-50 text-blue-700" : "bg-teal-50 text-teal-700"}`}>{q.level} ({q.points} Pts)</span><span className="text-[9px] text-slate-500">▤ {q.used}</span><span className="ms-auto flex gap-2 text-slate-400"><span>✎</span><Trash2 size={12} /></span></div>
              <p className="mt-2 text-xs font-semibold leading-5 text-slate-900">{q.title}</p>
              {q.rubric && <div className="mt-2 rounded-lg bg-blue-50/60 p-3"><p className="text-[9px] font-bold text-blue-700">{t.rubric}</p><p className="mt-1 text-[10px] leading-5 text-slate-600">{q.rubric}</p><span className="text-[9px] font-semibold text-teal-700">Auto-Evaluated Criterion</span></div>}
              {q.options && <div className="mt-2 grid gap-1 sm:grid-cols-3">{q.options.map(([letter, text, correct]) => <div key={letter} className={`rounded border px-2 py-1.5 text-[10px] ${correct ? "border-teal-300 bg-teal-50 text-teal-800" : "border-slate-200"}`}>{letter} {text} {correct && "✓"}</div>)}</div>}
              {q.answer && <p className="mt-2 rounded bg-teal-50 px-3 py-1.5 text-[10px] font-semibold text-teal-700">✓ {q.answer}</p>}
              <div className="mt-2 flex flex-wrap justify-between text-[9px] text-slate-400"><span>{t.tags}: {q.tags}</span><span>{t.created} {q.author}</span></div>
            </article>
          ))}
          <div className="flex flex-wrap justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-[10px] text-slate-500"><span>{t.showing}</span><span>Previous 1 2 3 Next</span></div>
        </div>
      </div>
      {toast && <div role="status" className="fixed bottom-20 end-3 z-50 md:bottom-5 md:end-5 rounded-lg bg-slate-900 px-5 py-3 text-xs font-semibold text-white shadow-xl">{toast}</div>}
      {questionModal && <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4" role="dialog" aria-modal="true"><div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-xl sm:p-5"><div className="flex justify-between"><h2 className="text-sm font-bold text-slate-900">{t.newQuestion}</h2><button type="button" onClick={() => setQuestionModal(false)} className="text-slate-400"><X size={18} /></button></div><label className="mt-4 block text-[10px] font-semibold text-slate-700">Question text<textarea rows={4} value={draft} onChange={(e) => setDraft(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none" /></label><div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3"><button type="button" onClick={() => setQuestionModal(false)} className="rounded-lg border border-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-600">{language === "ar" ? "إلغاء" : "Cancel"}</button><button type="button" onClick={addQuestion} className="rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white">{language === "ar" ? "حفظ" : "Save"}</button></div></div></div>}
    </section>
  );
}
