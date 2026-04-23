import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { ethers } from 'ethers'
import { Link } from 'react-router-dom'
import { Wallet, TrendingDown, Eye, Users, PieChart, ArrowUpRight, Trophy, Coins } from 'lucide-react'
import { useWallet } from '../context/WalletContext'
import { PieChart as RePieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import AuctionCard from '../components/AuctionCard'

const MOCK_PORTFOLIO = {
  bids: [
    { auctionAddress: '0x1111111111111111111111111111111111111111', assetName: 'Cosmic Genesis NFT #001', type: 'DUTCH', status: 'WON', amount: '0.65 ETH' },
    { auctionAddress: '0x2222222222222222222222222222222222222222', assetName: 'Nebula Art Collection',   type: 'BLIND', status: 'PENDING', amount: '0.08 ETH' },
    { auctionAddress: '0x6666666666666666666666666666666666666666', assetName: 'Digital Renaissance #3',  type: 'BLIND', status: 'LOST', amount: '0.35 ETH' },
  ],
  fractions: [
    { auctionAddress: '0x3333333333333333333333333333333333333333', assetName: 'Rare Picasso Sketch',        tokenSymbol: 'PCO',     balance: 42000,  totalSupply: 1000000, valueEth: '0.21' },
    { auctionAddress: '0x5555555555555555555555555555555555555555', assetName: 'Banksy Street Art Original', tokenSymbol: 'BANK',    balance: 87000,  totalSupply: 1000000, valueEth: '0.87' },
    { auctionAddress: '0x8888888888888888888888888888888888888888', assetName: 'Monet Water Lilies',         tokenSymbol: 'MONET',   balance: 15000,  totalSupply: 1000000, valueEth: '0.045' },
  ]
}

const STATUS_COLORS = { WON: '#10b981', LOST: '#ef4444', PENDING: '#f59e0b' }
const TYPE_COLORS   = { DUTCH: '#f59e0b', BLIND: '#a78bfa', FRACTIONAL: '#06b6d4' }
const TYPE_ICONS    = { DUTCH: TrendingDown, BLIND: Eye, FRACTIONAL: Users }

export default function PortfolioPage() {
  const { account, isConnected, connect, balance } = useWallet()
  const [portfolio, setPortfolio] = useState(null)
  const [tab, setTab]             = useState('bids')

  useEffect(() => {
    if (!account) return
    Promise.all([
      fetch(`/api/bids?bidder=${account}`).then(r => r.ok ? r.json() : null),
      fetch(`/api/auctions?creator=${account}`).then(r => r.ok ? r.json() : null)
    ]).then(([bidsData, createdData]) => {
      const realBids = bidsData?.bids || []
      const realAddrs = new Set(realBids.map(b => b.auctionAddress?.toLowerCase()))
      const filteredMockBids = MOCK_PORTFOLIO.bids.filter(b => !realAddrs.has(b.auctionAddress?.toLowerCase()))
      
      const realCreated = createdData?.auctions || []

      setPortfolio({
        bids: [...realBids, ...filteredMockBids],
        fractions: MOCK_PORTFOLIO.fractions, // keep mock fractions for display
        created: realCreated
      })
    }).catch(() => setPortfolio({ ...MOCK_PORTFOLIO, created: [] }))
  }, [account])

  // If not connected
  if (!isConnected) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '70vh', padding: 24 }}>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card" style={{ padding: 48, textAlign: 'center', maxWidth: 400 }}>
          <Wallet size={64} color="#7c3aed" style={{ margin: '0 auto 24px', opacity: 0.7 }} />
          <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 12 }}>Connect Your Wallet</h2>
          <p style={{ color: '#64748b', marginBottom: 28, lineHeight: 1.7 }}>
            Connect MetaMask to view your bids, won auctions, and fractional ownership portfolio.
          </p>
          <button id="portfolio-connect-btn" className="btn-primary" onClick={connect} style={{ width: '100%', fontSize: 16, padding: '14px 0' }}>
            Connect Wallet
          </button>
        </motion.div>
      </div>
    )
  }

  const fractions = portfolio?.fractions || []
  const bids      = portfolio?.bids || []
  const created   = portfolio?.created || []
  const totalFracValue = fractions.reduce((s, f) => s + parseFloat(f.valueEth || 0), 0).toFixed(3)

  const PIE_DATA = fractions.map(f => ({
    name: f.tokenSymbol,
    value: parseFloat(f.valueEth),
  }))
  const PIE_COLORS = ['#06b6d4', '#7c3aed', '#f59e0b', '#10b981', '#ec4899']

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', padding: '48px 24px' }}>
      <div style={{ marginBottom: 40 }}>
        <h1 style={{ fontSize: 38, fontWeight: 900, fontFamily: "'Space Grotesk', sans-serif", marginBottom: 8 }}>
          My <span className="gradient-text">Portfolio</span>
        </h1>
        <p style={{ color: '#64748b' }}>{account?.slice(0,8)}...{account?.slice(-6)} · {balance} ETH</p>
      </div>

      {/* Summary cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 40 }}>
        {[
          { label: 'Total Bids', value: bids.length, icon: Trophy, color: '#a78bfa' },
          { label: 'Fractions Owned', value: fractions.length, icon: Coins, color: '#06b6d4' },
          { label: 'Fraction Value', value: `${totalFracValue} ETH`, icon: PieChart, color: '#10b981' },
          { label: 'Won Auctions', value: bids.filter(b => b.status === 'WON').length, icon: TrendingDown, color: '#f59e0b' },
        ].map(({ label, value, icon: Icon, color }) => (
          <motion.div key={label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card" style={{ padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <div style={{ width: 36, height: 36, background: `rgba(${hexToRgb(color)},0.12)`, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon size={18} color={color} />
              </div>
              <p style={{ fontSize: 12, color: '#64748b' }}>{label}</p>
            </div>
            <p style={{ fontSize: 26, fontWeight: 800, fontFamily: "'Space Grotesk', sans-serif", color }}>{value}</p>
          </motion.div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 24, background: 'rgba(255,255,255,0.03)', borderRadius: 12, padding: 4, width: 'fit-content' }}>
        {[
          { key: 'bids', label: 'My Bids' }, 
          { key: 'fractions', label: 'Fractional Ownership' },
          { key: 'created', label: 'Auctions Created' }
        ].map(({ key, label }) => (
          <button
            key={key}
            id={`tab-${key}`}
            onClick={() => setTab(key)}
            style={{
              padding: '9px 20px', borderRadius: 9, border: 'none', cursor: 'pointer',
              fontSize: 14, fontWeight: 600, transition: 'all 0.2s',
              background: tab === key ? 'rgba(124,58,237,0.2)' : 'transparent',
              color: tab === key ? '#a78bfa' : '#64748b',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Bids tab */}
      {tab === 'bids' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {bids.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 0', color: '#475569' }}>
              <Trophy size={48} style={{ margin: '0 auto 16px', opacity: 0.3 }} />
              <p>No bids yet. Start bidding!</p>
            </div>
          ) : bids.map((bid, i) => {
            const Icon = TYPE_ICONS[bid.type] || TrendingDown
            const color = TYPE_COLORS[bid.type] || '#a78bfa'
            const statusColor = STATUS_COLORS[bid.status] || '#94a3b8'
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="glass-card glass-card-hover"
                style={{ padding: '20px 24px', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}
              >
                <div style={{ width: 44, height: 44, background: `rgba(${hexToRgb(color)},0.12)`, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Icon size={22} color={color} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontWeight: 700, fontSize: 16, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {bid.assetName || bid.auctionAddress}
                  </p>
                  <p style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                    {bid.auctionAddress?.slice(0,8)}...{bid.auctionAddress?.slice(-6)} · {bid.type || bid.bidType}
                  </p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ fontWeight: 700, color, fontSize: 18, fontFamily: "'Space Grotesk', sans-serif" }}>
                    {bid.amount}
                  </p>
                  <span style={{
                    fontSize: 11, fontWeight: 700, padding: '3px 8px',
                    borderRadius: 999, background: `rgba(${hexToRgb(statusColor)},0.15)`,
                    color: statusColor, border: `1px solid rgba(${hexToRgb(statusColor)},0.3)`,
                  }}>{bid.status || 'ACTIVE'}</span>
                </div>
                <Link to={`/auction/${bid.auctionAddress}`}>
                  <button className="btn-secondary" style={{ padding: '8px 12px', flexShrink: 0 }}>
                    <ArrowUpRight size={16} />
                  </button>
                </Link>
              </motion.div>
            )
          })}
        </div>
      )}

      {/* Fractions tab */}
      {tab === 'fractions' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 24, alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {fractions.map((f, i) => {
              const pct = ((f.balance / f.totalSupply) * 100).toFixed(2)
              const color = PIE_COLORS[i % PIE_COLORS.length]
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.07 }}
                  className="glass-card glass-card-hover"
                  style={{ padding: '20px 24px' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                    <div>
                      <p style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>{f.assetName}</p>
                      <p style={{ fontSize: 12, color: '#64748b' }}>{f.tokenSymbol} Token</p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <p style={{ fontWeight: 800, fontSize: 22, fontFamily: "'Space Grotesk', sans-serif", color }}>{pct}%</p>
                      <p style={{ fontSize: 12, color: '#64748b' }}>ownership</p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: '#94a3b8', marginBottom: 10 }}>
                    <span>{f.balance?.toLocaleString()} / {f.totalSupply?.toLocaleString()} tokens</span>
                    <span style={{ color: '#10b981', fontWeight: 600 }}>≈ {f.valueEth} ETH</span>
                  </div>
                  <div className="progress-bar">
                    <motion.div className="progress-fill" style={{ background: color }}
                      initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1, delay: i * 0.1 }} />
                  </div>
                </motion.div>
              )
            })}
          </div>

          {/* Pie chart */}
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="glass-card" style={{ padding: '24px 20px', position: 'sticky', top: 88 }}>
            <h3 style={{ fontWeight: 700, marginBottom: 20, textAlign: 'center' }}>Ownership Distribution</h3>
            <ResponsiveContainer width="100%" height={220}>
              <RePieChart>
                <Pie data={PIE_DATA} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={4} dataKey="value">
                  {PIE_DATA.map((_, idx) => <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: 'rgba(15,15,30,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 10, color: '#f1f5f9' }}
                  formatter={v => [`${v} ETH`, 'Value']} />
              </RePieChart>
            </ResponsiveContainer>
            <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {PIE_DATA.map((d, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 10, height: 10, borderRadius: 2, background: PIE_COLORS[i % PIE_COLORS.length] }} />
                  <span style={{ fontSize: 13, color: '#94a3b8', flex: 1 }}>{d.name}</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: PIE_COLORS[i % PIE_COLORS.length] }}>{d.value} ETH</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      )}

      {/* Created tab */}
      {tab === 'created' && (
        <div>
          {created.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 0', color: '#475569' }}>
              <TrendingDown size={48} style={{ margin: '0 auto 16px', opacity: 0.3 }} />
              <p>You haven't created any auctions yet.</p>
              <Link to="/create">
                <button className="btn-primary" style={{ marginTop: 16, padding: '10px 24px' }}>Create Your First Auction</button>
              </Link>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
              {created.map((auction, i) => (
                <AuctionCard key={auction.contractAddress} auction={auction} index={i} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function hexToRgb(hex) {
  if (!hex || !hex.startsWith('#')) return '124,58,237'
  const r = parseInt(hex.slice(1,3), 16), g = parseInt(hex.slice(3,5), 16), b = parseInt(hex.slice(5,7), 16)
  return `${r},${g},${b}`
}
