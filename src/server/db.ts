import { 
  Project, 
  Asset, 
  Annotation, 
  Comment, 
  EscrowTransaction, 
  User, 
  Role,
  ApprovalStage, 
  EscrowStatus, 
  MarkupType, 
  ResolutionStatus,
  MediaType,
  Orientation,
  TechnicalMetadata,
  AssetSearchFilters,
  PinCategory,
  PinPriority
} from './types';
import { generateWatermarkedSvgOverlay } from './watermark';

function generateToken(prefix = 'pm_sec'): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let token = '';
  for (let i = 0; i < 20; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `${prefix}_${token}`;
}

function generateTxHash(): string {
  const hex = '0123456789abcdef';
  let hash = '0x';
  for (let i = 0; i < 40; i++) {
    hash += hex.charAt(Math.floor(Math.random() * hex.length));
  }
  return hash;
}

import { INITIAL_DATA } from '../shared/seedData';
export { INITIAL_DATA };

class Database {
  private projects: Project[] = [];
  private users: User[] = [];
  private readonly storageKey = 'canvrlab_proof_db_v2';

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const stored = window.localStorage.getItem(this.storageKey);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed.projects && parsed.users) {
            this.projects = parsed.projects;
            this.users = parsed.users;
            return;
          }
        }
      }
    } catch {
      // Fallback to initial seed data
    }
    this.reset();
  }

  public persist() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(
          this.storageKey,
          JSON.stringify({
            projects: this.projects,
            users: this.users,
            updated_at: new Date().toISOString(),
          })
        );
      }
    } catch (err) {
      console.warn('Could not persist to localStorage:', err);
    }
  }

  public reset() {
    this.projects = JSON.parse(JSON.stringify(INITIAL_DATA.projects));
    this.users = JSON.parse(JSON.stringify(INITIAL_DATA.users));
    this.persist();
  }

  // --- USER AUTHENTICATION & ACCOUNT STORAGE ---
  public getUsers(): User[] {
    return this.users;
  }

  public getUserById(id: string): User | undefined {
    return this.users.find((u) => u.id === id);
  }

  public getUserByEmail(email: string): User | undefined {
    return this.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  }

  public registerUser(data: {
    name: string;
    email: string;
    password?: string;
    role: Role;
    company?: string;
    avatar_url?: string;
    auth_provider?: 'email' | 'google';
  }): { user: User; token: string } {
    const existing = this.getUserByEmail(data.email);
    if (existing) {
      // Update existing user profile
      existing.name = data.name || existing.name;
      existing.role = data.role || existing.role;
      if (data.company) existing.company = data.company;
      if (data.avatar_url) existing.avatar_url = data.avatar_url;
      existing.last_login_at = new Date().toISOString();
      if (data.auth_provider) existing.auth_provider = data.auth_provider;
      this.persist();
      return { user: existing, token: `tok_${existing.id}_${Date.now()}` };
    }

    const newUser: User = {
      id: `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      name: data.name,
      email: data.email.toLowerCase(),
      role: data.role,
      company: data.company || (data.role === 'designer' ? 'Design Studio' : 'Client Organization'),
      avatar_url: data.avatar_url || '',
      auth_provider: data.auth_provider || 'email',
      created_at: new Date().toISOString(),
      last_login_at: new Date().toISOString(),
      password_hash: data.password ? `hashed_${btoa(data.password)}` : undefined,
    };

    this.users.push(newUser);
    this.persist();
    return { user: newUser, token: `tok_${newUser.id}_${Date.now()}` };
  }

  public loginUser(email: string, _password?: string): { user: User; token: string } | { error: string } {
    const user = this.getUserByEmail(email);
    if (!user) {
      return { error: 'Account not found. Please register your account.' };
    }
    user.last_login_at = new Date().toISOString();
    this.persist();
    return { user, token: `tok_${user.id}_${Date.now()}` };
  }

  public loginWithGoogle(
    email: string,
    name: string = 'Google User',
    avatarUrl?: string,
    role: Role = 'designer'
  ): { user: User; token: string } {
    let user = this.getUserByEmail(email);
    if (!user) {
      user = {
        id: `usr_g_${Date.now()}`,
        name,
        email: email.toLowerCase(),
        role,
        company: 'Google Workspace',
        avatar_url: avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
        auth_provider: 'google',
        created_at: new Date().toISOString(),
        last_login_at: new Date().toISOString(),
      };
      this.users.push(user);
    } else {
      user.last_login_at = new Date().toISOString();
      if (avatarUrl) user.avatar_url = avatarUrl;
    }
    this.persist();
    return { user, token: `tok_g_${user.id}_${Date.now()}` };
  }

  public updateUser(id: string, updates: Partial<User>): User | undefined {
    const user = this.getUserById(id);
    if (user) {
      Object.assign(user, updates);
      this.persist();
      return user;
    }
    return undefined;
  }

  public getProjects(token?: string, filters?: AssetSearchFilters): Project[] {
    let result = this.projects;
    if (token) {
      result = result.filter((p) => p.guest_token === token);
    }
    if (filters?.query) {
      const q = filters.query.toLowerCase();
      result = result.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.client_name.toLowerCase().includes(q) ||
          p.client_company.toLowerCase().includes(q) ||
          p.assets.some((a) => a.metadata.tags.some((t) => t.toLowerCase().includes(q)))
      );
    }
    if (filters?.approval_stage && filters.approval_stage !== 'all') {
      result = result.filter((p) => p.approval_stage === filters.approval_stage);
    }
    return result;
  }

  public getProjectById(id: string): Project | undefined {
    return this.projects.find((p) => p.id === id);
  }

  public getProjectByToken(token: string): Project | undefined {
    return this.projects.find((p) => p.guest_token === token);
  }

  public createProject(data: {
    title: string;
    category?: string;
    client_name: string;
    client_email: string;
    client_company?: string;
    escrow_amount?: number;
    deadline?: string;
    brief?: string;
    initial_file_url?: string;
    initial_file_name?: string;
    media_type?: MediaType;
    tags?: string[];
  }): Project {
    const projectId = `proj_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const guestToken = generateToken();
    const escrowAmount = Number(data.escrow_amount) || 0;

    const initialAsset: Asset | undefined = data.initial_file_url
      ? {
          id: `asset_${Date.now()}`,
          project_id: projectId,
          file_name: data.initial_file_name || 'Design_Asset_v1.0.png',
          media_type: data.media_type || 'raster',
          preview_url: data.initial_file_url,
          master_vault_key: `vault://masters/${projectId}_v1_raw_master`,
          version_number: 1.0,
          version_label: 'v1.0',
          is_active: true,
          uploaded_at: new Date().toISOString(),
          changelog: 'Initial version draft.',
          metadata: {
            dimensions: { width: 1100, height: 750 },
            color_profile: 'Display P3',
            format: data.media_type === 'vector' ? 'SVG' : 'PNG',
            file_size_bytes: 1048576,
            file_size_formatted: '1.0 MB',
            orientation: 'landscape',
            dpi: 300,
            tags: data.tags || ['Design', 'v1.0'],
          },
          annotations: [],
        }
      : undefined;

    const escrowTransactions: EscrowTransaction[] = [];
    if (escrowAmount > 0) {
      escrowTransactions.push({
        id: `tx_${Date.now()}`,
        project_id: projectId,
        amount: escrowAmount,
        currency: 'NGN',
        status: 'funded',
        tx_hash: generateTxHash(),
        client_name: data.client_name,
        notes: `Milestone escrow locked: ₦${escrowAmount.toLocaleString()} funded by ${data.client_name}.`,
        timestamp: new Date().toISOString(),
      });
    }

    const customMembers = (data as any).teamMembers || (data as any).team_members;
    const initialTeamMembers = Array.isArray(customMembers) && customMembers.length > 0
      ? customMembers
      : [
          { id: 'tm_owner', name: 'Workspace Lead', role: 'designer', status: 'online' },
          { id: 'tm_client', name: data.client_name, email: data.client_email, role: 'client', status: 'online' }
        ];

    const newProject: Project = {
      id: projectId,
      designer_id: 'usr_designer_1',
      title: data.title,
      category: data.category || 'Visual Design',
      client_name: data.client_name,
      client_email: data.client_email,
      client_company: data.client_company || 'Client Co.',
      approval_stage: 'internal_review',
      escrow_amount: escrowAmount,
      escrow_status: escrowAmount > 0 ? 'funded' : 'pending',
      guest_token: guestToken,
      created_at: new Date().toISOString(),
      deadline: data.deadline,
      brief: data.brief,
      assets: initialAsset ? [initialAsset] : [],
      escrow_transactions: escrowTransactions,
      teamMembers: initialTeamMembers,
      team_members: initialTeamMembers,
    } as any;

    this.projects.unshift(newProject);
    this.persist();
    return newProject;
  }

  public updateApprovalStage(projectId: string, stage: ApprovalStage): Project | undefined {
    const proj = this.getProjectById(projectId);
    if (!proj) return undefined;
    proj.approval_stage = stage;
    this.persist();
    return proj;
  }

  public addAssetVersion(
    projectId: string,
    file_url: string,
    file_name: string,
    changelog: string,
    media_type: MediaType = 'raster',
    metadataOverride?: Partial<TechnicalMetadata>
  ): Asset | undefined {
    const proj = this.getProjectById(projectId);
    if (!proj) return undefined;

    const nextVerNumber = proj.assets.length > 0
      ? Math.max(...proj.assets.map((a) => a.version_number)) + 1
      : 1.0;

    proj.assets.forEach((a) => (a.is_active = false));

    const newAsset: Asset = {
      id: `asset_${Date.now()}`,
      project_id: projectId,
      file_name,
      media_type,
      preview_url: file_url,
      master_vault_key: `vault://masters/${projectId}_v${nextVerNumber}_raw_master`,
      version_number: nextVerNumber,
      version_label: `v${nextVerNumber}.0`,
      is_active: true,
      uploaded_at: new Date().toISOString(),
      changelog: changelog || `Revision v${nextVerNumber}.0`,
      metadata: {
        dimensions: { width: 1100, height: 750 },
        color_profile: 'Display P3',
        format: media_type === 'vector' ? 'SVG' : 'PNG',
        file_size_bytes: 1048576,
        file_size_formatted: '1.0 MB',
        orientation: 'landscape',
        dpi: 300,
        tags: ['Revision', `v${nextVerNumber}.0`],
        ...metadataOverride,
      },
      annotations: [],
    };

    proj.assets.push(newAsset);
    this.persist();
    return newAsset;
  }

  public setActiveAsset(projectId: string, assetId: string): boolean {
    const proj = this.getProjectById(projectId);
    if (!proj) return false;

    let found = false;
    proj.assets.forEach((a) => {
      if (a.id === assetId) {
        a.is_active = true;
        found = true;
      } else {
        a.is_active = false;
      }
    });
    this.persist();
    return found;
  }

  public createAnnotation(
    projectId: string,
    assetId: string,
    data: {
      markup_type?: MarkupType;
      coord_x: number;
      coord_y: number;
      box_width?: number;
      box_height?: number;
      freehand_path?: string;
      category?: string;
      priority?: string;
      created_by: string;
      initial_message: string;
    }
  ): Annotation | undefined {
    const proj = this.getProjectById(projectId);
    if (!proj) return undefined;

    const asset = proj.assets.find((a) => a.id === assetId);
    if (!asset) return undefined;

    const nextPinNumber = asset.annotations.length > 0
      ? Math.max(...asset.annotations.map((a) => a.pin_number)) + 1
      : 1;

    const annotationId = `ann_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const commentId = `comm_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

    const newComment: Comment = {
      id: commentId,
      annotation_id: annotationId,
      author_name: data.created_by,
      is_client: true,
      message: data.initial_message,
      created_at: new Date().toISOString(),
    };

    const newAnnotation: Annotation = {
      id: annotationId,
      asset_id: assetId,
      pin_number: nextPinNumber,
      markup_type: data.markup_type || 'pin',
      coord_x: Math.max(1, Math.min(99, Number(data.coord_x.toFixed(2)))),
      coord_y: Math.max(1, Math.min(99, Number(data.coord_y.toFixed(2)))),
      box_width: data.box_width ? Math.max(1, Math.min(95, Number(data.box_width.toFixed(2)))) : undefined,
      box_height: data.box_height ? Math.max(1, Math.min(95, Number(data.box_height.toFixed(2)))) : undefined,
      freehand_path: data.freehand_path,
      category: (data.category as any) || 'visual',
      priority: (data.priority as any) || 'medium',
      resolution_status: 'unresolved',
      is_resolved: false,
      created_by: data.created_by,
      created_at: new Date().toISOString(),
      comments: [newComment],
    };

    asset.annotations.push(newAnnotation);
    this.persist();
    return newAnnotation;
  }

  public updateAnnotationStatus(
    projectId: string,
    annotationId: string,
    status: ResolutionStatus,
    resolvedBy?: string
  ): Annotation | undefined {
    const proj = this.getProjectById(projectId);
    if (!proj) return undefined;

    for (const asset of proj.assets) {
      const ann = asset.annotations.find((a) => a.id === annotationId);
      if (ann) {
        ann.resolution_status = status;
        ann.is_resolved = status === 'resolved';
        if (status === 'resolved') {
          ann.resolved_by = resolvedBy || 'Otuyelu Adeyiyinsola';
          ann.resolved_at = new Date().toISOString();
        } else {
          ann.resolved_by = undefined;
          ann.resolved_at = undefined;
        }
        this.persist();
        return ann;
      }
    }
    return undefined;
  }

  public updateAnnotationDetails(
    projectId: string,
    annotationId: string,
    data: {
      message?: string;
      category?: PinCategory;
      priority?: PinPriority;
      coord_x?: number;
      coord_y?: number;
    }
  ): Annotation | undefined {
    const proj = this.getProjectById(projectId);
    if (!proj) return undefined;

    for (const asset of proj.assets) {
      const ann = asset.annotations.find((a) => a.id === annotationId);
      if (ann) {
        if (data.message !== undefined && ann.comments.length > 0) {
          ann.comments[0].message = data.message;
        }
        if (data.category !== undefined) {
          ann.category = data.category;
        }
        if (data.priority !== undefined) {
          ann.priority = data.priority;
        }
        if (data.coord_x !== undefined) {
          ann.coord_x = Math.max(1, Math.min(99, Number(data.coord_x.toFixed(2))));
        }
        if (data.coord_y !== undefined) {
          ann.coord_y = Math.max(1, Math.min(99, Number(data.coord_y.toFixed(2))));
        }
        this.persist();
        return ann;
      }
    }
    return undefined;
  }

  public addComment(
    projectId: string,
    annotationId: string,
    data: { author_name: string; is_client: boolean; message: string }
  ): Comment | undefined {
    const proj = this.getProjectById(projectId);
    if (!proj) return undefined;

    for (const asset of proj.assets) {
      const ann = asset.annotations.find((a) => a.id === annotationId);
      if (ann) {
        const comment: Comment = {
          id: `comm_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
          annotation_id: annotationId,
          author_name: data.author_name,
          is_client: data.is_client,
          message: data.message,
          created_at: new Date().toISOString(),
        };
        ann.comments.push(comment);
        this.persist();
        return comment;
      }
    }
    return undefined;
  }

  public deleteAnnotation(projectId: string, annotationId: string): boolean {
    const proj = this.getProjectById(projectId);
    if (!proj) return false;

    for (const asset of proj.assets) {
      const index = asset.annotations.findIndex((a) => a.id === annotationId);
      if (index !== -1) {
        asset.annotations.splice(index, 1);
        // Renumber remaining annotations so they match numerically: 1, 2, 3...
        asset.annotations.forEach((ann, idx) => {
          ann.pin_number = idx + 1;
        });
        this.persist();
        return true;
      }
    }
    return false;
  }

  public releaseEscrowAndApprove(
    projectId: string,
    data: { signature: string; notes?: string }
  ): { project: Project; transaction: EscrowTransaction } | undefined {
    const proj = this.getProjectById(projectId);
    if (!proj) return undefined;

    const txHash = generateTxHash();
    const releaseTx: EscrowTransaction = {
      id: `tx_${Date.now()}`,
      project_id: projectId,
      amount: proj.escrow_amount,
      currency: 'NGN',
      status: 'released',
      tx_hash: txHash,
      signature: data.signature,
      client_name: proj.client_name,
      notes: data.notes || `Formal approval signed by ${data.signature}. Escrow ₦${proj.escrow_amount.toLocaleString()} released.`,
      timestamp: new Date().toISOString(),
    };

    proj.escrow_status = 'released';
    proj.approval_stage = 'approved';
    proj.escrow_transactions.push(releaseTx);
    this.persist();

    return { project: proj, transaction: releaseTx };
  }

  public fundEscrow(projectId: string, amount?: number, txHash?: string): Project | null {
    const project = this.getProjectById(projectId);
    if (!project) return null;
    project.escrow_status = 'funded';
    if (amount) project.escrow_amount = amount;
    project.escrow_tx_hash = txHash || generateTxHash();
    this.persist();
    return project;
  }

  public disputeEscrow(projectId: string, _reason?: string): Project | null {
    const project = this.getProjectById(projectId);
    if (!project) return null;
    project.escrow_status = 'disputed';
    project.approval_stage = 'changes_requested';
    this.persist();
    return project;
  }

  public getAllEscrows() {
    return this.projects.map((p) => ({
      project_id: p.id,
      project_title: p.title,
      client_name: p.client_name,
      client_company: p.client_company,
      amount: p.escrow_amount,
      status: p.escrow_status,
      tx_hash: p.escrow_tx_hash,
      approval_stage: p.approval_stage,
      transactions: p.escrow_transactions,
      updated_at: p.updated_at,
    }));
  }

  public getState(): { projects: Project[]; users: User[] } {
    return { projects: this.projects, users: this.users };
  }

  public restore(data: { projects: Project[]; users: User[] }) {
    if (data.projects && Array.isArray(data.projects)) this.projects = data.projects;
    if (data.users && Array.isArray(data.users)) this.users = data.users;
    this.persist();
  }
}

export const db = new Database();
