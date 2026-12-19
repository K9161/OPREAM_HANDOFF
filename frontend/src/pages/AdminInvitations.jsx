import { useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../services/apiClient";
import { useI18n } from "../useI18n";

export default function AdminInvitations() {
  const { language } = useI18n();
  const isArabic = language === "ar";
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setSent(false);
    try {
      await apiRequest("/api/auth/admin-invitations", {
        method: "POST",
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      setSent(true);
      setEmail("");
    } catch (requestError) {
      setError(requestError.message || (isArabic ? "تعذر إرسال الدعوة." : "Could not send invitation."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main dir={isArabic ? "rtl" : "ltr"} className="mx-auto max-w-2xl space-y-5 p-5">
      <Link to="/college-admin" className="text-sm font-semibold text-blue-700 underline">{isArabic ? "العودة للوحة الكلية" : "Back to college dashboard"}</Link>
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">{isArabic ? "دعوة مسؤول كلية" : "Invite a college administrator"}</h1>
        <p className="mt-2 text-sm text-slate-600">{isArabic ? "تُرسل دعوة لمرة واحدة إلى البريد، وتنتهي صلاحيتها بعد 48 ساعة. يتطلب الإرسال صلاحية إدارة الأدوار." : "A single-use invitation is emailed and expires after 48 hours. Role-management permission is required."}</p>
        <form onSubmit={submit} className="mt-5 space-y-4">
          <label htmlFor="admin-invite-email" className="block text-sm font-semibold text-slate-700">{isArabic ? "البريد الإلكتروني للمدعو" : "Invitee email"}</label>
          <input id="admin-invite-email" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100" />
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {sent && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{isArabic ? "تم إرسال دعوة المسؤول عبر البريد." : "Administrator invitation sent by email."}</p>}
          <button type="submit" disabled={busy} className="rounded-xl bg-blue-700 px-5 py-3 font-semibold text-white disabled:opacity-50">{busy ? (isArabic ? "جارٍ الإرسال..." : "Sending...") : (isArabic ? "إرسال الدعوة" : "Send invitation")}</button>
        </form>
      </section>
    </main>
  );
}
