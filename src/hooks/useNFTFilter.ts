/**
 * 공통 NFT 필터링 훅
 * 모든 페이지에서 동일한 방식으로 NFT 필터링
 */

import { useMemo, useState } from 'react';
import { NFTItem } from './useNFTData';

interface PriceRange {
  min?: number;
  max?: number;
}

interface UseNFTFilterOptions {
  nfts: NFTItem[];
}

interface UseNFTFilterResult {
  filteredNFTs: NFTItem[];
  selectedTraits: Record<string, Set<string>>;
  priceRange: PriceRange;
  traitCategories: string[];
  traitValuesByCategory: Record<string, Map<string, number>>;
  toggleTrait: (category: string, value: string) => void;
  setPriceRange: (range: PriceRange) => void;
  clearFilters: () => void;
}

/**
 * 공통 NFT 필터링 훅
 * - Traits 필터링
 * - 가격 범위 필터링
 * - 실제 데이터 기반 필터 옵션 생성
 */
export function useNFTFilter({ nfts }: UseNFTFilterOptions): UseNFTFilterResult {
  const [selectedTraits, setSelectedTraits] = useState<Record<string, Set<string>>>({});
  const [priceRange, setPriceRange] = useState<PriceRange>({});

  // 실제 NFT 데이터에서 trait categories 추출
  const traitCategories = useMemo(() => {
    const categories = new Set<string>();
    nfts.forEach(nft => {
      Object.keys(nft.traits).forEach(category => {
        categories.add(category);
      });
    });
    return Array.from(categories).sort();
  }, [nfts]);

  // 각 category별 trait 값들과 개수 계산
  const traitValuesByCategory = useMemo(() => {
    const valuesByCategory: Record<string, Map<string, number>> = {};
    
    nfts.forEach(nft => {
      Object.entries(nft.traits).forEach(([category, value]) => {
        if (!valuesByCategory[category]) {
          valuesByCategory[category] = new Map();
        }
        const count = valuesByCategory[category].get(value) || 0;
        valuesByCategory[category].set(value, count + 1);
      });
    });

    return valuesByCategory;
  }, [nfts]);

  // 필터링된 NFT 목록
  const filteredNFTs = useMemo(() => {
    let filtered = [...nfts];

    // Traits 필터링
    const selectedTraitKeys = Object.keys(selectedTraits).filter(
      key => selectedTraits[key] && selectedTraits[key].size > 0
    );

    if (selectedTraitKeys.length > 0) {
      filtered = filtered.filter(nft => {
        return selectedTraitKeys.every(category => {
          const selectedValues = selectedTraits[category];
          if (!selectedValues || selectedValues.size === 0) return true;
          const nftValue = nft.traits[category];
          return nftValue && selectedValues.has(nftValue);
        });
      });
    }

    // 가격 범위 필터링
    if (priceRange.min !== undefined && priceRange.min > 0) {
      filtered = filtered.filter(nft => 
        nft.price !== undefined && nft.price >= priceRange.min!
      );
    }
    if (priceRange.max !== undefined && priceRange.max > 0) {
      filtered = filtered.filter(nft => 
        nft.price !== undefined && nft.price <= priceRange.max!
      );
    }

    return filtered;
  }, [nfts, selectedTraits, priceRange]);

  const toggleTrait = (category: string, value: string) => {
    setSelectedTraits(prev => {
      const newTraits = { ...prev };
      if (!newTraits[category]) {
        newTraits[category] = new Set();
      }
      if (newTraits[category].has(value)) {
        newTraits[category].delete(value);
      } else {
        newTraits[category].add(value);
      }
      return newTraits;
    });
  };

  const clearFilters = () => {
    setSelectedTraits({});
    setPriceRange({});
  };

  return {
    filteredNFTs,
    selectedTraits,
    priceRange,
    traitCategories,
    traitValuesByCategory,
    toggleTrait,
    setPriceRange,
    clearFilters,
  };
}



