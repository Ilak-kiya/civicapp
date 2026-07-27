import { User, Issue, Category, Comment } from '../types';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL = (process.env.EXPO_PUBLIC_BACKEND_URL || 'http://localhost:8080') + '/api';

class ApiService {
  private async getToken(): Promise<string | null> {
    try {
      const data = await AsyncStorage.getItem('auth_token');
      return data;
    } catch {
      return null;
    }
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    const token = await this.getToken();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const config: RequestInit = {
      ...options,
      headers,
    };

    try {
      const response = await fetch(url, config);
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error((errorData as any).message || (errorData as any).detail || `HTTP ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error(`API request failed: ${endpoint}`, error);
      throw error;
    }
  }

  async login(email: string, password: string): Promise<{ success: boolean; user: User; token: string; message: string }> {
    const res = await this.request<{ success: boolean; user: User; token: string; message: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (res.token) {
      await AsyncStorage.setItem('auth_token', res.token);
    }
    return res;
  }

  async register(name: string, email: string, password: string): Promise<{ success: boolean; user: User; token: string; message: string }> {
    const res = await this.request<{ success: boolean; user: User; token: string; message: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    if (res.token) {
      await AsyncStorage.setItem('auth_token', res.token);
    }
    return res;
  }

  async logout(): Promise<void> {
    await AsyncStorage.removeItem('auth_token');
  }

  async getCategories(): Promise<Category[]> {
    return this.request('/categories');
  }

  async getIssues(params?: { lat?: number; lng?: number; radius?: number; category_id?: string; limit?: number }): Promise<Issue[]> {
    const queryParams = new URLSearchParams();
    if (params?.lat) queryParams.append('lat', params.lat.toString());
    if (params?.lng) queryParams.append('lng', params.lng.toString());
    if (params?.radius) queryParams.append('radius', params.radius.toString());
    if (params?.category_id) queryParams.append('category_id', params.category_id);
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    const queryString = queryParams.toString();
    return this.request(queryString ? `/issues?${queryString}` : '/issues');
  }

  async getIssue(issueId: string): Promise<Issue> {
    return this.request(`/issues/${issueId}`);
  }

  async createIssue(data: {
    title: string; description: string; categoryId: string;
    imageBase64?: string; locationLat: number; locationLong: number;
    address?: string; userId: string;
  }): Promise<{ success: boolean; issue: Issue; message: string }> {
    return this.request('/issues', { method: 'POST', body: JSON.stringify(data) });
  }

  async voteIssue(issueId: string, userId: string): Promise<{ success: boolean; voted: boolean; message: string }> {
    return this.request(`/issues/${issueId}/vote`, { method: 'POST', body: JSON.stringify({ userId }) });
  }

  async getComments(issueId: string): Promise<Comment[]> {
    return this.request(`/issues/${issueId}/comments`);
  }

  async addComment(issueId: string, message: string, userId: string): Promise<{ success: boolean; comment: Comment; message: string }> {
    return this.request(`/issues/${issueId}/comments`, { method: 'POST', body: JSON.stringify({ issueId, message, userId }) });
  }

  async getUserIssues(userId: string): Promise<Issue[]> {
    return this.request(`/issues?userId=${userId}`);
  }

  // ─── Complaint Endpoints (New) ─────────────────────────────

  async submitComplaint(data: {
    title: string; description: string;
    imageBase64?: string; locationLat: number; locationLng: number;
    address?: string;
  }): Promise<any> {
    return this.request('/complaints', { method: 'POST', body: JSON.stringify(data) });
  }

  async getMyComplaints(page: number = 0): Promise<any> {
    return this.request(`/complaints/my?page=${page}&size=20`);
  }

  async getComplaintById(id: string): Promise<any> {
    return this.request(`/complaints/${id}`);
  }

  // ─── Officer Endpoints ─────────────────────────────────────

  async getOfficerDashboard(): Promise<any> {
    return this.request('/officer/dashboard');
  }

  async getAssignedComplaints(): Promise<any> {
    return this.request('/officer/complaints');
  }

  async updateComplaintStatus(complaintId: string, data: {
    status: string; remarks?: string; resolutionNote?: string; afterImageBase64?: string;
  }): Promise<any> {
    return this.request(`/officer/complaints/${complaintId}/status`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  // ─── Admin Endpoints ───────────────────────────────────────

  async getAllComplaints(page: number = 0): Promise<any> {
    return this.request(`/admin/complaints?page=${page}&size=20`);
  }

  async getDashboardStats(): Promise<any> {
    return this.request('/admin/dashboard');
  }

  async assignComplaint(complaintId: string, officerId: string): Promise<any> {
    return this.request(`/admin/complaints/${complaintId}/assign`, {
      method: 'POST',
      body: JSON.stringify({ officerId }),
    });
  }
}

export const apiService = new ApiService();