import { describe, expect, it } from "vitest";
import { loadState, saveState, resetState } from "../data/localStore";
import { STUDENTS, INITIAL_STATE } from "../data/staticData";

describe("local demo store", () => {
  it("returns the initial state when nothing is saved", () => {
    expect(loadState().students).toHaveLength(STUDENTS.length);
    expect(loadState().eligibilityHistory).toEqual([]);
  });

  it("persists and reloads mutations", () => {
    const state = loadState();
    state.students.push({ ...STUDENTS[0], id: 99, universityId: "99999999" });
    state.examResults = { 1: { score: 85 } };
    saveState(state);
    const reloaded = loadState();
    expect(reloaded.students).toHaveLength(STUDENTS.length + 1);
    expect(reloaded.examResults[1].score).toBe(85);
  });

  it("migrates an old student shape and keeps saved data", () => {
    localStorage.setItem("opream_frontend_state_v1", JSON.stringify({
      students: [{ id: 1, studentId: "OLD", name: "Old Student", email: "old@x.com", department: "CS", gpa: 3.5 }],
      applications: [{ id: "app-x" }],
    }));
    const state = loadState();
    expect(state.students[0]).toHaveProperty("nationalId");
    expect(state.students).toHaveLength(STUDENTS.length);
    expect(state.applications).toEqual([{ id: "app-x" }]);
    expect(state.eligibilityHistory).toEqual([]);
  });

  it("keeps eligibility history", () => {
    const state = loadState();
    state.eligibilityHistory = [{ studentId: 1, eligibility: "Not Eligible", reason: "Below threshold", at: "2026-01-01" }];
    saveState(state);
    expect(loadState().eligibilityHistory[0].reason).toBe("Below threshold");
  });

  it("resets to defaults", () => {
    saveState({ ...INITIAL_STATE, students: [] });
    expect(resetState().students).toHaveLength(STUDENTS.length);
    expect(localStorage.getItem("opream_frontend_state_v1")).toBeNull();
  });
});
