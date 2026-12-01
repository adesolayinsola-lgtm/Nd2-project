import { ProofProject, UserProfile } from '../types/proofing';

export const DEFAULT_USERS: { freelancer: UserProfile; client: UserProfile } = {
  freelancer: {
    id: 'user_freelancer_1',
    name: 'Elena Vance',
    role: 'freelancer',
    email: 'elena@vancestudio.design',
    company: 'Vance Design Studio',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
  },
  client: {
    id: 'user_client_1',
    name: 'Marcus Sterling',
    role: 'client',
    email: 'm.sterling@lumina.io',
    company: 'Lumina Technologies & Brands',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80',
  },
};

// High quality SVG designs encoded as Data URLs so they work 100% offline and never fail to load
const svgPackagingV1 = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 850" width="1200" height="850">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#141923" />
      <stop offset="50%" stop-color="#1a2230" />
      <stop offset="100%" stop-color="#0e131b" />
    </linearGradient>
    <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#f6d365" />
      <stop offset="100%" stop-color="#fda085" />
    </linearGradient>
    <linearGradient id="bottleGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#2a3242" />
      <stop offset="50%" stop-color="#414e66" />
      <stop offset="100%" stop-color="#1c2430" />
    </linearGradient>
  </defs>
  
  <rect width="1200" height="850" fill="url(#bgGrad)" />
  <circle cx="950" cy="200" r="300" fill="#2d3748" opacity="0.15" />
  <circle cx="200" cy="700" r="250" fill="#2d3748" opacity="0.1" />

  <!-- Studio Grid lines -->
  <line x1="80" y1="80" x2="1120" y2="80" stroke="#334155" stroke-dasharray="4,4" opacity="0.4" />
  <line x1="80" y1="770" x2="1120" y2="770" stroke="#334155" stroke-dasharray="4,4" opacity="0.4" />
  <line x1="80" y1="80" x2="80" y2="770" stroke="#334155" stroke-dasharray="4,4" opacity="0.4" />
  <line x1="1120" y1="80" x2="1120" y2="770" stroke="#334155" stroke-dasharray="4,4" opacity="0.4" />

  <!-- Header Info -->
  <text x="120" y="130" fill="#94a3b8" font-family="'Plus Jakarta Sans', sans-serif" font-size="14" letter-spacing="3" text-transform="uppercase">AETHERIA BOTANICALS &middot; LUXURY SKINCARE LINE</text>
  <text x="120" y="170" fill="#f8fafc" font-family="'Plus Jakarta Sans', sans-serif" font-size="34" font-weight="700">Night Repair Serum &middot; 50ml / 1.7 fl.oz</text>
  <text x="120" y="200" fill="#64748b" font-family="'Plus Jakarta Sans', sans-serif" font-size="16">Primary Retail Box &amp; Amber Glass Dropper Dieline Spec (v1.0 Initial Draft)</text>

  <!-- Left: Retail Box Front Dieline -->
  <g transform="translate(130, 240)">
    <rect width="320" height="490" rx="12" fill="#0f172a" stroke="#334155" stroke-width="2" />
    <rect x="20" y="20" width="280" height="450" rx="8" fill="#182234" stroke="url(#goldGrad)" stroke-width="1.5" stroke-dasharray="6,4" />
    
    <!-- Box Logo -->
    <circle cx="160" cy="110" r="32" fill="none" stroke="url(#goldGrad)" stroke-width="2" />
    <text x="160" y="117" text-anchor="middle" fill="#fcd34d" font-family="serif" font-size="24" font-weight="bold">Æ</text>
    
    <text x="160" y="180" text-anchor="middle" fill="#f8fafc" font-family="'Plus Jakarta Sans', sans-serif" font-size="20" font-weight="600" letter-spacing="4">A E T H E R I A</text>
    <text x="160" y="205" text-anchor="middle" fill="#94a3b8" font-family="'Plus Jakarta Sans', sans-serif" font-size="11" letter-spacing="2">CELLULAR RENEWAL COMPLEX</text>
    
    <!-- Details -->
    <line x1="80" y1="240" x2="240" y2="240" stroke="#334155" />
    <text x="160" y="280" text-anchor="middle" fill="#cbd5e1" font-family="'Plus Jakarta Sans', sans-serif" font-size="13">Bakuchiol &amp; Niacinamide 5%</text>
    <text x="160" y="305" text-anchor="middle" fill="#cbd5e1" font-family="'Plus Jakarta Sans', sans-serif" font-size="13">Hyaluronic Triple Acid Matrix</text>
    <text x="160" y="340" text-anchor="middle" fill="#e2e8f0" font-family="'Plus Jakarta Sans', sans-serif" font-size="12" font-style="italic">"Nightly restoration for luminous dermal barrier"</text>

    <!-- Bottom volume -->
    <rect x="50" y="400" width="220" height="34" rx="6" fill="#0b1120" stroke="#1e293b" />
    <text x="160" y="422" text-anchor="middle" fill="#f6d365" font-family="'Plus Jakarta Sans', sans-serif" font-size="12" font-weight="600">50 ML &bull; 1.69 FL. OZ. e</text>
  </g>

  <!-- Center Right: Glass Dropper Bottle Render -->
  <g transform="translate(520, 240)">
    <rect width="550" height="490" rx="12" fill="#0f172a" stroke="#334155" stroke-width="2" />
    
    <!-- Dropper top cap -->
    <rect x="245" y="40" width="60" height="50" rx="8" fill="#e2e8f0" stroke="#94a3b8" />
    <rect x="235" y="90" width="80" height="24" rx="4" fill="url(#goldGrad)" />
    
    <!-- Bottle glass body -->
    <path d="M 220 150 C 220 125, 235 114, 275 114 C 315 114, 330 125, 330 150 L 345 370 C 345 410, 320 430, 275 430 C 230 430, 205 410, 205 370 Z" fill="url(#bottleGrad)" stroke="#64748b" stroke-width="2" />
    
    <!-- Label on bottle -->
    <rect x="215" y="190" width="120" height="170" rx="4" fill="#0b0f19" stroke="url(#goldGrad)" stroke-width="1.5" />
    <circle cx="275" cy="225" r="14" fill="none" stroke="url(#goldGrad)" stroke-width="1.5" />
    <text x="275" y="230" text-anchor="middle" fill="#fcd34d" font-family="serif" font-size="12" font-weight="bold">Æ</text>
    <text x="275" y="260" text-anchor="middle" fill="#f8fafc" font-family="'Plus Jakarta Sans', sans-serif" font-size="11" font-weight="700" letter-spacing="2">AETHERIA</text>
    <text x="275" y="280" text-anchor="middle" fill="#94a3b8" font-family="'Plus Jakarta Sans', sans-serif" font-size="8" letter-spacing="1">OVERNIGHT SERUM</text>
    <text x="275" y="325" text-anchor="middle" fill="#fcd34d" font-family="'Plus Jakarta Sans', sans-serif" font-size="9">50 ML / 1.7 OZ</text>

    <!-- Side specifications -->
    <g transform="translate(380, 80)">
      <text x="0" y="20" fill="#f8fafc" font-family="'Plus Jakarta Sans', sans-serif" font-size="16" font-weight="600">Material &amp; Finish Specs</text>
      <text x="0" y="50" fill="#94a3b8" font-family="'Plus Jakarta Sans', sans-serif" font-size="12">&bull; Amber UV-blocking borosilicate glass</text>
      <text x="0" y="75" fill="#94a3b8" font-family="'Plus Jakarta Sans', sans-serif" font-size="12">&bull; Frosted soft-touch metallic pipette</text>
      <text x="0" y="100" fill="#94a3b8" font-family="'Plus Jakarta Sans', sans-serif" font-size="12">&bull; Hot foil stamped 24k gold logo accent</text>
      <text x="0" y="125" fill="#94a3b8" font-family="'Plus Jakarta Sans', sans-serif" font-size="12">&bull; FSC-certified recycled unbleached core</text>
      
      <!-- Palette Swatches -->
      <text x="0" y="175" fill="#f8fafc" font-family="'Plus Jakarta Sans', sans-serif" font-size="13" font-weight="600">Approved Swatches</text>
      <rect x="0" y="195" width="28" height="28" rx="4" fill="#0f172a" stroke="#475569" />
      <rect x="36" y="195" width="28" height="28" rx="4" fill="#f6d365" stroke="#475569" />
      <rect x="72" y="195" width="28" height="28" rx="4" fill="#475569" stroke="#475569" />
      <rect x="108" y="195" width="28" height="28" rx="4" fill="#e2e8f0" stroke="#475569" />
      
      <text x="0" y="245" fill="#64748b" font-family="'Plus Jakarta Sans', sans-serif" font-size="11">Pantone 871 C &bull; Rich Midnight &bull; Titanium</text>
    </g>
  </g>
</svg>
`)}`;

const svgPackagingV2 = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 850" width="1200" height="850">
  <defs>
    <linearGradient id="bgGrad2" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0f172a" />
      <stop offset="50%" stop-color="#1e293b" />
      <stop offset="100%" stop-color="#090d16" />
    </linearGradient>
    <linearGradient id="goldGrad2" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#f59e0b" />
      <stop offset="100%" stop-color="#fbbf24" />
    </linearGradient>
    <linearGradient id="bottleGrad2" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#1e2533" />
      <stop offset="50%" stop-color="#3b4861" />
      <stop offset="100%" stop-color="#161c28" />
    </linearGradient>
  </defs>
  
  <rect width="1200" height="850" fill="url(#bgGrad2)" />
  <circle cx="950" cy="200" r="300" fill="#3b82f6" opacity="0.08" />

  <!-- Studio Grid lines -->
  <line x1="80" y1="80" x2="1120" y2="80" stroke="#475569" stroke-dasharray="4,4" opacity="0.4" />
  <line x1="80" y1="770" x2="1120" y2="770" stroke="#475569" stroke-dasharray="4,4" opacity="0.4" />
  <line x1="80" y1="80" x2="80" y2="770" stroke="#475569" stroke-dasharray="4,4" opacity="0.4" />
  <line x1="1120" y1="80" x2="1120" y2="770" stroke="#475569" stroke-dasharray="4,4" opacity="0.4" />

  <!-- Header Info -->
  <text x="120" y="130" fill="#38bdf8" font-family="'Plus Jakarta Sans', sans-serif" font-size="14" letter-spacing="3" text-transform="uppercase">AETHERIA BOTANICALS &middot; LUXURY SKINCARE LINE &middot; REVISION 2</text>
  <text x="120" y="170" fill="#f8fafc" font-family="'Plus Jakarta Sans', sans-serif" font-size="34" font-weight="700">Night Repair Serum &middot; 50ml / 1.7 fl.oz (Updated Gold Foil &amp; Typography)</text>
  <text x="120" y="200" fill="#94a3b8" font-family="'Plus Jakarta Sans', sans-serif" font-size="16">Updated with client pin feedback: Enlarged emblem, corrected volume notation, refined ingredient hierarchy</text>

  <!-- Left: Retail Box Front Dieline -->
  <g transform="translate(130, 240)">
    <rect width="320" height="490" rx="12" fill="#090d16" stroke="#475569" stroke-width="2" />
    <rect x="20" y="20" width="280" height="450" rx="8" fill="#111827" stroke="url(#goldGrad2)" stroke-width="2" />
    
    <!-- Box Logo Enlarged and Refined -->
    <circle cx="160" cy="110" r="38" fill="#1e293b" stroke="url(#goldGrad2)" stroke-width="2.5" />
    <text x="160" y="119" text-anchor="middle" fill="#fbbf24" font-family="serif" font-size="28" font-weight="bold">Æ</text>
    
    <text x="160" y="184" text-anchor="middle" fill="#f8fafc" font-family="'Plus Jakarta Sans', sans-serif" font-size="22" font-weight="700" letter-spacing="5">A E T H E R I A</text>
    <text x="160" y="208" text-anchor="middle" fill="#cbd5e1" font-family="'Plus Jakarta Sans', sans-serif" font-size="11" letter-spacing="2.5">CELLULAR RENEWAL COMPLEX</text>
    
    <!-- Details -->
    <line x1="70" y1="240" x2="250" y2="240" stroke="#f59e0b" stroke-width="1.5" />
    <text x="160" y="278" text-anchor="middle" fill="#f1f5f9" font-family="'Plus Jakarta Sans', sans-serif" font-size="13" font-weight="500">Phyto-Bakuchiol 2.5% &amp; Niacinamide</text>
    <text x="160" y="302" text-anchor="middle" fill="#f1f5f9" font-family="'Plus Jakarta Sans', sans-serif" font-size="13" font-weight="500">Triple Hyaluronic Polymer Matrix</text>
    <text x="160" y="340" text-anchor="middle" fill="#cbd5e1" font-family="'Plus Jakarta Sans', sans-serif" font-size="12" font-style="italic">"Nightly restoration for luminous dermal barrier"</text>

    <!-- Bottom volume with ISO standard -->
    <rect x="50" y="395" width="220" height="38" rx="6" fill="#020617" stroke="#334155" />
    <text x="160" y="419" text-anchor="middle" fill="#fbbf24" font-family="'Plus Jakarta Sans', sans-serif" font-size="13" font-weight="600">50 mL &middot; 1.69 FL. OZ. &#x212e;</text>
  </g>

  <!-- Center Right: Glass Dropper Bottle Render -->
  <g transform="translate(520, 240)">
    <rect width="550" height="490" rx="12" fill="#090d16" stroke="#475569" stroke-width="2" />
    
    <!-- Dropper top cap -->
    <rect x="245" y="35" width="60" height="55" rx="8" fill="#f1f5f9" stroke="#cbd5e1" />
    <rect x="230" y="90" width="90" height="24" rx="4" fill="url(#goldGrad2)" />
    
    <!-- Bottle glass body -->
    <path d="M 215 150 C 215 125, 230 114, 275 114 C 320 114, 335 125, 335 150 L 350 370 C 350 410, 325 430, 275 430 C 225 430, 200 410, 200 370 Z" fill="url(#bottleGrad2)" stroke="#94a3b8" stroke-width="2" />
    
    <!-- Label on bottle -->
    <rect x="210" y="190" width="130" height="175" rx="4" fill="#020617" stroke="url(#goldGrad2)" stroke-width="2" />
    <circle cx="275" cy="225" r="16" fill="none" stroke="url(#goldGrad2)" stroke-width="2" />
    <text x="275" y="231" text-anchor="middle" fill="#fbbf24" font-family="serif" font-size="14" font-weight="bold">Æ</text>
    <text x="275" y="260" text-anchor="middle" fill="#f8fafc" font-family="'Plus Jakarta Sans', sans-serif" font-size="12" font-weight="700" letter-spacing="2.5">AETHERIA</text>
    <text x="275" y="280" text-anchor="middle" fill="#94a3b8" font-family="'Plus Jakarta Sans', sans-serif" font-size="8.5" letter-spacing="1">CELLULAR RENEWAL</text>
    <text x="275" y="325" text-anchor="middle" fill="#fbbf24" font-family="'Plus Jakarta Sans', sans-serif" font-size="10" font-weight="600">50 mL / 1.69 FL OZ</text>

    <!-- Side specifications -->
    <g transform="translate(370, 75)">
      <rect x="-10" y="0" width="175" height="28" rx="6" fill="#1e293b" />
      <text x="0" y="19" fill="#38bdf8" font-family="'Plus Jakarta Sans', sans-serif" font-size="12" font-weight="700">&bull; CLIENT REVISIONS APPLIED</text>

      <text x="0" y="55" fill="#f8fafc" font-family="'Plus Jakarta Sans', sans-serif" font-size="15" font-weight="600">Key Modifications</text>
      <text x="0" y="80" fill="#cbd5e1" font-family="'Plus Jakarta Sans', sans-serif" font-size="12">&bull; Gold foil emblem thickened to 2.5pt</text>
      <text x="0" y="105" fill="#cbd5e1" font-family="'Plus Jakarta Sans', sans-serif" font-size="12">&bull; Added estimated symbol &#x212e; for EU</text>
      <text x="0" y="130" fill="#cbd5e1" font-family="'Plus Jakarta Sans', sans-serif" font-size="12">&bull; Frosted collar finish calibrated</text>
      <text x="0" y="155" fill="#cbd5e1" font-family="'Plus Jakarta Sans', sans-serif" font-size="12">&bull; Cleaned contrast on subtitle font</text>
      
      <!-- Certification tags -->
      <g transform="translate(0, 195)">
        <rect x="0" y="0" width="70" height="24" rx="4" fill="#065f46" />
        <text x="35" y="16" text-anchor="middle" fill="#6ee7b7" font-family="'Plus Jakarta Sans', sans-serif" font-size="10" font-weight="700">FSC CERT</text>
        
        <rect x="76" y="0" width="70" height="24" rx="4" fill="#1e3a8a" />
        <text x="111" y="16" text-anchor="middle" fill="#93c5fd" font-family="'Plus Jakarta Sans', sans-serif" font-size="10" font-weight="700">RECYCLABLE</text>
      </g>
    </g>
  </g>
</svg>
`)}`;

const svgSaaSDashboard = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" width="1200" height="800">
  <defs>
    <linearGradient id="chartGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#6366f1" stop-opacity="0.4" />
      <stop offset="100%" stop-color="#6366f1" stop-opacity="0.0" />
    </linearGradient>
    <linearGradient id="metricCard" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1e293b" />
      <stop offset="100%" stop-color="#0f172a" />
    </linearGradient>
  </defs>

  <rect width="1200" height="800" fill="#0b0f19" />

  <!-- Top App Bar -->
  <rect x="0" y="0" width="1200" height="70" fill="#111827" stroke="#1f2937" stroke-width="1" />
  <circle cx="45" cy="35" r="14" fill="#4f46e5" />
  <text x="70" y="41" fill="#ffffff" font-family="'Plus Jakarta Sans', sans-serif" font-size="18" font-weight="700">PulseMetrics Cloud</text>
  <rect x="250" y="18" width="300" height="34" rx="8" fill="#1f2937" stroke="#374151" />
  <text x="270" y="40" fill="#9ca3af" font-family="'Plus Jakarta Sans', sans-serif" font-size="13">Search cohorts, metrics, API keys...</text>

  <!-- Left Sidebar -->
  <rect x="0" y="70" width="220" height="730" fill="#0f172a" stroke="#1e293b" stroke-width="1" />
  <g transform="translate(20, 100)">
    <rect x="0" y="0" width="180" height="38" rx="8" fill="#4f46e5" />
    <text x="16" y="24" fill="#ffffff" font-family="'Plus Jakarta Sans', sans-serif" font-size="13" font-weight="600">&bull; Executive Overview</text>
    
    <text x="16" y="65" fill="#94a3b8" font-family="'Plus Jakarta Sans', sans-serif" font-size="13">Revenue &amp; MRR</text>
    <text x="16" y="105" fill="#94a3b8" font-family="'Plus Jakarta Sans', sans-serif" font-size="13">Churn Prediction</text>
    <text x="16" y="145" fill="#94a3b8" font-family="'Plus Jakarta Sans', sans-serif" font-size="13">Retention Cohorts</text>
    <text x="16" y="185" fill="#94a3b8" font-family="'Plus Jakarta Sans', sans-serif" font-size="13">Customer LTV</text>
    <text x="16" y="225" fill="#94a3b8" font-family="'Plus Jakarta Sans', sans-serif" font-size="13">Webhooks &amp; API</text>
  </g>

  <!-- Main Canvas Content -->
  <g transform="translate(250, 100)">
    <text x="0" y="24" fill="#f8fafc" font-family="'Plus Jakarta Sans', sans-serif" font-size="24" font-weight="700">Quarterly Growth &amp; ARR Engine</text>
    <text x="0" y="48" fill="#64748b" font-family="'Plus Jakarta Sans', sans-serif" font-size="13">Real-time telemetry updated 4 mins ago &middot; Stripe &amp; Paddle synced</text>

    <!-- Top 3 Stat Cards -->
    <g transform="translate(0, 70)">
      <!-- Card 1 -->
      <rect x="0" y="0" width="280" height="120" rx="12" fill="url(#metricCard)" stroke="#334155" />
      <text x="24" y="36" fill="#94a3b8" font-family="'Plus Jakarta Sans', sans-serif" font-size="12" font-weight="600">MONTHLY RECURRING REVENUE</text>
      <text x="24" y="78" fill="#ffffff" font-family="'Plus Jakarta Sans', sans-serif" font-size="30" font-weight="700">$184,240</text>
      <text x="24" y="102" fill="#10b981" font-family="'Plus Jakarta Sans', sans-serif" font-size="12" font-weight="600">&uarr; +22.4% vs last quarter</text>

      <!-- Card 2 -->
      <rect x="310" y="0" width="280" height="120" rx="12" fill="url(#metricCard)" stroke="#334155" />
      <text x="334" y="36" fill="#94a3b8" font-family="'Plus Jakarta Sans', sans-serif" font-size="12" font-weight="600">NET EXPANSION RATE</text>
      <text x="334" y="78" fill="#ffffff" font-family="'Plus Jakarta Sans', sans-serif" font-size="30" font-weight="700">128.5%</text>
      <text x="334" y="102" fill="#10b981" font-family="'Plus Jakarta Sans', sans-serif" font-size="12" font-weight="600">&uarr; Top quartile SaaS tier</text>

      <!-- Card 3 -->
      <rect x="620" y="0" width="280" height="120" rx="12" fill="url(#metricCard)" stroke="#334155" />
      <text x="644" y="36" fill="#94a3b8" font-family="'Plus Jakarta Sans', sans-serif" font-size="12" font-weight="600">LOGO CHURN RATE</text>
      <text x="644" y="78" fill="#ffffff" font-family="'Plus Jakarta Sans', sans-serif" font-size="30" font-weight="700">0.82%</text>
      <text x="644" y="102" fill="#6366f1" font-family="'Plus Jakarta Sans', sans-serif" font-size="12" font-weight="600">&darr; -0.3% improvement</text>
    </g>

    <!-- Main Chart Area -->
    <g transform="translate(0, 220)">
      <rect x="0" y="0" width="900" height="420" rx="12" fill="url(#metricCard)" stroke="#334155" />
      <text x="28" y="42" fill="#f8fafc" font-family="'Plus Jakarta Sans', sans-serif" font-size="16" font-weight="600">ARR Trajectory &amp; Cohort Breakdown</text>
      <text x="28" y="64" fill="#64748b" font-family="'Plus Jakarta Sans', sans-serif" font-size="12">Interactive multi-currency modeling</text>

      <!-- Grid lines -->
      <line x1="60" y1="120" x2="840" y2="120" stroke="#1e293b" />
      <line x1="60" y1="180" x2="840" y2="180" stroke="#1e293b" />
      <line x1="60" y1="240" x2="840" y2="240" stroke="#1e293b" />
      <line x1="60" y1="300" x2="840" y2="300" stroke="#1e293b" />
      <line x1="60" y1="360" x2="840" y2="360" stroke="#334155" />

      <!-- Y axis labels -->
      <text x="25" y="125" fill="#64748b" font-size="11">$250k</text>
      <text x="25" y="185" fill="#64748b" font-size="11">$200k</text>
      <text x="25" y="245" fill="#64748b" font-size="11">$150k</text>
      <text x="25" y="305" fill="#64748b" font-size="11">$100k</text>
      <text x="25" y="365" fill="#64748b" font-size="11">$50k</text>

      <!-- Path curve -->
      <path d="M 80 340 Q 200 310, 320 280 T 520 200 T 700 150 T 820 110" fill="none" stroke="#6366f1" stroke-width="4" />
      <path d="M 80 340 Q 200 310, 320 280 T 520 200 T 700 150 T 820 110 L 820 360 L 80 360 Z" fill="url(#chartGrad)" />

      <!-- Data dots -->
      <circle cx="320" cy="280" r="5" fill="#ffffff" stroke="#6366f1" stroke-width="3" />
      <circle cx="520" cy="200" r="5" fill="#ffffff" stroke="#6366f1" stroke-width="3" />
      <circle cx="700" cy="150" r="5" fill="#ffffff" stroke="#6366f1" stroke-width="3" />
      <circle cx="820" cy="110" r="6" fill="#10b981" stroke="#ffffff" stroke-width="3" />

      <!-- Target Marker Banner -->
      <rect x="740" y="60" width="120" height="32" rx="6" fill="#10b981" />
      <text x="800" y="81" text-anchor="middle" fill="#ffffff" font-family="'Plus Jakarta Sans', sans-serif" font-size="11" font-weight="700">ARR $2.4M Q4 HIT</text>
    </g>
  </g>
</svg>
`)}`;

export const INITIAL_PROJECTS: ProofProject[] = [
  {
    id: 'proj_aetheria_packaging',
    title: 'Aetheria Botanicals - Luxury Skincare Packaging & Bottle Spec',
    category: 'Packaging & Identity',
    clientName: 'Marcus Sterling',
    clientEmail: 'm.sterling@lumina.io',
    clientCompany: 'Lumina Technologies & Brands',
    freelancerName: 'Elena Vance',
    freelancerEmail: 'elena@vancestudio.design',
    createdAt: '2026-10-02T10:00:00Z',
    deadline: '2026-10-15T18:00:00Z',
    status: 'in_review',
    activeVersionIndex: 1, // viewing v2
    shareToken: 'proof-aeth-8921',
    reviewBrief:
      'Please inspect the front retail box dieline layout and amber dropper specifications. Pay particular attention to typography hierarchy, EU volume symbol requirements, and gold foil thickness.',
    teamMembers: [
      {
        id: 'tm_1',
        name: 'Elena Vance',
        email: 'elena@vancestudio.design',
        role: 'lead_designer',
        status: 'online',
        joinedAt: '2026-10-02T10:00:00Z',
        lastActiveAt: 'Active now',
      },
      {
        id: 'tm_2',
        name: 'Marcus Sterling',
        email: 'm.sterling@lumina.io',
        role: 'client',
        status: 'online',
        joinedAt: '2026-10-02T10:30:00Z',
        lastActiveAt: '2 mins ago',
      },
      {
        id: 'tm_3',
        name: 'Tobi Adeyemi',
        email: 'tobi@vancestudio.design',
        role: 'art_director',
        status: 'online',
        joinedAt: '2026-10-03T09:00:00Z',
        lastActiveAt: '5 mins ago',
      },
      {
        id: 'tm_4',
        name: 'Amara Okafor',
        email: 'amara@vancestudio.design',
        role: 'copywriter',
        status: 'offline',
        joinedAt: '2026-10-04T12:00:00Z',
        lastActiveAt: '1 hour ago',
      },
    ],
    activityLog: [
      {
        id: 'act_1',
        actor: 'Elena Vance',
        actorRole: 'freelancer',
        action: 'Uploaded Version 1 draft',
        timestamp: '2026-10-02T10:15:00Z',
      },
      {
        id: 'act_2',
        actor: 'Marcus Sterling',
        actorRole: 'client',
        action: 'Placed 3 red pins requesting foil enlargement and EU volume fix',
        timestamp: '2026-10-03T14:30:00Z',
      },
      {
        id: 'act_3',
        actor: 'Elena Vance',
        actorRole: 'freelancer',
        action: 'Uploaded Version 2 with updated dieline & foil weight',
        timestamp: '2026-10-05T09:20:00Z',
      },
    ],
    versions: [
      {
        id: 'ver_aeth_v1',
        versionNumber: 1,
        imageUrl: svgPackagingV1,
        fileName: 'Aetheria_NightSerum_Spec_v1.svg',
        fileSize: '4.2 MB',
        dimensions: { width: 1200, height: 850 },
        uploadedAt: '2026-10-02T10:15:00Z',
        uploadedBy: 'Elena Vance',
        changeLog: 'Initial high-fidelity artwork and dieline setup.',
        pins: [
          {
            id: 'pin_v1_1',
            pinNumber: 1,
            x: 23.5, // % across image width
            y: 38.5, // % down image height
            text: 'The gold foil emblem feels a bit thin. Can we increase the stroke weight to 2.5pt so it stamps cleanly on unbleached cardstock?',
            category: 'visual',
            priority: 'urgent',
            status: 'resolved',
            author: DEFAULT_USERS.client,
            createdAt: '2026-10-03T14:30:00Z',
            comments: [
              {
                id: 'c_1',
                author: DEFAULT_USERS.freelancer,
                text: 'Done! Upgraded the emblem diameter and increased hot stamp stroke to 2.5pt in v2.',
                createdAt: '2026-10-04T11:00:00Z',
              },
            ],
            resolvedBy: DEFAULT_USERS.freelancer,
            resolvedAt: '2026-10-05T09:00:00Z',
          },
          {
            id: 'pin_v1_2',
            pinNumber: 2,
            x: 23.5,
            y: 72.8,
            text: 'Need to include the estimated sign symbol (℮) next to 50 mL for EU export compliance regulations.',
            category: 'copy',
            priority: 'urgent',
            status: 'resolved',
            author: DEFAULT_USERS.client,
            createdAt: '2026-10-03T14:35:00Z',
            comments: [
              {
                id: 'c_2',
                author: DEFAULT_USERS.freelancer,
                text: 'Added official ISO estimated symbol ℮ right beside 50 mL in v2 revision.',
                createdAt: '2026-10-04T11:05:00Z',
              },
            ],
            resolvedBy: DEFAULT_USERS.freelancer,
            resolvedAt: '2026-10-05T09:00:00Z',
          },
        ],
      },
      {
        id: 'ver_aeth_v2',
        versionNumber: 2,
        imageUrl: svgPackagingV2,
        fileName: 'Aetheria_NightSerum_Spec_v2_Revision.svg',
        fileSize: '4.4 MB',
        dimensions: { width: 1200, height: 850 },
        uploadedAt: '2026-10-05T09:20:00Z',
        uploadedBy: 'Elena Vance',
        changeLog: 'Emblem stroke thickened, added estimated symbol (℮), improved contrast on ingredient matrix.',
        pins: [
          {
            id: 'pin_v2_1',
            pinNumber: 1,
            x: 67.5,
            y: 43.0,
            text: 'The glass bottle dropper collar: should we specify brushed matte gold or gloss gold to match the box?',
            category: 'visual',
            priority: 'medium',
            status: 'open',
            author: DEFAULT_USERS.client,
            createdAt: '2026-10-05T16:10:00Z',
            comments: [
              {
                id: 'c_v2_1',
                author: DEFAULT_USERS.freelancer,
                text: 'Brushed matte gold has better tactile grip when oily serums are dispensed. I recommend matte!',
                createdAt: '2026-10-05T16:40:00Z',
              },
            ],
          },
          {
            id: 'pin_v2_2',
            pinNumber: 2,
            x: 75.0,
            y: 84.5,
            text: 'Double check if the FSC Certification logo requires the specific registration license code underneath.',
            category: 'layout',
            priority: 'low',
            status: 'open',
            author: DEFAULT_USERS.client,
            createdAt: '2026-10-05T16:22:00Z',
            comments: [],
          },
        ],
      },
    ],
  },
  {
    id: 'proj_pulsemetrics_ui',
    title: 'PulseMetrics - SaaS Analytics Executive Dashboard UI',
    category: 'Product & UI Design',
    clientName: 'Sarah Lin',
    clientEmail: 'sarah.lin@pulsemetrics.io',
    clientCompany: 'PulseMetrics Systems',
    freelancerName: 'Elena Vance',
    freelancerEmail: 'elena@vancestudio.design',
    createdAt: '2026-10-04T08:00:00Z',
    deadline: '2026-10-18T17:00:00Z',
    status: 'in_review',
    activeVersionIndex: 0,
    shareToken: 'proof-pulse-4412',
    reviewBrief:
      'Executive dashboard layout review for high-ARR SaaS founders. Check telemetry contrast, card hierarchy, and chart baseline clarity.',
    teamMembers: [
      {
        id: 'tm_p1',
        name: 'Elena Vance',
        email: 'elena@vancestudio.design',
        role: 'lead_designer',
        status: 'online',
        joinedAt: '2026-10-04T08:00:00Z',
        lastActiveAt: 'Active now',
      },
      {
        id: 'tm_p2',
        name: 'Sarah Lin',
        email: 'sarah.lin@pulsemetrics.io',
        role: 'client',
        status: 'online',
        joinedAt: '2026-10-04T08:15:00Z',
        lastActiveAt: '3 mins ago',
      },
      {
        id: 'tm_p3',
        name: 'David Chen',
        email: 'david@pulsemetrics.io',
        role: 'collaborator',
        status: 'offline',
        joinedAt: '2026-10-04T09:00:00Z',
        lastActiveAt: '45 mins ago',
      },
    ],
    activityLog: [
      {
        id: 'act_p1',
        actor: 'Elena Vance',
        actorRole: 'freelancer',
        action: 'Uploaded initial concept draft v1',
        timestamp: '2026-10-04T08:30:00Z',
      },
    ],
    versions: [
      {
        id: 'ver_pulse_v1',
        versionNumber: 1,
        imageUrl: svgSaaSDashboard,
        fileName: 'PulseMetrics_ExecDashboard_v1.svg',
        fileSize: '3.1 MB',
        dimensions: { width: 1200, height: 800 },
        uploadedAt: '2026-10-04T08:30:00Z',
        uploadedBy: 'Elena Vance',
        changeLog: 'First draft of dark mode analytics dashboard.',
        pins: [
          {
            id: 'pin_pulse_1',
            pinNumber: 1,
            x: 71.5,
            y: 43.5,
            text: 'Can we add a quick toggle for MoM vs YoY comparisons directly inside this chart header?',
            category: 'layout',
            priority: 'medium',
            status: 'open',
            author: {
              id: 'user_client_sarah',
              name: 'Sarah Lin',
              role: 'client',
              email: 'sarah.lin@pulsemetrics.io',
              company: 'PulseMetrics Systems',
            },
            createdAt: '2026-10-04T12:00:00Z',
            comments: [],
          },
          {
            id: 'pin_pulse_2',
            pinNumber: 2,
            x: 35.0,
            y: 22.0,
            text: 'The metric card subtitle text is a little dark against the navy background in low ambient light. Slight bump in contrast needed.',
            category: 'visual',
            priority: 'low',
            status: 'open',
            author: {
              id: 'user_client_sarah',
              name: 'Sarah Lin',
              role: 'client',
              email: 'sarah.lin@pulsemetrics.io',
              company: 'PulseMetrics Systems',
            },
            createdAt: '2026-10-04T12:15:00Z',
            comments: [],
          },
        ],
      },
    ],
  },
];
