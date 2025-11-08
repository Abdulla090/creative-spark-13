-- COPY THIS ENTIRE BLOCK AND RUN IN SUPABASE SQL EDITOR
-- Go to: https://app.supabase.com → SQL Editor → New Query → Paste & Run

-- Fix Connections
ALTER TABLE public.connections DROP CONSTRAINT IF EXISTS connections_requester_id_fkey, DROP CONSTRAINT IF EXISTS connections_receiver_id_fkey;
ALTER TABLE public.connections ADD CONSTRAINT connections_requester_id_fkey FOREIGN KEY (requester_id) REFERENCES public.profiles(user_id) ON DELETE CASCADE, ADD CONSTRAINT connections_receiver_id_fkey FOREIGN KEY (receiver_id) REFERENCES public.profiles(user_id) ON DELETE CASCADE;

-- Fix Bookmarks
ALTER TABLE public.bookmarks DROP CONSTRAINT IF EXISTS bookmarks_user_id_fkey, DROP CONSTRAINT IF EXISTS bookmarks_bookmarked_user_id_fkey;
ALTER TABLE public.bookmarks ADD CONSTRAINT bookmarks_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(user_id) ON DELETE CASCADE, ADD CONSTRAINT bookmarks_bookmarked_user_id_fkey FOREIGN KEY (bookmarked_user_id) REFERENCES public.profiles(user_id) ON DELETE CASCADE;

-- Fix Storage Upload
DROP POLICY IF EXISTS "Users can update their own files in post-images" ON storage.objects;
CREATE POLICY "Users can update their own files in post-images" ON storage.objects FOR UPDATE USING (bucket_id = 'post-images' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Add Missing Profile Columns (THIS WAS THE PROBLEM!)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS work_style TEXT, ADD COLUMN IF NOT EXISTS availability TEXT, ADD COLUMN IF NOT EXISTS hourly_rate NUMERIC, ADD COLUMN IF NOT EXISTS is_available_for_hire BOOLEAN DEFAULT false;
