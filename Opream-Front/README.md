# واجهة OPREAM / RISE

واجهة React 19 وVite تدعم العربية والإنجليزية وRTL/LTR، وتتصل بخادم Backend عبر REST API وملفات تعريف الارتباط الآمنة.

## المتطلبات

- Node.js ‏22.13 أو أحدث.
- npm.
- Backend يعمل على المنفذ 5000 للوظائف المعتمدة على API.

## التثبيت والتشغيل

```powershell
Copy-Item .env.example .env
npm.cmd install
npm.cmd run dev
```

يشغّل Vite الواجهة على الشبكة المحلية. افتراضيًا تستخدم الواجهة اسم المضيف في عنوان المتصفح وتتصل بـBackend على المنفذ `5000`؛ لذلك عند اختبارها من جهاز آخر استخدم عنوان IP للخادم في الرابط، وأضف أصل الواجهة نفسه إلى `CORS_ORIGINS` في Backend.

إذا كان API على مضيف أو منفذ مختلف، عيّن `VITE_API_BASE_URL` في `.env` ثم أعد تشغيل الخادم أو أعد بناء الواجهة. لا تضع أسرارًا في متغيرات `VITE_*` لأنها تصبح متاحة في ملفات المتصفح.

## البناء والتحقق

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd run preview -- --port 4173
```

ينشئ البناء مجلد `dist`. معاينة Vite ليست بديلًا عن خادم إنتاج؛ استخدم استضافة HTTPS تدعم SPA ووجّه طلبات `/api` إلى Backend وفق [دليل النشر](../deployment/HANDOVER_TO_SERVER_OWNER.md).

## ملاحظات

- لا يتضمن المشروع ملف `.env` الحقيقي أو أسرارًا.
- إعدادات OAuth والبريد خدمات خارجية وتتطلب تهيئة مستقلة في Backend.
- بعض وحدات النظام تعتمد على بيانات أولية أو وظائف لا تزال بحاجة تحقق تكاملي؛ راجع [تقارير التحقق](../documentation/README.md).

## Deploy on Vercel

1. Push this folder to GitHub (`.env` is git-ignored; use `.env.example` as a template).
2. Vercel -> Add New Project -> import the repo. Framework: Vite (detected automatically), Node 20.19+.
3. Environment Variables -> `VITE_API_BASE_URL` = `https://opream-production.up.railway.app` (no trailing slash), then Deploy.
4. On Railway (backend) set `CORS_ORIGINS` and `APP_URL` to the Vercel URL (e.g. `https://your-app.vercel.app`), without a trailing slash.

`vercel.json` rewrites every route to `index.html` so React Router pages work after refresh.
