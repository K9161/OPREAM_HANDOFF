import { useEffect, useState } from "react";
import Joi from "joi";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { startAuthentication } from "@simplewebauthn/browser";
import { API_BASE_URL, apiRequest, loginRequest } from "../services/apiClient";
import {
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  ShieldCheck,
  HelpCircle,
  Info,
  Landmark,
  Moon,
  Sun,
} from "lucide-react";

import AuthProviderIcon from "../components/AuthProviderIcon";
import CosmicOceanBackdrop from "./CosmicOceanBackdrop";
import logo from "../assets/Frame 2.png";
import "./Login.css";

export default function Login({ saveUserData }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const [user, setUser] = useState({
    email: "",
    password: "",
  });

  const [error, setError] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showpassword, setShowpassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [language, setLanguage] = useState(() => localStorage.getItem("opream_language") || "AR");
  const [providerConfiguration, setProviderConfiguration] = useState({});
  const [theme, setTheme] = useState(() => localStorage.getItem("opream_theme") || "light");
  const [isFlipping, setIsFlipping] = useState(false);
  const [isEntering, setIsEntering] = useState(() => Boolean(location.state?.authFlip));
  const [reducedMotion, setReducedMotion] = useState(() => (
    typeof window !== "undefined"
      && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  ));

  const isArabic = language === "AR";
  const isDark = theme === "dark";
  const authError = searchParams.get("authError");
  const authNotice = searchParams.get("authNotice");
  const authNoticeMessage = authNotice === "verification_sent"
    ? (isArabic ? "تم إنشاء الحساب وربطه بمزوّد الهوية. أرسلنا رابط التحقق إلى البريد الذي استخدمته؛ أكّد البريد قبل تسجيل الدخول." : "Your account was created and linked to the identity provider. A verification link was sent to that email; verify it before signing in.")
    : "";
  const authErrorMessage = authError === "account_not_found"
    ? (isArabic ? "لا يوجد حساب مفعّل لهذا البريد. سجّل بالبريد أولًا ثم جرّب الدخول." : "No active account matches this email. Register with email first, then try again.")
    : authError
      ? (isArabic ? "تعذر تسجيل الدخول عبر مزود الهوية. تحقق من الإعدادات وحاول مجددًا." : "Provider sign-in failed. Check its configuration and try again.")
      : "";
  const visibleErrors = authErrorMessage ? [...error, { message: authErrorMessage }] : error;

  useEffect(() => {
    apiRequest("/api/auth/options")
      .then((response) => setProviderConfiguration(response.data || {}))
      .catch((requestError) => {
        if (import.meta.env.DEV) console.warn("AUTH OPTIONS UNAVAILABLE:", requestError.message);
      });
  }, []);

  useEffect(() => {
    localStorage.setItem("opream_theme", theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("opream_language", language);
  }, [language]);

  useEffect(() => {
    if (!isEntering) return undefined;
    const timer = window.setTimeout(() => setIsEntering(false), 550);
    return () => window.clearTimeout(timer);
  }, [isEntering]);

  useEffect(() => {
    const preference = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!preference) return undefined;
    const updatePreference = (event) => setReducedMotion(event.matches);
    preference.addEventListener?.("change", updatePreference);
    return () => preference.removeEventListener?.("change", updatePreference);
  }, []);

  function updateCursorAura(event) {
    event.currentTarget.style.setProperty("--login-mx", `${event.clientX}px`);
    event.currentTarget.style.setProperty("--login-my", `${event.clientY}px`);
  }

  // Safe return URL
  function getSafeReturnUrl() {
    const returnUrl = searchParams.get("returnUrl");

    if (
      returnUrl &&
      returnUrl.startsWith("/") &&
      !returnUrl.startsWith("//") &&
      !returnUrl.startsWith("/\\")
    ) {
      return returnUrl;
    }

    return null;
  }

  // Update input values
  function getUserData(e) {
    const { name, value } = e.target;

    setUser((prevUser) => ({
      ...prevUser,
      [name]: value,
    }));
  }

  // Validate login form
  function validateLoginForm() {
    const schema = Joi.object({
      email: Joi.string()
        .trim()
        .lowercase()
        .email({ tlds: { allow: false } })
        .max(254)
        .required()
        .messages({
          "string.empty": isArabic
            ? "البريد الإلكتروني مطلوب."
            : "Email is required.",

          "string.email": isArabic
            ? "يرجى إدخال بريد إلكتروني صحيح."
            : "Please enter a valid email.",

          "string.max": isArabic
            ? "البريد الإلكتروني يجب ألا يزيد عن 254 حرفًا."
            : "Email must not exceed 254 characters.",

          "any.required": isArabic
            ? "البريد الإلكتروني مطلوب."
            : "Email is required.",
        }),

      password: Joi.string()
        .min(8)
        .max(128)
        .pattern(/^(?=.*\p{L})(?=.*\d).+$/u)
        .required()
        .messages({
          "string.empty": isArabic
            ? "كلمة المرور مطلوبة."
            : "Password is required.",

          "string.min": isArabic
            ? "كلمة المرور يجب ألا تقل عن 8 أحرف."
            : "Password must be at least 8 characters.",

          "string.max": isArabic
            ? "كلمة المرور يجب ألا تزيد عن 128 حرفًا."
            : "Password must not exceed 128 characters.",

          "string.pattern.base": isArabic
            ? "كلمة المرور يجب أن تحتوي على حروف وأرقام."
            : "Password must contain letters and numbers.",

          "any.required": isArabic
            ? "كلمة المرور مطلوبة."
            : "Password is required.",
        }),
    });

    const validation = schema.validate(
      {
        email: user.email.trim(),
        password: user.password,
      },
      {
        abortEarly: false,
      }
    );

    const errors = (validation.error?.details || []).map((item) => ({
      message: item.message,
    }));

    return errors;
  }

  // Map API errors to user-friendly messages
  function getLoginError(err) {
    const apiData = err.data || err.response?.data;

    const apiMessage =
      typeof apiData === "string"
        ? apiData
        : [
            apiData?.message,
            apiData?.error,
            apiData?.code,
            apiData?.status,
          ]
            .filter(Boolean)
            .join(" ");

    const message = String(apiMessage || "").toLowerCase();
    const status = err.status || err.response?.status;
    const code = apiData?.code;

    let errorType = "invalid";

    // apiClient errors carry `status`/`data` (no `response`); a real network failure has neither.
    const hasServerReply = Boolean(err.response) || typeof status === "number";

    if (!hasServerReply) {
      errorType = "network";
    } else if (status === 401 || code === "INVALID_CREDENTIALS") {
      errorType = "invalid";
    } else if (code === "ACCOUNT_PENDING_APPROVAL") {
      errorType = "pendingApproval";
    } else if (code === "ACCOUNT_REJECTED") {
      errorType = "rejected";
    } else if (code === "ACCOUNT_INACTIVE") {
      errorType = "inactive";
    } else if (
      status === 423 ||
      status === 429 ||
      message.includes("locked") ||
      message.includes("too many attempts") ||
      message.includes("15 minutes") ||
      message.includes("15 minute")
    ) {
      errorType = "locked";
    } else if (
      message.includes("company account") &&
      (
        message.includes("inactive") ||
        message.includes("not active") ||
        message.includes("expired")
      )
    ) {
      errorType = "companyInactive";
    } else if (
      message.includes("suspended") ||
      message.includes("account disabled")
    ) {
      errorType = "suspended";
    } else if (
      message.includes("not active") ||
      message.includes("inactive") ||
      message.includes("not activated") ||
      message.includes("not verified")
    ) {
      errorType = "inactive";
    }

    const messages = {
      invalid: isArabic
        ? "البريد الإلكتروني أو كلمة المرور غير صحيحة."
        : "Invalid email or password.",

      inactive: isArabic
        ? "حسابك غير مفعل. تحقق من رسالة تفعيل البريد الإلكتروني أو تواصل مع إدارة الكلية."
        : "Your account is inactive. Check your email verification message or contact your college administration.",

      pendingApproval: isArabic
        ? "تم التحقق من بريدك الإلكتروني، وطلب الحساب قيد مراجعة مسؤول الكلية."
        : "Your email is verified and your account is awaiting college administrator approval.",

      rejected: isArabic
        ? "تم رفض طلب الحساب. يرجى التواصل مع مسؤول الكلية لمعرفة التفاصيل."
        : "Your account request was rejected. Please contact your college administrator for details.",

      suspended: isArabic
        ? "تم إيقاف حسابك. يرجى التواصل مع مسؤول النظام."
        : "Your account has been suspended. Please contact the system administrator.",

      companyInactive: isArabic
        ? "حساب الشركة غير نشط. يرجى التواصل مع مسؤول النظام."
        : "Your company account is not active. Please contact the system administrator.",

      locked: isArabic
        ? "تم قفل الحساب مؤقتًا. يرجى المحاولة مرة أخرى بعد 15 دقيقة."
        : "Your account is locked. Please try again in 15 minutes.",

      network: isArabic
        ? "تعذر الاتصال بالخادم. يرجى التحقق من اتصال الإنترنت والمحاولة مرة أخرى."
        : "Unable to connect to the server. Please check your internet connection.",
    };

    return messages[errorType];
  }

  // Redirect according to user role
  function getDashboardPath(loggedInUser) {
    const role =
      loggedInUser?.user?.role ||
      loggedInUser?.role;

    const roleRoutes = {
      // These routes are the student-facing pages currently implemented.
      student: "/internship",
      Student: "/internship",
      admin: "/college-admin",
      super_admin: "/college-admin",
      college_admin: "/import-students",
      "College Admin": "/import-students",
      company: "/company/dashboard",
      company_admin: "/company/dashboard",
      "Company Admin": "/company/dashboard",
      mentor: "/mentor/dashboard",
      Mentor: "/mentor/dashboard",
    };

    return roleRoutes[role] || "/internship";
  }

  // Login API
  async function postDataToApi(credentials = user) {
    try {
      const email = credentials.email.trim().toLowerCase();
      const response = await loginRequest(email, credentials.password, rememberMe);
      const profile = response.user || response.profile || response.data?.user || null;

      if (!profile) {
        throw new Error(isArabic ? "لم تُعِد الخادم بيانات الحساب." : "The server did not return an account profile.");
      }

      if (profile) localStorage.setItem("opream_user", JSON.stringify(profile));

      if (rememberMe) {
        localStorage.setItem(
          "rememberedaccount",
          email
        );
      } else {
        localStorage.removeItem("rememberedaccount");
      }

      if (typeof saveUserData !== "function") {
        localStorage.removeItem("userToken");
        localStorage.removeItem("opream_user");
        sessionStorage.removeItem("uip_access_token");
        sessionStorage.removeItem("uip_refresh_token");

        setError([
          {
            message: isArabic
              ? "تعذر تحميل بيانات المستخدم."
              : "User data loader is unavailable.",
          },
        ]);

        return;
      }

      // Load logged-in user information
      const loggedInUser = await saveUserData();

      if (loggedInUser) {
        const returnUrl = getSafeReturnUrl();

        navigate(
          returnUrl || getDashboardPath(loggedInUser),
          {
            replace: true,
          }
        );
      } else {
        localStorage.removeItem("userToken");
        localStorage.removeItem("opream_user");
        sessionStorage.removeItem("uip_access_token");
        sessionStorage.removeItem("uip_refresh_token");

        setError([
          {
            message: isArabic
              ? "تم تسجيل الدخول، ولكن تعذر تحميل بيانات الحساب."
              : "Login succeeded, but user data could not be loaded.",
          },
        ]);
      }
    } catch (err) {
      console.error(
        "LOGIN ERROR:",
        err.response?.data || err.message
      );

      setError([
        {
          message: getLoginError(err),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  // Submit login form
  function submitLoginForm(event) {
    event.preventDefault();

    const validationErrors = validateLoginForm();

    if (validationErrors.length > 0) {
      setError(validationErrors);
      return;
    }

    setError([]);
    setLoading(true);

    postDataToApi();
  }

  async function signInWithPasskey() {
    setError([]);
    setLoading(true);
    try {
      const optionResponse = await apiRequest("/api/auth/passkeys/login/options", {
        method: "POST",
        body: JSON.stringify({ email: user.email.trim().toLowerCase() }),
      });
      const assertion = await startAuthentication({ optionsJSON: optionResponse.data });
      await apiRequest("/api/auth/passkeys/login/verify", {
        method: "POST",
        headers: { "X-Client-Type": "browser" },
        body: JSON.stringify({ email: user.email.trim().toLowerCase(), response: assertion, rememberMe }),
      });
      const loggedInUser = await saveUserData();
      if (!loggedInUser) throw new Error(isArabic ? "تعذر تحميل بيانات الحساب." : "Could not load account data.");
      navigate(getSafeReturnUrl() || getDashboardPath(loggedInUser), { replace: true });
    } catch (requestError) {
      setError([{ message: requestError.message || (isArabic ? "تعذر تسجيل الدخول بمفتاح المرور." : "Passkey sign-in failed.") }]);
    } finally {
      setLoading(false);
    }
  }

  function signInWithProvider(provider) {
    const returnUrl = getSafeReturnUrl();
    const query = returnUrl ? `?returnUrl=${encodeURIComponent(returnUrl)}` : "";
    window.location.assign(`${API_BASE_URL}/api/auth/oauth/${provider}${query}`);
  }

  function flipToRegister(event) {
    event.preventDefault();
    if (reducedMotion) {
      navigate("/register", { state: { authFlip: true } });
      return;
    }
    setIsFlipping(true);
    window.setTimeout(() => navigate("/register", { state: { authFlip: true } }), 280);
  }

  return (
    <div
      dir={isArabic ? "rtl" : "ltr"}
      onPointerMove={updateCursorAura}
      className={`login-cosmic text-[#182238] ${isDark ? "is-dark" : ""} ${isFlipping ? "auth-route-exit" : ""} ${isEntering ? "auth-route-enter" : ""}`}
    >
      <CosmicOceanBackdrop isDark={isDark} reducedMotion={reducedMotion} />
      <div className="login-cursor-aura" aria-hidden="true" />
      <header className="login-header auth-navbar sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b px-3 py-3 shadow-sm sm:px-5 md:px-8">
        <div className="auth-navbar-brand flex items-center gap-3">
          <img src={logo} alt="Opream Portal" className="auth-navbar-logo rounded-lg bg-white object-contain shadow-sm" />
          <div className="min-w-0">
            <p className="auth-brand-title text-base font-bold">
              {isArabic ? "أوبريم ويب" : "Opream Web"}
            </p>
            <p className="auth-brand-tagline hidden text-xs text-slate-500 sm:block">
              {isArabic ? "شبكة التدريب الميداني لأعضاء هيئة التدريس" : "Faculty Internship & Practicum Network"}
            </p>
          </div>
          <span className="auth-brand-chip">{isArabic ? "مؤسسي" : "Institutional"}</span>
        </div>

        <div className="auth-navbar-actions flex items-center gap-2 sm:gap-3">
          <span className="auth-institutional-badge hidden rounded-full border border-teal-100 px-4 py-2 text-xs font-semibold tracking-wide text-teal-800 shadow-sm lg:inline-flex lg:items-center lg:gap-2">
            <ShieldCheck size={16} />
            {isArabic ? "بيئة أكاديمية معتمدة" : "Authorized Academic Environment"}
          </span>

          <div className="auth-language-switch flex rounded-xl border border-slate-200 p-1 shadow-inner">
            <button
              type="button"
              aria-pressed={!isArabic}
              onClick={() => setLanguage("EN")}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition sm:px-4 ${!isArabic ? "active bg-white text-blue-700 shadow-sm" : "text-gray-700"}`}
            >
              EN
            </button>
            <button
              type="button"
              aria-pressed={isArabic}
              onClick={() => setLanguage("AR")}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition sm:px-4 ${isArabic ? "active bg-white text-blue-700 shadow-sm" : "text-gray-700"}`}
            >
              العربية
            </button>
          </div>

          <button
            type="button"
            onClick={() => setTheme((current) => current === "dark" ? "light" : "dark")}
            aria-label={isDark ? (isArabic ? "التبديل إلى الوضع الفاتح" : "Switch to light theme") : (isArabic ? "التبديل إلى الوضع الداكن" : "Switch to dark theme")}
            className="login-glass-control flex h-10 w-10 items-center justify-center rounded-full shadow-sm transition hover:-translate-y-0.5 hover:border-teal-400 sm:h-11 sm:w-11"
          >
            {isDark ? <Sun size={19} /> : <Moon size={19} />}
          </button>
        </div>
      </header>


      <main className="relative z-10 flex justify-center px-4 pb-8 pt-3 md:px-6 md:pb-12">
        <div className="login-holo-frame w-full max-w-[696px]">
        <section className="login-auth-card w-full px-5 py-8 sm:px-8 md:px-[34px] md:py-10">

          {/* Portal Title */}
          <div className="mb-4 flex flex-col items-center text-center">
            <div className="mb-5 flex h-[75px] w-[106px] items-center justify-center rounded-[24px] border border-blue-100 bg-gradient-to-br from-[#f3f5ff] to-[#e9edff] text-[#083db9] shadow-sm">
              <Landmark size={30} />
            </div>

            <h2 className="text-2xl font-bold">
              {isArabic
                ? "تسجيل الدخول إلى البوابة"
                : "Sign In"}
            </h2>

            <p className="mt-4 max-w-md text-sm leading-5 text-gray-600">
              {isArabic
                ? "سجّل الدخول للوصول إلى خدمات البوابة حسب صلاحيات حسابك."
                : "Sign in to access portal services based on your account role."}
            </p>
          </div>

          {/* University Notice */}
          <div className="mb-7 flex items-center gap-4 rounded-2xl border border-blue-100/80 bg-gradient-to-r from-[#f4f5ff] to-[#f0f4ff] p-5 shadow-sm shadow-blue-900/[0.03]">
            <Info
              size={26}
              className="shrink-0 text-blue-700"
            />

            <p className="text-base leading-6 text-gray-600 sm:text-lg">
              <strong className="text-[#182238]">
                {isArabic ? "تنبيه: " : "Notice: "}
              </strong>

              {isArabic
                ? "يمكنك إنشاء حساب طالب أو موجّه أو شركة. يتطلب تفعيل الحساب التحقق من البريد الإلكتروني."
                : "Students, mentors, and companies can register. Email verification is required to activate an account."}
            </p>
          </div>
          {authNoticeMessage && <p role="status" className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6 text-emerald-800">{authNoticeMessage}</p>}

          {/* Login Form */}
          <form
            onSubmit={submitLoginForm}
            noValidate
            className="space-y-6"
          >
            {/* Email */}
            <div>
              <label
                htmlFor="email"
                className="mb-3 block text-sm font-semibold tracking-wide text-slate-700"
              >
                {isArabic ? "البريد الإلكتروني" : "Email"}
              </label>

              <div className="flex h-16 items-center gap-4 rounded-2xl border border-slate-200 bg-white px-4 shadow-sm shadow-slate-900/[0.02] transition-all duration-200 hover:border-slate-300 focus-within:border-blue-600 focus-within:ring-4 focus-within:ring-blue-100/80">
                <Mail
                  size={20}
                  className="shrink-0 text-gray-500"
                />

                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  required
                  maxLength={254}
                  value={user.email}
                  onChange={getUserData}
                  placeholder="name@university.edu"
                  className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-slate-400"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="mb-3 block text-sm font-semibold tracking-wide text-slate-700"
              >
                {isArabic ? "كلمة المرور" : "Password"}
              </label>

              <div className="flex h-16 items-center gap-4 rounded-2xl border border-slate-200 bg-white px-4 shadow-sm shadow-slate-900/[0.02] transition-all duration-200 hover:border-slate-300 focus-within:border-blue-600 focus-within:ring-4 focus-within:ring-blue-100/80">
                <LockKeyhole
                  size={20}
                  className="shrink-0 text-gray-500"
                />

                <input
                  id="password"
                  name="password"
                  type={showpassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  minLength={8}
                  maxLength={128}
                  value={user.password}
                  onChange={getUserData}
                  placeholder={
                    isArabic
                      ? "أدخل كلمة المرور"
                      : "Enter your password"
                  }
                  className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-slate-400"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowpassword((prev) => !prev)
                  }
                  aria-label={
                    showpassword
                      ? "Hide password"
                      : "Show password"
                  }
                  className="shrink-0 rounded-lg p-1 text-gray-500 transition-colors hover:bg-blue-50 hover:text-blue-700"
                >
                  {showpassword ? (
                    <EyeOff size={20} />
                  ) : (
                    <Eye size={20} />
                  )}
                </button>
              </div>
            </div>

            {/* Remember Me */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="group flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-slate-600 transition-colors hover:text-[#083db9]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) =>
                    setRememberMe(e.target.checked)
                  }
                  className="peer sr-only"
                />

                <span className="flex h-5 w-5 items-center justify-center rounded-md border-2 border-slate-300 bg-white transition-all duration-200 group-hover:border-[#083db9] peer-checked:border-[#083db9] peer-checked:bg-[#083db9] peer-focus-visible:ring-4 peer-focus-visible:ring-blue-100">
                  {rememberMe && (
                    <svg
                      className="h-3.5 w-3.5 text-white"
                      viewBox="0 0 20 20"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                    >
                      <path
                        d="M4 10L8 14L16 6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </span>

                {isArabic ? "تذكرني" : "Remember Me"}
              </label>

              <button
                type="button"
                onClick={() => navigate("/forgot-password")}
                className="text-sm font-semibold text-blue-700 underline-offset-4 transition-colors hover:text-blue-900 hover:underline"
              >
                {isArabic
                  ? "نسيت كلمة المرور؟"
                  : "Forgot password?"}
              </button>
            </div>

            {/* Error Messages */}
            {visibleErrors.length > 0 && (
              <div
                role="alert"
                aria-live="polite"
                className="login-error-alert space-y-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-700 shadow-sm"
              >
                {visibleErrors.map((err, index) => (
                  <p key={index}>
                    {err.message}
                  </p>
                ))}
              </div>
            )}

            {/* Login Button */}
            <button
              type="submit"
              disabled={
                loading ||
                !user.email.trim() ||
                !user.password
              }
              className="h-[69px] w-full rounded-2xl bg-gradient-to-r from-[#0a43c5] to-[#0736a6] text-xl font-bold text-white shadow-lg shadow-blue-900/20 transition-all duration-200 hover:-translate-y-0.5 hover:from-[#083bb4] hover:to-[#052d8e] hover:shadow-xl hover:shadow-blue-900/25 focus:outline-none focus:ring-4 focus:ring-blue-200 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              {loading
                ? isArabic
                  ? "جارٍ تسجيل الدخول..."
                  : "Loading..."
                : isArabic
                  ? "تسجيل الدخول"
                  : "Login"}
            </button>
          </form>

          <div className="mt-5 space-y-3">
            <button type="button" disabled={loading || !user.email.trim()} onClick={signInWithPasskey} className="w-full rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 font-semibold text-blue-800 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50">
              {isArabic ? "الدخول باستخدام مفتاح المرور" : "Sign in with a passkey"}
            </button>
            <div className="grid gap-2 sm:grid-cols-3">
              {["google", "microsoft", "github"].filter((provider) => providerConfiguration[provider]).map((provider) => (
                <button key={provider} type="button" disabled={loading} onClick={() => signInWithProvider(provider)} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-3 text-sm font-semibold capitalize transition hover:bg-slate-50 disabled:opacity-50">
                  <AuthProviderIcon provider={provider} />
                  {isArabic ? `المتابعة عبر ${provider}` : `Continue with ${provider}`}
                </button>
              ))}
            </div>
            <p className="text-center text-sm text-slate-600">
              {isArabic ? "ليس لديك حساب؟" : "Don't have an account?"}{" "}
              <Link to="/register" onClick={flipToRegister} className="font-semibold text-blue-700 underline">{isArabic ? "إنشاء حساب" : "Create an account"}</Link>
            </p>
          </div>

          {/* Account Activation */}
          <div className="account-activation mt-9 flex items-center gap-3 rounded-2xl border border-teal-100/80 bg-gradient-to-r from-[#f3f5ff] to-[#effaf9] p-5 shadow-sm sm:p-6">
            <HelpCircle
              size={26}
              className="shrink-0 text-teal-700"
            />

            <p className="text-base leading-6 text-gray-600 sm:text-lg">
              {isArabic
                ? "تحتاج إلى تفعيل حسابك؟ يرجى مراجعة بريدك الإلكتروني أو التواصل مع دعم البوابة:"
                : "Need account activation? Check your account or contact portal support:"}{" "}

              <a
                href="mailto:portal-support@university.edu"
                className="break-words font-semibold text-blue-700 underline-offset-4 hover:text-blue-900 hover:underline"
              >
                portal-support@university.edu
              </a>
            </p>
          </div>

          <p className="mt-5 flex items-center justify-center gap-2 text-xs text-slate-500">
            <LockKeyhole size={13} />
            {isArabic
              ? "قفل الحساب لمدة 15 دقيقة بعد 5 محاولات فاشلة متتالية."
              : "5 consecutive failed attempts lock account for 15 minutes."}
          </p>
        </section>
        </div>
      </main>
    </div>
  );
}
