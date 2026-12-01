export type Role = 'freelancer' | 'client';

export interface UserProfile {
  id: string;
  name: string;
  role: Role;
  email: string;
  avatarUrl?: string;
  company?: string;
}

export type PinCategory = 'copy' | 'visual' | 'layout' | 'color' | 'general';
export type PinPriority = 'low' | 'medium' | 'urgent';
export type PinStatus = 'open' | 'resolved';

export interface PinComment {
  id: string;
  author: UserProfile;
  text: string;
  createdAt: string;
}

export interface RedPin {
  id: string;
  pinNumber: number;
  x: number; // 0 to 100% of image width
  y: number; // 0 to 100% of image height
  title?: string;
  text: string;
  category: PinCategory;
  priority: PinPriority;
  status: PinStatus;
  author: UserProfile;
  createdAt: string;
  comments: PinComment[];
  resolvedBy?: UserProfile;
  resolvedAt?: string;
}

export interface AssetVersion {
  id: string;
  versionNumber: number;
  imageUrl: string;
  fileName: string;
  fileSize?: string;
  dimensions?: { width: number; height: number };
  uploadedAt: string;
  uploadedBy: string;
  changeLog?: string;
  pins: RedPin[];
}

export type ProjectStatus = 'draft' | 'in_review' | 'changes_requested' | 'approved';

export interface ApprovalRecord {
  approvedAt: string;
  approvedBy: UserProfile;
  signature: string;
  notes?: string;
  versionApproved: number;
}

export interface ActivityEvent {
  id: string;
  actor: string;
  actorRole: Role;
  action: string;
  timestamp: string;
  details?: string;
}

export type TeamMemberRole = 'owner' | 'lead_designer' | 'reviewer' | 'client' | 'collaborator' | 'art_director' | 'copywriter';

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: TeamMemberRole;
  avatarUrl?: string;
  status: 'online' | 'offline' | 'idle';
  joinedAt: string;
  lastActiveAt?: string;
}

export interface ProofProject {
  id: string;
  title: string;
  category: string;
  clientName: string;
  clientEmail: string;
  clientCompany: string;
  freelancerName: string;
  freelancerEmail: string;
  createdAt: string;
  deadline: string;
  status: ProjectStatus;
  activeVersionIndex: number;
  versions: AssetVersion[];
  approvalRecord?: ApprovalRecord;
  reviewBrief?: string;
  shareToken: string;
  activityLog: ActivityEvent[];
  teamMembers?: TeamMember[];
}
