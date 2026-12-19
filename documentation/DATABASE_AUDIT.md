# OPREAM — Database Audit

Status: Phase 5 verification checkpoint
Verification date: 2026-12-02

## Database implementation

- Engine: SQLite
- Runtime integration: Node.js `node:sqlite`
- Database file: `backend/database/opream.sqlite`
- Migration implementation: `backend/src/database.js`
- Migration command: `npm run migrate`
- Seeder command: `npm run seed`
- Foreign-key enforcement: enabled
- Busy timeout: 5000 ms

## Verified tables

| Group | Tables |
|---|---|
| Identity | `users`, `refresh_tokens` |
| College/student | `seasons`, `students`, `eligibility_history` |
| Companies | `companies`, `opportunities` |
| Admission | `applications`, `interview_stages`, `placements` |
| Training | `training_sessions`, `attendance`, `tasks`, `task_submissions` |
| Assessment | `exams`, `exam_questions`, `evaluations` |
| Outcomes | `certificates` |
| Platform | `notifications`, `audit_logs` |

## Verified relationships

- `users` to `refresh_tokens`: one-to-many.
- `users` to `students`: one-to-zero-or-one.
- `users` to eligibility, notifications, audit, and evaluation records.
- `seasons` to `students`: one-to-many.
- `students` to applications and placements: one-to-many.
- `companies` to opportunities: one-to-many.
- `opportunities` to applications, placements, and exams: one-to-many.
- `applications` to interview stages: one-to-many.
- `placements` to training sessions, tasks, evaluations, and certificates.
- `training_sessions` to attendance: one-to-many.
- `tasks` to task submissions: one-to-many.
- `exams` to exam questions: one-to-many.

## Constraints and indexes

- Student University ID, National ID, and academic email are unique.
- Application student/opportunity pairs are unique.
- Certificate placement and certificate number are unique.
- Foreign keys use cascade or set-null behavior appropriate to the entity.
- Foreign-key enforcement was checked through `PRAGMA foreign_keys`.
- Student identity and application indexes are present.

## Persistence verification

PASS: a test student, eligibility change, and later placement workflow remained available after backend restart.

## ERD outputs

The following high-resolution PNG diagrams were generated:

- `diagrams/complete_erd.png`
- `diagrams/modules/students_identity_erd.png`
- `diagrams/modules/admission_placement_erd.png`
- `diagrams/modules/training_results_erd.png`

DOT source files were retained so server owners or developers can regenerate or adjust the diagrams.

## Phase 5 status

- Database implementation: **PASS**
- Foreign-key enforcement: **PASS**
- Core relationships: **PASS**
- Unique constraints: **PASS**
- Persistence after restart: **PASS**
- Production database backup: **READY FOR HANDOFF**
- Production database server migration: **NOT TESTED**
