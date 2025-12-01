# HODL.wiki - The Web3 Graveyard

> Where Diamond Hands Meet Their Final Rest 💎🪦

A dark gothic-themed NFT marketplace built for the Kaia blockchain, celebrating the ironic spirit of diamond hands who HODL even failed Web3 projects to the end.

## 🎨 Concept

**HODL.wiki** is "The Web3 Graveyard" - a trader-focused, data-intensive NFT marketplace with a unique graveyard/tomb aesthetic. The platform commemorates failed Web3 projects while maintaining a professional trading interface for serious collectors and traders.

### Core Philosophy
- **The Web3 Graveyard**: A record of diamond hands who HODL failed projects to the end
- **Ironic Celebration**: Turning failure into a badge of honor
- **Trader-Centric**: Data-intensive layouts for professional NFT trading
- **Multi-chain Future**: Starting with Kaia, expanding to Ethereum, Polygon, and beyond

## ✨ Key Features

### 🏠 Main Page (Graveyard)
- **Wiki Section**: Remembering fading Web3 projects with their achievements and victim counts
- **Collection Section**: Browse all NFT collections with floor price, volume, and 24h changes
- **Alive Section**: Real-time feed of recent NFT trades (the survivors)
- Fully responsive card/table layouts for mobile and desktop

### 📚 Wiki System
- **WikiMainPage**: Browse all documented failed Web3 projects
- **WikiPage**: Detailed obituaries with project history, achievements, and holder data
- Search and filter functionality
- Community-contributed project documentation

### 🎨 Collections & NFTs
- **CollectionListPage**: Full marketplace view with sorting and filtering
- **ProjectPage**: Individual collection details with NFT grid/list views
- **NFTDetailPage**: Comprehensive NFT information, traits, history, and trading
- Real-time floor price and volume statistics
- Favorite/watchlist functionality

### 👤 My Page (aka.bk Profile)
- **Inventory**: Grid/list view of owned NFTs with P&L tracking
- **Watchlist**: Favorite collections and items monitoring
- **Activity**: Complete trading history
- Portfolio statistics and analytics

### ⛓️ Multi-Chain Support
- **Kaia Tomb** (Primary)
- **Terra Tomb** (Supported)
- Expandable architecture for Ethereum, Polygon, and other chains

## 🚀 Tech Stack

- **React 18** with TypeScript
- **Tailwind CSS 4.0** (custom dark gothic theme)
- **Vite** (build tool)
- **lucide-react** (icons)
- **Figma imports** (design assets via figma:asset)

## 📦 Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

## 🎨 Design System

### Colors

```css
/* Primary Brand Color */
--spectral-green: #00ff88;

/* Backgrounds */
--bg-primary: #0a0a0a;
--bg-secondary: #0f0f0f;
--bg-tertiary: #1a1a1a;

/* Borders */
--border-primary: #1a1a1a;
--border-secondary: #2a2a2a;
```

### Typography

- **Logo Font**: Bold serif (Cinzel from Google Fonts)
- **Headers**: Serif styling with `fontFamily: 'serif'`
- **Body**: Default system fonts
- **Principle**: Use semantic HTML tags (h1, h2, h3, p) instead of Tailwind text classes
- **Base styles**: Defined in `/styles/globals.css` under `@layer base`

⚠️ **IMPORTANT**: Avoid using `text-xl`, `font-bold`, etc. unless explicitly needed. The project uses HTML tag-based typography.

### Responsive Design

All pages are fully responsive with:
- Mobile-first approach
- Card layouts on mobile (`< 768px`)
- Table/grid layouts on desktop (`≥ 768px`)
- Adaptive spacing and typography
- Touch-friendly interactive elements

### Usage Examples

```jsx
// ✅ Correct - Use semantic tags
<h1 style={{ fontFamily: 'serif' }}>HODL.wiki</h1>
<h2>Collection Name</h2>
<p>Description text</p>

// ✅ Correct - Direct hex colors
<div className="bg-[#00ff88] border-[#1a1a1a]">

// ✅ Correct - Responsive spacing
<div className="mt-8 md:mt-12">

// ❌ Avoid - Text size classes (unless requested)
<h1 className="text-3xl font-bold">
```

## 📁 Project Structure

```
/
├── App.tsx                      # Main app with routing logic
├── tailwind.config.js           # Tailwind 4.0 configuration
├── postcss.config.js            # PostCSS setup
├── styles/
│   └── globals.css              # CSS variables & base styles
├── components/
│   ├── Layout.tsx               # Global header with wallet & chain selector
│   ├── MainPage.tsx             # Main graveyard page (Wiki/Collection/Alive)
│   ├── WikiMainPage.tsx         # Wiki browsing page
│   ├── WikiPage.tsx             # Individual project wiki/obituary
│   ├── CollectionListPage.tsx   # Full collection marketplace
│   ├── ProjectPage.tsx          # Project/collection detail page
│   ├── NFTDetailPage.tsx        # Individual NFT detail
│   ├── MyPage.tsx               # User portfolio (aka.bk)
│   ├── figma/
│   │   └── ImageWithFallback.tsx # Protected system file
│   └── ui/                      # shadcn/ui components
└── imports/                     # Figma-imported SVGs/images
```

## 🗺️ Page Routing

The app uses client-side routing with the following page types:

```typescript
type Page = 'graveyard' | 'project' | 'nft-detail' | 'mausoleum' | 'wiki' | 'wiki-main' | 'collections';
```

| Route | Component | Description |
|-------|-----------|-------------|
| `graveyard` | `MainPage.tsx` | Main page with Wiki/Collection/Alive sections |
| `wiki-main` | `WikiMainPage.tsx` | Browse all documented Web3 projects |
| `wiki` | `WikiPage.tsx` | Individual project wiki page |
| `collections` | `CollectionListPage.tsx` | Full marketplace collection list |
| `project` | `ProjectPage.tsx` | Individual collection detail |
| `nft-detail` | `NFTDetailPage.tsx` | Single NFT detail page |
| `mausoleum` | `MyPage.tsx` | User portfolio (aka.bk) |

### Navigation Flow

```
MainPage (Graveyard)
├── Wiki Section → WikiMainPage → WikiPage
├── Collection Section → CollectionListPage → ProjectPage → NFTDetailPage
└── Alive Section → NFTDetailPage

Header
├── Logo → MainPage
├── Wallet Button → MyPage (aka.bk)
└── Chain Selector (Kaia Tomb / Terra Tomb)
```

## 🎯 Key Components

### Layout.tsx
Global header with:
- **Logo**: HODL.wiki with duck mascot (bold serif font)
- **Subtitle**: "The Web3 Graveyard" (left-aligned)
- **Search Bar**: Full-width search (hidden on mobile)
- **Chain Selector**: Kaia Tomb / Terra Tomb dropdown
- **Wallet Connect**: Links to MyPage when connected

### MainPage.tsx
Three main sections with consistent structure:
- **Wiki**: "I remember the shit that is fading away."
- **Collection**: "There are very few places where you can see images of these guys anymore."
- **Alive**: "This bastard was alive!!" (recent trades)
- Uniform spacing between sections (`mt-8 md:mt-12`)

### WikiMainPage.tsx
- Grid of failed Web3 projects
- Search and filter functionality
- Click to view detailed wiki pages

### WikiPage.tsx
- Project obituary/history
- Achievement timeline
- Holder statistics
- Community notes

### CollectionListPage.tsx
- Complete marketplace view
- Sorting by floor price, volume, change
- Favorites/watchlist integration
- Verified collection badges

### ProjectPage.tsx
- Collection header with stats
- NFT grid/list toggle view
- Filtering and sorting options
- Real-time floor price updates

### NFTDetailPage.tsx
- Large NFT display
- Trait breakdown
- Price history chart
- Trading interface
- Similar NFTs recommendations

### MyPage.tsx
Portfolio page for **aka.bk** with:
- **Profile**: Duck mascot avatar, wallet address, portfolio stats
- **Inventory Tab**: Owned NFTs with P&L tracking
- **Watchlist Tab**: Favorite collections and items
- **Activity Tab**: Trading history

## 🎭 Theme Terminology

The graveyard theme is tastefully applied:

- ✅ **"HODL.wiki"** - Main brand (bold serif)
- ✅ **"The Web3 Graveyard"** - Tagline
- ✅ **"Wiki"** - Documentation section
- ✅ **"Collection"** - Standard marketplace term
- ✅ **"Alive"** - Recent activity feed
- ✅ **"aka.bk"** - User profile name
- ✅ **"Kaia Tomb" / "Terra Tomb"** - Thematic chain names
- ✅ **"victims"** - Holder count (thematic)
- ✅ Standard trading terms elsewhere (Floor, Volume, etc.)

## ⚠️ Important Rules

### Protected Files
**DO NOT MODIFY** unless explicitly requested:
- `/components/figma/ImageWithFallback.tsx`
- `/styles/globals.css` (typography base layer)

### Images
- For new images: Use `<ImageWithFallback>` component
- For Figma imports: Use `figma:asset/[hash].png` syntax
- Duck mascot: `figma:asset/11cbd8df7cc470d749335d55c2ef2344efca772c.png`

```jsx
import { ImageWithFallback } from './components/figma/ImageWithFallback';
import logoImage from 'figma:asset/11cbd8df7cc470d749335d55c2ef2344efca772c.png';
```

### Color Usage
Always use direct hex values for brand colors:

```jsx
// ✅ Correct
className="bg-[#00ff88] hover:bg-[#00cc6a]"
className="border-[#1a1a1a] focus:border-[#00ff88]"
className="text-[#00ff88]"

// Also acceptable for base colors
className="bg-background text-foreground border-border"
```

### Scroll Behavior
All page navigations automatically scroll to top:

```jsx
useEffect(() => {
  window.scrollTo(0, 0);
}, []);
```

## 🔧 Configuration Files

### tailwind.config.js
- Tailwind CSS 4.0
- Custom dark theme
- Extended color palette
- Responsive breakpoints

### globals.css
- Imports Cinzel font from Google Fonts
- Defines CSS variables for dark mode
- Base layer typography rules
- **Don't modify** without explicit request

## 📝 Development Guidelines

1. **Typography**: Use semantic HTML tags, not Tailwind text classes
2. **Colors**: Use hex values directly for spectral green and dark tones
3. **Spacing**: Consistent section spacing (`mt-8 md:mt-12`)
4. **Responsive**: Mobile-first with card layouts, desktop with tables/grids
5. **Icons**: Import from `lucide-react`
6. **State**: Use React hooks (useState, useEffect)
7. **Props**: TypeScript interfaces for all component props
8. **Navigation**: All pages scroll to top on mount

## 🎯 User Flows

### Browsing Collections
1. Main Page → Collection Section
2. Click "Collection" header → CollectionListPage
3. Click collection card → ProjectPage
4. Click NFT → NFTDetailPage

### Exploring Wiki
1. Main Page → Wiki Section
2. Click "Wiki" header → WikiMainPage
3. Click project card → WikiPage (detailed obituary)

### Viewing Recent Trades
1. Main Page → Alive Section
2. Click any NFT → NFTDetailPage

### Portfolio Management
1. Header → Wallet Button → MyPage (aka.bk)
2. Tabs: Inventory / Watchlist / Activity
3. Click NFT → NFTDetailPage
4. Click collection → ProjectPage

## 🎨 Brand Voice

- Professional yet playful
- Dark gothic aesthetic
- Diamond hands culture
- Data-driven trader focus
- Ironic celebration of HODLing failed projects
- Respectful documentation of Web3 history

## 📊 Data Points

### Collection/Project Data
- Floor Price
- Total Volume
- 24h Volume
- 24h Change (%)
- Holder Count / "Victims"
- Total Supply
- Listed Items

### NFT Data
- Current Price
- Last Sale Price
- Trait Rarity
- Owner History
- Price History
- Similar Items

### User Portfolio
- Total Value
- Total Items
- Listed Items
- Collections Count
- Watching Count
- P&L Tracking

## 🚧 Future Enhancements

- [ ] Real blockchain integration (Kaia network)
- [ ] Smart contract interactions
- [ ] Real-time WebSocket price updates
- [ ] Advanced filtering and search
- [ ] Community wiki editing
- [ ] Achievement/badge system for diamond hands
- [ ] Cross-chain NFT bridging
- [ ] DAO governance for wiki curation

## 📄 License

Private project for HODL.wiki

---

Built with 💎 by diamond hands, for diamond hands.

*"I remember the shit that is fading away."*
