import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Search, Filter, TrendingDown, Eye, Users, LayoutGrid, List } from 'lucide-react'
import AuctionCard from '../components/AuctionCard'

const TYPE_FILTERS = [
  { label: 'All', value: '' },
  { label: 'Dutch', value: 'DUTCH', icon: TrendingDown },
  { label: 'Sealed Bid', value: 'BLIND', icon: Eye },
  { label: 'Fractional', value: 'FRACTIONAL', icon: Users },
]

// Same demo data as HomePage but we could have more
const DEMO = [
  { contractAddress: '0x1111111111111111111111111111111111111111', auctionType: 'DUTCH',      assetName: 'Cosmic Genesis NFT #001',     currentPrice: '650000000000000000', endTime: Math.floor(Date.now()/1000)+3600,  status:'ACTIVE' },
  { contractAddress: '0x2222222222222222222222222222222222222222', auctionType: 'BLIND',      assetName: 'Nebula Art Collection',       reservePrice: '50000000000000000',  biddingEnd: Math.floor(Date.now()/1000)+1800, status:'ACTIVE' },
  { contractAddress: '0x3333333333333333333333333333333333333333', auctionType: 'FRACTIONAL', assetName: 'Rare Picasso Sketch',         targetPrice:  '5000000000000000000', fundingProgress: 42, deadline: Math.floor(Date.now()/1000)+7200, status:'ACTIVE' },
  { contractAddress: '0x4444444444444444444444444444444444444444', auctionType: 'DUTCH',      assetName: 'CyberPunk Horizon #7',        currentPrice: '1200000000000000000',endTime: Math.floor(Date.now()/1000)+5400, status:'ACTIVE' },
  { contractAddress: '0x5555555555555555555555555555555555555555', auctionType: 'FRACTIONAL', assetName: 'Banksy Street Art Original',  targetPrice:  '10000000000000000000', fundingProgress: 87, deadline: Math.floor(Date.now()/1000)+900, status:'ACTIVE' },
  { contractAddress: '0x6666666666666666666666666666666666666666', auctionType: 'BLIND',      assetName: 'Digital Renaissance #3',      reservePrice: '300000000000000000', biddingEnd: Math.floor(Date.now()/1000)+2700, status:'ACTIVE' },
  { contractAddress: '0x7777777777777777777777777777777777777777', auctionType: 'DUTCH',      assetName: 'Solana Dreams #42',           currentPrice: '80000000000000000',  endTime: Math.floor(Date.now()/1000)+600,  status:'ACTIVE' },
  { contractAddress: '0x8888888888888888888888888888888888888888', auctionType: 'FRACTIONAL', assetName: 'Monet Water Lilies Fragment',  targetPrice:  '3000000000000000000', fundingProgress: 15, deadline: Math.floor(Date.now()/1000)+86400, status:'ACTIVE' },
  { contractAddress: '0x9999999999999999999999999999999999999999', auctionType: 'BLIND',      assetName: 'Midnight Protocol Badge',     reservePrice: '20000000000000000',  biddingEnd: Math.floor(Date.now()/1000)+3300, status:'ACTIVE' },
]

export default function ExplorePage() {
  const [auctions, setAuctions]   = useState(DEMO)
  const [filtered, setFiltered]   = useState(DEMO)
  const [typeFilter, setTypeFilter] = useState('')
  const [search, setSearch]       = useState('')
  const [sortBy, setSortBy]       = useState('newest')

  useEffect(() => {
    const url = `/api/auctions?limit=50${typeFilter ? `&type=${typeFilter}` : ''}`
    fetch(url)
      .then(r => r.ok ? r.json() : null)
      .then(data => { 
        if (data?.auctions) {
          // Filter out demo duplicates just in case, then prepend real ones
          const realAddrs = new Set(data.auctions.map(a => a.contractAddress.toLowerCase()))
          const filteredDemo = DEMO.filter(a => !realAddrs.has(a.contractAddress.toLowerCase()))
          setAuctions([...data.auctions, ...filteredDemo])
        }
      })
      .catch(() => {})
  }, [typeFilter])

  useEffect(() => {
    let result = [...auctions]
    if (typeFilter) result = result.filter(a => a.auctionType === typeFilter)
    if (search)     result = result.filter(a => a.assetName?.toLowerCase().includes(search.toLowerCase()))
    if (sortBy === 'ending') result.sort((a, b) => (a.endTime || a.biddingEnd || a.deadline || 0) - (b.endTime || b.biddingEnd || b.deadline || 0))
    setFiltered(result)
  }, [auctions, typeFilter, search, sortBy])

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', padding: '48px 24px' }}>
      {/* Header */}
      <div style={{ marginBottom: 40 }}>
        <h1 style={{ fontSize: 38, fontWeight: 900, fontFamily: "'Space Grotesk', sans-serif", marginBottom: 8 }}>
          Explore <span className="gradient-text">Auctions</span>
        </h1>
        <p style={{ color: '#64748b', fontSize: 16 }}>Discover and bid on assets across all auction types</p>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 32, flexWrap: 'wrap', alignItems: 'center' }}>
        {/* Search */}
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
          <input
            id="explore-search"
            className="input-glass"
            placeholder="Search auctions..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ paddingLeft: 40 }}
          />
        </div>

        {/* Type filter pills */}
        <div style={{ display: 'flex', gap: 8 }}>
          {TYPE_FILTERS.map(({ label, value, icon: Icon }) => (
            <button
              key={value}
              id={`filter-${value || 'all'}`}
              onClick={() => setTypeFilter(value)}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '8px 16px', borderRadius: 999, fontSize: 13, fontWeight: 600,
                cursor: 'pointer', transition: 'all 0.2s',
                background: typeFilter === value ? 'rgba(124,58,237,0.2)' : 'rgba(255,255,255,0.04)',
                border: typeFilter === value ? '1px solid rgba(124,58,237,0.5)' : '1px solid rgba(255,255,255,0.08)',
                color: typeFilter === value ? '#a78bfa' : '#94a3b8',
              }}
            >
              {Icon && <Icon size={14} />} {label}
            </button>
          ))}
        </div>

        {/* Sort */}
        <select
          id="explore-sort"
          value={sortBy}
          onChange={e => setSortBy(e.target.value)}
          className="input-glass"
          style={{ width: 'auto', padding: '8px 12px' }}
        >
          <option value="newest">Newest First</option>
          <option value="ending">Ending Soon</option>
        </select>
      </div>

      {/* Count */}
      <p style={{ color: '#64748b', fontSize: 14, marginBottom: 24 }}>
        {filtered.length} auction{filtered.length !== 1 ? 's' : ''} found
      </p>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '80px 0', color: '#475569' }}>
          <Filter size={48} style={{ margin: '0 auto 16px', opacity: 0.3 }} />
          <p style={{ fontSize: 18 }}>No auctions found</p>
          <p style={{ fontSize: 14, marginTop: 8 }}>Try adjusting your filters</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
          {filtered.map((auction, i) => (
            <AuctionCard key={auction.contractAddress} auction={auction} index={i} />
          ))}
        </div>
      )}
    </div>
  )
}
