// Supabase Configuration
// The anon key is safe to expose - it's designed for public use
// Security is enforced through Row Level Security (RLS) policies in Supabase

const SUPABASE_CONFIG = {
  url: 'https://pvnlttmuezcgnwvczolz.supabase.co',
  anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB2bmx0dG11ZXpjZ253dmN6b2x6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk4NzY3NzIsImV4cCI6MjA4NTQ1Mjc3Mn0.5wB2Vdf7sGYbMw44dF0Vc1WQPNba9EyXF-zcc5Y5-hI'
};

// SECURITY NOTES:
// ✅ The anon key above is PUBLIC and safe to expose in frontend code
// ✅ Row Level Security (RLS) policies in Supabase control all data access
// ❌ Service Role Keys must NEVER be in frontend code
// ❌ Service Role Keys bypass RLS and should only be used server-side
