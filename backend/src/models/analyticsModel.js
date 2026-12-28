const { getDatabase } = require('../config/database');

function round2(value) {
  const num = Number(value);
  return Number.isFinite(num)
    ? Math.round((num + Number.EPSILON) * 100) / 100
    : 0;
}

function getAnalytics() {
  const db = getDatabase();

  const summaryRow = db
    .prepare(`
      SELECT
        COUNT(*) AS totalEmployees,
        COALESCE(SUM(salary), 0) AS totalPayroll,
        COALESCE(AVG(salary), 0) AS averageSalary,
        COALESCE(MAX(salary), 0) AS highestSalary,
        COALESCE(MIN(salary), 0) AS lowestSalary,
        COALESCE(AVG(experience), 0) AS averageExperience,
        COUNT(DISTINCT LOWER(TRIM(department))) AS departmentCount
      FROM employees
    `)
    .get();

  const highestEarner =
    db
      .prepare(`
        SELECT id, name, department, job_role, salary
        FROM employees
        ORDER BY salary DESC, id ASC
        LIMIT 1
      `)
      .get() || null;

  const totalEmployees = Number(summaryRow.totalEmployees) || 0;
  const highestSalary = round2(summaryRow.highestSalary);
  const lowestSalary = round2(summaryRow.lowestSalary);

  const byDepartmentRows = db
    .prepare(`
      SELECT
        MIN(TRIM(department)) AS department,
        COUNT(*) AS employeeCount,
        SUM(salary) AS totalSalary,
        AVG(salary) AS averageSalary,
        MIN(salary) AS minSalary,
        MAX(salary) AS maxSalary,
        AVG(experience) AS averageExperience
      FROM employees
      GROUP BY LOWER(TRIM(department))
      ORDER BY averageSalary DESC, employeeCount DESC, LOWER(MIN(TRIM(department))) ASC
    `)
    .all();

  const byDepartment = byDepartmentRows.map((row) => {
    const count = Number(row.employeeCount) || 0;
    return {
      department: row.department,
      employeeCount: count,
      sharePercent: totalEmployees > 0 ? round2((count / totalEmployees) * 100) : 0,
      totalSalary: round2(row.totalSalary),
      averageSalary: round2(row.averageSalary),
      minSalary: round2(row.minSalary),
      maxSalary: round2(row.maxSalary),
      averageExperience: round2(row.averageExperience),
    };
  });

  const experiencePoints = db
    .prepare(`
      SELECT id, name, department, job_role, experience, salary
      FROM employees
      ORDER BY experience ASC, salary ASC, id ASC
    `)
    .all()
    .map((row) => ({
      id: row.id,
      name: row.name,
      department: row.department,
      job_role: row.job_role,
      experience: Number(row.experience) || 0,
      salary: round2(row.salary),
    }));

  const hiringTrendRows = db
    .prepare(`
      SELECT
        SUBSTR(joining_date, 1, 7) AS month,
        COUNT(*) AS hires,
        AVG(salary) AS averageSalary
      FROM employees
      GROUP BY SUBSTR(joining_date, 1, 7)
      ORDER BY month ASC
    `)
    .all();

  let runningTotal = 0;
  const hiringTrends = hiringTrendRows.map((row) => {
    const hires = Number(row.hires) || 0;
    runningTotal += hires;
    return {
      month: row.month,
      hires,
      cumulativeHeadcount: runningTotal,
      averageSalary: round2(row.averageSalary),
    };
  });

  return {
    summary: {
      totalEmployees,
      totalPayroll: round2(summaryRow.totalPayroll),
      averageSalary: round2(summaryRow.averageSalary),
      highestSalary,
      lowestSalary,
      salarySpread: totalEmployees > 0 ? round2(highestSalary - lowestSalary) : 0,
      averageExperience: round2(summaryRow.averageExperience),
      departmentCount: Number(summaryRow.departmentCount) || 0,
      highestEarner: highestEarner
        ? {
            id: highestEarner.id,
            name: highestEarner.name,
            department: highestEarner.department,
            job_role: highestEarner.job_role,
            salary: round2(highestEarner.salary),
          }
        : null,
    },
    byDepartment,
    experiencePoints,
    hiringTrends,
  };
}

module.exports = {
  getAnalytics,
};
