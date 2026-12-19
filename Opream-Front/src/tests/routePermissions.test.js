import { describe, expect, it } from "vitest";
import { landingPathForUser } from "../services/routePermissions";

describe("role dashboard landing", () => {
  it.each([
    ["student", "student.internships.view", "/internship"],
    ["mentor", "mentor.dashboard.view", "/mentor/dashboard"],
    ["company", "company.dashboard.view", "/company/dashboard"],
    ["college_admin", "college.students.import", "/import-students"],
  ])("opens the preferred page for %s", (role, permission, expectedPath) => {
    expect(landingPathForUser({ role, permissions: [permission] })).toBe(expectedPath);
  });

  it("falls back to the first authorized page when the default is disabled", () => {
    expect(landingPathForUser({
      role: "student",
      permissions: ["student.results.view"],
    })).toBe("/my-results");
  });

  it("supports legacy role names and handles accounts with no page access", () => {
    expect(landingPathForUser({
      role: "company_admin",
      permissions: ["company.applicants.view"],
    })).toBe("/company/applicants");
    expect(landingPathForUser({ role: "student", permissions: [] })).toBe("/access-required");
  });
});
