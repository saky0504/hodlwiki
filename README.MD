# HODL.wiki - The Web3 Graveyard

> Where Diamond Hands Meet Their Final Rest 💎🪦

A dark gothic-themed NFT marketplace built for the Kaia blockchain, celebrating the ironic spirit of diamond hands who HODL even failed Web3 projects to the end.

## 🚀 Quick Start

```bash
npm install
npm run dev
```

## 📁 Project Structure

```
/
├── src/
│   ├── App.tsx              # Main app with routing
│   ├── components/          # React components
│   ├── hooks/               # Custom hooks
│   └── utils/               # Utilities
├── styles/
│   └── globals.css          # CSS variables & base styles
└── imports/                 # Image assets
```

## 🎨 Design Rules

### Typography
- **Use semantic HTML tags** (h1, h2, h3, p) instead of Tailwind text classes
- **Logo Font**: Bold serif (Cinzel from Google Fonts)
- **Headers**: Serif styling with `fontFamily: 'serif'`
- **Base styles**: Defined in `/styles/globals.css` under `@layer base`

```jsx
// ✅ Correct
<h1 style={{ fontFamily: 'serif' }}>HODL.wiki</h1>
<p>Description text</p>

// ❌ Avoid
<h1 className="text-3xl font-bold">
```

### Colors
Always use direct hex values for brand colors:

```jsx
// ✅ Correct
className="bg-[#00ff88] border-[#1a1a1a] text-[#00ff88]"

// Also acceptable for base colors
className="bg-background text-foreground border-border"
```

### Spacing
- Consistent section spacing: `mt-8 md:mt-12`
- Mobile-first approach
- Card layouts on mobile (`< 768px`)
- Table/grid layouts on desktop (`≥ 768px`)

### Images
- Use `<ImageWithFallback>` component for new images
- For Figma imports: Use `figma:asset/[hash].png` syntax
- Placeholder: Use `logo.png` as fallback

```jsx
import { ImageWithFallback } from './components/figma/ImageWithFallback';
```

### Scroll Behavior
All page navigations automatically scroll to top:

```jsx
useEffect(() => {
  window.scrollTo(0, 0);
}, []);
```

## 🗺️ Page Routing

| Route | Component | Description |
|-------|-----------|-------------|
| `graveyard` | `MainPage.tsx` | Main page with Wiki/Collection/Alive sections |
| `wiki-main` | `WikiMainPage.tsx` | Browse all documented Web3 projects |
| `wiki` | `WikiPage.tsx` | Individual project wiki page |
| `collections` | `CollectionListPage.tsx` | Full marketplace collection list |
| `project` | `ProjectPage.tsx` | Individual collection detail |
| `nft-detail` | `NFTDetailPage.tsx` | Single NFT detail page |
| `mausoleum` | `MyPage.tsx` | User portfolio (aka.bk) |

## ⚠️ Protected Files

**DO NOT MODIFY** unless explicitly requested:
- `/components/figma/ImageWithFallback.tsx`
- `/styles/globals.css` (typography base layer)

## 📝 Development Guidelines

1. **Typography**: Use semantic HTML tags, not Tailwind text classes
2. **Colors**: Use hex values directly for spectral green (#00ff88) and dark tones
3. **Spacing**: Consistent section spacing (`mt-8 md:mt-12`)
4. **Responsive**: Mobile-first with card layouts, desktop with tables/grids
5. **Icons**: Import from `lucide-react`
6. **State**: Use React hooks (useState, useEffect)
7. **Props**: TypeScript interfaces for all component props
8. **Navigation**: All pages scroll to top on mount

## 🎭 Theme Terminology

- **"HODL.wiki"** - Main brand (bold serif)
- **"The Web3 Graveyard"** - Tagline
- **"Wiki"** - Documentation section
- **"Collection"** - Standard marketplace term
- **"Alive"** - Recent activity feed
- **"aka.bk"** - User profile name
- **"Kaia Tomb" / "Terra Tomb"** - Thematic chain names
- **"victims"** - Holder count (thematic)

## 🔧 Tech Stack

- **React 18** with TypeScript
- **Tailwind CSS 4.0** (custom dark gothic theme)
- **Vite** (build tool)
- **lucide-react** (icons)

---

Built with 💎 by diamond hands, for diamond hands.

*"I remember the shit that is fading away."*
