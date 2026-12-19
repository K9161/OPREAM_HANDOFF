// Client-side validation improves feedback; backend validation remains authoritative.

const same = (list, key, value, ignoreId) =>
  list.some((row) => String(row[key] || "").toLowerCase() === String(value || "").toLowerCase() && row.id !== ignoreId);

export function normalizeStudent(row) {
  return {
    nameAr: String(row.nameAr || "").trim(),
    nameEn: String(row.nameEn || "").trim(),
    nationalId: String(row.nationalId || "").trim(),
    universityId: String(row.universityId || "").trim(),
    email: String(row.email || "").trim().toLowerCase(),
    mobile: String(row.mobile || "").trim(),
    department: String(row.department || "").trim(),
    level: Number(row.level),
    gpa: row.gpa === "" || row.gpa === undefined || row.gpa === null ? null : Number(row.gpa),
    season: String(row.season || "Summer 2026").trim(),
  };
}

export function validateStudent(row, existing = [], { ignoreId = null } = {}) {
  const value = normalizeStudent(row);
  const errors = {};

  if (!value.nameAr) errors.nameAr = "Full name (Arabic) is required.";
  else if (!/^[\u0600-\u06FF\s]{3,100}$/.test(value.nameAr)) errors.nameAr = "Use 3–100 Arabic letters and spaces.";

  if (!value.nameEn) errors.nameEn = "Full name (English) is required.";
  else if (value.nameEn.length < 3 || value.nameEn.length > 100) errors.nameEn = "Use 3–100 characters.";

  if (!/^[A-Za-z0-9]{4,20}$/.test(value.universityId)) errors.universityId = "University ID must be 4–20 alphanumeric characters.";
  else if (same(existing, "universityId", value.universityId, ignoreId)) {
    errors.universityId = "This University ID is already registered.";
  }

  if (!/^\d{14}$/.test(value.nationalId)) errors.nationalId = "National ID must be exactly 14 digits.";
  else if (same(existing, "nationalId", value.nationalId, ignoreId)) errors.nationalId = "This national ID is already registered.";

  if (!/^\S+@\S+\.\S+$/.test(value.email)) errors.email = "Enter a valid academic email.";
  else if (same(existing, "email", value.email, ignoreId)) errors.email = "This academic email is already in use.";

  if (!/^01\d{9}$/.test(value.mobile)) errors.mobile = "Mobile number must be 11 digits and start with 01.";

  if (![1, 2, 3, 4].includes(value.level)) errors.level = "Level must be 1, 2, 3 or 4.";

  if (value.gpa !== null && (Number.isNaN(value.gpa) || value.gpa < 0 || value.gpa > 4)) {
    errors.gpa = "GPA must be between 0.00 and 4.00.";
  }

  if (!value.department) errors.department = "Department is required.";

  return { errors, value };
}

export function parseCsv(text) {
  const rows = String(text || "").trim().split(/\r?\n/).filter(Boolean);
  if (rows.length < 2) return [];
  const keys = rows[0].split(",").map((key) => key.trim());
  return rows.slice(1).map((line) => {
    const values = line.split(",").map((value) => value.trim());
    return { _source: line, ...Object.fromEntries(keys.map((key, index) => [key, values[index] || ""])) };
  });
}

export function downloadText(filename, content, type = "text/csv;charset=utf-8") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
