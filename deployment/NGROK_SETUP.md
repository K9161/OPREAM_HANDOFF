# OPREAM — ngrok Setup

ngrok is a temporary tunnel, not permanent hosting. The public URL can change between sessions unless a reserved domain is configured.

## Install

Download ngrok for Windows from the official distribution or install it from a trusted package manager.

Create an ngrok account, copy the personal authentication token, and run:

```powershell
ngrok config add-authtoken YOUR_NGROK_TOKEN
```

Never commit `YOUR_NGROK_TOKEN` or the generated `.ngrok` credentials file.

## Expose the backend

Start the backend first:

```powershell
Set-Location C:\OPREAM\backend
npm.cmd start
```

In another terminal:

```powershell
ngrok http http://127.0.0.1:5000
```

Copy the HTTPS forwarding URL shown by ngrok. It may look like `https://temporary-name.ngrok-free.app`.

## Update the frontend

Create or update `frontend/.env`:

```text
VITE_API_BASE_URL=https://temporary-name.ngrok-free.app
```

Rebuild and serve the frontend:

```powershell
Set-Location C:\OPREAM\frontend
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4173
```

## CORS

Add the frontend origin to `backend/.env`:

```text
CORS_ORIGINS=http://127.0.0.1:4173
```

If the frontend is hosted on another public URL, add that exact origin.

### Browser cookie note

The backend uses HttpOnly cookies for browser sessions. If the frontend and ngrok API are on different sites, configure the backend `.env` with:

```text
NODE_ENV=production
COOKIE_SAME_SITE=none
```

`SameSite=None` requires `Secure`, so the API must be accessed over HTTPS. Some browsers may block third-party cookies even with this setting. For reliable browser login, host the frontend and API on the same site or put them behind a same-site reverse proxy. CORS configuration alone does not override cookie policy.

## إعداد مصادقة البريد وOAuth وPasskeys

- اجعل `FRONTEND_BASE_URL` عنوان واجهة المستخدم الذي يفتحه المستخدم، و`CORS_ORIGINS` الـ Origin نفسه دون مسار.
- اجعل `OAUTH_CALLBACK_BASE_URL` عنوان Backend العام الذي أنشأه ngrok. أضف لكل موفر عنوان Callback مطابقًا تمامًا، مثل `https://example.ngrok-free.app/api/auth/oauth/google/callback` في إعدادات تطبيق OAuth.
- رابط ngrok قد يتغير عند إعادة تشغيل النفق؛ عند تغيّره حدّث `OAUTH_CALLBACK_BASE_URL` وعناوين Callback المسجلة لدى المزود، وأعد بناء الواجهة إذا تغيّر `VITE_API_BASE_URL`.
- يتطلب تسجيل الحسابات والتحقق واستعادة كلمة المرور SMTP حقيقيًا. الحساب الجديد يبقى غير نشط حتى التحقق.
- Passkeys تتطلب HTTPS. للواجهة على `localhost:5173` اضبط `WEBAUTHN_RP_ID=localhost` و`WEBAUTHN_ORIGINS=http://localhost:5173`. إذا كانت الواجهة عامة عبر HTTPS، استخدم نطاقها في المتغيرين وفق WebAuthn.

## Verify

Open in a browser:

```text
https://temporary-name.ngrok-free.app/health
```

Then verify login and CRUD operations. The health endpoint alone does not prove browser authentication works. Public ngrok access is currently **NOT TESTED**; the instructions are **READY FOR HANDOFF**. Do not describe the tunnel as permanent hosting.

إعداد ونجاح ngrok أو مزود البريد أو OAuth أو Passkeys خارج بيئة إعداد الحزمة ما زال **NOT TESTED** حتى يجريها مالك الخادم فعليًا.
