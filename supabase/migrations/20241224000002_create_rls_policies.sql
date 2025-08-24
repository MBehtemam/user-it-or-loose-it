-- Row Level Security Policies for Mobile English Learning App
-- Migration: 20241224000002_create_rls_policies

-- ==============================================
-- ENABLE ROW LEVEL SECURITY
-- ==============================================

-- Enable RLS on all user-related tables
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE mobile_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE mobile_user_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE mobile_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_reports ENABLE ROW LEVEL SECURITY;

-- Keep public tables without RLS for performance
-- words, word_meanings, conversations, collections remain public read

-- ==============================================
-- USER PROFILE POLICIES
-- ==============================================

-- Users can only access and modify their own profile
CREATE POLICY "Users can view their own profile" 
ON user_profiles FOR SELECT 
USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile" 
ON user_profiles FOR INSERT 
WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile" 
ON user_profiles FOR UPDATE 
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Users cannot delete their profile (handled by cascade)
CREATE POLICY "Users cannot delete profiles" 
ON user_profiles FOR DELETE 
USING (false);

-- ==============================================
-- MOBILE SESSIONS POLICIES
-- ==============================================

-- Users can manage their own device sessions
CREATE POLICY "Users can manage their mobile sessions" 
ON mobile_sessions FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- ==============================================
-- USER PROGRESS POLICIES
-- ==============================================

-- Users can only access their own learning progress
CREATE POLICY "Users can view their progress" 
ON mobile_user_progress FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their progress" 
ON mobile_user_progress FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their progress" 
ON mobile_user_progress FOR UPDATE 
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their progress" 
ON mobile_user_progress FOR DELETE 
USING (auth.uid() = user_id);

-- ==============================================
-- USER CONVERSATIONS POLICIES
-- ==============================================

-- Users can only access their own conversation history
CREATE POLICY "Users can view their conversation history" 
ON user_conversations FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create conversation records" 
ON user_conversations FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their conversation records" 
ON user_conversations FOR UPDATE 
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Users can delete their conversation history
CREATE POLICY "Users can delete their conversation history" 
ON user_conversations FOR DELETE 
USING (auth.uid() = user_id);

-- ==============================================
-- MOBILE ANALYTICS POLICIES
-- ==============================================

-- Users can view their own analytics data
CREATE POLICY "Users can view their analytics" 
ON mobile_analytics FOR SELECT 
USING (auth.uid() = user_id);

-- Analytics insertion is handled by backend service
CREATE POLICY "Authenticated users can insert analytics" 
ON mobile_analytics FOR INSERT 
TO authenticated
WITH CHECK (true);

-- Users cannot modify or delete analytics (audit trail)
CREATE POLICY "Users cannot modify analytics" 
ON mobile_analytics FOR UPDATE 
USING (false);

CREATE POLICY "Users cannot delete analytics" 
ON mobile_analytics FOR DELETE 
USING (false);

-- ==============================================
-- USER REPORTS POLICIES
-- ==============================================

-- Users can view their own reports
CREATE POLICY "Users can view their reports" 
ON user_reports FOR SELECT 
USING (auth.uid() = reporter_id);

-- Users can create reports
CREATE POLICY "Authenticated users can create reports" 
ON user_reports FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() = reporter_id);

-- Users cannot modify or delete reports (audit trail)
CREATE POLICY "Users cannot modify reports" 
ON user_reports FOR UPDATE 
USING (false);

CREATE POLICY "Users cannot delete reports" 
ON user_reports FOR DELETE 
USING (false);

-- ==============================================
-- PUBLIC DATA POLICIES
-- ==============================================

-- Words are publicly readable (approved content only)
CREATE POLICY "Approved words are viewable by everyone" 
ON words FOR SELECT 
USING (moderation_status = 'approved');

-- Word meanings are publicly readable
CREATE POLICY "Word meanings are viewable by everyone" 
ON word_meanings FOR SELECT 
USING (true);

-- Only authenticated users can suggest new words
CREATE POLICY "Authenticated users can suggest words" 
ON words FOR INSERT 
TO authenticated
WITH CHECK (
    auth.uid() = created_by AND 
    moderation_status = 'pending'
);

-- Users cannot directly modify words (admin only)
CREATE POLICY "Users cannot modify words" 
ON words FOR UPDATE 
USING (false);

-- Users cannot delete words
CREATE POLICY "Users cannot delete words" 
ON words FOR DELETE 
USING (false);

-- ==============================================
-- CONVERSATIONS POLICIES
-- ==============================================

-- Conversations are publicly cacheable for performance
CREATE POLICY "Conversations are viewable by everyone" 
ON conversations FOR SELECT 
USING (true);

-- Only system/backend can create conversations
CREATE POLICY "Only system can manage conversations" 
ON conversations FOR ALL 
USING (false);

-- ==============================================
-- COLLECTIONS POLICIES
-- ==============================================

-- Public collections are viewable by everyone
CREATE POLICY "Public collections are viewable by everyone" 
ON collections FOR SELECT 
USING (is_public = true);

-- Private collections only by creator
CREATE POLICY "Users can view their private collections" 
ON collections FOR SELECT 
USING (auth.uid() = created_by AND is_public = false);

-- Users can create collections
CREATE POLICY "Authenticated users can create collections" 
ON collections FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() = created_by);

-- Users can modify their own collections
CREATE POLICY "Users can modify their collections" 
ON collections FOR UPDATE 
USING (auth.uid() = created_by)
WITH CHECK (auth.uid() = created_by);

-- Users can delete their own collections
CREATE POLICY "Users can delete their collections" 
ON collections FOR DELETE 
USING (auth.uid() = created_by);

-- ==============================================
-- COLLECTION WORDS POLICIES
-- ==============================================

-- Collection words inherit collection visibility
CREATE POLICY "Collection words follow collection visibility" 
ON collection_words FOR SELECT 
USING (
    EXISTS (
        SELECT 1 FROM collections c 
        WHERE c.id = collection_id 
        AND (c.is_public = true OR c.created_by = auth.uid())
    )
);

-- Users can add words to their collections
CREATE POLICY "Users can add words to their collections" 
ON collection_words FOR INSERT 
WITH CHECK (
    auth.uid() = added_by AND
    EXISTS (
        SELECT 1 FROM collections c 
        WHERE c.id = collection_id 
        AND c.created_by = auth.uid()
    )
);

-- Users can modify words in their collections
CREATE POLICY "Users can modify their collection words" 
ON collection_words FOR UPDATE 
USING (
    EXISTS (
        SELECT 1 FROM collections c 
        WHERE c.id = collection_id 
        AND c.created_by = auth.uid()
    )
);

-- Users can remove words from their collections
CREATE POLICY "Users can remove words from their collections" 
ON collection_words FOR DELETE 
USING (
    EXISTS (
        SELECT 1 FROM collections c 
        WHERE c.id = collection_id 
        AND c.created_by = auth.uid()
    )
);

-- ==============================================
-- ADMIN/MODERATOR POLICIES
-- ==============================================

-- Create a function to check if user is admin/moderator
-- Note: This will be implemented later when we have user roles set up
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    -- For now, return false - will be implemented with proper role management
    RETURN false;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a function to check if user is moderator or admin
CREATE OR REPLACE FUNCTION public.is_moderator()
RETURNS BOOLEAN AS $$
BEGIN
    -- For now, return false - will be implemented with proper role management
    RETURN false;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Admin policies for moderation (disabled for now)
-- These will be enabled once we implement proper role management
-- CREATE POLICY "Admins can manage all words" 
-- ON words FOR ALL 
-- USING (public.is_admin())
-- WITH CHECK (public.is_admin());

-- CREATE POLICY "Admins can manage all conversations" 
-- ON conversations FOR ALL 
-- USING (public.is_admin())
-- WITH CHECK (public.is_admin());

-- CREATE POLICY "Moderators can view all user data for moderation" 
-- ON user_profiles FOR SELECT 
-- USING (public.is_moderator());

-- CREATE POLICY "Moderators can view all user content for moderation" 
-- ON user_conversations FOR SELECT 
-- USING (public.is_moderator());

-- Moderation log policies (for future implementation)
-- CREATE POLICY "Moderators can manage moderation log" 
-- ON moderation_log FOR ALL 
-- USING (public.is_moderator())
-- WITH CHECK (public.is_moderator());

-- ==============================================
-- ANONYMOUS USER POLICIES
-- ==============================================

-- Anonymous users can search words and view conversations for demo
CREATE POLICY "Anonymous users can view approved words" 
ON words FOR SELECT 
TO anon
USING (moderation_status = 'approved');

CREATE POLICY "Anonymous users can view word meanings" 
ON word_meanings FOR SELECT 
TO anon
USING (true);

CREATE POLICY "Anonymous users can view conversations" 
ON conversations FOR SELECT 
TO anon
USING (true);

CREATE POLICY "Anonymous users can view public collections" 
ON collections FOR SELECT 
TO anon
USING (is_public = true);

-- Anonymous analytics for demo usage tracking
CREATE POLICY "Anonymous users can create analytics" 
ON mobile_analytics FOR INSERT 
TO anon
WITH CHECK (user_id IS NULL);

-- ==============================================
-- SERVICE ROLE POLICIES
-- ==============================================

-- Service role (backend) can bypass RLS for system operations
-- This is handled by Supabase automatically with service role key

-- ==============================================
-- SECURITY FUNCTIONS
-- ==============================================

-- Function to validate user can access specific device session
CREATE OR REPLACE FUNCTION public.can_access_session(session_uuid UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 
        FROM mobile_sessions 
        WHERE id = session_uuid 
        AND user_id = auth.uid()
        AND is_active = true
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to validate user owns specific word progress
CREATE OR REPLACE FUNCTION public.owns_word_progress(progress_id INTEGER)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 
        FROM mobile_user_progress 
        WHERE id = progress_id 
        AND user_id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if content is reportable
CREATE OR REPLACE FUNCTION public.can_report_content(content_type_param VARCHAR, content_id_param VARCHAR)
RETURNS BOOLEAN AS $$
BEGIN
    -- Users can report any public content
    IF content_type_param = 'word' THEN
        RETURN EXISTS (SELECT 1 FROM words WHERE id::text = content_id_param AND moderation_status = 'approved');
    ELSIF content_type_param = 'conversation' THEN
        RETURN EXISTS (SELECT 1 FROM conversations WHERE id::text = content_id_param);
    ELSIF content_type_param = 'collection' THEN
        RETURN EXISTS (SELECT 1 FROM collections WHERE id::text = content_id_param AND is_public = true);
    END IF;
    
    RETURN false;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==============================================
-- POLICY VALIDATION AND TESTING
-- ==============================================

-- Create test function to validate RLS policies
CREATE OR REPLACE FUNCTION validate_rls_policies()
RETURNS TABLE (table_name TEXT, policy_count INTEGER, rls_enabled BOOLEAN) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        schemaname::TEXT || '.' || tablename::TEXT as table_name,
        COUNT(*)::INTEGER as policy_count,
        rowsecurity as rls_enabled
    FROM pg_policies p
    RIGHT JOIN pg_tables t ON p.tablename = t.tablename
    WHERE t.schemaname = 'public'
    AND t.tablename IN (
        'user_profiles', 'mobile_sessions', 'mobile_user_progress', 
        'user_conversations', 'mobile_analytics', 'user_reports',
        'words', 'word_meanings', 'conversations', 'collections', 'collection_words'
    )
    GROUP BY schemaname, t.tablename, rowsecurity
    ORDER BY table_name;
END;
$$ LANGUAGE plpgsql;