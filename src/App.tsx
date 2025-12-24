import { useState, useEffect, useRef } from 'react';
import { Layout } from './components/Layout';
import { MainPage } from './components/MainPage';
import { ProjectPage } from './components/ProjectPage';
import { NFTDetailPage } from './components/NFTDetailPage';
import { MyPage } from './components/MyPage';
import { WikiPage } from './components/WikiPage';
import { WikiMainPage } from './components/WikiMainPage';
import { CollectionListPage } from './components/CollectionListPage';

type Page = 'graveyard' | 'project' | 'nft-detail' | 'mausoleum' | 'wiki' | 'wiki-main' | 'collections';

export default function App() {
  const [currentPage, setCurrentPage] = useState<Page>('graveyard');
  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const [selectedNFT, setSelectedNFT] = useState<{ projectId: string; tokenId: string; blockchain?: 'ethereum' | 'kaia' | 'terra' | 'zora' } | null>(null);
  const [selectedChain, setSelectedChain] = useState('kaia');
  const [selectedWiki, setSelectedWiki] = useState<string | null>(null);
  const [previousPage, setPreviousPage] = useState<Page | null>(null);
  const isPopStateNavigation = useRef(false);

  // 페이지별 고유 키 생성
  const getPageKey = (page: Page): string => {
    if (page === 'project' && selectedProject) {
      return `project-${selectedProject}`;
    }
    if (page === 'nft-detail' && selectedNFT) {
      return `nft-${selectedNFT.projectId}-${selectedNFT.tokenId}`;
    }
    if (page === 'wiki' && selectedWiki) {
      return `wiki-${selectedWiki}`;
    }
    return page;
  };

  // 현재 페이지의 스크롤 위치 저장
  useEffect(() => {
    const pageKey = getPageKey(currentPage);
    
    const handleScroll = () => {
      const scrollY = window.scrollY || document.documentElement.scrollTop;
      sessionStorage.setItem(`scroll-${pageKey}`, String(scrollY));
    };

    // 스크롤 이벤트를 debounce하여 저장
    let scrollTimeout: NodeJS.Timeout;
    const debouncedScroll = () => {
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(handleScroll, 100);
    };

    window.addEventListener('scroll', debouncedScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', debouncedScroll);
      clearTimeout(scrollTimeout);
      // 컴포넌트 언마운트 시 현재 위치 저장
      handleScroll();
    };
  }, [currentPage, selectedProject, selectedNFT, selectedWiki]);

  // 페이지 전환 시 스크롤 위치 처리
  useEffect(() => {
    const currentPageKey = getPageKey(currentPage);
    const prevPageKey = previousPage ? getPageKey(previousPage) : null;

    // 이전 페이지로부터 이동할 때 이전 페이지의 스크롤 위치 저장
    if (prevPageKey && prevPageKey !== currentPageKey) {
      const scrollY = window.scrollY || document.documentElement.scrollTop;
      sessionStorage.setItem(`scroll-${prevPageKey}`, String(scrollY));
    }

    // 페이지 전환 후 스크롤 처리
    if (isPopStateNavigation.current) {
      // 뒤로 가기: 저장된 위치로 복원
      const savedScroll = sessionStorage.getItem(`scroll-${currentPageKey}`);
      if (savedScroll) {
        setTimeout(() => {
          window.scrollTo({
            top: parseInt(savedScroll, 10),
            behavior: 'auto',
          });
        }, 100);
      } else {
        // 저장된 위치가 없으면 맨 위로
        window.scrollTo(0, 0);
      }
      isPopStateNavigation.current = false;
    } else {
      // 링크/메뉴를 통한 이동: 항상 맨 위로
      window.scrollTo(0, 0);
    }

    setPreviousPage(currentPage);
  }, [currentPage, previousPage, selectedProject, selectedNFT, selectedWiki]);

  // 초기 로드 시 URL 해시 확인
  useEffect(() => {
    const hash = window.location.hash.slice(1); // Remove #
    if (hash) {
      // Parse hash to determine page and params
      if (hash.startsWith('project/')) {
        const projectId = hash.replace('project/', '');
        setSelectedProject(projectId);
        setCurrentPage('project');
      } else if (hash.startsWith('nft/')) {
        const parts = hash.replace('nft/', '').split('/');
        if (parts.length === 2) {
          setSelectedNFT({ projectId: parts[0], tokenId: parts[1] });
          setCurrentPage('nft-detail');
        }
      } else if (hash.startsWith('wiki/')) {
        const wikiId = hash.replace('wiki/', '');
        setSelectedWiki(wikiId);
        setCurrentPage('wiki');
      } else if (hash === 'wiki') {
        setCurrentPage('wiki-main');
      } else if (hash === 'collections') {
        setCurrentPage('collections');
      } else if (hash === 'mausoleum') {
        setCurrentPage('mausoleum');
      }
      // 초기 로드는 맨 위로
      window.scrollTo(0, 0);
    }
  }, []); // Only run on mount

  // Handle browser back/forward buttons
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      isPopStateNavigation.current = true;
      if (event.state) {
        setCurrentPage(event.state.page);
        setSelectedProject(event.state.selectedProject || null);
        setSelectedNFT(event.state.selectedNFT || null);
        setSelectedWiki(event.state.selectedWiki || null);
      } else {
        // Default to graveyard if no state (e.g. initial load or external link)
        setCurrentPage('graveyard');
        setSelectedProject(null);
        setSelectedNFT(null);
        setSelectedWiki(null);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateToProject = (projectId: string) => {
    setSelectedProject(projectId);
    setCurrentPage('project');
    window.history.pushState({ page: 'project', selectedProject: projectId }, '', `#project/${projectId}`);
  };

  const navigateToWiki = (projectId: string) => {
    setSelectedWiki(projectId);
    setCurrentPage('wiki');
    window.history.pushState({ page: 'wiki', selectedWiki: projectId }, '', `#wiki/${projectId}`);
  };

  const navigateToWikiMain = () => {
    setCurrentPage('wiki-main');
    window.history.pushState({ page: 'wiki-main' }, '', '#wiki');
  };

  const navigateToCollections = () => {
    setCurrentPage('collections');
    window.history.pushState({ page: 'collections' }, '', '#collections');
  };

  const navigateToNFT = (projectId: string, tokenId: string, blockchain?: 'ethereum' | 'kaia' | 'terra' | 'zora') => {
    setSelectedNFT({ projectId, tokenId, blockchain });
    setCurrentPage('nft-detail');
    window.history.pushState({ page: 'nft-detail', selectedNFT: { projectId, tokenId, blockchain } }, '', `#nft/${projectId}/${tokenId}`);
  };

  const navigateToPage = (page: Page) => {
    setCurrentPage(page);
    window.history.pushState({ page }, '', `#${page}`);
  };

  const navigateBackToGraveyard = () => {
    setCurrentPage('graveyard');
    window.history.pushState({ page: 'graveyard' }, '', '#');
  };

  return (
    <Layout
      currentPage={currentPage}
      onNavigate={navigateToPage}
      selectedChain={selectedChain}
      onChainChange={setSelectedChain}
    >
      {currentPage === 'graveyard' && (
        <MainPage
          onNavigateToProject={navigateToProject}
          onNavigateToWiki={navigateToWiki}
          onNavigateToWikiMain={navigateToWikiMain}
          onNavigateToCollections={navigateToCollections}
          onNavigateToNFT={navigateToNFT}
        />
      )}
      {currentPage === 'wiki-main' && (
        <WikiMainPage
          onBack={navigateBackToGraveyard}
          onNavigateToWiki={navigateToWiki}
        />
      )}
      {currentPage === 'wiki' && selectedWiki && (
        <WikiPage projectId={selectedWiki} onBack={navigateBackToGraveyard} />
      )}
      {currentPage === 'collections' && (
        <CollectionListPage
          onBack={navigateBackToGraveyard}
          onNavigateToProject={navigateToProject}
        />
      )}
      {currentPage === 'project' && selectedProject && (
        <ProjectPage 
          projectId={selectedProject} 
          onNavigateToNFT={navigateToNFT}
          onBack={() => {
            // Collections 페이지로 돌아가기
            navigateToCollections();
          }}
        />
      )}
      {currentPage === 'nft-detail' && selectedNFT && (
        <NFTDetailPage
          projectId={selectedNFT.projectId}
          tokenId={selectedNFT.tokenId}
          blockchain={selectedNFT.blockchain}
          onNavigateToProject={navigateToProject}
        />
      )}
      {currentPage === 'mausoleum' && (
        <MyPage onNavigateToNFT={navigateToNFT} onNavigateToProject={navigateToProject} />
      )}
    </Layout>
  );
}