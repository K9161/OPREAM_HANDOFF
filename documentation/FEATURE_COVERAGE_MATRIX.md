# OPREAM — Feature Coverage Matrix

Status: Phase 6 assessment
Verification date: 2026-12-02

The status values describe the implementation visible in the supplied and created project sources.

| Module | Frontend | Backend | Database | Integration | Status |
|---|---|---|---|---|---|
| M01 Authentication | Bilingual login/registration/verification, animated role picker, OAuth registration controls, and passkey management | Registration, verified-email activation, admin invitations, login/logout/refresh, reset, configured OAuth registration/sign-in and WebAuthn APIs | User/profile records, hashed one-time tokens, encrypted one-time OAuth signup state, OAuth identities, passkey credentials, auth logs | Backend tests verify validation and OAuth state creation; real SMTP/provider/browser passkey flows require owner configuration | PARTIAL |
| M02 Student profiles | Student management and detail screens exist | Core student CRUD/import/eligibility implemented | `students`, `eligibility_history` | List/create/eligibility now wait for API success; broader module flow remains partial | PARTIAL |
| M03 Training seasons | Training seasons screen exists | Core season CRUD/publish implemented | `seasons` | Not fully frontend-connected | PARTIAL |
| M04 Companies/contracts | Company screen connected to API | Create/list and audited status transitions implemented | `companies` | Local integration tests cover status transitions and role denial; contract lifecycle incomplete | PARTIAL |
| M05 Branches/mentors | College mentor management screen is API-connected; company branch screen exists | College mentor list/status endpoints exist | Mentor identities use `users`; placement assignment uses `placement_mentors` | Mentor management APIs exist; company branch lifecycle remains incomplete | PARTIAL |
| M06 Opportunities/tracks | Opportunity screens exist | Core opportunity CRUD/publish implemented | `opportunities` | Not fully frontend-connected | PARTIAL |
| M07 Applications | Application screen exists | Student submit/list implemented | `applications` | Static data still present on frontend | PARTIAL |
| M08 Exams/question bank | Exams and taking screens exist | Exam/question create/get implemented | `exams`, `exam_questions` | Answer submission/grading incomplete | PARTIAL |
| M09 Interviews | Interview screens exist | Interview stage table exists, routes incomplete | `interview_stages` | Not frontend-connected | NOT TESTED |
| M10 Admission/waitlist | Related screens exist | Placement/application logic partial | Applications and placements | State machine incomplete | NOT TESTED |
| M11 Placements | Placement screens exist | Create/approve/reject/list implemented | `placements` | Not fully frontend-connected | PARTIAL |
| M12 Schedules/sessions | Schedule screens exist | Session table and server routes incomplete | `training_sessions` | Static/demo | NOT TESTED |
| M13 Attendance/QR | Attendance screen exists | Attendance table and read route exist | `attendance` | QR/GPS and check-in logic incomplete | NOT TESTED |
| M14 Training materials | Company/material screens exist | Material endpoints absent | No materials table | Static/demo | FAIL |
| M15 Tasks | Student task list and submission form use the API | Placement task create/list plus student submission/upsert APIs | `tasks`, `task_submissions` | Task visibility, submission persistence, resubmission, and status refresh tested; grading UI remains demo | PARTIAL |
| M16 Daily reports | Mentor/report screens exist | Report endpoints absent | No reports table | Static/demo | FAIL |
| M17 Evaluation/at-risk | Evaluation screens exist | Evaluation table only | `evaluations` | Business logic incomplete | FAIL |
| M18 Final project | Final-project screen area exists | Endpoints absent | No final-project table | Static/demo | FAIL |
| M19 Results/certificates | Results/certificate screens exist | Certificate table only | `certificates` | Issuance and verification incomplete | FAIL |
| M20 Chat | Chat UI area may be represented | Endpoints absent | No chat tables | Not implemented | FAIL |
| M21 Notifications | Notification screen exists | List/read implemented | `notifications` | Static seed fallback still present | PARTIAL |
| M22 Reports/KPIs/exports | College/company dashboards exist | KPI/export endpoints absent | Audit/KPI tables incomplete | Static/demo | FAIL |
| M23 Permissions/audit | Role permission table, unsaved-change handling, dynamic landing page, and permission-filtered navigation | Centrally enforced role permissions; bulk role updates are transactional and audited | `roles`, `permissions`, `role_permissions`, `audit_logs` | Bulk save/persistence/audit and dashboard fallback covered by targeted tests; full browser E2E remains untested | PARTIAL |

## Additional implementation verified on 2026-12-02

- Role home selection now follows API-returned permissions and falls back to the next authorized page. Accounts with no permitted page receive an explicit access message.
- Multi-role permission changes are submitted together and committed in one database transaction; invalid role updates do not partially change earlier roles.
- Student task submissions now persist through the backend. Re-submission updates the existing task submission and returns the task to an ungraded state.
- Registration now creates student, mentor, or company accounts and profile records transactionally; email verification, admin-only invitations, configured OAuth, and WebAuthn passkeys are wired to the frontend and SQLite.
- OAuth account creation now takes role-specific profile data, rejects College Admin, stores the short-lived signup state encrypted, and sends a separate SMTP verification link before account activation.
- New-account activation and provider-backed sign-in depend on SMTP/OAuth configuration that is not present in the handoff environment. No success is claimed for unconfigured external services.
- No vulnerability discovery or security audit was performed for this implementation iteration, as requested.

## Priority conclusion

Essential MVP areas already identifiable:

1. Authentication and role separation.
2. Student and season management.
3. Company and opportunity management.
4. Applications and admission workflow.
5. Placements and college approval.
6. Exam and question delivery.
7. Tasks and task submission.
8. Attendance.
9. Reports and evaluations.
10. Results and certificates.

The project is not yet complete enough to claim full SRS acceptance. A final task should implement the remaining module families, connect frontend screens to real APIs, and execute full tests.
