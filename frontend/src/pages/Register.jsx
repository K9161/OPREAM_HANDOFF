import { useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeftToLine, Building2, GraduationCap, Moon, ShieldCheck, Sun, UsersRound } from "lucide-react";
import { apiRequest } from "../services/apiClient";
import AuthProviderIcon from "../components/AuthProviderIcon";
import logo from "../assets/Frame 2.png";
import CosmicOceanBackdrop from "./CosmicOceanBackdrop";
import "./Login.css";

const initialForm = {
  role: "student",
  fullName: "",
  email: "",
  password: "",
  confirmPassword: "",
  phone: "",
  nationalId: "",
  universityId: "",
  college: "",
  department: "",
  qualifications: "",
  employer: "",
  companyName: "",
  website: "",
};

export default function Register() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const invitationToken = searchParams.get("token") || "";
  const adminRoute = window.location.pathname.endsWith("/admin");
  const [selectedRole, setSelectedRole] = useState(adminRoute ? "college_admin" : "");
  const [adminToken, setAdminToken] = useState(invitationToken);
  const adminInvitation = selectedRole === "college_admin" && adminToken.trim().length > 0;
  const [form, setForm] = useState(initialForm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [complete, setComplete] = useState(false);
  const [canResend, setCanResend] = useState(false);
  const [isArabic, setIsArabic] = useState(() => localStorage.getItem("opream_language") !== "EN");
  const [theme, setTheme] = useState(() => localStorage.getItem("opream_theme") || "light");
  const [providerConfiguration, setProviderConfiguration] = useState({});
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || false);
  const [isFlipping, setIsFlipping] = useState(false);
  const [isEntering, setIsEntering] = useState(() => Boolean(location.state?.authFlip));

  const text = (ar, en) => (isArabic ? ar : en);
  const setField = (event) => {
    const { name, value } = event.target;
    let nextValue = value;
    if (name === "nationalId") nextValue = value.replace(/\D/g, "").slice(0, 14);
    if (name === "phone") nextValue = value.replace(/[^+\d]/g, "").replace(/(?!^)[+]/g, "").slice(0, 16);
    setForm((current) => ({ ...current, [name]: nextValue }));
  };
  const isDark = theme === "dark";
  const oauthError = searchParams.get("authError");
  const oauthErrorMessage = oauthError === "email_not_configured"
    ? text("خدمة البريد غير مضبوطة على الخادم. لم يتم بدء التسجيل.", "Email delivery is not configured on the server. Registration was not started.")
    : oauthError === "account_not_found"
      ? text("الحساب غير مفعّل أو غير موجود. أكمل التحقق من البريد أو سجّل بالبريد أولًا.", "This account is not active or does not exist. Verify your email or register by email first.")
      : oauthError
        ? text("تعذر إكمال التسجيل عبر المزوّد. لم تظهر رسالة نجاح.", "Provider registration could not be completed. No success was reported.")
        : "";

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
    localStorage.setItem("opream_language", isArabic ? "AR" : "EN");
  }, [isArabic]);

  useEffect(() => {
    const preference = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!preference) return undefined;
    const updatePreference = (event) => setReducedMotion(event.matches);
    preference.addEventListener?.("change", updatePreference);
    return () => preference.removeEventListener?.("change", updatePreference);
  }, []);

  useEffect(() => {
    if (!isEntering) return undefined;
    const timer = window.setTimeout(() => setIsEntering(false), 550);
    return () => window.clearTimeout(timer);
  }, [isEntering]);

  function updateCursorAura(event) {
    event.currentTarget.style.setProperty("--login-mx", `${event.clientX}px`);
    event.currentTarget.style.setProperty("--login-my", `${event.clientY}px`);
  }

  function flipToLogin(event) {
    event.preventDefault();
    if (reducedMotion) {
      navigate("/login", { state: { authFlip: true } });
      return;
    }
    setIsFlipping(true);
    window.setTimeout(() => navigate("/login", { state: { authFlip: true } }), 280);
  }

  async function registerWithProvider(provider) {
    setError("");
    setMessage("");
    if (!selectedRole || selectedRole === "college_admin") {
      setError(text("اختر طالبًا أو مرشدًا أو شركة أولًا. حساب مسؤول الكلية لا يُنشأ عبر OAuth.", "Choose Student, Mentor, or Company first. College Admin accounts cannot be created through OAuth."));
      return;
    }
    setBusy(true);
    try {
      const response = await apiRequest(`/api/auth/oauth/${provider}/register`, {
        method: "POST",
        body: JSON.stringify({
          role: selectedRole,
          fullName: form.fullName,
          phone: form.phone,
          nationalId: form.nationalId,
          universityId: form.universityId,
          college: form.college,
          department: form.department,
          qualifications: form.qualifications,
          employer: form.employer,
          companyName: form.companyName,
          website: form.website,
        }),
      });
      window.location.assign(response.data.authorizeUrl);
    } catch (requestError) {
      setError(requestError.message || text("تعذر بدء التسجيل عبر المزوّد.", "Could not start provider registration."));
      setBusy(false);
    }
  }
  const roles = [
    {
      id: "student",
      number: "01",
      title: text("طالب (Student)", "Student"),
      description: text("الرقم القومي والرقم الجامعي والكلية والقسم", "National ID, university ID, college and department"),
      Icon: GraduationCap,
      color: "teal",
    },
    {
      id: "college_admin",
      number: "02",
      title: text("مسؤول الكلية (College Admin)", "College Admin"),
      description: text("إدارة شؤون الكلية واعتماد الحسابات", "Manage college operations and accounts"),
      Icon: ShieldCheck,
      color: "orange",
    },
    {
      id: "mentor",
      number: "03",
      title: text("مرشد (Mentor)", "Mentor"),
      description: text("توجيه الطلاب والإشراف على المشاريع", "Guide students and supervise projects"),
      Icon: UsersRound,
      color: "sky",
    },
    {
      id: "company",
      number: "04",
      title: text("شركة (Company)", "Company"),
      description: text("بيانات الشركة وجهة العمل والتوظيف", "Company details, workplace and hiring"),
      Icon: Building2,
      color: "amber",
    },
  ];

  function chooseRole(role) {
    setSelectedRole(role);
    if (role !== "college_admin") {
      setForm((current) => ({ ...current, role }));
      setAdminToken("");
    }
    setError("");
    setMessage("");
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setCanResend(false);
    if (selectedRole === "college_admin" && !adminInvitation) {
      setError(text("أدخل رمز دعوة مسؤول كلية صالحًا مكوّنًا من 64 حرفًا.", "Enter a valid 64-character college administrator invitation token."));
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim()) || form.email.trim().length > 254) {
      setError(text("أدخل بريدًا إلكترونيًا صحيحًا.", "Enter a valid email address."));
      return;
    }
    if (selectedRole !== "college_admin" && !/^\+[1-9]\d{7,14}$/.test(form.phone.trim())) {
      setError(text("أدخل رقم هاتف بصيغة دولية، مثل +201012345678.", "Enter a phone number in international format, such as +201012345678."));
      return;
    }
    if (selectedRole === "student") {
      if (!/^\d{14}$/.test(form.nationalId)) {
        setError(text("الرقم القومي يجب أن يتكون من 14 رقمًا.", "National ID must contain exactly 14 digits."));
        return;
      }
      if (!form.universityId.trim()) {
        setError(text("الرقم الجامعي مطلوب.", "University ID is required."));
        return;
      }
    }
    if (form.password !== form.confirmPassword) {
      setError(text("كلمتا المرور غير متطابقتين.", "Passwords do not match."));
      return;
    }
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{12,128}$/.test(form.password)) {
      setError(text("استخدم 12 حرفًا على الأقل مع حرف كبير وآخر صغير ورقم.", "Use at least 12 characters with upper-case, lower-case, and a number."));
      return;
    }
    if (form.fullName.trim().length < 2) {
      setError(text("أدخل الاسم الكامل (حرفان على الأقل).", "Enter your full name (at least 2 characters)."));
      return;
    }
    setBusy(true);
    try {
      await apiRequest(adminInvitation ? "/api/auth/register/admin" : "/api/auth/register", {
        method: "POST",
        body: JSON.stringify(adminInvitation
          ? { token: adminToken.trim(), email: form.email, fullName: form.fullName, password: form.password, confirmPassword: form.confirmPassword }
          : form),
      });
      setComplete(true);
      setMessage(adminInvitation
        ? text("تم إنشاء حساب المسؤول. يمكنك تسجيل الدخول الآن.", "Administrator account created. You can sign in now.")
        : text("تم إنشاء الحساب. افتح رسالة التحقق المرسلة إلى بريدك لتفعيل الحساب.", "Account created. Open the verification email sent to your address to activate it."));
    } catch (requestError) {
      setCanResend(["EMAIL_NOT_CONFIGURED", "EMAIL_SERVICE_UNAVAILABLE"].includes(requestError.data?.code));
      setError(requestError.message || text("تعذر إكمال التسجيل.", "Registration could not be completed."));
    } finally {
      setBusy(false);
    }
  }

  async function resendVerification() {
    setBusy(true);
    setError("");
    try {
      const response = await apiRequest("/api/auth/resend-verification", {
        method: "POST",
        body: JSON.stringify({ email: form.email }),
      });
      setMessage(response.data?.message || text("إذا كان الحساب غير مفعل، ستصلك رسالة تحقق.", "If the account is unverified, a verification message will be sent."));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  const inputClass = "mt-1 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-blue-600 focus:ring-4 focus:ring-blue-100";

  return (
    <div
      dir={isArabic ? "rtl" : "ltr"}
      onPointerMove={updateCursorAura}
      className={`login-cosmic register-cosmic text-[#182238] ${isDark ? "is-dark" : ""} ${isFlipping ? "auth-route-exit" : ""} ${isEntering ? "auth-route-enter" : ""}`}
    >
      <CosmicOceanBackdrop isDark={isDark} reducedMotion={reducedMotion} />
      <div className="login-cursor-aura" aria-hidden="true" />
      <header className="login-header auth-navbar register-header sticky top-0 z-10 flex items-center justify-between gap-3 border-b px-3 py-3 shadow-sm sm:px-5 md:px-8">
        <div className="auth-navbar-brand flex items-center gap-3">
          <img src={logo} alt="Opream Portal" className="auth-navbar-logo rounded-lg bg-white object-contain shadow-sm" />
          <div className="min-w-0">
            <p className="auth-brand-title text-base font-bold">
              {text("أوبريم ويب", "Opream Web")}
            </p>
            <p className="auth-brand-tagline hidden text-xs text-slate-500 sm:block">
              {text("شبكة التدريب الميداني لأعضاء هيئة التدريس", "Faculty Internship & Practicum Network")}
            </p>
          </div>
          <span className="auth-brand-chip">{text("مؤسسي", "Institutional")}</span>
        </div>

        <div className="auth-navbar-actions flex items-center gap-2 sm:gap-3">
          <span className="auth-institutional-badge hidden rounded-full border border-teal-100 px-4 py-2 text-xs font-semibold tracking-wide text-teal-800 shadow-sm lg:inline-flex lg:items-center lg:gap-2">
            <ShieldCheck size={16} />
            {text("بيئة أكاديمية معتمدة", "Authorized Academic Environment")}
          </span>

          <div className="auth-language-switch flex rounded-xl border border-slate-200 p-1 shadow-inner">
            <button type="button" aria-pressed={!isArabic} onClick={() => setIsArabic(false)} className={`rounded-lg px-3 py-2 text-xs font-semibold transition sm:px-4 ${!isArabic ? "active bg-white text-blue-700 shadow-sm" : "text-slate-600"}`}>EN</button>
            <button type="button" aria-pressed={isArabic} onClick={() => setIsArabic(true)} className={`rounded-lg px-3 py-2 text-xs font-semibold transition sm:px-4 ${isArabic ? "active bg-white text-blue-700 shadow-sm" : "text-slate-600"}`}>العربية</button>
          </div>

          <button type="button" onClick={() => setTheme((current) => current === "dark" ? "light" : "dark")} aria-label={isDark ? text("التبديل إلى الوضع الفاتح", "Switch to light theme") : text("التبديل إلى الوضع الداكن", "Switch to dark theme")} className="login-glass-control flex h-10 w-10 items-center justify-center rounded-full shadow-sm transition hover:-translate-y-0.5 sm:h-11 sm:w-11">
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </header>

      <main className="relative z-10 px-4 py-8 sm:px-6 sm:py-12">
      <section className="login-holo-frame register-route-panel mx-auto w-full max-w-3xl">
      <div className="login-auth-card register-auth-card p-5 sm:p-8 lg:p-10">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-blue-900">{text("اختر هويتك في المنصة", "Choose your role")}</h1>
            <p className="mt-1 text-sm text-slate-500">{text("حدد نوع الحساب للبدء في إنشاء حساب جديد", "Select an account type to begin registration")}</p>
          </div>
          {!complete && (
            <button type="button" onClick={flipToLogin} className="inline-flex items-center gap-2 rounded-full bg-teal-400 px-5 py-3 text-sm font-bold text-slate-950 shadow-sm transition hover:-translate-y-0.5 hover:bg-teal-300">
              <span>{text("تسجيل الدخول (Sign In)", "Sign in")}</span>
              <ArrowLeftToLine size={17} />
            </button>
          )}
        </div>
        {oauthErrorMessage && <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{oauthErrorMessage}</p>}
        {complete ? (
          <div className="space-y-5" role="status">
            <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800">{message}</p>
            {!adminInvitation && <button type="button" disabled={busy} onClick={resendVerification} className="font-semibold text-blue-700 underline disabled:opacity-50">{text("إعادة إرسال رسالة التحقق", "Resend verification email")}</button>}
            <button type="button" onClick={flipToLogin} className="block w-full rounded-xl bg-blue-700 px-5 py-3 text-center font-semibold text-white">{text("العودة لتسجيل الدخول", "Return to sign in")}</button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {roles.map(({ id, number, title, description, Icon, color }) => {
                const isSelected = selectedRole === id;
                const tone = {
                  teal: "border-teal-500 text-teal-500 bg-teal-500/10",
                  orange: "border-orange-400 text-orange-400 bg-orange-400/10",
                  sky: "border-sky-400 text-sky-400 bg-sky-400/10",
                  amber: "border-amber-400 text-amber-400 bg-amber-400/10",
                }[color];
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => chooseRole(id)}
                    className={`group relative flex min-h-44 flex-col justify-between gap-5 rounded-2xl border p-5 text-start transition duration-200 hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline focus-visible:outline-4 focus-visible:outline-teal-300 ${
                      isSelected
                        ? "border-teal-500 bg-slate-800 text-white shadow-lg ring-2 ring-teal-300/50"
                        : "border-slate-700 bg-slate-800 text-white hover:border-teal-400"
                    }`}
                  >
                    <span dir="ltr" className="flex items-center justify-between">
                      <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${tone}`}>{number}</span>
                      <span className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${tone}`}>
                        <Icon size={23} strokeWidth={2.2} />
                      </span>
                    </span>
                    <span>
                      <span className="block text-lg font-extrabold">{title}</span>
                      <span className="mt-1 block text-sm leading-6 text-slate-300">{description}</span>
                      {id === "college_admin" && <span className="mt-2 inline-block text-xs font-bold text-orange-300">{text("يتطلب دعوة مسؤول", "Invitation required")}</span>}
                    </span>
                  </button>
                );
              })}
            </div>

            {selectedRole && (
              <form onSubmit={submit} noValidate className="mt-6 space-y-4 border-t border-slate-200 pt-6">
            {selectedRole === "college_admin" && !adminInvitation && (
              <div className="register-invitation-notice space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
                <p className="font-semibold">{text("حساب مسؤول الكلية لا يُنشأ بالتسجيل العام. أدخل رمز الدعوة المرسل من مسؤول محول.", "College administrator accounts cannot be created through public registration. Enter the invitation token sent by an authorized administrator.")}</p>
                <label className="block font-semibold">
                  {text("رمز الدعوة", "Invitation token")}
                  <input value={adminToken} onChange={(event) => setAdminToken(event.target.value)} required minLength={64} maxLength={64} className={inputClass} autoComplete="one-time-code" />
                </label>
              </div>
            )}
            {adminInvitation && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm">{text("دعوة مسؤول كلية. لا يمكن إنشاء هذا النوع من الحسابات بالتسجيل العام.", "College administrator invitation. This account type cannot be created through public registration.")}</p>}
            <label className="block text-sm font-semibold">{text("الاسم الكامل", "Full name")}<input name="fullName" autoComplete="name" required minLength={2} maxLength={120} value={form.fullName} onChange={setField} className={inputClass} /></label>
            <label className="block text-sm font-semibold">{text("البريد الإلكتروني", "Email")}<input name="email" type="email" autoComplete="email" required maxLength={254} value={form.email} onChange={setField} className={inputClass} /></label>
            {selectedRole !== "college_admin" && <label className="block text-sm font-semibold">{text("رقم الهاتف", "Phone number")}<input name="phone" type="tel" autoComplete="tel" required value={form.phone} onChange={setField} className={inputClass} placeholder="+201012345678" /></label>}
            {selectedRole === "student" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold">{text("الرقم القومي (14 رقمًا)", "National ID (14 digits)")}<input name="nationalId" inputMode="numeric" pattern="[0-9]{14}" required maxLength={14} placeholder={text("مثال: 29801011234567", "e.g. 29801011234567")} value={form.nationalId} onChange={setField} className={inputClass} /></label>
                <label className="block text-sm font-semibold">{text("الرقم الجامعي", "University ID")}<input name="universityId" required maxLength={64} placeholder={text("مثال: 202301234", "e.g. 202301234")} value={form.universityId} onChange={setField} className={inputClass} /></label>
                <label className="block text-sm font-semibold">{text("الكلية", "College")}<input name="college" required maxLength={120} value={form.college} onChange={setField} className={inputClass} /></label>
                <label className="block text-sm font-semibold">{text("القسم", "Department")}<input name="department" maxLength={120} value={form.department} onChange={setField} className={inputClass} /></label>
              </div>
            )}
            {selectedRole === "mentor" && (
              <>
                <label className="block text-sm font-semibold">{text("المؤهلات والخبرات", "Qualifications and experience")}<textarea name="qualifications" required minLength={3} maxLength={2000} value={form.qualifications} onChange={setField} className={inputClass} rows={4} /></label>
                <label className="block text-sm font-semibold">{text("جهة العمل (اختياري)", "Employer (optional)")}<input name="employer" maxLength={160} value={form.employer} onChange={setField} className={inputClass} /></label>
              </>
            )}
            {selectedRole === "company" && (
              <>
                <label className="block text-sm font-semibold">{text("اسم الشركة", "Company name")}<input name="companyName" required maxLength={160} value={form.companyName} onChange={setField} className={inputClass} /></label>
                <label className="block text-sm font-semibold">{text("الموقع الإلكتروني (اختياري)", "Website (optional)")}<input name="website" type="url" maxLength={2000} value={form.website} onChange={setField} className={inputClass} placeholder="https://" /></label>
              </>
            )}
            <label className="block text-sm font-semibold">{text("كلمة المرور", "Password")}<input name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={form.password} onChange={setField} className={inputClass} /></label>
            <label className="block text-sm font-semibold">{text("تأكيد كلمة المرور", "Confirm password")}<input name="confirmPassword" type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={form.confirmPassword} onChange={setField} className={inputClass} /></label>
            {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            {canResend && <button type="button" disabled={busy} onClick={resendVerification} className="font-semibold text-blue-700 underline disabled:opacity-50">{text("إعادة إرسال رسالة التحقق", "Resend verification email")}</button>}
            {message && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
            <button type="submit" disabled={busy} className="w-full rounded-xl bg-gradient-to-r from-[#0a43c5] to-[#0736a6] px-5 py-4 font-bold text-white shadow-lg disabled:cursor-not-allowed disabled:opacity-60">
              {busy ? text("جارٍ الإرسال...", "Submitting...") : text("إنشاء الحساب", "Create account")}
            </button>
              </form>
            )}
            {selectedRole !== "college_admin" && (
              <section className="register-provider-section mt-7 border-t border-slate-200 pt-6" aria-label={text("التسجيل عبر مزود خارجي", "Register with an identity provider")}>
                <p className="text-center text-sm font-semibold text-slate-500">{text("أو أنشئ حسابك باستخدام", "Or create your account with")}</p>
                <p className="mt-2 text-center text-xs leading-5 text-slate-500">{text("اختر الدور وأكمل بياناته المطلوبة أولًا. ستُرسل رسالة تحقق من النظام إلى البريد الذي يؤكده مزود الهوية.", "Choose a role and complete its required profile fields first. The portal will email a verification link to the address returned by the identity provider.")}</p>
                <div className="mt-4 grid gap-2 sm:grid-cols-3">
                  {[
                    { id: "microsoft", label: "Microsoft" },
                    { id: "github", label: "GitHub" },
                    { id: "google", label: "Google" },
                  ].map(({ id, label }) => (
                    <button
                      key={id}
                      type="button"
                      disabled={busy || !providerConfiguration[id] || !providerConfiguration.emailVerification}
                      onClick={() => registerWithProvider(id)}
                      title={!providerConfiguration[id]
                        ? text("يتطلب إعداد OAuth لهذا المزوّد على الخادم", "This provider must be configured on the backend")
                        : !providerConfiguration.emailVerification
                          ? text("يتطلب إعداد SMTP لإرسال رابط التحقق", "SMTP must be configured to send the verification link")
                          : ""}
                      className="register-provider-button inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-900 px-4 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
                    >
                      <AuthProviderIcon provider={id} />
                      {label}
                    </button>
                  ))}
                </div>
                {!providerConfiguration.google && !providerConfiguration.github && !providerConfiguration.microsoft && (
                  <p className="mt-3 text-center text-xs text-amber-700">{text("تسجيل OAuth غير متاح حتى يضيف مالك الخادم مفاتيح التطبيقات إلى ملف البيئة.", "OAuth registration is unavailable until the server owner adds the provider application credentials to the environment.")}</p>
                )}
                {(providerConfiguration.google || providerConfiguration.github || providerConfiguration.microsoft) && !providerConfiguration.emailVerification && (
                  <p className="mt-3 text-center text-xs text-amber-700">{text("أكمل إعداد SMTP على الخادم لإرسال رابط تحقق الحساب قبل تفعيل تسجيل OAuth.", "Configure SMTP on the backend to send account verification links before enabling OAuth registration.")}</p>
                )}
              </section>
            )}
          </>
        )}
      </div>
      </section>
      </main>
    </div>
  );
}
