# رفع Opream Backend على Railway

## 1) قاعدة البيانات: MongoDB Atlas (مجاني)
لازم Atlas (مش Railway MongoDB) لأن استيراد الطلاب بيحتاج Replica Set وده بيشتغل في Atlas.
1. اعمل حساب على mongodb.com/atlas وأنشئ Cluster مجاني (M0).
2. Database Access -> Add User (اسم + باسورد، حروف وأرقام بس أسهل).
3. Network Access -> Add IP Address -> Allow access from anywhere (0.0.0.0/0).
4. Connect -> Drivers -> انسخ الرابط (mongodb+srv://...) وحط اسم الداتابيز opream قبل علامة ? .

## 2) ارفع الكود على GitHub
Railway بياخد الكود من GitHub. من جوه فولدر المشروع:
    git init
    git add .
    git commit -m "opream backend"
    git branch -M main
    git remote add origin https://github.com/USERNAME/opream-backend.git
    git push -u origin main
(اعمل الـ repo Private. ملف .env مش هيترفع وده المطلوب.)

## 3) Railway
1. railway.com -> New Project -> Deploy from GitHub repo -> اختار الـ repo.
2. Service -> Variables -> Raw Editor -> الصق محتوى railway-variables.txt -> غيّر السطور اللي فيها YOUR_ -> Update Variables.
   (لا تضيف PORT، Railway بيحطه لوحده)
3. Settings -> Networking -> Generate Domain. انسخ الرابط وحطه في PUBLIC_BASE_URL.
4. Volume: اضغط Add -> Volume -> Mount Path = /data (للملفات المرفوعة، من غيره بتتمسح مع كل Deploy).
5. استنى الـ Deploy يخلص. افتح  https://رابطك.up.railway.app/health  لازم يرجع {"ok":true}.

## 4) الفرونت
- اعمل build للفرونت وفي ملف .env حط:   VITE_API_BASE_URL=https://رابطك.up.railway.app
- ارجع Railway وحط رابط الفرونت في CORS_ORIGINS و APP_URL.
- الدخول بحساب الأدمن اللي كتبته في ADMIN_ACCOUNT / ADMIN_PASSWORD.

## ملاحظات
- الإيميل (SMTP_URL) مطلوب في production: من غيره إنشاء حسابات الدعوة ونسيت الباسورد بيفشلوا.
- البيانات التجريبية (طلاب/منتور) اختيارية ومش لازم على السيرفر الحقيقي. لو عايزها: على جهازك حط MONGO_URI بتاع Atlas في .env ونفّذ  npm install  ثم  npm run seed
- لو الفرونت على دومين تاني، الكوكيز بتشتغل بـ SameSite=None (متظبطة). متصفح Safari ممكن يحجب كوكيز الطرف التالت، والحل إن الفرونت والباك يبقوا تحت نفس الدومين الرئيسي وتحط COOKIE_SAMESITE=Lax.
