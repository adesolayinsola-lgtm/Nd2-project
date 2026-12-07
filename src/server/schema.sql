-- ==============================================================================
-- XIVRLAB ENTERPRISE RELATIONAL SQL SCHEMA
-- Target Engine: PostgreSQL 14+ / SQLite3 compatible DDL
-- ACID Compliant, Relational Foreign Keys, Cascading Deletions & Performance Indices
-- ==============================================================================

-- 1. USERS & IDENTITY
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT,
    role TEXT NOT NULL CHECK(role IN ('designer', 'client', 'admin')),
    company TEXT,
    avatar_url TEXT,
    bio TEXT,
    headline TEXT,
    portfolio_statement TEXT,
    portfolio_layout TEXT DEFAULT 'grid',
    portfolio_project_ids TEXT,
    auth_provider TEXT DEFAULT 'email',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    last_login_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- 2. AUTHENTICATED SESSIONS
CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token TEXT UNIQUE NOT NULL,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);

-- 3. PROJECTS (CLIENT DELIVERABLES & CONTRACT WORKSPACES)
CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    designer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Brand Identity',
    client_name TEXT NOT NULL,
    client_email TEXT NOT NULL,
    client_company TEXT,
    client_phone TEXT,
    client_whatsapp TEXT,
    approval_stage TEXT NOT NULL DEFAULT 'awaiting_client_review' 
        CHECK(approval_stage IN ('internal_review', 'awaiting_client_review', 'changes_requested', 'approved')),
    escrow_amount NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    escrow_status TEXT NOT NULL DEFAULT 'pending'
        CHECK(escrow_status IN ('pending', 'funded', 'released', 'disputed')),
    guest_token TEXT UNIQUE NOT NULL,
    deadline TIMESTAMP WITH TIME ZONE,
    brief TEXT,
    escrow_tx_hash TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_projects_designer_id ON projects(designer_id);
CREATE INDEX IF NOT EXISTS idx_projects_guest_token ON projects(guest_token);
CREATE INDEX IF NOT EXISTS idx_projects_stage ON projects(approval_stage);

-- 4. DELIVERABLE ASSETS & VERSION HISTORIES
CREATE TABLE IF NOT EXISTS assets (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    parent_asset_id TEXT REFERENCES assets(id) ON DELETE SET NULL,
    file_name TEXT NOT NULL,
    media_type TEXT NOT NULL DEFAULT 'vector' CHECK(media_type IN ('raster', 'vector', 'pdf', 'video')),
    preview_url TEXT NOT NULL,
    watermarked_preview_url TEXT,
    master_vault_key TEXT NOT NULL,
    version_number NUMERIC(4, 1) NOT NULL DEFAULT 1.0,
    version_label TEXT NOT NULL DEFAULT 'v1.0',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    changelog TEXT,
    metadata_json TEXT NOT NULL DEFAULT '{}',
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_assets_project_id ON assets(project_id);
CREATE INDEX IF NOT EXISTS idx_assets_is_active ON assets(project_id, is_active);

-- 5. SPATIAL ANNOTATION PUSHPINS (SUB-PIXEL NORMALIZED COORDINATES)
CREATE TABLE IF NOT EXISTS annotations (
    id TEXT PRIMARY KEY,
    asset_id TEXT NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
    pin_number INTEGER NOT NULL,
    markup_type TEXT NOT NULL DEFAULT 'pin' CHECK(markup_type IN ('pin', 'box', 'freehand')),
    coord_x NUMERIC(6, 2) NOT NULL, -- 0.00 to 100.00%
    coord_y NUMERIC(6, 2) NOT NULL, -- 0.00 to 100.00%
    box_width NUMERIC(6, 2),
    box_height NUMERIC(6, 2),
    freehand_path TEXT,
    category TEXT NOT NULL DEFAULT 'visual' CHECK(category IN ('visual', 'copy', 'layout', 'color', 'general')),
    priority TEXT NOT NULL DEFAULT 'medium' CHECK(priority IN ('low', 'medium', 'high', 'urgent')),
    resolution_status TEXT NOT NULL DEFAULT 'unresolved' CHECK(resolution_status IN ('unresolved', 'in_progress', 'resolved')),
    is_resolved BOOLEAN NOT NULL DEFAULT FALSE,
    created_by TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    resolved_by TEXT,
    resolved_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_annotations_asset_id ON annotations(asset_id);
CREATE INDEX IF NOT EXISTS idx_annotations_resolution ON annotations(asset_id, is_resolved);

-- 6. PUSHPIN THREAD COMMENTS & REVISION REPLIES
CREATE TABLE IF NOT EXISTS comments (
    id TEXT PRIMARY KEY,
    annotation_id TEXT NOT NULL REFERENCES annotations(id) ON DELETE CASCADE,
    author_name TEXT NOT NULL,
    author_email TEXT,
    is_client BOOLEAN NOT NULL DEFAULT FALSE,
    message TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_comments_annotation_id ON comments(annotation_id);

-- 7. AUDIT LOGS (IMMUTABLE FORENSIC SECURITY TRAIL)
CREATE TABLE IF NOT EXISTS audit_logs (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    actor_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'system',
    event_type TEXT NOT NULL, -- 'auth.login', 'asset.upload', 'pin.create', 'escrow.release', etc.
    description TEXT NOT NULL,
    ip_address TEXT DEFAULT '127.0.0.1',
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);

-- 8. ANALYTICS & TELEMETRY EVENTS
CREATE TABLE IF NOT EXISTS analytics_events (
    id TEXT PRIMARY KEY,
    event_name TEXT NOT NULL, -- 'page_view', 'canvas_pan_zoom', 'version_compare_toggle', 'watermark_toggle'
    user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
    metadata_json TEXT,
    ip_address TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_analytics_created_at ON analytics_events(created_at DESC);

-- 9. CREATOR VERIFIED BANK ACCOUNTS (NIGERIAN NAIRA SETTLEMENTS)
CREATE TABLE IF NOT EXISTS bank_accounts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    account_number TEXT NOT NULL,
    bank_code TEXT NOT NULL,
    bank_name TEXT NOT NULL,
    account_name TEXT NOT NULL,
    recipient_code TEXT,
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    is_primary BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_bank_accounts_user_id ON bank_accounts(user_id);

-- 10. FINANCIAL TRANSACTIONS & MILESTONE ESCROW TRANSFERS
CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    amount NUMERIC(15, 2) NOT NULL,
    currency TEXT NOT NULL DEFAULT 'NGN',
    status TEXT NOT NULL DEFAULT 'pending' 
        CHECK(status IN ('pending', 'funded', 'escrow_locked', 'released', 'disputed', 'failed')),
    gateway_reference TEXT UNIQUE,
    transfer_reference TEXT,
    tx_hash TEXT UNIQUE NOT NULL,
    signature TEXT,
    source_account TEXT,
    destination_account TEXT,
    notes TEXT,
    client_name TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    locked_at TIMESTAMP WITH TIME ZONE,
    released_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_transactions_project_id ON transactions(project_id);
CREATE INDEX IF NOT EXISTS idx_transactions_status ON transactions(status);
CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions(created_at DESC);
