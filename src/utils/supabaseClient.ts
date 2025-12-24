import { createClient } from '@supabase/supabase-js';
import type { NFTMetadata } from './contractUtils';

// Supabase 클라이언트는 Vite 환경변수에서 설정을 읽는다.
// 프로젝트 루트에 .env 파일을 만들고 다음 값을 설정해야 합니다 (예시는 .env.example 참조):
// VITE_SUPABASE_URL=...
// VITE_SUPABASE_ANON_KEY=...
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

if (!supabaseUrl || !supabaseAnonKey) {
  // Fail fast with a clear error so missing envs are discovered during dev/build.
  // This prevents accidental use of an invalid client in the browser bundle.
  throw new Error(
    '[supabaseClient] Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY.\n' +
      'Create a .env file (or set environment variables) and see .env.example for required keys.\n' +
      'Note: Do NOT commit your SUPABASE_SERVICE_ROLE_KEY to the repo. Rotate the key if it was committed.',
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Type definition for the NFT table
export interface SupabaseNFT {
  id?: number;
  contract_address: string;
  token_id: string;
  name: string;
  description?: string;
  image: string;
  metadata: NFTMetadata | null;
  created_at?: string;
  updated_at?: string;
}
