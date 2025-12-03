import { ArrowLeft, Users, Skull } from 'lucide-react';
import { DEFAULT_FALLBACK } from '../utils/imagePlaceholder';

interface WikiMainPageProps {
  onBack: () => void;
  onNavigateToWiki: (projectId: string) => void;
}

// Wiki projects data
const wikiProjects = [
  {
    id: 'terra',
    name: 'Terra',
    image: 'https://images.unsplash.com/photo-1634979150381-b271f68da27d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjcnlwdG9jdXJyZW5jeSUyMGNyYXNofGVufDF8fHx8MTc2NDIyMjUxN3ww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral',
    achievements: '$60B ecosystem collapsed in 72 hours',
    holders: 280000,
    status: 'dead',
    category: 'DeFi Collapse',
  },
  {
    id: 'ftx',
    name: 'FTX',
    image: 'https://images.unsplash.com/photo-1719464521902-4dc9595b182d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxmaW5hbmNpYWwlMjBleGNoYW5nZSUyMHRyYWRpbmd8ZW58MXx8fHwxNzY0MjIyNTE4fDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral',
    achievements: 'Used customer funds for personal investments',
    holders: 1000000,
    status: 'dead',
    category: 'Exchange Fraud',
  },
  {
    id: 'metakongz',
    name: 'Metakongz',
    image: 'https://images.unsplash.com/photo-1602023443712-d527fae4d743?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxORlQlMjBnb3JpbGxhJTIwYXJ0fGVufDF8fHx8MTc2NDIyMjUxOHww&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral',
    achievements: 'Promised metaverse, delivered JPEGs',
    holders: 45000,
    status: 'dead',
    category: 'NFT Rugpull',
  },
  {
    id: 'klay',
    name: 'Klay',
    image: 'https://images.unsplash.com/photo-1639322537231-2f206e06af84?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxibG9ja2NoYWluJTIwbmV0d29ya3xlbnwxfHx8fDE3NjQyMTgyNTR8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral',
    achievements: 'From $4 to $0.12 - A masterclass in gravity',
    holders: 156000,
    status: 'dying',
    category: 'L1 Failure',
  },
  {
    id: 'kwon-do',
    name: 'Kwon Do',
    image: 'https://images.unsplash.com/photo-1622570230304-a37c75da9d70?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjcnlwdG8lMjBjZW98ZW58MXx8fHwxNzY0MjIyNTE5fDA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral',
    achievements: 'On the run, but tweets still bullish',
    holders: 320000,
    status: 'dead',
    category: 'Founder Fraud',
  },
];

export function WikiMainPage({ onBack, onNavigateToWiki }: WikiMainPageProps) {
  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <div className="container mx-auto px-3 md:px-4 py-6 md:py-8">
        {/* Back Button */}
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-gray-400 hover:text-[#00ff88] transition-colors mb-6 md:mb-8"
        >
          <ArrowLeft className="w-4 h-4 md:w-5 md:h-5" />
          <span className="text-sm md:text-base">Back to Graveyard</span>
        </button>

        {/* Header */}
        <div className="mb-8 md:mb-12">
          <div className="flex items-start gap-3 md:gap-4 mb-4">
            <Skull className="w-10 h-10 md:w-12 md:h-12 text-[#00ff88] flex-shrink-0" />
            <div>
              <h1 className="text-3xl md:text-4xl mb-2" style={{ fontFamily: 'serif' }}>
                The Crypto Encyclopedia of Failure
              </h1>
              <p className="text-sm md:text-base text-gray-400">
                I remember you in various ways.
              </p>
            </div>
          </div>
        </div>

        {/* Stats Banner */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8 md:mb-12">
          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-4 md:p-6">
            <div className="text-2xl md:text-3xl mb-2" style={{ fontFamily: 'serif' }}>
              {wikiProjects.length}
            </div>
            <div className="text-gray-400 text-xs md:text-sm">Documented Failures</div>
          </div>
          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-4 md:p-6">
            <div className="text-2xl md:text-3xl mb-2 text-red-500" style={{ fontFamily: 'serif' }}>
              {(wikiProjects.reduce((sum, p) => sum + p.holders, 0) / 1000000).toFixed(1)}M
            </div>
            <div className="text-gray-400 text-xs md:text-sm">Total Victims</div>
          </div>
          <div className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-4 md:p-6">
            <div className="text-2xl md:text-3xl mb-2" style={{ fontFamily: 'serif' }}>
              $100B+
            </div>
            <div className="text-gray-400 text-xs md:text-sm">Value Destroyed</div>
          </div>
        </div>

        {/* Wiki Projects Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          {wikiProjects.map((project) => (
            <button
              key={project.id}
              onClick={() => onNavigateToWiki(project.id)}
              className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg overflow-hidden hover:border-[#00ff88] transition-all group"
            >
              {/* Image */}
              <div className="relative aspect-video overflow-hidden bg-[#0a0a0a]">
                <img
                  src={project.image}
                  alt={project.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  onError={(e) => { const img = e.currentTarget; img.src = DEFAULT_FALLBACK; }}
                />
                <div className="absolute top-2 md:top-3 right-2 md:right-3">
                  <span className={`px-2 md:px-3 py-1 rounded-full text-[10px] md:text-xs ${
                    project.status === 'dead' 
                      ? 'bg-red-500/20 text-red-400 border border-red-500/30' 
                      : 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                  }`}>
                    {project.status === 'dead' ? '💀 DEAD' : '⚠️ DYING'}
                  </span>
                </div>
              </div>

              {/* Content */}
              <div className="p-4 md:p-6">
                <div className="mb-3">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="text-lg md:text-xl group-hover:text-[#00ff88] transition-colors" style={{ fontFamily: 'serif' }}>
                      {project.name}
                    </h3>
                  </div>
                  <div className="text-[10px] md:text-xs text-gray-500 mb-2 md:mb-3">{project.category}</div>
                  <p className="text-xs md:text-sm text-gray-400 line-clamp-2">
                    {project.achievements}
                  </p>
                </div>

                {/* Stats */}
                <div className="flex items-center gap-4 pt-3 md:pt-4 border-t border-[#2a2a2a]">
                  <div className="flex items-center gap-2">
                    <Users className="w-3 h-3 md:w-4 md:h-4 text-gray-500" />
                    <span className="text-xs md:text-sm text-gray-400">
                      {project.holders.toLocaleString()} victims
                    </span>
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Footer Note */}
        <div className="mt-8 md:mt-12 p-4 md:p-6 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg">
          <p className="text-center text-gray-500 text-xs md:text-sm">
            💀 This wiki serves as a memorial to crypto's greatest disasters and a warning to future generations 💀
          </p>
        </div>
      </div>
    </div>
  );
}