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
    // Get total count
    const { count: totalCount, error: countError } = await supabase
      .from('nfts')
      .select('*', { count: 'exact', head: true })
      .eq('contract_address', contractAddress);

    if (countError) throw countError;

    // Get paginated data
    const { data, error } = await supabase
      .from('nfts')
      .select('*')
      .eq('contract_address', contractAddress)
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
    console.error('Error fetching from Supabase:', error);
    return { nfts: [], hasMore: false, total: 0 };
  }
}
