import { supabase, SupabaseNFT } from './supabaseClient';

export interface SupabaseNFTPageResult {
  nfts: SupabaseNFT[];
  hasMore: boolean;
  total: number;
}

// Fetch NFTs from Supabase instead of blockchain directly
export async function fetchNFTsFromSupabase(
  contractAddress: string,
  start: number = 0,
  count: number = 20,
): Promise<SupabaseNFTPageResult> {
  try {
    // Normalize contract address to lowercase (Supabase stores in lowercase)
    const normalizedAddress = contractAddress.toLowerCase();
    
    // Get total count
    const { count: totalCount, error: countError } = await supabase
      .from('nfts')
      .select('*', { count: 'exact', head: true })
      .eq('contract_address', normalizedAddress);

    if (countError) throw countError;

    // Get paginated data
    const { data, error } = await supabase
      .from('nfts')
      .select('*')
      .eq('contract_address', normalizedAddress)
      .order('token_id', { ascending: true })
      .range(start, start + count - 1);

    if (error) throw error;

    if (!data || data.length === 0) {
      return { nfts: [], hasMore: false, total: totalCount ?? 0 };
    }

    return {
      nfts: data as SupabaseNFT[],
      hasMore: start + count < (totalCount ?? 0),
      total: totalCount ?? data.length,
    };
  } catch (error) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const isDev = typeof window !== 'undefined' && typeof (import.meta as any) !== 'undefined' && !!(import.meta as any).env?.DEV;
    if (isDev) {
      // eslint-disable-next-line no-console
      console.error('Error fetching from Supabase:', error);
    }
    return { nfts: [], hasMore: false, total: 0 };
  }
}
