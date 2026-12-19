export function getUserRole(userData) {
  return userData?.user?.role || userData?.role || null;
}

export function normalizeRole(role) {
  const normalized = String(role || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  if (normalized === "company_admin") return "company";
  if (normalized === "college") return "college_admin";
  return normalized;
}
