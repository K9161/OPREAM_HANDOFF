import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import ProtectedRoute from "../Component/ProtectedRoute";
import { normalizeRole } from "../services/authRoles";

describe("role and permission route guards", () => {
  it("normalizes legacy company and college role names", () => {
    expect(normalizeRole("company_admin")).toBe("company");
    expect(normalizeRole("college")).toBe("college_admin");
  });

  it("enforces permissions even when no allowed role list is provided", () => {
    render(
      <MemoryRouter initialEntries={["/internship"]}>
        <Routes>
          <Route
            path="/internship"
            element={
              <ProtectedRoute userData={{ role: "company", permissions: [] }} requiredPermission="student.internships.view">
                <p>Internship content</p>
              </ProtectedRoute>
            }
          />
          <Route path="/" element={<p>Role home</p>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText("Role home")).toBeInTheDocument();
    expect(screen.queryByText("Internship content")).not.toBeInTheDocument();
  });
});
