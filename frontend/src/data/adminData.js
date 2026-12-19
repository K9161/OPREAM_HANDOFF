// Static demo data for College Admin workspaces and public certificate verification.

export const COMPANIES = [
  { id: 1, name: "Apex Cloud Solutions", code: "CCIS-MOU-940", sector: "Cloud & Hyperscale Infrastructure", tier: "Tier-1 Strategic", status: "Active", capacity: 25, used: 19, allocation: "Spring 2025 Allocation", note: "Riyadh Zone A" },
  { id: 2, name: "Lean Technologies", code: "CCIS-MOU-988", sector: "Fintech & Open Financial Data", tier: "Annual Renewal", status: "Under Review", capacity: 15, used: 0, allocation: "Seated Contract Term", note: "" },
  { id: 3, name: "STC Solutions", code: "CCIS-MOU-812", sector: "Telecommunications & Digital Solutions", tier: "Multi-Year", status: "Active", capacity: 40, used: 38, allocation: "Cohort Quota", note: "" },
  { id: 4, name: "Elm Information Security", code: "CCIS-MOU-775", sector: "Cybersecurity & Cryptography", tier: "Government Affiliated", status: "Active", capacity: 30, used: 27, allocation: "Defensive Cyber Track", note: "" },
  { id: 5, name: "Aramco Digital", code: "CCIS-MOU-902", sector: "AI & Industrial Cloud", tier: "National Flagship Partner", status: "Active", capacity: 50, used: 46, allocation: "Industrial Tech Fellowship", note: "" },
  { id: 6, name: "Quantum Analytics Labs", code: "DRAFT-104", sector: "Data Engineering", tier: "Preliminary Intake Form", status: "Draft", capacity: 12, used: 0, allocation: "Uncommitted Draft", note: "" },
  { id: 7, name: "CyberVault Middle East", code: "CCIS-MOU-634", sector: "Managed Security", tier: "Suspended for Mentor Reassignment", status: "Suspended", capacity: 20, used: 14, allocation: "Frozen Agreement", note: "" },
  { id: 8, name: "Sahara Systems Global", code: "CCIS-MOU-421", sector: "Enterprise Systems", tier: "Terminated for Non-Compliance", status: "Terminated", capacity: 0, used: 0, allocation: "Reassigned", note: "" },
];

export const COMPANY_KPIS = [
  { label: "Total contracted capacity", value: "215", sub: "Seats Allocated", delta: "+14.2% vs AY 2023-2024" },
  { label: "Active intern placements", value: "168 / 215", sub: "Occupied", percent: 78 },
  { label: "Compliance status", value: "94.8%", sub: "MoU Adherence · 3 Institutional Audits Pending" },
  { label: "MoU renewal queue", value: "1", sub: "Awaiting Approval · 1 Under Legal Review" },
];

export const OPPORTUNITIES = [
  { id: 1, company: "Apex Cloud Solutions", code: "CCIS-MOU-940", tag: "Tier 1 Strategic Partner", title: "Cloud Systems & Site Reliability Engineering Internship", college: "Computer Science & Software Engineering", ects: "6.0 ECTS Accredited", weeks: "16 Weeks (480 Total Hrs)", fit: "86%", note: "3 Discrepancies Flagged", seats: 9, tracks: ["DevOps & CI/CD Pipeline · 4 Seats", "Cloud Architecture & Terraform · 3 Seats", "Infrastructure Security · 2 Seats"], submitted: "Submitted Oct 24, 2024 by Reem Al-Ghamdi (Host HR Lead)", mentor: "Designated Mentor: Tariq Al-Shammary (MCS CCIS)" },
  { id: 2, company: "Aramco Digital", code: "CCIS-MOU-902", tag: "National Energy Partner", title: "AI & Machine Learning Applied Research Internship", college: "Computer Science & Artificial Intelligence", ects: "6.0 ECTS Accredited", weeks: "20 Weeks (600 Total Hrs)", fit: "98%", note: "Complies with KSU CS-499", seats: 12, tracks: ["Large Language Models & Agentic RAG · 5 Seats", "Computer Vision for Edge Automation · 4 Seats", "Industrial Time-series Analytics · 3 Seats"], submitted: "Submitted Oct 25, 2024 by Faisal Al-Subait (Head of Research)", mentor: "Designated Mentor: Dr. Noura Al-Shahri (AI Research)" },
  { id: 3, company: "Elm Security", code: "CCIS-MOU-775", tag: "Government Tech Partner", title: "Cybersecurity SOC Analyst & Threat Intelligence Training", college: "Information Technology & Cybersecurity", ects: "6.0 ECTS Accredited", weeks: "16 Weeks (480 Total Hrs)", fit: "92%", note: "NCA Accreditation Ready", seats: 6, tracks: ["L1/L2 Incident Triage & SIEM · 3 Seats", "Malware Sandbox Analysis · 3 Seats"], submitted: "Submitted Oct 26, 2024 by Majed Al-Zahrani (CISO Operations)", mentor: "Designated Mentor: Khalid Al-Harbi (Cybersecurity)" },
  { id: 4, company: "Bupa Arabia Digital", code: "CCIS-MOU-719", tag: "InsurTech Experience Lab", title: "Enterprise Mobile Health & Distributed Microservices", college: "Software Engineering & Info Systems", ects: "6.0 ECTS Accredited", weeks: "16 Weeks (480 Total Hrs)", fit: "79%", note: "Requires Mobile Dev Mentor", seats: 8, tracks: ["Flutter / Swift Health Integrations · 4 Seats", "Event-Driven Microservices (Go/Kafka) · 4 Seats"], submitted: "Submitted Oct 27, 2024 by Dana Balsheikh (Host Coordinator)", mentor: "Designated Mentor: Omar Al-Shammari (Host App Architect)" },
];

export const RESULT_ROWS = [
  { id: 1, initials: "KA", name: "Kareem Al-Sayed", studentId: "STD-441829", major: "Software Engineering", company: "Apex Cloud Solutions", unit: "Riyadh HQ • Cloud Infrastructure", score: 94.5, grade: "A+ Distinction", attendance: 98, days: "49 / 50 Days Logged", status: "Pass" },
  { id: 2, initials: "SO", name: "Sarah Al-Otaibi", studentId: "STD-439261", major: "Computer Science", company: "Elm Company", unit: "Digital Security • Big Data", score: 91, grade: "A Grade", attendance: 95, days: "47 / 50 Days Logged", status: "Pass" },
  { id: 3, initials: "NS", name: "Noura Al-Shehri", studentId: "STD-446192", major: "Artificial Intelligence", company: "STC Solutions", unit: "Applied Machine Learning Dept", score: 88.2, grade: "B+ Very Good", attendance: 92, days: "46 / 50 Days Logged", status: "Pass" },
  { id: 4, initials: "FG", name: "Faris Al-Ghamdi", studentId: "STD-448016", major: "Information Systems", company: "Elm Company", unit: "Enterprise ERP Solutions", score: 52, grade: "< 60.0 Min Benchmark", attendance: 64, days: "", status: "Fail" },
  { id: 5, initials: "ZF", name: "Ziyad Al-Fahad", studentId: "STD-438991", major: "Software Engineering", company: "Apex Cloud Solutions", unit: "DevOps • Pipeline Engineering", score: 86, grade: "B Grade", attendance: 90, days: "45 / 50 Days Logged", status: "Pass" },
];

export const PLACEMENTS = [
  { id: 1, initials: "FA", name: "Faisal Al-Mutairi", studentId: "STD-440192", gpa: "4.88", company: "Apex Cloud Solutions", unit: "Riyadh HQ • Tech Hub", track: "Data & Backend", mentor: "Eng. Tariq Al-Shammary", mentorRole: "Lead Systems Architect", status: "Transfer Requested" },
  { id: 2, initials: "SO", name: "Sarah Al-Otaibi", studentId: "STD-439201", gpa: "4.95", company: "Elm Information Security", unit: "Digital Trust Unit", track: "Cloud Infrastructure", mentor: "Dr. Saud Al-Shammari", mentorRole: "Principal Cloud Fellow", status: "Pending College Approval" },
  { id: 3, initials: "KS", name: "Kareem Al-Sayed", studentId: "STD-441829", gpa: "4.62", company: "STC (Saudi Telecom)", unit: "Software R&D Lab", track: "Full Stack Engineering", mentor: "Eng. Mona Al-Shehri", mentorRole: "Senior Engineering Manager", status: "Pending College Approval" },
  { id: 4, initials: "NG", name: "Nouf Al-Ghamdi", studentId: "STD-438910", gpa: "4.91", company: "Aramco Digital", unit: "Dhahran Cyber Center", track: "Cybersecurity Defense", mentor: "Dr. Mansour Al-Rashed", mentorRole: "Chief Threat Evaluator", status: "Approved" },
  { id: 5, initials: "HB", name: "Hattan Bander", studentId: "STD-437882", gpa: "3.75", company: "Bayanat AI Core", unit: "Machine Learning Unit", track: "AI Systems & ML", mentor: "Dr. Reem Al-Dosari", mentorRole: "Lead ML Fellow", status: "Rejected (Prereq Mismatch)" },
];

export const CERTIFICATE = {
  number: "OPR-2024-CS-8891",
  name: "Kareem Al-Sayed",
  track: "Full Stack & Cloud Systems Engineering",
  company: "Apex Cloud Solutions",
  tier: "Strategic Tier-1 Corporate Partner",
  duration: "Jan 12 – May 15, 2025",
  workload: "18 Weeks Full-Time (640 Practicum Hours)",
  issued: "May 20, 2025",
  status: "Institutional Status: Completed & Accredited",
  credits: "6.0 ECTS Credits Awarded",
  hash: "e7b39a4d98c8b2fbcc02341f8ac8920d53bfce3f6c8d7126a1738df9d9e4b192",
  dean: "Dr. Abdulrahman Al-Khowaiter",
  deanRole: "Dean of Academic Affairs & Accreditation, Office of Higher Learning Governance",
  timestamp: "2025.05.20 14:02:18 UTC",
};
