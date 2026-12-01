# CanvrLab ⚡ Digital Asset Management & Client Proofing Studio

> **Crafted & Engineered with Precision in Lagos, NG**  
> **Lead Architect:** Otuyelu Adeyiyinsola Israel (Sholar) — [@sholar](https://github.com/sholar)  
> **License:** Apache-2.0

---

## 🌟 Overview

**CanvrLab** is an enterprise-grade digital asset management (DAM) and real-time visual client proofing suite tailored for creative studios, designers, and commercial clients. It replaces endless revision emails and chaotic chat threads with pixel-accurate coordinate pushpin feedback, side-by-side / split-curtain version comparison, cryptographic HMAC asset protection, and milestone escrow security.

### Key Capabilities
- **Coordinate Pushpins & Annotations**: Drop precise visual pins across media deliverables with threaded comments and status triage (`Open`, `In Progress`, `Resolved`).
- **Split-Screen & Curtain Version Compare**: Compare asset revisions with real-time sliders and opacity blending.
- **Cross-Device Persistent Authentication**: Seamless session tokens stored in secure cookies and local cache; supports instant email login with automatic account provisioning as well as Supabase Authentication.
- **Milestone Escrow & Audit Logs**: Cryptographically verified milestone releases with audit trail tracking.
- **Mobile Adaptive Interface**: Dynamic device screen detection ensuring popups, floating canvases, and drawer navigation scale seamlessly across mobile phones, tablets, and desktop displays.

---

## 🏗️ Architecture & Tech Stack

| Layer | Technology |
|---|---|
| **Frontend Framework** | React 19 (SPA) + TypeScript |
| **Bundler & Build Tool** | Vite 8 + ESBuild |
| **Styling & UI** | Tailwind CSS v4 + Lucide Icons |
| **Backend & Serverless** | Node.js Express + Vercel Serverless Function (`/api`) |
| **Database & Auth** | Supabase Auth & Cloud Database + SQLite/Postgres SQL Service |
| **Security & HMAC** | Cryptographic SHA-256 tokens, secure cookies, and rate limiting |

---

## 🚀 Getting Started Locally

### 1. Prerequisites
- Node.js `20.x` or higher
- npm or pnpm or bun

### 2. Clone and Install
```bash
git clone https://github.com/your-username/canvrlab.git
cd canvrlab
npm install
```

### 3. Configure Environment Variables
Copy the template configuration:
```bash
cp .env.example .env
```
Fill in your configuration variables in `.env`:
```env
PORT=3000
NODE_ENV=development
APP_URL="http://localhost:3000"

# Optional: Supabase credentials (a fallback local database runs automatically if not supplied)
SUPABASE_URL="https://your-project-id.supabase.co"
SUPABASE_PUBLISHABLE_KEY="your-supabase-anon-key"
SUPABASE_SECRET_KEY="your-supabase-service-role-key"
```

### 4. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## ☁️ Deploying to Vercel

This repository is pre-configured for 1-click deployment on [Vercel](https://vercel.com):

1. **Push to GitHub**:
   ```bash
   git init
   git add .
   git commit -m "feat: initial production-ready release of CanvrLab by Sholar"
   git remote add origin https://github.com/your-username/canvrlab.git
   git push -u origin main
   ```

2. **Import into Vercel**:
   - Go to [vercel.com/new](https://vercel.com/new).
   - Select your GitHub repository.
   - Framework Preset: **Vite** (detected automatically).
   - Root Directory: `./` (leave default).
   - Build Command: `npm run build` or `vite build`.
   - Output Directory: `dist`.

3. **Set Environment Variables on Vercel**:
   Add the following in your Vercel Project Settings > **Environment Variables**:
   - `NODE_ENV`: `production`
   - `SUPABASE_URL`: (Your Supabase project URL)
   - `SUPABASE_PUBLISHABLE_KEY`: (Your Supabase publishable key)
   - `SUPABASE_SECRET_KEY`: (Your Supabase service role key)
   - `GEMINI_API_KEY`: (Optional, for AI assistance)

4. **Deploy**:
   - Click **Deploy**. Vercel will build the frontend assets into `dist/` and route all `/api/*` endpoints to the serverless function defined in `/api/index.ts`.

---

## 📦 Project Directory Tree

```
canvrlab/
├── .env.example              # Environment variables template
├── .gitignore                # Production ignore rules (Vercel, node_modules, logs)
├── README.md                 # Project documentation and deployment guide
├── vercel.json               # Vercel serverless routing & build configuration
├── package.json              # Project dependencies, build scripts & author info
├── tsconfig.json             # TypeScript compiler settings
├── vite.config.ts            # Vite bundler plugins and server proxy
├── index.html                # Main entry HTML with typography and SEO meta
├── server.ts                 # Full-stack Express server and API routing logic
├── api/
│   └── index.ts              # Vercel serverless function entrypoint
├── src/
│   ├── main.tsx              # React 19 bootstrap entrypoint
│   ├── App.tsx               # Primary application state, views & adaptive toasts
│   ├── index.css             # Tailwind v4 theme directives & global styles
│   ├── api/
│   │   └── client.ts         # Type-safe client HTTP SDK with auth headers
│   ├── components/           # Reusable UI components
│   │   ├── Header.tsx        # Top navigation with role badge & notifications
│   │   ├── Footer.tsx        # Footnotes, copyright with high-contrast CanvrLab badge
│   │   ├── ProofingCanvas.tsx# Interactive asset zoom, pan & coordinate pushpin placement
│   │   ├── AuthenticPushPin.tsx # Pushpin rendering with status pulses
│   │   ├── ProfileSettingsModal.tsx # User profile, credentials & Supabase management
│   │   ├── MilestoneEscrowBar.tsx   # Milestone fee breakdown & release controls
│   │   └── ...
│   ├── hooks/
│   │   └── useDeviceScreen.ts# Real-time device size & mobile detection hook
│   ├── lib/
│   │   └── supabase.ts       # Supabase client singleton & health status checks
│   ├── server/               # Core backend services & data models
│   │   ├── sqlService.ts     # SQL repository for projects, pins & audit logs
│   │   ├── banks.ts          # Nigerian financial institutions & account validator
│   │   └── watermark.ts      # Visual copyright overlay generator
│   └── utils/
│       ├── cookie.ts         # Secure cross-device session cookie manager
│       └── realtime.ts       # Live WebSocket broadcaster & event bus
```

---

## 👨‍💻 Author & Engineering Marks

- **Author**: Otuyelu Adeyiyinsola Israel (Sholar)
- **Handle**: [@sholar](https://github.com/sholar)
- **Location**: Lagos, Nigeria 🇳🇬
- **Specialization**: Full-Stack Architecture, Real-Time Collaboration, UI/UX Engineering
