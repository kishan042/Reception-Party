# Wedding Reception Party Website

A polished, mobile-first wedding reception website with RSVP functionality, guest management, and admin dashboard.

## Features

- **Slideshow Entry**: Beautiful welcome slideshow with auto-play
- **Guest Lookup**: Name-based guest identification
- **RSVP System**: Attendance confirmation with dietary requirements
- **Pending Submissions**: Handle unmatched guests with review workflow
- **Admin Dashboard**: Review and approve pending submissions
- **Daily Email Summaries**: Automated daily reports of all changes

## Setup Instructions

### 1. Supabase Setup

1. Run the SQL migration script in Supabase SQL Editor (see `supabase/migrations.sql`)
2. Set up Resend API key in Supabase Secrets (Settings > Edge Functions > Secrets)
3. Deploy Edge Functions (see `supabase/functions/`)

### 2. Local Development

1. Copy `.env.example` to `.env`
2. Add your Supabase credentials to `.env`
3. Serve locally:
   ```bash
   python -m http.server 8000
   ```
   Or use VS Code Live Server extension

4. Open `http://localhost:8000` in your browser

### 3. GitHub Pages Deployment

1. Push code to GitHub repository
2. Enable GitHub Pages in repository settings
3. Update `js/config.js` with your Supabase credentials (for public deployment)
4. Your site will be available at `https://yourusername.github.io/Reception-Party/`

## Project Structure

```
Reception-Party/
├── index.html          # Main guest-facing page
├── admin.html         # Admin dashboard
├── css/
│   └── styles.css     # All styling
├── js/
│   ├── config.js      # Supabase configuration
│   ├── supabase.js    # Supabase client
│   ├── app.js         # Main controller
│   ├── slideshow.js   # Slideshow logic
│   ├── guest-lookup.js # Guest matching
│   ├── rsvp.js        # RSVP submission
│   ├── pending-submission.js # Pending submissions
│   └── admin.js       # Admin dashboard
├── supabase/
│   └── functions/     # Edge Functions
└── images/
    └── slideshow/     # Slideshow images
```

## Admin Access

Default credentials:
- Username: `admin`
- Password: `password`

**Important**: Change the default password after first login!

## Event Details

- **Date**: 19 September 2026
- **Venue**: Froyal Park

## Technologies

- HTML5, CSS3, Vanilla JavaScript
- Supabase (Database, Authentication, Edge Functions)
- Resend (Email service)
