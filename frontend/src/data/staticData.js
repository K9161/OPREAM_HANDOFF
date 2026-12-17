// Static frontend-only data. There are no API calls in this project.

export const DEMO_ACCOUNT = {
  email: "student@nub.edu.eg",
};

export const USER = {
  id: "u-student-001",
  firstName: "Alaa",
  lastName: "Magdy",
  name: "Alaa Magdy",
  username: "Alaa Magdy",
  email: DEMO_ACCOUNT.email,
  role: "student",
  studentId: "STD-2024-91048",
  universityId: "STD-2024-91048",
  gpa: 3.94,
  maxGpa: 4,
  college: "Faculty of Computer & Information Sciences",
  department: "CS",
  phone: "+20 01156780896",
};

export const QUESTIONS = [
  { id: 1, text: "Which of the following is a valid React hook for managing component state?", options: ["useState()", "useStyle()", "useRender()", "useComponent()"], correctIndex: 0, points: 2 },
  { id: 2, text: "Which HTML element is used to embed JavaScript in a page?", options: ["<js>", "<script>", "<code>", "<javascript>"], correctIndex: 1, points: 2 },
  { id: 3, text: "What does CSS stand for?", options: ["Computer Style Sheets", "Creative Style System", "Cascading Style Sheets", "Colorful Style Sheets"], correctIndex: 2, points: 2 },
  { id: 4, text: "Which CSS property is used to specify whether an element should be sized including its padding and border?", options: ["box-sizing:border-box", "box-sizing:content-box", "outline-style", "padding-box"], correctIndex: 0, points: 2.5 },
  { id: 5, text: "Which JavaScript keyword declares a block-scoped variable?", options: ["var", "let", "function", "global"], correctIndex: 1, points: 2 },
  { id: 6, text: "Which array method creates a new array by transforming every element?", options: ["forEach()", "push()", "map()", "filter()"], correctIndex: 2, points: 2 },
  { id: 7, text: "Which HTTP status code means 'Not Found'?", options: ["200", "404", "500", "301"], correctIndex: 1, points: 2 },
  { id: 8, text: "Which React hook runs a side effect after render?", options: ["useEffect()", "useState()", "useMemo()", "useRef()"], correctIndex: 0, points: 2 },
  { id: 9, text: "What does DOM stand for?", options: ["Data Object Model", "Document Oriented Markup", "Document Object Model", "Dynamic Object Module"], correctIndex: 2, points: 2 },
  { id: 10, text: "Which operator checks both value and type in JavaScript?", options: ["==", "=", "!=", "==="], correctIndex: 3, points: 2 },
  { id: 11, text: "Which CSS layout system arranges items in rows and columns?", options: ["Flexbox only", "CSS Grid", "Float", "Inline-block"], correctIndex: 1, points: 2 },
  { id: 12, text: "Which array method adds an element to the end of an array?", options: ["shift()", "slice()", "push()", "concat()"], correctIndex: 2, points: 2 },
  { id: 13, text: "Which HTML attribute specifies alternative text for an image?", options: ["alt", "title", "src", "placeholder"], correctIndex: 0, points: 2 },
  { id: 14, text: "What is the default port for HTTPS?", options: ["80", "443", "8080", "21"], correctIndex: 1, points: 2 },
  { id: 15, text: "Which keyword defines a constant in JavaScript?", options: ["var", "let", "const", "static"], correctIndex: 2, points: 2 },
  { id: 16, text: "Which React prop gives list items a unique identifier?", options: ["key", "id", "ref", "name"], correctIndex: 0, points: 2 },
  { id: 17, text: "Which CSS unit is relative to the root element font size?", options: ["px", "em", "rem", "vh"], correctIndex: 2, points: 2 },
  { id: 18, text: "Which method converts a JSON string into a JavaScript object?", options: ["JSON.stringify()", "Object.parse()", "JSON.parse()", "String.toJSON()"], correctIndex: 2, points: 2 },
  { id: 19, text: "Which React event fires when a form is submitted?", options: ["onSubmit", "onClick", "onsubmit", "onFormSubmit"], correctIndex: 0, points: 2 },
  { id: 20, text: "Which protocol supports real-time bidirectional communication?", options: ["HTTP", "WebSocket", "FTP", "SMTP"], correctIndex: 1, points: 2 },
];

export const OPPORTUNITIES = [
  { id: 1, key: "title", shortName: "ITI", organizationKey: "organization", trackKey: "web", locationKey: "cairo", deadline: "June 30, 2026", popularity: 142, seats: 20, tracks: [{ key: "internshipFrontend", seats: 20 }, { key: "internshipBackend", seats: 23 }], startDate: "1/7/2026", endDate: "1/8/2026" },
  { id: 2, key: "backendInternship", shortName: "ITI", organizationKey: "organization", trackKey: "web", locationKey: "cairo", deadline: "November 30, 2026", popularity: 98, seats: 23, tracks: [{ key: "internshipBackend", seats: 23 }] },
  { id: 3, key: "uxInternship", shortName: "ITI", organizationKey: "organization", trackKey: "web", locationKey: "cairo", deadline: "December 15, 2026", popularity: 76, seats: 15, tracks: [{ key: "internshipFrontend", seats: 15 }] },
  { id: 4, key: "flutterInternship", shortName: "ITI", organizationKey: "organization", trackKey: "web", locationKey: "cairo", deadline: "January 20, 2027", popularity: 54, seats: 12, tracks: [{ key: "internshipFrontend", seats: 12 }] },
];

export const APPLICATIONS = [
  { id: "app-seed-1", internshipId: 1, title: "Frontend Development Internship", organization: "Information Technology Institute", shortName: "ITI", track: "Web Development", location: "Cairo / Hybrid", date: "June 25, 2026", submittedAt: "2026-06-25T09:00:00.000Z", status: "under_review" },
  { id: "app-seed-2", internshipId: 2, title: "Backend Development Internship", organization: "Information Technology Institute", shortName: "ITI", track: "Web Development", location: "Cairo / Hybrid", date: "June 26, 2026", submittedAt: "2026-06-26T09:00:00.000Z", status: "screening" },
];

export const NOTIFICATIONS = [
  { id: 1, title: "Exam Scheduled", body: "Your technical entrance exam for Frontend Development Internship at ITI has been scheduled for Nov 12, 2024 at 10:00 AM", time: "2 hours ago", category: "Technical Assessment", categoryKey: "exams", categoryColor: "text-teal-700", read: true, target: "/exams" },
  { id: 2, title: "Application Status Update", body: "Your application for Data Analysis Internship at NTI has moved to Exam Scheduled", time: "1 day ago", category: "Placement Pipeline", categoryKey: "applications", categoryColor: "text-blue-700", read: true, target: "/applications" },
  { id: 3, title: "Welcome to Opream Web Student Portal", body: "Your academic profile has been synced from the university registrar", time: "3 days ago", category: "University Registrar", categoryKey: "system", categoryColor: "text-slate-500", read: false, target: "/profile" },
];

export const EXAMS = [
  { id: 1, status: "available", type: "entranceAssessment", title: "Frontend Engineering Entrance Assessment", subtitle: "Frontend Development Internship — ITI", date: "Nov 12, 2024 • 10:00 AM", duration: 45, questions: QUESTIONS.length, questionIds: QUESTIONS.map((item) => item.id), closesOn: "Nov 15, 2024", attempts: "1 / 1" },
  { id: 2, status: "scheduled", type: "technicalScreening", title: "Data Fundamentals Test", subtitle: "Data Analysis Internship — NTI", date: "Nov 20, 2024 • 02:00 PM", duration: 60, unlockDate: "Nov 20", questions: 10, questionIds: QUESTIONS.slice(0, 10).map((item) => item.id) },
  { id: 3, status: "completed", type: "entranceAssessment", title: "ITI Technical Assessment", subtitle: "Information Technology Institute", submitted: "Oct 28, 2024", questions: 10, questionIds: QUESTIONS.slice(0, 10).map((item) => item.id) },
];

export const SEASONS = [
  { id: 1, name: "Winter 2026", status: "published", startDate: "2026-01-01", endDate: "2026-04-30", applications: 128 },
  { id: 2, name: "Summer 2026", status: "open", startDate: "2026-06-01", endDate: "2026-09-30", applications: 94 },
  { id: 3, name: "Fall 2026", status: "draft", startDate: "2026-10-01", endDate: "2026-12-31", applications: 0 },
];

export const STUDENTS = [
  { id: 1, name: "Ahmed Al-Otaibi", nameAr: "أحمد العتيبي", nameEn: "Ahmed Al-Otaibi", nationalId: "10000000000001", universityId: "20221045", email: "20221045@stu.ksu.edu.sa", mobile: "01123450001", department: "Computer Science", level: 4, gpa: 3.8, season: "Summer 2026", eligibility: "Eligible", placement: "Placed", status: "active" },
  { id: 2, name: "Sarah Al-Zahrani", nameAr: "سارة الزهراني", nameEn: "Sarah Al-Zahrani", nationalId: "10000000000002", universityId: "20221108", email: "20221108@stu.ksu.edu.sa", mobile: "01123450002", department: "Information Systems", level: 4, gpa: 3.6, season: "Summer 2026", eligibility: "Eligible", placement: "In progress", status: "active" },
  { id: 3, name: "Khalid Al-Harbi", nameAr: "خالد الحربي", nameEn: "Khalid Al-Harbi", nationalId: "10000000000003", universityId: "20221076", email: "20221076@stu.ksu.edu.sa", mobile: "01123450003", department: "Software Engineering", level: 3, gpa: 2.7, season: "Summer 2026", eligibility: "Not Eligible", placement: "Not placed", status: "active" },
  { id: 4, name: "Noura Al-Qahtani", nameAr: "نورة القحطاني", nameEn: "Noura Al-Qahtani", nationalId: "10000000000004", universityId: "20221099", email: "20221099@stu.ksu.edu.sa", mobile: "01123450004", department: "Computer Science", level: 4, gpa: 3.9, season: "Summer 2026", eligibility: "Eligible", placement: "Placed", status: "active" },
  { id: 5, name: "Mohammed Al-Dosari", nameAr: "محمد الدوسري", nameEn: "Mohammed Al-Dosari", nationalId: "10000000000005", universityId: "20221034", email: "20221034@stu.ksu.edu.sa", mobile: "01123450005", department: "Cybersecurity", level: 4, gpa: 3.4, season: "Summer 2026", eligibility: "In review", placement: "Not placed", status: "active" },
  { id: 6, name: "Reem Al-Ghamdi", nameAr: "ريم الغامدي", nameEn: "Reem Al-Ghamdi", nationalId: "10000000000006", universityId: "20221124", email: "20221124@stu.ksu.edu.sa", mobile: "01123450006", department: "Information Systems", level: 4, gpa: 3.2, season: "Summer 2026", eligibility: "Eligible", placement: "Not placed", status: "pending" },
  { id: 7, name: "Faisal Al-Mutairi", nameAr: "فيصل المطيري", nameEn: "Faisal Al-Mutairi", nationalId: "10000000000007", universityId: "20221131", email: "20221131@stu.ksu.edu.sa", mobile: "01123450007", department: "Computer Science", level: 3, gpa: 3.5, season: "Summer 2026", eligibility: "Eligible", placement: "In progress", status: "active" },
  { id: 8, name: "Layla Al-Baqami", nameAr: "ليلى البقمي", nameEn: "Layla Al-Baqami", nationalId: "10000000000008", universityId: "20221147", email: "20221147@stu.ksu.edu.sa", mobile: "01123450008", department: "Software Engineering", level: 4, gpa: 2.5, season: "Summer 2026", eligibility: "Not Eligible", placement: "Not placed", status: "active" },
  { id: 9, name: "Omar Al-Subait", nameAr: "عمر السبيعي", nameEn: "Omar Al-Subait", nationalId: "10000000000009", universityId: "20221152", email: "20221152@stu.ksu.edu.sa", mobile: "01123450009", department: "Information Systems", level: 2, gpa: 3.1, season: "Summer 2026", eligibility: "In review", placement: "Not placed", status: "active" },
  { id: 10, name: "Hanan Al-Amri", nameAr: "حنان العمري", nameEn: "Hanan Al-Amri", nationalId: "10000000000010", universityId: "20221168", email: "20221168@stu.ksu.edu.sa", mobile: "01123450010", department: "Cybersecurity", level: 4, gpa: 3.7, season: "Summer 2026", eligibility: "Eligible", placement: "Placed", status: "active" },
  { id: 11, name: "Yousef Al-Qurashi", nameAr: "يوسف القرشي", nameEn: "Yousef Al-Qurashi", nationalId: "10000000000011", universityId: "20221173", email: "20221173@stu.ksu.edu.sa", mobile: "01123450011", department: "Computer Science", level: 3, gpa: 3.0, season: "Winter 2026", eligibility: "Eligible", placement: "Not placed", status: "active" },
  { id: 12, name: "Dana Al-Shamrani", nameAr: "دانة الشمراني", nameEn: "Dana Al-Shamrani", nationalId: "10000000000012", universityId: "20221190", email: "20221190@stu.ksu.edu.sa", mobile: "01123450012", department: "Software Engineering", level: 4, gpa: 3.3, season: "Winter 2026", eligibility: "Eligible", placement: "In progress", status: "archived" },
];

export const KPI_DASHBOARD = {
  totalStudents: 1482, eligibleStudents: 320, registeredCompanies: 86, activeSeasons: 2,
  publishedOpportunities: 18, totalApplications: 496, pendingApprovals: 8, activePlacements: 144,
  placementOverview: [
    { label: "Eligible", value: 320, max: 500, color: "#0b4fc4" },
    { label: "Applied", value: 284, max: 500, color: "#4d7fd3" },
    { label: "Placed", value: 144, max: 500, color: "#0f8b83" },
    { label: "Not yet placed", value: 176, max: 500, color: "#94a3b8" },
  ],
  applicationStatuses: [
    { label: "Submitted", value: 144, color: "#1d4ed8" },
    { label: "Under review", value: 128, color: "#8aa4d4" },
    { label: "Accepted", value: 144, color: "#0f8b83" },
    { label: "Rejected", value: 80, color: "#df6b62" },
  ],
  trainingPerformance: [
    { label: "Attendance rate", value: 96 },
    { label: "Task completion", value: 89 },
    { label: "Pass rate", value: 94 },
    { label: "Completion rate", value: 68 },
  ],
  seasonProgress: {
    title: "Extended 2026 · 01 Apr–30 Sep",
    currentWeek: 13,
    totalWeeks: 26,
    stages: [
      { label: "Published", status: "Complete", color: "#0f8b83" },
      { label: "Applications & placements", status: "Complete", color: "#0f8b83" },
      { label: "Training", status: "Current", color: "#1d4ed8" },
      { label: "Results approval", status: "September", color: "#cbd5e1" },
    ],
  },
};

export const KPI_STUDENTS = {
  total: 1482, eligible: 1240, pending: 96, placed: 618, active: 1482, archived: 24,
};

export const AUDIT = [
  { activity: "192 students imported", entity: "Students", actor: "Dr. Hisham", date: "30 Jun · 10:42", status: "Completed" },
  { activity: "Company contract updated", entity: "Eim · CTR-0184", actor: "College Admin", date: "30 Jun · 10:15", status: "Updated" },
  { activity: "Season published", entity: "Winter 2026", actor: "College Admin", date: "30 Jun · 09:50", status: "Published" },
  { activity: "Placement approved", entity: "ID 20221136", actor: "Dr. Hisham", date: "30 Jun · 09:12", status: "Approved" },
  { activity: "Results submitted", entity: "Spring cohort", actor: "Company Admin", date: "30 Jun · 08:48", status: "In review" },
];

export const INITIAL_STATE = {
  applications: APPLICATIONS,
  notifications: NOTIFICATIONS,
  examResults: {},
  students: STUDENTS,
  seasons: SEASONS,
  eligibilityHistory: [],
};
