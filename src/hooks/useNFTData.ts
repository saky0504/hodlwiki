import { useState, useEffect } from 'react';
import { fetchNFTsFromSupabase } from '../utils/supabaseUtils';
import { fetchNFTMetadata, fetchImageFromIPFSGateways } from '../utils/contractUtils';
import { DEFAULT_FALLBACK } from '../utils/imagePlaceholder';

export interface NFTItem {
  tokenId: string;
  name: string;
  image: string;
  price?: number;
  lastSale?: number;
  traits: Record<string, string>;
}

interface UseNFTDataOptions {
  projectId: string;
  blockchain?: 'ethereum' | 'kaia' | 'terra' | 'zora';
  itemsPerPage?: number;
  enableInfiniteScroll?: boolean;
}

interface UseNFTDataResult {
  nfts: NFTItem[];
  loading: boolean;
  hasMore: boolean;
  error: string | null;
  loadMore: () => Promise<void>;
  refresh: () => Promise<void>;
}

export function useNFTData({
  projectId,
  blockchain = 'ethereum',
  itemsPerPage = 40,
  enableInfiniteScroll = true,
}: UseNFTDataOptions): UseNFTDataResult {
  const [nfts, setNfts] = useState<NFTItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentOffset, setCurrentOffset] = useState(0);

  const loadNFTs = async (offset: number = 0, append: boolean = false) => {
    if (loading) return;

    setLoading(true);
    setError(null);

    try {
      if (projectId.startsWith('0x') && projectId.length === 42) {
        try {
          const result = await fetchNFTsFromSupabase(projectId, offset, itemsPerPage);
          
          if (result.nfts.length > 0) {
            const nftItems: NFTItem[] = result.nfts.map(row => {
              const metadata = row.metadata;
              const traits: Record<string, string> = {};
              
              if (metadata?.attributes && Array.isArray(metadata.attributes)) {
                metadata.attributes.forEach((attr: any) => {
                  if (attr.trait_type && attr.value !== undefined) {
                    traits[attr.trait_type] = String(attr.value);
                  }
                });
              }

              return {
                tokenId: row.token_id,
                name: row.name || `${projectId.slice(0, 6)}...${projectId.slice(-4)} #${row.token_id}`,
                image: row.image || DEFAULT_FALLBACK,
                price: undefined,
                lastSale: undefined,
                traits,
              };
            });

            if (append) {
              setNfts(prev => [...prev, ...nftItems]);
            } else {
              setNfts(nftItems);
            }

            setHasMore(result.hasMore);
            setCurrentOffset(offset + nftItems.length);
            setLoading(false);
            return;
          }
        } catch (e) {
          if (import.meta.env.DEV) {
            // eslint-disable-next-line no-console
            console.warn('Supabase load failed, trying contract:', e);
          }
        }
      }

      setHasMore(false);
      setLoading(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load NFTs');
      setLoading(false);
      setHasMore(false);
    }
  };

  const loadMore = async () => {
    if (!hasMore || loading) return;
    await loadNFTs(currentOffset, true);
  };

  const refresh = async () => {
    setCurrentOffset(0);
    setNfts([]);
    await loadNFTs(0, false);
  };

  useEffect(() => {
    if (projectId) {
      refresh();
    }
  }, [projectId, blockchain]);

  return {
    nfts,
    loading,
    hasMore,
    error,
    loadMore,
    refresh,
  };
}

