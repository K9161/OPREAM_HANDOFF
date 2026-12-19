// Static demo data for the student training workspace screens.

export const TRAINING = {
  cid: "KSU-CCIS-2025-0894",
  company: "Apex Cloud Solutions",
  companyTag: "Tier-1 Strategic Corporate Partner",
  companySub: "Accredited Host Provider",
  mentor: { name: "Eng. Tariq Al-Shammary", role: "Lead Systems Architect & Corporate Mentor" },
  dean: { name: "Dr. Abdulrahman Al-Khowaiter", role: "Dean of Academic Affairs, CCIS" },
  track: "Full Stack & Cloud Systems Engineering",
  term: "Jan 12 – May 15, 2025",
  duration: "18 Weeks • 640 Practicum Hours",
  mode: "Hybrid Model",
  modeDetail: "3 Days Onsite (Riyadh Olaya HQ) / 2 Days Remote",
  attendance: 96,
  daysLogged: 48,
  daysTotal: 50,
  minAttendance: 75,
  modules: [
    { title: "Cloud Architecture & Infrastructure as Code", desc: "Terraform automation, multi-region AWS topology, VPC peering, and IAM federated security.", evaluator: "Eng. Tariq Al-Shammary", progress: 100, status: "Completed" },
    { title: "Microservices & Event-Driven Orchestration", desc: "Kafka event buses, Dockerized Go microservices, and gRPC inter-service communication protocols.", due: "Mid-term Deliverable Due: April 10, 2025", progress: 75, status: "In Progress" },
    { title: "Enterprise CI/CD Pipelines & DevOps", desc: "Automated SonarQube static analysis, GitHub Actions workflow governance, and canary deployments.", note: "Prerequisites: Microservices Validation", progress: 20, status: "Upcoming" },
  ],
  feedback: {
    score: "4.8",
    note: "Demonstrates exceptional proficiency in container orchestrations and serverless paradigms. Proactive in sprint code reviews and maintains meticulous engineering logs aligned with Saudi corporate standards.",
    author: "Eng. Tariq Al-Shammary",
    date: "March 28, 2025",
    indices: [
      { label: "Code Quality & Systems Design", value: 98 },
      { label: "Professionalism & Punctuality", value: 96 },
      { label: "Technical Problem Resolution", value: 92 },
    ],
  },
  geofence: { radius: "250m", address: "King Fahd Branch Road, Al Olaya, Riyadh 12214, Saudi Arabia", label: "Apex Cloud Solutions - Towers 3 & 4" },
  actions: [
    { title: "Message Corporate Mentor", sub: "Direct channel via Opream Messenger" },
    { title: "View Geofence Info & Check-in Rules", sub: "Inspect GPS coordinates and shift policies" },
    { title: "Submit Weekly Work Log", sub: "Week 12 submission window open" },
  ],
};

export const SCHEDULE = {
  range: "Nov 17 – Nov 23, 2024",
  week: 9,
  attendance: 96.4,
  hours: 28.5,
  hoursMax: 35,
  deadlines: 2,
  deadlineTitle: "Lab 402 Checklist & Reflection",
  days: [
    { label: "SUN", date: 17 }, { label: "MON", date: 18 }, { label: "TUE", date: 19 },
    { label: "WED", date: 20 }, { label: "THU", date: 21 }, { label: "FRI", date: 22 }, { label: "SAT", date: 23 },
  ],
  sessions: [
    { day: 1, start: 9, title: "Distributed Systems &...", status: "Completed", kind: "lab" },
    { day: 3, start: 11, title: "Sprint Check-in & Live Review", status: "Live", kind: "live" },
    { day: 4, start: 10, title: "Hands-on Lab Kubernetes Ingress &...", status: "", kind: "lab" },
    { day: 1, start: 14, title: "PostgreSQL Indexing & Optimization", status: "Completed", kind: "lab" },
  ],
  agenda: [
    { when: "IN 35 MINUTES", time: "11:00 – 11:45 AM", title: "Technical Panel Review & Sprint Check-in", place: "Innovation Pod (Level 3)", mentor: "Eng. Tariq Al-Shammary • Workplace Mentor", tag: "Sprint Doc Attached (PDF)" },
    { when: "Upcoming Afternoon", time: "03:30 – 04:30 PM", title: "Independent Practicum & Lab Log Submission", place: "", mentor: "", tag: "GitLab Repo Milestone: commit ref #fa819" },
  ],
  supervisors: [
    { initials: "TA", name: "Eng. Tariq Al-Shammary", role: "Principal Cloud Architect • Corporate" },
    { initials: "MG", name: "Dr. M. Al-Ghamdi", role: "Faculty Dean Liaison • Academic" },
  ],
};

export const TASKS = [
  { id: 5, title: "Task #05: Kubernetes Ingress Controller Configuration", desc: "Deploy NGINX ingress controller, define host-based routing, configure TLS secret terminations with Cert-Manager, and configure rate-limiting policies for public edge nodes.", due: "Nov 24, 2024", dueNote: "In 2 days", deadline: "(23:59 AST)", weight: "15%", status: "Pending", grade: null, urgent: true },
  { id: 4, title: "Task #04: CI/CD Pipeline & Containerized Deployment", desc: "Set up GitHub Actions pipeline with Docker multistage...", due: "Nov 30, 2024", dueNote: "Submitted early", weight: "15%", status: "Submitted", grade: null },
  { id: 3, title: "Task #03: PostgreSQL Query Optimization & Schema Indexing", desc: "Refactor composite indices, run EXPLAIN ANALYZE...", due: "Nov 15, 2024", dueNote: "Evaluated on Nov 17", weight: "10%", status: "Graded", grade: 92 },
  { id: 2, title: "Task #02: JWT Authentication & OAuth2 Integration", desc: "Implement stateless auth middleware with RS256 signing...", due: "Nov 08, 2024", dueNote: "Evaluated on Nov 10", weight: "10%", status: "Graded", grade: 88 },
  { id: 1, title: "Task #01: RESTful Microservices Skeleton", desc: "Modular architecture scaffolding using Go Gin, OpenAPI...", due: "Oct 31, 2024", dueNote: "Evaluated on Nov 02", weight: "10%", status: "Graded", grade: 95 },
];

export const RESULTS = {
  code: "COE-490",
  cohort: "Fall 2024-2025",
  university: "King Saud University • College of Computer & Information Sciences",
  hash: "0x8F92...B39A",
  score: 94.5,
  grade: "A+",
  gradePoint: "4.0",
  verdict: "PASS",
  distinction: "Distinction",
  components: [
    { title: "Final Project & Capstone Defense", weight: "Weight: 50%", score: "47.0", max: 50, normalized: 94, desc: "Evaluated jointly by Apex Cloud Solutions Lead Mentor & CCIS Faculty Review Board on architectural integrity, code optimization, live system deployment, and academic oral examination.", parts: [["System Architecture (20)", "19.0 / 20.0", "Exemplary microservices spec"], ["Defense & Viva (15)", "14.0 / 15.0", "Rigorous Q&A defense"], ["Code Artifact & CI/CD (15)", "14.0 / 15.0", "Production pipeline deployed"]] },
    { title: "Tasks & Operational Assignments", weight: "Weight: 30% • 8 Total Tasks Graded", score: "28.2", max: 30, normalized: 94, desc: "Sprint tasks assessed on industry standard adherence, code reviews, and deliverable timeliness under corporate mentorship supervision.", tasks: [95, 88, 92, 94, 95, 90, 99, 98] },
    { title: "Daily Reports & Attendance Compliance", weight: "Weight: 20% • Logbook Validation", score: "19.3", max: 20, normalized: 96.5, desc: "Periodic logbook submissions and physical/remote biometric log entries authenticated by host company HR and Faculty Liaison.", logs: "48 / 50 logs", attendance: "96.0% (Req: ≥ 75%)" },
  ],
  rubric: [
    { label: "Capstone Project & Defense", value: 50 },
    { label: "Technical Sprint / Tasks", value: 30 },
    { label: "Daily Logs & Attendance", value: 20 },
  ],
  signoffs: [
    { initials: "TA", name: "Eng. Tariq Al-Shammary", role: "Lead Systems Architect & Intern Mentor", company: "Apex Cloud Solutions LLC", status: "Approved", stamp: "2025-01-08 14:28:11 UTC", key: "RSA-4096 · 0b2e0118ca27f4d...", note: "Exceptional mastery over distributed cloud primitives and demonstrable flair in resolving high-throughput microservices bottlenecks." },
    { initials: "AK", name: "Dr. Abdulrahman Al-Khowaiter", role: "Dean of Academic Affairs (CCIS)", company: "College of Computer & Information Sciences", status: "Ratified", stamp: "2025-01-10 09:15:44 UTC", key: "KSU-CCIS-REG-2024-8941", note: "Curriculum benchmarks fully satisfied with exceptional academic distinction, conferring toward Bachelor of Science in Computer Engineering." },
  ],
};
