-- ============================================
-- FIX FOREIGN KEY RELATIONSHIPS
-- This migration fixes the foreign key references in connections table
-- ============================================

-- Step 1: Drop existing foreign key constraints on connections table
ALTER TABLE public.connections 
DROP CONSTRAINT IF EXISTS connections_requester_id_fkey;

ALTER TABLE public.connections 
DROP CONSTRAINT IF EXISTS connections_receiver_id_fkey;

-- Step 2: Add proper foreign key constraints that reference profiles.user_id
-- This allows Supabase to properly join with profiles table in queries
ALTER TABLE public.connections 
ADD CONSTRAINT connections_requester_id_fkey 
FOREIGN KEY (requester_id) 
REFERENCES public.profiles(user_id) 
ON DELETE CASCADE;

ALTER TABLE public.connections 
ADD CONSTRAINT connections_receiver_id_fkey 
FOREIGN KEY (receiver_id) 
REFERENCES public.profiles(user_id) 
ON DELETE CASCADE;

-- Step 3: Do the same for bookmarks table
ALTER TABLE public.bookmarks 
DROP CONSTRAINT IF EXISTS bookmarks_user_id_fkey;

ALTER TABLE public.bookmarks 
DROP CONSTRAINT IF EXISTS bookmarks_bookmarked_user_id_fkey;

ALTER TABLE public.bookmarks 
ADD CONSTRAINT bookmarks_user_id_fkey 
FOREIGN KEY (user_id) 
REFERENCES public.profiles(user_id) 
ON DELETE CASCADE;

ALTER TABLE public.bookmarks 
ADD CONSTRAINT bookmarks_bookmarked_user_id_fkey 
FOREIGN KEY (bookmarked_user_id) 
REFERENCES public.profiles(user_id) 
ON DELETE CASCADE;

-- Step 4: Add missing UPDATE policy for storage (for avatar uploads with upsert)
CREATE POLICY "Users can update their own files in post-images" 
  ON storage.objects FOR UPDATE 
  USING (bucket_id = 'post-images' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Step 5: Add missing columns to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS work_style TEXT,
ADD COLUMN IF NOT EXISTS availability TEXT,
ADD COLUMN IF NOT EXISTS hourly_rate NUMERIC,
ADD COLUMN IF NOT EXISTS is_available_for_hire BOOLEAN DEFAULT false;

-- ============================================
-- VERIFICATION QUERY
-- Run this to verify the changes worked:
-- SELECT * FROM pg_constraint WHERE conname LIKE '%connections%' OR conname LIKE '%bookmarks%';
-- ============================================
