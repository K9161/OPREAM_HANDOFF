
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  createBrowserRouter,
  Navigate,
  RouterProvider,
} from "react-router-dom";

import Layout from "./Component/Layout";
import Login from "./pages/Login";
import Register from "./pages/Register";
import AuthCallback from "./pages/AuthCallback";
import ProtectedRoute from "./Component/ProtectedRoute";
import Profile from "./Component/profile";
import Exams from "./pages/Exams";
import Applications from "./pages/Applications";
import Notifications from "./pages/Notifications";
import Internship from "./pages/internship";
import InternshipDetails from "./pages/InternshipDetails";
import ApplyInternship from "./pages/ApplyInternship";
import ExamTaking from "./pages/ExamTaking";
import Students from "./pages/Students";
import CollegeAdmin from "./pages/CollegeAdmin";
import AccountRequests from "./pages/AccountRequests";
import AccountUnderReview from "./pages/AccountUnderReview";
import VerifyEmailCode from "./pages/VerifyEmailCode";
import MyProgress from "./pages/MyProgress";
import MyTraining from "./pages/MyTraining";
import MySchedule from "./pages/MySchedule";
import MyTasks from "./pages/MyTasks";
import MyResults from "./pages/MyResults";
import CollegeCompanies from "./pages/CollegeCompanies";
import CollegeApprovals from "./pages/CollegeApprovals";
import CollegeResults from "./pages/CollegeResults";
import CollegePlacements from "./pages/CollegePlacements";
import VerifyCertificate from "./pages/VerifyCertificate";
import CompanyDashboard from "./pages/CompanyDashboard";
import CompanyBranches from "./pages/CompanyBranches";
import CompanyMentors from "./pages/CompanyMentors";
import CompanyOpportunities from "./pages/CompanyOpportunities";
import CompanyQuestions from "./pages/CompanyQuestions";
import CompanyInterviews from "./pages/CompanyInterviews";
import CompanyDecisions from "./pages/CompanyDecisions";
import CompanyApplicants from "./pages/CompanyApplicants";
import MentorDashboard from "./pages/MentorDashboard";
import MentorTasks from "./pages/MentorTasks";
import MentorReports from "./pages/MentorReports";
import TrainingSeasons from "./pages/TrainingSeasons";
import ImportStudents from "./pages/ImportStudents";
import Notfound from "./pages/Notfound";
import "./index.css";
import { I18nProvider } from "./i18n";
import Statesuccess from "./pages/Forgetpassword/Statesuccess";
import ResetPassword from "./pages/Forgetpassword/Resetpassword";
import ForgotPassword from "./pages/Forgetpassword/ForgotPassword";
import AdminLogin from "./pages/AdminLogin";
import { apiRequest } from "./services/apiClient";
import RolePermissions from "./pages/RolePermissions";
import CollegeMentors from "./pages/CollegeMentors";
import { landingPathForUser, permissionForPath } from "./services/routePermissions";
import Passkeys from "./pages/Passkeys";
import AdminInvitations from "./pages/AdminInvitations";

export default function App() {
  const [userData, setUserData] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const saveUserData = useCallback(async function saveUserData() {
    try {
      const response = await apiRequest("/api/auth/me");
      const profile = response.data || response;
      if (!profile?.id || !profile?.role) throw new Error("The server returned an invalid user profile.");
      localStorage.setItem("opream_user", JSON.stringify(profile));
      setUserData(profile);
      setAuthLoading(false);
      return profile;
    } catch (error) {
      if (import.meta.env.DEV && error.status !== 401) console.warn("SESSION ERROR:", error.message);
      localStorage.removeItem("userToken");
      sessionStorage.removeItem("uip_access_token");
      sessionStorage.removeItem("uip_refresh_token");
      localStorage.removeItem("opream_user");
      setUserData(null);
      setAuthLoading(false);
      return null;
    }
  }, []);

  useEffect(() => {
    // Session restoration must publish the restored user into React state on mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    saveUserData();
  }, [saveUserData]);

  const logOut = useCallback(async () => {
    try {
      await apiRequest("/api/auth/logout", { method: "POST", body: JSON.stringify({}) });
    } catch (error) {
      if (import.meta.env.DEV) console.warn("LOGOUT REQUEST FAILED:", error.message);
    }
    localStorage.removeItem("userToken");
    localStorage.removeItem("opream_user");
    sessionStorage.removeItem("uip_access_token");
    sessionStorage.removeItem("uip_refresh_token");
    setUserData(null);
    window.location.href = "/login";
  }, []);

  const router = useMemo(() => createBrowserRouter([
    {
      path: "/login",
      element: <Login saveUserData={saveUserData} />,
    },
    {
      path: "/register",
      element: <Register />,
    },
    {
      path: "/register/admin",
      element: <Register />,
    },
    {
      path: "/verify-email",
      element: <VerifyEmailCode />,
    },
    {
      path: "/verify-email-code",
      element: <VerifyEmailCode />,
    },
    {
      path: "/account-under-review",
      element: <AccountUnderReview />,
    },
    {
      path: "/auth/callback",
      element: <AuthCallback saveUserData={saveUserData} />,
    },
    {
      path: "/admin/login",
      element: <AdminLogin saveUserData={saveUserData} />,
    },
    {
      path: "/forgot-password",
      element: <ForgotPassword />,
    },
    {
      path: "/Statesuccess",
      element: <Statesuccess />,
    },
    {
      path: "/reset-password",
      element: <ResetPassword />,
    },
    {
      path: "/verify",
      element: <VerifyCertificate />,
    },
    {
      path: "/",
      element: <Layout userData={userData} logOut={logOut} />,
      children: [
        {
          index: true,
          element: authLoading
            ? <div className="flex min-h-[50vh] items-center justify-center" role="status">Loading your workspace...</div>
            : <Navigate to={userData ? landingPathForUser(userData) : "/login"} replace />,
        },
        {
          path: "access-required",
          element: (
            <ProtectedRoute userData={userData} loading={authLoading}>
              {landingPathForUser(userData) !== "/access-required"
                ? <Navigate to={landingPathForUser(userData)} replace />
                : (
                  <section className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                    <h1 className="text-xl font-bold text-slate-900">لا توجد صفحات متاحة لهذا الحساب</h1>
                    <p className="mt-3 text-sm text-slate-600">لا توجد صلاحيات صفحات مفعّلة حاليًا. تواصل مع مسؤول النظام لمراجعة وصول الحساب.</p>
                    <p className="mt-2 text-xs text-slate-500">No pages are currently enabled for this account. Contact your administrator to review access.</p>
                  </section>
                )}
            </ProtectedRoute>
          ),
        },
        {
          path: "internship",
          element: (
            <ProtectedRoute userData={userData} loading={authLoading} requiredPermission={permissionForPath("/internship")}>
              <Internship />
            </ProtectedRoute>
          ),
        },
        {
          path: "internship/:id",
          element: (
            <ProtectedRoute userData={userData} loading={authLoading} requiredPermission={permissionForPath("/internship")}>
              <InternshipDetails />
            </ProtectedRoute>
          ),
        },
        {
          path: "internship/:id/apply",
          element: (
            <ProtectedRoute userData={userData} loading={authLoading} requiredPermission={permissionForPath("/internship")}>
              <ApplyInternship />
            </ProtectedRoute>
          ),
        },
        {
          path: "exams/:id/take",
          element: (
            <ProtectedRoute userData={userData} loading={authLoading} requiredPermission={permissionForPath("/exams")}>
              <ExamTaking />
            </ProtectedRoute>
          ),
        },
        {
          path: "profile",
          element: (
            <ProtectedRoute userData={userData} loading={authLoading} requiredPermission={permissionForPath("/profile")}>
              <Profile userData={userData} />
            </ProtectedRoute>
          ),
        },
        {
          path: "security/passkeys",
          element: (
            <ProtectedRoute userData={userData} loading={authLoading} requiredPermission="shared.profile.view">
              <Passkeys />
            </ProtectedRoute>
          ),
        },
        {
          path: "college-admin/invitations",
          element: (
            <ProtectedRoute userData={userData} loading={authLoading} requiredPermission="college.permissions.manage">
              <AdminInvitations />
            </ProtectedRoute>
          ),
        },
        {
          path: "exams",
          element: (
            <ProtectedRoute userData={userData} loading={authLoading} requiredPermission={permissionForPath("/exams")}>
              <Exams />
            </ProtectedRoute>
          ),
        },
        {
          path: "applications",
          element: (
            <ProtectedRoute userData={userData} loading={authLoading} requiredPermission={permissionForPath("/applications")}>
              <Applications />
            </ProtectedRoute>
          ),
        },
        {
          path: "notifications",
          element: (
            <ProtectedRoute userData={userData} loading={authLoading} requiredPermission={permissionForPath("/notifications")}>
              <Notifications />
            </ProtectedRoute>
          ),
        },
        {
          path: "college-admin",
          element: (
            <ProtectedRoute userData={userData} loading={authLoading} allowedRoles={["admin", "super_admin", "college_admin", "college"]} requiredPermission={permissionForPath("/college-admin")}>
              <CollegeAdmin />
            </ProtectedRoute>
          ),
        },
        {
          path: "college/account-requests",
          element: (
            <ProtectedRoute
              userData={userData}
              loading={authLoading}
              allowedRoles={["college_admin"]}
              requiredPermission={permissionForPath("/college/account-requests")}
            >
              <AccountRequests />
            </ProtectedRoute>
          ),
        },
        {
          path: "students",
          element: (
            <ProtectedRoute userData={userData} loading={authLoading} allowedRoles={["admin", "super_admin", "college_admin", "college"]} requiredPermission={permissionForPath("/students")}>
              <Students />
            </ProtectedRoute>
          ),
        },
        {
          path: "training-seasons",
          element: (
            <ProtectedRoute userData={userData} loading={authLoading} allowedRoles={["admin", "super_admin", "college_admin", "college"]} requiredPermission={permissionForPath("/training-seasons")}>
              <TrainingSeasons />
            </ProtectedRoute>
          ),
        },
        {
          path: "import-students",
          element: (
            <ProtectedRoute userData={userData} loading={authLoading} allowedRoles={["admin", "super_admin", "college_admin", "college"]} requiredPermission={permissionForPath("/import-students")}>
              <ImportStudents />
            </ProtectedRoute>
          ),
        },
        {
          path: "role-permissions",
          element: (
            <ProtectedRoute userData={userData} loading={authLoading} allowedRoles={["college_admin"]} requiredPermission={permissionForPath("/role-permissions")}>
              <RolePermissions userData={userData} refreshUser={saveUserData} />
            </ProtectedRoute>
          ),
        },
        ...[
          ["my-training", MyTraining, ["student"]],
          ["my-schedule", MySchedule, ["student"]],
          ["my-tasks", MyTasks, ["student", "mentor"]],
          ["my-results", MyResults, ["student"]],
          ["my-progress", MyProgress, ["student"]],
          ["college/companies", CollegeCompanies, ["admin", "super_admin", "college_admin", "college"]],
          ["college/mentors", CollegeMentors, ["admin", "super_admin", "college_admin", "college"]],
          ["college/approvals", CollegeApprovals, ["admin", "super_admin", "college_admin", "college"]],
          ["college/results", CollegeResults, ["admin", "super_admin", "college_admin", "college"]],
          ["college/placements", CollegePlacements, ["admin", "super_admin", "college_admin", "college"]],
          ["company/dashboard", CompanyDashboard, ["company_admin", "company"]],
          ["company/branches", CompanyBranches, ["company_admin", "company"]],
          ["company/mentors", CompanyMentors, ["company_admin", "company"]],
          ["company/opportunities", CompanyOpportunities, ["company_admin", "company"]],
          ["company/questions", CompanyQuestions, ["company_admin", "company"]],
          ["company/interviews", CompanyInterviews, ["company_admin", "company"]],
          ["company/decisions", CompanyDecisions, ["company_admin", "company"]],
          ["company/applicants", CompanyApplicants, ["company_admin", "company"]],
          ["mentor/dashboard", MentorDashboard, ["mentor"]],
          ["mentor/tasks", MentorTasks, ["mentor"]],
          ["mentor/reports", MentorReports, ["mentor"]],
        ].map(([path, Component, allowedRoles]) => ({
          path,
          element: (
            <ProtectedRoute userData={userData} loading={authLoading} allowedRoles={allowedRoles} requiredPermission={permissionForPath(`/${path}`)}>
              <Component />
            </ProtectedRoute>
          ),
        })),
        {
          path: "*",
          element: (
            <ProtectedRoute userData={userData} loading={authLoading}>
              <Notfound />
            </ProtectedRoute>
          ),
        },
      ],
    },
  ]), [userData, authLoading, logOut, saveUserData]);

  return (
    <I18nProvider>
      <RouterProvider router={router} />
    </I18nProvider>
  );
}
