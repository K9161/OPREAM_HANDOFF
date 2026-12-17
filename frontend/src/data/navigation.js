// Shared navigation definition used by the sidebar and the page header.

export const NAV_GROUPS = [
  {
    key: "mentor",
    label: { en: "Mentor Portal", ar: "بوابة المشرف" },
    items: [
      { to: "/mentor/dashboard", label: { en: "Dashboard & Attendance", ar: "لوحة المتابعة والحضور" } },
      { to: "/mentor/tasks", label: { en: "Task Creation", ar: "إنشاء المهام" } },
      { to: "/mentor/reports", label: { en: "Reports Review", ar: "مراجعة التقارير" } },
    ],
  },
  {
    key: "company",
    label: { en: "Company Admin", ar: "مسؤول الشركة" },
    items: [
      { to: "/company/dashboard", label: { en: "Dashboard", ar: "لوحة التحكم" } },
      { to: "/company/branches", label: { en: "Branches", ar: "الفروع" } },
      { to: "/company/mentors", label: { en: "Mentors", ar: "المشرفون" } },
      { to: "/company/opportunities", label: { en: "Opportunities Wizard", ar: "معالج الفرص" } },
      { to: "/company/applicants", label: { en: "Applicant Board", ar: "لوحة المتقدمين" } },
      { to: "/company/questions", label: { en: "Question Bank", ar: "بنك الأسئلة" } },
      { to: "/company/interviews", label: { en: "Interviews Scheduler", ar: "جدولة المقابلات" } },
      { to: "/company/decisions", label: { en: "Decision board", ar: "لوحة القرارات" } },
    ],
  },
  {
    key: "college",
    label: { en: "College Admin", ar: "مسؤول الكلية" },
    items: [
      { to: "/college-admin", label: { en: "Dashboard", ar: "لوحة التحكم" } },
      { to: "/college/approvals", label: { en: "Opportunity Approval", ar: "اعتماد الفرص" } },
      { to: "/college/account-requests", label: { en: "Account Requests", ar: "طلبات الحسابات" } },
      { to: "/students", label: { en: "Student Management", ar: "إدارة الطلاب" } },
      { to: "/college/companies", label: { en: "Company Management", ar: "إدارة الشركات" } },
      { to: "/college/mentors", label: { en: "Mentor Management", ar: "إدارة الموجهين" } },
      { to: "/college/results", label: { en: "Student Results", ar: "نتائج الطلاب" } },
      { to: "/college/placements", label: { en: "Placement Approval", ar: "اعتماد التعيينات" } },
      { to: "/import-students", label: { en: "Bulk Import", ar: "استيراد جماعي" } },
      { to: "/role-permissions", label: { en: "Role & Permissions", ar: "إدارة الصلاحيات والأدوار" } },
    ],
  },
  {
    key: "student",
    label: { en: "Student Workspace", ar: "مساحة الطالب" },
    items: [
      { to: "/internship", label: { en: "Internships", ar: "التدريبات" } },
      { to: "/applications", label: { en: "My Applications", ar: "طلباتي" } },
      { to: "/my-training", label: { en: "My Training", ar: "تدريبي" } },
      { to: "/my-tasks", label: { en: "My Tasks", ar: "مهامي" } },
      { to: "/exams", label: { en: "My Exam", ar: "امتحاناتي" } },
      { to: "/my-schedule", label: { en: "My Schedule", ar: "جدولي" } },
      { to: "/my-results", label: { en: "My Results", ar: "نتائحي" } },
      { to: "/my-progress", label: { en: "My Progress", ar: "تقدّمي" } },
    ],
  },
];

export function findNavItem(pathname) {
  const exact = NAV_GROUPS.flatMap((group) => group.items).find((item) => item.to === pathname);
  if (exact) return exact;
  return NAV_GROUPS.flatMap((group) => group.items).find((item) => pathname.startsWith(`${item.to}/`));
}

export function navLabel(pathname, language) {
  const item = findNavItem(pathname);
  if (!item) return language === "ar" ? "البوابة" : "Portal";
  return item.label[language === "ar" ? "ar" : "en"];
}
