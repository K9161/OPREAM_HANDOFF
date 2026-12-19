import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { apiRequest } from "../services/apiClient";

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const [status, setStatus] = useState(token ? "loading" : "error");
  const [message, setMessage] = useState(token ? "" : "رابط التحقق غير مكتمل.");
  const [theme] = useState(() => localStorage.getItem("opream_theme") || "light");
  useEffect(() => {
    if (!token) return undefined;
    let active = true;
    apiRequest("/api/auth/verify-email", { method: "POST", body: JSON.stringify({ token }) })
      .then(() => {
        if (active) {
          setStatus("success");
          setMessage("تم التحقق من البريد وتفعيل الحساب بنجاح.");
        }
      })
      .catch((error) => {
        if (active) {
          setStatus("error");
          setMessage(error.message || "تعذر التحقق من البريد. قد يكون الرابط منتهي الصلاحية.");
        }
      });
    return () => { active = false; };
  }, [token]);

  return (
    <main dir="rtl" className={`flex min-h-screen items-center justify-center px-4 py-8 ${theme === "dark" ? "bg-slate-950" : "bg-gradient-to-br from-[#f4f7ff] to-[#eef7ff]"}`}>
      <section className={`w-full max-w-xl rounded-3xl p-5 text-center sm:p-8 shadow-xl ${theme === "dark" ? "border border-white/10 bg-slate-900 text-slate-100" : "bg-white"}`}>
        <h1 className="text-2xl font-bold text-blue-900">التحقق من البريد الإلكتروني</h1>
        {status === "loading" ? <p className="mt-5" role="status">جارٍ التحقق من الرابط...</p> : <p className={`mt-5 rounded-xl p-4 ${status === "success" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`} role={status === "error" ? "alert" : "status"}>{message}</p>}
        {status !== "loading" && <Link to="/login" className="mt-6 block rounded-xl sm:inline-block bg-blue-700 px-6 py-3 font-semibold text-white">العودة لتسجيل الدخول</Link>}
      </section>
    </main>
  );
}
