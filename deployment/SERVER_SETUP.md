# OPREAM — Server Setup

## 1. Create directories

```powershell
New-Item -ItemType Directory -Path C:\OPREAM -Force
New-Item -ItemType Directory -Path C:\OPREAM\backend\database -Force
```

Extract the handoff archive under `C:\OPREAM`.

## 2. Install Node.js

Install Node.js 22.13 or newer (required for `node:sqlite`). Verify:

```powershell
node --version
npm --version
```

## 3. Configure backend

Copy `.env.example` to `.env`. Set:

- `PORT`
- `HOST`
- `DATABASE_PATH`
- `JWT_SECRET`
- `JWT_ACCESS_EXPIRES`
- `JWT_REFRESH_EXPIRES`
- `CORS_ORIGINS`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`
- `FRONTEND_BASE_URL` (must use HTTPS in production)
- Seed account variables only for controlled seeding

Password recovery requires a working authenticated SMTP service. Configure the sender address with the mail provider before offering account recovery.

## 4. Install and migrate

```powershell
Set-Location C:\OPREAM\backend
npm.cmd install
npm.cmd run migrate
npm.cmd run seed
npm.cmd start
```

## 5. Configure frontend

Copy `.env.example` to `.env`, set `VITE_API_BASE_URL`, install, and build.

## 6. Windows service option

For permanent hosting, use a Windows service manager or process manager of your choice. Keep the ngrok process separate. Never run ngrok alone as the production server.

## 7. Logs

Capture backend stdout/stderr and the process manager logs. Review restart history, CORS failures, JWT failures, database lock errors, and migration failures.
