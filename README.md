<<<<<<< HEAD
# منصة OPREAM / RISE

حزمة تسليم كاملة تضم تطبيق الواجهة، وواجهة API والخادم، ومخطط قاعدة البيانات، والوثائق، ورسومات قاعدة البيانات، ومجموعة Postman. بنية الحزمة المقترحة:

```text
OPREAM/
├── frontend/       # React + Vite
├── backend/        # Node.js + Express + REST API
├── database/       # شرح SQLite ورسومات المخطط
├── deployment/     # إعداد وتشغيل وتسليم الخادم
├── documentation/  # تقارير المشروع والأمان والاختبارات
└── postman/        # مجموعة طلبات API
```

## المتطلبات

- Node.js ‏22.13 أو أحدث (يلزم دعم `node:sqlite`).
- npm.
- Windows أو Linux أو macOS.
- اتصال إنترنت أول مرة لتثبيت الحزم.
- SMTP حقيقي مطلوب للتحقق بالبريد واستعادة كلمة المرور.

## تشغيل محلي سريع

افتح نافذتي Terminal من مجلد المشروع.

### 1. إعداد الخادم وقاعدة البيانات

```powershell
Set-Location .\backend
Copy-Item .env.example .env
npm.cmd install
npm.cmd run migrate
```

حرر `backend/.env` وأنشئ `JWT_SECRET` عشوائيًا بطول 32 حرفًا على الأقل. عيّن بريد مسؤول الكلية وكلمة مرور قوية قبل إنشاء المسؤول الأول، مثل `SEED_ADMIN_EMAIL` و`SEED_ADMIN_PASSWORD`. لا تستخدم كلمات مرور المثال كما هي.

لتوليد سر عشوائي محليًا، نفّذ الأمر التالي ثم ضع الناتج في `JWT_SECRET` داخل `backend/.env`:

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

```powershell
npm.cmd run seed
npm.cmd run dev
```

يفتح الخادم افتراضيًا على المنفذ `5000`. افحصه من نفس الجهاز على `http://127.0.0.1:5000/health`.

### 2. تشغيل الواجهة

في نافذة ثانية:

```powershell
Set-Location .\frontend
Copy-Item .env.example .env
npm.cmd install
npm.cmd run dev
```

افتح العنوان الذي يعرضه Vite، عادةً `http://localhost:5173`.

### التجربة من جهاز آخر على الشبكة المحلية

الخادم والواجهة يستمعان إلى واجهات الشبكة. اعرف عنوان IP الخاص بجهاز تشغيل الخادم ثم افتح `http://<SERVER-IP>:5173` من الجهاز الآخر. في `backend/.env` أضف أصل الواجهة الفعلي إلى `CORS_ORIGINS`، مثل `http://192.168.1.20:5173`، ثم أعد تشغيل Backend. يسمح إعداد الواجهة الافتراضي باستخدام اسم المضيف نفسه للاتصال بـAPI على المنفذ `5000`.

هذه طريقة تطوير على شبكة موثوقة فقط، وليست نشرًا إنتاجيًا. لا تفتح المنافذ على الإنترنت العام؛ استخدم HTTPS وReverse Proxy وجدارًا ناريًا مضبوطًا للنشر. راجع [دليل التسليم والنشر](./deployment/HANDOVER_TO_SERVER_OWNER.md).

## الأقسام والوثائق

- [دليل Frontend](./frontend/README.md)
- [دليل Backend](./backend/README.md)
- [دليل قاعدة البيانات](./database/README.md)
- [إعداد النشر والخادم](./deployment/README.md)
- [تقرير الأمان وحدود المراجعة](./SECURITY_REPORT.md)
- [تقارير المشروع والاختبارات](./documentation/README.md)
- [دليل Postman](./postman/README.md)
- [مجموعة Postman](./postman/Opream-Backend.postman_collection.json)

## بيانات التجربة

للتجربة على قاعدة جديدة وفارغة فقط، شغّل:

```powershell
Set-Location .\backend
npm.cmd run seed:demo
```

ينشئ الأمر حسابًا لكل دور وملفاتًا تجريبية مرتبطة به. يرفض التشغيل في `NODE_ENV=production` أو إذا كانت قاعدة البيانات تحتوي مستخدمين. **الحسابات وكلمات المرور التالية تجريبية وعامة، وليست آمنة للإنتاج؛ استخدمها محليًا فقط ولا تنشرها على إنترنت أو تخزن بيانات حقيقية في هذه القاعدة.**

| الدور | البريد | اسم المستخدم | كلمة المرور |
|---|---|---|---|
| طالب | `student.demo@example.com` | `student.demo` | `StudentDemo!2026` |
| مسؤول الكلية | `admin.demo@example.com` | `admin.demo` | `AdminDemo!2026` |
| مرشد | `mentor.demo@example.com` | `mentor.demo` | `MentorDemo!2026` |
| شركة | `company.demo@example.com` | `company.demo` | `CompanyDemo!2026` |

لا تحتاج هذه الحسابات التوضيحية إلى SMTP. عند مشاركة الحزمة، يستطيع المستلم تثبيت المشروع وإنشاء قاعدة فارغة ثم تشغيل `seed:demo` لتجربة التطبيق على جهازه. إرسال ZIP وحده لا ينشئ رابطًا عامًا ولا يسمح لك أو للآخرين بالوصول إلى نسخة تعمل على جهازك؛ للوصول العام يلزم استضافة وإعداد شبكة/HTTPS منفصلان.

## نتائج التحقق

- اختبارات Backend: **PASS** (7 اختبارات عند آخر تشغيل).
- Frontend lint: **PASS**.
- Frontend production build: **PASS**، مع تحذير Vite غير مانع عن حجم JavaScript المجمّع.
- إرسال البريد الحقيقي وتكامل OAuth والنشر العام: **NOT TESTED**، ويتطلب إعدادات المالك.
- حالة الحزمة: **READY FOR HANDOFF**؛ ليست شهادة تحقق إنتاجية أو تدقيق اختراق.
=======
# opream-web-
>>>>>>> opream-web/main
