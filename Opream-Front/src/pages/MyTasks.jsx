import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, ClipboardList, Clock3, Filter, Search, Star, Upload, X } from "lucide-react";
import { useI18n } from "../useI18n";
import { apiRequest } from "../services/apiClient";
import { EmptyState, ErrorState, LoadingState } from "../Component/StateComponents";

const text = {
  en: {
    eyebrow: "Academic hub / Student workspace / My tasks", title: "My Tasks & Assignments",
    subtitle: "Submit required engineering deliverables and review mentor grading rollups.",
    filter: "Filter", submit: "Submit Task", total: "Total assigned", cohort: "Cohort & Engineering Syllabus",
    completed: "Completed", evaluated: "Tasks Evaluated", pending: "Pending submission", activeCap: "Active",
    dueSoon: "1 Due in 48 hours", average: "Average graded score", above: "above cohort mean",
    urgent: "URGENT", submitDeliverable: "Submit Deliverable", resubmit: "Re-submit", viewEval: "View Evaluation",
    assigned: "Assigned Deliverables", records: "records", search: "Search tasks, tags, rubrics...",
    taskTitle: "Task title & specification", dueDate: "Due date", weight: "Weight", status: "Status", grade: "Grade / score", action: "Action",
    showing: "Showing 1 to 5 of 8 assigned deliverables",
    modalEyebrow: "Academic milestone submission", modalTitle: "Submit Task Deliverable",
    notes: "Submission Notes & Architectural Summary", notesPlaceholder: "Describe your technical implementation, architecture decisions, and any known limitations...",
    notesHelp: "Include deployment commands, Helm parameter overrides, or test namespaces used.",
    url: "Repository / Webhook URL", urlHelp: "Must be accessible by assigned workplace mentors and academic evaluators.",
    artifacts: "Deliverable Artifacts & Verification Evidence", drop: "Upload archive or documentation (ZIP, PDF, max 25MB)",
    dropHelp: "Drag and drop files here, or browse local workspace", certify: "I certify that this submission represents my original engineering work under the institutional honour code and company internship guidelines.",
    cancel: "Cancel", confirmSubmit: "Confirm & Submit Deliverable",
  },
  ar: {
    eyebrow: "المركز الأكاديمي / مساحة الطالب / مهامي", title: "مهامي وتكليفاتي",
    subtitle: "قدّم التسليمات الهندسية المطلوبة وراجع درجات المشرف.",
    filter: "تصفية", submit: "تقديم مهمة", total: "إجمالي المهمات", cohort: "دفعة ومنهج هندسي",
    completed: "مكتملة", evaluated: "مهمة تم تقييمها", pending: "بانتظار التسليم", activeCap: "نشطة",
    dueSoon: "واحدة مستحقة خلال 48 ساعة", average: "متوسط الدرجات", above: "أعلى من متوسط الدفعة",
    urgent: "عاجل", submitDeliverable: "تسليم", resubmit: "إعادة تسليم", viewEval: "عرض التقييم",
    assigned: "التسليمات المسندة", records: "سجل", search: "ابحث في المهام والوسوم والمعايير...",
    taskTitle: "عنوان المهمة والمواصفات", dueDate: "تاريخ الاستحقاق", weight: "الوزن", status: "الحالة", grade: "الدرجة", action: "الإجراء",
    showing: "عرض 1 إلى 5 من أصل 8 تسليمات",
    modalEyebrow: "تسليم مرحلة أكاديمية", modalTitle: "تسليم مهمة",
    notes: "ملاحظات التسليم والملخص المعماري", notesPlaceholder: "اشرح التنفيذ التقني والقرارات المعمارية وأي قيود معروفة...",
    notesHelp: "أدرج أوامر النشر أو معاملات Helm أو مساحات الاختبار المستخدمة.",
    url: "رابط المستودع / الويب هوك", urlHelp: "يجب أن يكون متاحًا لمشرفي العمل والمقيّمين الأكاديميين.",
    artifacts: "المرفقات وأدلة التحقق", drop: "ارفع أرشيفًا أو مستندًا (ZIP، PDF، بحد أقصى 25 ميجابايت)",
    dropHelp: "اسحب الملفات هنا أو تصفح مساحة العمل", certify: "أقر بأن هذا التسليم يمثل عملي الهندسي الأصلي وفق ميثاق الشرف الجامعي وإرشادات تدريب الشركة.",
    cancel: "إلغاء", confirmSubmit: "تأكيد وتسليم",
  },
};

// Backend task (GET /api/placements/:id/tasks) -> the shape this page renders.
function mapTask(task) {
  const sub = task.submission || null;
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    due_at: task.dueDate,
    weight: task.weight,
    submission_id: sub?.id || null,
    submission_status: sub?.status || "Pending",
    submission_notes: sub?.kind === "text" ? sub.content : "",
    submission_url: sub?.kind === "link" ? sub.content : "",
    grade: sub?.score ?? null,
  };
}

// Tasks belong to a placement, so load the student's active placements first.
async function fetchStudentTasks() {
  const placements = await apiRequest("/api/placements?status=Active");
  const groups = await Promise.all(
    (placements.data || []).map((placement) =>
      apiRequest(`/api/placements/${placement.id}/tasks`).then((response) => response.data || []),
    ),
  );
  return groups.flat().map(mapTask);
}

function StatusBadge({ status }) {
  const map = { Pending: "bg-rose-50 text-rose-700", Submitted: "bg-blue-50 text-blue-700", Graded: "bg-teal-50 text-teal-700" };
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold ${map[status] || map.Pending}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{status}</span>;
}

export default function MyTasks() {
  const { language } = useI18n();
  const t = text[language === "ar" ? "ar" : "en"];
  const [openTask, setOpenTask] = useState(null);
  const [notes, setNotes] = useState("");
  const [url, setUrl] = useState("");
  const [certified, setCertified] = useState(false);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [toast, setToast] = useState("");
  function notify(message) { setToast(message); window.setTimeout(() => setToast(""), 3200); }

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setTasks(await fetchStudentTasks());
    } catch (requestError) {
      setError(requestError.message || "Unable to load assigned tasks.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchStudentTasks()
      .then((list) => {
        if (active) setTasks(list);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || "Unable to load assigned tasks.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const rows = tasks
    .map((task) => ({
      ...task,
      desc: task.description || "",
      due: task.due_at ? new Date(task.due_at).toLocaleDateString(language === "ar" ? "ar" : "en") : "—",
      dueNote: task.due_at || "",
      weight: task.weight !== null && task.weight !== undefined ? `${task.weight}%` : "—",
      status: task.submission_status === "Graded" ? "Graded" : task.submission_status === "Submitted" ? "Submitted" : "Pending",
      submission: task.submission_id ? task : null,
    }))
    .filter((task) => {
      const matchesQuery = !query || `${task.title} ${task.desc}`.toLowerCase().includes(query.toLowerCase());
      const matchesStatus = statusFilter === "All" || task.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  const urgent = rows[0];
  const submittedCount = tasks.filter((task) => task.submission_id).length;
  const gradedTasks = tasks.filter((task) => task.grade !== null && task.grade !== undefined);
  const averageGrade = gradedTasks.length
    ? (gradedTasks.reduce((sum, task) => sum + Number(task.grade), 0) / gradedTasks.length).toFixed(1)
    : "—";

  function openSubmit(task) {
    if (!task) return;
    setOpenTask(task);
    setNotes(task.submission?.submission_notes || "");
    setUrl(task.submission?.submission_url || "");
    setCertified(false);
  }

  async function confirmSubmit() {
    if (!certified || saving || !openTask) return;
    const link = url.trim();
    const body = link
      ? { kind: "link", value: link }
      : { kind: "text", value: notes.trim() };
    if (!body.value) {
      setError(language === "ar" ? "أدخل رابط التسليم أو ملاحظات." : "Enter a deliverable link or notes.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const response = await apiRequest(`/api/tasks/${openTask.id}/submissions`, {
        method: "POST",
        body: JSON.stringify(body),
      });
      const submission = response.data;
      setTasks((current) => current.map((task) => task.id === openTask.id ? {
        ...task,
        submission_id: submission.id,
        submission_notes: body.kind === "text" ? body.value : "",
        submission_url: body.kind === "link" ? body.value : "",
        grade: null,
        submission_status: "Submitted",
      } : task));
      setOpenTask(null);
      notify(language === "ar" ? "تم حفظ التسليم في النظام" : "Submission saved to the system");
    } catch (requestError) {
      setError(requestError.message || "Unable to submit this task.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-7xl space-y-4 sm:space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wide text-blue-700">{t.eyebrow}</p>
          <h1 className="mt-1 text-xl font-semibold text-slate-900 sm:text-2xl">{t.title}</h1>
          <p className="mt-2 text-sm text-slate-500">{t.subtitle}</p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex"><button type="button" onClick={() => setFilterOpen(!filterOpen)} className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Filter size={14} />{t.filter}</button><button type="button" onClick={() => openSubmit(urgent)} className="flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800"><Upload size={14} />{t.submit}</button></div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex justify-between"><p className="text-[10px] font-semibold text-slate-500">{t.total}</p><ClipboardList size={14} className="text-blue-700" /></div><p className="mt-2 text-2xl font-bold text-slate-900">{tasks.length}</p><p className="mt-1 text-[10px] text-slate-500">{t.cohort}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex justify-between"><p className="text-[10px] font-semibold text-slate-500">{t.completed}</p><CheckCircle2 size={14} className="text-teal-600" /></div><p className="mt-2 text-2xl font-bold text-slate-900">{gradedTasks.length}</p><div className="mt-2 h-1.5 rounded-full bg-slate-100"><div className="h-full rounded-full bg-teal-600" style={{ width: tasks.length ? `${(gradedTasks.length / tasks.length) * 100}%` : "0%" }} /></div><p className="mt-1 text-[10px] text-slate-500">{t.evaluated}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex justify-between"><p className="text-[10px] font-semibold text-slate-500">{t.pending}</p><Clock3 size={14} className="text-rose-600" /></div><p className="mt-2 text-2xl font-bold text-slate-900">{tasks.length - submittedCount}</p><p className="mt-1 text-[10px] text-slate-600">{t.activeCap}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex justify-between"><p className="text-[10px] font-semibold text-slate-500">{t.average}</p><Star size={14} className="text-blue-700" /></div><p className="mt-2 text-2xl font-bold text-blue-700">{averageGrade} <span className="text-xs text-slate-500">/ 100</span></p><p className="mt-1 text-[10px] text-slate-500">{gradedTasks.length ? t.evaluated : "—"}</p></div>
      </div>

      {urgent && <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:gap-4 sm:p-5">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><ClipboardList size={22} /></span>
        <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="text-[10px] text-slate-500">{t.assigned}</span></div><h2 className="mt-1 text-sm font-bold text-slate-900">{urgent.title}</h2><p className="mt-1 text-[11px] leading-5 text-slate-500">{urgent.desc}</p></div>
        <div className="sm:text-end"><p className="text-[10px] font-bold uppercase text-slate-500">{t.dueDate}</p><p className="mt-1 text-xs font-bold text-slate-900">{urgent.due}</p></div>
        <button type="button" onClick={() => openSubmit(urgent)} className="w-full rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 sm:w-auto">{urgent.status === "Graded" ? t.viewEval : t.submitDeliverable}</button>
      </div>}

      {filterOpen && <div className="flex flex-wrap items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-[10px]"><span className="font-semibold text-blue-800">{t.filter}:</span>{["All", "Pending", "Submitted", "Graded"].map((status) => <button key={status} type="button" onClick={() => setStatusFilter(status)} aria-pressed={statusFilter === status} className={`rounded-full px-3 py-1.5 font-semibold ${statusFilter === status ? "bg-blue-700 text-white" : "bg-white text-blue-700 hover:bg-blue-100"}`}>{status}</button>)}</div>}

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4"><h2 className="text-sm font-bold text-slate-900">{t.assigned} <span className="ms-1 text-[11px] font-normal text-slate-500">{rows.length} {t.records}</span></h2><label className="flex w-full items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-slate-400 sm:w-auto"><Search size={14} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.search} className="w-full bg-transparent sm:w-56 text-xs text-slate-700 outline-none" /></label></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-start text-xs">
            <thead className="bg-slate-50 text-slate-500"><tr>{[t.taskTitle, t.dueDate, t.weight, t.status, t.grade, t.action].map((head) => <th key={head} className="px-4 py-3 text-start font-medium">{head}</th>)}</tr></thead>
            <tbody>
              {rows.map((task) => (
                  <tr key={task.id} className="border-t border-slate-100">
                    <td className="px-4 py-4"><p className="font-semibold text-slate-900">{task.title}</p><p className="mt-1 text-[11px] text-slate-500">{task.desc}</p></td>
                    <td className="px-4 py-4"><span className="block font-semibold text-slate-800">{task.due}</span></td>
                    <td className="px-4 py-4"><span className="rounded bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-700">{task.weight}</span></td>
                    <td className="px-4 py-4"><StatusBadge status={task.status} /></td>
                    <td className="px-4 py-4">{task.grade ? <span className="font-bold text-slate-900">{task.grade}<span className="text-[10px] text-slate-400">/100</span></span> : <span className="text-slate-400 italic">— / 100</span>}</td>
                    <td className="px-4 py-4"><button type="button" onClick={() => openSubmit(task)} className={`rounded-lg px-3 py-1.5 text-[10px] font-semibold ${task.status === "Graded" ? "bg-blue-50 text-blue-700" : "bg-blue-700 text-white"}`}>{task.status === "Graded" ? t.viewEval : task.status === "Submitted" ? t.resubmit : t.submitDeliverable}</button></td>
                  </tr>
              ))}
              {!loading && !error && !rows.length && <tr><td colSpan={6} className="px-4 py-10"><EmptyState title={language === "ar" ? "لا توجد مهام مطابقة" : "No matching tasks"} /></td></tr>}
            </tbody>
          </table>
        </div>
        {loading && <LoadingState label={language === "ar" ? "جارٍ تحميل المهام..." : "Loading tasks..."} />}
        {error && <ErrorState message={error} onRetry={loadTasks} retryLabel={language === "ar" ? "إعادة المحاولة" : "Retry"} />}
        <div className="border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500">{rows.length} {t.records}</div>
      </div>

      {openTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true">
          <div className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div><p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-blue-700"><ClipboardList size={12} />{t.modalEyebrow}</p><h2 className="mt-1 text-sm font-bold text-slate-900">{t.modalTitle} — {openTask.title}</h2></div>
              <button type="button" onClick={() => setOpenTask(null)} className="text-slate-400 hover:text-slate-700"><X size={18} /></button>
            </div>
            <div className="mt-3 flex flex-wrap gap-3 rounded-lg bg-slate-50 px-3 py-2 text-[10px] text-slate-600"><span>📅 {t.dueDate}: {openTask.due}</span><span>★ Max Score: 100 Pts</span><span>⚖ {t.weight}: {openTask.weight}</span></div>
            <label className="mt-4 block text-xs font-semibold text-slate-800">{t.notes}<textarea rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder={t.notesPlaceholder} className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-normal outline-none focus:border-blue-500" /></label>
            <p className="mt-1 text-[10px] text-slate-500">{t.notesHelp}</p>
            <label className="mt-4 block text-xs font-semibold text-slate-800">{t.url}<input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://gitlab. apexcloud.sa/cohort-8/kareem-task05" className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-normal outline-none focus:border-blue-500" /></label>
            <p className="mt-1 text-[10px] text-slate-500">{t.urlHelp}</p>
            <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[10px] leading-5 text-amber-800">{language === "ar" ? "رفع الملفات المباشر غير متاح حاليًا؛ أرفق رابط مستودع أو مستند يمكن للمشرف الوصول إليه." : "Direct file uploads are not available yet. Provide a repository or document URL accessible to your mentor."}</p>
            <label className="mt-4 flex items-start gap-2 text-[11px] leading-5 text-slate-700"><input type="checkbox" checked={certified} onChange={(event) => setCertified(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-blue-700" />{t.certify}</label>
            {error && <ErrorState message={error} />}
            <div className="mt-5 flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end"><button type="button" onClick={() => setOpenTask(null)} className="rounded-lg border border-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50">{t.cancel}</button><button type="button" onClick={confirmSubmit} disabled={!certified || saving} className="flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50">➤ {saving ? (language === "ar" ? "جارٍ الإرسال..." : "Submitting...") : t.confirmSubmit}</button></div>
          </div>
        </div>
      )}
      {toast && <div role="status" className="fixed inset-x-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-50 rounded-lg bg-slate-900 px-5 py-3 text-center text-xs font-semibold text-white shadow-xl md:inset-x-auto md:bottom-5 md:end-5 md:text-start">{toast}</div>}
    </section>
  );
}
