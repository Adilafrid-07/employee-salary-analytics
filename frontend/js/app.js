import {
  checkHealth,
  fetchEmployees,
  fetchAnalytics,
  createEmployee,
  updateEmployee,
  deleteEmployee,
} from './api.js';
import { validateEmployeeForm } from './validation.js';
import {
  renderKpis,
  renderDepartmentOptions,
  renderRecentEmployees,
  renderEmployeeTable,
  renderAnalyticsSummary,
  renderDepartmentBreakdown,
  setConnectionStatus,
  setLoadingState,
  showGlobalError,
  hideGlobalError,
  showToast,
} from './ui.js';
import {
  renderDashboardDeptChart,
  renderAnalyticsCharts,
  destroyAnalyticsCharts,
  resizeVisibleCharts,
} from './charts.js';

const VIEW_META = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Real-time overview of employee headcount, salaries, and departments.',
  },
  employees: {
    title: 'Employee Management',
    subtitle: 'Search, filter, add, edit, and remove employee records in SQLite.',
  },
  analytics: {
    title: 'Analytics',
    subtitle: 'Interactive Chart.js salary insights powered by live SQLite aggregations.',
  },
};

const FORM_FIELDS = {
  name: 'employeeName',
  department: 'employeeDepartment',
  job_role: 'employeeRole',
  experience: 'employeeExperience',
  salary: 'employeeSalary',
  joining_date: 'employeeJoiningDate',
};

const state = {
  employees: [],
  analytics: null,
  deptChartMode: 'avg',
  trendChartMode: 'cumulative',
  searchQuery: '',
  departmentFilter: '',
  activeView: 'dashboard',
  editingEmployeeId: null,
  deletingEmployee: null,
  isLoading: false,
  isSaving: false,
  isDeleting: false,
  lastFocusedElement: null,
};

function getFilteredEmployees() {
  const query = state.searchQuery.trim().toLowerCase();
  const dept = state.departmentFilter.trim().toLowerCase();

  return state.employees.filter((emp) => {
    if (dept && (emp.department || '').trim().toLowerCase() !== dept) {
      return false;
    }

    if (!query) {
      return true;
    }

    return (
      String(emp.id).includes(query) ||
      (emp.name || '').toLowerCase().includes(query) ||
      (emp.department || '').toLowerCase().includes(query) ||
      (emp.job_role || '').toLowerCase().includes(query)
    );
  });
}

function renderAll() {
  renderKpis(state.employees);
  state.departmentFilter = renderDepartmentOptions(
    state.employees,
    state.departmentFilter
  );

  renderRecentEmployees(state.employees, {
    isLoading: state.isLoading,
    onAddEmployee: openAddModal,
  });

  const filtered = getFilteredEmployees();
  const hasActiveFilters = Boolean(
    state.searchQuery.trim() || state.departmentFilter.trim()
  );

  renderEmployeeTable(state.employees, filtered, {
    isLoading: state.isLoading,
    hasActiveFilters,
    onAddEmployee: openAddModal,
    onClearFilters: clearFilters,
  });

  renderAnalyticsView();
}

function renderAnalyticsView() {
  const analytics = state.analytics;
  const totalEmployees = analytics?.summary?.totalEmployees ?? state.employees.length;

  renderDashboardDeptChart(analytics);

  const emptyState = document.getElementById('analyticsEmptyState');
  const content = document.getElementById('analyticsContent');

  if (!analytics || totalEmployees === 0) {
    emptyState.hidden = false;
    content.hidden = true;
    destroyAnalyticsCharts();
    return;
  }

  emptyState.hidden = true;
  content.hidden = false;
  renderAnalyticsSummary(analytics.summary);
  renderDepartmentBreakdown(analytics.byDepartment);

  if (state.activeView === 'analytics') {
    renderAnalyticsCharts(analytics, {
      deptMode: state.deptChartMode,
      trendMode: state.trendChartMode,
    });
  }
}

function setActiveView(viewName) {
  if (!VIEW_META[viewName]) return;
  state.activeView = viewName;

  document.querySelectorAll('.nav-item').forEach((btn) => {
    const isActive = btn.dataset.view === viewName;
    btn.classList.toggle('active', isActive);
    if (isActive) {
      btn.setAttribute('aria-current', 'page');
    } else {
      btn.removeAttribute('aria-current');
    }
  });

  document.querySelectorAll('.view').forEach((section) => {
    section.hidden = section.id !== `view-${viewName}`;
  });

  document.getElementById('pageTitle').textContent = VIEW_META[viewName].title;
  document.getElementById('pageSubtitle').textContent = VIEW_META[viewName].subtitle;

  closeMobileSidebar();

  if (viewName === 'analytics' && state.analytics?.summary?.totalEmployees > 0) {
    renderAnalyticsCharts(state.analytics, {
      deptMode: state.deptChartMode,
      trendMode: state.trendChartMode,
    });
  } else if (viewName === 'dashboard') {
    resizeVisibleCharts();
  }
}

function openMobileSidebar() {
  document.getElementById('sidebar').classList.add('open');
  document.getElementById('sidebarBackdrop').classList.add('open');
  document.getElementById('mobileMenuBtn').setAttribute('aria-expanded', 'true');
}

function closeMobileSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarBackdrop').classList.remove('open');
  document.getElementById('mobileMenuBtn').setAttribute('aria-expanded', 'false');
}

function clearFilters() {
  state.searchQuery = '';
  state.departmentFilter = '';
  document.getElementById('searchInput').value = '';
  document.getElementById('departmentFilter').value = '';
  renderAll();
}

async function refreshHealth() {
  try {
    const healthy = await checkHealth();
    setConnectionStatus(healthy, healthy ? 'Database connected' : 'Database disconnected');
  } catch (_err) {
    setConnectionStatus(false, 'API unreachable');
  }
}

async function loadEmployees({ notifyOnSuccess = false } = {}) {
  state.isLoading = true;
  setLoadingState(true);
  renderAll();

  try {
    const [employees, analytics] = await Promise.all([
      fetchEmployees(),
      fetchAnalytics(),
    ]);
    state.employees = employees;
    state.analytics = analytics;
    hideGlobalError();
    setConnectionStatus(true, 'Database connected');

    if (notifyOnSuccess) {
      showToast('Employee records and analytics refreshed.', 'info');
    }
  } catch (error) {
    showGlobalError(error.message || 'Failed to load employee records.');
    setConnectionStatus(false, 'API unreachable');
    showToast(error.message || 'Failed to load employee records.', 'error');
  } finally {
    state.isLoading = false;
    setLoadingState(false);
    renderAll();
  }
}

function clearFormErrors() {
  for (const [field, inputId] of Object.entries(FORM_FIELDS)) {
    const input = document.getElementById(inputId);
    const errorEl = document.getElementById(`error-${field}`);
    input.classList.remove('invalid');
    input.removeAttribute('aria-invalid');
    errorEl.textContent = '';
  }

  const alertBox = document.getElementById('formErrorAlert');
  alertBox.hidden = true;
  alertBox.replaceChildren();
}

function showFieldError(field, message) {
  const inputId = FORM_FIELDS[field];
  if (!inputId) return;
  const input = document.getElementById(inputId);
  const errorEl = document.getElementById(`error-${field}`);
  input.classList.add('invalid');
  input.setAttribute('aria-invalid', 'true');
  errorEl.textContent = message;
}

function showFormAlert(message, details = []) {
  const alertBox = document.getElementById('formErrorAlert');
  alertBox.replaceChildren();

  const heading = document.createElement('strong');
  heading.textContent = message;
  alertBox.appendChild(heading);

  if (details.length > 0) {
    const list = document.createElement('ul');
    for (const detail of details) {
      const li = document.createElement('li');
      li.textContent = detail;
      list.appendChild(li);
    }
    alertBox.appendChild(list);
  }

  alertBox.hidden = false;
}

function setSaveLoading(isSaving) {
  state.isSaving = isSaving;
  const saveBtn = document.getElementById('saveEmployeeBtn');
  const cancelBtn = document.getElementById('cancelEmployeeBtn');
  const closeBtn = document.getElementById('closeEmployeeModalBtn');
  const spinner = saveBtn.querySelector('.btn-spinner');
  const label = document.getElementById('saveEmployeeBtnText');

  saveBtn.disabled = isSaving;
  cancelBtn.disabled = isSaving;
  closeBtn.disabled = isSaving;
  spinner.hidden = !isSaving;
  label.textContent = isSaving
    ? 'Saving...'
    : state.editingEmployeeId !== null
      ? 'Update Employee'
      : 'Save Employee';
}

function openAddModal() {
  state.lastFocusedElement = document.activeElement;
  state.editingEmployeeId = null;

  document.getElementById('employeeForm').reset();
  clearFormErrors();

  document.getElementById('employeeModalTitle').textContent = 'Add Employee';
  document.getElementById('employeeModalSubtitle').textContent =
    'Create a new employee record stored permanently in SQLite.';
  document.getElementById('saveEmployeeBtnText').textContent = 'Save Employee';

  document.getElementById('employeeModal').hidden = false;
  document.getElementById('employeeName').focus();
}

function openEditModal(employee) {
  state.lastFocusedElement = document.activeElement;
  state.editingEmployeeId = employee.id;

  clearFormErrors();
  document.getElementById('employeeName').value = employee.name ?? '';
  document.getElementById('employeeDepartment').value = employee.department ?? '';
  document.getElementById('employeeRole').value = employee.job_role ?? '';
  document.getElementById('employeeExperience').value = String(employee.experience ?? '');
  document.getElementById('employeeSalary').value = String(employee.salary ?? '');
  document.getElementById('employeeJoiningDate').value = employee.joining_date ?? '';

  document.getElementById('employeeModalTitle').textContent = `Edit Employee #${employee.id}`;
  document.getElementById('employeeModalSubtitle').textContent =
    'Update employee details and save changes to SQLite.';
  document.getElementById('saveEmployeeBtnText').textContent = 'Update Employee';

  document.getElementById('employeeModal').hidden = false;
  document.getElementById('employeeName').focus();
}

function closeEmployeeModal() {
  if (state.isSaving) return;
  document.getElementById('employeeModal').hidden = true;
  state.editingEmployeeId = null;
  if (state.lastFocusedElement && typeof state.lastFocusedElement.focus === 'function') {
    state.lastFocusedElement.focus();
  }
}

async function handleFormSubmit(event) {
  event.preventDefault();
  if (state.isSaving) return;

  clearFormErrors();

  const rawValues = {
    name: document.getElementById('employeeName').value,
    department: document.getElementById('employeeDepartment').value,
    job_role: document.getElementById('employeeRole').value,
    experience: document.getElementById('employeeExperience').value,
    salary: document.getElementById('employeeSalary').value,
    joining_date: document.getElementById('employeeJoiningDate').value,
  };

  const { isValid, fieldErrors, payload } = validateEmployeeForm(rawValues);
  if (!isValid) {
    let firstInvalidInput = null;
    for (const [field, message] of Object.entries(fieldErrors)) {
      showFieldError(field, message);
      if (!firstInvalidInput) {
        firstInvalidInput = document.getElementById(FORM_FIELDS[field]);
      }
    }
    if (firstInvalidInput) {
      firstInvalidInput.focus();
    }
    return;
  }

  setSaveLoading(true);
  const isEditing = state.editingEmployeeId !== null;
  const targetId = state.editingEmployeeId;

  try {
    if (isEditing) {
      await updateEmployee(targetId, payload);
      showToast(`Employee "${payload.name}" updated successfully.`, 'success');
    } else {
      await createEmployee(payload);
      showToast(`Employee "${payload.name}" added successfully.`, 'success');
    }

    setSaveLoading(false);
    closeEmployeeModal();
    await loadEmployees();
  } catch (error) {
    showFormAlert(error.message || 'Unable to save employee.', error.errors || []);
    showToast(error.message || 'Unable to save employee.', 'error');
    setSaveLoading(false);
  }
}

function setDeleteLoading(isDeleting) {
  state.isDeleting = isDeleting;
  const confirmBtn = document.getElementById('confirmDeleteBtn');
  const cancelBtn = document.getElementById('cancelDeleteBtn');
  const spinner = confirmBtn.querySelector('.btn-spinner');
  const label = document.getElementById('confirmDeleteBtnText');

  confirmBtn.disabled = isDeleting;
  cancelBtn.disabled = isDeleting;
  spinner.hidden = !isDeleting;
  label.textContent = isDeleting ? 'Deleting...' : 'Delete Employee';
}

function openDeleteModal(employee) {
  state.lastFocusedElement = document.activeElement;
  state.deletingEmployee = employee;

  document.getElementById('deleteEmployeeName').textContent = employee.name;
  document.getElementById('deleteEmployeeMeta').textContent =
    `ID #${employee.id} · ${employee.department}`;

  const alertBox = document.getElementById('deleteErrorAlert');
  alertBox.hidden = true;
  alertBox.textContent = '';

  document.getElementById('deleteModal').hidden = false;
  document.getElementById('cancelDeleteBtn').focus();
}

function closeDeleteModal() {
  if (state.isDeleting) return;
  document.getElementById('deleteModal').hidden = true;
  state.deletingEmployee = null;
  if (state.lastFocusedElement && typeof state.lastFocusedElement.focus === 'function') {
    state.lastFocusedElement.focus();
  }
}

async function handleConfirmDelete() {
  if (state.isDeleting || !state.deletingEmployee) return;
  const target = state.deletingEmployee;

  setDeleteLoading(true);
  try {
    await deleteEmployee(target.id);
    showToast(`Employee "${target.name}" deleted.`, 'success');
    setDeleteLoading(false);
    closeDeleteModal();
    await loadEmployees();
  } catch (error) {
    const alertBox = document.getElementById('deleteErrorAlert');
    alertBox.textContent = error.message || 'Unable to delete employee.';
    alertBox.hidden = false;
    showToast(error.message || 'Unable to delete employee.', 'error');
    setDeleteLoading(false);
  }
}

function handleTableAction(event) {
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const id = Number(button.dataset.id);
  const employee = state.employees.find((emp) => emp.id === id);
  if (!employee) return;

  if (button.dataset.action === 'edit') {
    openEditModal(employee);
  } else if (button.dataset.action === 'delete') {
    openDeleteModal(employee);
  }
}

function bindEvents() {
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => setActiveView(btn.dataset.view));
  });

  document.getElementById('mobileMenuBtn').addEventListener('click', () => {
    const isOpen = document.getElementById('sidebar').classList.contains('open');
    if (isOpen) {
      closeMobileSidebar();
    } else {
      openMobileSidebar();
    }
  });
  document.getElementById('sidebarBackdrop').addEventListener('click', closeMobileSidebar);

  document.getElementById('headerAddEmployeeBtn').addEventListener('click', openAddModal);
  document.getElementById('toolbarAddEmployeeBtn').addEventListener('click', openAddModal);
  document.getElementById('viewAllEmployeesBtn').addEventListener('click', () =>
    setActiveView('employees')
  );
  document.getElementById('openFullAnalyticsBtn').addEventListener('click', () =>
    setActiveView('analytics')
  );
  document
    .getElementById('dashboardChartAddBtn')
    .addEventListener('click', openAddModal);
  document
    .getElementById('analyticsEmptyAddBtn')
    .addEventListener('click', openAddModal);

  document.getElementById('deptChartToggle').addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-mode]');
    if (!btn || btn.dataset.mode === state.deptChartMode) return;
    state.deptChartMode = btn.dataset.mode;

    document.querySelectorAll('#deptChartToggle .seg-btn').forEach((el) => {
      el.classList.toggle('active', el.dataset.mode === state.deptChartMode);
    });
    document.getElementById('deptChartSubtitle').textContent =
      state.deptChartMode === 'total'
        ? 'Total combined payroll per department'
        : 'Average compensation per department';

    if (state.analytics?.summary?.totalEmployees > 0) {
      renderAnalyticsCharts(state.analytics, {
        deptMode: state.deptChartMode,
        trendMode: state.trendChartMode,
      });
    }
  });

  document.getElementById('trendChartToggle').addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-mode]');
    if (!btn || btn.dataset.mode === state.trendChartMode) return;
    state.trendChartMode = btn.dataset.mode;

    document.querySelectorAll('#trendChartToggle .seg-btn').forEach((el) => {
      el.classList.toggle('active', el.dataset.mode === state.trendChartMode);
    });
    document.getElementById('trendChartSubtitle').textContent =
      state.trendChartMode === 'monthly'
        ? 'New employee hires per joining month'
        : 'Cumulative headcount by joining month';

    if (state.analytics?.summary?.totalEmployees > 0) {
      renderAnalyticsCharts(state.analytics, {
        deptMode: state.deptChartMode,
        trendMode: state.trendChartMode,
      });
    }
  });

  document.getElementById('refreshBtn').addEventListener('click', () => {
    loadEmployees({ notifyOnSuccess: true });
  });
  document.getElementById('retryLoadBtn').addEventListener('click', () => {
    loadEmployees({ notifyOnSuccess: false });
  });

  document.getElementById('searchInput').addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderAll();
  });
  document.getElementById('departmentFilter').addEventListener('change', (e) => {
    state.departmentFilter = e.target.value;
    renderAll();
  });

  document
    .getElementById('employeeTableContainer')
    .addEventListener('click', handleTableAction);

  document.getElementById('employeeForm').addEventListener('submit', handleFormSubmit);
  document
    .getElementById('closeEmployeeModalBtn')
    .addEventListener('click', closeEmployeeModal);
  document
    .getElementById('cancelEmployeeBtn')
    .addEventListener('click', closeEmployeeModal);
  document.getElementById('employeeModal').addEventListener('click', (e) => {
    if (e.target.id === 'employeeModal') closeEmployeeModal();
  });

  for (const [field, inputId] of Object.entries(FORM_FIELDS)) {
    document.getElementById(inputId).addEventListener('input', () => {
      const input = document.getElementById(inputId);
      const errorEl = document.getElementById(`error-${field}`);
      if (input.classList.contains('invalid')) {
        input.classList.remove('invalid');
        input.removeAttribute('aria-invalid');
        errorEl.textContent = '';
      }
    });
  }

  document.getElementById('cancelDeleteBtn').addEventListener('click', closeDeleteModal);
  document
    .getElementById('confirmDeleteBtn')
    .addEventListener('click', handleConfirmDelete);
  document.getElementById('deleteModal').addEventListener('click', (e) => {
    if (e.target.id === 'deleteModal') closeDeleteModal();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (!document.getElementById('employeeModal').hidden) {
      closeEmployeeModal();
    } else if (!document.getElementById('deleteModal').hidden) {
      closeDeleteModal();
    } else {
      closeMobileSidebar();
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  bindEvents();
  refreshHealth();
  loadEmployees();
});
