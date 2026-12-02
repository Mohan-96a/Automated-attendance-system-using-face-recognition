/**
 * SmartAttend AI - API Client Layer
 * Handles JWT bearer authentication, REST endpoints, and WebSocket connections.
 */

const API_BASE = '/api/v1';

export const getAuthToken = () => localStorage.getItem('smartattend_token');
export const setAuthToken = (token) => localStorage.setItem('smartattend_token', token);
export const removeAuthToken = () => localStorage.removeItem('smartattend_token');

export const getCurrentUserStored = () => {
  try {
    const raw = localStorage.getItem('smartattend_user');
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
};

export const setCurrentUserStored = (user) => {
  localStorage.setItem('smartattend_user', JSON.stringify(user));
};

export const removeCurrentUserStored = () => {
  localStorage.removeItem('smartattend_user');
};

async function request(endpoint, options = {}) {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (res.status === 401) {
    // If unauthorized, clear tokens and redirect to login
    removeAuthToken();
    removeCurrentUserStored();
    if (!window.location.pathname.includes('/login')) {
      window.dispatchEvent(new Event('auth:unauthorized'));
    }
  }

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(errorBody.detail || 'An unexpected error occurred');
  }

  // Check if response is json or blob (e.g. for reports)
  const contentType = res.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    return await res.json();
  }
  return res;
}

export const api = {
  // Auth
  login: async (email, password) => {
    const data = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(data.access_token);
    setCurrentUserStored(data);
    return data;
  },
  logout: () => {
    removeAuthToken();
    removeCurrentUserStored();
  },

  // Students
  getStudents: (params = '') => request(`/students${params ? `?${params}` : ''}`),
  getMyStudentProfile: () => request('/students/me'),
  getStudent: (id) => request(`/students/${id}`),
  createStudent: (data) => request('/students', { method: 'POST', body: JSON.stringify(data) }),
  enrollFace: (studentId, imageBase64) =>
    request(`/students/${studentId}/enroll-face`, {
      method: 'POST',
      body: JSON.stringify({ image_base64: imageBase64 }),
    }),

  // Faculty & Academics
  getFaculty: () => request('/faculty'),
  getDepartments: () => request('/academics/departments'),
  getSubjects: () => request('/academics/subjects'),
  getClassrooms: () => request('/academics/classrooms'),
  getTimetables: () => request('/academics/timetables'),

  // Settings & Audit Logs
  getSettings: () => request('/settings'),
  updateSettings: (data) => request('/settings', { method: 'PUT', body: JSON.stringify(data) }),
  getAuditLogs: (limit = 25) => request(`/audit-logs?limit=${limit}`),

  // Attendance
  getSessions: (params = '') => request(`/attendance/sessions${params ? `?${params}` : ''}`),
  createSession: (data) => request('/attendance/sessions', { method: 'POST', body: JSON.stringify(data) }),
  startSession: (id) => request(`/attendance/sessions/${id}/start`, { method: 'POST' }),
  stopSession: (id) => request(`/attendance/sessions/${id}/stop`, { method: 'POST' }),
  getRecords: (params = '') => request(`/attendance/records${params ? `?${params}` : ''}`),
  getSessionRecords: (sessionId) => request(`/attendance/sessions/${sessionId}/records`),
  getStudentRecords: (studentId) => request(`/attendance/student/${studentId}/records`),
  processFrame: (sessionId, frameBase64, lat = null, lon = null) =>
    request(`/attendance/sessions/${sessionId}/process-frame`, {
      method: 'POST',
      body: JSON.stringify({
        session_id: sessionId,
        frame_base64: frameBase64,
        user_latitude: lat,
        user_longitude: lon,
      }),
    }),
  getCorrectionRequests: () => request('/attendance/corrections'),
  submitCorrectionRequest: (data) => request('/attendance/corrections', { method: 'POST', body: JSON.stringify(data) }),
  reviewCorrectionRequest: (id, action, notes = '') =>
    request(`/attendance/corrections/${id}/review`, {
      method: 'PUT',
      body: JSON.stringify({ action, faculty_notes: notes }),
    }),

  // Analytics & Reports
  getAnalyticsOverview: () => request('/analytics/overview'),
  getAtRiskStudents: () => request('/analytics/at-risk'),
  getAnomalies: () => request('/analytics/anomalies'),
  getStudentTrajectory: (id) => request(`/analytics/student/${id}`),
  downloadReportFile: async (sessionId, format = 'excel') => {
    const ext = format === 'pdf' ? 'pdf' : 'xlsx';
    const res = await request(`/analytics/reports/session/${sessionId}/${format}`);
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance_${sessionId}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },
};
