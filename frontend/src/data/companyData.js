// Static demo data for the Company Admin and Mentor Portal workspaces.

export const COMPANY_OVERVIEW = {
  kpis: [
    { label: "Active opportunities", value: "6", delta: "+2 this cycle", sub: "3 Tracks currently accepting applications", foot: "Capacity: 24 Quotas", right: "75% Filled" },
    { label: "Total applicants", value: "142", delta: "+18% vs last week", sub: "28 awaiting initial technical screening", foot: "Top Hub: KFUPM & KSU", right: "Verified" },
    { label: "Active placements", value: "19", sub: "95% retention", foot: "7 Department Squads", right: "12 Mentors" },
    { label: "Pending interviews", value: "8", alert: "!Action Required", sub: "Scheduled across Full Stack and Cloud tracks", foot: "Earliest: Today, 02:30 PM", right: "Panel Pending" },
  ],
  applicants: [
    { initials: "KS", name: "Kareem Al-Sayed", uni: "King Saud University • Software Eng. (GPA 3.84)", track: "Full Stack Engineering", status: "Under Review", date: "Nov 14, 2024" },
    { initials: "SO", name: "Sarah Al-Otaibi", uni: "Princess Nourah University • Cloud Computing (GPA 3.92)", track: "Cloud Infrastructure", status: "Interview Scheduled", date: "Nov 13, 2024" },
    { initials: "TM", name: "Tariq Mansour", uni: "King Saud University • Computer Engineering (GPA 3.75)", track: "Data & Backend", status: "Screening Passed", date: "Nov 12, 2024" },
    { initials: "NS", name: "Noura Al-Shehri", uni: "King Saud University • Information Systems (GPA 3.68)", track: "Full Stack Engineering", status: "Pending Review", date: "Nov 11, 2024" },
    { initials: "ZF", name: "Ziyad Al-Fahad", uni: "Imam Mohammad Univ • Cybersecurity & Cloud (GPA 3.88)", track: "Cloud Infrastructure", status: "Offer Extended", date: "Nov 10, 2024" },
  ],
  alerts: [
    { tone: "rose", title: "Interview Panels Unassigned", body: "3 interview slots require mentor confirmation before 05:00 PM AST. Unassigned candidates will be rescheduled automatically.", action: "Assign Mentors" },
    { tone: "blue", title: "Accreditation Audit Sync", body: "University Accreditation Audit scheduled for Dec 15, 2024. Read-only performance and attendance logs have been mirrored.", action: "View Audit Scope" },
  ],
  activity: [
    { text: "Sarah Al-Otaibi accepted interview invite for Cloud DevOps track.", time: "12m ago • Invited by HR" },
    { text: "Eng. Fahad Al-Mutairi submitted weekly mentor check-in report.", time: "45m ago • Score: 4.8/5.0" },
    { text: "New candidate dossier received from King Saud University.", time: "2h ago • Software Eng. Track" },
    { text: "Mid-term evaluation deadline reminder generated for Cohort AY24-C2.", time: "5h ago • Portal Automated" },
  ],
};

export const BRANCHES = [
  { id: 1, name: "Riyadh HQ — Olaya Tech Park", code: "Active Focus", address: "Building B, Level 4, Olaya Tech Park Campus, King Fahd Rd, Riyadh", radius: 500, interns: 14, mentors: 4, status: "Active", gps: "±3m" },
  { id: 2, name: "Jeddah Regional Innovation Center", code: "Operational", address: "Al-Andalus District, Floor 2, Suite 204, Prince Mohammed Bin Abdulaziz St, Jeddah", radius: 350, interns: 5, mentors: 2, status: "Operational", gps: "Validated Boundary" },
  { id: 3, name: "Dammam Eastern Hub", code: "Operational", address: "Ash Shatt Ash Sharqi, Coastal Tech Zone, Building 7, Dammam", radius: 600, interns: 2, mentors: 1, status: "Operational", gps: "Validated Boundary" },
];

export const MENTORS = [
  { id: 1, name: "Eng. Fahad Al-Mutairi", role: "Senior Lead Architect", email: "f.mutairi@apexcloud.sa", tracks: ["Cloud Infrastructure", "DevOps CI/CD"], interns: 4, status: "Active" },
  { id: 2, name: "Dr. Saur Al-Ghamdi", role: "Staff Data Engineer", email: "s.mansour@apexcloud.sa", tracks: ["Data & Backend"], interns: 5, status: "Active" },
  { id: 3, name: "Eng. Tariq Al-Shammary", role: "Cloud DevOps Specialist", email: "t.ghamdi@apexcloud.sa", tracks: ["Cloud Infrastructure", "DevOps CI/CD"], interns: 3, status: "Active" },
  { id: 4, name: "Huda Al-Khatib", role: "Senior Full Stack Engineer", email: "h.khatib@apexcloud.sa", tracks: ["Full Stack Engineering"], interns: 0, status: "Pending" },
  { id: 5, name: "Khalid Al-Dosari", role: "Backend Engineering Lead", email: "k.dosari@apexcloud.sa", tracks: ["Data & Backend"], interns: 0, status: "Deactivated" },
];

export const TRACKS = [
  { name: "Full Stack Engineering", seats: 4, lead: "Tariq Al-Mansoor" },
  { name: "Cloud Infrastructure & DevOps", seats: 3, lead: "Fahad K. (Principal)" },
  { name: "Data Engineering & AI Pipelines", seats: 2, lead: "Sara Al-Zahrani" },
];

export const BANK_FOLDERS = [
  { name: "Frontend Development", count: 24, tags: ["React", "Next.js", "CSS Engine"] },
  { name: "Backend & Architecture", count: 38, tags: ["REST", "gRPC", "Node.js", "Postgres"] },
  { name: "Cloud & DevOps", count: 19, tags: ["Docker", "Kubernetes", "CI/CD", "AWS"] },
  { name: "Algorithms & DS", count: 15, tags: ["Complexity", "Trees", "Graph Traversal"] },
  { name: "Soft Skills & Ethics", count: 12, tags: ["Communication", "Agile Mindset"] },
];

export const BANK_QUESTIONS = [
  { id: 1, type: "Short Answer", level: "Hard", points: 5, used: "Used in 3 exams", title: "Explain the difference between React Server Components (RSC) and Client Components with regards to data-fetching bundles and hydration overhead.", rubric: "Candidate must mention zero client bundle footprint for RSCs, elimination of double serialization, and that client components undergo DOM hydration on the main browser thread.", tags: "#NextJS #SSR #Hydration", author: "Reem Al-Ghamdi • 2 days ago" },
  { id: 2, type: "MCQ (Single Choice)", level: "Medium", points: 3, used: "Used in 5 exams", title: "Which of the following HTTP status codes is most appropriate for a REST endpoint when request payload validation fails on required schema fields?", options: [["A", "400 Bad Request"], ["B", "422 Unprocessable Entity", true], ["C", "500 Internal Error"]], tags: "#API #REST #Validation #HTTP", author: "Apex Tech Evaluation Board" },
  { id: 3, type: "True / False", level: "Easy", points: 1, used: "Used in 2 exams", title: "In TypeScript, the readonly modifier prevents direct property reassignment at compile-time but does not make nested reference objects deeply immutable by default.", answer: "TRUE (Correct Answer)", tags: "#TypeScript #Types #Immutability", author: "Reviewed • Standard Assessment Fall 2024" },
  { id: 4, type: "Short Answer", level: "Medium", points: 3, used: "Ready for inclusion", title: "How does the CSS content-visibility: auto property improve initial rendering performance for long data tables?", rubric: "Skips the rendering work (layout, paint, styling) for off-screen table rows and elements until they approach the viewport, drastically cutting initial Layout latency.", tags: "#CSS #Performance #BrowserRendering", author: "Added 1 week ago" },
];

export const INTERVIEW_SLOTS = [
  { day: 1, hour: 10, title: "Faris Al-Ghamdi", mentor: "Eng. Faisal Al-Harbi", kind: "video" },
  { day: 2, hour: 14, title: "Hessa Al-Dosari", mentor: "Dr. Saud Al-Mutairi", kind: "panel" },
  { day: 3, hour: 11, title: "Reem Al-Hassan", mentor: "Eng. Tariq Al-Shammary", kind: "onsite" },
  { day: 4, hour: 9, title: "Overlap Warning", mentor: "Panel Unavailable", kind: "conflict" },
];

export const PENDING_INTERVIEWS = [
  { name: "Kareem Al-S", id: "STD-4410", track: "Full Stack Engineering", pref: "Morning" },
  { name: "Sarah Al-OT", id: "STD-4482", track: "Cloud Infrastructure", pref: "Afternoon" },
  { name: "Tariq MANS", id: "STD-4399", track: "Data & Backend", pref: "Flexible slots" },
  { name: "Noura Al-Sh", id: "STD-4511", track: "Full Stack Engineering", pref: "Morning" },
  { name: "Ziyad Al-Fal", id: "STD-4402", track: "Cloud Infrastructure", pref: "Afternoon" },
];

export const ADMISSION_ROWS = [
  { initials: "YA", name: "Yousef Al-Harbi", uni: "King Saud University • B.Sc CS", score: "4.8", eval: "Evaluator Consensus 5.0", track: "Full Stack Eng. Cohort A", status: "Shortlisted — Ready", seats: "1 / 4", percent: 75, actions: ["Accept", "Waitlist", "Reject"] },
  { initials: "SA", name: "Sarah Al-Otaibi", uni: "Princess Nourah University • B.Sc IT", score: "4.6", eval: "Evaluator Consensus 5.0", track: "Cloud & DevOps Quota Full", status: "Shortlisted — Ready", seats: "0 / 3", percent: 100, actions: ["Accept", "Waitlist", "Reject"] },
  { initials: "FA", name: "Faisal Al-Mutairi", uni: "KFUPM • B.S. Software Eng.", score: "4.7", eval: "Evaluator Consensus 5.0", track: "Data & Backend Cohort A", status: "Offer Extended", seats: "1 / 2", percent: 50, actions: ["Resend Offer", "Revoke"] },
  { initials: "ZA", name: "Ziyad Al-Fahad", uni: "King Abdulaziz Univ • B.Sc CS", score: "4.2", eval: "Evaluator Consensus 5.0", track: "Cloud & DevOps Quota Full", status: "Shortlisted — Ready", seats: "0 / 3", percent: 100, actions: ["Accept", "Waitlist", "Reject"] },
];

export const APPLICANTS = [
  { name: "Fahad Al-Qasim", id: "STD-441033", uni: "King Saud Univ", tags: ["Full Stack", "Coding 94%"], date: "Oct 18, 2024", stage: "New" },
  { name: "Yousef Al-Dosari", id: "STD-441035", uni: "King Saud Univ", tags: ["Cloud Infra", "AWS Certified"], date: "Oct 19, 2024", stage: "New" },
  { name: "Rayan Al-Harbi", id: "STD-442190", uni: "Princess Nourah Univ", tags: ["Data & Backend", "SQL Bench"], date: "Oct 20, 2024", stage: "New" },
  { name: "Nouf Al-Ghamdi", id: "STD-438910", uni: "KFUPM", tags: ["Data & Backend", "Dean's Honors"], date: "Oct 16, 2024", stage: "Shortlisted" },
  { name: "Reem Al-Mousa", id: "STD-441034", uni: "Princess Nourah Univ", tags: ["Full Stack", "React & TypeScript"], date: "Oct 17, 2024", stage: "Shortlisted" },
  { name: "Khalid Al-Subaie", id: "STD-440212", uni: "Imam Univ", tags: ["Cloud Infra", "Terraform CI/CD"], date: "Oct 15, 2024", stage: "Shortlisted" },
  { name: "Kareem Al-Sayed", id: "STD-441029", uni: "King Saud Univ", tags: ["Full Stack", "Tech Screen 92%"], date: "Oct 14, 2024", stage: "Interviewing" },
  { name: "Sarah Al-Otaibi", id: "STD-439201", uni: "Princess Nourah Univ", tags: ["Cloud Infra", "Kubernetes Native"], date: "Oct 13, 2024", stage: "Interviewing" },
  { name: "Ziyad Al-Fahad", id: "STD-438991", uni: "Imam Univ", tags: ["Cloud Infra", "K8s & Microservices"], date: "Oct 09, 2024", stage: "Accepted" },
  { name: "Tariq Mansour", id: "STD-439054", uni: "KFUPM", tags: ["Full Stack", "Spring Boot & React"], date: "Oct 11, 2024", stage: "Accepted" },
  { name: "Faris Al-Ghamdi", id: "STD-440810", uni: "King Abdulaziz Univ", tags: ["Data & Backend", "Diagnostic"], date: "Oct 08, 2024", stage: "Rejected" },
  { name: "Hani Al-Shehri", id: "STD-439908", uni: "Imam Univ", tags: ["Full Stack", "GPA below 3.00"], date: "Oct 05, 2024", stage: "Rejected" },
];

export const MENTOR_SESSIONS = [
  { time: "09:00 AM", title: "Distributed Systems & Kafka Stream Processing", status: "Completed", detail: "08:00 AM – 10:30 AM • Full Stack & Cloud Track", right: "12/12 Present" },
  { time: "11:30 AM", title: "Kubernetes Ingress & TLS Termination Workshop", status: "In Progress", detail: "11:30 AM – 01:00 PM • Cloud Infrastructure Track", action: "Take Attendance" },
  { time: "03:00 PM", title: "1-on-1 Code Review & PR Clearance", status: "Upcoming", detail: "03:00 PM – 04:30 PM • Data & Backend Track", action: "View Prep Notes" },
];

export const ATTENDANCE = [
  { initials: "KS", name: "Kareem Al-Sayed", id: "STD-441029", track: "Full Stack", checkIn: "08:24 AM", checkOut: "04:32 PM", status: "Present", geofence: "Within 500m geofence" },
  { initials: "SO", name: "Sarah Al-Otaibi", id: "STD-439201", track: "Cloud Infra", checkIn: "08:55 AM", checkOut: "—", status: "Late (25m)", geofence: "Verified Onsite" },
  { initials: "FG", name: "Faris Al-Ghamdi", id: "STD-440810", track: "Backend", checkIn: "—", checkOut: "—", status: "Absent", geofence: "No check-in logged" },
  { initials: "NS", name: "Noura Al-Shehri", id: "STD-440192", track: "Full Stack", checkIn: "08:18 AM", checkOut: "04:30 PM", status: "Present", geofence: "Within 500m geofence" },
];

export const AT_RISK = [
  { initials: "FG", name: "Faris Al-Ghamdi", id: "STD-440810", track: "Backend Track", level: "Critical", attendance: "64% (<70% trigger)", status: "Milestone Status: 2 Overdue Tasks", deficit: "-11% Below Target" },
  { initials: "HB", name: "Hattan Bander", id: "STD-438914", track: "Cloud Systems", level: "Warning", attendance: "Task Deficit 48% Avg Grade", status: "Audit Logs: Missing Wk 6 Log", deficit: "48% / 60%" },
];

export const DAILY_REPORTS = [
  { initials: "KA", name: "Kareem Al-Sayed", id: "STD-441029", uni: "King Saud Univ.", track: "Full Stack Engineering", date: "Nov 20, 2024", sub: "05:14 PM", timing: "ON-TIME", status: "Pending Review" },
  { initials: "SO", name: "Sarah Al-Otaibi", id: "STD-439201", uni: "KFUPM", track: "Cloud Infrastructure", date: "Nov 20, 2024", sub: "06:30 PM", timing: "LATE +1H", status: "Pending Review" },
  { initials: "TM", name: "Tariq Mansour", id: "STD-439054", uni: "Princess Nourah Univ.", track: "Full Stack Engineering", date: "Nov 19, 2024", sub: "04:55 PM", timing: "ON-TIME", status: "Approved" },
  { initials: "NS", name: "Noura Al-Shehri", id: "STD-440192", uni: "King Saud Univ.", track: "Cloud Infrastructure", date: "Nov 19, 2024", sub: "05:02 PM", timing: "ON-TIME", status: "Returned" },
  { initials: "FG", name: "Faris Al-Ghamdi", id: "STD-440810", uni: "King Saud Univ.", track: "Full Stack Engineering", date: "Nov 18, 2024", sub: "04:48 PM", timing: "ON-TIME", status: "Approved" },
];
