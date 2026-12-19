import { describe, expect, it } from "vitest";
import { validateStudent, normalizeStudent, parseCsv } from "../data/validation";
import { STUDENTS } from "../data/staticData";

const valid = {
  nameAr: "أحمد العتيبي", nameEn: "Ahmed Al-Otaibi", nationalId: "10000000000099",
  universityId: "20239999", email: "ahmed@uni.edu.sa", mobile: "01123456789",
  department: "Computer Science", level: 4, gpa: "3.5", season: "Summer 2026",
};

describe("student validation", () => {
  it("accepts a fully valid record", () => {
    const { errors } = validateStudent(valid, STUDENTS);
    expect(errors).toEqual({});
  });

  it("rejects a non-Arabic name in the Arabic name field", () => {
    const { errors } = validateStudent({ ...valid, nameAr: "Ahmed" }, STUDENTS);
    expect(errors.nameAr).toMatch(/Arabic/);
  });

  it("requires an exactly 14-digit national ID", () => {
    expect(validateStudent({ ...valid, nationalId: "123" }, STUDENTS).errors.nationalId).toMatch(/14 digits/);
  });

  it("requires a 4-20 alphanumeric university ID", () => {
    expect(validateStudent({ ...valid, universityId: "ab" }, STUDENTS).errors.universityId).toBeTruthy();
  });

  it("rejects duplicate university ID, national ID and academic email", () => {
    const taken = STUDENTS[0];
    const { errors } = validateStudent({ ...valid, universityId: taken.universityId, nationalId: taken.nationalId, email: taken.email }, STUDENTS);
    expect(errors.universityId).toMatch(/already registered/);
    expect(errors.nationalId).toMatch(/already registered/);
    expect(errors.email).toMatch(/already in use/);
  });

  it("allows updating the same record in upsert mode", () => {
    const taken = STUDENTS[0];
    const { errors } = validateStudent(
      { ...valid, universityId: taken.universityId, nationalId: taken.nationalId, email: taken.email },
      STUDENTS,
      { mode: "upsert", ignoreId: taken.id },
    );
    expect(errors.universityId).toBeUndefined();
  });

  it("rejects a university ID belonging to another record in upsert mode", () => {
    const { errors } = validateStudent({ ...valid, universityId: STUDENTS[1].universityId }, STUDENTS, { mode: "upsert", ignoreId: STUDENTS[0].id });
    expect(errors.universityId).toMatch(/already registered/);
  });

  it("requires an 11-digit mobile starting with 01", () => {
    expect(validateStudent({ ...valid, mobile: "02123456789" }, STUDENTS).errors.mobile).toMatch(/11 digits/);
  });

  it("enforces GPA 0-4 and levels 1-4", () => {
    expect(validateStudent({ ...valid, gpa: "4.5" }, STUDENTS).errors.gpa).toMatch(/0.00 and 4.00/);
    expect(validateStudent({ ...valid, level: 8 }, STUDENTS).errors.level).toMatch(/1, 2, 3 or 4/);
  });

  it("trims and lowercases values", () => {
    const value = normalizeStudent({ ...valid, nameAr: "  أحمد العتيبي  ", email: "  Ahmed@Uni.edu.sa " });
    expect(value.nameAr).toBe("أحمد العتيبي");
    expect(value.email).toBe("ahmed@uni.edu.sa");
  });
});

describe("CSV parsing", () => {
  it("parses headers and rows", () => {
    const rows = parseCsv("nameEn,universityId,email\nJohn Doe,12345,john@uni.edu.sa");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ nameEn: "John Doe", universityId: "12345", email: "john@uni.edu.sa" });
  });

  it("returns no rows for a header-only file", () => {
    expect(parseCsv("nameEn,universityId")).toEqual([]);
  });
});
