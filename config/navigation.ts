export type NavItem = {
  href: string;
  label: string;
  icon:
    | "dashboard"
    | "subjects"
    | "past-papers"
    | "resources"
    | "practice"
    | "exams"
    | "results"
    | "ai-tutor"
    | "analytics"
    | "notifications"
    | "subscription"
    | "settings"
    | "users"
    | "levels"
    | "topics"
    | "questions"
    | "review"
    | "payments"
    | "announcements"
    | "audit";
};

export const studentNavItems: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/subjects", label: "My Subjects", icon: "subjects" },
  { href: "/past-questions", label: "Past Papers", icon: "past-papers" },
  { href: "/resources", label: "Resources", icon: "resources" },
  { href: "/practice", label: "Practice", icon: "practice" },
  { href: "/examinations", label: "Mock Exams", icon: "exams" },
  { href: "/results", label: "Results", icon: "results" },
  { href: "/ai-tutor", label: "AI Tutor", icon: "ai-tutor" },
  { href: "/analytics", label: "Analytics", icon: "analytics" },
  { href: "/notifications", label: "Notifications", icon: "notifications" },
  { href: "/subscription", label: "Subscription", icon: "subscription" },
  { href: "/settings", label: "Settings", icon: "settings" },
];

export const teacherNavItems: NavItem[] = [
  { href: "/teacher", label: "Overview", icon: "dashboard" },
  { href: "/teacher/subjects", label: "Assigned Subjects", icon: "subjects" },
  { href: "/teacher/questions", label: "Questions", icon: "questions" },
  { href: "/teacher/resources", label: "Resources", icon: "resources" },
  { href: "/teacher/submissions", label: "Submissions", icon: "review" },
];

export const adminNavItems: NavItem[] = [
  { href: "/admin", label: "Overview", icon: "dashboard" },
  { href: "/admin/users", label: "Users & Roles", icon: "users" },
  { href: "/admin/levels", label: "Exam Levels", icon: "levels" },
  { href: "/admin/subjects", label: "Subjects", icon: "subjects" },
  { href: "/admin/topics", label: "Topics", icon: "topics" },
  { href: "/admin/questions", label: "Question Bank", icon: "questions" },
  { href: "/admin/past-papers", label: "Past Papers", icon: "past-papers" },
  { href: "/admin/mock-exams", label: "Mock Exams", icon: "exams" },
  { href: "/admin/content-review", label: "Content Review", icon: "review" },
  { href: "/admin/plans", label: "Plans & Pricing", icon: "subscription" },
  { href: "/admin/payments", label: "Payments", icon: "payments" },
  { href: "/admin/announcements", label: "Announcements", icon: "announcements" },
  { href: "/admin/audit-logs", label: "Audit Logs", icon: "audit" },
  { href: "/admin/settings", label: "System Settings", icon: "settings" },
];
