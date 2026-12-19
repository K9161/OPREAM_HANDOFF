import { useState } from "react";
import { AlertTriangle, CalendarDays, Check, Download, QrCode } from "lucide-react";
import { useI18n } from "../useI18n";
import { MENTOR_SESSIONS, ATTENDANCE, AT_RISK } from "../data/companyData";
import { downloadText } from "../data/validation";
import DetailModal from "../Component/DetailModal";

const text = {
  en: { eyebrow: "Enterprise cohort oversight / Live operational stream", title: "Mentor Operations & Intern Supervision", date: "Wednesday, Nov 20, 2024", place: "Riyadh Tech Campus • Floor 4 Innovation Pod", export: "Export Ledger", qr: "Generate Dynamic QR", sessions: "Today's Sessions", modules: "3 Modules Scheduled", reports: "Pending Reports", submissions: "5 Submissions", dueToday: "3 Due Today", atRisk: "At-Risk Students", actionReq: "Action Required", completed: "2 Completed • 1 Next in 45m • On Track", schedule: "Today's Schedule & Training Sessions", scheduleSub: "Synchronized live syllabus milestones for Cohort Lambda-24", viewLog: "View Log", take: "Take Attendance", prep: "View Prep Notes", ledger: "Intern Attendance Ledger", ledgerSub: "Continuous biometric and geofenced timestamp verification", student: "Student name & ID", track: "Track", checkIn: "Check-In", checkOut: "Check-Out", status: "Status", geofence: "Daily Geofence", showing: "Showing 4 of 14 Enrolled Cohort Members", watchlist: "At-Risk Watchlist", priority: "Action Priority", threshold: "Institutional Accreditation Threshold", thresholdText: "Minimum 75% verified attendance and 60% cumulative task grade required for university credit endorsement.", schedule1: "Schedule 1-on-1", notify: "Notify Liaison", remedial: "Send Remedial Notice", campus: "Campus Geofence Status", broadcasting: "Broadcasting Active", map: "Riyadh HQ • Olaya Tech Park", beacons: "High-Precision Beacons Online (4/4)", recalibrate: "Re-calibrate" },
  ar: { eyebrow: "الإشراف على دفعات المؤسسة / التدفق التشغيلي المباشر", title: "عمليات المشرف وإشراف المتدربين", date: "الأربعاء، 20 نوفمبر 2024", place: "حرم الرياض التقني • الطابق 4 وحدة الابتكار", export: "تصدير السجل", qr: "إنشاء رمز QR ديناميكي", sessions: "جلسات اليوم", modules: "3 وحدات مجدولة", reports: "تقارير بانتظار المراجعة", submissions: "5 تسليمات", dueToday: "3 مستحقة اليوم", atRisk: "طلاب عرضة للخطر", actionReq: "إجراء مطلوب", completed: "2 مكتملة • التالية بعد 45 دقيقة • في المسار", schedule: "جدول اليوم وجلسات التدريب", scheduleSub: "مراحل المنهج المباشرة المتزامنة لدفعة Lambda-24", viewLog: "عرض السجل", take: "تسجيل الحضور", prep: "عرض ملاحظات التحضير", ledger: "سجل حضور المتدربين", ledgerSub: "تحقق مستمر بالبصمة والموقع الجغرافي", student: "اسم الطالب والرقم", track: "المسار", checkIn: "الدخول", checkOut: "الخروج", status: "الحالة", geofence: "النطاق اليومي", showing: "عرض 4 من 14 متدربًا مسجلًا", watchlist: "قائمة المراقبة", priority: "أولوية الإجراء", threshold: "حد الاعتماد المؤسسي", thresholdText: "يُطلب حد أدنى 75% حضور موثّق و60% درجة مهام تراكمية لاعتماد الرصيد الجامعي.", schedule1: "جدولة لقاء فردي", notify: "إشعار مسؤول الكلية", remedial: "إرسال إشعار علاجي", campus: "حالة النطاق الجغرافي", broadcasting: "بث نشط", map: "الرياض HQ • Olaya Tech Park", beacons: "منارات دقيقة متصلة (4/4)", recalibrate: "إعادة المعايرة" },
};

export default function MentorDashboard() {
  const { language } = useI18n();
  const t = text[language === "ar" ? "ar" : "en"];
  const [qr, setQr] = useState(false);
  const [detail, setDetail] = useState(null);
  const [toast, setToast] = useState("");
  const [calibrated, setCalibrated] = useState(false);

  function notify(message) {
    setToast(message);
    window.setTimeout(() => setToast(""), 3200);
  }

  function exportLedger() {
    const header = ["Student", "ID", "Track", "Check-In", "Check-Out", "Status", "Geofence"];
    const lines = ATTENDANCE.map((row) => [row.name, row.id, row.track, row.checkIn, row.checkOut, row.status, row.geofence].join(","));
    downloadText("mentor-attendance-ledger.csv", [header.join(","), ...lines].join("\n"));
    notify(language === "ar" ? "تم تصدير سجل الحضور" : "Attendance ledger exported");
  }

  function openSession(session) {
    setDetail({
      title: session.title,
      lines: [session.detail, `${language === "ar" ? "الحالة" : "Status"}: ${session.status}`],
      action: session.status === "In Progress" ? (language === "ar" ? "تسجيل الحضور" : "Take Attendance") : null,
    });
  }

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase text-blue-700">{t.eyebrow}</p><h1 className="mt-1 text-2xl font-semibold text-slate-900">{t.title}</h1><p className="mt-1 text-xs text-slate-500">📅 {t.date} • 📍 {t.place}</p></div><div className="flex gap-2"><button type="button" onClick={exportLedger} className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Download size={14} />{t.export}</button><button type="button" onClick={() => setQr(!qr)} className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white"><QrCode size={14} />{t.qr}</button></div></div>
        {qr && <div className="mx-auto mt-3 grid h-24 w-24 grid-cols-4 gap-0.5 rounded-lg bg-white p-2 ring-1 ring-slate-200">{Array.from({ length: 16 }, (_, i) => <span key={i} className={(i * 3) % 2 === 0 ? "bg-slate-900" : "bg-white"} />)}</div>}
      </div>
      <div className="m-kpis grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex justify-between"><p className="text-[10px] font-semibold uppercase text-slate-500">{t.sessions}</p><CalendarDays size={14} className="text-blue-700" /></div><p className="mt-2 text-2xl font-bold text-slate-900">3 <span className="text-xs">Active</span></p><p className="mt-1 text-[10px] text-teal-700">{t.completed}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex justify-between"><p className="text-[10px] font-semibold uppercase text-slate-500">{t.reports}</p><span className="text-blue-700">▤</span></div><p className="mt-2 text-2xl font-bold text-slate-900">5 <span className="text-xs">Submissions</span></p><p className="mt-1 text-[10px] text-rose-600">● {t.dueToday}</p></div>
        <div className="rounded-xl border border-rose-100 bg-rose-50/60 p-4"><div className="flex justify-between"><p className="text-[10px] font-semibold uppercase text-slate-500">{t.atRisk}</p><AlertTriangle size={14} className="text-rose-700" /></div><p className="mt-2 text-2xl font-bold text-rose-700">2 <span className="text-xs">Students</span></p><p className="mt-1 text-[10px] text-rose-600">{t.actionReq}</p></div>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex justify-between"><h2 className="text-sm font-bold text-slate-900">{t.schedule}</h2><span className="rounded bg-blue-50 px-2 py-1 text-[9px] font-semibold text-blue-700">{t.modules}</span></div><p className="mt-1 text-[10px] text-slate-500">{t.scheduleSub}</p>
            <div className="mt-3 space-y-2">{MENTOR_SESSIONS.map((s) => <div key={s.title} className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-100 bg-slate-50/60 p-3"><span className="w-16 text-xs font-bold text-slate-800">{s.time}</span><div className="min-w-[160px] flex-1"><p className="text-xs font-semibold text-slate-900">{s.title}</p><p className="mt-1 text-[9px] text-slate-500">🕐 {s.detail}</p></div><span className={`rounded-full px-2 py-1 text-[9px] font-semibold ${s.status === "Completed" ? "bg-teal-100 text-teal-700" : s.status === "In Progress" ? "bg-blue-700 text-white" : "bg-slate-200 text-slate-600"}`}>{s.status}</span><button type="button" onClick={() => openSession(s)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-[9px] font-semibold text-slate-600 hover:bg-blue-50 hover:text-blue-700">{s.right || s.action}</button></div>)}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex flex-wrap justify-between gap-2"><div><h2 className="text-sm font-bold text-slate-900">{t.ledger} <span className="ms-1 rounded bg-teal-100 px-2 py-0.5 text-[9px] text-teal-700">Live Sync</span></h2><p className="mt-1 text-[10px] text-slate-500">{t.ledgerSub}</p></div><button type="button" onClick={() => { setQr(true); notify(language === "ar" ? "تم توليد رمز الحضور" : "Attendance QR generated"); }} className="flex items-center gap-1 rounded-lg bg-blue-700 px-3 py-2 text-[9px] font-semibold text-white"><QrCode size={12} />{t.qr}</button></div>
            <table className="mt-3 w-full text-start text-[10px]"><thead className="bg-slate-50 text-slate-500"><tr>{[t.student, t.track, t.checkIn, t.checkOut, t.status, t.geofence].map((h) => <th key={h} className="px-2 py-2 text-start font-medium">{h}</th>)}</tr></thead><tbody>{ATTENDANCE.map((a) => <tr key={a.name} className="border-t border-slate-100"><td className="px-2 py-3"><div className="flex items-center gap-2"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-100 text-[9px] font-bold text-blue-700">{a.initials}</span><span><span className="block font-semibold text-slate-800">{a.name}</span><span className="text-[8px] text-slate-500">{a.id}</span></span></div></td><td className="px-2 py-3 text-slate-600">{a.track}</td><td className="px-2 py-3 font-semibold text-slate-800">{a.checkIn}</td><td className="px-2 py-3 text-slate-600">{a.checkOut}</td><td className="px-2 py-3"><span className={`rounded-full px-2 py-1 text-[9px] font-semibold ${a.status === "Present" ? "bg-teal-50 text-teal-700" : a.status === "Absent" ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700"}`}>● {a.status}</span></td><td className="px-2 py-3 text-teal-700">✓ {a.geofence}</td></tr>)}</tbody></table>
            <p className="mt-2 text-[9px] text-slate-500">{t.showing} • Previous Next</p>
          </div>
        </div>
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex justify-between"><h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">🔥 {t.watchlist}</h2><span className="rounded bg-rose-50 px-2 py-1 text-[9px] font-semibold text-rose-700">{t.priority}</span></div><div className="mt-3 rounded-lg bg-blue-50 p-3"><p className="text-[10px] font-bold text-blue-800">🛡 {t.threshold}</p><p className="mt-1 text-[9px] text-slate-600">{t.thresholdText}</p></div>
            {AT_RISK.map((s) => <div key={s.name} className="mt-3 rounded-lg border border-slate-100 p-3"><div className="flex items-center justify-between"><span className="flex items-center gap-2"><span className="flex h-7 w-7 items-center justify-center rounded bg-blue-100 text-[9px] font-bold text-blue-700">{s.initials}</span><span><span className="block text-xs font-bold text-slate-900">{s.name}</span><span className="text-[9px] text-slate-500">{s.id} • {s.track}</span></span></span><span className={`rounded px-2 py-0.5 text-[9px] font-semibold ${s.level === "Critical" ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-700"}`}>{s.level}</span></div><div className="mt-2 flex justify-between text-[9px]"><span className="text-rose-700">{s.attendance}</span><span className="text-slate-600">{s.status}</span></div><div className="mt-1 h-1.5 rounded-full bg-slate-100"><div className="h-full w-1/2 rounded-full bg-rose-600" /></div><p className="mt-1 text-[9px] text-rose-700">{s.deficit}</p><div className="mt-2 flex gap-2"><button type="button" onClick={() => notify(`${t.schedule1}: ${s.name}`)} className="rounded border border-slate-200 px-3 py-1.5 text-[9px] font-semibold text-slate-600 hover:bg-slate-50">{t.schedule1}</button><button type="button" onClick={() => notify(`${t.notify}: ${s.name}`)} className="rounded bg-blue-700 px-3 py-1.5 text-[9px] font-semibold text-white hover:bg-blue-800">{t.notify}</button></div></div>)}
            <button type="button" onClick={() => notify(`${t.remedial}: ${AT_RISK[0].name}`)} className="mt-3 w-full rounded-lg border border-slate-200 py-2 text-[9px] font-semibold text-slate-600 hover:bg-slate-50">{t.remedial}</button>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-sm font-bold text-slate-900">🗺 {t.campus} <span className="ms-1 text-[9px] font-semibold text-teal-700">● {t.broadcasting}</span></h2><div className="mt-3 flex h-32 items-center justify-center rounded-lg bg-[linear-gradient(135deg,#e8eef5,#f4f7fb)] text-[10px] text-slate-500">{t.map}<br />Radius: 500m geofence anchor • Lat 24.7136° / Long 46.6753°</div><p className="mt-2 flex items-center gap-1 text-[9px] text-teal-700"><Check size={11} />{t.beacons}</p><button type="button" onClick={() => { setCalibrated(true); notify(language === "ar" ? "تمت إعادة معايرة النطاق" : "Geofence recalibrated"); }} className="mt-1 text-[9px] font-semibold text-blue-700 hover:underline">{t.recalibrate}{calibrated ? " ✓" : ""}</button></div>
        </div>
      </div>

      {toast && <div role="status" className="fixed bottom-5 end-5 z-50 rounded-lg bg-slate-900 px-5 py-3 text-xs font-semibold text-white shadow-xl">{toast}</div>}

      <DetailModal
        open={Boolean(detail)}
        title={detail?.title || ""}
        onClose={() => setDetail(null)}
        footer={detail?.action ? (
          <button type="button" onClick={() => { notify(`${detail.action}: ${detail.title}`); setDetail(null); }} className="rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white">{detail.action}</button>
        ) : null}
      >
        <div className="space-y-2">{(detail?.lines || []).map((line) => <p key={line}>{line}</p>)}</div>
      </DetailModal>
    </section>
  );
}
