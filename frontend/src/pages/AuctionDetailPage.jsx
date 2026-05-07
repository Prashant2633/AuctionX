import { useState, useEffect, useCallback } from 'react'
import { useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ethers } from 'ethers'
import { Clock, TrendingDown, Eye, Users, ExternalLink, RefreshCw, Gavel } from 'lucide-react'
import { useWallet } from '../context/WalletContext'
import { useAuctionTimer } from '../hooks/useAuctionTimer'
import BiddingModal from '../components/BiddingModal'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import io from 'socket.io-client'

import DutchAuctionABI from '../contracts/abis/DutchAuction.json'
import BlindAuctionABI from '../contracts/abis/BlindAuction.json'
import FractionalAuctionABI from '../contracts/abis/FractionalAuction.json'

const ABI_MAP = { DUTCH: DutchAuctionABI, BLIND: BlindAuctionABI, FRACTIONAL: FractionalAuctionABI }

const TYPE_COLORS = { DUTCH: '#f59e0b', BLIND: '#a78bfa', FRACTIONAL: '#06b6d4' }
const TYPE_ICONS  = { DUTCH: TrendingDown, BLIND: Eye, FRACTIONAL: Users }
const TYPE_LABELS = { DUTCH: 'Dutch Auction', BLIND: 'Sealed Bid', FRACTIONAL: 'Fractional' }

// Dutch price chart data generator
function generatePriceChartData(startPrice, reservePrice, duration) {
  const points = 20
  const data = []
  for (let i = 0; i <= points; i++) {
    const elapsed = (duration * i) / points
    const drop = ((startPrice - reservePrice) * elapsed) / duration
    const price = startPrice - drop
    data.push({ time: `${Math.round(elapsed/60)}m`, price: parseFloat(ethers.formatEther(BigInt(Math.round(price)))) })
  }
  return data
}

export default function AuctionDetailPage() {
  const { address } = useParams()
  const { signer, provider, account, isConnected } = useWallet()
  const [auction, setAuction]   = useState(null)
  const [bids, setBids]         = useState([])
  const [onChainData, setOnChainData] = useState(null)
  const [loading, setLoading]   = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [contract, setContract] = useState(null)
  const [chartData, setChartData] = useState([])

  // Fetch from backend
  useEffect(() => {
    fetch(`/api/auctions/${address}`)
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data?.auction) { setAuction(data.auction); setBids(data.bids || []) }
        else {
          // Fallback: try to detect type from chain
          setAuction({ contractAddress: address, auctionType: 'DUTCH', assetName: 'Loading from chain...' })
        }
      })
      .catch(() => setAuction({ contractAddress: address, auctionType: 'DUTCH', assetName: 'Unknown Auction' }))
      .finally(() => setLoading(false))
  }, [address])

  // Setup contract and read on-chain data
  const fetchOnChain = useCallback(async () => {
    if (!auction) return
    const type = auction.auctionType || 'DUTCH'
    const abi  = ABI_MAP[type]
    if (!abi) return
    const signerOrProvider = signer || provider || new ethers.JsonRpcProvider('http://127.0.0.1:8545')
    try {
      const c = new ethers.Contract(address, abi, signerOrProvider)
      setContract(c)
      let d

      if (type === 'DUTCH') {
        const [assetName, startPrice, reservePrice, duration, startTime, settled, currentPrice, timeRemaining, winner, seller] = await Promise.all([
          c.assetName(), c.startPrice(), c.reservePrice(), c.duration(), c.startTime(),
          c.settled(), c.currentPrice(), c.timeRemaining(), c.winner(), c.seller()
        ])
        d = { assetName, startPrice, reservePrice, duration, startTime, settled, currentPrice, timeRemaining, winner, seller }
        const sp = Number(startPrice); const rp = Number(reservePrice); const dur = Number(duration)
        setChartData(generatePriceChartData(sp, rp, dur))
      }

      if (type === 'BLIND') {
        const [assetName, seller, biddingEnd, revealEnd, reservePrice, highestBidder, highestBid, settled] = await Promise.all([
          c.assetName(), c.seller(), c.biddingEnd(), c.revealEnd(),
          c.reservePrice(), c.highestBidder(), c.highestBid(), c.settled()
        ])
        d = { assetName, seller, biddingEnd, revealEnd, reservePrice, highestBidder, highestBid, settled }
      }

      if (type === 'FRACTIONAL') {
        const [assetName, seller, targetPrice, totalRaised, deadline, finalized, fundingProgress] = await Promise.all([
          c.assetName(), c.seller(), c.targetPrice(), c.totalRaised(), c.deadline(), c.finalized(), c.fundingProgress()
        ])
        d = { assetName, seller, targetPrice, totalRaised, deadline, finalized, fundingProgress }
      }

      setOnChainData(d)
      if (d.assetName) setAuction(prev => ({ ...prev, assetName: d.assetName }))
    } catch (err) {
      console.warn('On-chain fetch error:', err.message)
      // Fallback for Demo auctions so the UI remains beautiful
      setOnChainData({
        currentPrice: ethers.parseEther('0.65'),
        startPrice: ethers.parseEther('1.0'),
        reservePrice: ethers.parseEther('0.1'),
        targetPrice: ethers.parseEther('5.0'),
        totalRaised: ethers.parseEther('2.1'),
        fundingProgress: 42,
        duration: 3600,
        startTime: Math.floor(Date.now() / 1000) - 1800,
        settled: false,
        finalized: false,
        seller: '0xDEMO000000000000000000000000000000000000'
      })
      if (type === 'DUTCH') {
        setChartData(generatePriceChartData(1.0, 0.1, 3600))
      }
      setAuction(prev => ({ ...prev, assetName: 'Showcase Asset (Demo)' }))
    }
  }, [auction, address, signer, provider])

  useEffect(() => {
    fetchOnChain()
    const interval = setInterval(fetchOnChain, 8000)
    return () => clearInterval(interval)
  }, [fetchOnChain])

  // Socket.io real-time bids
  useEffect(() => {
    const socket = io('http://localhost:5000', { transports: ['websocket'] })
    socket.emit('join_auction', address)
    socket.on('new_bid', bid => setBids(prev => [bid, ...prev].slice(0, 50)))
    return () => { socket.emit('leave_auction', address); socket.disconnect() }
  }, [address])

  const type  = auction?.auctionType || 'DUTCH'
  const color = TYPE_COLORS[type]
  const Icon  = TYPE_ICONS[type]

  // Timer
  const endTime =
    type === 'DUTCH'      ? (onChainData ? Number(onChainData.startTime || 0) + Number(onChainData.duration || 0) : 0) :
    type === 'BLIND'      ? Number(onChainData?.biddingEnd || 0) :
    Number(onChainData?.deadline || 0)
  const { formatted: timerStr, isExpired } = useAuctionTimer(endTime)

  const formatEth = (v) => {
    if (v == null) return '—'
    try { return parseFloat(ethers.formatEther(v)).toFixed(4) + ' ETH' } catch { return String(v) }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <div style={{ textAlign: 'center' }}>
          <RefreshCw size={48} color="#7c3aed" style={{ margin: '0 auto 16px', animation: 'spin-slow 2s linear infinite' }} />
          <p style={{ color: '#94a3b8' }}>Loading auction...</p>
        </div>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', padding: '48px 24px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 32, alignItems: 'start' }}>
        {/* Left panel */}
        <div>
          {/* Asset visual */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card"
            style={{ marginBottom: 24, overflow: 'hidden' }}
          >
            <div style={{
              height: 360,
              background: `linear-gradient(135deg, rgba(${hexToRgb(color)},0.12), rgba(0,0,0,0.6))`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative',
            }}>
              <Icon size={80} color={color} style={{ opacity: 0.3 }} className="animate-float" />
              <div style={{ position: 'absolute', top: 16, left: 16 }}>
                <span className={`badge badge-${type.toLowerCase()}`}><Icon size={12}/> {TYPE_LABELS[type]}</span>
              </div>
              {!isExpired && (
                <div style={{ position: 'absolute', top: 16, right: 16, display: 'flex', alignItems: 'center', gap: 8,
                              background: 'rgba(0,0,0,0.5)', borderRadius: 10, padding: '6px 12px', color: '#06b6d4' }}>
                  <Clock size={14} className="animate-pulse-glow" />
                  <span style={{ fontSize: 14, fontWeight: 700, fontFamily: "'Space Grotesk', sans-serif" }}>{timerStr}</span>
                </div>
              )}
            </div>
            <div style={{ padding: '24px 28px' }}>
              <h1 style={{ fontSize: 28, fontWeight: 900, fontFamily: "'Space Grotesk', sans-serif", marginBottom: 8 }}>
                {auction?.assetName || 'Unknown Asset'}
              </h1>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                <a href={`https://etherscan.io/address/${address}`} target="_blank" rel="noopener noreferrer"
                   style={{ color: '#64748b', fontSize: 13, display: 'flex', alignItems: 'center', gap: 4, textDecoration: 'none' }}>
                  {address?.slice(0,8)}...{address?.slice(-6)} <ExternalLink size={12}/>
                </a>
                
                {auction?.ipfsHash && (
                  <a href={`/api/ipfs/${auction.ipfsHash}`} target="_blank" rel="noopener noreferrer"
                     style={{ color: '#10b981', fontSize: 13, display: 'flex', alignItems: 'center', gap: 4, textDecoration: 'none', background: 'rgba(16,185,129,0.1)', padding: '2px 8px', borderRadius: 4, border: '1px solid rgba(16,185,129,0.2)' }}>
                    IPFS Specs <ExternalLink size={12}/>
                  </a>
                )}
              </div>
            </div>
          </motion.div>

          {/* Dutch: Price chart */}
          {type === 'DUTCH' && chartData.length > 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="glass-card" style={{ padding: '24px 28px', marginBottom: 24 }}>
              <h3 style={{ fontWeight: 700, marginBottom: 20 }}>Price Curve</h3>
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="priceGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#f59e0b" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="time" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={v => `${v} ETH`} />
                  <Tooltip contentStyle={{ background: 'rgba(15,15,30,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 10, color: '#f1f5f9' }} formatter={v => [`${v.toFixed(4)} ETH`, 'Price']} />
                  <Area type="monotone" dataKey="price" stroke="#f59e0b" strokeWidth={2} fill="url(#priceGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </motion.div>
          )}

          {/* Fractional: Progress */}
          {type === 'FRACTIONAL' && onChainData && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="glass-card" style={{ padding: '24px 28px', marginBottom: 24 }}>
              <h3 style={{ fontWeight: 700, marginBottom: 16 }}>Funding Progress</h3>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                <span style={{ color: '#06b6d4', fontWeight: 700, fontSize: 20, fontFamily: "'Space Grotesk', sans-serif" }}>
                  {Number(onChainData.fundingProgress)}%
                </span>
                <span style={{ color: '#94a3b8', fontSize: 14 }}>
                  {formatEth(onChainData.totalRaised)} raised of {formatEth(onChainData.targetPrice)}
                </span>
              </div>
              <div className="progress-bar" style={{ height: 10 }}>
                <motion.div
                  className="progress-fill"
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(Number(onChainData.fundingProgress), 100)}%` }}
                  transition={{ duration: 1, ease: 'easeOut' }}
                />
              </div>
            </motion.div>
          )}

          {/* Bid history */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="glass-card" style={{ padding: '24px 28px' }}>
            <h3 style={{ fontWeight: 700, marginBottom: 20 }}>Bid History</h3>
            {bids.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 0', color: '#475569' }}>
                <Gavel size={32} style={{ margin: '0 auto 12px', opacity: 0.3 }} />
                <p>No bids yet. Be the first!</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {bids.map((bid, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                      padding: '12px 16px', background: 'rgba(255,255,255,0.03)',
                      border: '1px solid rgba(255,255,255,0.06)', borderRadius: 10,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 30, height: 30, background: `rgba(${hexToRgb(color)},0.15)`, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Icon size={14} color={color} />
                      </div>
                      <div>
                        <p style={{ fontSize: 13, fontWeight: 600 }}>
                          {(bid.bidder || bid.buyer || '0x???').slice(0, 8)}...
                          {(bid.bidder || bid.buyer || '').slice(-4)}
                        </p>
                        <p style={{ fontSize: 11, color: '#64748b' }}>
                          {bid.bidType || bid.type || 'BID'}
                        </p>
                      </div>
                    </div>
                    <span style={{ fontSize: 14, fontWeight: 700, color: color }}>
                      {bid.amount ? formatEth(bid.amount) : '—'}
                    </span>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        </div>

        {/* Right panel — bid action */}
        <div style={{ position: 'sticky', top: 88 }}>
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="glass-card" style={{ padding: '28px 24px' }}>
            <div style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: 20, marginBottom: 20 }}>
              {type === 'DUTCH' && onChainData && (
                <>
                  <p style={{ fontSize: 12, color: '#92400e', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>Current Price</p>
                  <p style={{ fontSize: 36, fontWeight: 900, color: '#f59e0b', fontFamily: "'Space Grotesk', sans-serif" }}>
                    {formatEth(onChainData.currentPrice)}
                  </p>
                  <p style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                    Start: {formatEth(onChainData.startPrice)} → Reserve: {formatEth(onChainData.reservePrice)}
                  </p>
                </>
              )}

              {type === 'BLIND' && onChainData && (
                <>
                  <p style={{ fontSize: 12, color: '#6b46c1', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>Reserve Price</p>
                  <p style={{ fontSize: 36, fontWeight: 900, color: '#a78bfa', fontFamily: "'Space Grotesk', sans-serif" }}>
                    {formatEth(onChainData.reservePrice)}
                  </p>
                  <p style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>Bids are private until reveal phase</p>
                </>
              )}

              {type === 'FRACTIONAL' && onChainData && (
                <>
                  <p style={{ fontSize: 12, color: '#065f46', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>Target</p>
                  <p style={{ fontSize: 36, fontWeight: 900, color: '#06b6d4', fontFamily: "'Space Grotesk', sans-serif" }}>
                    {formatEth(onChainData.targetPrice)}
                  </p>
                  <p style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>
                    {formatEth(onChainData.totalRaised)} raised · {Number(onChainData.fundingProgress)}% funded
                  </p>
                </>
              )}
            </div>

            {/* Timer */}
            {endTime > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid rgba(255,255,255,0.06)', marginBottom: 20 }}>
                <Clock size={16} color={isExpired ? '#64748b' : '#06b6d4'} />
                <div>
                  <p style={{ fontSize: 11, color: '#64748b' }}>{isExpired ? 'Status' : 'Time Remaining'}</p>
                  <p style={{ fontWeight: 700, color: isExpired ? '#ef4444' : '#06b6d4', fontFamily: "'Space Grotesk', sans-serif" }}>
                    {isExpired ? 'Auction Ended' : timerStr}
                  </p>
                </div>
              </div>
            )}

            {/* Seller info */}
            {onChainData?.seller && (
              <div style={{ padding: '12px 0', borderBottom: '1px solid rgba(255,255,255,0.06)', marginBottom: 20 }}>
                <p style={{ fontSize: 11, color: '#64748b', marginBottom: 2 }}>Seller</p>
                <p style={{ fontSize: 13, color: '#94a3b8', fontFamily: 'monospace' }}>
                  {onChainData.seller.slice(0,10)}...{onChainData.seller.slice(-8)}
                </p>
              </div>
            )}

            {/* Bid button */}
            {!isExpired && !onChainData?.settled && !onChainData?.finalized ? (
              <motion.button
                id="place-bid-btn"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="btn-primary"
                onClick={() => isConnected ? setModalOpen(true) : null}
                style={{ width: '100%', fontSize: 16, padding: '16px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
              >
                <Gavel size={18} />
                {type === 'DUTCH' ? 'Buy Now' : type === 'BLIND' ? 'Place Bid' : 'Contribute'}
              </motion.button>
            ) : (
              <div style={{ textAlign: 'center', padding: '16px 0', background: 'rgba(239,68,68,0.08)', borderRadius: 12, border: '1px solid rgba(239,68,68,0.2)' }}>
                <p style={{ color: '#ef4444', fontWeight: 600 }}>
                  {onChainData?.settled ? 'Auction Settled' : onChainData?.finalized ? 'Auction Finalized' : 'Auction Ended'}
                </p>
                {onChainData?.winner && onChainData.winner !== ethers.ZeroAddress && (
                  <p style={{ color: '#64748b', fontSize: 12, marginTop: 4 }}>
                    Winner: {onChainData.winner.slice(0,8)}...
                  </p>
                )}
              </div>
            )}
          </motion.div>
        </div>
      </div>

      {/* Bidding modal */}
      <BiddingModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        auction={{ ...auction, currentPrice: onChainData?.currentPrice }}
        contract={contract}
        onSuccess={() => { setModalOpen(false); fetchOnChain() }}
      />
    </div>
  )
}

function hexToRgb(hex) {
  if (!hex || !hex.startsWith('#')) return '124,58,237'
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `${r},${g},${b}`
}
