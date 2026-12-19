import { useState } from "react";
import { CalendarDays, Plus, Video, X } from "lucide-react";
import { useI18n } from "../useI18n";
import { INTERVIEW_SLOTS, PENDING_INTERVIEWS } from "../data/companyData";

const text = {
  en: { eyebrow: "Enterprise admission pipeline / Academic cycle 2024-25", title: "Interview Scheduler", subtitle: "Coordinate technical synchs and candidate evaluations across internal mentors and engineering interview panels.", today: "Today", range: "Nov 17 – Nov 23, 2024", interviewer: "Interviewer: All Lead Mentors", schedule: "Schedule Interview", pending: "Pending Interviews", pendingSub: "Drag and drop candidate to calendar slot or click to schedule.", allTrack: "All Track", video: "Confirmed Video Sync", onsite: "On-Site Technical Panel", review: "Architecture Review", conflict: "Double-Booked Conflict", timezone: "Timezone: AST (UTC+3)", slots: "14 Slots Available", free: "Free Slot", integration: "Calendar Integration", integrationText: "Auto-synced with Outlook / Google Calendar for confirmed mentors.", dayView: "Day schedule", interviewsCount: "interviews", available: "Available", overlap: "Overlap Warning", modalTitle: "Schedule Technical Interview", modalSub: "Assign a panel, mode and verified slot for the shortlisted candidate.", candidate: "Candidate", date: "Date & Time", mode: "Mode", panel: "Interview Panel", notes: "Panel Notes", confirm: "Confirm Interview" },
  ar: { eyebrow: "مسار القبول المؤسسي / الدورة الأكاديمية 2024-25", title: "جدولة المقابلات", subtitle: "نسّق اللقاءات التقنية وتقييمات المتقدمين مع المشرفين الداخليين وألوحة المقابلات الهندسية.", today: "اليوم", range: "17 – 23 نوفمبر 2024", interviewer: "المشرف: كل المشرفين الرئيسيين", schedule: "جدولة مقابلة", pending: "مقابلات بانتظار الجدولة", pendingSub: "اسحب المتقدم إلى خانة في التقويم أو اضغط جدولة.", allTrack: "كل المسارات", video: "لقاء فيديو مؤكد", onsite: "لوحة تقنية في المقر", review: "مراجعة معمارية", conflict: "تعارض حجز مزدوج", timezone: "التوقيت: الرياض (UTC+3)", slots: "14 خانة متاحة", free: "خانة حرة", integration: "مزامنة التقويم", integrationText: "مزامنة تلقائية مع Outlook / Google للمشرفين المؤكدين.", dayView: "جدول اليوم", interviewsCount: "مقابلات", available: "متاحة", overlap: "تحذير تداخل", modalTitle: "جدولة مقابلة تقنية", modalSub: "أسند اللوحة والنمط والخانة الموثقة للمتقدم المؤهل.", candidate: "المتقدم", date: "التاريخ والوقت", mode: "النمط", panel: "لوحة المقابلة", notes: "ملاحظات اللوحة", confirm: "تأكيد المقابلة" },
};

const DAYS = [
  { en: "MON", ar: "اثنين", date: 18, full: { en: "Monday", ar: "الاثنين" } },
  { en: "TUE", ar: "ثلاثاء", date: 19, full: { en: "Tuesday", ar: "الثلاثاء" } },
  { en: "WED", ar: "أربعاء", date: 20, full: { en: "Wednesday", ar: "الأربعاء" } },
  { en: "THU", ar: "خميس", date: 21, full: { en: "Thursday", ar: "الخميس" } },
  { en: "FRI", ar: "جمعة", date: 22, full: { en: "Friday", ar: "الجمعة" } },
];
const HOURS = [9, 10, 11, 12, 13, 14, 15, 16];
const TODAY_INDEX = 2;

function hourLabel(hour, lang) {
  if (lang === "ar") return `${String(hour).padStart(2, "0")}:00`;
  return `${((hour + 11) % 12) + 1}:00 ${hour < 12 ? "AM" : "PM"}`;
}

// Phone-only replacement for the 5-column week grid: pick a day, read it as a timeline.
function DayTimeline({ t, lang, scheduled, dayIndex, onSelectDay, onSchedule }) {
  const slotsOfDay = scheduled.filter((slot) => slot.day === dayIndex);
  const kindStyle = (kind) => (kind === "conflict"
    ? "border-rose-500 bg-rose-50 text-rose-800"
    : kind === "onsite"
      ? "border-teal-900 bg-teal-700 text-white"
      : "border-blue-900 bg-blue-700 text-white");

  return (
    <div className="p-3 md:hidden">
      <div role="tablist" aria-label={t.dayView} className="grid grid-cols-5 gap-1.5">
        {DAYS.map((day, index) => {
          const selected = index === dayIndex;
          const busy = scheduled.some((slot) => slot.day === index);
          return (
            <button
              key={day.en}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => onSelectDay(index)}
              className={`flex flex-col items-center justify-center rounded-xl px-1 py-2 text-center transition-colors ${selected ? "bg-blue-700 text-white shadow-sm" : index === TODAY_INDEX ? "bg-blue-50 text-blue-700" : "bg-slate-50 text-slate-600"}`}
            >
              <span className="text-[0.7rem] font-semibold leading-none">{day[lang]}</span>
              <span className="mt-1.5 text-base font-bold leading-none">{day.date}</span>
              <span className={`mt-1.5 h-1.5 w-1.5 rounded-full ${busy ? (selected ? "bg-white" : "bg-blue-600") : "bg-transparent"}`} />
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 px-1">
        <h2 className="text-sm font-bold text-slate-900">{DAYS[dayIndex].full[lang]} {DAYS[dayIndex].date}</h2>
        <span className="flex items-center gap-2">
          {dayIndex === TODAY_INDEX && <span className="rounded-full bg-teal-100 px-2.5 py-1 text-[10px] font-bold text-teal-700">{t.today}</span>}
          <span className="text-[11px] font-semibold text-slate-500">{slotsOfDay.length} {t.interviewsCount}</span>
        </span>
      </div>

      <ul className="mt-3 space-y-2">
        {HOURS.map((hour) => {
          const slot = slotsOfDay.find((item) => item.hour === hour);
          const offer = !slot && hour === 15 && dayIndex === 2;
          return (
            <li key={hour} className="flex gap-3">
              <span className="w-[4.25rem] shrink-0 pt-3 text-end text-xs font-semibold text-slate-500">{hourLabel(hour, lang)}</span>
              {slot ? (
                <div className={`min-w-0 flex-1 rounded-xl border-s-4 p-3 ${kindStyle(slot.kind)}`}>
                  <p className="text-xs font-bold">{slot.kind === "conflict" ? t.conflict : `${hourLabel(hour, lang)} – ${hourLabel(hour, lang).replace(":00", ":45")}`}</p>
                  <p className="mt-1 text-sm font-semibold leading-snug">{slot.title}</p>
                  <p className="mt-0.5 text-xs opacity-80">{slot.mentor}</p>
                  {slot.kind === "conflict" && <span className="mt-2 inline-flex rounded bg-rose-700 px-2 py-1 text-[10px] font-semibold text-white">{t.overlap}</span>}
                </div>
              ) : offer ? (
                <button type="button" onClick={onSchedule} className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-xl border border-dashed border-teal-300 bg-teal-50 px-3 py-3 text-start text-teal-700">
                  <span><span className="block text-xs font-semibold">{t.free}</span><span className="block text-[11px]">{hourLabel(hour, lang)} {t.available}</span></span>
                  <span className="flex shrink-0 items-center gap-1 rounded-lg bg-white px-3 py-2 text-xs font-semibold"><Plus size={13} />{t.schedule}</span>
                </button>
              ) : (
                <div className="min-h-[2.75rem] flex-1 rounded-xl border border-dashed border-slate-200" aria-hidden="true" />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function CompanyInterviews() {
  const { language } = useI18n();
  const t = text[language === "ar" ? "ar" : "en"];
  const [modal, setModal] = useState(null);
  const [scheduled, setScheduled] = useState(INTERVIEW_SLOTS);
  const [view, setView] = useState("Weekly");
  const [dayIndex, setDayIndex] = useState(TODAY_INDEX);
  const lang = language === "ar" ? "ar" : "en";
  const [trackFilter, setTrackFilter] = useState(t.allTrack);
  const [form, setForm] = useState({ candidate: PENDING_INTERVIEWS[0].name, date: "2024-11-22T10:00", mode: "Video Sync", panel: "Eng. Tariq Al-Shammary", notes: "" });

  function confirm() {
    setScheduled([...scheduled, { day: 4, hour: 10, title: form.candidate, mentor: form.panel, kind: "video" }]);
    setModal(null);
  }

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase text-blue-700">{t.eyebrow}</p><h1 className="mt-1 text-2xl font-semibold text-slate-900">{t.title}</h1><p className="mt-2 max-w-xl text-sm text-slate-500">{t.subtitle}</p></div><button type="button" onClick={() => setModal(true)} className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white sm:w-auto"><Plus size={14} />{t.schedule}</button></div>
        <div className="mt-4 flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center md:gap-2"><div className="flex gap-1 rounded-xl bg-slate-100 p-1 md:contents"><button type="button" onClick={() => setView("Weekly")} className={`flex-1 rounded-lg px-3 py-2 text-center text-[10px] font-semibold md:flex-none ${view === "Weekly" ? "bg-blue-50 text-blue-700" : "text-slate-500"}`}>Weekly View</button><button type="button" onClick={() => setView("Monthly")} className={`flex-1 rounded-lg px-3 py-2 text-center md:flex-none text-[10px] font-semibold ${view === "Monthly" ? "bg-blue-50 text-blue-700" : "text-slate-500"}`}>Monthly</button><button type="button" onClick={() => setView("Daily")} className={`flex-1 rounded-lg px-3 py-2 text-center md:flex-none text-[10px] font-semibold ${view === "Daily" ? "bg-blue-50 text-blue-700" : "text-slate-500"}`}>Daily</button></div><span className="mx-2 hidden h-5 w-px bg-slate-200 md:block" /><div className="flex items-center gap-2 md:contents"><button type="button" onClick={() => { setView("Weekly"); setDayIndex(TODAY_INDEX); }} className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-600">{t.today}</button><span className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-center text-[10px] font-semibold text-slate-700 md:flex-none md:text-start">‹ <CalendarDays size={11} className="mx-1 inline" />{t.range} ›</span></div><select className="w-full rounded-lg border border-slate-200 px-3 py-2 text-[10px] text-slate-700 md:w-auto"><option>{t.interviewer}</option></select></div>
      </div>
      <div className="grid gap-4 lg:grid-cols-4">
        <div className="order-2 space-y-3 lg:order-none">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex justify-between"><h2 className="text-sm font-bold text-slate-900">{t.pending} <span className="ms-1 rounded-full bg-teal-100 px-2 py-0.5 text-[9px] text-teal-700">8</span></h2><span className="text-slate-400">≡</span></div><p className="mt-1 text-[9px] text-slate-500">{t.pendingSub}</p><div className="mt-3 flex gap-1"><button type="button" onClick={() => setTrackFilter(t.allTrack)} className={`rounded px-2 py-1 text-[9px] font-semibold ${trackFilter === t.allTrack ? "bg-blue-50 text-blue-700" : "text-slate-500"}`}>{t.allTrack}</button><button type="button" onClick={() => setTrackFilter("Full Stack")} className={`rounded px-2 py-1 text-[9px] font-semibold ${trackFilter === "Full Stack" ? "bg-blue-50 text-blue-700" : "text-slate-500"}`}>Full Stack</button><button type="button" onClick={() => setTrackFilter("Cloud/Data")} className={`rounded px-2 py-1 text-[9px] font-semibold ${trackFilter === "Cloud/Data" ? "bg-blue-50 text-blue-700" : "text-slate-500"}`}>Cloud/Data</button></div>
            <div className="mt-3 space-y-2">{PENDING_INTERVIEWS.filter((p) => trackFilter === t.allTrack || p.track.toLowerCase().includes(trackFilter.split("/")[0].toLowerCase())).map((p) => <div key={p.name} className="flex items-center gap-2 rounded-lg border border-slate-100 bg-slate-50/70 p-2"><span className="text-slate-400">≡</span><span className="min-w-0 flex-1"><span className="block text-[11px] font-semibold text-slate-800">{p.name}</span><span className="block text-[9px] text-slate-500">{p.track} • {p.id}</span><span className="mt-1 flex items-center gap-1 text-[9px] text-blue-700">☀ Preferred: {p.pref}</span></span><button type="button" onClick={() => { setModal(true); setForm({ ...form, candidate: p.name }); }} className="shrink-0 text-[9px] font-semibold text-blue-700 max-md:rounded-lg max-md:border max-md:border-blue-200 max-md:bg-blue-50 max-md:px-3 max-md:py-2">{t.schedule}</button></div>)}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 text-[9px] text-slate-600 shadow-sm"><p className="font-bold text-slate-800">▣ {t.integration}</p><p className="mt-1">{t.integrationText}</p></div>
        </div>
        <div className="order-1 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm lg:order-none lg:col-span-3">
          <div className="flex flex-wrap gap-3 border-b border-slate-100 px-4 py-3 text-[9px]"><span className="text-slate-500">● {t.video}</span><span className="text-teal-700">● {t.onsite}</span><span className="text-blue-700">● {t.review}</span><span className="text-rose-700">● {t.conflict}</span><span className="ms-auto text-slate-500">{t.timezone}</span><span className="font-semibold text-teal-700">{t.slots}</span></div>
          <DayTimeline t={t} lang={lang} scheduled={scheduled} dayIndex={dayIndex} onSelectDay={setDayIndex} onSchedule={() => setModal(true)} />
          <div className="hidden md:block">
          <div className="grid min-w-[600px] grid-cols-6 border-b border-slate-100 text-center text-[9px] font-semibold text-slate-500"><div className="py-2">TIME</div>{["MON 18", "TUE 19", "WED (TODAY) 20", "THU 21", "FRI 22"].map((d) => <div key={d} className={`py-2 ${d.includes("TODAY") ? "bg-blue-50 text-blue-700" : ""}`}>{d}</div>)}</div>
          {[9, 10, 11, 12, 13, 14, 15, 16].map((hour) => <div key={hour} className="grid min-w-[600px] grid-cols-6 border-b border-slate-100">
            <div className="py-6 text-[9px] text-slate-400">{String(hour).padStart(2, "0")}:00 {hour < 12 ? "AM" : "PM"}</div>
            {[0, 1, 2, 3, 4].map((day) => {
              const slot = scheduled.find((s) => s.day === day && s.hour === hour);
              return <div key={day} className="min-h-[62px] border-s border-slate-50 p-1">{slot ? <div className={`rounded p-1.5 text-[9px] leading-tight ${slot.kind === "conflict" ? "bg-rose-50 text-rose-700" : slot.kind === "onsite" ? "bg-teal-700 text-white" : "bg-blue-700 text-white"}`}><strong className="block">{slot.kind === "conflict" ? `09:30 AM ${t.conflict}` : `10:00 – 10:45 AM`}</strong><span className="block">{slot.title}</span><span className="block opacity-80">{slot.mentor}</span>{slot.kind === "conflict" && <span className="mt-1 block rounded bg-rose-700 px-1 py-0.5 text-center text-white">Overlap Warning</span>}</div> : hour === 15 && day === 2 ? <div className="flex h-full flex-col items-center justify-center text-[9px] text-teal-600">↻<span>{t.free}</span><span>3:00 PM Available</span></div> : null}</div>;
            })}
          </div>)}
          </div>
        </div>
      </div>

      {modal && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true"><div className="w-full max-w-lg rounded-xl bg-white p-5 shadow-2xl"><div className="flex items-start justify-between"><div><h2 className="text-sm font-bold text-slate-900">{t.modalTitle}</h2><p className="text-[10px] text-slate-500">{t.modalSub}</p></div><button type="button" onClick={() => setModal(null)} className="text-slate-400"><X size={18} /></button></div>
        <label className="mt-4 block text-[10px] font-semibold text-slate-700">{t.candidate}<select value={form.candidate} onChange={(e) => setForm({ ...form, candidate: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs">{PENDING_INTERVIEWS.map((p) => <option key={p.name}>{p.name}</option>)}</select></label>
        <div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="text-[10px] font-semibold text-slate-700">{t.date}<input type="datetime-local" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" /></label><label className="text-[10px] font-semibold text-slate-700">{t.mode}<select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"><option>Video Sync</option><option>On-Site Technical Panel</option><option>Architecture Review</option></select></label></div>
        <label className="mt-3 block text-[10px] font-semibold text-slate-700">{t.panel}<select value={form.panel} onChange={(e) => setForm({ ...form, panel: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"><option>Eng. Tariq Al-Shammary</option><option>Eng. Faisal Al-Harbi</option><option>Dr. Saud Al-Mutairi</option></select></label>
        <label className="mt-3 block text-[10px] font-semibold text-slate-700">{t.notes}<textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs" /></label>
        <div className="mt-4 flex gap-3 border-t border-slate-100 pt-4 sm:justify-end"><button type="button" onClick={() => setModal(null)} className="flex-1 rounded-lg border border-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-600 sm:flex-none">Cancel</button><button type="button" onClick={confirm} className="flex flex-1 items-center justify-center gap-2 rounded-lg sm:flex-none bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white"><Video size={14} />{t.confirm}</button></div>
      </div></div>}
    </section>
  );
}
