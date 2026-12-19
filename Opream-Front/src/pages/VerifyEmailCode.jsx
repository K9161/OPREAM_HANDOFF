import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { apiRequest } from "../services/apiClient";

export default function VerifyEmailCode() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token") || "";
  const [email, setEmail] = useState(searchParams.get("email") || "");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const started = useRef(false);

  const verify = useCallback(async (payload) => {
    setLoading(true);
    setError("");
    try {
      await apiRequest("/api/auth/verify-email", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      navigate("/account-under-review", { replace: true });
    } catch (verificationError) {
      setError(verificationError.message || "تعذر التحقق من البريد. تأكد من الرمز ثم أعد المحاولة.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    if (token && !started.current) {
      started.current = true;
      verify({ token });
    }
  }, [token, verify]);

  function submit(event) {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("أدخل بريدًا إلكترونيًا صحيحًا · Enter a valid email address.");
      return;
    }
    if (!/^\d{6}$/.test(code)) {
      setError("أدخل رمز التحقق المكوّن من 6 أرقام · Enter the 6-digit code.");
      return;
    }
    verify({ email: email.trim(), code });
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-8 dark:bg-slate-950">
      <form onSubmit={submit} noValidate className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl sm:p-7 dark:border-white/10 dark:bg-slate-900">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">تحقق من بريدك الإلكتروني</h1>
        <p className="mt-2 text-slate-600 dark:text-slate-300">أدخل الرمز المكوّن من 6 أرقام الذي أرسلناه إليك. · Enter the 6-digit code we emailed you.</p>
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
        {loading && <p role="status" className="mt-4 text-slate-600 dark:text-slate-300">جارٍ التحقق… · Verifying…</p>}
        <label className="mt-5 block text-sm font-medium text-slate-700 dark:text-slate-200" htmlFor="verification-email">
          البريد الإلكتروني · Email
        </label>
        <input id="verification-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-slate-900 dark:border-slate-700 dark:text-white" />
        <label className="mt-4 block text-sm font-medium text-slate-700 dark:text-slate-200" htmlFor="verification-code">
          رمز التحقق · Verification code
        </label>
        <input id="verification-code" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" required value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} className="mt-1 w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-center text-2xl tracking-[0.3em] sm:tracking-[0.5em] text-slate-900 dark:border-slate-700 dark:text-white" />
        <button type="submit" disabled={loading} className="mt-6 w-full rounded-lg bg-cyan-600 px-4 py-3 font-semibold text-white hover:bg-cyan-500 disabled:opacity-50">
          تحقق من البريد · Verify email
        </button>
        <Link to="/login" className="mt-4 block text-center text-sm text-cyan-700 hover:underline dark:text-cyan-300">
          العودة لتسجيل الدخول · Back to login
        </Link>
      </form>
    </main>
  );
}
