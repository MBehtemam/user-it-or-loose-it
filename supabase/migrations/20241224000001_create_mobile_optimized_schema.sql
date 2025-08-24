-- Mobile-Optimized English Learning App Database Schema
-- Migration: 20241224000001_create_mobile_optimized_schema

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- For fuzzy text search

-- ==============================================
-- CORE WORDS AND MEANINGS TABLES
-- ==============================================

-- Main words table optimized for mobile data fetching
CREATE TABLE words (
  id SERIAL PRIMARY KEY,
  word VARCHAR(255) NOT NULL UNIQUE,
  pronunciation VARCHAR(255),
  difficulty_level INTEGER CHECK (difficulty_level BETWEEN 1 AND 3),
  is_adult_content BOOLEAN DEFAULT FALSE,
  moderation_status VARCHAR(20) DEFAULT 'approved' CHECK (moderation_status IN ('pending', 'approved', 'rejected')),
  -- Embedded meanings for mobile optimization (fewer API calls)
  meanings_json JSONB NOT NULL DEFAULT '[]',
  download_priority INTEGER DEFAULT 0, -- For offline sync prioritization
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id) -- Track who added the word
);

-- Separate word meanings table for admin management
CREATE TABLE word_meanings (
  id SERIAL PRIMARY KEY,
  word_id INTEGER REFERENCES words(id) ON DELETE CASCADE,
  part_of_speech VARCHAR(50),
  definition TEXT NOT NULL,
  example_sentence TEXT,
  context_tags TEXT[], -- Array for contexts like 'business', 'casual', 'academic'
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

-- ==============================================
-- AI CONVERSATIONS CACHE
-- ==============================================

-- Mobile-optimized conversations cache
CREATE TABLE conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  word_ids INTEGER[] NOT NULL, -- Array of word IDs used in conversation
  difficulty_level INTEGER NOT NULL CHECK (difficulty_level BETWEEN 1 AND 3),
  conversation_data JSONB NOT NULL, -- Full conversation structure
  generation_prompt TEXT, -- Original prompt for regeneration if needed
  ai_model_used VARCHAR(100) DEFAULT 'openai-gpt-4',
  generation_cost DECIMAL(10,4) DEFAULT 0, -- Track AI generation costs
  -- Mobile-specific optimization fields
  estimated_duration_seconds INTEGER, -- For time-based learning sessions
  audio_available BOOLEAN DEFAULT FALSE,
  download_size_kb INTEGER, -- For offline storage management
  mobile_optimized BOOLEAN DEFAULT TRUE,
  -- Caching metrics
  cache_hit_count INTEGER DEFAULT 0,
  last_accessed_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================
-- COLLECTIONS SYSTEM
-- ==============================================

-- Word collections (GenZ words, business English, etc.)
CREATE TABLE collections (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE,
  description TEXT,
  category VARCHAR(100), -- 'genz', 'business', 'academic', 'collocations'
  is_public BOOLEAN DEFAULT TRUE,
  is_featured BOOLEAN DEFAULT FALSE, -- Featured collections shown prominently
  icon_emoji VARCHAR(10), -- Emoji icon for mobile display
  color_theme VARCHAR(20), -- Theme color for UI
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Junction table for words in collections
CREATE TABLE collection_words (
  id SERIAL PRIMARY KEY,
  collection_id INTEGER REFERENCES collections(id) ON DELETE CASCADE,
  word_id INTEGER REFERENCES words(id) ON DELETE CASCADE,
  added_at TIMESTAMPTZ DEFAULT NOW(),
  added_by UUID REFERENCES auth.users(id),
  sort_order INTEGER DEFAULT 0, -- For custom ordering within collections
  UNIQUE(collection_id, word_id)
);

-- ==============================================
-- MOBILE USER SESSIONS AND SYNC
-- ==============================================

-- Track mobile device sessions for offline sync
CREATE TABLE mobile_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  device_id VARCHAR(255) NOT NULL, -- Unique device identifier
  device_name VARCHAR(255), -- User-friendly device name
  platform VARCHAR(20) NOT NULL CHECK (platform IN ('ios', 'android')), 
  app_version VARCHAR(50),
  last_sync_at TIMESTAMPTZ DEFAULT NOW(),
  offline_data_size_mb INTEGER DEFAULT 0,
  sync_pending BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE, -- For device management
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, device_id)
);

-- ==============================================
-- USER PROGRESS AND LEARNING ANALYTICS
-- ==============================================

-- Enhanced user profiles for mobile learning
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name VARCHAR(255),
  current_level INTEGER DEFAULT 1 CHECK (current_level BETWEEN 1 AND 3),
  total_words_learned INTEGER DEFAULT 0,
  streak_days INTEGER DEFAULT 0,
  longest_streak INTEGER DEFAULT 0,
  last_activity_at TIMESTAMPTZ DEFAULT NOW(),
  -- Learning preferences
  preferred_difficulty INTEGER DEFAULT 1 CHECK (preferred_difficulty BETWEEN 1 AND 3),
  learning_goals TEXT[], -- Array of learning goals
  daily_word_target INTEGER DEFAULT 5,
  reminder_enabled BOOLEAN DEFAULT TRUE,
  reminder_time TIME DEFAULT '09:00:00',
  -- UI preferences
  theme_preference VARCHAR(20) DEFAULT 'system' CHECK (theme_preference IN ('light', 'dark', 'system')),
  language_interface VARCHAR(10) DEFAULT 'en', -- UI language
  preferences_json JSONB DEFAULT '{}', -- Additional flexible preferences
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Mobile-specific user progress tracking
CREATE TABLE mobile_user_progress (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  word_id INTEGER REFERENCES words(id) ON DELETE CASCADE,
  is_favorite BOOLEAN DEFAULT FALSE,
  is_bookmarked BOOLEAN DEFAULT FALSE,
  mastery_level INTEGER DEFAULT 0 CHECK (mastery_level BETWEEN 0 AND 5),
  -- Mobile learning metrics
  time_spent_seconds INTEGER DEFAULT 0,
  interaction_count INTEGER DEFAULT 0,
  conversation_completions INTEGER DEFAULT 0,
  audio_practice_count INTEGER DEFAULT 0,
  voice_recordings_count INTEGER DEFAULT 0,
  -- Progress tracking
  first_encountered_at TIMESTAMPTZ DEFAULT NOW(),
  last_practiced_at TIMESTAMPTZ DEFAULT NOW(),
  next_review_at TIMESTAMPTZ, -- Spaced repetition scheduling
  review_count INTEGER DEFAULT 0,
  streak_days INTEGER DEFAULT 0,
  -- Offline sync support
  last_synced_at TIMESTAMPTZ DEFAULT NOW(),
  sync_status VARCHAR(20) DEFAULT 'synced' CHECK (sync_status IN ('synced', 'pending', 'conflict')),
  offline_changes_json JSONB DEFAULT '{}', -- Store offline changes for sync
  UNIQUE(user_id, word_id)
);

-- User conversation history and performance
CREATE TABLE user_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
  session_id UUID REFERENCES mobile_sessions(id), -- Link to mobile session
  completed_at TIMESTAMPTZ DEFAULT NOW(),
  -- Performance metrics
  performance_score DECIMAL(3,2) CHECK (performance_score >= 0 AND performance_score <= 1),
  time_spent_seconds INTEGER NOT NULL,
  interactions_count INTEGER DEFAULT 0,
  words_learned INTEGER DEFAULT 0,
  difficulty_level INTEGER, -- Level when conversation was completed
  -- User feedback and notes
  user_rating INTEGER CHECK (user_rating BETWEEN 1 AND 5), -- User rates the conversation
  user_feedback TEXT,
  struggled_words INTEGER[], -- Array of word IDs user struggled with
  metadata_json JSONB DEFAULT '{}' -- Additional session metadata
);

-- ==============================================
-- ANALYTICS AND TRACKING
-- ==============================================

-- Mobile-specific analytics events
CREATE TABLE mobile_analytics (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id), -- NULL for anonymous events
  session_id UUID REFERENCES mobile_sessions(id),
  event_type VARCHAR(50) NOT NULL, -- 'search', 'conversation_view', 'word_complete', etc.
  event_data JSONB DEFAULT '{}',
  -- Context information
  screen_name VARCHAR(100), -- Which screen the event occurred on
  device_info JSONB DEFAULT '{}', -- Device specs for performance analysis
  network_type VARCHAR(20), -- 'wifi', 'cellular', 'offline'
  app_version VARCHAR(50),
  duration_ms INTEGER, -- Event duration where applicable
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Word search analytics for popular terms
CREATE TABLE word_search_analytics (
  id SERIAL PRIMARY KEY,
  word_searched VARCHAR(255) NOT NULL,
  search_count INTEGER DEFAULT 1,
  last_searched_at TIMESTAMPTZ DEFAULT NOW(),
  user_id UUID REFERENCES auth.users(id), -- NULL for anonymous searches
  found_results BOOLEAN DEFAULT TRUE, -- Whether search returned results
  result_count INTEGER DEFAULT 0,
  created_conversation BOOLEAN DEFAULT FALSE -- Whether search led to conversation generation
);

-- AI generation cost and performance tracking
CREATE TABLE conversation_generation_analytics (
  id SERIAL PRIMARY KEY,
  word_ids INTEGER[] NOT NULL,
  difficulty_level INTEGER NOT NULL,
  generation_time_ms INTEGER NOT NULL,
  ai_model_used VARCHAR(100) NOT NULL,
  ai_cost DECIMAL(10,4) DEFAULT 0,
  prompt_tokens INTEGER,
  completion_tokens INTEGER,
  total_tokens INTEGER,
  success BOOLEAN DEFAULT TRUE,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================
-- CONTENT MODERATION
-- ==============================================

-- Content moderation log for safety
CREATE TABLE moderation_log (
  id SERIAL PRIMARY KEY,
  content_type VARCHAR(50) NOT NULL CHECK (content_type IN ('word', 'conversation', 'user_submission', 'user_content')),
  content_id VARCHAR(255) NOT NULL, -- Can be integer ID or UUID
  content_preview TEXT, -- First 100 chars for context
  moderator_id UUID REFERENCES auth.users(id), -- NULL for automated moderation
  action VARCHAR(20) NOT NULL CHECK (action IN ('approve', 'reject', 'flag', 'review', 'auto_approve', 'auto_reject')),
  reason TEXT,
  automated BOOLEAN DEFAULT FALSE,
  ai_confidence_score DECIMAL(3,2), -- AI moderation confidence
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- User-reported content for community moderation
CREATE TABLE user_reports (
  id SERIAL PRIMARY KEY,
  reporter_id UUID REFERENCES auth.users(id),
  content_type VARCHAR(50) NOT NULL,
  content_id VARCHAR(255) NOT NULL,
  reason VARCHAR(100) NOT NULL,
  description TEXT,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'resolved', 'dismissed')),
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ,
  resolution_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================
-- PERFORMANCE INDEXES
-- ==============================================

-- Words table indexes for mobile search performance
CREATE INDEX idx_words_word_trgm ON words USING gin (word gin_trgm_ops); -- Fuzzy search
CREATE INDEX idx_words_difficulty ON words(difficulty_level);
CREATE INDEX idx_words_moderation_status ON words(moderation_status);
CREATE INDEX idx_words_download_priority ON words(download_priority DESC, difficulty_level);
CREATE INDEX idx_words_adult_content ON words(is_adult_content) WHERE is_adult_content = false;
CREATE INDEX idx_words_created_at ON words(created_at DESC);

-- Word meanings indexes
CREATE INDEX idx_word_meanings_word_id ON word_meanings(word_id);
CREATE INDEX idx_word_meanings_part_of_speech ON word_meanings(part_of_speech);

-- Conversations indexes for mobile caching
CREATE INDEX idx_conversations_word_ids ON conversations USING gin(word_ids);
CREATE INDEX idx_conversations_difficulty ON conversations(difficulty_level);
CREATE INDEX idx_conversations_mobile_optimized ON conversations(mobile_optimized) WHERE mobile_optimized = true;
CREATE INDEX idx_conversations_cache_hits ON conversations(cache_hit_count DESC);
CREATE INDEX idx_conversations_last_accessed ON conversations(last_accessed_at DESC);

-- Collections indexes
CREATE INDEX idx_collections_category ON collections(category);
CREATE INDEX idx_collections_public ON collections(is_public) WHERE is_public = true;
CREATE INDEX idx_collections_featured ON collections(is_featured) WHERE is_featured = true;
CREATE INDEX idx_collection_words_collection_id ON collection_words(collection_id);
CREATE INDEX idx_collection_words_word_id ON collection_words(word_id);
CREATE INDEX idx_collection_words_sort_order ON collection_words(collection_id, sort_order);

-- Mobile sessions indexes
CREATE INDEX idx_mobile_sessions_user_device ON mobile_sessions(user_id, device_id);
CREATE INDEX idx_mobile_sessions_active ON mobile_sessions(user_id) WHERE is_active = true;
CREATE INDEX idx_mobile_sessions_sync_pending ON mobile_sessions(sync_pending) WHERE sync_pending = true;

-- User progress indexes for mobile performance
CREATE INDEX idx_user_profiles_last_activity ON user_profiles(last_activity_at DESC);
CREATE INDEX idx_mobile_progress_user_recent ON mobile_user_progress(user_id, last_practiced_at DESC);
CREATE INDEX idx_mobile_progress_word_mastery ON mobile_user_progress(word_id, mastery_level DESC);
CREATE INDEX idx_mobile_progress_favorites ON mobile_user_progress(user_id, is_favorite) WHERE is_favorite = true;
CREATE INDEX idx_mobile_progress_next_review ON mobile_user_progress(user_id, next_review_at) WHERE next_review_at IS NOT NULL;
CREATE INDEX idx_mobile_progress_sync_pending ON mobile_user_progress(user_id, sync_status) WHERE sync_status != 'synced';

-- User conversations indexes
CREATE INDEX idx_user_conversations_user_recent ON user_conversations(user_id, completed_at DESC);
CREATE INDEX idx_user_conversations_conversation ON user_conversations(conversation_id);
CREATE INDEX idx_user_conversations_session ON user_conversations(session_id);
CREATE INDEX idx_user_conversations_performance ON user_conversations(performance_score DESC) WHERE performance_score IS NOT NULL;

-- Analytics indexes for reporting
CREATE INDEX idx_mobile_analytics_user_time ON mobile_analytics(user_id, created_at DESC);
CREATE INDEX idx_mobile_analytics_event_type ON mobile_analytics(event_type, created_at DESC);
CREATE INDEX idx_mobile_analytics_session ON mobile_analytics(session_id, created_at);
CREATE INDEX idx_word_search_analytics_word ON word_search_analytics(word_searched);
CREATE INDEX idx_word_search_analytics_time ON word_search_analytics(last_searched_at DESC);

-- Moderation indexes
CREATE INDEX idx_moderation_log_content ON moderation_log(content_type, content_id);
CREATE INDEX idx_moderation_log_action ON moderation_log(action, created_at DESC);
CREATE INDEX idx_moderation_log_automated ON moderation_log(automated, created_at DESC);
CREATE INDEX idx_user_reports_status ON user_reports(status, created_at DESC);
CREATE INDEX idx_user_reports_content ON user_reports(content_type, content_id);

-- ==============================================
-- TRIGGERS FOR AUTOMATIC UPDATES
-- ==============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at triggers to relevant tables
CREATE TRIGGER update_words_updated_at BEFORE UPDATE ON words FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_conversations_updated_at BEFORE UPDATE ON conversations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_collections_updated_at BEFORE UPDATE ON collections FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_mobile_sessions_updated_at BEFORE UPDATE ON mobile_sessions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_user_profiles_updated_at BEFORE UPDATE ON user_profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to sync word meanings to embedded JSON
CREATE OR REPLACE FUNCTION sync_word_meanings_to_json()
RETURNS TRIGGER AS $$
BEGIN
    -- Update the meanings_json field in words table when meanings change
    UPDATE words 
    SET meanings_json = (
        SELECT COALESCE(
            json_agg(
                json_build_object(
                    'id', wm.id,
                    'part_of_speech', wm.part_of_speech,
                    'definition', wm.definition,
                    'example_sentence', wm.example_sentence,
                    'context_tags', wm.context_tags
                )
                ORDER BY wm.id
            ), 
            '[]'::json
        )
        FROM word_meanings wm 
        WHERE wm.word_id = COALESCE(NEW.word_id, OLD.word_id)
    )
    WHERE id = COALESCE(NEW.word_id, OLD.word_id);
    
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Trigger to keep word meanings in sync with JSON
CREATE TRIGGER sync_meanings_after_insert AFTER INSERT ON word_meanings FOR EACH ROW EXECUTE FUNCTION sync_word_meanings_to_json();
CREATE TRIGGER sync_meanings_after_update AFTER UPDATE ON word_meanings FOR EACH ROW EXECUTE FUNCTION sync_word_meanings_to_json();
CREATE TRIGGER sync_meanings_after_delete AFTER DELETE ON word_meanings FOR EACH ROW EXECUTE FUNCTION sync_word_meanings_to_json();

-- Function to update conversation access timestamp
CREATE OR REPLACE FUNCTION update_conversation_access()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE conversations 
    SET 
        last_accessed_at = NOW(),
        cache_hit_count = cache_hit_count + 1
    WHERE id = NEW.conversation_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to track conversation access
CREATE TRIGGER update_conversation_access_trigger 
    AFTER INSERT ON user_conversations 
    FOR EACH ROW EXECUTE FUNCTION update_conversation_access();

-- Function to update user profile stats
CREATE OR REPLACE FUNCTION update_user_stats()
RETURNS TRIGGER AS $$
BEGIN
    -- Update user profile when progress changes
    UPDATE user_profiles 
    SET 
        last_activity_at = NOW(),
        total_words_learned = (
            SELECT COUNT(*) 
            FROM mobile_user_progress 
            WHERE user_id = NEW.user_id AND mastery_level >= 3
        )
    WHERE id = NEW.user_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update user stats on progress changes
CREATE TRIGGER update_user_stats_trigger 
    AFTER INSERT OR UPDATE ON mobile_user_progress 
    FOR EACH ROW EXECUTE FUNCTION update_user_stats();

-- ==============================================
-- COMMENTS FOR DOCUMENTATION
-- ==============================================

-- Table comments for documentation
COMMENT ON TABLE words IS 'Core words table optimized for mobile with embedded meanings JSON for fewer API calls';
COMMENT ON TABLE word_meanings IS 'Separate meanings table for admin management, synced to words.meanings_json';
COMMENT ON TABLE conversations IS 'Cached AI-generated conversations optimized for mobile delivery';
COMMENT ON TABLE collections IS 'Word collections like GenZ terms, business English, collocations';
COMMENT ON TABLE mobile_sessions IS 'Device session tracking for offline sync and analytics';
COMMENT ON TABLE user_profiles IS 'Enhanced user profiles for mobile learning experience';
COMMENT ON TABLE mobile_user_progress IS 'Detailed progress tracking with offline sync support';
COMMENT ON TABLE user_conversations IS 'User conversation completion history and performance';
COMMENT ON TABLE mobile_analytics IS 'Mobile app usage analytics and performance metrics';
COMMENT ON TABLE moderation_log IS 'Content moderation audit trail for safety';

-- Column comments for key fields
COMMENT ON COLUMN words.meanings_json IS 'Embedded meanings for mobile optimization - synced automatically from word_meanings table';
COMMENT ON COLUMN words.download_priority IS 'Priority for offline sync (0=lowest, 100=highest)';
COMMENT ON COLUMN conversations.conversation_data IS 'Full conversation JSON structure optimized for mobile display';
COMMENT ON COLUMN conversations.download_size_kb IS 'Approximate size for offline storage management';
COMMENT ON COLUMN mobile_user_progress.next_review_at IS 'Spaced repetition scheduling for optimal learning';
COMMENT ON COLUMN mobile_user_progress.offline_changes_json IS 'Stores offline changes for sync conflict resolution';