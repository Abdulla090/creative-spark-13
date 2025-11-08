-- ============================================
-- ULTIMATE PROFESSIONAL FEATURES UPGRADE 🚀
-- Complete LinkedIn + Behance + GitHub Pro Features
-- ============================================

-- ============================================
-- PART 0: CLEANUP (Drop existing policies if they exist)
-- ============================================

-- Drop all policies that might exist from previous runs
DO $$ 
DECLARE
    r RECORD;
BEGIN
    -- Drop all policies on new tables
    FOR r IN (
        SELECT tablename, policyname 
        FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename IN (
            'notifications', 'profile_views', 'endorsements', 'recommendations',
            'user_stats', 'saved_posts', 'user_activity', 'collaboration_requests',
            'post_shares', 'post_mentions', 'hashtags', 'post_hashtags',
            'work_experience', 'user_education', 'user_certifications', 'achievements',
            'user_skills', 'project_likes', 'project_comments', 'project_collaborators',
            'message_reactions', 'group_chats', 'group_chat_members', 'group_messages',
            'saved_searches', 'blocked_users', 'reports'
        )
    ) LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON %I', r.policyname, r.tablename);
    END LOOP;
END $$;

-- ============================================
-- PART 1: MISSING PROFILE COLUMNS
-- ============================================

-- Add missing columns to profiles table
ALTER TABLE public.profiles 
  ADD COLUMN IF NOT EXISTS work_style TEXT CHECK (work_style IN ('remote', 'hybrid', 'onsite', 'flexible')),
  ADD COLUMN IF NOT EXISTS availability TEXT CHECK (availability IN ('available', 'busy', 'not_available')),
  ADD COLUMN IF NOT EXISTS hourly_rate DECIMAL(10,2),
  ADD COLUMN IF NOT EXISTS is_available_for_hire BOOLEAN DEFAULT true,
  ADD COLUMN IF NOT EXISTS years_of_experience INTEGER,
  ADD COLUMN IF NOT EXISTS education TEXT,
  ADD COLUMN IF NOT EXISTS certifications TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS languages TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS timezone TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS email_public TEXT,
  ADD COLUMN IF NOT EXISTS portfolio_url TEXT,
  ADD COLUMN IF NOT EXISTS behance_url TEXT,
  ADD COLUMN IF NOT EXISTS dribbble_url TEXT,
  ADD COLUMN IF NOT EXISTS twitter_url TEXT,
  ADD COLUMN IF NOT EXISTS instagram_url TEXT,
  ADD COLUMN IF NOT EXISTS youtube_url TEXT,
  ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_premium BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS subscription_tier TEXT CHECK (subscription_tier IN ('free', 'pro', 'enterprise')) DEFAULT 'free';

-- ============================================
-- PART 2: CORE PROFESSIONAL FEATURES
-- ============================================

-- 1. NOTIFICATIONS SYSTEM
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('like', 'comment', 'connection_request', 'connection_accepted', 'message', 'endorsement', 'profile_view', 'mention', 'share', 'collaboration', 'recommendation', 'achievement')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  link TEXT,
  from_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON public.notifications(read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_type ON public.notifications(type);

-- 2. PROFILE VIEWS TRACKING
CREATE TABLE IF NOT EXISTS public.profile_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  viewer_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  viewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profile_views_profile ON public.profile_views(profile_user_id, viewed_at DESC);
CREATE INDEX IF NOT EXISTS idx_profile_views_viewer ON public.profile_views(viewer_user_id);

-- 3. SKILL ENDORSEMENTS
CREATE TABLE IF NOT EXISTS public.endorsements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endorsed_by_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  skill TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, endorsed_by_user_id, skill)
);

CREATE INDEX IF NOT EXISTS idx_endorsements_user ON public.endorsements(user_id);
CREATE INDEX IF NOT EXISTS idx_endorsements_skill ON public.endorsements(skill);

-- 4. RECOMMENDATIONS/TESTIMONIALS
CREATE TABLE IF NOT EXISTS public.recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  recommended_by_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  relationship TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  visible BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, recommended_by_user_id)
);

CREATE INDEX IF NOT EXISTS idx_recommendations_user ON public.recommendations(user_id);
CREATE INDEX IF NOT EXISTS idx_recommendations_visible ON public.recommendations(visible);

-- 5. USER STATS & ANALYTICS
CREATE TABLE IF NOT EXISTS public.user_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  profile_views_count INT DEFAULT 0,
  profile_views_this_month INT DEFAULT 0,
  post_likes_count INT DEFAULT 0,
  post_comments_count INT DEFAULT 0,
  post_shares_count INT DEFAULT 0,
  connections_count INT DEFAULT 0,
  projects_count INT DEFAULT 0,
  endorsements_received INT DEFAULT 0,
  recommendations_received INT DEFAULT 0,
  search_appearances INT DEFAULT 0,
  last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_stats_user ON public.user_stats(user_id);

-- 6. SAVED POSTS
CREATE TABLE IF NOT EXISTS public.saved_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  collection_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, post_id)
);

-- Add collection_name column if table already exists without it
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'saved_posts' 
    AND column_name = 'collection_name'
  ) THEN
    ALTER TABLE public.saved_posts ADD COLUMN collection_name TEXT;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_saved_posts_user ON public.saved_posts(user_id);
CREATE INDEX IF NOT EXISTS idx_saved_posts_collection ON public.saved_posts(collection_name) WHERE collection_name IS NOT NULL;

-- 7. USER ACTIVITY LOG
CREATE TABLE IF NOT EXISTS public.user_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  activity_type TEXT NOT NULL,
  activity_data JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_activity_user ON public.user_activity(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_activity_type ON public.user_activity(activity_type);

-- 8. COLLABORATION REQUESTS
CREATE TABLE IF NOT EXISTS public.collaboration_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.portfolio_projects(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  budget_range TEXT,
  timeline TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending', 'accepted', 'rejected', 'completed')) DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_collab_requests_receiver ON public.collaboration_requests(receiver_id, status);
CREATE INDEX IF NOT EXISTS idx_collab_requests_requester ON public.collaboration_requests(requester_id);

-- ============================================
-- PART 3: ADVANCED SOCIAL FEATURES
-- ============================================

-- 9. POST SHARES
CREATE TABLE IF NOT EXISTS public.post_shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  share_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_post_shares_post ON public.post_shares(post_id);
CREATE INDEX IF NOT EXISTS idx_post_shares_user ON public.post_shares(user_id);

-- 10. POST MENTIONS
CREATE TABLE IF NOT EXISTS public.post_mentions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  mentioned_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(post_id, mentioned_user_id)
);

CREATE INDEX IF NOT EXISTS idx_post_mentions_user ON public.post_mentions(mentioned_user_id);

-- 11. HASHTAGS
CREATE TABLE IF NOT EXISTS public.hashtags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  usage_count INT DEFAULT 1,
  trending_score DECIMAL(10,2) DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_used_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_hashtags_name ON public.hashtags(name);
CREATE INDEX IF NOT EXISTS idx_hashtags_trending ON public.hashtags(trending_score DESC);

-- 12. POST HASHTAG RELATIONS
CREATE TABLE IF NOT EXISTS public.post_hashtags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  hashtag_id UUID NOT NULL REFERENCES public.hashtags(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(post_id, hashtag_id)
);

CREATE INDEX IF NOT EXISTS idx_post_hashtags_post ON public.post_hashtags(post_id);
CREATE INDEX IF NOT EXISTS idx_post_hashtags_hashtag ON public.post_hashtags(hashtag_id);

-- ============================================
-- PART 4: PROFESSIONAL FEATURES
-- ============================================

-- 13. WORK EXPERIENCE
CREATE TABLE IF NOT EXISTS public.work_experience (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  position TEXT NOT NULL,
  description TEXT,
  start_date DATE NOT NULL,
  end_date DATE,
  is_current BOOLEAN DEFAULT false,
  location TEXT,
  company_logo TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_work_experience_user ON public.work_experience(user_id, start_date DESC);

-- 14. EDUCATION
CREATE TABLE IF NOT EXISTS public.user_education (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  institution TEXT NOT NULL,
  degree TEXT NOT NULL,
  field_of_study TEXT,
  start_date DATE,
  end_date DATE,
  grade TEXT,
  activities TEXT,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_education_user ON public.user_education(user_id);

-- 15. CERTIFICATIONS
CREATE TABLE IF NOT EXISTS public.user_certifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  issuing_organization TEXT NOT NULL,
  issue_date DATE,
  expiry_date DATE,
  credential_id TEXT,
  credential_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_certifications_user ON public.user_certifications(user_id);

-- 16. ACHIEVEMENTS/AWARDS
CREATE TABLE IF NOT EXISTS public.achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  issuer TEXT,
  date_received DATE,
  icon TEXT,
  badge_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_achievements_user ON public.achievements(user_id);

-- 17. SKILLS WITH PROFICIENCY
CREATE TABLE IF NOT EXISTS public.user_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  skill_name TEXT NOT NULL,
  proficiency_level TEXT CHECK (proficiency_level IN ('beginner', 'intermediate', 'advanced', 'expert')) DEFAULT 'intermediate',
  years_of_experience DECIMAL(3,1),
  endorsement_count INT DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, skill_name)
);

CREATE INDEX IF NOT EXISTS idx_user_skills_user ON public.user_skills(user_id);
CREATE INDEX IF NOT EXISTS idx_user_skills_name ON public.user_skills(skill_name);

-- ============================================
-- PART 5: PROJECT ENHANCEMENTS
-- ============================================

-- Add more columns to portfolio_projects
ALTER TABLE public.portfolio_projects
  ADD COLUMN IF NOT EXISTS featured BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS client_name TEXT,
  ADD COLUMN IF NOT EXISTS project_type TEXT,
  ADD COLUMN IF NOT EXISTS duration TEXT,
  ADD COLUMN IF NOT EXISTS team_size INT,
  ADD COLUMN IF NOT EXISTS role TEXT,
  ADD COLUMN IF NOT EXISTS technologies TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS github_url TEXT,
  ADD COLUMN IF NOT EXISTS live_url TEXT,
  ADD COLUMN IF NOT EXISTS case_study_url TEXT,
  ADD COLUMN IF NOT EXISTS views_count INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS likes_count INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS status TEXT CHECK (status IN ('completed', 'in_progress', 'archived')) DEFAULT 'completed';

-- 18. PROJECT LIKES
CREATE TABLE IF NOT EXISTS public.project_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.portfolio_projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(project_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_project_likes_project ON public.project_likes(project_id);
CREATE INDEX IF NOT EXISTS idx_project_likes_user ON public.project_likes(user_id);

-- 19. PROJECT COMMENTS
CREATE TABLE IF NOT EXISTS public.project_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.portfolio_projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  parent_comment_id UUID REFERENCES public.project_comments(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_project_comments_project ON public.project_comments(project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_project_comments_user ON public.project_comments(user_id);

-- 20. PROJECT COLLABORATORS
CREATE TABLE IF NOT EXISTS public.project_collaborators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.portfolio_projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT,
  contribution TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(project_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_project_collaborators_project ON public.project_collaborators(project_id);
CREATE INDEX IF NOT EXISTS idx_project_collaborators_user ON public.project_collaborators(user_id);

-- ============================================
-- PART 6: MESSAGING ENHANCEMENTS
-- ============================================

-- Add more columns to messages
ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS message_type TEXT CHECK (message_type IN ('text', 'image', 'file', 'voice', 'video')) DEFAULT 'text',
  ADD COLUMN IF NOT EXISTS attachment_url TEXT,
  ADD COLUMN IF NOT EXISTS attachment_type TEXT,
  ADD COLUMN IF NOT EXISTS attachment_size BIGINT,
  ADD COLUMN IF NOT EXISTS is_edited BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS edited_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS reply_to_message_id UUID REFERENCES public.messages(id);

-- 21. MESSAGE REACTIONS
CREATE TABLE IF NOT EXISTS public.message_reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reaction TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(message_id, user_id, reaction)
);

CREATE INDEX IF NOT EXISTS idx_message_reactions_message ON public.message_reactions(message_id);

-- 22. GROUP CHATS
CREATE TABLE IF NOT EXISTS public.group_chats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  avatar_url TEXT,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 23. GROUP CHAT MEMBERS
CREATE TABLE IF NOT EXISTS public.group_chat_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.group_chats(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT CHECK (role IN ('admin', 'member')) DEFAULT 'member',
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(group_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_group_chat_members_group ON public.group_chat_members(group_id);
CREATE INDEX IF NOT EXISTS idx_group_chat_members_user ON public.group_chat_members(user_id);

-- 24. GROUP MESSAGES
CREATE TABLE IF NOT EXISTS public.group_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.group_chats(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  message_type TEXT CHECK (message_type IN ('text', 'image', 'file')) DEFAULT 'text',
  attachment_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_group_messages_group ON public.group_messages(group_id, created_at DESC);

-- ============================================
-- PART 7: SEARCH & DISCOVERY
-- ============================================

-- 25. SAVED SEARCHES
CREATE TABLE IF NOT EXISTS public.saved_searches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  search_query TEXT NOT NULL,
  search_filters JSONB,
  name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_saved_searches_user ON public.saved_searches(user_id);

-- 26. BLOCKED USERS
CREATE TABLE IF NOT EXISTS public.blocked_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blocker_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(blocker_id, blocked_id)
);

CREATE INDEX IF NOT EXISTS idx_blocked_users_blocker ON public.blocked_users(blocker_id);

-- 27. REPORTED CONTENT
CREATE TABLE IF NOT EXISTS public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reported_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  reported_post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE,
  reported_project_id UUID REFERENCES public.portfolio_projects(id) ON DELETE CASCADE,
  report_type TEXT NOT NULL CHECK (report_type IN ('spam', 'harassment', 'inappropriate', 'copyright', 'other')),
  description TEXT,
  status TEXT CHECK (status IN ('pending', 'reviewed', 'resolved', 'dismissed')) DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reports_status ON public.reports(status, created_at DESC);

-- ============================================
-- PART 8: PERFORMANCE INDEXES
-- ============================================

-- Enable pg_trgm extension FIRST for fuzzy search
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Optimize search queries
CREATE INDEX IF NOT EXISTS idx_profiles_skills_gin ON public.profiles USING GIN (skills);
CREATE INDEX IF NOT EXISTS idx_profiles_location ON public.profiles(location) WHERE location IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_profiles_availability ON public.profiles(availability) WHERE availability = 'available';
CREATE INDEX IF NOT EXISTS idx_profiles_hourly_rate ON public.profiles(hourly_rate) WHERE hourly_rate IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_profiles_work_style ON public.profiles(work_style);
CREATE INDEX IF NOT EXISTS idx_profiles_verified ON public.profiles(is_verified) WHERE is_verified = true;
CREATE INDEX IF NOT EXISTS idx_posts_tags_gin ON public.posts USING GIN (tags);
CREATE INDEX IF NOT EXISTS idx_portfolio_tags_gin ON public.portfolio_projects USING GIN (tags);

-- Optimize timeline queries
CREATE INDEX IF NOT EXISTS idx_posts_user_created ON public.posts(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comments_post_created ON public.comments(post_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_likes_post ON public.likes(post_id);
CREATE INDEX IF NOT EXISTS idx_messages_receiver_created ON public.messages(receiver_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_sender_created ON public.messages(sender_id, created_at DESC);

-- Full-text search indexes (requires pg_trgm extension above)
CREATE INDEX IF NOT EXISTS idx_profiles_name_trgm ON public.profiles USING gin(name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_profiles_title_trgm ON public.profiles USING gin(title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_posts_content_trgm ON public.posts USING gin(content gin_trgm_ops);

-- ============================================
-- PART 9: ROW LEVEL SECURITY POLICIES
-- ============================================

-- Enable RLS on all new tables
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.endorsements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collaboration_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_shares ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_mentions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hashtags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_hashtags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_experience ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_education ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_collaborators ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_chat_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_searches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blocked_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

-- Notifications Policies
CREATE POLICY "Users can view their own notifications" ON public.notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "System can create notifications" ON public.notifications FOR INSERT WITH CHECK (true);
CREATE POLICY "Users can update their own notifications" ON public.notifications FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own notifications" ON public.notifications FOR DELETE USING (auth.uid() = user_id);

-- Profile Views Policies
CREATE POLICY "Users can view who viewed their profile" ON public.profile_views FOR SELECT USING (auth.uid() = profile_user_id OR auth.uid() = viewer_user_id);
CREATE POLICY "Authenticated users can create profile views" ON public.profile_views FOR INSERT WITH CHECK (auth.uid() = viewer_user_id);

-- Endorsements Policies
CREATE POLICY "Anyone can view endorsements" ON public.endorsements FOR SELECT USING (true);
CREATE POLICY "Authenticated users can create endorsements" ON public.endorsements FOR INSERT WITH CHECK (auth.uid() = endorsed_by_user_id);
CREATE POLICY "Users can delete their own endorsements" ON public.endorsements FOR DELETE USING (auth.uid() = endorsed_by_user_id);

-- Recommendations Policies
CREATE POLICY "Anyone can view visible recommendations" ON public.recommendations FOR SELECT USING (visible = true OR auth.uid() = user_id);
CREATE POLICY "Authenticated users can create recommendations" ON public.recommendations FOR INSERT WITH CHECK (auth.uid() = recommended_by_user_id);
CREATE POLICY "Users can update recommendations they wrote or received" ON public.recommendations FOR UPDATE USING (auth.uid() = recommended_by_user_id OR auth.uid() = user_id);

-- User Stats Policies
CREATE POLICY "Anyone can view user stats" ON public.user_stats FOR SELECT USING (true);
CREATE POLICY "System can manage stats" ON public.user_stats FOR ALL USING (true);

-- Saved Posts Policies
CREATE POLICY "Users can view their saved posts" ON public.saved_posts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can save posts" ON public.saved_posts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can unsave posts" ON public.saved_posts FOR DELETE USING (auth.uid() = user_id);

-- User Activity Policies
CREATE POLICY "Users can view their own activity" ON public.user_activity FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "System can create activity logs" ON public.user_activity FOR INSERT WITH CHECK (true);

-- Collaboration Requests Policies
CREATE POLICY "Users can view their collaboration requests" ON public.collaboration_requests FOR SELECT USING (auth.uid() = requester_id OR auth.uid() = receiver_id);
CREATE POLICY "Users can create collaboration requests" ON public.collaboration_requests FOR INSERT WITH CHECK (auth.uid() = requester_id);
CREATE POLICY "Users can update requests they're part of" ON public.collaboration_requests FOR UPDATE USING (auth.uid() = requester_id OR auth.uid() = receiver_id);

-- Post Shares Policies
CREATE POLICY "Anyone can view post shares" ON public.post_shares FOR SELECT USING (true);
CREATE POLICY "Authenticated users can share posts" ON public.post_shares FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Post Mentions Policies
CREATE POLICY "Anyone can view mentions" ON public.post_mentions FOR SELECT USING (true);
CREATE POLICY "System can create mentions" ON public.post_mentions FOR INSERT WITH CHECK (true);

-- Hashtags Policies
CREATE POLICY "Anyone can view hashtags" ON public.hashtags FOR SELECT USING (true);
CREATE POLICY "System can manage hashtags" ON public.hashtags FOR ALL USING (true);

-- Post Hashtags Policies
CREATE POLICY "Anyone can view post hashtags" ON public.post_hashtags FOR SELECT USING (true);
CREATE POLICY "System can manage post hashtags" ON public.post_hashtags FOR ALL USING (true);

-- Work Experience Policies
CREATE POLICY "Anyone can view work experience" ON public.work_experience FOR SELECT USING (true);
CREATE POLICY "Users can manage their own work experience" ON public.work_experience FOR ALL USING (auth.uid() = user_id);

-- Education Policies
CREATE POLICY "Anyone can view education" ON public.user_education FOR SELECT USING (true);
CREATE POLICY "Users can manage their own education" ON public.user_education FOR ALL USING (auth.uid() = user_id);

-- Certifications Policies
CREATE POLICY "Anyone can view certifications" ON public.user_certifications FOR SELECT USING (true);
CREATE POLICY "Users can manage their own certifications" ON public.user_certifications FOR ALL USING (auth.uid() = user_id);

-- Achievements Policies
CREATE POLICY "Anyone can view achievements" ON public.achievements FOR SELECT USING (true);
CREATE POLICY "System can manage achievements" ON public.achievements FOR ALL USING (true);

-- User Skills Policies
CREATE POLICY "Anyone can view user skills" ON public.user_skills FOR SELECT USING (true);
CREATE POLICY "Users can manage their own skills" ON public.user_skills FOR ALL USING (auth.uid() = user_id);

-- Project Likes Policies
CREATE POLICY "Anyone can view project likes" ON public.project_likes FOR SELECT USING (true);
CREATE POLICY "Authenticated users can like projects" ON public.project_likes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can unlike projects" ON public.project_likes FOR DELETE USING (auth.uid() = user_id);

-- Project Comments Policies
CREATE POLICY "Anyone can view project comments" ON public.project_comments FOR SELECT USING (true);
CREATE POLICY "Authenticated users can comment on projects" ON public.project_comments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own comments" ON public.project_comments FOR DELETE USING (auth.uid() = user_id);

-- Project Collaborators Policies
CREATE POLICY "Anyone can view project collaborators" ON public.project_collaborators FOR SELECT USING (true);
CREATE POLICY "Project owners can manage collaborators" ON public.project_collaborators FOR ALL USING (EXISTS (SELECT 1 FROM public.portfolio_projects WHERE id = project_id AND user_id = auth.uid()));

-- Message Reactions Policies
CREATE POLICY "Users can view reactions on their messages" ON public.message_reactions FOR SELECT USING (EXISTS (SELECT 1 FROM public.messages WHERE id = message_id AND (sender_id = auth.uid() OR receiver_id = auth.uid())));
CREATE POLICY "Users can add reactions" ON public.message_reactions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can remove their reactions" ON public.message_reactions FOR DELETE USING (auth.uid() = user_id);

-- Group Chats Policies
CREATE POLICY "Members can view their groups" ON public.group_chats FOR SELECT USING (EXISTS (SELECT 1 FROM public.group_chat_members WHERE group_id = id AND user_id = auth.uid()));
CREATE POLICY "Authenticated users can create groups" ON public.group_chats FOR INSERT WITH CHECK (auth.uid() = created_by);
CREATE POLICY "Admins can update groups" ON public.group_chats FOR UPDATE USING (EXISTS (SELECT 1 FROM public.group_chat_members WHERE group_id = id AND user_id = auth.uid() AND role = 'admin'));

-- Group Chat Members Policies
CREATE POLICY "Members can view group members" ON public.group_chat_members FOR SELECT USING (EXISTS (SELECT 1 FROM public.group_chat_members gm WHERE gm.group_id = group_id AND gm.user_id = auth.uid()));
CREATE POLICY "Admins can add members" ON public.group_chat_members FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM public.group_chat_members WHERE group_id = group_chat_members.group_id AND user_id = auth.uid() AND role = 'admin'));
CREATE POLICY "Members can leave groups" ON public.group_chat_members FOR DELETE USING (auth.uid() = user_id);

-- Group Messages Policies
CREATE POLICY "Members can view group messages" ON public.group_messages FOR SELECT USING (EXISTS (SELECT 1 FROM public.group_chat_members WHERE group_id = group_messages.group_id AND user_id = auth.uid()));
CREATE POLICY "Members can send group messages" ON public.group_messages FOR INSERT WITH CHECK (auth.uid() = sender_id);

-- Saved Searches Policies
CREATE POLICY "Users can view their saved searches" ON public.saved_searches FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create saved searches" ON public.saved_searches FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their saved searches" ON public.saved_searches FOR DELETE USING (auth.uid() = user_id);

-- Blocked Users Policies
CREATE POLICY "Users can view their blocked list" ON public.blocked_users FOR SELECT USING (auth.uid() = blocker_id);
CREATE POLICY "Users can block other users" ON public.blocked_users FOR INSERT WITH CHECK (auth.uid() = blocker_id);
CREATE POLICY "Users can unblock users" ON public.blocked_users FOR DELETE USING (auth.uid() = blocker_id);

-- Reports Policies
CREATE POLICY "Users can view their own reports" ON public.reports FOR SELECT USING (auth.uid() = reporter_id);
CREATE POLICY "Authenticated users can create reports" ON public.reports FOR INSERT WITH CHECK (auth.uid() = reporter_id);

-- ============================================
-- PART 10: HELPER FUNCTIONS
-- ============================================

-- Function to create notification
CREATE OR REPLACE FUNCTION public.create_notification(
  p_user_id UUID,
  p_type TEXT,
  p_title TEXT,
  p_message TEXT,
  p_link TEXT DEFAULT NULL,
  p_from_user_id UUID DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  notification_id UUID;
BEGIN
  INSERT INTO public.notifications (user_id, type, title, message, link, from_user_id)
  VALUES (p_user_id, p_type, p_title, p_message, p_link, p_from_user_id)
  RETURNING id INTO notification_id;
  
  RETURN notification_id;
END;
$$;

-- Function to update user stats
CREATE OR REPLACE FUNCTION public.update_user_stats(p_user_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_stats (
    user_id, 
    profile_views_count, 
    post_likes_count, 
    post_comments_count, 
    connections_count, 
    projects_count,
    endorsements_received,
    recommendations_received
  )
  VALUES (
    p_user_id,
    (SELECT COUNT(*) FROM public.profile_views WHERE profile_user_id = p_user_id),
    (SELECT COUNT(*) FROM public.likes l JOIN public.posts p ON l.post_id = p.id WHERE p.user_id = p_user_id),
    (SELECT COUNT(*) FROM public.comments c JOIN public.posts p ON c.post_id = p.id WHERE p.user_id = p_user_id),
    (SELECT COUNT(*) FROM public.connections WHERE (requester_id = p_user_id OR receiver_id = p_user_id) AND status = 'accepted'),
    (SELECT COUNT(*) FROM public.portfolio_projects WHERE user_id = p_user_id),
    (SELECT COUNT(*) FROM public.endorsements WHERE user_id = p_user_id),
    (SELECT COUNT(*) FROM public.recommendations WHERE user_id = p_user_id AND visible = true)
  )
  ON CONFLICT (user_id) DO UPDATE SET
    profile_views_count = EXCLUDED.profile_views_count,
    post_likes_count = EXCLUDED.post_likes_count,
    post_comments_count = EXCLUDED.post_comments_count,
    connections_count = EXCLUDED.connections_count,
    projects_count = EXCLUDED.projects_count,
    endorsements_received = EXCLUDED.endorsements_received,
    recommendations_received = EXCLUDED.recommendations_received,
    last_updated = NOW();
END;
$$;

-- Function to track profile view
CREATE OR REPLACE FUNCTION public.track_profile_view(p_profile_user_id UUID, p_viewer_user_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Don't track if viewing own profile
  IF p_profile_user_id = p_viewer_user_id THEN
    RETURN;
  END IF;
  
  -- Insert profile view
  INSERT INTO public.profile_views (profile_user_id, viewer_user_id)
  VALUES (p_profile_user_id, p_viewer_user_id);
  
  -- Update profile views count in user_stats
  UPDATE public.user_stats
  SET profile_views_count = profile_views_count + 1
  WHERE user_id = p_profile_user_id;
  
  -- Create notification (only once per day)
  IF NOT EXISTS (
    SELECT 1 FROM public.notifications 
    WHERE user_id = p_profile_user_id 
      AND from_user_id = p_viewer_user_id 
      AND type = 'profile_view'
      AND created_at > NOW() - INTERVAL '24 hours'
  ) THEN
    PERFORM create_notification(
      p_profile_user_id,
      'profile_view',
      'Profile View',
      (SELECT name FROM public.profiles WHERE user_id = p_viewer_user_id) || ' viewed your profile',
      '/profile/' || p_viewer_user_id,
      p_viewer_user_id
    );
  END IF;
END;
$$;

-- Function to handle hashtags
CREATE OR REPLACE FUNCTION public.process_hashtags(p_post_id UUID, p_content TEXT)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  hashtag_match TEXT;
  hashtag_name TEXT;
  hashtag_id UUID;
BEGIN
  -- Extract hashtags from content (simple regex for #word)
  FOR hashtag_match IN 
    SELECT unnest(regexp_matches(p_content, '#(\w+)', 'g'))
  LOOP
    hashtag_name := lower(hashtag_match);
    
    -- Insert or update hashtag
    INSERT INTO public.hashtags (name, usage_count, last_used_at)
    VALUES (hashtag_name, 1, NOW())
    ON CONFLICT (name) DO UPDATE SET
      usage_count = public.hashtags.usage_count + 1,
      last_used_at = NOW()
    RETURNING id INTO hashtag_id;
    
    -- Link hashtag to post
    INSERT INTO public.post_hashtags (post_id, hashtag_id)
    VALUES (p_post_id, hashtag_id)
    ON CONFLICT DO NOTHING;
  END LOOP;
END;
$$;

-- ============================================
-- PART 11: AUTOMATIC TRIGGERS
-- ============================================

-- Trigger: Notify when someone likes a post
CREATE OR REPLACE FUNCTION notify_post_liked()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  post_author UUID;
  liker_name TEXT;
BEGIN
  SELECT user_id INTO post_author FROM public.posts WHERE id = NEW.post_id;
  
  IF post_author = NEW.user_id THEN
    RETURN NEW;
  END IF;
  
  SELECT name INTO liker_name FROM public.profiles WHERE user_id = NEW.user_id;
  
  PERFORM create_notification(
    post_author,
    'like',
    'New Like',
    liker_name || ' liked your post',
    '/feed',
    NEW.user_id
  );
  
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_post_liked ON public.likes;
CREATE TRIGGER on_post_liked
  AFTER INSERT ON public.likes
  FOR EACH ROW EXECUTE FUNCTION notify_post_liked();

-- Trigger: Notify when someone comments on a post
CREATE OR REPLACE FUNCTION notify_post_commented()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  post_author UUID;
  commenter_name TEXT;
BEGIN
  SELECT user_id INTO post_author FROM public.posts WHERE id = NEW.post_id;
  
  IF post_author = NEW.user_id THEN
    RETURN NEW;
  END IF;
  
  SELECT name INTO commenter_name FROM public.profiles WHERE user_id = NEW.user_id;
  
  PERFORM create_notification(
    post_author,
    'comment',
    'New Comment',
    commenter_name || ' commented on your post',
    '/feed',
    NEW.user_id
  );
  
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_post_commented ON public.comments;
CREATE TRIGGER on_post_commented
  AFTER INSERT ON public.comments
  FOR EACH ROW EXECUTE FUNCTION notify_post_commented();

-- Trigger: Notify when someone sends connection request
CREATE OR REPLACE FUNCTION notify_connection_request()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  requester_name TEXT;
BEGIN
  IF NEW.status = 'pending' AND TG_OP = 'INSERT' THEN
    SELECT name INTO requester_name FROM public.profiles WHERE user_id = NEW.requester_id;
    
    PERFORM create_notification(
      NEW.receiver_id,
      'connection_request',
      'New Connection Request',
      requester_name || ' wants to connect with you',
      '/requests',
      NEW.requester_id
    );
  END IF;
  
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_connection_request ON public.connections;
CREATE TRIGGER on_connection_request
  AFTER INSERT ON public.connections
  FOR EACH ROW EXECUTE FUNCTION notify_connection_request();

-- Trigger: Notify when connection is accepted
CREATE OR REPLACE FUNCTION notify_connection_accepted()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  accepter_name TEXT;
BEGIN
  IF OLD.status = 'pending' AND NEW.status = 'accepted' THEN
    SELECT name INTO accepter_name FROM public.profiles WHERE user_id = NEW.receiver_id;
    
    PERFORM create_notification(
      NEW.requester_id,
      'connection_accepted',
      'Connection Accepted',
      accepter_name || ' accepted your connection request',
      '/network',
      NEW.receiver_id
    );
  END IF;
  
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_connection_accepted ON public.connections;
CREATE TRIGGER on_connection_accepted
  AFTER UPDATE ON public.connections
  FOR EACH ROW EXECUTE FUNCTION notify_connection_accepted();

-- Trigger: Process hashtags when post is created
CREATE OR REPLACE FUNCTION trigger_process_hashtags()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM process_hashtags(NEW.id, NEW.content);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_post_created_process_hashtags ON public.posts;
CREATE TRIGGER on_post_created_process_hashtags
  AFTER INSERT ON public.posts
  FOR EACH ROW EXECUTE FUNCTION trigger_process_hashtags();

-- Trigger: Update project likes count
CREATE OR REPLACE FUNCTION update_project_likes_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.portfolio_projects
    SET likes_count = likes_count + 1
    WHERE id = NEW.project_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.portfolio_projects
    SET likes_count = GREATEST(likes_count - 1, 0)
    WHERE id = OLD.project_id;
  END IF;
  
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS on_project_like_change ON public.project_likes;
CREATE TRIGGER on_project_like_change
  AFTER INSERT OR DELETE ON public.project_likes
  FOR EACH ROW EXECUTE FUNCTION update_project_likes_count();

-- ============================================
-- SUCCESS! 🎉
-- All ultimate professional features added!
-- Your app now has 27+ new tables and features!
-- ============================================
