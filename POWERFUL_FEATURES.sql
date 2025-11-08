-- ============================================
-- POWERFUL PROFESSIONAL FEATURES UPGRADE
-- Add these amazing features to your app!
-- ============================================

-- 1. NOTIFICATIONS SYSTEM
-- Real-time notifications for all important actions
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('like', 'comment', 'connection_request', 'connection_accepted', 'message', 'endorsement', 'profile_view')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  link TEXT,
  from_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX idx_notifications_read ON public.notifications(read);
CREATE INDEX idx_notifications_created_at ON public.notifications(created_at DESC);

-- 2. PROFILE VIEWS TRACKING
-- See who viewed your profile
CREATE TABLE IF NOT EXISTS public.profile_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  viewer_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  viewed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(profile_user_id, viewer_user_id, viewed_at)
);

CREATE INDEX idx_profile_views_profile ON public.profile_views(profile_user_id);
CREATE INDEX idx_profile_views_viewer ON public.profile_views(viewer_user_id);

-- 3. SKILL ENDORSEMENTS
-- Users can endorse each other's skills
CREATE TABLE IF NOT EXISTS public.endorsements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endorsed_by_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  skill TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, endorsed_by_user_id, skill)
);

CREATE INDEX idx_endorsements_user ON public.endorsements(user_id);
CREATE INDEX idx_endorsements_skill ON public.endorsements(skill);

-- 4. RECOMMENDATIONS/TESTIMONIALS
-- Professional recommendations from connections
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

CREATE INDEX idx_recommendations_user ON public.recommendations(user_id);

-- 5. ANALYTICS/STATS
-- Track user engagement and profile performance
CREATE TABLE IF NOT EXISTS public.user_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  profile_views_count INT DEFAULT 0,
  post_likes_count INT DEFAULT 0,
  post_comments_count INT DEFAULT 0,
  connections_count INT DEFAULT 0,
  projects_count INT DEFAULT 0,
  last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. SAVED POSTS (Like bookmarks but for posts)
CREATE TABLE IF NOT EXISTS public.saved_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, post_id)
);

CREATE INDEX idx_saved_posts_user ON public.saved_posts(user_id);

-- 7. USER ACTIVITY LOG (For "Who's Active" feature)
CREATE TABLE IF NOT EXISTS public.user_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  activity_type TEXT NOT NULL,
  activity_data JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_user_activity_user ON public.user_activity(user_id);
CREATE INDEX idx_user_activity_created ON public.user_activity(created_at DESC);

-- 8. COLLABORATION REQUESTS
-- Users can request to collaborate on projects
CREATE TABLE IF NOT EXISTS public.collaboration_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.portfolio_projects(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'accepted', 'rejected')) DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_collab_requests_receiver ON public.collaboration_requests(receiver_id);
CREATE INDEX idx_collab_requests_status ON public.collaboration_requests(status);

-- ============================================
-- ROW LEVEL SECURITY POLICIES
-- ============================================

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.endorsements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collaboration_requests ENABLE ROW LEVEL SECURITY;

-- Notifications Policies
CREATE POLICY "Users can view their own notifications"
  ON public.notifications FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "System can create notifications"
  ON public.notifications FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can update their own notifications"
  ON public.notifications FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own notifications"
  ON public.notifications FOR DELETE
  USING (auth.uid() = user_id);

-- Profile Views Policies
CREATE POLICY "Users can view who viewed their profile"
  ON public.profile_views FOR SELECT
  USING (auth.uid() = profile_user_id OR auth.uid() = viewer_user_id);

CREATE POLICY "Authenticated users can create profile views"
  ON public.profile_views FOR INSERT
  WITH CHECK (auth.uid() = viewer_user_id);

-- Endorsements Policies
CREATE POLICY "Anyone can view endorsements"
  ON public.endorsements FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can create endorsements"
  ON public.endorsements FOR INSERT
  WITH CHECK (auth.uid() = endorsed_by_user_id);

CREATE POLICY "Users can delete their own endorsements"
  ON public.endorsements FOR DELETE
  USING (auth.uid() = endorsed_by_user_id);

-- Recommendations Policies
CREATE POLICY "Anyone can view visible recommendations"
  ON public.recommendations FOR SELECT
  USING (visible = true OR auth.uid() = user_id);

CREATE POLICY "Authenticated users can create recommendations"
  ON public.recommendations FOR INSERT
  WITH CHECK (auth.uid() = recommended_by_user_id);

CREATE POLICY "Users can update recommendations they wrote"
  ON public.recommendations FOR UPDATE
  USING (auth.uid() = recommended_by_user_id OR auth.uid() = user_id);

-- User Stats Policies
CREATE POLICY "Anyone can view user stats"
  ON public.user_stats FOR SELECT
  USING (true);

CREATE POLICY "System can manage stats"
  ON public.user_stats FOR ALL
  USING (true);

-- Saved Posts Policies
CREATE POLICY "Users can view their saved posts"
  ON public.saved_posts FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can save posts"
  ON public.saved_posts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unsave posts"
  ON public.saved_posts FOR DELETE
  USING (auth.uid() = user_id);

-- User Activity Policies
CREATE POLICY "Users can view their own activity"
  ON public.user_activity FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "System can create activity logs"
  ON public.user_activity FOR INSERT
  WITH CHECK (true);

-- Collaboration Requests Policies
CREATE POLICY "Users can view their collaboration requests"
  ON public.collaboration_requests FOR SELECT
  USING (auth.uid() = requester_id OR auth.uid() = receiver_id);

CREATE POLICY "Users can create collaboration requests"
  ON public.collaboration_requests FOR INSERT
  WITH CHECK (auth.uid() = requester_id);

CREATE POLICY "Users can update requests they're part of"
  ON public.collaboration_requests FOR UPDATE
  USING (auth.uid() = requester_id OR auth.uid() = receiver_id);

-- ============================================
-- HELPER FUNCTIONS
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
  INSERT INTO public.user_stats (user_id, profile_views_count, post_likes_count, post_comments_count, connections_count, projects_count)
  VALUES (
    p_user_id,
    (SELECT COUNT(*) FROM public.profile_views WHERE profile_user_id = p_user_id),
    (SELECT COUNT(*) FROM public.likes l JOIN public.posts p ON l.post_id = p.id WHERE p.user_id = p_user_id),
    (SELECT COUNT(*) FROM public.comments c JOIN public.posts p ON c.post_id = p.id WHERE p.user_id = p_user_id),
    (SELECT COUNT(*) FROM public.connections WHERE (requester_id = p_user_id OR receiver_id = p_user_id) AND status = 'accepted'),
    (SELECT COUNT(*) FROM public.portfolio_projects WHERE user_id = p_user_id)
  )
  ON CONFLICT (user_id) DO UPDATE SET
    profile_views_count = EXCLUDED.profile_views_count,
    post_likes_count = EXCLUDED.post_likes_count,
    post_comments_count = EXCLUDED.post_comments_count,
    connections_count = EXCLUDED.connections_count,
    projects_count = EXCLUDED.projects_count,
    last_updated = NOW();
END;
$$;

-- ============================================
-- TRIGGERS FOR AUTO NOTIFICATIONS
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
  -- Get post author
  SELECT user_id INTO post_author FROM public.posts WHERE id = NEW.post_id;
  
  -- Don't notify if user liked their own post
  IF post_author = NEW.user_id THEN
    RETURN NEW;
  END IF;
  
  -- Get liker name
  SELECT name INTO liker_name FROM public.profiles WHERE user_id = NEW.user_id;
  
  -- Create notification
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
  -- Get post author
  SELECT user_id INTO post_author FROM public.posts WHERE id = NEW.post_id;
  
  -- Don't notify if user commented on their own post
  IF post_author = NEW.user_id THEN
    RETURN NEW;
  END IF;
  
  -- Get commenter name
  SELECT name INTO commenter_name FROM public.profiles WHERE user_id = NEW.user_id;
  
  -- Create notification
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
    -- Get requester name
    SELECT name INTO requester_name FROM public.profiles WHERE user_id = NEW.requester_id;
    
    -- Create notification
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
    -- Get accepter name
    SELECT name INTO accepter_name FROM public.profiles WHERE user_id = NEW.receiver_id;
    
    -- Create notification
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

CREATE TRIGGER on_connection_accepted
  AFTER UPDATE ON public.connections
  FOR EACH ROW EXECUTE FUNCTION notify_connection_accepted();

-- ============================================
-- ADDITIONAL INDEXES FOR PERFORMANCE
-- ============================================

-- Optimize search queries
CREATE INDEX IF NOT EXISTS idx_profiles_skills ON public.profiles USING GIN (skills);
CREATE INDEX IF NOT EXISTS idx_profiles_location ON public.profiles(location);
CREATE INDEX IF NOT EXISTS idx_profiles_availability ON public.profiles(availability);
CREATE INDEX IF NOT EXISTS idx_profiles_hourly_rate ON public.profiles(hourly_rate);
CREATE INDEX IF NOT EXISTS idx_posts_tags ON public.posts USING GIN (tags);
CREATE INDEX IF NOT EXISTS idx_portfolio_tags ON public.portfolio_projects USING GIN (tags);

-- Optimize timeline queries
CREATE INDEX IF NOT EXISTS idx_posts_user_created ON public.posts(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_receiver_created ON public.messages(receiver_id, created_at DESC);

-- ============================================
-- SUCCESS!
-- All powerful professional features added!
-- ============================================
