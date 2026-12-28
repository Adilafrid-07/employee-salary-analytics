const POSITIVE_INT_REGEX = /^[1-9]\d*$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoDate(value) {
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

function validateEmployeeId(req, res, next) {
  const rawId = req.params.id;

  if (typeof rawId !== 'string' || !POSITIVE_INT_REGEX.test(rawId)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid employee ID. Must be a positive integer.',
    });
  }

  const parsedId = Number(rawId);
  if (!Number.isSafeInteger(parsedId) || parsedId <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Invalid employee ID. Must be a positive integer.',
    });
  }

  req.employeeId = parsedId;
  return next();
}

function validateRequiredString(value, fieldName, errors) {
  if (typeof value !== 'string') {
    errors.push(`${fieldName} is required and must be a non-empty string.`);
    return null;
  }

  const trimmed = value.trim();
  if (trimmed.length === 0) {
    errors.push(`${fieldName} is required and cannot be empty.`);
    return null;
  }

  return trimmed;
}

function validateEmployeePayload(req, res, next) {
  const body = req.body;

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({
      success: false,
      message: 'Request body must be a valid JSON object.',
    });
  }

  const errors = [];

  const name = validateRequiredString(body.name, 'name', errors);
  const department = validateRequiredString(body.department, 'department', errors);
  const job_role = validateRequiredString(body.job_role, 'job_role', errors);
  const joining_date = validateRequiredString(body.joining_date, 'joining_date', errors);

  if (joining_date !== null && !isValidIsoDate(joining_date)) {
    errors.push('joining_date must be a valid date in YYYY-MM-DD format.');
  }

  const { experience, salary } = body;

  if (
    typeof experience !== 'number' ||
    !Number.isFinite(experience) ||
    !Number.isInteger(experience) ||
    experience < 0
  ) {
    errors.push('experience must be a non-negative integer.');
  }

  if (typeof salary !== 'number' || !Number.isFinite(salary) || salary < 0) {
    errors.push('salary must be a non-negative number.');
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed.',
      errors,
    });
  }

  req.validatedEmployee = {
    name,
    department,
    job_role,
    experience,
    salary,
    joining_date,
  };

  return next();
}

module.exports = {
  validateEmployeeId,
  validateEmployeePayload,
};
