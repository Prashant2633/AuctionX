import { motion } from 'framer-motion'
import { useWallet } from '../context/WalletContext'
import { Shield, Users, Activity, Target } from 'lucide-react'

export default function AdminDashboard() {
  const { account, isAdmin } = useWallet()

  if (!isAdmin) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <div style={{ textAlign: 'center' }}>
          <Shield size={64} style={{ color: '#ef4444', margin: '0 auto 16px' }} />
          <h2 style={{ fontSize: 24, fontWeight: 700 }}>Access Denied</h2>
          <p style={{ color: '#94a3b8' }}>You must be a platform admin to view this page.</p>
        </div>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', padding: '48px 24px' }}>
      <h1 style={{ fontSize: 36, fontWeight: 900, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 12 }}>
        <Shield className="gradient-text-purple" /> 
        <span className="gradient-text">Admin Dashboard</span>
      </h1>
      <p style={{ color: '#94a3b8', marginBottom: 40 }}>Welcome Host. You have administrative privileges over AuctionX.</p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 24, marginBottom: 40 }}>
        {[
          { label: 'Total Auctions Created', value: '142', icon: Activity, color: '#06b6d4' },
          { label: 'Active Users', value: '1,023', icon: Users, color: '#f59e0b' },
          { label: 'Platform Volume', value: '3,492 ETH', icon: Target, color: '#10b981' },
          { label: 'Connected Addr', value: account ? `${account.slice(0,6)}...${account.slice(-4)}` : '', icon: Shield, color: '#a78bfa' },
        ].map((stat, i) => {
          const Icon = stat.icon
          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="glass-card"
              style={{ padding: 24 }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                <div style={{ width: 40, height: 40, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `rgba(255,255,255,0.05)` }}>
                  <Icon size={20} color={stat.color} />
                </div>
                <h3 style={{ fontSize: 14, color: '#94a3b8', fontWeight: 600 }}>{stat.label}</h3>
              </div>
              <p style={{ fontSize: 32, fontWeight: 800, fontFamily: "'Space Grotesk', sans-serif" }}>{stat.value}</p>
            </motion.div>
          )
        })}
      </div>

      <div className="glass-card" style={{ padding: 32 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16 }}>Host Controls</h2>
        <p style={{ color: '#94a3b8', marginBottom: 24 }}>System-wide configurations and auction management actions will appear here.</p>
        <div style={{ display: 'flex', gap: 16 }}>
          <button className="btn-secondary" style={{ opacity: 0.5, cursor: 'not-allowed' }}>Pause Protocol</button>
          <button className="btn-secondary" style={{ opacity: 0.5, cursor: 'not-allowed' }}>Manage Fees</button>
        </div>
      </div>
    </div>
  )
}
