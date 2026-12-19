# OPREAM — API Audit

Status: Partial implementation and local verification
Verification date: 2026-12-02

## Summary

- Supplied API artifact: `Opream-Backend.postman_collection.json`
- HTTP and WebSocket requests: **154**
- HTTP methods: 48 GET, 92 POST, 10 PATCH, 2 DELETE, 2 PUT
- Backend implementation: **PARTIALLY IMPLEMENTED** (see `BACKEND_AUDIT.md`)
- Postman collection organization: already separated into numbered feature folders
- API response and persistence verification: **PASS for a locally exercised subset; NOT TESTED for the full collection**

## Verification rule

A Postman request is only a contract candidate. A backend implementation and local HTTP checks now exist for selected authentication, RBAC, and core API flows. The full 154-request collection and unimplemented endpoint families remain **NOT TESTED**; local checks must not be interpreted as full API or production verification.

## Folder inventory

| Folder | Requests |
|---|---:|
| 0. Setup | 3 |
| 1. Auth | 7 |
| 2. Seasons | 7 |
| 3. Students | 7 |
| 4. Companies | 8 |
| 5. Branches & Mentors | 7 |
| 6. Opportunities | 15 |
| 7. Materials | 5 |
| 8. Applications | 10 |
| 9. Interviews | 7 |
| 10. Exams & Question Bank | 11 |
| 11. Placements & Training | 15 |
| 12. Sessions & Attendance | 14 |
| 13. Tasks & Reports | 5 |
| 14. Evaluation & Violations | 2 |
| 15. Final Project & Certificates | 11 |
| 16. Chat | 7 |
| 17. Notifications | 7 |
| 18. KPIs, Exports & Audit | 5 |
| 19. Realtime | 1 |

## Authentication contract

Supplied authentication endpoints:

| Endpoint | Method | Purpose | Audit status |
|---|---|---|---|
| `/api/auth/login` | POST | Login | NOT TESTED |
| `/api/auth/refresh` | POST | Refresh token | NOT TESTED |
| `/api/auth/logout` | POST | Logout | NOT TESTED |
| `/api/auth/forgot-password` | POST | Request password reset | NOT TESTED |
| `/api/auth/reset-password` | POST | Complete password reset | NOT TESTED |
| `/api/auth/activate` | POST | Activate account | NOT TESTED |
| `/api/auth/me` | GET | Current authenticated profile | NOT TESTED |
| `/api/auth/oauth/:provider/register` | POST | Validate public role profile, create one-time OAuth state, and begin account registration | PASS for request validation/state creation with isolated DB and fake credentials; external callback and SMTP delivery NOT TESTED |

Authentication requirements for implementation:

- Hash passwords with a current password-hashing algorithm.
- Never return password or password-hash fields.
- Verify role and account status on the backend.
- Separate regular-user and admin authorization.
- Revoke or expire refresh sessions during logout.
- Use short-lived access tokens and controlled refresh tokens.
- Apply account lockout/rate limiting where supported by the project.
- Return consistent JSON error structures.

## Student API audit

| Endpoint | Method | Primary entity | Frontend operation | Status |
|---|---|---|---|---|
| `/api/students` | GET | Student | Search/filter/paginate student list | NOT TESTED |
| `/api/students` | POST | Student | Add student | NOT TESTED |
| `/api/students/import` | POST | Student batch | CSV/XLSX import | NOT TESTED |
| `/api/students/:id` | GET | Student | Student detail tabs | NOT TESTED |
| `/api/students/:id` | PATCH | Student | Update student | NOT TESTED |
| `/api/students/:id/eligibility` | POST | Student eligibility, audit history | Eligibility change with reason | NOT TESTED |
| `/api/students/:id/archive` | POST | Student status | Archive or restore lifecycle | NOT TESTED |

Student consistency requirements:

- Use one student identity across the user account, student profile, applications, placements, attendance, tasks, reports, evaluations, projects, and results.
- Enforce unique University ID, National ID, and academic email.
- Validate Arabic and English names, 14-digit National ID, mobile format, GPA range, level, and department.
- Implement create/upsert import semantics in the backend rather than browser local state.
- Require a reason of at least 10 characters for eligibility changes.
- Audit eligibility changes and student updates.
- Apply pagination and filtering in the backend.
- Restrict sensitive fields, especially National ID and mobile, according to role and applicant privacy rules.

## Cross-module API families

The collection also defines candidates for:

- Training seasons
- Companies and contracts
- Branches and mentors
- Opportunities, tracks, and seats
- Student applications
- Interviews
- Exams and question banks
- Placements and transfers
- Schedules
- QR/GPS attendance
- Training materials
- Tasks and submissions
- Daily reports
- Evaluations and violations
- Final projects
- Results and certificates
- Chat and announcements
- Notifications
- KPIs and exports
- Audit logs
- Realtime event streaming

## Newly verified workflow endpoints

| Endpoint | Method | Purpose | Verification |
|---|---|---|---|
| `/api/roles/permissions/bulk` | PUT | Persist permission changes for multiple roles in one transaction and write per-role audit records | PASS in targeted API integration test |
| `/api/tasks` | GET | Return tasks visible to the authenticated student, assigned mentor, linked company, or authorized college administrator | PASS in targeted API integration test |
| `/api/tasks/:id/submissions` | POST | Create or update the authenticated student's submission notes and repository URL | PASS in targeted API integration test |

These are a verified subset only. They do not establish full implementation of the remaining collection or completion of all module workflows.

## Organization decision

The supplied collection is already logically grouped. Before implementation, it should be preserved and then made more usable by:

1. Keeping every working endpoint unless a duplicate is identified.
2. Standardizing request body and response field names.
3. Standardizing bearer-auth behavior.
4. Adding collection variables for base URL and tokens.
5. Adding explicit Postman tests for status, response shape, and persistence.
6. Separating public, student, college, company, mentor, and admin requests.
7. Recording exactly which role may call each endpoint.

## Known collection issues to resolve during implementation

- The collection description contains placeholder or malformed text around token handling.
- Login seed values are examples and must never be treated as real credentials.
- WebSocket URL uses a localhost-style example and must be configurable for deployment.
- Some requests include placeholder body values that need schema and sample response verification.
- Request collection presence does not establish authorization or data visibility rules.
- Duplicate or inconsistent field names must be detected against the SRS and final database schema.

## Phase 2 acceptance

- Collection folder structure reviewed: **PASS**
- 154 requests inventoried: **PASS**
- Student endpoints specifically identified: **PASS**
- Authentication endpoints identified: **PASS**
- Frontend route mapping inspected: **PASS**
- Backend endpoint execution: **NOT TESTED**
- Database persistence verification: **NOT TESTED**
- Final organized Postman collection: **READY FOR HANDOFF / PENDING implementation verification**
