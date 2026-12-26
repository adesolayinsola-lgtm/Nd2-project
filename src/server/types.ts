export type Role = 'designer' | 'client';

export type ApprovalStage = 
  | 'internal_review' 
  | 'awaiting_client_review' 
  | 'changes_requested' 
  | 'approved';

export type EscrowStatus = 'pending' | 'funded' | 'released' | 'disputed';
export type PinCategory = 'visual' | 'copy' | 'layout' | 'color' | 'general';
export type PinPriority = 'low' | 'medium' | 'urgent';

export type MarkupType = 'pin' | 'box' | 'freehand';
export type ResolutionStatus = 'unresolved' | 'in_progress' | 'resolved';

export type MediaType = 'raster' | 'vector' | 'pdf' | 'video';
export type Orientation = 'landscape' | 'portrait' | 'square';

export type PlanTier = 'starter' | 'pro' | 'agency';
export type BillingCycle = 'monthly' | 'annual';
export type PlanStatus = 'active' | 'trialing' | 'past_due' | 'canceled';

export interface TechnicalMetadata {
  dimensions: { width: number; height: number };
  color_profile: string; // e.g. "Display P3", "sRGB", "CMYK FOGRA51"
  format: string; // "SVG", "PNG", "PDF/X-4", "WebM"
  file_size_bytes: number;
  file_size_formatted: string;
  orientation: Orientation;
  dpi?: number;
  frame_rate?: number; // for video
  duration_sec?: number; // for video
  tags: string[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  company?: string;
  avatar_url?: string;
  bio?: string;
  headline?: string;
  portfolio_project_ids?: string[];
  portfolio_statement?: string;
  portfolio_layout?: 'grid' | 'cards' | 'minimal' | 'featured';
  auth_provider?: 'email' | 'google' | 'guest';
  plan_tier?: PlanTier;
  billing_cycle?: BillingCycle;
  plan_status?: PlanStatus;
  subscription_ref?: string;
  plan_updated_at?: string;
  created_at?: string;
  last_login_at?: string;
  password_hash?: string;
}

export interface Comment {
  id: string;
  annotation_id: string;
  author_name: string;
  author_email?: string;
  is_client: boolean;
  message: string;
  created_at: string;
}

export interface Annotation {
  id: string;
  asset_id: string;
  pin_number: number;
  markup_type: MarkupType;
  coord_x: number; // 0.00 to 100.00%
  coord_y: number; // 0.00 to 100.00%
  box_width?: number; // 0 to 100% for bounding-box
  box_height?: number; // 0 to 100% for bounding-box
  freehand_path?: string; // SVG path data (e.g. "M 10 20 Q 30 40 50 60...")
  category: PinCategory;
  priority: PinPriority;
  resolution_status: ResolutionStatus;
  is_resolved: boolean; // backward-compat helper
  created_by: string;
  created_at: string;
  resolved_by?: string;
  resolved_at?: string;
  comments: Comment[];
}

export interface Asset {
  id: string;
  project_id: string;
  parent_asset_id?: string;
  file_name: string;
  media_type: MediaType;
  preview_url: string; // Preview path
  watermarked_preview_url?: string; // Dynamically watermarked preview
  master_vault_key: string; // Isolated master file storage key (e.g. "vault://masters/aeth_v1_master_raw.tiff")
  version_number: number; // 1.0, 1.1, 2.0
  version_label: string; // "v1.0", "v2.0"
  is_active: boolean;
  changelog?: string;
  uploaded_at: string;
  metadata: TechnicalMetadata;
  annotations: Annotation[];
}

export interface EscrowTransaction {
  id: string;
  project_id: string;
  amount: number;
  currency: string;
  status: 'pending' | 'funded' | 'released';
  tx_hash: string;
  signature?: string;
  client_name?: string;
  notes?: string;
  timestamp: string;
}

export interface ProjectTeamMember {
  id: string;
  name: string;
  email: string;
  role: 'owner' | 'lead_designer' | 'reviewer' | 'client' | 'collaborator' | 'art_director' | 'copywriter';
  avatar_url?: string;
  status: 'online' | 'offline' | 'idle';
  joined_at: string;
  last_active_at?: string;
}

export interface Project {
  id: string;
  designer_id: string;
  title: string;
  category: string;
  client_name: string;
  client_email: string;
  client_company: string;
  client_phone?: string;
  client_whatsapp?: string;
  approval_stage: ApprovalStage;
  escrow_amount: number;
  escrow_status: EscrowStatus;
  guest_token: string;
  created_at: string;
  deadline?: string;
  brief?: string;
  escrow_tx_hash?: string;
  updated_at?: string;
  client_notes?: string;
  client_signature?: string;
  assets: Asset[];
  escrow_transactions: EscrowTransaction[];
  team_members?: ProjectTeamMember[];
  teamMembers?: any[];
}

// Faceted search filters
export interface AssetSearchFilters {
  query?: string;
  project_id?: string;
  media_type?: MediaType | 'all';
  approval_stage?: ApprovalStage | 'all';
  orientation?: Orientation | 'all';
  tag?: string;
}
