# دليل نشر وتسليم OPREAM / RISE

## حدود المسؤولية

المشروع مُعد للتسليم. لا يتم النشر على خادم لا يملكه المطور أو لا يملك صلاحية عليه. النشر الإنتاجي والتحقق من الإنترنت مسؤولية مالك الخادم؛ الحالة الحالية **NOT TESTED**.

## المتطلبات

- Node.js ‏22.13 أو أحدث وnpm.
- مساحة تخزين دائمة لقاعدة SQLite والنسخ الاحتياطية.
- إعدادات SMTP لإرسال التحقق والاستعادة والدعوات.
- HTTPS وReverse Proxy للنشر العام.

## تثبيت وتشغيل

بعد فك الأرشيف:

```powershell
Set-Location C:\OPREAM\backend
Copy-Item .env.example .env
npm.cmd install
npm.cmd run migrate
```

أنشئ `JWT_SECRET` جديدًا، واضبط قاعدة البيانات وCORS وSMTP ومتغيرات مسؤول الكلية. بعد ضبط بيانات Seed المملوكة للخادم:

```powershell
npm.cmd run seed
npm.cmd start
```

في نافذة ثانية:

```powershell
Set-Location C:\OPREAM\frontend
Copy-Item .env.example .env
npm.cmd install
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

استضف `frontend/dist` على خادم ويب يدعم SPA، ووجّه `/api` إلى Backend. لا تستخدم `vite preview` كخادم إنتاج.

## اختبار من جهاز آخر على شبكة خاصة

الخادمان يستمعان إلى الشبكة. استخدم عنوان IP لجهاز التشغيل مع المنفذ 5173 من الجهاز الآخر. أضف أصل الواجهة المطابق إلى `CORS_ORIGINS`، واسمح بالمنفذين محليًا في جدار الحماية للشبكة الخاصة فقط. تتصل الواجهة افتراضيًا بالـAPI على اسم المضيف نفسه والمنفذ 5000.

لا تفتح منافذ التطوير للعامة. لاختبار خارجي استخدم إعدادًا مؤقتًا آمنًا أو staging عبر HTTPS.

## CORS والكوكيز

ضع Origins دقيقة ومفصولة بفواصل في `CORS_ORIGINS`، دون wildcard. عند فصل النطاقات في الإنتاج يلزم HTTPS وإعداد `COOKIE_SAME_SITE` وفق بنية النطاقات؛ نفس الموقع أو Reverse Proxy من نفس النطاق مفضل لتوافق الكوكيز.

## حالة التحقق

- Backend tests: **PASS (7)**.
- Frontend tests: **PASS (44)**؛ lint والبناء **PASS** مع تحذير bundle غير مانع.
- SMTP/OAuth/WebAuthn في الإنتاج، النشر، والوصول العام عبر ngrok: **NOT TESTED**.
- الحزمة والوثائق: **READY FOR HANDOFF**.

لخطوات أكثر تفصيلًا راجع [تسليم مسؤول الخادم](./HANDOVER_TO_SERVER_OWNER.md)، [إعداد البيئة](./ENVIRONMENT_SETUP.md)، و[إعداد الشبكة والخادم](./SERVER_SETUP.md).
