const API_BASE = '/api/employees';
const ANALYTICS_URL = '/api/analytics';
const HEALTH_URL = '/api/health';

export class ApiError extends Error {
  constructor(message, { status = 0, errors = [] } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = Array.isArray(errors) ? errors : [];
  }
}

async function requestJson(url, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch (_networkError) {
    throw new ApiError(
      'Could not reach the backend server. Ensure the Express server is running.',
      { status: 0 }
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch (_parseError) {
    payload = null;
  }

  if (!response.ok) {
    const message =
      (payload && payload.message) ||
      `Request failed with status ${response.status}.`;
    const errors = (payload && payload.errors) || [];
    throw new ApiError(message, { status: response.status, errors });
  }

  if (!payload || typeof payload !== 'object') {
    throw new ApiError('Unexpected response received from the server.', {
      status: response.status,
    });
  }

  return payload;
}

export async function checkHealth() {
  const payload = await requestJson(HEALTH_URL, { method: 'GET' });
  return payload.status === 'ok' && payload.database === 'connected';
}

export async function fetchEmployees() {
  const payload = await requestJson(API_BASE, { method: 'GET' });
  return Array.isArray(payload.data) ? payload.data : [];
}

export async function fetchAnalytics() {
  const payload = await requestJson(ANALYTICS_URL, { method: 'GET' });
  return payload.data || null;
}

export async function createEmployee(employeeData) {
  const payload = await requestJson(API_BASE, {
    method: 'POST',
    body: employeeData,
  });
  return payload;
}

export async function updateEmployee(id, employeeData) {
  const payload = await requestJson(`${API_BASE}/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: employeeData,
  });
  return payload;
}

export async function deleteEmployee(id) {
  const payload = await requestJson(`${API_BASE}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  return payload;
}
