export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface AuthState {
  user: AdminUser | null;
  token: string | null;
}

export interface Issue {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  votes: number;
  image?: string;
  address?: string;
  locationLat?: number;
  locationLong?: number;
  userId?: string;
  createdAt?: string;
  aiCategory?: string;
  aiConfidence?: number;
  imageHash?: string;
  authenticityStatus?: string;
  authenticityRisk?: number;
  reuseDetected?: boolean;
  aiProcessed?: boolean;
  imageAuthenticity?: string;
  authenticityConfidence?: number;
  detectionSource?: string;
}

export interface Officer {
  id: string;
  employeeId?: string;
  rank: string;
  active: boolean;
  name?: string;
  email?: string;
  phone?: string;
  departmentId?: string;
  departmentName?: string;
  wardName?: string;
  zoneName?: string;
  createdAt?: string;
}

export interface Citizen {
  id: string;
  name: string;
  email: string;
  phone?: string;
  active: boolean;
  issueCount: number;
  createdAt?: string;
}

export interface Department {
  id: string;
  name: string;
  description?: string;
  active: boolean;
}

export interface DashboardStats {
  totalIssues: number;
  pendingIssues: number;
  inProgressIssues: number;
  resolvedIssues: number;
  totalCitizens: number;
  totalOfficers: number;
  totalComplaints: number;
  pending: number;
  resolved: number;
  escalated: number;
  averageResolutionHours: number;
}

export interface PagedResponse<T> {
  success: boolean;
  totalElements: number;
  totalPages: number;
  issues?: T[];
  users?: T[];
  officers?: T[];
  complaints?: T[];
}
