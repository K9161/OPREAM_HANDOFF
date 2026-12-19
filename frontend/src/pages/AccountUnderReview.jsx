import { Link } from "react-router-dom";

export default function AccountUnderReview() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50 px-6 text-center text-slate-900 dark:bg-slate-950 dark:text-white">
      <section className="max-w-xl rounded-2xl border border-slate-200 bg-white p-8 shadow-2xl dark:border-white/10 dark:bg-white/5">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-amber-400/15 text-2xl text-amber-300" aria-hidden="true">
          ⏳
        </div>
        <h1 className="text-2xl font-bold">الطلب قيد المراجعة</h1>
        <p className="mt-3 text-slate-300">
          <span className="text-slate-600 dark:text-slate-300">تم التحقق من بريدك الإلكتروني. سيصبح بإمكانك تسجيل الدخول بعد اعتماد الحساب من مسؤول الكلية.</span>
        </p>
        <h2 className="mt-7 text-xl font-semibold">Account Under Review</h2>
        <p className="mt-2 text-slate-300">
          <span className="text-slate-600 dark:text-slate-300">Your email is verified. You can sign in once a college administrator approves your account.</span>
        </p>
        <Link className="mt-7 inline-flex rounded-lg bg-cyan-500 px-5 py-2.5 font-semibold text-slate-950 hover:bg-cyan-400" to="/login">
          العودة لتسجيل الدخول · Back to login
        </Link>
      </section>
    </main>
  );
}
