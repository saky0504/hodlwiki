/**
 * Supabase에서 프로젝트 데이터 가져오기
 * RPC 호출이 실패하므로 Supabase에 저장된 데이터 사용
 */

import { supabase } from './supabaseClient';
import { getIPFSImageUrl } from './ipfsCDN';

export interface ProjectDataFromSupabase {
  name?: string;
  image?: string;
  description?: string;
  items?: number;
  // Supabase에서 가져올 수 있는 정보
}

/**
 * Supabase에서 컨트랙트 정보 가져오기
 */
export async function loadProjectDataFromSupabase(
  contractAddress: string
): Promise<ProjectDataFromSupabase | null> {
  try {
    // 1. Supabase에서 첫 번째 NFT 가져오기 (이미지용, 타임아웃 500ms)
    const nftsPromise = supabase
      .from('nfts')
      .select('name, image, description, metadata')
      .eq('contract_address', contractAddress.toLowerCase())
      .limit(1);
    
    const timeoutPromise = new Promise<{ data: null; error: { message: string } }>((resolve) => 
      setTimeout(() => resolve({ data: null, error: { message: 'Supabase timeout' } }), 200)
    );
    
    const result = await Promise.race([
      nftsPromise,
      timeoutPromise,
    ]);
    
    const { data: nfts, error } = result;

    if (error) {
      if (import.meta.env.DEV) {
        console.warn('[Supabase] Error fetching NFT:', error);
      }
      return null;
    }

    if (!nfts || nfts.length === 0) {
      return null;
    }

    const firstNFT = nfts[0];
    
    // 2. 총 개수 가져오기 (collections 테이블의 total_supply만 사용)
    // nfts 테이블의 count는 사용하지 않음 (수집된 NFT만 저장되어 있어서 전체 supply를 나타내지 않음)
    let items: number | undefined = undefined;
    try {
      const { data: collectionData } = await supabase
        .from('collections')
        .select('total_supply')
        .eq('contract_address', contractAddress.toLowerCase())
        .maybeSingle();
      
      if (collectionData && collectionData.total_supply) {
        items = collectionData.total_supply;
      }
    } catch (e) {
      // collections 테이블이 없거나 접근 불가 시 undefined 유지 (온체인 데이터 사용)
    }

    // 3. 이미지 URL 처리 (IPFS인 경우)
    let imageUrl = firstNFT.image || undefined;
    if (imageUrl && (imageUrl.startsWith('ipfs://') || imageUrl.includes('/ipfs/'))) {
      const workingUrl = await getIPFSImageUrl(imageUrl, {
        timeout: 5000,
        useCache: true,
      });
      if (workingUrl) {
        imageUrl = workingUrl;
      }
    }

    return {
      name: firstNFT.name || undefined,
      image: imageUrl,
      description: firstNFT.description || firstNFT.metadata?.description || undefined,
      items: items, // collections 테이블의 total_supply만 사용 (없으면 undefined로 온체인 데이터 사용)
    };
  } catch (error: any) {
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.error('[Supabase] Failed to load project data:', error);
    }
    return null;
  }
}


