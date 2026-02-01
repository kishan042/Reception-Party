// Supabase Configuration
// For GitHub Pages deployment, these values are embedded directly
// For local development, you can use .env file with a build tool

const SUPABASE_CONFIG = {
  url: 'https://pvnlttmuezcgnwvczolz.supabase.co',
  anonKey: 'sb_publishable_Ne2DHCuKKYrlt13EffQWPA_weQcmJXY'
};

// Service role key (only used in admin dashboard and Edge Functions)
// NEVER expose this in frontend code - it's only for server-side operations
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB2bmx0dG11ZXpjZ253dmN6b2x6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2OTg3Njc3MiwiZXhwIjoyMDg1NDUyNzcyfQ.TRxxNPVwecSi_87sjIjg3rxmNvOseFPaBuDCfz4XrrY';

// Admin email for daily summaries
const ADMIN_EMAIL = 'kishankoriya7@gmail.com';
