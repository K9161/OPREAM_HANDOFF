# OPREAM — Backend Audit

Status: Phase 4 implementation checkpoint
Verification date: 2026-12-02

## Technology

- Runtime: Node.js 26
- HTTP server: Express 5
- Persistent local database: SQLite through `node:sqlite`
- Authentication: JWT access and refresh tokens
- Browser session: HttpOnly access/refresh cookies with refresh rotation
- Authorization: database-backed role permissions (RBAC)
- Password hashing: bcrypt
- CORS: configurable through `CORS_ORIGINS`
- Environment configuration: `.env`

## Implemented backend areas

### Authentication

- `POST /api/auth/login`
- `POST /api/auth/refresh`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- Role and permission listing and updates protected by the administrator permission

### Seasons

- List, get, create, update, and publish seasons.

### Students

- List/search/paginate, create, get, update, eligibility change, archive, and bulk import.

### Companies and opportunities

- Create/list companies.
- Create/list/get/update/publish opportunities.

### Applications

- Student application submission.
- Application list with role-dependent visibility.

### Placements

- Create placements.
- List placements.
- Approve and reject placements.
- Placement attendance and task listing support.

### Exams

- Create/list/get exams.
- Create exam questions.
- Student-facing questions omit answer keys.

### Tasks

- Create tasks for placements.
- List placement tasks.

### Notifications

- Read notifications.
- Mark a notification read.

## Database

Core migrations include:

- Users and refresh tokens
- Students and eligibility history
- Seasons
- Companies
- Opportunities
- Applications
- Placements
- Exams and exam questions
- Interview stages
- Training sessions and attendance
- Tasks and task submissions
- Evaluations
- Certificates
- Notifications
- Audit logs

Foreign key enforcement is enabled and indexes cover student identities, applications, and notifications.

## Verification results

| Check | Result |
|---|---|
| Migrations | PASS |
| Database seed | PASS |
| Health endpoint | PASS |
| Admin login | PASS |
| Student login | PASS |
| `/api/auth/me` | PASS |
| Student create | PASS |
| Student fetch | PASS |
| Eligibility update | PASS |
| Student access denied for college student list | PASS |
| Cookie-based browser session | PASS — login cookie and `/api/auth/me` verified |
| RBAC update and self-edit restriction | PASS — role update and protected admin role verified |
| Permission denial and persistence | PASS — student API denied after permission removal, including after restart |
| SQLite persistence after backend restart | PASS |
| Migration unit tests | PASS |
| All 154 Postman endpoints | NOT TESTED — not all endpoint families have source implementations |
| Public ngrok access | NOT TESTED |

## Security controls present

- bcrypt password hashing
- JWT access and refresh tokens
- Refresh-token hashing and revocation
- Role authorization middleware
- Database-backed permission middleware and audited permission changes
- 14-digit National ID validation
- Student import limits
- Eligibility reason requirement
- Foreign-key enforcement
- CORS origin allowlist
- Configurable secrets and database path

## Remaining backend gaps

- Password reset implementation is not fully completed.
- Full interview, team, material, report, evaluation, final-project, certificate, chat, announcement, export, KPI, and audit endpoint families from Postman remain to be completed.
- Full 154-request Postman contract verification is pending.
- Company/mentor resource-level ownership and all endpoint permission mappings need further verification.
- Production database backup and recovery procedures remain deployment responsibilities.
