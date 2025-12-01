import { useState } from 'react';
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
  const [selectedNFT, setSelectedNFT] = useState<{ projectId: string; tokenId: string } | null>(null);
  const [selectedChain, setSelectedChain] = useState('kaia');
  const [selectedWiki, setSelectedWiki] = useState<string | null>(null);

  const navigateToProject = (projectId: string) => {
    setSelectedProject(projectId);
    setCurrentPage('project');
  };

  const navigateToWiki = (projectId: string) => {
    setSelectedWiki(projectId);
    setCurrentPage('wiki');
  };

  const navigateToWikiMain = () => {
    setCurrentPage('wiki-main');
  };

  const navigateToCollections = () => {
    setCurrentPage('collections');
  };

  const navigateToNFT = (projectId: string, tokenId: string) => {
    setSelectedNFT({ projectId, tokenId });
    setCurrentPage('nft-detail');
  };

  const navigateToPage = (page: Page) => {
    setCurrentPage(page);
  };

  const navigateBackToGraveyard = () => {
    setCurrentPage('graveyard');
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
        <ProjectPage projectId={selectedProject} onNavigateToNFT={navigateToNFT} />
      )}
      {currentPage === 'nft-detail' && selectedNFT && (
        <NFTDetailPage 
          projectId={selectedNFT.projectId} 
          tokenId={selectedNFT.tokenId}
          onNavigateToProject={navigateToProject}
        />
      )}
      {currentPage === 'mausoleum' && (
        <MyPage onNavigateToNFT={navigateToNFT} onNavigateToProject={navigateToProject} />
      )}
    </Layout>
  );
}