# Deployment Guide

## Prerequisites

- Supabase project set up
- GitHub account
- Resend account (for email functionality)

## Step 1: Supabase Database Setup

1. **Run SQL Migrations**:
   - Go to your Supabase Dashboard
   - Navigate to SQL Editor
   - Copy and paste the contents of `supabase/migrations.sql`
   - Run the script

2. **Verify Tables Created**:
   - Check that all tables exist: `families`, `guests`, `pending_submissions`, `activity_log`, `admin_auth`
   - Verify triggers are created

3. **Create Admin User**:
   - The migration script creates a default admin user
   - Username: `admin`
   - Password: `password`
   - **Important**: Change the password after first login!

## Step 2: Supabase Edge Function Setup

1. **Install Supabase CLI** (if not already installed):
   ```bash
   npm install -g supabase
   ```

2. **Login to Supabase**:
   ```bash
   supabase login
   ```

3. **Link your project**:
   ```bash
   supabase link --project-ref pvnlttmuezcgnwvczolz
   ```

4. **Set up Resend**:
   - Sign up at https://resend.com
   - Create an API key
   - Add to Supabase Secrets:
     ```bash
     supabase secrets set RESEND_API_KEY=your_resend_api_key
     supabase secrets set ADMIN_EMAIL=kishankoriya7@gmail.com
     supabase secrets set SUPABASE_URL=https://pvnlttmuezcgnwvczolz.supabase.co
     supabase secrets set SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
     ```

5. **Deploy Edge Function**:
   ```bash
   supabase functions deploy daily-email
   ```

6. **Schedule Daily Email**:
   - Go to Supabase SQL Editor
   - Run the SQL from `supabase/functions/daily-email/schedule.sql`
   - This schedules the function to run daily at 11:59 PM

## Step 3: Add Slideshow Images

1. Add 3-5 images to `images/slideshow/`:
   - `slide1.jpg` - Welcome image
   - `slide2.jpg` - Celebration image
   - `slide3.jpg` - Together image
   - `slide4.jpg` - Love image
   - `slide5.jpg` - Thank you image

2. Images should be:
   - High quality (1920x1080 or similar)
   - Optimized for web (compressed)
   - In JPG format

## Step 4: Pre-populate Guest Data

1. **Add Families**:
   - Go to Supabase Dashboard > Table Editor > `families`
   - Add your guest families with:
     - `family_name`: e.g., "Smith Family"
     - `room_allocated`: true/false
     - `special_notes`: Optional notes (can include parking instructions)

2. **Add Guests**:
   - Go to Supabase Dashboard > Table Editor > `guests`
   - Add guests for each family:
     - `family_id`: Link to family
     - `first_name`: Guest first name
     - `surname`: Guest surname
     - `attending`: null (will be updated via RSVP)
     - `dietary_requirements`: null (will be updated via RSVP)
     - `allergies`: null (will be updated via RSVP)

## Step 5: GitHub Pages Deployment

1. **Create GitHub Repository**:
   - Create a new repository on GitHub
   - Don't initialize with README (we already have one)

2. **Push Code**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit - Wedding Reception Website"
   git branch -M main
   git remote add origin https://github.com/yourusername/Reception-Party.git
   git push -u origin main
   ```

3. **Enable GitHub Pages**:
   - Go to repository Settings > Pages
   - Source: Deploy from a branch
   - Branch: `main` / `root`
   - Save

4. **Update Config for Public Deployment**:
   - The `js/config.js` file already contains your Supabase credentials
   - These are safe to expose (protected by RLS)
   - Your site will be available at: `https://yourusername.github.io/Reception-Party/`

## Step 6: Testing

1. **Test Guest Flow**:
   - Visit your GitHub Pages URL
   - Complete slideshow
   - Try looking up a guest name
   - Submit RSVP
   - Verify data in Supabase

2. **Test Pending Submission**:
   - Try looking up a name that doesn't exist
   - Submit pending submission
   - Verify it appears in admin dashboard

3. **Test Admin Dashboard**:
   - Visit `https://yourusername.github.io/Reception-Party/admin.html`
   - Login with admin/password
   - Review pending submissions
   - Approve/reject a submission

4. **Test Email Function**:
   - Manually trigger the Edge Function:
     ```bash
     curl -X POST https://pvnlttmuezcgnwvczolz.supabase.co/functions/v1/daily-email \
       -H "Authorization: Bearer YOUR_SERVICE_ROLE_KEY"
     ```
   - Check your email for the summary

## Step 7: Post-Deployment Checklist

- [ ] All tables created in Supabase
- [ ] Admin user created and password changed
- [ ] Guest data pre-populated
- [ ] Slideshow images added
- [ ] Edge Function deployed
- [ ] Daily email scheduled
- [ ] GitHub Pages site live
- [ ] Guest flow tested
- [ ] Admin dashboard tested
- [ ] Email function tested

## Troubleshooting

### Supabase Connection Issues
- Verify your project URL and anon key in `js/config.js`
- Check Supabase project is active
- Verify RLS policies are set correctly

### Edge Function Not Working
- Check Resend API key is set in Supabase Secrets
- Verify function is deployed: `supabase functions list`
- Check function logs in Supabase Dashboard

### Email Not Sending
- Verify Resend API key is correct
- Check Resend dashboard for email status
- Verify ADMIN_EMAIL is set correctly

### GitHub Pages Not Loading
- Check repository is public (or you have GitHub Pro)
- Verify branch is set correctly in Pages settings
- Wait a few minutes for deployment to complete

## Security Notes

- The anon key in `js/config.js` is safe to expose (protected by RLS)
- Service role key should NEVER be in frontend code (only in Edge Functions)
- Change default admin password immediately
- Consider adding rate limiting for production use
