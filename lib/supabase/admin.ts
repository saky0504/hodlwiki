import { createClient } from '@supabase/supabase-js';

/**
 * Supabase Admin Client
 * 
 * This client uses the SERVICE_ROLE_KEY to bypass RLS (Row Level Security)
 * and should ONLY be used in server-side code (Server Actions, API Routes, etc.)
 * 
 * NEVER expose this key in client-side code!
 */
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceRoleKey) {
  throw new Error(
    'Missing Supabase environment variables:\n' +
    '  - NEXT_PUBLIC_SUPABASE_URL or SUPABASE_URL\n' +
    '  - SUPABASE_SERVICE_ROLE_KEY\n\n' +
    'Please check your .env.local file.'
  );
}

export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

