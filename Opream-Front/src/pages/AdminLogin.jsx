import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { loginRequest } from "../services/apiClient";
import { normalizeRole } from "../services/authRoles";

const ADMIN_ROLES = new Set(["admin", "super_admin", "college_admin", "college"]);

export default function AdminLogin({ saveUserData }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await loginRequest(email.trim().toLowerCase(), password);
      const profile = response.user || response.profile || response.data?.user || null;
      const role = normalizeRole(profile?.role || profile?.user?.role);

      if (!profile) throw new Error("The server did not return an account profile.");
      if (!ADMIN_ROLES.has(role)) throw new Error("This account is not authorized for administrative access.");

      if (profile) localStorage.setItem("opream_user", JSON.stringify(profile));

      await saveUserData();
      const requested = searchParams.get("returnUrl");
      navigate(requested?.startsWith("/") && !requested.startsWith("//") ? requested : "/import-students", { replace: true });
    } catch (requestError) {
      setError(requestError.status === 423
        ? "Account locked. Try again after 15 minutes."
        : requestError.status === 429
          ? "Too many attempts. Please wait before trying again."
          : requestError.message || "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main dir="ltr" className="min-h-screen bg-slate-950 px-3 py-4 text-slate-900 sm:px-4 sm:py-8">
      <section className="mx-auto grid min-h-[calc(100vh-2rem)] max-w-5xl sm:min-h-[calc(100vh-4rem)] overflow-hidden rounded-3xl bg-white shadow-2xl lg:grid-cols-[1.05fr_0.95fr]">
        <div className="hidden flex-col justify-between bg-[linear-gradient(145deg,#071a3d,#0b4bd4)] p-10 text-white lg:flex">
          <div className="flex items-center gap-3">
            <ShieldCheck size={26} />
            <span className="text-sm font-bold uppercase tracking-[0.24em]">OPREAM</span>
          </div>
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.28em] text-blue-200">Administration</p>
            <h1 className="max-w-md text-4xl font-bold leading-tight">Secure control center</h1>
          </div>
          <p className="text-sm text-blue-100">Administrative access is verified by the backend.</p>
        </div>

        <div className="flex items-center p-5 sm:p-12">
          <form onSubmit={handleSubmit} className="w-full" noValidate>
            <div className="mb-6 flex items-center gap-2 text-slate-900 lg:hidden">
              <ShieldCheck size={22} className="text-blue-700" />
              <span className="text-sm font-bold uppercase tracking-[0.2em]">OPREAM</span>
            </div>
            <div className="mb-8">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-700">Admin portal</p>
              <h2 className="mt-2 text-3xl font-bold">Sign in</h2>
            </div>

            <label className="mb-5 block">
              <span className="mb-2 block text-sm font-semibold">Email or username</span>
              <span className="flex items-center rounded-xl border border-slate-300 bg-white px-3 focus-within:border-blue-600 focus-within:ring-4 focus-within:ring-blue-50">
                <Mail size={18} className="text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  autoComplete="username"
                  className="min-h-12 w-full border-0 bg-transparent px-3 text-sm outline-none"
                />
              </span>
            </label>

            <label className="mb-6 block">
              <span className="mb-2 block text-sm font-semibold">Password</span>
              <span className="flex items-center rounded-xl border border-slate-300 bg-white px-3 focus-within:border-blue-600 focus-within:ring-4 focus-within:ring-blue-50">
                <LockKeyhole size={18} className="text-slate-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  minLength={8}
                  autoComplete="current-password"
                  className="min-h-12 w-full border-0 bg-transparent px-3 text-sm outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>

            {error && <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}

            <button
              type="submit"
              disabled={loading || !email.trim() || password.length < 8}
              className="min-h-12 w-full rounded-xl bg-slate-950 px-5 text-sm font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Sign in to administration"}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
