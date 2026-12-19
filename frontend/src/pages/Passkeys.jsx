import { useCallback, useEffect, useState } from "react";
import { startRegistration } from "@simplewebauthn/browser";
import { apiRequest } from "../services/apiClient";
import { useI18n } from "../useI18n";

export default function Passkeys() {
  const { language } = useI18n();
  const isArabic = language === "ar";
  const [passkeys, setPasskeys] = useState([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadPasskeys = useCallback(async () => {
    const response = await apiRequest("/api/auth/passkeys");
    setPasskeys(response.data || []);
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest("/api/auth/passkeys")
      .then((response) => {
        if (active) setPasskeys(response.data || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      });
    return () => { active = false; };
  }, []);

  async function addPasskey() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const options = await apiRequest("/api/auth/passkeys/register/options", { method: "POST", body: JSON.stringify({}) });
      const credential = await startRegistration({ optionsJSON: options.data });
      await apiRequest("/api/auth/passkeys/register/verify", {
        method: "POST",
        body: JSON.stringify({ response: credential }),
      });
      await loadPasskeys();
      setMessage(isArabic ? "تمت إضافة مفتاح المرور بنجاح." : "Passkey added successfully.");
    } catch (requestError) {
      setError(requestError.message || (isArabic ? "تعذر تسجيل مفتاح المرور." : "Could not register the passkey."));
    } finally {
      setBusy(false);
    }
  }

  async function removePasskey(credentialId) {
    setBusy(true);
    setError("");
    try {
      await apiRequest(`/api/auth/passkeys/${encodeURIComponent(credentialId)}`, { method: "DELETE" });
      await loadPasskeys();
      setMessage(isArabic ? "تم حذف مفتاح المرور." : "Passkey deleted.");
    } catch (requestError) {
      setError(requestError.message || (isArabic ? "تعذر حذف مفتاح المرور." : "Could not delete the passkey."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main dir={isArabic ? "rtl" : "ltr"} className="mx-auto max-w-3xl space-y-5 p-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">{isArabic ? "مفاتيح المرور" : "Passkeys"}</h1>
        <p className="mt-2 text-sm text-slate-600">{isArabic ? "أضف مفتاح مرور لتسجيل الدخول باستخدام جهازك أو مدير كلمات المرور. يتطلب ذلك HTTPS في النشر العام." : "Add a passkey to sign in with your device or password manager. HTTPS is required in public deployments."}</p>
        <button type="button" onClick={addPasskey} disabled={busy} className="mt-5 rounded-xl bg-blue-700 px-5 py-3 font-semibold text-white disabled:opacity-50">
          {busy ? (isArabic ? "جارٍ التنفيذ..." : "Working...") : (isArabic ? "إضافة مفتاح مرور" : "Add passkey")}
        </button>
        {message && <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-emerald-800">{message}</p>}
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
      </section>
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-bold text-slate-900">{isArabic ? "المفاتيح المسجلة" : "Registered passkeys"}</h2>
        {passkeys.length === 0 ? <p className="mt-3 text-sm text-slate-500">{isArabic ? "لا توجد مفاتيح مرور مسجلة لهذا الحساب." : "No passkeys are registered for this account."}</p> : (
          <ul className="mt-3 divide-y divide-slate-100">
            {passkeys.map((passkey) => (
              <li key={passkey.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span className="text-sm text-slate-700">{passkey.deviceType || "Passkey"}{passkey.backedUp ? (isArabic ? " · نسخة احتياطية" : " · Backed up") : ""}</span>
                <button type="button" disabled={busy} onClick={() => removePasskey(passkey.id)} className="text-sm font-semibold text-red-700 underline disabled:opacity-50">{isArabic ? "حذف" : "Remove"}</button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
