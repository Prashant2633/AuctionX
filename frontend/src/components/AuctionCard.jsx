import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ethers } from 'ethers'
import { Clock, TrendingDown, Eye, Users } from 'lucide-react'
import { useAuctionTimer } from '../hooks/useAuctionTimer'

const TYPE_CONFIG = {
  DUTCH: {
    label: 'Dutch Auction',
    icon: TrendingDown,
    badgeClass: 'badge-dutch',
    color: '#f59e0b',
    gradientFrom: 'rgba(245,158,11,0.12)',
    gradientTo: 'rgba(245,158,11,0.0)',
  },
  BLIND: {
    label: 'Sealed Bid',
    icon: Eye,
    badgeClass: 'badge-blind',
    color: '#a78bfa',
    gradientFrom: 'rgba(139,92,246,0.12)',
    gradientTo: 'rgba(139,92,246,0.0)',
  },
  FRACTIONAL: {
    label: 'Fractional',
    icon: Users,
    badgeClass: 'badge-fractional',
    color: '#06b6d4',
    gradientFrom: 'rgba(6,182,212,0.12)',
    gradientTo: 'rgba(6,182,212,0.0)',
  },
}

export default function AuctionCard({ auction, index = 0 }) {
  const type = auction.auctionType || 'DUTCH'
  const cfg  = TYPE_CONFIG[type] || TYPE_CONFIG.DUTCH
  const Icon = cfg.icon

  // endTime: use whichever timestamp is appropriate
  const endTime = Number(auction.endTime || auction.deadline || auction.biddingEnd || 0)
  const { formatted, isExpired } = useAuctionTimer(endTime)

  const formatEth = (val) => {
    if (!val) return '—'
    try { return parseFloat(ethers.formatEther(val)).toFixed(4) + ' ETH' }
    catch { return val }
  }

  const priceLabel =
    type === 'DUTCH'      ? 'Current Price' :
    type === 'BLIND'      ? 'Reserve Price' :
    'Target Price'

  const price =
    type === 'DUTCH'      ? formatEth(auction.currentPrice || auction.startPrice) :
    type === 'BLIND'      ? formatEth(auction.reservePrice) :
    formatEth(auction.targetPrice)

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.4 }}
      className="glass-card glass-card-hover"
      style={{ overflow: 'hidden', cursor: 'pointer' }}
    >
      <Link to={`/auction/${auction.contractAddress}`} style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
        {/* Image / asset preview */}
        <div style={{
          height: 200,
          background: `linear-gradient(135deg, ${cfg.gradientFrom}, ${cfg.gradientTo}), linear-gradient(135deg, #1a0a2e 0%, #0f0f1e 100%)`,
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}>
          {auction.assetImage ? (
            <img src={auction.assetImage} alt={auction.assetName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <div style={{ textAlign: 'center' }}>
              <Icon size={48} color={cfg.color} style={{ opacity: 0.4 }} />
            </div>
          )}

          {/* Type badge */}
          <div style={{ position: 'absolute', top: 12, left: 12 }}>
            <span className={`badge ${cfg.badgeClass}`}>
              <Icon size={12} />
              {cfg.label}
            </span>
          </div>

          {/* Status badge */}
          <div style={{ position: 'absolute', top: 12, right: 12 }}>
            <span className={`badge ${isExpired || auction.status === 'ENDED' ? 'badge-ended' : 'badge-active'}`}>
              {isExpired || auction.status === 'ENDED' ? 'Ended' : 'Live'}
            </span>
          </div>

          {/* Fractional progress */}
          {type === 'FRACTIONAL' && auction.fundingProgress != null && (
            <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '0 12px 12px' }}>
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${Math.min(Number(auction.fundingProgress), 100)}%` }} />
              </div>
              <div style={{ marginTop: 4, fontSize: 11, color: '#94a3b8', textAlign: 'right' }}>
                {Number(auction.fundingProgress)}% funded
              </div>
            </div>
          )}
        </div>

        {/* Content */}
        <div style={{ padding: '16px 20px 20px' }}>
          <h3 style={{ fontWeight: 700, fontSize: 16, marginBottom: 4, color: '#f1f5f9',
                       whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {auction.assetName || 'Unnamed Asset'}
          </h3>

          <p style={{ fontSize: 12, color: '#64748b', marginBottom: 16,
                      whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {auction.contractAddress
              ? `${auction.contractAddress.slice(0, 8)}...${auction.contractAddress.slice(-6)}`
              : 'No address'}
          </p>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <div>
              <p style={{ fontSize: 11, color: '#64748b', marginBottom: 2, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                {priceLabel}
              </p>
              <p style={{ fontSize: 20, fontWeight: 800, fontFamily: "'Space Grotesk', sans-serif", color: cfg.color }}>
                {price}
              </p>
            </div>

            {endTime > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: isExpired ? '#64748b' : '#06b6d4' }}>
                <Clock size={14} />
                <span style={{ fontSize: 13, fontWeight: 600 }}>
                  {isExpired ? 'Ended' : formatted}
                </span>
              </div>
            )}
          </div>
        </div>
      </Link>
    </motion.div>
  )
}
