const BASE_URL = (import.meta.env.VITE_BACKEND_URL || '') + '/api';

function getToken(): string | null {
  return localStorage.getItem('admin_token');
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${endpoint}`, { ...options, headers });

  if (res.status === 401 || res.status === 403) {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
    window.location.href = '/login';
    throw new Error('Unauthorized');
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as any).message || (err as any).detail || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  // Auth
  login: (email: string, password: string) =>
    request<{ success: boolean; token: string; user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  // Dashboard
  getDashboard: () => request<{ success: boolean; data: any }>('/admin/dashboard'),

  // Issues
  getIssues: (page = 0, size = 20, status?: string, category?: string) => {
    const params = new URLSearchParams({ page: String(page), size: String(size) });
    if (status) params.append('status', status);
    if (category) params.append('category', category);
    return request<any>(`/admin/issues?${params}`);
  },
  getIssue: (id: string) => request<any>(`/admin/issues/${id}`),
  updateIssueStatus: (id: string, status: string) =>
    request<any>(`/admin/issues/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),

  // Officers
  getOfficers: (departmentId?: string) => {
    const params = departmentId ? `?departmentId=${departmentId}` : '';
    return request<any>(`/admin/officers${params}`);
  },
  createOfficer: (data: any) =>
    request<any>('/admin/officers', { method: 'POST', body: JSON.stringify(data) }),
  updateOfficer: (id: string, data: any) =>
    request<any>(`/admin/officers/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),

  // Citizens
  getCitizens: (page = 0, size = 20) =>
    request<any>(`/admin/users?page=${page}&size=${size}`),
  updateUser: (id: string, data: any) =>
    request<any>(`/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),

  // Departments
  getDepartments: () => request<any>('/admin/departments'),

  // Analytics
  getIssueStats: () => request<any>('/admin/stats/issues'),
  getCategoryStats: () => request<any>('/admin/stats/categories'),
};
