import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { apiRequest } from "../services/apiClient";
import { landingPathForUser } from "../services/routePermissions";

export default function AuthCallback({ saveUserData }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [message, setMessage] = useState(() => {
    const authError = searchParams.get("authError");
    if (authError === "account_not_found") return "لم نعثر على حساب مفعّل بهذا البريد. أنشئ حسابًا بالبريد أولًا ثم جرّب الدخول.";
    if (authError) return "تعذر تسجيل الدخول باستخدام مزود الهوية. تحقق من الإعدادات وحاول مجددًا.";
    return "جارٍ استكمال تسجيل الدخول...";
  });

  useEffect(() => {
    let active = true;
    const authError = searchParams.get("authError");
    if (authError) {
      return () => { active = false; };
    }
    apiRequest("/api/auth/me")
      .then(async () => {
        const user = await saveUserData();
          const returnUrl = searchParams.get("returnUrl");
          const safeReturnUrl = returnUrl && returnUrl.startsWith("/") && !returnUrl.startsWith("//") && !returnUrl.startsWith("/\\")
            ? returnUrl
            : null;
          if (active && user) navigate(safeReturnUrl || landingPathForUser(user), { replace: true });
        else if (active) setMessage("تمت المصادقة لكن تعذر تحميل بيانات الحساب.");
      })
      .catch((error) => {
        if (active) setMessage(error.message || "تعذر استكمال تسجيل الدخول.");
      });
    return () => { active = false; };
  }, [navigate, saveUserData, searchParams]);

  return <main dir="rtl" className="flex min-h-screen items-center justify-center bg-slate-50 p-5"><p role="status" className="rounded-2xl bg-white p-8 text-slate-700 shadow">{message}</p></main>;
}
