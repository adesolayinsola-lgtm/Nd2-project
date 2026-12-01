-- ==============================================================================
-- XIVRLAB SUPABASE & POSTGRESQL ROW LEVEL SECURITY (RLS) POLICIES
-- Enforce Principle of Least Privilege across all relational tables
-- ==============================================================================

-- 1. Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE annotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE bank_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- 2. USERS TABLE POLICIES
CREATE POLICY "Users can read own profile" ON users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON users
  FOR UPDATE USING (auth.uid() = id);

-- 3. SESSIONS POLICIES
CREATE POLICY "Users can access own sessions" ON sessions
  FOR ALL USING (auth.uid() = user_id);

-- 4. PROJECTS POLICIES
-- Designers have full access to projects they created
CREATE POLICY "Designers have full access to own projects" ON projects
  FOR ALL USING (auth.uid() = designer_id);

-- Clients and reviewers can view projects with matching email or active session
CREATE POLICY "Clients can view their contracted projects" ON projects
  FOR SELECT USING (client_email = (SELECT email FROM users WHERE id = auth.uid()));

-- 5. ASSETS POLICIES
CREATE POLICY "Designers can manage assets of own projects" ON assets
  FOR ALL USING (
    EXISTS (SELECT 1 FROM projects WHERE projects.id = assets.project_id AND projects.designer_id = auth.uid())
  );

CREATE POLICY "Clients can view active assets of their projects" ON assets
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM projects WHERE projects.id = assets.project_id AND (projects.designer_id = auth.uid() OR projects.client_email = (SELECT email FROM users WHERE id = auth.uid())))
  );

-- 6. ANNOTATIONS & COMMENTS POLICIES
CREATE POLICY "Authorized users can manage annotations" ON annotations
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM assets 
      JOIN projects ON projects.id = assets.project_id 
      WHERE assets.id = annotations.asset_id 
      AND (projects.designer_id = auth.uid() OR projects.client_email = (SELECT email FROM users WHERE id = auth.uid()))
    )
  );

CREATE POLICY "Authorized users can view and post comments" ON comments
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM annotations
      JOIN assets ON assets.id = annotations.asset_id
      JOIN projects ON projects.id = assets.project_id
      WHERE annotations.id = comments.annotation_id
      AND (projects.designer_id = auth.uid() OR projects.client_email = (SELECT email FROM users WHERE id = auth.uid()))
    )
  );

-- 7. BANK ACCOUNTS POLICIES (HIGHLY SENSITIVE)
CREATE POLICY "Creators can only view own bank accounts" ON bank_accounts
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Creators can only update own bank accounts" ON bank_accounts
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Creators can only insert own bank accounts" ON bank_accounts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 8. AUDIT LOGS & TRANSACTIONS (READ-ONLY AUDIT TRAIL)
CREATE POLICY "Users can view audit logs involving their actions" ON audit_logs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Designers and clients can view project transactions" ON transactions
  FOR SELECT USING (
    auth.uid() = user_id OR
    EXISTS (SELECT 1 FROM projects WHERE projects.id = transactions.project_id AND (projects.designer_id = auth.uid() OR projects.client_email = (SELECT email FROM users WHERE id = auth.uid())))
  );
