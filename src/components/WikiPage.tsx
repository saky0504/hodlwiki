import ReactMarkdown from 'react-markdown';
import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';

interface WikiPageProps {
  projectId: string;
  onBack: () => void;
}

// Wiki content for each project
const wikiContent: Record<string, string> = {
  'terra': `# Terra (LUNA)

![Project Banner](https://images.unsplash.com/photo-1634979150381-b271f68da27d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=1200&h=400)

## Overview

**Terra (LUNA)** was a blockchain protocol that used fiat-pegged stablecoins to power price-stable global payments systems. In May 2022, it became the site of one of the largest collapses in cryptocurrency history, wiping out nearly $60 billion in market value in just 72 hours.

## History

- **Launch Date**: April 2019
- **Peak Market Cap**: $41 billion (April 2022)
- **Collapse Date**: May 9-12, 2022
- **Total Value Lost**: ~$60 billion

## Achievements

💀 **$60B ecosystem collapsed in 72 hours**

Terra was notable for:
- Revolutionary algorithmic stablecoin mechanism (UST)
- Integration with major DeFi protocols
- 20% APY on stablecoin deposits via Anchor Protocol
- Complete implosion in under a week

## The Death Spiral

### The Rise (2019-2022)

Terra's UST stablecoin and its ecosystem grew explosively:
- UST became the 3rd largest stablecoin by market cap
- Anchor Protocol offered unsustainable 20% yields
- LUNA token hit all-time high of $119
- Do Kwon became a crypto celebrity

### The Collapse (May 2022)

The algorithmic stablecoin mechanism failed catastrophically:
- **May 9**: UST begins to depeg from $1
- **May 10**: Luna Foundation Guard deploys Bitcoin reserves
- **May 11**: Death spiral accelerates, LUNA crashes 96%
- **May 12**: Trading halted, ecosystem destroyed

### The Aftermath

- LUNA price: $119 → $0.00001
- UST depegged permanently
- 280,000+ victims left holding worthless tokens
- Criminal investigations launched globally

## Statistics

| Metric | Value |
|--------|-------|
| Peak LUNA Price | $119.18 |
| Current Price | ~$0.00001 |
| Total Victims | 280,000+ |
| Value Destroyed | $60 billion |
| Time to Collapse | 72 hours |

## Notable Quotes

> "I don't debate the poor on Twitter" - Do Kwon, March 2022

> "95% of Terra critics will be poor" - Do Kwon, January 2022

## The HODL Legacy

Those who held LUNA to the bitter end experienced:
- ❌ 99.99%+ loss of investment
- ❌ Complete destruction of algorithmic stablecoin dream
- ❌ Suicide hotline posts in Terra forums
- ❌ International manhunt for Do Kwon

## Legal Status

- Do Kwon: Wanted by South Korea, USA, and Singapore
- Terraform Labs: Bankrupt
- Class Action Lawsuits: Ongoing
- Criminal Charges: Pending

---

*"Not your stablecoin, not your stability"* 💀

**Last Updated**: November 2024  
**Victims**: 280,000+  
**Status**: 💀 Dead and buried
`,

  'ftx': `# FTX Exchange

![Project Banner](https://images.unsplash.com/photo-1719464521902-4dc9595b182d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=1200&h=400)

## Overview

**FTX** was one of the world's largest cryptocurrency exchanges, valued at $32 billion at its peak. In November 2022, it collapsed in spectacular fashion after revelations that customer funds were used for risky investments through sister company Alameda Research.

## History

- **Founded**: May 2019
- **Founder**: Sam Bankman-Fried (SBF)
- **Peak Valuation**: $32 billion (January 2022)
- **Collapse Date**: November 8-11, 2022
- **Bankruptcy Filing**: November 11, 2022

## Achievements

💀 **Used customer funds for personal investments**

FTX was notable for:
- Fastest rise to top-3 crypto exchange
- Celebrity endorsements (Tom Brady, Steph Curry, Larry David)
- $135M Super Bowl stadium naming rights
- Largest fraud in crypto history

## The Fraud

### The Empire (2019-2022)

FTX appeared to be a legitimate success story:
- Massive marketing campaigns
- Political donations exceeding $40M
- SBF hailed as the "JP Morgan of crypto"
- Effective Altruism movement's poster child

### The House of Cards

Behind the scenes, FTX was:
- Loaning customer funds to Alameda Research
- Using FTT tokens as collateral
- Maintaining fraudulent balance sheets
- Operating without proper controls

### The Collapse (November 2022)

- **Nov 2**: CoinDesk reveals Alameda's balance sheet
- **Nov 6**: Binance announces FTT token sale
- **Nov 8**: Bank run begins, $6B in withdrawals
- **Nov 9**: Binance backs out of rescue deal
- **Nov 11**: FTX files for bankruptcy

## Statistics

| Metric | Value |
|--------|-------|
| Customer Funds Missing | $8+ billion |
| Total Victims | 1,000,000+ |
| FTT Price (Peak) | $79.90 |
| FTT Price (Collapse) | $1.50 |
| SBF Sentence | 25 years prison |

## The Bahamas Lifestyle

SBF and inner circle lived lavishly on customer funds:
- $300M+ in Bahamas real estate
- Private jets and yachts
- Luxury apartments for executives
- $8B "accidentally" transferred to Alameda

## Criminal Proceedings

- **Sam Bankman-Fried**: Convicted on 7 counts of fraud (25 years)
- **Caroline Ellison**: Pleaded guilty, cooperating witness
- **Gary Wang**: Pleaded guilty, cooperating witness
- **Nishad Singh**: Pleaded guilty, cooperating witness

## The HODL Legacy

FTX victims experienced:
- ❌ Total loss of funds held on exchange
- ❌ Multi-year bankruptcy proceedings
- ❌ Recovery estimated at 10-50 cents on the dollar
- ❌ Renewed calls for crypto regulation

## Notable Quotes

> "We fucked up" - Sam Bankman-Fried, November 2022

> "Customer funds are safe" - FTX, November 7, 2022 (4 days before bankruptcy)

---

*"Effective Altruism: Stealing effectively from everyone"* 💀

**Last Updated**: November 2024  
**Victims**: 1,000,000+  
**Status**: 💀 Bankrupt, founder in prison
`,

  'metakongz': `# MetaKongz

![Project Banner](https://images.unsplash.com/photo-1602023443712-d527fae4d743?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=1200&h=400)

## Overview

**MetaKongz** was an NFT project that promised a revolutionary metaverse experience with utility, gaming, and community rewards. Like thousands of similar projects, it overpromised and underdelivered, becoming another cautionary tale in the NFT graveyard.

## History

- **Launch Date**: September 2021
- **Total Supply**: 10,000 Kongz
- **Mint Price**: 0.08 ETH
- **Peak Floor Price**: 1.2 ETH (November 2021)
- **Current Floor**: 0.001 ETH

## Achievements

💀 **Promised metaverse, delivered JPEGs**

MetaKongz promised:
- Immersive metaverse experience
- Play-to-earn gaming ecosystem
- Token rewards and staking
- Celebrity partnerships and brand deals

What was actually delivered:
- JPEGs of apes
- A Discord server
- Broken promises
- Radio silence

## The Roadmap (That Never Was)

### Phase 1: The Hype ✅
- Launch 10,000 unique Kongz
- Build strong community
- Create Twitter hype
- Sell out in 3 hours

### Phase 2: The Promises ❌
- Metaverse land acquisition
- 3D avatar integration
- Partnership announcements
- Token launch ($KONG)

### Phase 3: The Abandonment ❌
- Play-to-earn game development
- Metaverse casino
- Celebrity endorsements
- Real-world utilities

### Phase 4: The Reality ✅
- Team goes silent
- Discord becomes graveyard
- Floor price crashes 99%
- Founders move to "new project"

## Statistics

| Metric | Value |
|--------|-------|
| Total Supply | 10,000 |
| Mint Price | 0.08 ETH |
| ATH Floor | 1.2 ETH |
| Current Floor | 0.001 ETH |
| Loss from ATH | -99.9% |
| Victims (Holders) | 45,000 |

## The Team

- **Founder**: Anonymous (of course)
- **Artist**: "World-class" (definitely not Fiverr)
- **Developers**: "Experienced team" (vanished)
- **Community Manager**: Last seen November 2021

## Discord Evolution

**November 2021**: 50,000 members, 24/7 activity, moon emojis everywhere

**December 2021**: "Wen metaverse?", mods delete FUD

**February 2022**: "Guys I think we got rugged"

**June 2022**: Last message from founder: "Taking a break for mental health"

**2024**: Digital tumbleweeds, spam bots, despair

## The HODL Legacy

MetaKongz diamond hands experienced:
- ❌ 99.9% portfolio destruction
- ❌ Valuable lessons about "utility"
- ❌ Permanent JPEG ownership
- ❌ A story to tell at parties

## Lessons Learned

1. Anonymous teams = Red flag 🚩
2. "Metaverse" in 2021 = Vaporware 
3. Roadmaps are fiction
4. JPEGs are just JPEGs
5. Diamond hands sometimes = bag holding

---

*"The only metaverse was the friends we rugged along the way"* 💀

**Last Updated**: November 2024  
**Victims**: 45,000  
**Status**: 💀 Rugged, founders vanished
`,

  'klay': `# Klaytn (KLAY)

![Project Banner](https://images.unsplash.com/photo-1639322537231-2f206e06af84?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=1200&h=400)

## Overview

**Klaytn (KLAY)** is a blockchain platform developed by South Korean internet giant Kakao. Once touted as the "Ethereum of Asia," KLAY token has experienced a catastrophic decline from its all-time high, teaching investors that corporate backing doesn't guarantee success.

## History

- **Launch Date**: June 2019
- **Developer**: Ground X (Kakao subsidiary)
- **All-Time High**: $4.38 (March 2021)
- **Current Price**: ~$0.12 (2024)
- **Total Decline**: -97% from ATH

## Achievements

💀 **From $4 to $0.12 - A masterclass in gravity**

Klaytn was promoted as:
- Enterprise-grade blockchain
- Backed by Kakao (50M+ users)
- Korean crypto regulations compliant
- The future of Asian Web3

Reality delivered:
- Endless token inflation
- Limited adoption outside Korea
- Failed to compete with Ethereum/Polygon
- Spectacular price collapse

## The Korean Dream

### The Hype (2019-2021)

Klaytn launched with massive expectations:
- Kakao's blockchain subsidiary Ground X
- Partnerships with major Korean companies
- Government blockchain projects
- Integration with KakaoTalk messenger

### The Corporate Advantage (That Wasn't)

Supposed advantages:
- 50+ million potential users via Kakao ecosystem
- Deep pockets for development
- Regulatory compliance in strict Korean market
- Enterprise partnerships

Actual results:
- Users didn't care about blockchain
- Money couldn't buy adoption
- Regulations changed nothing
- Partnerships were meaningless

### The Decline (2021-2024)

- Token price in free fall
- TVL dried up
- DeFi ecosystem never materialized
- NFT projects migrated to Ethereum
- Investors learned expensive lessons

## Statistics

| Metric | Value |
|--------|-------|
| All-Time High | $4.38 |
| Current Price | $0.12 |
| Decline from ATH | -97.3% |
| Market Cap Peak | $13.5 billion |
| Market Cap Current | ~$400 million |
| Victims (Holders) | 156,000+ |

## The Tokenomics Disaster

KLAY's inflation schedule was brutal:
- Heavy token unlocks throughout 2021-2023
- Foundation selling pressure
- Ecosystem fund dumps
- No buy pressure to absorb supply

Result: Continuous downward pressure on price

## Notable Projects (RIP)

**Klaytn NFTs**: 
- KlayCity: Ghost town
- Sunmiya Club: Floor = 0
- Pala: Nobody remembers this

**Klaytn DeFi**:
- KlaySwap: Volume dried up
- Kleva: Abandoned
- Kokoa Finance: Dead

## The HODL Experience

KLAY diamond hands experienced:
- ❌ 97% loss from ATH
- ❌ Endless "bullish announcements" with no price action
- ❌ Watching Ethereum outperform 10x
- ❌ Learning that corporate backing means nothing

## Lessons from KLAY

1. Corporate blockchain ≠ Success
2. Massive user base ≠ Adoption
3. "Enterprise grade" is marketing speak
4. Tokenomics matter more than partnerships
5. Asia doesn't need "Ethereum of Asia"

## Current Status (2024)

- Merged with Finschia to become "Kaia"
- Still bleeding market cap
- Still making "partnership announcements"
- Still disappointing holders
- Still a case study in failure

---

*"We have Ethereum at home" - Ethereum at home:* 💀

**Last Updated**: November 2024  
**Victims**: 156,000+  
**Status**: 💀 Down 97%, dreams shattered
`,

  'kwon-do': `# Do Kwon - The Runaway Founder

![Project Banner](https://images.unsplash.com/photo-1622570230304-a37c75da9d70?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&w=1200&h=400)

## Overview

**Do Kwon** (권도형) is the infamous founder of Terraform Labs and creator of the Terra/LUNA ecosystem. After orchestrating one of the largest financial collapses in crypto history, he became an international fugitive before being arrested in Montenegro with fake documents.

## History

- **Born**: September 6, 1991 (South Korea)
- **Education**: Stanford University (Computer Science)
- **Founded**: Terraform Labs (2018)
- **Collapse**: May 2022
- **Arrested**: March 2023 (Montenegro)
- **Status**: Awaiting extradition

## Achievements

💀 **On the run, but tweets still bullish**

Do Kwon's legacy includes:
- Destroying $60 billion in value
- Ruining 280,000+ lives
- Fleeing multiple countries
- Getting caught with fake passport
- Still posting on Twitter from jail

## The Hubris Chronicles

### Pre-Collapse Tweets

**March 2022**:
> "I don't debate the poor on Twitter, and sorry I don't have time to read through your articles"

**January 2022**:
> "95% of people critiquing algorithmic stablecoins don't understand them"

**December 2021**:
> "Terra will be the biggest blockchain in the world"

### Post-Collapse Response

**May 11, 2022** (during collapse):
> "Deploying more capital - steady lads"

**May 13, 2022** (after losing $60B):
> "I am heartbroken about the pain my invention has brought on all of you"

## The Run

### Timeline of Evasion

**May 2022**: Terra collapses, Do Kwon disappears from Seoul

**July 2022**: Claims he's "not on the run" while location unknown

**September 2022**: Interpol issues Red Notice

**October 2022**: South Korean prosecutors issue arrest warrant

**November 2022**: Allegedly spotted in Dubai

**December 2022**: Assets frozen globally

**January 2023**: Rumored to be in Serbia

**March 2023**: Arrested at Montenegro airport with fake Costa Rican passport

## The Arrest

Do Kwon was caught at Podgorica Airport attempting to fly to Dubai using:
- Fake Costa Rican passport
- Fake Belgian passport
- Forged documents
- Hubris

He claimed he was "just trying to get to Singapore" 💀

## Legal Proceedings

### Criminal Charges

**South Korea**:
- Fraud
- Breach of Capital Markets Act
- Embezzlement

**United States (SEC)**:
- Securities fraud
- Commodities fraud
- Wire fraud

**Singapore**:
- Investigation ongoing

### Extradition Battle

Both South Korea and USA want him:
- Montenegro courts deciding who gets first dibs
- Could face decades in prison
- Multiple billion-dollar lawsuits pending

## The Twitter Saga

Even after arrest, Do Kwon's Twitter remains a monument to hubris:

**Pinned Tweet** (still up):
> "All eyes on Terra"

**Last Tweet Before Arrest**:
> "Price is just a number"

Ratio'd replies: Infinite

## Statistics

| Metric | Value |
|--------|-------|
| Value Destroyed | $60 billion |
| Lives Ruined | 280,000+ |
| Countries Fled | 4+ |
| Fake Passports | 2 |
| Prison Time (Est.) | 40+ years |
| Twitter Followers | 320,000 (monument) |

## The HODL Legacy

Do Kwon's victims experienced:
- ❌ Complete loss of life savings
- ❌ Suicide epidemic in Terra community
- ❌ No remorse from founder
- ❌ Watching him flee justice for months
- ❌ His smug tweets as evidence in court

## Cultural Impact

Do Kwon became:
- Symbol of crypto hubris
- Case study in fraud
- Meme material for years
- Reason for regulation
- Warning to future scammers

## Quotes That Aged Like Milk

> "I don't debate the poor" - Man now in Montenegrin prison

> "Even if it fails, I won't be sorry" - Narrator: He was sorry

> "Terra will flip Ethereum" - Terra flipped to $0

---

*"Do Kwon did known, but did it anyway"* 💀

**Last Updated**: November 2024  
**Victims**: 320,000+  
**Status**: 💀 In custody, reputation destroyed forever
`,
};

export function WikiPage({ projectId, onBack }: WikiPageProps) {
  const content = wikiContent[projectId] || '# Project Not Found\n\nThis wiki page does not exist yet.';

  // Scroll to top when page loads or projectId changes
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [projectId]);

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      <div className="container mx-auto px-3 md:px-4 py-4 md:py-8 max-w-4xl">
        {/* Back Button */}
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-gray-400 hover:text-[#00ff88] transition-colors mb-6 md:mb-8"
        >
          <ArrowLeft className="w-4 h-4 md:w-5 md:h-5" />
          <span className="text-sm md:text-base">Back to Graveyard</span>
        </button>

        {/* Wiki Content */}
        <article className="prose prose-invert prose-lg max-w-none">
          <div className="wiki-content">
            <ReactMarkdown
              components={{
                h1: ({ children }) => (
                  <h1 className="text-3xl md:text-5xl mb-4 md:mb-6 pb-3 md:pb-4 border-b border-[#2a2a2a]" style={{ fontFamily: 'serif' }}>
                    {children}
                  </h1>
                ),
                h2: ({ children }) => (
                  <h2 className="text-2xl md:text-3xl mt-8 md:mt-12 mb-3 md:mb-4" style={{ fontFamily: 'serif' }}>
                    {children}
                  </h2>
                ),
                h3: ({ children }) => (
                  <h3 className="text-xl md:text-2xl mt-6 md:mt-8 mb-2 md:mb-3" style={{ fontFamily: 'serif' }}>
                    {children}
                  </h3>
                ),
                p: ({ children }) => (
                  <p className="text-sm md:text-base text-gray-300 leading-relaxed mb-3 md:mb-4">
                    {children}
                  </p>
                ),
                ul: ({ children }) => (
                  <ul className="list-disc list-inside text-gray-300 space-y-2 mb-3 md:mb-4 text-sm md:text-base">
                    {children}
                  </ul>
                ),
                ol: ({ children }) => (
                  <ol className="list-decimal list-inside text-gray-300 space-y-2 mb-3 md:mb-4 text-sm md:text-base">
                    {children}
                  </ol>
                ),
                li: ({ children }) => (
                  <li className="text-gray-300">
                    {children}
                  </li>
                ),
                blockquote: ({ children }) => (
                  <blockquote className="border-l-4 border-[#00ff88] pl-4 italic text-gray-400 my-6">
                    {children}
                  </blockquote>
                ),
                code: ({ children }) => (
                  <code className="bg-[#1a1a1a] px-2 py-1 rounded text-[#00ff88] text-sm">
                    {children}
                  </code>
                ),
                table: ({ children }) => (
                  <div className="overflow-x-auto my-6">
                    <table className="w-full border-collapse border border-[#2a2a2a]">
                      {children}
                    </table>
                  </div>
                ),
                thead: ({ children }) => (
                  <thead className="bg-[#1a1a1a]">
                    {children}
                  </thead>
                ),
                th: ({ children }) => (
                  <th className="border border-[#2a2a2a] px-4 py-2 text-left text-[#00ff88]">
                    {children}
                  </th>
                ),
                td: ({ children }) => (
                  <td className="border border-[#2a2a2a] px-4 py-2 text-gray-300">
                    {children}
                  </td>
                ),
                hr: () => (
                  <hr className="border-t border-[#2a2a2a] my-8" />
                ),
                a: ({ children, href }) => (
                  <a
                    href={href}
                    className="text-[#00ff88] hover:underline"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {children}
                  </a>
                ),
                img: ({ src, alt }) => (
                  <img
                    src={src}
                    alt={alt}
                    className="w-full rounded-lg border border-[#2a2a2a] my-6"
                  />
                ),
                strong: ({ children }) => (
                  <strong className="text-white font-semibold">
                    {children}
                  </strong>
                ),
                em: ({ children }) => (
                  <em className="text-gray-400 italic">
                    {children}
                  </em>
                ),
              }}
            >
              {content}
            </ReactMarkdown>
          </div>
        </article>
      </div>
    </div>
  );
}