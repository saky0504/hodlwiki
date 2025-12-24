import 'server-only';
import { createClient } from '@supabase/supabase-js';

/**
 * Supabase Admin Client
 * 
 * This client uses the SERVICE_ROLE_KEY to bypass RLS (Row Level Security)
 * and should ONLY be used in server-side code (Server Actions, API Routes, etc.)
 * 
 * NEVER expose this key in client-side code!
 * 
 * Note: This is used in server-side contexts (Vite SSR or Node.js scripts),
 * so we check both Vite env vars (import.meta.env) and Node.js env vars (process.env)
 */
const supabaseUrl = 
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL) ||
  process.env.VITE_SUPABASE_URL ||
  process.env.SUPABASE_URL;
  
const supabaseServiceRoleKey = 
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  (typeof import.meta !== 'undefined' && import.meta.env?.SUPABASE_SERVICE_ROLE_KEY);

if (!supabaseUrl || !supabaseServiceRoleKey) {
  throw new Error(
    'Missing Supabase environment variables:\n' +
    '  - VITE_SUPABASE_URL or SUPABASE_URL\n' +
    '  - SUPABASE_SERVICE_ROLE_KEY\n\n' +
    'Please check your .env file.'
  );
}

export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

