const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const NON_NEGATIVE_INT_REGEX = /^\d+$/;

export function isValidIsoDate(value) {
  if (!ISO_DATE_REGEX.test(value)) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export function validateEmployeeForm(rawValues) {
  const fieldErrors = {};

  const name = typeof rawValues.name === 'string' ? rawValues.name.trim() : '';
  const department =
    typeof rawValues.department === 'string' ? rawValues.department.trim() : '';
  const job_role =
    typeof rawValues.job_role === 'string' ? rawValues.job_role.trim() : '';
  const joining_date =
    typeof rawValues.joining_date === 'string' ? rawValues.joining_date.trim() : '';
  const experienceRaw =
    typeof rawValues.experience === 'string'
      ? rawValues.experience.trim()
      : String(rawValues.experience ?? '').trim();
  const salaryRaw =
    typeof rawValues.salary === 'string'
      ? rawValues.salary.trim()
      : String(rawValues.salary ?? '').trim();

  if (!name) {
    fieldErrors.name = 'Full name is required.';
  }

  if (!department) {
    fieldErrors.department = 'Department is required.';
  }

  if (!job_role) {
    fieldErrors.job_role = 'Job role is required.';
  }

  if (!joining_date) {
    fieldErrors.joining_date = 'Joining date is required.';
  } else if (!isValidIsoDate(joining_date)) {
    fieldErrors.joining_date = 'Enter a valid date in YYYY-MM-DD format.';
  }

  let experience = NaN;
  if (!experienceRaw) {
    fieldErrors.experience = 'Experience is required.';
  } else if (!NON_NEGATIVE_INT_REGEX.test(experienceRaw)) {
    fieldErrors.experience = 'Experience must be a non-negative whole number.';
  } else {
    experience = Number(experienceRaw);
    if (!Number.isSafeInteger(experience) || experience < 0) {
      fieldErrors.experience = 'Experience must be a non-negative whole number.';
    }
  }

  let salary = NaN;
  if (!salaryRaw) {
    fieldErrors.salary = 'Salary is required.';
  } else {
    salary = Number(salaryRaw);
    if (!Number.isFinite(salary) || salary < 0) {
      fieldErrors.salary = 'Salary must be a non-negative number.';
    }
  }

  const isValid = Object.keys(fieldErrors).length === 0;

  return {
    isValid,
    fieldErrors,
    payload: isValid
      ? { name, department, job_role, experience, salary, joining_date }
      : null,
  };
}
