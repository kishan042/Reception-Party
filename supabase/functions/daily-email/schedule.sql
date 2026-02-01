-- Schedule daily email function using pg_cron
-- Run this in Supabase SQL Editor after deploying the Edge Function

-- First, ensure pg_cron extension is enabled
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Schedule the daily email function to run at 11:59 PM every day
-- Replace YOUR_PROJECT_REF with your actual Supabase project reference
-- Replace YOUR_SERVICE_ROLE_KEY with your actual service role key

SELECT cron.schedule(
  'daily-email-summary',
  '59 23 * * *',  -- 11:59 PM daily (cron format: minute hour day month weekday)
  $$
  SELECT
    net.http_post(
      url := 'https://pvnlttmuezcgnwvczolz.supabase.co/functions/v1/daily-email',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB2bmx0dG11ZXpjZ253dmN6b2x6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2OTg3Njc3MiwiZXhwIjoyMDg1NDUyNzcyfQ.TRxxNPVwecSi_87sjIjg3rxmNvOseFPaBuDCfz4XrrY'
      ),
      body := '{}'::jsonb
    ) AS request_id;
  $$
);

-- To view scheduled jobs:
-- SELECT * FROM cron.job;

-- To unschedule (if needed):
-- SELECT cron.unschedule('daily-email-summary');
