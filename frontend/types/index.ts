export interface User {
  id: string;
  name: string;
  email: string;
  role?: string;
  phone?: string;
  profileImage?: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export interface Issue {
  id: string;
  title: string;
  description: string;
  category: string;
  status: 'pending' | 'in_progress' | 'resolved' | 'rejected';
  votes: number;
  image?: string;
  userVoted?: boolean;
  locationLat?: number;
  locationLong?: number;
  address?: string;
  created_at: string;
  aiCategory?: string;
  aiConfidence?: number;
  imageHash?: string;
  authenticityStatus?: string;
  authenticityRisk?: number;
  reuseDetected?: boolean;
  aiProcessed?: boolean;
}

export interface Comment {
  id: string;
  issueId: string;
  message: string;
  userId: string;
  created_at: string;
}
