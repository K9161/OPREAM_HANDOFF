# OPREAM — Environment Setup

## Backend environment

| Variable | Purpose | Example |
|---|---|---|
| `PORT` | Backend listening port | `5000` |
| `HOST` | Listening interface | `0.0.0.0` |
| `DATABASE_PATH` | Persistent SQLite path | `C:/OPREAM/backend/database/opream.sqlite` |
| `JWT_SECRET` | Access/refresh token signing secret | Long random value |
| `JWT_ACCESS_EXPIRES` | Access token lifetime | `15m` |
| `JWT_REFRESH_EXPIRES` | Refresh token lifetime | `7d` |
| `CORS_ORIGINS` | Exact allowed frontend origins | `http://127.0.0.1:4173` |
| `COOKIE_SAME_SITE` | Cookie policy (`lax`, `strict`, or `none`) | `lax` for same-site; `none` requires HTTPS |
| `NODE_ENV` | Runtime environment | `production` for deployed HTTPS services |
| `SEED_ADMIN_EMAIL` | Controlled admin seed email | Set by owner |
| `SEED_ADMIN_PASSWORD` | Controlled admin seed password | Set by owner, never commit |
| `SMTP_HOST` | SMTP server used for password-reset email | Provider host |
| `SMTP_PORT` | SMTP port (465 for implicit TLS, commonly 587 for STARTTLS) | `587` |
| `SMTP_USER` | SMTP account username | Set by owner |
| `SMTP_PASSWORD` | SMTP account password or app-specific password | Set by owner, never commit |
| `SMTP_FROM` | Verified sender address | `no-reply@example.edu` |
| `FRONTEND_BASE_URL` | Frontend origin used to construct reset links | `https://portal.example.edu` |
| `OAUTH_CALLBACK_BASE_URL` | Public backend origin used by provider callbacks | `https://api.example.edu` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google OAuth application credentials | Configure outside source control |
| `MICROSOFT_CLIENT_ID` / `MICROSOFT_CLIENT_SECRET` | Microsoft Entra application credentials | Configure outside source control |
| `MICROSOFT_TENANT_ID` | Tenant ID or `common` for multi-tenant sign-in | `common` |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | GitHub OAuth application credentials | Configure outside source control |
| `WEBAUTHN_RP_ID` | Frontend relying-party domain (no scheme or port) | `portal.example.edu` |
| `WEBAUTHN_RP_NAME` | Human-readable passkey service name | `RISE Portal` |
| `WEBAUTHN_ORIGINS` | Comma-separated exact browser origins | `https://portal.example.edu` |

Generate a secret with Node.js:

```powershell
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$bytes = New-Object byte[] 48
$rng.GetBytes($bytes)
[Convert]::ToBase64String($bytes)
$rng.Dispose()
```

Do not put this output in chat or source control.

Password reset stays unavailable until all SMTP and frontend URL variables are configured. The backend verifies SMTP connectivity before issuing reset links. No SMTP credentials are included in this project.

## إعدادات المصادقة الإضافية

- تسجيل الحسابات العامة يقتصر على `student` و`mentor` و`company`، ولا يمكن اختيار دور `college_admin` من نموذج التسجيل.
- يجب إعداد SMTP (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`) حتى تصل رسائل تفعيل الحسابات واستعادة كلمة المرور ودعوات مسؤولي الكلية. لا يُفعّل الحساب قبل استخدام رابط التحقق.
- سجّل عنوان العودة الدقيق لكل مزود OAuth بصيغة `https://API_HOST/api/auth/oauth/google/callback` أو `/microsoft/callback` أو `/github/callback`. اجعل `OAUTH_CALLBACK_BASE_URL` هو أصل الـ Backend العام. تتاح أزرار إنشاء الحساب بعد ضبط Client ID وSecret وSMTP؛ يلزم اختيار الدور واستكمال ملفه، وتبقى الحسابات غير مفعّلة حتى استخدام رابط SMTP. التسجيل الاجتماعي العام لا ينشئ `college_admin`.
- WebAuthn يعمل على HTTPS أو `localhost` فقط. `WEBAUTHN_RP_ID` هو نطاق الواجهة دون مخطط أو منفذ، و`WEBAUTHN_ORIGINS` قائمة Origins مطابقة حرفيًا للواجهة.
- دعوة مسؤول الكلية تتطلب مستخدمًا مخولًا بصلاحية `college.permissions.manage`؛ تُرسل الدعوة إلى البريد المحدد وتنتهي بعد 48 ساعة.
- لا تضع أسرار OAuth أو SMTP أو JWT في متغيرات `VITE_*` أو كود الواجهة.

## Frontend environment

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | Backend origin without a trailing slash |

Example:

```text
VITE_API_BASE_URL=https://temporary-name.ngrok-free.app
```

Rebuild after changing this variable.
