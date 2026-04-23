import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, Zap, Shield, Users, TrendingDown, Eye, Sparkles } from 'lucide-react'
import AuctionCard from '../components/AuctionCard'

// Demo/mock auctions for when backend isn't running
const DEMO_AUCTIONS = [
  {
    contractAddress: '0x1111111111111111111111111111111111111111',
    auctionType: 'DUTCH',
    assetName: 'Cosmic Genesis NFT #001',
    startPrice: '1000000000000000000',
    reservePrice: '100000000000000000',
    currentPrice: '650000000000000000',
    endTime: Math.floor(Date.now() / 1000) + 3600,
    status: 'ACTIVE',
    assetImage: '',
  },
  {
    contractAddress: '0x2222222222222222222222222222222222222222',
    auctionType: 'BLIND',
    assetName: 'Nebula Art Collection',
    reservePrice: '50000000000000000',
    biddingEnd: Math.floor(Date.now() / 1000) + 1800,
    status: 'ACTIVE',
    assetImage: '',
  },
  {
    contractAddress: '0x3333333333333333333333333333333333333333',
    auctionType: 'FRACTIONAL',
    assetName: 'Rare Picasso Sketch',
    targetPrice: '5000000000000000000',
    totalRaised: '2100000000000000000',
    fundingProgress: 42,
    deadline: Math.floor(Date.now() / 1000) + 7200,
    status: 'ACTIVE',
    assetImage: '',
  },
  {
    contractAddress: '0x4444444444444444444444444444444444444444',
    auctionType: 'DUTCH',
    assetName: 'CyberPunk Horizon #7',
    startPrice: '2000000000000000000',
    reservePrice: '200000000000000000',
    currentPrice: '1200000000000000000',
    endTime: Math.floor(Date.now() / 1000) + 5400,
    status: 'ACTIVE',
  },
  {
    contractAddress: '0x5555555555555555555555555555555555555555',
    auctionType: 'FRACTIONAL',
    assetName: 'Banksy Street Art Original',
    targetPrice: '10000000000000000000',
    totalRaised: '8700000000000000000',
    fundingProgress: 87,
    deadline: Math.floor(Date.now() / 1000) + 900,
    status: 'ACTIVE',
  },
  {
    contractAddress: '0x6666666666666666666666666666666666666666',
    auctionType: 'BLIND',
    assetName: 'Digital Renaissance #3',
    reservePrice: '300000000000000000',
    biddingEnd: Math.floor(Date.now() / 1000) + 2700,
    status: 'ACTIVE',
  },
]

const FEATURES = [
  { icon: TrendingDown, title: 'Dutch Auctions',         desc: 'Descending price auctions — the first to buy wins. Price drops until someone acts.',    color: '#f59e0b' },
  { icon: Eye,          title: 'Sealed Bid',             desc: 'Commit-reveal mechanism prevents front-running. Submit encrypted bids for maximum privacy.', color: '#a78bfa' },
  { icon: Users,        title: 'Fractional Ownership',   desc: 'Co-own valuable assets. Contribute ETH and receive ERC-20 tokens proportional to your share.', color: '#06b6d4' },
  { icon: Shield,       title: 'Secure by Design',       desc: 'ReentrancyGuard, commit-reveal anti-frontrunning, and OpenZeppelin battle-tested contracts.', color: '#10b981' },
]

const STATS = [
  { label: 'Total Volume', value: '2,847 ETH' },
  { label: 'Auctions Created', value: '1,293' },
  { label: 'Active Bidders', value: '8,471' },
  { label: 'Assets Fractionalized', value: '342' },
]

export default function HomePage() {
  const [auctions, setAuctions] = useState(DEMO_AUCTIONS)

  useEffect(() => {
    fetch('/api/auctions?limit=6')
      .then(r => r.ok ? r.json() : null)
      .then(data => { 
        if (data?.auctions) {
          const realAddrs = new Set(data.auctions.map(a => a.contractAddress.toLowerCase()))
          const filteredDemo = DEMO_AUCTIONS.filter(a => !realAddrs.has(a.contractAddress.toLowerCase()))
          setAuctions([...data.auctions, ...filteredDemo].slice(0, 6))
        }
      })
      .catch(() => {})
  }, [])

  return (
    <div>
      {/* Hero */}
      <section style={{ padding: '80px 24px 100px', textAlign: 'center', maxWidth: 900, margin: '0 auto' }}>
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8,
                        background: 'rgba(124,58,237,0.12)', border: '1px solid rgba(124,58,237,0.3)',
                        borderRadius: 999, padding: '6px 16px', marginBottom: 32,
                        fontSize: 13, color: '#a78bfa', fontWeight: 500 }}>
            <Sparkles size={14} />
            The Future of Auction Finance is Here
          </div>

          <h1 style={{ fontSize: 'clamp(40px, 6vw, 76px)', fontWeight: 900, lineHeight: 1.1,
                       fontFamily: "'Space Grotesk', sans-serif", marginBottom: 24 }}>
            <span className="gradient-text">Multi-Type Web3</span>
            <br />
            <span style={{ color: '#f1f5f9' }}>Auction Platform</span>
          </h1>

          <p style={{ fontSize: 18, color: '#94a3b8', maxWidth: 600, margin: '0 auto 40px', lineHeight: 1.7 }}>
            Conduct Dutch, Sealed-Bid, and Fractional auctions on-chain. 
            Fully trustless, anti-front-running, and verifiable by design.
          </p>

          <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/explore">
              <motion.button
                id="hero-explore-btn"
                whileHover={{ scale: 1.04, y: -2 }}
                whileTap={{ scale: 0.96 }}
                className="btn-primary"
                style={{ fontSize: 16, padding: '14px 32px', display: 'flex', alignItems: 'center', gap: 8 }}
              >
                Explore Auctions <ArrowRight size={18} />
              </motion.button>
            </Link>
            <Link to="/create">
              <motion.button
                id="hero-create-btn"
                whileHover={{ scale: 1.04, y: -2 }}
                whileTap={{ scale: 0.96 }}
                className="btn-secondary"
                style={{ fontSize: 16, padding: '14px 32px' }}
              >
                Create Auction
              </motion.button>
            </Link>
          </div>
        </motion.div>

        {/* Stats row */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.5 }}
          style={{ display: 'flex', justifyContent: 'center', gap: 40, marginTop: 64, flexWrap: 'wrap' }}
        >
          {STATS.map(({ label, value }) => (
            <div key={label} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 28, fontWeight: 800, fontFamily: "'Space Grotesk', sans-serif" }}
                   className="gradient-text">{value}</div>
              <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>{label}</div>
            </div>
          ))}
        </motion.div>
      </section>

      {/* Features */}
      <section style={{ padding: '0 24px 80px', maxWidth: 1280, margin: '0 auto' }}>
        <h2 style={{ textAlign: 'center', fontSize: 34, fontWeight: 800, marginBottom: 48,
                     fontFamily: "'Space Grotesk', sans-serif" }}>
          Three Auction Types. <span className="gradient-text">One Platform.</span>
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 20 }}>
          {FEATURES.map(({ icon: Icon, title, desc, color }, i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="glass-card"
              style={{ padding: '28px 24px' }}
            >
              <div style={{ width: 48, height: 48, background: `rgba(${hexToRgb(color)},0.12)`,
                            border: `1px solid rgba(${hexToRgb(color)},0.3)`, borderRadius: 14,
                            display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
                <Icon size={24} color={color} />
              </div>
              <h3 style={{ fontWeight: 700, fontSize: 18, marginBottom: 10 }}>{title}</h3>
              <p style={{ color: '#64748b', fontSize: 14, lineHeight: 1.7 }}>{desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Featured auctions */}
      <section style={{ padding: '0 24px 100px', maxWidth: 1280, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 32, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h2 style={{ fontSize: 30, fontWeight: 800, fontFamily: "'Space Grotesk', sans-serif" }}>
              Featured <span className="gradient-text">Auctions</span>
            </h2>
            <p style={{ color: '#64748b', marginTop: 4 }}>Live auctions happening right now</p>
          </div>
          <Link to="/explore">
            <button className="btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              View All <ArrowRight size={16} />
            </button>
          </Link>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
          {auctions.map((auction, i) => (
            <AuctionCard key={auction.contractAddress} auction={auction} index={i} />
          ))}
        </div>
      </section>
    </div>
  )
}

// Helper: hex color to rgb string
function hexToRgb(hex) {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `${r},${g},${b}`
}
