import { useState } from "react";
import { CalendarDays, Check, Clock3, MapPin, MessageSquare, QrCode, Video } from "lucide-react";
import { useI18n } from "../useI18n";
import { SCHEDULE } from "../data/trainingData";

const text = {
  en: {
    eyebrow: "Student workspace / Calendar & operations", title: "My Schedule & Training Calendar",
    subtitle: "Synchronized corporate training sessions, mentor 1-on-1s, and college review milestones.",
    sync: "Sync Google / Outlook", request: "Request Milestone 1-on-1", today: "Today",
    all: "All Sessions", workshops: "Workshops", reviews: "1-on-1 Reviews", exams: "Technical Exams",
    weekly: "Weekly View", monthly: "Monthly View", list: "List Agenda", week: "WEEK",
    attendance: "Attendance Credit", hours: "Corporate Hours", deadlines: "Upcoming Deadlines", live: "Live Today",
    cohort: "vs Cohort avg", completed: "Completed", break: "Institutional Break & Collaborative Workspace Available",
    end: "End of standard academic operating hours", protocol: "Attendance Protocol Active",
    geofence: "Smart Geofence & QR Check-in", geofenceSub: "Corporate headquarters presence verification is required within 150m of Riyadh Tech Hub / Innovation Pod.",
    inside: "Inside Perimeter (Accuracy 4.2m)", verified: "Verified", qr: "Generate Attendance QR Code",
    qrNote: "Complies with Saudi Higher Education Internship Audit Reg 2024-C",
    agenda: "Today's Agenda", scheduled: "2 Scheduled", room: "Join Room",
    supervisors: "Assigned Supervisors", legend: "Session type coding",
    types: ["Live Check-in", "Hands-on Exam", "Verified Lab", "Liaison Sync"],
  },
  ar: {
    eyebrow: "مساحة الطالب / التقويم والعمليات", title: "جدولي والتقويم التدريبي",
    subtitle: "جلسات التدريب المؤسسي ولقاءات المشرف الفردية ومراحل مراجعة الكلية.",
    sync: "مزامنة Google / Outlook", request: "طلب لقاء فردي", today: "اليوم",
    all: "كل الجلسات", workshops: "ورش العمل", reviews: "لقاءات فردية", exams: "الامتحانات التقنية",
    weekly: "عرض أسبوعي", monthly: "عرض شهري", list: "قائمة الأجندة", week: "الأسبوع",
    attendance: "رصيد الحضور", hours: "الساعات المؤسسية", deadlines: "المواعيد القادمة", live: "مباشر اليوم",
    cohort: "مقارنة بمتوسط الدفعة", completed: "مكتمل", break: "استراحة مؤسسية ومساحة عمل تشاركية متاحة",
    end: "نهاية ساعات العمل الأكاديمية المعتادة", protocol: "بروتوكول الحضور نشط",
    geofence: "التحقق الذكي بالموقع ورمز QR", geofenceSub: "يتطلب التحقق من التواجد في المقر الرئيسي خلال 150 مترًا من مركز الرياض التقني / Innovation Pod.",
    inside: "داخل النطاق (دقة 4.2 م)", verified: "موثّق", qr: "إنشاء رمز حضور QR",
    qrNote: "متوافق مع لائحة تدريب التعليم العالي السعودي 2024-C",
    agenda: "أجندة اليوم", scheduled: "2 مجدولان", room: "انضم للغرفة",
    supervisors: "المشرفون المسندون", legend: "ترميز نوع الجلسة",
    types: ["تسجيل مباشر", "امتحان عملي", "معمل موثّق", "مزامنة مع العميد"],
  },
};

function Cell({ day, hour, t }) {
  const session = SCHEDULE.sessions.find((item) => item.day === day && item.start === hour);
  if (!session) return <div className="min-h-[52px] border-b border-slate-100" />;
  const live = session.status === "Live";
  return (
    <div className="min-h-[52px] border-b border-slate-100 p-1">
      <div className={`rounded-md px-2 py-1.5 text-[9px] leading-tight ${live ? "bg-blue-700 text-white" : "bg-blue-50 text-slate-700"}`}>
        {session.status && <span className={`mb-1 block w-fit rounded px-1.5 py-0.5 text-[8px] font-semibold ${live ? "bg-white/20" : "bg-teal-100 text-teal-700"}`}>{live ? "CHECK-IN • LIVE" : t.completed}</span>}
        <span className="font-semibold">{session.title}</span>
      </div>
    </div>
  );
}

export default function MySchedule() {
  const { language } = useI18n();
  const t = text[language === "ar" ? "ar" : "en"];
  const [filter, setFilter] = useState("all");
  const [view, setView] = useState("weekly");
  const [qr, setQr] = useState(false);
  const [weekOffset, setWeekOffset] = useState(0);
  const [toast, setToast] = useState("");
  function notify(message) { setToast(message); window.setTimeout(() => setToast(""), 3200); }

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wide text-blue-700">{t.eyebrow}</p>
          <h1 className="mt-1 text-2xl font-semibold text-slate-900">{t.title}</h1>
          <p className="mt-2 text-sm text-slate-500">{t.subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => notify(language === "ar" ? "تمت مزامنة Google / Outlook" : "Calendar synced with Google / Outlook")} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><CalendarDays size={14} />{t.sync}</button>
          <button type="button" onClick={() => notify(language === "ar" ? "تم إرسال طلب لقاء فردي" : "1-on-1 milestone request sent")} className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800"><MessageSquare size={14} />{t.request}</button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex items-center gap-1"><button type="button" onClick={() => setWeekOffset((w) => w - 1)} className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-500">‹</button><button type="button" onClick={() => setWeekOffset(0)} className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700">{t.today}</button><button type="button" onClick={() => setWeekOffset((w) => w + 1)} className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-500">›</button></div>
        <span className="rounded-lg bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800">{weekOffset === 0 ? SCHEDULE.range : `${language === "ar" ? "أسبوع" : "Week"} ${SCHEDULE.week + weekOffset}`}</span>
        <span className="rounded-lg bg-teal-100 px-2 py-2 text-[10px] font-bold text-teal-700">{t.week} {SCHEDULE.week}</span>
        <div className="ms-auto flex flex-wrap gap-1">
          {[[ "all", t.all, 7 ], ["workshops", t.workshops, 3], ["reviews", t.reviews, 2], ["exams", t.exams, 2]].map(([key, label, count]) => (
            <button key={key} type="button" onClick={() => setFilter(key)} className={`rounded-lg px-3 py-2 text-[10px] font-semibold ${filter === key ? "bg-blue-700 text-white" : "bg-slate-50 text-slate-600"}`}>{label} ({count})</button>
          ))}
        </div>
        <div className="flex gap-1">
          {[[ "weekly", t.weekly ], ["monthly", t.monthly], ["list", t.list]].map(([key, label]) => (
            <button key={key} type="button" onClick={() => setView(key)} className={`rounded-lg px-3 py-2 text-[10px] font-semibold ${view === key ? "bg-blue-50 text-blue-700" : "text-slate-500"}`}>{label}</button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><p className="text-[10px] font-semibold text-slate-500">{t.attendance}</p><Check size={14} className="text-teal-600" /></div><p className="mt-2 text-2xl font-bold text-slate-900">{SCHEDULE.attendance}%</p><p className="mt-1 text-[10px] text-teal-700">↑ 1.8% {t.cohort}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><p className="text-[10px] font-semibold text-slate-500">{t.hours}</p><Clock3 size={14} className="text-blue-700" /></div><p className="mt-2 text-2xl font-bold text-slate-900">{SCHEDULE.hours} <span className="text-xs text-slate-500">/ {SCHEDULE.hoursMax}h</span></p><div className="mt-2 h-1.5 rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-700" style={{ width: `${(SCHEDULE.hours / SCHEDULE.hoursMax) * 100}%` }} /></div></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><p className="text-[10px] font-semibold text-slate-500">{t.deadlines}</p><CalendarDays size={14} className="text-blue-700" /></div><p className="mt-2 text-2xl font-bold text-slate-900">0{SCHEDULE.deadlines}</p><p className="mt-1 text-[10px] text-slate-600">{SCHEDULE.deadlineTitle}</p></div>
        <div className="rounded-xl bg-blue-700 p-4 text-white shadow-sm"><p className="text-[10px] font-semibold uppercase opacity-80">● {t.live}</p><p className="mt-2 text-lg font-bold">Sprint Check-in</p><p className="mt-1 text-[11px] opacity-90">11:00 AM • Innovation Pod</p><span className="mt-3 inline-flex rounded-lg bg-white/15 p-1.5">➤</span></div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-3 shadow-sm lg:col-span-2">
          <div className="grid min-w-[620px] grid-cols-8 text-center text-[10px] font-semibold text-slate-500">
            <div className="py-2">UTC+3</div>
            {SCHEDULE.days.map((day, index) => <div key={day.label} className={`rounded py-2 ${index === 3 ? "bg-blue-700 text-white" : ""}`}>{day.label}<br />{day.date}</div>)}
          </div>
          {Array.from({ length: 10 }, (_, index) => index + 8).map((hour) => (
            <div key={hour} className="grid min-w-[620px] grid-cols-8 border-t border-slate-100">
              <div className="py-3 text-[9px] text-slate-400">{String(hour).padStart(2, "0")}:00 AM</div>
              {SCHEDULE.days.map((day, index) => <Cell key={`${hour}-${index}`} day={index} hour={hour} t={t} />)}
            </div>
          ))}
          <p className="mt-2 flex items-center gap-2 text-[10px] text-slate-500"><MessageSquare size={12} />{t.break}</p>
          <p className="mt-1 flex items-center gap-2 text-[10px] text-slate-400"><Clock3 size={12} />{t.end}</p>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl border border-teal-100 bg-white p-5 shadow-sm">
            <p className="flex items-center gap-2 text-[10px] font-bold text-teal-700"><span className="h-2 w-2 rounded-full bg-teal-600" />{t.protocol}</p>
            <h2 className="mt-2 flex items-center gap-2 text-sm font-bold text-slate-900"><MapPin size={15} className="text-blue-700" />{t.geofence}</h2>
            <p className="mt-2 text-[11px] leading-5 text-slate-500">{t.geofenceSub}</p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-teal-50 px-3 py-2 text-[10px]"><span className="text-slate-700">HQ Innovation Pod B2</span><span className="rounded bg-teal-100 px-2 py-1 font-semibold text-teal-700">{t.inside} • {t.verified}</span></div>
            <button type="button" onClick={() => setQr(!qr)} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800"><QrCode size={14} />{t.qr}</button>
            {qr && <div className="mx-auto mt-3 grid h-24 w-24 grid-cols-4 gap-0.5 rounded-lg bg-white p-2 ring-1 ring-slate-200">{Array.from({ length: 16 }, (_, i) => <span key={i} className={(i * 7) % 3 === 0 ? "bg-slate-900" : "bg-white"} />)}</div>}
            <p className="mt-2 text-center text-[9px] text-slate-400">{t.qrNote}</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between"><h2 className="text-sm font-bold text-slate-900">{t.agenda}</h2><span className="rounded-full bg-blue-50 px-3 py-1 text-[10px] font-semibold text-blue-700">{t.scheduled}</span></div>
            <p className="mt-1 text-[10px] text-slate-500">Wednesday, Nov 20, 2024</p>
            <div className="mt-3 space-y-3">
              {SCHEDULE.agenda.map((item) => (
                <div key={item.title} className="rounded-lg bg-slate-50 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2"><span className="rounded bg-blue-700 px-2 py-0.5 text-[9px] font-semibold text-white">{item.when}</span><span className="text-[10px] font-semibold text-slate-700">{item.time}</span></div>
                  <p className="mt-2 text-xs font-bold text-slate-900">{item.title}</p>
                  {item.place && <p className="mt-1 flex items-center gap-1 text-[10px] text-slate-500"><MapPin size={11} />{item.place}</p>}
                  {item.mentor && <p className="mt-1 text-[10px] text-slate-500">{item.mentor}</p>}
                  <div className="mt-2 flex flex-wrap items-center gap-2"><span className="rounded bg-teal-100 px-2 py-1 text-[9px] font-semibold text-teal-700">{item.tag}</span>{item.mentor && <button type="button" onClick={() => notify(language === "ar" ? "تم فتح غرفة الاجتماع" : "Meeting room opened")} className="flex items-center gap-1 rounded-lg bg-blue-700 px-3 py-1 text-[10px] font-semibold text-white hover:bg-blue-800"><Video size={11} />{t.room}</button>}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900">{t.supervisors}</h2>
            <div className="mt-3 space-y-2">{SCHEDULE.supervisors.map((person) => (
              <div key={person.name} className="flex items-center gap-3 rounded-lg border border-slate-100 p-2"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-[10px] font-bold text-blue-700">{person.initials}</span><span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-slate-800">{person.name}</span><span className="block text-[10px] text-slate-500">{person.role}</span></span><MessageSquare size={13} className="text-blue-700" /></div>
            ))}</div>
            <p className="mt-3 text-[10px] font-semibold text-slate-600">{t.legend}</p>
            <div className="mt-1 flex flex-wrap gap-3">{t.types.map((type, i) => <span key={type} className="flex items-center gap-1 text-[10px] text-slate-500"><span className="h-2 w-2 rounded-full" style={{ background: ["#1d4ed8", "#93c5fd", "#0f8b83", "#cbd5e1"][i] }} />{type}</span>)}</div>
          </div>
        </div>
      </div>
      {toast && <div role="status" className="fixed bottom-5 end-5 z-50 rounded-lg bg-slate-900 px-5 py-3 text-xs font-semibold text-white shadow-xl">{toast}</div>}
    </section>
  );
}
