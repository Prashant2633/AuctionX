import { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ethers } from 'ethers'
import { X, Loader2, AlertCircle, TrendingDown, Eye, Users, Check } from 'lucide-react'
import { useWallet } from '../context/WalletContext'
import toast from 'react-hot-toast'
import GasEstimator from './GasEstimator'

const OVERLAY = {
  position: 'fixed', inset: 0, zIndex: 100,
  background: 'rgba(0,0,0,0.7)',
  backdropFilter: 'blur(8px)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  padding: 20,
}

export default function BiddingModal({ isOpen, onClose, auction, contract, onSuccess }) {
  const { isConnected, connect, account } = useWallet()
  const [amount, setAmount]   = useState('')
  const [nonce, setNonce]     = useState('')
  const [loading, setLoading] = useState(false)
  const [step, setStep]       = useState('idle') // idle | pending | success | error

  const type = auction?.auctionType || 'DUTCH'

  const handleDutchBuy = useCallback(async () => {
    if (!contract) return
    setLoading(true)
    setStep('pending')
    try {
      const currentPrice = await contract.currentPrice()
      const tx = await contract.buy({ value: currentPrice })
      await tx.wait()
      setStep('success')
      toast.success('🎉 Purchase successful!')
      onSuccess?.()
    } catch (err) {
      setStep('error')
      toast.error(err.reason || err.message || 'Transaction failed')
    } finally {
      setLoading(false)
    }
  }, [contract, onSuccess])

  const handleBlindCommit = useCallback(async () => {
    if (!contract || !amount || !nonce) {
      toast.error('Enter bid amount and nonce')
      return
    }
    setLoading(true)
    setStep('pending')
    try {
      const amountWei = ethers.parseEther(amount)
      const nonceBytes = ethers.encodeBytes32String(nonce)
      const commitment = ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(
        ['uint256', 'bytes32'], [amountWei, nonceBytes]
      ))
      // Store locally for reveal phase
      const key = `blind_bid_${auction.contractAddress}_${account}`
      localStorage.setItem(key, JSON.stringify({ amount, nonce, commitment }))

      const tx = await contract.commitBid(commitment, { value: amountWei })
      await tx.wait()
      setStep('success')
      toast.success('✅ Bid committed! Save your nonce to reveal later.')
    } catch (err) {
      setStep('error')
      toast.error(err.reason || err.message || 'Commit failed')
    } finally {
      setLoading(false)
    }
  }, [contract, amount, nonce, auction, account])

  const handleBlindReveal = useCallback(async () => {
    if (!contract) return
    setLoading(true)
    setStep('pending')
    try {
      const key = `blind_bid_${auction.contractAddress}_${account}`
      const saved = JSON.parse(localStorage.getItem(key) || '{}')
      const revealAmount = amount || saved.amount
      const revealNonce  = nonce  || saved.nonce
      if (!revealAmount || !revealNonce) {
        toast.error('Enter your original bid amount and nonce')
        setLoading(false); setStep('idle'); return
      }
      const amountWei   = ethers.parseEther(revealAmount)
      const nonceBytes  = ethers.encodeBytes32String(revealNonce)
      const tx = await contract.revealBid(amountWei, nonceBytes)
      await tx.wait()
      setStep('success')
      toast.success('✅ Bid revealed!')
      onSuccess?.()
    } catch (err) {
      setStep('error')
      toast.error(err.reason || err.message || 'Reveal failed')
    } finally {
      setLoading(false)
    }
  }, [contract, amount, nonce, auction, account, onSuccess])

  const handleFractionalContribute = useCallback(async () => {
    if (!contract || !amount) {
      toast.error('Enter ETH amount to contribute')
      return
    }
    setLoading(true)
    setStep('pending')
    try {
      const tx = await contract.contribute({ value: ethers.parseEther(amount) })
      await tx.wait()
      setStep('success')
      toast.success(`✅ Contributed ${amount} ETH!`)
      onSuccess?.()
    } catch (err) {
      setStep('error')
      toast.error(err.reason || err.message || 'Contribution failed')
    } finally {
      setLoading(false)
    }
  }, [contract, amount, onSuccess])

  const handleSubmit = () => {
    if (!isConnected) { connect(); return }
    if (type === 'DUTCH')      handleDutchBuy()
    if (type === 'BLIND')      handleBlindCommit()   // or reveal based on phase
    if (type === 'FRACTIONAL') handleFractionalContribute()
  }

  const reset = () => { setStep('idle'); setAmount(''); setNonce('') }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          style={OVERLAY}
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            transition={{ type: 'spring', duration: 0.4 }}
            className="glass-card"
            style={{ width: '100%', maxWidth: 480, padding: 32, position: 'relative' }}
          >
            {/* Close */}
            <button
              id="bid-modal-close-btn"
              onClick={onClose}
              style={{ position: 'absolute', top: 16, right: 16, background: 'none', border: 'none',
                       color: '#64748b', cursor: 'pointer', padding: 4 }}
            >
              <X size={22} />
            </button>

            {/* Header */}
            <div style={{ marginBottom: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                {type === 'DUTCH'      && <TrendingDown size={20} color="#f59e0b" />}
                {type === 'BLIND'      && <Eye          size={20} color="#a78bfa" />}
                {type === 'FRACTIONAL' && <Users        size={20} color="#06b6d4" />}
                <h2 style={{ fontSize: 22, fontWeight: 700 }}>
                  {type === 'DUTCH'      ? 'Buy Now'           :
                   type === 'BLIND'      ? 'Place Sealed Bid'  :
                   'Contribute Funds'}
                </h2>
              </div>
              <p style={{ color: '#64748b', fontSize: 14 }}>{auction?.assetName}</p>
            </div>

            {step === 'success' ? (
              <div style={{ textAlign: 'center', padding: '24px 0' }}>
                <motion.div
                  initial={{ scale: 0 }} animate={{ scale: 1 }}
                  transition={{ type: 'spring', bounce: 0.5 }}
                  style={{
                    width: 64, height: 64, background: 'rgba(16,185,129,0.15)',
                    border: '2px solid #10b981', borderRadius: '50%',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px'
                  }}
                >
                  <Check size={32} color="#10b981" />
                </motion.div>
                <p style={{ fontWeight: 700, fontSize: 18, marginBottom: 8 }}>Success!</p>
                <p style={{ color: '#94a3b8', fontSize: 14, marginBottom: 24 }}>
                  Transaction confirmed on-chain.
                </p>
                <button className="btn-primary" onClick={() => { reset(); onClose() }} style={{ width: '100%' }}>
                  Done
                </button>
              </div>
            ) : (
              <>
                {/* Dutch: show current price */}
                {type === 'DUTCH' && auction?.currentPrice && (
                  <div style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)',
                                borderRadius: 12, padding: '16px 20px', marginBottom: 20 }}>
                    <p style={{ fontSize: 12, color: '#92400e', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Current Price</p>
                    <p style={{ fontSize: 28, fontWeight: 800, color: '#f59e0b', fontFamily: "'Space Grotesk', sans-serif" }}>
                      {parseFloat(ethers.formatEther(auction.currentPrice)).toFixed(4)} ETH
                    </p>
                    <p style={{ fontSize: 12, color: '#92400e', marginTop: 4 }}>Price decreases over time — buy now to secure it</p>
                  </div>
                )}

                {/* Blind / Fractional: amount input */}
                {(type === 'BLIND' || type === 'FRACTIONAL') && (
                  <div style={{ marginBottom: 16 }}>
                    <label style={{ display: 'block', fontSize: 13, color: '#94a3b8', marginBottom: 6, fontWeight: 500 }}>
                      {type === 'BLIND' ? 'Your Bid Amount (ETH)' : 'Contribution Amount (ETH)'}
                    </label>
                    <input
                      id="bid-amount-input"
                      className="input-glass"
                      type="number"
                      step="0.001"
                      min="0"
                      placeholder="0.00"
                      value={amount}
                      onChange={e => setAmount(e.target.value)}
                    />
                  </div>
                )}

                {/* Blind: nonce */}
                {type === 'BLIND' && (
                  <div style={{ marginBottom: 20 }}>
                    <label style={{ display: 'block', fontSize: 13, color: '#94a3b8', marginBottom: 6, fontWeight: 500 }}>
                      Secret Nonce <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <input
                      id="bid-nonce-input"
                      className="input-glass"
                      type="text"
                      placeholder="Save this — you need it to reveal!"
                      value={nonce}
                      onChange={e => setNonce(e.target.value)}
                    />
                    <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                      <AlertCircle size={14} color="#f59e0b" />
                      <p style={{ fontSize: 12, color: '#92400e' }}>
                        Your nonce is saved locally. Do not clear browser data before revealing.
                      </p>
                    </div>
                  </div>
                )}

                {type === 'BLIND' && (
                  <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
                    <button
                      id="bid-commit-btn"
                      onClick={handleBlindCommit}
                      className="btn-primary"
                      disabled={loading}
                      style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                    >
                      {loading && step === 'pending' ? <Loader2 size={16} className="animate-spin" /> : null}
                      Commit Bid
                    </button>
                    <button
                      id="bid-reveal-btn"
                      onClick={handleBlindReveal}
                      className="btn-secondary"
                      disabled={loading}
                      style={{ flex: 1 }}
                    >
                      Reveal Bid
                    </button>
                  </div>
                )}

                {type !== 'BLIND' && (
                  <button
                    id="bid-submit-btn"
                    className={type === 'DUTCH' ? 'btn-primary' : 'btn-cyan'}
                    onClick={handleSubmit}
                    disabled={loading}
                    style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                  >
                    {loading ? <Loader2 size={18} style={{ animation: 'spin-slow 1s linear infinite' }} /> : null}
                    {type === 'DUTCH'      ? 'Buy Now at Current Price' : 'Contribute ETH'}
                  </button>
                )}

                <GasEstimator 
                  estimatedGas={60138} 
                  title="Est. Bidding Gas Cost" 
                />

                {step === 'error' && (
                  <p style={{ color: '#ef4444', fontSize: 13, marginTop: 12, textAlign: 'center' }}>
                    Transaction failed. Check console for details.
                  </p>
                )}
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
