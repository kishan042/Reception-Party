// Supabase Client Initialization
// Using CDN version for vanilla JS (no build step required)

let supabaseClient = null;

// Initialize Supabase client
function initSupabase() {
  if (typeof supabase === 'undefined') {
    console.error('Supabase JS library not loaded. Make sure to include the script tag.');
    return null;
  }

  if (!supabaseClient) {
    supabaseClient = supabase.createClient(
      SUPABASE_CONFIG.url,
      SUPABASE_CONFIG.anonKey
    );
  }

  return supabaseClient;
}

// Get Supabase client instance
function getSupabase() {
  if (!supabaseClient) {
    return initSupabase();
  }
  return supabaseClient;
}

// Initialize on load
if (typeof window !== 'undefined') {
  // Wait for DOM to be ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSupabase);
  } else {
    initSupabase();
  }
}
