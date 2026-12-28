const { getDatabase } = require('../config/database');

const SELECT_COLUMNS = `
  SELECT id, name, department, job_role, experience, salary, joining_date, created_at
  FROM employees
`;

function findAll() {
  const db = getDatabase();
  return db.prepare(`${SELECT_COLUMNS} ORDER BY id ASC`).all();
}

function findById(id) {
  const db = getDatabase();
  return db.prepare(`${SELECT_COLUMNS} WHERE id = ?`).get(id) || null;
}

function create(employee) {
  const db = getDatabase();
  const stmt = db.prepare(`
    INSERT INTO employees (name, department, job_role, experience, salary, joining_date)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const result = stmt.run(
    employee.name,
    employee.department,
    employee.job_role,
    employee.experience,
    employee.salary,
    employee.joining_date
  );

  return findById(Number(result.lastInsertRowid));
}

function updateById(id, employee) {
  const db = getDatabase();
  const stmt = db.prepare(`
    UPDATE employees
    SET name = ?,
        department = ?,
        job_role = ?,
        experience = ?,
        salary = ?,
        joining_date = ?
    WHERE id = ?
  `);

  const result = stmt.run(
    employee.name,
    employee.department,
    employee.job_role,
    employee.experience,
    employee.salary,
    employee.joining_date,
    id
  );

  if (result.changes === 0) {
    return null;
  }

  return findById(id);
}

function deleteById(id) {
  const db = getDatabase();
  const removeEmployee = db.transaction((targetId) => {
    const existing = db.prepare(`${SELECT_COLUMNS} WHERE id = ?`).get(targetId);
    if (!existing) {
      return null;
    }

    db.prepare('DELETE FROM employees WHERE id = ?').run(targetId);
    return existing;
  });

  return removeEmployee(id);
}

module.exports = {
  findAll,
  findById,
  create,
  updateById,
  deleteById,
};
