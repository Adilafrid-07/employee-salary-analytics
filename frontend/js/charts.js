import { formatCurrency } from './ui.js';

const PALETTE = [
  '#2563eb',
  '#0ea5e9',
  '#4f46e5',
  '#0d9488',
  '#3b82f6',
  '#6366f1',
  '#0284c7',
  '#64748b',
];

const FONT_FAMILY =
  "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

const compactCurrencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
});

const monthLabelFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

const chartInstances = {
  dashboardDept: null,
  deptSalary: null,
  headcount: null,
  experienceScatter: null,
  hiringTrend: null,
};

function formatCompactCurrency(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '$0';
  return compactCurrencyFormatter.format(num);
}

function formatMonthLabel(ym) {
  if (typeof ym !== 'string' || !/^\d{4}-\d{2}$/.test(ym)) {
    return ym || '';
  }
  const [year, month] = ym.split('-').map(Number);
  return monthLabelFormatter.format(new Date(Date.UTC(year, month - 1, 1)));
}

function getChartConstructor() {
  return typeof window !== 'undefined' && typeof window.Chart === 'function'
    ? window.Chart
    : null;
}

function destroyChart(key) {
  if (chartInstances[key]) {
    chartInstances[key].destroy();
    chartInstances[key] = null;
  }
}

export function destroyAnalyticsCharts() {
  destroyChart('deptSalary');
  destroyChart('headcount');
  destroyChart('experienceScatter');
  destroyChart('hiringTrend');
}

export function destroyAllCharts() {
  destroyChart('dashboardDept');
  destroyAnalyticsCharts();
}

function applyChartDefaults(Chart) {
  Chart.defaults.font.family = FONT_FAMILY;
  Chart.defaults.font.size = 12;
  Chart.defaults.color = '#64748b';
  Chart.defaults.borderColor = '#e4e9f1';
}

function baseTooltipOptions() {
  return {
    backgroundColor: '#0f172a',
    titleColor: '#f8fafc',
    bodyColor: '#e2e8f0',
    padding: 11,
    cornerRadius: 8,
    displayColors: true,
    boxPadding: 5,
  };
}

export function renderDashboardDeptChart(analytics) {
  const canvas = document.getElementById('dashboardDeptChart');
  const emptyBox = document.getElementById('dashboardChartEmpty');
  const canvasWrap = document.getElementById('dashboardChartWrap');
  if (!canvas || !emptyBox || !canvasWrap) return;

  const departments = (analytics && analytics.byDepartment) || [];
  if (departments.length === 0) {
    destroyChart('dashboardDept');
    canvasWrap.hidden = true;
    emptyBox.hidden = false;
    return;
  }

  const Chart = getChartConstructor();
  if (!Chart) return;
  applyChartDefaults(Chart);

  emptyBox.hidden = true;
  canvasWrap.hidden = false;
  destroyChart('dashboardDept');

  const topDepartments = departments.slice(0, 6);
  const labels = topDepartments.map((d) => d.department);
  const values = topDepartments.map((d) => d.averageSalary);
  const colors = topDepartments.map((_, idx) => PALETTE[idx % PALETTE.length]);

  chartInstances.dashboardDept = new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Avg Salary',
          data: values,
          backgroundColor: colors,
          borderRadius: 6,
          maxBarThickness: 36,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 350 },
      plugins: {
        legend: { display: false },
        tooltip: {
          ...baseTooltipOptions(),
          callbacks: {
            label: (ctx) => {
              const dept = topDepartments[ctx.dataIndex];
              return [
                `Avg: ${formatCurrency(dept.averageSalary)}`,
                `Headcount: ${dept.employeeCount}`,
              ];
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            color: '#475569',
            maxRotation: 25,
            autoSkip: false,
          },
        },
        y: {
          beginAtZero: true,
          grid: { color: '#eef2f6' },
          ticks: {
            callback: (value) => formatCompactCurrency(value),
          },
        },
      },
    },
  });
}

export function renderAnalyticsCharts(
  analytics,
  { deptMode = 'avg', trendMode = 'cumulative' } = {}
) {
  const Chart = getChartConstructor();
  if (!Chart || !analytics) return;
  applyChartDefaults(Chart);

  const departments = analytics.byDepartment || [];
  const points = analytics.experiencePoints || [];
  const trends = analytics.hiringTrends || [];

  renderDeptSalaryChart(Chart, departments, deptMode);
  renderHeadcountChart(Chart, departments);
  renderExperienceScatterChart(Chart, points);
  renderHiringTrendChart(Chart, trends, trendMode);
}

function renderDeptSalaryChart(Chart, departments, mode) {
  const canvas = document.getElementById('deptSalaryChart');
  if (!canvas) return;
  destroyChart('deptSalary');

  const isTotal = mode === 'total';
  const labels = departments.map((d) => d.department);
  const values = departments.map((d) => (isTotal ? d.totalSalary : d.averageSalary));
  const colors = departments.map((_, idx) =>
    isTotal ? PALETTE[(idx + 1) % PALETTE.length] : PALETTE[idx % PALETTE.length]
  );

  chartInstances.deptSalary = new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: isTotal ? 'Total Payroll' : 'Average Salary',
          data: values,
          backgroundColor: colors,
          borderRadius: 7,
          maxBarThickness: 46,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 320 },
      plugins: {
        legend: { display: false },
        tooltip: {
          ...baseTooltipOptions(),
          callbacks: {
            label: (ctx) => {
              const d = departments[ctx.dataIndex];
              return [
                `${isTotal ? 'Total Payroll' : 'Average'}: ${formatCurrency(ctx.parsed.y)}`,
                `Range: ${formatCurrency(d.minSalary)} – ${formatCurrency(d.maxSalary)}`,
                `Employees: ${d.employeeCount}`,
              ];
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: '#475569' },
        },
        y: {
          beginAtZero: true,
          grid: { color: '#eef2f6' },
          ticks: {
            callback: (value) => formatCompactCurrency(value),
          },
        },
      },
    },
  });
}

function renderHeadcountChart(Chart, departments) {
  const canvas = document.getElementById('headcountChart');
  if (!canvas) return;
  destroyChart('headcount');

  const labels = departments.map((d) => d.department);
  const values = departments.map((d) => d.employeeCount);
  const colors = departments.map((_, idx) => PALETTE[idx % PALETTE.length]);

  chartInstances.headcount = new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [
        {
          data: values,
          backgroundColor: colors,
          borderColor: '#ffffff',
          borderWidth: 2,
          hoverOffset: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '64%',
      animation: { duration: 320 },
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            padding: 14,
            usePointStyle: true,
            pointStyle: 'circle',
            color: '#334155',
          },
        },
        tooltip: {
          ...baseTooltipOptions(),
          callbacks: {
            label: (ctx) => {
              const d = departments[ctx.dataIndex];
              const suffix = d.employeeCount === 1 ? 'employee' : 'employees';
              return ` ${d.department}: ${d.employeeCount} ${suffix} (${d.sharePercent}%)`;
            },
          },
        },
      },
    },
  });
}

function renderExperienceScatterChart(Chart, points) {
  const canvas = document.getElementById('experienceScatterChart');
  if (!canvas) return;
  destroyChart('experienceScatter');

  const datasetPoints = points.map((p) => ({
    x: p.experience,
    y: p.salary,
    meta: p,
  }));

  chartInstances.experienceScatter = new Chart(canvas, {
    type: 'scatter',
    data: {
      datasets: [
        {
          label: 'Employees',
          data: datasetPoints,
          backgroundColor: 'rgba(37, 99, 235, 0.78)',
          borderColor: '#1d4ed8',
          borderWidth: 1.5,
          pointRadius: 6,
          pointHoverRadius: 8,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 320 },
      plugins: {
        legend: { display: false },
        tooltip: {
          ...baseTooltipOptions(),
          callbacks: {
            title: (items) => {
              const raw = items[0]?.raw?.meta;
              return raw ? raw.name : '';
            },
            label: (ctx) => {
              const raw = ctx.raw?.meta;
              if (!raw) return '';
              return [
                `${raw.job_role} · ${raw.department}`,
                `Experience: ${raw.experience} ${raw.experience === 1 ? 'yr' : 'yrs'}`,
                `Salary: ${formatCurrency(raw.salary)}`,
              ];
            },
          },
        },
      },
      scales: {
        x: {
          beginAtZero: true,
          title: {
            display: true,
            text: 'Experience (years)',
            color: '#475569',
            font: { weight: '600', size: 12 },
          },
          grid: { color: '#eef2f6' },
          ticks: { precision: 0 },
        },
        y: {
          beginAtZero: true,
          title: {
            display: true,
            text: 'Salary (USD)',
            color: '#475569',
            font: { weight: '600', size: 12 },
          },
          grid: { color: '#eef2f6' },
          ticks: {
            callback: (value) => formatCompactCurrency(value),
          },
        },
      },
    },
  });
}

function renderHiringTrendChart(Chart, trends, mode) {
  const canvas = document.getElementById('hiringTrendChart');
  if (!canvas) return;
  destroyChart('hiringTrend');

  const isMonthly = mode === 'monthly';
  const labels = trends.map((t) => formatMonthLabel(t.month));
  const values = trends.map((t) => (isMonthly ? t.hires : t.cumulativeHeadcount));

  chartInstances.hiringTrend = new Chart(canvas, {
    type: isMonthly ? 'bar' : 'line',
    data: {
      labels,
      datasets: [
        isMonthly
          ? {
              label: 'Monthly Hires',
              data: values,
              backgroundColor: 'rgba(14, 165, 233, 0.85)',
              borderRadius: 6,
              maxBarThickness: 36,
            }
          : {
              label: 'Cumulative Headcount',
              data: values,
              borderColor: '#2563eb',
              backgroundColor: 'rgba(37, 99, 235, 0.12)',
              borderWidth: 2.5,
              pointRadius: 4.5,
              pointHoverRadius: 6.5,
              pointBackgroundColor: '#ffffff',
              pointBorderColor: '#2563eb',
              pointBorderWidth: 2,
              fill: true,
              tension: 0.3,
            },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 320 },
      plugins: {
        legend: { display: false },
        tooltip: {
          ...baseTooltipOptions(),
          callbacks: {
            label: (ctx) => {
              const t = trends[ctx.dataIndex];
              return [
                isMonthly
                  ? `New Hires: ${t.hires}`
                  : `Total Headcount: ${t.cumulativeHeadcount}`,
                `Avg Starting Salary: ${formatCurrency(t.averageSalary)}`,
              ];
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: '#475569' },
        },
        y: {
          beginAtZero: true,
          grid: { color: '#eef2f6' },
          ticks: { precision: 0 },
        },
      },
    },
  });
}

export function resizeVisibleCharts() {
  for (const instance of Object.values(chartInstances)) {
    if (instance) {
      instance.resize();
    }
  }
}
