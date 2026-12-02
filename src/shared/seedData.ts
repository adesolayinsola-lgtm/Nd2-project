import { Project, User } from '../server/types';

// Helper to generate universally renderable SVG data URIs
export const createSvgDataUri = (svgMarkup: string): string => {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup.trim())}`;
};

// Authentic, high-fidelity Lumina Dynamics Vector Brand Spec v1 (Original, lawsuit-free creative)
export const rawSvgLuminaLogoV1 = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 750" width="1100" height="750">
  <defs>
    <filter id="cardShadow" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="12" stdDeviation="24" flood-color="#000000" flood-opacity="0.06" />
    </filter>
    <linearGradient id="luminaGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#4f46e5" />
      <stop offset="50%" stop-color="#06b6d4" />
      <stop offset="100%" stop-color="#10b981" />
    </linearGradient>
    <linearGradient id="luminaGrad2" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#f97316" />
      <stop offset="100%" stop-color="#ec4899" />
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
export const rawSvgLuminaLogoV2 = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 750" width="1100" height="750">
  <defs>
    <filter id="cardShadow2" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="12" stdDeviation="24" flood-color="#000000" flood-opacity="0.06" />
    </filter>
    <linearGradient id="luminaGrad1B" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#4f46e5" />
      <stop offset="50%" stop-color="#06b6d4" />
      <stop offset="100%" stop-color="#10b981" />
    </linearGradient>
    <linearGradient id="luminaGrad2B" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#f97316" />
      <stop offset="100%" stop-color="#ec4899" />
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

export const svgLuminaLogoV1 = createSvgDataUri(rawSvgLuminaLogoV1);
export const svgLuminaLogoV2 = createSvgDataUri(rawSvgLuminaLogoV2);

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
      name: 'Steven Okoro',
      email: 'steven@okoromedia.ng',
      role: 'client',
      company: 'Okoro Ventures & Media',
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
      client_name: 'Steven Okoro',
      client_email: 'steven@okoromedia.ng',
      client_company: 'Okoro Ventures & Media',
      approval_stage: 'awaiting_client_review',
      escrow_amount: 100000.0,
      escrow_status: 'funded',
      guest_token: 'pm_sec_lumina88x',
      created_at: '2026-10-06T10:00:00Z',
      deadline: '2026-10-20T17:00:00Z',
      brief:
        'Optical kerning review and clearspace verification for official Lumina vector master mark.',
      escrow_tx_hash: '0x8f2a11b901a883e49e210b429d5118742ca8190',
      escrow_transactions: [
        {
          id: 'tx_init_ng_1',
          project_id: 'proj_lumina_identity',
          amount: 100000.0,
          currency: 'NGN',
          status: 'funded',
          tx_hash: '0x8f2a11b901a883e49e210b429d5118742ca8190',
          client_name: 'Steven Okoro',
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
              created_by: 'Steven Okoro',
              created_at: '2026-10-06T11:00:00Z',
              resolved_by: 'Otuyelu Adeyiyinsola',
              resolved_at: '2026-10-06T11:45:00Z',
              comments: [
                {
                  id: 'comm_l1',
                  annotation_id: 'ann_lumina_1',
                  author_name: 'Steven Okoro',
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
              created_by: 'Steven Okoro',
              created_at: '2026-10-06T12:15:00Z',
              comments: [
                {
                  id: 'comm_g_v2_1',
                  annotation_id: 'ann_lumina_2',
                  author_name: 'Tunde Ednut',
                  is_client: true,
                  message: 'The isometric prism geometry looks super clean! Ready for final sign-off and ₦100,000 disbursement.',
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
