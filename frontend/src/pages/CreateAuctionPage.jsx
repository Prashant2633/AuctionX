import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ethers } from 'ethers'
import { TrendingDown, Eye, Users, Upload, ChevronRight, Loader2, CheckCircle, Shield } from 'lucide-react'
import { useWallet } from '../context/WalletContext'
import { useContract } from '../hooks/useContract'
import toast from 'react-hot-toast'
import GasEstimator from '../components/GasEstimator'

const AUCTION_TYPES = [
  {
    value: 'DUTCH',
    label: 'Dutch Auction',
    icon: TrendingDown,
    color: '#f59e0b',
    badgeClass: 'badge-dutch',
    description: 'Price descends from start to reserve. First buyer wins.',
    fields: ['startPrice', 'reservePrice', 'duration'],
  },
  {
    value: 'BLIND',
    label: 'Sealed Bid',
    icon: Eye,
    color: '#a78bfa',
    badgeClass: 'badge-blind',
    description: 'Commit encrypted bids; reveal phase determines winner.',
    fields: ['reservePrice', 'biddingDuration', 'revealDuration'],
  },
  {
    value: 'FRACTIONAL',
    label: 'Fractional',
    icon: Users,
    color: '#06b6d4',
    badgeClass: 'badge-fractional',
    description: 'Crowd-fund asset ownership; contributors get ERC-20 tokens.',
    fields: ['targetPrice', 'totalTokens', 'duration', 'tokenName', 'tokenSymbol'],
  },
]

const DEFAULT_FORM = {
  assetName: '', assetURI: '', ipfsHash: '',
  startPrice: '', reservePrice: '', duration: '3600',
  biddingDuration: '1800', revealDuration: '900',
  targetPrice: '', totalTokens: '1000000', tokenName: '', tokenSymbol: '',
}

export default function CreateAuctionPage() {
  const { isConnected, connect, isAdmin, provider } = useWallet()
  const { getFactory } = useContract('factory')

  const [selectedType, setSelectedType] = useState('DUTCH')
  const [form, setForm]   = useState(DEFAULT_FORM)
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [txHash, setTxHash] = useState(null)
  const [createdAddress, setCreatedAddress] = useState(null)

  const update = (field, value) => setForm(f => ({ ...f, [field]: value }))

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/ipfs/upload', {
        method: 'POST',
        body: formData
      });
      if (!res.ok) throw new Error('Upload failed');
      const data = await res.json();
      update('ipfsHash', data.hash);
      toast.success('Document uploaded to IPFS!');
    } catch (err) {
      toast.error('Failed to upload file');
    } finally {
      setUploading(false);
    }
  };

  const handleCreate = async () => {
    if (!isConnected) { connect(); return }

    // Basic validation
    if (!form.assetName.trim()) { toast.error('Asset name is required'); return }

    setLoading(true)
    try {
      const factory = getFactory()

      let tx
      if (selectedType === 'DUTCH') {
        if (!form.startPrice || !form.reservePrice) { toast.error('Enter start and reserve price'); setLoading(false); return }
        tx = await factory.createDutchAuction(
          form.assetName, form.assetURI || 'ipfs://demo', form.ipfsHash || '',
          ethers.parseEther(form.startPrice),
          ethers.parseEther(form.reservePrice),
          Number(form.duration)
        )
      } else if (selectedType === 'BLIND') {
        if (!form.reservePrice) { toast.error('Enter reserve price'); setLoading(false); return }
        tx = await factory.createBlindAuction(
          form.assetName, form.assetURI || 'ipfs://demo', form.ipfsHash || '',
          Number(form.biddingDuration),
          Number(form.revealDuration),
          ethers.parseEther(form.reservePrice)
        )
      } else {
        if (!form.targetPrice || !form.tokenName || !form.tokenSymbol) {
          toast.error('Fill all fractional fields'); setLoading(false); return
        }
        tx = await factory.createFractionalAuction(
          form.assetName, form.assetURI || 'ipfs://demo', form.ipfsHash || '',
          ethers.parseEther(form.targetPrice),
          BigInt(form.totalTokens),
          Number(form.duration),
          form.tokenName, form.tokenSymbol
        )
      }

      setTxHash(tx.hash)
      toast.loading('Waiting for confirmation...')
      
      // Manual polling to bypass MetaMask/Hardhat wait() infinite hang bugs
      let receipt = null
      for (let i = 0; i < 30; i++) {
        receipt = await provider.getTransactionReceipt(tx.hash)
        if (receipt && receipt.status !== undefined) {
          if (receipt.status === 0) throw new Error('Transaction reverted')
          break
        }
        await new Promise(r => setTimeout(r, 1000))
      }
      if (!receipt) throw new Error('Transaction confirmation timeout')
      
      toast.dismiss()

      // Parse AuctionCreated event to get address
      let finalAddress = null
      const iface = new ethers.Interface(['event AuctionCreated(uint256 indexed id, uint8 indexed auctionType, address indexed contractAddress, address creator, string assetName)'])
      for (const log of receipt.logs) {
        try {
          const parsed = iface.parseLog(log)
          if (parsed?.name === 'AuctionCreated') {
            finalAddress = parsed.args.contractAddress
            setCreatedAddress(finalAddress)
            break
          }
        } catch {}
      }

      // Register in backend
      try {
        await fetch('/api/auctions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contractAddress: finalAddress || receipt.logs[0]?.address,
            factoryId: 0,
            auctionType: selectedType,
            assetName: form.assetName,
            assetURI: form.assetURI,
            ipfsHash: form.ipfsHash,
            creator: receipt.from,
          })
        })
      } catch {}

      toast.success('🎉 Auction created on-chain!')
    } catch (err) {
      toast.dismiss()
      toast.error(err.reason || err.message || 'Failed to create auction')
    } finally {
      setLoading(false)
    }
  }

  if (txHash && createdAddress) {
    return (
      <div style={{ maxWidth: 600, margin: '80px auto', padding: '0 24px', textAlign: 'center' }}>
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="glass-card" style={{ padding: 48 }}>
          <CheckCircle size={64} color="#10b981" style={{ margin: '0 auto 24px' }} />
          <h2 style={{ fontSize: 28, fontWeight: 800, marginBottom: 12 }}>Auction Created!</h2>
          <p style={{ color: '#94a3b8', marginBottom: 24 }}>Your auction is live on-chain.</p>
          <div style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 12, padding: 16, marginBottom: 24 }}>
            <p style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>Contract Address</p>
            <p style={{ fontSize: 13, color: '#10b981', fontFamily: 'monospace', wordBreak: 'break-all' }}>{createdAddress}</p>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <a href={`/auction/${createdAddress}`} style={{ flex: 1 }}>
              <button className="btn-primary" style={{ width: '100%' }}>View Auction</button>
            </a>
            <button className="btn-secondary" onClick={() => { setTxHash(null); setCreatedAddress(null); setForm(DEFAULT_FORM) }} style={{ flex: 1 }}>
              Create Another
            </button>
          </div>
        </motion.div>
      </div>
    )
  }

  if (!isAdmin) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <div style={{ textAlign: 'center' }}>
          <Shield size={64} style={{ color: '#ef4444', margin: '0 auto 16px' }} />
          <h2 style={{ fontSize: 24, fontWeight: 700 }}>Host Access Required</h2>
          <p style={{ color: '#94a3b8' }}>Only registered Hosts/Admins can create new auctions.</p>
        </div>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '48px 24px' }}>
      <div style={{ marginBottom: 40 }}>
        <h1 style={{ fontSize: 38, fontWeight: 900, fontFamily: "'Space Grotesk', sans-serif", marginBottom: 8 }}>
          Create <span className="gradient-text">Auction</span>
        </h1>
        <p style={{ color: '#64748b' }}>Configure your auction type and deploy it on-chain</p>
      </div>

      {/* Type Selector */}
      <div style={{ marginBottom: 36 }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: '#94a3b8', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
          Auction Type
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
          {AUCTION_TYPES.map(({ value, label, icon: Icon, color, description }) => {
            const active = selectedType === value
            return (
              <motion.button
                key={value}
                id={`type-${value.toLowerCase()}`}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setSelectedType(value)}
                style={{
                  background: active ? `rgba(${hexToRgb(color)},0.12)` : 'rgba(255,255,255,0.03)',
                  border: `1px solid ${active ? `rgba(${hexToRgb(color)},0.5)` : 'rgba(255,255,255,0.08)'}`,
                  borderRadius: 14, padding: '18px 12px', cursor: 'pointer',
                  textAlign: 'left', transition: 'all 0.2s',
                  boxShadow: active ? `0 0 20px rgba(${hexToRgb(color)},0.1)` : 'none',
                }}
              >
                <Icon size={24} color={active ? color : '#64748b'} style={{ marginBottom: 10 }} />
                <p style={{ fontWeight: 700, fontSize: 14, color: active ? color : '#94a3b8', marginBottom: 4 }}>{label}</p>
                <p style={{ fontSize: 11, color: '#475569', lineHeight: 1.5 }}>{description}</p>
              </motion.button>
            )
          })}
        </div>
      </div>

      {/* Form card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={selectedType}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.2 }}
          className="glass-card"
          style={{ padding: 32 }}
        >
          {/* Common fields */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', fontSize: 13, color: '#94a3b8', marginBottom: 6, fontWeight: 500 }}>Asset Name *</label>
            <input id="asset-name" className="input-glass" placeholder="e.g. Cosmic Genesis NFT #001" value={form.assetName} onChange={e => update('assetName', e.target.value)} />
          </div>

          <div style={{ marginBottom: 28 }}>
            <label style={{ display: 'block', fontSize: 13, color: '#94a3b8', marginBottom: 6, fontWeight: 500 }}>
              Asset URI (IPFS / URL)
            </label>
            <div style={{ position: 'relative' }}>
              <Upload size={14} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
              <input id="asset-uri" className="input-glass" placeholder="ipfs://Qm... or https://..." value={form.assetURI} onChange={e => update('assetURI', e.target.value)} style={{ paddingLeft: 40 }} />
            </div>
          </div>

          <div style={{ marginBottom: 28 }}>
            <label style={{ display: 'block', fontSize: 13, color: '#94a3b8', marginBottom: 6, fontWeight: 500 }}>
              Decentralized Document Upload (IPFS)
            </label>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.05)', border: '1px dashed rgba(255,255,255,0.2)', padding: '10px 16px', borderRadius: 8 }}>
                <Upload size={16} color="#94a3b8" />
                <span style={{ fontSize: 13, color: '#e2e8f0' }}>{uploading ? 'Uploading...' : 'Choose File'}</span>
                <input type="file" style={{ display: 'none' }} onChange={handleFileUpload} disabled={uploading} />
              </label>
              {form.ipfsHash && (
                <div style={{ fontSize: 12, color: '#10b981', background: 'rgba(16,185,129,0.1)', padding: '4px 8px', borderRadius: 4, fontFamily: 'monospace' }}>
                  {form.ipfsHash.slice(0, 10)}...{form.ipfsHash.slice(-8)}
                </div>
              )}
            </div>
          </div>

          <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 24, marginBottom: 24 }}>
            <p style={{ fontSize: 13, fontWeight: 600, color: '#94a3b8', marginBottom: 20, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Auction Parameters
            </p>

            {/* DUTCH fields */}
            {selectedType === 'DUTCH' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <Field id="start-price"   label="Start Price (ETH) *"   value={form.startPrice}   onChange={v => update('startPrice', v)}   placeholder="1.0"  />
                <Field id="reserve-price" label="Reserve Price (ETH) *" value={form.reservePrice} onChange={v => update('reservePrice', v)} placeholder="0.1"  />
                <Field id="duration"      label="Duration (seconds) *"  value={form.duration}     onChange={v => update('duration', v)}     placeholder="3600" type="number" style={{ gridColumn: '1/-1' }} />
              </div>
            )}

            {/* BLIND fields */}
            {selectedType === 'BLIND' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <Field id="reserve-price"    label="Reserve Price (ETH) *"   value={form.reservePrice}    onChange={v => update('reservePrice', v)}    placeholder="0.05"  />
                <Field id="bidding-duration" label="Bidding Duration (sec) *" value={form.biddingDuration} onChange={v => update('biddingDuration', v)} placeholder="1800"  type="number" />
                <Field id="reveal-duration"  label="Reveal Duration (sec) *"  value={form.revealDuration}  onChange={v => update('revealDuration', v)}  placeholder="900"   type="number" />
              </div>
            )}

            {/* FRACTIONAL fields */}
            {selectedType === 'FRACTIONAL' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <Field id="target-price"  label="Target Price (ETH) *"  value={form.targetPrice}  onChange={v => update('targetPrice', v)}  placeholder="5.0"  />
                <Field id="total-tokens"  label="Total Tokens"           value={form.totalTokens}  onChange={v => update('totalTokens', v)}  placeholder="1000000" type="number" />
                <Field id="token-name"    label="Token Name *"           value={form.tokenName}    onChange={v => update('tokenName', v)}    placeholder="PICASSO"  />
                <Field id="token-symbol"  label="Token Symbol *"         value={form.tokenSymbol}  onChange={v => update('tokenSymbol', v)}  placeholder="PCO"  />
                <Field id="frac-duration" label="Duration (seconds) *"   value={form.duration}     onChange={v => update('duration', v)}     placeholder="7200" type="number" style={{ gridColumn: '1/-1' }} />
              </div>
            )}
          </div>

          <GasEstimator 
            estimatedGas={850000} 
            title={`Est. ${selectedType} Deployment Cost`} 
          />

          {/* Submit */}
          <motion.button
            id="create-auction-btn"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="btn-primary"
            onClick={handleCreate}
            disabled={loading}
            style={{ width: '100%', fontSize: 16, padding: '14px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
          >
            {loading
              ? <><Loader2 size={18} style={{ animation: 'spin-slow 1s linear infinite' }} /> Deploying...</>
              : <><ChevronRight size={18} /> Deploy Auction</>
            }
          </motion.button>

          {!isConnected && (
            <p style={{ textAlign: 'center', color: '#64748b', fontSize: 13, marginTop: 12 }}>
              Connect your wallet to deploy on-chain.
            </p>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

function Field({ id, label, value, onChange, placeholder, type = 'text', style = {} }) {
  return (
    <div style={style}>
      <label htmlFor={id} style={{ display: 'block', fontSize: 13, color: '#94a3b8', marginBottom: 6, fontWeight: 500 }}>{label}</label>
      <input id={id} className="input-glass" type={type} placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)} />
    </div>
  )
}

function hexToRgb(hex) {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `${r},${g},${b}`
}
