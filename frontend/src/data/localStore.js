import { INITIAL_STATE } from "./staticData";

const KEY = "opream_frontend_state_v1";

const clone = (value) => JSON.parse(JSON.stringify(value));

// Local-only demo state. No network requests are made anywhere in the app.
export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      const merged = { ...clone(INITIAL_STATE), ...saved };
      if (!Array.isArray(merged.students) || !merged.students.length || !("nationalId" in merged.students[0])) {
        merged.students = clone(INITIAL_STATE.students);
      }
      merged.eligibilityHistory = Array.isArray(saved.eligibilityHistory) ? saved.eligibilityHistory : [];
      return merged;
    }
  } catch {
    // fall through to the default data
  }
  return clone(INITIAL_STATE);
}

export function saveState(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function resetState() {
  localStorage.removeItem(KEY);
  return clone(INITIAL_STATE);
}
