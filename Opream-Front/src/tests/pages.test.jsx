import { describe, expect, it, vi } from "vitest";
import { act, render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { I18nProvider } from "../i18n";
import Students from "../pages/Students";
import CollegeAdmin from "../pages/CollegeAdmin";
import MyTraining from "../pages/MyTraining";
import MySchedule from "../pages/MySchedule";
import MyTasks from "../pages/MyTasks";
import MyResults from "../pages/MyResults";
import VerifyCertificate from "../pages/VerifyCertificate";
import CompanyDashboard from "../pages/CompanyDashboard";
import CollegeCompanies from "../pages/CollegeCompanies";
import CompanyMentors from "../pages/CompanyMentors";
import MentorDashboard from "../pages/MentorDashboard";
import MentorTasks from "../pages/MentorTasks";
import AdminLogin from "../pages/AdminLogin";
import Register from "../pages/Register";
import { apiRequest } from "../services/apiClient";

vi.mock("../services/apiClient", () => ({
  apiRequest: vi.fn().mockResolvedValue({ data: [] }),
}));

vi.mock("../pages/CosmicOceanBackdrop", () => ({
  default: () => null,
}));

function renderPage(Component, route = "/") {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <I18nProvider>
        <Component />
      </I18nProvider>
    </MemoryRouter>,
  );
}

describe("screen smoke tests", () => {
  it.each([
    [Students, "Student management", "/students"],
    [CollegeAdmin, "Welcome back", "/college-admin"],
    [MyTraining, "My Training & Placement Overview", "/my-training"],
    [MySchedule, "My Schedule & Training Calendar", "/my-schedule"],
    [MyTasks, "My Tasks & Assignments", "/my-tasks"],
    [MyResults, "My Results & Academic Transcript", "/my-results"],
    [VerifyCertificate, "Verify Internship Certificate", "/verify"],
    [CompanyDashboard, "Company Overview & Internship Operations", "/company/dashboard"],
    [CompanyMentors, "Mentors Management", "/company/mentors"],
    [MentorDashboard, "Mentor Operations & Intern Supervision", "/mentor/dashboard"],
    [MentorTasks, "Grade Submission", "/mentor/tasks"],
  ])("renders %s with its heading", (Component, heading, route) => {
    renderPage(Component, route);
    expect(screen.getByText(new RegExp(heading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"))).toBeInTheDocument();
  });
});

describe("interactive quality checks", () => {
  it("keeps college-admin registration invitation-only and shows role-specific fields", async () => {
    apiRequest.mockReset();
    apiRequest.mockResolvedValue({ data: {} });
    renderPage(Register, "/register");
    await act(async () => { await Promise.resolve(); });
    fireEvent.click(screen.getByRole("button", { name: /College Admin|مسؤول الكلية/ }));
    expect(screen.getByLabelText(/Invitation token|رمز الدعوة/)).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: /Register with an identity provider|التسجيل عبر مزود خارجي/ })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Student.*National ID|طالب.*الرقم القومي/ }));
    expect(screen.getByLabelText(/National ID|الرقم القومي/)).toBeInTheDocument();
    await waitFor(() => expect(apiRequest).toHaveBeenCalledWith("/api/auth/options"));
  });

  it("renders the dedicated admin login without demo credentials", () => {
    render(
      <MemoryRouter initialEntries={["/admin/login"]}>
        <I18nProvider>
          <AdminLogin saveUserData={() => null} />
        </I18nProvider>
      </MemoryRouter>,
    );
    expect(screen.getByText(/Secure control center/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Sign in to administration/i })).toBeDisabled();
    expect(screen.queryByText(/Demo account/i)).not.toBeInTheDocument();
  });

  it("shows duplicate error when adding a student with an existing University ID", async () => {
    apiRequest.mockReset();
    apiRequest.mockResolvedValue({ data: [] });
    apiRequest.mockResolvedValueOnce({
      data: [{
        id: 1,
        name_ar: "طالب تجريبي",
        name_en: "Seeded Student",
        national_id: "33333333333333",
        university_id: "20221045",
        email: "seeded@uni.edu.sa",
        department: "Computer Science",
        level: 4,
        gpa: 3.94,
        eligibility: "Eligible",
        placement: "Not placed",
        status: "active",
      }],
    });
    renderPage(Students, "/students");
    await waitFor(() => expect(screen.queryByText("Loading students...")).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: /Add Student/i }));
    const dialog = document.querySelector('[role="dialog"]');
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
    const values = {
      nameAr: "أحمد تجريبي", nameEn: "Ahmed Test", nationalId: "33333333333333",
      universityId: "20221045", email: "dup@uni.edu.sa", mobile: "01123456789",
      department: "Computer Science", gpa: "3.4", season: "Summer 2026",
    };
    Object.entries(values).forEach(([key, value]) => {
      const labels = [...dialog.querySelectorAll("label")];
      const target = labels.find((label) => label.textContent.includes(
        key === "nameAr" ? "Full Name (Arabic)" : key === "nameEn" ? "Full Name (English)" :
        key === "nationalId" ? "National ID" : key === "universityId" ? "University ID" :
        key === "email" ? "Academic email" : key === "mobile" ? "Mobile" :
        key === "department" ? "Department" : key === "gpa" ? "GPA" : "Season",
      ))?.querySelector("input");
      if (target) {
        setter.call(target, value);
        fireEvent.input(target, { target: { value } });
      }
    });
    fireEvent.click([...dialog.querySelectorAll("button")].find((b) => b.textContent.trim() === "Save"));
    expect(dialog.textContent).toMatch(/already registered/i);
  });

  it("does not show a student as added when the API rejects the save", async () => {
    apiRequest.mockReset();
    apiRequest.mockResolvedValueOnce({ data: [] });
    renderPage(Students, "/students");
    await waitFor(() => expect(screen.queryByText("Loading students...")).not.toBeInTheDocument());
    apiRequest.mockRejectedValueOnce(new Error("Backend unavailable"));
    fireEvent.click(screen.getByRole("button", { name: /Add Student/i }));
    const dialog = document.querySelector('[role="dialog"]');
    const values = {
      "Full Name (Arabic)": "أحمد تجريبي",
      "Full Name (English)": "Ahmed Test",
      "National ID": "55555555555555",
      "University ID": "STU5555",
      "Academic email": "new.student@uni.edu.sa",
      Mobile: "01123456789",
      Department: "Computer Science",
    };
    for (const [labelText, value] of Object.entries(values)) {
      const input = [...dialog.querySelectorAll("label")].find((label) => label.textContent.includes(labelText))?.querySelector("input");
      if (input) fireEvent.change(input, { target: { value } });
    }
    fireEvent.click([...dialog.querySelectorAll("button")].find((button) => button.textContent.trim() === "Save"));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Backend unavailable"));
    expect(screen.queryByText("Ahmed Test")).not.toBeInTheDocument();
    expect(apiRequest).toHaveBeenLastCalledWith("/api/students", expect.objectContaining({ method: "POST" }));
  });

  it("adds a company only after the backend returns its record", async () => {
    apiRequest.mockReset();
    apiRequest
      .mockResolvedValueOnce({ data: [] })
      .mockResolvedValueOnce({
        data: {
          id: 17,
          name: "Integration Test Company",
          sector: "Software",
          capacity: 8,
          status: "draft",
          contract_status: "Draft",
        },
      });
    renderPage(CollegeCompanies, "/companies");
    await waitFor(() => expect(screen.queryByText("Loading companies...")).not.toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: /Add Partner Company/i }));
    const dialog = document.querySelector('[role="dialog"]');
    const companyName = [...dialog.querySelectorAll("label")].find((label) => label.textContent.includes("Company name"))?.querySelector("input");
    fireEvent.change(companyName, { target: { value: "Integration Test Company" } });
    fireEvent.click([...dialog.querySelectorAll("button")].find((button) => button.textContent.trim() === "Save"));
    await waitFor(() => expect(screen.getByText("Integration Test Company")).toBeInTheDocument());
    expect(apiRequest).toHaveBeenLastCalledWith("/api/companies", expect.objectContaining({ method: "POST" }));
  });

  it("opens the submit task modal for a task returned by the API", async () => {
    // MyTasks loads the student's active placements first, then the tasks of each placement.
    apiRequest.mockReset();
    apiRequest.mockImplementation(async (path) => {
      if (path.startsWith("/api/placements?")) return { data: [{ id: 7 }] };
      if (path === "/api/placements/7/tasks") {
        return {
          data: [{
            id: 1,
            title: "Integration Task",
            description: "Submit a repository link",
            due_at: null,
            status: "assigned",
            submission_status: "assigned",
          }],
        };
      }
      return { data: [] };
    });
    renderPage(MyTasks, "/my-tasks");
    await waitFor(() => expect(screen.getAllByText("Integration Task")).toHaveLength(2));
    fireEvent.click(screen.getByRole("button", { name: /Submit Task/i }));
    expect(document.querySelector('[role="dialog"]').textContent).toMatch(/Submit Task Deliverable/i);
  });

  it("shows not-found for an invalid certificate number", () => {
    renderPage(VerifyCertificate, "/verify");
    const input = document.querySelector("input");
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
    setter.call(input, "WRONG-NUMBER");
    fireEvent.input(input, { target: { value: "WRONG-NUMBER" } });
    fireEvent.click(screen.getByRole("button", { name: /^Verify$/i }));
    expect(screen.getByText(/Certificate not found/i)).toBeInTheDocument();
  });
});
