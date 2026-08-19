import { User, Issue, Category, Comment } from '../types';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE_URL =
  (process.env.EXPO_PUBLIC_BACKEND_URL || 'http://localhost:8080') + '/api';

class ApiService {
  private async getToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem('auth_token');
    } catch {
      return null;
    }
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    requiresAuth: boolean = true
  ): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;

    const isMultipart = typeof FormData !== 'undefined' && options.body instanceof FormData;
    const headers: Record<string, string> = {
      ...(isMultipart ? {} : { 'Content-Type': 'application/json' }),
      ...(options.headers as Record<string, string> || {}),
    };

    // Only attach JWT when the endpoint actually requires authentication.
    if (requiresAuth) {
      const token = await this.getToken();

      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }

    const config: RequestInit = {
      ...options,
      headers,
    };

    try {
      const response = await fetch(url, config);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));

        throw new Error(
          (errorData as any).message ||
          (errorData as any).detail ||
          `HTTP ${response.status}`
        );
      }

      return await response.json();
    } catch (error) {
      console.error(`API request failed: ${endpoint}`, error);
      throw error;
    }
  }

  // ============================================================
  // AUTHENTICATION
  // ============================================================

  async login(
    email: string,
    password: string
  ): Promise<{
    success: boolean;
    user: User;
    token: string;
    message: string;
  }> {
    const res = await this.request<{
      success: boolean;
      user: User;
      token: string;
      message: string;
    }>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({
          email,
          password,
        }),
      },
      false
    );

    if (res.token) {
      await AsyncStorage.setItem('auth_token', res.token);
    }

    return res;
  }

  async register(
    name: string,
    email: string,
    password: string
  ): Promise<{
    success: boolean;
    user: User;
    token: string;
    message: string;
  }> {
    const res = await this.request<{
      success: boolean;
      user: User;
      token: string;
      message: string;
    }>(
      '/auth/register',
      {
        method: 'POST',
        body: JSON.stringify({
          name,
          email,
          password,
        }),
      },
      false
    );

    if (res.token) {
      await AsyncStorage.setItem('auth_token', res.token);
    }

    return res;
  }

  async logout(): Promise<void> {
    await AsyncStorage.removeItem('auth_token');
  }

  // ============================================================
  // CATEGORIES
  // ============================================================

  async getCategories(): Promise<Category[]> {
    return this.request<Category[]>('/categories');
  }

  // ============================================================
  // ISSUES
  // ============================================================

  /**
   * Public issue feed.
   *
   * Backend SecurityConfig:
   * GET /api/issues and GET /api/issues/** -> permitAll()
   *
   * Therefore we deliberately do NOT send the stored JWT here.
   */
  async getIssues(params?: {
    lat?: number;
    lng?: number;
    radius?: number;
    category_id?: string;
    limit?: number;
  }): Promise<Issue[]> {
    const queryParams = new URLSearchParams();

    if (params?.lat !== undefined) {
      queryParams.append('lat', params.lat.toString());
    }

    if (params?.lng !== undefined) {
      queryParams.append('lng', params.lng.toString());
    }

    if (params?.radius !== undefined) {
      queryParams.append('radius', params.radius.toString());
    }

    if (params?.category_id) {
      queryParams.append('category_id', params.category_id);
    }

    if (params?.limit !== undefined) {
      queryParams.append('limit', params.limit.toString());
    }

    const queryString = queryParams.toString();

    const endpoint = queryString
      ? `/issues?${queryString}`
      : '/issues';

    return this.request<Issue[]>(
      endpoint,
      {},
      false
    );
  }

  async getIssue(issueId: string): Promise<Issue> {
    return this.request<Issue>(`/issues/${issueId}`);
  }

  async createIssue(data: {
    title: string;
    description: string;
    categoryId: string;
    imageBase64?: string;
    locationLat: number;
    locationLong: number;
    address?: string;
    userId: string;
  }): Promise<{
    success: boolean;
    issue: Issue;
    message: string;
  }> {
    return this.request(
      '/issues',
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
      true
    );
  }

  async analyzeImage(uri: string): Promise<{
    success: boolean;
    category: string;
    confidence: number;
    authenticityStatus: string;
    authenticityRisk: number;
    reuseDetected: boolean;
    aiSource?: string;
    detectionSource?: string;
  }> {
    const formData = new FormData();
    formData.append('image', { uri, name: 'issue-image.jpg', type: 'image/jpeg' } as any);
    return this.request('/issues/analyze-image', {
      method: 'POST',
      body: formData,
    }, true);
  }

  async voteIssue(
    issueId: string,
    userId: string
  ): Promise<{
    success: boolean;
    voted: boolean;
    message: string;
  }> {
    return this.request(
      `/issues/${issueId}/vote`,
      {
        method: 'POST',
        body: JSON.stringify({
          userId,
        }),
      },
      true
    );
  }

  // ============================================================
  // COMMENTS
  // ============================================================

  async getComments(issueId: string): Promise<Comment[]> {
    return this.request<Comment[]>(
      `/issues/${issueId}/comments`
    );
  }

  async addComment(
    issueId: string,
    message: string,
    userId: string
  ): Promise<{
    success: boolean;
    comment: Comment;
    message: string;
  }> {
    return this.request(
      `/issues/${issueId}/comments`,
      {
        method: 'POST',
        body: JSON.stringify({
          issueId,
          message,
          userId,
        }),
      },
      true
    );
  }

  async getUserIssues(userId: string): Promise<Issue[]> {
    return this.request<Issue[]>(
      `/issues?userId=${userId}`,
      {},
      true
    );
  }

  // ============================================================
  // COMPLAINT ENDPOINTS
  // ============================================================

  async submitComplaint(data: {
    title: string;
    description: string;
    imageBase64?: string;
    locationLat: number;
    locationLng: number;
    address?: string;
  }): Promise<any> {
    return this.request(
      '/complaints',
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
      true
    );
  }

  async getMyComplaints(page: number = 0): Promise<any> {
    return this.request(
      `/complaints/my?page=${page}&size=20`,
      {},
      true
    );
  }

  async getComplaintById(id: string): Promise<any> {
    return this.request(
      `/complaints/${id}`,
      {},
      true
    );
  }

  // ============================================================
  // OFFICER ENDPOINTS
  // ============================================================

  async getOfficerDashboard(): Promise<any> {
    return this.request(
      '/officer/dashboard',
      {},
      true
    );
  }

  async getAssignedComplaints(): Promise<any> {
    return this.request(
      '/officer/complaints',
      {},
      true
    );
  }

  async updateComplaintStatus(
    complaintId: string,
    data: {
      status: string;
      remarks?: string;
      resolutionNote?: string;
      afterImageBase64?: string;
    }
  ): Promise<any> {
    return this.request(
      `/officer/complaints/${complaintId}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify(data),
      },
      true
    );
  }

  // ============================================================
  // ADMIN ENDPOINTS
  // ============================================================

  async getAllComplaints(page: number = 0): Promise<any> {
    return this.request(
      `/admin/complaints?page=${page}&size=20`,
      {},
      true
    );
  }

  async getDashboardStats(): Promise<any> {
    return this.request(
      '/admin/dashboard',
      {},
      true
    );
  }

  async assignComplaint(
    complaintId: string,
    officerId: string
  ): Promise<any> {
    return this.request(
      `/admin/complaints/${complaintId}/assign`,
      {
        method: 'POST',
        body: JSON.stringify({
          officerId,
        }),
      },
      true
    );
  }
}

export const apiService = new ApiService();