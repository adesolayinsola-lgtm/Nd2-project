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

// Helper to generate universally renderable SVG data URIs
const createSvgDataUri = (svgMarkup: string): string => {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup.trim())}`;
};

// Authentic, high-fidelity Lumina Dynamics Vector Brand Spec v1 (Original, lawsuit-free creative)
const rawSvgLuminaLogoV1 = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 750" width="1100" height="750">
  <defs>
    <filter id="cardShadow" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="12" stdDeviation="24" flood-color="#000000" flood-opacity="0.06" />
    </filter>
    <linearGradient id="luminaGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stopColor="#4f46e5" />
      <stop offset="50%" stopColor="#06b6d4" />
      <stop offset="100%" stopColor="#10b981" />
    </linearGradient>
    <linearGradient id="luminaGrad2" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stopColor="#f97316" />
      <stop offset="100%" stopColor="#ec4899" />
    </linearGradient>
  </defs>

  <!-- Clean Canvas Background -->
  <rect width="1100" height="750" fill="#ffffff" />
  
  <!-- Subtle Canvas Frame Box -->
  <rect x="50" y="50" width="1000" height="650" rx="16" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5" filter="url(#cardShadow)" />
  
  <!-- Top Frame Spec Header -->
  <text x="80" y="90" fill="#64748b" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="12" font-weight="600" letter-spacing="2">LUMINA DYNAMICS &#8226; MASTER BRAND SPECIFICATION &#8226; v1.0</text>
  <line x1="80" y1="110" x2="1020" y2="110" stroke="#f1f5f9" stroke-width="1.5" />

  <!-- Center Stage: Geometric Emblem & Wordmark -->
  <g transform="translate(320, 210)">
    <!-- Isometric Prism Logo Mark -->
    <path d="M 60 20 L 140 20 L 180 80 L 100 80 Z" fill="url(#luminaGrad1)" />
    <path d="M 140 20 L 180 80 L 140 140 L 100 80 Z" fill="url(#luminaGrad2)" opacity="0.9" />
    <path d="M 60 20 L 100 80 L 60 140 L 20 80 Z" fill="#312e81" opacity="0.8" />
    <circle cx="100" cy="80" r="14" fill="#ffffff" />

    <!-- Typography Wordmark -->
    <text x="210" y="74" fill="#0f172a" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="44" font-weight="900" letter-spacing="4">LUMINA</text>
    <text x="214" y="106" fill="#f97316" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="14" font-weight="800" letter-spacing="8">DYNAMICS LAB</text>
  </g>

  <!-- Technical Construction Safe Zone Guides -->
  <rect x="240" y="180" width="620" height="220" fill="none" stroke="#38bdf8" stroke-width="1" stroke-dasharray="6,6" opacity="0.6" />
  <text x="250" y="170" fill="#38bdf8" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="11" font-weight="600">SAFE CLEARSPACE BOUNDING BOX &#8226; 4X MINIMUM PADDING</text>

  <!-- Color Palette Swatches -->
  <g transform="translate(180, 520)">
    <rect x="0" y="0" width="160" height="52" rx="8" fill="#f8fafc" stroke="#e2e8f0" />
    <circle cx="26" cy="26" r="14" fill="#4f46e5" />
    <text x="52" y="22" fill="#0f172a" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="12" font-weight="bold">Indigo Prime</text>
    <text x="52" y="38" fill="#64748b" font-family="monospace" font-size="10">#4F46E5</text>

    <rect x="180" y="0" width="160" height="52" rx="8" fill="#f8fafc" stroke="#e2e8f0" />
    <circle cx="206" cy="26" r="14" fill="#F97316" />
    <text x="232" y="22" fill="#0f172a" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="12" font-weight="bold">Solar Flame</text>
    <text x="232" y="38" fill="#64748b" font-family="monospace" font-size="10">#F97316</text>

    <rect x="360" y="0" width="160" height="52" rx="8" fill="#f8fafc" stroke="#e2e8f0" />
    <circle cx="386" cy="26" r="14" fill="#06B6D4" />
    <text x="412" y="22" fill="#0f172a" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="12" font-weight="bold">Cyan Glow</text>
    <text x="412" y="38" fill="#64748b" font-family="monospace" font-size="10">#06B6D4</text>

    <rect x="540" y="0" width="160" height="52" rx="8" fill="#f8fafc" stroke="#e2e8f0" />
    <circle cx="566" cy="26" r="14" fill="#10B981" />
    <text x="592" y="22" fill="#0f172a" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="12" font-weight="bold">Emerald Core</text>
    <text x="592" y="38" fill="#64748b" font-family="monospace" font-size="10">#10B981</text>
  </g>
</svg>
`;

// Revised Lumina Vector Spec v2 (Calibrated kerning and safe margins)
const rawSvgLuminaLogoV2 = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 750" width="1100" height="750">
  <defs>
    <filter id="cardShadow2" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="12" stdDeviation="24" flood-color="#000000" flood-opacity="0.06" />
    </filter>
    <linearGradient id="luminaGrad1B" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stopColor="#4f46e5" />
      <stop offset="50%" stopColor="#06b6d4" />
      <stop offset="100%" stopColor="#10b981" />
    </linearGradient>
    <linearGradient id="luminaGrad2B" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stopColor="#f97316" />
      <stop offset="100%" stopColor="#ec4899" />
    </linearGradient>
  </defs>

  <rect width="1100" height="750" fill="#ffffff" />
  <rect x="50" y="50" width="1000" height="650" rx="16" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5" filter="url(#cardShadow2)" />
  
  <text x="80" y="90" fill="#10b981" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="12" font-weight="bold" letter-spacing="2">&#8226; LUMINA DYNAMICS &#8226; REVISED v2.0 (CALIBRATED CLEARSPACE &amp; KERNING)</text>
  <line x1="80" y1="110" x2="1020" y2="110" stroke="#f1f5f9" stroke-width="1.5" />

  <g transform="translate(310, 210)">
    <path d="M 60 20 L 140 20 L 180 80 L 100 80 Z" fill="url(#luminaGrad1B)" />
    <path d="M 140 20 L 180 80 L 140 140 L 100 80 Z" fill="url(#luminaGrad2B)" opacity="0.9" />
    <path d="M 60 20 L 100 80 L 60 140 L 20 80 Z" fill="#312e81" opacity="0.8" />
    <circle cx="100" cy="80" r="14" fill="#ffffff" />

    <text x="215" y="74" fill="#0f172a" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="44" font-weight="900" letter-spacing="5">LUMINA</text>
    <text x="219" y="106" fill="#f97316" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="14" font-weight="800" letter-spacing="9">DYNAMICS LAB</text>
  </g>

  <!-- Approved spec tag -->
  <g transform="translate(180, 520)">
    <rect x="0" y="0" width="700" height="52" rx="8" fill="#f0fdf4" stroke="#bbf7d0" />
    <circle cx="26" cy="26" r="10" fill="#10b981" />
    <text x="48" y="24" fill="#065f46" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="12" font-weight="bold">Clearspace Optical Grid Approved</text>
    <text x="48" y="40" fill="#047857" font-size="11">Exact SVG vectors &#8226; Digital &amp; Print Master &#8226; Display P3 Calibration</text>
  </g>
</svg>
`;

const svgLuminaLogoV1 = createSvgDataUri(rawSvgLuminaLogoV1);
const svgLuminaLogoV2 = createSvgDataUri(rawSvgLuminaLogoV2);

// Only ONE clean example project as specified by the user
export const INITIAL_DATA: { users: User[]; projects: Project[] } = {
  users: [
    {
      id: 'usr_designer_1',
      name: 'Otuyelu Adeyiyinsola',
      email: 'adesola@canvrlab.com',
      role: 'designer',
      company: 'CanvrLab Creative Studio',
      avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
    },
    {
      id: 'usr_client_1',
      name: 'Marcus Sterling',
      email: 'marcus@sterlingmedia.ng',
      role: 'client',
      company: 'Sterling Media & Partners',
      avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80',
    },
    {
      id: 'usr_adesola_1',
      name: 'Adesola Yinsola',
      email: 'adesolayinsola@gmail.com',
      role: 'designer',
      company: 'CanvrLab Creative Studio',
      avatar_url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80',
      auth_provider: 'email',
    },
  ],
  projects: [
    {
      id: 'proj_lumina_identity',
      designer_id: 'usr_designer_1',
      title: 'Lumina Dynamics - Visual Identity & Master Vector System',
      category: 'Brand Identity',
      client_name: 'Marcus Sterling',
      client_email: 'marcus@sterlingmedia.ng',
      client_company: 'Sterling Media & Partners',
      approval_stage: 'awaiting_client_review', // In Review
      escrow_amount: 100000.0, // ₦100,000 Naira
      escrow_status: 'funded', // ₦100,000 in escrow
      guest_token: 'pm_sec_lumina88x',
      created_at: '2026-10-06T10:00:00Z',
      deadline: '2026-10-20T17:00:00Z',
      brief:
        'Optical kerning review and clearspace verification for official Lumina vector master mark.',
      escrow_transactions: [
        {
          id: 'tx_init_ng_1',
          project_id: 'proj_lumina_identity',
          amount: 100000.0,
          currency: 'NGN',
          status: 'funded',
          tx_hash: '0x8f2a11b901a883e49e210b429d5118742ca8190',
          client_name: 'Marcus Sterling',
          notes: 'Milestone pre-funded into escrow: ₦100,000 (One Hundred Thousand Naira).',
          timestamp: '2026-10-06T10:15:00Z',
        },
      ],
      assets: [
        {
          id: 'asset_lumina_v1',
          project_id: 'proj_lumina_identity',
          file_name: 'Lumina_Brand_Master_v1.0.svg',
          media_type: 'vector',
          preview_url: svgLuminaLogoV1,
          master_vault_key: 'vault://masters/lumina_master_brand_asset_300dpi.svg',
          version_number: 1.0,
          version_label: 'v1.0',
          is_active: false,
          uploaded_at: '2026-10-06T10:30:00Z',
          changelog: 'Initial optical vector layout with safe bounding clearspace.',
          metadata: {
            dimensions: { width: 1100, height: 750 },
            color_profile: 'Display P3 / sRGB',
            format: 'SVG / Vector',
            file_size_bytes: 524288,
            file_size_formatted: '512 KB',
            orientation: 'landscape',
            dpi: 300,
            tags: ['Lumina', 'Brand Identity', 'Vector', 'Display P3'],
          },
          annotations: [
            {
              id: 'ann_lumina_1',
              asset_id: 'asset_lumina_v1',
              pin_number: 1,
              markup_type: 'box',
              coord_x: 63.0,
              coord_y: 35.0,
              box_width: 14.0,
              box_height: 24.0,
              category: 'layout',
              priority: 'urgent',
              resolution_status: 'resolved',
              is_resolved: true,
              created_by: 'Marcus Sterling',
              created_at: '2026-10-06T11:00:00Z',
              resolved_by: 'Otuyelu Adeyiyinsola',
              resolved_at: '2026-10-06T11:45:00Z',
              comments: [
                {
                  id: 'comm_l1',
                  annotation_id: 'ann_lumina_1',
                  author_name: 'Marcus Sterling',
                  is_client: true,
                  message: 'Adjust letterspacing on "DYNAMICS LAB" by +4px for optical balance on mobile.',
                  created_at: '2026-10-06T11:00:00Z',
                },
                {
                  id: 'comm_l2',
                  annotation_id: 'ann_lumina_1',
                  author_name: 'Lead Designer',
                  is_client: false,
                  message: 'Done! Calibrated kerning in Version 2.0 with +4px breathing room.',
                  created_at: '2026-10-06T11:45:00Z',
                },
              ],
            },
          ],
        },
        {
          id: 'asset_lumina_v2',
          project_id: 'proj_lumina_identity',
          file_name: 'Lumina_Brand_Master_Revision_v2.0.svg',
          media_type: 'vector',
          preview_url: svgLuminaLogoV2,
          master_vault_key: 'vault://masters/lumina_master_brand_asset_v2_press_master.svg',
          version_number: 2.0,
          version_label: 'v2.0',
          is_active: true,
          uploaded_at: '2026-10-06T12:00:00Z',
          changelog: 'Calibrated optical kerning and updated color profile guidelines.',
          metadata: {
            dimensions: { width: 1100, height: 750 },
            color_profile: 'Display P3',
            format: 'SVG / Vector',
            file_size_bytes: 532480,
            file_size_formatted: '520 KB',
            orientation: 'landscape',
            dpi: 300,
            tags: ['Lumina', 'Kerning', 'Revised', 'v2.0'],
          },
          annotations: [
            {
              id: 'ann_lumina_2',
              asset_id: 'asset_lumina_v2',
              pin_number: 1,
              markup_type: 'pin',
              coord_x: 23.5,
              coord_y: 38.0,
              category: 'visual',
              priority: 'medium',
              resolution_status: 'in_progress',
              is_resolved: false,
              created_by: 'Marcus Sterling',
              created_at: '2026-10-06T12:15:00Z',
              comments: [
                {
                  id: 'comm_g_v2_1',
                  annotation_id: 'ann_g_2',
                  author_name: 'Tunde Balogun',
                  is_client: true,
                  message: 'The blue "G" geometry looks super clean! Ready for final sign-off and ₦100,000 disbursement.',
                  created_at: '2026-10-06T12:15:00Z',
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};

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
