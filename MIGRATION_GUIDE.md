# Migration Guide: Move to Your Own Supabase Account

## Step 1: Create New Supabase Project

1. Go to https://supabase.com
2. Sign up with your email (use your production email)
3. Click **"New Project"**
4. Fill in:
   - **Name**: Your App Name (e.g., "ConnectorsApp")
   - **Database Password**: Create a strong password (SAVE THIS!)
   - **Region**: Choose closest to your users
   - **Pricing Plan**: Free (can upgrade later)
5. Click **"Create new project"**
6. Wait 2-3 minutes for setup to complete

## Step 2: Get Your New Credentials

Once your project is ready:

1. Go to **Project Settings** (gear icon in sidebar)
2. Click **API** in the left menu
3. Copy these values:
   - **Project URL** (looks like: `https://xxxxx.supabase.co`)
   - **anon/public key** (long string starting with `eyJ...`)
   - **Project Reference ID** (short string like `xxxxx`)

## Step 3: Run the Database Schema

1. In your Supabase dashboard, click **SQL Editor** (in left sidebar)
2. Click **"+ New Query"**
3. Copy the ENTIRE contents of `complete_schema.sql` (created below)
4. Paste it into the SQL editor
5. Click **"Run"** or press Ctrl+Enter
6. Wait for it to complete (should say "Success")

## Step 4: Set Up Storage Bucket

1. In Supabase dashboard, click **Storage** (in left sidebar)
2. Click **"Create a new bucket"**
3. Name it: `post-images`
4. Make it **Public**
5. Click **"Create bucket"**

The storage policies are already included in the SQL file, so you're done!

## Step 5: Update Your Environment Variables

1. Open `.env` file in your project root
2. Replace with your new credentials:

```env
VITE_SUPABASE_PROJECT_ID="your_new_project_id"
VITE_SUPABASE_URL="https://your_new_project_id.supabase.co"
VITE_SUPABASE_PUBLISHABLE_KEY="your_new_anon_key_here"
```

3. Save the file

## Step 6: Update Supabase Config

1. Open `supabase/config.toml`
2. Update the project_id:

```toml
project_id = "your_new_project_id"
```

## Step 7: Test Your App

1. Stop your dev server (Ctrl+C in terminal)
2. Restart it:
   ```powershell
   bun run dev
   ```
3. Open your app (usually http://localhost:8080)
4. Try signing up with a new account
5. Test creating posts, profiles, projects, etc.

## Step 8: Export Data from Lovable (Optional)

If you have existing data you want to keep:

1. In Lovable, go to **Cloud** > **Database**
2. For each table, click **"View all"**
3. Export the data (you may need to manually copy or use CSV export)
4. Import into your new Supabase using SQL INSERT statements or CSV import

## Step 9: Production Deployment

Once everything works locally:

1. Update your production environment variables on your hosting platform
2. Deploy your app
3. Your app now uses YOUR Supabase account! 🎉

## Troubleshooting

**Error: "Failed to fetch"**
- Check that your VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY are correct
- Make sure you restarted your dev server after changing .env

**Error: "relation does not exist"**
- Make sure you ran the complete_schema.sql file
- Check the SQL Editor for any errors

**Storage not working:**
- Make sure you created the `post-images` bucket
- Verify it's set to public
- Check storage policies ran successfully

**Auth not working:**
- Check your email provider settings in Supabase dashboard
- Go to Authentication > Providers
- Enable Email provider

## Benefits of Your Own Account

✅ Full analytics and monitoring
✅ Full control over security policies  
✅ Ability to upgrade for more resources
✅ Direct support from Supabase
✅ Complete ownership of your data
✅ Access to all Supabase features
✅ Better for production apps

## Need Help?

- Supabase Docs: https://supabase.com/docs
- Supabase Discord: https://discord.supabase.com
- Check the console for detailed error messages
