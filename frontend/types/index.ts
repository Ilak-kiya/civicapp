// User types
export interface User {
  id: string;
  name: string;
  email: string;
  role: 'citizen' | 'admin' | 'moderator';
  created_at: string;
  updated_at: string;
}

// Issue types
export interface Issue {
  id: string;
  title: string;
  description: string;
  category_id: string;
  category_name?: string;
  category_icon?: string;
  user_id: string;
  user_name?: string;
  status: IssueStatus;
  priority: IssuePriority;
  vote_count: number;
  comment_count: number;
  location_lat: number;
  location_long: number;
  address?: string;
  image_base64?: string;
  voice_base64?: string;
  created_at: string;
  updated_at: string;
  resolved_at?: string;
}

export type IssueStatus = 'pending' | 'in_progress' | 'resolved' | 'escalated' | 'rejected';
export type IssuePriority = 'low' | 'medium' | 'high' | 'urgent';

// Category types
export interface Category {
  id: string;
  name: string;
  description: string;
  icon?: string;
  color?: string;
  created_at: string;
  updated_at: string;
}

// Vote types
export interface Vote {
  id: string;
  issue_id: string;
  user_id: string;
  created_at: string;
}

// Comment types
export interface Comment {
  id: string;
  issue_id: string;
  user_id: string;
  user_name?: string;
  content: string;
  created_at: string;
  updated_at: string;
}

// Activity types
export interface Activity {
  id: string;
  type: ActivityType;
  title: string;
  description: string;
  user_id: string;
  user_name?: string;
  issue_id?: string;
  timestamp: string;
  metadata?: Record<string, any>;
}

export type ActivityType = 
  | 'issue_created' 
  | 'issue_updated' 
  | 'issue_resolved' 
  | 'vote_added' 
  | 'comment_added'
  | 'status_changed';

// API Response types
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  hasNext: boolean;
  hasPrev: boolean;
}

// Form types
export interface CreateIssueForm {
  title: string;
  description: string;
  category_id: string;
  image_base64?: string;
  voice_base64?: string;
  location_lat: number;
  location_long: number;
  address?: string;
}

export interface LoginForm {
  email: string;
  password: string;
}

export interface RegisterForm {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

// Navigation types
export interface TabParamList {
  index: undefined;
  explore: undefined;
  report: undefined;
  activity: undefined;
  profile: undefined;
}

export interface RootStackParamList {
  auth: undefined;
  '(tabs)': undefined;
  'issue-details': { issueId: string };
}

// Location types
export interface LocationData {
  latitude: number;
  longitude: number;
  address?: string;
  city?: string;
  region?: string;
  country?: string;
}

// Settings types
export interface UserSettings {
  notifications: {
    push: boolean;
    email: boolean;
    issueUpdates: boolean;
    communityActivity: boolean;
  };
  privacy: {
    showLocation: boolean;
    showProfile: boolean;
    allowAnalytics: boolean;
  };
  preferences: {
    theme: 'light' | 'dark' | 'system';
    language: string;
    mapType: 'standard' | 'satellite' | 'hybrid';
  };
}

// Error types
export interface AppError {
  code: string;
  message: string;
  details?: Record<string, any>;
}

// Statistics types
export interface UserStats {
  issuesReported: number;
  votesGiven: number;
  commentsPosted: number;
  issuesResolved: number;
  communityRank?: number;
}

export interface CommunityStats {
  totalIssues: number;
  resolvedIssues: number;
  activeUsers: number;
  averageResolutionTime: number;
  topCategories: Array<{
    category: string;
    count: number;
  }>;
}