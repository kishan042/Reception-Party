# Daily Email Edge Function

This Supabase Edge Function sends daily email summaries of all database changes.

## Setup

1. **Set up Resend API**:
   - Sign up at https://resend.com
   - Create an API key
   - Add it to Supabase Secrets: `Settings > Edge Functions > Secrets` → Add `RESEND_API_KEY`

2. **Set Environment Variables**:
   - `RESEND_API_KEY`: Your Resend API key
   - `ADMIN_EMAIL`: Email address to receive summaries (default: kishankoriya7@gmail.com)
   - `SUPABASE_URL`: Your Supabase project URL
   - `SUPABASE_SERVICE_ROLE_KEY`: Your Supabase service role key

3. **Deploy the Function**:
   ```bash
   supabase functions deploy daily-email
   ```

4. **Set up pg_cron** (see email-scheduling todo):
   - Schedule the function to run daily at 11:59 PM

## Testing

You can test the function manually by calling it:
```bash
curl -X POST https://your-project.supabase.co/functions/v1/daily-email \
  -H "Authorization: Bearer YOUR_SERVICE_ROLE_KEY"
```
