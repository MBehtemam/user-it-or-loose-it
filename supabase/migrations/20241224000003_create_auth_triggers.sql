-- Auth Integration: Automatic Profile Creation
-- Migration: 20241224000003_create_auth_triggers
-- This sets up automatic profile creation when users sign up via Supabase Auth

-- ==============================================
-- AUTOMATIC PROFILE CREATION TRIGGER
-- ==============================================

-- Function to handle new user registration
-- This will create a profile in user_profiles when a user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_profiles (
    id,
    display_name,
    current_level,
    total_words_learned,
    streak_days,
    longest_streak,
    last_activity_at,
    preferred_difficulty,
    daily_word_target,
    reminder_enabled,
    reminder_time,
    theme_preference,
    language_interface,
    preferences_json,
    created_at,
    updated_at
  ) VALUES (
    NEW.id,
    -- Extract display name from user metadata (Google/Apple login)
    COALESCE(
      NEW.raw_user_meta_data->>'full_name',
      NEW.raw_user_meta_data->>'name',
      SPLIT_PART(NEW.email, '@', 1)  -- Fallback to email prefix
    ),
    1, -- Default beginner level
    0, -- No words learned yet
    0, -- No streak yet
    NOW(),
    1, -- Beginner difficulty preference
    5, -- Default 5 words per day
    true, -- Enable reminders by default
    '09:00:00', -- 9 AM reminder time
    'system', -- System theme preference
    'en', -- English interface
    '{}', -- Empty preferences JSON
    NOW(),
    NOW()
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to run when new user signs up
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- ==============================================
-- PROFILE UPDATE TRIGGER FOR EMAIL CHANGES
-- ==============================================

-- Function to handle user email updates
CREATE OR REPLACE FUNCTION public.handle_user_update()
RETURNS TRIGGER AS $$
BEGIN
  -- Update profile display name if user metadata changes
  UPDATE public.user_profiles
  SET 
    display_name = COALESCE(
      NEW.raw_user_meta_data->>'full_name',
      NEW.raw_user_meta_data->>'name',
      OLD.display_name  -- Keep existing if no new name
    ),
    updated_at = NOW()
  WHERE id = NEW.id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for user updates
CREATE TRIGGER on_auth_user_updated
  AFTER UPDATE ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_user_update();

-- ==============================================
-- PROFILE DELETION TRIGGER (CASCADE CLEANUP)
-- ==============================================

-- Function to handle user deletion cleanup
CREATE OR REPLACE FUNCTION public.handle_user_delete()
RETURNS TRIGGER AS $$
BEGIN
  -- Clean up any additional data not covered by foreign key cascades
  -- Most cleanup is handled by CASCADE constraints in the schema
  -- This is for any additional cleanup logic needed in the future
  
  RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for user deletion
CREATE TRIGGER on_auth_user_deleted
  AFTER DELETE ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_user_delete();

-- ==============================================
-- AUTH HELPER FUNCTIONS
-- ==============================================

-- Function to get current user's profile safely
CREATE OR REPLACE FUNCTION public.get_current_user_profile()
RETURNS TABLE (
  id UUID,
  display_name TEXT,
  current_level INTEGER,
  total_words_learned INTEGER,
  streak_days INTEGER,
  preferred_difficulty INTEGER,
  theme_preference TEXT,
  language_interface TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.id,
    p.display_name,
    p.current_level,
    p.total_words_learned,
    p.streak_days,
    p.preferred_difficulty,
    p.theme_preference,
    p.language_interface
  FROM user_profiles p
  WHERE p.id = auth.uid();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if user has completed onboarding
CREATE OR REPLACE FUNCTION public.user_has_completed_onboarding(user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM user_profiles 
    WHERE id = user_id 
    AND display_name IS NOT NULL
    AND display_name != ''
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==============================================
-- SOCIAL AUTH PROVIDER SETUP
-- ==============================================

-- Note: The following providers need to be enabled in Supabase Dashboard:
-- 1. Google OAuth
-- 2. Apple OAuth
-- 3. Email/Password authentication
-- 
-- Configuration for OAuth providers:
-- Google: Configure OAuth consent screen and add redirect URLs
-- Apple: Set up Sign in with Apple and configure service ID
-- 
-- Redirect URLs for mobile:
-- - iOS: your-app-scheme://auth-callback
-- - Android: your-package-name://auth-callback
-- - Web: your-domain.com/auth/callback

-- ==============================================
-- TESTING FUNCTIONS
-- ==============================================

-- Function to test auth trigger functionality (development only)
CREATE OR REPLACE FUNCTION public.test_auth_triggers()
RETURNS TEXT AS $$
DECLARE
  test_result TEXT;
BEGIN
  -- Count existing profiles
  SELECT COUNT(*)::TEXT || ' profiles exist' INTO test_result
  FROM user_profiles;
  
  RETURN test_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;