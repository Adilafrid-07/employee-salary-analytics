const SVG_NS = 'http://www.w3.org/2000/svg';

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: 'short',
  day: '2-digit',
  timeZone: 'UTC',
});

export function formatCurrency(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) {
    return '$0';
  }
  return currencyFormatter.format(num);
}

export function formatExperience(years) {
  const num = Number(years);
  if (!Number.isFinite(num)) {
    return '0 yrs';
  }
  return num === 1 ? '1 yr' : `${num} yrs`;
}

export function formatDate(isoDate) {
  if (typeof isoDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return isoDate || '—';
  }
  const [year, month, day] = isoDate.split('-').map(Number);
  return dateFormatter.format(new Date(Date.UTC(year, month - 1, day)));
}

export function getInitials(name) {
  if (typeof name !== 'string' || !name.trim()) {
    return '?';
  }
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function createSvgIcon(paths) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');

  for (const def of paths) {
    const el = document.createElementNS(SVG_NS, def.tag);
    for (const [attr, val] of Object.entries(def.attrs)) {
      el.setAttribute(attr, val);
    }
    svg.appendChild(el);
  }

  return svg;
}

function createEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

export function computeDashboardStats(employees) {
  const total = employees.length;
  if (total === 0) {
    return {
      total: 0,
      averageSalary: 0,
      highestSalary: 0,
      highestEarner: null,
      departmentCount: 0,
    };
  }

  let salarySum = 0;
  let highestEarner = employees[0];
  const departments = new Set();

  for (const emp of employees) {
    const sal = Number(emp.salary) || 0;
    salarySum += sal;
    if (sal > (Number(highestEarner.salary) || 0)) {
      highestEarner = emp;
    }
    if (typeof emp.department === 'string' && emp.department.trim()) {
      departments.add(emp.department.trim().toLowerCase());
    }
  }

  return {
    total,
    averageSalary: salarySum / total,
    highestSalary: Number(highestEarner.salary) || 0,
    highestEarner,
    departmentCount: departments.size,
  };
}

export function renderKpis(employees) {
  const stats = computeDashboardStats(employees);

  document.getElementById('kpiTotalEmployees').textContent = String(stats.total);
  document.getElementById('kpiTotalEmployeesMeta').textContent =
    stats.total === 0
      ? 'No records in SQLite yet'
      : stats.total === 1
        ? '1 active record in SQLite'
        : `${stats.total} active records in SQLite`;

  document.getElementById('kpiAverageSalary').textContent = formatCurrency(
    stats.averageSalary
  );
  document.getElementById('kpiAverageSalaryMeta').textContent =
    stats.total === 0
      ? 'Add employees to calculate mean'
      : `Across ${stats.total} employee${stats.total === 1 ? '' : 's'}`;

  document.getElementById('kpiHighestSalary').textContent = formatCurrency(
    stats.highestSalary
  );
  document.getElementById('kpiHighestSalaryMeta').textContent = stats.highestEarner
    ? `${stats.highestEarner.name} · ${stats.highestEarner.department}`
    : 'No records yet';

  document.getElementById('kpiDepartmentCount').textContent = String(
    stats.departmentCount
  );
  document.getElementById('kpiDepartmentCountMeta').textContent =
    stats.departmentCount === 0
      ? 'No departments yet'
      : stats.departmentCount === 1
        ? '1 unique department'
        : `${stats.departmentCount} unique departments`;

  document.getElementById('navEmployeeCount').textContent = String(stats.total);
}

export function renderDepartmentOptions(employees, currentFilter) {
  const select = document.getElementById('departmentFilter');
  const datalist = document.getElementById('departmentSuggestions');

  const uniqueMap = new Map();
  for (const emp of employees) {
    if (typeof emp.department !== 'string') continue;
    const trimmed = emp.department.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!uniqueMap.has(key)) {
      uniqueMap.set(key, trimmed);
    }
  }

  const sortedDepartments = Array.from(uniqueMap.values()).sort((a, b) =>
    a.localeCompare(b)
  );

  select.replaceChildren();
  const allOpt = createEl('option', '', 'All Departments');
  allOpt.value = '';
  select.appendChild(allOpt);

  datalist.replaceChildren();

  for (const dept of sortedDepartments) {
    const opt = createEl('option', '', dept);
    opt.value = dept.toLowerCase();
    select.appendChild(opt);

    const suggestion = document.createElement('option');
    suggestion.value = dept;
    datalist.appendChild(suggestion);
  }

  const normalizedFilter = (currentFilter || '').toLowerCase();
  if (normalizedFilter && uniqueMap.has(normalizedFilter)) {
    select.value = normalizedFilter;
    return normalizedFilter;
  }

  select.value = '';
  return '';
}

function buildEmployeeNameCell(emp) {
  const td = document.createElement('td');
  const wrap = createEl('div', 'employee-cell');
  wrap.appendChild(createEl('span', 'avatar', getInitials(emp.name)));
  wrap.appendChild(createEl('span', 'employee-name', emp.name));
  td.appendChild(wrap);
  return td;
}

function buildActionButtons(emp) {
  const td = createEl('td', 'align-right');
  const group = createEl('div', 'actions-group');

  const editBtn = createEl('button', 'action-btn edit');
  editBtn.type = 'button';
  editBtn.dataset.action = 'edit';
  editBtn.dataset.id = String(emp.id);
  editBtn.setAttribute('aria-label', `Edit ${emp.name}`);
  editBtn.appendChild(
    createSvgIcon([
      { tag: 'path', attrs: { d: 'M12 20h9' } },
      { tag: 'path', attrs: { d: 'M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4Z' } },
    ])
  );
  editBtn.appendChild(createEl('span', '', 'Edit'));

  const deleteBtn = createEl('button', 'action-btn delete');
  deleteBtn.type = 'button';
  deleteBtn.dataset.action = 'delete';
  deleteBtn.dataset.id = String(emp.id);
  deleteBtn.setAttribute('aria-label', `Delete ${emp.name}`);
  deleteBtn.appendChild(
    createSvgIcon([
      { tag: 'polyline', attrs: { points: '3 6 5 6 21 6' } },
      { tag: 'path', attrs: { d: 'M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6' } },
      { tag: 'path', attrs: { d: 'M10 11v6' } },
      { tag: 'path', attrs: { d: 'M14 11v6' } },
    ])
  );
  deleteBtn.appendChild(createEl('span', '', 'Delete'));

  group.appendChild(editBtn);
  group.appendChild(deleteBtn);
  td.appendChild(group);
  return td;
}

function renderLoadingState(container, message = 'Loading employee records...') {
  const box = createEl('div', 'state-box');
  box.appendChild(createEl('div', 'spinner-lg'));
  box.appendChild(createEl('p', 'state-text', message));
  container.replaceChildren(box);
}

function renderEmptyState(container, { title, text, buttonLabel, onAction }) {
  const box = createEl('div', 'state-box');
  const iconWrap = createEl('div', 'state-icon');
  iconWrap.appendChild(
    createSvgIcon([
      { tag: 'path', attrs: { d: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2' } },
      { tag: 'circle', attrs: { cx: '9', cy: '7', r: '4' } },
      { tag: 'line', attrs: { x1: '19', y1: '8', x2: '19', y2: '14' } },
      { tag: 'line', attrs: { x1: '22', y1: '11', x2: '16', y2: '11' } },
    ])
  );
  box.appendChild(iconWrap);
  box.appendChild(createEl('p', 'state-title', title));
  box.appendChild(createEl('p', 'state-text', text));

  if (buttonLabel && typeof onAction === 'function') {
    const btn = createEl('button', 'btn btn-primary btn-sm', buttonLabel);
    btn.type = 'button';
    btn.addEventListener('click', onAction);
    box.appendChild(btn);
  }

  container.replaceChildren(box);
}

export function renderRecentEmployees(employees, { isLoading, onAddEmployee }) {
  const container = document.getElementById('recentEmployeesContainer');

  if (isLoading && employees.length === 0) {
    renderLoadingState(container, 'Loading recent employees...');
    return;
  }

  if (employees.length === 0) {
    renderEmptyState(container, {
      title: 'No employees added yet',
      text: 'Add your first employee to store records in SQLite and see live salary metrics.',
      buttonLabel: 'Add First Employee',
      onAction: onAddEmployee,
    });
    return;
  }

  const recent = [...employees].sort((a, b) => b.id - a.id).slice(0, 5);

  const table = createEl('table', 'data-table compact');
  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  for (const [label, cls] of [
    ['Employee', ''],
    ['Department', ''],
    ['Job Role', ''],
    ['Salary', 'align-right'],
  ]) {
    headRow.appendChild(createEl('th', cls, label));
  }
  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  for (const emp of recent) {
    const tr = document.createElement('tr');
    tr.appendChild(buildEmployeeNameCell(emp));

    const deptTd = document.createElement('td');
    deptTd.appendChild(createEl('span', 'pill pill-blue', emp.department));
    tr.appendChild(deptTd);

    tr.appendChild(createEl('td', '', emp.job_role));
    tr.appendChild(createEl('td', 'align-right cell-salary', formatCurrency(emp.salary)));
    tbody.appendChild(tr);
  }
  table.appendChild(tbody);

  container.replaceChildren(table);
}

export function renderEmployeeTable(
  allEmployees,
  filteredEmployees,
  { isLoading, hasActiveFilters, onAddEmployee, onClearFilters }
) {
  const container = document.getElementById('employeeTableContainer');
  const resultCount = document.getElementById('resultCount');

  if (hasActiveFilters) {
    resultCount.textContent = `Showing ${filteredEmployees.length} of ${allEmployees.length}`;
  } else {
    resultCount.textContent =
      allEmployees.length === 1
        ? '1 employee'
        : `${allEmployees.length} employees`;
  }

  if (isLoading && allEmployees.length === 0) {
    renderLoadingState(container, 'Loading employees from SQLite...');
    return;
  }

  if (allEmployees.length === 0) {
    renderEmptyState(container, {
      title: 'Your employee directory is empty',
      text: 'Records you add are saved directly to SQLite through the Express API and persist across restarts.',
      buttonLabel: 'Add Employee',
      onAction: onAddEmployee,
    });
    return;
  }

  if (filteredEmployees.length === 0) {
    renderEmptyState(container, {
      title: 'No matching employees found',
      text: 'Try adjusting your search query or department filter.',
      buttonLabel: 'Clear Filters',
      onAction: onClearFilters,
    });
    return;
  }

  const table = createEl('table', 'data-table');
  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  for (const [label, cls] of [
    ['ID', ''],
    ['Employee', ''],
    ['Department', ''],
    ['Job Role', ''],
    ['Experience', 'align-right'],
    ['Salary', 'align-right'],
    ['Joining Date', ''],
    ['Actions', 'align-right'],
  ]) {
    headRow.appendChild(createEl('th', cls, label));
  }
  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  for (const emp of filteredEmployees) {
    const tr = document.createElement('tr');
    tr.appendChild(createEl('td', 'cell-id', `#${emp.id}`));
    tr.appendChild(buildEmployeeNameCell(emp));

    const deptTd = document.createElement('td');
    deptTd.appendChild(createEl('span', 'pill pill-blue', emp.department));
    tr.appendChild(deptTd);

    tr.appendChild(createEl('td', '', emp.job_role));
    tr.appendChild(
      createEl('td', 'align-right cell-numeric', formatExperience(emp.experience))
    );
    tr.appendChild(
      createEl('td', 'align-right cell-salary', formatCurrency(emp.salary))
    );
    tr.appendChild(createEl('td', 'cell-numeric', formatDate(emp.joining_date)));
    tr.appendChild(buildActionButtons(emp));
    tbody.appendChild(tr);
  }
  table.appendChild(tbody);

  container.replaceChildren(table);
}

export function setConnectionStatus(isConnected, label) {
  const pill = document.getElementById('connectionStatus');
  const text = document.getElementById('connectionStatusText');
  pill.classList.remove('connected', 'disconnected');

  if (isConnected === true) {
    pill.classList.add('connected');
    text.textContent = label || 'Database connected';
  } else if (isConnected === false) {
    pill.classList.add('disconnected');
    text.textContent = label || 'API unreachable';
  } else {
    text.textContent = label || 'Checking API...';
  }
}

export function setLoadingState(isLoading) {
  const topProgress = document.getElementById('topProgress');
  const refreshBtn = document.getElementById('refreshBtn');
  topProgress.classList.toggle('active', isLoading);
  refreshBtn.classList.toggle('loading', isLoading);
  refreshBtn.disabled = isLoading;
}

export function showGlobalError(message) {
  const banner = document.getElementById('globalErrorBanner');
  document.getElementById('globalErrorMessage').textContent = message;
  banner.hidden = false;
}

export function hideGlobalError() {
  document.getElementById('globalErrorBanner').hidden = true;
}

export function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const toast = createEl('div', `toast toast-${type}`);
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');

  const msg = createEl('span', 'toast-message', message);
  const closeBtn = createEl('button', 'toast-close', '×');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Dismiss notification');

  let removed = false;
  const dismiss = () => {
    if (removed) return;
    removed = true;
    toast.classList.add('leaving');
    setTimeout(() => toast.remove(), 220);
  };

  closeBtn.addEventListener('click', dismiss);
  toast.appendChild(msg);
  toast.appendChild(closeBtn);
  container.appendChild(toast);

  setTimeout(dismiss, type === 'error' ? 5500 : 3800);
}

export function renderAnalyticsSummary(summary) {
  const safe = summary || {};
  document.getElementById('analyticsTotalPayroll').textContent = formatCurrency(
    safe.totalPayroll || 0
  );
  document.getElementById('analyticsLowestSalary').textContent = formatCurrency(
    safe.lowestSalary || 0
  );
  document.getElementById('analyticsSalarySpread').textContent = formatCurrency(
    safe.salarySpread || 0
  );

  const avgExp = Number(safe.averageExperience) || 0;
  const formattedExp = Number.isInteger(avgExp) ? String(avgExp) : avgExp.toFixed(1);
  document.getElementById('analyticsAvgExperience').textContent =
    avgExp === 1 ? '1 yr' : `${formattedExp} yrs`;
}

export function renderDepartmentBreakdown(byDepartment) {
  const container = document.getElementById('departmentBreakdownContainer');
  const rows = Array.isArray(byDepartment) ? byDepartment : [];

  if (rows.length === 0) {
    container.replaceChildren();
    return;
  }

  const table = createEl('table', 'data-table');
  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  for (const [label, cls] of [
    ['Department', ''],
    ['Employees', 'align-right'],
    ['Headcount Share', ''],
    ['Total Payroll', 'align-right'],
    ['Average Salary', 'align-right'],
    ['Min – Max Range', 'align-right'],
    ['Avg. Experience', 'align-right'],
  ]) {
    headRow.appendChild(createEl('th', cls, label));
  }
  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  for (const dept of rows) {
    const tr = document.createElement('tr');

    const deptTd = document.createElement('td');
    deptTd.appendChild(createEl('span', 'pill pill-blue', dept.department));
    tr.appendChild(deptTd);

    tr.appendChild(
      createEl('td', 'align-right cell-numeric', String(dept.employeeCount))
    );

    const shareTd = document.createElement('td');
    const shareWrap = createEl('div', 'share-bar-cell');
    const track = createEl('div', 'share-bar-track');
    const fill = createEl('div', 'share-bar-fill');
    const pct = Math.max(0, Math.min(100, Number(dept.sharePercent) || 0));
    fill.style.width = `${pct}%`;
    track.appendChild(fill);
    shareWrap.appendChild(track);
    shareWrap.appendChild(createEl('span', 'cell-numeric', `${pct}%`));
    shareTd.appendChild(shareWrap);
    tr.appendChild(shareTd);

    tr.appendChild(
      createEl('td', 'align-right cell-salary', formatCurrency(dept.totalSalary))
    );
    tr.appendChild(
      createEl('td', 'align-right cell-salary', formatCurrency(dept.averageSalary))
    );
    tr.appendChild(
      createEl(
        'td',
        'align-right cell-numeric',
        `${formatCurrency(dept.minSalary)} – ${formatCurrency(dept.maxSalary)}`
      )
    );

    const expVal = Number(dept.averageExperience) || 0;
    const expStr = Number.isInteger(expVal) ? String(expVal) : expVal.toFixed(1);
    tr.appendChild(
      createEl('td', 'align-right cell-numeric', expVal === 1 ? '1 yr' : `${expStr} yrs`)
    );

    tbody.appendChild(tr);
  }
  table.appendChild(tbody);
  container.replaceChildren(table);
}
