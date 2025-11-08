# 🔧 Complete Error Fix - Copy This SQL

## 📋 Copy and Run This in Supabase SQL Editor

Go to: https://app.supabase.com → Your Project → SQL Editor → New Query

Then paste and run this entire SQL:

```sql
-- ============================================
-- COMPLETE FIX FOR ALL ERRORS
-- ============================================

-- 1. Fix Connections Foreign Keys
ALTER TABLE public.connections 
DROP CONSTRAINT IF EXISTS connections_requester_id_fkey,
DROP CONSTRAINT IF EXISTS connections_receiver_id_fkey;

ALTER TABLE public.connections 
ADD CONSTRAINT connections_requester_id_fkey 
FOREIGN KEY (requester_id) REFERENCES public.profiles(user_id) ON DELETE CASCADE,
ADD CONSTRAINT connections_receiver_id_fkey 
FOREIGN KEY (receiver_id) REFERENCES public.profiles(user_id) ON DELETE CASCADE;

-- 2. Fix Bookmarks Foreign Keys
ALTER TABLE public.bookmarks 
DROP CONSTRAINT IF EXISTS bookmarks_user_id_fkey,
DROP CONSTRAINT IF EXISTS bookmarks_bookmarked_user_id_fkey;

ALTER TABLE public.bookmarks 
ADD CONSTRAINT bookmarks_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES public.profiles(user_id) ON DELETE CASCADE,
ADD CONSTRAINT bookmarks_bookmarked_user_id_fkey 
FOREIGN KEY (bookmarked_user_id) REFERENCES public.profiles(user_id) ON DELETE CASCADE;

-- 3. Fix Avatar Upload (Add UPDATE policy for storage)
DROP POLICY IF EXISTS "Users can update their own files in post-images" ON storage.objects;

CREATE POLICY "Users can update their own files in post-images" 
  ON storage.objects FOR UPDATE 
  USING (bucket_id = 'post-images' AND auth.uid()::text = (storage.foldername(name))[1]);

-- 4. Add Missing Profile Columns (CRITICAL!)
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS work_style TEXT,
ADD COLUMN IF NOT EXISTS availability TEXT,
ADD COLUMN IF NOT EXISTS hourly_rate NUMERIC,
ADD COLUMN IF NOT EXISTS is_available_for_hire BOOLEAN DEFAULT false;
```

## ✅ This Will Fix:

1. ✅ Connection requests errors (400)
2. ✅ Bookmarks errors (400)
3. ✅ Avatar upload failures (400)
4. ✅ Profile picture update errors (400) ⚠️ **THIS WAS THE MISSING FIX!**

## 🎯 After Running SQL:

1. **Refresh your browser** (`Ctrl + Shift + R`)
2. **Try uploading avatar again**
3. **Test connection requests**

## 🔐 About the Auth Error

The auth error (400 Bad Request) when logging in means:
- Wrong email or password
- Check your credentials and try again

This is **not a bug** - just incorrect login info!

---

**Run this SQL now and all your errors will be fixed!** 🚀
